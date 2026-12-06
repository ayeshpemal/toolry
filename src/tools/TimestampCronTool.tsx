import { AlertCircle, Clock } from 'lucide-react';
import { useMemo } from 'react';
import { CopyButton } from '../components/CopyButton';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { describeCron, formatInTimezone, parseTimestampInput } from '../utils/time';

const TIMEZONES = [
  { label: 'Local Browser', tz: Intl.DateTimeFormat().resolvedOptions().timeZone },
  { label: 'UTC', tz: 'UTC' },
  { label: 'New York (ET)', tz: 'America/New_York' },
  { label: 'London (UK)', tz: 'Europe/London' },
  { label: 'Karachi (PKT)', tz: 'Asia/Karachi' },
  { label: 'Tokyo (JST)', tz: 'Asia/Tokyo' },
];

const CRON_PRESETS = [
  { label: 'Every minute', expr: '* * * * *' },
  { label: 'Every 15 mins', expr: '*/15 * * * *' },
  { label: 'Daily 09:00', expr: '0 9 * * *' },
  { label: 'Weekdays 09:00', expr: '0 9 * * 1-5' },
  { label: 'Monthly 1st', expr: '0 0 1 * *' },
];

export function TimestampCronTool() {
  const [tsInput, setTsInput] = useLocalStorage<string>(
    'localtools:time:ts-input',
    String(Math.floor(Date.now() / 1000)),
  );
  const [cronInput, setCronInput] = useLocalStorage<string>(
    'localtools:time:cron-input',
    '0 9 * * 1-5',
  );

  const parsedTs = useMemo(() => parseTimestampInput(tsInput), [tsInput]);
  const cronDesc = useMemo(() => describeCron(cronInput), [cronInput]);

  return (
    <div className="space-y-6">
      {/* Timestamp Converter */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Unix Timestamp Converter
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter Unix seconds, milliseconds, or an ISO/date string.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTsInput(String(Math.floor(Date.now() / 1000)))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
          >
            <Clock className="h-3.5 w-3.5" />
            Use Current Time
          </button>
        </div>

        <input
          type="text"
          value={tsInput}
          onChange={(e) => setTsInput(e.target.value)}
          placeholder="e.g. 1764547200 or 2026-12-01T00:00:00Z"
          spellCheck={false}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
        />

        {parsedTs.error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{parsedTs.error}</span>
          </div>
        )}

        {parsedTs.valid && parsedTs.date && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Unix (Seconds)', value: String(parsedTs.seconds) },
                { label: 'Unix (Milliseconds)', value: String(parsedTs.milliseconds) },
                { label: 'ISO 8601', value: parsedTs.iso ?? '' },
                { label: 'Relative', value: parsedTs.relative ?? '' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {item.label}
                    </div>
                    <div className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {item.value}
                    </div>
                  </div>
                  <CopyButton text={item.value} label="" className="px-2 py-1" />
                </div>
              ))}
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {TIMEZONES.map((zone) => {
                const formatted = formatInTimezone(parsedTs.date!, zone.tz);
                return (
                  <div
                    key={zone.label}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      {zone.label}{' '}
                      <span className="font-mono text-[11px] opacity-75">({zone.tz})</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-900 dark:text-slate-100">
                        {formatted}
                      </span>
                      <CopyButton text={formatted} label="" className="px-2 py-1" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Cron Helper */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Cron Expression Translator
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Translate 5-field cron schedules into plain English.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CRON_PRESETS.map((p) => (
            <button
              key={p.expr}
              type="button"
              onClick={() => setCronInput(p.expr)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 transition hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-indigo-500/60 dark:hover:text-indigo-300"
            >
              {p.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={cronInput}
          onChange={(e) => setCronInput(e.target.value)}
          placeholder="* * * * *"
          spellCheck={false}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm tracking-wider text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
        />

        {cronDesc.error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{cronDesc.error}</span>
          </div>
        )}

        {cronDesc.valid && cronDesc.summary && cronDesc.fields && (
          <div className="space-y-3">
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm font-medium text-indigo-800 dark:text-indigo-200">
              {cronDesc.summary}
            </div>

            <div className="grid gap-2 sm:grid-cols-5">
              {cronDesc.fields.map((f) => (
                <div
                  key={f.label}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {f.label}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                    {f.value}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {f.meaning}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

