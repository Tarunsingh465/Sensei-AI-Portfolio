import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PROJECT_VISUALS } from '../data/projectVisuals';
import type { FeaturedProject } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { getPerformanceTier } from '../utils/performanceTier';

export interface GalleryCardMeta {
  accentClass: string;
  shortTitle: string;
  domainTag: string;
  punchValue: string;
  punchLine: string;
  waveHex: string;
}

interface FeaturedProjectsConveyorProps {
  projects: FeaturedProject[];
  metaMap: Record<string, GalleryCardMeta>;
  sectionRef: React.RefObject<HTMLElement | null>;
  onOpenProject: (project: FeaturedProject, e: React.MouseEvent<HTMLButtonElement>) => void;
  onSelectProjectDirect: (project: FeaturedProject) => void;
  applyMagneticPull: (e: React.MouseEvent<HTMLElement>) => void;
  resetMagneticPull: (e: React.MouseEvent<HTMLElement>) => void;
}

// ~6 seconds per project gliding steadily from right to left
const PROJECTS_PER_SECOND = 1 / 6;
const CARD_GAP = 14;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Smooth center-stage bell: 1.0 in dead center, eases to 0.0 as card slides past middle
function getExpandFactor(rel: number): number {
  return 1 - smoothstep(0.24, 0.78, Math.abs(rel));
}

function getContentOpacity(expand: number): number {
  return smoothstep(0.46, 0.9, expand);
}

function getSpineOpacity(expand: number): number {
  return 1 - smoothstep(0.08, 0.42, expand);
}

interface SlotDescriptor {
  key: string;
  projIndex: number;
  copy: number;
  proj: FeaturedProject;
}

export const FeaturedProjectsConveyor: React.FC<FeaturedProjectsConveyorProps> = ({
  projects,
  metaMap,
  sectionRef,
  onOpenProject,
  onSelectProjectDirect,
  applyMagneticPull,
  resetMagneticPull,
}) => {
  const n = projects.length;
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const [isPaused, setIsPaused] = useState<boolean>(reducedMotion);
  const [lockedProjIdx, setLockedProjIdx] = useState<number | null>(null);
  const [centerProjIdx, setCenterProjIdx] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const photoRefs = useRef<Record<string, HTMLImageElement | null>>({});
  const scrimRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const barRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const spineRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const expandedRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Continuous conveyor state (kept in refs for silky 60fps updates without React re-render jitter)
  const offsetRef = useRef<number>(0);
  const speedScaleRef = useRef<number>(reducedMotion ? 0 : 1);
  const isPausedRef = useRef<boolean>(reducedMotion);
  const lockedTargetRef = useRef<number | null>(null);
  const centerIdxRef = useRef<number>(0);

  isPausedRef.current = isPaused;

  // Render 3 circular copies (prev, primary, next) so edge wrapping is 100% seamless at any width
  const slots = useMemo<SlotDescriptor[]>(() => {
    const out: SlotDescriptor[] = [];
    for (const copy of [-1, 0, 1]) {
      for (let i = 0; i < n; i++) {
        out.push({
          key: `c${copy}-p${i}`,
          projIndex: i,
          copy,
          proj: projects[i],
        });
      }
    }
    return out;
  }, [projects, n]);

  // Resume on Escape key when paused
  useEffect(() => {
    if (!isPaused) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        lockedTargetRef.current = null;
        setLockedProjIdx(null);
        setIsPaused(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPaused]);

  // Resume when clicking outside the cards inside Section 02
  useEffect(() => {
    if (!isPaused) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      const sectionEl = sectionRef.current;
      if (!sectionEl || !sectionEl.contains(target)) return;
      if (ctrlRef.current && ctrlRef.current.contains(target)) return;
      if (target instanceof Element && target.closest('[data-conveyor-card="true"]')) return;
      lockedTargetRef.current = null;
      setLockedProjIdx(null);
      setIsPaused(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isPaused, sectionRef]);

  // Exact chain-anchored 60fps right-to-left conveyor animation loop
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || n === 0) return;

    let rafId = 0;
    let lastTime = performance.now();

    const layout = (dt: number) => {
      const stageW = Math.max(760, stageEl.clientWidth || 1200);
      const halfStage = stageW * 0.5;
      const expandedW = Math.round(Math.max(460, Math.min(620, stageW * 0.49)));
      const collapsedW = Math.round(
        Math.max(104, Math.min(136, (stageW - expandedW - CARD_GAP * 4) / 4))
      );

      // Smoothly ease speed when starting/pausing, or spring directly to a clicked project
      const lockedTarget = lockedTargetRef.current;
      if (isPausedRef.current && lockedTarget !== null) {
        const diff = lockedTarget - offsetRef.current;
        if (Math.abs(diff) < 0.001) {
          offsetRef.current = lockedTarget;
        } else {
          offsetRef.current += diff * (1 - Math.exp(-8.5 * dt));
        }
        speedScaleRef.current = 0;
      } else {
        const targetSpeed = isPausedRef.current ? 0 : 1;
        speedScaleRef.current += (targetSpeed - speedScaleRef.current) * (1 - Math.exp(-5.5 * dt));
        offsetRef.current += PROJECTS_PER_SECOND * speedScaleRef.current * dt;
      }

      // Normalize offset into [0, n) seamlessly while adjusting lockedTarget identically
      if (offsetRef.current >= n) {
        offsetRef.current -= n;
        if (lockedTargetRef.current !== null) lockedTargetRef.current -= n;
      } else if (offsetRef.current < 0) {
        offsetRef.current += n;
        if (lockedTargetRef.current !== null) lockedTargetRef.current += n;
      }

      const curOffset = offsetRef.current;

      // Compute relative distance & dynamic width for every circular slot
      const positioned = slots.map((slot) => {
        const rel = slot.projIndex + slot.copy * n - curOffset;
        const expand = getExpandFactor(rel);
        const w = collapsedW + expand * (expandedW - collapsedW);
        return { slot, rel, expand, w, centerX: 0 };
      });

      positioned.sort((a, b) => a.rel - b.rel);

      // Find exact zero-crossing pair (L.rel <= 0 < R.rel) so gaps stay mathematically locked at CARD_GAP
      let leftIdx = -1;
      for (let i = 0; i < positioned.length; i++) {
        if (positioned[i].rel <= 0) leftIdx = i;
      }
      if (leftIdx < 0) leftIdx = 0;
      const rightIdx = Math.min(positioned.length - 1, leftIdx + 1);

      const leftItem = positioned[leftIdx];
      const rightItem = positioned[rightIdx];

      if (leftIdx === rightIdx) {
        leftItem.centerX = 0;
      } else {
        const pairSpan = Math.max(0.001, rightItem.rel - leftItem.rel);
        const t = -leftItem.rel / pairSpan; // 0 when L centered, 1 when R centered
        const centerDist = leftItem.w * 0.5 + CARD_GAP + rightItem.w * 0.5;
        leftItem.centerX = -t * centerDist;
        rightItem.centerX = (1 - t) * centerDist;
      }

      // Chain outward left & right with exact CARD_GAP (zero collision, zero drift)
      for (let i = leftIdx - 1; i >= 0; i--) {
        const curr = positioned[i];
        const next = positioned[i + 1];
        curr.centerX = next.centerX - next.w * 0.5 - CARD_GAP - curr.w * 0.5;
      }
      for (let i = rightIdx + 1; i < positioned.length; i++) {
        const curr = positioned[i];
        const prev = positioned[i - 1];
        curr.centerX = prev.centerX + prev.w * 0.5 + CARD_GAP + curr.w * 0.5;
      }

      // Find closest card to dead center for clean status pill readout
      let closestItem = positioned[0];
      let minAbsRel = Infinity;
      for (let i = 0; i < positioned.length; i++) {
        const item = positioned[i];
        const absRel = Math.abs(item.rel);
        if (absRel < minAbsRel) {
          minAbsRel = absRel;
          closestItem = item;
        }
      }

      if (closestItem && closestItem.slot.projIndex !== centerIdxRef.current) {
        centerIdxRef.current = closestItem.slot.projIndex;
        setCenterProjIdx(closestItem.slot.projIndex);
      }

      // Apply DOM transforms & opacities cleanly inside rAF
      for (let i = 0; i < positioned.length; i++) {
        const item = positioned[i];
        const key = item.slot.key;
        const cardEl = cardRefs.current[key];
        if (!cardEl) continue;

        const leftPx = halfStage + item.centerX - item.w * 0.5;
        const isVisible = leftPx + item.w > -90 && leftPx < stageW + 90;
        const isCenterOpen = item.expand > 0.72;

        cardEl.style.visibility = isVisible ? 'visible' : 'hidden';
        if (!isVisible) continue;

        cardEl.style.width = `${item.w.toFixed(1)}px`;
        cardEl.style.transform = `translate3d(${leftPx.toFixed(1)}px, 0, 0)`;
        cardEl.style.zIndex = String(Math.round(10 + item.expand * 20));
        cardEl.dataset.center = isCenterOpen ? 'true' : 'false';

        // Crisp border & glow intensifies smoothly as card opens in dead center
        const photoEl = photoRefs.current[key];
        if (photoEl) {
          const scale = 1.09 - item.expand * 0.06;
          const blur = 3.5 - item.expand * 1.4;
          const sat = 0.55 + item.expand * 0.48;
          const bright = 0.58 + item.expand * 0.2;
          photoEl.style.transform = `scale(${scale.toFixed(3)})`;
          if (getPerformanceTier() === 'lite') {
            photoEl.style.filter = `saturate(${sat.toFixed(2)}) brightness(${bright.toFixed(2)})`;
          } else {
            photoEl.style.filter = `blur(${blur.toFixed(2)}px) saturate(${sat.toFixed(2)}) brightness(${bright.toFixed(2)})`;
          }
        }

        const scrimEl = scrimRefs.current[key];
        if (scrimEl) {
          scrimEl.style.opacity = (0.4 + item.expand * 0.6).toFixed(3);
        }

        const barEl = barRefs.current[key];
        if (barEl) {
          const barW = 10 + item.expand * 28;
          barEl.style.width = `${barW.toFixed(1)}px`;
          barEl.style.opacity = (0.7 + item.expand * 0.3).toFixed(2);
        }

        const spineEl = spineRefs.current[key];
        if (spineEl) {
          const sOp = getSpineOpacity(item.expand);
          spineEl.style.opacity = sOp.toFixed(3);
          spineEl.style.pointerEvents = 'none';
        }

        const expEl = expandedRefs.current[key];
        if (expEl) {
          const eOp = getContentOpacity(item.expand);
          const eShift = (1 - eOp) * 14;
          expEl.style.opacity = eOp.toFixed(3);
          expEl.style.transform = `translate3d(0, ${eShift.toFixed(1)}px, 0)`;
          expEl.style.pointerEvents = eOp > 0.72 ? 'auto' : 'none';
        }
      }
    };

    let inView = true;
    let disposed = false;

    const shouldRun = () => inView && !document.hidden && !disposed;

    const startLoop = () => {
      if (shouldRun() && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!shouldRun()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      layout(dt);
      if (shouldRun()) {
        rafId = requestAnimationFrame(tick);
      }
    };

    layout(0);

    const io =
      typeof IntersectionObserver !== 'undefined' && stageRef.current
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) startLoop();
              else stopLoop();
            },
            { threshold: 0.01, rootMargin: '120px' }
          )
        : null;
    if (io && stageRef.current) io.observe(stageRef.current);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [slots, n]);

  const handleCardClick = (slot: SlotDescriptor, waveHex: string, e: React.MouseEvent<HTMLElement>) => {
    const slotPos = slot.projIndex + slot.copy * n;
    const isAlreadyCenteredAndLocked = isPaused && lockedProjIdx === slot.projIndex && Math.abs(slotPos - offsetRef.current) < 0.2;
    if (isAlreadyCenteredAndLocked) return;

    triggerNeuronWaveFromEvent(e, 'widget', waveHex);
    lockedTargetRef.current = slotPos;
    setLockedProjIdx(slot.projIndex);
    setIsPaused(true);
  };

  const handleTogglePause = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    if (isPaused) {
      lockedTargetRef.current = null;
      setLockedProjIdx(null);
      setIsPaused(false);
    } else {
      lockedTargetRef.current = null;
      setLockedProjIdx(null);
      setIsPaused(true);
    }
  };

  const activeProj = projects[centerProjIdx] ?? projects[0];
  const activeMeta = activeProj ? metaMap[activeProj.id] : undefined;

  return (
    <div className="mt-7 hidden lg:block">
      {/* Continuous Right-to-Left Conveyor Track */}
      <div
        ref={stageRef}
        role="region"
        aria-label="Continuously sliding featured AI and Data Science projects conveyor"
        className="conveyor-stage relative h-[476px] w-full overflow-hidden"
      >
        {slots.map((slot) => {
          const { proj, key, copy, projIndex } = slot;
          const vis = PROJECT_VISUALS[proj.id];
          const meta = metaMap[proj.id] ?? {
            accentClass: 'proj-accent-tyrion',
            shortTitle: proj.title,
            domainTag: proj.category,
            punchValue: proj.status,
            punchLine: proj.summary.slice(0, 120),
            waveHex: '#FF8AD2',
          };
          const isPrimary = copy === 0;
          const isLockedHere = isPaused && lockedProjIdx === projIndex;

          return (
            <article
              key={key}
              ref={(el) => {
                cardRefs.current[key] = el;
              }}
              data-conveyor-card="true"
              data-center="false"
              data-locked={isLockedHere ? 'true' : 'false'}
              aria-hidden={!isPrimary ? 'true' : undefined}
              tabIndex={isPrimary ? 0 : -1}
              onClick={(e) => handleCardClick(slot, meta.waveHex, e)}
              onKeyDown={(e) => {
                if (!isPrimary) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isLockedHere) {
                    onSelectProjectDirect(proj);
                  } else {
                    lockedTargetRef.current = projIndex;
                    setLockedProjIdx(projIndex);
                    setIsPaused(true);
                  }
                }
              }}
              className={`conveyor-card ${meta.accentClass} absolute top-0 left-0 flex h-full flex-col justify-between focus-visible:ring-2 focus-visible:ring-[var(--rose)] focus-visible:outline-none`}
            >
              {/* Background Hardware / Lab Photograph */}
              {vis && (
                <img
                  ref={(el) => {
                    photoRefs.current[key] = el;
                  }}
                  src={vis.src}
                  alt={isPrimary ? vis.alt : ''}
                  loading={isPrimary ? 'eager' : 'lazy'}
                  fetchPriority={isPrimary ? 'high' : 'auto'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="conveyor-card-photo"
                />
              )}

              {/* Base Dark Scrim for Spine Readability */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(5,8,16,0.80) 0%, rgba(5,8,16,0.52) 48%, rgba(5,8,16,0.95) 100%)',
                }}
              />

              {/* Rich Expanded Scrim (fades in smoothly as card enters dead center) */}
              <div
                ref={(el) => {
                  scrimRefs.current[key] = el;
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  opacity: 0,
                  background:
                    'linear-gradient(180deg, rgba(6,9,19,0.28) 0%, rgba(6,9,19,0.48) 38%, rgba(5,8,16,0.92) 70%, rgba(5,8,16,0.98) 100%)',
                }}
              />

              {/* Top Index Chrome */}
              <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
                <span
                  className="font-mono-num text-xs font-extrabold tracking-[0.18em] uppercase"
                  style={{ color: 'var(--gal-accent)' }}
                >
                  {proj.number}
                </span>

                <span
                  ref={(el) => {
                    barRefs.current[key] = el;
                  }}
                  aria-hidden="true"
                  className="h-1.5 rounded-full"
                  style={{ width: '10px', backgroundColor: 'var(--gal-accent)' }}
                />
              </div>

              {/* Collapsed Vertical Spine Title */}
              <div
                ref={(el) => {
                  spineRefs.current[key] = el;
                }}
                className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex flex-col items-center justify-end gap-3 px-2"
              >
                <h3 className="gallery-vertical-title font-display text-[1.15rem] font-semibold tracking-[-0.01em] whitespace-nowrap text-[#F8FAFC] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                  {meta.shortTitle}
                </h3>
                <span
                  className="font-mono-num max-w-full truncate text-[10px] font-bold tracking-[0.12em] uppercase"
                  style={{ color: 'var(--gal-accent)' }}
                >
                  {proj.category.split(' ')[0]}
                </span>
              </div>

              {/* Expanded Showcase Content (opens automatically at center) */}
              <div
                ref={(el) => {
                  expandedRefs.current[key] = el;
                }}
                className="relative z-10 mt-auto w-full p-6"
                style={{ opacity: 0, pointerEvents: 'none' }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/15 pb-3">
                  <span
                    className="font-mono-num text-xs font-extrabold tracking-[0.15em] uppercase"
                    style={{ color: 'var(--gal-accent)' }}
                  >
                    {proj.number} · {proj.category}
                  </span>
                  <span
                    className="font-mono-num text-xs font-extrabold tracking-[0.06em]"
                    style={{ color: 'var(--gal-accent)' }}
                  >
                    {meta.punchValue}
                  </span>
                </div>

                <h3 className="font-display mt-3 text-[1.52rem] leading-[1.18] font-semibold tracking-[-0.02em] text-[#FFFFFF]">
                  {proj.title}
                </h3>

                <p className="mt-2 max-w-[54ch] text-[14px] leading-relaxed text-[#E2E8F0]">
                  {meta.punchLine}
                </p>

                <div className="font-mono-num mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#CBD5E1]">
                  {proj.stack.slice(0, 4).map((tech, tIdx) => (
                    <React.Fragment key={tech}>
                      {tIdx > 0 && (
                        <span aria-hidden="true" className="text-white/40">
                          ·
                        </span>
                      )}
                      <span className="text-[#F8FAFC]">{tech}</span>
                    </React.Fragment>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    tabIndex={isPrimary ? 0 : -1}
                    onMouseMove={applyMagneticPull}
                    onMouseLeave={resetMagneticPull}
                    onClick={(e) => onOpenProject(proj, e)}
                    className="btn-magnetic-fill btn-magnetic-gallery-primary"
                  >
                    <span>Open Case Study</span>
                    <span aria-hidden="true" className="magnetic-arrow">
                      →
                    </span>
                  </button>

                  <a
                    href={proj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={isPrimary ? 0 : -1}
                    onClick={(e) => e.stopPropagation()}
                    onMouseMove={applyMagneticPull}
                    onMouseLeave={resetMagneticPull}
                    className="btn-magnetic-fill btn-magnetic-gallery-ghost"
                  >
                    <span>GitHub</span>
                    <span aria-hidden="true" className="magnetic-arrow">
                      ↗
                    </span>
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Minimal Centered External Controls Bar */}
      <div
        ref={ctrlRef}
        className="mt-4 flex flex-wrap items-center justify-center gap-3.5"
      >
        <button
          type="button"
          aria-pressed={isPaused}
          onClick={handleTogglePause}
          className="conveyor-ctrl-btn"
        >
          <span aria-hidden="true">{isPaused ? '▶' : '⏸'}</span>
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>

        <span className="font-mono-num text-[12px] font-semibold tracking-[0.03em] text-[var(--ink-muted)]">
          {isPaused
            ? `Paused${activeMeta ? ` on ${activeProj.number} ${activeMeta.shortTitle}` : ''} · Click outside or press Esc to resume`
            : 'Click any project to stop & open'}
        </span>
      </div>
    </div>
  );
};
