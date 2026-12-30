import type { ComponentType } from 'react';
import {
  ArrowLeftRight,
  Binary,
  Braces,
  CaseSensitive,
  Clock,
  FileDiff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Palette,
  QrCode,
  Regex,
  ShieldCheck,
  StickyNote,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import type { ToolDefinition, ToolMetadata } from '../types/tool';
import metadataList from './metadata.json';
import { CaseConverterTool } from './CaseConverterTool';
import { ColorPickerTool } from './ColorPickerTool';
import { DiffCheckerTool } from './DiffCheckerTool';
import { EncoderDecoderTool } from './EncoderDecoderTool';
import { ImageCompressorTool } from './ImageCompressorTool';
import { JsonFormatterTool } from './JsonFormatterTool';
import { PasswordGeneratorTool } from './PasswordGeneratorTool';
import { PomodoroTimerTool } from './PomodoroTimerTool';
import { QrCodeTool } from './QrCodeTool';
import { RegexTesterTool } from './RegexTesterTool';
import { ScratchpadTool } from './ScratchpadTool';
import { TimestampCronTool } from './TimestampCronTool';
import { UnitConverterTool } from './UnitConverterTool';
import { UuidHashTool } from './UuidHashTool';
import { WordCounterTool } from './WordCounterTool';

const TOOL_BINDINGS: Record<string, { icon: LucideIcon; component: ComponentType }> = {
  'word-counter': { icon: FileText, component: WordCounterTool },
  'case-converter': { icon: CaseSensitive, component: CaseConverterTool },
  'diff-checker': { icon: FileDiff, component: DiffCheckerTool },
  scratchpad: { icon: StickyNote, component: ScratchpadTool },
  'json-formatter': { icon: Braces, component: JsonFormatterTool },
  'encoder-decoder': { icon: Binary, component: EncoderDecoderTool },
  'regex-tester': { icon: Regex, component: RegexTesterTool },
  'uuid-hash': { icon: KeyRound, component: UuidHashTool },
  'timestamp-cron': { icon: Clock, component: TimestampCronTool },
  'image-compressor': { icon: ImageIcon, component: ImageCompressorTool },
  'color-picker': { icon: Palette, component: ColorPickerTool },
  'qr-generator': { icon: QrCode, component: QrCodeTool },
  'unit-converter': { icon: ArrowLeftRight, component: UnitConverterTool },
  'password-generator': { icon: ShieldCheck, component: PasswordGeneratorTool },
  'pomodoro-timer': { icon: Timer, component: PomodoroTimerTool },
};

export const TOOLS: ToolDefinition[] = (metadataList as ToolMetadata[]).map((meta) => {
  const binding = TOOL_BINDINGS[meta.id];
  if (!binding) {
    throw new Error(`Missing component binding for tool "${meta.id}"`);
  }
  return {
    ...meta,
    icon: binding.icon,
    component: binding.component,
  };
});

export function getToolPath(id: string): string {
  return `/tools/${id}`;
}
