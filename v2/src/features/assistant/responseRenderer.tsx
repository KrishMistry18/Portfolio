import type { ReactNode } from 'react';

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'github.com',
  'linkedin.com',
  'www.linkedin.com',
  'nightwatch-5cpu.onrender.com',
  'portfolio-eta-pied-17.vercel.app',
  'portfolio-krishmistry18.vercel.app',
  'krish-dev-omega.vercel.app',
  'transitops-kohl.vercel.app',
  'heritage-guide-sepia.vercel.app',
  'chess-analyzer-seven.vercel.app',
  'ayurwell-frontend.vercel.app',
]);

/**
 * Validates Markdown link destinations strictly against internal portfolio routes,
 * the canonical public contact email, approved public PDF path, and Krish's allowlisted hosts.
 * Rejects javascript:, data:, vbscript:, encoded control chars, and arbitrary external links.
 */
export function sanitizePortfolioHref(rawHref: string): string | null {
  const cleaned = String(rawHref ?? '')
    .replace(/[\u0000-\u0020\u007F]/g, '')
    .trim();
  if (!cleaned) return null;

  if (cleaned.startsWith('#')) {
    return /^#[A-Za-z0-9/_-]+$/.test(cleaned) ? cleaned : null;
  }

  if (cleaned.startsWith('/work/')) {
    return /^\/work\/[A-Za-z0-9-]+\/?$/.test(cleaned)
      ? cleaned.replace(/\/+$/, '')
      : null;
  }

  if (cleaned.startsWith('/assets/docs/')) {
    return cleaned === '/assets/docs/Krish_Mistry_Resume_Public.pdf' ||
      cleaned === 'assets/docs/Krish_Mistry_Resume_Public.pdf'
      ? '/assets/docs/Krish_Mistry_Resume_Public.pdf'
      : null;
  }

  if (cleaned.startsWith('assets/docs/')) {
    return cleaned === 'assets/docs/Krish_Mistry_Resume_Public.pdf'
      ? '/assets/docs/Krish_Mistry_Resume_Public.pdf'
      : null;
  }

  if (/^mailto:mistrykrish2005@gmail\.com$/i.test(cleaned)) {
    return 'mailto:mistrykrish2005@gmail.com';
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    let decodedPath = parsed.pathname;
    try {
      decodedPath = decodeURIComponent(parsed.pathname);
    } catch {
      return null;
    }
    if (/\/krishmistry18\/(digiplus|hemisphere)/i.test(decodedPath)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

const INLINE_TOKEN_RE =
  /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\n]+\))/g;

function renderInlineNodes(text: string, keyPrefix: string, onNavigateLink?: (href: string) => void): ReactNode[] {
  const out: ReactNode[] = [];
  let lastIndex = 0;
  let idx = 0;
  INLINE_TOKEN_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = INLINE_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      out.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      out.push(
        <code key={key} className="v2-assistant-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      out.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      out.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('[')) {
      const splitIdx = token.indexOf('](');
      const label = splitIdx > 1 ? token.slice(1, splitIdx) : token;
      const hrefRaw = splitIdx > 1 ? token.slice(splitIdx + 2, -1) : '';
      const safeHref = sanitizePortfolioHref(hrefRaw);

      if (safeHref) {
        const isExternal = safeHref.startsWith('http');
        out.push(
          <a
            key={key}
            href={safeHref}
            className="v2-assistant-link"
            {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            onClick={() => {
              if (!isExternal && onNavigateLink) onNavigateLink(safeHref);
            }}
          >
            {label}
          </a>
        );
      } else {
        out.push(<span key={key}>{label}</span>);
      }
    } else {
      out.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    out.push(text.slice(lastIndex));
  }

  return out;
}

/**
 * Pure-React structured Markdown renderer supporting strictly bounded syntax:
 * headings (###), paragraphs, unordered/ordered lists, bold, italic, inline code,
 * fenced code blocks, and allowlisted links. Zero dangerouslySetInnerHTML.
 */
export function renderSafeAssistantMarkdown(
  markdown: string,
  onNavigateLink?: (href: string) => void
): ReactNode[] {
  const normalized = String(markdown ?? '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1;
      }
      blocks.push(
        <pre key={`b-${blockKey++}`} className="v2-assistant-codeblock">
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Heading (# .. ####) -> mapped safely to h4 inside chat log
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      const k = `h-${blockKey++}`;
      blocks.push(
        <h4 key={k} className="v2-assistant-heading">
          {renderInlineNodes(headingMatch[1].trim(), k, onNavigateLink)}
        </h4>
      );
      i += 1;
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i += 1;
      }
      const listKey = `ul-${blockKey++}`;
      blocks.push(
        <ul key={listKey} className="v2-assistant-list">
          {items.map((itemText, liIdx) => (
            <li key={`${listKey}-${liIdx}`}>
              {renderInlineNodes(itemText, `${listKey}-${liIdx}`, onNavigateLink)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i += 1;
      }
      const listKey = `ol-${blockKey++}`;
      blocks.push(
        <ol key={listKey} className="v2-assistant-list is-ordered">
          {items.map((itemText, liIdx) => (
            <li key={`${listKey}-${liIdx}`}>
              {renderInlineNodes(itemText, `${listKey}-${liIdx}`, onNavigateLink)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (coalesce contiguous plain text lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const pKey = `p-${blockKey++}`;
    blocks.push(
      <p key={pKey} className="v2-assistant-para">
        {renderInlineNodes(paraLines.join(' '), pKey, onNavigateLink)}
      </p>
    );
  }

  return blocks;
}
