// MIDI note number -> Hz
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface LevelTrack {
  id: number;
  title: string;
  bpm: number;
  style:
    | 'monastery'
    | 'arin-funk'
    | 'crystal'
    | 'earth-march'
    | 'swamp'
    | 'rooftop'
    | 'volcano'
    | 'mutation-boss'
    | 'citadel-finale'
    | 'christmas';
  melodyA: number[]; // 64 steps (4 bars x 16th)
  melodyB: number[]; // 64 steps (chorus/variation)
  bass: number[]; // 64 steps
}

export const LEVEL_TRACKS: Record<number, LevelTrack> = {
  // LEVEL 1: Monastery Courtyard — Classic heroic Ninjago shamisen & taiko (Dm)
  1: {
    id: 1,
    title: 'Dawn of Spinjitzu',
    bpm: 136,
    style: 'monastery',
    melodyA: [
      62, 0, 65, 0, 69, 0, 67, 65, 62, 0, 69, 0, 74, 0, 72, 69,
      70, 0, 69, 0, 65, 0, 62, 0, 65, 67, 69, 0, 72, 0, 69, 0,
      62, 0, 65, 67, 69, 0, 74, 0, 77, 0, 74, 72, 69, 0, 67, 0,
      70, 0, 72, 0, 74, 0, 72, 69, 67, 0, 65, 0, 64, 0, 69, 0,
    ],
    melodyB: [
      74, 0, 0, 77, 79, 0, 77, 0, 74, 0, 72, 0, 69, 0, 74, 0,
      70, 0, 0, 74, 72, 0, 69, 0, 67, 0, 69, 72, 74, 0, 0, 0,
      77, 0, 0, 79, 81, 0, 79, 77, 74, 0, 77, 0, 74, 72, 69, 0,
      70, 0, 74, 0, 72, 0, 69, 0, 67, 69, 72, 0, 74, 0, 0, 0,
    ],
    bass: [
      38, 0, 38, 0, 0, 38, 45, 0, 38, 0, 38, 0, 41, 0, 43, 0,
      34, 0, 34, 0, 0, 34, 41, 0, 34, 0, 34, 0, 38, 0, 41, 0,
      36, 0, 36, 0, 0, 36, 43, 0, 36, 0, 36, 0, 40, 0, 43, 0,
      33, 0, 33, 0, 0, 33, 40, 0, 33, 0, 36, 0, 38, 0, 40, 0,
    ],
  },

  // LEVEL 2: Arin's Training Yard — Upbeat syncopated Object Spinjitzu ninja-funk (Em)
  2: {
    id: 2,
    title: 'Object Spinjitzu Groove',
    bpm: 144,
    style: 'arin-funk',
    melodyA: [
      64, 0, 67, 71, 0, 74, 0, 71, 67, 0, 71, 0, 76, 0, 74, 71,
      72, 0, 71, 0, 67, 0, 64, 67, 71, 0, 74, 76, 0, 74, 71, 0,
      64, 67, 71, 0, 76, 0, 79, 0, 76, 74, 71, 0, 67, 0, 71, 0,
      74, 0, 76, 0, 74, 71, 69, 67, 64, 0, 67, 71, 76, 0, 0, 0,
    ],
    melodyB: [
      76, 0, 79, 0, 83, 0, 79, 76, 74, 0, 76, 0, 71, 0, 76, 0,
      72, 0, 74, 76, 0, 79, 76, 74, 71, 0, 74, 0, 76, 0, 0, 0,
      79, 0, 81, 0, 83, 0, 81, 79, 76, 0, 74, 0, 71, 74, 76, 0,
      74, 0, 71, 0, 69, 0, 67, 0, 64, 67, 71, 74, 76, 0, 0, 0,
    ],
    bass: [
      40, 0, 0, 40, 47, 0, 40, 0, 43, 0, 45, 0, 47, 0, 43, 0,
      36, 0, 0, 36, 43, 0, 36, 0, 38, 0, 40, 0, 43, 0, 38, 0,
      40, 0, 0, 40, 47, 0, 40, 0, 43, 0, 47, 0, 50, 0, 47, 0,
      38, 0, 38, 0, 45, 0, 38, 0, 35, 0, 38, 0, 40, 0, 43, 0,
    ],
  },

  // LEVEL 3: Crystal Caves — Shimmering subterranean chimes & echoing flute (F#m)
  3: {
    id: 3,
    title: 'Crystal Cavern Echoes',
    bpm: 122,
    style: 'crystal',
    melodyA: [
      66, 0, 69, 0, 73, 0, 78, 0, 76, 0, 73, 0, 69, 0, 73, 0,
      64, 0, 68, 0, 71, 0, 76, 0, 73, 0, 71, 0, 68, 0, 71, 0,
      62, 0, 66, 0, 69, 0, 74, 0, 73, 0, 69, 0, 66, 0, 69, 0,
      61, 0, 65, 0, 68, 0, 73, 0, 76, 0, 73, 0, 69, 0, 66, 0,
    ],
    melodyB: [
      78, 0, 81, 0, 85, 0, 81, 0, 78, 0, 76, 0, 73, 0, 78, 0,
      76, 0, 78, 0, 80, 0, 76, 0, 73, 0, 71, 0, 76, 0, 0, 0,
      74, 0, 78, 0, 81, 0, 78, 0, 74, 0, 73, 0, 69, 0, 73, 0,
      73, 0, 76, 0, 80, 0, 76, 0, 73, 0, 69, 0, 66, 0, 0, 0,
    ],
    bass: [
      42, 0, 0, 0, 49, 0, 0, 0, 42, 0, 0, 0, 45, 0, 49, 0,
      40, 0, 0, 0, 47, 0, 0, 0, 40, 0, 0, 0, 44, 0, 47, 0,
      38, 0, 0, 0, 45, 0, 0, 0, 38, 0, 0, 0, 42, 0, 45, 0,
      37, 0, 0, 0, 44, 0, 0, 0, 37, 0, 40, 0, 42, 0, 0, 0,
    ],
  },

  // LEVEL 4: Stag-Horn Bastion — Heavy thunderous Earth Monster war march (Cm)
  4: {
    id: 4,
    title: 'Earthshaker War March',
    bpm: 116,
    style: 'earth-march',
    melodyA: [
      60, 0, 0, 60, 63, 0, 67, 0, 65, 0, 63, 0, 60, 0, 58, 0,
      60, 0, 0, 63, 67, 0, 70, 0, 67, 0, 65, 0, 63, 0, 0, 0,
      68, 0, 0, 67, 65, 0, 63, 0, 67, 0, 65, 0, 63, 0, 60, 0,
      58, 0, 60, 0, 63, 0, 65, 0, 67, 0, 0, 0, 60, 0, 0, 0,
    ],
    melodyB: [
      72, 0, 0, 72, 75, 0, 79, 0, 77, 0, 75, 0, 72, 0, 70, 0,
      72, 0, 0, 75, 79, 0, 82, 0, 79, 0, 77, 0, 75, 0, 0, 0,
      80, 0, 0, 79, 77, 0, 75, 0, 79, 0, 77, 0, 75, 0, 72, 0,
      70, 0, 72, 0, 75, 0, 77, 0, 79, 0, 75, 0, 72, 0, 0, 0,
    ],
    bass: [
      36, 0, 36, 0, 36, 0, 43, 0, 36, 0, 36, 0, 39, 0, 43, 0,
      32, 0, 32, 0, 32, 0, 39, 0, 34, 0, 34, 0, 41, 0, 34, 0,
      36, 0, 36, 0, 39, 0, 43, 0, 32, 0, 32, 0, 39, 0, 32, 0,
      34, 0, 34, 0, 38, 0, 41, 0, 31, 0, 34, 0, 36, 0, 0, 0,
    ],
  },

  // LEVEL 5: Toxic Swamp Sanctum — Exotic Phrygian serpentine stealth groove (G Phrygian)
  5: {
    id: 5,
    title: 'Venom Mist Ambush',
    bpm: 130,
    style: 'swamp',
    melodyA: [
      67, 0, 68, 0, 70, 0, 68, 67, 65, 0, 67, 0, 74, 0, 75, 74,
      70, 0, 68, 0, 67, 0, 65, 0, 67, 68, 70, 0, 68, 0, 67, 0,
      67, 0, 70, 74, 75, 0, 74, 70, 68, 0, 70, 0, 67, 0, 65, 0,
      68, 0, 67, 0, 65, 0, 63, 0, 65, 0, 68, 0, 67, 0, 0, 0,
    ],
    melodyB: [
      79, 0, 80, 79, 77, 0, 75, 0, 74, 0, 75, 74, 70, 0, 74, 0,
      75, 0, 74, 0, 70, 0, 68, 0, 67, 70, 74, 0, 79, 0, 0, 0,
      80, 0, 79, 0, 77, 0, 74, 0, 75, 0, 74, 0, 70, 0, 68, 0,
      67, 0, 68, 0, 70, 0, 74, 0, 75, 74, 70, 68, 67, 0, 0, 0,
    ],
    bass: [
      43, 0, 44, 0, 43, 0, 50, 0, 43, 0, 44, 0, 46, 0, 44, 0,
      41, 0, 41, 0, 48, 0, 41, 0, 44, 0, 44, 0, 46, 0, 44, 0,
      43, 0, 44, 0, 43, 0, 50, 0, 46, 0, 44, 0, 43, 0, 41, 0,
      39, 0, 41, 0, 44, 0, 41, 0, 44, 0, 43, 0, 43, 0, 0, 0,
    ],
  },

  // LEVEL 6: Domino Pagoda Row — Blistering fast ninja rooftop sprint (Am)
  6: {
    id: 6,
    title: 'Pagoda Rooftop Dash',
    bpm: 154,
    style: 'rooftop',
    melodyA: [
      69, 72, 76, 72, 69, 76, 79, 76, 81, 0, 79, 76, 72, 0, 76, 0,
      65, 69, 72, 69, 65, 72, 76, 72, 77, 0, 76, 72, 69, 0, 72, 0,
      67, 71, 74, 71, 67, 74, 79, 74, 79, 0, 76, 74, 71, 0, 74, 0,
      64, 68, 71, 76, 79, 76, 74, 71, 69, 0, 72, 0, 76, 0, 81, 0,
    ],
    melodyB: [
      81, 0, 84, 81, 79, 0, 76, 0, 79, 81, 84, 0, 88, 0, 84, 81,
      77, 0, 81, 77, 76, 0, 72, 0, 74, 76, 79, 0, 76, 0, 72, 0,
      79, 0, 83, 79, 76, 0, 74, 0, 76, 79, 83, 0, 86, 0, 83, 79,
      76, 0, 79, 76, 74, 0, 71, 0, 69, 72, 76, 79, 81, 0, 0, 0,
    ],
    bass: [
      45, 0, 45, 45, 52, 0, 45, 0, 45, 0, 48, 0, 52, 0, 48, 0,
      41, 0, 41, 41, 48, 0, 41, 0, 41, 0, 45, 0, 48, 0, 45, 0,
      43, 0, 43, 43, 50, 0, 43, 0, 43, 0, 47, 0, 50, 0, 47, 0,
      40, 0, 40, 40, 47, 0, 44, 0, 45, 0, 48, 0, 52, 0, 45, 0,
    ],
  },

  // LEVEL 7: Volcanic Rift Foundry — Heavy molten rock-metal & anvil clangs (E Phrygian Dominant)
  7: {
    id: 7,
    title: 'Volcanic Anvil Metal',
    bpm: 142,
    style: 'volcano',
    melodyA: [
      64, 0, 65, 68, 71, 0, 68, 65, 64, 0, 71, 0, 76, 0, 72, 71,
      68, 0, 65, 0, 64, 0, 68, 71, 72, 0, 71, 68, 65, 0, 64, 0,
      64, 65, 68, 71, 72, 0, 76, 0, 77, 0, 76, 72, 71, 0, 68, 0,
      65, 0, 68, 0, 71, 0, 72, 71, 68, 65, 64, 0, 71, 0, 64, 0,
    ],
    melodyB: [
      76, 0, 77, 80, 83, 0, 80, 77, 76, 0, 83, 0, 88, 0, 84, 83,
      80, 0, 77, 0, 76, 0, 72, 0, 71, 72, 76, 0, 77, 0, 76, 0,
      83, 0, 84, 0, 88, 0, 84, 83, 80, 0, 77, 0, 76, 0, 72, 0,
      71, 0, 76, 0, 77, 0, 80, 0, 83, 80, 77, 76, 76, 0, 0, 0,
    ],
    bass: [
      40, 40, 0, 40, 41, 0, 40, 0, 40, 40, 0, 40, 47, 0, 41, 0,
      40, 40, 0, 40, 41, 0, 44, 0, 40, 40, 0, 40, 41, 0, 38, 0,
      40, 40, 0, 40, 47, 0, 48, 0, 41, 41, 0, 41, 48, 0, 47, 0,
      38, 38, 0, 38, 41, 0, 44, 0, 40, 0, 41, 0, 40, 0, 0, 0,
    ],
  },

  // LEVEL 8: Rise of the Mutation — Ominous racing Boss Battle theme (C#m)
  8: {
    id: 8,
    title: 'Wrath of the Mutation',
    bpm: 146,
    style: 'mutation-boss',
    melodyA: [
      61, 0, 64, 68, 67, 0, 64, 61, 61, 0, 68, 73, 72, 0, 68, 64,
      69, 0, 68, 0, 64, 0, 61, 0, 63, 64, 68, 0, 71, 0, 68, 0,
      61, 64, 68, 73, 76, 0, 75, 73, 71, 0, 68, 64, 67, 0, 68, 0,
      69, 0, 71, 0, 73, 0, 71, 68, 67, 0, 64, 0, 61, 0, 68, 0,
    ],
    melodyB: [
      73, 0, 76, 80, 79, 0, 76, 73, 80, 0, 85, 0, 84, 0, 80, 76,
      81, 0, 80, 0, 76, 0, 73, 0, 75, 76, 80, 0, 83, 0, 80, 0,
      85, 0, 84, 80, 79, 0, 76, 73, 76, 0, 80, 0, 83, 0, 80, 0,
      81, 0, 80, 0, 76, 0, 75, 0, 73, 76, 80, 83, 85, 0, 0, 0,
    ],
    bass: [
      37, 0, 37, 37, 44, 0, 43, 0, 37, 0, 37, 37, 40, 0, 44, 0,
      33, 0, 33, 33, 40, 0, 33, 0, 35, 0, 35, 35, 42, 0, 39, 0,
      37, 0, 37, 37, 44, 0, 43, 0, 40, 0, 40, 40, 47, 0, 44, 0,
      33, 0, 35, 0, 37, 0, 40, 0, 44, 0, 43, 0, 37, 0, 0, 0,
    ],
  },

  // LEVEL 9: Dark Fortress Citadel — Ultimate Spinjitzu Master Final Showdown (Dm Epic)
  9: {
    id: 9,
    title: 'Citadel Final Showdown',
    bpm: 150,
    style: 'citadel-finale',
    melodyA: [
      74, 0, 74, 77, 81, 0, 79, 77, 74, 0, 81, 0, 86, 0, 84, 81,
      82, 0, 81, 79, 77, 0, 74, 0, 77, 79, 81, 0, 84, 0, 81, 0,
      74, 77, 81, 86, 89, 0, 86, 84, 81, 0, 84, 0, 81, 79, 77, 0,
      82, 0, 84, 0, 86, 0, 84, 81, 79, 0, 77, 76, 74, 0, 81, 0,
    ],
    melodyB: [
      86, 0, 0, 89, 91, 0, 89, 86, 84, 0, 86, 0, 81, 0, 86, 0,
      82, 0, 86, 0, 84, 0, 81, 0, 79, 0, 81, 84, 86, 0, 0, 0,
      89, 0, 91, 0, 93, 0, 91, 89, 86, 0, 89, 0, 86, 84, 81, 0,
      82, 0, 86, 0, 84, 0, 81, 0, 79, 81, 84, 86, 86, 0, 0, 0,
    ],
    bass: [
      38, 38, 0, 38, 45, 0, 38, 0, 38, 38, 0, 38, 41, 0, 45, 0,
      34, 34, 0, 34, 41, 0, 34, 0, 36, 36, 0, 36, 43, 0, 36, 0,
      38, 38, 0, 38, 45, 0, 48, 0, 34, 34, 0, 34, 41, 0, 46, 0,
      36, 36, 0, 36, 43, 0, 40, 0, 33, 33, 36, 36, 38, 0, 45, 0,
    ],
  },

  // LEVEL 10: Monastery Christmas Siege — Festive Sleigh-Bell Holiday Remix (C major)
  10: {
    id: 10,
    title: 'Spinjitzu Sleigh-Bell Siege',
    bpm: 134,
    style: 'christmas',
    melodyA: [
      76, 0, 76, 0, 76, 0, 0, 0, 76, 0, 76, 0, 76, 0, 0, 0,
      76, 0, 79, 0, 72, 0, 74, 0, 76, 0, 0, 0, 79, 0, 74, 0,
      77, 0, 77, 0, 77, 0, 77, 0, 77, 0, 76, 0, 76, 0, 76, 76,
      79, 0, 79, 0, 77, 0, 74, 0, 72, 0, 76, 0, 79, 0, 84, 0,
    ],
    melodyB: [
      84, 0, 83, 0, 81, 0, 79, 0, 76, 0, 79, 0, 84, 0, 0, 0,
      81, 0, 84, 0, 81, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0,
      77, 0, 81, 0, 79, 0, 76, 0, 74, 0, 77, 0, 76, 0, 72, 0,
      79, 0, 81, 0, 83, 0, 79, 0, 84, 0, 79, 0, 84, 0, 0, 0,
    ],
    bass: [
      48, 0, 0, 0, 55, 0, 0, 0, 48, 0, 0, 0, 55, 0, 52, 0,
      48, 0, 0, 0, 55, 0, 0, 0, 48, 0, 52, 0, 55, 0, 0, 0,
      41, 0, 0, 0, 48, 0, 0, 0, 48, 0, 0, 0, 52, 0, 0, 0,
      43, 0, 0, 0, 50, 0, 55, 0, 48, 0, 55, 0, 48, 0, 0, 0,
    ],
  },
};

export function getTrackForLevel(levelId: number): LevelTrack {
  return LEVEL_TRACKS[levelId] ?? LEVEL_TRACKS[1];
}

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timerId: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private barCycle = 0;
  private track: LevelTrack = LEVEL_TRACKS[1];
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

  setLevelTrack(levelId: number): void {
    const next = getTrackForLevel(levelId);
    if (this.track.id === next.id) return;
    this.track = next;
    this.stepIndex = 0;
    this.barCycle = 0;
    if (this.ctx && this.playing) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }
  }

  getCurrentTrackTitle(): string {
    return this.track.title;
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
    const stepDur = 60 / this.track.bpm / 4;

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

    const tr = this.track;
    const inBar = step % 16;
    const bassNote = tr.bass[step];
    const melA = tr.melodyA[step];
    const melB = tr.melodyB[step];
    const activeMel = this.barCycle === 0 ? melA : melB;

    // 1. Bass layer tailored to each realm
    if (bassNote > 0) {
      const cutoff =
        tr.style === 'volcano' || tr.style === 'mutation-boss' || tr.style === 'citadel-finale'
          ? 760
          : tr.style === 'arin-funk'
            ? 920
            : tr.style === 'swamp'
              ? 640
              : 420;
      const q = tr.style === 'swamp' || tr.style === 'arin-funk' ? 4.5 : 1.2;
      this.playRockBass(midiToFreq(bassNote), time, stepDur * 2.0, cutoff, q);
    }

    // 2. Signature Melodic Instruments per Level Style
    if (tr.style === 'christmas') {
      if (activeMel > 0) {
        this.playFestiveBell(midiToFreq(activeMel), time, stepDur * 2.9, 0.25);
        if (this.barCycle === 1) {
          this.playKotoPluck(midiToFreq(activeMel - 12), time, stepDur * 1.8, 0.16);
        }
      }
      if (inBar === 0 || inBar === 8) this.playTaikoDrum(time, 0.48, 128);
      if (inBar === 4 || inBar === 12) this.playSnareHit(time, 0.24);
      if (inBar % 2 === 0) this.playSleighBell(time, inBar % 4 === 0 ? 0.19 : 0.11);
      return;
    }

    if (tr.style === 'crystal') {
      if (melA > 0) this.playFestiveBell(midiToFreq(melA), time, stepDur * 3.4, 0.2);
      if (this.barCycle === 1 && melB > 0) {
        this.playFlutePad(midiToFreq(melB), time, stepDur * 3.2, 0.17);
      }
      if (inBar === 0 || inBar === 10) this.playTaikoDrum(time, 0.45, 95);
      if (inBar === 4 || inBar === 12) this.playWoodblock(time, 940, 0.15);
      return;
    }

    if (tr.style === 'earth-march') {
      if (activeMel > 0) this.playHeroicLead(midiToFreq(activeMel), time, stepDur * 2.8, 0.24, 1800);
      if (inBar === 0 || inBar === 2 || inBar === 8 || inBar === 10) {
        this.playTaikoDrum(time, inBar % 8 === 0 ? 0.72 : 0.5, 108);
      }
      if (inBar === 4 || inBar === 12) this.playSnareHit(time, 0.36);
      if (step === 0) this.playTempleAccent(time, 196);
      return;
    }

    if (tr.style === 'swamp') {
      if (melA > 0) this.playKotoPluck(midiToFreq(melA), time, stepDur * 1.8, 0.25);
      if (this.barCycle === 1 && melB > 0) {
        this.playFlutePad(midiToFreq(melB), time, stepDur * 2.2, 0.18);
      }
      if (inBar === 0 || inBar === 6 || inBar === 10) this.playTaikoDrum(time, 0.48, 122);
      if (inBar === 3 || inBar === 7 || inBar === 11 || inBar === 15) {
        this.playWoodblock(time, inBar % 2 === 1 ? 680 : 880, 0.16);
      }
      return;
    }

    if (tr.style === 'arin-funk') {
      if (melA > 0) this.playKotoPluck(midiToFreq(melA), time, stepDur * 1.6, 0.26);
      if (this.barCycle === 1 && melB > 0) {
        this.playHeroicLead(midiToFreq(melB), time, stepDur * 1.9, 0.2, 3400);
      }
      if (inBar === 0 || inBar === 6 || inBar === 10) this.playTaikoDrum(time, 0.56, 140);
      if (inBar === 4 || inBar === 12 || inBar === 14) this.playSnareHit(time, 0.3);
      if (inBar % 2 === 0) this.playHiHat(time, inBar % 4 === 2 ? 0.16 : 0.08);
      return;
    }

    if (tr.style === 'rooftop') {
      // Lightning-fast shamisen arpeggios + frantic chase drums!
      if (melA > 0) this.playKotoPluck(midiToFreq(melA), time, stepDur * 1.4, 0.28);
      if (this.barCycle === 1 && melB > 0) {
        this.playHeroicLead(midiToFreq(melB), time, stepDur * 2.0, 0.2, 3100);
      }
      if (inBar % 4 === 0 || inBar === 10) this.playTaikoDrum(time, 0.55, 138);
      if (inBar === 4 || inBar === 12 || inBar === 15) this.playSnareHit(time, 0.34);
      this.playHiHat(time, inBar % 2 === 0 ? 0.12 : 0.06);
      return;
    }

    if (tr.style === 'volcano') {
      if (activeMel > 0) this.playHeroicLead(midiToFreq(activeMel), time, stepDur * 2.2, 0.26, 2600);
      if (melA > 0) this.playKotoPluck(midiToFreq(melA - 12), time, stepDur * 1.5, 0.18);
      if (inBar === 0 || inBar === 2 || inBar === 8 || inBar === 10 || inBar === 14) {
        this.playTaikoDrum(time, 0.62, 118);
      }
      if (inBar === 4 || inBar === 12) {
        this.playSnareHit(time, 0.34);
        this.playAnvilClang(time);
      }
      return;
    }

    if (tr.style === 'mutation-boss' || tr.style === 'citadel-finale') {
      if (melA > 0) this.playKotoPluck(midiToFreq(melA), time, stepDur * 1.8, 0.24);
      if (activeMel > 0) {
        this.playHeroicLead(
          midiToFreq(activeMel),
          time,
          stepDur * 2.5,
          tr.style === 'citadel-finale' ? 0.24 : 0.21,
          3200
        );
      }
      if (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 10 || inBar === 14) {
        this.playTaikoDrum(time, inBar === 0 ? 0.68 : 0.48, 126);
      }
      if (inBar === 4 || inBar === 12) this.playSnareHit(time, 0.36);
      if (inBar % 2 === 0) this.playHiHat(time, 0.12);
      if (step === 0 || step === 32) this.playTempleAccent(time, tr.style === 'citadel-finale' ? 293.66 : 277.18);
      return;
    }

    // Default: Monastery Courtyard ('monastery')
    if (melA > 0) this.playKotoPluck(midiToFreq(melA), time, stepDur * 2.1, 0.28);
    if (this.barCycle === 1 && melB > 0) {
      this.playHeroicLead(midiToFreq(melB), time, stepDur * 2.6, 0.22, 2800);
    }
    if (inBar === 0 || inBar === 6 || inBar === 10 || (step >= 56 && inBar % 2 === 0)) {
      this.playTaikoDrum(time, inBar === 0 ? 0.62 : 0.42, 132);
    }
    if (inBar === 4 || inBar === 12) this.playSnareHit(time, 0.32);
    if (inBar % 2 === 0) this.playHiHat(time, inBar % 4 === 2 ? 0.14 : 0.08);
    if (step === 0) this.playTempleAccent(time, 293.66);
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

  private playHeroicLead(freq: number, time: number, dur: number, vol: number, cutoff: number): void {
    const ctx = this.ctx!;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    filter.Q.value = 1.6;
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

  private playFlutePad(freq: number, time: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playRockBass(freq: number, time: number, dur: number, cutoff: number, q: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + dur);
    filter.Q.value = q;
    gain.gain.setValueAtTime(0.36, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter).connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playTaikoDrum(time: number, vol: number, startHz: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.16);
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

  private playWoodblock(time: number, freq: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + 0.055);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    osc.connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + 0.065);
  }

  private playAnvilClang(time: number): void {
    const ctx = this.ctx!;
    [1318, 2110].forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.07, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
      osc.connect(gain).connect(this.masterGain!);
      osc.start(time);
      osc.stop(time + 0.24);
    });
  }

  private playTempleAccent(time: number, freq: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.98, time + 0.9);
    gain.gain.setValueAtTime(0.16, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.95);
    osc.connect(gain).connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + 0.98);
  }

  private playFestiveBell(freq: number, time: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    over.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    over.frequency.setValueAtTime(freq * 2.0, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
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
