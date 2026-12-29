import {
  Bell,
  BellOff,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

type ToolMode = 'pomodoro' | 'stopwatch';
type TimerPhase = 'focus' | 'short' | 'long';

interface SessionRecord {
  id: string;
  phase: TimerPhase;
  label: string;
  minutes: number;
  completedAt: string;
}

interface LapRecord {
  id: number;
  splitMs: number;
  totalMs: number;
}

const PHASE_LABELS: Record<TimerPhase, string> = {
  focus: 'Focus',
  short: 'Short Break',
  long: 'Long Break',
};

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatStopwatch(ms: number): string {
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const min = totalMin % 60;
  const hr = Math.floor(totalMin / 60);
  const base = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  return hr > 0 ? `${String(hr).padStart(2, '0')}:${base}` : base;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  } catch {
    // Ignore audio errors
  }
}

export function PomodoroTimerTool() {
  const [toolMode, setToolMode] = useLocalStorage<ToolMode>('localtools:pomo:mode', 'pomodoro');

  // Pomodoro state
  const [durations, setDurations] = useLocalStorage<Record<TimerPhase, number>>(
    'localtools:pomo:durations',
    { focus: 25, short: 5, long: 15 },
  );
  const [phase, setPhase] = useLocalStorage<TimerPhase>('localtools:pomo:phase', 'focus');
  const [taskLabel, setTaskLabel] = useLocalStorage<string>('localtools:pomo:task', '');
  const [soundEnabled, setSoundEnabled] = useLocalStorage<boolean>('localtools:pomo:sound', true);
  const [notifyEnabled, setNotifyEnabled] = useLocalStorage<boolean>(
    'localtools:pomo:notify',
    false,
  );
  const [history, setHistory] = useLocalStorage<SessionRecord[]>('localtools:pomo:history', []);

  const [secondsLeft, setSecondsLeft] = useState<number>(durations[phase] * 60);
  const [isRunning, setIsRunning] = useState(false);

  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [laps, setLaps] = useState<LapRecord[]>([]);
  const swStartRef = useRef<number>(0);
  const swBaseRef = useRef<number>(0);

  const totalPhaseSeconds = durations[phase] * 60;
  const progressPct =
    totalPhaseSeconds > 0
      ? Math.min(100, Math.max(0, ((totalPhaseSeconds - secondsLeft) / totalPhaseSeconds) * 100))
      : 0;

  const completePhase = useCallback(() => {
    setIsRunning(false);
    if (soundEnabled) playChime();

    if (notifyEnabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(`${PHASE_LABELS[phase]} complete!`, {
        body: taskLabel ? `Finished: ${taskLabel}` : 'Time to switch gears.',
      });
    }

    const record: SessionRecord = {
      id: `${Date.now()}`,
      phase,
      label: taskLabel.trim() || PHASE_LABELS[phase],
      minutes: durations[phase],
      completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setHistory((prev) => [record, ...prev].slice(0, 30));
  }, [durations, notifyEnabled, phase, setHistory, soundEnabled, taskLabel]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          completePhase();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [completePhase, isRunning]);

  // Sync stopwatch with requestAnimationFrame
  useEffect(() => {
    if (!swRunning) return;
    let rafId = 0;
    const tick = () => {
      setSwElapsed(swBaseRef.current + (performance.now() - swStartRef.current));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [swRunning]);

  const switchPhase = (next: TimerPhase) => {
    setIsRunning(false);
    setPhase(next);
    setSecondsLeft(durations[next] * 60);
  };

  const updateDuration = (p: TimerPhase, value: number) => {
    const mins = Math.max(1, Math.min(120, Math.round(value || 1)));
    setDurations((prev) => ({ ...prev, [p]: mins }));
    if (p === phase && !isRunning) {
      setSecondsLeft(mins * 60);
    }
  };

  const toggleNotifications = async () => {
    if (notifyEnabled) {
      setNotifyEnabled(false);
      return;
    }
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'granted') {
      setNotifyEnabled(true);
    } else if (Notification.permission !== 'denied') {
      const res = await Notification.requestPermission();
      setNotifyEnabled(res === 'granted');
    }
  };

  const toggleStopwatch = () => {
    if (swRunning) {
      swBaseRef.current += performance.now() - swStartRef.current;
      setSwRunning(false);
    } else {
      swStartRef.current = performance.now();
      setSwRunning(true);
    }
  };

  const resetStopwatch = () => {
    setSwRunning(false);
    swBaseRef.current = 0;
    setSwElapsed(0);
    setLaps([]);
  };

  const recordLap = () => {
    const total = swElapsed;
    const prevTotal = laps[0]?.totalMs ?? 0;
    setLaps((prev) => [{ id: prev.length + 1, splitMs: total - prevTotal, totalMs: total }, ...prev]);
  };

  const focusCount = history.filter((h) => h.phase === 'focus').length;

  return (
    <div className="space-y-6">
      {/* Mode Switch */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {(
          [
            ['pomodoro', 'Pomodoro Timer'],
            ['stopwatch', 'Stopwatch'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setToolMode(id)}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition ${
              toolMode === id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {toolMode === 'pomodoro' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Timer Card */}
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                {(['focus', 'short', 'long'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => switchPhase(p)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                      phase === p
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {PHASE_LABELS[p]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  title={soundEnabled ? 'Mute chime' : 'Enable chime'}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleNotifications}
                  title={notifyEnabled ? 'Disable notifications' : 'Enable browser notifications'}
                  className={`rounded-lg border p-2 transition ${
                    notifyEnabled
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {notifyEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center py-4">
              <div className="font-mono text-6xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-7xl">
                {formatClock(secondsLeft)}
              </div>
              <div className="mt-4 h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-indigo-600 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <input
              type="text"
              value={taskLabel}
              onChange={(e) => setTaskLabel(e.target.value)}
              placeholder="What are you focusing on? (optional)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />

            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) setSecondsLeft(durations[phase] * 60);
                  setIsRunning((r) => !r);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(durations[phase] * 60);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>

            {/* Interval Settings */}
            <div className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              {(['focus', 'short', 'long'] as const).map((p) => (
                <label key={p} className="space-y-1 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {PHASE_LABELS[p]} (min)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={durations[p]}
                    onChange={(e) => updateDuration(p, Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Session History */}
          <section className="flex flex-col space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Session History
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {focusCount} focus {focusCount === 1 ? 'session' : 'sessions'} completed locally
                </p>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-rose-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 dark:border-slate-800">
                Complete a timer interval to see your session log here.
              </div>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {history.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                        {rec.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {PHASE_LABELS[rec.phase]} · {rec.minutes}m
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {rec.completedAt}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Stopwatch */
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex flex-col items-center py-4">
            <div className="font-mono text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-7xl">
              {formatStopwatch(swElapsed)}
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={toggleStopwatch}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              {swRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {swRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={recordLap}
              disabled={swElapsed === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Flag className="h-4 w-4" />
              Lap
            </button>
            <button
              type="button"
              onClick={resetStopwatch}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>

          {laps.length > 0 && (
            <div className="mx-auto max-h-64 max-w-md overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">Lap</th>
                    <th className="px-3 py-2 font-medium">Split</th>
                    <th className="px-3 py-2 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono dark:divide-slate-800">
                  {laps.map((lap) => (
                    <tr key={lap.id}>
                      <td className="px-3 py-2 text-slate-500">#{lap.id}</td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                        +{formatStopwatch(lap.splitMs)}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-300">
                        {formatStopwatch(lap.totalMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

