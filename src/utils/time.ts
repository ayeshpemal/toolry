export interface ParsedTimestamp {
  valid: boolean;
  date?: Date;
  seconds?: number;
  milliseconds?: number;
  iso?: string;
  utc?: string;
  relative?: string;
  error?: string;
}

export function formatRelativeTime(date: Date): string {
  const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  const suffix = diffSec >= 0 ? 'from now' : 'ago';

  if (abs < 60) return `${abs} second${abs === 1 ? '' : 's'} ${suffix}`;
  const mins = Math.round(abs / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ${suffix}`;
  const hours = Math.round(abs / 3600);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ${suffix}`;
  const days = Math.round(abs / 86400);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ${suffix}`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ${suffix}`;
  const years = Math.round(days / 365);
  return `${years} year${years === 1 ? '' : 's'} ${suffix}`;
}

export function parseTimestampInput(input: string): ParsedTimestamp {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false };
  }

  let date: Date;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    // Treat 13+ digit numbers (or >= 1e12) as milliseconds, smaller as seconds
    const ms = Math.abs(num) >= 1e12 ? num : num * 1000;
    date = new Date(ms);
  } else {
    date = new Date(trimmed);
  }

  if (Number.isNaN(date.getTime())) {
    return {
      valid: false,
      error: 'Enter a Unix timestamp (seconds or ms) or a valid ISO/date string.',
    };
  }

  return {
    valid: true,
    date,
    seconds: Math.floor(date.getTime() / 1000),
    milliseconds: date.getTime(),
    iso: date.toISOString(),
    utc: date.toUTCString(),
    relative: formatRelativeTime(date),
  };
}

export function formatInTimezone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    }).format(date);
  } catch {
    return 'Unsupported timezone';
  }
}

export interface CronFieldInfo {
  label: string;
  value: string;
  meaning: string;
}

export interface CronDescription {
  valid: boolean;
  summary?: string;
  fields?: CronFieldInfo[];
  error?: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function describeField(
  raw: string,
  unit: string,
  names?: string[],
): string {
  if (raw === '*') return `every ${unit}`;
  if (raw.startsWith('*/')) {
    const step = raw.slice(2);
    return `every ${step} ${unit}${step === '1' ? '' : 's'}`;
  }

  const mapToken = (tok: string) => {
    if (!names) return tok;
    const idx = Number(tok);
    return !Number.isNaN(idx) && names[idx] ? names[idx] : tok;
  };

  if (raw.includes(',')) {
    return `at ${unit}s ${raw.split(',').map(mapToken).join(', ')}`;
  }
  if (raw.includes('-')) {
    const [rangePart, stepPart] = raw.split('/');
    const [start, end] = rangePart.split('-');
    const base = `${mapToken(start)} through ${mapToken(end)}`;
    return stepPart ? `every ${stepPart} ${unit}s from ${base}` : `${base}`;
  }
  return `at ${unit} ${mapToken(raw)}`;
}

export function describeCron(expr: string): CronDescription {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return {
      valid: false,
      error: 'Standard cron expressions must have 5 space-separated fields: minute hour day-of-month month day-of-week.',
    };
  }

  const [min, hour, dom, month, dow] = parts;
  const fields: CronFieldInfo[] = [
    { label: 'Minute', value: min, meaning: describeField(min, 'minute') },
    { label: 'Hour', value: hour, meaning: describeField(hour, 'hour') },
    { label: 'Day of Month', value: dom, meaning: describeField(dom, 'day') },
    {
      label: 'Month',
      value: month,
      meaning: describeField(month, 'month', ['', ...MONTHS]),
    },
    {
      label: 'Day of Week',
      value: dow,
      meaning: describeField(dow, 'weekday', DAYS),
    },
  ];

  // Build concise English summary
  let summary = '';
  if (min === '*' && hour === '*' && dom === '*' && month === '*' && dow === '*') {
    summary = 'Every minute';
  } else if (min.startsWith('*/') && hour === '*' && dom === '*' && month === '*' && dow === '*') {
    summary = `Every ${min.slice(2)} minutes`;
  } else if (/^\d+$/.test(min) && /^\d+$/.test(hour) && dom === '*' && month === '*' && dow === '*') {
    summary = `Daily at ${hour.padStart(2, '0')}:${min.padStart(2, '0')}`;
  } else if (/^\d+$/.test(min) && hour === '*' && dom === '*' && month === '*' && dow === '*') {
    summary = `Every hour at minute ${min.padStart(2, '0')}`;
  } else {
    const timePart =
      /^\d+$/.test(min) && /^\d+$/.test(hour)
        ? `At ${hour.padStart(2, '0')}:${min.padStart(2, '0')}`
        : `${fields[0].meaning}, ${fields[1].meaning}`;
    const dateParts = [
      dom !== '*' ? `on day ${dom} of the month` : '',
      month !== '*' ? `in ${fields[3].meaning}` : '',
      dow !== '*' ? `on ${fields[4].meaning}` : '',
    ].filter(Boolean);
    summary = [timePart, ...dateParts].join(', ');
    summary = summary.charAt(0).toUpperCase() + summary.slice(1);
  }

  return { valid: true, summary, fields };
}

