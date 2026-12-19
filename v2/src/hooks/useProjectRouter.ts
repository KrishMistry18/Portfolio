import { useCallback, useEffect, useState } from 'react';
import { getProjectBySlug } from '../data/profile';
import type { ProjectEntry } from '../types/profile';
import { parseProjectRouteHash, type ParsedProjectRoute } from '../utils/projectRoute';

export { parseProjectRouteHash, type ParsedProjectRoute };

export function useProjectRouter() {
  const [route, setRoute] = useState<ParsedProjectRoute>(() => {
    if (typeof window === 'undefined') {
      return { isCaseStudyRoute: false, slug: null };
    }
    return parseProjectRouteHash(window.location.hash);
  });

  useEffect(() => {
    const syncRoute = () => {
      setRoute(parseProjectRouteHash(window.location.hash));
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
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
    window.location.hash = `#/work/${slug}`;
  }, []);

  const closeCaseStudy = useCallback((returnToSlug?: string) => {
    if (typeof window === 'undefined') return;
    window.location.hash = '#work';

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
