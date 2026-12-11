import React, { useMemo, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { BoardTheme } from '../types';
import { LuxuryPiece, PieceSvgDefs } from './LuxuryPieces';

interface Arrow {
  from: Square;
  to: Square;
  color: string;
}

interface ChessBoardProps {
  fen: string;
  theme: BoardTheme;
  orientation?: 'w' | 'b';
  interactive?: boolean;
  canMoveColor?: 'w' | 'b' | 'both' | 'none';
  lastMove?: { from: Square; to: Square } | null;
  hintArrow?: { from: Square; to: Square } | null;
  evalCp?: number;
  mateIn?: number | null;
  showEvalBar?: boolean;
  onMove: (from: Square, to: Square, promotion?: PieceSymbol) => boolean | void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

function squareToCoords(sq: Square, orientation: 'w' | 'b'): { x: number; y: number } {
  const fileIdx = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rankIdx = RANKS.indexOf(sq[1] as (typeof RANKS)[number]);
  const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'w' ? rankIdx : 7 - rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  theme,
  orientation = 'w',
  interactive = true,
  canMoveColor = 'both',
  lastMove = null,
  hintArrow = null,
  evalCp = 0,
  mateIn = null,
  showEvalBar = true,
  onMove,
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square; color: 'w' | 'b' } | null>(null);
  const [rightHighlights, setRightHighlights] = useState<Record<string, boolean>>({});
  const [userArrows, setUserArrows] = useState<Arrow[]>([]);
  const [arrowStart, setArrowStart] = useState<Square | null>(null);
  const [dragFrom, setDragFrom] = useState<Square | null>(null);

  const game = useMemo(() => new Chess(fen), [fen]);
  const board = game.board();
  const turn = game.turn();
  const inCheck = game.inCheck();

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return new Map<Square, boolean>();
    const map = new Map<Square, boolean>();
    const moves = game.moves({ square: selectedSquare, verbose: true });
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [game, selectedSquare]);

  const checkedKingSquare = useMemo(() => {
    if (!inCheck) return null;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === 'k' && piece.color === turn) {
          return `${FILES[c]}${RANKS[r]}` as Square;
        }
      }
    }
    return null;
  }, [board, inCheck, turn]);

  const canInteractWithTurn = () => {
    if (!interactive) return false;
    if (canMoveColor === 'none') return false;
    if (canMoveColor === 'both') return true;
    return canMoveColor === turn;
  };

  const attemptMove = (from: Square, to: Square) => {
    const piece = game.get(from);
    if (!piece) return;

    const moves = game.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (moves.length === 0) return;

    const isPromotion = moves.some((m) => Boolean(m.promotion));
    if (isPromotion) {
      setPendingPromotion({ from, to, color: piece.color });
      setSelectedSquare(null);
      return;
    }

    onMove(from, to);
    setSelectedSquare(null);
    setRightHighlights({});
    setUserArrows([]);
  };

  const handleSquareClick = (sq: Square) => {
    if (!canInteractWithTurn()) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare && legalTargets.has(sq)) {
      attemptMove(selectedSquare, sq);
      return;
    }

    const piece = game.get(sq);
    if (piece && piece.color === turn && (canMoveColor === 'both' || canMoveColor === piece.color)) {
      setSelectedSquare((prev) => (prev === sq ? null : sq));
    } else {
      setSelectedSquare(null);
      setRightHighlights({});
      setUserArrows([]);
    }
  };

  const handleRightMouseDown = (e: React.MouseEvent, sq: Square) => {
    if (e.button !== 2) return;
    e.preventDefault();
    setArrowStart(sq);
  };

  const handleRightMouseUp = (e: React.MouseEvent, sq: Square) => {
    if (e.button !== 2) return;
    e.preventDefault();
    if (!arrowStart) return;
    if (arrowStart === sq) {
      setRightHighlights((prev) => ({ ...prev, [sq]: !prev[sq] }));
    } else {
      setUserArrows((prev) => {
        const exists = prev.some((a) => a.from === arrowStart && a.to === sq);
        if (exists) return prev.filter((a) => !(a.from === arrowStart && a.to === sq));
        return [...prev, { from: arrowStart, to: sq, color: theme.secondaryAccent }];
      });
    }
    setArrowStart(null);
  };

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  // Eval bar percentage (White height from bottom)
  const clampedEval = Math.max(-1000, Math.min(1000, evalCp));
  const whitePct = mateIn !== null ? (evalCp >= 0 ? 98 : 2) : Math.round(50 + (clampedEval / 1000) * 45);
  const evalLabel =
    mateIn !== null
      ? `M${mateIn}`
      : `${evalCp >= 0 ? '+' : ''}${(evalCp / 100).toFixed(1)}`;

  const allArrows: Arrow[] = [
    ...userArrows,
    ...(hintArrow ? [{ from: hintArrow.from, to: hintArrow.to, color: '#F5D08A' }] : []),
  ];

  return (
    <div className="flex items-stretch gap-2.5 sm:gap-3.5 select-none">
      <PieceSvgDefs />

      {/* Live Evaluation Bar */}
      {showEvalBar && (
        <div className="w-5 sm:w-6 rounded-xl overflow-hidden border border-white/15 bg-[#09070D] flex flex-col justify-between relative shadow-inner">
          <div
            className="w-full transition-all duration-500 ease-out bg-[#161221]"
            style={{ height: `${100 - whitePct}%` }}
          />
          <div
            className="w-full transition-all duration-500 ease-out bg-gradient-to-t from-[#F5D08A] via-[#FDE68A] to-[#FFFDF5]"
            style={{ height: `${whitePct}%` }}
          />
          <span
            className={`absolute left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold tracking-tighter px-0.5 ${
              whitePct >= 50 ? 'bottom-1.5 text-[#09070D]' : 'top-1.5 text-zinc-200'
            }`}
          >
            {evalLabel}
          </span>
        </div>
      )}

      {/* Main Board Bezel */}
      <div
        className="relative p-[3px] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
        style={{ background: theme.boardFrame }}
      >
        <div
          className="relative grid grid-cols-8 w-[min(86vw,540px)] h-[min(86vw,540px)] rounded-[14px] overflow-hidden bg-[#0B0912]"
          onContextMenu={(e) => e.preventDefault()}
        >
          {displayRanks.map((rank, rVisIdx) =>
            displayFiles.map((file, cVisIdx) => {
              const sq = `${file}${rank}` as Square;
              const boardR = RANKS.indexOf(rank);
              const boardC = FILES.indexOf(file);
              const isLight = (boardR + boardC) % 2 === 0;
              const piece = board[boardR][boardC];
              const isSelected = selectedSquare === sq;
              const isLastMove = lastMove && (lastMove.from === sq || lastMove.to === sq);
              const isCheckedKing = checkedKingSquare === sq;
              const isLegalTarget = legalTargets.has(sq);
              const isCaptureTarget = legalTargets.get(sq) === true;
              const isRightHighlighted = Boolean(rightHighlights[sq]);
              const draggable = Boolean(
                piece && canInteractWithTurn() && piece.color === turn && (canMoveColor === 'both' || canMoveColor === piece.color)
              );

              return (
                <div
                  key={sq}
                  data-square={sq}
                  onClick={() => handleSquareClick(sq)}
                  onMouseDown={(e) => handleRightMouseDown(e, sq)}
                  onMouseUp={(e) => handleRightMouseUp(e, sq)}
                  onDragOver={(e) => {
                    if (dragFrom) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragFrom && dragFrom !== sq) {
                      attemptMove(dragFrom, sq);
                    }
                    setDragFrom(null);
                  }}
                  className="relative flex items-center justify-center cursor-pointer transition-colors duration-150"
                  style={{
                    backgroundColor: isLight ? theme.lightSquare : theme.darkSquare,
                  }}
                >
                  {/* Last move overlay */}
                  {isLastMove && (
                    <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: theme.lastMoveSquare }} />
                  )}

                  {/* Selected square overlay */}
                  {isSelected && (
                    <div
                      className="absolute inset-0 pointer-events-none ring-2 ring-inset"
                      style={{ backgroundColor: theme.selectedSquare, borderColor: theme.accentColor }}
                    />
                  )}

                  {/* Right-click tactical highlight */}
                  {isRightHighlighted && (
                    <div className="absolute inset-0 pointer-events-none bg-[#FF2A85]/35 ring-2 ring-inset ring-[#FF2A85]" />
                  )}

                  {/* Check pulse */}
                  {isCheckedKing && (
                    <div className="absolute inset-0 pointer-events-none bg-radial from-rose-500/80 via-rose-600/35 to-transparent animate-pulse" />
                  )}

                  {/* Rank & File Coordinates */}
                  {cVisIdx === 0 && (
                    <span
                      className="absolute top-0.5 left-1 text-[9px] font-mono font-semibold opacity-55 pointer-events-none"
                      style={{ color: isLight ? '#E2E8F0' : theme.accentColor }}
                    >
                      {rank}
                    </span>
                  )}
                  {rVisIdx === 7 && (
                    <span
                      className="absolute bottom-0.5 right-1 text-[9px] font-mono font-semibold opacity-55 pointer-events-none"
                      style={{ color: isLight ? '#E2E8F0' : theme.accentColor }}
                    >
                      {file}
                    </span>
                  )}

                  {/* Piece */}
                  {piece && (
                    <div
                      draggable={draggable}
                      onDragStart={() => {
                        if (!draggable) return;
                        setDragFrom(sq);
                        setSelectedSquare(sq);
                      }}
                      onDragEnd={() => setDragFrom(null)}
                      className={`w-full h-full flex items-center justify-center z-10 ${
                        draggable ? 'cursor-grab active:cursor-grabbing hover:scale-105' : ''
                      } transition-transform duration-150`}
                    >
                      <LuxuryPiece type={piece.type} color={piece.color} theme={theme} />
                    </div>
                  )}

                  {/* Legal move markers */}
                  {isLegalTarget && !isCaptureTarget && (
                    <div
                      className="absolute w-3.5 h-3.5 rounded-full z-20 pointer-events-none opacity-80 shadow-[0_0_10px_currentColor]"
                      style={{ backgroundColor: theme.accentColor, color: theme.accentColor }}
                    />
                  )}
                  {isLegalTarget && isCaptureTarget && (
                    <div
                      className="absolute inset-1.5 rounded-full border-[3px] z-20 pointer-events-none opacity-85"
                      style={{ borderColor: theme.secondaryAccent }}
                    />
                  )}
                </div>
              );
            })
          )}

          {/* SVG Arrow Overlay (Right-click arrows & AI Coach Hint) */}
          {allArrows.length > 0 && (
            <svg viewBox="0 0 800 800" className="absolute inset-0 w-full h-full pointer-events-none z-30">
              <defs>
                <marker id="arrowGold" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
                  <path d="M0,0 L4,2 L0,4 Z" fill="#F5D08A" />
                </marker>
                <marker id="arrowNeon" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
                  <path d="M0,0 L4,2 L0,4 Z" fill={theme.secondaryAccent} />
                </marker>
              </defs>
              {allArrows.map((arrow, idx) => {
                const start = squareToCoords(arrow.from, orientation);
                const end = squareToCoords(arrow.to, orientation);
                const isHint = arrow.color === '#F5D08A';
                return (
                  <line
                    key={`${arrow.from}-${arrow.to}-${idx}`}
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={arrow.color}
                    strokeWidth={isHint ? 14 : 11}
                    strokeOpacity={0.82}
                    strokeLinecap="round"
                    strokeDasharray={isHint ? '16 10' : undefined}
                    markerEnd={isHint ? 'url(#arrowGold)' : 'url(#arrowNeon)'}
                  />
                );
              })}
            </svg>
          )}

          {/* Pawn Promotion Luxury Modal */}
          {pendingPromotion && (
            <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
              <div className="luxe-card rounded-2xl p-5 border border-amber-300/40 text-center max-w-xs w-full">
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300 mb-1">Royal Ascension</p>
                <h3 className="font-serif-editorial text-2xl text-white mb-4">Choose Promotion</h3>
                <div className="grid grid-cols-4 gap-2.5">
                  {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((promo) => (
                    <button
                      key={promo}
                      type="button"
                      onClick={() => {
                        onMove(pendingPromotion.from, pendingPromotion.to, promo);
                        setPendingPromotion(null);
                      }}
                      className="aspect-square rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 hover:border-amber-300 flex items-center justify-center transition-all cursor-pointer"
                    >
                      <LuxuryPiece type={promo} color={pendingPromotion.color} theme={theme} className="w-[78%] h-[78%]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
