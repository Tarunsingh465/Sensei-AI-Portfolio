/**
 * Real copyright-free Japanese ambient soundscape engine.
 * Plays locally bundled CC0 / Public Domain / Creative Commons acoustic recordings
 * with smooth equal-power crossfades, continuous 0-100% volume control (default 22%),
 * and automatic browser autoplay gesture unlock.
 */

export type JapaneseTuneId = 'breeze' | 'furin' | 'rain' | 'water';

export interface JapaneseTuneMeta {
  id: JapaneseTuneId;
  title: string;
  japanese: string;
  subtitle: string;
  src: string;
}

export const JAPANESE_TUNES: JapaneseTuneMeta[] = [
  {
    id: 'breeze',
    title: 'Sakura Breeze',
    japanese: '桜の山風',
    subtitle: 'Gentle mountain breeze rustling through trees',
    src: '/audio/sakura-breeze.mp3',
  },
  {
    id: 'furin',
    title: 'Furin & Night Breeze',
    japanese: '風鈴と夜風',
    subtitle: 'Crisp glass wind chimes in quiet evening air',
    src: '/audio/furin-breeze.mp3',
  },
  {
    id: 'rain',
    title: 'Kyoto Rain',
    japanese: '京都の雨',
    subtitle: 'Soft steady rainfall on temple eaves & leaves',
    src: '/audio/kyoto-rain.mp3',
  },
  {
    id: 'water',
    title: 'Zen Garden Spring',
    japanese: '京都のせせらぎ',
    subtitle: 'Calm flowing water from a Kyoto temple spring',
    src: '/audio/calm-water.mp3',
  },
];

const LS_TUNE_KEY = 'tarun-ambient-tune-v3';
const LS_VOL_KEY = 'tarun-ambient-volume-v3';
const LS_MUTED_KEY = 'tarun-ambient-muted-v2';
const DEFAULT_VOLUME = 0.18; // Gentle low ambient default on the continuous sound bar

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function loadSavedTune(): JapaneseTuneId {
  if (typeof window === 'undefined') return 'breeze';
  try {
    const raw = window.localStorage.getItem(LS_TUNE_KEY);
    if (raw === 'breeze' || raw === 'furin' || raw === 'rain' || raw === 'water') {
      return raw;
    }
  } catch {
    // ignore storage failures
  }
  return 'breeze';
}

function loadSavedVolume(): number {
  if (typeof window === 'undefined') return DEFAULT_VOLUME;
  try {
    const raw = window.localStorage.getItem(LS_VOL_KEY);
    if (raw !== null) {
      const parsed = Number.parseFloat(raw);
      if (Number.isFinite(parsed)) return clamp01(parsed);
    }
  } catch {
    // ignore
  }
  return DEFAULT_VOLUME;
}

function loadSavedMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LS_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

type Listener = () => void;

class JapaneseAmbientPlayer {
  private tune: JapaneseTuneId = loadSavedTune();
  private volume: number = loadSavedVolume();
  private lastNonZeroVolume: number =
    this.volume > 0.02 ? this.volume : DEFAULT_VOLUME;
  private muted: boolean = loadSavedMuted();
  private isPlaying = false;
  private waitingForGesture = false;

  private activeAudio: HTMLAudioElement | null = null;
  private fadingOutAudio: HTMLAudioElement | null = null;
  private fadeRaf: number | null = null;
  private listeners = new Set<Listener>();
  private unlockBound = false;

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getState() {
    const effectiveVolume = this.muted ? 0 : this.volume;
    return {
      tune: this.tune,
      volume: this.volume,
      effectiveVolume,
      volumePercent: Math.round(effectiveVolume * 100),
      muted: this.muted || this.volume <= 0.001,
      isPlaying: this.isPlaying,
      waitingForGesture: this.waitingForGesture,
    };
  }

  private getEffectiveGain(): number {
    if (this.muted || this.volume <= 0.001) return 0;
    // Perceptual curve so low slider positions (15%-30%) feel genuinely gentle and smooth
    return clamp01(Math.pow(this.volume, 1.35));
  }

  private findTuneMeta(id: JapaneseTuneId): JapaneseTuneMeta {
    return JAPANESE_TUNES.find((t) => t.id === id) ?? JAPANESE_TUNES[0];
  }

  private createAudioElement(src: string): HTMLAudioElement {
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    return audio;
  }

  private cancelFade() {
    if (this.fadeRaf !== null) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
    if (this.fadingOutAudio) {
      this.fadingOutAudio.pause();
      this.fadingOutAudio.src = '';
      this.fadingOutAudio = null;
    }
  }

  private runCrossfade(
    incoming: HTMLAudioElement,
    outgoing: HTMLAudioElement | null,
    durationMs = 520
  ) {
    this.cancelFade();
    this.fadingOutAudio = outgoing;
    const outStartVol = outgoing ? outgoing.volume : 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = clamp01((now - startTime) / durationMs);
      const ease = t * t * (3 - 2 * t);
      const targetGain = this.getEffectiveGain();

      incoming.volume = clamp01(targetGain * ease);
      if (outgoing) {
        outgoing.volume = clamp01(outStartVol * (1 - ease));
      }

      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        incoming.volume = this.getEffectiveGain();
        if (outgoing) {
          outgoing.pause();
          outgoing.src = '';
        }
        if (this.fadingOutAudio === outgoing) {
          this.fadingOutAudio = null;
        }
      }
    };

    this.fadeRaf = requestAnimationFrame(step);
  }

  bindAutoUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const unlock = () => {
      if (this.muted || this.volume <= 0.001) return;
      if (!this.isPlaying || this.waitingForGesture) {
        void this.start();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('wheel', unlock, { passive: true, once: true });
  }

  async start(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (this.muted || this.volume <= 0.001) return;

    const meta = this.findTuneMeta(this.tune);
    if (!this.activeAudio) {
      this.activeAudio = this.createAudioElement(meta.src);
    }

    try {
      await this.activeAudio.play();
      this.isPlaying = true;
      this.waitingForGesture = false;
      this.runCrossfade(this.activeAudio, null, 600);
    } catch {
      // Browser autoplay policy waiting for first user gesture
      this.waitingForGesture = true;
      this.isPlaying = false;
    }
    this.emit();
  }

  stop() {
    this.cancelFade();
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.volume = 0;
    }
    this.isPlaying = false;
    this.emit();
  }

  setVolume(nextVolume: number) {
    const clamped = clamp01(nextVolume);
    this.volume = clamped;
    if (clamped > 0.01) {
      this.lastNonZeroVolume = clamped;
      this.muted = false;
    } else {
      this.muted = true;
    }

    try {
      window.localStorage.setItem(LS_VOL_KEY, clamped.toFixed(3));
      window.localStorage.setItem(LS_MUTED_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore
    }

    if (this.muted) {
      this.stop();
      return;
    }

    if (this.activeAudio && this.isPlaying) {
      this.activeAudio.volume = this.getEffectiveGain();
      this.emit();
    } else {
      void this.start();
    }
  }

  toggleMute() {
    if (this.muted || this.volume <= 0.001) {
      const restore = this.lastNonZeroVolume > 0.02 ? this.lastNonZeroVolume : DEFAULT_VOLUME;
      this.setVolume(restore);
    } else {
      this.muted = true;
      try {
        window.localStorage.setItem(LS_MUTED_KEY, '1');
      } catch {
        // ignore
      }
      this.stop();
    }
  }

  setTune(nextTune: JapaneseTuneId) {
    const tuneChanged = this.tune !== nextTune;
    this.tune = nextTune;

    try {
      window.localStorage.setItem(LS_TUNE_KEY, nextTune);
    } catch {
      // ignore
    }

    // Selecting a track while muted automatically restores gentle low volume
    if (this.muted || this.volume <= 0.001) {
      this.muted = false;
      this.volume = this.lastNonZeroVolume > 0.02 ? this.lastNonZeroVolume : DEFAULT_VOLUME;
      try {
        window.localStorage.setItem(LS_VOL_KEY, this.volume.toFixed(3));
        window.localStorage.setItem(LS_MUTED_KEY, '0');
      } catch {
        // ignore
      }
    }

    if (!tuneChanged && this.isPlaying && this.activeAudio) {
      this.activeAudio.volume = this.getEffectiveGain();
      this.emit();
      return;
    }

    const meta = this.findTuneMeta(nextTune);
    const outgoing = this.activeAudio;
    const incoming = this.createAudioElement(meta.src);
    this.activeAudio = incoming;

    incoming
      .play()
      .then(() => {
        this.isPlaying = true;
        this.waitingForGesture = false;
        this.runCrossfade(incoming, outgoing, 520);
        this.emit();
      })
      .catch(() => {
        if (outgoing) {
          outgoing.pause();
          outgoing.src = '';
        }
        this.waitingForGesture = true;
        this.isPlaying = false;
        this.emit();
      });
  }
}

export const japaneseAmbientAudio = new JapaneseAmbientPlayer();
