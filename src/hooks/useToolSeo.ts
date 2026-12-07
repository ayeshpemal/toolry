import { useEffect } from 'react';
import { getToolPath } from '../tools/registry';
import type { ToolDefinition } from '../types/tool';

const SITE_URL = 'https://toolry.ayesha.live';
const DEFAULT_TITLE = 'Toolry — Private, Offline-First Utility Suite';
const DEFAULT_DESCRIPTION =
  'Toolry is a fast, privacy-first, offline-capable web utility suite. Word counter, case converter, text diff checker, and local scratchpad—100% client-side with zero login.';
const DEFAULT_KEYWORDS =
  'Toolry, offline utility suite, word counter, case converter, text diff checker, local scratchpad, privacy-first tools, client-side web tools';

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

function setCanonicalHref(href: string) {
  const el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (el) {
    el.setAttribute('href', href);
  }
}

/**
 * Keeps document title, meta tags, and canonical URL synchronized with the active route.
 */
export function useToolSeo(activeTool: ToolDefinition, isToolRoute: boolean) {
  useEffect(() => {
    const title = isToolRoute ? activeTool.seoTitle : DEFAULT_TITLE;
    const description = isToolRoute ? activeTool.seoDescription : DEFAULT_DESCRIPTION;
    const keywords = isToolRoute ? activeTool.keywords.join(', ') : DEFAULT_KEYWORDS;
    const canonicalUrl = isToolRoute ? `${SITE_URL}${getToolPath(activeTool.id)}` : `${SITE_URL}/`;

    document.title = title;
    setCanonicalHref(canonicalUrl);
    setMetaContent('meta[name="description"]', description);
    setMetaContent('meta[name="keywords"]', keywords);
    setMetaContent('meta[property="og:url"]', canonicalUrl);
    setMetaContent('meta[property="og:title"]', title);
    setMetaContent('meta[property="og:description"]', description);
    setMetaContent('meta[name="twitter:title"]', title);
    setMetaContent('meta[name="twitter:description"]', description);
  }, [activeTool, isToolRoute]);
}

