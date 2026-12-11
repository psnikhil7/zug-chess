export type AuraColor = 'gold' | 'magenta' | 'cyan' | 'lime' | 'violet';
export type BoardThemeId = 'obsidian-gold' | 'miami-84' | 'chrome-y2k' | 'velvet-royal';

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  bestStreak: number;
  puzzlesSolved: number;
  avatarId: string;
  auraColor: AuraColor;
  title: string;
  bio: string;
  preferredTheme: BoardThemeId;
  isDemo?: boolean;
  isFounder?: boolean;
  createdAt: string;
  lastLoginAt: string;
}

export interface LeaderboardEntry extends PublicUser {
  rank: number;
}

export interface MatchRecord {
  id: string;
  whiteId: string;
  whiteName: string;
  blackId: string;
  blackName: string;
  mode: 'ai' | 'local';
  aiPersona?: string;
  aiElo?: number;
  result: '1-0' | '0-1' | '1/2-1/2';
  reason: string;
  pgn: string;
  finalFen: string;
  movesCount: number;
  eloDeltaWhite: number;
  eloDeltaBlack: number;
  timeControl: string;
  accuracyWhite?: number;
  accuracyBlack?: number;
  createdAt: string;
}

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  subtitle: string;
  lightSquare: string;
  darkSquare: string;
  selectedSquare: string;
  lastMoveSquare: string;
  accentColor: string;
  secondaryAccent: string;
  boardFrame: string;
  whitePieceFill: string;
  whitePieceStroke: string;
  blackPieceFill: string;
  blackPieceStroke: string;
}

export interface AiPersona {
  id: string;
  name: string;
  tag: string;
  elo: number;
  depth: number;
  randomness: number;
  quiescenceDepth: number;
  description: string;
  accent: string;
  avatar: string;
}

export interface TimeControlOption {
  id: string;
  label: string;
  category: 'Bullet' | 'Blitz' | 'Rapid' | 'Zen';
  initialSeconds: number;
  incrementSeconds: number;
}

export type MoveQuality = 'brilliant' | 'great' | 'best' | 'inaccuracy' | 'mistake' | 'blunder';

export interface AnnotatedMove {
  ply: number;
  moveNumber: number;
  color: 'w' | 'b';
  san: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  evalCp: number; // from white perspective
  quality?: MoveQuality;
  captured?: string;
}

export interface ChessPuzzle {
  id: string;
  title: string;
  theme: string;
  difficulty: 'Neon' | 'Chrome' | 'Grandmaster';
  fen: string;
  solution: string[]; // UCI or SAN moves in sequence (player, auto-reply, player...)
  hint: string;
  eloReward: number;
}
