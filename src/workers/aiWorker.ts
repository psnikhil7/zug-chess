import { findBestMove } from '../lib/engine';

export interface AiWorkerRequest {
  id: number;
  fen: string;
  depth: number;
  quiescenceDepth: number;
  randomness: number;
  useBook?: boolean;
  timeBudgetMs?: number;
}

self.onmessage = (event: MessageEvent<AiWorkerRequest>) => {
  const { id, fen, depth, quiescenceDepth, randomness, useBook, timeBudgetMs } = event.data;
  const result = findBestMove(fen, {
    depth,
    quiescenceDepth,
    randomness,
    useBook: useBook ?? true,
    timeBudgetMs: timeBudgetMs ?? 1500,
  });
  self.postMessage({ id, ...result });
};
