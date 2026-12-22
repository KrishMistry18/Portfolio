import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

export const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: https://streak-stats.demolab.com https://ghchart.rshah.org https://leetcard.jacoblin.cool",
  "connect-src 'self'",
  "frame-src 'self'",
  "object-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

export function applyPreviewSecurityHeaders(req, res) {
  const reqPath = String(req.originalUrl ?? req.url ?? '/').split('?')[0];
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  );
  if (reqPath.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  } else if (reqPath.startsWith('/assets/docs/')) {
    res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
    res.setHeader('X-Robots-Tag', 'noindex, noarchive');
  } else if (/^\/assets\/[^/]+\.(js|css)$/.test(reqPath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (/^\/fonts\/[^/]+\.woff2$/.test(reqPath)) {
    res.setHeader('Cache-Control', 'public, max-age=604800, must-revalidate');
  } else if (/^\/assets\/(profile|projects|certificates|experience|lab)\//.test(reqPath)) {
    res.setHeader('Cache-Control', 'public, max-age=86400, must-revalidate');
  } else if (reqPath === '/robots.txt' || reqPath === '/sitemap.xml') {
    res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
  }

  // Apply CSP to HTML documents (Report-Only when V2_CSP_MODE=report-only)
  const isAsset = /\.[a-z0-9]+$/i.test(reqPath) && !/\.html?$/i.test(reqPath);
  if (!isAsset) {
    const headerName =
      process.env.V2_CSP_MODE === 'report-only'
        ? 'Content-Security-Policy-Report-Only'
        : 'Content-Security-Policy';
    res.setHeader(headerName, CSP_POLICY);
    if (process.env.V2_PREVIEW_NOINDEX === '1') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
  }
}

export function handlePreviewFallback(req, res) {
  const reqPath = String(req.originalUrl ?? req.url ?? '/').split('?')[0];
  const relClean = reqPath.replace(/^\/+/, '').replace(/\/+$/, '');

  if (relClean === '' || relClean === 'index.html') {
    const homePage = path.join(DIST_DIR, 'index.html');
    if (existsSync(homePage)) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(readFileSync(homePage, 'utf8'));
      return;
    }
  }

  if (relClean && /^work\/[a-z0-9-]+$/i.test(relClean)) {
    const candidate = path.join(DIST_DIR, relClean, 'index.html');
    if (existsSync(candidate)) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(readFileSync(candidate, 'utf8'));
      return;
    }
  }

  const notFoundPage = path.join(DIST_DIR, '404.html');
  const acceptsHtml = String(req.headers?.accept ?? '').includes('text/html');
  if (existsSync(notFoundPage) && acceptsHtml) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(readFileSync(notFoundPage, 'utf8'));
    return;
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('Not Found');
}
