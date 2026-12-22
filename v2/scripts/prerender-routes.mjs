import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import React from 'react';
import { renderToString } from 'react-dom/server';

const require = createRequire(import.meta.url);
const CANONICAL_ORIGIN = 'https://portfolio-eta-pied-17.vercel.app';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

async function loadSsrModule(v2Root, entryRel) {
  const res = await esbuild.build({
    entryPoints: [path.join(v2Root, entryRel)],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    loader: { '.css': 'empty' },
    external: ['react', 'react-dom', 'react-dom/server'],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', res.outputFiles[0].text)(
    require,
    mod,
    mod.exports
  );
  return mod.exports;
}

function injectHeadTags(templateHtml, meta, jsonLdSchemas, extraStylesheetHref) {
  const isNonProdPreview =
    (Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== 'production') ||
    (process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'production');
  const robotsContent = isNonProdPreview ? 'noindex, nofollow' : 'index, follow';

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${robotsContent}" />`
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${escapeHtml(meta.ogType)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(meta.canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeHtml(meta.ogImage)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeHtml(meta.ogImage)}" />`
    );

  const schemaScripts = jsonLdSchemas
    .map((schema) => `<script type="application/ld+json">${serializeJsonLd(schema)}</script>`)
    .join('\n    ');

  const cssLink = extraStylesheetHref
    ? `<link rel="stylesheet" crossorigin href="${escapeHtml(extraStylesheetHref)}" />\n    `
    : '';

  return html.replace('</head>', `    ${cssLink}${schemaScripts}\n  </head>`);
}

function buildHomeJsonLd(profile) {
  const personId = `${CANONICAL_ORIGIN}/#person`;
  const websiteId = `${CANONICAL_ORIGIN}/#website`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': personId,
      name: profile.profile.name,
      alternateName: profile.profile.brand,
      jobTitle: profile.profile.title,
      url: `${CANONICAL_ORIGIN}/`,
      image: `${CANONICAL_ORIGIN}/assets/profile/My_profile_picture-640w.webp`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Mumbai',
        addressRegion: 'Maharashtra',
        addressCountry: 'IN',
      },
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: profile.education.institution,
      },
      sameAs: [profile.contact.github, profile.contact.linkedin],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': websiteId,
      name: `${profile.profile.name} — ${profile.profile.brand}`,
      url: `${CANONICAL_ORIGIN}/`,
      author: { '@id': personId },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: `${CANONICAL_ORIGIN}/`,
      mainEntity: { '@id': personId },
      isPartOf: { '@id': websiteId },
    },
  ];
}

function buildProjectJsonLd(profile, project, seo) {
  const personId = `${CANONICAL_ORIGIN}/#person`;
  const appUrl = seo.canonicalUrl;
  const schemaType =
    project.category === 'other-engineering' ? 'CreativeWork' : 'SoftwareApplication';
  const workNode = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    name: project.fullTitle ?? project.name,
    description: seo.description,
    url: appUrl,
    image: seo.ogImage,
    author: { '@id': personId },
    keywords: project.technologies.join(', '),
    ...(schemaType === 'SoftwareApplication'
      ? {
          applicationCategory:
            project.category === 'mobile' ? 'MobileApplication' : 'DeveloperApplication',
          operatingSystem:
            project.category === 'mobile' ? 'Android, iOS' : 'Web Browser',
        }
      : {}),
  };

  if (project.repoAccess === 'public' && project.repoUrl) {
    workNode.codeRepository = project.repoUrl;
  }

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': personId,
      name: profile.profile.name,
      url: `${CANONICAL_ORIGIN}/`,
    },
    workNode,
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${CANONICAL_ORIGIN}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Work',
          item: `${CANONICAL_ORIGIN}/#work`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: project.name,
          item: appUrl,
        },
      ],
    },
  ];
}

export async function prerenderDist(v2Root) {
  const distDir = path.join(v2Root, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  if (!existsSync(distIndexPath)) {
    throw new Error(`Missing Vite build output at ${distIndexPath}`);
  }

  const templateHtml = readFileSync(distIndexPath, 'utf8');
  const publicProfile = JSON.parse(
    readFileSync(path.join(v2Root, 'src', 'data', 'public-profile.generated.json'), 'utf8')
  );
  const caseStudies = JSON.parse(
    readFileSync(path.join(v2Root, 'src', 'data', 'public-case-studies.generated.json'), 'utf8')
  );

  const distAssetsDir = path.join(distDir, 'assets');
  const assetFiles = existsSync(distAssetsDir) ? readdirSync(distAssetsDir) : [];
  const mainCss = assetFiles.find((f) => /^index-.*\.css$/.test(f));
  const caseCss = assetFiles.find((f) => /^CaseStudyView-.*\.css$/.test(f));

  const { App } = await loadSsrModule(v2Root, 'src/app/App.tsx');
  const { AppShell } = await loadSsrModule(v2Root, 'src/components/layout/AppShell.tsx');
  const { CaseStudyView } = await loadSsrModule(
    v2Root,
    'src/components/projects/CaseStudyView.tsx'
  );
  const { buildSeoMetadata } = await loadSsrModule(v2Root, 'src/data/selectors.ts');

  // 1. Prerender homepage (dist/index.html)
  const homeSeo = buildSeoMetadata(publicProfile);
  const homeMarkup = renderToString(React.createElement(App));
  const homeHtml = injectHeadTags(templateHtml, homeSeo, buildHomeJsonLd(publicProfile), null)
    .replace(
      /<div id="root"><\/div>/i,
      `<div id="root" data-ssr-route="home">${homeMarkup}</div>`
    );
  writeFileSync(distIndexPath, homeHtml, 'utf8');

  // 2. Prerender all canonical /work/<slug>/index.html case studies
  for (const project of publicProfile.projects) {
    const projectSeo = buildSeoMetadata(publicProfile, project);
    const caseMarkup = renderToString(
      React.createElement(
        AppShell,
        {
          profile: publicProfile.profile,
          contact: publicProfile.contact,
          theme: 'dark',
          onToggleTheme: () => {},
          forceActiveId: 'work',
        },
        React.createElement(CaseStudyView, {
          project,
          caseStudies,
          onBackToWork: () => {},
        })
      )
    );
    const workHtml = injectHeadTags(
      templateHtml,
      projectSeo,
      buildProjectJsonLd(publicProfile, project, projectSeo),
      caseCss ? `/assets/${caseCss}` : null
    ).replace(
      /<div id="root"><\/div>/i,
      `<div id="root" data-ssr-route="work">${caseMarkup}</div>`
    );

    const routeDir = path.join(distDir, 'work', project.slug);
    mkdirSync(routeDir, { recursive: true });
    writeFileSync(path.join(routeDir, 'index.html'), workHtml, 'utf8');
  }

  // 3. Generate sitemap.xml (no fabricated <lastmod>)
  const sitemapUrls = [
    `${CANONICAL_ORIGIN}/`,
    ...publicProfile.projects.map((p) => `${CANONICAL_ORIGIN}/work/${p.slug}`),
  ];
  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapUrls.map((loc) => `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n  </url>`),
    '</urlset>',
    '',
  ].join('\n');
  writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  // 4. Generate genuine 404.html using compiled main stylesheet (CSP-clean, no inline script/style)
  const cssTag = mainCss
    ? `<link rel="stylesheet" crossorigin href="/assets/${escapeHtml(mainCss)}" />`
    : '';
  const notFoundHtml = `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>404 — Page Not Found | ${escapeHtml(publicProfile.profile.name)}</title>
    ${cssTag}
  </head>
  <body>
    <div class="v2-app" data-theme="dark">
      <main id="main-content" class="v2-main">
        <section class="v2-section">
          <div class="v2-container">
            <span class="v2-eyebrow">/ HTTP 404</span>
            <h1 class="v2-section-title">Page Not Found</h1>
            <p class="v2-hero-supporting">
              The requested portfolio route or project slug does not exist. Return to the homepage or browse the curated engineering directory.
            </p>
            <div class="v2-hero-actions-block">
              <div class="v2-tag-row">
                <a href="/" class="v2-btn v2-btn-primary">Back to Portfolio</a>
                <a href="/#work" class="v2-btn v2-btn-secondary">View Engineering Work</a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  </body>
</html>
`;
  writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

  console.log(
    `Prerendered / (${homeMarkup.length} chars), ${publicProfile.projects.length} /work/<slug> routes, sitemap.xml, and 404.html`
  );
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
  const v2Root = path.resolve(scriptsDir, '..');
  await prerenderDist(v2Root);
}
