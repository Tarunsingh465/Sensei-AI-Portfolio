export type JapaneseTuneId =
  | 'spirited-wind'
  | 'twilight-comet'
  | 'kyoto-lofi'
  | 'yukizakura-snow';

export type AmbientVolume = 'off' | 'low' | 'medium';

export interface JapaneseTuneInfo {
  id: JapaneseTuneId;
  title: string;
  subtitle: string;
  japanese: string;
  mood: string;
}

export const JAPANESE_TUNES: JapaneseTuneInfo[] = [
  {
    id: 'spirited-wind',
    title: 'Spirited Wind',
    subtitle: 'Ghibli Piano & Shakuhachi',
    japanese: '風の記憶',
    mood: 'Warm anime piano, breathy flute & temple chimes',
  },
  {
    id: 'twilight-comet',
    title: 'Twilight Comet',
    subtitle: 'Shinkai Piano & Music Box',
    japanese: '黄昏の星',
    mood: 'Shimmering sky piano arpeggios & celesta bells',
  },
  {
    id: 'kyoto-lofi',
    title: 'Kyoto Rain Lo-Fi',
    subtitle: 'Koto Plucks & Wind Chimes',
    japanese: '京都の小雨',
    mood: 'Relaxed pentatonic koto, mellow warmth & chimes',
  },
  {
    id: 'yukizakura-snow',
    title: 'Yukizakura Snowfall',
    subtitle: 'Winter Koto & Flute Pad',
    japanese: '雪桜の夜',
    mood: 'Serene winter Hirajoshi koto, music box & flute',
  },
];

const TUNE_STORAGE_KEY = 'tarun_jp_tune_v1';
const VOL_STORAGE_KEY = 'tarun_jp_vol_v1';

// Gentle ambient gain levels — 'low' is the calm, unobtrusive default (never harsh)
const VOLUME_GAIN: Record<AmbientVolume, number> = {
  off: 0,
  low: 0.12,
  medium: 0.24,
};

interface MelodyStep {
  piano?: number[];
  koto?: number;
  musicBox?: number;
  flute?: number;
  chime?: boolean;
  bass?: number;
  durBeats?: number;
}

interface TunePattern {
  bpm: number;
  steps: MelodyStep[];
}

// MIDI note -> frequency Hz helper
function midi(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// Four original, richly harmonized Japanese anime & traditional pentatonic compositions
const PATTERNS: Record<JapaneseTuneId, TunePattern> = {
  // 1. Ghibli-inspired warm F-Lydian / pentatonic piano + airy shakuhachi flute & soft chimes
  'spirited-wind': {
    bpm: 72,
    steps: [
      { piano: [65, 69, 72], bass: 53, flute: 77, chime: true, durBeats: 2 },
      { piano: [72, 76], koto: 79, durBeats: 1.5 },
      { piano: [74], musicBox: 81, durBeats: 1.5 },
      { piano: [64, 67, 72], bass: 52, flute: 76, durBeats: 2 },
      { piano: [72, 74], koto: 77, durBeats: 1.5 },
      { piano: [69], musicBox: 79, chime: true, durBeats: 1.5 },
      { piano: [62, 65, 69], bass: 50, flute: 74, durBeats: 2 },
      { piano: [69, 72], koto: 76, durBeats: 1.5 },
      { piano: [72], musicBox: 77, durBeats: 1.5 },
      { piano: [60, 67, 72], bass: 48, flute: 72, chime: true, durBeats: 2.5 },
      { piano: [67, 72], koto: 74, durBeats: 1.5 },
      { piano: [65, 69, 74], bass: 53, flute: 77, durBeats: 2 },
      { piano: [76], musicBox: 81, durBeats: 1.5 },
      { piano: [74], koto: 79, durBeats: 1.5 },
      { piano: [64, 69, 72], bass: 52, flute: 76, chime: true, durBeats: 2.5 },
      { piano: [69, 72], musicBox: 77, durBeats: 1.5 },
    ],
  },

  // 2. Makoto Shinkai-inspired luminous D-major / B-minor piano arpeggios & sparkling music-box
  'twilight-comet': {
    bpm: 78,
    steps: [
      { piano: [62, 66, 69], bass: 50, musicBox: 81, chime: true, durBeats: 1.5 },
      { piano: [73], musicBox: 85, durBeats: 1 },
      { piano: [74], koto: 78, durBeats: 1.5 },
      { piano: [64, 69, 73], bass: 45, musicBox: 81, flute: 76, durBeats: 1.5 },
      { piano: [71], musicBox: 83, durBeats: 1 },
      { piano: [69], koto: 76, durBeats: 1.5 },
      { piano: [59, 66, 71], bass: 47, musicBox: 78, chime: true, durBeats: 1.5 },
      { piano: [74], musicBox: 86, durBeats: 1 },
      { piano: [73], flute: 81, durBeats: 1.5 },
      { piano: [62, 67, 71], bass: 43, musicBox: 79, durBeats: 1.5 },
      { piano: [71], koto: 74, durBeats: 1 },
      { piano: [69], musicBox: 81, durBeats: 1.5 },
      { piano: [62, 66, 73], bass: 50, flute: 78, chime: true, durBeats: 2 },
      { piano: [74], musicBox: 86, durBeats: 1 },
      { piano: [76], koto: 81, durBeats: 1 },
      { piano: [69, 73], musicBox: 85, durBeats: 2 },
    ],
  },

  // 3. Relaxed Kyoto Rain Lo-Fi — Yo-scale koto plucks, warm soft chords & temple wind chimes
  'kyoto-lofi': {
    bpm: 66,
    steps: [
      { koto: 62, piano: [57, 62, 67], bass: 45, chime: true, durBeats: 1.5 },
      { koto: 64, durBeats: 1 },
      { koto: 69, musicBox: 76, durBeats: 1.5 },
      { koto: 71, flute: 74, durBeats: 2 },
      { koto: 69, piano: [55, 62, 64], bass: 43, durBeats: 1.5 },
      { koto: 67, musicBox: 74, chime: true, durBeats: 1.5 },
      { koto: 64, durBeats: 1 },
      { koto: 62, piano: [52, 59, 64], bass: 40, flute: 71, durBeats: 2 },
      { koto: 67, durBeats: 1 },
      { koto: 69, musicBox: 79, durBeats: 1.5 },
      { koto: 74, piano: [57, 64, 69], bass: 45, chime: true, durBeats: 2 },
      { koto: 71, durBeats: 1 },
      { koto: 69, flute: 76, durBeats: 1.5 },
      { koto: 64, musicBox: 74, durBeats: 1.5 },
    ],
  },

  // 4. Yukizakura Snowfall — Hirajoshi Japanese winter koto, crystalline music-box & airy shakuhachi
  'yukizakura-snow': {
    bpm: 62,
    steps: [
      { koto: 64, piano: [52, 59, 64], bass: 40, musicBox: 83, chime: true, durBeats: 2 },
      { koto: 66, musicBox: 84, durBeats: 1.5 },
      { koto: 67, flute: 79, durBeats: 2 },
      { koto: 71, musicBox: 83, durBeats: 1.5 },
      { koto: 72, piano: [48, 55, 60], bass: 48, flute: 76, chime: true, durBeats: 2 },
      { koto: 71, musicBox: 79, durBeats: 1.5 },
      { koto: 67, durBeats: 1.5 },
      { koto: 66, piano: [50, 57, 62], bass: 47, flute: 74, durBeats: 2 },
      { koto: 64, musicBox: 76, durBeats: 1.5 },
      { koto: 59, chime: true, durBeats: 1.5 },
      { koto: 64, piano: [52, 59, 66], bass: 40, musicBox: 79, durBeats: 2 },
      { koto: 67, flute: 76, durBeats: 2 },
    ],
  },
};

export function loadSavedTune(): JapaneseTuneId {
  if (typeof window === 'undefined') return 'spirited-wind';
  try {
    const saved = window.localStorage.getItem(TUNE_STORAGE_KEY);
    if (
      saved === 'spirited-wind' ||
      saved === 'twilight-comet' ||
      saved === 'kyoto-lofi' ||
      saved === 'yukizakura-snow'
    ) {
      return saved;
    }
  } catch {
    // ignore storage restrictions
  }
  return 'spirited-wind';
}

export function loadSavedAmbientVolume(): AmbientVolume {
  if (typeof window === 'undefined') return 'low';
  try {
    const saved = window.localStorage.getItem(VOL_STORAGE_KEY);
    if (saved === 'off' || saved === 'low' || saved === 'medium') {
      return saved;
    }
  } catch {
    // ignore storage restrictions
  }
  // Low volume by default — soothing and audible without ever being loud
  return 'low';
}

class JapaneseAmbientEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: DelayNode | null = null;
  private timerId: number | null = null;
  private stepIdx = 0;
  private tune: JapaneseTuneId = loadSavedTune();
  private volume: AmbientVolume = loadSavedAmbientVolume();
  private isPlaying = false;
  private waitingForGesture = false;
  private listeners = new Set<() => void>();
  private gestureBound = false;

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  public getState() {
    return {
      tune: this.tune,
      volume: this.volume,
      isPlaying: this.isPlaying && this.volume !== 'off',
      waitingForGesture: this.waitingForGesture && this.volume !== 'off',
    };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();

      const master = this.ctx.createGain();
      master.gain.value = VOLUME_GAIN[this.volume];

      // Warm lush Kyoto hall echo feedback bus
      const delay = this.ctx.createDelay(1.2);
      delay.delayTime.value = 0.34;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.34;
      const damp = this.ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 2400;

      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(master);

      master.connect(this.ctx.destination);
      this.masterGain = master;
      this.reverbSend = delay;
    }
    return this.ctx;
  }

  public bindAutoUnlock() {
    if (typeof window === 'undefined' || this.gestureBound) return;
    this.gestureBound = true;
    const unlock = () => {
      if (this.volume === 'off') return;
      void this.start();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('wheel', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  public async start() {
    if (this.volume === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        this.waitingForGesture = true;
        this.emit();
        return;
      }
    }

    if (ctx.state !== 'running') {
      this.waitingForGesture = true;
      this.emit();
      return;
    }

    this.waitingForGesture = false;
    if (this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(VOLUME_GAIN[this.volume], now, 0.25);
    }

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.scheduleNextStep();
    }
    this.emit();
  }

  public setVolume(next: AmbientVolume) {
    this.volume = next;
    try {
      window.localStorage.setItem(VOL_STORAGE_KEY, next);
    } catch {
      // ignore
    }

    if (next === 'off') {
      this.stopScheduler();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
      }
      this.isPlaying = false;
      this.waitingForGesture = false;
      this.emit();
      return;
    }

    void this.start();
  }

  public setTune(next: JapaneseTuneId) {
    if (this.tune === next && this.isPlaying) return;
    this.tune = next;
    this.stepIdx = 0;
    try {
      window.localStorage.setItem(TUNE_STORAGE_KEY, next);
    } catch {
      // ignore
    }

    if (this.volume === 'off') {
      // Selecting a tune explicitly gently turns low ambient audio back on
      this.volume = 'low';
      try {
        window.localStorage.setItem(VOL_STORAGE_KEY, 'low');
      } catch {
        // ignore
      }
    }

    this.stopScheduler();
    this.isPlaying = false;
    void this.start();
  }

  private stopScheduler() {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleNextStep() {
    if (!this.isPlaying || this.volume === 'off') return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') {
      this.waitingForGesture = true;
      this.isPlaying = false;
      this.emit();
      return;
    }

    const pattern = PATTERNS[this.tune];
    const step = pattern.steps[this.stepIdx % pattern.steps.length];
    this.stepIdx = (this.stepIdx + 1) % pattern.steps.length;

    const beatSec = 60 / pattern.bpm;
    const dur = (step.durBeats ?? 1.5) * beatSec;
    const t0 = ctx.currentTime + 0.03;

    if (step.piano) {
      step.piano.forEach((n, idx) => {
        this.playAnimePiano(ctx, midi(n), t0 + idx * 0.045, dur * 1.45, 0.24);
      });
    }
    if (typeof step.bass === 'number') {
      this.playAnimePiano(ctx, midi(step.bass), t0, dur * 1.8, 0.22);
    }
    if (typeof step.koto === 'number') {
      this.playKotoPluck(ctx, midi(step.koto), t0 + 0.02, dur * 1.35, 0.26);
    }
    if (typeof step.musicBox === 'number') {
      this.playMusicBoxBell(ctx, midi(step.musicBox), t0 + 0.07, dur * 1.3, 0.16);
    }
    if (typeof step.flute === 'number') {
      this.playShakuhachiFlute(ctx, midi(step.flute), t0 + 0.06, dur * 1.65, 0.14);
    }
    if (step.chime) {
      this.playTempleWindChime(ctx, t0 + 0.18, 0.11);
    }

    this.timerId = window.setTimeout(() => {
      this.scheduleNextStep();
    }, Math.max(240, Math.round(dur * 1000)));
  }

  private connectToBus(node: AudioNode, wetAmount = 0.45) {
    if (!this.ctx || !this.masterGain) return;
    node.connect(this.masterGain);
    if (this.reverbSend && wetAmount > 0) {
      const wet = this.ctx.createGain();
      wet.gain.value = wetAmount;
      node.connect(wet);
      wet.connect(this.reverbSend);
    }
  }

  /** Warm soft felt anime piano tone (fundamental + gentle 2nd harmonic + low-pass mellow filter) */
  private playAnimePiano(
    ctx: AudioContext,
    freq: number,
    start: number,
    duration: number,
    amp: number
  ) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, start);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2800, freq * 5.2), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.6), start + duration);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.22;

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(amp * 0.35, start + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    this.connectToBus(gain, 0.48);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + duration + 0.06);
    osc2.stop(start + duration + 0.06);
  }

  /** Crisp traditional Japanese koto pluck with subtle pitch bend settle */
  private playKotoPluck(
    ctx: AudioContext,
    freq: number,
    start: number,
    duration: number,
    amp: number
  ) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    // Subtle Japanese silk-string initial micro-pitch pluck
    osc.frequency.setValueAtTime(freq * 1.012, start);
    osc.frequency.exponentialRampToValueAtTime(freq, start + 0.045);

    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(Math.min(4200, freq * 6.5), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.25), start + duration * 0.72);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + 0.009);
    gain.gain.exponentialRampToValueAtTime(amp * 0.24, start + duration * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(gain);
    this.connectToBus(gain, 0.55);

    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /** Crystalline anime music-box celesta shimmer */
  private playMusicBoxBell(
    ctx: AudioContext,
    freq: number,
    start: number,
    duration: number,
    amp: number
  ) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 3.0, start);
    overGain.gain.value = 0.12;

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    this.connectToBus(gain, 0.65);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + duration + 0.05);
    overtone.stop(start + duration + 0.05);
  }

  /** Airy breathy shakuhachi bamboo flute pad with gentle vibrato */
  private playShakuhachiFlute(
    ctx: AudioContext,
    freq: number,
    start: number,
    duration: number,
    amp: number
  ) {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.992, start);
    osc.frequency.linearRampToValueAtTime(freq, start + 0.24);

    // Subtle organic breath vibrato
    lfo.type = 'sine';
    lfo.frequency.value = 4.6;
    lfoGain.gain.value = freq * 0.006;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'bandpass';
    filter.frequency.value = freq * 1.15;
    filter.Q.value = 1.2;

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + Math.min(0.42, duration * 0.32));
    gain.gain.setValueAtTime(amp * 0.88, start + duration * 0.68);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(gain);
    this.connectToBus(gain, 0.72);

    osc.start(start);
    lfo.start(start);
    osc.stop(start + duration + 0.06);
    lfo.stop(start + duration + 0.06);
  }

  /** Delicate Japanese temple furin glass/bronze wind chime sparkle */
  private playTempleWindChime(ctx: AudioContext, start: number, amp: number) {
    const notes = [1760, 2349.32, 2637.02];
    notes.forEach((f, idx) => {
      const t = start + idx * 0.095;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp * (idx === 0 ? 0.75 : 0.5), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      osc.connect(g);
      this.connectToBus(g, 0.75);
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }
}

export const japaneseAmbientAudio = new JapaneseAmbientEngine();
