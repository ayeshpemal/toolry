export interface JsonFormatResult {
  valid: boolean;
  output: string;
  error?: string;
  line?: number;
  column?: number;
}

function getLineColFromPos(text: string, pos: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(pos, text.length));
  const before = text.slice(0, clamped);
  const lines = before.split(/\r?\n/);
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1,
  };
}

export function formatJson(
  input: string,
  mode: 'pretty' | 'minify',
  indent = 2,
): JsonFormatResult {
  if (!input.trim()) {
    return { valid: true, output: '' };
  }

  try {
    const parsed = JSON.parse(input);
    const output =
      mode === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
    return { valid: true, output };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON';
    const posMatch = message.match(/position\s+(\d+)/i);
    const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);

    let line: number | undefined;
    let column: number | undefined;

    if (lineColMatch) {
      line = Number(lineColMatch[1]);
      column = Number(lineColMatch[2]);
    } else if (posMatch) {
      const loc = getLineColFromPos(input, Number(posMatch[1]));
      line = loc.line;
      column = loc.column;
    }

    return { valid: false, output: '', error: message, line, column };
  }
}

function formatYamlScalar(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  const str = String(value);
  if (
    str === '' ||
    str === 'true' ||
    str === 'false' ||
    str === 'null' ||
    /[:#\[\]{}&*!|>'"%@`]|^\s|\s$/.test(str) ||
    !Number.isNaN(Number(str))
  ) {
    return JSON.stringify(str);
  }
  return str;
}

export function jsonToYaml(value: unknown, level = 0): string {
  const pad = '  '.repeat(level);
  if (value === null || typeof value !== 'object') {
    return formatYamlScalar(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const nested = jsonToYaml(item, level + 1);
          if (Array.isArray(item) && item.length === 0) return `${pad}- []`;
          if (!Array.isArray(item) && Object.keys(item).length === 0) return `${pad}- {}`;
          return `${pad}-\n${nested}`;
        }
        return `${pad}- ${formatYamlScalar(item)}`;
      })
      .join('\n');
  }

  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return '{}';

  return entries
    .map(([key, val]) => {
      const safeKey = /[:#\s\[\]{},"']/.test(key) ? JSON.stringify(key) : key;
      if (val !== null && typeof val === 'object') {
        if (Array.isArray(val) && val.length === 0) return `${pad}${safeKey}: []`;
        if (!Array.isArray(val) && Object.keys(val).length === 0) return `${pad}${safeKey}: {}`;
        return `${pad}${safeKey}:\n${jsonToYaml(val, level + 1)}`;
      }
      return `${pad}${safeKey}: ${formatYamlScalar(val)}`;
    })
    .join('\n');
}

function parseYamlScalar(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === 'null' || trimmed === '~') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === '[]') return [];
  if (trimmed === '{}') return {};
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    if (trimmed.startsWith('"')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return trimmed.slice(1, -1);
      }
    }
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

export function yamlToJson(yamlText: string): unknown {
  const lines = yamlText
    .split(/\r?\n/)
    .map((raw) => {
      const stripped = raw.replace(/\s+#.*$/, '');
      const indent = stripped.search(/\S/);
      return {
        indent: indent === -1 ? 0 : indent,
        content: stripped.trim(),
      };
    })
    .filter((l) => l.content.length > 0 && !l.content.startsWith('#'));

  if (lines.length === 0) return null;

  let index = 0;

  function parseBlock(minIndent: number): unknown {
    const first = lines[index];
    if (!first) return null;

    if (first.content.startsWith('- ') || first.content === '-') {
      const arr: unknown[] = [];
      const listIndent = first.indent;
      while (index < lines.length) {
        const line = lines[index];
        if (line.indent < listIndent) break;
        if (line.indent > listIndent) break;
        if (!(line.content.startsWith('- ') || line.content === '-')) break;

        const rest = line.content.slice(1).trim();
        index++;

        if (!rest) {
          if (index < lines.length && lines[index].indent > listIndent) {
            arr.push(parseBlock(lines[index].indent));
          } else {
            arr.push(null);
          }
        } else if (rest.includes(': ') || rest.endsWith(':')) {
          const obj: Record<string, unknown> = {};
          const colonIdx = rest.indexOf(':');
          const key = rest.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '');
          const valPart = rest.slice(colonIdx + 1).trim();
          if (valPart) {
            obj[key] = parseYamlScalar(valPart);
          } else if (index < lines.length && lines[index].indent > listIndent) {
            obj[key] = parseBlock(lines[index].indent);
          } else {
            obj[key] = null;
          }
          if (index < lines.length && lines[index].indent > listIndent) {
            const extra = parseBlock(lines[index].indent);
            if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
              Object.assign(obj, extra);
            }
          }
          arr.push(obj);
        } else {
          arr.push(parseYamlScalar(rest));
        }
      }
      return arr;
    }

    const obj: Record<string, unknown> = {};
    const objIndent = first.indent;
    while (index < lines.length) {
      const line = lines[index];
      if (line.indent < minIndent || line.indent < objIndent) break;
      if (line.content.startsWith('- ') || line.content === '-') break;

      const colonIdx = line.content.indexOf(':');
      if (colonIdx === -1) {
        index++;
        continue;
      }

      const key = line.content.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '');
      const valPart = line.content.slice(colonIdx + 1).trim();
      index++;

      if (valPart) {
        obj[key] = parseYamlScalar(valPart);
      } else if (index < lines.length && lines[index].indent > line.indent) {
        obj[key] = parseBlock(lines[index].indent);
      } else {
        obj[key] = null;
      }
    }
    return obj;
  }

  return parseBlock(lines[0].indent);
}

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function jsonToCsv(value: unknown): string {
  const rows = Array.isArray(value) ? value : [value];
  if (rows.length === 0) return '';

  if (rows.every((r) => r !== null && typeof r === 'object' && !Array.isArray(r))) {
    const headers: string[] = [];
    for (const row of rows as Record<string, unknown>[]) {
      for (const key of Object.keys(row)) {
        if (!headers.includes(key)) headers.push(key);
      }
    }
    const headerLine = headers.map(escapeCsvCell).join(',');
    const bodyLines = (rows as Record<string, unknown>[]).map((row) =>
      headers.map((h) => escapeCsvCell(row[h])).join(','),
    );
    return [headerLine, ...bodyLines].join('\n');
  }

  return rows
    .map((row) => (Array.isArray(row) ? row.map(escapeCsvCell).join(',') : escapeCsvCell(row)))
    .join('\n');
}

export function csvToJson(csvText: string): Record<string, string>[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (char === '\r' && next === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i++;
    } else if (char === '\n' || char === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  const nonEmpty = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmpty.length < 2) return [];

  const headers = nonEmpty[0].map((h) => h.trim());
  return nonEmpty.slice(1).map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header || `column_${idx + 1}`] = row[idx] ?? '';
    });
    return obj;
  });
}

