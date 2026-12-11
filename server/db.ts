import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hashPassword } from './auth.js';
import type { DatabaseSchema, MatchRecord, UserRecord } from './types.js';

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'zug-84-chess')
  : path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

let cachedDb: DatabaseSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function createSeedData(): DatabaseSchema {
  const now = new Date().toISOString();
  const demoPass = hashPassword('Velvet1984!');
  const rivalPass = hashPassword('SynthMaster84!');

  const users: UserRecord[] = [
    {
      id: 'usr_founder_nikhil',
      username: 'psnikhil7',
      email: 'nikhilprabhakaran2005@gmail.com',
      displayName: 'P S NIKHIL PRABHAKARAN',
      passwordHash: rivalPass.hash,
      salt: rivalPass.salt,
      elo: 2040,
      wins: 64,
      losses: 9,
      draws: 6,
      streak: 8,
      bestStreak: 14,
      puzzlesSolved: 55,
      avatarId: 'crown',
      auraColor: 'gold',
      title: 'Founder // Chief Architect',
      bio: 'Creator of ZUG \'84. Engineered with Miami synth luxury & FIDE calculation.',
      preferredTheme: 'obsidian-gold',
      isFounder: true,
      createdAt: now,
      lastLoginAt: now,
    },
    {
      id: 'usr_demo_vip',
      username: 'velvet_vip',
      email: 'vip@zug84.club',
      displayName: 'Velvet VIP',
      passwordHash: demoPass.hash,
      salt: demoPass.salt,
      elo: 1420,
      wins: 14,
      losses: 6,
      draws: 2,
      streak: 3,
      bestStreak: 5,
      puzzlesSolved: 12,
      avatarId: 'crown',
      auraColor: 'gold',
      title: 'Penthouse Member',
      bio: 'High-stakes midnight blitz & champagne endgames.',
      preferredTheme: 'obsidian-gold',
      isDemo: true,
      createdAt: now,
      lastLoginAt: now,
    },
    {
      id: 'usr_nova_84',
      username: 'nova_84',
      email: 'nova@zug84.club',
      displayName: 'Nova // Synth GM',
      passwordHash: rivalPass.hash,
      salt: rivalPass.salt,
      elo: 1865,
      wins: 48,
      losses: 11,
      draws: 7,
      streak: 6,
      bestStreak: 11,
      puzzlesSolved: 42,
      avatarId: 'diamond',
      auraColor: 'magenta',
      title: 'Neon Grandmistress',
      bio: 'Sicilian Najdorf specialist. Zero mercy after midnight.',
      preferredTheme: 'miami-84',
      createdAt: now,
      lastLoginAt: now,
    },
    {
      id: 'usr_chrome_y2k',
      username: 'chrome_king',
      email: 'chrome@zug84.club',
      displayName: 'Chrome Y2K',
      passwordHash: rivalPass.hash,
      salt: rivalPass.salt,
      elo: 1640,
      wins: 29,
      losses: 14,
      draws: 4,
      streak: 2,
      bestStreak: 7,
      puzzlesSolved: 25,
      avatarId: 'bolt',
      auraColor: 'cyan',
      title: 'Cyber Tactician',
      bio: 'Hyper-aggressive gambits in 4K chrome.',
      preferredTheme: 'chrome-y2k',
      createdAt: now,
      lastLoginAt: now,
    },
    {
      id: 'usr_velvet_rook',
      username: 'acid_queen',
      email: 'acid@zug84.club',
      displayName: 'Acid Queen',
      passwordHash: rivalPass.hash,
      salt: rivalPass.salt,
      elo: 1515,
      wins: 19,
      losses: 12,
      draws: 3,
      streak: 1,
      bestStreak: 4,
      puzzlesSolved: 19,
      avatarId: 'flame',
      auraColor: 'lime',
      title: 'Arcade Sovereign',
      bio: 'Endgame precision with a Gen-Z edge.',
      preferredTheme: 'velvet-royal',
      createdAt: now,
      lastLoginAt: now,
    },
  ];

  const matches: MatchRecord[] = [
    {
      id: 'm_seed_1',
      whiteId: 'usr_demo_vip',
      whiteName: 'Velvet VIP',
      blackId: 'ai_miami',
      blackName: "MIAMI '84 // 1250",
      mode: 'ai',
      aiPersona: "MIAMI '84",
      aiElo: 1250,
      result: '1-0',
      reason: 'Checkmate',
      pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6',
      finalFen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
      movesCount: 34,
      eloDeltaWhite: 14,
      eloDeltaBlack: -14,
      timeControl: '5+0 Blitz',
      accuracyWhite: 91,
      accuracyBlack: 78,
      createdAt: now,
    },
  ];

  return { users, matches };
}

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    cachedDb = seed;
    return cachedDb;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  cachedDb = JSON.parse(raw) as DatabaseSchema;
  return cachedDb;
}

export function saveDb(db: DatabaseSchema): Promise<void> {
  cachedDb = db;
  writeQueue = writeQueue.then(async () => {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = path.join(DATA_DIR, `db.${crypto.randomBytes(6).toString('hex')}.tmp`);
    await fs.promises.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.promises.rename(tmpPath, DB_PATH);
  });
  return writeQueue;
}

export function calculateEloDelta(playerElo: number, opponentElo: number, score: number, gamesPlayed: number): number {
  const k = gamesPlayed < 25 ? 32 : 24;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  return Math.round(k * (score - expected));
}
