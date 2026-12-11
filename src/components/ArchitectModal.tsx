import React from 'react';
import { Code2, Cpu, Crown, ExternalLink, Github, ShieldCheck, Sparkles, X } from 'lucide-react';
import { CREATOR_INFO } from '../lib/creator';
import { AvatarBadge } from './AvatarBadge';

interface ArchitectModalProps {
  onClose: () => void;
}

export const ArchitectModal: React.FC<ArchitectModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="luxe-card rounded-3xl w-full max-w-lg p-6 sm:p-8 border border-amber-300/35 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-amber-300/12 blur-3xl pointer-events-none" />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          aria-label="Close architect dossier"
        >
          <X size={16} />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300/15 border border-amber-300/35 text-[10px] font-mono uppercase tracking-[0.2em] text-amber-200 mb-4">
          <Crown size={12} />
          <span>Architect Dossier // Origin</span>
        </div>

        <div className="flex items-center gap-4 mb-5">
          <AvatarBadge avatarId="crown" auraColor="gold" size="lg" />
          <div>
            <h3 className="font-serif-editorial text-3xl text-white leading-tight">{CREATOR_INFO.name}</h3>
            <p className="text-xs font-mono text-cyan-300 mt-0.5">@{CREATOR_INFO.handle} • Founder & Creator</p>
          </div>
        </div>

        <p className="text-sm text-zinc-300/90 leading-relaxed mb-5">
          <strong className="text-white">ZUG '84</strong> was engineered from scratch to fuse Miami '84 synthwave luxury with Gen-Z editorial craft—combining cryptographic multi-user authentication, a Web Worker minimax engine, procedural WebAudio synthesis, and FIDE tournament analytics.
        </p>

        <div className="grid grid-cols-2 gap-2.5 mb-6 text-xs">
          <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-1.5 text-amber-300 font-mono text-[10px] uppercase mb-1">
              <Cpu size={12} />
              <span>AI Engine</span>
            </div>
            <div className="text-zinc-200 font-medium">Alpha-Beta + Quiescence Worker</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-1.5 text-cyan-300 font-mono text-[10px] uppercase mb-1">
              <ShieldCheck size={12} />
              <span>Auth Vault</span>
            </div>
            <div className="text-zinc-200 font-medium">Scrypt + HMAC-SHA256</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-1.5 text-[#FF2A85] font-mono text-[10px] uppercase mb-1">
              <Sparkles size={12} />
              <span>Aesthetic</span>
            </div>
            <div className="text-zinc-200 font-medium">4 Custom Vector Finishes</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-1.5 text-[#C8FF00] font-mono text-[10px] uppercase mb-1">
              <Code2 size={12} />
              <span>Audio</span>
            </div>
            <div className="text-zinc-200 font-medium">Zero-Dep WebAudio Synth</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <a
            href={CREATOR_INFO.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#F5D08A] to-[#FF7EB3] text-[#08070E] font-bold text-xs flex items-center justify-center gap-2 hover:brightness-110 transition-all"
          >
            <Github size={15} />
            <span>GitHub Profile (@{CREATOR_INFO.handle})</span>
            <ExternalLink size={12} />
          </a>
          <a
            href={CREATOR_INFO.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <Code2 size={15} className="text-cyan-300" />
            <span>Source Repository</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  );
};
