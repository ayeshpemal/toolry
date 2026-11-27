import { Download, Plus, Trash2 } from 'lucide-react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { analyzeText } from '../utils/text';

interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

const DEFAULT_NOTES: Note[] = [
  {
    id: 'default-note',
    title: 'Quick Note',
    content: '',
    updatedAt: Date.now(),
  },
];

export function ScratchpadTool() {
  const [notes, setNotes] = useLocalStorage<Note[]>(
    'localtools:scratchpad:notes',
    DEFAULT_NOTES,
  );
  const [activeId, setActiveId] = useLocalStorage<string>(
    'localtools:scratchpad:active',
    DEFAULT_NOTES[0].id,
  );

  const activeNote = notes.find((n) => n.id === activeId) ?? notes[0];
  const stats = analyzeText(activeNote?.content ?? '');

  const updateNote = (patch: Partial<Note>) => {
    if (!activeNote) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeNote.id ? { ...n, ...patch, updatedAt: Date.now() } : n,
      ),
    );
  };

  const addNote = () => {
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: `Note ${notes.length + 1}`,
      content: '',
      updatedAt: Date.now(),
    };
    setNotes((prev) => [...prev, newNote]);
    setActiveId(newNote.id);
  };

  const deleteNote = (id: string) => {
    if (notes.length <= 1) {
      updateNote({ content: '', title: 'Quick Note' });
      return;
    }
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (activeId === id) {
      setActiveId(remaining[0].id);
    }
  };

  const downloadNote = () => {
    if (!activeNote) return;
    const blob = new Blob([activeNote.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNote.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase() || 'note'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {notes.map((note) => {
          const isActive = note.id === activeNote?.id;
          return (
            <button
              key={note.id}
              type="button"
              onClick={() => setActiveId(note.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {note.title || 'Untitled'}
            </button>
          );
        })}
        <button
          type="button"
          onClick={addNote}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1.5 text-xs text-slate-500 transition hover:border-slate-400 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-500 dark:hover:text-slate-200"
        >
          <Plus className="h-3.5 w-3.5" />
          New Note
        </button>
      </div>

      {activeNote && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => updateNote({ title: e.target.value })}
              placeholder="Note title..."
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="flex items-center gap-2">
              <CopyButton text={activeNote.content} />
              <button
                type="button"
                onClick={downloadNote}
                disabled={!activeNote.content}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Export .txt
              </button>
              <button
                type="button"
                onClick={() => deleteNote(activeNote.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {notes.length > 1 ? 'Delete' : 'Clear'}
              </button>
            </div>
          </div>

          <textarea
            value={activeNote.content}
            onChange={(e) => updateNote({ content: e.target.value })}
            placeholder="Write anything here — saved automatically in your browser's localStorage. No login required."
            rows={14}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {stats.words} words · {stats.characters} characters
            </span>
            <span>Stored locally in browser</span>
          </div>
        </div>
      )}
    </div>
  );
}
