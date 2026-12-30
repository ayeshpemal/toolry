import {
  ChevronDown,
  ChevronUp,
  Lock,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { ToolryLogo } from './components/ToolryLogo';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useTheme } from './hooks/useTheme';
import { useToolSeo } from './hooks/useToolSeo';
import { getToolPath, TOOLS } from './tools/registry';

function getToolIdFromPath(pathname: string): string | null {
  const match = pathname.replace(/\/+$/, '').match(/^\/tools\/([^/]+)$/);
  if (!match) return null;
  const matchedTool = TOOLS.find((t) => t.id === match[1]);
  return matchedTool ? matchedTool.id : null;
}

export function App() {
  const [activeToolId, setActiveToolId] = useLocalStorage<string>(
    'localtools:active-tool',
    TOOLS[0].id,
  );
  const [pinnedIds, setPinnedIds] = useLocalStorage<string[]>(
    'localtools:pinned-tools',
    [],
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(
    'localtools:sidebar-collapsed',
    false,
  );
  const [collapsedCategories, setCollapsedCategories] = useLocalStorage<string[]>(
    'localtools:collapsed-categories',
    [],
  );
  const [routeToolId, setRouteToolId] = useState<string | null>(() =>
    getToolIdFromPath(window.location.pathname),
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const navScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const updateNavScrollHints = useCallback(() => {
    const el = navScrollRef.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 4);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  }, []);

  useEffect(() => {
    const el = navScrollRef.current;
    if (!el) return;
    updateNavScrollHints();
    const observer = new ResizeObserver(updateNavScrollHints);
    observer.observe(el);
    window.addEventListener('resize', updateNavScrollHints);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateNavScrollHints);
    };
  }, [collapsedCategories, pinnedIds, sidebarCollapsed, mobileMenuOpen, updateNavScrollHints]);

  const { themeMode, cycleTheme } = useTheme();

  const resolvedToolId = routeToolId ?? activeToolId;
  const activeTool = TOOLS.find((t) => t.id === resolvedToolId) ?? TOOLS[0];
  const ActiveComponent = activeTool.component;

  useToolSeo(activeTool, routeToolId !== null);

  useEffect(() => {
    const onPopState = () => {
      setRouteToolId(getToolIdFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectTool = (id: string) => {
    setActiveToolId(id);
    setRouteToolId(id);
    setMobileMenuOpen(false);
    const nextPath = getToolPath(id);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  };

  const handleToolLinkClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    selectTool(id);
  };

  const togglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleCategory = (category: string) => {
    setCollapsedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
  };

  const pinnedTools = TOOLS.filter((t) => pinnedIds.includes(t.id));

  const ThemeIcon =
    themeMode === 'system' ? Monitor : themeMode === 'light' ? Sun : Moon;
  const themeLabel =
    themeMode === 'system' ? 'Theme: System' : themeMode === 'light' ? 'Theme: Light' : 'Theme: Dark';

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:flex-row">
      {/* Mobile Top Bar */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/70 md:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <ToolryLogo className="h-6 w-6 shrink-0" />
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Toolry
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cycleTheme}
            title={themeLabel}
            aria-label={themeLabel}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search tools"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs dark:bg-slate-950/75 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white/95 p-3 backdrop-blur-md transition-all duration-200 dark:border-slate-800/80 dark:bg-slate-900/95 md:sticky md:top-0 md:z-auto md:h-screen md:bg-slate-100/70 dark:md:bg-slate-900/40 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } w-72 ${sidebarCollapsed ? 'md:w-16' : 'md:w-72'} shrink-0`}
      >
        {/* Brand & Collapse / Close Controls */}
        <div
          className={`flex items-center ${
            sidebarCollapsed ? 'md:justify-center' : 'justify-between'
          } px-1 py-1`}
        >
          <a
            href="/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              setRouteToolId(null);
              if (window.location.pathname !== '/') {
                window.history.pushState({}, '', '/');
              }
            }}
            className={`flex items-center gap-2.5 ${
              sidebarCollapsed ? 'md:hidden' : ''
            }`}
          >
            <ToolryLogo className="h-9 w-9 shrink-0" />
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Toolry
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Offline-first utilities
              </p>
            </div>
          </a>

          {/* Desktop collapse toggle */}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:inline-flex"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search Trigger */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setPaletteOpen(true);
          }}
          title="Quick search (Ctrl+K)"
          className={`mt-4 flex w-full items-center rounded-xl border border-slate-200 bg-white text-xs text-slate-500 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200 ${
            sidebarCollapsed
              ? 'justify-between px-3 py-2 md:justify-center md:p-2.5'
              : 'justify-between px-3 py-2'
          }`}
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className={sidebarCollapsed ? 'md:hidden' : ''}>
              Quick search...
            </span>
          </span>
          <kbd
            className={`rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 ${
              sidebarCollapsed ? 'md:hidden' : ''
            }`}
          >
            Ctrl K
          </kbd>
        </button>

        {/* Clean Navigation with dynamic scroll fades & subtle directional cues */}
        <div className="relative mt-5 flex min-h-0 flex-1 flex-col">
          {canScrollUp && (
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-9 items-start justify-center bg-gradient-to-b from-white via-white/80 to-transparent dark:from-slate-900 dark:via-slate-900/80 md:from-slate-100 md:via-slate-100/80 dark:md:from-slate-900/95">
              <button
                type="button"
                onClick={() => navScrollRef.current?.scrollBy({ top: -160, behavior: 'smooth' })}
                aria-label="Scroll navigation up"
                className="pointer-events-auto mt-0.5 rounded-full border border-slate-200/80 bg-white/90 p-0.5 text-slate-500 shadow-sm transition hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-400 dark:hover:text-slate-100"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div
            ref={navScrollRef}
            onScroll={updateNavScrollHints}
            className="nav-scroll flex-1 space-y-5 overflow-y-auto pr-0.5"
          >
            {pinnedTools.length > 0 && (
            <div>
              <div
                className={`mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 ${
                  sidebarCollapsed ? 'md:hidden' : ''
                }`}
              >
                Pinned
              </div>
              <div className="space-y-1">
                {pinnedTools.map((tool) => {
                  const Icon = tool.icon;
                  const active = tool.id === activeTool.id;
                  return (
                    <a
                      key={tool.id}
                      href={getToolPath(tool.id)}
                      onClick={(e) => handleToolLinkClick(e, tool.id)}
                      title={tool.name}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                        sidebarCollapsed ? 'md:justify-center md:px-0' : ''
                      } ${
                        active
                          ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                          : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                        {tool.name}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {Array.from(new Set(TOOLS.map((t) => t.category))).map((category) => {
            const categoryTools = TOOLS.filter((t) => t.category === category);
            const isCollapsed = collapsedCategories.includes(category);
            return (
              <div key={category}>
                <button
                  type="button"
                  onClick={() => toggleCategory(category)}
                  aria-expanded={!isCollapsed}
                  className={`mb-1.5 flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800/60 dark:hover:text-slate-300 ${
                    sidebarCollapsed ? 'md:hidden' : ''
                  }`}
                >
                  <span>{category}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                      isCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                </button>
                {(!isCollapsed || sidebarCollapsed) && (
                  <nav className="space-y-1">
                    {categoryTools.map((tool) => {
                      const Icon = tool.icon;
                      const active = tool.id === activeTool.id;
                      const pinned = pinnedIds.includes(tool.id);
                      return (
                        <div
                          key={tool.id}
                          className={`group flex items-center justify-between rounded-xl transition ${
                            active
                              ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                              : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                          }`}
                        >
                          <a
                            href={getToolPath(tool.id)}
                            onClick={(e) => handleToolLinkClick(e, tool.id)}
                            title={tool.name}
                            className={`flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-xs font-medium ${
                              sidebarCollapsed ? 'md:justify-center md:px-0' : ''
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className={`truncate ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                              {tool.name}
                            </span>
                          </a>
                          <button
                            type="button"
                            onClick={() => togglePin(tool.id)}
                            title={pinned ? 'Unpin tool' : 'Pin tool'}
                            className={`mr-1.5 rounded-md p-1 transition ${
                              sidebarCollapsed ? 'md:hidden' : ''
                            } ${
                              pinned
                                ? 'text-amber-500 dark:text-amber-400'
                                : 'text-slate-400 opacity-0 group-hover:opacity-100 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-300'
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${pinned ? 'fill-amber-500 dark:fill-amber-400' : ''}`} />
                          </button>
                        </div>
                      );
                    })}
                  </nav>
                )}
              </div>
            );
          })}
          </div>

          {canScrollDown && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-9 items-end justify-center bg-gradient-to-t from-white via-white/80 to-transparent dark:from-slate-900 dark:via-slate-900/80 md:from-slate-100 md:via-slate-100/80 dark:md:from-slate-900/95">
              <button
                type="button"
                onClick={() => navScrollRef.current?.scrollBy({ top: 160, behavior: 'smooth' })}
                aria-label="Scroll navigation down"
                className="pointer-events-auto mb-0.5 rounded-full border border-slate-200/80 bg-white/90 p-0.5 text-slate-500 shadow-sm transition hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-400 dark:hover:text-slate-100"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={cycleTheme}
          title={`${themeLabel} (click to switch)`}
          className={`mt-4 flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 ${
            sidebarCollapsed ? 'md:justify-center md:px-0' : ''
          }`}
        >
          <ThemeIcon className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span className={sidebarCollapsed ? 'md:hidden' : ''}>{themeLabel}</span>
        </button>

        {/* Privacy Notice */}
        <div
          className={`mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/5 ${
            sidebarCollapsed ? 'md:flex md:justify-center md:p-2' : ''
          }`}
          title="100% Client-Side: All processing runs locally in your browser."
        >
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span className={sidebarCollapsed ? 'md:hidden' : ''}>
              100% Client-Side
            </span>
          </div>
          <p
            className={`mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400 ${
              sidebarCollapsed ? 'md:hidden' : ''
            }`}
          >
            All processing runs locally in your browser. Data is saved in{' '}
            <code className="text-slate-800 dark:text-slate-300">localStorage</code> with no
            login or server calls.
          </p>
        </div>
      </aside>

      {/* Main Workspace (Full Width) */}
      <main className="min-w-0 flex-1 p-5 md:p-8">
        <div className="w-full">
          <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800/80">
            <div>
              <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {activeTool.category}
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {activeTool.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {activeTool.description}
              </p>
            </div>
          </header>

          <ActiveComponent />

          <section
            aria-label={`About ${activeTool.name}`}
            className="mt-12 border-t border-slate-200 pt-8 dark:border-slate-800/80"
          >
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Key Features
                </h2>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {activeTool.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Frequently Asked Questions
                </h2>
                <dl className="mt-3 space-y-3 text-xs">
                  {activeTool.faqs.map((faq) => (
                    <div key={faq.question}>
                      <dt className="font-medium text-slate-800 dark:text-slate-200">
                        {faq.question}
                      </dt>
                      <dd className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-400">
                        {faq.answer}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-200/70 pt-6 dark:border-slate-800/60">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                More {activeTool.category} Tools
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {TOOLS.filter((t) => t.category === activeTool.category && t.id !== activeTool.id).map(
                  (related) => (
                    <a
                      key={related.id}
                      href={getToolPath(related.id)}
                      onClick={(e) => handleToolLinkClick(e, related.id)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:text-indigo-300"
                    >
                      {related.name}
                    </a>
                  ),
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        tools={TOOLS}
        onSelect={selectTool}
      />
    </div>
  );
}
export default App;
