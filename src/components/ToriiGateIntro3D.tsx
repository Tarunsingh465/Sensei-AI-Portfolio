import React, { useCallback, useEffect, useRef, useState } from 'react';
import toriiApproachFarImg from '../assets/images/torii_approach_far_1796894223197.jpg';
import toriiCloseupGateImg from '../assets/images/torii_closeup_gate_1796894212927.jpg';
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

interface AnimePetal {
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
  depth: number; // 0 = far, 1 = mid, 2 = close lens bokeh
  color: string;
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

interface SunMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  alpha: number;
}

const PETAL_COLORS = [
  '#fff4f7',
  '#ffd8e6',
  '#ffb8d2',
  '#ff9cc2',
  '#ffe5de',
  '#f788ae',
];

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
 * Draw a smooth curved, heart-notched theatrical anime cherry blossom petal on Canvas2D.
 */
function drawAnimeSakuraPetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  flipScale: number,
  color: string,
  alpha: number,
  isBokeh: boolean
) {
  ctx.save();
  ctx.scale(1, Math.max(0.26, Math.abs(flipScale)));
  ctx.globalAlpha = alpha;

  if (isBokeh) {
    const grad = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 1.15);
    grad.addColorStop(0, color);
    grad.addColorStop(0.65, color);
    grad.addColorStop(1, 'rgba(255, 210, 226, 0)');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, -size, 0, size);
    grad.addColorStop(0, '#fff9fb');
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, '#e8789e');
    ctx.fillStyle = grad;
  }

  ctx.beginPath();
  ctx.moveTo(0, size * 0.92);
  ctx.bezierCurveTo(size * 0.82, size * 0.48, size * 0.92, -size * 0.45, size * 0.34, -size * 0.95);
  // Iconic cherry blossom cleft notch
  ctx.lineTo(0, -size * 0.66);
  ctx.lineTo(-size * 0.34, -size * 0.95);
  ctx.bezierCurveTo(-size * 0.92, -size * 0.45, -size * 0.82, size * 0.48, 0, size * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const ToriiGateIntro3D: React.FC<ToriiGateIntro3DProps> = ({ motionOn, onComplete }) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Direct DOM refs for zero-React-rerender 60 FPS GPU camera transforms
  const stageRef = useRef<HTMLDivElement | null>(null);
  const farLayerRef = useRef<HTMLDivElement | null>(null);
  const closeLayerRef = useRef<HTMLDivElement | null>(null);
  const signboardRef = useRef<HTMLDivElement | null>(null);
  const vfxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<PortalPhase>('walking');
  const [focusPulled, setFocusPulled] = useState<boolean>(false);
  const [focusCleared, setFocusCleared] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [autoWalk, setAutoWalk] = useState<boolean>(false);
  const [imagesReady, setImagesReady] = useState<boolean>(false);

  const phaseRef = useRef<PortalPhase>('walking');
  const autoWalkRef = useRef<boolean>(false);
  const portalTimersRef = useRef<number[]>([]);

  useEffect(() => {
    autoWalkRef.current = autoWalk;
  }, [autoWalk]);

  // Preload both theatrical keyframes so cross-dissolve is 100% seamless with zero flicker
  useEffect(() => {
    let alive = true;
    let loaded = 0;
    const mark = () => {
      loaded += 1;
      if (alive && loaded >= 2) {
        setImagesReady(true);
      }
    };
    const img1 = new Image();
    const img2 = new Image();
    img1.onload = mark;
    img1.onerror = mark;
    img2.onload = mark;
    img2.onerror = mark;
    img1.src = toriiApproachFarImg;
    img2.src = toriiCloseupGateImg;

    // Fallback safety so intro reveals immediately even on slow cache decode
    const fallback = window.setTimeout(() => {
      if (alive) setImagesReady(true);
    }, 350);

    return () => {
      alive = false;
      window.clearTimeout(fallback);
    };
  }, []);

  // Brief cinematic bokeh-to-sharp opening focus pull inspired by the reference Short
  useEffect(() => {
    if (!motionOn) {
      setFocusPulled(true);
      setFocusCleared(true);
      return;
    }
    if (!imagesReady) return;
    const tStart = window.setTimeout(() => setFocusPulled(true), 60);
    const tClear = window.setTimeout(() => setFocusCleared(true), 1000);
    return () => {
      window.clearTimeout(tStart);
      window.clearTimeout(tClear);
    };
  }, [motionOn, imagesReady]);

  // Lock background page scroll while intro is active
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
    }, 520);

    const t2 = window.setTimeout(() => {
      phaseRef.current = 'fadeout';
      setPhase('fadeout');
    }, 1820);

    const t3 = window.setTimeout(() => {
      onCompleteRef.current();
    }, 2380);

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

  // Locked 60 FPS GPU 2.5D After Effects Camera Rig + Live Anime Canvas2D VFX Engine
  useEffect(() => {
    if (!motionOn) return;
    const canvas = vfxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Populate lush multi-depth falling sakura petals (same graceful speed as main site, noticeably richer!)
    const petalCount = width < 768 ? 78 : 128;
    const petals: AnimePetal[] = [];
    const spawnPetal = (randomY: boolean): AnimePetal => {
      const roll = Math.random();
      const depth = roll < 0.34 ? 0 : roll < 0.88 ? 1 : 2;
      const size =
        depth === 0
          ? 3.2 + Math.random() * 2.6
          : depth === 1
            ? 5.8 + Math.random() * 4.4
            : 12.5 + Math.random() * 7.5;
      return {
        x: Math.random() * (width + 160) - 80,
        y: randomY ? Math.random() * height : -20 - Math.random() * 80,
        vx: (depth === 0 ? 12 : depth === 1 ? 24 : 42) + Math.random() * 20,
        vy: (depth === 0 ? 22 : depth === 1 ? 36 : 56) + Math.random() * 24,
        size,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.4,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: (depth === 0 ? 14 : depth === 1 ? 26 : 38) + Math.random() * 14,
        swayFreq: 0.75 + Math.random() * 0.7,
        depth,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
        alpha: depth === 0 ? 0.62 : depth === 1 ? 0.88 : 0.42,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpeed: 1.4 + Math.random() * 1.6,
      };
    };
    for (let i = 0; i < petalCount; i += 1) {
      petals.push(spawnPetal(true));
    }

    // Graceful soaring birds high in the bright V-shaped golden sky canyon
    const birds: SkyBird[] = Array.from({ length: 8 }, (_, i) => ({
      x: width * (0.25 + (i / 8) * 0.52),
      y: height * (0.06 + (i % 4) * 0.055),
      vx: (i % 2 === 0 ? 1 : -1) * (16 + (i % 3) * 8),
      vy: (Math.random() - 0.5) * 3,
      scale: 0.55 + (i % 3) * 0.22,
      flapPhase: i * 1.3,
      flapSpeed: 4.8 + (i % 3) * 0.9,
      glideOffset: i * 0.9,
    }));

    // Floating Makoto Shinkai golden sunlight dust motes
    const motes: SunMote[] = Array.from({ length: 42 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 9,
      vy: -(6 + Math.random() * 14),
      radius: 1.2 + Math.random() * 2.6,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    // Smooth camera state (all lerped in rAF for buttery 60 FPS inertia)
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
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // 1. Uphill Dolly Camera Kinematics
      if (phaseRef.current === 'walking') {
        const walkRate = 0.22; // ~4.5s smooth cinematic stroll uphill
        if (keys.forward || autoWalkRef.current) {
          targetProgress = clamp(targetProgress + walkRate * dt, 0, 1);
        }
        if (keys.backward) {
          targetProgress = clamp(targetProgress - walkRate * dt, 0, 1);
        }
        if (keys.left) {
          targetPanX = clamp(targetPanX + 95 * dt, -46, 46);
        }
        if (keys.right) {
          targetPanX = clamp(targetPanX - 95 * dt, -46, 46);
        }

        const prevProg = currentProgress;
        const damp = 1 - Math.exp(-6.5 * dt);
        currentProgress = lerp(currentProgress, targetProgress, damp);
        currentPanX = lerp(currentPanX, targetPanX, damp);

        const speed = Math.abs(currentProgress - prevProg) / Math.max(dt, 0.001);
        if (speed > 0.004) {
          walkBobPhase += dt * Math.min(9.2, 4.4 + speed * 20);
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
        // Glide straight through the sunlit Torii Gate archway!
        const portalDamp = 1 - Math.exp(-3.2 * dt);
        currentProgress = lerp(currentProgress, 1.0, portalDamp);
        portalZoomBoost = lerp(portalZoomBoost, 0.42, 1 - Math.exp(-2.6 * dt));
        currentPanX = lerp(currentPanX, 0, portalDamp);
      }

      // Smooth subtle mouse look inertia
      const lookDamp = 1 - Math.exp(-5.0 * dt);
      mouseX = lerp(mouseX, phaseRef.current === 'walking' ? mouseTargetX : 0, lookDamp);
      mouseY = lerp(mouseY, phaseRef.current === 'walking' ? mouseTargetY : 0, lookDamp);

      const walkBobY =
        phaseRef.current === 'walking'
          ? Math.sin(walkBobPhase) * 3.8 * clamp(Math.abs(targetProgress - currentProgress) * 14, 0, 1)
          : 0;
      const idleBreath = Math.sin(elapsed * 0.75) * 0.008;

      // 2. Apply GPU-Accelerated 2.5D After Effects Camera Transforms to Keyframes
      // Cross-dissolve smoothly from uphill far approach -> towering close-up Torii Gate between 44% and 68%
      const blend = smoothstep(0.42, 0.68, currentProgress);

      const farScale = 1.05 + currentProgress * 0.88 + idleBreath;
      const farTx = -mouseX * 16 + currentPanX * 0.7;
      const farTy = -mouseY * 10 + walkBobY + currentProgress * 22;

      const closeLocal = clamp((currentProgress - 0.36) / 0.64, 0, 1);
      const closeScale = 1.03 + closeLocal * 0.48 + portalZoomBoost + idleBreath;
      const closeTx = -mouseX * 22 + currentPanX;
      const closeTy = -mouseY * 13 + walkBobY + closeLocal * 16;

      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(1200px) rotateY(${(-mouseX * 1.9).toFixed(
          3
        )}deg) rotateX(${(mouseY * 1.25).toFixed(3)}deg)`;
      }

      if (farLayerRef.current) {
        farLayerRef.current.style.opacity = `${(1 - blend).toFixed(4)}`;
        farLayerRef.current.style.transform = `translate3d(${farTx.toFixed(2)}px, ${farTy.toFixed(
          2
        )}px, 0) scale(${farScale.toFixed(4)})`;
      }

      if (closeLayerRef.current) {
        closeLayerRef.current.style.opacity = `${blend.toFixed(4)}`;
        closeLayerRef.current.style.transform = `translate3d(${closeTx.toFixed(2)}px, ${closeTy.toFixed(
          2
        )}px, 0) scale(${closeScale.toFixed(4)})`;
      }

      // 3. Perspective-Tracked Wooden Shrine Signboard ("Tarun's Portfolio" / "タルンのポートフォリオ")
      // Anchored naturally beside the right side of the Torii Gate approach, scaling smoothly as you walk past!
      if (signboardRef.current) {
        const signScale = 0.62 + currentProgress * 0.68;
        const signX = currentProgress * 88 - mouseX * 32 + currentPanX * 1.35;
        const signY = currentProgress * 36 - mouseY * 18 + walkBobY * 1.4;
        const signFade = 1 - smoothstep(0.76, 0.94, currentProgress);
        signboardRef.current.style.opacity = `${signFade.toFixed(4)}`;
        signboardRef.current.style.transform = `translate3d(${signX.toFixed(2)}px, ${signY.toFixed(
          2
        )}px, 0) scale(${signScale.toFixed(4)}) perspective(700px) rotateY(-12deg)`;
      }

      // 4. Render 60 FPS Live Anime Movie Canvas2D VFX (Sunbeams + Soaring Birds + Dust Motes + Petals)
      ctx.clearRect(0, 0, width, height);

      // A. Breathing Volumetric Golden Sunbeams streaming down from the upper sky canyon
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sunOriginX = width * 0.51 - mouseX * 26;
      const sunOriginY = height * 0.14 - mouseY * 14;
      const rayPulse = 0.85 + Math.sin(elapsed * 0.85) * 0.15;

      const rays = [
        { angle: 0.42, spread: 0.14, len: height * 1.05, alpha: 0.12 * rayPulse },
        { angle: 0.24, spread: 0.11, len: height * 0.95, alpha: 0.1 * rayPulse },
        { angle: -0.18, spread: 0.13, len: height * 0.92, alpha: 0.08 * rayPulse },
      ];
      for (let i = 0; i < rays.length; i += 1) {
        const r = rays[i];
        const driftAngle = r.angle + Math.sin(elapsed * 0.35 + i * 2) * 0.03;
        const x1 = sunOriginX + Math.sin(driftAngle - r.spread) * r.len;
        const y1 = sunOriginY + Math.cos(driftAngle - r.spread) * r.len;
        const x2 = sunOriginX + Math.sin(driftAngle + r.spread) * r.len;
        const y2 = sunOriginY + Math.cos(driftAngle + r.spread) * r.len;

        const grad = ctx.createLinearGradient(sunOriginX, sunOriginY, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
        grad.addColorStop(0, `rgba(255, 240, 204, ${r.alpha * 1.45})`);
        grad.addColorStop(0.45, `rgba(255, 212, 188, ${r.alpha * 0.72})`);
        grad.addColorStop(1, 'rgba(255, 190, 200, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sunOriginX, sunOriginY);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // B. Graceful Soaring Birds Gliding Across the Glowing Sky Canyon
      ctx.save();
      for (let i = 0; i < birds.length; i += 1) {
        const b = birds[i];
        b.x += b.vx * dt;
        b.y += (b.vy + Math.sin(elapsed * 0.9 + b.glideOffset) * 4.5) * dt;
        if (b.x > width * 0.85 && b.vx > 0) b.x = width * 0.15;
        if (b.x < width * 0.15 && b.vx < 0) b.x = width * 0.85;
        if (b.y < height * 0.03) b.y = height * 0.24;
        if (b.y > height * 0.28) b.y = height * 0.05;

        const wingAmp = Math.sin(elapsed * b.flapSpeed + b.flapPhase) * 6.5 * b.scale;
        const bx = b.x - mouseX * 14;
        const by = b.y - mouseY * 8;
        const span = 11.5 * b.scale;

        ctx.strokeStyle = 'rgba(58, 28, 38, 0.52)';
        ctx.lineWidth = Math.max(1.2, 1.8 * b.scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - span, by - wingAmp);
        ctx.quadraticCurveTo(bx - span * 0.45, by - Math.abs(wingAmp) * 0.45 - 2.2 * b.scale, bx, by);
        ctx.quadraticCurveTo(bx + span * 0.45, by - Math.abs(wingAmp) * 0.45 - 2.2 * b.scale, bx + span, by - wingAmp);
        ctx.stroke();
      }
      ctx.restore();

      // C. Floating Golden Sunlight Motes (Makoto Shinkai atmosphere)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        m.x += (m.vx + Math.sin(elapsed * 0.7 + m.phase) * 5) * dt;
        m.y += m.vy * dt;
        if (m.y < -12) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const shimmer = 0.5 + 0.5 * Math.sin(elapsed * 2.2 + m.phase);
        const mx = m.x - mouseX * 18;
        const my = m.y - mouseY * 12;
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, m.radius * 3.2);
        grad.addColorStop(0, `rgba(255, 246, 214, ${(m.alpha * shimmer).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 218, 178, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, m.radius * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // D. 3-Depth-Plane High-Resolution Smooth Falling Sakura Petals
      // Slight gentle wind acceleration when walking uphill so petals stream naturally past you!
      const walkWind = 1 + clamp(Math.abs(targetProgress - currentProgress) * 10, 0, 1.4);
      for (let i = 0; i < petals.length; i += 1) {
        const p = petals[i];
        const sway = Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
        p.x += (p.vx + sway * 0.45) * dt * walkWind;
        p.y += p.vy * dt * walkWind;
        p.rot += p.vRot * dt;
        p.flipPhase += p.flipSpeed * dt;

        if (p.y > height + 36 || p.x > width + 80) {
          const fresh = spawnPetal(false);
          p.x = fresh.x;
          p.y = fresh.y;
          p.depth = fresh.depth;
          p.size = fresh.size;
          p.color = fresh.color;
          p.alpha = fresh.alpha;
        }

        const parallaxMul = p.depth === 0 ? 8 : p.depth === 1 ? 18 : 34;
        const px = p.x - mouseX * parallaxMul;
        const py = p.y - mouseY * (parallaxMul * 0.65);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        drawAnimeSakuraPetal(
          ctx,
          p.size,
          Math.cos(p.flipPhase),
          p.color,
          p.alpha,
          p.depth === 2
        );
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
  }, [motionOn, startGatePortalSequence]);

  // Clean reduced-motion fallback using the same theatrical artwork
  if (!motionOn) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sakura Torii Gate Entrance"
        className="fixed inset-0 z-[150] flex items-center justify-center bg-[#180d12] p-6"
      >
        <img
          src={toriiApproachFarImg}
          alt="Golden-hour Japanese Sakura Torii Gate"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#ffd8e2]/30 bg-[#160b11]/88 p-8 text-center text-white shadow-2xl">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#ffb8cb] uppercase">
            Sakura Shrine Approach · 桜参道
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
            Tarun&apos;s Portfolio
          </h1>
          <p className="mt-1 text-base font-medium text-[#ffd6e2]">タルンのポートフォリオ</p>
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
      aria-label="Cinematic Japanese Sakura Torii Gate Entrance"
      className={`fixed inset-0 z-[150] select-none overflow-hidden bg-[#170c11] transition-opacity duration-500 ${
        phase === 'fadeout' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* 2.5D Hardware-Accelerated After Effects Camera Stage */}
      <div
        ref={stageRef}
        className="absolute inset-0 h-full w-full will-change-transform transition-[filter] duration-900 ease-out"
        style={
          focusCleared
            ? undefined
            : {
                filter: focusPulled ? 'blur(0px) brightness(1)' : 'blur(10px) brightness(1.14)',
              }
        }
      >
        {/* Keyframe 1: Uphill Shrine Steps & Distant Ancient Vine-Draped Torii Gate */}
        <div
          ref={farLayerRef}
          className="absolute -inset-6 will-change-transform"
          style={{ transformOrigin: '50% 44%' }}
        >
          <img
            src={toriiApproachFarImg}
            alt="Uphill shrine staircase leading to an ancient cherry blossom Torii Gate"
            draggable={false}
            className="h-full w-full object-cover object-center"
          />
        </div>

        {/* Keyframe 2: Towering Close-Up Torii Gate Archway With Sunbeams Pouring Through */}
        <div
          ref={closeLayerRef}
          className="absolute -inset-6 opacity-0 will-change-transform"
          style={{ transformOrigin: '50% 52%' }}
        >
          <img
            src={toriiCloseupGateImg}
            alt="Close-up view stepping through the sunlit cherry blossom Torii Gate"
            draggable={false}
            className="h-full w-full object-cover object-center"
          />
        </div>

        {/* Authentic Perspective-Tracked Wooden Japanese Shrine Signboard (Koma-fuda) Beside the Torii Gate */}
        <div
          ref={signboardRef}
          className="pointer-events-none absolute right-[5%] bottom-[22%] z-[4] hidden will-change-transform sm:block md:right-[8%] lg:right-[11%]"
          style={{ transformOrigin: 'center bottom' }}
        >
          <div className="relative flex flex-col items-center drop-shadow-[0_18px_28px_rgba(12,4,8,0.68)]">
            {/* Dark Sloped Japanese Shrine Roof Eaves */}
            <div
              className="h-4 w-[244px] rounded-t-sm border-b-2 border-[#16100d]"
              style={{
                background: 'linear-gradient(180deg, #2d2624 0%, #1d1715 100%)',
                clipPath: 'polygon(6% 0%, 94% 0%, 100% 100%, 0% 100%)',
              }}
            />
            {/* Aged Cedar Wooden Notice Board */}
            <div
              className="relative w-[224px] border-[5px] border-[#3a2618] px-4 py-3.5 text-center shadow-inner"
              style={{
                background:
                  'repeating-linear-gradient(180deg, rgba(64,38,20,0.08) 0px, rgba(64,38,20,0.08) 2px, transparent 2px, transparent 7px), linear-gradient(180deg, #d2ae82 0%, #be9465 55%, #a87e52 100%)',
              }}
            >
              {/* Subtle inner traditional crimson frame */}
              <div className="pointer-events-none absolute inset-1.5 border border-[#8e2934]/45" />

              {/* Small Sakura crest */}
              <div className="mx-auto mb-1 flex items-center justify-center gap-1.5">
                <span className="h-[1px] w-6 bg-[#8e2934]/50" />
                <span className="text-[11px] leading-none text-[#a82c3a]">✿</span>
                <span className="h-[1px] w-6 bg-[#8e2934]/50" />
              </div>

              <p
                className="text-[19px] font-bold tracking-tight text-[#1e120b]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Tarun&apos;s Portfolio
              </p>

              <div className="mx-auto my-1.5 h-[2px] w-28 bg-gradient-to-r from-transparent via-[#a62c38]/80 to-transparent" />

              <p className="text-[13px] font-bold tracking-wider text-[#2d180f]">
                タルンのポートフォリオ
              </p>

              {/* Miniature vermilion hanko stamp */}
              <span className="absolute right-2.5 bottom-2 flex h-5 w-5 items-center justify-center border border-[#a82934] bg-[#a82934]/12 text-[10px] font-bold text-[#a82934]">
                櫻
              </span>
            </div>

            {/* Twin Aged Timber Support Posts */}
            <div className="flex w-[176px] justify-between">
              <div className="h-14 w-3.5 bg-gradient-to-r from-[#2c1c12] via-[#462f1f] to-[#24160e]" />
              <div className="h-14 w-3.5 bg-gradient-to-r from-[#2c1c12] via-[#462f1f] to-[#24160e]" />
            </div>
          </div>
        </div>
      </div>

      {/* Live 60 FPS Theatrical Anime Canvas2D VFX (Sunbeams + Soaring Birds + Dust Motes + Smooth Petals) */}
      <canvas
        ref={vfxCanvasRef}
        className="pointer-events-none absolute inset-0 z-[6] h-full w-full"
      />

      {/* Subtle Cinema Vignette Grading */}
      <div
        className="pointer-events-none absolute inset-0 z-[7]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 50%, rgba(18, 7, 12, 0.44) 100%)',
        }}
      />

      {/* Minimal Top Bar (Clean Modern Smooth Typography — Not Pixelated) */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5 transition-opacity duration-500 ${
          showPortalBloom ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className="rounded-2xl border border-[#ffd8e4]/25 px-4 py-2 text-left shadow-xl"
          style={{ backgroundColor: 'rgba(18, 9, 14, 0.72)' }}
        >
          <p className="text-[10px] font-semibold tracking-[0.24em] text-[#ffb8ce] uppercase">
            Sakura Season · 桜の季節
          </p>
          <p className="mt-0.5 text-sm font-semibold text-white">
            Tarun&apos;s Portfolio{' '}
            <span className="ml-1.5 text-xs font-normal text-[#ffd9e6]/85">
              タルンのポートフォリオ
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="pointer-events-auto rounded-full border border-[#ffd8e4]/30 px-4 py-2 text-xs font-semibold tracking-wide text-white transition-all hover:border-[#ff9ad5] hover:bg-[#ff9ad5] hover:text-[#140c12]"
          style={{ backgroundColor: 'rgba(18, 9, 14, 0.76)' }}
        >
          Skip to Portfolio →
        </button>
      </div>

      {/* Ultra-Clean Studio Bottom Navigation Bar (Smooth Modern Typography) */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-5 sm:pb-6 transition-all duration-500 ${
          showPortalBloom ? 'translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div
          className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#ffd8e4]/25 px-4 py-3.5 text-white shadow-2xl sm:px-6"
          style={{ backgroundColor: 'rgba(16, 8, 13, 0.8)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/90 sm:text-[13px]">
              <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#ffe0eb]">
                Scroll
              </span>
              <span className="text-white/45">or</span>
              <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#ffe0eb]">
                W A S D
              </span>
              <span className="text-white/45">/</span>
              <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#ffe0eb]">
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
            <span className="text-[11px] font-medium tracking-wide text-[#ffd6e4]/90">
              Torii Gate Ascent
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, #ffbe88 0%, #f486ab 58%, #fff0f6 100%)',
                }}
              />
            </div>
            <span className="w-20 text-right text-[11px] font-semibold text-white/90">
              {progressPct < 98 ? `${progressPct}%` : 'Entering…'}
            </span>
          </div>
        </div>
      </div>

      {/* Torii Gate Entry Portal Overlay: Golden-Sakura Radiance + PIXELATED "WELCOME" Wording */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500 ${
          showPortalBloom ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255, 249, 244, 0.97) 0%, rgba(255, 198, 218, 0.94) 48%, rgba(26, 11, 18, 0.96) 100%)',
        }}
      >
        <div
          className={`flex flex-col items-center transition-all duration-500 ${
            showPixelWelcome ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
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
