export type AuraColor = 'gold' | 'magenta' | 'cyan' | 'lime' | 'violet';
export type BoardThemeId = 'obsidian-gold' | 'miami-84' | 'chrome-y2k' | 'velvet-royal';

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  displayName: string;
  passwordHash: string;
  salt: string;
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

export type PublicUser = Omit<UserRecord, 'passwordHash' | 'salt'>;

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

export interface DatabaseSchema {
  users: UserRecord[];
  matches: MatchRecord[];
}
