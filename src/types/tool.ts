import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

export type ToolCategory =
  | 'Text & Writing'
  | 'Developer & Data'
  | 'Image & Design'
  | 'Converters & Productivity';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolMetadata {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  keywords: string[];
  seoTitle: string;
  seoDescription: string;
  features: string[];
  faqs: ToolFaq[];
}

export interface ToolDefinition extends ToolMetadata {
  icon: LucideIcon;
  component: ComponentType;
}

