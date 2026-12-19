import { CUBE_FACE_ORDER, type CubeFace } from './cubeState';

export interface CubeMoveCommand {
  face: CubeFace;
  reverse: boolean;
}

export const MAX_CUBE_QUEUE_LENGTH = 48;

export function invertMove(move: CubeMoveCommand): CubeMoveCommand {
  return { face: move.face, reverse: !move.reverse };
}

export function formatMoveNotation(move: CubeMoveCommand): string {
  return `${move.face}${move.reverse ? "'" : ''}`;
}

export function createSeededPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/**
 * Generates a 14-move scramble matching legacy shuffle length, avoiding trivial
 * immediate inverse cancellations so every scramble produces a genuine mix.
 */
export function generateShuffleMoves(
  count = 14,
  randomFn: () => number = Math.random
): CubeMoveCommand[] {
  const moves: CubeMoveCommand[] = [];
  for (let i = 0; i < count; i += 1) {
    let candidate: CubeMoveCommand;
    let guard = 0;
    do {
      const faceIdx = Math.min(
        CUBE_FACE_ORDER.length - 1,
        Math.floor(randomFn() * CUBE_FACE_ORDER.length)
      );
      candidate = {
        face: CUBE_FACE_ORDER[faceIdx],
        reverse: randomFn() >= 0.5,
      };
      guard += 1;
    } while (
      guard < 8 &&
      moves.length > 0 &&
      moves[moves.length - 1].face === candidate.face &&
      moves[moves.length - 1].reverse !== candidate.reverse
    );
    moves.push(candidate);
  }
  return moves;
}

export class BoundedCubeMoveQueue {
  private readonly items: CubeMoveCommand[] = [];
  private readonly maxLength: number;

  constructor(maxLength = MAX_CUBE_QUEUE_LENGTH) {
    this.maxLength = maxLength;
  }

  get length(): number {
    return this.items.length;
  }

  get capacity(): number {
    return this.maxLength;
  }

  enqueue(move: CubeMoveCommand): boolean {
    if (this.items.length >= this.maxLength) {
      return false;
    }
    this.items.push(move);
    return true;
  }

  enqueueMany(moves: readonly CubeMoveCommand[]): {
    enqueued: number;
    dropped: number;
  } {
    let enqueued = 0;
    for (const move of moves) {
      if (this.enqueue(move)) {
        enqueued += 1;
      } else {
        return { enqueued, dropped: moves.length - enqueued };
      }
    }
    return { enqueued, dropped: 0 };
  }

  shift(): CubeMoveCommand | undefined {
    return this.items.shift();
  }

  clear(): void {
    this.items.length = 0;
  }

  snapshot(): CubeMoveCommand[] {
    return [...this.items];
  }
}
