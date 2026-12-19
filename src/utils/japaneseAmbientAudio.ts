/**
 * Real copyright-free Japanese ambient soundscape engine.
 * Plays locally bundled CC0 / Public Domain acoustic recordings in a continuous,
 * uninterrupted loop on a gentle low default volume (18%) until explicitly muted.
 *
 * Key guarantees:
 * - Idempotent start(): calling start() during scroll/key/touch events NEVER restarts,
 *   pauses, or dips volume once playback is active.
 * - Automatic browser autoplay gesture unlock without resetting playback position.
 * - Smooth equal-power crossfades when switching tracks.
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

const LS_TUNE_KEY = 'tarun-ambient-tune-v4';
const LS_VOL_KEY = 'tarun-ambient-volume-v6';
const LS_MUTED_KEY = 'tarun-ambient-muted-v4';
const DEFAULT_VOLUME = 0.18; // Gentle 18% low ambient default across all pages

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
  private userAdjustedInSession = false;

  private activeAudio: HTMLAudioElement | null = null;
  private fadingOutAudio: HTMLAudioElement | null = null;
  private fadeRaf: number | null = null;
  private startPromise: Promise<void> | null = null;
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
    // Smooth perceptual curve so default 18% sits right in a calm, audible low register
    return clamp01(Math.pow(this.volume, 1.15));
  }

  private findTuneMeta(id: JapaneseTuneId): JapaneseTuneMeta {
    return JAPANESE_TUNES.find((t) => t.id === id) ?? JAPANESE_TUNES[0];
  }

  private createAudioElement(src: string): HTMLAudioElement {
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;

    // Seamless loop safeguard in case a browser fires 'ended' near track boundary
    audio.addEventListener('ended', () => {
      if (this.activeAudio === audio && !this.muted && this.volume > 0.001) {
        audio.currentTime = 0;
        void audio.play().catch(() => {
          // ignore
        });
      }
    });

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
    const inStartVol = incoming.volume;
    const outStartVol = outgoing ? outgoing.volume : 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = clamp01((now - startTime) / durationMs);
      const ease = t * t * (3 - 2 * t);
      const targetGain = this.getEffectiveGain();

      incoming.volume = clamp01(inStartVol + (targetGain - inStartVol) * ease);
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
      // Strict O(1) no-op once already running so gestures NEVER interrupt playback
      if (this.isPlaying && this.activeAudio && !this.activeAudio.paused) return;
      void this.start();
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('wheel', unlock, { passive: true });

    // Protect continuous loop when returning to tab (never restarts from 0)
    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible' &&
        !this.muted &&
        this.volume > 0.001 &&
        this.isPlaying &&
        this.activeAudio &&
        this.activeAudio.paused
      ) {
        void this.activeAudio.play().catch(() => {
          // wait for next gesture
        });
      }
    });
  }

  /**
   * Idempotent start: ensures the ambient loop is playing without EVER restarting
   * or fading down an already-playing loop during intermittent scrolls or key presses.
   */
  async start(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (this.muted || this.volume <= 0.001) return;

    // Already actively playing? Do NOT touch volume, fade, or playback position!
    if (this.activeAudio && !this.activeAudio.paused && this.isPlaying) {
      this.activeAudio.loop = true;
      return;
    }

    // Coalesce concurrent start attempts (e.g., rapid scroll or key ticks)
    if (this.startPromise) {
      return this.startPromise;
    }

    this.startPromise = (async () => {
      const meta = this.findTuneMeta(this.tune);
      if (!this.activeAudio) {
        this.activeAudio = this.createAudioElement(meta.src);
      }
      this.activeAudio.loop = true;

      try {
        await this.activeAudio.play();
        this.isPlaying = true;
        this.waitingForGesture = false;
        const targetGain = this.getEffectiveGain();
        // Smooth fade-in only when starting from silence; never dip if already audible
        if (this.activeAudio.volume < targetGain * 0.85) {
          this.runCrossfade(this.activeAudio, null, 650);
        } else {
          this.activeAudio.volume = targetGain;
        }
      } catch {
        // Browser autoplay policy waiting for first user gesture
        this.waitingForGesture = true;
        this.isPlaying = false;
      }
      this.emit();
    })();

    try {
      await this.startPromise;
    } finally {
      this.startPromise = null;
    }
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

  /**
   * Ensures ambient music enters the main website at the 18% default volume right after
   * the Welcome Broadcast finishes, unless the visitor already adjusted or muted audio
   * during the current session. Never restarts playback position if already looping.
   */
  ensureDefaultOnPortfolioEnter(defaultVol = DEFAULT_VOLUME) {
    if (typeof window === 'undefined') return;
    if (this.userAdjustedInSession) {
      if (!this.muted && !this.isPlaying) {
        void this.start();
      }
      return;
    }

    const target = clamp01(defaultVol);
    this.volume = target;
    this.lastNonZeroVolume = target;
    this.muted = false;

    try {
      window.localStorage.setItem(LS_VOL_KEY, target.toFixed(3));
      window.localStorage.setItem(LS_MUTED_KEY, '0');
    } catch {
      // ignore
    }

    if (this.activeAudio && this.isPlaying && !this.activeAudio.paused) {
      this.activeAudio.volume = this.getEffectiveGain();
      this.emit();
    } else {
      this.emit();
      void this.start();
    }
  }

  setVolume(nextVolume: number) {
    this.userAdjustedInSession = true;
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

    if (this.activeAudio && this.isPlaying && !this.activeAudio.paused) {
      this.cancelFade();
      this.activeAudio.volume = this.getEffectiveGain();
      this.emit();
    } else {
      void this.start();
    }
  }

  toggleMute() {
    this.userAdjustedInSession = true;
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

    if (!tuneChanged && this.isPlaying && this.activeAudio && !this.activeAudio.paused) {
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
        this.runCrossfade(incoming, outgoing, 560);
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
