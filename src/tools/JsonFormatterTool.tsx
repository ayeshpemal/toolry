import { AlertCircle, CheckCircle2, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  csvToJson,
  formatJson,
  jsonToCsv,
  jsonToYaml,
  yamlToJson,
} from '../utils/json';

type JsonMode = 'pretty-2' | 'pretty-4' | 'minify' | 'json-to-yaml' | 'yaml-to-json' | 'json-to-csv' | 'csv-to-json';

const MODES: { id: JsonMode; label: string }[] = [
  { id: 'pretty-2', label: 'Pretty (2 spaces)' },
  { id: 'pretty-4', label: 'Pretty (4 spaces)' },
  { id: 'minify', label: 'Minify' },
  { id: 'json-to-yaml', label: 'JSON → YAML' },
  { id: 'yaml-to-json', label: 'YAML → JSON' },
  { id: 'json-to-csv', label: 'JSON → CSV' },
  { id: 'csv-to-json', label: 'CSV → JSON' },
];

const SAMPLE_JSON = `{
  "name": "Toolry",
  "version": "0.2.0",
  "offlineFirst": true,
  "tools": [
    { "id": "json-formatter", "category": "Developer & Data" },
    { "id": "regex-tester", "category": "Developer & Data" }
  ]
}`;

export function JsonFormatterTool() {
  const [input, setInput] = useLocalStorage<string>('localtools:json:input', '');
  const [mode, setMode] = useLocalStorage<JsonMode>('localtools:json:mode', 'pretty-2');
  const [copiedError, setCopiedError] = useState(false);

  const result = useMemo(() => {
    if (!input.trim()) {
      return { valid: true, output: '' };
    }

    if (mode === 'pretty-2') return formatJson(input, 'pretty', 2);
    if (mode === 'pretty-4') return formatJson(input, 'pretty', 4);
    if (mode === 'minify') return formatJson(input, 'minify');

    if (mode === 'yaml-to-json') {
      try {
        const parsed = yamlToJson(input);
        return { valid: true, output: JSON.stringify(parsed, null, 2) };
      } catch (err) {
        return {
          valid: false,
          output: '',
          error: err instanceof Error ? err.message : 'Unable to parse YAML',
        };
      }
    }

    if (mode === 'csv-to-json') {
      try {
        const parsed = csvToJson(input);
        return { valid: true, output: JSON.stringify(parsed, null, 2) };
      } catch (err) {
        return {
          valid: false,
          output: '',
          error: err instanceof Error ? err.message : 'Unable to parse CSV',
        };
      }
    }

    const base = formatJson(input, 'pretty', 2);
    if (!base.valid) return base;

    try {
      const parsed = JSON.parse(input);
      if (mode === 'json-to-yaml') {
        return { valid: true, output: jsonToYaml(parsed) };
      }
      return { valid: true, output: jsonToCsv(parsed) };
    } catch (err) {
      return {
        valid: false,
        output: '',
        error: err instanceof Error ? err.message : 'Conversion failed',
      };
    }
  }, [input, mode]);

  const loadSample = () => {
    setMode('pretty-2');
    setInput(SAMPLE_JSON);
    setCopiedError(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sample
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            disabled={!input}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {input.trim() && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
            result.valid
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {result.valid ? (
            <>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Valid input — converted successfully.</span>
            </>
          ) : (
            <>
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1 space-y-0.5">
                <div className="font-medium">
                  Syntax Error
                  {result.line !== undefined && result.column !== undefined
                    ? ` (Line ${result.line}, Column ${result.column})`
                    : ''}
                </div>
                <div className="font-mono text-[11px] opacity-90">{result.error}</div>
              </div>
            </>
          )}
        </div>
      )}

      {copiedError && null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex min-h-8 items-center justify-between">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {mode === 'yaml-to-json'
                ? 'YAML Input'
                : mode === 'csv-to-json'
                  ? 'CSV Input'
                  : 'JSON Input'}
            </label>
            <span className="font-mono text-[11px] text-slate-400">
              {input.length.toLocaleString()} chars
            </span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'yaml-to-json'
                ? 'Paste YAML here...'
                : mode === 'csv-to-json'
                  ? 'Paste CSV with header row here...'
                  : 'Paste JSON here...'
            }
            rows={14}
            spellCheck={false}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>

        <div className="space-y-2">
          <div className="flex min-h-8 items-center justify-between">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Output
            </label>
            <CopyButton text={result.output} />
          </div>
          <textarea
            value={result.output}
            readOnly
            placeholder="Formatted or converted output will appear here..."
            rows={14}
            spellCheck={false}
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-100/70 p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:placeholder-slate-600"
          />
        </div>
      </div>
    </div>
  );
}

