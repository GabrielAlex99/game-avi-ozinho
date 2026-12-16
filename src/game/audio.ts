import type { BiomeId, SpecialId } from './types';

export interface AcousticProfile {
  /** Tunnel / canyon slap-back echo wet send (0..0.45) */
  echoWet: number;
  /** Echo delay time in seconds */
  echoDelaySec: number;
  /** Echo feedback amount (0..0.5) */
  echoFeedback: number;
  /** Echo tone lowpass cutoff Hz */
  echoFilterHz: number;
  /** Spatial boss / deep-space reverb wet send (0..0.55) */
  reverbWet: number;
}

/**
 * Pure helper computing dynamic Web Audio acoustic parameters from current biome & boss state.
 * - Canyon & Night City corridors produce dynamic tunnel/canyon slap-back echoes.
 * - Active Boss fights (and Deep Space) open a wide spatial convolution reverb bus.
 */
export function computeAcousticProfile(biome: BiomeId, bossActive: boolean): AcousticProfile {
  let echoWet = 0.0;
  let echoDelaySec = 0.14;
  let echoFeedback = 0.22;
  let echoFilterHz = 1850;
  let reverbWet = 0.04;

  if (biome === 'canyon') {
    // Canyon walls / rocky tunnel resonance with warm mid-band slap-back echo
    echoWet = 0.34;
    echoDelaySec = 0.165;
    echoFeedback = 0.36;
    echoFilterHz = 1550;
    reverbWet = 0.12;
  } else if (biome === 'city') {
    // Urban steel corridor / industrial tunnel tighter metallic echo
    echoWet = 0.28;
    echoDelaySec = 0.115;
    echoFeedback = 0.32;
    echoFilterHz = 2250;
    reverbWet = 0.14;
  } else if (biome === 'space') {
    // High-altitude orbital expanse with wide atmospheric reverb tail
    echoWet = 0.12;
    echoDelaySec = 0.21;
    echoFeedback = 0.24;
    echoFilterHz = 1350;
    reverbWet = 0.28;
  } else {
    // Open ocean: crisp dry arcade punch with minimal atmospheric tail
    echoWet = 0.0;
    echoDelaySec = 0.14;
    echoFeedback = 0.18;
    echoFilterHz = 1900;
    reverbWet = 0.05;
  }

  if (bossActive) {
    // Boss encounters expand the spatial reverb chamber dramatically for epic scale
    reverbWet = Math.min(0.48, Math.max(0.36, reverbWet + 0.22));
    echoWet = Math.max(echoWet, 0.2);
    echoFeedback = Math.min(0.42, echoFeedback + 0.06);
  }

  return {
    echoWet,
    echoDelaySec,
    echoFeedback,
    echoFilterHz,
    reverbWet,
  };
}

/**
 * Mobile-safe Web Audio API synthesizer with dynamic acoustic buses:
 * - Dry/Wet routing into Master Gain -> DynamicsCompressorNode prevents clipping & mobile cutouts.
 * - Dynamic Tunnel/Canyon Echo bus (DelayNode + Feedback + Lowpass Filter).
 * - Spatial Boss Reverb bus (procedurally synthesized stereo impulse response on ConvolverNode).
 * - Strict voice polyphony cap + per-category throttling + iOS WebKit silent buffer unlock.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxBus: GainNode | null = null;

  // Dynamic Tunnel Echo bus
  private echoSend: GainNode | null = null;
  private echoDelay: DelayNode | null = null;
  private echoFeedback: GainNode | null = null;
  private echoFilter: BiquadFilterNode | null = null;

  // Spatial Boss Reverb bus
  private reverbSend: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbFilter: BiquadFilterNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private unlocked = false;
  private lifecycleBound = false;
  private currentProfile: AcousticProfile = computeAcousticProfile('ocean', false);
  private acousticActive = false;

  // Polyphony & per-category rate limits (seconds on AudioContext clock)
  private activeVoices = 0;
  private readonly maxVoices = 14;
  private lastShotTime = 0;
  private lastHitTime = 0;
  private lastXpTime = 0;
  private lastExplosionTime = 0;
  private lastGrazeTime = 0;
  private lastSniperTime = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, now, 0.015);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  /**
   * Updates dynamic tunnel echo and spatial boss reverb smoothly.
   * Passing active=false returns to dry crisp menu acoustics.
   */
  setAcousticContext(opts: { biome: BiomeId; bossActive: boolean; active?: boolean }): void {
    this.acousticActive = opts.active ?? true;
    this.currentProfile = this.acousticActive
      ? computeAcousticProfile(opts.biome, opts.bossActive)
      : { echoWet: 0, echoDelaySec: 0.14, echoFeedback: 0.15, echoFilterHz: 1800, reverbWet: 0 };

    if (!this.ctx) return;
    this.applyAcousticProfile(this.ctx);
  }

  private applyAcousticProfile(ctx: AudioContext): void {
    const now = ctx.currentTime;
    const p = this.currentProfile;
    if (this.echoSend) {
      this.echoSend.gain.setTargetAtTime(p.echoWet, now, 0.18);
    }
    if (this.echoDelay) {
      this.echoDelay.delayTime.setTargetAtTime(p.echoDelaySec, now, 0.2);
    }
    if (this.echoFeedback) {
      this.echoFeedback.gain.setTargetAtTime(p.echoFeedback, now, 0.18);
    }
    if (this.echoFilter) {
      this.echoFilter.frequency.setTargetAtTime(p.echoFilterHz, now, 0.18);
    }
    if (this.reverbSend) {
      this.reverbSend.gain.setTargetAtTime(p.reverbWet, now, 0.25);
    }
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      try {
        // 1-sample silent buffer unlocks iOS WebKit audio reliably inside a user gesture
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.masterGain ?? ctx.destination);
        src.start(0);
        src.onended = () => {
          try {
            src.disconnect();
          } catch {
            // ignore
          }
        };
        this.unlocked = true;
      } catch {
        // ignore if hardware not yet ready
      }
    }
  }

  private bindLifecycleRecovery(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;

    const tryResume = () => {
      if (!this.ctx || this.muted) return;
      if (document.visibilityState === 'visible') {
        if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
          this.ctx.resume().catch(() => {});
        }
      }
    };

    document.addEventListener('visibilitychange', tryResume);
    window.addEventListener('pageshow', tryResume);
    window.addEventListener('touchstart', () => this.unlock(), { passive: true });
    window.addEventListener('pointerdown', () => this.unlock(), { passive: true });
  }

  private buildSpatialImpulse(ctx: AudioContext, durationSec = 1.45, decay = 2.6): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      // Early reflection pre-delay + smooth exponential stereo diffusion tail
      const preDelay = Math.floor(sampleRate * (0.018 + ch * 0.006));
      for (let i = 0; i < length; i++) {
        if (i < preDelay) {
          data[i] = 0;
        } else {
          const t = (i - preDelay) / (length - preDelay);
          const env = Math.pow(1 - t, decay);
          data[i] = (Math.random() * 2 - 1) * env * 0.65;
        }
      }
    }
    return impulse;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindLifecycleRecovery();

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      } catch {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }

      // Master limiter chain so simultaneous SFX + wet echo/reverb never clip on mobile
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(16, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(8, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Combat SFX bus splits cleanly to Dry Master + Tunnel Echo Bus + Spatial Boss Reverb Bus
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1.0;
      this.sfxBus.connect(this.masterGain);

      // 1. Dynamic Tunnel / Canyon Echo Bus (DelayNode -> Lowpass -> Feedback)
      this.echoSend = this.ctx.createGain();
      this.echoSend.gain.value = this.currentProfile.echoWet;
      this.echoDelay = this.ctx.createDelay(0.6);
      this.echoDelay.delayTime.value = this.currentProfile.echoDelaySec;
      this.echoFilter = this.ctx.createBiquadFilter();
      this.echoFilter.type = 'lowpass';
      this.echoFilter.frequency.value = this.currentProfile.echoFilterHz;
      this.echoFeedback = this.ctx.createGain();
      this.echoFeedback.gain.value = this.currentProfile.echoFeedback;

      this.sfxBus.connect(this.echoSend);
      this.echoSend.connect(this.echoDelay);
      this.echoDelay.connect(this.echoFilter);
      this.echoFilter.connect(this.echoFeedback);
      this.echoFeedback.connect(this.echoDelay);
      this.echoFilter.connect(this.masterGain);

      // 2. Spatial Boss Reverb Bus (Procedural Stereo Convolver -> Warm Damping Filter)
      try {
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = this.currentProfile.reverbWet;
        this.reverbConvolver = this.ctx.createConvolver();
        this.reverbConvolver.buffer = this.buildSpatialImpulse(this.ctx, 1.45, 2.5);
        this.reverbFilter = this.ctx.createBiquadFilter();
        this.reverbFilter.type = 'lowpass';
        this.reverbFilter.frequency.value = 2800;

        this.sfxBus.connect(this.reverbSend);
        this.reverbSend.connect(this.reverbConvolver);
        this.reverbConvolver.connect(this.reverbFilter);
        this.reverbFilter.connect(this.masterGain);
      } catch {
        // Fallback silently if ConvolverNode is unavailable on exotic audio hosts
      }
    }

    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      this.ctx.resume().catch(() => {});
      return null;
    }

    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    return this.ctx;
  }

  private canAllocateVoice(priority = false): boolean {
    if (priority) return this.activeVoices < this.maxVoices + 4;
    return this.activeVoices < this.maxVoices;
  }

  private scheduleTone(
    ctx: AudioContext,
    opts: {
      type: OscillatorType;
      startFreq: number;
      endFreq: number;
      startTime: number;
      duration: number;
      peakGain: number;
      linearFreq?: boolean;
      priority?: boolean;
      dryOnly?: boolean;
    },
  ): void {
    const dest = opts.dryOnly ? this.masterGain : this.sfxBus ?? this.masterGain;
    if (!dest || !this.canAllocateVoice(opts.priority)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = Math.max(ctx.currentTime + 0.004, opts.startTime);
    const attack = Math.min(0.004, opts.duration * 0.25);
    const tEnd = t0 + opts.duration;

    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(24, opts.startFreq), t0);
    if (opts.linearFreq) {
      osc.frequency.linearRampToValueAtTime(Math.max(24, opts.endFreq), tEnd);
    } else {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, opts.endFreq), tEnd);
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(opts.peakGain, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(gain);
    gain.connect(dest);

    this.activeVoices++;
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    osc.start(t0);
    osc.stop(tEnd + 0.008);
  }

  playShot(pattern: 'twin' | 'rapid' | 'heavy' | 'spread'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastShotTime < 0.055) return;
    this.lastShotTime = now;

    const jitter = 0.95 + Math.random() * 0.1;
    if (pattern === 'heavy') {
      this.scheduleTone(ctx, {
        type: 'sawtooth',
        startFreq: 235 * jitter,
        endFreq: 76,
        startTime: now,
        duration: 0.1,
        peakGain: 0.058,
      });
    } else if (pattern === 'rapid') {
      this.scheduleTone(ctx, {
        type: 'triangle',
        startFreq: 720 * jitter,
        endFreq: 270,
        startTime: now,
        duration: 0.052,
        peakGain: 0.04,
      });
    } else {
      this.scheduleTone(ctx, {
        type: 'triangle',
        startFreq: (pattern === 'spread' ? 540 : 610) * jitter,
        endFreq: 195,
        startTime: now,
        duration: 0.068,
        peakGain: 0.045,
      });
    }
  }

  playHit(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHitTime < 0.048) return;
    this.lastHitTime = now;

    this.scheduleTone(ctx, {
      type: 'triangle',
      startFreq: 190 + Math.random() * 55,
      endFreq: 95,
      startTime: now,
      duration: 0.038,
      peakGain: 0.032,
    });
  }

  playExplosion(weight: 'light' | 'heavy' | 'boss'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.sfxBus ?? this.masterGain;
    if (!ctx || !this.noiseBuffer || !dest) return;
    const now = ctx.currentTime;
    const priority = weight === 'boss';
    if (!priority && now - this.lastExplosionTime < 0.055) return;
    this.lastExplosionTime = now;

    const dur = weight === 'boss' ? 0.56 : weight === 'heavy' ? 0.26 : 0.15;
    const vol = weight === 'boss' ? 0.21 : weight === 'heavy' ? 0.12 : 0.075;
    const t0 = now + 0.004;

    if (this.canAllocateVoice(priority)) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(weight === 'boss' ? 980 : 1150, t0);
      filter.frequency.exponentialRampToValueAtTime(90, t0 + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      this.activeVoices++;
      noise.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        try {
          noise.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };

      noise.start(t0);
      noise.stop(t0 + dur + 0.01);
    }

    this.scheduleTone(ctx, {
      type: 'sine',
      startFreq: weight === 'boss' ? 118 : 145,
      endFreq: 36,
      startTime: t0,
      duration: dur * 0.88,
      peakGain: vol * 0.85,
      priority,
    });
  }

  playPlayerHurt(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.scheduleTone(ctx, {
      type: 'sawtooth',
      startFreq: 190,
      endFreq: 62,
      startTime: now,
      duration: 0.22,
      peakGain: 0.13,
      linearFreq: true,
      priority: true,
    });
  }

  playXpPickup(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastXpTime < 0.055) return;
    this.lastXpTime = now;

    const base = 760 + Math.random() * 140;
    this.scheduleTone(ctx, {
      type: 'sine',
      startFreq: base,
      endFreq: base * 1.42,
      startTime: now,
      duration: 0.075,
      peakGain: 0.048,
      dryOnly: true,
    });
  }

  playSpecial(id: SpecialId): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (id === 'shield') {
      this.scheduleTone(ctx, {
        type: 'sine',
        startFreq: 320,
        endFreq: 880,
        startTime: now,
        duration: 0.3,
        peakGain: 0.11,
        priority: true,
      });
    } else if (id === 'laser') {
      this.scheduleTone(ctx, {
        type: 'sawtooth',
        startFreq: 420,
        endFreq: 160,
        startTime: now,
        duration: 0.44,
        peakGain: 0.1,
        linearFreq: true,
        priority: true,
      });
    } else if (id === 'missiles') {
      this.scheduleTone(ctx, {
        type: 'triangle',
        startFreq: 220,
        endFreq: 640,
        startTime: now,
        duration: 0.22,
        peakGain: 0.095,
        priority: true,
      });
    } else {
      this.scheduleTone(ctx, {
        type: 'sine',
        startFreq: 680,
        endFreq: 52,
        startTime: now,
        duration: 0.42,
        peakGain: 0.14,
        priority: true,
      });
    }
  }

  playBossWarning(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 3; i++) {
      this.scheduleTone(ctx, {
        type: 'sawtooth',
        startFreq: 310,
        endFreq: 460,
        startTime: now + i * 0.24,
        duration: 0.18,
        peakGain: 0.075,
        linearFreq: true,
        priority: true,
      });
    }
  }

  playVictoryFanfare(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      this.scheduleTone(ctx, {
        type: 'triangle',
        startFreq: freq,
        endFreq: freq * 1.01,
        startTime: now + i * 0.085,
        duration: i === notes.length - 1 ? 0.42 : 0.18,
        peakGain: 0.085,
        priority: true,
      });
    });
  }

  playUiClick(confirm = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.scheduleTone(ctx, {
      type: 'triangle',
      startFreq: confirm ? 520 : 380,
      endFreq: confirm ? 780 : 480,
      startTime: now,
      duration: 0.055,
      peakGain: 0.055,
      priority: true,
      dryOnly: true,
    });
  }

  playPickup(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      this.scheduleTone(ctx, {
        type: 'sine',
        startFreq: freq,
        endFreq: freq * 1.02,
        startTime: now + i * 0.045,
        duration: 0.11,
        peakGain: 0.068,
        priority: true,
        dryOnly: true,
      });
    });
  }

  playClang(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHitTime < 0.06) return;
    this.lastHitTime = now;

    this.scheduleTone(ctx, {
      type: 'triangle',
      startFreq: 960 + Math.random() * 160,
      endFreq: 420,
      startTime: now,
      duration: 0.055,
      peakGain: 0.04,
    });
  }

  playGraze(combo: number): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastGrazeTime < 0.055) return;
    this.lastGrazeTime = now;

    const pitch = Math.min(1820, 920 + combo * 34);
    this.scheduleTone(ctx, {
      type: 'sine',
      startFreq: pitch,
      endFreq: pitch * 1.36,
      startTime: now,
      duration: 0.05,
      peakGain: 0.038,
      dryOnly: true,
    });
  }

  playSniperLock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastSniperTime < 0.09) return;
    this.lastSniperTime = now;

    this.scheduleTone(ctx, {
      type: 'triangle',
      startFreq: 1180,
      endFreq: 1540,
      startTime: now,
      duration: 0.068,
      peakGain: 0.038,
    });
  }

  playCardSelect(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      this.scheduleTone(ctx, {
        type: 'triangle',
        startFreq: freq,
        endFreq: freq * 1.01,
        startTime: now + i * 0.04,
        duration: 0.15,
        peakGain: 0.06,
        priority: true,
        dryOnly: true,
      });
    });
  }
}

export const soundEngine = new SoundEngine();
