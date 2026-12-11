import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import {
  SESSION_COOKIE_NAME,
  hashPassword,
  sanitizeUser,
  signSessionToken,
  validateEmail,
  validatePassword,
  validateUsername,
  verifyPassword,
  verifySessionToken,
} from './auth.js';
import { calculateEloDelta, loadDb, saveDb } from './db.js';
import type { AuraColor, BoardThemeId, MatchRecord, UserRecord } from './types.js';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  const setSessionCookie = (res: express.Response, user: UserRecord) => {
    const token = signSessionToken(user);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  };

  const getAuthenticatedUser = (req: express.Request): UserRecord | null => {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const db = loadDb();
    return db.users.find((u) => u.id === payload.userId) ?? null;
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'zug-84-chess', time: new Date().toISOString() });
  });

  app.post('/api/auth/register', async (req, res) => {
    const {
      username = '',
      email = '',
      password = '',
      displayName = '',
      avatarId = 'crown',
      auraColor = 'gold',
      title = 'Penthouse Challenger',
    } = req.body ?? {};

    const cleanUsername = String(username).trim().toLowerCase();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanDisplay = String(displayName || username).trim().slice(0, 30);

    const uErr = validateUsername(cleanUsername);
    if (uErr) return res.status(400).json({ error: uErr });

    const eErr = validateEmail(cleanEmail);
    if (eErr) return res.status(400).json({ error: eErr });

    const pErr = validatePassword(String(password));
    if (pErr) return res.status(400).json({ error: pErr });

    const db = loadDb();
    if (db.users.some((u) => u.username === cleanUsername)) {
      return res.status(409).json({ error: 'That handle is already claimed in the Penthouse.' });
    }
    if (db.users.some((u) => u.email === cleanEmail)) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    const { hash, salt } = hashPassword(String(password));
    const now = new Date().toISOString();
    const validAuras: AuraColor[] = ['gold', 'magenta', 'cyan', 'lime', 'violet'];
    const safeAura: AuraColor = validAuras.includes(auraColor) ? auraColor : 'gold';

    const newUser: UserRecord = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      username: cleanUsername,
      email: cleanEmail,
      displayName: cleanDisplay || cleanUsername,
      passwordHash: hash,
      salt,
      elo: 1200,
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
      bestStreak: 0,
      puzzlesSolved: 0,
      avatarId: String(avatarId || 'crown').slice(0, 20),
      auraColor: safeAura,
      title: String(title || 'Penthouse Challenger').slice(0, 32),
      bio: 'Ready for midnight tactics.',
      preferredTheme: 'obsidian-gold',
      createdAt: now,
      lastLoginAt: now,
    };

    db.users.push(newUser);
    await saveDb(db);
    setSessionCookie(res, newUser);
    return res.status(201).json({ user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { identifier = '', password = '' } = req.body ?? {};
    const cleanId = String(identifier).trim().toLowerCase();
    if (!cleanId || !password) {
      return res.status(400).json({ error: 'Handle/email and password are required.' });
    }

    const db = loadDb();
    const user = db.users.find((u) => u.username === cleanId || u.email === cleanId);
    if (!user || !verifyPassword(String(password), user.passwordHash, user.salt)) {
      return res.status(401).json({ error: 'Invalid credentials. Access denied.' });
    }

    user.lastLoginAt = new Date().toISOString();
    await saveDb(db);
    setSessionCookie(res, user);
    return res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/demo', async (_req, res) => {
    const db = loadDb();
    const demoUser = db.users.find((u) => u.id === 'usr_demo_vip') ?? db.users[0];
    if (!demoUser) {
      return res.status(404).json({ error: 'Demo profile unavailable.' });
    }
    demoUser.lastLoginAt = new Date().toISOString();
    await saveDb(db);
    setSessionCookie(res, demoUser);
    return res.json({ user: sanitizeUser(demoUser) });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }
    return res.json({ user: sanitizeUser(user) });
  });

  app.patch('/api/auth/profile', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });

    const { displayName, bio, title, avatarId, auraColor, preferredTheme } = req.body ?? {};
    const validAuras: AuraColor[] = ['gold', 'magenta', 'cyan', 'lime', 'violet'];
    const validThemes: BoardThemeId[] = ['obsidian-gold', 'miami-84', 'chrome-y2k', 'velvet-royal'];

    if (typeof displayName === 'string' && displayName.trim()) {
      user.displayName = displayName.trim().slice(0, 30);
    }
    if (typeof bio === 'string') {
      user.bio = bio.trim().slice(0, 140);
    }
    if (typeof title === 'string' && title.trim()) {
      user.title = title.trim().slice(0, 32);
    }
    if (typeof avatarId === 'string' && avatarId.trim()) {
      user.avatarId = avatarId.trim().slice(0, 20);
    }
    if (validAuras.includes(auraColor)) {
      user.auraColor = auraColor;
    }
    if (validThemes.includes(preferredTheme)) {
      user.preferredTheme = preferredTheme;
    }

    await saveDb(loadDb());
    return res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/change-password', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });

    const { currentPassword = '', newPassword = '' } = req.body ?? {};
    if (!verifyPassword(String(currentPassword), user.passwordHash, user.salt)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    const pErr = validatePassword(String(newPassword));
    if (pErr) return res.status(400).json({ error: pErr });

    const { hash, salt } = hashPassword(String(newPassword));
    user.passwordHash = hash;
    user.salt = salt;
    await saveDb(loadDb());
    return res.json({ ok: true });
  });

  // Allows Player 2 to authenticate with their own account for Local Pass-and-Play duels
  app.post('/api/auth/verify-opponent', (req, res) => {
    const player1 = getAuthenticatedUser(req);
    if (!player1) return res.status(401).json({ error: 'Primary session required.' });

    const { identifier = '', password = '' } = req.body ?? {};
    const cleanId = String(identifier).trim().toLowerCase();
    const db = loadDb();
    const opponent = db.users.find((u) => u.username === cleanId || u.email === cleanId);
    if (!opponent || !verifyPassword(String(password), opponent.passwordHash, opponent.salt)) {
      return res.status(401).json({ error: 'Opponent credentials invalid.' });
    }
    if (opponent.id === player1.id) {
      return res.status(400).json({ error: 'Opponent must be a different account from Player 1.' });
    }
    return res.json({ opponent: sanitizeUser(opponent) });
  });

  app.get('/api/leaderboard', (req, res) => {
    const db = loadDb();
    const currentUser = getAuthenticatedUser(req);
    const ranked = [...db.users]
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins)
      .map((u, idx) => ({
        rank: idx + 1,
        ...sanitizeUser(u),
      }));

    return res.json({
      leaderboard: ranked.slice(0, 25),
      myRank: currentUser ? ranked.find((r) => r.id === currentUser.id)?.rank ?? null : null,
    });
  });

  app.get('/api/matches', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });

    const db = loadDb();
    const matches = db.matches
      .filter((m) => m.whiteId === user.id || m.blackId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 40);

    return res.json({ matches });
  });

  app.post('/api/matches', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });

    const {
      mode = 'ai',
      playerColor = 'w',
      opponentUserId,
      aiPersona,
      aiElo = 1200,
      result,
      reason = 'Game Over',
      pgn = '',
      finalFen = '',
      movesCount = 0,
      timeControl = 'Unlimited',
      accuracyWhite,
      accuracyBlack,
    } = req.body ?? {};

    if (!['1-0', '0-1', '1/2-1/2'].includes(result)) {
      return res.status(400).json({ error: 'Invalid match result.' });
    }

    const db = loadDb();
    const isUserWhite = playerColor === 'w';
    const opponentUser = opponentUserId ? db.users.find((u) => u.id === opponentUserId) : undefined;

    const userScore =
      result === '1/2-1/2' ? 0.5 : (result === '1-0' && isUserWhite) || (result === '0-1' && !isUserWhite) ? 1 : 0;

    const opponentRating = opponentUser ? opponentUser.elo : Number(aiElo) || 1200;
    const gamesPlayed = user.wins + user.losses + user.draws;
    const userDelta = calculateEloDelta(user.elo, opponentRating, userScore, gamesPlayed);

    user.elo = Math.max(400, user.elo + userDelta);
    if (userScore === 1) {
      user.wins += 1;
      user.streak += 1;
      user.bestStreak = Math.max(user.bestStreak, user.streak);
    } else if (userScore === 0) {
      user.losses += 1;
      user.streak = 0;
    } else {
      user.draws += 1;
    }

    let oppDelta = -userDelta;
    if (opponentUser) {
      const oppGames = opponentUser.wins + opponentUser.losses + opponentUser.draws;
      oppDelta = calculateEloDelta(opponentUser.elo, user.elo - userDelta, 1 - userScore, oppGames);
      opponentUser.elo = Math.max(400, opponentUser.elo + oppDelta);
      if (1 - userScore === 1) {
        opponentUser.wins += 1;
        opponentUser.streak += 1;
        opponentUser.bestStreak = Math.max(opponentUser.bestStreak, opponentUser.streak);
      } else if (1 - userScore === 0) {
        opponentUser.losses += 1;
        opponentUser.streak = 0;
      } else {
        opponentUser.draws += 1;
      }
    }

    const match: MatchRecord = {
      id: `m_${crypto.randomBytes(6).toString('hex')}`,
      whiteId: isUserWhite ? user.id : opponentUser ? opponentUser.id : 'ai_engine',
      whiteName: isUserWhite ? user.displayName : opponentUser ? opponentUser.displayName : aiPersona || 'Synth AI',
      blackId: !isUserWhite ? user.id : opponentUser ? opponentUser.id : 'ai_engine',
      blackName: !isUserWhite ? user.displayName : opponentUser ? opponentUser.displayName : aiPersona || 'Synth AI',
      mode: mode === 'local' ? 'local' : 'ai',
      aiPersona: mode === 'ai' ? String(aiPersona || 'Synth AI') : undefined,
      aiElo: mode === 'ai' ? Number(aiElo) || 1200 : undefined,
      result,
      reason: String(reason).slice(0, 60),
      pgn: String(pgn),
      finalFen: String(finalFen),
      movesCount: Number(movesCount) || 0,
      eloDeltaWhite: isUserWhite ? userDelta : oppDelta,
      eloDeltaBlack: !isUserWhite ? userDelta : oppDelta,
      timeControl: String(timeControl),
      accuracyWhite: typeof accuracyWhite === 'number' ? accuracyWhite : undefined,
      accuracyBlack: typeof accuracyBlack === 'number' ? accuracyBlack : undefined,
      createdAt: new Date().toISOString(),
    };

    db.matches.unshift(match);
    if (db.matches.length > 500) {
      db.matches = db.matches.slice(0, 500);
    }
    await saveDb(db);

    return res.status(201).json({
      user: sanitizeUser(user),
      opponent: opponentUser ? sanitizeUser(opponentUser) : null,
      match,
    });
  });

  app.post('/api/puzzles/solve', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });

    user.puzzlesSolved += 1;
    user.elo += 4;
    await saveDb(loadDb());
    return res.json({ user: sanitizeUser(user) });
  });

  // Serve built static assets in production
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (!process.env.VERCEL && isMain) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, () => {
    console.log(`ZUG Chess API listening on http://localhost:${port}`);
  });
}
