import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Crown, Eye, EyeOff, Github, Lock, ShieldCheck, Sparkles, UserPlus, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { CREATOR_INFO } from '../lib/creator';
import { AURA_STYLES, BOARD_THEMES } from '../lib/themes';
import type { AuraColor, PublicUser } from '../types';
import { AVATAR_OPTIONS, AvatarBadge } from './AvatarBadge';
import { LuxuryPiece, PieceSvgDefs } from './LuxuryPieces';

interface AuthPortalProps {
  onAuthenticated: (user: PublicUser) => void;
}

const TITLES = [
  'Penthouse Challenger',
  'Midnight Tactician',
  'Neon Prodigy',
  'Chrome Sovereign',
  'Velvet Strategist',
];

const SHOWCASE_PIECES: Array<Array<{ type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; color: 'w' | 'b' } | null>> = [
  [null, null, null, null, { type: 'k', color: 'b' }, { type: 'b', color: 'b' }, null, { type: 'r', color: 'b' }],
  [{ type: 'p', color: 'b' }, { type: 'q', color: 'w' }, null, { type: 'n', color: 'b' }, null, { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, { type: 'p', color: 'b' }],
  [null, null, null, null, { type: 'q', color: 'b' }, null, null, null],
  [null, null, null, null, { type: 'p', color: 'b' }, null, { type: 'b', color: 'w' }, null],
  [null, null, null, null, { type: 'p', color: 'w' }, null, null, null],
  [null, null, null, null, null, null, null, null],
  [{ type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, null, null, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }],
  [null, null, { type: 'k', color: 'w' }, { type: 'r', color: 'w' }, null, null, null, null],
];

export const AuthPortal: React.FC<AuthPortalProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [avatarId, setAvatarId] = useState('crown');
  const [auraColor, setAuraColor] = useState<AuraColor>('gold');
  const [title, setTitle] = useState(TITLES[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;
    return score;
  }, [password]);

  const strengthLabel = ['Enter Password', 'Weak Signal', 'Warming Up', 'Chrome Encrypted', 'Vault Grade'][passwordStrength];
  const strengthColors = ['bg-white/10', 'bg-rose-500', 'bg-amber-400', 'bg-cyan-400', 'bg-[#C8FF00]'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(identifier, password);
        onAuthenticated(res.user);
      } else {
        const res = await api.register({
          username,
          email,
          password,
          displayName: displayName || username,
          avatarId,
          auraColor,
          title,
        });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.loginDemo();
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign into Demo VIP.');
    } finally {
      setLoading(false);
    }
  };

  const theme = BOARD_THEMES['obsidian-gold'];

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#07060B] text-white flex items-center justify-center p-4 sm:p-8">
      <PieceSvgDefs />
      {/* Animated 80s Horizon Grid Background */}
      <div className="synth-horizon pointer-events-none" />
      <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-[#FF2A85]/15 blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-[560px] h-[560px] rounded-full bg-[#00F0FF]/12 blur-[150px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Editorial Showcase */}
        <div className="lg:col-span-6 luxe-card rounded-3xl p-7 sm:p-10 flex flex-col justify-between overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-amber-300/10 via-pink-500/5 to-transparent pointer-events-none" />

          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-amber-300/25 text-[11px] font-mono tracking-[0.2em] uppercase text-amber-200 mb-6">
              <Sparkles size={12} className="text-[#FF2A85]" />
              <span>Est. 1984 // Gen-Z Grandmaster Suite</span>
            </div>

            <h1 className="font-serif-editorial text-5xl sm:text-6xl leading-[0.95] tracking-tight text-white">
              ZUG <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-[#F5D08A] via-[#FF2A85] to-[#00F0FF]">'84</span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-zinc-300/85 max-w-md leading-relaxed">
              Where Miami midnight synth meets ruthless FIDE calculation. Claim your Penthouse handle, climb the global Elo ladder, and out-calculate every rival.
            </p>
          </div>

          {/* Interactive Miniature Showcase Board */}
          <div className="my-8 flex items-center gap-6">
            <div className="p-2 rounded-2xl bg-gradient-to-br from-amber-300/40 via-pink-500/30 to-cyan-400/35 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
              <div className="grid grid-cols-8 w-48 h-48 sm:w-56 sm:h-56 rounded-xl overflow-hidden border border-white/10">
                {SHOWCASE_PIECES.map((row, r) =>
                  row.map((cell, c) => {
                    const isLight = (r + c) % 2 === 0;
                    const isAccent = (r === 1 && c === 1) || (r === 7 && c === 3);
                    return (
                      <div
                        key={`${r}-${c}`}
                        className="flex items-center justify-center relative"
                        style={{
                          backgroundColor: isAccent
                            ? 'rgba(245, 208, 138, 0.35)'
                            : isLight
                            ? theme.lightSquare
                            : theme.darkSquare,
                        }}
                      >
                        {cell && <LuxuryPiece type={cell.type} color={cell.color} theme={theme} className="w-[84%] h-[84%]" />}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="hidden sm:flex flex-col gap-3 flex-1">
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">Morphy Sacrifice</div>
                <div className="text-sm font-semibold text-white mt-0.5">16. Qb8+!! Nxb8 17. Rd8#</div>
                <div className="text-xs text-zinc-400 mt-1">5-Tier WebWorker AI + Tactical Puzzles</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">Security Vault</div>
                <div className="text-sm font-semibold text-white mt-0.5">Scrypt + HMAC-SHA256</div>
                <div className="text-xs text-zinc-400 mt-1">Persistent Elo, Match History & Duel Auth</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs text-zinc-400 font-mono">
            <a
              href={CREATOR_INFO.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-amber-200/90 hover:text-amber-200 transition-colors"
            >
              <Github size={14} className="text-amber-300" />
              <span>Crafted by {CREATOR_INFO.name}</span>
            </a>
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#C8FF00]" />
              Multi-User Rated Vault
            </span>
          </div>
        </div>

        {/* Right Auth Vault */}
        <div className="lg:col-span-6 luxe-card rounded-3xl p-7 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-amber-300">Penthouse Access</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                {mode === 'login' ? 'Member Sign In' : 'Claim Your Handle'}
              </h2>
            </div>

            <div className="flex p-1 rounded-xl bg-white/5 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-[#F5D08A] to-[#D9A44E] text-[#0A0810] shadow-lg'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-[#FF2A85] to-[#00F0FF] text-white shadow-lg'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs sm:text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Username or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="velvet_vip or you@domain.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#0B0912] border border-white/15 focus:border-amber-300/70 focus:outline-none text-sm text-white placeholder:text-zinc-600 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full px-4 py-3 pr-11 rounded-xl bg-[#0B0912] border border-white/15 focus:border-amber-300/70 focus:outline-none text-sm text-white placeholder:text-zinc-600 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                      Handle (@username)
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="synth_queen"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 focus:border-cyan-400/70 focus:outline-none text-sm text-white placeholder:text-zinc-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Synth Queen"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 focus:border-cyan-400/70 focus:outline-none text-sm text-white placeholder:text-zinc-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@zug84.club"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 focus:border-cyan-400/70 focus:outline-none text-sm text-white placeholder:text-zinc-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                      Penthouse Title
                    </label>
                    <select
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 focus:border-cyan-400/70 focus:outline-none text-sm text-white"
                    >
                      {TITLES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">Password</label>
                    <span className="text-[11px] font-mono text-zinc-400">{strengthLabel}</span>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 chars, letters + numbers"
                      className="w-full px-3.5 py-2.5 pr-11 rounded-xl bg-[#0B0912] border border-white/15 focus:border-cyan-400/70 focus:outline-none text-sm text-white placeholder:text-zinc-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mt-2">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 rounded-full transition-colors ${
                          passwordStrength >= step ? strengthColors[passwordStrength] : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Emblem & Aura Customizer */}
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AvatarBadge avatarId={avatarId} auraColor={auraColor} size="md" />
                    <div>
                      <div className="text-xs font-semibold text-white">Signature Crest</div>
                      <div className="text-[11px] text-zinc-400">{AURA_STYLES[auraColor].label}</div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 items-start sm:items-end">
                    <div className="flex items-center gap-1.5">
                      {AVATAR_OPTIONS.map((opt) => {
                        const Icon = opt.Icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAvatarId(opt.id)}
                            title={opt.label}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                              avatarId === opt.id
                                ? 'bg-white/15 border-amber-300 text-amber-200'
                                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                            }`}
                          >
                            <Icon size={13} />
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(Object.keys(AURA_STYLES) as AuraColor[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAuraColor(c)}
                          title={AURA_STYLES[c].label}
                          className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                            auraColor === c ? 'scale-125 border-white' : 'border-white/25 opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: AURA_STYLES[c].hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 bg-gradient-to-r from-[#F5D08A] via-[#FF7EB3] to-[#00F0FF] text-[#07060B] shadow-[0_8px_30px_rgba(255,42,133,0.3)] hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              {mode === 'login' ? <Lock size={16} /> : <UserPlus size={16} />}
              <span>{loading ? 'Verifying Credentials...' : mode === 'login' ? 'Enter The Lounge' : 'Create Rated Account'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Instant VIP Demo Access + Rival Preview */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-amber-300/30 text-xs sm:text-sm font-medium text-amber-200 flex items-center justify-between transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Crown size={15} className="text-amber-300" />
                <span>Quick VIP Pass: Sign in as Velvet VIP (1420 Elo)</span>
              </span>
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">1-Click</span>
            </button>
            <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
              <span className="flex items-center gap-1">
                <CheckCircle2 size={12} className="text-emerald-400" />
                HTTP-Only Signed Session
              </span>
              <span>Multi-User Duel Ready</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
