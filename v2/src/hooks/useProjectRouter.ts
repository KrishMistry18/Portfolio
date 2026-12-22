import { useCallback, useEffect, useState } from 'react';
import { getProjectBySlug } from '../data/profile';
import type { ProjectEntry } from '../types/profile';
import {
  getProjectRoutePath,
  parseProjectRouteHash,
  parseProjectRouteLocation,
  type ParsedProjectRoute,
} from '../utils/projectRoute';

export {
  getProjectRoutePath,
  parseProjectRouteHash,
  parseProjectRouteLocation,
  type ParsedProjectRoute,
};

const HOME_SCROLL_ANCHOR_DELAY_MS = 30;

export function useProjectRouter() {
  const [route, setRoute] = useState<ParsedProjectRoute>(() => {
    if (typeof window === 'undefined') {
      return { isCaseStudyRoute: false, slug: null };
    }
    return parseProjectRouteLocation(window.location.pathname, window.location.hash);
  });

  useEffect(() => {
    const syncRoute = () => {
      const parsed = parseProjectRouteLocation(
        window.location.pathname,
        window.location.hash
      );
      setRoute(parsed);

      // Normalize valid legacy #/work/<slug> bookmarks to canonical clean /work/<slug> path
      if (
        parsed.isCaseStudyRoute &&
        parsed.slug &&
        window.location.hash.startsWith('#/work/') &&
        getProjectBySlug(parsed.slug)
      ) {
        const cleanPath = getProjectRoutePath(parsed.slug);
        if (window.location.pathname !== cleanPath) {
          window.history.replaceState(null, '', cleanPath);
        }
      }
    };

    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) {
        return;
      }
      const rawHref = anchor.getAttribute('href') ?? '';
      if (rawHref.startsWith('/work/') || rawHref.startsWith('#/work/')) {
        const parsed = parseProjectRouteLocation(
          rawHref.startsWith('/work/') ? rawHref : '/',
          rawHref.startsWith('#') ? rawHref : ''
        );
        if (parsed.isCaseStudyRoute && parsed.slug) {
          event.preventDefault();
          const cleanPath = getProjectRoutePath(parsed.slug);
          if (window.location.pathname !== cleanPath || window.location.hash) {
            window.history.pushState(null, '', cleanPath);
          }
          setRoute({ isCaseStudyRoute: true, slug: parsed.slug });
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
        return;
      }

      if (rawHref.startsWith('/#') || rawHref === '/') {
        event.preventDefault();
        const sectionId = rawHref.startsWith('/#') ? rawHref.slice(2) : '';
        window.history.pushState(null, '', rawHref);
        setRoute({ isCaseStudyRoute: false, slug: null });
        window.dispatchEvent(new PopStateEvent('popstate'));
        if (sectionId) {
          window.setTimeout(() => {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'auto' });
          }, HOME_SCROLL_ANCHOR_DELAY_MS);
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    };

    syncRoute();
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    document.addEventListener('click', onDocumentClick);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
      document.removeEventListener('click', onDocumentClick);
    };
  }, []);

  const activeProject: ProjectEntry | undefined =
    route.isCaseStudyRoute && route.slug
      ? getProjectBySlug(route.slug)
      : undefined;

  const isInvalidSlug = Boolean(
    route.isCaseStudyRoute && route.slug && !activeProject
  );

  const openCaseStudy = useCallback((slug: string) => {
    if (typeof window === 'undefined') return;
    const cleanPath = getProjectRoutePath(slug);
    window.history.pushState(null, '', cleanPath);
    setRoute({ isCaseStudyRoute: true, slug: slug.toLowerCase() });
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, []);

  const closeCaseStudy = useCallback((returnToSlug?: string) => {
    if (typeof window === 'undefined') return;
    window.history.pushState(null, '', '/#work');
    setRoute({ isCaseStudyRoute: false, slug: null });
    window.dispatchEvent(new PopStateEvent('popstate'));

    let attempts = 0;
    const maxAttempts = 15;

    const restoreFocus = () => {
      attempts += 1;
      if (returnToSlug) {
        const cardBtn = document.querySelector<HTMLElement>(
          `[data-case-study-trigger="${returnToSlug}"]`
        );
        if (cardBtn) {
          cardBtn.focus();
          return;
        }
      }

      const workHeading = document.getElementById('work-heading');
      if (workHeading && (!returnToSlug || attempts >= maxAttempts)) {
        workHeading.setAttribute('tabindex', '-1');
        workHeading.focus();
        return;
      }

      if (attempts < maxAttempts) {
        window.requestAnimationFrame(restoreFocus);
      }
    };

    window.requestAnimationFrame(restoreFocus);
  }, []);

  return {
    isCaseStudyRoute: route.isCaseStudyRoute,
    requestedSlug: route.slug,
    activeProject,
    isInvalidSlug,
    openCaseStudy,
    closeCaseStudy,
  };
}
