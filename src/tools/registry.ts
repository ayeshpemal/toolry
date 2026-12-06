import {
  Binary,
  Braces,
  CaseSensitive,
  Clock,
  FileDiff,
  FileText,
  KeyRound,
  Regex,
  StickyNote,
} from 'lucide-react';
import type { ToolDefinition } from '../types/tool';
import { CaseConverterTool } from './CaseConverterTool';
import { DiffCheckerTool } from './DiffCheckerTool';
import { EncoderDecoderTool } from './EncoderDecoderTool';
import { JsonFormatterTool } from './JsonFormatterTool';
import { RegexTesterTool } from './RegexTesterTool';
import { ScratchpadTool } from './ScratchpadTool';
import { TimestampCronTool } from './TimestampCronTool';
import { UuidHashTool } from './UuidHashTool';
import { WordCounterTool } from './WordCounterTool';

export const TOOLS: ToolDefinition[] = [
  {
    id: 'word-counter',
    name: 'Word & Character Counter',
    description: 'Count words, characters, sentences, paragraphs, and reading time.',
    category: 'Text & Writing',
    icon: FileText,
    keywords: ['word', 'character', 'count', 'reading time', 'stats', 'text'],
    component: WordCounterTool,
  },
  {
    id: 'case-converter',
    name: 'Case Converter',
    description: 'Transform text between UPPER, lower, Title, camelCase, snake_case, and more.',
    category: 'Text & Writing',
    icon: CaseSensitive,
    keywords: ['case', 'camel', 'snake', 'kebab', 'upper', 'lower', 'title'],
    component: CaseConverterTool,
  },
  {
    id: 'diff-checker',
    name: 'Text Diff Checker',
    description: 'Compare two blocks of text line-by-line to spot additions and removals.',
    category: 'Text & Writing',
    icon: FileDiff,
    keywords: ['diff', 'compare', 'text', 'changes', 'merge'],
    component: DiffCheckerTool,
  },
  {
    id: 'scratchpad',
    name: 'Local Scratchpad',
    description: 'Multi-note scratchpad saved automatically in your browser localStorage.',
    category: 'Text & Writing',
    icon: StickyNote,
    keywords: ['notes', 'scratchpad', 'pad', 'memo', 'write', 'draft'],
    component: ScratchpadTool,
  },
  {
    id: 'json-formatter',
    name: 'JSON Formatter & Converter',
    description: 'Pretty-print, minify, validate JSON, and convert to/from YAML and CSV.',
    category: 'Developer & Data',
    icon: Braces,
    keywords: ['json', 'yaml', 'csv', 'format', 'minify', 'validate', 'pretty'],
    component: JsonFormatterTool,
  },
  {
    id: 'encoder-decoder',
    name: 'Encoder / Decoder & JWT',
    description: 'Encode/decode Base64 (text & file), URLs, HTML entities, and inspect JWTs.',
    category: 'Developer & Data',
    icon: Binary,
    keywords: ['base64', 'url', 'html', 'jwt', 'encode', 'decode', 'token'],
    component: EncoderDecoderTool,
  },
  {
    id: 'regex-tester',
    name: 'Regex Tester',
    description: 'Test regular expressions with live match highlights, capture groups, and presets.',
    category: 'Developer & Data',
    icon: Regex,
    keywords: ['regex', 'regexp', 'pattern', 'match', 'capture', 'test'],
    component: RegexTesterTool,
  },
  {
    id: 'uuid-hash',
    name: 'UUID & Hash Generator',
    description: 'Generate UUID v4/v7 and compute SHA-1, SHA-256, and SHA-512 hashes locally.',
    category: 'Developer & Data',
    icon: KeyRound,
    keywords: ['uuid', 'v4', 'v7', 'hash', 'sha1', 'sha256', 'sha512', 'crypto'],
    component: UuidHashTool,
  },
  {
    id: 'timestamp-cron',
    name: 'Timestamp & Cron Helper',
    description: 'Convert Unix timestamps across timezones and translate cron expressions to English.',
    category: 'Developer & Data',
    icon: Clock,
    keywords: ['timestamp', 'unix', 'epoch', 'timezone', 'cron', 'schedule', 'date'],
    component: TimestampCronTool,
  },
];
