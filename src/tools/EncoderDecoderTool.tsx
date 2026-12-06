import { AlertCircle, ArrowLeftRight, FileUp, ShieldAlert, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  decodeBase64,
  decodeHtmlEntities,
  decodeJwt,
  encodeBase64,
  encodeHtmlEntities,
} from '../utils/encoding';

type EncoderTab = 'base64' | 'url' | 'html' | 'jwt';
type Direction = 'encode' | 'decode';

const TABS: { id: EncoderTab; label: string }[] = [
  { id: 'base64', label: 'Base64' },
  { id: 'url', label: 'URL Encode' },
  { id: 'html', label: 'HTML Entities' },
  { id: 'jwt', label: 'JWT Inspector' },
];

export function EncoderDecoderTool() {
  const [tab, setTab] = useLocalStorage<EncoderTab>('localtools:encoder:tab', 'base64');
  const [direction, setDirection] = useLocalStorage<Direction>(
    'localtools:encoder:dir',
    'encode',
  );
  const [urlSafeBase64, setUrlSafeBase64] = useLocalStorage<boolean>(
    'localtools:encoder:b64-urlsafe',
    false,
  );
  const [input, setInput] = useLocalStorage<string>('localtools:encoder:input', '');
  const [fileName, setFileName] = useState<string>('');

  const { output, error } = useMemo(() => {
    if (tab === 'jwt' || !input) {
      return { output: '', error: undefined };
    }
    try {
      if (tab === 'base64') {
        return {
          output:
            direction === 'encode'
              ? encodeBase64(input, urlSafeBase64)
              : decodeBase64(input),
        };
      }
      if (tab === 'url') {
        return {
          output:
            direction === 'encode'
              ? encodeURIComponent(input)
              : decodeURIComponent(input),
        };
      }
      return {
        output:
          direction === 'encode'
            ? encodeHtmlEntities(input)
            : decodeHtmlEntities(input),
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Unable to transform input.',
      };
    }
  }, [tab, direction, urlSafeBase64, input]);

  const jwtResult = useMemo(() => {
    if (tab !== 'jwt') return null;
    return decodeJwt(input);
  }, [tab, input]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64Part = result.includes(',') ? result.split(',')[1] : result;
      setDirection('decode');
      setInput(base64Part);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const swap = () => {
    if (!output || error) return;
    setDirection((prev) => (prev === 'encode' ? 'decode' : 'encode'));
    setInput(output);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab !== 'jwt' && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
              {(['encode', 'decode'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirection(dir)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition ${
                    direction === dir
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          )}

          {tab === 'base64' && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <FileUp className="h-3.5 w-3.5" />
              <span>File → Base64</span>
              <input type="file" onChange={handleFileUpload} className="hidden" />
            </label>
          )}

          {tab !== 'jwt' && (
            <button
              type="button"
              onClick={swap}
              disabled={!output || Boolean(error)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Swap
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setInput('');
              setFileName('');
            }}
            disabled={!input}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {tab === 'base64' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={urlSafeBase64}
              onChange={(e) => setUrlSafeBase64(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 bg-white text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900"
            />
            URL-safe Base64 (`-` and `_`, no `=` padding)
          </label>
          {fileName && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Loaded file: <span className="font-mono">{fileName}</span>
            </span>
          )}
        </div>
      )}

      {tab === 'jwt' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Decoded locally in your browser. Signatures are not verified—never trust unverified JWT claims on a server.
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              JWT Token
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste JWT (eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)"
              rows={4}
              spellCheck={false}
              className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
            />
          </div>

          {jwtResult?.error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{jwtResult.error}</span>
            </div>
          )}

          {jwtResult?.valid && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Header
                  </span>
                  <CopyButton text={JSON.stringify(jwtResult.header, null, 2)} />
                </div>
                <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                  {JSON.stringify(jwtResult.header, null, 2)}
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Payload
                    </span>
                    {jwtResult.isExpired !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          jwtResult.isExpired
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        }`}
                      >
                        {jwtResult.isExpired ? 'Expired' : 'Active'}
                      </span>
                    )}
                  </div>
                  <CopyButton text={JSON.stringify(jwtResult.payload, null, 2)} />
                </div>
                <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                  {JSON.stringify(jwtResult.payload, null, 2)}
                </pre>
                {(jwtResult.issuedAt || jwtResult.expiresAt) && (
                  <div className="space-y-1 rounded-lg border border-slate-200 bg-slate-100/70 px-3 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    {jwtResult.issuedAt && <div>Issued (iat): {jwtResult.issuedAt}</div>}
                    {jwtResult.expiresAt && <div>Expires (exp): {jwtResult.expiresAt}</div>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="flex min-h-8 items-center justify-between">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Input ({direction === 'encode' ? 'Plain' : 'Encoded'})
                </label>
              </div>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter text to process..."
                rows={10}
                spellCheck={false}
                className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>

            <div className="space-y-2">
              <div className="flex min-h-8 items-center justify-between">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Output ({direction === 'encode' ? 'Encoded' : 'Decoded'})
                </label>
                <CopyButton text={output} />
              </div>
              <textarea
                value={output}
                readOnly
                placeholder="Result will appear here..."
                rows={10}
                spellCheck={false}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-100/70 p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:placeholder-slate-600"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

