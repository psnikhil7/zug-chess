import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { MoveQuality } from '../types';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-Square Tables from White's perspective (rank 8 at index 0 -> rank 1 at index 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -22, -22, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 12, 12, 12, 12, 12, 12, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const KING_END_PST = [
  [-50, -40, -30, -20, -20, -30, -40, -50],
  [-30, -20, -10, 0, 0, -10, -20, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -30, 0, 0, 0, 0, -30, -30],
  [-50, -30, -30, -30, -30, -30, -30, -50],
];

const MATE_SCORE = 90000;

export function evaluateBoard(game: Chess): number {
  if (game.isCheckmate()) {
    return game.turn() === 'w' ? -MATE_SCORE : MATE_SCORE;
  }
  if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition() || game.isInsufficientMaterial()) {
    return 0;
  }

  const board = game.board();
  let nonKingMaterial = 0;
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq || sq.type === 'k') continue;
      nonKingMaterial += PIECE_VALUES[sq.type];
      if (sq.type === 'b') {
        if (sq.color === 'w') whiteBishops++;
        else blackBishops++;
      }
    }
  }

  const isEndgame = nonKingMaterial <= 2600;
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const row = sq.color === 'w' ? r : 7 - r;
      let pst = 0;
      switch (sq.type) {
        case 'p':
          pst = PAWN_PST[row][c];
          break;
        case 'n':
          pst = KNIGHT_PST[row][c];
          break;
        case 'b':
          pst = BISHOP_PST[row][c];
          break;
        case 'r':
          pst = ROOK_PST[row][c];
          break;
        case 'q':
          pst = QUEEN_PST[row][c];
          break;
        case 'k':
          pst = isEndgame ? KING_END_PST[row][c] : KING_MID_PST[row][c];
          break;
      }
      const total = PIECE_VALUES[sq.type] + pst;
      score += sq.color === 'w' ? total : -total;
    }
  }

  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;
  if (game.inCheck()) score += game.turn() === 'w' ? -25 : 25;

  return score;
}

function scoreMoveForOrdering(move: Move): number {
  let score = 0;
  if (move.captured) {
    score += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece];
  }
  if (move.promotion) {
    score += PIECE_VALUES[move.promotion] + 400;
  }
  if (move.san.includes('+')) score += 65;
  if (move.san === 'O-O' || move.san === 'O-O-O') score += 45;
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => scoreMoveForOrdering(b) - scoreMoveForOrdering(a));
}

function quiescence(game: Chess, alpha: number, beta: number, maximizing: boolean, qDepth: number): number {
  const standPat = evaluateBoard(game);
  if (qDepth <= 0 || game.isGameOver()) return standPat;

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;
    const captures = orderMoves(game.moves({ verbose: true }).filter((m) => Boolean(m.captured) || m.san.includes('+')));
    for (const mv of captures.slice(0, 10)) {
      game.move(mv);
      const score = quiescence(game, alpha, beta, false, qDepth - 1);
      game.undo();
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (beta > standPat) beta = standPat;
    const captures = orderMoves(game.moves({ verbose: true }).filter((m) => Boolean(m.captured) || m.san.includes('+')));
    for (const mv of captures.slice(0, 10)) {
      game.move(mv);
      const score = quiescence(game, alpha, beta, true, qDepth - 1);
      game.undo();
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function alphaBeta(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  qDepth: number,
  deadlineMs: number
): number {
  if (game.isCheckmate()) {
    // Prefer faster checkmates
    return maximizing ? -MATE_SCORE - depth * 100 : MATE_SCORE + depth * 100;
  }
  if (game.isGameOver()) return 0;
  if (depth <= 0 || Date.now() > deadlineMs) {
    return qDepth > 0 ? quiescence(game, alpha, beta, maximizing, qDepth) : evaluateBoard(game);
  }

  const moves = orderMoves(game.moves({ verbose: true }));
  if (maximizing) {
    let maxEval = -Infinity;
    for (const mv of moves) {
      game.move(mv);
      const ev = alphaBeta(game, depth - 1, alpha, beta, false, qDepth, deadlineMs);
      game.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const mv of moves) {
      game.move(mv);
      const ev = alphaBeta(game, depth - 1, alpha, beta, true, qDepth, deadlineMs);
      game.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export interface SearchResult {
  bestMove: { from: Square; to: Square; promotion?: PieceSymbol; san: string } | null;
  evalCp: number;
  mateIn: number | null;
}

const THEORY_BOOK: Record<string, string[]> = {
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -': ['e4', 'd4', 'c4', 'Nf3'],
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -': ['c5', 'e5', 'e6', 'c6'],
  'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq -': ['Nf6', 'd5', 'e6'],
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -': ['Nf3', 'Bc4', 'Nc3'],
  'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -': ['Nf3', 'Nc3', 'c3'],
  'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -': ['Bb5', 'Bc4', 'd4'],
  'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq -': ['e6', 'c6', 'dxc4'],
};

function normalizeFenKey(fen: string): string {
  return fen.split(' ').slice(0, 3).join(' ');
}

export function findBestMove(
  fen: string,
  options: { depth?: number; quiescenceDepth?: number; randomness?: number; useBook?: boolean; timeBudgetMs?: number } = {}
): SearchResult {
  const {
    depth = 3,
    quiescenceDepth = 3,
    randomness = 0,
    useBook = true,
    timeBudgetMs = 1600,
  } = options;

  const game = new Chess(fen);
  if (game.isGameOver()) {
    return { bestMove: null, evalCp: evaluateBoard(game), mateIn: null };
  }

  const legalMoves = orderMoves(game.moves({ verbose: true }));
  if (legalMoves.length === 0) {
    return { bestMove: null, evalCp: evaluateBoard(game), mateIn: null };
  }

  // Opening theory book for clean high-elo variety
  if (useBook && randomness < 25) {
    const key = normalizeFenKey(fen);
    const bookSans = THEORY_BOOK[key];
    if (bookSans && bookSans.length > 0) {
      const candidateSan = bookSans[Math.floor(Math.random() * bookSans.length)];
      const match = legalMoves.find((m) => m.san === candidateSan);
      if (match) {
        return {
          bestMove: { from: match.from, to: match.to, promotion: match.promotion, san: match.san },
          evalCp: evaluateBoard(game),
          mateIn: null,
        };
      }
    }
  }

  const maximizing = game.turn() === 'w';
  const deadlineMs = Date.now() + timeBudgetMs;

  const scoredMoves: Array<{ move: Move; score: number }> = [];
  let alpha = -Infinity;
  let beta = Infinity;

  for (const mv of legalMoves) {
    game.move(mv);
    const score = alphaBeta(game, Math.max(0, depth - 1), alpha, beta, !maximizing, quiescenceDepth, deadlineMs);
    game.undo();

    scoredMoves.push({ move: mv, score });
    if (maximizing && score > alpha) alpha = score;
    if (!maximizing && score < beta) beta = score;
  }

  scoredMoves.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));

  let chosen = scoredMoves[0];
  if (randomness > 0 && scoredMoves.length > 1) {
    const topSlice = scoredMoves.slice(0, Math.min(3, scoredMoves.length));
    const weighted = topSlice.filter((item) => Math.abs(item.score - chosen.score) <= randomness * 4);
    if (weighted.length > 1) {
      chosen = weighted[Math.floor(Math.random() * weighted.length)];
    }
  }

  const absScore = Math.abs(chosen.score);
  let mateIn: number | null = null;
  if (absScore >= MATE_SCORE - 500) {
    mateIn = Math.max(1, Math.ceil((depth - (absScore - MATE_SCORE) / 100) / 2));
  }

  return {
    bestMove: {
      from: chosen.move.from,
      to: chosen.move.to,
      promotion: chosen.move.promotion,
      san: chosen.move.san,
    },
    evalCp: chosen.score,
    mateIn,
  };
}

export function classifyMoveQuality(evalBeforeWhite: number, evalAfterWhite: number, moverColor: 'w' | 'b'): MoveQuality {
  // Positive loss means the player lost advantage
  const delta = moverColor === 'w' ? evalBeforeWhite - evalAfterWhite : evalAfterWhite - evalBeforeWhite;
  if (delta <= -120) return 'brilliant';
  if (delta <= 15) return 'best';
  if (delta <= 45) return 'great';
  if (delta <= 110) return 'inaccuracy';
  if (delta <= 250) return 'mistake';
  return 'blunder';
}

export function computeAccuracy(qualities: MoveQuality[]): number {
  if (qualities.length === 0) return 100;
  const weights: Record<MoveQuality, number> = {
    brilliant: 100,
    best: 98,
    great: 92,
    inaccuracy: 74,
    mistake: 48,
    blunder: 18,
  };
  const total = qualities.reduce((sum, q) => sum + weights[q], 0);
  return Math.round(total / qualities.length);
}
