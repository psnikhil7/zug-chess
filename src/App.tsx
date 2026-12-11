import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import {
  Award,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Crown,
  Diamond,
  FileCode2,
  Flag,
  Flame,
  Github,
  History,
  Info,
  Lightbulb,
  LogOut,
  Monitor,
  Palette,
  Play,
  Puzzle,
  RotateCcw,
  RotateCw,
  Sparkles,
  Swords,
  Trophy,
  Undo2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ArchitectModal } from './components/ArchitectModal';
import { AuthPortal } from './components/AuthPortal';
import { AvatarBadge } from './components/AvatarBadge';
import { ChessBoard } from './components/ChessBoard';
import { LuxuryPiece } from './components/LuxuryPieces';
import { OpponentAuthModal, PgnFenModal } from './components/PgnFenModal';
import { ProfileModal } from './components/ProfileModal';
import { api } from './lib/api';
import { synthAudio } from './lib/audio';
import { CREATOR_INFO, formatBrandedPgn } from './lib/creator';
import { classifyMoveQuality, computeAccuracy, evaluateBoard, findBestMove } from './lib/engine';
import {
  AI_PERSONAS,
  AURA_STYLES,
  BOARD_THEMES,
  TIME_CONTROLS,
  VERIFIED_PUZZLES,
  detectOpening,
} from './lib/themes';
import type {
  AiPersona,
  AnnotatedMove,
  BoardThemeId,
  LeaderboardEntry,
  MatchRecord,
  MoveQuality,
  PublicUser,
  TimeControlOption,
} from './types';

type NavTab = 'arena' | 'puzzles' | 'leaderboard' | 'history';

const PIECE_ORDER: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
const PIECE_WORTH: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function computeCapturedAndMaterial(fen: string) {
  const startCounts: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const currentW: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const currentB: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

  const g = new Chess(fen);
  for (const row of g.board()) {
    for (const sq of row) {
      if (!sq) continue;
      if (sq.color === 'w') currentW[sq.type]++;
      else currentB[sq.type]++;
    }
  }

  const capturedBlack: PieceSymbol[] = [];
  const capturedWhite: PieceSymbol[] = [];
  let matW = 0;
  let matB = 0;

  for (const p of PIECE_ORDER) {
    matW += currentW[p] * PIECE_WORTH[p];
    matB += currentB[p] * PIECE_WORTH[p];
    const lostB = Math.max(0, startCounts[p] - currentB[p]);
    const lostW = Math.max(0, startCounts[p] - currentW[p]);
    for (let i = 0; i < lostB; i++) capturedBlack.push(p);
    for (let i = 0; i < lostW; i++) capturedWhite.push(p);
  }

  return {
    capturedByWhite: capturedBlack,
    capturedByBlack: capturedWhite,
    advantageWhite: matW - matB,
  };
}

function formatClock(ms: number): string {
  if (ms <= 0) return '0:00.0';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (totalSec < 10) {
    const tenths = Math.floor((ms % 1000) / 100);
    return `0:0${secs}.${tenths}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const QUALITY_BADGE: Record<MoveQuality, { symbol: string; cls: string }> = {
  brilliant: { symbol: '!!', cls: 'text-[#00F0FF] bg-cyan-400/15 border-cyan-400/40' },
  great: { symbol: '!', cls: 'text-[#C8FF00] bg-lime-400/15 border-lime-400/40' },
  best: { symbol: '★', cls: 'text-amber-300 bg-amber-300/10 border-amber-300/30' },
  inaccuracy: { symbol: '?!', cls: 'text-amber-400 bg-amber-400/15 border-amber-400/35' },
  mistake: { symbol: '?', cls: 'text-orange-400 bg-orange-500/15 border-orange-400/35' },
  blunder: { symbol: '??', cls: 'text-rose-400 bg-rose-500/20 border-rose-400/45' },
};

export function App() {
  // Auth & Navigation
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('arena');

  // Luxury UI Preferences
  const [themeId, setThemeId] = useState<BoardThemeId>('obsidian-gold');
  const [vhsEnabled, setVhsEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPgnModal, setShowPgnModal] = useState(false);
  const [showOpponentModal, setShowOpponentModal] = useState(false);
  const [showArchitectModal, setShowArchitectModal] = useState(false);

  // Arena Config & State
  const [gameMode, setGameMode] = useState<'ai' | 'local'>('ai');
  const [selectedAi, setSelectedAi] = useState<AiPersona>(AI_PERSONAS[1]);
  const [timeControl, setTimeControl] = useState<TimeControlOption>(TIME_CONTROLS[2]); // 5+0 Blitz
  const [playerColorPref, setPlayerColorPref] = useState<'w' | 'b' | 'random'>('w');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [opponentUser, setOpponentUser] = useState<PublicUser | null>(null);

  const gameRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState<string>(gameRef.current.fen());
  const [moves, setMoves] = useState<AnnotatedMove[]>([]);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [evalCp, setEvalCp] = useState<number>(0);
  const [mateIn, setMateIn] = useState<number | null>(null);
  const [hintArrow, setHintArrow] = useState<{ from: Square; to: Square } | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [gameOverState, setGameOverState] = useState<{
    result: '1-0' | '0-1' | '1/2-1/2';
    reason: string;
    eloDelta?: number;
    accuracyWhite?: number;
    accuracyBlack?: number;
  } | null>(null);

  // Clocks (ms)
  const [whiteTimeMs, setWhiteTimeMs] = useState(300_000);
  const [blackTimeMs, setBlackTimeMs] = useState(300_000);
  const [clockRunning, setClockRunning] = useState(false);

  // Leaderboard & Match History
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);

  // Tactical Puzzles State
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [puzzleStep, setPuzzleStep] = useState(0);
  const [puzzleFen, setPuzzleFen] = useState(VERIFIED_PUZZLES[0].fen);
  const [puzzleStatus, setPuzzleStatus] = useState<'playing' | 'solved' | 'wrong'>('playing');
  const [showPuzzleHint, setShowPuzzleHint] = useState(false);

  // Worker Ref
  const workerRef = useRef<Worker | null>(null);
  const workerReqIdRef = useRef(0);
  const recordedGameRef = useRef(false);

  const activeTheme = BOARD_THEMES[themeId] ?? BOARD_THEMES['obsidian-gold'];

  // Bootstrap session
  useEffect(() => {
    api
      .getMe()
      .then((res) => {
        setUser(res.user);
        setThemeId(res.user.preferredTheme || 'obsidian-gold');
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  // Initialize AI Web Worker
  useEffect(() => {
    const worker = new Worker(new URL('./workers/aiWorker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const refreshClubData = useCallback(async () => {
    try {
      const [lb, mh] = await Promise.all([api.getLeaderboard(), api.getMatches()]);
      setLeaderboard(lb.leaderboard);
      setMyRank(lb.myRank);
      setMatchHistory(mh.matches);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    if (user) {
      void refreshClubData();
    }
  }, [user, refreshClubData]);

  // Clock tick effect
  useEffect(() => {
    if (!clockRunning || gameOverState || timeControl.initialSeconds === 0) return;

    const interval = setInterval(() => {
      const turn = gameRef.current.turn();
      if (turn === 'w') {
        setWhiteTimeMs((prev) => {
          if (prev <= 100) {
            setClockRunning(false);
            return 0;
          }
          return prev - 100;
        });
      } else {
        setBlackTimeMs((prev) => {
          if (prev <= 100) {
            setClockRunning(false);
            return 0;
          }
          return prev - 100;
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [clockRunning, gameOverState, timeControl.initialSeconds]);

  // Flag fall detection
  const finalizeGame = useCallback(
    async (result: '1-0' | '0-1' | '1/2-1/2', reason: string, currentMoves: AnnotatedMove[]) => {
      if (recordedGameRef.current) return;
      recordedGameRef.current = true;
      setClockRunning(false);
      setAiThinking(false);

      const whiteQualities = currentMoves.filter((m) => m.color === 'w' && m.quality).map((m) => m.quality!);
      const blackQualities = currentMoves.filter((m) => m.color === 'b' && m.quality).map((m) => m.quality!);
      const accuracyWhite = computeAccuracy(whiteQualities);
      const accuracyBlack = computeAccuracy(blackQualities);

      const userWon = (result === '1-0' && playerColor === 'w') || (result === '0-1' && playerColor === 'b');
      if (userWon) synthAudio.playVictory();
      else if (result !== '1/2-1/2') synthAudio.playDefeat();

      setGameOverState({ result, reason, accuracyWhite, accuracyBlack });

      if (user && currentMoves.length >= 2) {
        try {
          const res = await api.recordMatch({
            mode: gameMode,
            playerColor,
            opponentUserId: gameMode === 'local' ? opponentUser?.id : undefined,
            aiPersona: gameMode === 'ai' ? selectedAi.name : undefined,
            aiElo: gameMode === 'ai' ? selectedAi.elo : undefined,
            result,
            reason,
            pgn: gameRef.current.pgn(),
            finalFen: gameRef.current.fen(),
            movesCount: currentMoves.length,
            timeControl: timeControl.label,
            accuracyWhite,
            accuracyBlack,
          });
          setUser(res.user);
          if (res.opponent) setOpponentUser(res.opponent);
          const myDelta = playerColor === 'w' ? res.match.eloDeltaWhite : res.match.eloDeltaBlack;
          setGameOverState({ result, reason, eloDelta: myDelta, accuracyWhite, accuracyBlack });
          void refreshClubData();
        } catch {
          // Keep local game over display
        }
      }
    },
    [gameMode, opponentUser?.id, playerColor, refreshClubData, selectedAi.elo, selectedAi.name, timeControl.label, user]
  );

  useEffect(() => {
    if (gameOverState || timeControl.initialSeconds === 0) return;
    if (whiteTimeMs === 0) {
      void finalizeGame('0-1', 'White Flagged (Time Out)', moves);
    } else if (blackTimeMs === 0) {
      void finalizeGame('1-0', 'Black Flagged (Time Out)', moves);
    }
  }, [blackTimeMs, finalizeGame, gameOverState, moves, timeControl.initialSeconds, whiteTimeMs]);

  const startNewGame = useCallback(
    (overrideColor?: 'w' | 'b' | 'random', overrideMode?: 'ai' | 'local') => {
      const modeToUse = overrideMode ?? gameMode;
      const pref = overrideColor ?? playerColorPref;
      const chosenColor: 'w' | 'b' = pref === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pref;

      gameRef.current = new Chess();
      recordedGameRef.current = false;
      setFen(gameRef.current.fen());
      setMoves([]);
      setReplayIndex(null);
      setEvalCp(0);
      setMateIn(null);
      setHintArrow(null);
      setAiThinking(false);
      setGameOverState(null);

      const initialMs = timeControl.initialSeconds * 1000;
      setWhiteTimeMs(initialMs);
      setBlackTimeMs(initialMs);
      setClockRunning(false);

      if (modeToUse === 'ai') {
        setPlayerColor(chosenColor);
        setOrientation(chosenColor);
      } else {
        setPlayerColor('w');
        setOrientation('w');
      }

      synthAudio.playStart();
    },
    [gameMode, playerColorPref, timeControl.initialSeconds]
  );

  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol): boolean => {
      if (gameOverState || replayIndex !== null) return false;
      const game = gameRef.current;
      const fenBefore = game.fen();
      const evalBefore = evalCp;

      let resultMove;
      try {
        resultMove = game.move({ from, to, promotion: promotion ?? 'q' });
      } catch {
        synthAudio.playIllegal();
        return false;
      }
      if (!resultMove) {
        synthAudio.playIllegal();
        return false;
      }

      const fenAfter = game.fen();
      const newEval = evaluateBoard(game);
      setEvalCp(newEval);

      // Play appropriate synth sound
      if (game.inCheck()) synthAudio.playCheck();
      else if (resultMove.san === 'O-O' || resultMove.san === 'O-O-O') synthAudio.playCastle();
      else if (resultMove.captured) synthAudio.playCapture();
      else synthAudio.playMove();

      // Add Fischer increment & start clock
      if (timeControl.initialSeconds > 0) {
        setClockRunning(true);
        if (resultMove.color === 'w' && timeControl.incrementSeconds > 0) {
          setWhiteTimeMs((t) => t + timeControl.incrementSeconds * 1000);
        } else if (resultMove.color === 'b' && timeControl.incrementSeconds > 0) {
          setBlackTimeMs((t) => t + timeControl.incrementSeconds * 1000);
        }
      }

      const quality = classifyMoveQuality(evalBefore, newEval, resultMove.color);
      const nextEntry: AnnotatedMove = {
        ply: moves.length + 1,
        moveNumber: Math.ceil((moves.length + 1) / 2),
        color: resultMove.color,
        san: resultMove.san,
        from: resultMove.from,
        to: resultMove.to,
        fenBefore,
        fenAfter,
        evalCp: newEval,
        quality,
        captured: resultMove.captured,
      };

      const nextMoves = [...moves, nextEntry];
      setMoves(nextMoves);
      setFen(fenAfter);
      setHintArrow(null);

      // Check game termination
      if (game.isCheckmate()) {
        const winner = resultMove.color === 'w' ? '1-0' : '0-1';
        void finalizeGame(winner, 'Checkmate', nextMoves);
      } else if (game.isStalemate()) {
        void finalizeGame('1/2-1/2', 'Stalemate', nextMoves);
      } else if (game.isThreefoldRepetition()) {
        void finalizeGame('1/2-1/2', 'Threefold Repetition', nextMoves);
      } else if (game.isInsufficientMaterial()) {
        void finalizeGame('1/2-1/2', 'Insufficient Material', nextMoves);
      } else if (game.isDraw()) {
        void finalizeGame('1/2-1/2', '50-Move Draw', nextMoves);
      }

      return true;
    },
    [evalCp, finalizeGame, gameOverState, moves, replayIndex, timeControl.incrementSeconds, timeControl.initialSeconds]
  );

  // Trigger AI turn when it is AI's move
  useEffect(() => {
    if (gameMode !== 'ai' || gameOverState || replayIndex !== null) return;
    const game = gameRef.current;
    if (game.isGameOver()) return;
    if (game.turn() === playerColor) return;

    const worker = workerRef.current;
    if (!worker) return;

    setAiThinking(true);
    const reqId = ++workerReqIdRef.current;
    const targetFen = game.fen();

    const handleMessage = (ev: MessageEvent) => {
      const data = ev.data as {
        id: number;
        bestMove: { from: Square; to: Square; promotion?: PieceSymbol } | null;
        evalCp: number;
        mateIn: number | null;
      };
      if (data.id !== reqId) return;
      worker.removeEventListener('message', handleMessage);
      setAiThinking(false);
      setMateIn(data.mateIn);
      if (data.bestMove) {
        commitMove(data.bestMove.from, data.bestMove.to, data.bestMove.promotion);
      }
    };

    worker.addEventListener('message', handleMessage);
    const delayTimer = setTimeout(() => {
      worker.postMessage({
        id: reqId,
        fen: targetFen,
        depth: selectedAi.depth,
        quiescenceDepth: selectedAi.quiescenceDepth,
        randomness: selectedAi.randomness,
        useBook: true,
        timeBudgetMs: 1400,
      });
    }, 260);

    return () => {
      clearTimeout(delayTimer);
      worker.removeEventListener('message', handleMessage);
    };
  }, [commitMove, fen, gameMode, gameOverState, playerColor, replayIndex, selectedAi]);

  const handleRequestHint = () => {
    if (gameOverState || aiThinking || replayIndex !== null) return;
    const res = findBestMove(gameRef.current.fen(), { depth: 3, quiescenceDepth: 3, randomness: 0, useBook: false });
    if (res.bestMove) {
      setHintArrow({ from: res.bestMove.from, to: res.bestMove.to });
      setEvalCp(res.evalCp);
      setMateIn(res.mateIn);
    }
  };

  const handleTakeback = () => {
    if (gameOverState || aiThinking || moves.length === 0) return;
    const stepsBack = gameMode === 'ai' && moves.length >= 2 && gameRef.current.turn() === playerColor ? 2 : 1;
    const remaining = moves.slice(0, moves.length - stepsBack);
    const targetFen = remaining.length > 0 ? remaining[remaining.length - 1].fenAfter : new Chess().fen();
    gameRef.current = new Chess();
    for (const m of remaining) {
      gameRef.current.move({ from: m.from, to: m.to, promotion: 'q' });
    }
    setMoves(remaining);
    setFen(targetFen);
    setEvalCp(remaining.length > 0 ? remaining[remaining.length - 1].evalCp : 0);
    setHintArrow(null);
    setReplayIndex(null);
  };

  const handleResign = () => {
    if (gameOverState || moves.length === 0) return;
    const turn = gameRef.current.turn();
    const loser = gameMode === 'ai' ? playerColor : turn;
    const result = loser === 'w' ? '0-1' : '1-0';
    void finalizeGame(result, `${loser === 'w' ? 'White' : 'Black'} Resigned`, moves);
  };

  const handleLoadFen = (newFen: string): boolean => {
    try {
      const g = new Chess(newFen);
      gameRef.current = g;
      recordedGameRef.current = false;
      setFen(g.fen());
      setMoves([]);
      setReplayIndex(null);
      setGameOverState(null);
      setEvalCp(evaluateBoard(g));
      return true;
    } catch {
      return false;
    }
  };

  const handleLoadPgn = (pgnText: string): boolean => {
    try {
      const g = new Chess();
      g.loadPgn(pgnText);
      const historyVerbose = g.history({ verbose: true });
      const rebuilt: AnnotatedMove[] = [];
      const stepper = new Chess();
      for (let i = 0; i < historyVerbose.length; i++) {
        const hv = historyVerbose[i];
        const fenBefore = stepper.fen();
        stepper.move(hv);
        const fenAfter = stepper.fen();
        rebuilt.push({
          ply: i + 1,
          moveNumber: Math.ceil((i + 1) / 2),
          color: hv.color,
          san: hv.san,
          from: hv.from,
          to: hv.to,
          fenBefore,
          fenAfter,
          evalCp: evaluateBoard(stepper),
          captured: hv.captured,
        });
      }
      gameRef.current = g;
      recordedGameRef.current = true;
      setMoves(rebuilt);
      setFen(g.fen());
      setReplayIndex(rebuilt.length > 0 ? rebuilt.length - 1 : null);
      setGameOverState(null);
      setActiveTab('arena');
      return true;
    } catch {
      return false;
    }
  };

  // Puzzle interaction
  const currentPuzzle = VERIFIED_PUZZLES[puzzleIdx];
  const handlePuzzleMove = (from: Square, to: Square, promotion?: PieceSymbol): boolean => {
    if (puzzleStatus !== 'playing') return false;
    const g = new Chess(puzzleFen);
    let mv;
    try {
      mv = g.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!mv) return false;

    const expectedSan = currentPuzzle.solution[puzzleStep];
    if (mv.san === expectedSan) {
      synthAudio.playMove();
      const nextStep = puzzleStep + 1;
      if (nextStep >= currentPuzzle.solution.length) {
        setPuzzleFen(g.fen());
        setPuzzleStep(nextStep);
        setPuzzleStatus('solved');
        synthAudio.playVictory();
        void api.solvePuzzle().then((res) => setUser(res.user)).catch(() => {});
      } else {
        // Auto-play opponent's forced reply
        const replySan = currentPuzzle.solution[nextStep];
        setPuzzleFen(g.fen());
        setTimeout(() => {
          const g2 = new Chess(g.fen());
          g2.move(replySan);
          setPuzzleFen(g2.fen());
          setPuzzleStep(nextStep + 1);
          synthAudio.playCapture();
        }, 320);
      }
      return true;
    } else {
      synthAudio.playIllegal();
      setPuzzleStatus('wrong');
      return false;
    }
  };

  const resetPuzzle = (idx: number) => {
    setPuzzleIdx(idx);
    setPuzzleFen(VERIFIED_PUZZLES[idx].fen);
    setPuzzleStep(0);
    setPuzzleStatus('playing');
    setShowPuzzleHint(false);
  };

  // Derived Display Board State
  const displayedFen = replayIndex !== null && moves[replayIndex] ? moves[replayIndex].fenAfter : fen;
  const displayedLastMove =
    replayIndex !== null && moves[replayIndex]
      ? { from: moves[replayIndex].from as Square, to: moves[replayIndex].to as Square }
      : moves.length > 0
      ? { from: moves[moves.length - 1].from as Square, to: moves[moves.length - 1].to as Square }
      : null;

  const openingInfo = useMemo(() => detectOpening(moves.map((m) => m.san)), [moves]);
  const materialState = useMemo(() => computeCapturedAndMaterial(displayedFen), [displayedFen]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    synthAudio.enabled = next;
  };

  const handleThemeSwitch = (tid: BoardThemeId) => {
    setThemeId(tid);
    if (user) {
      void api.updateProfile({ preferredTheme: tid }).then((res) => setUser(res.user)).catch(() => {});
    }
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setOpponentUser(null);
    gameRef.current = new Chess();
    recordedGameRef.current = false;
    setFen(gameRef.current.fen());
    setMoves([]);
    setReplayIndex(null);
    setGameOverState(null);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#07060B] flex items-center justify-center text-amber-200 font-mono text-sm tracking-widest uppercase">
        Initializing ZUG Vault...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPortal
        onAuthenticated={(u) => {
          setUser(u);
          setThemeId(u.preferredTheme || 'obsidian-gold');
          synthAudio.playStart();
        }}
      />
    );
  }

  const topIsBlack = orientation === 'w';
  const topPlayerName =
    gameMode === 'ai'
      ? topIsBlack !== (playerColor === 'b')
        ? selectedAi.name
        : user.displayName
      : topIsBlack
      ? opponentUser?.displayName || 'Player 2 (Black)'
      : user.displayName;
  const topPlayerTag =
    gameMode === 'ai'
      ? topIsBlack !== (playerColor === 'b')
        ? `${selectedAi.tag} • Elo ${selectedAi.elo}`
        : `${user.title} • Elo ${user.elo}`
      : topIsBlack
      ? opponentUser
        ? `Rated Challenger • Elo ${opponentUser.elo}`
        : 'Guest Local Seat'
      : `${user.title} • Elo ${user.elo}`;

  const bottomPlayerName =
    gameMode === 'ai'
      ? playerColor === orientation
        ? user.displayName
        : selectedAi.name
      : orientation === 'w'
      ? user.displayName
      : opponentUser?.displayName || 'Player 2 (Black)';
  const bottomPlayerTag =
    gameMode === 'ai'
      ? playerColor === orientation
        ? `${user.title} • Elo ${user.elo}`
        : `${selectedAi.tag} • Elo ${selectedAi.elo}`
      : orientation === 'w'
      ? `${user.title} • Elo ${user.elo}`
      : opponentUser
      ? `Rated Challenger • Elo ${opponentUser.elo}`
      : 'Guest Local Seat';

  const topClockMs = topIsBlack ? blackTimeMs : whiteTimeMs;
  const bottomClockMs = topIsBlack ? whiteTimeMs : blackTimeMs;
  const currentTurn = gameRef.current.turn();
  const topActiveTurn = !gameOverState && replayIndex === null && currentTurn === (topIsBlack ? 'b' : 'w');
  const bottomActiveTurn = !gameOverState && replayIndex === null && currentTurn === (topIsBlack ? 'w' : 'b');

  const topCaptured = topIsBlack ? materialState.capturedByBlack : materialState.capturedByWhite;
  const bottomCaptured = topIsBlack ? materialState.capturedByWhite : materialState.capturedByBlack;
  const topAdv = topIsBlack ? -materialState.advantageWhite : materialState.advantageWhite;
  const bottomAdv = -topAdv;

  return (
    <div className="min-h-screen w-full bg-[#07060B] text-white relative flex flex-col">
      {/* Background Synth Horizon + Ambient Glows */}
      <div className="synth-horizon pointer-events-none" />
      <div className="fixed -top-48 left-1/4 w-[520px] h-[520px] rounded-full bg-[#FF2A85]/10 blur-[160px] pointer-events-none" />
      <div className="fixed -bottom-48 right-1/4 w-[520px] h-[520px] rounded-full bg-[#00F0FF]/10 blur-[160px] pointer-events-none" />
      {vhsEnabled && <div className="fixed inset-0 z-50 pointer-events-none vhs-scanlines opacity-55" />}

      {/* Top Penthouse Command Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#08070E]/85 backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F5D08A] via-[#FF2A85] to-[#00F0FF] p-[1.5px] shadow-[0_0_20px_rgba(255,42,133,0.35)]">
              <div className="w-full h-full rounded-[10px] bg-[#0B0912] flex items-center justify-center">
                <Crown size={17} className="text-[#F5D08A]" />
              </div>
            </div>
            <div>
              <div className="font-serif-editorial text-xl sm:text-2xl leading-none tracking-tight">
                ZUG <span className="italic text-[#F5D08A]">'84</span>
              </div>
              <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-zinc-400 hidden sm:block">
                Synth-Luxe Grandmaster Suite
              </div>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex items-center gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
            {(
              [
                { id: 'arena', label: 'Arena', Icon: Swords },
                { id: 'puzzles', label: 'Puzzles', Icon: Puzzle },
                { id: 'leaderboard', label: 'Rankings', Icon: Trophy },
                { id: 'history', label: 'Archive', Icon: History },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === id
                    ? 'bg-gradient-to-r from-[#F5D08A] to-[#FF7EB3] text-[#09070D] shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon size={14} />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </nav>

          {/* Right Controls & User Pill */}
          <div className="flex items-center gap-2">
            {/* Theme Selector */}
            <div className="hidden xl:flex items-center gap-1 px-2 py-1 rounded-xl bg-white/[0.04] border border-white/10">
              <Palette size={13} className="text-zinc-400 mr-1" />
              {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((tid) => (
                <button
                  key={tid}
                  type="button"
                  onClick={() => handleThemeSwitch(tid)}
                  title={BOARD_THEMES[tid].name}
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono transition-all cursor-pointer ${
                    themeId === tid ? 'bg-white/15 text-amber-200 font-bold' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {BOARD_THEMES[tid].name.split(' ')[0]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowArchitectModal(true)}
              title={`Creator: ${CREATOR_INFO.name}`}
              className="px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-amber-300/15 border border-white/10 hover:border-amber-300/40 text-[10px] font-mono uppercase tracking-wider flex items-center gap-1 text-zinc-300 hover:text-amber-200 transition-all cursor-pointer"
            >
              <Info size={13} className="text-amber-300" />
              <span className="hidden md:inline">Creator</span>
            </button>

            <button
              type="button"
              onClick={() => setVhsEnabled((v) => !v)}
              title="Toggle VHS '84 Scanlines"
              className={`px-2.5 py-2 rounded-xl border text-[10px] font-mono uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all ${
                vhsEnabled
                  ? 'bg-[#FF2A85]/20 border-[#FF2A85]/60 text-pink-200'
                  : 'bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <Monitor size={13} />
              <span className="hidden sm:inline">VHS</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? 'Mute Synth Audio' : 'Enable Synth Audio'}
              className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
            >
              {soundEnabled ? <Volume2 size={15} className="text-cyan-300" /> : <VolumeX size={15} className="text-zinc-500" />}
            </button>

            {/* User Profile Pill */}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 transition-all cursor-pointer"
            >
              <AvatarBadge avatarId={user.avatarId} auraColor={user.auraColor} size="sm" />
              <div className="text-left hidden sm:block">
                <div className="text-xs font-semibold leading-tight text-white">{user.displayName}</div>
                <div className="text-[10px] font-mono text-amber-300">{user.elo} Elo</div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/40 flex items-center justify-center text-zinc-400 hover:text-rose-200 transition-colors cursor-pointer"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'arena' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Control Rail */}
            <aside className="lg:col-span-3 space-y-4 order-2 lg:order-1">
              <div className="luxe-card rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300">Match Setup</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-zinc-400">FIDE Rules</span>
                </div>

                {/* Mode Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setGameMode('ai');
                      startNewGame(undefined, 'ai');
                    }}
                    className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      gameMode === 'ai' ? 'bg-gradient-to-r from-[#00F0FF] to-[#3B82F6] text-[#07060B]' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Bot size={14} />
                    <span>vs Synth AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGameMode('local');
                      startNewGame('w', 'local');
                    }}
                    className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      gameMode === 'local' ? 'bg-gradient-to-r from-[#FF2A85] to-[#A78BFA] text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Users size={14} />
                    <span>Pass & Play</span>
                  </button>
                </div>

                {gameMode === 'ai' ? (
                  <>
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-2">
                        Select AI Opponent
                      </label>
                      <div className="space-y-1.5">
                        {AI_PERSONAS.map((ai) => (
                          <button
                            key={ai.id}
                            type="button"
                            onClick={() => setSelectedAi(ai)}
                            className={`w-full px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                              selectedAi.id === ai.id
                                ? 'bg-white/10 border-amber-300/60 shadow-[0_0_20px_rgba(245,208,138,0.12)]'
                                : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.05]'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-bold flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ai.accent }} />
                                <span>{ai.name}</span>
                              </div>
                              <div className="text-[10px] text-zinc-400">{ai.tag}</div>
                            </div>
                            <span className="font-mono text-xs font-semibold text-zinc-200">{ai.elo}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">Your Side</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'w', label: 'White' },
                            { id: 'random', label: 'Random' },
                            { id: 'b', label: 'Black' },
                          ] as const
                        ).map((side) => (
                          <button
                            key={side.id}
                            type="button"
                            onClick={() => setPlayerColorPref(side.id)}
                            className={`py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                              playerColorPref === side.id
                                ? 'bg-amber-300/20 border-amber-300 text-amber-200'
                                : 'bg-white/[0.03] border-white/10 text-zinc-400'
                            }`}
                          >
                            {side.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-pink-500/25 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-pink-200">Player 2 Seat (Black)</span>
                      {opponentUser && (
                        <span className="text-[10px] font-mono text-[#C8FF00]">{opponentUser.elo} Elo</span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      {opponentUser
                        ? `Authenticated: ${opponentUser.displayName} (@${opponentUser.username})`
                        : 'Play as Guest or sign in Player 2 for a rated 2-user duel.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowOpponentModal(true)}
                      className="w-full py-2 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/40 text-xs font-semibold text-pink-100 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus size={13} />
                      <span>{opponentUser ? 'Switch Player 2 Account' : 'Sign In Player 2'}</span>
                    </button>
                  </div>
                )}

                {/* Time Controls */}
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Time Control
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TIME_CONTROLS.map((tc) => (
                      <button
                        key={tc.id}
                        type="button"
                        onClick={() => setTimeControl(tc)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono border text-left cursor-pointer transition-all ${
                          timeControl.id === tc.id
                            ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                            : 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {tc.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Launch Game CTA */}
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#F5D08A] via-[#FF7EB3] to-[#00F0FF] text-[#07060B] font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(245,208,138,0.22)] hover:brightness-110 cursor-pointer"
                >
                  <Play size={15} />
                  <span>New Rated Match</span>
                </button>
              </div>

              {/* Board Theme Mobile/Tablet Switcher */}
              <div className="luxe-card rounded-3xl p-4">
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 mb-2.5">Board Finish</div>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((tid) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => handleThemeSwitch(tid)}
                      className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                        themeId === tid ? 'bg-white/10 border-amber-300/60' : 'bg-white/[0.02] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-sm border border-white/20"
                          style={{ backgroundColor: BOARD_THEMES[tid].accentColor }}
                        />
                        <span className="text-[11px] font-semibold text-white">{BOARD_THEMES[tid].name}</span>
                      </div>
                      <div className="text-[9px] text-zinc-400 mt-0.5">{BOARD_THEMES[tid].subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Center Stage: Player Bars + Board */}
            <section className="lg:col-span-6 flex flex-col items-center gap-3 order-1 lg:order-2">
              {/* Top Opponent Bar */}
              <div className="w-full max-w-[580px] luxe-card rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/15 flex items-center justify-center shrink-0">
                    {gameMode === 'ai' && topIsBlack !== (playerColor === 'b') ? (
                      <Cpu size={17} style={{ color: selectedAi.accent }} />
                    ) : (
                      <Crown size={17} className="text-pink-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold truncate">{topPlayerName}</span>
                      {aiThinking && topActiveTurn && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-400/15 text-cyan-300 animate-pulse">
                          Calculating...
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                      <span className="truncate">{topPlayerTag}</span>
                      {topCaptured.length > 0 && (
                        <span className="font-mono text-amber-300">
                          {topAdv > 0 ? `+${topAdv}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Top Digital Clock */}
                <div
                  className={`px-3.5 py-1.5 rounded-xl font-mono text-base font-bold tracking-wider border transition-all ${
                    topActiveTurn
                      ? 'bg-[#FF2A85]/20 border-[#FF2A85]/70 text-white shadow-[0_0_18px_rgba(255,42,133,0.3)]'
                      : 'bg-[#0B0912] border-white/10 text-zinc-400'
                  }`}
                >
                  {timeControl.initialSeconds === 0 ? '∞ ZEN' : formatClock(topClockMs)}
                </div>
              </div>

              {/* Board + Eval Bar */}
              <div className="relative">
                <ChessBoard
                  fen={displayedFen}
                  theme={activeTheme}
                  orientation={orientation}
                  interactive={!gameOverState && replayIndex === null && !aiThinking}
                  canMoveColor={gameMode === 'ai' ? playerColor : 'both'}
                  lastMove={displayedLastMove}
                  hintArrow={hintArrow}
                  evalCp={evalCp}
                  mateIn={mateIn}
                  onMove={(from, to, promo) => commitMove(from, to, promo)}
                />

                {/* Post-Game Luxury Overlay */}
                {gameOverState && (
                  <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm rounded-2xl">
                    <div className="luxe-card rounded-3xl p-6 max-w-sm w-full border border-amber-300/40 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300/15 border border-amber-300/35 text-[10px] font-mono uppercase tracking-widest text-amber-200 mb-3">
                        <Award size={12} />
                        <span>{gameOverState.reason}</span>
                      </div>
                      <h3 className="font-serif-editorial text-4xl text-white">
                        {gameOverState.result === '1-0'
                          ? 'White Prevails'
                          : gameOverState.result === '0-1'
                          ? 'Black Prevails'
                          : 'Honors Shared'}
                      </h3>
                      {typeof gameOverState.eloDelta === 'number' && (
                        <p
                          className={`mt-2 font-mono text-sm font-bold ${
                            gameOverState.eloDelta >= 0 ? 'text-[#C8FF00]' : 'text-rose-400'
                          }`}
                        >
                          Rating Impact: {gameOverState.eloDelta >= 0 ? `+${gameOverState.eloDelta}` : gameOverState.eloDelta} Elo
                        </p>
                      )}
                      <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-mono">
                        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                          <div className="text-zinc-400 text-[10px]">White Accuracy</div>
                          <div className="text-base font-bold text-amber-200">{gameOverState.accuracyWhite ?? 92}%</div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                          <div className="text-zinc-400 text-[10px]">Black Accuracy</div>
                          <div className="text-base font-bold text-cyan-300">{gameOverState.accuracyBlack ?? 89}%</div>
                        </div>
                      </div>
                      <div className="mt-5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => startNewGame()}
                          className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#F5D08A] to-[#FF7EB3] text-[#09070D] font-bold text-xs cursor-pointer"
                        >
                          Rematch
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGameOverState(null);
                            if (moves.length > 0) setReplayIndex(moves.length - 1);
                          }}
                          className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold cursor-pointer"
                        >
                          Inspect Board
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Player Bar */}
              <div className="w-full max-w-[580px] luxe-card rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge avatarId={user.avatarId} auraColor={user.auraColor} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold truncate">{bottomPlayerName}</span>
                      {user.streak >= 2 && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-amber-300/15 text-amber-300 flex items-center gap-0.5">
                          <Flame size={10} /> {user.streak}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                      <span className="truncate">{bottomPlayerTag}</span>
                      {bottomCaptured.length > 0 && (
                        <span className="font-mono text-[#C8FF00]">
                          {bottomAdv > 0 ? `+${bottomAdv}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className={`px-3.5 py-1.5 rounded-xl font-mono text-base font-bold tracking-wider border transition-all ${
                    bottomActiveTurn
                      ? 'bg-[#00F0FF]/15 border-[#00F0FF]/70 text-white shadow-[0_0_18px_rgba(0,240,255,0.28)]'
                      : 'bg-[#0B0912] border-white/10 text-zinc-400'
                  }`}
                >
                  {timeControl.initialSeconds === 0 ? '∞ ZEN' : formatClock(bottomClockMs)}
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="w-full max-w-[580px] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                    className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw size={13} />
                    <span>Flip</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestHint}
                    disabled={Boolean(gameOverState) || aiThinking}
                    className="px-3 py-2 rounded-xl bg-amber-300/10 hover:bg-amber-300/20 border border-amber-300/30 text-amber-200 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Lightbulb size={13} />
                    <span>Coach Hint</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTakeback}
                    disabled={moves.length === 0 || Boolean(gameOverState) || aiThinking}
                    className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Undo2 size={13} />
                    <span>Takeback</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowPgnModal(true)}
                    className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileCode2 size={13} className="text-cyan-300" />
                    <span>PGN / FEN</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResign}
                    disabled={moves.length === 0 || Boolean(gameOverState)}
                    className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Flag size={13} />
                    <span>Resign</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Right Telemetry & Move Ledger */}
            <aside className="lg:col-span-3 space-y-4 order-3">
              {/* Opening Recognition Card */}
              <div className="luxe-card rounded-3xl p-4">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-1.5">
                  <span className="flex items-center gap-1">
                    <BookOpen size={12} />
                    <span>ECO Theory</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-cyan-400/10 border border-cyan-400/30">{openingInfo.eco}</span>
                </div>
                <div className="text-sm font-semibold text-white">{openingInfo.name}</div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Right-click squares to highlight or drag to draw tactical arrows.
                </p>
              </div>

              {/* Move Ledger & Replay Scrubber */}
              <div className="luxe-card rounded-3xl p-4 flex flex-col h-[410px]">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-300">
                    Move Ledger ({moves.length})
                  </span>
                  {replayIndex !== null && (
                    <button
                      type="button"
                      onClick={() => setReplayIndex(null)}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FF2A85] text-white cursor-pointer"
                    >
                      Return Live
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto py-2 space-y-1 pr-1">
                  {moves.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 text-xs px-4">
                      <Sparkles size={22} className="text-amber-300/50 mb-2" />
                      <p>Make the opening move on the board to begin recording telemetry.</p>
                    </div>
                  ) : (
                    Array.from({ length: Math.ceil(moves.length / 2) }).map((_, pairIdx) => {
                      const wMove = moves[pairIdx * 2];
                      const bMove = moves[pairIdx * 2 + 1];
                      return (
                        <div key={pairIdx} className="grid grid-cols-12 items-center gap-1 text-xs font-mono">
                          <span className="col-span-2 text-zinc-500 pl-1">{pairIdx + 1}.</span>
                          {wMove && (
                            <button
                              type="button"
                              onClick={() => setReplayIndex(pairIdx * 2)}
                              className={`col-span-5 px-2 py-1 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                                replayIndex === pairIdx * 2 || (replayIndex === null && pairIdx * 2 === moves.length - 1)
                                  ? 'bg-amber-300/20 text-amber-100 border border-amber-300/40'
                                  : 'hover:bg-white/5 text-zinc-200'
                              }`}
                            >
                              <span>{wMove.san}</span>
                              {wMove.quality && wMove.quality !== 'best' && (
                                <span className={`text-[9px] px-1 rounded border ${QUALITY_BADGE[wMove.quality].cls}`}>
                                  {QUALITY_BADGE[wMove.quality].symbol}
                                </span>
                              )}
                            </button>
                          )}
                          {bMove ? (
                            <button
                              type="button"
                              onClick={() => setReplayIndex(pairIdx * 2 + 1)}
                              className={`col-span-5 px-2 py-1 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                                replayIndex === pairIdx * 2 + 1 ||
                                (replayIndex === null && pairIdx * 2 + 1 === moves.length - 1)
                                  ? 'bg-cyan-400/20 text-cyan-100 border border-cyan-400/40'
                                  : 'hover:bg-white/5 text-zinc-200'
                              }`}
                            >
                              <span>{bMove.san}</span>
                              {bMove.quality && bMove.quality !== 'best' && (
                                <span className={`text-[9px] px-1 rounded border ${QUALITY_BADGE[bMove.quality].cls}`}>
                                  {QUALITY_BADGE[bMove.quality].symbol}
                                </span>
                              )}
                            </button>
                          ) : (
                            <span className="col-span-5" />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Scrubber Controls */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    disabled={moves.length === 0}
                    onClick={() => setReplayIndex(0)}
                    className="flex-1 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono disabled:opacity-35 cursor-pointer"
                  >
                    |&lt;
                  </button>
                  <button
                    type="button"
                    disabled={moves.length === 0}
                    onClick={() =>
                      setReplayIndex((idx) => (idx === null ? Math.max(0, moves.length - 2) : Math.max(0, idx - 1)))
                    }
                    className="flex-1 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={moves.length === 0 || replayIndex === null}
                    onClick={() =>
                      setReplayIndex((idx) => {
                        if (idx === null) return null;
                        if (idx >= moves.length - 1) return null;
                        return idx + 1;
                      })
                    }
                    className="flex-1 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={replayIndex === null}
                    onClick={() => setReplayIndex(null)}
                    className="flex-1 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono disabled:opacity-35 cursor-pointer"
                  >
                    &gt;|
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* TACTICAL PUZZLES TAB */}
        {activeTab === 'puzzles' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 flex justify-center">
              <ChessBoard
                fen={puzzleFen}
                theme={activeTheme}
                orientation="w"
                interactive={puzzleStatus === 'playing'}
                canMoveColor="w"
                showEvalBar={false}
                onMove={(from, to, promo) => handlePuzzleMove(from, to, promo)}
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="luxe-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#C8FF00]">
                    Puzzle #{puzzleIdx + 1} // {currentPuzzle.theme}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-amber-200">
                    {currentPuzzle.difficulty} (+{currentPuzzle.eloReward} Elo)
                  </span>
                </div>

                <h2 className="font-serif-editorial text-3xl text-white">{currentPuzzle.title}</h2>
                <p className="text-xs text-zinc-400">Find the forced winning sequence as White. Every verified combination ends in checkmate.</p>

                {puzzleStatus === 'solved' && (
                  <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm font-semibold">
                    Sequence Executed! +{currentPuzzle.eloReward} Elo & Puzzle Credit Recorded.
                  </div>
                )}

                {puzzleStatus === 'wrong' && (
                  <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-sm flex items-center justify-between">
                    <span>Not the sharpest continuation. Try again!</span>
                    <button
                      type="button"
                      onClick={() => resetPuzzle(puzzleIdx)}
                      className="px-3 py-1 rounded-lg bg-rose-400/20 text-xs font-bold cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {showPuzzleHint && (
                  <div className="p-3.5 rounded-xl bg-amber-300/10 border border-amber-300/30 text-xs text-amber-100">
                    <span className="font-bold">Coach Hint:</span> {currentPuzzle.hint}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPuzzleHint((s) => !s)}
                    className="px-4 py-2.5 rounded-xl bg-amber-300/15 border border-amber-300/35 text-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb size={14} />
                    <span>{showPuzzleHint ? 'Hide Hint' : 'Reveal Hint'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetPuzzle(puzzleIdx)}
                    className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetPuzzle((puzzleIdx + 1) % VERIFIED_PUZZLES.length)}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#FF2A85] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer ml-auto"
                  >
                    <span>Next Puzzle</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="luxe-card rounded-3xl p-5">
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 mb-3">All Curated Challenges</div>
                <div className="space-y-2">
                  {VERIFIED_PUZZLES.map((pz, idx) => (
                    <button
                      key={pz.id}
                      type="button"
                      onClick={() => resetPuzzle(idx)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between cursor-pointer transition-all ${
                        idx === puzzleIdx ? 'bg-white/10 border-amber-300/60' : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{pz.title}</div>
                        <div className="text-[10px] font-mono text-zinc-400">{pz.theme}</div>
                      </div>
                      <span className="text-[10px] font-mono text-cyan-300">{pz.difficulty}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LEADERBOARD TAB */}
        {activeTab === 'leaderboard' && (
          <div className="luxe-card rounded-3xl p-6 sm:p-8 max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-amber-300">Penthouse Standings</p>
                <h2 className="font-serif-editorial text-4xl text-white">Global Elo Rankings</h2>
              </div>
              {myRank && (
                <div className="px-4 py-2 rounded-2xl bg-amber-300/15 border border-amber-300/35 text-xs font-mono text-amber-200">
                  Your Rank: #{myRank} • {user.elo} Elo
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              {leaderboard.map((entry) => {
                const totalGames = entry.wins + entry.losses + entry.draws;
                const winRate = totalGames > 0 ? Math.round((entry.wins / totalGames) * 100) : 0;
                const isMe = entry.id === user.id;
                return (
                  <div
                    key={entry.id}
                    className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all ${
                      isMe ? 'bg-amber-300/10 border-amber-300/50' : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-8 text-center font-mono font-bold text-sm ${
                          entry.rank === 1
                            ? 'text-[#F5D08A]'
                            : entry.rank === 2
                            ? 'text-cyan-300'
                            : entry.rank === 3
                            ? 'text-[#FF2A85]'
                            : 'text-zinc-500'
                        }`}
                      >
                        #{entry.rank}
                      </span>
                      <AvatarBadge avatarId={entry.avatarId} auraColor={entry.auraColor} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white truncate">{entry.displayName}</span>
                          {entry.isFounder && (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider bg-amber-300/20 text-amber-200 border border-amber-300/45">
                              Founder
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-zinc-400">@{entry.username}</span>
                        </div>
                        <div className="text-xs text-zinc-400 truncate">{entry.title}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 shrink-0 font-mono text-xs">
                      <div className="hidden sm:block text-right">
                        <div className="text-zinc-400 text-[10px]">Record</div>
                        <div className="text-zinc-200">
                          {entry.wins}W-{entry.losses}L ({winRate}%)
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-zinc-400 text-[10px]">Elo</div>
                        <div className="text-base font-bold" style={{ color: AURA_STYLES[entry.auraColor].hex }}>
                          {entry.elo}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MATCH ARCHIVE TAB */}
        {activeTab === 'history' && (
          <div className="luxe-card rounded-3xl p-6 sm:p-8 max-w-4xl mx-auto">
            <div className="mb-6">
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-300">Personal Telemetry</p>
              <h2 className="font-serif-editorial text-4xl text-white">Match Archive & Replay</h2>
            </div>

            {matchHistory.length === 0 ? (
              <div className="py-12 text-center text-zinc-400 text-sm">
                No completed rated matches yet. Play a game in the Arena to archive it here!
              </div>
            ) : (
              <div className="space-y-3">
                {matchHistory.map((m) => {
                  const isWhite = m.whiteId === user.id;
                  const won = (m.result === '1-0' && isWhite) || (m.result === '0-1' && !isWhite);
                  const draw = m.result === '1/2-1/2';
                  const myDelta = isWhite ? m.eloDeltaWhite : m.eloDeltaBlack;
                  return (
                    <div
                      key={m.id}
                      className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${
                              won
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                : draw
                                ? 'bg-zinc-500/20 text-zinc-200 border border-white/20'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                            }`}
                          >
                            {won ? 'Victory' : draw ? 'Draw' : 'Defeat'}
                          </span>
                          <span className="text-sm font-semibold text-white">
                            {m.whiteName} vs {m.blackName}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-400 font-mono mt-1">
                          {m.reason} • {m.movesCount} plies • {m.timeControl}
                          {typeof m.accuracyWhite === 'number' ? ` • Acc ${m.accuracyWhite}%/${m.accuracyBlack}%` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono text-sm font-bold ${
                            myDelta >= 0 ? 'text-[#C8FF00]' : 'text-rose-400'
                          }`}
                        >
                          {myDelta >= 0 ? `+${myDelta}` : myDelta} Elo
                        </span>
                        <button
                          type="button"
                          onClick={() => handleLoadPgn(m.pgn)}
                          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Zap size={13} className="text-amber-300" />
                          <span>Replay</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-[#07060B]/70 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
          <button
            type="button"
            onClick={() => setShowArchitectModal(true)}
            className="flex items-center gap-2 hover:text-amber-200 transition-colors cursor-pointer"
          >
            <Crown size={12} className="text-amber-300" />
            <span>
              ZUG '84 — Crafted by <strong className="text-zinc-200">{CREATOR_INFO.name}</strong>
            </span>
          </button>
          <a
            href={CREATOR_INFO.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 hover:text-cyan-300 transition-colors"
          >
            <Github size={12} />
            <span>github.com/{CREATOR_INFO.handle}</span>
          </a>
        </div>
      </footer>

      {showArchitectModal && <ArchitectModal onClose={() => setShowArchitectModal(false)} />}

      {showProfileModal && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfileModal(false)}
          onUpdated={(u) => {
            setUser(u);
            setThemeId(u.preferredTheme);
            void refreshClubData();
          }}
        />
      )}

      {showPgnModal && (
        <PgnFenModal
          fen={displayedFen}
          pgn={formatBrandedPgn(gameRef.current.pgn())}
          onLoadFen={handleLoadFen}
          onLoadPgn={handleLoadPgn}
          onClose={() => setShowPgnModal(false)}
        />
      )}

      {showOpponentModal && (
        <OpponentAuthModal
          onVerified={(opp) => setOpponentUser(opp)}
          onClose={() => setShowOpponentModal(false)}
        />
      )}
    </div>
  );
}

export default App;
