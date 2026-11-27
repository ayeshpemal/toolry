export interface TextStats {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingTimeMinutes: number;
  speakingTimeMinutes: number;
}

export function analyzeText(text: string): TextStats {
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentences = trimmed
    ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
    : 0;
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
    : 0;
  const lines = text ? text.split(/\r?\n/).length : 0;

  return {
    characters,
    charactersNoSpaces,
    words,
    sentences,
    paragraphs,
    lines,
    readingTimeMinutes: words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0,
    speakingTimeMinutes: words > 0 ? Math.max(1, Math.ceil(words / 130)) : 0,
  };
}

export type CaseFormat =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'constant';

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function convertCase(input: string, format: CaseFormat): string {
  if (!input) return '';

  switch (format) {
    case 'upper':
      return input.toUpperCase();
    case 'lower':
      return input.toLowerCase();
    case 'title':
      return input.replace(/\w\S*/g, (word) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
      );
    case 'sentence':
      return input
        .toLowerCase()
        .replace(/(^\s*\w|[.!?]\s+\w)/g, (match) => match.toUpperCase());
    case 'camel': {
      const words = splitWords(input);
      return words
        .map((w, idx) =>
          idx === 0
            ? w.toLowerCase()
            : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
        )
        .join('');
    }
    case 'pascal':
      return splitWords(input)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('');
    case 'snake':
      return splitWords(input)
        .map((w) => w.toLowerCase())
        .join('_');
    case 'kebab':
      return splitWords(input)
        .map((w) => w.toLowerCase())
        .join('-');
    case 'constant':
      return splitWords(input)
        .map((w) => w.toUpperCase())
        .join('_');
  }
}

export interface DiffLine {
  type: 'equal' | 'added' | 'removed';
  value: string;
  leftLine?: number;
  rightLine?: number;
}

/**
 * Compute a line-by-line LCS diff completely in-memory.
 */
export function computeLineDiff(leftText: string, rightText: string): DiffLine[] {
  const a = leftText.split(/\r?\n/);
  const b = rightText.split(/\r?\n/);
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'equal', value: a[i], leftLine: i + 1, rightLine: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', value: a[i], leftLine: i + 1 });
      i++;
    } else {
      result.push({ type: 'added', value: b[j], rightLine: j + 1 });
      j++;
    }
  }

  while (i < m) {
    result.push({ type: 'removed', value: a[i], leftLine: i + 1 });
    i++;
  }
  while (j < n) {
    result.push({ type: 'added', value: b[j], rightLine: j + 1 });
    j++;
  }

  return result;
}

