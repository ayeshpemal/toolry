export type UnitCategory = 'length' | 'weight' | 'temperature' | 'data';

export interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  toBase: (value: number) => number;
  fromBase: (value: number) => number;
}

const linear = (factor: number): Pick<UnitDefinition, 'toBase' | 'fromBase'> => ({
  toBase: (v) => v * factor,
  fromBase: (v) => v / factor,
});

export const UNIT_CATEGORIES: Record<
  UnitCategory,
  { label: string; units: UnitDefinition[] }
> = {
  length: {
    label: 'Length',
    units: [
      { id: 'mm', label: 'Millimeters', symbol: 'mm', ...linear(0.001) },
      { id: 'cm', label: 'Centimeters', symbol: 'cm', ...linear(0.01) },
      { id: 'm', label: 'Meters', symbol: 'm', ...linear(1) },
      { id: 'km', label: 'Kilometers', symbol: 'km', ...linear(1000) },
      { id: 'in', label: 'Inches', symbol: 'in', ...linear(0.0254) },
      { id: 'ft', label: 'Feet', symbol: 'ft', ...linear(0.3048) },
      { id: 'yd', label: 'Yards', symbol: 'yd', ...linear(0.9144) },
      { id: 'mi', label: 'Miles', symbol: 'mi', ...linear(1609.344) },
    ],
  },
  weight: {
    label: 'Weight',
    units: [
      { id: 'mg', label: 'Milligrams', symbol: 'mg', ...linear(0.000001) },
      { id: 'g', label: 'Grams', symbol: 'g', ...linear(0.001) },
      { id: 'kg', label: 'Kilograms', symbol: 'kg', ...linear(1) },
      { id: 't', label: 'Metric Tons', symbol: 't', ...linear(1000) },
      { id: 'oz', label: 'Ounces', symbol: 'oz', ...linear(0.028349523125) },
      { id: 'lb', label: 'Pounds', symbol: 'lb', ...linear(0.45359237) },
      { id: 'st', label: 'Stone', symbol: 'st', ...linear(6.35029318) },
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      {
        id: 'c',
        label: 'Celsius',
        symbol: '°C',
        toBase: (v) => v,
        fromBase: (v) => v,
      },
      {
        id: 'f',
        label: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (v) => (v * 9) / 5 + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (v) => v + 273.15,
      },
    ],
  },
  data: {
    label: 'Data Size',
    units: [
      { id: 'b', label: 'Bytes', symbol: 'B', ...linear(1) },
      { id: 'kb', label: 'Kilobytes (SI)', symbol: 'KB', ...linear(1e3) },
      { id: 'mb', label: 'Megabytes (SI)', symbol: 'MB', ...linear(1e6) },
      { id: 'gb', label: 'Gigabytes (SI)', symbol: 'GB', ...linear(1e9) },
      { id: 'tb', label: 'Terabytes (SI)', symbol: 'TB', ...linear(1e12) },
      { id: 'kib', label: 'Kibibytes (IEC)', symbol: 'KiB', ...linear(1024) },
      { id: 'mib', label: 'Mebibytes (IEC)', symbol: 'MiB', ...linear(1024 ** 2) },
      { id: 'gib', label: 'Gibibytes (IEC)', symbol: 'GiB', ...linear(1024 ** 3) },
      { id: 'tib', label: 'Tebibytes (IEC)', symbol: 'TiB', ...linear(1024 ** 4) },
    ],
  },
};

export function convertUnit(
  value: number,
  fromUnit: UnitDefinition,
  toUnit: UnitDefinition,
): number {
  return toUnit.fromBase(fromUnit.toBase(value));
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-6) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return parseFloat(value.toPrecision(8)).toString();
}

export type NumberBase = 2 | 8 | 10 | 16;

const BASE_REGEX: Record<NumberBase, RegExp> = {
  2: /^-?[01]+$/,
  8: /^-?[0-7]+$/,
  10: /^-?[0-9]+$/,
  16: /^-?[0-9a-fA-F]+$/,
};

export function parseBigIntInBase(raw: string, base: NumberBase): bigint | null {
  const cleaned = raw.trim().replace(/[\s_]/g, '');
  if (!cleaned || !BASE_REGEX[base].test(cleaned)) return null;

  const negative = cleaned.startsWith('-');
  const digits = negative ? cleaned.slice(1) : cleaned;
  let value: bigint;
  try {
    if (base === 2) value = BigInt(`0b${digits}`);
    else if (base === 8) value = BigInt(`0o${digits}`);
    else if (base === 16) value = BigInt(`0x${digits}`);
    else value = BigInt(digits);
  } catch {
    return null;
  }
  return negative ? -value : value;
}

export function formatBigIntInBase(value: bigint, base: NumberBase): string {
  const str = value.toString(base);
  return base === 16 ? str.toUpperCase() : str;
}

