export interface RegexMatch {
  index: number;
  length: number;
  match: string;
  captures: (string | undefined)[];
  namedGroups: Record<string, string | undefined>;
}

export interface RegexSegment {
  text: string;
  isMatch: boolean;
  matchIndex?: number;
}

export interface RegexRunResult {
  valid: boolean;
  error?: string;
  matches: RegexMatch[];
  segments: RegexSegment[];
}

export interface RegexPreset {
  id: string;
  label: string;
  pattern: string;
  flags: string;
  sample: string;
}

export const REGEX_PRESETS: RegexPreset[] = [
  {
    id: 'email',
    label: 'Email Address',
    pattern: '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})',
    flags: 'g',
    sample: 'Contact support@toolry.ayesha.live or hello@example.com for details.',
  },
  {
    id: 'url',
    label: 'HTTP(S) URL',
    pattern: 'https?:\\/\\/([^\\s/$.?#]+\\.[^\\s]*)',
    flags: 'gi',
    sample: 'Visit https://toolry.ayesha.live/docs or http://localhost:5173/test.',
  },
  {
    id: 'ipv4',
    label: 'IPv4 Address',
    pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b',
    flags: 'g',
    sample: 'Server 192.168.1.100 forwarded traffic to 10.0.0.1 and 127.0.0.1.',
  },
  {
    id: 'iso-date',
    label: 'ISO Date (YYYY-MM-DD)',
    pattern: '(\\d{4})-(\\d{2})-(\\d{2})',
    flags: 'g',
    sample: 'Releases scheduled for 2026-12-01 and 2027-01-15.',
  },
  {
    id: 'hex-color',
    label: 'Hex Color',
    pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b',
    flags: 'g',
    sample: 'Primary: #6366f1, Surface: #0f172a, Accent: #38bdf8.',
  },
  {
    id: 'uuid',
    label: 'UUID',
    pattern: '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',
    flags: 'gi',
    sample: 'Request ID: 550e8400-e29b-41d4-a716-446655440000 completed.',
  },
];

export function runRegex(pattern: string, flags: string, text: string): RegexRunResult {
  if (!pattern) {
    return {
      valid: true,
      matches: [],
      segments: text ? [{ text, isMatch: false }] : [],
    };
  }

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid regular expression',
      matches: [],
      segments: text ? [{ text, isMatch: false }] : [],
    };
  }

  const matches: RegexMatch[] = [];
  if (flags.includes('g')) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      matches.push({
        index: m.index,
        length: m[0].length,
        match: m[0],
        captures: m.slice(1),
        namedGroups: m.groups ? { ...m.groups } : {},
      });
      if (m[0].length === 0) {
        regex.lastIndex++;
      }
      if (matches.length >= 1000) break;
    }
  } else {
    const m = regex.exec(text);
    if (m) {
      matches.push({
        index: m.index,
        length: m[0].length,
        match: m[0],
        captures: m.slice(1),
        namedGroups: m.groups ? { ...m.groups } : {},
      });
    }
  }

  const segments: RegexSegment[] = [];
  let cursor = 0;
  matches.forEach((m, idx) => {
    if (m.index > cursor) {
      segments.push({ text: text.slice(cursor, m.index), isMatch: false });
    }
    if (m.length > 0) {
      segments.push({
        text: text.slice(m.index, m.index + m.length),
        isMatch: true,
        matchIndex: idx,
      });
      cursor = m.index + m.length;
    }
  });
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isMatch: false });
  }

  return { valid: true, matches, segments };
}

