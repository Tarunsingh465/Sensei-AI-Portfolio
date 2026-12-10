import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import kyotoTorii1080p from '../assets/images/kyoto_torii_1080p.webp';
import kyotoTorii2k from '../assets/images/kyoto_torii_2k.webp';
import kyotoTorii4k from '../assets/images/kyoto_torii_4k.webp';
import {
  resolveDisplayQualityProfile,
  type DisplayQualityTier,
} from '../utils/displayQuality';
import { PixelBitmapText } from './PixelBitmapText';
import {
  loadSavedSoundLevel,
  playEnvelopeOpen,
  unlockAudioOnGesture,
} from '../utils/chiptuneAudio';
import { triggerNeuronWave } from '../utils/neuronWave';

interface ToriiGateIntro3DProps {
  motionOn: boolean;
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
  depth: number; // 0 = distant sunlit air, 1 = crisp mid-ground, 2 = soft foreground optical bokeh
  toneIndex: number;
  alpha: number;
  flipPhase: number;
  flipSpeed: number;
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

// Authentic Somei-Yoshino sunlit vs shaded cherry petal palettes for spatial light reactivity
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

const TIER_MASTER_SRC: Record<DisplayQualityTier, string> = {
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
 * Draw a physically light-reactive, wind-tumbling Somei-Yoshino cherry petal.
 * Brightens warmly with backlit ivory rim highlights inside the golden sunbeam corridor
 * and softens naturally in the shaded cedar tree borders.
 */
function drawLightReactiveSakuraPetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  flipScale: number,
  toneIndex: number,
  sunlightExposure: number, // 0 = tree shade, 1 = direct golden sunbeam
  alpha: number,
  isBokeh: boolean
) {
  ctx.save();
  ctx.scale(1, Math.max(0.22, Math.abs(flipScale)));
  ctx.globalAlpha = alpha * (0.78 + sunlightExposure * 0.22);

  const primaryColor =
    sunlightExposure > 0.45
      ? SUNLIT_PETAL_COLORS[toneIndex % SUNLIT_PETAL_COLORS.length]
      : SHADED_PETAL_COLORS[toneIndex % SHADED_PETAL_COLORS.length];

  if (isBokeh) {
    // Soft out-of-focus foreground lens bokeh petal
    const grad = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 1.18);
    grad.addColorStop(0, sunlightExposure > 0.55 ? '#fffdf8' : primaryColor);
    grad.addColorStop(0.55, primaryColor);
    grad.addColorStop(1, 'rgba(255, 240, 244, 0)');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, -size, 0, size);
    grad.addColorStop(0, sunlightExposure > 0.5 ? '#ffffff' : '#f2e5ea');
    grad.addColorStop(0.56, primaryColor);
    grad.addColorStop(1, sunlightExposure > 0.5 ? '#e4bdc9' : '#b894a1');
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

  // Subtle backlit golden specular edge when tumbling directly inside sunbeams
  if (!isBokeh && sunlightExposure > 0.68 && Math.abs(flipScale) > 0.6) {
    ctx.strokeStyle = `rgba(255, 250, 232, ${(0.35 * sunlightExposure).toFixed(2)})`;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  ctx.restore();
}

export const ToriiGateIntro3D: React.FC<ToriiGateIntro3DProps> = ({ motionOn, onComplete }) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Automatically profile monitor resolution, DPR, CPU cores, and GPU once on mount
  const qualityProfile = useMemo(() => resolveDisplayQualityProfile(), []);
  const masterSrc = TIER_MASTER_SRC[qualityProfile.tier];

  // Direct DOM refs for zero-React-rerender locked 60 FPS GPU camera transforms
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dollyLayerRef = useRef<HTMLDivElement | null>(null);
  const exposureImgRef = useRef<HTMLImageElement | null>(null);
  const archwayGlowRef = useRef<HTMLDivElement | null>(null);
  const signboardRef = useRef<HTMLDivElement | null>(null);
  const vfxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<PortalPhase>('walking');
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [autoWalk, setAutoWalk] = useState<boolean>(false);

  const phaseRef = useRef<PortalPhase>('walking');
  const autoWalkRef = useRef<boolean>(false);
  const portalTimersRef = useRef<number[]>([]);

  useEffect(() => {
    autoWalkRef.current = autoWalk;
  }, [autoWalk]);

  // Synchronized decode gate: reveal upscaled Kyoto master, sunlight, mist, birds & petals together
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
    }, 3800);

    return () => {
      alive = false;
      window.clearTimeout(safetyTimer);
    };
  }, [markSceneDecoded]);

  // Lock background scroll while intro is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const clearPortalTimers = useCallback(() => {
    portalTimersRef.current.forEach((id) => window.clearTimeout(id));
    portalTimersRef.current = [];
  }, []);

  const handleSkip = useCallback(() => {
    clearPortalTimers();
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

    // Keep pixelated WELCOME clearly visible for a full 2.0 seconds (2000ms) before opening the homepage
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

  // Adaptive 1080p / 2K / 4K Recorded-Video Gimbal Dolly & Realistic Atmospheric Physics Engine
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

    // Generate organic 35mm cinema emulsion grain tile once (zero per-frame allocations)
    const grainTile = document.createElement('canvas');
    grainTile.width = 128;
    grainTile.height = 128;
    const gCtx = grainTile.getContext('2d');
    let grainPattern: CanvasPattern | null = null;
    if (gCtx) {
      const imgData = gCtx.createImageData(128, 128);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.floor(112 + Math.random() * 46);
        imgData.data[i] = v;
        imgData.data[i + 1] = v - 2;
        imgData.data[i + 2] = v - 4;
        imgData.data[i + 3] = qualityProfile.grainAlpha;
      }
      gCtx.putImageData(imgData, 0, 0);
      grainPattern = ctx.createPattern(grainTile, 'repeat');
    }

    // Populate tier-scaled multi-depth light-reactive sakura petals
    const maxPetals = qualityProfile.petalCount;
    let activePetalCount = maxPetals;
    const petals: NaturalSakuraPetal[] = [];
    const spawnPetal = (randomY: boolean): NaturalSakuraPetal => {
      const roll = Math.random();
      const depth = roll < 0.36 ? 0 : roll < 0.89 ? 1 : 2;
      const size =
        depth === 0
          ? 2.7 + Math.random() * 2.1
          : depth === 1
            ? 4.9 + Math.random() * 3.7
            : 11.2 + Math.random() * 6.8;
      return {
        x: Math.random() * (width + 180) - 90,
        y: randomY ? Math.random() * height : -18 - Math.random() * 80,
        vx: (depth === 0 ? 10 : depth === 1 ? 21 : 36) + Math.random() * 17,
        vy: (depth === 0 ? 19 : depth === 1 ? 32 : 48) + Math.random() * 21,
        size,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.55,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: (depth === 0 ? 12 : depth === 1 ? 24 : 36) + Math.random() * 14,
        swayFreq: 0.72 + Math.random() * 0.65,
        depth,
        toneIndex: Math.floor(Math.random() * SUNLIT_PETAL_COLORS.length),
        alpha: depth === 0 ? 0.6 : depth === 1 ? 0.86 : 0.35,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpeed: 1.45 + Math.random() * 1.75,
      };
    };
    for (let i = 0; i < maxPetals; i += 1) {
      petals.push(spawnPetal(true));
    }

    // Tier-scaled distant Kyoto mountain sky birds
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

    // Tier-scaled sunlit golden air pollen/dust motes
    const dustMotes: SunDust[] = Array.from({ length: qualityProfile.dustCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 7,
      vy: -(4 + Math.random() * 10),
      radius: 0.9 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.34,
    }));

    // Drifting golden-hour Kyoto shrine mist wisps floating along the sunlit distant upper steps
    const mistWisps: MistWisp[] = Array.from({ length: qualityProfile.mistLayers }, (_, i) => ({
      x: width * (0.36 + (i / Math.max(1, qualityProfile.mistLayers)) * 0.28),
      y: height * (0.46 + (i % 3) * 0.065),
      rx: width * (0.14 + (i % 2) * 0.06),
      ry: height * (0.045 + (i % 2) * 0.022),
      vx: (i % 2 === 0 ? 1 : -1) * (6 + i * 2.2),
      phase: i * 1.9,
      alpha: 0.065 + (i % 2) * 0.025,
    }));

    // Ray definitions scaled dynamically by hardware tier (3, 4, or 5 golden shafts)
    const allRayConfigs = [
      { angle: 0.36, spread: 0.115, lenMul: 0.98, alpha: 0.082 },
      { angle: 0.16, spread: 0.088, lenMul: 0.9, alpha: 0.068 },
      { angle: -0.2, spread: 0.105, lenMul: 0.88, alpha: 0.058 },
      { angle: 0.02, spread: 0.075, lenMul: 0.86, alpha: 0.062 },
      { angle: -0.36, spread: 0.095, lenMul: 0.92, alpha: 0.048 },
    ];
    const activeRays = allRayConfigs.slice(0, qualityProfile.rayCount);

    // Smooth continuous steady-cam uphill state
    let targetProgress = 0;
    let currentProgress = 0;
    let targetPanX = 0;
    let currentPanX = 0;
    let mouseTargetX = 0;
    let mouseTargetY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let walkBobPhase = 0;
    let portalZoomBoost = 0;
    let lastReportedPct = -1;

    // Silent live frame-rate smoothness guard
    let rollingFrameMs = 16.6;
    let guardCheckCounter = 0;

    const keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'walking') return;
      e.preventDefault();
      unlockAudioOnGesture();
      const delta = clamp(e.deltaY, -140, 140) * 0.00072;
      targetProgress = clamp(targetProgress + delta, 0, 1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'walking') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        keys.forward = true;
        unlockAudioOnGesture();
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
      mouseTargetX = (e.clientX / Math.max(1, width)) * 2 - 1;
      mouseTargetY = (e.clientY / Math.max(1, height)) * 2 - 1;
    };

    let touchStartY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
        unlockAudioOnGesture();
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (phaseRef.current !== 'walking' || touchStartY === null || e.touches.length === 0) return;
      const dy = touchStartY - e.touches[0].clientY;
      touchStartY = e.touches[0].clientY;
      targetProgress = clamp(targetProgress + dy * 0.0014, 0, 1);
    };
    const onTouchEnd = () => {
      touchStartY = null;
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

      // Silent frame-rate guard: trims excess live petal count only if sustained frame time > 22ms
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

      // 1. Single Continuous Steady-Cam Uphill Walk Kinematics (Zero Cuts!)
      if (phaseRef.current === 'walking') {
        const walkRate = 0.21;
        if (keys.forward || autoWalkRef.current) {
          targetProgress = clamp(targetProgress + walkRate * dt, 0, 1);
        }
        if (keys.backward) {
          targetProgress = clamp(targetProgress - walkRate * dt, 0, 1);
        }
        if (keys.left) {
          targetPanX = clamp(targetPanX + 88 * dt, -42, 42);
        }
        if (keys.right) {
          targetPanX = clamp(targetPanX - 88 * dt, -42, 42);
        }

        const prevProg = currentProgress;
        const damp = 1 - Math.exp(-7.2 * dt);
        currentProgress = lerp(currentProgress, targetProgress, damp);
        currentPanX = lerp(currentPanX, targetPanX, damp);

        const speed = Math.abs(currentProgress - prevProg) / Math.max(dt, 0.001);
        if (speed > 0.004) {
          walkBobPhase += dt * Math.min(8.6, 4.2 + speed * 19);
        }

        const pct = Math.round(clamp(currentProgress * 100, 0, 100));
        if (pct !== lastReportedPct) {
          lastReportedPct = pct;
          setProgressPct(pct);
        }

        if (currentProgress >= 0.965) {
          startGatePortalSequence();
        }
      } else {
        const portalDamp = 1 - Math.exp(-3.4 * dt);
        currentProgress = lerp(currentProgress, 1.0, portalDamp);
        portalZoomBoost = lerp(portalZoomBoost, 0.65, 1 - Math.exp(-2.8 * dt));
        currentPanX = lerp(currentPanX, 0, portalDamp);
      }

      const lookDamp = 1 - Math.exp(-5.6 * dt);
      mouseX = lerp(mouseX, phaseRef.current === 'walking' ? mouseTargetX : 0, lookDamp);
      mouseY = lerp(mouseY, phaseRef.current === 'walking' ? mouseTargetY : 0, lookDamp);

      // Realistic uphill stair-climbing gimbal cadence + organic handheld micro-drift
      const walkEnergy =
        phaseRef.current === 'walking'
          ? clamp(Math.abs(targetProgress - currentProgress) * 14, 0, 1)
          : 0;
      const gimbalX = Math.sin(elapsed * 0.64) * 1.45 + Math.cos(elapsed * 1.13) * 0.65;
      const gimbalY = Math.cos(elapsed * 0.52) * 1.15 + Math.sin(elapsed * 0.91) * 0.55;
      // Asymmetric uphill stair rise-and-settle curve (feels like real feet climbing stone steps!)
      const stepWave = Math.sin(walkBobPhase) + 0.25 * Math.sin(walkBobPhase * 2);
      const walkBobY = stepWave * 3.5 * walkEnergy;
      const walkRoll = Math.cos(walkBobPhase * 0.5) * 0.18 * walkEnergy;

      // 2. Razor-Sharp Optical Dolly Scale (Supersampled 2K/4K stays crisp right through 2.48x!)
      const continuousScale =
        1.03 * Math.pow(2.42, Math.pow(currentProgress, 1.06)) + portalZoomBoost;
      const dollyTx = -mouseX * (15 + currentProgress * 8) + currentPanX + gimbalX;
      const dollyTy = -mouseY * 9 + walkBobY + gimbalY + currentProgress * 12;

      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(1250px) rotateY(${(-mouseX * 1.65).toFixed(
          3
        )}deg) rotateX(${(mouseY * 1.1).toFixed(3)}deg) rotateZ(${walkRoll.toFixed(3)}deg)`;
      }

      if (dollyLayerRef.current) {
        dollyLayerRef.current.style.transform = `translate3d(${dollyTx.toFixed(2)}px, ${dollyTy.toFixed(
          2
        )}px, 0) scale(${continuousScale.toFixed(4)})`;
      }

      // Natural camera auto-exposure warmth/brightness lift stepping toward the sunlit archway
      if (exposureImgRef.current) {
        const canopyDappleExposure = Math.sin(elapsed * 0.85) * 0.012;
        const expLift =
          1 +
          smoothstep(0.42, 1.0, currentProgress) * 0.13 +
          portalZoomBoost * 0.16 +
          canopyDappleExposure;
        exposureImgRef.current.style.filter = `brightness(${expLift.toFixed(3)}) contrast(1.03)`;
      }

      // Natural golden-hour sunlit bloom emerging through the Torii Gate archway
      if (archwayGlowRef.current) {
        const glowAmt =
          smoothstep(0.7, 1.0, currentProgress) * 0.72 + clamp(portalZoomBoost * 0.65, 0, 0.45);
        archwayGlowRef.current.style.opacity = `${clamp(glowAmt, 0, 1).toFixed(4)}`;
      }

      // 3. Perspective-Tracked Weathered Japanese Cedar Signboard ("Tarun's Portfolio" / "タルンのポートフォリオ")
      if (signboardRef.current) {
        const signScale = 0.58 * Math.pow(2.05, currentProgress);
        const signX = currentProgress * 135 - mouseX * 26 + currentPanX * 1.25 + gimbalX;
        const signY = currentProgress * 44 - mouseY * 14 + walkBobY * 1.2 + gimbalY;
        const signFade = 1 - smoothstep(0.72, 0.9, currentProgress);
        signboardRef.current.style.opacity = `${signFade.toFixed(4)}`;
        signboardRef.current.style.transform = `translate3d(${signX.toFixed(2)}px, ${signY.toFixed(
          2
        )}px, 0) scale(${signScale.toFixed(4)}) perspective(720px) rotateY(-13deg)`;
      }

      // 4. Live 60 FPS Realistic Kyoto Documentary VFX
      ctx.clearRect(0, 0, width, height);

      // Coherent real-world spring breeze gust wave driving petals & mist together
      const windGust =
        0.72 + 0.52 * Math.sin(elapsed * 0.44) + 0.3 * Math.sin(elapsed * 1.18 + 1.4);
      const windSurge = clamp(windGust, 0.25, 1.75);

      // A. Drifting Golden-Hour Kyoto Mountain Mist Wisps Beyond the Torii Archway
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < mistWisps.length; i += 1) {
        const m = mistWisps[i];
        m.x += m.vx * (0.65 + windSurge * 0.35) * dt;
        if (m.x > width * 0.78) m.x = width * 0.22;
        if (m.x < width * 0.22) m.x = width * 0.78;

        const mx = m.x - mouseX * 11;
        const my = m.y + Math.sin(elapsed * 0.45 + m.phase) * 7 - mouseY * 6;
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

      // B. Multi-Layer Volumetric Golden-Hour Sunlight Shafts + Canopy Dapple Shimmer
      const sunOriginX = width * 0.5 - mouseX * 22;
      const sunOriginY = height * 0.11 - mouseY * 12;
      const rayPulse = 0.86 + Math.sin(elapsed * 0.72) * 0.14;

      for (let i = 0; i < activeRays.length; i += 1) {
        const r = activeRays[i];
        const driftAngle = r.angle + Math.sin(elapsed * 0.32 + i * 1.9) * 0.028 * windSurge;
        const len = height * r.lenMul;
        const x1 = sunOriginX + Math.sin(driftAngle - r.spread) * len;
        const y1 = sunOriginY + Math.cos(driftAngle - r.spread) * len;
        const x2 = sunOriginX + Math.sin(driftAngle + r.spread) * len;
        const y2 = sunOriginY + Math.cos(driftAngle + r.spread) * len;

        const grad = ctx.createLinearGradient(
          sunOriginX,
          sunOriginY,
          (x1 + x2) * 0.5,
          (y1 + y2) * 0.5
        );
        grad.addColorStop(0, `rgba(255, 244, 214, ${(r.alpha * 1.42 * rayPulse).toFixed(4)})`);
        grad.addColorStop(0.48, `rgba(255, 224, 186, ${(r.alpha * 0.62 * rayPulse).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(255, 212, 188, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sunOriginX, sunOriginY);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
      }

      // Subtle living dappled sunlight shimmer moving across upper cherry canopy & mossy stones
      const shimmerStrength = qualityProfile.canopyShimmerStrength;
      if (shimmerStrength > 0) {
        const sx = width * (0.5 + Math.sin(elapsed * 0.52) * 0.06) - mouseX * 14;
        const sy = height * (0.28 + Math.cos(elapsed * 0.44) * 0.03) - mouseY * 9;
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

      // Subtle warm optical lens halation around the sunlit Torii archway on 2K & 4K profiles
      if (qualityProfile.archwayHalation) {
        const hx = width * 0.5 - mouseX * 16;
        const hy = height * 0.44 - mouseY * 10;
        const hRad = Math.min(width, height) * (0.26 + currentProgress * 0.14);
        const hAlpha = (0.06 + currentProgress * 0.08) * rayPulse;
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

      // C. Distant Kyoto Mountain Birds Gliding Across the Upper Canopy Opening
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
        const bx = b.x - mouseX * 12;
        const by = b.y - mouseY * 7;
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

      // D. Sunlit Air Pollen & Golden Dust Motes
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < dustMotes.length; i += 1) {
        const m = dustMotes[i];
        m.x += (m.vx + Math.sin(elapsed * 0.65 + m.phase) * 4.5 * windSurge) * dt;
        m.y += m.vy * dt;
        if (m.y < -12) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const shimmer = 0.52 + 0.48 * Math.sin(elapsed * 1.9 + m.phase);
        const mx = m.x - mouseX * 16;
        const my = m.y - mouseY * 10;
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, m.radius * 2.8);
        grad.addColorStop(0, `rgba(255, 246, 220, ${(m.alpha * shimmer).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 224, 186, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, m.radius * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // E. Light-Reactive, Wind-Swept Somei-Yoshino Sakura Petals Across 3 Optical Depths
      const walkWind = 1 + walkEnergy * 1.15;
      for (let i = 0; i < activePetalCount; i += 1) {
        const p = petals[i];
        const depthWind = p.depth === 0 ? 0.72 : p.depth === 1 ? 1.0 : 1.32;
        const sway = Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
        p.x += (p.vx * windSurge + sway * 0.45) * dt * walkWind * depthWind;
        p.y += p.vy * (0.9 + windSurge * 0.14) * dt * walkWind;
        p.rot += p.vRot * (0.85 + windSurge * 0.3) * dt;
        p.flipPhase += p.flipSpeed * dt;

        if (p.y > height + 36 || p.x > width + 90) {
          const fresh = spawnPetal(false);
          p.x = fresh.x;
          p.y = fresh.y;
          p.depth = fresh.depth;
          p.size = fresh.size;
          p.toneIndex = fresh.toneIndex;
          p.alpha = fresh.alpha;
        }

        const parallaxMul = p.depth === 0 ? 7 : p.depth === 1 ? 16 : 32;
        const px = p.x - mouseX * parallaxMul;
        const py = p.y - mouseY * (parallaxMul * 0.65);

        // Compute real-time spatial sunlight exposure (brightest along central sunlit Kyoto canyon)
        const distFromSunAxis = Math.abs(px / Math.max(1, width) - 0.5);
        const heightLight = 1 - clamp(py / Math.max(1, height), 0, 1) * 0.45;
        const sunlightExposure = clamp((1 - distFromSunAxis * 2.15) * heightLight + 0.12, 0, 1);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        drawLightReactiveSakuraPetal(
          ctx,
          p.size,
          Math.cos(p.flipPhase),
          p.toneIndex,
          sunlightExposure,
          p.alpha,
          p.depth === 2
        );
        ctx.restore();
      }

      // F. Ultra-Fine Animated 35mm Cinema Film Emulsion Grain
      if (grainPattern) {
        ctx.save();
        const gx = ((elapsed * 195) % 128) | 0;
        const gy = ((elapsed * 135) % 128) | 0;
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
  }, [motionOn, sceneReady, qualityProfile, startGatePortalSequence]);

  if (!motionOn) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sakura Torii Gate Entrance"
        className="fixed inset-0 z-[150] flex items-center justify-center bg-[#141110] p-6"
      >
        <img
          src={masterSrc}
          alt="Golden-hour Kyoto Japanese Sakura Torii Gate"
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#f5e3d8]/25 bg-[#14100f]/88 p-8 text-center text-white shadow-2xl">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#f6c4d4] uppercase">
            Kyoto Sakura Approach · 桜参道
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
            Tarun&apos;s Portfolio
          </h1>
          <p className="mt-1 text-base font-medium text-[#f5dce4]">タルンのポートフォリオ</p>
          <button
            type="button"
            onClick={handleSkip}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#ff9ad5] px-6 py-3 text-sm font-bold text-[#140e16] transition-transform hover:-translate-y-0.5 hover:bg-[#ffb3e0]"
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
      role="dialog"
      aria-modal="true"
      aria-label="Adaptive 35mm Kyoto Sakura Torii Gate Entrance"
      className={`fixed inset-0 z-[150] select-none overflow-hidden bg-[#14100f] transition-opacity duration-600 ease-out ${
        phase === 'fadeout' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Synchronized Unified Reveal: Upscaled Master, Sunlight, Mist, Birds, Petals, Grain & UI
          ALL fade in together ONLY once the matched resolution WebP master finishes decoding */}
      <div
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-out ${
          sceneReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Single-Shot 35mm Continuous Gimbal Uphill Camera Stage */}
        <div ref={stageRef} className="absolute inset-0 h-full w-full will-change-transform">
          <div
            ref={dollyLayerRef}
            className="absolute -inset-6 will-change-transform"
            style={{ transformOrigin: '50% 52%' }}
          >
            <img
              ref={exposureImgRef}
              src={masterSrc}
              alt="Upscaled 35mm Kyoto golden-hour stone staircase leading continuously through an aged vermilion wooden Torii Gate"
              decoding="async"
              fetchPriority="high"
              draggable={false}
              onLoad={(e) => markSceneDecoded(e.currentTarget)}
              onError={() => setSceneReady(true)}
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Photographically Grounded Weathered Cedar Japanese Shrine Signboard ("Tarun's Portfolio" / "タルンのポートフォリオ") */}
          <div
            ref={signboardRef}
            className="pointer-events-none absolute right-[5%] bottom-[20%] z-[4] hidden will-change-transform sm:block md:right-[7%] lg:right-[10%]"
            style={{ transformOrigin: 'center bottom' }}
          >
            <div className="relative flex flex-col items-center drop-shadow-[0_18px_24px_rgba(12,10,8,0.72)]">
              <div
                className="h-4 w-[240px] rounded-t-sm border-b-2 border-[#181512]"
                style={{
                  background: 'linear-gradient(180deg, #332e28 0%, #201c18 100%)',
                  clipPath: 'polygon(6% 0%, 94% 0%, 100% 100%, 0% 100%)',
                }}
              />
              <div
                className="relative w-[220px] border-[5px] border-[#3d2b1d] px-4 py-3.5 text-center shadow-inner"
                style={{
                  background:
                    'repeating-linear-gradient(180deg, rgba(56,36,20,0.09) 0px, rgba(56,36,20,0.09) 2px, transparent 2px, transparent 6px), linear-gradient(165deg, #d6b68d 0%, #bf986b 55%, #9d774e 100%)',
                }}
              >
                <div className="pointer-events-none absolute inset-1.5 border border-[#7c2b26]/45" />
                <div className="mx-auto mb-1 flex items-center justify-center gap-1.5">
                  <span className="h-[1px] w-6 bg-[#7c2b26]/50" />
                  <span className="text-[11px] leading-none text-[#98312a]">✿</span>
                  <span className="h-[1px] w-6 bg-[#7c2b26]/50" />
                </div>
                <p
                  className="text-[18.5px] font-bold tracking-tight text-[#1e140d]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  Tarun&apos;s Portfolio
                </p>
                <div className="mx-auto my-1.5 h-[2px] w-28 bg-gradient-to-r from-transparent via-[#98312a]/75 to-transparent" />
                <p className="text-[13px] font-bold tracking-wider text-[#2c1b11]">
                  タルンのポートフォリオ
                </p>
                <span className="absolute right-2.5 bottom-2 flex h-5 w-5 items-center justify-center border border-[#98312a] bg-[#98312a]/10 text-[10px] font-bold text-[#98312a]">
                  櫻
                </span>
              </div>
              <div className="flex w-[172px] justify-between">
                <div className="h-14 w-3.5 bg-gradient-to-r from-[#281b12] via-[#412d1e] to-[#20150d]" />
                <div className="h-14 w-3.5 bg-gradient-to-r from-[#281b12] via-[#412d1e] to-[#20150d]" />
              </div>
            </div>
          </div>
        </div>

        {/* Natural Sunlit Overexposure Bloom Emerging From the Torii Gate Archway */}
        <div
          ref={archwayGlowRef}
          className="pointer-events-none absolute inset-0 z-[5] opacity-0"
          style={{
            background:
              'radial-gradient(circle at 50% 52%, rgba(255, 249, 236, 0.94) 0%, rgba(255, 224, 206, 0.52) 34%, rgba(255, 210, 200, 0) 72%)',
          }}
        />

        {/* Live Adaptive 60 FPS Realistic Kyoto VFX Canvas */}
        <canvas
          ref={vfxCanvasRef}
          className="pointer-events-none absolute inset-0 z-[6] h-full w-full"
        />

        {/* Natural 35mm Lens Vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[7]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 54%, rgba(12, 10, 8, 0.42) 100%)',
          }}
        />

        {/* Minimal Top Bar */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5 transition-opacity duration-500 ${
            showPortalBloom ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className="rounded-2xl border border-[#f5e3d8]/22 px-4 py-2 text-left shadow-xl"
            style={{ backgroundColor: 'rgba(18, 14, 13, 0.72)' }}
          >
            <p className="text-[10px] font-semibold tracking-[0.24em] text-[#f6c4d4] uppercase">
              Kyoto Sakura Season · 桜の季節
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              Tarun&apos;s Portfolio{' '}
              <span className="ml-1.5 text-xs font-normal text-[#f5dce4]/85">
                タルンのポートフォリオ
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            className="pointer-events-auto rounded-full border border-[#f5e3d8]/28 px-4 py-2 text-xs font-semibold tracking-wide text-white transition-all hover:border-[#ff9ad5] hover:bg-[#ff9ad5] hover:text-[#140c12]"
            style={{ backgroundColor: 'rgba(18, 14, 13, 0.76)' }}
          >
            Skip to Portfolio →
          </button>
        </div>

        {/* Clean Minimal Bottom Navigation Dock */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-5 sm:pb-6 transition-all duration-500 ${
            showPortalBloom ? 'translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <div
            className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#f5e3d8]/22 px-4 py-3.5 text-white shadow-2xl sm:px-6"
            style={{ backgroundColor: 'rgba(16, 13, 12, 0.8)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/90 sm:text-[13px]">
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#fce5ec]">
                  Scroll
                </span>
                <span className="text-white/45">or</span>
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#fce5ec]">
                  W A S D
                </span>
                <span className="text-white/45">/</span>
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#fce5ec]">
                  ↑ ↓ ← →
                </span>
                <span className="ml-0.5 text-white/85">to climb uphill · Move mouse to look</span>
              </div>

              <button
                type="button"
                onClick={() => setAutoWalk((v) => !v)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  autoWalk
                    ? 'bg-[#ff9ad5] text-[#140c12] shadow-[0_0_16px_rgba(255,154,213,0.45)]'
                    : 'border border-[#ff9ad5]/65 bg-[#ff9ad5]/15 text-[#ffdfee] hover:bg-[#ff9ad5] hover:text-[#140c12]'
                }`}
              >
                {autoWalk ? 'Walking Uphill…' : 'Walk Forward →'}
              </button>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <span className="text-[11px] font-medium tracking-wide text-[#f4d8e2]/90">
                Torii Gate Ascent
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
              <span className="w-20 text-right text-[11px] font-semibold text-white/90">
                {progressPct < 98 ? `${progressPct}%` : 'Entering…'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Torii Gate Entry Portal Overlay: Warm Golden-Sakura Overexposure + PIXELATED "WELCOME" Wording */}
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
