import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChessGameState } from './chessEngine';
import type {
  ChessWorkerRequest,
  ChessWorkerResponse,
} from './chessAi.worker';
import { selectBestBlackMoveCooperative } from './chessEvaluation';

interface UseChessAiWorkerOptions {
  onAiMove: (moveSan: string) => void;
}

export interface ChessAiController {
  thinking: boolean;
  aiError: string | null;
  requestAiMove: (state: ChessGameState) => void;
  cancelPending: () => void;
}

export function useChessAiWorker({
  onAiMove,
}: UseChessAiWorkerOptions): ChessAiController {
  const [thinking, setThinking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const epochRef = useRef(0);
  const activeRequestIdRef = useRef<number | null>(null);
  const thinkingTimerRef = useRef<number | null>(null);
  const onAiMoveRef = useRef(onAiMove);
  onAiMoveRef.current = onAiMove;

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  const clearPendingTimer = useCallback(() => {
    if (thinkingTimerRef.current !== null) {
      window.clearTimeout(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
  }, []);

  const cancelPending = useCallback(() => {
    epochRef.current += 1;
    activeRequestIdRef.current = null;
    clearPendingTimer();
    terminateWorker();
    setThinking(false);
    setAiError(null);
  }, [clearPendingTimer, terminateWorker]);

  useEffect(() => {
    return () => {
      epochRef.current += 1;
      activeRequestIdRef.current = null;
      clearPendingTimer();
      terminateWorker();
    };
  }, [clearPendingTimer, terminateWorker]);

  const ensureWorker = useCallback(
    (activeEpoch: number): Worker | null => {
      if (workerRef.current) return workerRef.current;
      if (typeof Worker === 'undefined') return null;

      try {
        const worker = new Worker(
          new URL('./chessAi.worker.ts', import.meta.url),
          { type: 'module' }
        );
        worker.onmessage = (event: MessageEvent<ChessWorkerResponse>) => {
          const { requestId, epoch, moveSan, error } = event.data;
          if (
            epoch !== epochRef.current ||
            requestId !== activeRequestIdRef.current
          ) {
            return;
          }
          activeRequestIdRef.current = null;
          setThinking(false);
          if (error || !moveSan) {
            setAiError(error ?? 'AI returned an empty move.');
            return;
          }
          setAiError(null);
          onAiMoveRef.current(moveSan);
        };
        worker.onerror = () => {
          if (activeEpoch !== epochRef.current) return;
          activeRequestIdRef.current = null;
          setThinking(false);
          setAiError('Chess AI worker encountered an error.');
          terminateWorker();
        };
        workerRef.current = worker;
        return worker;
      } catch {
        return null;
      }
    },
    [terminateWorker]
  );

  const requestAiMove = useCallback(
    (state: ChessGameState) => {
      if (state.isGameOver || state.turn !== 'b') return;
      clearPendingTimer();

      requestIdRef.current += 1;
      const reqId = requestIdRef.current;
      const currentEpoch = epochRef.current;
      activeRequestIdRef.current = reqId;
      setAiError(null);
      setThinking(true);

      thinkingTimerRef.current = window.setTimeout(() => {
        thinkingTimerRef.current = null;
        if (
          currentEpoch !== epochRef.current ||
          reqId !== activeRequestIdRef.current
        ) {
          return;
        }

        const worker = ensureWorker(currentEpoch);
        if (worker) {
          const payload: ChessWorkerRequest = {
            requestId: reqId,
            epoch: currentEpoch,
            initialFen: state.initialFen,
            moveHistorySan: [...state.moveHistorySan],
            expectedFen: state.fen,
          };
          worker.postMessage(payload);
          return;
        }

        void selectBestBlackMoveCooperative(
          state.initialFen,
          state.moveHistorySan,
          state.fen,
          () =>
            currentEpoch !== epochRef.current ||
            reqId !== activeRequestIdRef.current
        )
          .then((res) => {
            if (
              currentEpoch !== epochRef.current ||
              reqId !== activeRequestIdRef.current
            ) {
              return;
            }
            activeRequestIdRef.current = null;
            setThinking(false);
            if (!res) {
              setAiError('Could not compute an AI move in this state.');
              return;
            }
            onAiMoveRef.current(res.moveSan);
          })
          .catch((err) => {
            if (
              currentEpoch !== epochRef.current ||
              reqId !== activeRequestIdRef.current
            ) {
              return;
            }
            activeRequestIdRef.current = null;
            setThinking(false);
            setAiError(
              err instanceof Error ? err.message : 'Cooperative AI search failed.'
            );
          });
      }, 280);
    },
    [clearPendingTimer, ensureWorker]
  );

  return {
    thinking,
    aiError,
    requestAiMove,
    cancelPending,
  };
}
