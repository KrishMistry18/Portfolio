export interface ParsedProjectRoute {
  isCaseStudyRoute: boolean;
  slug: string | null;
}

export function parseProjectRouteHash(hash: string): ParsedProjectRoute {
  const normalized = hash.replace(/^#/, '');
  const match = normalized.match(/^\/work\/([^/?#]+)\/?$/i);
  if (!match) {
    return { isCaseStudyRoute: false, slug: null };
  }
  return {
    isCaseStudyRoute: true,
    slug: decodeURIComponent(match[1]).toLowerCase(),
  };
}
