import { ArrowLeftRight, Shuffle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  contrastRatio,
  formatHsl,
  formatOklch,
  formatRgb,
  generatePalette,
  hexToRgb,
  parseColorToHex,
  rgbToHex,
  rgbToHsl,
  rgbToOklch,
} from '../utils/color';

export function ColorPickerTool() {
  const [hex, setHex] = useLocalStorage<string>('localtools:color:hex', '#6366f1');
  const [inputDraft, setInputDraft] = useState<string>(hex);
  const [inputError, setInputError] = useState<string | null>(null);

  const [fgHex, setFgHex] = useLocalStorage<string>('localtools:color:fg', '#0f172a');
  const [bgHex, setBgHex] = useLocalStorage<string>('localtools:color:bg', '#ffffff');

  const [gradType, setGradType] = useLocalStorage<'linear' | 'radial'>(
    'localtools:color:grad-type',
    'linear',
  );
  const [gradAngle, setGradAngle] = useLocalStorage<number>('localtools:color:grad-angle', 135);
  const [gradStart, setGradStart] = useLocalStorage<string>('localtools:color:grad-start', '#6366f1');
  const [gradEnd, setGradEnd] = useLocalStorage<string>('localtools:color:grad-end', '#ec4899');

  const rgb = useMemo(() => hexToRgb(hex), [hex]);
  const hsl = useMemo(() => rgbToHsl(rgb), [rgb]);
  const oklch = useMemo(() => rgbToOklch(rgb), [rgb]);
  const palettes = useMemo(() => generatePalette(hex), [hex]);
  const ratio = useMemo(() => contrastRatio(fgHex, bgHex), [fgHex, bgHex]);

  const gradientCss =
    gradType === 'linear'
      ? `linear-gradient(${gradAngle}deg, ${gradStart}, ${gradEnd})`
      : `radial-gradient(circle, ${gradStart}, ${gradEnd})`;

  const applyHex = (next: string) => {
    setHex(next);
    setInputDraft(next);
    setInputError(null);
  };

  const handleTextChange = (value: string) => {
    setInputDraft(value);
    const parsed = parseColorToHex(value);
    if (parsed) {
      setHex(parsed);
      setInputError(null);
    } else if (value.trim()) {
      setInputError('Enter a valid HEX (#6366f1), rgb(), or hsl() color.');
    }
  };

  const randomizeColor = () => {
    const r = Math.floor(Math.random() * 256);
    const g = Math.floor(Math.random() * 256);
    const b = Math.floor(Math.random() * 256);
    applyHex(rgbToHex({ r, g, b }));
  };

  const formats = [
    { label: 'HEX', value: hex.toUpperCase() },
    { label: 'RGB', value: formatRgb(rgb) },
    { label: 'HSL', value: formatHsl(hsl) },
    { label: 'OKLCH', value: formatOklch(oklch) },
  ];

  const badge = (pass: boolean, label: string) => (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        pass
          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
      }`}
    >
      {label} {pass ? 'PASS' : 'FAIL'}
    </span>
  );

  return (
    <div className="space-y-6">
      {/* Color Picker & Converter */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Color Converter
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick a color or paste HEX, RGB, or HSL to convert into OKLCH and CSS formats.
            </p>
          </div>
          <button
            type="button"
            onClick={randomizeColor}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-12">
          <div className="flex items-center gap-3 md:col-span-5">
            <input
              type="color"
              value={hex}
              onChange={(e) => applyHex(e.target.value)}
              aria-label="Pick base color"
              className="h-14 w-16 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
            />
            <div className="flex-1 space-y-1">
              <input
                type="text"
                value={inputDraft}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="#6366f1 or rgb(99, 102, 241)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {inputError && <p className="text-[11px] text-rose-500">{inputError}</p>}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 md:col-span-7">
            {formats.map((f) => (
              <div
                key={f.label}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {f.label}
                  </div>
                  <div className="truncate font-mono text-xs text-slate-900 dark:text-slate-100">
                    {f.value}
                  </div>
                </div>
                <CopyButton text={f.value} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Palette Generator */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Palette Generator
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any swatch to make it the active color.
          </p>
        </div>

        <div className="space-y-4">
          {Object.entries(palettes).map(([group, colors]) => (
            <div key={group} className="space-y-1.5">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300">{group}</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-8">
                {colors.map((c, idx) => (
                  <button
                    key={`${group}-${c}-${idx}`}
                    type="button"
                    onClick={() => applyHex(c)}
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:-translate-y-0.5 hover:shadow-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="h-12 w-full" style={{ backgroundColor: c }} />
                    <div className="px-2 py-1 font-mono text-[10px] text-slate-700 dark:text-slate-200">
                      {c.toUpperCase()}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* WCAG Contrast Checker */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                WCAG Contrast Checker
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check AA/AAA readability thresholds.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFgHex(bgHex);
                setBgHex(fgHex);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Swap
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800">
              <input
                type="color"
                value={fgHex}
                onChange={(e) => setFgHex(e.target.value)}
                className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase text-slate-400">Text</div>
                <div className="font-mono text-xs text-slate-900 dark:text-slate-100">
                  {fgHex.toUpperCase()}
                </div>
              </div>
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800">
              <input
                type="color"
                value={bgHex}
                onChange={(e) => setBgHex(e.target.value)}
                className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase text-slate-400">Background</div>
                <div className="font-mono text-xs text-slate-900 dark:text-slate-100">
                  {bgHex.toUpperCase()}
                </div>
              </div>
            </label>
          </div>

          <div
            className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
            style={{ backgroundColor: bgHex, color: fgHex }}
          >
            <div className="text-lg font-bold">Contrast Ratio: {ratio.toFixed(2)}:1</div>
            <p className="mt-1 text-xs opacity-90">
              The quick brown fox jumps over the lazy dog. Accessible design benefits everyone.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {badge(ratio >= 4.5, 'AA Normal (4.5:1)')}
            {badge(ratio >= 3, 'AA Large (3:1)')}
            {badge(ratio >= 7, 'AAA Normal (7:1)')}
            {badge(ratio >= 4.5, 'AAA Large (4.5:1)')}
          </div>
        </section>

        {/* CSS Gradient Builder */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                CSS Gradient Builder
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Build linear or radial gradients and copy CSS.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(['linear', 'radial'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setGradType(t)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition ${
                    gradType === t
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div
            className="h-28 w-full rounded-xl border border-slate-200 dark:border-slate-700"
            style={{ background: gradientCss }}
          />

          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800">
              <input
                type="color"
                value={gradStart}
                onChange={(e) => setGradStart(e.target.value)}
                className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase text-slate-400">Start</div>
                <div className="font-mono text-xs text-slate-900 dark:text-slate-100">
                  {gradStart.toUpperCase()}
                </div>
              </div>
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800">
              <input
                type="color"
                value={gradEnd}
                onChange={(e) => setGradEnd(e.target.value)}
                className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase text-slate-400">End</div>
                <div className="font-mono text-xs text-slate-900 dark:text-slate-100">
                  {gradEnd.toUpperCase()}
                </div>
              </div>
            </label>
          </div>

          {gradType === 'linear' && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Angle</span>
                <span className="font-mono">{gradAngle}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={gradAngle}
                onChange={(e) => setGradAngle(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
            <code className="truncate font-mono text-[11px] text-slate-800 dark:text-slate-200">
              background: {gradientCss};
            </code>
            <CopyButton text={`background: ${gradientCss};`} />
          </div>
        </section>
      </div>
    </div>
  );
}

