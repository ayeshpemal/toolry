import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_URL = 'https://toolry.ayesha.live';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const metadataPath = path.join(rootDir, 'src', 'tools', 'metadata.json');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function buildJsonLd(tool, toolUrl) {
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${tool.name} — Toolry`,
      url: toolUrl,
      description: tool.seoDescription,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: tool.features,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Toolry',
          item: `${SITE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: tool.name,
          item: toolUrl,
        },
      ],
    },
  ];

  if (tool.faqs && tool.faqs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: tool.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return JSON.stringify(schemas, null, 2);
}

function buildFallbackRootHtml(tool, allTools) {
  const featuresHtml = tool.features
    .map((f) => `<li>${escapeHtml(f)}</li>`)
    .join('');
  const faqsHtml = tool.faqs
    .map(
      (faq) =>
        `<dt>${escapeHtml(faq.question)}</dt><dd>${escapeHtml(faq.answer)}</dd>`,
    )
    .join('');
  const navLinksHtml = allTools
    .map(
      (t) =>
        `<a href="/tools/${encodeURIComponent(t.id)}">${escapeHtml(t.name)}</a>`,
    )
    .join(' | ');

  return `<div id="root"><main style="max-width:720px;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif">
      <p><a href="/">Toolry</a> / ${escapeHtml(tool.category)}</p>
      <h1>${escapeHtml(tool.name)}</h1>
      <p>${escapeHtml(tool.seoDescription)}</p>
      <h2>Key Features</h2>
      <ul>${featuresHtml}</ul>
      <h2>Frequently Asked Questions</h2>
      <dl>${faqsHtml}</dl>
      <nav aria-label="All tools">${navLinksHtml}</nav>
    </main></div>`;
}

function renderToolHtml(templateHtml, tool, allTools) {
  const toolPath = `/tools/${tool.id}`;
  const toolUrl = `${SITE_URL}${toolPath}`;
  const keywords = tool.keywords.join(', ');
  const jsonLd = buildJsonLd(tool, toolUrl);

  let html = templateHtml;

  html = html.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(tool.seoTitle)}</title>`,
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeAttr(tool.seoDescription)}" />`,
  );
  html = html.replace(
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/,
    `<meta name="keywords" content="${escapeAttr(keywords)}" />`,
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeAttr(toolUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeAttr(toolUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeAttr(tool.seoTitle)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeAttr(tool.seoDescription)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeAttr(tool.seoTitle)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeAttr(tool.seoDescription)}" />`,
  );
  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">\n${jsonLd}\n    </script>`,
  );
  html = html.replace(
    /<div id="root"><\/div>/,
    buildFallbackRootHtml(tool, allTools),
  );

  return html;
}

function buildSitemapXml(tools) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'weekly' },
    ...tools.map((tool) => ({
      loc: `${SITE_URL}/tools/${tool.id}`,
      priority: '0.9',
      changefreq: 'monthly',
    })),
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function main() {
  const templatePath = path.join(distDir, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Expected built index.html at ${templatePath}`);
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  const tools = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));

  for (const tool of tools) {
    const outDir = path.join(distDir, 'tools', tool.id);
    fs.mkdirSync(outDir, { recursive: true });
    const outHtml = renderToolHtml(templateHtml, tool, tools);
    fs.writeFileSync(path.join(outDir, 'index.html'), outHtml, 'utf8');
  }

  const sitemapXml = buildSitemapXml(tools);
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(`Pre-rendered ${tools.length} tool pages and updated sitemap.xml.`);
}

main();

