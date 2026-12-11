import type { AiPersona, AuraColor, BoardTheme, BoardThemeId, ChessPuzzle, TimeControlOption } from '../types';

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  'obsidian-gold': {
    id: 'obsidian-gold',
    name: 'Obsidian & 24k',
    subtitle: 'Penthouse Marble',
    lightSquare: '#2B2533',
    darkSquare: '#14111A',
    selectedSquare: 'rgba(245, 208, 138, 0.42)',
    lastMoveSquare: 'rgba(245, 208, 138, 0.2)',
    accentColor: '#F5D08A',
    secondaryAccent: '#FF2A85',
    boardFrame: 'linear-gradient(135deg, rgba(245,208,138,0.45), rgba(255,42,133,0.22), rgba(0,240,255,0.25))',
    whitePieceFill: 'url(#luxuryWhiteGold)',
    whitePieceStroke: '#FFF5DC',
    blackPieceFill: 'url(#luxuryBlackObsidian)',
    blackPieceStroke: '#C8A25A',
  },
  'miami-84': {
    id: 'miami-84',
    name: "Miami '84",
    subtitle: 'Synthwave Laser',
    lightSquare: '#231942',
    darkSquare: '#0E091E',
    selectedSquare: 'rgba(0, 240, 255, 0.36)',
    lastMoveSquare: 'rgba(255, 42, 133, 0.24)',
    accentColor: '#00F0FF',
    secondaryAccent: '#FF2A85',
    boardFrame: 'linear-gradient(135deg, rgba(0,240,255,0.55), rgba(255,42,133,0.55))',
    whitePieceFill: 'url(#miamiWhiteCyan)',
    whitePieceStroke: '#D8FFFF',
    blackPieceFill: 'url(#miamiBlackMagenta)',
    blackPieceStroke: '#FF5CA8',
  },
  'chrome-y2k': {
    id: 'chrome-y2k',
    name: 'Chrome Y2K',
    subtitle: 'Liquid Hologram',
    lightSquare: '#2A2F3D',
    darkSquare: '#151821',
    selectedSquare: 'rgba(200, 255, 0, 0.34)',
    lastMoveSquare: 'rgba(200, 255, 0, 0.16)',
    accentColor: '#C8FF00',
    secondaryAccent: '#A78BFA',
    boardFrame: 'linear-gradient(135deg, rgba(226,232,240,0.6), rgba(200,255,0,0.4), rgba(167,139,250,0.5))',
    whitePieceFill: 'url(#chromeWhiteLiquid)',
    whitePieceStroke: '#FFFFFF',
    blackPieceFill: 'url(#chromeBlackGraphite)',
    blackPieceStroke: '#C8FF00',
  },
  'velvet-royal': {
    id: 'velvet-royal',
    name: 'Velvet Royal',
    subtitle: 'Midnight Bordeaux',
    lightSquare: '#3A1E2E',
    darkSquare: '#1B0D16',
    selectedSquare: 'rgba(245, 208, 138, 0.42)',
    lastMoveSquare: 'rgba(236, 72, 153, 0.2)',
    accentColor: '#F5D08A',
    secondaryAccent: '#F472B6',
    boardFrame: 'linear-gradient(135deg, rgba(245,208,138,0.55), rgba(190,24,93,0.45))',
    whitePieceFill: 'url(#velvetWhiteIvory)',
    whitePieceStroke: '#FFF8EB',
    blackPieceFill: 'url(#velvetBlackPlum)',
    blackPieceStroke: '#E8B86D',
  },
};

export const AURA_STYLES: Record<AuraColor, { label: string; ring: string; glow: string; hex: string }> = {
  gold: { label: '24k Champagne', ring: 'border-amber-300/70', glow: 'shadow-[0_0_24px_rgba(245,208,138,0.35)]', hex: '#F5D08A' },
  magenta: { label: 'Miami Neon', ring: 'border-pink-500/70', glow: 'shadow-[0_0_24px_rgba(255,42,133,0.4)]', hex: '#FF2A85' },
  cyan: { label: 'Laser Cyan', ring: 'border-cyan-400/70', glow: 'shadow-[0_0_24px_rgba(0,240,255,0.38)]', hex: '#00F0FF' },
  lime: { label: 'Acid Y2K', ring: 'border-lime-400/70', glow: 'shadow-[0_0_24px_rgba(200,255,0,0.35)]', hex: '#C8FF00' },
  violet: { label: 'Ultraviolet', ring: 'border-violet-400/70', glow: 'shadow-[0_0_24px_rgba(167,139,250,0.4)]', hex: '#A78BFA' },
};

export const AI_PERSONAS: AiPersona[] = [
  {
    id: 'chloe',
    name: 'CHLOE // VIBE',
    tag: 'Casual Synth',
    elo: 850,
    depth: 1,
    randomness: 55,
    quiescenceDepth: 0,
    description: 'Flashy & forgiving. Great for warmups and aesthetic vibes.',
    accent: '#C8FF00',
    avatar: 'sparkles',
  },
  {
    id: 'miami',
    name: "MIAMI '84",
    tag: 'Neon Tactician',
    elo: 1250,
    depth: 2,
    randomness: 18,
    quiescenceDepth: 2,
    description: 'Loves open files, sharp captures, and midnight sacrifices.',
    accent: '#FF2A85',
    avatar: 'zap',
  },
  {
    id: 'cyber',
    name: 'CYBER-LUXE',
    tag: 'Positional Blade',
    elo: 1620,
    depth: 3,
    randomness: 6,
    quiescenceDepth: 3,
    description: 'Balanced positional mastery with fast tactical punishment.',
    accent: '#00F0FF',
    avatar: 'cpu',
  },
  {
    id: 'noir',
    name: 'GM NOIR',
    tag: 'Cold Calculation',
    elo: 1980,
    depth: 3,
    randomness: 0,
    quiescenceDepth: 5,
    description: 'Uses opening theory, killer heuristics & deep tactical search.',
    accent: '#F5D08A',
    avatar: 'crown',
  },
  {
    id: 'omega',
    name: 'ORACLE Ω',
    tag: 'Apex Engine',
    elo: 2250,
    depth: 4,
    randomness: 0,
    quiescenceDepth: 5,
    description: 'Maximum depth iterative alpha-beta search. Zero blunders.',
    accent: '#A78BFA',
    avatar: 'diamond',
  },
];

export const TIME_CONTROLS: TimeControlOption[] = [
  { id: 'bullet-1', label: '1+0 Bullet', category: 'Bullet', initialSeconds: 60, incrementSeconds: 0 },
  { id: 'blitz-3-2', label: '3+2 Blitz', category: 'Blitz', initialSeconds: 180, incrementSeconds: 2 },
  { id: 'blitz-5', label: '5+0 Blitz', category: 'Blitz', initialSeconds: 300, incrementSeconds: 0 },
  { id: 'rapid-10', label: '10+0 Rapid', category: 'Rapid', initialSeconds: 600, incrementSeconds: 0 },
  { id: 'rapid-15-10', label: '15+10 Classical', category: 'Rapid', initialSeconds: 900, incrementSeconds: 10 },
  { id: 'zen', label: 'Unlimited Zen', category: 'Zen', initialSeconds: 0, incrementSeconds: 0 },
];

export const OPENING_BOOK: Array<{ moves: string; eco: string; name: string }> = [
  { moves: 'e4 e5 Nf3 Nc6 Bb5 a6', eco: 'C70', name: 'Ruy Lopez: Morphy Defense' },
  { moves: 'e4 e5 Nf3 Nc6 Bb5', eco: 'C60', name: 'Ruy Lopez (Spanish Opening)' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5', eco: 'C50', name: 'Italian Game: Giuoco Piano' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6', eco: 'C55', name: 'Italian Game: Two Knights' },
  { moves: 'e4 e5 Nf3 Nc6 d4', eco: 'C44', name: 'Scotch Game' },
  { moves: 'e4 e5 f4', eco: 'C30', name: "King's Gambit" },
  { moves: 'e4 e5 Ke2', eco: 'C20', name: 'Bongcloud Attack (Hyper-GenZ)' },
  { moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', eco: 'B90', name: 'Sicilian Defense: Najdorf' },
  { moves: 'e4 c5 Nf3 Nc6 d4', eco: 'B32', name: 'Sicilian Defense: Open' },
  { moves: 'e4 c5', eco: 'B20', name: 'Sicilian Defense' },
  { moves: 'e4 e6 d4 d5', eco: 'C00', name: 'French Defense' },
  { moves: 'e4 c6 d4 d5', eco: 'B12', name: 'Caro-Kann Defense' },
  { moves: 'e4 d5', eco: 'B01', name: 'Scandinavian Defense' },
  { moves: 'd4 d5 c4 e6', eco: 'D30', name: "Queen's Gambit Declined" },
  { moves: 'd4 d5 c4 c6', eco: 'D10', name: 'Slav Defense' },
  { moves: 'd4 d5 c4 dxc4', eco: 'D20', name: "Queen's Gambit Accepted" },
  { moves: 'd4 d5 c4', eco: 'D06', name: "Queen's Gambit" },
  { moves: 'd4 Nf6 c4 g6 Nc3 Bg7', eco: 'E60', name: "King's Indian Defense" },
  { moves: 'd4 Nf6 c4 e6 Nc3 Bb4', eco: 'E20', name: 'Nimzo-Indian Defense' },
  { moves: 'd4 d5 Bf4', eco: 'D00', name: 'London System' },
  { moves: 'c4', eco: 'A10', name: 'English Opening' },
  { moves: 'Nf3', eco: 'A04', name: 'Réti Opening' },
];

export function detectOpening(sanHistory: string[]): { eco: string; name: string } {
  if (sanHistory.length === 0) return { eco: 'A00', name: 'Starting Position' };
  const joined = sanHistory.join(' ');
  let bestMatch = { eco: 'A00', name: 'Custom / Unorthodox Opening' };
  let longest = 0;
  for (const entry of OPENING_BOOK) {
    if (joined.startsWith(entry.moves) && entry.moves.length > longest) {
      longest = entry.moves.length;
      bestMatch = { eco: entry.eco, name: entry.name };
    }
  }
  return bestMatch;
}

// Curated verified forced-mate puzzles (validated in automated test suite)
export const VERIFIED_PUZZLES: ChessPuzzle[] = [
  {
    id: 'vp_1',
    title: 'Penthouse Back-Rank Strike',
    theme: 'Mate in 1',
    difficulty: 'Neon',
    fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    solution: ['Ra8#'],
    hint: 'Send your rook straight to the 8th rank.',
    eloReward: 4,
  },
  {
    id: 'vp_2',
    title: "Morphy's Opera Sacrifice",
    theme: 'Mate in 2',
    difficulty: 'Chrome',
    fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1',
    solution: ['Qb8+', 'Nxb8', 'Rd8#'],
    hint: 'Sacrifice the Queen on b8 to clear the d-file for your Rook.',
    eloReward: 6,
  },
  {
    id: 'vp_3',
    title: 'Champagne Smothered Finale',
    theme: 'Mate in 2',
    difficulty: 'Grandmaster',
    fen: '5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1',
    solution: ['Qg8+', 'Rxg8', 'Nf7#'],
    hint: 'Slide the Queen diagonally to g8 and force the Black rook to seal its own king.',
    eloReward: 8,
  },
  {
    id: 'vp_4',
    title: 'Velvet Corridor Deflection',
    theme: 'Mate in 2',
    difficulty: 'Neon',
    fen: '3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1',
    solution: ['Qe8+', 'Rxe8', 'Rxe8#'],
    hint: 'Trade down on e8 — your back-rank battery finishes the job.',
    eloReward: 5,
  },
  {
    id: 'vp_5',
    title: "Boden's Neon Crossfire",
    theme: 'Mate in 2',
    difficulty: 'Grandmaster',
    fen: '2kr4/pp1n1ppp/2p5/8/5B2/2QB4/PPP2PPP/2KR4 w - - 0 1',
    solution: ['Qxc6+', 'bxc6', 'Ba6#'],
    hint: 'Shatter the pawn shield on c6 so your two bishops slice the king.',
    eloReward: 8,
  },
];
