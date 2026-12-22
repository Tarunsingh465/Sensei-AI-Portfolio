import React, { useEffect, useRef, useState } from 'react';
import {
  getAdaptiveDpr,
  getAmbientFrameIntervalMs,
  getParticleScale,
  getPerformanceTier,
  subscribePerformanceTier,
} from '../utils/performanceTier';
import { TOKENS } from '../data/glyphs';
import {
  NEURON_WAVE_EVENT,
  type NeuronWaveDetail,
  type NeuronWaveVariant,
} from '../utils/neuronWave';

export type SakuraMode = 'hero-footer' | 'all-pages' | 'off';

interface PixelOverlaysProps {
  motionOn: boolean;
  sakuraMode: SakuraMode;
  isDark?: boolean;
}

interface TrailCell {
  gx: number;
  gy: number;
  born: number;
  color: string;
}

interface WaveNeuron {
  x: number;
  y: number;
  dist: number;
  size: number;
  color: string;
  secondary: string;
  links: number[];
}

interface ActiveNeuronWave {
  originX: number;
  originY: number;
  born: number;
  duration: number;
  maxRadius: number;
  bandWidth: number;
  variant: NeuronWaveVariant;
  neurons: WaveNeuron[];
}

interface GlobalPixelSakura {
  stratum: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  swayPhase: number;
  swayAmp: number;
  kind: 'petal' | 'flower' | 'leaf' | 'snow-crystal' | 'snow-flurry' | 'snow-speck';
  scale: number;
  color: string;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

const TRAIL_COLORS = [
  TOKENS.sakura,
  TOKENS.sodium,
  TOKENS.ink,
  TOKENS.blue,
  TOKENS.mint,
];

const WAVE_COLORS = [
  TOKENS.sakura,
  TOKENS.sodium,
  TOKENS.rose,
  TOKENS.blue,
  TOKENS.mint,
];

const SAKURA_COLORS_LIGHT = ['#FF9AD5', '#F3ACF0', '#FFBDE6', '#FFE1F3'];
const SAKURA_COLORS_DARK = ['#FF9AD5', '#FFD6EE', '#F3ACF0', '#FFF0FA'];
const SNOW_COLORS_DARK = ['#FFFFFF', '#EAF4FF', '#D6E9FF', '#F2ECFF'];

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, [role="button"], canvas, summary, label[for]';

function drawSteppedPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stepSize: number,
  color: string
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(2, Math.floor(dist / stepSize));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = Math.floor((x0 + dx * t) / stepSize) * stepSize;
    const py = Math.floor((y0 + dy * t) / stepSize) * stepSize;
    ctx.fillRect(px, py, stepSize - 1, stepSize - 1);
  }
}

let cachedOverlaySnowHalo: HTMLCanvasElement | null = null;
function getOverlaySnowHalo(): HTMLCanvasElement | null {
  if (cachedOverlaySnowHalo) return cachedOverlaySnowHalo;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const gCtx = c.getContext('2d');
  if (!gCtx) return null;
  const grad = gCtx.createRadialGradient(12, 12, 0, 12, 12, 11);
  grad.addColorStop(0, 'rgba(220, 238, 255, 0.38)');
  grad.addColorStop(1, 'rgba(220, 238, 255, 0)');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 24, 24);
  cachedOverlaySnowHalo = c;
  return c;
}

function drawPixelSakuraSprite(
  ctx: CanvasRenderingContext2D,
  p: GlobalPixelSakura,
  now: number,
  haloSprite: HTMLCanvasElement | null,
  skipHalo: boolean
) {
  const px = Math.round(p.x + Math.sin(now * 0.0018 + p.swayPhase) * p.swayAmp);
  const py = Math.round(p.y);
  const s = p.scale;

  if (p.kind === 'snow-crystal') {
    const twinkle =
      0.66 + 0.34 * Math.sin(now * 0.0028 * p.twinkleSpeed + p.twinklePhase);
    if (!skipHalo && haloSprite) {
      ctx.globalAlpha = twinkle * 0.78;
      ctx.drawImage(haloSprite, px - s * 2, py - s * 2, s * 5, s * 5);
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
    const glint = Math.max(2, Math.round(s * 0.5));
    ctx.fillRect(px, py, glint, glint);
  } else if (p.kind === 'snow-speck') {
    const twinkle =
      0.55 + 0.45 * Math.sin(now * 0.0035 * p.twinkleSpeed + p.twinklePhase);
    ctx.globalAlpha = p.alpha * twinkle;
    ctx.fillStyle = '#DCEEFF';
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px + 1, py + 1, Math.max(2, s - 2), Math.max(2, s - 2));
  } else if (p.kind === 'flower') {
    ctx.globalAlpha = p.alpha;
    // Crisp 5-pixel sakura blossom flower with bright center
    ctx.fillStyle = p.color;
    ctx.fillRect(px, py - s, s, s);
    ctx.fillRect(px - s, py, s, s);
    ctx.fillRect(px + s, py, s, s);
    ctx.fillRect(px, py + s, s, s);
    ctx.fillStyle = '#B82E96';
    ctx.fillRect(px, py, s, s);
  } else if (p.kind === 'leaf') {
    ctx.globalAlpha = p.alpha;
    // Crisp slanted pixel sakura leaf
    ctx.fillStyle = '#22C98A';
    ctx.fillRect(px, py, s, s);
    ctx.fillRect(px + s, py - s, s, s);
    ctx.fillStyle = '#149E6B';
    ctx.fillRect(px + s, py, s, s);
  } else {
    ctx.globalAlpha = p.alpha;
    // Slanted 2-block sakura petal with subtle highlight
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
}

export const PixelOverlays: React.FC<PixelOverlaysProps> = ({
  motionOn,
  sakuraMode,
  isDark = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorElRef = useRef<HTMLDivElement | null>(null);

  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorHovering, setCursorHovering] = useState(false);
  const [cursorPressed, setCursorPressed] = useState(false);
  const [perfTier, setPerfTier] = useState(() => getPerformanceTier());

  useEffect(() => subscribePerformanceTier((next) => setPerfTier(next)), []);

  // Sync custom box-free cursor active class cleanly for fine pointers only
  useEffect(() => {
    const root = document.documentElement;
    if (!motionOn) {
      root.classList.remove('pixel-cursor-active');
      setCursorVisible(false);
      setCursorHovering(false);
      setCursorPressed(false);
      return;
    }
    const isFine =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches;

    if (!isFine) {
      root.classList.remove('pixel-cursor-active');
      setCursorVisible(false);
      return;
    }

    if (cursorVisible) {
      root.classList.add('pixel-cursor-active');
    } else {
      root.classList.remove('pixel-cursor-active');
    }

    return () => {
      root.classList.remove('pixel-cursor-active');
    };
  }, [motionOn, cursorVisible]);

  // Unified 60fps Canvas Engine:
  // 1) Evenly Spread Full-Screen Pixelated Sakura Petals, Flowers, Leaves & Starlight Snow
  // 2) Pixelated Cursor Trails
  // 3) Full-Page Pixelated AI Neuron Wave
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !motionOn) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isFine =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    let cells: TrailCell[] = [];
    let waves: ActiveNeuronWave[] = [];
    let petals: GlobalPixelSakura[] = [];
    let rafId = 0;
    let colorIdx = 0;
    let lastTrailKey = '';
    let hoveringState = false;
    let visibleState = false;
    let lastFrameTime = performance.now();
    let activeTier = getPerformanceTier();
    const snowHaloSprite = getOverlaySnowHalo();

    // Cached NASA space-band clipping rects (eliminates per-frame querySelectorAll + getBoundingClientRect!)
    let cachedSpaceBandEls: HTMLElement[] = [];
    let cachedVisibleBands: Array<{ left: number; top: number; width: number; height: number }> = [];
    let bandQueryTimestamp = 0;
    let bandRectRaf = 0;

    const refreshSpaceBandElements = () => {
      cachedSpaceBandEls = Array.from(
        document.querySelectorAll<HTMLElement>('[data-nasa-space-band="true"]')
      );
      bandQueryTimestamp = performance.now();
    };

    const refreshSpaceBandRects = () => {
      const h = window.innerHeight;
      if (cachedSpaceBandEls.length === 0 || performance.now() - bandQueryTimestamp > 1600) {
        refreshSpaceBandElements();
      }
      const next: Array<{ left: number; top: number; width: number; height: number }> = [];
      for (let b = 0; b < cachedSpaceBandEls.length; b++) {
        const el = cachedSpaceBandEls[b];
        if (!el.isConnected) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < h) {
          next.push({ left: r.left, top: r.top, width: r.width, height: r.height });
        }
      }
      cachedVisibleBands = next;
    };

    const scheduleSpaceBandRectRefresh = () => {
      if (bandRectRaf) return;
      bandRectRaf = window.requestAnimationFrame(() => {
        bandRectRaf = 0;
        refreshSpaceBandRects();
      });
    };

    const createStratifiedPixelPetal = (
      stratum: number,
      total: number,
      w: number,
      h: number,
      initialSpread: boolean
    ): GlobalPixelSakura => {
      const safeTotal = Math.max(1, total);
      const colWidth = w / safeTotal;
      // Uniform column placement with slight organic jitter -> evenly spread across entire screen
      const x = stratum * colWidth + (0.12 + Math.random() * 0.76) * colWidth;
      const rowIdx = (stratum * 7 + Math.floor(Math.random() * 3)) % safeTotal;
      const y = initialSpread
        ? ((rowIdx + Math.random()) / safeTotal) * h
        : -18 - Math.random() * 64;

      let kind: GlobalPixelSakura['kind'];
      let color: string;
      let alpha: number;

      if (isDark && Math.random() < 0.48) {
        const snowRoll = Math.random();
        kind =
          snowRoll < 0.34
            ? 'snow-crystal'
            : snowRoll < 0.74
              ? 'snow-flurry'
              : 'snow-speck';
        color = SNOW_COLORS_DARK[Math.floor(Math.random() * SNOW_COLORS_DARK.length)];
        alpha = 0.56 + Math.random() * 0.28;
      } else {
        const kindRoll = Math.random();
        kind = kindRoll < 0.6 ? 'petal' : kindRoll < 0.84 ? 'flower' : 'leaf';
        const palette = isDark ? SAKURA_COLORS_DARK : SAKURA_COLORS_LIGHT;
        color = palette[Math.floor(Math.random() * palette.length)];
        alpha = isDark ? 0.54 + Math.random() * 0.28 : 0.44 + Math.random() * 0.28;
      }

      return {
        stratum,
        x,
        y,
        vx: -14 - Math.random() * 20,
        vy: 28 + Math.random() * 32,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 9 + Math.random() * 14,
        kind,
        scale:
          kind === 'flower' || kind === 'snow-crystal'
            ? 4
            : 4 + Math.floor(Math.random() * 2),
        color,
        alpha,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.75 + Math.random() * 1.15,
      };
    };

    const initAllPagesPetals = () => {
      if (sakuraMode !== 'all-pages') {
        petals = [];
        return;
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      const areaFactor = Math.max(0.45, Math.min(1.3, (w * h) / (1440 * 900)));
      const baseCount = isDark ? 76 : 58;
      const count = Math.max(14, Math.round(baseCount * areaFactor * getParticleScale()));
      petals = Array.from({ length: count }, (_, idx) =>
        createStratifiedPixelPetal(idx, count, w, h, true)
      );
    };

    const size = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = getAdaptiveDpr(2);
      const nextW = Math.max(1, Math.round(w * dpr));
      const nextH = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnNeuronWave = (detail: NeuronWaveDetail) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ox = Math.max(0, Math.min(w, detail.x));
      const oy = Math.max(0, Math.min(h, detail.y));

      const maxRadius =
        Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) + 64;

      const isPage = detail.variant === 'page';
      const isPortrait = detail.variant === 'portrait';
      const spacingBase = isPage ? 92 : isPortrait ? 100 : 116;
      const spacing =
        activeTier === 'lite'
          ? Math.round(spacingBase * 1.65)
          : activeTier === 'balanced'
            ? Math.round(spacingBase * 1.25)
            : spacingBase;
      const cols = Math.ceil(w / spacing) + 1;
      const rows = Math.ceil(h / spacing) + 1;

      const neurons: WaveNeuron[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jx = (((r * 37 + c * 17) % 5) - 2) * 10;
          const jy = (((r * 23 + c * 41) % 5) - 2) * 10;
          const nx = Math.round((c * spacing + jx) / 8) * 8;
          const ny = Math.round((r * spacing + jy) / 8) * 8;
          const dist = Math.hypot(nx - ox, ny - oy);

          const primaryColor =
            detail.accent && (r + c) % 3 === 0
              ? detail.accent
              : WAVE_COLORS[(r + c * 2) % WAVE_COLORS.length];
          const secondaryColor =
            (r + c) % 2 === 0 ? TOKENS.sakura : TOKENS.blue;

          neurons.push({
            x: nx,
            y: ny,
            dist,
            size: isPage ? 12 : 10,
            color: primaryColor,
            secondary: secondaryColor,
            links: [],
          });
        }
      }

      const maxLinkDist = spacing * 1.48;
      for (let i = 0; i < neurons.length; i++) {
        const a = neurons[i];
        let count = 0;
        for (let j = i + 1; j < neurons.length && count < 2; j++) {
          const b = neurons[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 24 && d <= maxLinkDist) {
            a.links.push(j);
            count += 1;
          }
        }
      }

      waves.push({
        originX: ox,
        originY: oy,
        born: performance.now(),
        duration: isPage ? 820 : isPortrait ? 740 : 640,
        maxRadius,
        bandWidth: isPage ? 205 : isPortrait ? 180 : 150,
        variant: detail.variant,
        neurons,
      });

      if (waves.length > 3) waves.shift();

      if (!rafId) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const interactiveActive = cells.length > 0 || waves.length > 0;
      const minGap = interactiveActive ? 0 : getAmbientFrameIntervalMs();
      const elapsedMs = now - lastFrameTime;
      if (minGap > 0 && elapsedMs < minGap) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
      lastFrameTime = now;

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // 1. Evenly Spread All-Pages Falling Pixel Sakura Petals, Flowers, Leaves & Snow
      // Hide pixel petals strictly inside the NASA solar-system band using cached scroll rects
      const total = petals.length;
      if (total > 0) {
        const hasVisibleBand = cachedVisibleBands.length > 0;

        if (hasVisibleBand) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, w, h);
          for (let b = 0; b < cachedVisibleBands.length; b++) {
            const br = cachedVisibleBands[b];
            ctx.rect(br.left, br.top, br.width, br.height);
          }
          ctx.clip('evenodd');
        }

        const skipHalo = activeTier === 'lite';
        for (let i = 0; i < total; i++) {
          const p = petals[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          // Seamless horizontal wrap keeps full-screen coverage strictly uniform
          if (p.x < -30) {
            p.x = w + 18;
          }
          if (p.y > h + 24) {
            petals[i] = createStratifiedPixelPetal(p.stratum, total, w, h, false);
          }
          drawPixelSakuraSprite(ctx, petals[i], now, snowHaloSprite, skipHalo);
        }
        ctx.globalAlpha = 1;

        if (hasVisibleBand) {
          ctx.restore();
        }
      }

      // 2. Render Pixelated Cursor Trails
      const aliveCells: TrailCell[] = [];
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const age = now - c.born;
        if (age >= 360) continue;
        aliveCells.push(c);

        const baseX = c.gx * 14;
        const baseY = c.gy * 14;
        ctx.fillStyle = c.color;
        if (age < 120) {
          ctx.fillRect(baseX, baseY, 10, 10);
          ctx.strokeStyle = TOKENS.ink;
          ctx.lineWidth = 1;
          ctx.strokeRect(baseX + 0.5, baseY + 0.5, 9, 9);
        } else if (age < 240) {
          ctx.fillRect(baseX + 2, baseY + 2, 6, 6);
        } else {
          ctx.fillRect(baseX + 4, baseY + 4, 3, 3);
        }
      }
      cells = aliveCells;

      // 3. Render Full-Page Pixelated AI Neuron Waves
      const aliveWaves: ActiveNeuronWave[] = [];
      for (let wIdx = 0; wIdx < waves.length; wIdx++) {
        const wave = waves[wIdx];
        const elapsed = now - wave.born;
        const progress = elapsed / wave.duration;
        if (progress >= 1) continue;
        aliveWaves.push(wave);

        const eased = 1 - Math.pow(1 - progress, 2.2);
        const frontRadius = eased * wave.maxRadius;
        const halfBand = wave.bandWidth * 0.5;
        const globalFade = progress > 0.72 ? (1 - progress) / 0.28 : 1;

        ctx.save();

        for (let i = 0; i < wave.neurons.length; i++) {
          const n = wave.neurons[i];
          const delta = Math.abs(n.dist - frontRadius);
          if (delta > halfBand) continue;
          const intensity = (1 - delta / halfBand) * globalFade;
          if (intensity < 0.14) continue;

          ctx.globalAlpha = Math.min(0.76, intensity * 0.72);
          for (let l = 0; l < n.links.length; l++) {
            const target = wave.neurons[n.links[l]];
            const targetDelta = Math.abs(target.dist - frontRadius);
            if (targetDelta > halfBand * 1.15) continue;
            drawSteppedPixelLine(
              ctx,
              n.x,
              n.y,
              target.x,
              target.y,
              6,
              intensity > 0.55 ? TOKENS.sakura : TOKENS.ink
            );
          }
        }

        for (let i = 0; i < wave.neurons.length; i++) {
          const n = wave.neurons[i];
          const delta = Math.abs(n.dist - frontRadius);
          if (delta > halfBand) continue;

          const intensity = (1 - delta / halfBand) * globalFade;
          if (intensity < 0.12) continue;

          const s = n.size;
          const half = Math.floor(s / 2);

          ctx.globalAlpha = Math.min(0.9, intensity * 0.88);
          ctx.fillStyle = TOKENS.ink;
          ctx.fillRect(n.x - half - 2, n.y - half - 2, s + 4, s + 4);

          const flip = n.dist < frontRadius;
          ctx.fillStyle = flip ? n.color : n.secondary;
          ctx.fillRect(n.x - half, n.y - half, s, s);

          if (intensity > 0.45) {
            ctx.fillStyle = TOKENS.paper;
            ctx.fillRect(n.x - 2, n.y - 2, 4, 4);
          }

          if (wave.variant === 'page' || intensity > 0.52) {
            const offset = Math.round((1 - intensity) * 18) + 8;
            ctx.fillStyle = flip ? TOKENS.sakura : TOKENS.ink;
            ctx.fillRect(n.x + offset, n.y - offset, 6, 6);
            ctx.fillStyle = flip ? TOKENS.blue : TOKENS.mint;
            ctx.fillRect(n.x - offset - 4, n.y + offset - 2, 5, 5);
          }
        }

        ctx.restore();
      }
      waves = aliveWaves;

      if (!document.hidden && (cells.length > 0 || waves.length > 0 || petals.length > 0)) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isFine || e.pointerType === 'touch') return;

      if (!visibleState) {
        visibleState = true;
        setCursorVisible(true);
      }

      if (cursorElRef.current) {
        cursorElRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      const target = e.target instanceof Element ? e.target : null;
      const nextHover = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      if (nextHover !== hoveringState) {
        hoveringState = nextHover;
        setCursorHovering(nextHover);
      }

      const gx = Math.floor(e.clientX / 14);
      const gy = Math.floor(e.clientY / 14);
      const key = `${gx},${gy}`;
      if (key !== lastTrailKey) {
        lastTrailKey = key;
        cells.push({
          gx,
          gy,
          born: performance.now(),
          color: TRAIL_COLORS[colorIdx % TRAIL_COLORS.length],
        });
        colorIdx += 1;
        const maxTrailCells = activeTier === 'lite' ? 6 : activeTier === 'balanced' ? 10 : 14;
        if (cells.length > maxTrailCells) cells.shift();
        if (!rafId) {
          lastFrameTime = performance.now();
          rafId = window.requestAnimationFrame(tick);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!isFine || e.pointerType === 'touch') return;
      setCursorPressed(true);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isFine || e.pointerType === 'touch') return;
      setCursorPressed(false);
    };

    const onMouseLeave = () => {
      visibleState = false;
      setCursorVisible(false);
      setCursorPressed(false);
    };

    const onNeuronWave = (ev: Event) => {
      const customEv = ev as CustomEvent<NeuronWaveDetail>;
      if (customEv.detail) {
        spawnNeuronWave(customEv.detail);
      }
    };

    const handleResize = () => {
      size();
      initAllPagesPetals();
      if (sakuraMode === 'all-pages') {
        refreshSpaceBandElements();
        refreshSpaceBandRects();
      }
    };

    size();
    initAllPagesPetals();
    if (sakuraMode === 'all-pages') {
      refreshSpaceBandElements();
      refreshSpaceBandRects();
    }
    if (petals.length > 0) {
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', handleResize, { passive: true });
    if (sakuraMode === 'all-pages') {
      window.addEventListener('scroll', scheduleSpaceBandRectRefresh, { passive: true });
    }
    if (isFine) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      window.addEventListener('blur', onMouseLeave);
      document.addEventListener('mouseleave', onMouseLeave);
    }
    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId && (cells.length > 0 || waves.length > 0 || petals.length > 0)) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const unsubTier = subscribePerformanceTier((nextTier) => {
      activeTier = nextTier;
      size();
      initAllPagesPetals();
    });

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener(NEURON_WAVE_EVENT, onNeuronWave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (bandRectRaf) window.cancelAnimationFrame(bandRectRaf);
      window.removeEventListener('resize', handleResize);
      if (sakuraMode === 'all-pages') {
        window.removeEventListener('scroll', scheduleSpaceBandRectRefresh);
      }
      if (isFine) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('blur', onMouseLeave);
        document.removeEventListener('mouseleave', onMouseLeave);
      }
      document.removeEventListener('visibilitychange', onVisibility);
      unsubTier();
      window.removeEventListener(NEURON_WAVE_EVENT, onNeuronWave);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [motionOn, sakuraMode, isDark]);

  const showCustomCursor =
    motionOn &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine)').matches;

  return (
    <>
      {/* Unified Full-Page Canvas for Evenly Spread Pixel Sakura/Snow, Trails & AI Neuron Waves */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[260] h-full w-full"
      />

      {/* Sleek Box-Free AI Pixel Spark Pointer (Fine pointers only — disabled on touch screens) */}
      {showCustomCursor && (
        <div
          ref={cursorElRef}
          aria-hidden="true"
          style={{
            opacity: cursorVisible ? 1 : 0,
            transform: 'translate3d(-100px, -100px, 0)',
          }}
          className="pointer-events-none fixed top-0 left-0 z-[999] will-change-transform transition-opacity duration-150"
        >
          <div
            style={{
              transform: cursorPressed
                ? 'translate(-2px, -2px) scale(0.86)'
                : cursorHovering
                  ? 'translate(-2px, -2px) scale(1.08)'
                  : 'translate(-2px, -2px) scale(1)',
            }}
            className="transition-transform duration-100"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 12 12"
              shapeRendering="crispEdges"
              className={
                perfTier === 'full'
                  ? 'block drop-shadow-[1px_1px_0_rgba(255,154,213,0.9)]'
                  : 'block'
              }
            >
              <rect x="1" y="1" width="1" height="9" fill="#0A0A0A" />
              <rect x="2" y="2" width="1" height="1" fill="#0A0A0A" />
              <rect x="3" y="3" width="1" height="1" fill="#0A0A0A" />
              <rect x="4" y="4" width="1" height="1" fill="#0A0A0A" />
              <rect x="5" y="5" width="1" height="1" fill="#0A0A0A" />
              <rect x="6" y="6" width="2" height="1" fill="#0A0A0A" />
              <rect x="5" y="7" width="2" height="1" fill="#0A0A0A" />
              <rect x="4" y="8" width="1" height="1" fill="#0A0A0A" />
              <rect x="3" y="9" width="1" height="1" fill="#0A0A0A" />
              <rect x="2" y="9" width="1" height="1" fill="#0A0A0A" />
              <rect
                x="2"
                y="3"
                width="1"
                height="6"
                fill={cursorHovering ? '#FF9AD5' : '#F3ACF0'}
              />
              <rect
                x="3"
                y="4"
                width="1"
                height="5"
                fill={cursorHovering ? '#FF9AD5' : '#F3ACF0'}
              />
              <rect
                x="4"
                y="5"
                width="1"
                height="3"
                fill={cursorHovering ? '#FFFFFF' : '#F3ACF0'}
              />
              <rect x="5" y="6" width="1" height="1" fill="#FFFFFF" />
              <rect
                x="9"
                y="2"
                width="2"
                height="2"
                fill={cursorHovering ? '#22C98A' : '#2370E8'}
              />
              <rect
                x="9"
                y="8"
                width="2"
                height="2"
                fill={cursorHovering ? '#FF9AD5' : '#0A0A0A'}
              />
            </svg>
          </div>
        </div>
      )}
    </>
  );
};
