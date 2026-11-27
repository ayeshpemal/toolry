import { CaseSensitive, FileDiff, FileText, StickyNote } from 'lucide-react';
import type { ToolDefinition } from '../types/tool';
import { CaseConverterTool } from './CaseConverterTool';
import { DiffCheckerTool } from './DiffCheckerTool';
import { ScratchpadTool } from './ScratchpadTool';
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
];

