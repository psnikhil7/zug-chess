# ZUG '84 // Luxury Synth Chess

> **Miami '84 synthwave luxury meets Gen-Z hyper-editorial chess.**

> Crafted by **[P S NIKHIL PRABHAKARAN](https://github.com/psnikhil7)**

---

## Highlights

- **Multi-User Penthouse Auth & Elo Ratings**
  - Registration and login via username or email, per-user random salt + `scrypt` password hashing, and HMAC-SHA256 signed HTTP-only session cookies.
  - Real-time password strength meter, customizable crest & aura rings (`gold`, `magenta`, `cyan`, `lime`, `violet`), profile editing, and password rotation.
  - **Local Rated Duel Auth**: Player 2 can authenticate with their own account credentials during Pass & Play so both players' Elo ratings update.

- **5-Tier Web Worker Chess AI (`src/lib/engine.ts`)**
  - *CHLOE // 850* → *MIAMI '84 // 1250* → *CYBER-LUXE // 1620* → *GM NOIR // 1980* → *ORACLE Ω // 2250*.
  - Minimax with Alpha-Beta Pruning, Quiescence Search, MVV-LVA move ordering, opening theory book, live centipawn evaluation bar, and **AI Coach Hint** tactical arrows.

- **Full FIDE Rules & Interactive Arena**
  - Drag-and-drop & click-to-move, right-click square highlights & tactical arrow drawing, pawn promotion modal, Fischer time controls (`1+0` to `15+10` + Unlimited Zen), and ECO opening recognition.
  - Post-game accuracy %, move quality badges (`!!`, `!`, `?!`, `?`, `??`), clickable Move Ledger replay scrubber, Match Archive, Global Leaderboard, and **PGN / FEN Studio**.

- **Luxury '84 Visuals & Procedural Synth Audio**
  - 4 curated board & custom vector piece finishes (*Obsidian & 24k*, *Miami '84*, *Chrome Y2K*, *Velvet Royal*) + toggleable **VHS '84** scanline overlay.
  - Zero-dependency WebAudio synthesizer for analog chord swells, captures, checks, and victory fanfares.

- **Verified Tactical Puzzles**
  - Curated forced-mate challenges with progressive hints and persistent Elo rewards.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, `chess.js`, Web Workers, WebAudio API
- **Backend**: Express, Node `crypto` (`scrypt` + HMAC-SHA256), Vercel Serverless Adapter (`api/index.ts`)
- **Testing**: Node built-in test runner (`tsx --test`)

---

## Local Development

Install dependencies:

```bash
npm install
npm run dev
```

Or build and run the unified production server:

```bash
npm run build
npm start
```

Run automated unit, puzzle, AI, and API integration tests:

```bash
npm test
```

---

## Deploy to Vercel

This repository is pre-configured with `vercel.json` and `api/index.ts`:

1. Import **`psnikhil7/zug-chess`** in the [Vercel Dashboard](https://vercel.com/new).
2. *(Recommended)* Add an environment variable `SESSION_SECRET` (any 32+ character random string).
3. Click **Deploy** — Vercel automatically builds `dist/` and mounts `/api/*` via `api/index.ts`.

---

## Author

**P S NIKHIL PRABHAKARAN**

GitHub: [@psnikhil7](https://github.com/psnikhil7)

Licensed under the [MIT License](./LICENSE).