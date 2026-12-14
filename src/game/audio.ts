import type { BlockMaterial, LauncherStyle, NinjaType, SpinjitzuMoveId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private voiceBuffers = new Map<NinjaType, AudioBuffer>();
  private voicesLoading = false;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async preloadVoices(): Promise<void> {
    if (this.voicesLoading || this.voiceBuffers.size >= 2 || typeof fetch === 'undefined') {
      return;
    }
    this.voicesLoading = true;
    const entries: Array<[NinjaType, string]> = [
      ['golden-lloyd', './audio/lloyd-ninjago.wav'],
      ['arin', './audio/arin-ninjago.wav'],
    ];

    const ctx = this.ensureContext();
    if (!ctx) {
      this.voicesLoading = false;
      return;
    }

    await Promise.all(
      entries.map(async ([ninja, url]) => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          const buf = await ctx.decodeAudioData(arr);
          this.voiceBuffers.set(ninja, buf);
        } catch {
          // Graceful fallback to SpeechSynthesis if offline/unsupported
        }
      })
    );
    this.voicesLoading = false;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  playStretch(ratio: number, launcher: LauncherStyle = 'spinner'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (launcher === 'spinner') {
      // Ripcord gear ratchet click!
      osc.type = 'square';
      osc.frequency.setValueAtTime(220 + ratio * 340, now);
      gain.gain.setValueAtTime(0.028, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    } else if (launcher === 'cannon') {
      // Energy core charge hum
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160 + ratio * 280, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else {
      // Catapult timber crank creak
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110 + ratio * 160, now);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    }
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playNinjaGoShout(ninja: NinjaType): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (ctx) {
      const buf = this.voiceBuffers.get(ninja);
      if (buf) {
        const now = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.0;

        // Slight energetic presence boost so the battle cry punches right over the soundtrack
        const eq = ctx.createBiquadFilter();
        eq.type = 'peaking';
        eq.frequency.value = 2800;
        eq.gain.value = 4.0;

        const gain = ctx.createGain();
        gain.gain.value = 1.45;

        src.connect(eq).connect(gain).connect(ctx.destination);
        src.start(now);
        return;
      } else {
        // Trigger background load for next shot & fall back immediately for this shot
        void this.preloadVoices();
      }
    }

    // Fallback: Web Speech API if buffer wasn't decoded yet
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('Ninja, Go!');
        utter.rate = ninja === 'arin' ? 1.32 : 1.2;
        utter.pitch = ninja === 'arin' ? 1.45 : 1.15;
        utter.volume = 1;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech API errors
      }
    }
  }

  playLaunch(ninja: NinjaType, launcher: LauncherStyle = 'spinner'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Shout "NINJA-GO!!" immediately!
    this.playNinjaGoShout(ninja);

    // 2. Launcher-specific mechanical launch SFX
    if (launcher === 'cannon') {
      // Destiny's Bounty Dragon Energy Cannon Boom!
      const boom = ctx.createOscillator();
      const bGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(190, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.34);
      bGain.gain.setValueAtTime(0.32, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      boom.connect(bGain).connect(ctx.destination);
      boom.start(now);
      boom.stop(now + 0.38);
      this.playNoiseBurst(0.28, 700, 0.2);
    } else if (launcher === 'catapult') {
      // Heavy Golden Dragon Catapult whip-snap!
      const twang = ctx.createOscillator();
      const tGain = ctx.createGain();
      twang.type = 'sawtooth';
      twang.frequency.setValueAtTime(140, now);
      twang.frequency.exponentialRampToValueAtTime(420, now + 0.09);
      twang.frequency.exponentialRampToValueAtTime(120, now + 0.28);
      tGain.gain.setValueAtTime(0.18, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      twang.connect(tGain).connect(ctx.destination);
      twang.start(now);
      twang.stop(now + 0.32);
      this.playNoiseBurst(0.22, 1100, 0.12);
    } else {
      // LEGO Spinjitzu Ripcord zip-whirrr!
      const zip = ctx.createOscillator();
      const zGain = ctx.createGain();
      zip.type = 'sawtooth';
      zip.frequency.setValueAtTime(280, now);
      zip.frequency.exponentialRampToValueAtTime(1080, now + 0.16);
      zip.frequency.exponentialRampToValueAtTime(380, now + 0.34);
      zGain.gain.setValueAtTime(0.14, now);
      zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      zip.connect(zGain).connect(ctx.destination);
      zip.start(now);
      zip.stop(now + 0.38);
      this.playNoiseBurst(0.25, 1400, 0.11);
    }
  }

  playAbility(ninja: NinjaType, move?: SpinjitzuMoveId): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (move === 'dragon-cyclone' || move === 'tornado-whirl') {
      const freqs = ninja === 'golden-lloyd' ? [392, 587.33, 783.99] : [329.63, 493.88, 659.25];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.85, now + idx * 0.04);
        osc.frequency.exponentialRampToValueAtTime(f * 1.9, now + 0.35);
        osc.frequency.exponentialRampToValueAtTime(f * 1.1, now + 0.72);
        gain.gain.setValueAtTime(0.06, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + 0.78);
      });
      this.playNoiseBurst(0.65, 1100, 0.16);
      return;
    }

    if (move === 'rising-dragon' || move === 'arin-dragon-swoop') {
      // Majestic Ninjago Dragon Form Transformation + Fierce Dragon Roar + Swoop Whoosh!
      const roar = ctx.createOscillator();
      const roar2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      roar.type = 'sawtooth';
      roar2.type = 'square';
      roar.frequency.setValueAtTime(ninja === 'golden-lloyd' ? 210 : 250, now);
      roar.frequency.exponentialRampToValueAtTime(520, now + 0.16);
      roar.frequency.exponentialRampToValueAtTime(115, now + 0.65);
      roar2.frequency.setValueAtTime(ninja === 'golden-lloyd' ? 315 : 375, now);
      roar2.frequency.exponentialRampToValueAtTime(155, now + 0.62);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(550, now + 0.65);
      filter.Q.value = 2.2;

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      roar.connect(filter);
      roar2.connect(filter);
      filter.connect(gain).connect(ctx.destination);
      roar.start(now);
      roar2.start(now);
      roar.stop(now + 0.7);
      roar2.stop(now + 0.7);

      // Shimmering crystal-wing unfurl chime
      [587.33, 880, 1174.66].forEach((f, idx) => {
        const c = ctx.createOscillator();
        const cg = ctx.createGain();
        c.type = 'triangle';
        const t = now + idx * 0.04;
        c.frequency.setValueAtTime(f, t);
        cg.gain.setValueAtTime(0.09, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        c.connect(cg).connect(ctx.destination);
        c.start(t);
        c.stop(t + 0.3);
      });
      this.playNoiseBurst(0.55, 1300, 0.17);
      return;
    }

    if (move === 'spinjitzu-scatter') {
      [880, 1174.66, 1567.98].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.045;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.16);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      });
      return;
    }

    if (ninja === 'golden-lloyd') {
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.025);
        osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.45);
        gain.gain.setValueAtTime(0.09, now + idx * 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + idx * 0.025);
        osc.stop(now + 0.56);
      });
      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.4);
      sGain.gain.setValueAtTime(0.26, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      sub.connect(sGain).connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.44);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.42);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
      this.playNoiseBurst(0.32, 1600, 0.14);
    }
  }

  playImpact(material: BlockMaterial, intensity: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = Math.min(0.22, Math.max(0.03, intensity * 0.022));
    const now = ctx.currentTime;

    if (material === 'glass' || material === 'iceblock') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800 + Math.random() * 800, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (material === 'metal') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(520 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.16);
      gain.gain.setValueAtTime(vol * 0.8, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } else {
      const freq = material === 'stone' || material === 'boulder' ? 110 : 210;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq + Math.random() * 45, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }
  }

  playExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.55);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
    this.playNoiseBurst(0.45, 500, 0.24);
  }

  playMonsterDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 440, 660];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.045);
      gain.gain.setValueAtTime(0.11, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.2);
    });
  }

  playVictory(isChristmas = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isChristmas
      ? [659.25, 659.25, 659.25, 783.99, 1046.5]
      : [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isChristmas ? 'sine' : 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  playDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [311.13, 277.18, 233.08, 185.0];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.15;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  private playNoiseBurst(duration: number, filterFreq: number, volume: number): void {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.5);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }
}

export const sound = new SoundEngine();
