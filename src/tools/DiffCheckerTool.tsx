import { ArrowLeftRight, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { computeLineDiff } from '../utils/text';

export function DiffCheckerTool() {
  const [left, setLeft] = useLocalStorage<string>('localtools:diff:left', '');
  const [right, setRight] = useLocalStorage<string>('localtools:diff:right', '');
  const [ignoreWhitespace, setIgnoreWhitespace] = useLocalStorage<boolean>(
    'localtools:diff:ignore-ws',
    false,
  );

  const diffLines = useMemo(() => {
    const normalize = (s: string) =>
      ignoreWhitespace
        ? s
            .split(/\r?\n/)
            .map((line) => line.trim())
            .join('\n')
        : s;
    return computeLineDiff(normalize(left), normalize(right));
  }, [left, right, ignoreWhitespace]);

  const addedCount = diffLines.filter((d) => d.type === 'added').length;
  const removedCount = diffLines.filter((d) => d.type === 'removed').length;

  const swap = () => {
    setLeft(right);
    setRight(left);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={ignoreWhitespace}
            onChange={(e) => setIgnoreWhitespace(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 bg-white text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-500"
          />
          Ignore leading/trailing whitespace
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={swap}
            disabled={!left && !right}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Swap
          </button>
          <button
            type="button"
            onClick={() => {
              setLeft('');
              setRight('');
            }}
            disabled={!left && !right}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Both
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Original Text
          </label>
          <textarea
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            placeholder="Paste original text..."
            rows={8}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Modified Text
          </label>
          <textarea
            value={right}
            onChange={(e) => setRight(e.target.value)}
            placeholder="Paste modified text..."
            rows={8}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 text-xs dark:border-slate-800">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Diff Result
          </span>
          <div className="flex items-center gap-3 font-mono">
            <span className="text-emerald-600 dark:text-emerald-400">
              +{addedCount} added
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              -{removedCount} removed
            </span>
          </div>
        </div>

        {!left && !right ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Enter text in both panels above to see line-by-line differences.
          </div>
        ) : (
          <div className="max-h-96 overflow-auto font-mono text-xs">
            {diffLines.map((line, idx) => {
              const rowClass =
                line.type === 'added'
                  ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                  : line.type === 'removed'
                    ? 'bg-rose-500/15 text-rose-900 dark:text-rose-200'
                    : 'text-slate-700 dark:text-slate-300';
              const prefix =
                line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';

              return (
                <div
                  key={idx}
                  className={`flex gap-3 border-b border-slate-100 px-4 py-1 dark:border-slate-800/50 ${rowClass}`}
                >
                  <span className="w-6 shrink-0 select-none text-right text-slate-400 dark:text-slate-500">
                    {line.leftLine ?? ''}
                  </span>
                  <span className="w-6 shrink-0 select-none text-right text-slate-400 dark:text-slate-500">
                    {line.rightLine ?? ''}
                  </span>
                  <span className="w-3 shrink-0 select-none font-bold">{prefix}</span>
                  <span className="whitespace-pre-wrap break-all">
                    {line.value || ' '}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
