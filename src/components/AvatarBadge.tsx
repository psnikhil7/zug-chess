import React from 'react';
import { Crown, Diamond, Eye, Flame, Sparkles, Zap } from 'lucide-react';
import { AURA_STYLES } from '../lib/themes';
import type { AuraColor } from '../types';

export const AVATAR_OPTIONS = [
  { id: 'crown', label: 'Sovereign', Icon: Crown },
  { id: 'diamond', label: 'Prism', Icon: Diamond },
  { id: 'bolt', label: 'Voltage', Icon: Zap },
  { id: 'flame', label: 'Hypernova', Icon: Flame },
  { id: 'sparkles', label: 'Stardust', Icon: Sparkles },
  { id: 'eye', label: 'Oracle', Icon: Eye },
] as const;

interface AvatarBadgeProps {
  avatarId: string;
  auraColor: AuraColor;
  size?: 'sm' | 'md' | 'lg';
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({ avatarId, auraColor, size = 'md' }) => {
  const aura = AURA_STYLES[auraColor] ?? AURA_STYLES.gold;
  const matched = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
  const Icon = matched.Icon;

  const dimensions =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-14 h-14 rounded-2xl' : 'w-10 h-10 rounded-xl';
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 24 : 18;

  return (
    <div
      className={`${dimensions} relative flex items-center justify-center bg-[#120F1C] border ${aura.ring} ${aura.glow} shrink-0 overflow-hidden`}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{ background: `radial-gradient(circle at 30% 25%, ${aura.hex}, transparent 70%)` }}
      />
      <Icon size={iconSize} style={{ color: aura.hex }} className="relative z-10" />
    </div>
  );
};
