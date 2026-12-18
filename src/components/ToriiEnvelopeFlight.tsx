import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TOKENS } from '../data/glyphs';

export interface EnvelopeFlightRequest {
  id: number;
  startX: number;
  startY: number;
  motionOn: boolean;
  onArrive?: () => void;
  onComplete: () => void;
}

interface PetalSpec {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bornAt: number;
  lifeMs: number;
  size: number;
  rot: number;
  color: string;
}

const PIXEL_ENVELOPE_GRID = [
  'KKKKKKKKKKKKKK',
  'KWWWWWWWWWWWWK',
  'KWKWWWWWWWWKWK',
  'KWWKWWSSWWKWWK',
  'KWWWKSSSSKWWWK',
  'KWWWWKSSKWWWWK',
  'KWWKWWKKWWKWWK',
  'KWKWWWWWWWWKWK',
  'KWWWWWWWWWWWWK',
  'KKKKKKKKKKKKKK',
];

const PIXEL_PETAL_COLORS = ['#FFE4F3', '#FF9AD5', '#F472B6', '#FBCFE8'];

export const PixelEnvelopeSprite: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = 'drop-shadow-[0_6px_14px_rgba(255,138,210,0.65)]',
}) => {
  const palette: Record<string, string> = {
    K: '#1B102E',
    W: '#FFFDF8',
    S: '#FF6BB8',
  };

  const height = Math.round((size * 10) / 14);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 14 10"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {PIXEL_ENVELOPE_GRID.map((row, y) =>
        row.split('').map((ch, x) => {
          const fill = palette[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1.04} height={1.04} fill={fill} />;
        })
      )}
      {/* Tiny crimson-gold sakura wax gleam in center */}
      <rect x={6} y={4} width={2} height={1} fill="#F5C76B" />
    </svg>
  );
};

const PixelSakuraPetalGlyph: React.FC<{ color: string; size: number }> = ({
  color,
  size,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 5 5"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <rect x={2} y={0} width={1} height={1} fill={color} />
    <rect x={1} y={1} width={3} height={1} fill={color} />
    <rect x={0} y={2} width={2} height={1} fill={color} />
    <rect x={3} y={2} width={2} height={1} fill={color} />
    <rect x={2} y={2} width={1} height={1} fill="#FFFDF8" />
    <rect x={1} y={3} width={3} height={1} fill={color} />
    <rect x={2} y={4} width={1} height={1} fill={TOKENS.sakura} />
  </svg>
);

export const dispatchToriiArrivalSignal = (detail?: { phase: 'arrive' | 'complete' }) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('tarun:torii-receive', { detail }));
};

/**
 * Viewport-fixed GPU-composited flight overlay that carries a cute pixelated sakura envelope
 * along a smooth Quadratic Bezier curve from the Send Message button straight into the header
 * Torii Gate, shedding a light airy trail of pink pixel petals before fading smoothly inside.
 */
export const ToriiEnvelopeFlightOverlay: React.FC<{
  flight: EnvelopeFlightRequest | null;
}> = ({ flight }) => {
  const [frameState, setFrameState] = useState<{
    x: number;
    y: number;
    scale: number;
    rotate: number;
    opacity: number;
    now: number;
    petals: PetalSpec[];
  } | null>(null);

  useEffect(() => {
    if (!flight) {
      setFrameState(null);
      return;
    }

    // Respect reduced-motion / FX: OFF mode with a calm Torii arrival glow instead of travel
    if (!flight.motionOn) {
      dispatchToriiArrivalSignal({ phase: 'arrive' });
      const timer = window.setTimeout(() => {
        dispatchToriiArrivalSignal({ phase: 'complete' });
        flight.onArrive?.();
        flight.onComplete();
      }, 650);
      return () => window.clearTimeout(timer);
    }

    let rafId = 0;
    let arrivalSent = false;
    let finished = false;
    let nextPetalIdx = 0;
    let lastPetalAt = -120;
    const petals: PetalSpec[] = [];
    const FLIGHT_DURATION_MS = 1680; // Smooth, moderate pace from form to Torii Gate
    const startTime = performance.now();

    const getTargetPoint = (): { x: number; y: number } => {
      const targetEl = document.getElementById('torii-header-target');
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }
      return { x: 48, y: 32 };
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / FLIGHT_DURATION_MS);

      // Smooth sine-in-out / cubic glide with zero abrupt jump
      const eased =
        rawT < 0.5
          ? 4 * rawT * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      const end = getTargetPoint();
      const startX = flight.startX;
      const startY = flight.startY;

      // Graceful arched Bezier control point bowing smoothly left & up toward the Torii Gate
      const ctrlX = Math.max(44, Math.min(startX, end.x) - Math.abs(startX - end.x) * 0.24 - 64);
      const ctrlY = Math.min(startY, end.y) + (startY - end.y) * 0.28;

      const oneMinus = 1 - eased;
      const curX =
        oneMinus * oneMinus * startX + 2 * oneMinus * eased * ctrlX + eased * eased * end.x;
      const curY =
        oneMinus * oneMinus * startY + 2 * oneMinus * eased * ctrlY + eased * eased * end.y;

      // Smooth scale: gentle pop at launch (0.55 -> 1.15 peak), then smoothly shrinks into the Torii Gate
      let scale = 1.05;
      if (rawT < 0.14) {
        const p = rawT / 0.14;
        scale = 0.55 + p * 0.55;
      } else if (rawT > 0.74) {
        const p = (rawT - 0.74) / 0.26;
        scale = 1.1 - p * 0.84; // 1.10 -> 0.26 inside the gate
      } else {
        scale = 1.1 + Math.sin(((rawT - 0.14) / 0.6) * Math.PI) * 0.08;
      }

      // Smooth banking tilt along the upward arc, leveling straight as it enters the shrine gate
      const rotate =
        rawT < 0.82
          ? -14 * Math.sin((rawT / 0.82) * Math.PI)
          : 0;

      // Seamless fade in/out: fast clean appear -> full visibility -> gentle dissolve inside Torii Gate
      let opacity = 1;
      if (rawT < 0.07) {
        opacity = rawT / 0.07;
      } else if (rawT > 0.78) {
        const fadeProgress = (rawT - 0.78) / 0.22;
        opacity = Math.max(0, 1 - fadeProgress * fadeProgress);
      }

      // Light, airy, not-dense pink pixelated sakura trail (~14-15 spaced petals across flight)
      if (rawT > 0.06 && rawT < 0.82 && elapsed - lastPetalAt >= 98) {
        lastPetalAt = elapsed;
        const idx = nextPetalIdx++;
        petals.push({
          id: idx,
          x: curX + ((idx % 2 === 0 ? 1 : -1) * 5),
          y: curY + 4,
          vx: (idx % 2 === 0 ? 1 : -1) * (10 + (idx % 3) * 4),
          vy: 14 + (idx % 3) * 5,
          bornAt: now,
          lifeMs: 820,
          size: idx % 3 === 0 ? 9 : 7,
          rot: (idx * 37) % 360,
          color: PIXEL_PETAL_COLORS[idx % PIXEL_PETAL_COLORS.length],
        });
      }

      // Trigger the header Torii Gate glow slightly before the envelope finishes fading in
      if (!arrivalSent && rawT >= 0.76) {
        arrivalSent = true;
        dispatchToriiArrivalSignal({ phase: 'arrive' });
      }

      const activePetals = petals.filter((p) => now - p.bornAt < p.lifeMs);

      setFrameState({
        x: curX,
        y: curY,
        scale,
        rotate,
        opacity,
        now,
        petals: activePetals,
      });

      if (rawT < 1 || activePetals.length > 0) {
        if (rawT >= 1 && !finished) {
          finished = true;
          dispatchToriiArrivalSignal({ phase: 'complete' });
          flight.onArrive?.();
        }
        rafId = window.requestAnimationFrame(tick);
      } else {
        setFrameState(null);
        if (!finished) {
          finished = true;
          dispatchToriiArrivalSignal({ phase: 'complete' });
          flight.onArrive?.();
        }
        flight.onComplete();
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [flight]);

  if (!frameState || typeof document === 'undefined') return null;

  const { now } = frameState;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[130] overflow-hidden"
    >
      {/* Light, Airy Pink-Shaded Pixelated Sakura Trail */}
      {frameState.petals.map((petal) => {
        const ageRatio = Math.min(1, Math.max(0, (now - petal.bornAt) / petal.lifeMs));
        const px = petal.x + petal.vx * ageRatio;
        const py = petal.y + petal.vy * ageRatio;
        const alpha = (1 - ageRatio) * 0.88;
        const petalRot = petal.rot + ageRatio * 55;
        return (
          <div
            key={petal.id}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              transform: `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${petalRot.toFixed(0)}deg)`,
              opacity: alpha,
              willChange: 'transform, opacity',
            }}
          >
            <PixelSakuraPetalGlyph color={petal.color} size={petal.size} />
          </div>
        );
      })}

      {/* Cute Pixelated Envelope Gliding & Dissolving Into Torii Gate */}
      {frameState.opacity > 0.01 && (
        <div
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            transform: `translate3d(${frameState.x.toFixed(1)}px, ${frameState.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${frameState.scale.toFixed(3)}) rotate(${frameState.rotate.toFixed(1)}deg)`,
            opacity: frameState.opacity,
            willChange: 'transform, opacity',
          }}
        >
          <PixelEnvelopeSprite size={46} />
        </div>
      )}
    </div>,
    document.body
  );
};
