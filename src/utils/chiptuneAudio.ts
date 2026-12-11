export type SoundLevel = 'mute' | 'low' | 'medium' | 'high';

const STORAGE_KEY = 'sensei_ai_sound_level';

const GAIN_MAP: Record<SoundLevel, number> = {
  mute: 0,
  low: 0.055,
  medium: 0.14,
  high: 0.28,
};

let audioCtx: AudioContext | null = null;
let lastHoverPlayedAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function loadSavedSoundLevel(): SoundLevel {
  if (typeof window === 'undefined') return 'medium';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'mute' || saved === 'low' || saved === 'medium' || saved === 'high') {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return 'medium';
}

export function saveSoundLevel(level: SoundLevel): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, level);
  } catch {
    // Ignore storage errors
  }
}

export function unlockAudioOnGesture(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {
      // Browser may still require direct interaction
    });
  }
}

interface NoteSpec {
  freq: number;
  startOffset: number;
  duration: number;
  wave?: OscillatorType;
}

function playSequence(notes: NoteSpec[], level: SoundLevel): void {
  const peakGain = GAIN_MAP[level];
  if (peakGain <= 0) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const schedule = () => {
    const now = ctx.currentTime + 0.008;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.wave ?? 'square';
      osc.frequency.setValueAtTime(note.freq, now + note.startOffset);

      const t0 = now + note.startOffset;
      const t1 = t0 + note.duration;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t1 + 0.01);
    }
  };

  if (ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(schedule)
      .catch(() => {
        // Silently skip if browser blocks hover audio prior to first click
      });
  } else {
    schedule();
  }
}

/** Cute 2-note 8-bit upward chirp when hovering over Sensei-AI (cooldown-throttled). */
export function playHoverChirp(level: SoundLevel): void {
  if (level === 'mute') return;
  const now = performance.now();
  if (now - lastHoverPlayedAt < 650) return;
  lastHoverPlayedAt = now;

  playSequence(
    [
      { freq: 659.25, startOffset: 0, duration: 0.065, wave: 'square' },
      { freq: 880.0, startOffset: 0.06, duration: 0.09, wave: 'square' },
    ],
    level
  );
}

/** Cheerful 4-note 8-bit happy jingle when clicking Sensei-AI. */
export function playHappyClick(level: SoundLevel): void {
  playSequence(
    [
      { freq: 523.25, startOffset: 0, duration: 0.065, wave: 'square' },
      { freq: 659.25, startOffset: 0.06, duration: 0.065, wave: 'square' },
      { freq: 783.99, startOffset: 0.12, duration: 0.075, wave: 'square' },
      { freq: 1046.5, startOffset: 0.19, duration: 0.13, wave: 'triangle' },
    ],
    level
  );
}

/** Friendly subtle 2-note 8-bit confirmation blip when Sensei-AI finishes replying. */
export function playReplyPop(level: SoundLevel): void {
  playSequence(
    [
      { freq: 783.99, startOffset: 0, duration: 0.055, wave: 'triangle' },
      { freq: 987.77, startOffset: 0.055, duration: 0.085, wave: 'triangle' },
    ],
    level
  );
}

/** Single crisp preview ping when adjusting volume (Low / Med / High). */
export function playVolumePreview(level: SoundLevel): void {
  playSequence(
    [{ freq: 783.99, startOffset: 0, duration: 0.08, wave: 'square' }],
    level
  );
}

/** Playful rising 8-bit whoosh when Sensei-AI throws the pixelated envelope. */
export function playEnvelopeThrow(level: SoundLevel): void {
  playSequence(
    [
      { freq: 392.0, startOffset: 0, duration: 0.06, wave: 'square' },
      { freq: 523.25, startOffset: 0.055, duration: 0.065, wave: 'square' },
      { freq: 659.25, startOffset: 0.115, duration: 0.07, wave: 'square' },
      { freq: 880.0, startOffset: 0.18, duration: 0.09, wave: 'triangle' },
      { freq: 1174.66, startOffset: 0.26, duration: 0.12, wave: 'triangle' },
    ],
    level
  );
}

/** Sparkling 8-bit fanfare chord when the sakura envelope pops open into the homepage. */
export function playEnvelopeOpen(level: SoundLevel): void {
  playSequence(
    [
      { freq: 587.33, startOffset: 0, duration: 0.07, wave: 'triangle' },
      { freq: 783.99, startOffset: 0.06, duration: 0.07, wave: 'triangle' },
      { freq: 987.77, startOffset: 0.12, duration: 0.08, wave: 'square' },
      { freq: 1318.51, startOffset: 0.19, duration: 0.16, wave: 'triangle' },
    ],
    level
  );
}

let dragProtestInterval: number | null = null;
let dragProtestStep = 0;

/**
 * Play one expressive, cute-annoying protesting robot chirp phrase (R2/tamagotchi-style).
 */
function playRobotProtestPhrase(level: SoundLevel, step: number): void {
  const peakGain = GAIN_MAP[level];
  if (peakGain <= 0) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const fire = () => {
    try {
      const now = ctx.currentTime + 0.005;
      const variant = step % 4;

      if (variant === 0) {
        // Rapid squeaky panic warble: "wee-oop-beep!"
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(720, now);
        osc.frequency.exponentialRampToValueAtTime(1240, now + 0.065);
        osc.frequency.exponentialRampToValueAtTime(610, now + 0.13);
        osc.frequency.exponentialRampToValueAtTime(1080, now + 0.21);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peakGain * 0.72, now + 0.014);
        gain.gain.setValueAtTime(peakGain * 0.65, now + 0.17);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (variant === 1) {
        // Indignant protesting double-chirp: "hey! put-me-down!"
        const notes = [
          { f0: 940, f1: 1360, t: 0, d: 0.075 },
          { f0: 880, f1: 590, t: 0.095, d: 0.095 },
        ];
        for (const n of notes) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(n.f0, now + n.t);
          osc.frequency.exponentialRampToValueAtTime(n.f1, now + n.t + n.d);
          gain.gain.setValueAtTime(0.0001, now + n.t);
          gain.gain.exponentialRampToValueAtTime(peakGain * 0.68, now + n.t + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + n.t);
          osc.stop(now + n.t + n.d + 0.01);
        }
      } else if (variant === 2) {
        // Annoyed servo whirr + tiny high squeak: "bzz-weeep!"
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.18);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(28, now);
        lfoGain.gain.setValueAtTime(95, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1450, now);
        filter.Q.value = 2.0;

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peakGain * 0.78, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.22);
        lfo.stop(now + 0.22);
      } else {
        // Ticklish wobbling robo-protest: "bwee-bwoo-bwee!"
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(860, now);
        osc.frequency.exponentialRampToValueAtTime(1260, now + 0.06);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(1340, now + 0.19);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peakGain * 0.85, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    } catch {
      // Ignore audio scheduling errors
    }
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(fire).catch(() => {});
  } else {
    fire();
  }
}

/**
 * Starts a rhythmic cute-annoying protesting robot sound loop while dragging Sensei-AI.
 */
export function startRobotDragProtest(getLevel: () => SoundLevel): void {
  stopRobotDragProtest();
  dragProtestStep = 0;
  playRobotProtestPhrase(getLevel(), dragProtestStep++);
  dragProtestInterval = window.setInterval(() => {
    playRobotProtestPhrase(getLevel(), dragProtestStep++);
  }, 390);
}

/**
 * Immediately stops the protesting robot drag sound loop.
 */
export function stopRobotDragProtest(): void {
  if (dragProtestInterval !== null) {
    window.clearInterval(dragProtestInterval);
    dragProtestInterval = null;
  }
}

/**
 * Expressive robotic sigh of relief ("hhhaaah-phewww~") when Sensei-AI is safely released.
 */
export function playRobotSighRelief(level: SoundLevel): void {
  stopRobotDragProtest();
  const peakGain = GAIN_MAP[level];
  if (peakGain <= 0) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const fireSigh = () => {
    try {
      const now = ctx.currentTime + 0.01;

      // 1) Soft filtered breathy robo-exhale ("hhhaaaahhh...")
      const sampleRate = ctx.sampleRate;
      const exhaleDur = 0.62;
      const noiseLen = Math.floor(sampleRate * exhaleDur);
      const buffer = ctx.createBuffer(1, noiseLen, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;

      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.setValueAtTime(1900, now);
      breathFilter.frequency.exponentialRampToValueAtTime(440, now + exhaleDur);
      breathFilter.Q.value = 2.6;

      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.0001, now);
      breathGain.gain.linearRampToValueAtTime(peakGain * 0.72, now + 0.09);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, now + exhaleDur);

      noiseSrc.connect(breathFilter);
      breathFilter.connect(breathGain);
      breathGain.connect(ctx.destination);
      noiseSrc.start(now);
      noiseSrc.stop(now + exhaleDur + 0.02);

      // 2) Warm descending robo-vocal relief glide ("pheewww~")
      const voiceOsc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      voiceOsc.type = 'triangle';
      voiceOsc.frequency.setValueAtTime(560, now + 0.02);
      voiceOsc.frequency.exponentialRampToValueAtTime(340, now + 0.24);
      voiceOsc.frequency.exponentialRampToValueAtTime(220, now + 0.54);

      voiceGain.gain.setValueAtTime(0.0001, now + 0.02);
      voiceGain.gain.linearRampToValueAtTime(peakGain * 0.78, now + 0.1);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

      voiceOsc.connect(voiceGain);
      voiceGain.connect(ctx.destination);
      voiceOsc.start(now + 0.02);
      voiceOsc.stop(now + 0.58);

      // 3) Subtle settled happy micro-chirp at the end of the sigh
      const settle1 = ctx.createOscillator();
      const settleGain = ctx.createGain();
      settle1.type = 'sine';
      settle1.frequency.setValueAtTime(392, now + 0.55);
      settle1.frequency.setValueAtTime(523.25, now + 0.61);
      settleGain.gain.setValueAtTime(0.0001, now + 0.55);
      settleGain.gain.linearRampToValueAtTime(peakGain * 0.42, now + 0.57);
      settleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.71);
      settle1.connect(settleGain);
      settleGain.connect(ctx.destination);
      settle1.start(now + 0.55);
      settle1.stop(now + 0.72);
    } catch {
      // Ignore audio scheduling errors
    }
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(fireSigh).catch(() => {});
  } else {
    fireSigh();
  }
}

/** Cute surprised 8-bit wiggle chirp when picking up & dragging Sensei-AI. */
export function playDragWiggle(level: SoundLevel): void {
  playRobotProtestPhrase(level, 0);
}

/** Bouncy 8-bit landing plop when dropping Sensei-AI onto a new spot. */
export function playDropLand(level: SoundLevel): void {
  playRobotSighRelief(level);
}

/** Rapid fluttering 8-bit ninja-star disc spin SFX as the envelope rockets toward the screen. */
export function playShurikenSpin(level: SoundLevel): void {
  playSequence(
    [
      { freq: 520, startOffset: 0.0, duration: 0.045, wave: 'triangle' },
      { freq: 680, startOffset: 0.055, duration: 0.045, wave: 'triangle' },
      { freq: 860, startOffset: 0.11, duration: 0.045, wave: 'square' },
      { freq: 720, startOffset: 0.165, duration: 0.045, wave: 'triangle' },
      { freq: 980, startOffset: 0.22, duration: 0.045, wave: 'square' },
      { freq: 1180, startOffset: 0.275, duration: 0.055, wave: 'square' },
      { freq: 1420, startOffset: 0.34, duration: 0.075, wave: 'triangle' },
    ],
    level
  );
}

/** Crisp 8-bit pixel smoke-bomb blast + sparkling sakura chord on screen impact. */
export function playPixelBlast(level: SoundLevel): void {
  const peakGain = GAIN_MAP[level];
  if (peakGain <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const triggerBlast = () => {
    try {
      const now = ctx.currentTime + 0.005;

      // 1) Low 8-bit impact thump
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sawtooth';
      subOsc.frequency.setValueAtTime(190, now);
      subOsc.frequency.exponentialRampToValueAtTime(42, now + 0.26);
      subGain.gain.setValueAtTime(peakGain * 1.15, now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.3);

      // 2) Short filtered white-noise smoke poof
      const sampleRate = ctx.sampleRate;
      const noiseLen = Math.floor(sampleRate * 0.34);
      const buffer = ctx.createBuffer(1, noiseLen, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        // Stepped retro noise quantization
        data[i] = i % 3 === 0 ? Math.random() * 2 - 1 : data[i - 1] ?? 0;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.34);
      filter.Q.value = 1.2;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(peakGain * 0.95, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      noiseSrc.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noiseSrc.start(now);
      noiseSrc.stop(now + 0.35);
    } catch {
      // Gracefully ignore audio scheduling errors
    }

    // 3) Celebratory Sakura reveal chime right as smoke blooms
    playEnvelopeOpen(level);
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(triggerBlast).catch(() => {});
  } else {
    triggerBlast();
  }
}

