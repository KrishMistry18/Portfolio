export interface OrbitPointerCallbacks {
  thresholdPx?: number;
  onStart?: (event: PointerEvent) => void;
  onMove?: (dx: number, dy: number, event: PointerEvent) => void;
  onEnd?: (
    wasDrag: boolean,
    event: PointerEvent,
    startX: number,
    startY: number
  ) => void;
  onCancel?: () => void;
}

export function attachOrbitPointerController(
  dom: HTMLElement,
  callbacks: OrbitPointerCallbacks
): () => void {
  const thresholdPx = callbacks.thresholdPx ?? 4;
  let dragging = false;
  let wasDrag = false;
  let activePointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let prevX = 0;
  let prevY = 0;

  dom.style.cursor = 'grab';

  const resetGesture = () => {
    dragging = false;
    activePointerId = null;
    dom.style.cursor = 'grab';
  };

  const handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    wasDrag = false;
    activePointerId = e.pointerId;
    startX = prevX = e.clientX;
    startY = prevY = e.clientY;
    dom.style.cursor = 'grabbing';
    try {
      dom.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic events in automated browsers may not support pointer capture
    }
    callbacks.onStart?.(e);
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    if (
      Math.abs(e.clientX - startX) > thresholdPx ||
      Math.abs(e.clientY - startY) > thresholdPx
    ) {
      wasDrag = true;
    }
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;
    if (dx !== 0 || dy !== 0) {
      callbacks.onMove?.(dx, dy, e);
    }
  };

  const handlePointerUp = (e: PointerEvent) => {
    if (!dragging) return;
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    const dragged = wasDrag;
    const sx = startX;
    const sy = startY;
    try {
      if (dom.hasPointerCapture?.(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer capture is already released
    }
    resetGesture();
    callbacks.onEnd?.(dragged, e, sx, sy);
  };

  const handlePointerCancel = () => {
    if (!dragging) return;
    resetGesture();
    callbacks.onCancel?.();
  };

  dom.addEventListener('pointerdown', handlePointerDown);
  dom.addEventListener('pointermove', handlePointerMove);
  dom.addEventListener('pointerup', handlePointerUp);
  dom.addEventListener('pointercancel', handlePointerCancel);
  dom.addEventListener('lostpointercapture', handlePointerCancel);

  return () => {
    resetGesture();
    dom.removeEventListener('pointerdown', handlePointerDown);
    dom.removeEventListener('pointermove', handlePointerMove);
    dom.removeEventListener('pointerup', handlePointerUp);
    dom.removeEventListener('pointercancel', handlePointerCancel);
    dom.removeEventListener('lostpointercapture', handlePointerCancel);
  };
}
