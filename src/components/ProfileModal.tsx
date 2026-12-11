import React, { useState } from 'react';
import { Check, KeyRound, Shield, UserCheck, X } from 'lucide-react';
import { api } from '../lib/api';
import { AURA_STYLES, BOARD_THEMES } from '../lib/themes';
import type { AuraColor, BoardThemeId, PublicUser } from '../types';
import { AVATAR_OPTIONS, AvatarBadge } from './AvatarBadge';

interface ProfileModalProps {
  user: PublicUser;
  onClose: () => void;
  onUpdated: (user: PublicUser) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ user, onClose, onUpdated }) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [title, setTitle] = useState(user.title);
  const [bio, setBio] = useState(user.bio);
  const [avatarId, setAvatarId] = useState(user.avatarId);
  const [auraColor, setAuraColor] = useState<AuraColor>(user.auraColor);
  const [preferredTheme, setPreferredTheme] = useState<BoardThemeId>(user.preferredTheme);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.updateProfile({ displayName, title, bio, avatarId, auraColor, preferredTheme });
      onUpdated(res.user);
      setFeedback({ type: 'ok', msg: 'Penthouse dossier updated.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'ok', msg: 'Vault password rotated successfully.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Password change failed.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="luxe-card rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 border border-white/15 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-4 mb-6">
          <AvatarBadge avatarId={avatarId} auraColor={auraColor} size="lg" />
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300">Member Dossier // @{user.username}</p>
            <h2 className="font-serif-editorial text-3xl text-white">{displayName || user.displayName}</h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">
              Elo {user.elo} • {user.wins}W / {user.losses}L / {user.draws}D • {user.puzzlesSolved} Puzzles
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-5 px-4 py-2.5 rounded-xl text-xs font-medium border ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1">Display Name</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 text-sm text-white focus:border-amber-300/70 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 text-sm text-white focus:border-amber-300/70 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1">Signature Bio</label>
            <input
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={140}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 text-sm text-white focus:border-amber-300/70 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-2">Emblem & Aura</label>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {AVATAR_OPTIONS.map((opt) => {
                  const Icon = opt.Icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatarId(opt.id)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center border cursor-pointer ${
                        avatarId === opt.id ? 'bg-white/15 border-amber-300 text-amber-200' : 'bg-white/5 border-white/10 text-zinc-400'
                      }`}
                    >
                      <Icon size={14} />
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                {(Object.keys(AURA_STYLES) as AuraColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAuraColor(c)}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      auraColor === c ? 'scale-125 border-white' : 'border-white/25 opacity-70'
                    }`}
                    style={{ backgroundColor: AURA_STYLES[c].hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-2">Preferred Board</label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((tid) => (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setPreferredTheme(tid)}
                    className={`px-3 py-2 rounded-xl text-left text-xs border transition-all cursor-pointer ${
                      preferredTheme === tid
                        ? 'bg-white/12 border-amber-300 text-white'
                        : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {BOARD_THEMES[tid].name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#F5D08A] to-[#D9A44E] text-[#09070D] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:brightness-105"
          >
            <UserCheck size={16} />
            <span>Save Profile Settings</span>
          </button>
        </form>

        {/* Security Section */}
        <form onSubmit={handleChangePassword} className="mt-6 pt-6 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300">
            <Shield size={14} />
            <span>Security Vault // Rotate Password</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 text-sm text-white focus:border-cyan-400/70 focus:outline-none"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars, A-z + 0-9)"
              className="px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/15 text-sm text-white focus:border-cyan-400/70 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-zinc-200 flex items-center gap-2 cursor-pointer"
          >
            <KeyRound size={14} className="text-cyan-300" />
            <span>Update Password</span>
            <Check size={13} className="opacity-60" />
          </button>
        </form>
      </div>
    </div>
  );
};
