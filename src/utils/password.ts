export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export interface PassphraseOptions {
  wordCount: number;
  separator: string;
  capitalize: boolean;
  includeNumber: boolean;
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/';
const AMBIGUOUS = /[0O1lI]/g;

// Compact curated list of memorable, unambiguous words (256 words = 8 bits/word)
const WORD_LIST: string[] = [
  'acorn', 'amber', 'anchor', 'apple', 'apron', 'arch', 'arrow', 'aspen',
  'atlas', 'badge', 'baker', 'bamboo', 'barn', 'basin', 'beach', 'beacon',
  'bench', 'berry', 'birch', 'blade', 'bloom', 'board', 'boat', 'bolt',
  'bonus', 'boulder', 'branch', 'breeze', 'brick', 'bridge', 'brook', 'brush',
  'bucket', 'cabin', 'cactus', 'canyon', 'canvas', 'cape', 'cargo', 'cedar',
  'chain', 'chalk', 'charm', 'cherry', 'chime', 'cinder', 'circle', 'cliff',
  'clock', 'cloud', 'clover', 'coach', 'coast', 'cobalt', 'comet', 'compass',
  'coral', 'corner', 'cotton', 'cove', 'crane', 'creek', 'crest', 'crisp',
  'crown', 'crystal', 'daisy', 'dawn', 'delta', 'desert', 'dial', 'dome',
  'dove', 'drift', 'drum', 'dune', 'eagle', 'echo', 'ember', 'emerald',
  'engine', 'fable', 'falcon', 'fern', 'field', 'finch', 'flame', 'flint',
  'flora', 'flute', 'forest', 'forge', 'fossil', 'fox', 'frost', 'garden',
  'garnet', 'gate', 'glade', 'glass', 'glen', 'globe', 'grain', 'granite',
  'grape', 'grass', 'grove', 'harbor', 'harvest', 'haven', 'hawk', 'hazel',
  'hearth', 'heath', 'hedge', 'heron', 'hill', 'hollow', 'honey', 'horizon',
  'horn', 'hound', 'index', 'indigo', 'inlet', 'iris', 'iron', 'island',
  'ivory', 'ivy', 'jade', 'jasmine', 'jay', 'jetty', 'jewel', 'junco',
  'kestrel', 'kettle', 'key', 'kindle', 'kite', 'knoll', 'knot', 'labyrinth',
  'lagoon', 'lake', 'lamp', 'lance', 'lantern', 'larch', 'lark', 'latch',
  'laurel', 'leaf', 'ledge', 'lemon', 'lens', 'lilac', 'lime', 'linen',
  'lodge', 'lotus', 'lunar', 'lynx', 'magnet', 'maple', 'marble', 'marsh',
  'meadow', 'melon', 'mesa', 'mint', 'mirror', 'mist', 'moss', 'moth',
  'mount', 'nectar', 'needle', 'nest', 'north', 'notch', 'nutmeg', 'oak',
  'oasis', 'ocean', 'ochre', 'olive', 'onyx', 'opal', 'orbit', 'orchid',
  'otter', 'owl', 'paddle', 'palm', 'panel', 'paper', 'path', 'pebble',
  'perch', 'petal', 'pine', 'pixel', 'plank', 'plum', 'pond', 'poplar',
  'portal', 'prism', 'pulse', 'quartz', 'quail', 'quill', 'radar', 'rain',
  'range', 'raven', 'reed', 'reef', 'ridge', 'ripple', 'river', 'robin',
  'rocket', 'root', 'rose', 'rowan', 'ruby', 'sage', 'sail', 'sand',
  'scarf', 'scout', 'seal', 'seed', 'shadow', 'shell', 'shore', 'sierra',
  'signal', 'silk', 'silver', 'slate', 'slope', 'smoke', 'snow', 'solar',
  'spark', 'spruce', 'stone', 'storm', 'stream', 'summit', 'sun', 'swift',
];

function randomInt(max: number): number {
  if (max <= 0) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

export function buildCharset(opts: PasswordOptions): string {
  let charset = '';
  if (opts.uppercase) charset += UPPER;
  if (opts.lowercase) charset += LOWER;
  if (opts.digits) charset += DIGITS;
  if (opts.symbols) charset += SYMBOLS;
  if (opts.excludeAmbiguous) {
    charset = charset.replace(AMBIGUOUS, '');
  }
  return charset;
}

export function generatePassword(opts: PasswordOptions): string {
  const charset = buildCharset(opts);
  if (!charset) return '';
  let result = '';
  for (let i = 0; i < opts.length; i++) {
    result += charset[randomInt(charset.length)];
  }
  return result;
}

export function passwordEntropyBits(opts: PasswordOptions): number {
  const charset = buildCharset(opts);
  if (!charset || opts.length <= 0) return 0;
  return Math.round(opts.length * Math.log2(charset.length) * 10) / 10;
}

export function generatePassphrase(opts: PassphraseOptions): string {
  const words: string[] = [];
  for (let i = 0; i < opts.wordCount; i++) {
    let word = WORD_LIST[randomInt(WORD_LIST.length)];
    if (opts.capitalize) {
      word = word[0].toUpperCase() + word.slice(1);
    }
    words.push(word);
  }
  if (opts.includeNumber) {
    const num = randomInt(90) + 10; // 10..99
    words[randomInt(words.length)] += num;
  }
  return words.join(opts.separator);
}

export function passphraseEntropyBits(opts: PassphraseOptions): number {
  const wordBits = opts.wordCount * Math.log2(WORD_LIST.length);
  const numBits = opts.includeNumber ? Math.log2(90) + Math.log2(Math.max(1, opts.wordCount)) : 0;
  return Math.round((wordBits + numBits) * 10) / 10;
}

export function classifyEntropy(bits: number): {
  label: string;
  colorClass: string;
  pct: number;
} {
  const pct = Math.min(100, Math.round((bits / 100) * 100));
  if (bits < 40) return { label: 'Weak', colorClass: 'bg-rose-500 text-rose-600 dark:text-rose-400', pct };
  if (bits < 60) return { label: 'Fair', colorClass: 'bg-amber-500 text-amber-600 dark:text-amber-400', pct };
  if (bits < 80) return { label: 'Strong', colorClass: 'bg-emerald-500 text-emerald-600 dark:text-emerald-400', pct };
  return { label: 'Very Strong', colorClass: 'bg-indigo-500 text-indigo-600 dark:text-indigo-400', pct };
}

