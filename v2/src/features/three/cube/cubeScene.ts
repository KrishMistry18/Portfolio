import * as THREE from 'three';
import { attachOrbitPointerController } from '../shared/orbitPointerController';
import {
  addLegacyLights,
  createThreeSceneHost,
  toLegacyColor,
  type ThreeSceneHost,
} from '../shared/threeSceneHost';
import {
  applyCubeTurn,
  CUBE_LAYERS,
  createSolvedCubeState,
  getAxisCoord,
  type CubeFace,
  type CubeLogicalState,
  type CubeletState,
  type IntMat3,
} from './cubeState';
import { BoundedCubeMoveQueue, type CubeMoveCommand } from './cubeMoves';

export interface CubeSceneCallbacks {
  getReducedMotion: () => boolean;
  onStateCommitted: (next: CubeLogicalState) => void;
  onQueueBusy?: (queuedCount: number, capacity: number) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export interface CubeSceneController {
  enqueueMove: (face: CubeFace, reverse?: boolean) => boolean;
  enqueueMoves: (moves: readonly CubeMoveCommand[]) => {
    enqueued: number;
    dropped: number;
  };
  resetToState: (nextState: CubeLogicalState) => void;
  getQueueLength: () => number;
  getFrameCount: () => number;
  dispose: () => void;
}

const GAP = 1.02;
const SIZE = 0.96;
const TURN_DURATION_MS = 260;

const CUBE_COLORS = {
  right: 0x610000,
  left: 0x823100,
  top: 0x6e737a,
  bottom: 0x735e00,
  front: 0x0a4a22,
  back: 0x002755,
  inner: 0x111111,
} as const;

function applyOrientMatrix(mesh: THREE.Mesh, orient: IntMat3): void {
  const mat4 = new THREE.Matrix4().set(
    orient[0],
    orient[1],
    orient[2],
    0,
    orient[3],
    orient[4],
    orient[5],
    0,
    orient[6],
    orient[7],
    orient[8],
    0,
    0,
    0,
    0,
    1
  );
  mesh.quaternion.setFromRotationMatrix(mat4);
}

export function createCubeScene(
  container: HTMLElement,
  initialState: CubeLogicalState,
  callbacks: CubeSceneCallbacks
): CubeSceneController {
  const scene = new THREE.Scene();
  const isMobile = (container.clientWidth || 320) < 480;
  // Floating cube has no floor plane, so omitting depth shadow pass avoids extra
  // clearcoat shadow-pass shader compilation on cold initialization.
  addLegacyLights(scene, isMobile, false);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(3.15, 2.75, 4.45);
  camera.lookAt(0, 0, 0);

  const wrapper = new THREE.Group();
  const cubeGroup = new THREE.Group();
  cubeGroup.scale.set(0.70, 0.70, 0.70);
  wrapper.add(cubeGroup);
  scene.add(wrapper);

  // Balanced 3-face perspective showing Front (Green), Right (Red), and Top (Silver)
  let rotY = -0.22;
  let rotX = 0.12;
  wrapper.rotation.y = rotY;
  wrapper.rotation.x = rotX;

  const makeMat = (color: number) =>
    new THREE.MeshPhysicalMaterial({
      color: toLegacyColor(color),
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

  const matsByColor = new Map<number, THREE.MeshPhysicalMaterial>();
  for (const hex of Object.values(CUBE_COLORS)) {
    matsByColor.set(hex, makeMat(hex));
  }

  const sharedBoxGeo = new THREE.BoxGeometry(SIZE, SIZE, SIZE);
  const cubeletMeshes = new Map<
    string,
    { mesh: THREE.Mesh; logical: CubeletState }
  >();

  let logicalState: CubeLogicalState = initialState;

  const syncAllMeshesToLogical = (state: CubeLogicalState, activePivot: THREE.Group | null) => {
    if (activePivot) {
      while (activePivot.children.length > 0) {
        const child = activePivot.children[0];
        activePivot.remove(child);
        cubeGroup.add(child);
      }
      cubeGroup.remove(activePivot);
    }

    for (const c of state.cubelets) {
      let entry = cubeletMeshes.get(c.id);
      if (!entry) {
        const [hx, hy, hz] = c.home;
        const mats = [
          matsByColor.get(hx === 1 ? CUBE_COLORS.right : CUBE_COLORS.inner)!,
          matsByColor.get(hx === -1 ? CUBE_COLORS.left : CUBE_COLORS.inner)!,
          matsByColor.get(hy === 1 ? CUBE_COLORS.top : CUBE_COLORS.inner)!,
          matsByColor.get(hy === -1 ? CUBE_COLORS.bottom : CUBE_COLORS.inner)!,
          matsByColor.get(hz === 1 ? CUBE_COLORS.front : CUBE_COLORS.inner)!,
          matsByColor.get(hz === -1 ? CUBE_COLORS.back : CUBE_COLORS.inner)!,
        ];
        const mesh = new THREE.Mesh(sharedBoxGeo, mats);
        mesh.userData = { cubeletId: c.id };
        cubeGroup.add(mesh);
        entry = { mesh, logical: c };
        cubeletMeshes.set(c.id, entry);
      }
      entry.logical = c;
      entry.mesh.position.set(c.pos[0] * GAP, c.pos[1] * GAP, c.pos[2] * GAP);
      applyOrientMatrix(entry.mesh, c.orient);
    }
  };

  syncAllMeshesToLogical(logicalState, null);

  interface ActiveTurn {
    epoch: number;
    move: CubeMoveCommand;
    axis: 'x' | 'y' | 'z';
    targetAngle: number;
    startMs: number;
    pivot: THREE.Group;
    committed: boolean;
  }

  const queue = new BoundedCubeMoveQueue();
  let sessionEpoch = 0;
  let activeTurn: ActiveTurn | null = null;
  let swipeStartCubelet: CubeletState | null = null;

  const commitTurnAndSnap = (turn: ActiveTurn) => {
    if (turn.committed || turn.epoch !== sessionEpoch) return;
    turn.committed = true;
    logicalState = applyCubeTurn(logicalState, turn.move.face, turn.move.reverse);
    syncAllMeshesToLogical(logicalState, turn.pivot);
    activeTurn = null;
    callbacks.onStateCommitted(logicalState);
  };

  const beginNextQueuedTurn = (nowMs: number) => {
    if (activeTurn) return;
    if (callbacks.getReducedMotion()) {
      let next = queue.shift();
      let changed = false;
      while (next) {
        logicalState = applyCubeTurn(logicalState, next.face, next.reverse);
        changed = true;
        next = queue.shift();
      }
      if (changed) {
        syncAllMeshesToLogical(logicalState, null);
        callbacks.onStateCommitted(logicalState);
      }
      return;
    }

    const nextMove = queue.shift();
    if (!nextMove) return;

    const def = CUBE_LAYERS[nextMove.face];
    const targetAngle = nextMove.reverse
      ? -def.baseAngleSign * (Math.PI / 2)
      : def.baseAngleSign * (Math.PI / 2);

    const pivot = new THREE.Group();
    cubeGroup.add(pivot);

    for (const c of logicalState.cubelets) {
      if (getAxisCoord(c.pos, def.axis) === def.layerCoord) {
        const entry = cubeletMeshes.get(c.id);
        if (entry) {
          cubeGroup.remove(entry.mesh);
          pivot.add(entry.mesh);
        }
      }
    }

    activeTurn = {
      epoch: sessionEpoch,
      move: nextMove,
      axis: def.axis,
      targetAngle,
      startMs: nowMs,
      pivot,
      committed: false,
    };
  };

  const host: ThreeSceneHost = createThreeSceneHost({
    container,
    canvasTestId: 'cube-webgl-canvas',
    scene,
    camera,
    onResize: (w, h) => {
      const aspect = w / Math.max(h, 1);
      const scaleOut = aspect < 1.15 ? Math.min(1.42, 1.18 / aspect) : 1;
      camera.position.set(3.15 * scaleOut, 2.75 * scaleOut, 4.45 * scaleOut);
      camera.lookAt(0, 0, 0);
    },
    onBeforeRender: (nowMs) => {
      if (!activeTurn && queue.length > 0) {
        beginNextQueuedTurn(nowMs);
      }
      if (!activeTurn) {
        return false;
      }

      const elapsed = nowMs - activeTurn.startMs;
      const t = Math.min(1, elapsed / TURN_DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      activeTurn.pivot.rotation[activeTurn.axis] =
        activeTurn.targetAngle * eased;

      if (t >= 1) {
        commitTurnAndSnap(activeTurn);
        if (queue.length > 0) {
          beginNextQueuedTurn(nowMs);
        }
      }
      return Boolean(activeTurn) || queue.length > 0;
    },
    onVisibilitySuspend: () => {
      // Finish an active quarter-turn logically cleanly so pivot reparenting
      // never stays half-rotated while paused; queued moves stay pending until visible.
      if (activeTurn) {
        commitTurnAndSnap(activeTurn);
      }
    },
    onVisibilityResume: () => {
      if (queue.length > 0) {
        host.requestRender();
      }
    },
    onContextLost: () => {
      if (activeTurn) {
        commitTurnAndSnap(activeTurn);
      }
      callbacks.onContextLost();
    },
    onContextRestored: callbacks.onContextRestored,
  });

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const detachPointer = attachOrbitPointerController(host.canvas, {
    thresholdPx: 4,
    onStart: (event) => {
      const rect = host.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const pickList = Array.from(cubeletMeshes.values()).map((v) => v.mesh);
      const hits = raycaster.intersectObjects(pickList, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData?.cubeletId as string | undefined;
        swipeStartCubelet =
          logicalState.cubelets.find((c) => c.id === id) ?? null;
      } else {
        swipeStartCubelet = null;
      }
    },
    onMove: (dx, dy) => {
      if (swipeStartCubelet) return;
      rotY += dx * 0.012;
      rotX = Math.max(-1.1, Math.min(1.1, rotX + dy * 0.012));
      wrapper.rotation.y = rotY;
      wrapper.rotation.x = rotX;
      host.requestRender();
    },
    onEnd: (wasDrag, event, startX, startY) => {
      if (wasDrag && swipeStartCubelet) {
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;
        const [gx, gy, gz] = swipeStartCubelet.pos;
        const faceZ = gz !== 0;
        const faceX = !faceZ && gx !== 0;
        const faceY = !faceZ && !faceX && gy !== 0;

        if (Math.abs(dx) > Math.abs(dy)) {
          const rev = dx < 0;
          if (faceZ || faceX) {
            if (gy > 0) enqueueMove('U', rev);
            else if (gy < 0) enqueueMove('D', !rev);
            else enqueueMove('E', !rev);
          } else if (faceY) {
            if (gz > 0) enqueueMove('F', !rev);
            else if (gz < 0) enqueueMove('B', rev);
            else enqueueMove('S', !rev);
          }
        } else {
          const rev = dy > 0;
          if (faceZ || faceY) {
            if (gx > 0) enqueueMove('R', rev);
            else if (gx < 0) enqueueMove('L', !rev);
            else enqueueMove('M', !rev);
          } else if (faceX) {
            if (gz > 0) enqueueMove('F', !rev);
            else if (gz < 0) enqueueMove('B', rev);
            else enqueueMove('S', !rev);
          }
        }
      }
      swipeStartCubelet = null;
    },
    onCancel: () => {
      swipeStartCubelet = null;
    },
  });

  const enqueueMove: CubeSceneController['enqueueMove'] = (
    face,
    reverse = false
  ) => {
    const ok = queue.enqueue({ face, reverse });
    if (!ok) {
      callbacks.onQueueBusy?.(queue.length, queue.capacity);
      return false;
    }
    host.requestRender();
    return true;
  };

  const enqueueMoves: CubeSceneController['enqueueMoves'] = (moves) => {
    const res = queue.enqueueMany(moves);
    if (res.dropped > 0) {
      callbacks.onQueueBusy?.(queue.length, queue.capacity);
    }
    if (res.enqueued > 0) {
      host.requestRender();
    }
    return res;
  };

  const resetToState: CubeSceneController['resetToState'] = (nextState) => {
    sessionEpoch += 1;
    queue.clear();
    const stalePivot = activeTurn?.pivot ?? null;
    activeTurn = null;
    swipeStartCubelet = null;
    logicalState = nextState ?? createSolvedCubeState();
    syncAllMeshesToLogical(logicalState, stalePivot);
    host.requestRender();
  };

  return {
    enqueueMove,
    enqueueMoves,
    resetToState,
    getQueueLength: () => queue.length,
    getFrameCount: host.getFrameCount,
    dispose: () => {
      sessionEpoch += 1;
      queue.clear();
      activeTurn = null;
      detachPointer();
      host.dispose();
      for (const m of matsByColor.values()) m.dispose();
      sharedBoxGeo.dispose();
    },
  };
}
