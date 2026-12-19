export interface VisibilityController {
  isVisible: () => boolean;
  destroy: () => void;
}

export function createVisibilityController(
  element: HTMLElement,
  onVisibilityChange: (visible: boolean) => void
): VisibilityController {
  let inViewport = true;
  let docVisible =
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden';
  let lastReported = inViewport && docVisible;

  const notify = () => {
    const next = inViewport && docVisible;
    if (next !== lastReported) {
      lastReported = next;
      onVisibilityChange(next);
    }
  };

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.length > 0) {
          inViewport = entries[0].isIntersecting;
          notify();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(element);
  }

  const handleDocVisibility = () => {
    docVisible = document.visibilityState !== 'hidden';
    notify();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleDocVisibility);
  }

  return {
    isVisible: () => inViewport && docVisible,
    destroy: () => {
      observer?.disconnect();
      observer = null;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleDocVisibility);
      }
    },
  };
}
