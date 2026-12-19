export type CubeFace = 'U' | 'E' | 'D' | 'L' | 'M' | 'R' | 'F' | 'S' | 'B';
export type CubeAxis = 'x' | 'y' | 'z';
export type Int3 = readonly [number, number, number];
/** Row-major 3x3 integer orthogonal rotation matrix with determinant +1 */
export type IntMat3 = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface CubeletState {
  id: string;
  home: Int3;
  pos: Int3;
  orient: IntMat3;
}

export interface CubeLogicalState {
  cubelets: CubeletState[];
  moveCount: number;
}

export interface CubeLayerDefinition {
  face: CubeFace;
  axis: CubeAxis;
  layerCoord: -1 | 0 | 1;
  baseAngleSign: 1 | -1;
  label: string;
  description: string;
}

export const CUBE_FACE_ORDER: readonly CubeFace[] = [
  'U',
  'E',
  'D',
  'L',
  'M',
  'R',
  'F',
  'S',
  'B',
];

export const CUBE_LAYERS: Record<CubeFace, CubeLayerDefinition> = {
  U: {
    face: 'U',
    axis: 'y',
    layerCoord: 1,
    baseAngleSign: -1,
    label: 'U',
    description: 'Up (top horizontal layer)',
  },
  E: {
    face: 'E',
    axis: 'y',
    layerCoord: 0,
    baseAngleSign: 1,
    label: 'E',
    description: 'Equator (middle horizontal slice)',
  },
  D: {
    face: 'D',
    axis: 'y',
    layerCoord: -1,
    baseAngleSign: 1,
    label: 'D',
    description: 'Down (bottom horizontal layer)',
  },
  L: {
    face: 'L',
    axis: 'x',
    layerCoord: -1,
    baseAngleSign: 1,
    label: 'L',
    description: 'Left (left vertical layer)',
  },
  M: {
    face: 'M',
    axis: 'x',
    layerCoord: 0,
    baseAngleSign: 1,
    label: 'M',
    description: 'Middle (center vertical slice)',
  },
  R: {
    face: 'R',
    axis: 'x',
    layerCoord: 1,
    baseAngleSign: -1,
    label: 'R',
    description: 'Right (right vertical layer)',
  },
  F: {
    face: 'F',
    axis: 'z',
    layerCoord: 1,
    baseAngleSign: -1,
    label: 'F',
    description: 'Front (facing layer)',
  },
  S: {
    face: 'S',
    axis: 'z',
    layerCoord: 0,
    baseAngleSign: -1,
    label: 'S',
    description: 'Standing (middle front-back slice)',
  },
  B: {
    face: 'B',
    axis: 'z',
    layerCoord: -1,
    baseAngleSign: 1,
    label: 'B',
    description: 'Back (rear layer)',
  },
};

export const IDENTITY_MAT3: IntMat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export function createSolvedCubeState(): CubeLogicalState {
  const cubelets: CubeletState[] = [];
  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let z = -1; z <= 1; z += 1) {
        cubelets.push({
          id: `${x},${y},${z}`,
          home: [x, y, z],
          pos: [x, y, z],
          orient: IDENTITY_MAT3,
        });
      }
    }
  }
  return { cubelets, moveCount: 0 };
}

/**
 * Exact integer 90-degree rotation matrix matching right-hand rule around +axis
 * for sign = +1 (+90deg) or -1 (-90deg).
 */
export function quarterTurnMatrix(axis: CubeAxis, sign: 1 | -1): IntMat3 {
  if (axis === 'x') {
    return sign === 1
      ? [1, 0, 0, 0, 0, -1, 0, 1, 0]
      : [1, 0, 0, 0, 0, 1, 0, -1, 0];
  }
  if (axis === 'y') {
    return sign === 1
      ? [0, 0, 1, 0, 1, 0, -1, 0, 0]
      : [0, 0, -1, 0, 1, 0, 1, 0, 0];
  }
  return sign === 1
    ? [0, -1, 0, 1, 0, 0, 0, 0, 1]
    : [0, 1, 0, -1, 0, 0, 0, 0, 1];
}

function mulMatVec(m: IntMat3, v: Int3): Int3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

function mulMatMat(a: IntMat3, b: IntMat3): IntMat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

export function getAxisCoord(pos: Int3, axis: CubeAxis): number {
  return axis === 'x' ? pos[0] : axis === 'y' ? pos[1] : pos[2];
}

export function applyCubeTurn(
  state: CubeLogicalState,
  face: CubeFace,
  reverse = false
): CubeLogicalState {
  const def = CUBE_LAYERS[face];
  const sign: 1 | -1 = reverse
    ? ((def.baseAngleSign * -1) as 1 | -1)
    : def.baseAngleSign;
  const rotMat = quarterTurnMatrix(def.axis, sign);

  const cubelets = state.cubelets.map((c) => {
    if (getAxisCoord(c.pos, def.axis) !== def.layerCoord) {
      return c;
    }
    return {
      id: c.id,
      home: c.home,
      pos: mulMatVec(rotMat, c.pos),
      orient: mulMatMat(rotMat, c.orient),
    };
  });

  return {
    cubelets,
    moveCount: state.moveCount + 1,
  };
}

export function isCubeSolved(state: CubeLogicalState): boolean {
  return state.cubelets.every(
    (c) =>
      c.pos[0] === c.home[0] &&
      c.pos[1] === c.home[1] &&
      c.pos[2] === c.home[2] &&
      c.orient.every((v, idx) => v === IDENTITY_MAT3[idx])
  );
}

export function matrixDet3(m: IntMat3): number {
  return (
    m[0] * (m[4] * m[8] - m[5] * m[7]) -
    m[1] * (m[3] * m[8] - m[5] * m[6]) +
    m[2] * (m[3] * m[7] - m[4] * m[6])
  );
}

export function isOrthogonalMatrix(m: IntMat3): boolean {
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      const dot =
        m[0 * 3 + i] * m[0 * 3 + j] +
        m[1 * 3 + i] * m[1 * 3 + j] +
        m[2 * 3 + i] * m[2 * 3 + j];
      if (dot !== (i === j ? 1 : 0)) return false;
    }
  }
  return matrixDet3(m) === 1;
}

export function validateCubeState(state: CubeLogicalState): {
  valid: boolean;
  error?: string;
} {
  if (state.cubelets.length !== 27) {
    return { valid: false, error: `Expected 27 cubelets, got ${state.cubelets.length}` };
  }
  const seenIds = new Set<string>();
  const seenPos = new Set<string>();
  for (const c of state.cubelets) {
    if (seenIds.has(c.id)) {
      return { valid: false, error: `Duplicate cubelet id: ${c.id}` };
    }
    seenIds.add(c.id);

    const [x, y, z] = c.pos;
    if (
      ![x, y, z].every((n) => Number.isInteger(n) && n >= -1 && n <= 1)
    ) {
      return { valid: false, error: `Invalid coordinates for ${c.id}: ${c.pos.join(',')}` };
    }
    const posKey = `${x},${y},${z}`;
    if (seenPos.has(posKey)) {
      return { valid: false, error: `Duplicate occupied position ${posKey}` };
    }
    seenPos.add(posKey);

    if (!isOrthogonalMatrix(c.orient)) {
      return { valid: false, error: `Invalid orientation matrix on cubelet ${c.id}` };
    }
  }
  return { valid: true };
}
