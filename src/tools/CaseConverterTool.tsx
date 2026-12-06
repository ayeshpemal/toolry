import { Trash2 } from 'lucide-react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { type CaseFormat, convertCase } from '../utils/text';

const FORMATS: { id: CaseFormat; label: string; example: string }[] = [
  { id: 'upper', label: 'UPPERCASE', example: 'HELLO WORLD' },
  { id: 'lower', label: 'lowercase', example: 'hello world' },
  { id: 'title', label: 'Title Case', example: 'Hello World' },
  { id: 'sentence', label: 'Sentence case', example: 'Hello world' },
  { id: 'camel', label: 'camelCase', example: 'helloWorld' },
  { id: 'pascal', label: 'PascalCase', example: 'HelloWorld' },
  { id: 'snake', label: 'snake_case', example: 'hello_world' },
  { id: 'kebab', label: 'kebab-case', example: 'hello-world' },
  { id: 'constant', label: 'CONSTANT_CASE', example: 'HELLO_WORLD' },
];

export function CaseConverterTool() {
  const [input, setInput] = useLocalStorage<string>('localtools:case-converter:input', '');
  const [format, setFormat] = useLocalStorage<CaseFormat>(
    'localtools:case-converter:format',
    'title',
  );

  const output = convertCase(input, format);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {FORMATS.map((f) => {
          const active = format === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f.id)}
              className={`rounded-lg border px-3 py-2 text-left transition ${
                active
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800/80'
              }`}
            >
              <div className="text-xs font-semibold">{f.label}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {f.example}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex min-h-8 items-center justify-between">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Input
            </label>
            <button
              type="button"
              onClick={() => setInput('')}
              disabled={!input}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-rose-600 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter text to convert..."
            rows={10}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>

        <div className="space-y-2">
          <div className="flex min-h-8 items-center justify-between">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Converted Output
            </label>
            <CopyButton text={output} />
          </div>
          <textarea
            value={output}
            readOnly
            placeholder="Converted text will appear here..."
            rows={10}
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-100/70 p-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:placeholder-slate-600"
          />
        </div>
      </div>
    </div>
  );
}
