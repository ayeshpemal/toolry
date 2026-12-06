# Toolry

**Private, Offline-First Utility Suite** — a fast, zero-login collection of everyday text and developer utilities that run 100% locally in your browser.

## Core Principles

- **100% Client-Side Processing**: Every calculation, transformation, diff, and note stays in your browser. No user input is ever sent to a server.
- **Zero Login Required**: Open the app and start working immediately—no accounts, sign-ups, or tracking.
- **Local Persistence**: Active tool selection, pinned tools, theme preference, sidebar state, and tool inputs are saved automatically in `localStorage` with cross-tab synchronization.

## Features & Included Tools

- **Word & Character Counter**: Real-time word, character (with and without spaces), sentence, paragraph, line counts, plus estimated reading and speaking times.
- **Case Converter**: Instant conversion across `UPPERCASE`, `lowercase`, `Title Case`, `Sentence case`, `camelCase`, `PascalCase`, `snake_case`, `kebab-case`, and `CONSTANT_CASE`.
- **Text Diff Checker**: Line-by-line LCS diff viewer with added/removed line counts, swap inputs, and whitespace comparison toggle.
- **Local Scratchpad**: Multi-note editor persisted in `localStorage` with `.txt` export.
- **JSON Formatter & Converter**: Pretty-print, minify, validate syntax with line/column errors, and convert between JSON, YAML, and CSV.
- **Encoder / Decoder & JWT**: Encode/decode Base64 (text & file), URLs, HTML entities, and inspect JWT headers/payloads locally.
- **Regex Tester**: Live match highlighting, capture group breakdown, flag toggles, and common pattern presets.
- **UUID & Hash Generator**: Batch UUID v4/v7 generation and SHA-1 / SHA-256 / SHA-512 hashing via the Web Crypto API.
- **Timestamp & Cron Helper**: Unix epoch ↔ human-readable dates across timezones, plus a 5-field cron-to-English translator.
- **Workspace Productivity**:
  - Quick tool switcher via `Ctrl+K` / `Cmd+K` Command Palette
  - Pin favorite tools to the sidebar
  - Light, Dark, and System theme support
  - Collapsible sidebar and responsive mobile drawer

## Tech Stack

- **Build Tool**: [Vite](https://vite.dev/)
- **UI Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation & Development

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

## Project Structure

```text
├── index.html                 # App entry HTML & SEO/theme bootstrap
├── public/
│   ├── favicon.svg            # App icon
│   ├── robots.txt             # Search engine crawler rules
│   └── sitemap.xml            # XML sitemap
├── src/
│   ├── App.tsx                # Main layout, sidebar, theme & command palette
│   ├── components/            # Shared UI components (CommandPalette, CopyButton, ToolryLogo)
│   ├── hooks/                 # Custom hooks (useLocalStorage, useTheme)
│   ├── tools/                 # Self-contained tool components & central registry.ts
│   ├── types/                 # TypeScript interfaces (ToolDefinition, ToolCategory)
│   └── utils/                 # Pure utility functions (text analysis, case, LCS diff)
└── plan.md                    # Product vision and multi-phase roadmap
```

## Adding a New Tool

1. Create a new component in `src/tools/` (for example, `MyNewTool.tsx`).
2. Register it in `src/tools/registry.ts` with a unique `id`, `name`, `description`, `category`, `icon`, `keywords`, and `component`.
