import React, { useEffect, useRef } from 'react';
import {
  getAdaptiveDpr,
  getAmbientFrameIntervalMs,
  getParticleScale,
  getPerformanceTier,
  subscribePerformanceTier,
} from '../utils/performanceTier';

let sharedSnowHaloCanvas: HTMLCanvasElement | null = null;
function getSharedSnowHaloCanvas(): HTMLCanvasElement | null {
  if (sharedSnowHaloCanvas) return sharedSnowHaloCanvas;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const gCtx = c.getContext('2d');
  if (!gCtx) return null;
  const grad = gCtx.createRadialGradient(12, 12, 0, 12, 12, 11);
  grad.addColorStop(0, 'rgba(220, 238, 255, 0.42)');
  grad.addColorStop(1, 'rgba(220, 238, 255, 0)');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 24, 24);
  sharedSnowHaloCanvas = c;
  return c;
}

type ParticleKind =
  | 'petal'
  | 'flower'
  | 'leaf'
  | 'snow-crystal'
  | 'snow-flurry'
  | 'snow-speck';

interface PixelSakuraParticle {
  stratum: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  swayPhase: number;
  swayAmp: number;
  kind: ParticleKind;
  scale: number;
  color: string;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

const PETAL_COLORS_LIGHT = ['#FF9AD5', '#F3ACF0', '#FF7EC8', '#FFC6E8'];
const PETAL_COLORS_DARK = ['#FF9AD5', '#F3ACF0', '#FFD6EE', '#FFEAF6'];
const SNOW_COLORS = ['#FFFFFF', '#EAF4FF', '#D6E9FF', '#F2ECFF'];

/**
 * Crisp 16x16 pixel-art Sakura Tree with gnarled Jet Ink trunk,
 * layered pink blossom canopy, and mint sakura leaves.
 */
const SAKURA_TREE_GRID = [
  '......PPPP......',
  '....PPSSSSPP....',
  '...PSSLPPSSPP...',
  '..PPSPPPPSSSPP..',
  '.PPSSPPPPPSSSPP.',
  '.PSSPPPGGPPSSPP.',
  '..PPSSPPPPSSPP..',
  '...PPKKPPKKPP...',
  '....PPKKKKPP....',
  '......KKKK......',
  '......KKK.......',
  '.....KKKK.......',
  '.....KKK........',
  '....KKKKK.......',
  '...KKKKKKK......',
  '..KKKKKKKKK.....',
];

/**
 * Crisp 18x9 overhanging pixel-art Sakura Blossom Branch for corner framing.
 */
const SAKURA_BRANCH_GRID = [
  'KKKKKK............',
  'PPKKKKKK...PPP....',
  'PSSPPKKKKPPSSSP...',
  '.PPSSPPKKKKPPSSP..',
  '..PPPGGPPKKKKPSP..',
  '....PPSSPP..KKPP..',
  '.....PPPP...PPP...',
  '......PP.....G....',
  '..................',
];

export const PixelSakuraTree: React.FC<{
  className?: string;
  flipX?: boolean;
  darkBg?: boolean;
}> = ({ className = 'h-40 w-40', flipX = false, darkBg = false }) => {
  const colors: Record<string, string> = {
    K: darkBg ? '#56416A' : '#1E1420',
    P: '#FF9AD5',
    S: darkBg ? '#FFD6EE' : '#F3ACF0',
    L: '#FFFFFF',
    G: darkBg ? '#34D399' : '#22C98A',
  };

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      style={{ transform: flipX ? 'scaleX(-1)' : undefined }}
    >
      {SAKURA_TREE_GRID.map((row, y) =>
        row.split('').map((ch, x) => {
          const fill = colors[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1.03} height={1.03} fill={fill} />;
        })
      )}
    </svg>
  );
};

export const PixelSakuraBranch: React.FC<{
  className?: string;
  flipX?: boolean;
  darkBg?: boolean;
}> = ({ className = 'h-24 w-44', flipX = false, darkBg = false }) => {
  const colors: Record<string, string> = {
    K: darkBg ? '#5E4773' : '#1E1420',
    P: '#FF9AD5',
    S: darkBg ? '#FFD6EE' : '#F3ACF0',
    G: darkBg ? '#34D399' : '#22C98A',
  };

  return (
    <svg
      viewBox="0 0 18 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      style={{ transform: flipX ? 'scaleX(-1)' : undefined }}
    >
      {SAKURA_BRANCH_GRID.map((row, y) =>
        row.split('').map((ch, x) => {
          const fill = colors[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1.03} height={1.03} fill={fill} />;
        })
      )}
    </svg>
  );
};

/**
 * Crisp Pixelated Sakura Petals, 5-Pixel Flowers, Emerald Leaves & Starlight Snowflakes.
 * Uses stratified uniform column spawning so particles stay evenly spread across the full screen.
 */
export const SakuraFallCanvas: React.FC<{
  active: boolean;
  density?: 'portrait' | 'hero' | 'footer' | 'intro';
  darkBg?: boolean;
  snowfall?: boolean;
  className?: string;
}> = ({ active, density = 'hero', darkBg = false, snowfall = false, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!active) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    let particles: PixelSakuraParticle[] = [];
    let lastTime = performance.now();
    let width = 1;
    let height = 1;

    const sakuraPalette = darkBg ? PETAL_COLORS_DARK : PETAL_COLORS_LIGHT;

    const targetCount = () => {
      const scale = getParticleScale();
      let base: number;
      if (density === 'portrait') base = snowfall ? 28 : 22;
      else if (density === 'intro') base = snowfall ? 116 : 92;
      else if (density === 'footer') {
        base = snowfall ? (width >= 1024 ? 72 : 44) : width >= 1024 ? 54 : 34;
      } else {
        base = snowfall
          ? width >= 1280 ? 84 : width >= 768 ? 58 : 40
          : width >= 1280 ? 64 : width >= 768 ? 46 : 32;
      }
      return Math.max(8, Math.round(base * scale));
    };

    const spawn = (stratum: number, total: number, initialSpread: boolean): PixelSakuraParticle => {
      let kind: ParticleKind;
      let color: string;
      let alpha: number;

      if (snowfall && Math.random() < 0.48) {
        const snowRoll = Math.random();
        kind =
          snowRoll < 0.34
            ? 'snow-crystal'
            : snowRoll < 0.74
              ? 'snow-flurry'
              : 'snow-speck';
        color = SNOW_COLORS[Math.floor(Math.random() * SNOW_COLORS.length)];
        alpha = density === 'portrait' ? 0.86 : 0.7 + Math.random() * 0.24;
      } else {
        const kindRoll = Math.random();
        kind = kindRoll < 0.56 ? 'petal' : kindRoll < 0.82 ? 'flower' : 'leaf';
        color = sakuraPalette[Math.floor(Math.random() * sakuraPalette.length)];
        alpha = density === 'portrait' ? 0.82 : darkBg ? 0.82 : 0.72;
      }

      const baseScale =
        density === 'portrait'
          ? 3
          : kind === 'flower' || kind === 'snow-crystal'
            ? 4
            : 4 + Math.floor(Math.random() * 2);

      const safeTotal = Math.max(1, total);
      const colWidth = width / safeTotal;
      const x = stratum * colWidth + (0.12 + Math.random() * 0.76) * colWidth;
      const rowIdx = (stratum * 7 + Math.floor(Math.random() * 3)) % safeTotal;
      const y = initialSpread
        ? ((rowIdx + Math.random()) / safeTotal) * height
        : -14 - Math.random() * 48;

      return {
        stratum,
        x,
        y,
        vx: density === 'portrait' ? -9 - Math.random() * 12 : -15 - Math.random() * 20,
        vy: density === 'portrait' ? 24 + Math.random() * 20 : 30 + Math.random() * 30,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: density === 'portrait' ? 5 + Math.random() * 7 : 9 + Math.random() * 15,
        kind,
        scale: baseScale,
        color,
        alpha,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.75 + Math.random() * 1.15,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = getAdaptiveDpr(2);
      const nextW = Math.round(width * dpr);
      const nextH = Math.round(height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = targetCount();
      if (particles.length !== count) {
        particles = Array.from({ length: count }, (_, idx) => spawn(idx, count, true));
      }
    };

    const snowHaloSprite = getSharedSnowHaloCanvas();
    let activeTier = getPerformanceTier();

    const drawParticle = (p: PixelSakuraParticle, now: number) => {
      const px = Math.round(p.x + Math.sin(now * 0.002 + p.swayPhase) * p.swayAmp);
      const py = Math.round(p.y);
      const s = p.scale;

      if (p.kind === 'snow-crystal') {
        const twinkle =
          0.66 + 0.34 * Math.sin(now * 0.0028 * p.twinkleSpeed + p.twinklePhase);
        if (activeTier !== 'lite' && snowHaloSprite) {
          ctx.globalAlpha = twinkle * 0.8;
          ctx.drawImage(snowHaloSprite, px - s * 2, py - s * 2, s * 5, s * 5);
        }

        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py - s, s, s);
        ctx.fillRect(px - s, py, s, s);
        ctx.fillRect(px + s, py, s, s);
        ctx.fillRect(px, py + s, s, s);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px, py, s, s);
      } else if (p.kind === 'snow-flurry') {
        const twinkle =
          0.72 + 0.28 * Math.sin(now * 0.0024 * p.twinkleSpeed + p.twinklePhase);
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, s, s);
        ctx.fillRect(px + s, py + Math.round(s * 0.6), s, s);
        ctx.fillStyle = '#FFFFFF';
        const glint = Math.max(2, Math.round(s * 0.55));
        ctx.fillRect(px, py, glint, glint);
      } else if (p.kind === 'snow-speck') {
        const twinkle =
          0.55 + 0.45 * Math.sin(now * 0.0036 * p.twinkleSpeed + p.twinklePhase);
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = '#DCEEFF';
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px + 1, py + 1, Math.max(2, s - 2), Math.max(2, s - 2));
      } else if (p.kind === 'flower') {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py - s, s, s);
        ctx.fillRect(px - s, py, s, s);
        ctx.fillRect(px + s, py, s, s);
        ctx.fillRect(px, py + s, s, s);
        ctx.fillStyle = darkBg ? '#0B1020' : '#B82E96';
        ctx.fillRect(px, py, s, s);
      } else if (p.kind === 'leaf') {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = darkBg ? '#34D399' : '#22C98A';
        ctx.fillRect(px, py, s, s);
        ctx.fillRect(px + s, py - s, s, s);
        ctx.fillStyle = '#149E6B';
        ctx.fillRect(px + s, py, s, s);
      } else {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, s, s);
        ctx.fillRect(px + s, py + Math.round(s * 0.6), s, s);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(
          px,
          py,
          Math.max(2, Math.round(s * 0.45)),
          Math.max(2, Math.round(s * 0.45))
        );
      }
    };

    let inView = true;
    let disposed = false;

    const shouldRun = () => inView && !document.hidden && !disposed;

    const ensureLoop = () => {
      if (shouldRun() && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (now: number) => {
      rafId = 0;
      if (!shouldRun()) return;

      const minGap = getAmbientFrameIntervalMs();
      const elapsedMs = now - lastTime;
      if (minGap > 0 && elapsedMs < minGap) {
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const total = particles.length;
      for (let i = 0; i < total; i++) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // Seamless horizontal wrap preserves uniform horizontal distribution
        if (p.x < -28) {
          p.x = width + 16;
        }
        if (p.y > height + 20) {
          particles[i] = spawn(p.stratum, total, false);
        }
        drawParticle(particles[i], now);
      }
      ctx.globalAlpha = 1;

      if (shouldRun()) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        resize();
      });
    });
    ro.observe(canvas.parentElement ?? canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) ensureLoop();
              else stopLoop();
            },
            { threshold: 0.01, rootMargin: '80px' }
          )
        : null;
    io?.observe(canvas.parentElement ?? canvas);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else ensureLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const unsubTier = subscribePerformanceTier((nextTier) => {
      activeTier = nextTier;
      resize();
    });

    ensureLoop();

    return () => {
      disposed = true;
      stopLoop();
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      io?.disconnect();
      ro.disconnect();
      unsubTier();
      document.removeEventListener('visibilitychange', onVisibility);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, density, darkBg, snowfall]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`sakura-fall-canvas pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
