import { AlertCircle, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { REGEX_PRESETS, runRegex } from '../utils/regex';

const FLAG_OPTIONS = [
  { flag: 'g', label: 'g', title: 'Global (find all matches)' },
  { flag: 'i', label: 'i', title: 'Case-insensitive' },
  { flag: 'm', label: 'm', title: 'Multiline (^ and $ match line boundaries)' },
  { flag: 's', label: 's', title: 'DotAll (. matches newlines)' },
];

export function RegexTesterTool() {
  const [pattern, setPattern] = useLocalStorage<string>(
    'localtools:regex:pattern',
    REGEX_PRESETS[0].pattern,
  );
  const [flags, setFlags] = useLocalStorage<string>('localtools:regex:flags', 'g');
  const [text, setText] = useLocalStorage<string>(
    'localtools:regex:text',
    REGEX_PRESETS[0].sample,
  );

  const result = useMemo(() => runRegex(pattern, flags, text), [pattern, flags, text]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  return (
    <div className="space-y-5">
      {/* Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          Presets:
        </span>
        {REGEX_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              setPattern(preset.pattern);
              setFlags(preset.flags);
              setText(preset.sample);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 transition hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/60 dark:hover:text-indigo-300"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Pattern & Flags */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900">
          <span className="font-mono text-sm text-slate-400">/</span>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Enter regular expression..."
            spellCheck={false}
            className="mx-1.5 w-full bg-transparent font-mono text-xs text-slate-900 placeholder-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500"
          />
          <span className="font-mono text-sm text-slate-400">/{flags}</span>
        </div>

        <div className="flex items-center gap-1">
          {FLAG_OPTIONS.map((opt) => {
            const active = flags.includes(opt.flag);
            return (
              <button
                key={opt.flag}
                type="button"
                title={opt.title}
                onClick={() => toggleFlag(opt.flag)}
                className={`h-9 w-9 rounded-lg border font-mono text-xs font-semibold transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setPattern('');
            setText('');
          }}
          disabled={!pattern && !text}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-rose-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>

      {!result.valid && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="font-mono">{result.error}</span>
        </div>
      )}

      {/* Test String & Highlighted Output */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex min-h-8 items-center justify-between">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Test String
            </label>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste text to test against..."
            rows={8}
            spellCheck={false}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex min-h-8 items-center justify-between">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Match Highlights
            </label>
            <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
              {result.matches.length} {result.matches.length === 1 ? 'match' : 'matches'}
            </span>
          </div>
          <div className="min-h-[12.5rem] whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-100/70 p-3.5 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
            {text ? (
              result.segments.map((seg, i) =>
                seg.isMatch ? (
                  <mark
                    key={i}
                    className="rounded bg-indigo-500/25 px-0.5 text-indigo-900 ring-1 ring-indigo-500/40 dark:bg-indigo-500/35 dark:text-indigo-100"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                ),
              )
            ) : (
              <span className="text-slate-400 dark:text-slate-600">
                Highlighted matches will appear here...
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Match & Capture Group Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70">
        <div className="border-b border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300">
          Matches & Capture Groups
        </div>
        {result.matches.length === 0 ? (
          <div className="p-5 text-center text-xs text-slate-500">
            No matches found.
          </div>
        ) : (
          <div className="max-h-72 divide-y divide-slate-100 overflow-auto dark:divide-slate-800/80">
            {result.matches.map((m, idx) => (
              <div key={idx} className="space-y-1.5 px-4 py-2.5 font-mono text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Match #{idx + 1}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    index {m.index}..{m.index + m.length}
                  </span>
                </div>
                <div className="rounded bg-slate-100 px-2 py-1 text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                  {m.match || '(empty match)'}
                </div>
                {m.captures.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.captures.map((cap, cIdx) => (
                      <span
                        key={cIdx}
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                      >
                        ${cIdx + 1}: {cap ?? 'undefined'}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

