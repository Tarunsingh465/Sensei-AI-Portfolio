import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import kyotoTorii1080p from '../assets/images/kyoto_torii_1080p.webp';
import kyotoTorii2k from '../assets/images/kyoto_torii_2k.webp';
import kyotoTorii4k from '../assets/images/kyoto_torii_4k.webp';
import {
  resolveDisplayQualityProfile,
  type DisplayQualityTier,
} from '../utils/displayQuality';
import {
  loadSavedSoundLevel,
  playEnvelopeOpen,
  unlockAudioOnGesture,
} from '../utils/chiptuneAudio';
import { japaneseAmbientAudio } from '../utils/japaneseAmbientAudio';
import { triggerNeuronWave } from '../utils/neuronWave';
import { AmbientMusicControl } from './AmbientMusicControl';
import { PixelBitmapText } from './PixelBitmapText';

interface ToriiGateIntro3DProps {
  motionOn: boolean;
  /** Only controls adding snowfall blended with falling sakura petals; all other intro visuals stay identical */
  isDark: boolean;
  onComplete: () => void;
}

type PortalPhase = 'walking' | 'entering' | 'welcome' | 'fadeout';

interface NaturalSakuraPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  swayAmp: number;
  swayFreq: number;
  depth: number;
  toneIndex: number;
  alpha: number;
  flipPhase: number;
  flipSpeed: number;
  isSnow: boolean;
  twinklePhase: number;
}

interface SkyBird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  flapPhase: number;
  flapSpeed: number;
  glideOffset: number;
}

interface SunDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  alpha: number;
}

interface MistWisp {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  phase: number;
  alpha: number;
}

const SUNLIT_PETAL_COLORS = [
  '#ffffff',
  '#fffbf5',
  '#fff3f7',
  '#fde8ef',
  '#fff6ec',
  '#fbe1eb',
];

const SHADED_PETAL_COLORS = [
  '#e7d6dc',
  '#dfcad2',
  '#d8bcc7',
  '#e4cfd6',
  '#d4b6c1',
  '#dec6cf',
];

/** Single unified Kyoto Torii mountain scene identical across both Light and Dark themes */
const UNIFIED_TORII_MASTER_SRC: Record<DisplayQualityTier, string> = {
  'mobile-1080p': kyotoTorii1080p,
  'desktop-2k': kyotoTorii2k,
  'studio-4k': kyotoTorii4k,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Draw a physically light-reactive Somei-Yoshino cherry petal.
 */
function drawLightReactiveSakuraPetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  flipScale: number,
  toneIndex: number,
  lightExposure: number,
  alpha: number,
  isBokeh: boolean
) {
  ctx.save();
  ctx.scale(1, Math.max(0.24, Math.abs(flipScale)));
  ctx.globalAlpha = alpha * (0.76 + lightExposure * 0.24);

  const primaryColor =
    lightExposure > 0.45
      ? SUNLIT_PETAL_COLORS[toneIndex % SUNLIT_PETAL_COLORS.length]
      : SHADED_PETAL_COLORS[toneIndex % SHADED_PETAL_COLORS.length];

  if (isBokeh) {
    const grad = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 1.2);
    grad.addColorStop(0, lightExposure > 0.55 ? '#fffdf8' : primaryColor);
    grad.addColorStop(0.55, primaryColor);
    grad.addColorStop(1, 'rgba(255, 240, 244, 0)');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, -size, 0, size);
    grad.addColorStop(0, lightExposure > 0.5 ? '#ffffff' : '#f2e5ea');
    grad.addColorStop(0.56, primaryColor);
    grad.addColorStop(1, lightExposure > 0.5 ? '#e4bdc9' : '#b894a1');
    ctx.fillStyle = grad;
  }

  ctx.beginPath();
  ctx.moveTo(0, size * 0.88);
  ctx.bezierCurveTo(size * 0.78, size * 0.44, size * 0.86, -size * 0.44, size * 0.32, -size * 0.92);
  ctx.lineTo(0, -size * 0.65);
  ctx.lineTo(-size * 0.32, -size * 0.92);
  ctx.bezierCurveTo(-size * 0.86, -size * 0.44, -size * 0.78, size * 0.44, 0, size * 0.88);
  ctx.closePath();
  ctx.fill();

  if (!isBokeh && lightExposure > 0.65 && Math.abs(flipScale) > 0.58) {
    ctx.strokeStyle = `rgba(255, 250, 232, ${(0.35 * lightExposure).toFixed(2)})`;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a crisp pixel-starlight winter snowflake matching the exact scale & motion of falling petals.
 */
function drawFallingSnowflake(
  ctx: CanvasRenderingContext2D,
  size: number,
  twinkle: number,
  alpha: number,
  isBokeh: boolean
) {
  ctx.save();
  const unit = Math.max(1.5, Math.round(size * 0.42));
  ctx.globalAlpha = alpha * (0.76 + twinkle * 0.24);

  const haloRad = isBokeh ? size * 1.35 : size * 1.05;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloRad);
  halo.addColorStop(0, `rgba(255, 255, 255, ${(0.72 * twinkle).toFixed(3)})`);
  halo.addColorStop(0.55, `rgba(224, 240, 255, ${(0.28 * twinkle).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(216, 236, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloRad, 0, Math.PI * 2);
  ctx.fill();

  if (!isBokeh) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-unit * 0.5, -unit * 0.5, unit, unit);
    ctx.fillStyle = '#EDF6FF';
    ctx.fillRect(-unit * 0.5, -unit * 1.5, unit, unit);
    ctx.fillRect(-unit * 0.5, unit * 0.5, unit, unit);
    ctx.fillRect(-unit * 1.5, -unit * 0.5, unit, unit);
    ctx.fillRect(unit * 0.5, -unit * 0.5, unit, unit);
  }
  ctx.restore();
}

export const ToriiGateIntro3D: React.FC<ToriiGateIntro3DProps> = ({
  motionOn,
  isDark,
  onComplete,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const qualityProfile = useMemo(() => resolveDisplayQualityProfile(), []);
  const masterSrc = UNIFIED_TORII_MASTER_SRC[qualityProfile.tier];

  // Direct DOM refs for zero-React-rerender locked 60 FPS GPU camera transforms
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dollyLayerRef = useRef<HTMLDivElement | null>(null);
  const exposureImgRef = useRef<HTMLImageElement | null>(null);
  const archwayGlowRef = useRef<HTMLDivElement | null>(null);
  const vfxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<PortalPhase>('walking');
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [autoWalk, setAutoWalk] = useState<boolean>(false);
  const [gyroState, setGyroState] = useState<'idle' | 'active' | 'needs-permission'>('idle');

  const rootContainerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<PortalPhase>('walking');
  const autoWalkRef = useRef<boolean>(false);
  const touchHoldRef = useRef<{ forward: boolean; backward: boolean }>({
    forward: false,
    backward: false,
  });
  const buttonHoldTimerRef = useRef<number | null>(null);
  const buttonDidHoldRef = useRef<boolean>(false);
  const manualGyroHandlerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(null);
  const gyroTargetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const stepJumpRef = useRef<((delta: number) => void) | null>(null);
  const portalTimersRef = useRef<number[]>([]);

  useEffect(() => {
    autoWalkRef.current = autoWalk;
  }, [autoWalk]);

  const markSceneDecoded = useCallback((img?: HTMLImageElement | null) => {
    if (img && typeof img.decode === 'function') {
      img
        .decode()
        .then(() => setSceneReady(true))
        .catch(() => setSceneReady(true));
    } else {
      setSceneReady(true);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const imgEl = exposureImgRef.current;

    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      markSceneDecoded(imgEl);
      return;
    }

    const safetyTimer = window.setTimeout(() => {
      if (alive) setSceneReady(true);
    }, 3600);

    return () => {
      alive = false;
      window.clearTimeout(safetyTimer);
    };
  }, [markSceneDecoded, masterSrc]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Calibrated Gyroscope Look-Around (identical smooth behavior across Mobile & Tablet)
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const isTouchCapable =
      navigator.maxTouchPoints > 0 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
    if (!isTouchCapable) return;

    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    let baseBeta: number | null = null;
    let baseGamma: number | null = null;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      if (baseBeta === null) baseBeta = e.beta;
      if (baseGamma === null) baseGamma = e.gamma;

      const angle =
        typeof screen !== 'undefined' && screen.orientation
          ? screen.orientation.angle
          : 0;
      let rawX = e.gamma - baseGamma;
      let rawY = e.beta - baseBeta;
      if (angle === 90) {
        const tmp = rawX;
        rawX = rawY;
        rawY = -tmp;
      } else if (angle === -90 || angle === 270) {
        const tmp = rawX;
        rawX = -rawY;
        rawY = tmp;
      }

      baseGamma = lerp(baseGamma, e.gamma, 0.008);
      baseBeta = lerp(baseBeta, e.beta, 0.008);

      gyroTargetRef.current = {
        x: clamp(rawX / 24, -1, 1),
        y: clamp(rawY / 24, -1, 1),
        active: true,
      };
      setGyroState('active');
    };

    if (typeof DevOrient.requestPermission === 'function') {
      setGyroState('needs-permission');
      return;
    }

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (manualGyroHandlerRef.current) {
        window.removeEventListener('deviceorientation', manualGyroHandlerRef.current, true);
        manualGyroHandlerRef.current = null;
      }
      if (buttonHoldTimerRef.current !== null) {
        window.clearTimeout(buttonHoldTimerRef.current);
        buttonHoldTimerRef.current = null;
      }
    };
  }, []);

  const handleRequestGyroPermission = useCallback(async () => {
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission !== 'function') return;
    try {
      const res = await DevOrient.requestPermission();
      if (res === 'granted') {
        if (manualGyroHandlerRef.current) {
          window.removeEventListener('deviceorientation', manualGyroHandlerRef.current, true);
        }
        let baseBeta: number | null = null;
        let baseGamma: number | null = null;
        const onOrient = (e: DeviceOrientationEvent) => {
          if (e.gamma === null || e.beta === null) return;
          if (baseBeta === null) baseBeta = e.beta;
          if (baseGamma === null) baseGamma = e.gamma;
          const angle =
            typeof screen !== 'undefined' && screen.orientation
              ? screen.orientation.angle
              : 0;
          let rawX = e.gamma - baseGamma;
          let rawY = e.beta - baseBeta;
          if (angle === 90) {
            const tmp = rawX;
            rawX = rawY;
            rawY = -tmp;
          } else if (angle === -90 || angle === 270) {
            const tmp = rawX;
            rawX = -rawY;
            rawY = tmp;
          }
          baseGamma = lerp(baseGamma, e.gamma, 0.008);
          baseBeta = lerp(baseBeta, e.beta, 0.008);
          gyroTargetRef.current = {
            x: clamp(rawX / 24, -1, 1),
            y: clamp(rawY / 24, -1, 1),
            active: true,
          };
        };
        manualGyroHandlerRef.current = onOrient;
        window.addEventListener('deviceorientation', onOrient, true);
        setGyroState('active');
      }
    } catch {
      setGyroState('idle');
    }
  }, []);

  const startStepButtonHold = useCallback((dir: 'forward' | 'backward') => {
    if (buttonHoldTimerRef.current !== null) {
      window.clearTimeout(buttonHoldTimerRef.current);
      buttonHoldTimerRef.current = null;
    }
    buttonDidHoldRef.current = false;
    unlockAudioOnGesture();
    if (dir === 'forward') {
      void japaneseAmbientAudio.start();
    } else {
      setAutoWalk(false);
    }
    buttonHoldTimerRef.current = window.setTimeout(() => {
      buttonDidHoldRef.current = true;
      touchHoldRef.current[dir] = true;
    }, 160);
  }, []);

  const endStepButtonHold = useCallback(
    (dir: 'forward' | 'backward', commitTap: boolean) => {
      if (buttonHoldTimerRef.current !== null) {
        window.clearTimeout(buttonHoldTimerRef.current);
        buttonHoldTimerRef.current = null;
      }
      const wasHolding = buttonDidHoldRef.current || touchHoldRef.current[dir];
      touchHoldRef.current.forward = false;
      touchHoldRef.current.backward = false;
      buttonDidHoldRef.current = false;
      if (commitTap && !wasHolding) {
        stepJumpRef.current?.(dir === 'forward' ? 0.085 : -0.085);
      }
    },
    []
  );

  const clearPortalTimers = useCallback(() => {
    portalTimersRef.current.forEach((id) => window.clearTimeout(id));
    portalTimersRef.current = [];
  }, []);

  const handleSkip = useCallback(() => {
    clearPortalTimers();
    unlockAudioOnGesture();
    void japaneseAmbientAudio.start();
    triggerNeuronWave({ variant: 'page', accent: '#FF9AD5' });
    onCompleteRef.current();
  }, [clearPortalTimers]);

  const startGatePortalSequence = useCallback(() => {
    if (phaseRef.current !== 'walking') return;
    phaseRef.current = 'entering';
    setPhase('entering');
    setProgressPct(100);
    setAutoWalk(false);

    unlockAudioOnGesture();
    playEnvelopeOpen(loadSavedSoundLevel());

    const t1 = window.setTimeout(() => {
      phaseRef.current = 'welcome';
      setPhase('welcome');
      triggerNeuronWave({ variant: 'page', accent: '#FF9AD5' });
    }, 420);

    // Hold crisp pixelated WELCOME clearly for a full 2.0 seconds (2000ms)
    const t2 = window.setTimeout(() => {
      phaseRef.current = 'fadeout';
      setPhase('fadeout');
    }, 2420);

    const t3 = window.setTimeout(() => {
      onCompleteRef.current();
    }, 3040);

    portalTimersRef.current.push(t1, t2, t3);
  }, []);

  useEffect(() => {
    const onKeyEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSkip();
    };
    window.addEventListener('keydown', onKeyEsc);
    return () => window.removeEventListener('keydown', onKeyEsc);
  }, [handleSkip]);

  useEffect(() => clearPortalTimers, [clearPortalTimers]);

  // Unified 1080p / 2K / 4K Sunlit Kyoto Mountain Uphill Engine (Snowfall Added Only in Dark Mode)
  useEffect(() => {
    if (!motionOn || !sceneReady) return;
    const canvas = vfxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, qualityProfile.maxDpr);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, qualityProfile.maxDpr);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Subtle 35mm cinema grain tile
    const grainTile = document.createElement('canvas');
    grainTile.width = 128;
    grainTile.height = 128;
    const gCtx = grainTile.getContext('2d');
    let grainPattern: CanvasPattern | null = null;
    if (gCtx) {
      const imgData = gCtx.createImageData(128, 128);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.floor(114 + Math.random() * 44);
        imgData.data[i] = v;
        imgData.data[i + 1] = v - 2;
        imgData.data[i + 2] = v - 4;
        imgData.data[i + 3] = qualityProfile.grainAlpha;
      }
      gCtx.putImageData(imgData, 0, 0);
      grainPattern = ctx.createPattern(grainTile, 'repeat');
    }

    // Falling sakura petals — blended with matching-speed/size snowflakes ONLY when Dark Mode is active
    const maxPetals = isDark
      ? Math.round(qualityProfile.petalCount * 1.15)
      : qualityProfile.petalCount;
    let activePetalCount = maxPetals;
    const petals: NaturalSakuraPetal[] = [];
    const spawnPetal = (randomY: boolean): NaturalSakuraPetal => {
      const roll = Math.random();
      const depth = roll < 0.36 ? 0 : roll < 0.89 ? 1 : 2;
      const isSnow = isDark && Math.random() < 0.5;
      const size =
        depth === 0
          ? 2.6 + Math.random() * 2.0
          : depth === 1
            ? 4.8 + Math.random() * 3.5
            : 10.6 + Math.random() * 6.2;
      return {
        x: Math.random() * (width + 180) - 90,
        y: randomY ? Math.random() * height : -18 - Math.random() * 80,
        vx: (depth === 0 ? 10 : depth === 1 ? 20 : 34) + Math.random() * 16,
        vy: (depth === 0 ? 19 : depth === 1 ? 31 : 46) + Math.random() * 20,
        size,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.45,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: (depth === 0 ? 12 : depth === 1 ? 23 : 34) + Math.random() * 13,
        swayFreq: 0.7 + Math.random() * 0.65,
        depth,
        toneIndex: Math.floor(Math.random() * SUNLIT_PETAL_COLORS.length),
        alpha: depth === 0 ? 0.62 : depth === 1 ? 0.88 : 0.38,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpeed: 1.45 + Math.random() * 1.7,
        isSnow,
        twinklePhase: Math.random() * Math.PI * 2,
      };
    };
    for (let i = 0; i < maxPetals; i += 1) {
      petals.push(spawnPetal(true));
    }

    // Distant Kyoto mountain sky birds (always present in unified visual)
    const birds: SkyBird[] = Array.from({ length: qualityProfile.birdCount }, (_, i) => ({
      x: width * (0.28 + (i / Math.max(1, qualityProfile.birdCount)) * 0.44),
      y: height * (0.035 + (i % 4) * 0.038),
      vx: (i % 2 === 0 ? 1 : -1) * (12 + (i % 3) * 6),
      vy: (Math.random() - 0.5) * 2.0,
      scale: 0.42 + (i % 3) * 0.16,
      flapPhase: i * 1.35,
      flapSpeed: 4.4 + (i % 3) * 0.85,
      glideOffset: i * 1.05,
    }));

    // Sunlit golden pollen motes
    const dustMotes: SunDust[] = Array.from({ length: qualityProfile.dustCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 7,
      vy: -(4 + Math.random() * 10),
      radius: 0.9 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.34,
    }));

    const mistWisps: MistWisp[] = Array.from({ length: qualityProfile.mistLayers }, (_, i) => ({
      x: width * (0.34 + (i / Math.max(1, qualityProfile.mistLayers)) * 0.32),
      y: height * (0.42 + (i % 3) * 0.06),
      rx: width * (0.15 + (i % 2) * 0.06),
      ry: height * (0.048 + (i % 2) * 0.022),
      vx: (i % 2 === 0 ? 1 : -1) * (5.5 + i * 2.1),
      phase: i * 1.9,
      alpha: 0.065 + (i % 2) * 0.025,
    }));

    const allRayConfigs = [
      { angle: 0.36, spread: 0.115, lenMul: 0.98, alpha: 0.082 },
      { angle: 0.16, spread: 0.088, lenMul: 0.9, alpha: 0.068 },
      { angle: -0.2, spread: 0.105, lenMul: 0.88, alpha: 0.058 },
      { angle: 0.02, spread: 0.075, lenMul: 0.86, alpha: 0.062 },
      { angle: -0.36, spread: 0.095, lenMul: 0.92, alpha: 0.048 },
    ];
    const activeRays = allRayConfigs.slice(0, qualityProfile.rayCount);

    let targetProgress = 0;
    let currentProgress = 0;
    let swipeVelProgress = 0;
    let targetPanX = 0;
    let currentPanX = 0;
    let mouseTargetX = 0;
    let mouseTargetY = 0;
    let lookX = 0;
    let lookY = 0;
    let walkBobPhase = 0;
    let portalZoomBoost = 0;
    let lastReportedPct = -1;

    let rollingFrameMs = 16.6;
    let guardCheckCounter = 0;

    const keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
    };

    stepJumpRef.current = (delta: number) => {
      if (phaseRef.current !== 'walking') return;
      unlockAudioOnGesture();
      void japaneseAmbientAudio.start();
      swipeVelProgress = 0;
      targetProgress = clamp(targetProgress + delta, 0, 1);
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'walking') return;
      e.preventDefault();
      unlockAudioOnGesture();
      void japaneseAmbientAudio.start();
      swipeVelProgress = 0;
      const delta = clamp(e.deltaY, -140, 140) * 0.00058;
      targetProgress = clamp(targetProgress + delta, 0, 1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'walking') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        keys.forward = true;
        swipeVelProgress = 0;
        unlockAudioOnGesture();
        void japaneseAmbientAudio.start();
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        keys.backward = true;
        swipeVelProgress = 0;
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        keys.left = true;
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        keys.right = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keys.forward = false;
      else if (k === 's' || e.key === 'ArrowDown') keys.backward = false;
      else if (k === 'a' || e.key === 'ArrowLeft') keys.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') keys.right = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouseTargetX = (e.clientX / Math.max(1, width)) * 2 - 1;
      mouseTargetY = (e.clientY / Math.max(1, height)) * 2 - 1;
    };

    // Native-feeling inertial mobile & tablet touch physics with HUD isolation and axis locking
    const touchTargetEl = rootContainerRef.current ?? window;
    let activeTouchId: number | null = null;
    let touchOriginX = 0;
    let touchOriginY = 0;
    let lastTouchX = 0;
    let lastTouchY = 0;
    let lastTouchTime = 0;
    let touchAxisLock: 'none' | 'walk' | 'pan' = 'none';
    let isTouchDragging = false;
    let recentVelY = 0;

    const isInsideHudControl = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest('[data-torii-hud="true"], button, input, a, select, textarea'));
    };

    const findTrackedTouch = (list: TouchList): Touch | null => {
      if (activeTouchId === null) return null;
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].identifier === activeTouchId) return list[i];
      }
      return null;
    };

    const onTouchStart = (e: Event) => {
      const te = e as TouchEvent;
      if (phaseRef.current !== 'walking' || te.touches.length === 0) return;
      if (isInsideHudControl(te.target)) return;

      const t = te.changedTouches[0] ?? te.touches[0];
      activeTouchId = t.identifier;
      touchOriginX = t.clientX;
      touchOriginY = t.clientY;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      lastTouchTime = performance.now();
      touchAxisLock = 'none';
      isTouchDragging = true;
      recentVelY = 0;
      swipeVelProgress = 0;

      unlockAudioOnGesture();
      void japaneseAmbientAudio.start();
    };

    const onTouchMove = (e: Event) => {
      const te = e as TouchEvent;
      if (phaseRef.current !== 'walking' || activeTouchId === null) return;
      const t = findTrackedTouch(te.touches);
      if (!t) return;

      // Prevent iOS Safari / Android Chrome pull-to-refresh & address-bar rubber-banding
      if (te.cancelable) {
        te.preventDefault();
      }

      const now = performance.now();
      const dtMs = Math.max(4, now - lastTouchTime);
      const totalDx = t.clientX - touchOriginX;
      const totalDy = touchOriginY - t.clientY;
      const stepDx = lastTouchX - t.clientX;
      const stepDy = lastTouchY - t.clientY;

      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      lastTouchTime = now;

      // Commit to dominant axis after an 8px ergonomic dead-zone
      if (touchAxisLock === 'none') {
        const dist = Math.hypot(totalDx, totalDy);
        if (dist < 8) return;
        touchAxisLock = Math.abs(totalDy) >= Math.abs(totalDx) * 0.78 ? 'walk' : 'pan';
      }

      // Viewport-normalized walk distance so phones (667px) and tablets (1180px) feel identical
      const normScale = 1 / Math.max(420, Math.min(height * 0.72, 680));

      if (touchAxisLock === 'walk') {
        const progressDelta = stepDy * normScale;
        if (progressDelta < -0.004 && autoWalkRef.current) {
          setAutoWalk(false);
        }
        targetProgress = clamp(targetProgress + progressDelta, 0, 1);

        // Exponentially smoothed instantaneous velocity (progress/sec) for silky flick glide
        const instVel = (progressDelta / dtMs) * 1000;
        recentVelY = recentVelY * 0.55 + clamp(instVel, -1.35, 1.45) * 0.45;

        // Subtle horizontal parallax bleed while walking uphill
        if (!gyroTargetRef.current.active) {
          targetPanX = clamp(targetPanX - stepDx * 0.08, -42, 42);
        }
      } else if (!gyroTargetRef.current.active) {
        // Dedicated horizontal look-around swipe
        targetPanX = clamp(targetPanX - stepDx * 0.3, -52, 52);
        // Gentle secondary vertical progress if user moves diagonally
        const subtleWalk = stepDy * normScale * 0.25;
        targetProgress = clamp(targetProgress + subtleWalk, 0, 1);
      }
    };

    const finishTouch = (e: Event) => {
      const te = e as TouchEvent;
      if (activeTouchId === null) return;
      const ended = findTrackedTouch(te.changedTouches);
      if (!ended && te.touches.length > 0) return;

      const timeSinceLastMove = performance.now() - lastTouchTime;
      if (touchAxisLock === 'walk' && timeSinceLastMove < 95 && Math.abs(recentVelY) > 0.06) {
        swipeVelProgress = clamp(recentVelY * 0.62, -0.78, 0.88);
      } else {
        swipeVelProgress = 0;
      }

      activeTouchId = null;
      isTouchDragging = false;
      touchAxisLock = 'none';
      recentVelY = 0;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    touchTargetEl.addEventListener('touchstart', onTouchStart, { passive: true });
    touchTargetEl.addEventListener('touchmove', onTouchMove, { passive: false });
    touchTargetEl.addEventListener('touchend', finishTouch, { passive: true });
    touchTargetEl.addEventListener('touchcancel', finishTouch, { passive: true });
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const rawDtMs = now - lastTime;
      const dt = Math.min(rawDtMs / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (rawDtMs > 0 && rawDtMs < 120) {
        rollingFrameMs = rollingFrameMs * 0.92 + rawDtMs * 0.08;
        guardCheckCounter += 1;
        if (guardCheckCounter >= 45) {
          guardCheckCounter = 0;
          if (rollingFrameMs > 22 && activePetalCount > qualityProfile.minPetalCount) {
            activePetalCount = Math.max(qualityProfile.minPetalCount, activePetalCount - 16);
          }
        }
      }

      // 1. Extended Uphill Mountain Steady-Cam Kinematics + Inertial Touch Glide
      if (phaseRef.current === 'walking') {
        const gentleAutoRate = 0.072;
        const manualWalkRate = 0.22;

        const holdingForward = keys.forward || touchHoldRef.current.forward;
        const holdingBackward = keys.backward || touchHoldRef.current.backward;

        if (holdingForward) {
          swipeVelProgress = 0;
          targetProgress = clamp(targetProgress + manualWalkRate * dt, 0, 1);
        } else if (holdingBackward) {
          swipeVelProgress = 0;
          targetProgress = clamp(targetProgress - manualWalkRate * dt, 0, 1);
        } else if (!isTouchDragging && Math.abs(swipeVelProgress) > 0.002) {
          targetProgress = clamp(targetProgress + swipeVelProgress * dt, 0, 1);
          swipeVelProgress *= Math.exp(-4.2 * dt);
          if (targetProgress <= 0 || targetProgress >= 1) {
            swipeVelProgress = 0;
          }
        } else if (autoWalkRef.current) {
          targetProgress = clamp(targetProgress + gentleAutoRate * dt, 0, 1);
        }

        if (keys.left) {
          targetPanX = clamp(targetPanX + 86 * dt, -46, 46);
        }
        if (keys.right) {
          targetPanX = clamp(targetPanX - 86 * dt, -46, 46);
        }

        // Gently self-center horizontal touch pan when not actively panning
        if (!isTouchDragging && !keys.left && !keys.right && Math.abs(targetPanX) > 0.1) {
          targetPanX = lerp(targetPanX, 0, 1 - Math.exp(-1.2 * dt));
        }

        const prevProg = currentProgress;
        const damp = 1 - Math.exp(-(isTouchDragging ? 11.5 : 6.8) * dt);
        currentProgress = lerp(currentProgress, targetProgress, damp);
        currentPanX = lerp(currentPanX, targetPanX, damp);

        const speed = Math.abs(currentProgress - prevProg) / Math.max(dt, 0.001);
        if (speed > 0.003) {
          walkBobPhase += dt * Math.min(8.4, 3.8 + speed * 20);
        }

        const pct = Math.round(clamp(currentProgress * 100, 0, 100));
        if (pct !== lastReportedPct) {
          lastReportedPct = pct;
          setProgressPct(pct);
        }

        if (currentProgress >= 0.975) {
          startGatePortalSequence();
        }
      } else {
        const portalDamp = 1 - Math.exp(-3.4 * dt);
        currentProgress = lerp(currentProgress, 1.0, portalDamp);
        portalZoomBoost = lerp(portalZoomBoost, 0.72, 1 - Math.exp(-2.8 * dt));
        currentPanX = lerp(currentPanX, 0, portalDamp);
      }

      const targetLookX =
        phaseRef.current === 'walking'
          ? gyroTargetRef.current.active
            ? gyroTargetRef.current.x
            : mouseTargetX
          : 0;
      const targetLookY =
        phaseRef.current === 'walking'
          ? gyroTargetRef.current.active
            ? gyroTargetRef.current.y
            : mouseTargetY
          : 0;

      const lookDamp = 1 - Math.exp(-5.4 * dt);
      lookX = lerp(lookX, targetLookX, lookDamp);
      lookY = lerp(lookY, targetLookY, lookDamp);

      const walkEnergy =
        phaseRef.current === 'walking'
          ? clamp(
              Math.abs(targetProgress - currentProgress) * 16 + (autoWalkRef.current ? 0.35 : 0),
              0,
              1
            )
          : 0;
      const gimbalX = Math.sin(elapsed * 0.62) * 1.35 + Math.cos(elapsed * 1.08) * 0.6;
      const gimbalY = Math.cos(elapsed * 0.5) * 1.05 + Math.sin(elapsed * 0.88) * 0.5;
      const stepWave = Math.sin(walkBobPhase) + 0.24 * Math.sin(walkBobPhase * 2);
      const walkBobY = stepWave * 3.1 * walkEnergy;
      const walkRoll = Math.cos(walkBobPhase * 0.5) * 0.16 * walkEnergy;

      // 2. Identical Sunlit Uphill Mountain Dolly Scale Across Light & Dark Themes
      const summitScale =
        1.01 * Math.pow(2.58, Math.pow(currentProgress, 1.24)) + portalZoomBoost;
      const dollyTx = -lookX * (18 + currentProgress * 10) + currentPanX + gimbalX;
      const uphillLiftY = currentProgress * 22 - 4;
      const dollyTy = -lookY * 11 + walkBobY + gimbalY + uphillLiftY;

      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(1300px) rotateY(${(-lookX * 2.1).toFixed(
          3
        )}deg) rotateX(${(lookY * 1.35).toFixed(3)}deg) rotateZ(${walkRoll.toFixed(3)}deg)`;
      }

      if (dollyLayerRef.current) {
        dollyLayerRef.current.style.transform = `translate3d(${dollyTx.toFixed(2)}px, ${dollyTy.toFixed(
          2
        )}px, 0) scale(${summitScale.toFixed(4)})`;
      }

      // Identical Natural Daylight Exposure Lift in Both Themes
      if (exposureImgRef.current) {
        const canopyDappleExposure = Math.sin(elapsed * 0.82) * 0.012;
        const expLift =
          1 +
          smoothstep(0.45, 1.0, currentProgress) * 0.13 +
          portalZoomBoost * 0.16 +
          canopyDappleExposure;
        exposureImgRef.current.style.filter = `brightness(${expLift.toFixed(3)}) contrast(1.035)`;
      }

      // Warm Golden Summit Archway Light Bloom
      if (archwayGlowRef.current) {
        const glowAmt =
          smoothstep(0.74, 1.0, currentProgress) * 0.76 + clamp(portalZoomBoost * 0.65, 0, 0.45);
        archwayGlowRef.current.style.opacity = `${clamp(glowAmt, 0, 1).toFixed(4)}`;
      }

      // 3. Live 60 FPS Kyoto Atmospheric Canvas (Identical Sunlit VFX + Snowfall Added Only in Dark Mode)
      ctx.clearRect(0, 0, width, height);

      const windGust =
        0.72 + 0.5 * Math.sin(elapsed * 0.42) + 0.28 * Math.sin(elapsed * 1.12 + 1.4);
      const windSurge = clamp(windGust, 0.25, 1.72);

      // A. Drifting Kyoto Mountain Mist Wisps
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < mistWisps.length; i += 1) {
        const m = mistWisps[i];
        m.x += m.vx * (0.65 + windSurge * 0.35) * dt;
        if (m.x > width * 0.8) m.x = width * 0.2;
        if (m.x < width * 0.2) m.x = width * 0.8;

        const mx = m.x - lookX * 14;
        const my = m.y + Math.sin(elapsed * 0.45 + m.phase) * 7 - lookY * 7;
        const pulse = 0.75 + 0.25 * Math.sin(elapsed * 0.6 + m.phase);
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(1, m.ry / Math.max(1, m.rx));
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, m.rx);
        grad.addColorStop(0, `rgba(255, 244, 224, ${(m.alpha * pulse).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(255, 226, 208, ${(m.alpha * 0.45 * pulse).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 220, 200, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, m.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // B. Multi-Layer Volumetric Sunlight Rays
      const lightOriginX = width * 0.5 - lookX * 24;
      const lightOriginY = height * 0.08 - lookY * 12;
      const rayPulse = 0.86 + Math.sin(elapsed * 0.72) * 0.14;

      for (let i = 0; i < activeRays.length; i += 1) {
        const r = activeRays[i];
        const driftAngle = r.angle + Math.sin(elapsed * 0.32 + i * 1.9) * 0.028 * windSurge;
        const len = height * r.lenMul;
        const x1 = lightOriginX + Math.sin(driftAngle - r.spread) * len;
        const y1 = lightOriginY + Math.cos(driftAngle - r.spread) * len;
        const x2 = lightOriginX + Math.sin(driftAngle + r.spread) * len;
        const y2 = lightOriginY + Math.cos(driftAngle + r.spread) * len;

        const grad = ctx.createLinearGradient(
          lightOriginX,
          lightOriginY,
          (x1 + x2) * 0.5,
          (y1 + y2) * 0.5
        );
        grad.addColorStop(0, `rgba(255, 244, 214, ${(r.alpha * 1.42 * rayPulse).toFixed(4)})`);
        grad.addColorStop(0.48, `rgba(255, 224, 186, ${(r.alpha * 0.62 * rayPulse).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(255, 212, 188, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lightOriginX, lightOriginY);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
      }

      // Warm Canopy Shimmer + Summit Archway Halation
      const shimmerStrength = qualityProfile.canopyShimmerStrength;
      if (shimmerStrength > 0) {
        const sx = width * (0.5 + Math.sin(elapsed * 0.52) * 0.04) - lookX * 14;
        const sy = height * 0.28 - lookY * 9;
        const sRad = Math.max(width, height) * 0.34;
        const sAlpha = shimmerStrength * (0.72 + 0.28 * Math.sin(elapsed * 1.25));
        const sGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, sRad);
        sGrad.addColorStop(0, `rgba(255, 245, 218, ${sAlpha.toFixed(4)})`);
        sGrad.addColorStop(0.5, `rgba(255, 224, 198, ${(sAlpha * 0.42).toFixed(4)})`);
        sGrad.addColorStop(1, 'rgba(255, 212, 192, 0)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, sRad, 0, Math.PI * 2);
        ctx.fill();
      }

      if (qualityProfile.archwayHalation) {
        const hx = width * 0.5 - lookX * 16;
        const hy = height * 0.46 - lookY * 10;
        const hRad = Math.min(width, height) * (0.24 + currentProgress * 0.14);
        const hAlpha = (0.065 + currentProgress * 0.095) * rayPulse;
        const hGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, hRad);
        hGrad.addColorStop(0, `rgba(255, 248, 228, ${hAlpha.toFixed(4)})`);
        hGrad.addColorStop(0.55, `rgba(255, 222, 194, ${(hAlpha * 0.45).toFixed(4)})`);
        hGrad.addColorStop(1, 'rgba(255, 210, 190, 0)');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hRad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // C. Distant Mountain Birds
      ctx.save();
      for (let i = 0; i < birds.length; i += 1) {
        const b = birds[i];
        b.x += b.vx * dt;
        b.y += (b.vy + Math.sin(elapsed * 0.85 + b.glideOffset) * 3.5) * dt;
        if (b.x > width * 0.78 && b.vx > 0) b.x = width * 0.24;
        if (b.x < width * 0.24 && b.vx < 0) b.x = width * 0.78;
        if (b.y < height * 0.025) b.y = height * 0.19;
        if (b.y > height * 0.21) b.y = height * 0.04;

        const wingAmp = Math.sin(elapsed * b.flapSpeed + b.flapPhase) * 5.2 * b.scale;
        const bx = b.x - lookX * 14;
        const by = b.y - lookY * 8;
        const span = 10.5 * b.scale;

        ctx.strokeStyle = 'rgba(42, 34, 30, 0.42)';
        ctx.lineWidth = Math.max(1.1, 1.5 * b.scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - span, by - wingAmp);
        ctx.quadraticCurveTo(
          bx - span * 0.45,
          by - Math.abs(wingAmp) * 0.45 - 1.8 * b.scale,
          bx,
          by
        );
        ctx.quadraticCurveTo(
          bx + span * 0.45,
          by - Math.abs(wingAmp) * 0.45 - 1.8 * b.scale,
          bx + span,
          by - wingAmp
        );
        ctx.stroke();
      }
      ctx.restore();

      // D. Sunlit Pollen Motes
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < dustMotes.length; i += 1) {
        const m = dustMotes[i];
        m.x += (m.vx + Math.sin(elapsed * 0.7 + m.phase) * 5.2 * windSurge) * dt;
        m.y += m.vy * dt;
        if (m.y < -12) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const shimmer = 0.48 + 0.52 * Math.sin(elapsed * 1.9 + m.phase);
        const mx = m.x - lookX * 18;
        const my = m.y - lookY * 11;
        const rad = m.radius * 2.8;
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, rad);
        grad.addColorStop(0, `rgba(255, 246, 220, ${(m.alpha * shimmer).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 224, 186, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // E. Falling Sakura Petals (+ Matching Snowflakes Blended in Dark Mode ONLY)
      const walkWind = 1 + walkEnergy * 1.1;
      for (let i = 0; i < activePetalCount; i += 1) {
        const p = petals[i];
        const depthWind = p.depth === 0 ? 0.72 : p.depth === 1 ? 1.0 : 1.3;
        const sway = Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
        p.x += (p.vx * windSurge + sway * 0.44) * dt * walkWind * depthWind;
        p.y += p.vy * (0.9 + windSurge * 0.14) * dt * walkWind;
        p.rot += p.vRot * (0.85 + windSurge * 0.3) * dt;
        p.flipPhase += p.flipSpeed * dt;
        p.twinklePhase += 2.8 * dt;

        if (p.y > height + 36 || p.x > width + 90) {
          const fresh = spawnPetal(false);
          p.x = fresh.x;
          p.y = fresh.y;
          p.depth = fresh.depth;
          p.size = fresh.size;
          p.toneIndex = fresh.toneIndex;
          p.alpha = fresh.alpha;
          p.isSnow = fresh.isSnow;
        }

        const parallaxMul = p.depth === 0 ? 8 : p.depth === 1 ? 18 : 34;
        const px = p.x - lookX * parallaxMul;
        const py = p.y - lookY * (parallaxMul * 0.65);

        const distFromAxis = Math.abs(px / Math.max(1, width) - 0.5);
        const heightLight = 1 - clamp(py / Math.max(1, height), 0, 1) * 0.45;
        const lightExposure = clamp((1 - distFromAxis * 2.15) * heightLight + 0.14, 0, 1);

        ctx.save();
        ctx.translate(px, py);
        if (p.isSnow) {
          const twinkle = 0.62 + 0.38 * Math.sin(p.twinklePhase);
          drawFallingSnowflake(ctx, p.size, twinkle, p.alpha, p.depth === 2);
        } else {
          ctx.rotate(p.rot);
          drawLightReactiveSakuraPetal(
            ctx,
            p.size,
            Math.cos(p.flipPhase),
            p.toneIndex,
            lightExposure,
            p.alpha,
            p.depth === 2
          );
        }
        ctx.restore();
      }

      // F. Subtle Fine 35mm Cinema Grain
      if (grainPattern) {
        ctx.save();
        const gx = ((elapsed * 185) % 128) | 0;
        const gy = ((elapsed * 130) % 128) | 0;
        ctx.translate(-gx, -gy);
        ctx.fillStyle = grainPattern;
        ctx.fillRect(gx, gy, width + 128, height + 128);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      touchTargetEl.removeEventListener('touchstart', onTouchStart);
      touchTargetEl.removeEventListener('touchmove', onTouchMove);
      touchTargetEl.removeEventListener('touchend', finishTouch);
      touchTargetEl.removeEventListener('touchcancel', finishTouch);
      window.removeEventListener('resize', resize);
    };
  }, [motionOn, sceneReady, qualityProfile, isDark, startGatePortalSequence]);

  if (!motionOn) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kyoto Torii Gate Entrance"
        className="fixed inset-0 z-[150] flex items-center justify-center bg-[#14100f] p-6"
      >
        <img
          src={masterSrc}
          alt="Golden-hour Kyoto Japanese Sakura Torii Gate"
          className="absolute inset-0 h-full w-full object-cover opacity-65"
        />
        <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#f5e3d8]/25 bg-[#14100f]/90 p-8 text-center text-white shadow-2xl">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#FF9AD5] uppercase">
            Kyoto Sakura Approach · 桜参道
          </p>
          <h1 className="font-display mt-3 text-3xl font-semibold tracking-[-0.02em] text-white">
            Tarun&apos;s <em className="font-editorial-italic text-[#FF9AD5]">Portfolio</em>
          </h1>
          <p className="mt-1 text-base font-medium text-[#f5dce4]">タルンのポートフォリオ</p>
          <button
            type="button"
            onClick={handleSkip}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#ff9ad5] px-6 py-3 text-sm font-bold text-[#0B1020] transition-transform hover:-translate-y-0.5 hover:bg-[#ffb3e0]"
          >
            Enter Portfolio →
          </button>
        </div>
      </div>
    );
  }

  const showPortalBloom = phase === 'entering' || phase === 'welcome' || phase === 'fadeout';
  const showPixelWelcome = phase === 'welcome' || phase === 'fadeout';

  return (
    <div
      ref={rootContainerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Kyoto Mountain Torii Gate Entrance"
      className={`fixed inset-0 z-[150] select-none touch-none overscroll-none overflow-hidden bg-[#14100f] transition-opacity duration-600 ease-out ${
        phase === 'fadeout' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Synchronized Unified Reveal */}
      <div
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-out ${
          sceneReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Single-Shot Continuous Sunlit Mountain Uphill Camera Stage (Identical in Light & Dark) */}
        <div ref={stageRef} className="absolute inset-0 h-full w-full will-change-transform">
          <div
            ref={dollyLayerRef}
            className="absolute -inset-6 will-change-transform"
            style={{ transformOrigin: '50% 48%' }}
          >
            <img
              ref={exposureImgRef}
              src={masterSrc}
              alt="Sunlit Kyoto stone mountain staircase ascending to the vermilion wooden Torii Gate framed by cherry blossoms"
              decoding="async"
              fetchPriority="high"
              draggable={false}
              onLoad={(e) => markSceneDecoded(e.currentTarget)}
              onError={() => setSceneReady(true)}
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>

        {/* Summit Torii Gate Archway Light Bloom */}
        <div
          ref={archwayGlowRef}
          className="pointer-events-none absolute inset-0 z-[5] opacity-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(255, 249, 236, 0.94) 0%, rgba(255, 224, 206, 0.52) 34%, rgba(255, 210, 200, 0) 72%)',
          }}
        />

        {/* Live 60 FPS Kyoto Atmospheric Canvas (Adds Snowfall Blended with Petals Only in Dark Mode) */}
        <canvas
          ref={vfxCanvasRef}
          className="pointer-events-none absolute inset-0 z-[6] h-full w-full"
        />

        {/* Subtle Cinema Vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[7]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 54%, rgba(12, 10, 8, 0.42) 100%)',
          }}
        />

        {/* Minimal Top Bar with Nature Sound Selector & Skip (Clean on Phone, Tablet & Desktop) */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 sm:gap-3 sm:px-8 sm:py-5 transition-opacity duration-500 ${
            showPortalBloom ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className="min-w-0 rounded-2xl border border-white/20 px-3 py-1.5 text-left shadow-xl backdrop-blur-sm sm:px-4 sm:py-2"
            style={{ backgroundColor: 'rgba(18, 14, 13, 0.72)' }}
          >
            <p className="truncate text-[9.5px] font-semibold tracking-[0.18em] text-[#FF9AD5] uppercase sm:text-[10px]">
              Tarun&apos;s Entrance · 桜の参道
            </p>
            <p className="font-display mt-0.5 truncate text-[13px] font-semibold tracking-[-0.012em] text-white sm:text-[15px]">
              Tarun&apos;s Portfolio{' '}
              <span className="font-ui hidden ml-1.5 text-xs font-normal text-[#f5dce4]/85 sm:inline">
                タルンのポートフォリオ
              </span>
            </p>
          </div>

          <div
            data-torii-hud="true"
            className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2"
          >
            <AmbientMusicControl variant="popover" forceDark />
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-xl border border-white/25 px-3.5 py-2 text-xs font-semibold tracking-wide text-white whitespace-nowrap transition-all hover:border-[#ff9ad5] hover:bg-[#ff9ad5] hover:text-[#0B1020] sm:px-4"
              style={{ backgroundColor: 'rgba(18, 14, 13, 0.78)' }}
            >
              Skip →
            </button>
          </div>
        </div>

        {/* Clean Responsive Bottom Navigation Dock + Floating "Scroll to enter" Cue Above Dock */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2.5 px-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:gap-3 sm:px-5 sm:pb-6 transition-all duration-500 ${
            showPortalBloom ? 'translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          {/* Clean "Scroll to enter" Prompt Above Bottom Dock (Torii Gate Stays 100% Clear) */}
          <div
            className={`transition-all duration-500 ${
              progressPct < 2 && !autoWalk
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-2 opacity-0'
            }`}
          >
            <div
              className="inline-flex items-center gap-2.5 rounded-full border border-[#FF9AD5]/55 px-4 py-2 text-xs font-bold tracking-wide text-white shadow-[0_8px_28px_rgba(10,8,8,0.55)] backdrop-blur-md sm:px-5 sm:py-2.5 sm:text-[13px]"
              style={{ backgroundColor: 'rgba(16, 12, 13, 0.84)' }}
            >
              {/* Laptop / Desktop Mouse Scroll Cue */}
              <span
                aria-hidden="true"
                className="hidden h-5 w-3.5 items-start justify-center rounded-full border border-[#FF9AD5] p-0.5 md:inline-flex"
              >
                <span className="h-1.5 w-1 animate-bounce rounded-full bg-[#FF9AD5]" />
              </span>
              <span className="hidden md:inline">
                Scroll to enter{' '}
                <span className="font-medium text-[#f5dce4]/80">· or press Walk In</span>
              </span>

              {/* Phone & Tablet Swipe / Tap Cue */}
              <span
                aria-hidden="true"
                className="inline-flex animate-bounce text-sm font-black text-[#FF9AD5] md:hidden"
              >
                ↑
              </span>
              <span className="inline md:hidden">
                Scroll / Swipe up to enter{' '}
                <span className="font-medium text-[#f5dce4]/80">· or tap Walk In</span>
              </span>
            </div>
          </div>

          <div
            data-torii-hud="true"
            className="pointer-events-auto w-full max-w-2xl touch-manipulation rounded-2xl border border-white/20 px-3 py-2.5 text-white shadow-2xl backdrop-blur-md sm:px-5 sm:py-3.5"
            style={{ backgroundColor: 'rgba(16, 13, 12, 0.84)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-2.5">
              {/* Desktop hint */}
              <div className="hidden items-center gap-1.5 text-xs text-white/90 lg:flex">
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#fce5ec]">
                  Scroll
                </span>
                <span className="text-white/45">/</span>
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#fce5ec]">
                  ↑ ↓
                </span>
                <span className="ml-0.5 text-white/85">to walk · Move mouse to look</span>
              </div>

              {/* Laptop, Tablet & Phone Controls: Back / Step + Optional Walk In Button + Gyro */}
              <div className="flex flex-1 items-center justify-between gap-2 lg:flex-initial">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    aria-label="Step backward down the path"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      startStepButtonHold('backward');
                    }}
                    onPointerUp={() => endStepButtonHold('backward', true)}
                    onPointerCancel={() => endStepButtonHold('backward', false)}
                    onLostPointerCapture={() => endStepButtonHold('backward', false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        stepJumpRef.current?.(-0.085);
                      }
                    }}
                    className="inline-flex h-[44px] min-w-[44px] touch-manipulation select-none items-center justify-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white whitespace-nowrap active:scale-95 hover:border-[#FF9AD5] hover:bg-[#FF9AD5] hover:text-[#0B1020] sm:px-3.5"
                  >
                    <span aria-hidden="true">↓</span>
                    <span className="hidden sm:inline">Back</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Step forward up the path"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      startStepButtonHold('forward');
                    }}
                    onPointerUp={() => endStepButtonHold('forward', true)}
                    onPointerCancel={() => endStepButtonHold('forward', false)}
                    onLostPointerCapture={() => endStepButtonHold('forward', false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        stepJumpRef.current?.(0.085);
                      }
                    }}
                    className="inline-flex h-[44px] min-w-[44px] touch-manipulation select-none items-center justify-center gap-1 rounded-xl border border-[#FF9AD5]/65 bg-[#FF9AD5]/15 px-3.5 text-xs font-bold text-[#FFE6F4] whitespace-nowrap active:scale-95 hover:bg-[#FF9AD5] hover:text-[#0B1020] sm:px-4"
                  >
                    <span>Step</span>
                    <span aria-hidden="true">↑</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {gyroState === 'needs-permission' && (
                    <button
                      type="button"
                      onClick={() => void handleRequestGyroPermission()}
                      className="inline-flex h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-[#60A5FA]/60 bg-[#60A5FA]/15 px-3 text-xs font-bold text-[#DBEAFE] whitespace-nowrap hover:bg-[#60A5FA] hover:text-[#0B1020]"
                    >
                      Tilt
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      unlockAudioOnGesture();
                      void japaneseAmbientAudio.start();
                      setAutoWalk((v) => !v);
                    }}
                    className={`inline-flex h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 sm:px-4.5 ${
                      autoWalk
                        ? 'border border-white/30 bg-white/15 text-white hover:border-[#ff9ad5]'
                        : 'bg-[#ff9ad5] text-[#0B1020] shadow-[0_0_18px_rgba(255,154,213,0.45)] hover:bg-[#ffb6e0]'
                    }`}
                  >
                    <span aria-hidden="true">{autoWalk ? '❚❚' : '▶'}</span>
                    <span>{autoWalk ? 'Pause' : 'Walk In'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Mountain Summit Ascent Progress Bar */}
            <div className="mt-2.5 flex items-center gap-2.5 sm:gap-3">
              <span className="truncate text-[11px] font-medium tracking-wide text-[#f4d8e2]/90">
                {progressPct < 2 && !autoWalk
                  ? 'Ready at Entrance · Scroll or Walk In'
                  : progressPct < 72
                    ? "Tarun's Portfolio · タルンのポートフォリオ"
                    : 'Entering Torii Gate'}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${progressPct}%`,
                    background: 'linear-gradient(90deg, #e9b784 0%, #f399bc 60%, #fff4f8 100%)',
                  }}
                />
              </div>
              <span className="w-10 text-right font-mono-num text-[11px] font-semibold text-white/90 sm:w-12">
                {progressPct < 98 ? `${progressPct}%` : 'Gate'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Torii Gate Entry Portal Overlay + PIXELATED "WELCOME" (2.0s hold) */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500 ${
          showPortalBloom ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255, 250, 245, 0.97) 0%, rgba(255, 206, 222, 0.94) 48%, rgba(22, 14, 16, 0.96) 100%)',
        }}
      >
        <div
          className={`flex flex-col items-center transition-all duration-500 ease-out ${
            showPixelWelcome ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
          }`}
        >
          <div className="rounded-2xl border-2 border-[#0A0A0A] bg-[#0A0A0A] px-7 py-5 shadow-[6px_6px_0_#FF9AD5] sm:px-10 sm:py-7">
            <div className="flex justify-center">
              <PixelBitmapText
                text="WELCOME"
                cellSize={7}
                color="#FF9AD5"
                bold
                motionOn={false}
                className="mx-auto max-w-[80vw]"
              />
            </div>
            <div className="mt-4 flex justify-center">
              <PixelBitmapText
                text="TARUN PORTFOLIO"
                cellSize={3}
                color="#FFF7FB"
                bold={false}
                motionOn={false}
                className="mx-auto max-w-[78vw]"
              />
            </div>
          </div>

          <p className="mt-5 font-mono text-xs font-bold tracking-[0.26em] text-[#0A0A0A] uppercase">
            ようこそ · ENTERING PORTFOLIO
          </p>
        </div>
      </div>
    </div>
  );
};
