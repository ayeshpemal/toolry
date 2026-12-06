import { RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  computeHashes,
  generateUuidV4,
  generateUuidV7,
  type HashResult,
} from '../utils/crypto';

export function UuidHashTool() {
  const [version, setVersion] = useLocalStorage<'v4' | 'v7'>('localtools:uuid:version', 'v4');
  const [count, setCount] = useLocalStorage<number>('localtools:uuid:count', 5);
  const [uppercase, setUppercase] = useLocalStorage<boolean>('localtools:uuid:upper', false);
  const [noHyphens, setNoHyphens] = useLocalStorage<boolean>('localtools:uuid:no-hyphens', false);
  const [uuids, setUuids] = useState<string[]>([]);

  const [hashInput, setHashInput] = useLocalStorage<string>('localtools:hash:input', '');
  const [hashes, setHashes] = useState<HashResult>({ sha1: '', sha256: '', sha512: '' });

  const generateBatch = () => {
    const gen = version === 'v7' ? generateUuidV7 : generateUuidV4;
    const list = Array.from({ length: count }, () => {
      let id = gen();
      if (noHyphens) id = id.replace(/-/g, '');
      if (uppercase) id = id.toUpperCase();
      return id;
    });
    setUuids(list);
  };

  useEffect(() => {
    generateBatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, count, uppercase, noHyphens]);

  useEffect(() => {
    let cancelled = false;
    if (!hashInput) {
      setHashes({ sha1: '', sha256: '', sha512: '' });
      return;
    }
    computeHashes(hashInput).then((res) => {
      if (!cancelled) setHashes(res);
    });
    return () => {
      cancelled = true;
    };
  }, [hashInput]);

  return (
    <div className="space-y-6">
      {/* UUID Generator */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              UUID Generator
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cryptographically random v4 and time-ordered v7 identifiers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(['v4', 'v7'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVersion(v)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition ${
                    version === v
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>

            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              aria-label="Number of UUIDs"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {[1, 5, 10, 25].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'UUID' : 'UUIDs'}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={generateBatch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </button>
            <CopyButton text={uuids.join('\n')} label="Copy All" />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(e) => setUppercase(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900"
            />
            Uppercase
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={noHyphens}
              onChange={(e) => setNoHyphens(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900"
            />
            Remove hyphens
          </label>
        </div>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/60">
          {uuids.map((id, idx) => (
            <div
              key={`${id}-${idx}`}
              className="flex items-center justify-between gap-3 px-3.5 py-2"
            >
              <code className="truncate font-mono text-xs text-slate-800 dark:text-slate-200">
                {id}
              </code>
              <CopyButton text={id} className="shrink-0" />
            </div>
          ))}
        </div>
      </section>

      {/* Web Crypto Hash Generator */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Hash Generator (Web Crypto API)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Compute SHA-1, SHA-256, and SHA-512 digests locally.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHashInput('')}
            disabled={!hashInput}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>

        <textarea
          value={hashInput}
          onChange={(e) => setHashInput(e.target.value)}
          placeholder="Enter text to hash..."
          rows={4}
          spellCheck={false}
          className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
        />

        <div className="space-y-2.5">
          {(
            [
              { label: 'SHA-1', value: hashes.sha1 },
              { label: 'SHA-256', value: hashes.sha256 },
              { label: 'SHA-512', value: hashes.sha512 },
            ] as const
          ).map((item) => (
            <div
              key={item.label}
              className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {item.label}
                </div>
                <div className="break-all font-mono text-xs text-slate-800 dark:text-slate-200">
                  {item.value || '—'}
                </div>
              </div>
              <CopyButton text={item.value} className="shrink-0 self-start sm:self-center" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

