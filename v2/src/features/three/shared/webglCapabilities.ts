export interface WebGL2CapabilityResult {
  supported: boolean;
  reason?: string;
}

/**
 * Checks WebGL 2 availability strictly when called after explicit activation.
 * Never call during initial homepage mount.
 */
export function detectWebGL2Support(): WebGL2CapabilityResult {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { supported: false, reason: 'Browser canvas APIs are unavailable.' };
  }
  if (!('WebGL2RenderingContext' in window)) {
    return {
      supported: false,
      reason: 'This browser does not expose WebGL2RenderingContext.',
    };
  }
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2', {
      antialias: true,
      alpha: true,
    });
    if (!gl) {
      return {
        supported: false,
        reason: 'WebGL 2 context creation failed or hardware acceleration is disabled.',
      };
    }
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return { supported: true };
  } catch (err) {
    return {
      supported: false,
      reason: err instanceof Error ? err.message : 'Unable to probe WebGL 2.',
    };
  }
}
