export type MusicTheme = 'ninjago' | 'christmas';

// MIDI note number -> Hz
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 64-step (4-bar x 16th note) heroic Ninjago East-Asian rock battle theme in D minor pentatonic / Hirajoshi
// 0 = rest
const NINJAGO_KOTO_A: number[] = [
  62, 0, 65, 0, 69, 0, 67, 65, 62, 0, 69, 0, 74, 0, 72, 69,
  70, 0, 69, 0, 65, 0, 62, 0, 65, 67, 69, 0, 72, 0, 69, 0,
  62, 0, 65, 67, 69, 0, 74, 0, 77, 0, 74, 72, 69, 0, 67, 0,
  70, 0, 72, 0, 74, 0, 72, 69, 67, 0, 65, 0, 64, 0, 69, 0,
];

const NINJAGO_LEAD_B: number[] = [
  74, 0, 0, 77, 79, 0, 77, 0, 74, 0, 72, 0, 69, 0, 74, 0,
  70, 0, 0, 74, 72, 0, 69, 0, 67, 0, 69, 72, 74, 0, 0, 0,
  77, 0, 0, 79, 81, 0, 79, 77, 74, 0, 77, 0, 74, 72, 69, 0,
  70, 0, 74, 0, 72, 0, 69, 0, 67, 69, 72, 0, 74, 0, 0, 0,
];

// Bass roots per 16-step bar: Dm -> Bb -> C -> A (classic anime/Ninjago heroic progression!)
const NINJAGO_BASS: number[] = [
  38, 0, 38, 0, 0, 38, 45, 0, 38, 0, 38, 0, 41, 0, 43, 0,
  34, 0, 34, 0, 0, 34, 41, 0, 34, 0, 34, 0, 38, 0, 41, 0,
  36, 0, 36, 0, 0, 36, 43, 0, 36, 0, 36, 0, 40, 0, 43, 0,
  33, 0, 33, 0, 0, 33, 40, 0, 33, 0, 36, 0, 38, 0, 40, 0,
];

// Festive Christmas Ninjago Remix (C major bright heroic holiday melody + sleigh bells!)
const XMAS_MELODY: number[] = [
  76, 0, 76, 0, 76, 0, 0, 0, 76, 0, 76, 0, 76, 0, 0, 0,
  76, 0, 79, 0, 72, 0, 74, 0, 76, 0, 0, 0, 79, 0, 74, 0,
  77, 0, 77, 0, 77, 0, 77, 0, 77, 0, 76, 0, 76, 0, 76, 76,
  79, 0, 79, 0, 77, 0, 74, 0, 72, 0, 76, 0, 79, 0, 84, 0,
];

const XMAS_BASS: number[] = [
  48, 0, 0, 0, 55, 0, 0, 0, 48, 0, 0, 0, 55, 0, 52, 0,
  48, 0, 0, 0, 55, 0, 0, 0, 48, 0, 52, 0, 55, 0, 0, 0,
  41, 0, 0, 0, 48, 0, 0, 0, 48, 0, 0, 0, 52, 0, 0, 0,
  43, 0, 0, 0, 50, 0, 55, 0, 48, 0, 55, 0, 48, 0, 0, 0,
];

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timerId: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private barCycle = 0;
  private theme: MusicTheme = 'ninjago';
  private playing = false;
  public enabled = true;

  private ensureAudio(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.24 : 0;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setTheme(theme: MusicTheme): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.stepIndex = 0;
    this.barCycle = 0;
  }

  start(): void {
    const ctx = this.ensureAudio();
    if (!ctx) return;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? 0.24 : 0, ctx.currentTime, 0.08);
    }
    if (this.playing) return;
    this.playing = true;
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.timerId = window.setInterval(() => this.scheduler(), 35);
  }

  stop(): void {
    this.playing = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    const ctx = this.ensureAudio();
    if (ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? 0.24 : 0, ctx.currentTime, 0.08);
    }
    if (this.enabled && !this.playing) {
      this.start();
    }
    return this.enabled;
  }

  private scheduler(): void {
    if (!this.ctx || !this.playing) return;
    const lookahead = 0.14;
    const bpm = this.theme === 'christmas' ? 132 : 138;
    const stepDur = 60 / bpm / 4; // 16th note

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.stepIndex, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % 64;
      if (this.stepIndex === 0) {
        this.barCycle = (this.barCycle + 1) % 2;
      }
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;

    if (this.theme === 'christmas') {
      this.scheduleChristmasStep(step, time, stepDur);
      return;
    }

    // --- NINJAGO HEROIC BATTLE THEME ---
    const bassNote = NINJAGO_BASS[step];
    if (bassNote > 0) {
      this.playRockBass(midiToFreq(bassNote), time, stepDur * 1.8);
    }

    // Shamisen / Koto pluck arpeggio always plays for authentic Ninjago feel
    const kotoNote = NINJAGO_KOTO_A[step];
    if (kotoNote > 0) {
      this.playKotoPluck(midiToFreq(kotoNote), time, stepDur * 2.1, 0.28);
    }

    // On alternate 4-bar chorus cycle, soar in with the heroic electric synth-brass lead!
    if (this.barCycle === 1) {
      const leadNote = NINJAGO_LEAD_B[step];
      if (leadNote > 0) {
        this.playHeroicLead(midiToFreq(leadNote), time, stepDur * 2.6, 0.22);
      }
    }

    // Taiko War Drum + Ninja Percussion Pattern
    const inBar = step % 16;
    if (inBar === 0 || inBar === 6 || inBar === 10 || (step >= 56 && inBar % 2 === 0)) {
      this.playTaikoDrum(time, inBar === 0 ? 0.62 : 0.42);
    }
    if (inBar === 4 || inBar === 12) {
      this.playSnareHit(time, 0.32);
    }
    if (inBar % 2 === 0) {
      this.playHiHat(time, inBar % 4 === 2 ? 0.14 : 0.08);
    }
    // Epic temple gong accent on bar 1 beat 1!
    if (step === 0) {
      this.playTempleAccent(time);
    }
  }

  private scheduleChristmasStep(step: number, time: number, stepDur: number): void {
    const bass = XMAS_BASS[step];
    if (bass > 0) {
      this.playRockBass(midiToFreq(bass), time, stepDur * 2.4);
    }
    const mel = XMAS_MELODY[step];
    if (mel > 0) {
      this.playFestiveBell(midiToFreq(mel), time, stepDur * 2.8);
      if (this.barCycle === 1) {
        this.playKotoPluck(midiToFreq(mel - 12), time, stepDur * 1.8, 0.18);
      }
    }
    const inBar = step % 16;
    if (inBar === 0 || inBar === 8) {
      this.playTaikoDrum(time, 0.48);
    }
    if (inBar === 4 || inBar === 12) {
      this.playSnareHit(time, 0.24);
    }
    // Crisp sleigh bells on every 8th note!
    if (inBar % 2 === 0) {
      this.playSleighBell(time, inBar % 4 === 0 ? 0.18 : 0.11);
    }
  }

  private playKotoPluck(freq: number, time: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.3, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private playHeroicLead(freq: number, time: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time); // slight rock chorus detune

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, time);
    filter.Q.value = 1.5;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.02);
    gain.gain.setValueAtTime(vol * 0.85, time + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(this.masterGain!);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private playRockBass(freq: number, time: number, dur: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + dur);

    gain.gain.setValueAtTime(0.38, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter).connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playTaikoDrum(time: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.16);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playSnareHit(time: number, vol: number): void {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    src.connect(filter).connect(gain).connect(this.masterGain!);
    src.start(time);
    src.stop(time + 0.13);
  }

  private playHiHat(time: number, vol: number): void {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(filter).connect(gain).connect(this.masterGain!);
    src.start(time);
    src.stop(time + 0.05);
  }

  private playTempleAccent(time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(293.66, time); // D4 gong shimmer
    osc.frequency.exponentialRampToValueAtTime(288, time + 0.9);
    gain.gain.setValueAtTime(0.16, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.95);
    osc.connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + 0.98);
  }

  private playFestiveBell(freq: number, time: number, dur: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    over.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    over.frequency.setValueAtTime(freq * 2.0, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    over.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(time);
    over.start(time);
    osc.stop(time + dur + 0.02);
    over.stop(time + dur + 0.02);
  }

  private playSleighBell(time: number, vol: number): void {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 6400;
    filter.Q.value = 4.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    src.connect(filter).connect(gain).connect(this.masterGain!);
    src.start(time);
    src.stop(time + 0.1);
  }
}

export const music = new MusicEngine();
