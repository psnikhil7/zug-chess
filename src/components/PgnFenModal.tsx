import React, { useState } from 'react';
import { Check, Copy, FileCode2, Lock, Upload, X } from 'lucide-react';
import { api } from '../lib/api';
import type { PublicUser } from '../types';

interface PgnFenModalProps {
  fen: string;
  pgn: string;
  onLoadFen: (fen: string) => boolean;
  onLoadPgn: (pgn: string) => boolean;
  onClose: () => void;
}

export const PgnFenModal: React.FC<PgnFenModalProps> = ({ fen, pgn, onLoadFen, onLoadPgn, onClose }) => {
  const [importText, setImportText] = useState('');
  const [importType, setImportType] = useState<'fen' | 'pgn'>('fen');
  const [copied, setCopied] = useState<'fen' | 'pgn' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const copyText = (val: string, kind: 'fen' | 'pgn') => {
    void navigator.clipboard.writeText(val);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleImport = () => {
    setError(null);
    const ok = importType === 'fen' ? onLoadFen(importText.trim()) : onLoadPgn(importText.trim());
    if (!ok) {
      setError(`Invalid ${importType.toUpperCase()} string. Please verify notation.`);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="luxe-card rounded-3xl w-full max-w-xl p-6 sm:p-7 border border-white/15 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-300 mb-1">
          <FileCode2 size={14} />
          <span>Telemetry Export / Import</span>
        </div>
        <h3 className="font-serif-editorial text-2xl text-white mb-5">FEN & PGN Studio</h3>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-zinc-400">Current FEN</span>
              <button
                type="button"
                onClick={() => copyText(fen, 'fen')}
                className="text-xs font-mono text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
              >
                {copied === 'fen' ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied === 'fen' ? 'Copied' : 'Copy FEN'}</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-[#0A0810] border border-white/10 font-mono text-xs text-zinc-300 break-all">
              {fen}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-zinc-400">Current PGN</span>
              <button
                type="button"
                onClick={() => copyText(pgn || '*', 'pgn')}
                className="text-xs font-mono text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
              >
                {copied === 'pgn' ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied === 'pgn' ? 'Copied' : 'Copy PGN'}</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-[#0A0810] border border-white/10 font-mono text-xs text-zinc-300 max-h-24 overflow-y-auto">
              {pgn || 'No moves played yet.'}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-300">Load Position or Game</span>
              <div className="flex gap-1 bg-white/5 p-0.5 rounded-lg">
                {(['fen', 'pgn'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setImportType(t)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono uppercase cursor-pointer ${
                      importType === t ? 'bg-cyan-400 text-black font-bold' : 'text-zinc-400'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={importType === 'fen' ? 'Paste FEN string...' : 'Paste PGN moves (e.g. 1. e4 e5 2. Nf3 Nc6)...'}
              className="w-full p-3 rounded-xl bg-[#0A0810] border border-white/15 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
            <button
              type="button"
              onClick={handleImport}
              className="mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#FF2A85] text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload size={14} />
              <span>Load into Board</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OpponentAuthModalProps {
  onVerified: (opponent: PublicUser) => void;
  onClose: () => void;
}

export const OpponentAuthModal: React.FC<OpponentAuthModalProps> = ({ onVerified, onClose }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.verifyOpponent(identifier, password);
      onVerified(res.opponent);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="luxe-card rounded-3xl w-full max-w-md p-6 border border-pink-500/30 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 cursor-pointer"
        >
          <X size={16} />
        </button>
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF2A85] mb-1">Local Rated Duel</p>
        <h3 className="font-serif-editorial text-2xl text-white mb-2">Player 2 Sign In</h3>
        <p className="text-xs text-zinc-400 mb-4">
          Challenge a second registered member on the same device. Both players gain/lose Elo!
        </p>

        {error && <div className="mb-3 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200">{error}</div>}

        <form onSubmit={handleVerify} className="space-y-3">
          <input
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Player 2 username or email (e.g. nova_84)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 text-sm text-white focus:border-pink-400 focus:outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Player 2 password"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 text-sm text-white focus:border-pink-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FF2A85] to-[#A78BFA] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock size={15} />
            <span>{loading ? 'Verifying...' : 'Authenticate Player 2'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
