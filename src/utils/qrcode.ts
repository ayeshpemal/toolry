/**
 * Pure TypeScript QR Code generator (ISO/IEC 18004, Byte mode, UTF-8).
 * Zero external dependencies — runs 100% locally in the browser.
 * Supports Versions 1–14 across error correction levels L, M, Q, and H.
 */

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrMatrix {
  version: number;
  size: number;
  modules: boolean[][];
}

// Error correction block info per version (1..14) for each level:
// [ecCodewordsPerBlock, group1Blocks, group1DataCodewords, group2Blocks, group2DataCodewords]
type EcSpec = [number, number, number, number, number];

const EC_TABLE: Record<ErrorCorrectionLevel, EcSpec[]> = {
  L: [
    [7, 1, 19, 0, 0], // V1
    [10, 1, 34, 0, 0], // V2
    [15, 1, 55, 0, 0], // V3
    [20, 1, 80, 0, 0], // V4
    [26, 1, 108, 0, 0], // V5
    [18, 2, 68, 0, 0], // V6
    [20, 2, 78, 0, 0], // V7
    [24, 2, 97, 0, 0], // V8
    [30, 2, 116, 0, 0], // V9
    [18, 2, 68, 2, 69], // V10
    [20, 4, 81, 0, 0], // V11
    [24, 2, 92, 2, 93], // V12
    [26, 4, 107, 0, 0], // V13
    [30, 3, 115, 1, 116], // V14
  ],
  M: [
    [10, 1, 16, 0, 0], // V1
    [16, 1, 28, 0, 0], // V2
    [26, 1, 44, 0, 0], // V3
    [18, 2, 32, 0, 0], // V4
    [24, 2, 43, 0, 0], // V5
    [16, 4, 27, 0, 0], // V6
    [18, 4, 31, 0, 0], // V7
    [22, 2, 38, 2, 39], // V8
    [22, 3, 36, 2, 37], // V9
    [26, 4, 43, 1, 44], // V10
    [30, 1, 50, 4, 51], // V11
    [22, 6, 36, 2, 37], // V12
    [22, 8, 37, 1, 38], // V13
    [24, 4, 40, 5, 41], // V14
  ],
  Q: [
    [13, 1, 13, 0, 0], // V1
    [22, 1, 22, 0, 0], // V2
    [18, 2, 17, 0, 0], // V3
    [26, 2, 24, 0, 0], // V4
    [18, 2, 15, 2, 16], // V5
    [24, 4, 19, 0, 0], // V6
    [18, 2, 14, 4, 15], // V7
    [22, 4, 18, 2, 19], // V8
    [20, 4, 16, 4, 17], // V9
    [24, 6, 19, 2, 20], // V10
    [28, 4, 22, 4, 23], // V11
    [26, 4, 20, 6, 21], // V12
    [24, 8, 20, 4, 21], // V13
    [20, 11, 16, 5, 17], // V14
  ],
  H: [
    [17, 1, 9, 0, 0], // V1
    [28, 1, 16, 0, 0], // V2
    [22, 2, 13, 0, 0], // V3
    [16, 4, 9, 0, 0], // V4
    [22, 2, 11, 2, 12], // V5
    [28, 4, 15, 0, 0], // V6
    [26, 4, 13, 1, 14], // V7
    [26, 4, 14, 2, 15], // V8
    [24, 4, 12, 4, 13], // V9
    [28, 6, 15, 2, 16], // V10
    [24, 3, 12, 8, 13], // V11
    [28, 7, 14, 4, 15], // V12
    [22, 12, 11, 4, 12], // V13
    [24, 11, 12, 5, 13], // V14
  ],
};

// Alignment pattern center coordinates for versions 1..14
const ALIGNMENT_POSITIONS: number[][] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
];

// Format info bits (2-bit EC level indicator: L=01, M=00, Q=11, H=10)
const EC_LEVEL_BITS: Record<ErrorCorrectionLevel, number> = {
  L: 0b01,
  M: 0b00,
  Q: 0b11,
  H: 0b10,
};

// GF(256) exp and log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polyMul(p: number[], q: number[]): number[] {
  const res = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      res[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return res;
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    poly = polyMul(poly, [1, GF_EXP[i]]);
  }
  return poly;
}

function rsComputeEcc(data: number[], ecCount: number): number[] {
  const gen = rsGeneratorPoly(ecCount);
  const msg = [...data, ...new Array<number>(ecCount).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return msg.slice(data.length);
}

function totalDataCodewords(spec: EcSpec): number {
  return spec[1] * spec[2] + spec[3] * spec[4];
}

function selectVersion(byteLength: number, ecLevel: ErrorCorrectionLevel): number {
  const table = EC_TABLE[ecLevel];
  for (let v = 1; v <= table.length; v++) {
    const cap = totalDataCodewords(table[v - 1]);
    const headerBits = 4 + (v <= 9 ? 8 : 16);
    const neededBytes = Math.ceil((headerBits + byteLength * 8) / 8);
    if (neededBytes <= cap) return v;
  }
  throw new Error('Data is too long for a QR code (max ~450 bytes at M level). Try a shorter payload or lower error correction.');
}

function pushBits(bits: number[], value: number, length: number) {
  for (let i = length - 1; i >= 0; i--) {
    bits.push((value >>> i) & 1);
  }
}

function encodeDataCodewords(bytes: Uint8Array, version: number, ecLevel: ErrorCorrectionLevel): number[] {
  const cap = totalDataCodewords(EC_TABLE[ecLevel][version - 1]);
  const bits: number[] = [];

  // Mode indicator: Byte mode (0100)
  pushBits(bits, 0b0100, 4);
  // Character count indicator
  pushBits(bits, bytes.length, version <= 9 ? 8 : 16);
  // Data bytes
  for (const byte of bytes) {
    pushBits(bits, byte, 8);
  }
  // Terminator (up to 4 zero bits)
  const totalBits = cap * 8;
  const terminator = Math.min(4, totalBits - bits.length);
  for (let i = 0; i < terminator; i++) bits.push(0);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i + b];
    }
    codewords.push(byte);
  }

  // Pad codewords 0xEC, 0x11 alternating
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < cap) {
    codewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }
  return codewords;
}

function interleaveCodewords(data: number[], spec: EcSpec): number[] {
  const [ecPerBlock, g1Blocks, g1Len, g2Blocks, g2Len] = spec;
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;

  for (let i = 0; i < g1Blocks; i++) {
    const block = data.slice(offset, offset + g1Len);
    offset += g1Len;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeEcc(block, ecPerBlock));
  }
  for (let i = 0; i < g2Blocks; i++) {
    const block = data.slice(offset, offset + g2Len);
    offset += g2Len;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeEcc(block, ecPerBlock));
  }

  const maxDataLen = Math.max(g1Len, g2Len);
  const result: number[] = [];

  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) result.push(block[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const block of ecBlocks) {
      result.push(block[i]);
    }
  }
  return result;
}

function computeFormatBits(ecLevel: ErrorCorrectionLevel, mask: number): number {
  const data = (EC_LEVEL_BITS[ecLevel] << 3) | mask;
  let rem = data << 10;
  const gen = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= gen << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  const gen = 0b1111100100101;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) {
      rem ^= gen << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function setModule(
  modules: boolean[][],
  reserved: boolean[][],
  row: number,
  col: number,
  dark: boolean,
) {
  modules[row][col] = dark;
  reserved[row][col] = true;
}

function placeFinder(modules: boolean[][], reserved: boolean[][], top: number, left: number) {
  const size = modules.length;
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = top + r;
      const cc = left + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6);
      const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      setModule(modules, reserved, rr, cc, inOuter || inInner);
    }
  }
}

function placeAlignment(modules: boolean[][], reserved: boolean[][], centerR: number, centerC: number) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
      setModule(modules, reserved, centerR + r, centerC + c, dark);
    }
  }
}

function applyMaskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function placeFormatInfo(modules: boolean[][], ecLevel: ErrorCorrectionLevel, mask: number) {
  const size = modules.length;
  const bits = computeFormatBits(ecLevel, mask);

  for (let i = 0; i < 15; i++) {
    const bit = ((bits >>> i) & 1) === 1;
    // Vertical strip near top-left and bottom-left
    if (i < 6) {
      modules[i][8] = bit;
    } else if (i < 8) {
      modules[i + 1][8] = bit;
    } else {
      modules[size - 15 + i][8] = bit;
    }

    // Horizontal strip near top-left and top-right
    if (i < 8) {
      modules[8][size - i - 1] = bit;
    } else if (i < 9) {
      modules[8][15 - i] = bit;
    } else {
      modules[8][15 - i - 1] = bit;
    }
  }
}

function penaltyScore(modules: boolean[][]): number {
  const size = modules.length;
  let score = 0;

  // Rule 1: Runs of 5+ same-color modules in rows/cols
  const checkLine = (get: (i: number) => boolean) => {
    let run = 1;
    for (let i = 1; i < size; i++) {
      if (get(i) === get(i - 1)) {
        run++;
      } else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  };

  for (let r = 0; r < size; r++) checkLine((c) => modules[r][c]);
  for (let c = 0; c < size; c++) checkLine((r) => modules[r][c]);

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 3: Dark/light ratio balance
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) darkCount++;
    }
  }
  const percent = (darkCount * 100) / (size * size);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;

  return score;
}

export function generateQrMatrix(
  text: string,
  ecLevel: ErrorCorrectionLevel = 'M',
): QrMatrix {
  const bytes = new TextEncoder().encode(text || ' ');
  const version = selectVersion(bytes.length, ecLevel);
  const size = version * 4 + 17;
  const spec = EC_TABLE[ecLevel][version - 1];

  const data = encodeDataCodewords(bytes, version, ecLevel);
  const codewords = interleaveCodewords(data, spec);

  const baseModules: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  // Finder patterns
  placeFinder(baseModules, reserved, 0, 0);
  placeFinder(baseModules, reserved, 0, size - 7);
  placeFinder(baseModules, reserved, size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setModule(baseModules, reserved, 6, i, i % 2 === 0);
    setModule(baseModules, reserved, i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const alignPos = ALIGNMENT_POSITIONS[version - 1];
  for (const r of alignPos) {
    for (const c of alignPos) {
      if (reserved[r][c]) continue;
      placeAlignment(baseModules, reserved, r, c);
    }
  }

  // Dark module
  setModule(baseModules, reserved, size - 8, 8, true);

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }

  // Version info for version >= 7
  if (version >= 7) {
    const vBits = computeVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setModule(baseModules, reserved, a, b, bit);
      setModule(baseModules, reserved, b, a, bit);
    }
  }

  // Place data bits in zig-zag order
  const dataBits: number[] = [];
  for (const cw of codewords) {
    pushBits(dataBits, cw, 8);
  }

  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--; // skip timing column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) {
          baseModules[r][c] = bitIdx < dataBits.length ? dataBits[bitIdx] === 1 : false;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }

  // Try all 8 masks and pick the lowest penalty score
  let bestMask = 0;
  let bestScore = Infinity;
  let bestModules = baseModules;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseModules.map((row, r) =>
      row.map((val, c) => (!reserved[r][c] && applyMaskCondition(mask, r, c) ? !val : val)),
    );
    placeFormatInfo(candidate, ecLevel, mask);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  // Ensure format info is placed cleanly
  placeFormatInfo(bestModules, ecLevel, bestMask);

  return { version, size, modules: bestModules };
}

export function qrToSvg(
  matrix: QrMatrix,
  options: { fgColor: string; bgColor: string; margin: number; size: number },
): string {
  const { fgColor, bgColor, margin, size } = options;
  const viewBoxSize = matrix.size + margin * 2;
  const paths: string[] = [];

  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.modules[r][c]) {
        paths.push(`M${c + margin},${r + margin}h1v1h-1z`);
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" width="${size}" height="${size}" shape-rendering="crispEdges">`,
    `  <rect width="100%" height="100%" fill="${bgColor}" />`,
    `  <path d="${paths.join('')}" fill="${fgColor}" />`,
    `</svg>`,
  ].join('\n');
}

export function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,":])/g, '\\$1');
}

export function buildWifiPayload(
  ssid: string,
  password: string,
  encryption: 'WPA' | 'WEP' | 'nopass',
  hidden: boolean,
): string {
  const parts = [
    `T:${encryption}`,
    `S:${escapeWifiValue(ssid)}`,
    encryption !== 'nopass' ? `P:${escapeWifiValue(password)}` : '',
    hidden ? 'H:true' : '',
  ].filter(Boolean);
  return `WIFI:${parts.join(';')};;`;
}

export interface VCardData {
  firstName: string;
  lastName: string;
  org: string;
  title: string;
  phone: string;
  email: string;
  website: string;
}

export function buildVCardPayload(data: VCardData): string {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${data.lastName};${data.firstName};;;`,
    `FN:${[data.firstName, data.lastName].filter(Boolean).join(' ') || 'Contact'}`,
    data.org ? `ORG:${data.org}` : '',
    data.title ? `TITLE:${data.title}` : '',
    data.phone ? `TEL;TYPE=CELL:${data.phone}` : '',
    data.email ? `EMAIL:${data.email}` : '',
    data.website ? `URL:${data.website}` : '',
    'END:VCARD',
  ].filter(Boolean);
  return lines.join('\n');
}

