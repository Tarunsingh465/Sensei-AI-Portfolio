import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import kyotoTorii1080p from '../assets/images/kyoto_torii_1080p.webp';
import kyotoTorii2k from '../assets/images/kyoto_torii_2k.webp';
import kyotoTorii4k from '../assets/images/kyoto_torii_4k.webp';
import kyotoToriiNight1080p from '../assets/images/kyoto_torii_night_1080p.webp';
import kyotoToriiNight2k from '../assets/images/kyoto_torii_night_2k.webp';
import kyotoToriiNight4k from '../assets/images/kyoto_torii_night_4k.webp';
import { MOUNTAIN_WOODEN_BOARDS } from '../data/mountainTrailBoards';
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

const NIGHT_PETAL_COLORS = [
  '#ffd6ee',
  '#ffb8e4',
  '#ff9ad5',
  '#f6d8ff',
  '#ffe8f6',
  '#f0a8dd',
];

const DAY_TIER_MASTER_SRC: Record<DisplayQualityTier, string> = {
  'mobile-1080p': kyotoTorii1080p,
  'desktop-2k': kyotoTorii2k,
  'studio-4k': kyotoTorii4k,
};

const NIGHT_TIER_MASTER_SRC: Record<DisplayQualityTier, string> = {
  'mobile-1080p': kyotoToriiNight1080p,
  'desktop-2k': kyotoToriiNight2k,
  'studio-4k': kyotoToriiNight4k,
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
 * Draw a physically light-reactive Somei-Yoshino cherry petal (Daytime sunlit or Indigo Night moonlit glow).
 */
function drawLightReactiveSakuraPetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  flipScale: number,
  toneIndex: number,
  lightExposure: number,
  alpha: number,
  isBokeh: boolean,
  isNight: boolean
) {
  ctx.save();
  ctx.scale(1, Math.max(0.24, Math.abs(flipScale)));
  ctx.globalAlpha = alpha * (0.76 + lightExposure * 0.24);

  const primaryColor = isNight
    ? NIGHT_PETAL_COLORS[toneIndex % NIGHT_PETAL_COLORS.length]
    : lightExposure > 0.45
      ? SUNLIT_PETAL_COLORS[toneIndex % SUNLIT_PETAL_COLORS.length]
      : SHADED_PETAL_COLORS[toneIndex % SHADED_PETAL_COLORS.length];

  if (isBokeh) {
    const grad = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 1.2);
    grad.addColorStop(0, isNight ? '#ffe9f7' : lightExposure > 0.55 ? '#fffdf8' : primaryColor);
    grad.addColorStop(0.55, primaryColor);
    grad.addColorStop(1, isNight ? 'rgba(255, 154, 213, 0)' : 'rgba(255, 240, 244, 0)');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, -size, 0, size);
    grad.addColorStop(0, isNight ? '#fff2fa' : lightExposure > 0.5 ? '#ffffff' : '#f2e5ea');
    grad.addColorStop(0.56, primaryColor);
    grad.addColorStop(1, isNight ? '#d66fb2' : lightExposure > 0.5 ? '#e4bdc9' : '#b894a1');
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
    ctx.strokeStyle = isNight
      ? `rgba(255, 224, 244, ${(0.42 * lightExposure).toFixed(2)})`
      : `rgba(255, 250, 232, ${(0.35 * lightExposure).toFixed(2)})`;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a crisp pixel-starlight winter snowflake for the Indigo Night Kyoto mountain ascent.
 */
function drawNightSnowflake(
  ctx: CanvasRenderingContext2D,
  size: number,
  twinkle: number,
  alpha: number,
  isBokeh: boolean
) {
  ctx.save();
  const unit = Math.max(1.5, Math.round(size * 0.42));
  ctx.globalAlpha = alpha * (0.72 + twinkle * 0.28);

  // Soft starlight shimmer halo
  const haloRad = isBokeh ? size * 1.4 : size * 1.05;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloRad);
  halo.addColorStop(0, `rgba(234, 244, 255, ${(0.58 * twinkle).toFixed(3)})`);
  halo.addColorStop(0.55, `rgba(196, 225, 255, ${(0.22 * twinkle).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(196, 225, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloRad, 0, Math.PI * 2);
  ctx.fill();

  if (!isBokeh) {
    // Crisp 6-point pixel star crystal
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-unit * 0.5, -unit * 0.5, unit, unit);
    ctx.fillStyle = '#EAF4FF';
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
  const masterSrc = isDark
    ? NIGHT_TIER_MASTER_SRC[qualityProfile.tier]
    : DAY_TIER_MASTER_SRC[qualityProfile.tier];

  // Direct DOM refs for zero-React-rerender locked 60 FPS GPU camera & wooden-board transforms
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dollyLayerRef = useRef<HTMLDivElement | null>(null);
  const exposureImgRef = useRef<HTMLImageElement | null>(null);
  const archwayGlowRef = useRef<HTMLDivElement | null>(null);
  const boardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const vfxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<PortalPhase>('walking');
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  // Confirmed Phase 1 choice: Gentle auto-walk uphill by default with scroll & arrow speed/rewind control
  const [autoWalk, setAutoWalk] = useState<boolean>(true);
  const [gyroState, setGyroState] = useState<'idle' | 'active' | 'needs-permission'>('idle');
  const [activeBoardIndex, setActiveBoardIndex] = useState<number>(0);

  const phaseRef = useRef<PortalPhase>('walking');
  const autoWalkRef = useRef<boolean>(true);
  const touchHoldRef = useRef<{ forward: boolean; backward: boolean }>({
    forward: false,
    backward: false,
  });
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

  // Reset sceneReady gently if theme switches live while intro is open
  useEffect(() => {
    setSceneReady(false);
  }, [masterSrc]);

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

  // Lock background scroll while intro is active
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

      // Account for portrait vs landscape tablet/phone orientation smoothly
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

      // Gently re-center baseline over time so holding a phone or tablet naturally never drifts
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

  const handleRequestGyroPermission = useCallback(async () => {
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission !== 'function') return;
    try {
      const res = await DevOrient.requestPermission();
      if (res === 'granted') {
        let baseBeta: number | null = null;
        let baseGamma: number | null = null;
        const onOrient = (e: DeviceOrientationEvent) => {
          if (e.gamma === null || e.beta === null) return;
          if (baseBeta === null) baseBeta = e.beta;
          if (baseGamma === null) baseGamma = e.gamma;
          baseGamma = lerp(baseGamma, e.gamma, 0.008);
          baseBeta = lerp(baseBeta, e.beta, 0.008);
          gyroTargetRef.current = {
            x: clamp((e.gamma - baseGamma) / 24, -1, 1),
            y: clamp((e.beta - baseBeta) / 24, -1, 1),
            active: true,
          };
        };
        window.addEventListener('deviceorientation', onOrient, true);
        setGyroState('active');
      }
    } catch {
      setGyroState('idle');
    }
  }, []);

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

  // Adaptive 1080p / 2K / 4K Mountain Uphill Dolly + 5 Wooden Boards + Day/Night Kyoto Physics Engine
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

    // Organic fine cinema grain tile
    const grainTile = document.createElement('canvas');
    grainTile.width = 128;
    grainTile.height = 128;
    const gCtx = grainTile.getContext('2d');
    let grainPattern: CanvasPattern | null = null;
    if (gCtx) {
      const imgData = gCtx.createImageData(128, 128);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.floor(114 + Math.random() * 44);
        imgData.data[i] = isDark ? v - 6 : v;
        imgData.data[i + 1] = v - 2;
        imgData.data[i + 2] = isDark ? v + 8 : v - 4;
        imgData.data[i + 3] = qualityProfile.grainAlpha;
      }
      gCtx.putImageData(imgData, 0, 0);
      grainPattern = ctx.createPattern(grainTile, 'repeat');
    }

    // Tier-scaled multi-depth sakura petals (blended with shimmering winter snowflakes in Dark Mode)
    const maxPetals = isDark
      ? Math.round(qualityProfile.petalCount * 1.15)
      : qualityProfile.petalCount;
    let activePetalCount = maxPetals;
    const petals: NaturalSakuraPetal[] = [];
    const spawnPetal = (randomY: boolean): NaturalSakuraPetal => {
      const roll = Math.random();
      const depth = roll < 0.36 ? 0 : roll < 0.89 ? 1 : 2;
      const isSnow = isDark && Math.random() < 0.52;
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

    // Distant mountain sky birds (Daytime only; Night uses subtle starlight & glowing fireflies)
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

    // Golden sun pollen (Day) OR warm amber shrine fireflies (Indigo Night)
    const dustMotes: SunDust[] = Array.from(
      { length: isDark ? qualityProfile.dustCount + 14 : qualityProfile.dustCount },
      () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (isDark ? 10 : 7),
        vy: -(4 + Math.random() * 10),
        radius: isDark ? 1.3 + Math.random() * 2.2 : 0.9 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        alpha: isDark ? 0.34 + Math.random() * 0.42 : 0.18 + Math.random() * 0.34,
      })
    );

    // Mountain summit mist wisps
    const mistWisps: MistWisp[] = Array.from({ length: qualityProfile.mistLayers }, (_, i) => ({
      x: width * (0.34 + (i / Math.max(1, qualityProfile.mistLayers)) * 0.32),
      y: height * (0.42 + (i % 3) * 0.06),
      rx: width * (0.15 + (i % 2) * 0.06),
      ry: height * (0.048 + (i % 2) * 0.022),
      vx: (i % 2 === 0 ? 1 : -1) * (5.5 + i * 2.1),
      phase: i * 1.9,
      alpha: isDark ? 0.075 + (i % 2) * 0.03 : 0.065 + (i % 2) * 0.025,
    }));

    const allRayConfigs = [
      { angle: 0.36, spread: 0.115, lenMul: 0.98, alpha: isDark ? 0.055 : 0.082 },
      { angle: 0.16, spread: 0.088, lenMul: 0.9, alpha: isDark ? 0.048 : 0.068 },
      { angle: -0.2, spread: 0.105, lenMul: 0.88, alpha: isDark ? 0.042 : 0.058 },
      { angle: 0.02, spread: 0.075, lenMul: 0.86, alpha: isDark ? 0.046 : 0.062 },
      { angle: -0.36, spread: 0.095, lenMul: 0.92, alpha: isDark ? 0.036 : 0.048 },
    ];
    const activeRays = allRayConfigs.slice(0, qualityProfile.rayCount);

    // Extended uphill mountain steady-cam state (longer scenic walk to mountain-top gate!)
    let targetProgress = 0;
    let currentProgress = 0;
    let targetPanX = 0;
    let currentPanX = 0;
    let mouseTargetX = 0;
    let mouseTargetY = 0;
    let lookX = 0;
    let lookY = 0;
    let walkBobPhase = 0;
    let portalZoomBoost = 0;
    let lastReportedPct = -1;
    let lastReportedBoard = -1;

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
      targetProgress = clamp(targetProgress + delta, 0, 1);
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'walking') return;
      e.preventDefault();
      unlockAudioOnGesture();
      void japaneseAmbientAudio.start();
      // Refined scroll sensitivity for the longer uphill mountain journey
      const delta = clamp(e.deltaY, -140, 140) * 0.00052;
      targetProgress = clamp(targetProgress + delta, 0, 1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'walking') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        keys.forward = true;
        unlockAudioOnGesture();
        void japaneseAmbientAudio.start();
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        keys.backward = true;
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

    let touchStartY: number | null = null;
    let touchStartX: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
        unlockAudioOnGesture();
        void japaneseAmbientAudio.start();
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (phaseRef.current !== 'walking' || touchStartY === null || e.touches.length === 0) return;
      const dy = touchStartY - e.touches[0].clientY;
      const dx = (touchStartX ?? e.touches[0].clientX) - e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      targetProgress = clamp(targetProgress + dy * 0.00095, 0, 1);
      // Horizontal swipe smoothly pans sideways if gyro isn't active
      if (!gyroTargetRef.current.active) {
        targetPanX = clamp(targetPanX - dx * 0.22, -48, 48);
      }
    };
    const onTouchEnd = () => {
      touchStartY = null;
      touchStartX = null;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const rawDtMs = now - lastTime;
      const dt = Math.min(rawDtMs / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Silent live frame-rate smoothness guard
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

      // 1. Extended Uphill Mountain Steady-Cam Kinematics
      if (phaseRef.current === 'walking') {
        // Gentle scenic auto-walk (~16.5s full climb) so every wooden board glides smoothly in & out
        const gentleAutoRate = 0.058;
        const manualWalkRate = 0.19;

        const holdingForward = keys.forward || touchHoldRef.current.forward;
        const holdingBackward = keys.backward || touchHoldRef.current.backward;

        if (holdingForward) {
          targetProgress = clamp(targetProgress + manualWalkRate * dt, 0, 1);
        } else if (holdingBackward) {
          targetProgress = clamp(targetProgress - manualWalkRate * dt, 0, 1);
        } else if (autoWalkRef.current) {
          targetProgress = clamp(targetProgress + gentleAutoRate * dt, 0, 1);
        }

        if (keys.left) {
          targetPanX = clamp(targetPanX + 86 * dt, -46, 46);
        }
        if (keys.right) {
          targetPanX = clamp(targetPanX - 86 * dt, -46, 46);
        }

        const prevProg = currentProgress;
        const damp = 1 - Math.exp(-6.4 * dt);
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

        // Track active station index (0..4) for subtle progress readout
        let nearestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < MOUNTAIN_WOODEN_BOARDS.length; i += 1) {
          const d = Math.abs(currentProgress - MOUNTAIN_WOODEN_BOARDS[i].at);
          if (d < bestDist) {
            bestDist = d;
            nearestIdx = i;
          }
        }
        if (nearestIdx !== lastReportedBoard) {
          lastReportedBoard = nearestIdx;
          setActiveBoardIndex(nearestIdx);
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

      // Blend Mouse Look (Desktop) OR Calibrated Gyroscope Look (Mobile & Tablet)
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
          ? clamp(Math.abs(targetProgress - currentProgress) * 16 + (autoWalkRef.current ? 0.35 : 0), 0, 1)
          : 0;
      const gimbalX = Math.sin(elapsed * 0.62) * 1.35 + Math.cos(elapsed * 1.08) * 0.6;
      const gimbalY = Math.cos(elapsed * 0.5) * 1.05 + Math.sin(elapsed * 0.88) * 0.5;
      const stepWave = Math.sin(walkBobPhase) + 0.24 * Math.sin(walkBobPhase * 2);
      const walkBobY = stepWave * 3.1 * walkEnergy;
      const walkRoll = Math.cos(walkBobPhase * 0.5) * 0.16 * walkEnergy;

      // 2. Mountain-Summit Uphill Dolly Scale: Starts further down the mountain steps so the Torii sits higher up,
      // then glides smoothly uphill toward the elevated summit archway without pixel loss!
      const summitScale =
        1.01 * Math.pow(2.58, Math.pow(currentProgress, 1.24)) + portalZoomBoost;
      const dollyTx = -lookX * (18 + currentProgress * 10) + currentPanX + gimbalX;
      // Uphill tilt shifts camera gently upward toward the elevated mountain-top gate as progress increases
      const uphillLiftY = isDark ? currentProgress * 32 - 8 : currentProgress * 22 - 4;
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

      // Natural camera exposure lift nearing the sunlit or moonlit-lantern summit archway
      if (exposureImgRef.current) {
        const canopyDappleExposure = Math.sin(elapsed * 0.82) * 0.012;
        const expLift =
          1 +
          smoothstep(0.45, 1.0, currentProgress) * (isDark ? 0.16 : 0.13) +
          portalZoomBoost * 0.16 +
          canopyDappleExposure;
        exposureImgRef.current.style.filter = `brightness(${expLift.toFixed(3)}) contrast(${
          isDark ? '1.05' : '1.035'
        })`;
      }

      // Warm golden (Day) or lantern-sakura indigo (Night) summit archway bloom
      if (archwayGlowRef.current) {
        const glowAmt =
          smoothstep(0.74, 1.0, currentProgress) * 0.75 + clamp(portalZoomBoost * 0.65, 0, 0.45);
        archwayGlowRef.current.style.opacity = `${clamp(glowAmt, 0, 1).toFixed(4)}`;
      }

      // 3. Smooth Zero-Cut Perspective Glide for All 5 Alternating Realistic Wooden Shrine Boards
      // Right (#1) -> Left (#2) -> Right (#3) -> Left (#4) -> Right (#5 Portfolio Board)
      const isCompact = width < 640;
      const halfWindow = 0.125; // Each board smoothly enters, holds in prime view, and glides past off-screen
      for (let i = 0; i < MOUNTAIN_WOODEN_BOARDS.length; i += 1) {
        const el = boardRefs.current[i];
        if (!el) continue;
        const b = MOUNTAIN_WOODEN_BOARDS[i];
        const rel = (currentProgress - (b.at - halfWindow)) / (halfWindow * 2);

        if (rel <= 0 || rel >= 1) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          continue;
        }

        el.style.visibility = 'visible';
        // Smooth S-curve entrance & exit with zero hard cuts
        const fadeIn = smoothstep(0.0, 0.26, rel);
        const fadeOut = 1 - smoothstep(0.74, 1.0, rel);
        const alpha = fadeIn * fadeOut;

        // Perspective growth as you walk uphill toward & past the wooden board
        const baseScale = isCompact ? 0.82 : 1.0;
        const perspScale = baseScale * (0.48 + Math.pow(rel, 1.08) * 0.78);

        const dir = b.side === 'right' ? 1 : -1;
        // Glides smoothly from uphill trail-side outward past your shoulder
        const lateralBase = isCompact ? 10 : 28;
        const lateralTravel = isCompact ? 56 : 118;
        const tx =
          dir * (lateralBase + (rel - 0.35) * lateralTravel) -
          lookX * (isCompact ? 18 : 34) +
          currentPanX * 1.15 +
          gimbalX;
        // Approaches from slightly higher uphill and settles downward as you step past it
        const ty =
          (rel - 0.45) * (isCompact ? 54 : 88) -
          lookY * (isCompact ? 10 : 18) +
          walkBobY * 1.15 +
          gimbalY;
        // Gentle authentic angle facing the trail walker
        const rotY = dir * -(13 - rel * 5);

        el.style.opacity = alpha.toFixed(4);
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(
          2
        )}px, 0) scale(${perspScale.toFixed(4)}) perspective(820px) rotateY(${rotY.toFixed(2)}deg)`;
      }

      // 4. Live 60 FPS Day / Indigo Night Kyoto Atmospheric Canvas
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
        if (isDark) {
          grad.addColorStop(0, `rgba(182, 206, 255, ${(m.alpha * pulse).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(148, 174, 240, ${(m.alpha * 0.48 * pulse).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(120, 150, 230, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 244, 224, ${(m.alpha * pulse).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(255, 226, 208, ${(m.alpha * 0.45 * pulse).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 220, 200, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, m.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // B. Multi-Layer Volumetric Sunlight (Day) OR Moonlit Silver-Indigo Beams (Night)
      const lightOriginX = width * (isDark ? 0.36 : 0.5) - lookX * 24;
      const lightOriginY = height * 0.1 - lookY * 12;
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
        if (isDark) {
          grad.addColorStop(0, `rgba(210, 228, 255, ${(r.alpha * 1.3 * rayPulse).toFixed(4)})`);
          grad.addColorStop(0.5, `rgba(255, 174, 220, ${(r.alpha * 0.42 * rayPulse).toFixed(4)})`);
          grad.addColorStop(1, 'rgba(130, 165, 240, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 244, 214, ${(r.alpha * 1.42 * rayPulse).toFixed(4)})`);
          grad.addColorStop(0.48, `rgba(255, 224, 186, ${(r.alpha * 0.62 * rayPulse).toFixed(4)})`);
          grad.addColorStop(1, 'rgba(255, 212, 188, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lightOriginX, lightOriginY);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
      }

      // Living canopy shimmer + warm Torii lantern halation in Night Mode
      const shimmerStrength = qualityProfile.canopyShimmerStrength;
      if (shimmerStrength > 0) {
        const sx = width * (0.5 + Math.sin(elapsed * 0.52) * 0.05) - lookX * 14;
        const sy = height * (isDark ? 0.34 : 0.28) - lookY * 9;
        const sRad = Math.max(width, height) * 0.34;
        const sAlpha = shimmerStrength * (0.72 + 0.28 * Math.sin(elapsed * 1.25));
        const sGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, sRad);
        if (isDark) {
          sGrad.addColorStop(0, `rgba(255, 190, 120, ${(sAlpha * 0.85).toFixed(4)})`);
          sGrad.addColorStop(0.45, `rgba(255, 154, 213, ${(sAlpha * 0.38).toFixed(4)})`);
          sGrad.addColorStop(1, 'rgba(120, 150, 240, 0)');
        } else {
          sGrad.addColorStop(0, `rgba(255, 245, 218, ${sAlpha.toFixed(4)})`);
          sGrad.addColorStop(0.5, `rgba(255, 224, 198, ${(sAlpha * 0.42).toFixed(4)})`);
          sGrad.addColorStop(1, 'rgba(255, 212, 192, 0)');
        }
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, sRad, 0, Math.PI * 2);
        ctx.fill();
      }

      if (qualityProfile.archwayHalation) {
        const hx = width * (isDark ? 0.58 : 0.5) - lookX * 16;
        const hy = height * (isDark ? 0.34 : 0.44) - lookY * 10;
        const hRad = Math.min(width, height) * (0.24 + currentProgress * 0.14);
        const hAlpha = (0.065 + currentProgress * 0.09) * rayPulse;
        const hGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, hRad);
        if (isDark) {
          hGrad.addColorStop(0, `rgba(255, 194, 130, ${(hAlpha * 1.25).toFixed(4)})`);
          hGrad.addColorStop(0.5, `rgba(255, 146, 206, ${(hAlpha * 0.45).toFixed(4)})`);
          hGrad.addColorStop(1, 'rgba(120, 150, 235, 0)');
        } else {
          hGrad.addColorStop(0, `rgba(255, 248, 228, ${hAlpha.toFixed(4)})`);
          hGrad.addColorStop(0.55, `rgba(255, 222, 194, ${(hAlpha * 0.45).toFixed(4)})`);
          hGrad.addColorStop(1, 'rgba(255, 210, 190, 0)');
        }
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, hRad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // C. Distant Kyoto Mountain Birds (Daytime)
      if (!isDark) {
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
      }

      // D. Sunlit Pollen (Day) OR Warm Golden Shrine Fireflies (Indigo Night)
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

        const shimmer = 0.48 + 0.52 * Math.sin(elapsed * (isDark ? 2.6 : 1.9) + m.phase);
        const mx = m.x - lookX * 18;
        const my = m.y - lookY * 11;
        const rad = m.radius * (isDark ? 3.8 : 2.8);
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, rad);
        if (isDark) {
          grad.addColorStop(0, `rgba(255, 224, 140, ${(m.alpha * shimmer).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(255, 180, 95, ${(m.alpha * 0.45 * shimmer).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 160, 80, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 246, 220, ${(m.alpha * shimmer).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 224, 186, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // E. Light-Reactive Sakura Petals (Day) OR Blended Snowfall + Glowing Night Sakura (Indigo Night)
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
          drawNightSnowflake(ctx, p.size, twinkle, p.alpha, p.depth === 2);
        } else {
          ctx.rotate(p.rot);
          drawLightReactiveSakuraPetal(
            ctx,
            p.size,
            Math.cos(p.flipPhase),
            p.toneIndex,
            lightExposure,
            p.alpha,
            p.depth === 2,
            isDark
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
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', resize);
    };
  }, [motionOn, sceneReady, qualityProfile, isDark, startGatePortalSequence]);

  if (!motionOn) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kyoto Torii Gate Entrance"
        className="fixed inset-0 z-[150] flex items-center justify-center bg-[#0B1020] p-6"
      >
        <img
          src={masterSrc}
          alt={
            isDark
              ? 'Moonlit Indigo Night Kyoto mountain Torii Gate with glowing stone lanterns'
              : 'Golden-hour Kyoto Japanese Sakura Torii Gate'
          }
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#f5e3d8]/25 bg-[#0B1020]/90 p-8 text-center text-white shadow-2xl">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#FF9AD5] uppercase">
            {isDark ? 'Indigo Night Kyoto · 雪桜の夜' : 'Kyoto Sakura Approach · 桜参道'}
          </p>
          <h1 className="font-display mt-3 text-3xl font-bold tracking-tight text-white">
            Tarun&apos;s Portfolio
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
  const activeBoard = MOUNTAIN_WOODEN_BOARDS[activeBoardIndex] ?? MOUNTAIN_WOODEN_BOARDS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adaptive Kyoto Mountain Torii Gate Entrance"
      className={`fixed inset-0 z-[150] select-none overflow-hidden transition-opacity duration-600 ease-out ${
        isDark ? 'bg-[#070B17]' : 'bg-[#14100f]'
      } ${phase === 'fadeout' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      {/* Synchronized Unified Reveal */}
      <div
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-out ${
          sceneReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Single-Shot Continuous Mountain Uphill Camera Stage */}
        <div ref={stageRef} className="absolute inset-0 h-full w-full will-change-transform">
          <div
            ref={dollyLayerRef}
            className="absolute -inset-6 will-change-transform"
            style={{ transformOrigin: isDark ? '58% 36%' : '50% 48%' }}
          >
            <img
              ref={exposureImgRef}
              src={masterSrc}
              alt={
                isDark
                  ? 'Upscaled Indigo Night Kyoto mountain stone stairs ascending to a glowing vermilion Torii Gate under moonlight and falling snow'
                  : 'Upscaled Kyoto golden-hour stone mountain staircase leading continuously to a vermilion wooden Torii Gate'
              }
              decoding="async"
              fetchPriority="high"
              draggable={false}
              onLoad={(e) => markSceneDecoded(e.currentTarget)}
              onError={() => setSceneReady(true)}
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* 5 Alternating Realistic Handcrafted Japanese Wooden Shrine Boards (Right -> Left -> Right -> Left -> Right) */}
          {MOUNTAIN_WOODEN_BOARDS.map((board, idx) => {
            const isRight = board.side === 'right';
            return (
              <div
                key={board.id}
                ref={(el) => {
                  boardRefs.current[idx] = el;
                }}
                aria-hidden={activeBoardIndex !== idx}
                className={`pointer-events-none absolute top-[21%] z-[4] will-change-transform sm:top-[22%] ${
                  isRight
                    ? 'right-[4%] sm:right-[7%] lg:right-[10%]'
                    : 'left-[4%] sm:left-[7%] lg:left-[10%]'
                }`}
                style={{
                  opacity: 0,
                  visibility: 'hidden',
                  transformOrigin: isRight ? 'right bottom' : 'left bottom',
                }}
              >
                <div
                  className={`relative flex flex-col items-center ${
                    isDark
                      ? 'drop-shadow-[0_22px_30px_rgba(3,7,18,0.88)]'
                      : 'drop-shadow-[0_18px_24px_rgba(14,10,8,0.72)]'
                  }`}
                >
                  {/* Warm Moonlit Lantern Halo Behind Wooden Board in Dark Mode */}
                  {isDark && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl opacity-75 blur-xl"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 25%, rgba(255, 186, 102, 0.34), rgba(255, 154, 213, 0.14) 55%, transparent 78%)',
                      }}
                    />
                  )}

                  {/* Sloped Traditional Cedar Kousatsu Roof Eave */}
                  <div
                    className="h-4 w-[246px] rounded-t-sm border-b-2 border-[#17120e] sm:h-4.5 sm:w-[276px]"
                    style={{
                      background: isDark
                        ? 'linear-gradient(180deg, #2a242c 0%, #161219 100%)'
                        : 'linear-gradient(180deg, #3c332b 0%, #201a15 100%)',
                      clipPath: 'polygon(5% 0%, 95% 0%, 100% 100%, 0% 100%)',
                    }}
                  />

                  {/* Realistic Weathered Hinoki Cedar Wooden Signboard Body */}
                  <div
                    className="relative w-[228px] border-[5px] border-[#3d291a] p-3 text-left shadow-inner sm:w-[258px] sm:p-3.5"
                    style={{
                      background: isDark
                        ? 'repeating-linear-gradient(180deg, rgba(24,14,8,0.14) 0px, rgba(24,14,8,0.14) 2px, transparent 2px, transparent 6px), linear-gradient(165deg, #c69f73 0%, #a57c50 55%, #845e39 100%)'
                        : 'repeating-linear-gradient(180deg, rgba(56,36,20,0.09) 0px, rgba(56,36,20,0.09) 2px, transparent 2px, transparent 6px), linear-gradient(165deg, #dfbe94 0%, #c69f71 55%, #a47c52 100%)',
                    }}
                  >
                    {/* Dark Iron Corner Studs */}
                    <span className="absolute top-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-[#241911]" />
                    <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#241911]" />
                    <span className="absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-[#241911]" />
                    <span className="absolute right-1.5 bottom-1.5 h-1.5 w-1.5 rounded-full bg-[#241911]" />

                    {/* Recessed Wooden Frame Holding Cute Japanese Scenery Portrait (or Tarun's Final Portrait) */}
                    <div className="relative overflow-hidden rounded-lg border-2 border-[#462d1b] bg-[#1a130f] shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]">
                      <img
                        src={board.imageSrc}
                        alt={board.imageAlt}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`h-[112px] w-full object-cover sm:h-[132px] ${
                          board.isPortrait ? 'object-top' : 'object-center'
                        }`}
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#19100b]/65 to-transparent" />
                      <span className="absolute right-1.5 bottom-1 rounded bg-[#18100c]/85 px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold tracking-wider text-[#FFD6EE]">
                        0{board.order} / 05
                      </span>
                    </div>

                    {/* Carved Ink Fact Plaque */}
                    <div className="relative mt-2.5 border-t border-[#5a3b24]/45 pt-2">
                      <p className="font-mono-num text-[10px] font-extrabold tracking-wide text-[#7c2620]">
                        {board.kicker}
                      </p>
                      <h3
                        className="mt-0.5 text-[15.5px] font-bold leading-tight text-[#1a1009] sm:text-[17px]"
                        style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                      >
                        {board.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-bold tracking-wider text-[#3b2214]">
                        {board.japaneseSubtitle}
                      </p>
                      <p className="mt-1.5 text-[11.5px] leading-snug font-medium text-[#22150c] sm:text-[12px]">
                        {board.fact}
                      </p>

                      {/* Traditional Red Hanko Seal Stamp */}
                      <span className="absolute top-2 right-0 flex h-5 w-5 items-center justify-center border border-[#98312a] bg-[#98312a]/12 text-[10px] font-bold text-[#98312a]">
                        {board.stampKanji}
                      </span>
                    </div>
                  </div>

                  {/* Twin Aged Timber Support Posts */}
                  <div className="flex w-[176px] justify-between sm:w-[196px]">
                    <div className="h-14 w-3.5 bg-gradient-to-r from-[#281b12] via-[#452e1e] to-[#1e130b] sm:h-16" />
                    <div className="h-14 w-3.5 bg-gradient-to-r from-[#281b12] via-[#452e1e] to-[#1e130b] sm:h-16" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summit Torii Gate Archway Light Bloom */}
        <div
          ref={archwayGlowRef}
          className="pointer-events-none absolute inset-0 z-[5] opacity-0"
          style={{
            background: isDark
              ? 'radial-gradient(circle at 58% 36%, rgba(255, 226, 178, 0.92) 0%, rgba(255, 154, 213, 0.48) 36%, rgba(11, 16, 32, 0) 74%)'
              : 'radial-gradient(circle at 50% 48%, rgba(255, 249, 236, 0.94) 0%, rgba(255, 224, 206, 0.52) 34%, rgba(255, 210, 200, 0) 72%)',
          }}
        />

        {/* Live Adaptive 60 FPS Kyoto Day / Indigo Night VFX Canvas */}
        <canvas
          ref={vfxCanvasRef}
          className="pointer-events-none absolute inset-0 z-[6] h-full w-full"
        />

        {/* Subtle Cinema Vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[7]"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 48%, rgba(6, 9, 20, 0.56) 100%)'
              : 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 54%, rgba(12, 10, 8, 0.42) 100%)',
          }}
        />

        {/* Minimal Top Bar with Music Selector & Skip */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 px-4 py-3.5 sm:px-8 sm:py-5 transition-opacity duration-500 ${
            showPortalBloom ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className="rounded-2xl border border-white/20 px-3.5 py-2 text-left shadow-xl backdrop-blur-sm sm:px-4"
            style={{
              backgroundColor: isDark ? 'rgba(9, 14, 30, 0.78)' : 'rgba(18, 14, 13, 0.72)',
            }}
          >
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#FF9AD5] uppercase">
              {isDark ? 'Indigo Night Kyoto · 雪桜参道' : 'Kyoto Mountain Path · 桜の参道'}
            </p>
            <p className="font-display mt-0.5 text-sm font-semibold text-white">
              Tarun&apos;s Portfolio{' '}
              <span className="hidden ml-1.5 text-xs font-normal text-[#f5dce4]/85 sm:inline">
                タルンのポートフォリオ
              </span>
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <AmbientMusicControl variant="popover" forceDark />
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[40px] rounded-xl border border-white/25 px-3.5 py-2 text-xs font-semibold tracking-wide text-white whitespace-nowrap transition-all hover:border-[#ff9ad5] hover:bg-[#ff9ad5] hover:text-[#0B1020] sm:px-4"
              style={{
                backgroundColor: isDark ? 'rgba(9, 14, 30, 0.82)' : 'rgba(18, 14, 13, 0.78)',
              }}
            >
              Skip →
            </button>
          </div>
        </div>

        {/* Clean Responsive Bottom Navigation Dock + Mobile/Tablet Forward/Back Arrows & Gyro */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-3 pb-4 sm:px-5 sm:pb-6 transition-all duration-500 ${
            showPortalBloom ? 'translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <div
            className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-white/20 px-3.5 py-3 text-white shadow-2xl backdrop-blur-md sm:px-5 sm:py-3.5"
            style={{
              backgroundColor: isDark ? 'rgba(8, 13, 28, 0.84)' : 'rgba(16, 13, 12, 0.82)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Desktop hint */}
              <div className="hidden items-center gap-1.5 text-xs text-white/90 md:flex">
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#fce5ec]">
                  Scroll
                </span>
                <span className="text-white/45">/</span>
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#fce5ec]">
                  ↑ ↓
                </span>
                <span className="ml-0.5 text-white/85">speed or rewind · Move mouse to look</span>
              </div>

              {/* Mobile & Tablet Touchscreen Forward / Backward Arrows + Gyro Look */}
              <div className="flex flex-1 items-center justify-between gap-2 md:flex-initial">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Step backward down the mountain path"
                    onPointerDown={() => {
                      touchHoldRef.current.backward = true;
                      setAutoWalk(false);
                    }}
                    onPointerUp={() => {
                      touchHoldRef.current.backward = false;
                    }}
                    onPointerLeave={() => {
                      touchHoldRef.current.backward = false;
                    }}
                    onPointerCancel={() => {
                      touchHoldRef.current.backward = false;
                    }}
                    onClick={() => stepJumpRef.current?.(-0.075)}
                    className="inline-flex h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white active:scale-95 hover:border-[#FF9AD5] hover:bg-[#FF9AD5] hover:text-[#0B1020]"
                  >
                    <span aria-hidden="true">↓</span>
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Walk forward up the mountain path"
                    onPointerDown={() => {
                      touchHoldRef.current.forward = true;
                      unlockAudioOnGesture();
                      void japaneseAmbientAudio.start();
                    }}
                    onPointerUp={() => {
                      touchHoldRef.current.forward = false;
                    }}
                    onPointerLeave={() => {
                      touchHoldRef.current.forward = false;
                    }}
                    onPointerCancel={() => {
                      touchHoldRef.current.forward = false;
                    }}
                    onClick={() => stepJumpRef.current?.(0.075)}
                    className="inline-flex h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-[#FF9AD5]/70 bg-[#FF9AD5]/20 px-3.5 text-xs font-bold text-[#FFE6F4] active:scale-95 hover:bg-[#FF9AD5] hover:text-[#0B1020]"
                  >
                    <span>Forward</span>
                    <span aria-hidden="true">↑</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {gyroState === 'needs-permission' && (
                    <button
                      type="button"
                      onClick={() => void handleRequestGyroPermission()}
                      className="inline-flex h-[44px] items-center justify-center rounded-xl border border-[#60A5FA]/60 bg-[#60A5FA]/15 px-3 text-xs font-bold text-[#DBEAFE] whitespace-nowrap hover:bg-[#60A5FA] hover:text-[#0B1020]"
                    >
                      Tilt Look
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      unlockAudioOnGesture();
                      void japaneseAmbientAudio.start();
                      setAutoWalk((v) => !v);
                    }}
                    className={`inline-flex h-[44px] items-center justify-center rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition-all ${
                      autoWalk
                        ? 'bg-[#ff9ad5] text-[#0B1020] shadow-[0_0_16px_rgba(255,154,213,0.42)]'
                        : 'border border-white/25 bg-white/10 text-white hover:border-[#ff9ad5]'
                    }`}
                  >
                    {autoWalk ? 'Pause' : 'Auto Walk'}
                  </button>
                </div>
              </div>
            </div>

            {/* Mountain Summit Ascent Bar + Current Wooden Board Milestone */}
            <div className="mt-2.5 flex items-center gap-3">
              <span className="truncate text-[11px] font-medium tracking-wide text-[#f4d8e2]/90">
                {progressPct < 94
                  ? `Board 0${activeBoard.order}/05 · ${activeBoard.title}`
                  : 'Mountain Summit Torii Gate'}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${progressPct}%`,
                    background: isDark
                      ? 'linear-gradient(90deg, #60A5FA 0%, #FF9AD5 60%, #FFF4F8 100%)'
                      : 'linear-gradient(90deg, #e9b784 0%, #f399bc 60%, #fff4f8 100%)',
                  }}
                />
              </div>
              <span className="w-12 text-right font-mono-num text-[11px] font-semibold text-white/90">
                {progressPct < 98 ? `${progressPct}%` : 'Gate'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Torii Gate Entry Portal Overlay: Warm Daylight OR Indigo Starlight + PIXELATED "WELCOME" (2.0s hold) */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500 ${
          showPortalBloom ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 48%, rgba(28, 39, 76, 0.97) 0%, rgba(16, 22, 46, 0.97) 52%, rgba(7, 11, 23, 0.99) 100%)'
            : 'radial-gradient(circle at 50% 48%, rgba(255, 250, 245, 0.97) 0%, rgba(255, 206, 222, 0.94) 48%, rgba(22, 14, 16, 0.96) 100%)',
        }}
      >
        <div
          className={`flex flex-col items-center transition-all duration-500 ease-out ${
            showPixelWelcome ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
          }`}
        >
          <div
            className={`rounded-2xl border-2 px-7 py-5 sm:px-10 sm:py-7 ${
              isDark
                ? 'border-[#FF9AD5] bg-[#0B1020] shadow-[6px_6px_0_#FF9AD5]'
                : 'border-[#0A0A0A] bg-[#0A0A0A] shadow-[6px_6px_0_#FF9AD5]'
            }`}
          >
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

          <p
            className={`mt-5 font-mono text-xs font-bold tracking-[0.26em] uppercase ${
              isDark ? 'text-[#FFE6F4]' : 'text-[#0A0A0A]'
            }`}
          >
            ようこそ · ENTERING PORTFOLIO
          </p>
        </div>
      </div>
    </div>
  );
};
