import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ResearchInterest } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';

export type ResearchTrack = 'all' | 'core-math' | 'frontier' | 'systems';

export interface OrbitalTopicMeta {
  toneClass: string;
  waveHex: string;
  track: Exclude<ResearchTrack, 'all'>;
  trackLabel: string;
  shortLabel: string;
  equationCue: string;
}

interface ResearchOrbitalLabProps {
  interests: ResearchInterest[];
  folioMeta: Record<string, OrbitalTopicMeta>;
  activeTrack: ResearchTrack;
  botName?: string;
  onAskBotAboutResearch?: (topicTitle: string, prompt: string) => void;
}

interface OrbitSpec {
  ring: number;
  baseAngle: number;
  speed: number; // rad/sec
  tiltDeg: number;
}

const ORBIT_SLOTS: OrbitSpec[] = [
  // Ring 0 (inner, 2 topics, opposite sides)
  { ring: 0, baseAngle: 0.35, speed: 0.21, tiltDeg: -6 },
  { ring: 0, baseAngle: 0.35 + Math.PI, speed: 0.21, tiltDeg: -6 },
  // Ring 1 (middle, 3 topics, counter-rotating)
  { ring: 1, baseAngle: 0.9, speed: -0.14, tiltDeg: 5 },
  { ring: 1, baseAngle: 0.9 + (Math.PI * 2) / 3, speed: -0.14, tiltDeg: 5 },
  { ring: 1, baseAngle: 0.9 + (Math.PI * 4) / 3, speed: -0.14, tiltDeg: 5 },
  // Ring 2 (outer, 3 topics, slow forward sweep)
  { ring: 2, baseAngle: 0.2, speed: 0.095, tiltDeg: -3 },
  { ring: 2, baseAngle: 0.2 + (Math.PI * 2) / 3, speed: 0.095, tiltDeg: -3 },
  { ring: 2, baseAngle: 0.2 + (Math.PI * 4) / 3, speed: 0.095, tiltDeg: -3 },
];

const RING_TILTS = [-6, 5, -3];

interface StarDot {
  x: number;
  y: number;
  r: number;
  delay: string;
  dur: string;
}

const STAR_FIELD: StarDot[] = Array.from({ length: 34 }, (_, i) => ({
  x: ((i * 37.3 + 11) % 96) + 2,
  y: ((i * 53.7 + 7) % 90) + 5,
  r: i % 5 === 0 ? 1.9 : i % 3 === 0 ? 1.35 : 0.95,
  delay: `${((i * 0.43) % 4.5).toFixed(2)}s`,
  dur: `${(3.2 + (i % 4) * 0.9).toFixed(2)}s`,
}));

function getRingRadii(stageW: number, stageH: number): Array<{ rx: number; ry: number }> {
  const halfW = stageW * 0.5;
  const halfH = stageH * 0.5;
  const maxRx = Math.max(210, halfW - 92);
  const maxRy = Math.max(132, halfH - 42);
  return [
    { rx: maxRx * 0.47, ry: maxRy * 0.46 },
    { rx: maxRx * 0.74, ry: maxRy * 0.74 },
    { rx: maxRx * 0.97, ry: maxRy * 0.96 },
  ];
}

function getOrbitPoint(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tiltDeg: number,
  angle: number
): { x: number; y: number; depth: number } {
  const lx = Math.cos(angle) * rx;
  const ly = Math.sin(angle) * ry;
  const rad = (tiltDeg * Math.PI) / 180;
  const cosT = Math.cos(rad);
  const sinT = Math.sin(rad);
  return {
    x: cx + lx * cosT - ly * sinT,
    y: cy + lx * sinT + ly * cosT,
    // depth in [-1, 1]; +1 is closest to viewer (front lower arc)
    depth: Math.sin(angle),
  };
}

/**
 * Continuously animated mathematical graphic tailored to each research topic.
 * Runs independently of FX: OFF so the orbital lab stays dynamic at all times.
 */
export const AnimatedTopicGraphic: React.FC<{
  id: string;
  accent: string;
  variant?: 'core' | 'inspector';
  animate?: boolean;
}> = ({ id, accent, variant = 'inspector', animate = true }) => {
  const isCore = variant === 'core';
  const sizeClass = isCore ? 'h-16 w-24' : 'h-36 w-full max-w-[360px]';

  switch (id) {
    case 'optimization-in-ml':
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          <line x1="18" y1="84" x2="222" y2="84" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <line x1="18" y1="20" x2="18" y2="86" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <path
            d="M 22 24 C 66 96, 108 94, 134 56 C 162 18, 194 82, 222 26"
            fill="none"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="2"
          />
          <path
            d="M 28 32 C 66 78, 98 76, 134 56 C 166 36, 192 60, 212 36"
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            className={animate ? 'orbital-dash-flow' : undefined}
          />
          <circle cx="134" cy="56" r="5" fill="#34D399" />
          {animate && (
            <circle r="5" fill="#FFFFFF" stroke={accent} strokeWidth="2.2">
              <animateMotion
                dur="3.6s"
                repeatCount="indefinite"
                path="M 28 32 C 66 78, 98 76, 134 56 C 166 36, 192 60, 212 36"
              />
            </circle>
          )}
          {!isCore && (
            <text x="134" y="100" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              Non-convex contour · global basin θ*
            </text>
          )}
        </svg>
      );
    case 'activation-functions':
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          <line x1="20" y1="62" x2="220" y2="62" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
          <line x1="120" y1="14" x2="120" y2="92" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
          <path
            d="M 22 62 C 62 62, 86 78, 120 62 C 154 46, 180 22, 218 18"
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 22 62 C 74 62, 102 68, 120 50 C 142 28, 174 28, 218 28"
            fill="none"
            stroke="#FF8AD2"
            strokeOpacity="0.65"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            className={animate ? 'orbital-dash-flow' : undefined}
          />
          {animate && (
            <circle r="5" fill="#FFFDF8" stroke={accent} strokeWidth="2.2">
              <animateMotion
                dur="3.2s"
                repeatCount="indefinite"
                path="M 22 62 C 62 62, 86 78, 120 62 C 154 46, 180 22, 218 18"
              />
            </circle>
          )}
          {!isCore && (
            <text x="120" y="102" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              Smooth σ(x) &amp; Jacobian flow ∂y/∂x
            </text>
          )}
        </svg>
      );
    case 'cryptographic-hash-ml':
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          {[28, 48, 68, 88, 108, 128, 148, 168, 188, 208].map((x, idx) => {
            const h = [34, 58, 42, 66, 30, 62, 48, 68, 36, 54][idx];
            return (
              <rect
                key={x}
                x={x - 5}
                y={84 - h}
                width="10"
                height={h}
                rx="3"
                fill={idx % 3 === 0 ? '#F5C76B' : accent}
                fillOpacity={idx % 2 === 0 ? 0.92 : 0.62}
                className={animate ? 'orbital-eq-bar' : undefined}
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: '50% 100%',
                  animationDelay: `${(idx * 0.14).toFixed(2)}s`,
                  animationDuration: `${(1.1 + (idx % 4) * 0.25).toFixed(2)}s`,
                }}
              />
            );
          })}
          <line x1="18" y1="84" x2="222" y2="84" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          {!isCore && (
            <text x="120" y="101" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              SHA-256 avalanche entropy ΔBit ≈ 0.50
            </text>
          )}
        </svg>
      );
    case 'quantum-machine-learning':
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          <ellipse cx="120" cy="50" rx="74" ry="26" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.8" />
          <ellipse
            cx="120"
            cy="50"
            rx="66"
            ry="22"
            fill="none"
            stroke="#FF8AD2"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            transform="rotate(28 120 50)"
          />
          <circle cx="120" cy="50" r="8" fill={accent} className={animate ? 'orbital-core-breathe' : undefined} />
          <circle cx="120" cy="50" r="3.5" fill="#FFFDF8" />
          {animate && (
            <>
              <circle r="4.8" fill="#F5C76B">
                <animateMotion dur="3.4s" repeatCount="indefinite" path="M 46 50 A 74 26 0 1 0 194 50 A 74 26 0 1 0 46 50" />
              </circle>
              <circle r="4.2" fill="#FF8AD2">
                <animateMotion dur="2.9s" repeatCount="indefinite" path="M 194 50 A 74 26 0 1 1 46 50 A 74 26 0 1 1 194 50" />
              </circle>
            </>
          )}
          {!isCore && (
            <text x="120" y="100" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              Variational circuit state |ψ(θ)⟩
            </text>
          )}
        </svg>
      );
    case 'ml-drift-reliability':
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          <line x1="18" y1="84" x2="222" y2="84" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
          <path
            d="M 22 84 C 52 84, 68 18, 92 18 C 116 18, 132 84, 162 84"
            fill="rgba(255,255,255,0.08)"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="2"
          />
          <g className={animate ? 'orbital-drift-shift' : undefined}>
            <path
              d="M 78 84 C 108 84, 124 22, 148 22 C 172 22, 188 84, 218 84"
              fill={`${accent}26`}
              stroke={accent}
              strokeWidth="2.8"
            />
          </g>
          {!isCore && (
            <text x="120" y="101" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              Live vs. train shift · D_KL &gt; τ
            </text>
          )}
        </svg>
      );
    case 'robust-explainable-ai':
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          <line x1="120" y1="14" x2="120" y2="86" stroke="rgba(255,255,255,0.24)" strokeWidth="1.4" />
          {[
            { y: 20, w: 72, dir: 1, color: accent },
            { y: 37, w: 48, dir: -1, color: '#F5C76B' },
            { y: 54, w: 58, dir: 1, color: '#FF8AD2' },
            { y: 71, w: 34, dir: -1, color: '#38BDF8' },
          ].map((bar, idx) => (
            <rect
              key={bar.y}
              x={bar.dir > 0 ? 120 : 120 - bar.w}
              y={bar.y}
              width={bar.w}
              height="10"
              rx="3"
              fill={bar.color}
              fillOpacity="0.9"
              className={animate ? 'orbital-shap-bar' : undefined}
              style={{
                transformBox: 'fill-box',
                transformOrigin: bar.dir > 0 ? '0% 50%' : '100% 50%',
                animationDelay: `${idx * 0.25}s`,
              }}
            />
          ))}
          {!isCore && (
            <text x="120" y="101" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              Attribution ϕ_i(f, x) · ε-ball defense
            </text>
          )}
        </svg>
      );
    case 'statistical-learning':
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          <line x1="18" y1="84" x2="222" y2="84" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
          <path
            d="M 22 84 C 66 84, 86 16, 120 16 C 154 16, 174 84, 218 84"
            fill={`${accent}28`}
            stroke={accent}
            strokeWidth="2.8"
          />
          <g className={animate ? 'orbital-band-pulse' : undefined}>
            <line x1="76" y1="24" x2="76" y2="84" stroke="#F5C76B" strokeWidth="2.2" strokeDasharray="4 4" />
            <line x1="164" y1="24" x2="164" y2="84" stroke="#F5C76B" strokeWidth="2.2" strokeDasharray="4 4" />
            <rect x="76" y="76" width="88" height="8" fill="#F5C76B" fillOpacity="0.28" />
          </g>
          {!isCore && (
            <text x="120" y="101" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              Conformal coverage P(Y ∈ C_α) ≥ 1 − α
            </text>
          )}
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 108" className={sizeClass} aria-hidden="true">
          <line x1="56" y1="30" x2="120" y2="50" stroke={accent} strokeWidth="2" strokeOpacity="0.7" />
          <line x1="56" y1="70" x2="120" y2="50" stroke="#F5C76B" strokeWidth="2" strokeOpacity="0.7" />
          <line x1="120" y1="50" x2="188" y2="50" stroke="#FF8AD2" strokeWidth="2.6" />
          <circle cx="56" cy="30" r="8" fill={accent} />
          <circle cx="56" cy="70" r="8" fill="#F5C76B" />
          <circle cx="120" cy="50" r="10" fill="#1E1B4B" stroke={accent} strokeWidth="2.6" />
          <circle cx="188" cy="50" r="9" fill="#34D399" />
          {animate && (
            <>
              <circle r="4" fill="#FFFFFF">
                <animateMotion dur="1.9s" repeatCount="indefinite" path="M 56 30 L 120 50 L 188 50" />
              </circle>
              <circle r="4" fill="#FDE68A">
                <animateMotion dur="2.2s" begin="0.6s" repeatCount="indefinite" path="M 56 70 L 120 50 L 188 50" />
              </circle>
            </>
          )}
          {!isCore && (
            <text x="120" y="101" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">
              Dense + BM25 → RRF grounded ranker
            </text>
          )}
        </svg>
      );
  }
};

export const ResearchOrbitalLab: React.FC<ResearchOrbitalLabProps> = ({
  interests,
  folioMeta,
  activeTrack,
  botName = 'Sensei-AI',
  onAskBotAboutResearch,
}) => {
  const [selectedId, setSelectedId] = useState<string>(interests[0]?.id ?? '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 1120, h: 460 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tetherRef = useRef<SVGLineElement | null>(null);
  const anglesRef = useRef<number[]>(ORBIT_SLOTS.map((s) => s.baseAngle));
  const speedScaleRef = useRef<number>(1);
  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string>(selectedId);
  const isPausedRef = useRef<boolean>(false);
  const trackRef = useRef<ResearchTrack>(activeTrack);

  hoveredIdRef.current = hoveredId;
  selectedIdRef.current = selectedId;
  isPausedRef.current = isPaused;
  trackRef.current = activeTrack;

  const matchingIds = useMemo(() => {
    if (activeTrack === 'all') return interests.map((item) => item.id);
    return interests
      .filter((item) => (folioMeta[item.id]?.track ?? 'systems') === activeTrack)
      .map((item) => item.id);
  }, [interests, folioMeta, activeTrack]);

  // Keep selected inspector topic inside the active track filter
  useEffect(() => {
    if (matchingIds.length > 0 && !matchingIds.includes(selectedId)) {
      setSelectedId(matchingIds[0]);
    }
  }, [matchingIds, selectedId]);

  const activeTopic = useMemo(() => {
    const targetId = hoveredId ?? selectedId;
    return interests.find((i) => i.id === targetId) ?? interests[0];
  }, [hoveredId, selectedId, interests]);

  const inspectedTopic = useMemo(() => {
    return interests.find((i) => i.id === selectedId) ?? interests[0];
  }, [selectedId, interests]);

  const activeMeta = folioMeta[activeTopic?.id ?? ''] ?? {
    toneClass: 'folio-tone-rose',
    waveHex: '#FF8AD2',
    track: 'systems' as const,
    trackLabel: 'Research Inquiry',
    shortLabel: activeTopic?.title ?? 'Topic',
    equationCue: '∇L(θ)',
  };

  const inspectedMeta = folioMeta[inspectedTopic?.id ?? ''] ?? activeMeta;

  // Measure live orbital stage dimensions so rings & nodes stay perfectly aligned
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const syncSize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 200 && h > 200) {
        setStageSize((prev) =>
          Math.abs(prev.w - w) > 2 || Math.abs(prev.h - h) > 2 ? { w, h } : prev
        );
      }
    };
    syncSize();
    const obs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    obs?.observe(el);
    window.addEventListener('resize', syncSize, { passive: true });
    return () => {
      obs?.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, []);

  // Continuous 60fps depth-sorted orbital engine (runs even when FX: OFF)
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || interests.length === 0) return;

    const reducedMotion =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;

    let rafId = 0;
    let lastTime = performance.now();

    const updatePositions = (dt: number) => {
      const stageW = Math.max(stageEl.clientWidth, 480);
      const stageH = Math.max(stageEl.clientHeight, 360);
      const cx = stageW * 0.5;
      const cy = stageH * 0.5;
      const radii = getRingRadii(stageW, stageH);

      const targetSpeed = isPausedRef.current || reducedMotion ? 0 : hoveredIdRef.current ? 0.14 : 1;
      if (dt > 0) {
        speedScaleRef.current += (targetSpeed - speedScaleRef.current) * (1 - Math.exp(-8 * dt));
      }

      const focusId = hoveredIdRef.current ?? selectedIdRef.current;
      let tetherX = cx;
      let tetherY = cy;
      let tetherFound = false;

      for (let i = 0; i < interests.length; i++) {
        const topic = interests[i];
        const slot = ORBIT_SLOTS[i % ORBIT_SLOTS.length];
        anglesRef.current[i] =
          (anglesRef.current[i] ?? slot.baseAngle) + slot.speed * speedScaleRef.current * dt;

        const r = radii[slot.ring];
        const pt = getOrbitPoint(cx, cy, r.rx, r.ry, slot.tiltDeg, anglesRef.current[i]);

        const isFocused = topic.id === focusId;
        const isHovered = topic.id === hoveredIdRef.current;
        const matchesTrack =
          trackRef.current === 'all' ||
          (folioMeta[topic.id]?.track ?? 'systems') === trackRef.current;

        // Genuine 3D front/back depth scaling while keeping nodes crisp & upright
        const depthNorm = (pt.depth + 1) * 0.5; // 0 (back) -> 1 (front)
        const baseScale = 0.88 + depthNorm * 0.16;
        const scale = isHovered ? 1.12 : isFocused ? 1.07 : baseScale;
        const opacity = isFocused
          ? 1
          : matchesTrack
            ? 0.72 + depthNorm * 0.28
            : 0.24 + depthNorm * 0.12;
        const zIndex = isHovered ? 38 : isFocused ? 30 : Math.round(6 + depthNorm * 14);

        const node = nodeRefs.current[topic.id];
        if (node) {
          const halfW = node.offsetWidth * 0.5 || 76;
          const halfH = node.offsetHeight * 0.5 || 28;
          const clampedX = Math.min(stageW - halfW - 10, Math.max(halfW + 10, pt.x));
          const clampedY = Math.min(stageH - halfH - 12, Math.max(halfH + 12, pt.y));

          node.style.transform = `translate3d(${(clampedX - halfW).toFixed(1)}px, ${(clampedY - halfH).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          node.style.opacity = opacity.toFixed(3);
          node.style.zIndex = String(zIndex);

          if (isFocused) {
            tetherX = clampedX;
            tetherY = clampedY;
            tetherFound = true;
          }
        }
      }

      const tether = tetherRef.current;
      if (tether) {
        if (tetherFound) {
          const color = folioMeta[focusId]?.waveHex ?? '#FF8AD2';
          tether.setAttribute('x1', cx.toFixed(1));
          tether.setAttribute('y1', cy.toFixed(1));
          tether.setAttribute('x2', tetherX.toFixed(1));
          tether.setAttribute('y2', tetherY.toFixed(1));
          tether.setAttribute('stroke', color);
          tether.setAttribute('stroke-opacity', hoveredIdRef.current ? '0.92' : '0.68');
        } else {
          tether.setAttribute('stroke-opacity', '0');
        }
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      updatePositions(dt);
      rafId = requestAnimationFrame(frame);
    };

    // Place all 8 nodes immediately before scheduling rAF so there is zero flash at (0,0)
    updatePositions(0);
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [interests, folioMeta]);

  const handleCycle = (delta: number, e: React.MouseEvent<HTMLButtonElement>) => {
    const pool = matchingIds.length > 0 ? matchingIds : interests.map((i) => i.id);
    if (pool.length === 0) return;
    const currentIdx = Math.max(0, pool.indexOf(selectedId));
    const nextIdx = (currentIdx + delta + pool.length) % pool.length;
    const nextId = pool[nextIdx];
    const nextHex = folioMeta[nextId]?.waveHex ?? '#FF8AD2';
    triggerNeuronWaveFromEvent(e, 'widget', nextHex);
    setSelectedId(nextId);
  };

  const handleSelectTopic = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const hex = folioMeta[id]?.waveHex ?? '#FF8AD2';
    triggerNeuronWaveFromEvent(e, 'widget', hex);
    setSelectedId(id);
  };

  const radii = useMemo(() => getRingRadii(stageSize.w, stageSize.h), [stageSize.w, stageSize.h]);
  const cx = stageSize.w * 0.5;
  const cy = stageSize.h * 0.5;

  const filteredInterests = useMemo(() => {
    if (activeTrack === 'all') return interests;
    return interests.filter((i) => (folioMeta[i.id]?.track ?? 'systems') === activeTrack);
  }, [interests, folioMeta, activeTrack]);

  return (
    <div className="mt-6 space-y-5">
      {/* =================================================================
          DESKTOP & TABLET KINETIC ORBITAL LAB STAGE
         ================================================================= */}
      <div
        ref={stageRef}
        className="research-orbital-stage hidden md:block"
        style={{ '--orbit-accent': activeMeta.waveHex } as React.CSSProperties}
      >
        {/* Dynamic radial aura synced to active orbiting topic */}
        <div aria-hidden="true" className="research-orbital-aura" />

        {/* Subtle twinkling observatory starfield */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {STAR_FIELD.map((s, i) => (
            <circle
              key={i}
              cx={(s.x / 100) * stageSize.w}
              cy={(s.y / 100) * stageSize.h}
              r={s.r}
              fill="#FFF8FD"
              className="research-orbital-star"
              style={{ animationDelay: s.delay, animationDuration: s.dur }}
            />
          ))}

          {/* Three tilted elliptical orbital rails + travelling signal pulses */}
          {radii.map((r, rIdx) => {
            const tilt = RING_TILTS[rIdx];
            const pathId = `orbit-rail-${rIdx}`;
            return (
              <g key={rIdx} transform={`rotate(${tilt} ${cx} ${cy})`}>
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={r.rx}
                  ry={r.ry}
                  fill="none"
                  stroke={rIdx === 1 ? 'rgba(245,199,107,0.34)' : 'rgba(255,138,210,0.28)'}
                  strokeWidth={rIdx === 1 ? '1.5' : '1.25'}
                  strokeDasharray={rIdx === 2 ? '5 7' : undefined}
                />
                <path
                  id={pathId}
                  d={`M ${cx - r.rx} ${cy} A ${r.rx} ${r.ry} 0 1 0 ${cx + r.rx} ${cy} A ${r.rx} ${r.ry} 0 1 0 ${cx - r.rx} ${cy}`}
                  fill="none"
                  stroke="none"
                />
                {!isPaused && (
                  <circle
                    r={rIdx === 0 ? 3.5 : 3}
                    fill={rIdx === 1 ? '#F5C76B' : '#FF8AD2'}
                    opacity="0.85"
                  >
                    <animateMotion
                      dur={`${9 + rIdx * 4.5}s`}
                      repeatCount="indefinite"
                      keyPoints={rIdx === 1 ? '1;0' : '0;1'}
                      keyTimes="0;1"
                      calcMode="linear"
                    >
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>
                )}
              </g>
            );
          })}

          {/* Dynamic energy tether connecting active/hovered node to the core */}
          <line
            ref={tetherRef}
            stroke={activeMeta.waveHex}
            strokeWidth="2.1"
            strokeDasharray="6 5"
            strokeOpacity="0"
            className="orbital-dash-flow"
          />
        </svg>

        {/* Central Glowing Core Displaying Active Topic's Live Animated Graphic */}
        <div
          className="research-orbital-core"
          style={{ '--orbit-accent': activeMeta.waveHex } as React.CSSProperties}
        >
          <span
            aria-hidden="true"
            className="research-orbital-core-ring"
            style={{ borderColor: `${activeMeta.waveHex}70` }}
          />
          <span
            className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] uppercase"
            style={{ color: activeMeta.waveHex }}
          >
            {activeTopic?.number} · Live Core
          </span>
          <AnimatedTopicGraphic
            id={activeTopic?.id ?? 'optimization-in-ml'}
            accent={activeMeta.waveHex}
            variant="core"
            animate={!isPaused}
          />
          <span className="max-w-[138px] truncate font-mono-num text-[10.5px] font-semibold text-[#E8DFF5]">
            {activeMeta.shortLabel}
          </span>
        </div>

        {/* 8 Continuously Orbiting Upright Topic Nodes */}
        {interests.map((topic) => {
          const meta = folioMeta[topic.id] ?? {
            toneClass: 'folio-tone-rose',
            waveHex: '#FF8AD2',
            track: 'systems' as const,
            trackLabel: 'Research Inquiry',
            shortLabel: topic.title,
            equationCue: '∇L(θ)',
          };
          const isSelected = selectedId === topic.id;
          const isHovered = hoveredId === topic.id;
          return (
            <button
              key={topic.id}
              ref={(el) => {
                nodeRefs.current[topic.id] = el;
              }}
              type="button"
              data-selected={isSelected ? 'true' : 'false'}
              data-hovered={isHovered ? 'true' : 'false'}
              onMouseEnter={() => setHoveredId(topic.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === topic.id ? null : prev))}
              onFocus={() => setHoveredId(topic.id)}
              onBlur={() => setHoveredId((prev) => (prev === topic.id ? null : prev))}
              onClick={(e) => handleSelectTopic(topic.id, e)}
              aria-pressed={isSelected}
              className="research-orbital-node focus-visible:ring-2 focus-visible:ring-[#F5C76B] focus-visible:outline-none"
              style={{ '--node-accent': meta.waveHex } as React.CSSProperties}
            >
              <span
                className="font-mono-num shrink-0 text-[11px] font-extrabold tracking-[0.06em]"
                style={{ color: meta.waveHex }}
              >
                {topic.number}
              </span>
              <span className="truncate text-[12.5px] font-semibold text-[#F8F3FF]">
                {meta.shortLabel}
              </span>
            </button>
          );
        })}

        {/* Compact Bottom-Corner Orbit Controls */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-40 flex items-center justify-between px-4">
          <button
            type="button"
            aria-pressed={isPaused}
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'widget', '#F5C76B');
              setIsPaused((prev) => !prev);
            }}
            className="research-orbital-ctrl pointer-events-auto"
          >
            <span aria-hidden="true">{isPaused ? '▶' : '⏸'}</span>
            <span>{isPaused ? 'Resume Orbit' : 'Pause Orbit'}</span>
          </button>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous research topic"
              onClick={(e) => handleCycle(-1, e)}
              className="research-orbital-ctrl px-3"
            >
              ← Prev
            </button>
            <button
              type="button"
              aria-label="Next research topic"
              onClick={(e) => handleCycle(1, e)}
              className="research-orbital-ctrl px-3"
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================
          MOBILE COMPACT SELECTOR STRIP (< md screens)
         ================================================================= */}
      <div className="flex gap-2 overflow-x-auto pb-1 md:hidden" role="tablist" aria-label="Research topics">
        {filteredInterests.map((topic) => {
          const meta = folioMeta[topic.id];
          const active = topic.id === selectedId;
          return (
            <button
              key={topic.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={(e) => handleSelectTopic(topic.id, e)}
              className={`research-mobile-chip shrink-0 ${active ? 'is-active' : ''}`}
              style={{ '--node-accent': meta?.waveHex ?? '#FF8AD2' } as React.CSSProperties}
            >
              <span className="font-mono-num text-xs font-extrabold" style={{ color: meta?.waveHex ?? '#FF8AD2' }}>
                {topic.number}
              </span>
              <span className="whitespace-nowrap text-[13px] font-semibold">
                {meta?.shortLabel ?? topic.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* =================================================================
          BUILT-IN LIVE INSPECTOR PANEL (ALWAYS SYNCED BELOW THE ORBIT)
         ================================================================= */}
      {inspectedTopic && (
        <article
          key={inspectedTopic.id}
          className="research-inspector-panel pixel-reveal"
          style={{ '--inspector-accent': inspectedMeta.waveHex } as React.CSSProperties}
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* Left Chamber: Live Animated Math Plot + Formula */}
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#F5C76B]/28 bg-[#120C24] px-5 py-6 text-center shadow-[inset_0_0_32px_rgba(255,138,210,0.10)] lg:col-span-5">
              <div className="flex w-full items-center justify-between gap-2 text-[11.5px] font-bold tracking-[0.12em] uppercase">
                <span className="font-mono-num" style={{ color: inspectedMeta.waveHex }}>
                  {inspectedTopic.number} · {inspectedMeta.trackLabel}
                </span>
                <span className="font-mono-num text-[#BFAFD6]">
                  {Math.max(1, interests.findIndex((i) => i.id === inspectedTopic.id) + 1)} / {interests.length}
                </span>
              </div>

              <div className="flex w-full items-center justify-center py-1">
                <AnimatedTopicGraphic
                  id={inspectedTopic.id}
                  accent={inspectedMeta.waveHex}
                  variant="inspector"
                  animate={!isPaused}
                />
              </div>

              <p className="font-mono-num text-[13px] font-semibold text-[#FDE68A]">
                {inspectedMeta.equationCue}
              </p>
            </div>

            {/* Right Chamber: Full Research Details & Sensei-AI Action */}
            <div className="flex flex-col justify-between gap-4 lg:col-span-7">
              <div>
                <h3 className="font-display text-[1.5rem] leading-snug font-semibold italic tracking-[-0.02em] text-[#190E23] dark:text-[#FFF8FD] sm:text-[1.78rem]">
                  {inspectedTopic.title}
                </h3>

                <p className="mt-2.5 text-[15.5px] leading-relaxed text-[#2D1F3C] dark:text-[#E2D6F0] sm:text-[16px]">
                  {inspectedTopic.summary}
                </p>

                <div className="mt-4 border-t border-[#190E23]/12 pt-3.5 dark:border-white/12">
                  <p
                    className="font-mono-num text-[11.5px] font-extrabold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--inspector-accent-ink, #9D1763)' }}
                  >
                    Focus Topics
                  </p>
                  <p className="mt-1 text-[14.5px] font-semibold text-[#190E23] dark:text-[#F8F3FF]">
                    {inspectedTopic.focusAreas.join(' · ')}
                  </p>
                </div>

                <p className="mt-3 text-[14.5px] leading-relaxed text-[#3E2B52] dark:text-[#CFC2E2]">
                  {inspectedTopic.explorationNote}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {onAskBotAboutResearch && (
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', inspectedMeta.waveHex);
                      onAskBotAboutResearch(
                        inspectedTopic.title,
                        `Tell me about Tarun's research and experimental direction in "${inspectedTopic.title}"—specifically covering ${inspectedTopic.focusAreas.slice(0, 2).join(' and ')}.`
                      );
                    }}
                    className="btn-sensei-plum shape-kintsugi btn-shimmer-sweep"
                  >
                    Ask {botName} about this topic →
                  </button>
                )}

                <div className="flex items-center gap-2 md:hidden">
                  <button
                    type="button"
                    aria-label="Previous topic"
                    onClick={(e) => handleCycle(-1, e)}
                    className="research-mobile-nav-btn"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    aria-label="Next topic"
                    onClick={(e) => handleCycle(1, e)}
                    className="research-mobile-nav-btn"
                  >
                    Next →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
};
