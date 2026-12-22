export interface ParsedProjectRoute {
  isCaseStudyRoute: boolean;
  slug: string | null;
}

export function getProjectRoutePath(slug: string): string {
  return `/work/${encodeURIComponent(slug.trim().toLowerCase())}`;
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

export function parseProjectRouteLocation(
  pathname: string,
  hash: string
): ParsedProjectRoute {
  const pathMatch = pathname.match(/^\/work\/([^/?#]+)\/?$/i);
  if (pathMatch) {
    return {
      isCaseStudyRoute: true,
      slug: decodeURIComponent(pathMatch[1]).toLowerCase(),
    };
  }
  return parseProjectRouteHash(hash);
}
