/// <reference lib="webworker" />
import { selectBestBlackMove } from './chessEvaluation';

export interface ChessWorkerRequest {
  requestId: number;
  epoch: number;
  initialFen: string;
  moveHistorySan: string[];
  expectedFen: string;
}

export interface ChessWorkerResponse {
  requestId: number;
  epoch: number;
  moveSan?: string;
  error?: string;
}

self.addEventListener('message', (event: MessageEvent<ChessWorkerRequest>) => {
  const { requestId, epoch, initialFen, moveHistorySan, expectedFen } =
    event.data;
  try {
    const result = selectBestBlackMove(initialFen, moveHistorySan, expectedFen);
    const response: ChessWorkerResponse = {
      requestId,
      epoch,
      moveSan: result.moveSan,
    };
    self.postMessage(response);
  } catch (err) {
    const response: ChessWorkerResponse = {
      requestId,
      epoch,
      error: err instanceof Error ? err.message : 'Chess AI search failed.',
    };
    self.postMessage(response);
  }
});
