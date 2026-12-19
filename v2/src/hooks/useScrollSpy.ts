import { useEffect, useState } from 'react';

export function useScrollSpy(
  sectionIds: readonly string[],
  offsetPx = 150,
  disabled = false
): string {
  const [activeId, setActiveId] = useState<string>(sectionIds[0] ?? '');

  useEffect(() => {
    if (disabled || typeof window === 'undefined' || sectionIds.length === 0) return;

    const handleScroll = () => {
      let current = sectionIds[0] ?? '';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= offsetPx) {
          current = id;
        }
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        current = sectionIds[sectionIds.length - 1] ?? current;
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    window.addEventListener('hashchange', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      window.removeEventListener('hashchange', handleScroll);
    };
  }, [sectionIds, offsetPx, disabled]);

  return activeId;
}
