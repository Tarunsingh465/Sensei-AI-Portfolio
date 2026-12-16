import React, { useEffect, useRef, useState } from 'react';
import type { ArchiveGroup, ArchiveProject } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';

export interface AdditionalProjectItem extends ArchiveProject {
  groupId: ArchiveGroup['id'];
  groupLabel: string;
}

interface AdditionalProjectsConstellationProps {
  projects: AdditionalProjectItem[];
}

interface PodBody {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  freq: number;
  accentHex: string;
}

const GROUP_HEX: Record<ArchiveGroup['id'], string> = {
  backend: '#FF8AD2',
  ml: '#60A5FA',
  nlp: '#A78BFA',
  data: '#34D399',
};

const MAX_CONSTELLATION_EDGES = 18;
const POD_WIDTH = 244;
const POD_HEIGHT = 148;
const STAGE_PAD = 24;

function cleanGroupName(label: string): string {
  return label
    .replace(' Projects', '')
    .replace(' & Exploratory Data Analysis', '');
}

export const AdditionalProjectsConstellation: React.FC<
  AdditionalProjectsConstellationProps
> = ({ projects }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const podAnchorRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lineRefs = useRef<Array<SVGLineElement | null>>([]);
  const bodiesRef = useRef<PodBody[]>([]);
  const frozenNumberRef = useRef<string | null>(null);

  const [frozenNumber, setFrozenNumber] = useState<string | null>(null);
  const [inspectedNumber, setInspectedNumber] = useState<string | null>(null);

  const inspectedIndex = inspectedNumber
    ? projects.findIndex((p) => p.number === inspectedNumber)
    : -1;
  const inspectedProject =
    inspectedIndex >= 0 ? projects[inspectedIndex] : null;

  const setHoveredPod = (num: string | null) => {
    frozenNumberRef.current = num;
    setFrozenNumber(num);
  };

  // Close or step Spotlight Detail Modal with Escape / Left / Right keys
  useEffect(() => {
    if (!inspectedProject || projects.length === 0) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedNumber(null);
      } else if (e.key === 'ArrowRight') {
        const nextIdx = (inspectedIndex + 1) % projects.length;
        setInspectedNumber(projects[nextIdx].number);
      } else if (e.key === 'ArrowLeft') {
        const prevIdx = (inspectedIndex - 1 + projects.length) % projects.length;
        setInspectedNumber(projects[prevIdx].number);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [inspectedProject, inspectedIndex, projects]);

  // 60fps Soft-Collision Zero-Gravity Physics Loop (DOM-mutating with 0 React re-renders per frame)
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || projects.length === 0) return;

    let stageW = Math.max(stageEl.clientWidth, 640);
    let stageH = Math.max(stageEl.clientHeight, 360);

    const seedBodies = (w: number, h: number) => {
      const innerW = Math.max(POD_WIDTH, w - STAGE_PAD * 2 - POD_WIDTH);
      const innerH = Math.max(POD_HEIGHT, h - STAGE_PAD * 2 - POD_HEIGHT);
      const count = projects.length;
      const cols = Math.min(count, Math.max(2, Math.floor((w - STAGE_PAD) / (POD_WIDTH + 24))));
      const rows = Math.max(1, Math.ceil(count / cols));

      bodiesRef.current = projects.map((proj, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cellW = cols > 1 ? innerW / (cols - 1) : innerW / 2;
        const cellH = rows > 1 ? innerH / (rows - 1) : innerH / 2;

        // Deterministic gentle stagger so AIRA (06) starts prominently top-left without pileups
        const seedA = ((idx * 37) % 19) - 9;
        const seedB = ((idx * 53) % 17) - 8;
        const x =
          cols === 1
            ? STAGE_PAD + innerW * 0.5
            : Math.min(STAGE_PAD + innerW, Math.max(STAGE_PAD, STAGE_PAD + col * cellW + seedA));
        const y =
          rows === 1
            ? STAGE_PAD + innerH * 0.5
            : Math.min(STAGE_PAD + innerH, Math.max(STAGE_PAD, STAGE_PAD + row * cellH + seedB));

        const angle = (idx * 2.39996) % (Math.PI * 2);
        const baseSpeed = 0.24 + (idx % 4) * 0.05;

        return {
          id: proj.number,
          x,
          y,
          vx: Math.cos(angle) * baseSpeed,
          vy: Math.sin(angle) * baseSpeed,
          phase: idx * 1.15,
          freq: 0.0012 + (idx % 3) * 0.00025,
          accentHex: GROUP_HEX[proj.groupId] ?? '#FF8AD2',
        };
      });
    };

    seedBodies(stageW, stageH);

    // Paint initial transforms synchronously
    for (const body of bodiesRef.current) {
      const node = podAnchorRefs.current[body.id];
      if (node) {
        node.style.transform = `translate3d(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px, 0)`;
      }
    }

    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect) return;
            const prevW = stageW;
            const prevH = stageH;
            stageW = Math.max(rect.width, 480);
            stageH = Math.max(rect.height, 340);
            const scaleX = prevW > 0 ? stageW / prevW : 1;
            const scaleY = prevH > 0 ? stageH / prevH : 1;
            const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - POD_WIDTH);
            const maxY = Math.max(STAGE_PAD, stageH - STAGE_PAD - POD_HEIGHT);

            for (const b of bodiesRef.current) {
              b.x = Math.min(maxX, Math.max(STAGE_PAD, b.x * scaleX));
              b.y = Math.min(maxY, Math.max(STAGE_PAD, b.y * scaleY));
            }
          })
        : null;

    if (resizeObs) resizeObs.observe(stageEl);

    const reducedMotionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(2.2, Math.max(0.4, (now - lastTime) / 16.6667));
      lastTime = now;

      const bodies = bodiesRef.current;
      const frozenId = frozenNumberRef.current;
      const fxEnabled =
        !reducedMotionQuery?.matches &&
        document.documentElement.classList.contains('motion-on');

      const minX = STAGE_PAD;
      const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - POD_WIDTH);
      const minY = STAGE_PAD;
      const maxY = Math.max(STAGE_PAD, stageH - STAGE_PAD - POD_HEIGHT);

      if (fxEnabled) {
        // Pairwise soft spring repulsion keeps all floating pods legible and un-overlapped
        const minSepX = POD_WIDTH + 20;
        const minSepY = POD_HEIGHT + 16;

        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i];
            const b = bodies[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const absDx = Math.abs(dx);
            const absDy = Math.abs(dy);

            if (absDx < minSepX && absDy < minSepY) {
              const overlapX = minSepX - absDx;
              const overlapY = minSepY - absDy;
              const push = 0.018 * dt;
              const aFrozen = a.id === frozenId;
              const bFrozen = b.id === frozenId;

              if (overlapX < overlapY) {
                const dir = dx >= 0 ? 1 : -1;
                if (!aFrozen) a.vx += dir * push * (bFrozen ? 1.8 : 1);
                if (!bFrozen) b.vx -= dir * push * (aFrozen ? 1.8 : 1);
              } else {
                const dir = dy >= 0 ? 1 : -1;
                if (!aFrozen) a.vy += dir * push * (bFrozen ? 1.8 : 1);
                if (!bFrozen) b.vy -= dir * push * (aFrozen ? 1.8 : 1);
              }
            }
          }
        }

        // Integrate velocities & wall bounce
        for (const b of bodies) {
          if (b.id === frozenId) {
            // Instant smooth freeze right under user cursor
            b.vx *= 0.65;
            b.vy *= 0.65;
            if (Math.abs(b.vx) < 0.02) b.vx = 0;
            if (Math.abs(b.vy) < 0.02) b.vy = 0;
          } else {
            b.vx += Math.cos(now * b.freq + b.phase) * 0.0045 * dt;
            b.vy += Math.sin(now * b.freq * 1.19 + b.phase) * 0.0045 * dt;

            const speed = Math.hypot(b.vx, b.vy);
            if (speed > 0.56) {
              b.vx = (b.vx / speed) * 0.56;
              b.vy = (b.vy / speed) * 0.56;
            } else if (speed < 0.16) {
              const boost = (0.24 / Math.max(speed, 0.01)) * 0.12;
              b.vx += (Math.cos(b.phase) >= 0 ? 1 : -1) * boost;
              b.vy += (Math.sin(b.phase) >= 0 ? 1 : -1) * boost;
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            if (b.x <= minX) {
              b.x = minX;
              b.vx = Math.abs(b.vx) * 0.92 + 0.08;
            } else if (b.x >= maxX) {
              b.x = maxX;
              b.vx = -(Math.abs(b.vx) * 0.92 + 0.08);
            }

            if (b.y <= minY) {
              b.y = minY;
              b.vy = Math.abs(b.vy) * 0.92 + 0.08;
            } else if (b.y >= maxY) {
              b.y = maxY;
              b.vy = -(Math.abs(b.vy) * 0.92 + 0.08);
            }
          }

          const node = podAnchorRefs.current[b.id];
          if (node) {
            node.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
          }
        }
      }

      // Draw gossamer constellation threads connecting nearby pods directly via SVG DOM
      const candidateEdges: Array<{
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        dist: number;
        highlight: boolean;
        color: string;
      }> = [];

      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const ax = a.x + POD_WIDTH * 0.5;
          const ay = a.y + POD_HEIGHT * 0.5;
          const bx = b.x + POD_WIDTH * 0.5;
          const by = b.y + POD_HEIGHT * 0.5;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < 365) {
            const highlight = a.id === frozenId || b.id === frozenId;
            candidateEdges.push({
              x1: ax,
              y1: ay,
              x2: bx,
              y2: by,
              dist,
              highlight,
              color:
                a.id === frozenId
                  ? a.accentHex
                  : b.id === frozenId
                    ? b.accentHex
                    : '#A78BFA',
            });
          }
        }
      }

      candidateEdges.sort((e1, e2) => {
        if (e1.highlight !== e2.highlight) return e1.highlight ? -1 : 1;
        return e1.dist - e2.dist;
      });

      for (let k = 0; k < MAX_CONSTELLATION_EDGES; k++) {
        const lineEl = lineRefs.current[k];
        if (!lineEl) continue;
        const edge = candidateEdges[k];
        if (edge) {
          const strength = Math.max(0, 1 - edge.dist / 365);
          lineEl.setAttribute('x1', edge.x1.toFixed(1));
          lineEl.setAttribute('y1', edge.y1.toFixed(1));
          lineEl.setAttribute('x2', edge.x2.toFixed(1));
          lineEl.setAttribute('y2', edge.y2.toFixed(1));
          lineEl.setAttribute('stroke', edge.color);
          lineEl.setAttribute(
            'stroke-opacity',
            (edge.highlight ? 0.55 * strength + 0.18 : 0.22 * strength).toFixed(3)
          );
          lineEl.setAttribute('stroke-width', edge.highlight ? '1.7' : '1');
        } else {
          lineEl.setAttribute('stroke-opacity', '0');
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      if (resizeObs) resizeObs.disconnect();
    };
  }, [projects]);

  const stageHeightClass =
    projects.length <= 4
      ? 'h-[380px] lg:h-[400px]'
      : projects.length <= 8
        ? 'h-[490px] lg:h-[510px]'
        : 'h-[590px] lg:h-[620px]';

  const openPodModal = (proj: AdditionalProjectItem, e: React.MouseEvent<HTMLElement>) => {
    triggerNeuronWaveFromEvent(e, 'page', GROUP_HEX[proj.groupId] ?? '#FF8AD2');
    setInspectedNumber(proj.number);
  };

  return (
    <>
      {/* Desktop & Tablet Zero-Gravity Constellation Stage */}
      <div
        ref={stageRef}
        className={`constellation-stage relative mt-6 hidden w-full md:block ${stageHeightClass}`}
      >
        {/* Dynamic SVG Constellation Network Lines */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {Array.from({ length: MAX_CONSTELLATION_EDGES }).map((_, i) => (
            <line
              key={i}
              ref={(el) => {
                lineRefs.current[i] = el;
              }}
              strokeOpacity="0"
              strokeLinecap="round"
            />
          ))}
        </svg>

        {/* Continuously Floating Pods that Freeze on Hover/Focus */}
        {projects.map((proj) => {
          const isFrozen = frozenNumber === proj.number;
          return (
            <div
              key={proj.number}
              ref={(el) => {
                podAnchorRefs.current[proj.number] = el;
              }}
              data-frozen={isFrozen ? 'true' : 'false'}
              className={`constellation-pod-anchor pod-tone-${proj.groupId}`}
              onMouseEnter={() => setHoveredPod(proj.number)}
              onMouseLeave={() => setHoveredPod(null)}
            >
              <button
                type="button"
                onFocus={() => setHoveredPod(proj.number)}
                onBlur={() => setHoveredPod(null)}
                onClick={(e) => openPodModal(proj, e)}
                aria-label={`${proj.number} ${proj.title} — hover pauses float, click opens details`}
                className="constellation-pod-card focus-visible:ring-2 focus-visible:ring-[var(--rose)] focus-visible:outline-none"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-xs font-extrabold tracking-[0.14em]"
                    style={{ color: 'var(--pod-accent)' }}
                  >
                    {proj.number} · {cleanGroupName(proj.groupLabel)}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full transition-transform duration-300 ${
                      isFrozen ? 'scale-125' : 'scale-100 opacity-75'
                    }`}
                    style={{ backgroundColor: 'var(--pod-accent)' }}
                  />
                </div>

                <h3 className="font-display mt-1.5 line-clamp-2 min-h-[2.6em] text-[1.06rem] leading-snug font-semibold tracking-[-0.015em] text-[var(--ink)]">
                  {proj.title}
                </h3>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t shoji-rule pt-2">
                  <span className="font-mono-num truncate text-[11px] font-semibold text-[var(--ink-muted)]">
                    {proj.stack.slice(0, 2).join(' · ')}
                  </span>
                  <span
                    aria-hidden="true"
                    className="constellation-pod-cue font-mono-num shrink-0 text-[11px] font-extrabold"
                    style={{ color: 'var(--pod-accent)' }}
                  >
                    {isFrozen ? 'Inspect →' : '↗'}
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Mobile Playful Floating Cluster (< md screens) */}
      <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:hidden">
        {projects.map((proj, idx) => (
          <button
            key={proj.number}
            type="button"
            onClick={(e) => openPodModal(proj, e)}
            style={
              { '--float-delay': `${(idx % 5) * 0.45}s` } as React.CSSProperties
            }
            className={`constellation-mobile-pod constellation-pod-card pod-tone-${proj.groupId}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-mono-num text-xs font-extrabold tracking-[0.14em]"
                style={{ color: 'var(--pod-accent)' }}
              >
                {proj.number} · {cleanGroupName(proj.groupLabel)}
              </span>
              <span
                aria-hidden="true"
                className="font-mono-num text-xs font-extrabold"
                style={{ color: 'var(--pod-accent)' }}
              >
                Inspect →
              </span>
            </div>

            <h3 className="font-display mt-1.5 text-lg leading-snug font-semibold text-[var(--ink)]">
              {proj.title}
            </h3>

            <p className="t-micro mt-1 text-[var(--ink-muted)]">{proj.summary}</p>

            <p className="font-mono-num mt-2.5 border-t shoji-rule pt-2 text-xs font-semibold text-[var(--ink-muted)]">
              {proj.stack.slice(0, 3).join(' · ')}
            </p>
          </button>
        ))}
      </div>

      {/* Spotlight Detail Modal */}
      {inspectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="spotlight-modal-title"
          className="spotlight-modal-backdrop"
          onClick={() => setInspectedNumber(null)}
        >
          <div
            className={`spotlight-modal-card pod-tone-${inspectedProject.groupId} p-6 sm:p-8`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b shoji-rule pb-4">
              <div>
                <p
                  className="font-mono-num text-xs font-extrabold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--pod-accent)' }}
                >
                  {inspectedProject.number} ·{' '}
                  {cleanGroupName(inspectedProject.groupLabel)}
                </p>
                <h3
                  id="spotlight-modal-title"
                  className="font-display mt-1.5 text-2xl leading-tight font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-[1.75rem]"
                >
                  {inspectedProject.title}
                </h3>
              </div>

              <button
                type="button"
                aria-label="Close project spotlight modal"
                onClick={() => setInspectedNumber(null)}
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--line-strong)]/25 bg-[var(--surface-elevated)] font-mono-num text-base font-bold text-[var(--ink)] transition-colors hover:border-[var(--rose)] hover:text-[var(--rose)]"
              >
                ✕
              </button>
            </div>

            <p className="mt-4 text-base leading-relaxed text-[var(--ink-muted)]">
              {inspectedProject.summary}
            </p>

            <div className="mt-5">
              <p
                className="font-mono-num text-xs font-extrabold tracking-[0.14em] uppercase"
                style={{ color: 'var(--pod-accent)' }}
              >
                Engineering Highlights
              </p>
              <ul className="mt-3 space-y-3">
                {inspectedProject.bullets.map((bullet, bIdx) => (
                  <li
                    key={bIdx}
                    className="flex gap-3 text-[15px] leading-relaxed text-[var(--ink)]"
                  >
                    <span
                      aria-hidden="true"
                      className="font-mono-num pt-0.5 text-xs font-extrabold"
                      style={{ color: 'var(--pod-accent)' }}
                    >
                      0{bIdx + 1}
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t shoji-rule pt-4">
              <p className="font-mono-num text-xs font-bold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                Core Stack
              </p>
              <p className="font-mono-num mt-1.5 text-sm font-semibold text-[var(--ink)]">
                {inspectedProject.stack.join(' · ')}
              </p>
            </div>

            {projects.length > 1 && (
              <div className="mt-6 flex items-center justify-between gap-3 border-t shoji-rule pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const prevIdx =
                      (inspectedIndex - 1 + projects.length) % projects.length;
                    setInspectedNumber(projects[prevIdx].number);
                  }}
                  className="additional-filter-btn min-h-[42px] border border-[var(--line-strong)]/20"
                >
                  ← Previous
                </button>

                <span className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">
                  {inspectedIndex + 1} of {projects.length}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (inspectedIndex + 1) % projects.length;
                    setInspectedNumber(projects[nextIdx].number);
                  }}
                  className="additional-filter-btn min-h-[42px] border border-[var(--line-strong)]/20"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
