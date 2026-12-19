import * as THREE from 'three';
import type { Color, PieceSymbol, Square } from 'chess.js';
import type { ChessBoardCell } from './chessEngine';
import { attachOrbitPointerController } from '../shared/orbitPointerController';
import {
  addLegacyLights,
  createThreeSceneHost,
  disposeObject3D,
  toLegacyColor,
  type ThreeSceneHost,
} from '../shared/threeSceneHost';

export interface ChessSceneCallbacks {
  onSquareSelect: (square: Square) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export interface ChessSceneController {
  syncState: (
    pieces: ChessBoardCell[],
    selectedSquare: Square | null,
    legalTargets: readonly Square[],
    lastMove: { from: Square; to: Square } | null
  ) => void;
  getFrameCount: () => number;
  dispose: () => void;
}

const LIGHT_SQ_COLOR = 0x242933;
const DARK_SQ_COLOR = 0x0a0c12;

function algebraic(col: number, row: number): Square {
  return `${'abcdefgh'[col]}${8 - row}` as Square;
}

function squareCoords(col: number, row: number): { x: number; z: number } {
  return { x: col - 3.5, z: row - 3.5 };
}

function createProceduralPiece(
  type: PieceSymbol,
  color: Color,
  whiteMat: THREE.MeshPhysicalMaterial,
  blackMat: THREE.MeshPhysicalMaterial
): THREE.Group {
  const g = new THREE.Group();
  const mat = color === 'w' ? whiteMat : blackMat;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.15, 24), mat);
  base.position.y = 0.075;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.32, 0.15, 24),
    mat
  );
  pedestal.position.y = 0.225;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  g.add(pedestal);

  let top: THREE.Mesh | null = null;
  if (type === 'p') {
    top = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 24), mat);
    top.position.y = 0.55;
  } else if (type === 'r') {
    top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 24), mat);
    top.position.y = 0.5;
    const cren = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 24), mat);
    cren.position.y = 0.7;
    cren.rotation.x = Math.PI / 2;
    cren.castShadow = true;
    g.add(cren);
  } else if (type === 'n') {
    top = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.4), mat);
    top.position.set(0, 0.5, 0.1);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.4), mat);
    snout.position.set(0, 0.6, -0.15);
    snout.castShadow = true;
    g.add(snout);
    const ears = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), mat);
    ears.position.set(0, 0.8, 0.2);
    ears.castShadow = true;
    g.add(ears);
  } else if (type === 'b') {
    top = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 0.6, 24), mat);
    top.position.y = 0.6;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), mat);
    bead.position.y = 1.0;
    bead.castShadow = true;
    g.add(bead);
  } else if (type === 'q') {
    top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.7, 24), mat);
    top.position.y = 0.65;
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.1, 0.15, 8),
      mat
    );
    crown.position.y = 1.05;
    crown.castShadow = true;
    g.add(crown);
  } else if (type === 'k') {
    top = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.7, 24), mat);
    top.position.y = 0.65;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), mat);
    crossV.position.y = 1.15;
    crossV.castShadow = true;
    g.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.08), mat);
    crossH.position.y = 1.15;
    crossH.castShadow = true;
    g.add(crossH);
  }

  if (top) {
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
  }

  g.scale.set(0.75, 0.75, 0.75);
  return g;
}

export function createChessScene(
  container: HTMLElement,
  callbacks: ChessSceneCallbacks
): ChessSceneController {
  const scene = new THREE.Scene();
  const isMobile = (container.clientWidth || 320) < 480;
  addLegacyLights(scene, isMobile);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 5.6, 5.0);
  camera.lookAt(0, 0, 0.3);

  const wrapper = new THREE.Group();
  wrapper.scale.set(0.66, 0.66, 0.66);
  scene.add(wrapper);

  const boardGroup = new THREE.Group();
  const piecesGroup = new THREE.Group();
  const highlightGroup = new THREE.Group();
  wrapper.add(boardGroup, piecesGroup, highlightGroup);

  const squareMeshes = new Map<
    Square,
    { mesh: THREE.Mesh; baseMat: THREE.MeshPhysicalMaterial }
  >();

  // Board base
  const boardBase = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.1, 8.4),
    new THREE.MeshPhysicalMaterial({
      color: toLegacyColor(0x111111),
      roughness: 0.8,
      metalness: 0.2,
    })
  );
  boardBase.position.y = -0.06;
  boardBase.receiveShadow = true;
  boardGroup.add(boardBase);

  const sharedSqGeo = new THREE.BoxGeometry(1, 0.12, 1);
  const lightSqMat = new THREE.MeshPhysicalMaterial({
    color: toLegacyColor(LIGHT_SQ_COLOR),
    roughness: 0.18,
    metalness: 0.1,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  });
  const darkSqMat = new THREE.MeshPhysicalMaterial({
    color: toLegacyColor(DARK_SQ_COLOR),
    roughness: 0.18,
    metalness: 0.1,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  });
  const lastMoveLightMat = lightSqMat.clone();
  lastMoveLightMat.emissive.copy(toLegacyColor(0xaaaa33));
  lastMoveLightMat.emissiveIntensity = 0.28;
  const lastMoveDarkMat = darkSqMat.clone();
  lastMoveDarkMat.emissive.copy(toLegacyColor(0xaaaa33));
  lastMoveDarkMat.emissiveIntensity = 0.28;
  const selectedMat = lightSqMat.clone();
  selectedMat.emissive.copy(toLegacyColor(0x4f8ef7));
  selectedMat.emissiveIntensity = 0.36;
  const selectedDarkMat = darkSqMat.clone();
  selectedDarkMat.emissive.copy(toLegacyColor(0x4f8ef7));
  selectedDarkMat.emissiveIntensity = 0.36;

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const isLight = (r + c) % 2 === 0;
      const baseMat = isLight ? lightSqMat : darkSqMat;
      const sq = new THREE.Mesh(sharedSqGeo, baseMat);
      sq.receiveShadow = true;
      const { x, z } = squareCoords(c, r);
      sq.position.set(x, 0, z);
      const name = algebraic(c, r);
      sq.userData = { square: name, isLight };
      boardGroup.add(sq);
      squareMeshes.set(name, { mesh: sq, baseMat });
    }
  }

  const whitePieceMat = new THREE.MeshPhysicalMaterial({
    color: toLegacyColor(0x939aab),
    roughness: 0.15,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  // Slight subtle specular readability boost on charcoal black pieces so silhouettes stay sharp over dark squares
  const blackPieceMat = new THREE.MeshPhysicalMaterial({
    color: toLegacyColor(0x161b26),
    roughness: 0.16,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const ringGeo = new THREE.RingGeometry(0.25, 0.35, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: toLegacyColor(0x3ecf8e),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });

  let rotY = 0;
  let rotX = -0.05;
  wrapper.rotation.y = rotY;
  wrapper.rotation.x = rotX;

  const host: ThreeSceneHost = createThreeSceneHost({
    container,
    canvasTestId: 'chess-webgl-canvas',
    scene,
    camera,
    onResize: (w, h) => {
      const aspect = w / Math.max(h, 1);
      // Expand distance slightly on portrait/narrow viewports so full 8x8 corners remain visible
      const zoomFactor = aspect < 1.2 ? Math.min(1.42, 1.22 / aspect) : 1;
      camera.position.set(0, 5.6 * zoomFactor, 5.0 * zoomFactor);
      camera.lookAt(0, 0, 0.3);
    },
    onContextLost: callbacks.onContextLost,
    onContextRestored: callbacks.onContextRestored,
  });

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const pickTargets = Array.from(squareMeshes.values()).map((entry) => entry.mesh);

  const detachPointer = attachOrbitPointerController(host.canvas, {
    thresholdPx: 4,
    onMove: (dx, dy) => {
      rotY += dx * 0.01;
      rotX = Math.max(-0.5, Math.min(0.7, rotX + dy * 0.01));
      wrapper.rotation.y = rotY;
      wrapper.rotation.x = rotX;
      host.requestRender();
    },
    onEnd: (wasDrag, event) => {
      if (wasDrag) return;
      const rect = host.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length > 0) {
        const sq = hits[0].object.userData?.square as Square | undefined;
        if (sq) callbacks.onSquareSelect(sq);
      }
    },
  });

  let lastPiecesSignature = '';

  const syncState: ChessSceneController['syncState'] = (
    pieces,
    selectedSquare,
    legalTargets,
    lastMove
  ) => {
    const signature = pieces
      .map((p) => `${p.square}:${p.color}${p.type}`)
      .join('|');
    if (signature !== lastPiecesSignature) {
      lastPiecesSignature = signature;
      while (piecesGroup.children.length > 0) {
        const child = piecesGroup.children[0];
        piecesGroup.remove(child);
        disposeObject3D(child);
      }
      for (const cell of pieces) {
        const mesh = createProceduralPiece(
          cell.type,
          cell.color,
          whitePieceMat,
          blackPieceMat
        );
        const { x, z } = squareCoords(cell.col, cell.row);
        mesh.position.set(x, 0.06, z);
        piecesGroup.add(mesh);
      }
    }

    // Reset emissive and last-move highlights via shared material pool
    for (const entry of squareMeshes.values()) {
      entry.mesh.material = entry.baseMat;
    }

    if (lastMove) {
      for (const sqName of [lastMove.from, lastMove.to]) {
        const sq = squareMeshes.get(sqName);
        if (sq) {
          sq.mesh.material = sq.mesh.userData.isLight
            ? lastMoveLightMat
            : lastMoveDarkMat;
        }
      }
    }

    if (selectedSquare) {
      const sel = squareMeshes.get(selectedSquare);
      if (sel) {
        sel.mesh.material = sel.mesh.userData.isLight
          ? selectedMat
          : selectedDarkMat;
      }
    }

    while (highlightGroup.children.length > 0) {
      highlightGroup.remove(highlightGroup.children[0]);
    }
    for (const target of legalTargets) {
      const col = 'abcdefgh'.indexOf(target[0]);
      const row = 8 - Number.parseInt(target[1], 10);
      if (col < 0 || Number.isNaN(row)) continue;
      const { x, z } = squareCoords(col, row);
      const dot = new THREE.Mesh(ringGeo, ringMat);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(x, 0.065, z);
      highlightGroup.add(dot);
    }

    host.requestRender();
  };

  return {
    syncState,
    getFrameCount: host.getFrameCount,
    dispose: () => {
      detachPointer();
      host.dispose();
      lightSqMat.dispose();
      darkSqMat.dispose();
      lastMoveLightMat.dispose();
      lastMoveDarkMat.dispose();
      selectedMat.dispose();
      selectedDarkMat.dispose();
      whitePieceMat.dispose();
      blackPieceMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      sharedSqGeo.dispose();
    },
  };
}
