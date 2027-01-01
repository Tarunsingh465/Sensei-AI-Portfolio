import React, { useEffect, useMemo, useRef } from 'react';
import { layoutBitmapText, TOKENS } from '../data/glyphs';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { getAdaptiveDpr, subscribePerformanceTier } from '../utils/performanceTier';

interface HeroPixelCanvasProps {
  wordmark: string;
  motionOn: boolean;
  isDark?: boolean;
}

interface RippleWave {
  cx: number;
  cy: number;
  born: number;
  duration: number;
  mode: 'sweep' | 'radial';
  accent: string;
}

const MORPH_ACCENTS_LIGHT = [
  TOKENS.sodium,
  TOKENS.blue,
  TOKENS.mint,
  TOKENS.lavender,
  TOKENS.rose,
];

const MORPH_ACCENTS_DARK = [
  '#FF9AD5',
  '#60A5FA',
  '#34D399',
  '#A78BFA',
  '#FBBF24',
];

export const HeroPixelCanvas: React.FC<HeroPixelCanvasProps> = ({
  wordmark,
  motionOn,
  isDark = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<RippleWave[]>([]);
  const colorIdxRef = useRef(0);
  const hoverCellRef = useRef<{ x: number; y: number } | null>(null);

  const layout = useMemo(() => layoutBitmapText(wordmark, true), [wordmark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let resizeRafId = 0;
    let cachedW = 1;
    let cachedH = 1;

    const baseFill = isDark ? '#F6F2F8' : TOKENS.ink;
    const baseShadow = isDark ? '#A8328E' : TOKENS.sodium;
    const crestShadow = isDark ? '#FF9AD5' : TOKENS.ink;
    const primaryHighlight = isDark ? '#FF9AD5' : TOKENS.sodium;
    const secondaryHighlight = isDark ? '#60A5FA' : TOKENS.rose;
    const morphAccents = isDark ? MORPH_ACCENTS_DARK : MORPH_ACCENTS_LIGHT;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = getAdaptiveDpr(2);
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      cachedW = w;
      cachedH = h;
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const draw = (now: number) => {
      const w = cachedW;
      const h = cachedH;
      ctx.clearRect(0, 0, w, h);

      // Extra vertical headroom inside canvas for crisp pixel-wave hop & sakura shadow offset
      const padTop = h * 0.08;
      const drawH = h * 0.84;
      const cellW = w / (layout.cols + 0.5);
      const cellH = drawH / layout.rows;
      const gapX = Math.max(0.6, cellW * 0.07);
      const gapY = Math.max(0.6, cellH * 0.07);
      const shadowDx = Math.max(2, cellW * 0.34);
      const shadowDy = Math.max(2, cellH * 0.34);

      ripplesRef.current = ripplesRef.current.filter((rp) => now - rp.born < rp.duration);
      const ripples = ripplesRef.current;
      const hover = hoverCellRef.current;

      // Pass 1: Crisp Sakura drop-shadow layer for depth in both Light and Indigo Night modes
      for (let i = 0; i < layout.cells.length; i++) {
        const c = layout.cells[i];
        let hopY = 0;
        let shadowColor: string = baseShadow;

        if (motionOn) {
          for (let r = ripples.length - 1; r >= 0; r--) {
            const rp = ripples[r];
            const prog = (now - rp.born) / rp.duration;
            if (rp.mode === 'sweep') {
              const waveX = prog * (layout.cols + 14) - 7;
              const d = Math.abs(c.x - waveX);
              if (d < 6) {
                hopY = -Math.cos((d / 6) * (Math.PI / 2)) * cellH * 0.42;
                shadowColor = crestShadow;
                break;
              }
            } else {
              const radius = prog * (layout.cols * 0.95);
              const dist = Math.hypot(c.x - rp.cx, (c.y - rp.cy) * 1.45);
              const band = Math.abs(dist - radius);
              if (band < 4.5) {
                hopY = -Math.cos((band / 4.5) * (Math.PI / 2)) * cellH * 0.48;
                shadowColor = rp.accent === primaryHighlight ? crestShadow : primaryHighlight;
                break;
              }
            }
          }
        }

        ctx.fillStyle = shadowColor;
        ctx.fillRect(
          Math.floor(c.x * cellW + shadowDx),
          Math.floor(padTop + c.y * cellH + shadowDy + hopY),
          Math.ceil(cellW - gapX),
          Math.ceil(cellH - gapY)
        );
      }

      // Pass 2: Main high-contrast pixel blocks (Jet Ink in Light Mode, Starlight Ivory in Dark Mode)
      for (let i = 0; i < layout.cells.length; i++) {
        const c = layout.cells[i];
        let fill: string = baseFill;
        let hopY = 0;

        if (motionOn) {
          for (let r = ripples.length - 1; r >= 0; r--) {
            const rp = ripples[r];
            const prog = (now - rp.born) / rp.duration;
            if (rp.mode === 'sweep') {
              const waveX = prog * (layout.cols + 14) - 7;
              const d = Math.abs(c.x - waveX);
              if (d < 6) {
                hopY = -Math.cos((d / 6) * (Math.PI / 2)) * cellH * 0.42;
                fill = d < 2.2 ? primaryHighlight : d < 4.2 ? rp.accent : secondaryHighlight;
                break;
              }
            } else {
              const radius = prog * (layout.cols * 0.95);
              const dist = Math.hypot(c.x - rp.cx, (c.y - rp.cy) * 1.45);
              const band = Math.abs(dist - radius);
              if (band < 4.5) {
                hopY = -Math.cos((band / 4.5) * (Math.PI / 2)) * cellH * 0.48;
                fill = band < 1.8 ? primaryHighlight : rp.accent;
                break;
              }
            }
          }

          if (hover && fill === baseFill) {
            const d = Math.hypot(c.x - hover.x, (c.y - hover.y) * 1.4);
            if (d < 2.1) {
              fill = primaryHighlight;
              hopY = -cellH * 0.22;
            } else if (d < 4.2) {
              fill = secondaryHighlight;
            }
          }
        }

        ctx.fillStyle = fill;
        ctx.fillRect(
          Math.floor(c.x * cellW),
          Math.floor(padTop + c.y * cellH + hopY),
          Math.ceil(cellW - gapX),
          Math.ceil(cellH - gapY)
        );
      }

      if (motionOn && (ripplesRef.current.length > 0 || hoverCellRef.current)) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    let inView = true;
    const kick = () => {
      if (!rafId && inView && !document.hidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const toGridCell = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const gx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * layout.cols;
      const gy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * layout.rows;
      return { x: gx, y: gy };
    };

    const onMove = (e: PointerEvent) => {
      if (!motionOn) return;
      hoverCellRef.current = toGridCell(e);
      kick();
    };

    const onLeave = () => {
      hoverCellRef.current = null;
      kick();
    };

    const onClick = (e: PointerEvent) => {
      const pt = toGridCell(e);
      const accent = morphAccents[colorIdxRef.current % morphAccents.length];
      colorIdxRef.current += 1;
      ripplesRef.current.push({
        cx: pt.x,
        cy: pt.y,
        born: performance.now(),
        duration: 920,
        mode: 'radial',
        accent,
      });
      triggerNeuronWaveFromEvent(e, 'portrait', accent);
      kick();
    };

    // Launch sweeping pixel entrance wave on mount / theme switch
    if (motionOn) {
      ripplesRef.current.push({
        cx: 0,
        cy: layout.rows * 0.5,
        born: performance.now(),
        duration: 950,
        mode: 'sweep',
        accent: isDark ? '#60A5FA' : TOKENS.blue,
      });
    }

    const obs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
              if (inView && !document.hidden) {
                kick();
              } else if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: '120px 0px' }
          )
        : null;
    obs?.observe(canvas);

    const onVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && inView) {
        kick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    kick();
    const ro = new ResizeObserver(() => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        resize();
        kick();
      });
    });
    ro.observe(canvas);
    const unsubTier = subscribePerformanceTier(() => {
      resize();
      kick();
    });
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerdown', onClick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      obs?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      unsubTier();
      ro.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onClick);
    };
  }, [layout, motionOn, isDark]);

  return (
    <div className="w-full">
      <h1 className="sr-only">{wordmark}</h1>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer select-none"
        style={{ aspectRatio: `${layout.cols} / ${layout.rows + 1.8}` }}
        role="img"
        aria-label={`${wordmark} interactive pixelated heading. Click to trigger a pixel neural wave.`}
      />
    </div>
  );
};
