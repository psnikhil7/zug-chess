import React from 'react';
import type { BoardTheme } from '../types';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

interface LuxuryPieceProps {
  type: PieceType;
  color: PieceColor;
  theme: BoardTheme;
  className?: string;
}

/**
 * Shared SVG gradient definitions rendered once inside the board container
 * so all custom vector pieces carry cohesive metallic/neon/velvet depth.
 */
export const PieceSvgDefs: React.FC = () => (
  <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
    <defs>
      {/* Obsidian & 24k Gold */}
      <linearGradient id="luxuryWhiteGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF6DF" />
        <stop offset="45%" stopColor="#F5D08A" />
        <stop offset="100%" stopColor="#C4923B" />
      </linearGradient>
      <linearGradient id="luxuryBlackObsidian" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#352E42" />
        <stop offset="55%" stopColor="#16131D" />
        <stop offset="100%" stopColor="#09070D" />
      </linearGradient>

      {/* Miami '84 */}
      <linearGradient id="miamiWhiteCyan" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E6FFFF" />
        <stop offset="50%" stopColor="#4AF3FF" />
        <stop offset="100%" stopColor="#00A8C6" />
      </linearGradient>
      <linearGradient id="miamiBlackMagenta" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#581C54" />
        <stop offset="50%" stopColor="#260A2E" />
        <stop offset="100%" stopColor="#110417" />
      </linearGradient>

      {/* Chrome Y2K */}
      <linearGradient id="chromeWhiteLiquid" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="40%" stopColor="#D7E2F0" />
        <stop offset="70%" stopColor="#94A3B8" />
        <stop offset="100%" stopColor="#F8FAFC" />
      </linearGradient>
      <linearGradient id="chromeBlackGraphite" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="50%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#090D16" />
      </linearGradient>

      {/* Velvet Royal */}
      <linearGradient id="velvetWhiteIvory" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFDF7" />
        <stop offset="55%" stopColor="#F2DFBA" />
        <stop offset="100%" stopColor="#CCA465" />
      </linearGradient>
      <linearGradient id="velvetBlackPlum" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4A1D36" />
        <stop offset="55%" stopColor="#260B1A" />
        <stop offset="100%" stopColor="#12040C" />
      </linearGradient>
    </defs>
  </svg>
);

export const LuxuryPiece: React.FC<LuxuryPieceProps> = ({ type, color, theme, className = 'w-[82%] h-[82%]' }) => {
  const fill = color === 'w' ? theme.whitePieceFill : theme.blackPieceFill;
  const stroke = color === 'w' ? theme.whitePieceStroke : theme.blackPieceStroke;
  const detailStroke = color === 'w' ? 'rgba(20, 14, 24, 0.42)' : stroke;

  return (
    <svg
      viewBox="0 0 45 45"
      className={`${className} select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)] transition-transform duration-150`}
      aria-label={`${color === 'w' ? 'White' : 'Black'} ${type}`}
    >
      <g
        fill={fill}
        stroke={stroke}
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {type === 'p' && (
          <>
            <path d="M22.5 9c-2.6 0-4.7 2.1-4.7 4.7 0 1.4.6 2.6 1.5 3.5-2.6 1.3-4.3 3.9-4.3 7 0 2 .8 3.8 2 5.1-3.1 1.1-5.5 3.8-5.5 7.2v1.5h22v-1.5c0-3.4-2.4-6.1-5.5-7.2 1.2-1.3 2-3.1 2-5.1 0-3.1-1.7-5.7-4.3-7 .9-.9 1.5-2.1 1.5-3.5 0-2.6-2.1-4.7-4.7-4.7z" />
            <path d="M13 38h19" stroke={detailStroke} strokeWidth="1.2" />
            <circle cx="22.5" cy="13.5" r="1.4" fill={detailStroke} stroke="none" />
          </>
        )}

        {type === 'r' && (
          <>
            <path d="M11 38.5h23v-3.5H11v3.5z" />
            <path d="M13.5 35l1.5-3.5h15l1.5 3.5h-18z" />
            <path d="M15 31.5v-14h15v14H15z" />
            <path d="M15 17.5l-3-3.5h21l-3 3.5H15z" />
            <path d="M12 14V8.5h4.5v2.5h4V8.5h4v2.5h4V8.5H33V14H12z" />
            <path d="M16.5 22h12M16.5 26.5h12" stroke={detailStroke} strokeWidth="1.15" />
          </>
        )}

        {type === 'n' && (
          <>
            <path d="M22 10c10.5 1 16.5 8 16 28.5H15.5c0-9 10-6.5 8-21" />
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
            <circle cx="15" cy="15.5" r="1.1" fill={detailStroke} stroke="none" />
            <path d="M12 38.5h26" stroke={detailStroke} strokeWidth="1.2" />
          </>
        )}

        {type === 'b' && (
          <>
            <path d="M9 36.5c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
            <path d="M15 32.5c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
            <circle cx="22.5" cy="8.5" r="2.5" />
            <path d="M17.5 26h10M19.5 19l6-5" stroke={detailStroke} strokeWidth="1.25" />
          </>
        )}

        {type === 'q' && (
          <>
            <circle cx="6.5" cy="12" r="2.2" />
            <circle cx="14" cy="9" r="2.2" />
            <circle cx="22.5" cy="7.5" r="2.4" />
            <circle cx="31" cy="9" r="2.2" />
            <circle cx="38.5" cy="12" r="2.2" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
            <path d="M11.5 30c3.5-1 18.5-1 22 0M12 34c6-1 15-1 21 0" stroke={detailStroke} strokeWidth="1.15" />
          </>
        )}

        {type === 'k' && (
          <>
            <path d="M22.5 11.6V6M20 8.5h5" stroke={stroke} strokeWidth="1.8" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
            <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0" stroke={detailStroke} strokeWidth="1.2" />
          </>
        )}
      </g>
    </svg>
  );
};
