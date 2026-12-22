import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import kyotoTorii1080p from '../assets/images/kyoto_torii_1080p.webp';
import kyotoTorii2k from '../assets/images/kyoto_torii_2k.webp';
import kyotoTorii4k from '../assets/images/kyoto_torii_4k.webp';
import sakuraBoughLeftImg from '../assets/images/sakura_bough_left.webp';
import sakuraBoughRightImg from '../assets/images/sakura_bough_right.webp';
import {
  resolveDisplayQualityProfile,
  type DisplayQualityTier,
} from '../utils/displayQuality';
import {
  getPerformanceTier,
  subscribePerformanceTier,
  type PerfTier,
} from '../utils/performanceTier';
import {
  loadSavedSoundLevel,
  playEnvelopeOpen,
  unlockAudioOnGesture,
} from '../utils/chiptuneAudio';
import { japaneseAmbientAudio } from '../utils/japaneseAmbientAudio';
import { triggerNeuronWave } from '../utils/neuronWave';
import {
  createKyotoBirdFlocks,
  drawRealisticFlockBird,
  stepKyotoBirdFlocks,
  type RealisticFlockBird,
} from '../utils/realisticBirds';
import {
  createSakuraSwirlBurst,
  createStratifiedNaturePool,
  drawRealisticBlossom,
  drawRealisticNatureParticle,
  drawRealisticPetal,
  stepAndDrawSakuraSwirlBurst,
  stepNaturePool,
  type NatureSpawnConfig,
  type RealisticNatureParticle,
  type SakuraSwirlParticle,
} from '../utils/realisticNatureParticles';
import { AmbientMusicControl } from './AmbientMusicControl';

interface ToriiGateIntro3DProps {
  motionOn: boolean;
  /** Keeps the iconic wooden-board front-of-gate scene identical while adding snowfall in Dark Mode */
  isDark: boolean;
  /** Fired right as the luminous Welcome Broadcast starts its 960ms crossfade into the portfolio */
  onRevealPortfolio?: () => void;
  onComplete: () => void;
}

type PortalPhase = 'walking' | 'entering' | 'welcome' | 'fadeout';

interface AtmosphericMote {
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

interface KomorebiPatch {
  xRatio: number;
  yRatio: number;
  rx: number;
  ry: number;
  angle: number;
  phase: number;
  speed: number;
  alpha: number;
}

interface BranchShedPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  flipPhase: number;
  flipSpeed: number;
  isBlossom: boolean;
  toneIndex: number;
  life: number;
  maxLife: number;
}

/** Unified front-of-gate Kyoto wooden-board scene (Tarun's Portfolio) across Light & Dark themes */
const FRONT_GATE_TORII_MASTERS: Record<DisplayQualityTier, string> = {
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
 * Photorealistic overhanging Japanese cherry blossom bough cutout with graceful
 * decode reveal and zero-broken-image resilience.
 */
const PhotographicSakuraBough: React.FC<{
  side: 'left' | 'right';
  isDark: boolean;
  isDepthLayer?: boolean;
  leanFilter?: boolean;
}> = ({ side, isDark, isDepthLayer = false, leanFilter = false }) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = side === 'left' ? sakuraBoughLeftImg : sakuraBoughRightImg;

  if (failed) return null;

  // Skip costly per-frame blur/drop-shadow compositing on lite & balanced hardware
  const toneFilter = leanFilter
    ? isDark
      ? 'brightness(0.88) saturate(1.04)'
      : 'brightness(1.03) saturate(1.05)'
    : isDepthLayer
      ? isDark
        ? 'brightness(0.74) contrast(1.02) saturate(0.95) blur(2px)'
        : 'brightness(0.96) contrast(0.98) saturate(1.02) blur(1.8px)'
      : isDark
        ? 'brightness(0.86) contrast(1.06) saturate(1.06) drop-shadow(0 18px 26px rgba(6, 8, 22, 0.5))'
        : 'brightness(1.04) contrast(1.04) saturate(1.08) drop-shadow(0 16px 24px rgba(32, 16, 22, 0.28))';

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      draggable={false}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`h-full w-full object-contain transition-opacity duration-700 ease-out ${
        side === 'left' ? 'object-left-top' : 'object-right-top'
      } ${loaded ? 'opacity-100' : 'opacity-0'}`}
      style={{ filter: toneFilter }}
    />
  );
};

export const ToriiGateIntro3D: React.FC<ToriiGateIntro3DProps> = ({
  motionOn,
  isDark,
  onRevealPortfolio,
  onComplete,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const onRevealRef = useRef(onRevealPortfolio);
  onRevealRef.current = onRevealPortfolio;

  const isDarkRef = useRef<boolean>(isDark);
  isDarkRef.current = isDark;

  const [perfTier, setPerfTier] = useState<PerfTier>(() => getPerformanceTier());
  const isLiteTier = perfTier === 'lite';
  const isFullTier = perfTier === 'full';

  useEffect(() => subscribePerformanceTier((next) => setPerfTier(next)), []);

  const qualityProfile = useMemo(() => resolveDisplayQualityProfile(), []);
  const masterSrc = FRONT_GATE_TORII_MASTERS[qualityProfile.tier];

  // Direct DOM refs for zero-React-rerender locked 60 FPS GPU camera transforms
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dollyLayerRef = useRef<HTMLDivElement | null>(null);
  const exposureImgRef = useRef<HTMLImageElement | null>(null);
  const leftBoughRef = useRef<HTMLDivElement | null>(null);
  const rightBoughRef = useRef<HTMLDivElement | null>(null);
  const leftDepthBoughRef = useRef<HTMLDivElement | null>(null);
  const rightDepthBoughRef = useRef<HTMLDivElement | null>(null);
  const archwayGlowRef = useRef<HTMLDivElement | null>(null);
  const portalOverlayRef = useRef<HTMLDivElement | null>(null);
  const vfxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<PortalPhase>('walking');
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [autoWalk, setAutoWalk] = useState<boolean>(false);
  const [gyroState, setGyroState] = useState<'idle' | 'active' | 'needs-permission'>('idle');
  const [clickRipple, setClickRipple] = useState<{ x: number; y: number; id: number } | null>(null);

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
  const kickWalkRef = useRef<(() => void) | null>(null);
  const triggerSwirlBurstRef = useRef<(() => void) | null>(null);
  const portalTimersRef = useRef<number[]>([]);
  const rippleTimerRef = useRef<number | null>(null);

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
    }, 2800);

    return () => {
      alive = false;
      window.clearTimeout(safetyTimer);
    };
  }, [markSceneDecoded, masterSrc]);

  // Lock background page scroll while walking; release right when fadeout crossfade begins
  useEffect(() => {
    if (phase === 'fadeout') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Ensure ambient audio auto-unlocks smoothly on first interaction without ever restarting once playing
  const ensureAudioUnlockedOnce = useCallback(() => {
    unlockAudioOnGesture();
    const st = japaneseAmbientAudio.getState();
    if (!st.muted && !st.isPlaying) {
      void japaneseAmbientAudio.start();
    }
  }, []);

  // Calibrated Gyroscope Look-Around (Mobile & Tablet)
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

  const startStepButtonHold = useCallback(
    (dir: 'forward' | 'backward') => {
      if (buttonHoldTimerRef.current !== null) {
        window.clearTimeout(buttonHoldTimerRef.current);
        buttonHoldTimerRef.current = null;
      }
      buttonDidHoldRef.current = false;
      ensureAudioUnlockedOnce();
      if (dir === 'backward') {
        setAutoWalk(false);
      }
      buttonHoldTimerRef.current = window.setTimeout(() => {
        buttonDidHoldRef.current = true;
        touchHoldRef.current[dir] = true;
      }, 150);
    },
    [ensureAudioUnlockedOnce]
  );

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
        stepJumpRef.current?.(dir === 'forward' ? 0.22 : -0.18);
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
    ensureAudioUnlockedOnce();
    onRevealRef.current?.();
    triggerNeuronWave({ variant: 'page', accent: '#FF9AD5' });
    onCompleteRef.current();
  }, [clearPortalTimers, ensureAudioUnlockedOnce]);

  /**
   * Seamless zero-cut gate passage with a crisp 2.0-second Welcome Broadcast hold:
   * 1. 0ms–220ms    : Fast archway bloom + opening sakura swirl burst
   * 2. 220ms–2220ms : Full 2.0s Welcome Broadcast with tightened line reveals,
   *                   expanding Kintsugi divider, and mid-hold swirl burst at 1120ms
   * 3. 2220ms–3200ms: Fires onRevealPortfolio() to start the Hero's staggered rise underneath
   *                   while the luminous Welcome Broadcast dissolves smoothly over 960ms
   */
  const startGatePortalSequence = useCallback(() => {
    if (phaseRef.current !== 'walking') return;
    phaseRef.current = 'entering';
    setPhase('entering');
    setProgressPct(100);
    setAutoWalk(false);

    ensureAudioUnlockedOnce();
    playEnvelopeOpen(loadSavedSoundLevel());
    triggerSwirlBurstRef.current?.();

    // Enter full Welcome Broadcast briskly so total walk -> welcome completes right at ~2s
    const t1 = window.setTimeout(() => {
      phaseRef.current = 'welcome';
      setPhase('welcome');
      triggerSwirlBurstRef.current?.();
    }, 220);

    // Gentle sakura swirl wave midway through the 2-second showcase
    const t1b = window.setTimeout(() => {
      triggerSwirlBurstRef.current?.();
    }, 1120);

    // Hold full Welcome Broadcast for exactly 2.0 seconds (220ms -> 2220ms) before starting smooth crossfade
    const t2 = window.setTimeout(() => {
      phaseRef.current = 'fadeout';
      setPhase('fadeout');
      onRevealRef.current?.();
    }, 2220);

    // Unmount cleanly only after the 960ms crossfade has fully settled to opacity 0
    const t3 = window.setTimeout(() => {
      onCompleteRef.current();
    }, 3200);

    portalTimersRef.current.push(t1, t1b, t2, t3);
  }, [ensureAudioUnlockedOnce]);

  const showRipple = useCallback((clientX: number, clientY: number) => {
    if (rippleTimerRef.current !== null) {
      window.clearTimeout(rippleTimerRef.current);
      rippleTimerRef.current = null;
    }
    setClickRipple({ x: clientX, y: clientY, id: Date.now() });
    rippleTimerRef.current = window.setTimeout(() => {
      setClickRipple(null);
      rippleTimerRef.current = null;
    }, 520);
  }, []);

  const startGateWalk = useCallback(
    (clientX?: number, clientY?: number) => {
      if (phaseRef.current !== 'walking') return;
      ensureAudioUnlockedOnce();
      if (typeof clientX === 'number' && typeof clientY === 'number') {
        showRipple(clientX, clientY);
      }
      if (!autoWalkRef.current) {
        autoWalkRef.current = true;
        setAutoWalk(true);
        kickWalkRef.current?.();
        triggerSwirlBurstRef.current?.();
      } else {
        kickWalkRef.current?.();
      }
    },
    [ensureAudioUnlockedOnce, showRipple]
  );

  // Track pointer origin on the full-scene hit-zone so drags never misfire while any click/tap starts walking reliably
  const gatePointerOriginRef = useRef<{ x: number; y: number; dragged: boolean }>({
    x: 0,
    y: 0,
    dragged: false,
  });

  const handleGateZonePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    gatePointerOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      dragged: false,
    };
  }, []);

  const handleGateZonePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const origin = gatePointerOriginRef.current;
    if (!origin.dragged && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 22) {
      origin.dragged = true;
    }
  }, []);

  const handleGateZoneClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const wasDragged = gatePointerOriginRef.current.dragged;
      gatePointerOriginRef.current.dragged = false;
      if (wasDragged) return;
      startGateWalk(e.clientX, e.clientY);
    },
    [startGateWalk]
  );

  const handleGateZoneKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startGateWalk(window.innerWidth * 0.5, window.innerHeight * 0.48);
      }
    },
    [startGateWalk]
  );

  useEffect(() => {
    const onKeyEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSkip();
    };
    window.addEventListener('keydown', onKeyEsc);
    return () => window.removeEventListener('keydown', onKeyEsc);
  }, [handleSkip]);

  useEffect(() => {
    return () => {
      clearPortalTimers();
      if (rippleTimerRef.current !== null) {
        window.clearTimeout(rippleTimerRef.current);
        rippleTimerRef.current = null;
      }
    };
  }, [clearPortalTimers]);

  // Unified Front-of-Gate Kyoto 60 FPS Cinema, Parallax, Realistic Nature & Smooth Portal Engine
  // NOTE: Omits `isDark` from deps so toggling Dark/Light adds/removes snowfall seamlessly
  // without ever interrupting walk progress or camera motion!
  useEffect(() => {
    if (!motionOn || !sceneReady) return;
    const canvas = vfxCanvasRef.current;
    const burstCanvas = burstCanvasRef.current;
    if (!canvas || !burstCanvas) return;
    const ctx = canvas.getContext('2d');
    const burstCtx = burstCanvas.getContext('2d');
    if (!ctx || !burstCtx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let activeTier: PerfTier = getPerformanceTier();
    let isLite = activeTier === 'lite';
    let isBalanced = activeTier === 'balanced';
    let leanFallback = false;
    let burstCanvasDirty = false;
    let lastVfxDrawAt = 0;

    const getEffectiveVfxScale = () => {
      // Soft atmospheric canvas runs at 0.75x on lite hardware (44% lower pixel fill-rate, silky smooth!)
      if (isLite || leanFallback) return 0.75;
      if (isBalanced) return Math.min(window.devicePixelRatio || 1, 1.15);
      return Math.min(window.devicePixelRatio || 1, qualityProfile.maxDpr);
    };

    const getEffectiveBurstDpr = () => {
      if (isLite || leanFallback) return 1;
      if (isBalanced) return Math.min(window.devicePixelRatio || 1, 1.25);
      return Math.min(window.devicePixelRatio || 1, qualityProfile.maxDpr);
    };

    let dpr = getEffectiveVfxScale();

    let natureConfig: NatureSpawnConfig;
    let naturePool: RealisticNatureParticle[] = [];
    let swirlBurst: SakuraSwirlParticle[] = [];
    let flockBirds: RealisticFlockBird[] = [];
    const branchShedPetals: BranchShedPetal[] = [];
    let lastDarkSnapshot = isDarkRef.current;

    // Pre-rendered static atmosphere cache (mist + golden sunbeams) for lite/balanced tiers:
    // eliminates multiple per-frame radial/linear gradient allocations & screen blend passes!
    const atmoCacheCanvas = document.createElement('canvas');
    const atmoCacheCtx = atmoCacheCanvas.getContext('2d');
    let atmoCacheReady = false;

    const rebuildAtmoCache = (w: number, h: number) => {
      if (!atmoCacheCtx) return;
      const cacheScale = 0.5;
      const cw = Math.max(1, Math.round(w * cacheScale));
      const ch = Math.max(1, Math.round(h * cacheScale));
      atmoCacheCanvas.width = cw;
      atmoCacheCanvas.height = ch;
      atmoCacheCtx.setTransform(cacheScale, 0, 0, cacheScale, 0, 0);
      atmoCacheCtx.clearRect(0, 0, w, h);

      // Soft valley mist glow
      const mistGrad = atmoCacheCtx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.44, w * 0.34);
      mistGrad.addColorStop(0, 'rgba(255, 245, 226, 0.14)');
      mistGrad.addColorStop(0.55, 'rgba(255, 222, 210, 0.065)');
      mistGrad.addColorStop(1, 'rgba(255, 215, 204, 0)');
      atmoCacheCtx.fillStyle = mistGrad;
      atmoCacheCtx.fillRect(0, 0, w, h);

      // Warm golden canopy sunbeams
      const originX = w * 0.5;
      const originY = h * 0.06;
      const rays = [
        { angle: 0.34, spread: 0.115, lenMul: 0.96, alpha: 0.1 },
        { angle: 0.12, spread: 0.088, lenMul: 0.9, alpha: 0.085 },
        { angle: -0.18, spread: 0.105, lenMul: 0.88, alpha: 0.075 },
      ];
      for (let i = 0; i < rays.length; i += 1) {
        const r = rays[i];
        const len = h * r.lenMul;
        const x1 = originX + Math.sin(r.angle - r.spread) * len;
        const y1 = originY + Math.cos(r.angle - r.spread) * len;
        const x2 = originX + Math.sin(r.angle + r.spread) * len;
        const y2 = originY + Math.cos(r.angle + r.spread) * len;
        const grad = atmoCacheCtx.createLinearGradient(originX, originY, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
        grad.addColorStop(0, `rgba(255, 245, 214, ${(r.alpha * 1.3).toFixed(4)})`);
        grad.addColorStop(0.5, `rgba(255, 218, 194, ${(r.alpha * 0.6).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(255, 198, 208, 0)');
        atmoCacheCtx.fillStyle = grad;
        atmoCacheCtx.beginPath();
        atmoCacheCtx.moveTo(originX, originY);
        atmoCacheCtx.lineTo(x1, y1);
        atmoCacheCtx.lineTo(x2, y2);
        atmoCacheCtx.closePath();
        atmoCacheCtx.fill();
      }
      atmoCacheReady = true;
    };

    const buildIntroNatureConfig = (w: number, h: number, darkNow: boolean): NatureSpawnConfig => {
      const tierCap = isLite || leanFallback ? 32 : isBalanced ? 78 : 260;
      const tierMin = isLite || leanFallback ? 16 : isBalanced ? 36 : 112;
      const base = Math.round(qualityProfile.petalCount * 0.92);
      const totalCount = clamp(darkNow ? Math.round(base * 1.12) : base, tierMin, tierCap);
      return {
        width: w,
        height: h,
        totalCount,
        isDark: darkNow,
        // Realistic sakura petals, 5-petal blooms & emerald leaves + snowfall added in Dark Mode
        includeSnow: darkNow,
        snowRatio: darkNow ? 0.46 : 0,
        windDir: 1,
        sizeScale: isLite || leanFallback ? 1.18 : isBalanced ? 1.08 : 1.05,
        alphaScale: darkNow ? 0.94 : 0.9,
        enableBokeh: !(isLite || leanFallback || isBalanced),
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = getEffectiveVfxScale();
      const burstDpr = getEffectiveBurstDpr();

      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      burstCanvas.width = Math.max(1, Math.round(width * burstDpr));
      burstCanvas.height = Math.max(1, Math.round(height * burstDpr));
      burstCanvas.style.width = `${width}px`;
      burstCanvas.style.height = `${height}px`;
      burstCtx.setTransform(burstDpr, 0, 0, burstDpr, 0, 0);
      burstCanvasDirty = false;

      if (isLite || isBalanced || leanFallback) {
        rebuildAtmoCache(width, height);
      }

      natureConfig = buildIntroNatureConfig(width, height, isDarkRef.current);
      naturePool = createStratifiedNaturePool(natureConfig);
      flockBirds = createKyotoBirdFlocks(
        width,
        height,
        isLite || leanFallback
          ? Math.min(3, qualityProfile.birdCount)
          : isBalanced
            ? Math.min(5, qualityProfile.birdCount)
            : Math.max(8, qualityProfile.birdCount + 1)
      );
    };
    resize();

    // Set clean static grading filter on lite/balanced so the browser never recomposites a full-screen filter 60x/s
    if ((isLite || isBalanced) && exposureImgRef.current) {
      exposureImgRef.current.style.filter = 'contrast(1.05) saturate(1.14)';
    }

    triggerSwirlBurstRef.current = () => {
      const firstCount = isLite || leanFallback ? 22 : isBalanced ? 46 : 96;
      const followCount = isLite || leanFallback ? 12 : isBalanced ? 26 : 52;
      const maxSwirl = isLite || leanFallback ? 36 : isBalanced ? 74 : 165;
      const nextWave = createSakuraSwirlBurst(
        swirlBurst.length > 0 ? followCount : firstCount,
        isDarkRef.current
      );
      swirlBurst = swirlBurst.length > maxSwirl ? nextWave : [...swirlBurst, ...nextWave];
      burstCanvasDirty = true;
    };

    // Subtle 35mm cinema grain tile (strictly on full tier for maximum clarity & zero overdraw on low-end GPUs)
    let grainPattern: CanvasPattern | null = null;
    if (qualityProfile.grainAlpha > 0 && !isLite && !isBalanced) {
      const grainTile = document.createElement('canvas');
      grainTile.width = 128;
      grainTile.height = 128;
      const gCtx = grainTile.getContext('2d');
      if (gCtx) {
        const imgData = gCtx.createImageData(128, 128);
        for (let i = 0; i < imgData.data.length; i += 4) {
          const v = Math.floor(118 + Math.random() * 40);
          imgData.data[i] = v;
          imgData.data[i + 1] = v - 2;
          imgData.data[i + 2] = v - 4;
          imgData.data[i + 3] = Math.min(9, qualityProfile.grainAlpha);
        }
        gCtx.putImageData(imgData, 0, 0);
        grainPattern = ctx.createPattern(grainTile, 'repeat');
      }
    }

    // Dynamically adjust internal buffers if the hardware watchdog drops tier mid-walk (preserves walk progress!)
    const unsubTier = subscribePerformanceTier((nextTier) => {
      activeTier = nextTier;
      isLite = nextTier === 'lite';
      isBalanced = nextTier === 'balanced';
      if (isLite || isBalanced) {
        grainPattern = null;
        if (exposureImgRef.current) {
          exposureImgRef.current.style.filter = 'contrast(1.05) saturate(1.14)';
        }
      }
      resize();
    });

    // Komorebi (木漏れ日) organic sun-dappled canopy light patches swaying with overhead boughs
    const komorebiPatches: KomorebiPatch[] = [
      { xRatio: 0.14, yRatio: 0.22, rx: 145, ry: 82, angle: 0.32, phase: 0.2, speed: 0.72, alpha: 0.088 },
      { xRatio: 0.34, yRatio: 0.17, rx: 120, ry: 68, angle: -0.24, phase: 1.5, speed: 0.64, alpha: 0.072 },
      { xRatio: 0.68, yRatio: 0.18, rx: 138, ry: 74, angle: 0.28, phase: 2.7, speed: 0.69, alpha: 0.078 },
      { xRatio: 0.85, yRatio: 0.25, rx: 152, ry: 84, angle: -0.35, phase: 3.9, speed: 0.76, alpha: 0.084 },
      { xRatio: 0.24, yRatio: 0.54, rx: 170, ry: 78, angle: 0.18, phase: 4.8, speed: 0.58, alpha: 0.056 },
      { xRatio: 0.76, yRatio: 0.56, rx: 165, ry: 74, angle: -0.21, phase: 5.6, speed: 0.62, alpha: 0.054 },
    ];

    // Floating sunlit pollen motes
    const motes: AtmosphericMote[] = Array.from({ length: qualityProfile.dustCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 8,
      vy: -(4 + Math.random() * 10),
      radius: 1.0 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.2 + Math.random() * 0.34,
    }));

    // Drifting mountain valley mist wisps
    const mistWisps: MistWisp[] = Array.from({ length: qualityProfile.mistLayers }, (_, i) => ({
      x: width * (0.28 + (i / Math.max(1, qualityProfile.mistLayers)) * 0.44),
      y: height * (0.38 + (i % 3) * 0.07),
      rx: width * (0.16 + (i % 2) * 0.07),
      ry: height * (0.052 + (i % 2) * 0.024),
      vx: (i % 2 === 0 ? 1 : -1) * (6.0 + i * 2.2),
      phase: i * 1.9,
      alpha: 0.072 + (i % 2) * 0.025,
    }));

    const allRayConfigs = [
      { angle: 0.36, spread: 0.115, lenMul: 0.98, alpha: 0.088 },
      { angle: 0.15, spread: 0.088, lenMul: 0.92, alpha: 0.074 },
      { angle: -0.18, spread: 0.105, lenMul: 0.9, alpha: 0.066 },
      { angle: 0.02, spread: 0.078, lenMul: 0.88, alpha: 0.068 },
      { angle: -0.35, spread: 0.095, lenMul: 0.94, alpha: 0.054 },
    ];
    const activeRays = allRayConfigs.slice(0, qualityProfile.rayCount);

    let shedCooldown = 0;

    let targetProgress = 0;
    let currentProgress = 0;
    let wheelVelProgress = 0;
    let swipeVelProgress = 0;
    let keyForwardVel = 0;
    let targetPanX = 0;
    let currentPanX = 0;
    let mouseTargetX = 0;
    let mouseTargetY = 0;
    let lookX = 0;
    let lookY = 0;
    let walkBobPhase = 0;
    let portalZoomBoost = 0;
    let portalVeilAlpha = 0;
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
      ensureAudioUnlockedOnce();
      swipeVelProgress = 0;
      wheelVelProgress = 0;
      if (delta < 0 && autoWalkRef.current) {
        setAutoWalk(false);
      }
      targetProgress = clamp(targetProgress + delta, 0, 1);
    };

    kickWalkRef.current = () => {
      if (phaseRef.current !== 'walking') return;
      swipeVelProgress = 0;
      wheelVelProgress = 0;
      targetProgress = clamp(Math.max(targetProgress, 0.08), 0, 1);
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'walking') return;
      e.preventDefault();
      ensureAudioUnlockedOnce();
      swipeVelProgress = 0;

      const normalizedDelta =
        e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 420 : e.deltaY;
      const impulse = clamp(normalizedDelta, -180, 180) * 0.00145;

      if (impulse < -0.004 && autoWalkRef.current) {
        setAutoWalk(false);
      }

      targetProgress = clamp(targetProgress + impulse * 0.65, 0, 1);
      wheelVelProgress = clamp(wheelVelProgress + impulse * 2.35, -0.78, 0.95);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'walking') return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;

      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        keys.forward = true;
        swipeVelProgress = 0;
        wheelVelProgress = 0;
        ensureAudioUnlockedOnce();
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        keys.backward = true;
        swipeVelProgress = 0;
        wheelVelProgress = 0;
        if (autoWalkRef.current) setAutoWalk(false);
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        keys.left = true;
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        keys.right = true;
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        ensureAudioUnlockedOnce();
        setAutoWalk((v) => !v);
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

    // Native-feeling inertial mobile & tablet touch physics with HUD isolation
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
      wheelVelProgress = 0;

      ensureAudioUnlockedOnce();
    };

    const onTouchMove = (e: Event) => {
      const te = e as TouchEvent;
      if (phaseRef.current !== 'walking' || activeTouchId === null) return;
      const t = findTrackedTouch(te.touches);
      if (!t) return;

      const now = performance.now();
      const dtMs = Math.max(4, now - lastTouchTime);
      const totalDx = t.clientX - touchOriginX;
      const totalDy = touchOriginY - t.clientY;
      const stepDx = lastTouchX - t.clientX;
      const stepDy = lastTouchY - t.clientY;

      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      lastTouchTime = now;

      if (touchAxisLock === 'none') {
        const dist = Math.hypot(totalDx, totalDy);
        // Allow crisp taps without calling preventDefault on 1-7px finger jitter
        if (dist < 8) return;
        touchAxisLock = Math.abs(totalDy) >= Math.abs(totalDx) * 0.78 ? 'walk' : 'pan';
      }

      if (te.cancelable) te.preventDefault();

      const normScale = 1 / Math.max(420, Math.min(height * 0.72, 680));

      if (touchAxisLock === 'walk') {
        const progressDelta = stepDy * normScale;
        if (progressDelta < -0.004 && autoWalkRef.current) {
          setAutoWalk(false);
        }
        targetProgress = clamp(targetProgress + progressDelta, 0, 1);

        const instVel = (progressDelta / dtMs) * 1000;
        recentVelY = recentVelY * 0.55 + clamp(instVel, -1.35, 1.45) * 0.45;

        if (!gyroTargetRef.current.active) {
          targetPanX = clamp(targetPanX - stepDx * 0.08, -42, 42);
        }
      } else if (!gyroTargetRef.current.active) {
        targetPanX = clamp(targetPanX - stepDx * 0.3, -52, 52);
        const subtleWalk = stepDy * normScale * 0.25;
        targetProgress = clamp(targetProgress + subtleWalk, 0, 1);
      }
    };

    const finishTouch = (e: Event) => {
      const te = e as TouchEvent;
      if (activeTouchId === null) return;
      const ended = findTrackedTouch(te.changedTouches);
      if (!ended && te.touches.length > 0) return;

      const wasCleanTap = touchAxisLock === 'none' && !isInsideHudControl(te.target);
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

      // Guarantee mobile/tablet taps on the gate, wooden board, or inside the gate start walking immediately
      if (wasCleanTap && phaseRef.current === 'walking') {
        startGateWalk(ended?.clientX, ended?.clientY);
      }
    };

    const resetHeldControls = () => {
      keys.forward = false;
      keys.backward = false;
      keys.left = false;
      keys.right = false;
      touchHoldRef.current.forward = false;
      touchHoldRef.current.backward = false;
      keyForwardVel = 0;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', resetHeldControls);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    touchTargetEl.addEventListener('touchstart', onTouchStart, { passive: true });
    touchTargetEl.addEventListener('touchmove', onTouchMove, { passive: false });
    touchTargetEl.addEventListener('touchend', finishTouch, { passive: true });
    touchTargetEl.addEventListener('touchcancel', finishTouch, { passive: true });
    window.addEventListener('resize', resize);

    let rafId = 0;
    let isDisposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let slowFrameStrikes = 0;

    const tick = (now: number) => {
      if (isDisposed || document.hidden) {
        rafId = 0;
        return;
      }
      const rawDtMs = now - lastTime;
      const dt = Math.min(rawDtMs / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const darkNow = isDarkRef.current;
      if (darkNow !== lastDarkSnapshot) {
        lastDarkSnapshot = darkNow;
        natureConfig = buildIntroNatureConfig(width, height, darkNow);
        naturePool = createStratifiedNaturePool(natureConfig);
      }

      if (rawDtMs > 0 && rawDtMs < 140) {
        rollingFrameMs = rollingFrameMs * 0.9 + rawDtMs * 0.1;
        guardCheckCounter += 1;
        if (guardCheckCounter >= 32) {
          guardCheckCounter = 0;
          if (rollingFrameMs > 28) {
            slowFrameStrikes += 1;
            const floorLen = Math.max(20, qualityProfile.minPetalCount);
            if (naturePool.length > floorLen) {
              naturePool.length = Math.max(floorLen, Math.round(naturePool.length * 0.72));
            }
            if (slowFrameStrikes >= 2 && !leanFallback) {
              leanFallback = true;
              grainPattern = null;
              if (exposureImgRef.current) {
                exposureImgRef.current.style.filter = 'contrast(1.05) saturate(1.14)';
              }
              if (dpr > 1) {
                resize();
              }
            }
          } else {
            slowFrameStrikes = Math.max(0, slowFrameStrikes - 1);
          }
        }
      }

      // 1. Brisk Cinematic Uphill Walking Kinematics (Auto-Walk completes 0 -> Welcome in ~2.0s)
      if (phaseRef.current === 'walking') {
        const fastAutoRate = 0.58;
        const maxKeyRate = 0.54;

        const holdingForward = keys.forward || touchHoldRef.current.forward;
        const holdingBackward = keys.backward || touchHoldRef.current.backward;

        const desiredKeyVel = holdingForward ? maxKeyRate : holdingBackward ? -maxKeyRate : 0;
        keyForwardVel = lerp(keyForwardVel, desiredKeyVel, 1 - Math.exp(-12.5 * dt));

        if (Math.abs(keyForwardVel) > 0.001) {
          targetProgress = clamp(targetProgress + keyForwardVel * dt, 0, 1);
        }

        if (Math.abs(wheelVelProgress) > 0.001) {
          targetProgress = clamp(targetProgress + wheelVelProgress * dt, 0, 1);
          wheelVelProgress *= Math.exp(-5.0 * dt);
          if (targetProgress <= 0 || targetProgress >= 1) wheelVelProgress = 0;
        }

        if (!isTouchDragging && Math.abs(swipeVelProgress) > 0.002) {
          targetProgress = clamp(targetProgress + swipeVelProgress * dt, 0, 1);
          swipeVelProgress *= Math.exp(-3.8 * dt);
          if (targetProgress <= 0 || targetProgress >= 1) swipeVelProgress = 0;
        }

        if (autoWalkRef.current && !holdingBackward) {
          targetProgress = clamp(targetProgress + fastAutoRate * dt, 0, 1);
        }

        if (keys.left) {
          targetPanX = clamp(targetPanX + 104 * dt, -48, 48);
        }
        if (keys.right) {
          targetPanX = clamp(targetPanX - 104 * dt, -48, 48);
        }

        if (!isTouchDragging && !keys.left && !keys.right && Math.abs(targetPanX) > 0.1) {
          targetPanX = lerp(targetPanX, 0, 1 - Math.exp(-2.2 * dt));
        }

        const prevProg = currentProgress;
        const damp = 1 - Math.exp(-(isTouchDragging ? 13.0 : autoWalkRef.current ? 11.8 : 9.4) * dt);
        currentProgress = lerp(currentProgress, targetProgress, damp);
        currentPanX = lerp(currentPanX, targetPanX, damp);

        const speed = Math.abs(currentProgress - prevProg) / Math.max(dt, 0.001);
        if (speed > 0.003) {
          walkBobPhase += dt * Math.min(13.5, 4.4 + speed * 18);
        }

        const pct = Math.round(clamp(currentProgress * 100, 0, 100));
        // Throttle React progressPct state updates (~4% steps) to cut re-renders by ~75% during walk
        if (
          pct !== lastReportedPct &&
          (pct === 0 || pct >= 95 || Math.abs(pct - lastReportedPct) >= 4)
        ) {
          lastReportedPct = pct;
          setProgressPct(pct);
        }

        if (currentProgress >= 0.955) {
          startGatePortalSequence();
        }
      } else {
        // Brisk uninterrupted glide right through the vermilion Torii pillars into the Welcome Broadcast
        const portalDamp = 1 - Math.exp(-5.4 * dt);
        currentProgress = lerp(currentProgress, 1.0, portalDamp);
        portalZoomBoost = lerp(portalZoomBoost, 1.02, 1 - Math.exp(-4.4 * dt));
        currentPanX = lerp(currentPanX, 0, portalDamp);
      }

      // Smooth continuous portal veil alpha (eliminates any jump or cut between gate & welcome)
      const targetVeilAlpha =
        phaseRef.current === 'walking'
          ? smoothstep(0.84, 0.99, currentProgress) * 0.42
          : 1.0;
      portalVeilAlpha = lerp(portalVeilAlpha, targetVeilAlpha, 1 - Math.exp(-5.2 * dt));
      if (portalOverlayRef.current) {
        portalOverlayRef.current.style.opacity = clamp(portalVeilAlpha, 0, 1).toFixed(4);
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
              Math.abs(targetProgress - currentProgress) * 16 +
                Math.abs(keyForwardVel) * 3.2 +
                (autoWalkRef.current ? 0.36 : 0),
              0,
              1
            )
          : 0;

      const gimbalX = Math.sin(elapsed * 0.62) * 1.4 + Math.cos(elapsed * 1.08) * 0.62;
      const gimbalY = Math.cos(elapsed * 0.5) * 1.1 + Math.sin(elapsed * 0.88) * 0.52;
      const stepWave = Math.sin(walkBobPhase) + 0.24 * Math.sin(walkBobPhase * 2);
      const walkBobY = stepWave * 3.3 * walkEnergy;
      const walkRoll = Math.cos(walkBobPhase * 0.5) * 0.18 * walkEnergy;

      // 2. Front-of-Gate Straight Approach Dolly Through the Vermilion Archway (50% 46%)
      const summitScale =
        1.015 * Math.pow(2.68, Math.pow(currentProgress, 1.22)) + portalZoomBoost;
      const dollyTx = -lookX * (18 + currentProgress * 11) + currentPanX + gimbalX;
      const uphillLiftY = currentProgress * 22 - 4;
      const dollyTy = -lookY * 11 + walkBobY + gimbalY + uphillLiftY;

      const useLeanFx = isLite || leanFallback;

      if (stageRef.current) {
        if (useLeanFx) {
          stageRef.current.style.transform = 'none';
        } else {
          stageRef.current.style.transform = `perspective(1350px) rotateY(${(-lookX * 2.2).toFixed(
            3
          )}deg) rotateX(${(lookY * 1.4).toFixed(3)}deg) rotateZ(${walkRoll.toFixed(3)}deg)`;
        }
      }

      if (dollyLayerRef.current) {
        dollyLayerRef.current.style.transform = `translate3d(${dollyTx.toFixed(2)}px, ${dollyTy.toFixed(
          2
        )}px, 0) scale(${summitScale.toFixed(4)})`;
      }

      // Vibrant Real-World Exposure & Natural Daylight Grading
      // Per-frame filter recompositing only runs on full tier so low-end/mid GPUs stay locked at 60fps
      if (!useLeanFx && !isBalanced && exposureImgRef.current) {
        const canopyDapple = Math.sin(elapsed * 0.85) * 0.014;
        const expLift =
          1 +
          smoothstep(0.45, 1.0, currentProgress) * 0.14 +
          portalZoomBoost * 0.16 +
          canopyDapple;
        exposureImgRef.current.style.filter = `brightness(${expLift.toFixed(3)}) contrast(1.05) saturate(1.14)`;
      }

      // Unified Living Kyoto Mountain Breeze & Gust Envelope
      // Combines gentle valley airflow with organic periodic breeze surges that sway
      // the overhanging photographic cherry boughs, shift komorebi light, and sweep petals together
      const slowSwell = 0.82 + 0.34 * Math.sin(elapsed * 0.42);
      const mediumBreeze = 0.26 * Math.sin(elapsed * 1.08 + 1.1);
      const gustWave = Math.pow(Math.max(0, Math.sin(elapsed * 0.31 - 0.5)), 3) * 0.62;
      const windSurge = clamp(slowSwell + mediumBreeze + gustWave, 0.38, 1.88);

      // Photorealistic Overhanging Cherry Blossom Boughs (Multi-Axis Wind Sway, Flex & 3D Parting)
      const boughPart = Math.pow(currentProgress, 1.04);
      const boughScale = 1 + boughPart * 0.58 + portalZoomBoost * 0.38;
      const boughOpacity = clamp(1 - smoothstep(0.75, 0.99, currentProgress) * 0.92, 0.04, 1);

      const leftPrimarySway =
        Math.sin(elapsed * 0.92) * 2.1 * windSurge +
        Math.sin(elapsed * 2.15 + 0.6) * 0.55 * windSurge +
        gustWave * 2.8;
      const leftTipFlex = Math.sin(elapsed * 1.48 + 0.4) * 1.35 * windSurge + gustWave * 1.6;
      const leftLift = Math.cos(elapsed * 1.12) * 3.2 * windSurge;

      const simpleBoughs = useLeanFx || isBalanced;

      if (leftBoughRef.current) {
        const bx = -boughPart * width * 0.28 - lookX * 28 + gustWave * 7;
        const by = -boughPart * height * 0.14 - lookY * 14 + walkBobY * 1.65 + leftLift;
        leftBoughRef.current.style.transform = simpleBoughs
          ? `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) scale(${boughScale.toFixed(3)}) rotate(${leftPrimarySway.toFixed(2)}deg)`
          : `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) scale(${boughScale.toFixed(3)}) rotate(${leftPrimarySway.toFixed(2)}deg) skewX(${leftTipFlex.toFixed(2)}deg)`;
        leftBoughRef.current.style.opacity = boughOpacity.toFixed(3);
      }

      if (leftDepthBoughRef.current && !simpleBoughs) {
        const depthSway =
          Math.sin(elapsed * 0.78 + 0.95) * 1.65 * windSurge + gustWave * 2.0;
        const bx = -boughPart * width * 0.19 - lookX * 17 + gustWave * 4.5;
        const by = -boughPart * height * 0.1 - lookY * 9 + walkBobY * 1.1;
        leftDepthBoughRef.current.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(
          1
        )}px, 0) scale(${(boughScale * 0.96).toFixed(3)}) rotate(${(depthSway + 6.5).toFixed(2)}deg)`;
        leftDepthBoughRef.current.style.opacity = (boughOpacity * 0.48).toFixed(3);
      }

      const rightPrimarySway =
        -Math.sin(elapsed * 0.86 + 1.25) * 2.2 * windSurge -
        Math.sin(elapsed * 1.98 + 2.1) * 0.52 * windSurge +
        gustWave * 2.5;
      const rightTipFlex = Math.sin(elapsed * 1.36 + 1.9) * 1.25 * windSurge + gustWave * 1.4;
      const rightLift = Math.sin(elapsed * 1.04 + 0.8) * 3.0 * windSurge;

      if (rightBoughRef.current) {
        const bx = boughPart * width * 0.28 - lookX * 28 + gustWave * 6;
        const by = -boughPart * height * 0.14 - lookY * 14 + walkBobY * 1.65 + rightLift;
        rightBoughRef.current.style.transform = simpleBoughs
          ? `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) scale(${boughScale.toFixed(3)}) rotate(${rightPrimarySway.toFixed(2)}deg)`
          : `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) scale(${boughScale.toFixed(3)}) rotate(${rightPrimarySway.toFixed(2)}deg) skewX(${rightTipFlex.toFixed(2)}deg)`;
        rightBoughRef.current.style.opacity = boughOpacity.toFixed(3);
      }

      if (rightDepthBoughRef.current && !simpleBoughs) {
        const depthSway =
          -Math.sin(elapsed * 0.74 + 2.2) * 1.6 * windSurge + gustWave * 1.8;
        const bx = boughPart * width * 0.19 - lookX * 17 + gustWave * 4;
        const by = -boughPart * height * 0.1 - lookY * 9 + walkBobY * 1.1;
        rightDepthBoughRef.current.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(
          1
        )}px, 0) scale(${(boughScale * 0.96).toFixed(3)}) rotate(${(depthSway - 6.5).toFixed(2)}deg)`;
        rightDepthBoughRef.current.style.opacity = (boughOpacity * 0.48).toFixed(3);
      }

      // Shed realistic sakura petals directly from the swaying upper photographic boughs during breeze gusts
      const maxBranchShed = useLeanFx ? 6 : isBalanced ? 14 : 34;
      shedCooldown -= dt;
      if (
        phaseRef.current === 'walking' &&
        boughOpacity > 0.35 &&
        windSurge > 1.22 &&
        shedCooldown <= 0 &&
        branchShedPetals.length < maxBranchShed
      ) {
        shedCooldown = 0.14 + Math.random() * 0.18;
        const fromLeft = Math.random() < 0.52;
        const spawnX = fromLeft
          ? width * (0.04 + Math.random() * 0.24)
          : width * (0.72 + Math.random() * 0.24);
        const spawnY = height * (0.04 + Math.random() * 0.22);
        branchShedPetals.push({
          x: spawnX,
          y: spawnY,
          vx: (32 + Math.random() * 44) * (0.8 + gustWave * 0.9),
          vy: 26 + Math.random() * 34,
          size: 6.2 + Math.random() * 4.4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 2.6,
          flipPhase: Math.random() * Math.PI * 2,
          flipSpeed: 2.1 + Math.random() * 2.0,
          isBlossom: Math.random() < 0.16,
          toneIndex: Math.floor(Math.random() * 5),
          life: 0,
          maxLife: 3.4 + Math.random() * 2.2,
        });
      }

      // Warm Golden Archway Light Bloom Growing Smoothly Into the Gate
      if (archwayGlowRef.current) {
        const glowAmt =
          smoothstep(0.62, 1.0, currentProgress) * 0.85 + clamp(portalZoomBoost * 0.55, 0, 0.45);
        archwayGlowRef.current.style.opacity = `${clamp(glowAmt, 0, 1).toFixed(4)}`;
      }

      // 3. Live Kyoto Atmosphere & Realistic Botanical Particles Canvas
      // Keep camera/walk transforms locked at native 60fps while gently pacing the atmosphere canvas on lite/balanced
      const vfxIntervalMs = useLeanFx ? 38 : isBalanced ? 18 : 0;
      const shouldDrawVfx = vfxIntervalMs === 0 || now - lastVfxDrawAt >= vfxIntervalMs;
      const vfxDt = vfxIntervalMs === 0 ? dt : Math.min((now - (lastVfxDrawAt || now)) / 1000, 0.08);
      const walkWind = 1 + walkEnergy * 1.15;

      if (shouldDrawVfx) {
        lastVfxDrawAt = now;
        ctx.clearRect(0, 0, width, height);

        if (useLeanFx || isBalanced) {
          // Ultra-fast single drawImage breathing sunbeam + valley mist cache (nearly identical look, ~1% GPU cost!)
          if (atmoCacheReady) {
            const breathe = 0.84 + Math.sin(elapsed * 0.65) * 0.14;
            ctx.globalAlpha = breathe;
            ctx.drawImage(atmoCacheCanvas, -lookX * 14, -lookY * 8, width, height);
            ctx.globalAlpha = 1;
          }
        } else {
          // Full tier: live drifting valley mist wisps + animated golden sunbeams + komorebi
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < mistWisps.length; i += 1) {
            const m = mistWisps[i];
            m.x += m.vx * (0.65 + windSurge * 0.35) * vfxDt;
            if (m.x > width * 0.86) m.x = width * 0.14;
            if (m.x < width * 0.14) m.x = width * 0.86;

            const mx = m.x - lookX * 14;
            const my = m.y + Math.sin(elapsed * 0.45 + m.phase) * 7 - lookY * 7;
            const pulse = 0.75 + 0.25 * Math.sin(elapsed * 0.6 + m.phase);
            ctx.save();
            ctx.translate(mx, my);
            ctx.scale(1, m.ry / Math.max(1, m.rx));
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, m.rx);
            grad.addColorStop(0, `rgba(255, 245, 226, ${(m.alpha * pulse).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(255, 222, 210, ${(m.alpha * 0.48 * pulse).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(255, 215, 204, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, m.rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // B. Golden Sunbeams Streaming Through the Cherry Canopy
          const lightOriginX = width * 0.5 - lookX * 24;
          const lightOriginY = height * 0.06 - lookY * 12;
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
            grad.addColorStop(0, `rgba(255, 245, 214, ${(r.alpha * 1.48 * rayPulse).toFixed(4)})`);
            grad.addColorStop(0.48, `rgba(255, 218, 194, ${(r.alpha * 0.68 * rayPulse).toFixed(4)})`);
            grad.addColorStop(1, 'rgba(255, 198, 208, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(lightOriginX, lightOriginY);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.closePath();
            ctx.fill();
          }

          if (qualityProfile.archwayHalation) {
            const hx = width * 0.5 - lookX * 16;
            const hy = height * 0.46 - lookY * 10;
            const hRad = Math.min(width, height) * (0.26 + currentProgress * 0.16);
            const hAlpha = (0.08 + currentProgress * 0.11) * rayPulse;
            const hGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, hRad);
            hGrad.addColorStop(0, `rgba(255, 248, 228, ${hAlpha.toFixed(4)})`);
            hGrad.addColorStop(0.55, `rgba(255, 212, 206, ${(hAlpha * 0.48).toFixed(4)})`);
            hGrad.addColorStop(1, 'rgba(255, 198, 212, 0)');
            ctx.fillStyle = hGrad;
            ctx.beginPath();
            ctx.arc(hx, hy, hRad, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // B2. Komorebi (木漏れ日) Sun-Dappled Canopy Light Patches (full tier only)
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const komorebiStrength = darkNow ? 0.42 : 1.0;
          for (let i = 0; i < komorebiPatches.length; i += 1) {
            const k = komorebiPatches[i];
            const kx =
              width * k.xRatio +
              Math.sin(elapsed * k.speed + k.phase) * 24 * windSurge -
              lookX * 20;
            const ky =
              height * k.yRatio +
              Math.cos(elapsed * k.speed * 0.8 + k.phase) * 14 * windSurge -
              lookY * 12;
            const flicker = 0.68 + 0.32 * Math.sin(elapsed * (1.2 + i * 0.19) + k.phase);
            const alpha = k.alpha * flicker * komorebiStrength;

            ctx.save();
            ctx.translate(kx, ky);
            ctx.rotate(k.angle + Math.sin(elapsed * 0.55 + k.phase) * 0.08 * windSurge);
            ctx.scale(1, k.ry / Math.max(1, k.rx));
            const kGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, k.rx);
            kGrad.addColorStop(0, `rgba(255, 248, 224, ${alpha.toFixed(4)})`);
            kGrad.addColorStop(0.5, `rgba(255, 226, 206, ${(alpha * 0.48).toFixed(4)})`);
            kGrad.addColorStop(1, 'rgba(255, 210, 216, 0)');
            ctx.fillStyle = kGrad;
            ctx.beginPath();
            ctx.arc(0, 0, k.rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // C. Photorealistic Flocking White Kyoto Doves & Japanese Barn Swallows
        stepKyotoBirdFlocks(flockBirds, vfxDt, elapsed, width, height, windSurge);
        for (let i = 0; i < flockBirds.length; i += 1) {
          const bird = flockBirds[i];
          const parallax = bird.depth === 0 ? 8 : bird.depth === 1 ? 15 : 23;
          const bx = bird.x - lookX * parallax;
          const by = bird.y - lookY * (parallax * 0.55);
          drawRealisticFlockBird(ctx, bird, bx, by, darkNow);
        }

        // D. Floating Golden Pollen Motes (soft circles on lite to skip radial gradient churn)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < motes.length; i += 1) {
          const m = motes[i];
          m.x += (m.vx + Math.sin(elapsed * 0.7 + m.phase) * 5.6 * windSurge) * vfxDt;
          m.y += m.vy * vfxDt;
          if (m.y < -12) {
            m.y = height + 12;
            m.x = Math.random() * width;
          }
          if (m.x < -12) m.x = width + 12;
          if (m.x > width + 12) m.x = -12;

          const shimmer = 0.48 + 0.52 * Math.sin(elapsed * 1.9 + m.phase);
          const mx = m.x - lookX * 18;
          const my = m.y - lookY * 11;
          if (useLeanFx) {
            ctx.fillStyle = `rgba(255, 244, 214, ${(m.alpha * shimmer * 0.85).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(mx, my, m.radius * 1.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const rad = m.radius * 2.8;
            const grad = ctx.createRadialGradient(mx, my, 0, mx, my, rad);
            grad.addColorStop(0, `rgba(255, 246, 220, ${(m.alpha * shimmer).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(255, 224, 186, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(mx, my, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // E. Evenly Spread Multi-Depth Realistic Sakura Petals, 5-Petal Blossoms, Emerald Leaves (+ Snowfall in Dark Mode)
        stepNaturePool(naturePool, vfxDt, elapsed, natureConfig, windSurge, walkWind);
        for (let i = 0; i < naturePool.length; i += 1) {
          const p = naturePool[i];
          const parallaxMul = p.depth === 0 ? 8 : p.depth === 1 ? 18 : 34;
          const px = p.x - lookX * parallaxMul;
          const py = p.y - lookY * (parallaxMul * 0.65);

          const distFromAxis = Math.abs(px / Math.max(1, width) - 0.5);
          const heightLight = 1 - clamp(py / Math.max(1, height), 0, 1) * 0.35;
          const lightExposure = clamp((1 - distFromAxis * 1.8) * heightLight + 0.24, 0.25, 1);

          drawRealisticNatureParticle(ctx, p, px, py, darkNow, lightExposure, useLeanFx);
        }

        // E2. Gust-Shed Petals Drifting Directly Off the Swaying Photographic Sakura Branches
        for (let i = branchShedPetals.length - 1; i >= 0; i -= 1) {
          const sp = branchShedPetals[i];
          sp.life += vfxDt;
          if (sp.life >= sp.maxLife || sp.y > height + 40 || sp.x > width + 50) {
            branchShedPetals.splice(i, 1);
            continue;
          }
          sp.x += (sp.vx * (0.72 + windSurge * 0.45) + Math.sin(elapsed * 2.1 + sp.flipPhase) * 18) * vfxDt;
          sp.y += sp.vy * (0.85 + windSurge * 0.18) * vfxDt;
          sp.rot += sp.vRot * vfxDt;
          sp.flipPhase += sp.flipSpeed * vfxDt;

          const lifeProg = sp.life / sp.maxLife;
          const spAlpha = clamp(lifeProg / 0.1, 0, 1) * clamp((1 - lifeProg) / 0.25, 0, 1) * 0.94;
          const px = sp.x - lookX * 26;
          const py = sp.y - lookY * 14;

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(sp.rot);
          if (sp.isBlossom) {
            drawRealisticBlossom(ctx, sp.size, Math.cos(sp.flipPhase * 0.7), sp.toneIndex, darkNow, spAlpha, false, useLeanFx);
          } else {
            drawRealisticPetal(ctx, sp.size, Math.cos(sp.flipPhase), sp.toneIndex, darkNow, spAlpha, false, 0.92, useLeanFx);
          }
          ctx.restore();
        }

        // F. Subtle Fine 35mm Cinema Grain (full tier only)
        if (grainPattern) {
          ctx.save();
          const gx = ((elapsed * 185) % 128) | 0;
          const gy = ((elapsed * 130) % 128) | 0;
          ctx.translate(-gx, -gy);
          ctx.fillStyle = grainPattern;
          ctx.fillRect(gx, gy, width + 128, height + 128);
          ctx.restore();
        }
      }

      // G. Foreground Portal 360-Degree Swirling Sakura Vortex Burst (only clear canvas when active!)
      if (swirlBurst.length > 0) {
        burstCtx.clearRect(0, 0, width, height);
        const alive = stepAndDrawSakuraSwirlBurst(
          burstCtx,
          swirlBurst,
          width * 0.5,
          height * 0.5,
          dt,
          darkNow,
          useLeanFx
        );
        if (!alive) {
          swirlBurst = [];
          burstCanvasDirty = true;
        }
      } else if (burstCanvasDirty) {
        burstCtx.clearRect(0, 0, width, height);
        burstCanvasDirty = false;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!isDisposed && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    rafId = window.requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      kickWalkRef.current = null;
      unsubTier();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', resetHeldControls);
      window.removeEventListener('pointermove', onPointerMove);
      touchTargetEl.removeEventListener('touchstart', onTouchStart);
      touchTargetEl.removeEventListener('touchmove', onTouchMove);
      touchTargetEl.removeEventListener('touchend', finishTouch);
      touchTargetEl.removeEventListener('touchcancel', finishTouch);
      window.removeEventListener('resize', resize);
    };
  }, [motionOn, sceneReady, qualityProfile, startGatePortalSequence, startGateWalk, ensureAudioUnlockedOnce]);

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
          alt="Sunlit Kyoto Japanese Sakura Torii Gate with Tarun's Portfolio wooden signboard"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#FF9AD5]/40 bg-[#120E16]/88 p-8 text-center text-white shadow-2xl backdrop-blur-md">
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
            className="btn-primary shape-petal mt-6 inline-flex min-h-[44px] items-center gap-2 px-6 py-3 text-sm font-bold"
          >
            Enter Portfolio →
          </button>
        </div>
      </div>
    );
  }

  const showPortalBloom = phase === 'entering' || phase === 'welcome' || phase === 'fadeout';
  const showWelcomeBroadcast = phase === 'welcome' || phase === 'fadeout';
  const isFadingOut = phase === 'fadeout';

  return (
    <div
      ref={rootContainerRef}
      data-torii-intro="true"
      role="dialog"
      aria-modal="true"
      aria-label="Kyoto Mountain Torii Gate Entrance"
      style={{
        opacity: isFadingOut ? 0 : 1,
        transform: isFadingOut ? 'scale(1.035)' : 'scale(1)',
        transition:
          'opacity 960ms cubic-bezier(0.22, 1, 0.36, 1), transform 960ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`fixed inset-0 z-[150] select-none touch-none overscroll-none overflow-hidden bg-[#1A1214] will-change-[opacity,transform] ${
        isFadingOut ? 'pointer-events-none' : ''
      }`}
    >
      {/* Synchronized Unified Reveal */}
      <div
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-out ${
          sceneReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Front-of-Gate Wooden-Board Camera Stage (Identical Iconic Scene in Light & Dark) */}
        <div ref={stageRef} className="absolute inset-0 h-full w-full will-change-transform">
          <div
            ref={dollyLayerRef}
            className="absolute -inset-6 will-change-transform"
            style={{ transformOrigin: '50% 46%' }}
          >
            <img
              ref={exposureImgRef}
              src={masterSrc}
              alt="Sunlit Kyoto stone steps right in front of the vermilion wooden Torii Gate and Tarun's Portfolio wooden signboard framed by cherry blossoms"
              decoding="async"
              fetchPriority="high"
              draggable={false}
              onLoad={(e) => markSceneDecoded(e.currentTarget)}
              onError={() => setSceneReady(true)}
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>

        {/* Soft Deeper Secondary Overhanging Sakura Boughs for Real Camera Depth-of-Field (full tier only) */}
        {isFullTier && (
          <>
            <div
              ref={leftDepthBoughRef}
              style={{ transformOrigin: '2% 2%' }}
              className="pointer-events-none absolute -top-6 -left-10 z-[3] h-[34vh] w-[48vw] max-w-[560px] opacity-45 will-change-transform sm:h-[42vh] sm:w-[39vw]"
            >
              <PhotographicSakuraBough side="left" isDark={isDark} isDepthLayer />
            </div>
            <div
              ref={rightDepthBoughRef}
              style={{ transformOrigin: '98% 2%' }}
              className="pointer-events-none absolute -top-6 -right-10 z-[3] h-[34vh] w-[48vw] max-w-[560px] opacity-45 will-change-transform sm:h-[42vh] sm:w-[39vw]"
            >
              <PhotographicSakuraBough side="right" isDark={isDark} isDepthLayer />
            </div>
          </>
        )}

        {/* Live Kyoto Atmospheric, Flocking Doves & Swallows, Komorebi, Sakura & Dark-Mode Snow */}
        <canvas
          ref={vfxCanvasRef}
          className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
        />

        {/* Lush Photorealistic Foreground Cherry Blossom Boughs (In Front of Sky Birds for True 3D Depth) */}
        <div
          ref={leftBoughRef}
          style={{ transformOrigin: '3% 3%' }}
          className="pointer-events-none absolute -top-4 -left-5 z-[6] h-[32vh] w-[46vw] max-w-[540px] will-change-transform sm:h-[40vh] sm:w-[37vw]"
        >
          <PhotographicSakuraBough side="left" isDark={isDark} leanFilter={!isFullTier} />
        </div>
        <div
          ref={rightBoughRef}
          style={{ transformOrigin: '97% 3%' }}
          className="pointer-events-none absolute -top-4 -right-5 z-[6] h-[32vh] w-[46vw] max-w-[540px] will-change-transform sm:h-[40vh] sm:w-[37vw]"
        >
          <PhotographicSakuraBough side="right" isDark={isDark} leanFilter={!isFullTier} />
        </div>

        {/* Summit Torii Gate Archway Light Bloom */}
        <div
          ref={archwayGlowRef}
          className="pointer-events-none absolute inset-0 z-[7] opacity-0"
          style={{
            background:
              'radial-gradient(circle at 50% 46%, rgba(255, 250, 238, 0.96) 0%, rgba(255, 206, 224, 0.58) 34%, rgba(255, 204, 178, 0) 74%)',
          }}
        />

        {/* Subtle Cinema Vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 54%, rgba(18, 10, 12, 0.36) 100%)',
          }}
        />

        {/* Full-Scene Interactive Click / Tap Zone (wooden board, Torii gate, inside archway & steps — safely behind z-10 HUD) */}
        {phase === 'walking' && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Click anywhere on the Torii gate or wooden signboard to walk in"
            onPointerDown={handleGateZonePointerDown}
            onPointerMove={handleGateZonePointerMove}
            onPointerCancel={() => {
              gatePointerOriginRef.current.dragged = false;
            }}
            onClick={handleGateZoneClick}
            onKeyDown={handleGateZoneKeyDown}
            className="absolute inset-0 z-[9] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#FF9AD5]/75"
          />
        )}

        {/* Instant Subtle Click Feedback Ripple */}
        {clickRipple && !isLiteTier && (
          <span
            key={clickRipple.id}
            aria-hidden="true"
            className="pointer-events-none fixed z-[9] h-16 w-16 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-[#FF9AD5]/80 bg-[#FF9AD5]/20"
            style={{ left: clickRipple.x, top: clickRipple.y, animationDuration: '520ms' }}
          />
        )}

        {/* Top Bar with Kyoto Title, Continuous Ambient Sound Control & Skip */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 sm:gap-3 sm:px-8 sm:py-5 transition-opacity duration-500 ${
            showPortalBloom ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className="min-w-0 rounded-2xl border border-white/25 px-3.5 py-2 text-left shadow-xl backdrop-blur-md sm:px-4 sm:py-2.5"
            style={{ backgroundColor: 'rgba(22, 14, 18, 0.76)' }}
          >
            <p className="truncate text-[9.5px] font-bold tracking-[0.18em] text-[#FF9AD5] uppercase sm:text-[10.5px]">
              Tarun&apos;s Entrance · 桜の参道
            </p>
            <p className="font-display mt-0.5 truncate text-[13.5px] font-semibold tracking-[-0.012em] text-white sm:text-[15.5px]">
              Tarun&apos;s Portfolio{' '}
              <span className="font-ui hidden ml-1.5 text-xs font-normal text-[#f8dcea]/85 sm:inline">
                タルンのポートフォリオ
              </span>
            </p>
          </div>

          <div
            data-torii-hud="true"
            className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5"
          >
            <AmbientMusicControl variant="popover" forceDark />
            <button
              type="button"
              onClick={handleSkip}
              className="shape-petal inline-flex min-h-[42px] touch-manipulation items-center justify-center border border-[#FF9AD5]/50 px-4 py-2 text-xs font-bold tracking-wide text-white whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.35)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#FF9AD5] hover:bg-[#FF9AD5] hover:text-[#0B1020] sm:px-4.5"
              style={{ backgroundColor: 'rgba(22, 14, 18, 0.82)' }}
            >
              Skip →
            </button>
          </div>
        </div>

        {/* Bottom Navigation Dock + Clear Real-World Controls & Instructions */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2.5 px-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:gap-3 sm:px-5 sm:pb-6 transition-all duration-500 ${
            showPortalBloom ? 'translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          {/* Floating Arrival Prompt Above Bottom Dock (Torii Gate & Wooden Board Stay 100% Clear) */}
          <div
            className={`transition-all duration-500 ${
              progressPct < 3 && !autoWalk
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-2 opacity-0'
            }`}
          >
            <div
              className="inline-flex items-center gap-2.5 rounded-full border border-[#FF9AD5]/60 px-4 py-2 text-xs font-bold tracking-wide text-white shadow-[0_10px_28px_rgba(8,6,12,0.58)] backdrop-blur-md sm:px-5 sm:py-2.5 sm:text-[13px]"
              style={{ backgroundColor: 'rgba(20, 12, 16, 0.84)' }}
            >
              <span
                aria-hidden="true"
                className="hidden h-5 w-3.5 items-start justify-center rounded-full border border-[#FF9AD5] p-0.5 md:inline-flex"
              >
                <span className="h-1.5 w-1 animate-bounce rounded-full bg-[#FF9AD5]" />
              </span>
              <span className="hidden md:inline">
                Click the gate or signboard, scroll, or press{' '}
                <span className="text-[#FF9AD5]">↑ ↓ Arrow Keys</span> to walk in{' '}
                <span className="font-medium text-[#f5dce4]/85">· Space for Auto-Walk</span>
              </span>

              <span
                aria-hidden="true"
                className="inline-flex animate-bounce text-sm font-black text-[#FF9AD5] md:hidden"
              >
                ↑
              </span>
              <span className="inline md:hidden">
                Tap the gate or swipe up to walk in{' '}
                <span className="font-medium text-[#f5dce4]/85">· or tap Walk In</span>
              </span>
            </div>
          </div>

          <div
            data-torii-hud="true"
            className="pointer-events-auto w-full max-w-3xl touch-manipulation rounded-2xl border border-white/25 px-3.5 py-3 text-white shadow-2xl backdrop-blur-md sm:px-5 sm:py-3.5"
            style={{ backgroundColor: 'rgba(20, 13, 16, 0.85)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Clear Desktop Instructions */}
              <div className="hidden flex-wrap items-center gap-1.5 text-xs text-white/92 lg:flex">
                <span className="rounded-md border border-[#FF9AD5]/45 bg-[#FF9AD5]/15 px-2 py-0.5 font-bold text-[#FFE4F3]">
                  Scroll
                </span>
                <span className="text-white/45">·</span>
                <span className="rounded-md border border-[#7DD3FC]/45 bg-[#38BDF8]/15 px-2 py-0.5 font-bold text-[#E0F2FE]">
                  ↑ ↓ ← →
                </span>
                <span className="text-white/45">·</span>
                <span className="rounded-md border border-[#F4C86A]/45 bg-[#F4C86A]/15 px-2 py-0.5 font-bold text-[#FEF3C7]">
                  Space
                </span>
                <span className="ml-1 text-white/85">Walk &amp; look around</span>
              </div>

              {/* Interactive Controls: Back / Step + Optional Tilt + Auto-Walk */}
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
                        stepJumpRef.current?.(-0.09);
                      }
                    }}
                    className="shape-capsule inline-flex h-[44px] min-w-[44px] touch-manipulation select-none items-center justify-center gap-1 border border-[#7DD3FC]/45 bg-[#38BDF8]/16 px-3.5 text-xs font-bold text-[#E0F2FE] whitespace-nowrap transition-all active:scale-95 hover:border-[#7DD3FC] hover:bg-[#38BDF8]/30 sm:px-4"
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
                        stepJumpRef.current?.(0.09);
                      }
                    }}
                    className="shape-capsule inline-flex h-[44px] min-w-[44px] touch-manipulation select-none items-center justify-center gap-1 border border-[#FF9AD5]/65 bg-[#FF9AD5]/22 px-3.5 text-xs font-bold text-[#FFE8F6] whitespace-nowrap transition-all active:scale-95 hover:bg-[#FF9AD5] hover:text-[#0B1020] sm:px-4"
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
                      className="shape-capsule inline-flex h-[44px] min-w-[44px] touch-manipulation items-center justify-center border border-[#60A5FA]/60 bg-[#60A5FA]/18 px-3 text-xs font-bold text-[#DBEAFE] whitespace-nowrap hover:bg-[#60A5FA] hover:text-[#0B1020]"
                    >
                      Tilt
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      ensureAudioUnlockedOnce();
                      setAutoWalk((v) => !v);
                    }}
                    className={`shape-petal btn-shimmer-sweep inline-flex h-[44px] touch-manipulation items-center justify-center gap-1.5 px-4 text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 sm:px-5 ${
                      autoWalk
                        ? 'border border-[#F4C86A]/70 bg-[#F4C86A]/22 text-[#FEF3C7] shadow-[0_0_18px_rgba(244,200,106,0.3)] hover:bg-[#F4C86A]/35'
                        : 'bg-gradient-to-r from-[#FF9AD5] via-[#FFAEE0] to-[#F4C86A] text-[#0B1020] shadow-[0_0_22px_rgba(255,154,213,0.52)] hover:-translate-y-0.5'
                    }`}
                  >
                    <span aria-hidden="true">{autoWalk ? '❚❚' : '▶'}</span>
                    <span>{autoWalk ? 'Pause Walk' : 'Walk In'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Mountain Summit Ascent Progress Bar */}
            <div className="mt-2.5 flex items-center gap-2.5 sm:gap-3">
              <span className="truncate text-[11px] font-medium tracking-wide text-[#f6dce8]/92">
                {progressPct < 3 && !autoWalk
                  ? 'Click the Gate or Board · Scroll, ↑↓ Keys, or Walk In'
                  : progressPct < 74
                    ? "Tarun's Portfolio · タルンのポートフォリオ"
                    : 'Entering Torii Gate'}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/16">
                <div
                  className="h-full rounded-full transition-all duration-100"
                  style={{
                    width: `${progressPct}%`,
                    background: 'linear-gradient(90deg, #F4C86A 0%, #FF9AD5 60%, #FFFFFF 100%)',
                  }}
                />
              </div>
              <span className="w-10 text-right font-mono-num text-[11px] font-bold tabular-nums text-white/95 sm:w-12">
                {progressPct < 96 ? `${progressPct}%` : 'Gate'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Continuous-Eased Luminous Welcome Broadcast (Zero Abrupt Cut) */}
      <div
        ref={portalOverlayRef}
        className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center opacity-0 will-change-[opacity]"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 48%, rgba(44, 24, 62, 0.94) 0%, rgba(16, 22, 48, 0.96) 46%, rgba(7, 11, 24, 0.99) 100%)'
            : 'radial-gradient(circle at 50% 48%, rgba(255, 250, 245, 0.98) 0%, rgba(255, 226, 238, 0.96) 48%, rgba(246, 212, 228, 0.98) 100%)',
        }}
      >
        {/* Radiant Kintsugi & Sakura Aura Ring Behind Welcome Typography */}
        <div
          aria-hidden="true"
          className={`absolute h-[min(72vw,540px)] w-[min(72vw,540px)] rounded-full transition-all duration-1000 ease-out ${
            showWelcomeBroadcast ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
          }`}
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(255, 154, 213, 0.28) 0%, rgba(244, 200, 106, 0.14) 44%, rgba(12, 18, 38, 0) 72%)'
              : 'radial-gradient(circle, rgba(255, 154, 213, 0.34) 0%, rgba(244, 200, 106, 0.22) 45%, rgba(255, 248, 244, 0) 72%)',
          }}
        />

        <div className="relative z-10 flex max-w-2xl flex-col items-center">
          <p
            className={`font-mono-num text-xs font-bold tracking-[0.34em] uppercase transition-all duration-500 ease-out sm:text-sm ${
              showWelcomeBroadcast
                ? 'translate-y-0 opacity-100'
                : 'translate-y-4 opacity-0'
            } ${isDark ? 'text-[#F4C86A]' : 'text-[#A61B66]'}`}
          >
            ようこそ · WELCOME INSIDE
          </p>

          <h2
            className={`font-display mt-4 text-4xl leading-[1.08] font-semibold tracking-[-0.025em] transition-all duration-500 delay-[60ms] ease-out sm:text-6xl ${
              showWelcomeBroadcast
                ? 'translate-y-0 scale-100 opacity-100'
                : 'translate-y-5 scale-95 opacity-0'
            } ${isDark ? 'text-[#FFF7FB]' : 'text-[#1E1420]'}`}
            style={{
              textShadow: isDark
                ? '0 4px 32px rgba(255, 154, 213, 0.42)'
                : '0 4px 24px rgba(184, 37, 122, 0.18)',
            }}
          >
            Welcome to{' '}
            <em
              className={`font-editorial-italic ${
                isDark ? 'text-[#FF9AD5]' : 'text-[#B8257A]'
              }`}
            >
              Tarun&apos;s Portfolio
            </em>
          </h2>

          <p
            className={`mt-3 text-base font-medium tracking-[0.18em] transition-all duration-500 delay-[130ms] ease-out sm:text-lg ${
              showWelcomeBroadcast
                ? 'translate-y-0 opacity-100'
                : 'translate-y-4 opacity-0'
            } ${isDark ? 'text-[#F8DCEB]/92' : 'text-[#5A3A4C]'}`}
          >
            タルンのポートフォリオ
          </p>

          {/* Expanding Luminous Kintsugi Gold Hairline */}
          <div
            className={`mt-6 flex items-center justify-center gap-3 transition-all duration-700 delay-[200ms] ease-out ${
              showWelcomeBroadcast ? 'w-56 opacity-100 sm:w-72' : 'w-10 opacity-0'
            }`}
            aria-hidden="true"
          >
            <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#F4C86A] to-[#FF9AD5]" />
            <span className="h-2.5 w-2.5 rotate-45 border border-[#F4C86A] bg-[#FF9AD5]" />
            <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#F4C86A] to-[#FF9AD5]" />
          </div>

          <p
            className={`mt-5 font-mono-num text-[11px] font-bold tracking-[0.26em] uppercase transition-all duration-500 delay-[300ms] ease-out sm:text-xs ${
              showWelcomeBroadcast
                ? 'translate-y-0 opacity-100'
                : 'translate-y-3 opacity-0'
            } ${isDark ? 'text-[#BAE6FD]/90' : 'text-[#6B4A5B]'}`}
          >
            AI, Machine Learning &amp; Data Science · Entering Portfolio
          </p>
        </div>
      </div>

      {/* Dedicated Foreground 360-Degree Swirling Sakura Burst Canvas */}
      <canvas
        ref={burstCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[25] h-full w-full"
      />
    </div>
  );
};
