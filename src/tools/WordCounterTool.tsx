import { Trash2 } from 'lucide-react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { analyzeText } from '../utils/text';

export function WordCounterTool() {
  const [text, setText] = useLocalStorage<string>('localtools:word-counter:text', '');
  const stats = analyzeText(text);

  const statCards = [
    { label: 'Words', value: stats.words },
    { label: 'Characters', value: stats.characters },
    { label: 'Chars (no spaces)', value: stats.charactersNoSpaces },
    { label: 'Sentences', value: stats.sentences },
    { label: 'Paragraphs', value: stats.paragraphs },
    { label: 'Lines', value: stats.lines },
    { label: 'Reading time', value: `${stats.readingTimeMinutes} min` },
    { label: 'Speaking time', value: `${stats.speakingTimeMinutes} min` },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900/70"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {card.label}
            </div>
            <div className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Auto-saved locally in your browser
          </span>
          <div className="flex items-center gap-2">
            <CopyButton text={text} />
            <button
              type="button"
              onClick={() => setText('')}
              disabled={!text}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type your text here to analyze words, characters, sentences, and reading time..."
          rows={12}
          className="w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
        />
      </div>
    </div>
  );
}
