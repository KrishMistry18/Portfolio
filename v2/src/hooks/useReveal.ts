import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const reducedMotion = useReducedMotion();
  const [revealed, setRevealed] = useState<boolean>(() => reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setRevealed(true);
      return;
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    if (node.getBoundingClientRect().top <= innerHeight + 80) {
      setRevealed(true);
      return;
    }

    const done = () => {
      setRevealed(true);
      clearTimeout(t);
      observer.disconnect();
    };
    const t = setTimeout(done, 220);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) done();
      },
      { threshold: 0.02, rootMargin: '80px 0px' }
    );
    observer.observe(node);
    return () => {
      clearTimeout(t);
      observer.disconnect();
    };
  }, [reducedMotion]);

  return { ref, revealed };
}

export function useLazyMount<T extends HTMLElement>(
  targetHash: string,
  rootMargin = '900px 0px',
  fallbackIfUnsupported = true
) {
  const [loaded, setLoaded] = useState(
    () => typeof window !== 'undefined' && location.hash === targetHash
  );
  const ref = useRef<T | null>(null);

  useEffect(() => {
    if (loaded) return;
    const target = ref.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      if (fallbackIfUnsupported) setLoaded(true);
      return;
    }
    const mount = () => {
      setLoaded(true);
      observer.disconnect();
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) mount();
      },
      { rootMargin }
    );
    const onHash = () => {
      if (location.hash === targetHash) mount();
    };
    addEventListener('hashchange', onHash, { passive: true });
    observer.observe(target);
    return () => {
      removeEventListener('hashchange', onHash);
      observer.disconnect();
    };
  }, [fallbackIfUnsupported, loaded, rootMargin, targetHash]);

  return { ref, loaded, activate: () => setLoaded(true) };
}
