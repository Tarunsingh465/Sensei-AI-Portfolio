import React, { useEffect, useRef, useState } from 'react';
import {
  PORTRAIT_THEMES,
  TARUN_PIXEL_PORTRAIT,
  type PortraitThemeId,
} from '../data/pixelPortrait';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { PixelSakuraBranch, SakuraFallCanvas } from './SakuraArt';

interface PixelPortraitCardProps {
  motionOn: boolean;
  sakuraActive: boolean;
}

interface PortraitPulse {
  cx: number;
  cy: number;
  born: number;
  mode: 'radial' | 'scan';
}

const THEME_ORDER: PortraitThemeId[] = ['pinkInk', 'neuralBlue', 'neonMint'];

export const PixelPortraitCard: React.FC<PixelPortraitCardProps> = ({
  motionOn,
  sakuraActive,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef<PortraitPulse | null>(null);
  const hoverRef = useRef<{ x: number; y: number } | null>(null);

  const [themeId, setThemeId] = useState<PortraitThemeId>('pinkInk');
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);
  const [pulseCount, setPulseCount] = useState(0);

  const activeTheme = PORTRAIT_THEMES[themeId];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 256;
    const cell = size / 32;
    canvas.width = size;
    canvas.height = size;

    let rafId = 0;

    const render = (now: number) => {
      ctx.clearRect(0, 0, size, size);
      const colors = activeTheme.colors;
      const hover = hoverRef.current;
      const pulse = pulseRef.current;

      let pulseActive = false;
      let pulseProgress = 0;
      if (pulse && motionOn) {
        pulseProgress = (now - pulse.born) / 700;
        if (pulseProgress < 1) {
          pulseActive = true;
        } else {
          pulseRef.current = null;
        }
      }

      for (let y = 0; y < 32; y++) {
        const row = TARUN_PIXEL_PORTRAIT[y];
        for (let x = 0; x < 32; x++) {
          const ch = row[x];
          let fill = colors[ch] ?? '#0A0A0A';

          if (pulseActive && pulse) {
            if (pulse.mode === 'scan') {
              const scanY = pulseProgress * 38 - 3;
              const d = Math.abs(y - scanY);
              if (d < 2.6) {
                fill = d < 1.1 ? activeTheme.sparkPrimary : activeTheme.sparkSecondary;
              }
            } else {
              const radius = pulseProgress * 44;
              const dist = Math.hypot(x - pulse.cx, y - pulse.cy);
              const band = Math.abs(dist - radius);
              if (band < 2.8) {
                fill =
                  band < 1.2
                    ? activeTheme.sparkPrimary
                    : ch === 'K'
                      ? activeTheme.sparkSecondary
                      : '#FFFFFF';
              }
            }
          }

          if (motionOn && hover) {
            const dist = Math.hypot(x - hover.x, y - hover.y);
            if (dist < 0.7) {
              fill = '#FFFFFF';
            } else if (dist < 2.4 && ch !== 'K') {
              fill = activeTheme.sparkPrimary;
            } else if (dist < 3.4 && ch === 'K') {
              fill = activeTheme.sparkSecondary;
            }
          }

          ctx.fillStyle = fill;
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }

      if (pulseActive) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId && !document.hidden) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const onVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && pulseRef.current) {
        kick();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    kick();
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeTheme, motionOn, pulseCount]);

  const toGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / Math.max(1, rect.width)) * 32);
    const gy = Math.floor(((e.clientY - rect.top) / Math.max(1, rect.height)) * 32);
    return {
      x: Math.max(0, Math.min(31, gx)),
      y: Math.max(0, Math.min(31, gy)),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!motionOn) return;
    const pt = toGrid(e);
    hoverRef.current = pt;
    setHoverCoord(pt);
    setPulseCount((c) => c + 1);
  };

  const handlePointerLeave = () => {
    hoverRef.current = null;
    setHoverCoord(null);
    setPulseCount((c) => c + 1);
  };

  const handleCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toGrid(e);
    pulseRef.current = {
      cx: pt.x,
      cy: pt.y,
      born: performance.now(),
      mode: 'radial',
    };
    setPulseCount((c) => c + 1);
    triggerNeuronWaveFromEvent(e, 'portrait', activeTheme.sparkPrimary);
  };

  const handleSwitchTheme = (
    next: PortraitThemeId,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    setThemeId(next);
    pulseRef.current = {
      cx: 16,
      cy: 0,
      born: performance.now(),
      mode: 'scan',
    };
    setPulseCount((c) => c + 1);
    triggerNeuronWaveFromEvent(e, 'portrait', PORTRAIT_THEMES[next].sparkPrimary);
  };

  return (
    <figure className="bento-card relative overflow-hidden p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 border-[1.5px] border-[var(--ink)] bg-[var(--sakura)]"
          />
          <span className="t-micro font-bold text-[var(--ink)]">
            Tarun · Pixel Portrait
          </span>
        </div>
        <span className="font-mono-num text-sm font-bold text-[var(--rose)]">
          {hoverCoord
            ? `X:${String(hoverCoord.x).padStart(2, '0')} Y:${String(hoverCoord.y).padStart(2, '0')}`
            : '32×32'}
        </span>
      </div>

      <div className="relative aspect-square w-full overflow-hidden rounded-xl border-2 border-[var(--ink)] bg-[#0A0A0A] p-1.5 shadow-[3px_3px_0_#FF9AD5]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Interactive 32 by 32 pixelated portrait of Tarun in ${activeTheme.label} palette with falling sakura petals. Click to emit a neural pixel wave.`}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handleCanvasClick}
          style={{ imageRendering: 'pixelated' }}
          className="block h-full w-full cursor-pointer select-none rounded-lg"
        />

        {/* Overhanging miniature sakura pixel branch & falling sakura petals right across Tarun's portrait */}
        {sakuraActive && (
          <>
            <PixelSakuraBranch
              flipX
              className="pointer-events-none absolute top-0 right-0 z-10 h-12 w-24 opacity-95"
            />
            <SakuraFallCanvas
              active={motionOn && sakuraActive}
              density="portrait"
              className="z-10"
            />
          </>
        )}
      </div>

      <figcaption className="mt-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--ink-muted)]">
            Click pixels to fire wave
          </span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {(['K', 'B', 'R', 'L', 'S', 'P'] as const).map((k) => (
              <span
                key={k}
                className="inline-block h-3 w-3 border border-[var(--ink)]"
                style={{ backgroundColor: activeTheme.colors[k] }}
              />
            ))}
          </span>
        </div>

        <div
          className="grid grid-cols-3 gap-1.5"
          role="group"
          aria-label="Portrait pixel palette"
        >
          {THEME_ORDER.map((id) => {
            const cfg = PORTRAIT_THEMES[id];
            const active = themeId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={(e) => handleSwitchTheme(id, e)}
                className={`rounded-lg border-[1.5px] border-[var(--ink)] px-2 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--sakura)]'
                    : 'bg-[var(--sodium-soft)] text-[var(--ink)] hover:bg-[var(--sakura)]'
                }`}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </figcaption>
    </figure>
  );
};
