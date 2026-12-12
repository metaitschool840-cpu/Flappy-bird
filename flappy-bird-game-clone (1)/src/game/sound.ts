import { STORAGE_MUTED_KEY } from './constants';

/**
 * Authentic Web Audio synthesizer recreating the 5 original Flappy Bird SFX:
 *  - sfx_wing      (crisp airy upward flap whoosh)
 *  - sfx_point     (bright B5 -> E6 two-note coin chime)
 *  - sfx_hit       (punchy cartoon smack / thud)
 *  - sfx_die       (descending falling whistle after hitting a pipe)
 *  - sfx_swooshing (soft menu transition swoosh)
 */
export class SoundManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(STORAGE_MUTED_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_MUTED_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      // Pre-build a 1-second white noise buffer
      const length = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** sfx_wing — snappy upward feathery flap */
  public playWing(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // 1. Airy cloth-snap bandpass noise sweeping quickly up
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.8, now);
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.085);
    bp.frequency.exponentialRampToValueAtTime(1100, now + 0.13);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.36, now + 0.014);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noise.connect(bp).connect(nGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);

    // 2. Subtle warm "fwip" pitch chirp for body
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.075);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(oGain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** sfx_point — iconic bright B5 -> E6 two-note chime */
  public playPoint(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, dur: number, peak: number) => {
      // Main clean sine
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, start);

      // Crisp 2nd-harmonic shimmer + soft square retro bite
      const osc2 = ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(freq, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4200, start);

      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, start);
      g1.gain.linearRampToValueAtTime(peak, start + 0.006);
      g1.gain.exponentialRampToValueAtTime(0.0008, start + dur);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, start);
      g2.gain.linearRampToValueAtTime(peak * 0.22, start + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0008, start + dur * 0.75);

      osc1.connect(g1).connect(ctx.destination);
      osc2.connect(lp).connect(g2).connect(ctx.destination);

      osc1.start(start);
      osc1.stop(start + dur + 0.01);
      osc2.start(start);
      osc2.stop(start + dur + 0.01);
    };

    // B5 (987.77 Hz) -> E6 (1318.51 Hz)
    playTone(987.77, now, 0.095, 0.22);
    playTone(1318.51, now + 0.075, 0.36, 0.24);
  }

  /** sfx_hit — punchy smack / thud on pipe or ground impact */
  public playHit(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // 1. Low-end punch drop
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.55, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(oGain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // 2. Sharp slap noise crack
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(360, now + 0.14);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.5, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    noise.connect(lp).connect(nGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.16);
  }

  /** sfx_die — descending whistle/tumble when falling off a pipe */
  public playDie(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Descending cartoon whistle
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.36);

    // Tiny soft flutter/vibrato
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(28, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(14, now);
    lfo.connect(lfoGain).connect(osc.frequency);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.linearRampToValueAtTime(0.18, now + 0.025);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(oGain).connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.4);
    osc.stop(now + 0.4);

    // Subtle descending air rush
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.5, now);
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(380, now + 0.35);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    noise.connect(bp).connect(nGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.38);
  }

  /** sfx_swooshing — soft airy UI slide */
  public playSwoosh(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.5, now);
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1550, now + 0.11);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.24);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.075);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    noise.connect(bp).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.26);
  }
}
