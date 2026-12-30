import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  classifyEntropy,
  generatePassphrase,
  generatePassword,
  passphraseEntropyBits,
  passwordEntropyBits,
} from '../utils/password';

type Mode = 'password' | 'passphrase';

export function PasswordGeneratorTool() {
  const [mode, setMode] = useLocalStorage<Mode>('localtools:pw:mode', 'password');
  const [count, setCount] = useLocalStorage<number>('localtools:pw:count', 1);

  const [length, setLength] = useLocalStorage<number>('localtools:pw:length', 20);
  const [uppercase, setUppercase] = useLocalStorage<boolean>('localtools:pw:upper', true);
  const [lowercase, setLowercase] = useLocalStorage<boolean>('localtools:pw:lower', true);
  const [digits, setDigits] = useLocalStorage<boolean>('localtools:pw:digits', true);
  const [symbols, setSymbols] = useLocalStorage<boolean>('localtools:pw:symbols', true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useLocalStorage<boolean>(
    'localtools:pw:no-ambiguous',
    false,
  );

  const [wordCount, setWordCount] = useLocalStorage<number>('localtools:pw:words', 5);
  const [separator, setSeparator] = useLocalStorage<string>('localtools:pw:sep', '-');
  const [capitalize, setCapitalize] = useLocalStorage<boolean>('localtools:pw:cap', true);
  const [includeNumber, setIncludeNumber] = useLocalStorage<boolean>('localtools:pw:num', true);

  const [items, setItems] = useState<string[]>([]);

  const generate = useCallback(() => {
    const list = Array.from({ length: count }, () => {
      if (mode === 'password') {
        return generatePassword({
          length,
          uppercase,
          lowercase,
          digits,
          symbols,
          excludeAmbiguous,
        });
      }
      return generatePassphrase({
        wordCount,
        separator,
        capitalize,
        includeNumber,
      });
    });
    setItems(list);
  }, [
    capitalize,
    count,
    digits,
    excludeAmbiguous,
    includeNumber,
    length,
    lowercase,
    mode,
    separator,
    symbols,
    uppercase,
    wordCount,
  ]);

  useEffect(() => {
    generate();
  }, [generate]);

  const bits =
    mode === 'password'
      ? passwordEntropyBits({ length, uppercase, lowercase, digits, symbols, excludeAmbiguous })
      : passphraseEntropyBits({ wordCount, separator, capitalize, includeNumber });

  const strength = classifyEntropy(bits);
  const [barColor, ...textColors] = strength.colorClass.split(' ');
  const textColor = textColors.join(' ');
  const noCharset = mode === 'password' && !uppercase && !lowercase && !digits && !symbols;

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            {(['password', 'passphrase'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                  mode === m
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              aria-label="Quantity"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {[1, 3, 5, 10].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'result' : 'results'}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={generate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </button>
          </div>
        </div>

        {/* Output list */}
        {noCharset ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            Select at least one character type to generate passwords.
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={`${idx}-${item}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <span className="min-w-0 select-all break-all font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item}
                </span>
                <CopyButton text={item} />
              </div>
            ))}
          </div>
        )}

        {/* Entropy meter */}
        <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
              Estimated Entropy
            </span>
            <span className={`font-semibold ${textColor}`}>
              {bits.toFixed(1)} bits · {strength.label}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className={`h-full transition-all duration-300 ${barColor}`}
              style={{ width: `${strength.pct}%` }}
            />
          </div>
        </div>

        {/* Options */}
        {mode === 'password' ? (
          <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300">Length</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {length} characters
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={64}
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'Uppercase (A–Z)', value: uppercase, set: setUppercase },
                { label: 'Lowercase (a–z)', value: lowercase, set: setLowercase },
                { label: 'Numbers (0–9)', value: digits, set: setDigits },
                { label: 'Symbols (!@#$...)', value: symbols, set: setSymbols },
                {
                  label: 'Exclude ambiguous (0 O 1 l I)',
                  value: excludeAmbiguous,
                  set: setExcludeAmbiguous,
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={opt.value}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300">Word Count</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {wordCount} words
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={10}
                value={wordCount}
                onChange={(e) => setWordCount(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Separator:
                </span>
                {[
                  { label: '-', value: '-' },
                  { label: '_', value: '_' },
                  { label: '.', value: '.' },
                  { label: 'Space', value: ' ' },
                ].map((sep) => (
                  <button
                    key={sep.label}
                    type="button"
                    onClick={() => setSeparator(sep.value)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      separator === sep.value
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {sep.label}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={capitalize}
                  onChange={(e) => setCapitalize(e.target.checked)}
                  className="accent-indigo-600"
                />
                Capitalize words
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={includeNumber}
                  onChange={(e) => setIncludeNumber(e.target.checked)}
                  className="accent-indigo-600"
                />
                Include 2-digit number
              </label>
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Generated locally using your browser&apos;s cryptographically secure{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">
            crypto.getRandomValues()
          </code>{' '}
          API. Nothing is ever logged or transmitted.
        </p>
      </section>
    </div>
  );
}

