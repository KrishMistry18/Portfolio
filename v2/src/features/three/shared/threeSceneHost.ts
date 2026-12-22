import * as THREE from 'three';
import { createVisibilityController } from './visibilityController';

export interface SceneLightingHandles {
  ambient: THREE.AmbientLight;
  hemi: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  back: THREE.PointLight;
}

export function toLegacyColor(hex: number): THREE.Color {
  // Three.js r128 operated without ColorManagement, treating hex literals
  // directly as working linear RGB values before sRGB output encoding.
  return new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);
}

export function addLegacyLights(
  scene: THREE.Scene,
  isConstrainedMobile: boolean,
  enableShadows = true
): SceneLightingHandles {
  const ambient = new THREE.AmbientLight(0xffffff, 0.85);
  const hemi = new THREE.HemisphereLight(0xdce6ff, 0x1b2236, 0.55);

  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(5, 8, 5);
  key.castShadow = enableShadows;
  if (enableShadows) {
    // 1024x1024 preserves soft shadow quality while avoiding 4x fill overhead on cold start
    const shadowSize = isConstrainedMobile ? 768 : 1024;
    key.shadow.mapSize.width = shadowSize;
    key.shadow.mapSize.height = shadowSize;
    key.shadow.bias = -0.0005;
  }

  const fill = new THREE.DirectionalLight(0x9fc2ff, 1.05);
  fill.position.set(-5, 3, -4);

  const back = new THREE.PointLight(0xeebbff, 1.8, 22, 1);
  back.position.set(0, -2, -5);

  scene.add(ambient, hemi, key, fill, back);
  return { ambient, hemi, key, fill, back };
}

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'clearcoatMap',
  'clearcoatRoughnessMap',
] as const;

export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const renderable = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (renderable.geometry) {
      geometries.add(renderable.geometry);
    }
    if (renderable.material) {
      const matList = Array.isArray(renderable.material)
        ? renderable.material
        : [renderable.material];
      for (const mat of matList) {
        materials.add(mat);
        const rec = mat as unknown as Record<string, unknown>;
        for (const key of TEXTURE_KEYS) {
          const tex = rec[key];
          if (tex instanceof THREE.Texture) {
            textures.add(tex);
          }
        }
      }
    }
  });

  let disposedSummary = { geometries: geometries.size, materials: materials.size, textures: textures.size };
  for (const tex of textures) tex.dispose();
  for (const mat of materials) mat.dispose();
  for (const geo of geometries) geo.dispose();
  if (typeof window !== 'undefined') {
    const win = window as unknown as {
      __v2LabDisposeEvents?: Array<{ geometries: number; materials: number; textures: number }>;
    };
    win.__v2LabDisposeEvents = win.__v2LabDisposeEvents ?? [];
    win.__v2LabDisposeEvents.push(disposedSummary);
  }
}

export interface ThreeSceneHostOptions {
  container: HTMLElement;
  canvasTestId: string;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  onBeforeRender?: (nowMs: number) => boolean;
  onResize?: (width: number, height: number) => void;
  onVisibilitySuspend?: () => void;
  onVisibilityResume?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export interface ThreeSceneHost {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  requestRender: () => void;
  getFrameCount: () => number;
  dispose: () => void;
}

export function createThreeSceneHost(
  options: ThreeSceneHostOptions
): ThreeSceneHost {
  const { container, canvasTestId, scene, camera } = options;
  container.querySelectorAll('canvas[data-v2-webgl="true"]').forEach((n) => n.remove());
  const canvas = document.createElement('canvas');
  canvas.className = 'v2-lab-canvas';
  canvas.dataset.v2Webgl = 'true';
  canvas.dataset.testid = canvasTestId;
  container.prepend(canvas);

  const initWidth = Math.max(container.clientWidth || 300, 1);
  const initHeight = Math.max(container.clientHeight || 300, 1);
  const isConstrainedMobile = initWidth < 480;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isConstrainedMobile ? 1.5 : 2)
  );
  renderer.setSize(initWidth, initHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  camera.aspect = initWidth / initHeight;
  camera.updateProjectionMatrix();
  options.onResize?.(initWidth, initHeight);

  let disposed = false;
  let dirty = true;
  let visible = true;
  let contextLost = false;
  let frameCount = 0;
  let rafId: number | null = null;
  canvas.dataset.framesRendered = '0';

  const cancelPendingRaf = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const scheduleTick = () => {
    if (disposed || !visible || contextLost || rafId !== null) return;
    rafId = window.requestAnimationFrame(tick);
  };

  const tick = (nowMs: number) => {
    rafId = null;
    if (disposed || !visible || contextLost) return;

    const animActive = options.onBeforeRender ? options.onBeforeRender(nowMs) : false;
    if (dirty || animActive) {
      dirty = false;
      renderer.render(scene, camera);
      frameCount += 1;
      canvas.dataset.framesRendered = String(frameCount);
    }

    if (animActive || dirty) {
      scheduleTick();
    }
  };

  const requestRender = () => {
    if (disposed) return;
    dirty = true;
    scheduleTick();
  };

  const visibilityCtrl = createVisibilityController(container, (nextVisible) => {
    visible = nextVisible;
    if (!nextVisible) {
      cancelPendingRaf();
      options.onVisibilitySuspend?.();
    } else {
      options.onVisibilityResume?.();
      dirty = true;
      scheduleTick();
    }
  });
  visible = visibilityCtrl.isVisible();

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const rect = entries[0]?.contentRect;
      const w = Math.round(rect?.width ?? container.clientWidth);
      const h = Math.round(rect?.height ?? container.clientHeight);
      if (!w || !h) return;
      const narrow = w < 480;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 2)
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      options.onResize?.(w, h);
      camera.updateProjectionMatrix();
      requestRender();
    });
    resizeObserver.observe(container);
  }

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    if (disposed) return;
    contextLost = true;
    cancelPendingRaf();
    options.onContextLost?.();
  };

  const handleContextRestored = () => {
    if (disposed) return;
    contextLost = false;
    options.onContextRestored?.();
    requestRender();
  };

  canvas.addEventListener('webglcontextlost', handleContextLost);
  canvas.addEventListener('webglcontextrestored', handleContextRestored);

  scheduleTick();

  return {
    canvas,
    renderer,
    requestRender,
    getFrameCount: () => frameCount,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      cancelPendingRaf();
      visibilityCtrl.destroy();
      resizeObserver?.disconnect();
      resizeObserver = null;
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      disposeObject3D(scene);
      renderer.renderLists?.dispose();
      renderer.dispose();
      if (!contextLost) {
        try {
          const gl = renderer.getContext();
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        } catch {
          // Ignore if context already lost or unavailable
        }
      }
      canvas.remove();
    },
  };
}
