class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.25,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + duration);

    const effectiveGain = gainLevel * this.volume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(effectiveGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playMove() {
    this.playTone(290, 0.075, 'triangle', 0.3, 0, 140);
    this.playTone(580, 0.045, 'sine', 0.14, 0, 420);
  }

  public playCapture() {
    this.playTone(170, 0.14, 'sawtooth', 0.28, 0, 68);
    this.playTone(520, 0.09, 'square', 0.12, 0.01, 210);
  }

  public playCastle() {
    this.playTone(330, 0.07, 'triangle', 0.24, 0);
    this.playTone(440, 0.09, 'triangle', 0.26, 0.065);
  }

  public playCheck() {
    this.playTone(660, 0.11, 'sawtooth', 0.22, 0);
    this.playTone(880, 0.16, 'triangle', 0.25, 0.075);
  }

  public playStart() {
    // 80s synthwave chord swell
    [220, 277.18, 329.63, 440].forEach((f, idx) => {
      this.playTone(f, 0.42, 'sawtooth', 0.12, idx * 0.045);
    });
  }

  public playVictory() {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.28, 'sawtooth', 0.16, idx * 0.07);
    });
  }

  public playDefeat() {
    const notes = [329.63, 293.66, 246.94, 196.0];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.25, 'triangle', 0.18, idx * 0.085);
    });
  }

  public playIllegal() {
    this.playTone(130, 0.12, 'sawtooth', 0.2, 0, 95);
  }
}

export const synthAudio = new SynthAudioEngine();
