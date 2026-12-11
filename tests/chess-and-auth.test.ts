import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { Chess } from 'chess.js';
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from '../server/auth.js';
import { createApp } from '../server/index.js';
import { findBestMove } from '../src/lib/engine.js';
import { VERIFIED_PUZZLES, detectOpening } from '../src/lib/themes.js';

test('scrypt password hashing and HMAC session tokens work securely', () => {
  const { hash, salt } = hashPassword('ZugMaster1984!');
  assert.equal(verifyPassword('ZugMaster1984!', hash, salt), true);
  assert.equal(verifyPassword('WrongPass123!', hash, salt), false);

  const token = signSessionToken({ id: 'usr_test', username: 'synth_test' });
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.userId, 'usr_test');
  assert.equal(verified.username, 'synth_test');

  const tampered = `${token.slice(0, -3)}xxx`;
  assert.equal(verifySessionToken(tampered), null);
});

test('all curated puzzles are 100% legal and end in forced checkmate', () => {
  assert.ok(VERIFIED_PUZZLES.length >= 5);
  for (const puzzle of VERIFIED_PUZZLES) {
    const game = new Chess(puzzle.fen);
    for (const san of puzzle.solution) {
      const mv = game.move(san);
      assert.ok(mv, `Move ${san} should be legal in puzzle ${puzzle.id}`);
    }
    assert.equal(game.isCheckmate(), true, `Puzzle ${puzzle.id} must terminate in checkmate`);
  }
});

test('AI engine finds forced mates and detects openings', () => {
  const mate1 = findBestMove('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', {
    depth: 2,
    quiescenceDepth: 2,
    randomness: 0,
    useBook: false,
  });
  assert.equal(mate1.bestMove?.san, 'Ra8#');

  const mate2 = findBestMove('4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1', {
    depth: 3,
    quiescenceDepth: 3,
    randomness: 0,
    useBook: false,
  });
  assert.equal(mate2.bestMove?.san, 'Qb8+');

  const sicilian = detectOpening(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']);
  assert.equal(sicilian.eco, 'B90');
  assert.match(sicilian.name, /Najdorf/);
});

test('multi-user auth, opponent duel verification, and rated match API work end-to-end', async () => {
  const dbPath = path.resolve(process.cwd(), 'data', 'db.json');
  const backupDb = fs.existsSync(dbPath) ? fs.readFileSync(dbPath, 'utf8') : null;

  const app = createApp();
  const server = app.listen(0);
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 3099;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const unique = Date.now().toString(36);
    const username = `player_${unique}`;
    const email = `${username}@zug84.club`;

    // 1. Register new user
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        email,
        password: 'VelvetPassword99!',
        displayName: 'Test Challenger',
        avatarId: 'diamond',
        auraColor: 'cyan',
        title: 'Neon Prodigy',
      }),
    });
    assert.equal(regRes.status, 201);
    const cookie = regRes.headers.get('set-cookie')?.split(';')[0] ?? '';
    assert.ok(cookie.includes('zug_chess_session='));
    const regJson = (await regRes.json()) as { user: { id: string; elo: number; username: string } };
    assert.equal(regJson.user.username, username);
    assert.equal(regJson.user.elo, 1200);

    // 2. Duplicate registration rejected
    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password: 'VelvetPassword99!' }),
    });
    assert.equal(dupRes.status, 409);

    // 3. Authenticated /me check
    const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(meRes.status, 200);

    // 4. Verify Player 2 opponent (pre-seeded nova_84)
    const oppRes = await fetch(`${baseUrl}/api/auth/verify-opponent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ identifier: 'nova_84', password: 'SynthMaster84!' }),
    });
    assert.equal(oppRes.status, 200);
    const oppJson = (await oppRes.json()) as { opponent: { username: string } };
    assert.equal(oppJson.opponent.username, 'nova_84');

    // 5. Record a rated victory vs AI
    const matchRes = await fetch(`${baseUrl}/api/matches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        mode: 'ai',
        playerColor: 'w',
        aiPersona: "MIAMI '84",
        aiElo: 1250,
        result: '1-0',
        reason: 'Checkmate',
        pgn: '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#',
        finalFen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4',
        movesCount: 7,
        timeControl: '5+0 Blitz',
        accuracyWhite: 96,
        accuracyBlack: 42,
      }),
    });
    assert.equal(matchRes.status, 201);
    const matchJson = (await matchRes.json()) as { user: { elo: number; wins: number } };
    assert.ok(matchJson.user.elo > 1200);
    assert.equal(matchJson.user.wins, 1);

    // 6. Leaderboard includes user
    const lbRes = await fetch(`${baseUrl}/api/leaderboard`, { headers: { Cookie: cookie } });
    assert.equal(lbRes.status, 200);
    const lbJson = (await lbRes.json()) as { leaderboard: Array<{ username: string }>; myRank: number };
    assert.ok(lbJson.leaderboard.some((e) => e.username === username));
    assert.ok(lbJson.myRank >= 1);
  } finally {
    server.close();
    if (backupDb !== null) {
      fs.writeFileSync(dbPath, backupDb, 'utf8');
    }
  }
});
