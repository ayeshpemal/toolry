import { ArrowLeftRight } from 'lucide-react';
import { useMemo } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  convertUnit,
  formatBigIntInBase,
  formatNumber,
  parseBigIntInBase,
  UNIT_CATEGORIES,
  type NumberBase,
  type UnitCategory,
} from '../utils/units';

const CATEGORY_KEYS = Object.keys(UNIT_CATEGORIES) as UnitCategory[];

const BASES: { base: NumberBase; label: string; prefix: string; placeholder: string }[] = [
  { base: 2, label: 'Binary (Base 2)', prefix: '0b', placeholder: 'e.g. 101010' },
  { base: 8, label: 'Octal (Base 8)', prefix: '0o', placeholder: 'e.g. 52' },
  { base: 10, label: 'Decimal (Base 10)', prefix: '', placeholder: 'e.g. 42' },
  { base: 16, label: 'Hexadecimal (Base 16)', prefix: '0x', placeholder: 'e.g. 2A' },
];

export function UnitConverterTool() {
  const [category, setCategory] = useLocalStorage<UnitCategory>(
    'localtools:unit:category',
    'length',
  );
  const [inputValue, setInputValue] = useLocalStorage<string>('localtools:unit:value', '1');
  const [fromId, setFromId] = useLocalStorage<string>('localtools:unit:from', 'km');
  const [toId, setToId] = useLocalStorage<string>('localtools:unit:to', 'mi');

  const [baseInput, setBaseInput] = useLocalStorage<string>('localtools:base:input', '255');
  const [sourceBase, setSourceBase] = useLocalStorage<NumberBase>('localtools:base:source', 10);

  const catDef = UNIT_CATEGORIES[category];
  const fromUnit = catDef.units.find((u) => u.id === fromId) ?? catDef.units[0];
  const toUnit = catDef.units.find((u) => u.id === toId) ?? catDef.units[1] ?? catDef.units[0];

  const numericValue = Number(inputValue);
  const isValidNum = inputValue.trim() !== '' && Number.isFinite(numericValue);

  const convertedValue = useMemo(() => {
    if (!isValidNum) return '—';
    return formatNumber(convertUnit(numericValue, fromUnit, toUnit));
  }, [fromUnit, isValidNum, numericValue, toUnit]);

  const parsedBigInt = useMemo(
    () => parseBigIntInBase(baseInput, sourceBase),
    [baseInput, sourceBase],
  );

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    const units = UNIT_CATEGORIES[next].units;
    setFromId(units[0].id);
    setToId(units[1]?.id ?? units[0].id);
  };

  const swapUnits = () => {
    setFromId(toUnit.id);
    setToId(fromUnit.id);
  };

  return (
    <div className="space-y-6">
      {/* Unit Converter */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Unit Converter
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Length, weight, temperature, and digital storage (SI &amp; IEC).
            </p>
          </div>
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            {CATEGORY_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleCategoryChange(key)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  category === key
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {UNIT_CATEGORIES[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid items-end gap-3 md:grid-cols-12">
          <div className="space-y-1 md:col-span-5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">From</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <select
                value={fromUnit.id}
                onChange={(e) => setFromId(e.target.value)}
                aria-label="From unit"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {catDef.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-center md:col-span-2">
            <button
              type="button"
              onClick={swapUnits}
              title="Swap units"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Swap
            </button>
          </div>

          <div className="space-y-1 md:col-span-5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">To</label>
            <div className="flex gap-2">
              <div className="flex flex-1 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/60">
                <span className="truncate font-mono text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                  {convertedValue}
                </span>
                <CopyButton text={convertedValue === '—' ? '' : convertedValue} />
              </div>
              <select
                value={toUnit.id}
                onChange={(e) => setToId(e.target.value)}
                aria-label="To unit"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {catDef.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* All Units Grid */}
        <div className="grid gap-2 border-t border-slate-200 pt-4 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-3">
          {catDef.units.map((u) => {
            const val = isValidNum ? formatNumber(convertUnit(numericValue, fromUnit, u)) : '—';
            return (
              <div
                key={u.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {u.label} ({u.symbol})
                  </div>
                  <div className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {val}
                  </div>
                </div>
                <CopyButton text={val === '—' ? '' : val} />
              </div>
            );
          })}
        </div>
      </section>

      {/* Number Base Converter */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Number Base Converter
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Arbitrary-precision BigInt conversions between Binary, Octal, Decimal, and Hexadecimal.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="space-y-1 md:col-span-4">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Source Base
            </label>
            <select
              value={sourceBase}
              onChange={(e) => setSourceBase(Number(e.target.value) as NumberBase)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {BASES.map((b) => (
                <option key={b.base} value={b.base}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1 md:col-span-8">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Input Value
            </label>
            <input
              type="text"
              value={baseInput}
              onChange={(e) => setBaseInput(e.target.value)}
              placeholder={BASES.find((b) => b.base === sourceBase)?.placeholder}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {baseInput.trim() && parsedBigInt === null && (
              <p className="text-[11px] text-rose-500">
                Invalid digits for base {sourceBase}.
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {BASES.map((b) => {
            const formatted = parsedBigInt !== null ? formatBigIntInBase(parsedBigInt, b.base) : '—';
            return (
              <div
                key={b.base}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {b.label}
                  </div>
                  <div className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {parsedBigInt !== null && b.prefix ? (
                      <span className="text-slate-400">{b.prefix}</span>
                    ) : null}
                    {formatted}
                  </div>
                </div>
                <CopyButton text={formatted === '—' ? '' : formatted} />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

