import React, { useEffect, useRef } from 'react';

interface SakuraParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  swayPhase: number;
  swayAmp: number;
  kind: 'petal' | 'flower' | 'leaf';
  scale: number;
  color: string;
  alpha: number;
}

const PETAL_COLORS_LIGHT = ['#FF9AD5', '#F3ACF0', '#FF7EC8', '#FFC6E8'];
const PETAL_COLORS_DARK = ['#FF9AD5', '#F3ACF0', '#FFD6EE', '#FFFFFF'];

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

export const SakuraFallCanvas: React.FC<{
  active: boolean;
  density?: 'portrait' | 'hero' | 'footer' | 'intro';
  darkBg?: boolean;
  className?: string;
}> = ({ active, density = 'hero', darkBg = false, className = '' }) => {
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
    let particles: SakuraParticle[] = [];
    let lastTime = performance.now();
    let width = 1;
    let height = 1;

    const palette = darkBg ? PETAL_COLORS_DARK : PETAL_COLORS_LIGHT;

    const targetCount = () => {
      if (density === 'portrait') return 26;
      if (density === 'intro') return 92;
      if (density === 'footer') return width >= 1024 ? 68 : 40;
      return width >= 1280 ? 84 : width >= 768 ? 58 : 38;
    };

    const spawn = (randomY: boolean): SakuraParticle => {
      const kindRoll = Math.random();
      const kind: SakuraParticle['kind'] =
        kindRoll < 0.56 ? 'petal' : kindRoll < 0.82 ? 'flower' : 'leaf';
      const baseScale = density === 'portrait' ? 3 : kind === 'flower' ? 4 : 4 + Math.floor(Math.random() * 2);

      return {
        x: Math.random() * (width + 40),
        y: randomY ? Math.random() * height : -14 - Math.random() * 48,
        vx: density === 'portrait' ? -10 - Math.random() * 14 : -18 - Math.random() * 26,
        vy: density === 'portrait' ? 24 + Math.random() * 22 : 32 + Math.random() * 34,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: density === 'portrait' ? 5 + Math.random() * 8 : 10 + Math.random() * 18,
        kind,
        scale: baseScale,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: density === 'portrait' ? 0.82 : darkBg ? 0.84 : 0.72,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = targetCount();
      if (particles.length !== count) {
        particles = Array.from({ length: count }, () => spawn(true));
      }
    };

    const drawParticle = (p: SakuraParticle, now: number) => {
      const px = Math.round(p.x + Math.sin(now * 0.002 + p.swayPhase) * p.swayAmp);
      const py = Math.round(p.y);
      const s = p.scale;

      ctx.save();
      ctx.globalAlpha = p.alpha;

      if (p.kind === 'flower') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py - s, s, s);
        ctx.fillRect(px - s, py, s, s);
        ctx.fillRect(px + s, py, s, s);
        ctx.fillRect(px, py + s, s, s);
        ctx.fillStyle = darkBg ? '#0A0A0A' : '#B82E96';
        ctx.fillRect(px, py, s, s);
      } else if (p.kind === 'leaf') {
        ctx.fillStyle = '#22C98A';
        ctx.fillRect(px, py, s, s);
        ctx.fillRect(px + s, py - s, s, s);
        ctx.fillStyle = '#149E6B';
        ctx.fillRect(px + s, py, s, s);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, s, s);
        ctx.fillRect(px + s, py + Math.round(s * 0.6), s, s);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px, py, Math.max(2, Math.round(s * 0.45)), Math.max(2, Math.round(s * 0.45)));
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > height + 20 || p.x < -28) {
          particles[i] = spawn(false);
          if (Math.random() < 0.35) {
            particles[i].x = width + 8;
            particles[i].y = Math.random() * (height * 0.65);
          }
        }
        drawParticle(particles[i], now);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    lastTime = performance.now();
    rafId = window.requestAnimationFrame(loop);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, density, darkBg]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
