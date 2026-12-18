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

type PodShape = 'arch' | 'chamfer' | 'pebble' | 'leaf';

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

interface DragState {
  id: string;
  stageLeft: number;
  stageTop: number;
  grabOffsetX: number;
  grabOffsetY: number;
  startClientX: number;
  startClientY: number;
  lastClientX: number;
  lastClientY: number;
  lastTime: number;
  vx: number;
  vy: number;
  moved: boolean;
}

const GROUP_HEX: Record<ArchiveGroup['id'], string> = {
  backend: '#FF8AD2',
  ml: '#60A5FA',
  nlp: '#C084FC',
  data: '#34D399',
};

const SHAPE_CYCLE: PodShape[] = [
  'arch',
  'chamfer',
  'pebble',
  'leaf',
  'leaf',
  'arch',
  'chamfer',
  'pebble',
  'pebble',
  'leaf',
  'arch',
  'chamfer',
];

const MAX_CONSTELLATION_EDGES = 22;
const POD_WIDTH = 298;
const POD_HEIGHT = 178;
const STAGE_PAD = 24;
const HUD_BOTTOM_RESERVE = 78;
const NEIGHBOR_DIST = 435;

function cleanGroupName(label: string): string {
  return label
    .replace(' Projects', '')
    .replace(' & Exploratory Data Analysis', '');
}

function getPodShape(index: number): PodShape {
  return SHAPE_CYCLE[index % SHAPE_CYCLE.length];
}

function shapeClassName(shape: PodShape): string {
  if (shape === 'chamfer') return 'pod-chamfer-core';
  return `pod-shape-${shape}`;
}

export const AdditionalProjectsConstellation: React.FC<
  AdditionalProjectsConstellationProps
> = ({ projects }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const podAnchorRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lineRefs = useRef<Array<SVGLineElement | null>>([]);
  const bodiesRef = useRef<PodBody[]>([]);

  const frozenNumberRef = useRef<string | null>(null);
  const draggedNumberRef = useRef<string | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const suppressClickIdRef = useRef<string | null>(null);
  const suppressTimerRef = useRef<number | null>(null);
  const isPausedRef = useRef<boolean>(false);
  const kickLoopRef = useRef<(() => void) | null>(null);

  const [frozenNumber, setFrozenNumber] = useState<string | null>(null);
  const [draggedNumber, setDraggedNumber] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [inspectedNumber, setInspectedNumber] = useState<string | null>(null);

  const inspectedIndex = inspectedNumber
    ? projects.findIndex((p) => p.number === inspectedNumber)
    : -1;
  const inspectedProject =
    inspectedIndex >= 0 ? projects[inspectedIndex] : null;

  const setHoveredPod = (num: string | null) => {
    frozenNumberRef.current = num;
    setFrozenNumber(num);
    kickLoopRef.current?.();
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
        const prevIdx =
          (inspectedIndex - 1 + projects.length) % projects.length;
        setInspectedNumber(projects[prevIdx].number);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [inspectedProject, inspectedIndex, projects]);

  // Global Pointer Listeners for Smooth Drag-and-Toss Inertia
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      const stageEl = stageRef.current;
      if (!drag || !stageEl) return;

      const body = bodiesRef.current.find((b) => b.id === drag.id);
      if (!body) return;

      const stageW = Math.max(stageEl.clientWidth, 640);
      const stageH = Math.max(stageEl.clientHeight, 400);
      const minX = STAGE_PAD;
      const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - POD_WIDTH);
      const minY = STAGE_PAD;
      const maxY = Math.max(
        STAGE_PAD,
        stageH - STAGE_PAD - HUD_BOTTOM_RESERVE - POD_HEIGHT
      );

      const totalTravel = Math.hypot(
        e.clientX - drag.startClientX,
        e.clientY - drag.startClientY
      );
      if (totalTravel > 6) {
        drag.moved = true;
      }

      const liveRect = stageEl.getBoundingClientRect();
      const targetX = e.clientX - liveRect.left - drag.grabOffsetX;
      const targetY = e.clientY - liveRect.top - drag.grabOffsetY;

      body.x = Math.min(maxX, Math.max(minX, targetX));
      body.y = Math.min(maxY, Math.max(minY, targetY));

      const now = performance.now();
      const dtMs = Math.max(8, now - drag.lastTime);
      const frameScale = 16.6667 / dtMs;
      const instVx = (e.clientX - drag.lastClientX) * frameScale;
      const instVy = (e.clientY - drag.lastClientY) * frameScale;

      drag.vx = drag.vx * 0.45 + Math.max(-10, Math.min(10, instVx)) * 0.55;
      drag.vy = drag.vy * 0.45 + Math.max(-10, Math.min(10, instVy)) * 0.55;
      drag.lastClientX = e.clientX;
      drag.lastClientY = e.clientY;
      drag.lastTime = now;

      const node = podAnchorRefs.current[body.id];
      if (node) {
        node.style.transform = `translate3d(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px, 0)`;
      }
      kickLoopRef.current?.();
    };

    const handlePointerUp = () => {
      const drag = dragStateRef.current;
      if (!drag) return;

      const body = bodiesRef.current.find((b) => b.id === drag.id);
      if (body) {
        if (drag.moved) {
          body.vx = Math.max(-8.5, Math.min(8.5, drag.vx * 0.72));
          body.vy = Math.max(-8.5, Math.min(8.5, drag.vy * 0.72));
        } else {
          body.vx *= 0.2;
          body.vy *= 0.2;
        }
      }

      if (drag.moved) {
        suppressClickIdRef.current = drag.id;
        if (suppressTimerRef.current) window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = window.setTimeout(() => {
          if (suppressClickIdRef.current === drag.id) {
            suppressClickIdRef.current = null;
          }
        }, 120);
      }

      dragStateRef.current = null;
      draggedNumberRef.current = null;
      setDraggedNumber(null);
      kickLoopRef.current?.();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      if (suppressTimerRef.current) window.clearTimeout(suppressTimerRef.current);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  // 60fps Soft-Collision, Drag Momentum & Neighbor Focus Loop (Zero React re-renders per frame)
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || projects.length === 0) return;

    let stageW = Math.max(stageEl.clientWidth, 640);
    let stageH = Math.max(stageEl.clientHeight, 430);

    const seedBodies = (w: number, h: number) => {
      const innerW = Math.max(POD_WIDTH, w - STAGE_PAD * 2 - POD_WIDTH);
      const innerH = Math.max(
        POD_HEIGHT,
        h - STAGE_PAD * 2 - HUD_BOTTOM_RESERVE - POD_HEIGHT
      );
      const count = projects.length;
      const cols = Math.min(
        count,
        Math.max(2, Math.floor((w - STAGE_PAD) / (POD_WIDTH + 18)))
      );
      const rows = Math.max(1, Math.ceil(count / cols));

      bodiesRef.current = projects.map((proj, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cellW = cols > 1 ? innerW / (cols - 1) : innerW / 2;
        const cellH = rows > 1 ? innerH / (rows - 1) : innerH / 2;

        // Deterministic organic stagger so AIRA (06) leads top-left without overlap
        const seedA = ((idx * 41) % 23) - 11;
        const seedB = ((idx * 59) % 19) - 9;
        const x =
          cols === 1
            ? STAGE_PAD + innerW * 0.5
            : Math.min(
                STAGE_PAD + innerW,
                Math.max(STAGE_PAD, STAGE_PAD + col * cellW + seedA)
              );
        const y =
          rows === 1
            ? STAGE_PAD + innerH * 0.5
            : Math.min(
                STAGE_PAD + innerH,
                Math.max(STAGE_PAD, STAGE_PAD + row * cellH + seedB)
              );

        const angle = (idx * 2.39996) % (Math.PI * 2);
        const baseSpeed = 0.25 + (idx % 4) * 0.05;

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

    // Paint initial positions & reset focus state synchronously
    for (const body of bodiesRef.current) {
      const node = podAnchorRefs.current[body.id];
      if (node) {
        node.style.transform = `translate3d(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px, 0)`;
        node.setAttribute('data-focus-state', 'idle');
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
            stageH = Math.max(rect.height, 400);
            const scaleX = prevW > 0 ? stageW / prevW : 1;
            const scaleY = prevH > 0 ? stageH / prevH : 1;
            const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - POD_WIDTH);
            const maxY = Math.max(
              STAGE_PAD,
              stageH - STAGE_PAD - HUD_BOTTOM_RESERVE - POD_HEIGHT
            );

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

    const kickLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
      }
    };
    kickLoopRef.current = kickLoop;

    const step = (now: number) => {
      rafId = 0;
      const dt = Math.min(2.2, Math.max(0.4, (now - lastTime) / 16.6667));
      lastTime = now;

      const bodies = bodiesRef.current;
      const draggedId = draggedNumberRef.current;
      const frozenId = frozenNumberRef.current;
      const pausedAll = isPausedRef.current;
      const fxEnabled =
        !reducedMotionQuery?.matches &&
        document.documentElement.classList.contains('motion-on');

      const minX = STAGE_PAD;
      const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - POD_WIDTH);
      const minY = STAGE_PAD;
      const maxY = Math.max(
        STAGE_PAD,
        stageH - STAGE_PAD - HUD_BOTTOM_RESERVE - POD_HEIGHT
      );

      if (fxEnabled && !pausedAll) {
        // Pairwise soft repulsion prevents overlapping boxes across enlarged 298px pods
        const minSepX = POD_WIDTH + 18;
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
              const push = 0.022 * dt;
              const aPinned = a.id === frozenId || a.id === draggedId;
              const bPinned = b.id === frozenId || b.id === draggedId;

              if (overlapX < overlapY) {
                const dir = dx >= 0 ? 1 : -1;
                if (!aPinned) a.vx += dir * push * (bPinned ? 2.1 : 1);
                if (!bPinned) b.vx -= dir * push * (aPinned ? 2.1 : 1);
              } else {
                const dir = dy >= 0 ? 1 : -1;
                if (!aPinned) a.vy += dir * push * (bPinned ? 2.1 : 1);
                if (!bPinned) b.vy -= dir * push * (aPinned ? 2.1 : 1);
              }
            }
          }
        }

        // Integrate velocities, smooth toss inertia deceleration & wall rebound
        for (const b of bodies) {
          if (b.id === draggedId) {
            continue;
          } else if (b.id === frozenId) {
            b.vx *= 0.62;
            b.vy *= 0.62;
            if (Math.abs(b.vx) < 0.02) b.vx = 0;
            if (Math.abs(b.vy) < 0.02) b.vy = 0;
          } else {
            const speed = Math.hypot(b.vx, b.vy);
            if (speed > 0.62) {
              // Smooth silky deceleration after Scatter burst or pointer toss
              b.vx *= Math.pow(0.955, dt);
              b.vy *= Math.pow(0.955, dt);
            } else {
              b.vx += Math.cos(now * b.freq + b.phase) * 0.0046 * dt;
              b.vy += Math.sin(now * b.freq * 1.19 + b.phase) * 0.0046 * dt;

              const postSpeed = Math.hypot(b.vx, b.vy);
              if (postSpeed > 0.54) {
                b.vx = (b.vx / postSpeed) * 0.54;
                b.vy = (b.vy / postSpeed) * 0.54;
              } else if (postSpeed < 0.16) {
                const angle = postSpeed > 0.01 ? Math.atan2(b.vy, b.vx) : b.phase;
                const nudge = Math.min(0.02 * dt, 0.22 - postSpeed);
                b.vx += Math.cos(angle) * nudge;
                b.vy += Math.sin(angle) * nudge;
              }
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            if (b.x <= minX) {
              b.x = minX;
              b.vx = Math.abs(b.vx) * 0.88 + 0.08;
            } else if (b.x >= maxX) {
              b.x = maxX;
              b.vx = -(Math.abs(b.vx) * 0.88 + 0.08);
            }

            if (b.y <= minY) {
              b.y = minY;
              b.vy = Math.abs(b.vy) * 0.88 + 0.08;
            } else if (b.y >= maxY) {
              b.y = maxY;
              b.vy = -(Math.abs(b.vy) * 0.88 + 0.08);
            }
          }

          const node = podAnchorRefs.current[b.id];
          if (node) {
            node.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
          }
        }
      }

      // Compute Neighbor Constellation Focus Graph + SVG Lines Directly
      const activeFocusId = draggedId ?? frozenId;
      const connectedIds = new Set<string>();
      if (activeFocusId) {
        connectedIds.add(activeFocusId);
      }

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
          if (dist < NEIGHBOR_DIST) {
            const highlight =
              Boolean(activeFocusId) &&
              (a.id === activeFocusId || b.id === activeFocusId);

            if (highlight) {
              connectedIds.add(a.id);
              connectedIds.add(b.id);
            }

            candidateEdges.push({
              x1: ax,
              y1: ay,
              x2: bx,
              y2: by,
              dist,
              highlight,
              color:
                a.id === activeFocusId
                  ? a.accentHex
                  : b.id === activeFocusId
                    ? b.accentHex
                    : '#A78BFA',
            });
          }
        }
      }

      // Apply zero-render Neighbor Constellation Focus Dimming per pod
      for (const b of bodies) {
        const node = podAnchorRefs.current[b.id];
        if (!node) continue;
        if (!activeFocusId) {
          node.setAttribute('data-focus-state', 'idle');
        } else if (b.id === activeFocusId) {
          node.setAttribute('data-focus-state', 'focused');
        } else if (connectedIds.has(b.id)) {
          node.setAttribute('data-focus-state', 'neighbor');
        } else {
          node.setAttribute('data-focus-state', 'dimmed');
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
          const strength = Math.max(0, 1 - edge.dist / NEIGHBOR_DIST);
          const dimmedOpacity = activeFocusId
            ? 0.08 * strength
            : 0.28 * strength;
          lineEl.setAttribute('x1', edge.x1.toFixed(1));
          lineEl.setAttribute('y1', edge.y1.toFixed(1));
          lineEl.setAttribute('x2', edge.x2.toFixed(1));
          lineEl.setAttribute('y2', edge.y2.toFixed(1));
          lineEl.setAttribute('stroke', edge.color);
          lineEl.setAttribute(
            'stroke-opacity',
            (edge.highlight ? 0.68 * strength + 0.24 : dimmedOpacity).toFixed(3)
          );
          lineEl.setAttribute('stroke-width', edge.highlight ? '2.2' : '1.1');
        } else {
          lineEl.setAttribute('stroke-opacity', '0');
        }
      }

      if (fxEnabled && !pausedAll && !document.hidden) {
        rafId = requestAnimationFrame(step);
      }
    };

    const onVisibilityOrMotionChange = () => kickLoop();
    const classObs =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(onVisibilityOrMotionChange)
        : null;
    classObs?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    document.addEventListener('visibilitychange', onVisibilityOrMotionChange);

    rafId = requestAnimationFrame(step);

    return () => {
      kickLoopRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObs) resizeObs.disconnect();
      classObs?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityOrMotionChange);
    };
  }, [projects]);

  const stageHeightClass =
    projects.length <= 4
      ? 'h-[430px] lg:h-[460px]'
      : projects.length <= 8
        ? 'h-[580px] lg:h-[620px]'
        : 'h-[760px] lg:h-[820px]';

  const startPodDrag = (
    projNumber: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.button !== 0) return;
    const stageEl = stageRef.current;
    const body = bodiesRef.current.find((b) => b.id === projNumber);
    if (!stageEl || !body) return;

    const rect = stageEl.getBoundingClientRect();
    dragStateRef.current = {
      id: projNumber,
      stageLeft: rect.left,
      stageTop: rect.top,
      grabOffsetX: e.clientX - rect.left - body.x,
      grabOffsetY: e.clientY - rect.top - body.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      lastTime: performance.now(),
      vx: 0,
      vy: 0,
      moved: false,
    };
    draggedNumberRef.current = projNumber;
    setDraggedNumber(projNumber);
    kickLoopRef.current?.();
  };

  const handleTogglePause = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    const next = !isPaused;
    isPausedRef.current = next;
    setIsPaused(next);
    kickLoopRef.current?.();
  };

  const handleScatterPods = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'page', '#60A5FA');
    if (isPausedRef.current) {
      isPausedRef.current = false;
      setIsPaused(false);
    }
    const stageEl = stageRef.current;
    const cx = (stageEl?.clientWidth ?? 1100) * 0.5;
    const cy = (stageEl?.clientHeight ?? 760) * 0.48;

    bodiesRef.current.forEach((b, idx) => {
      const dx = b.x + POD_WIDTH * 0.5 - cx;
      const dy = b.y + POD_HEIGHT * 0.5 - cy;
      const radialAngle = Math.atan2(dy, dx) + ((idx % 3) - 1) * 0.55;
      const burstSpeed = 3.2 + (idx % 4) * 0.55;
      b.vx = Math.cos(radialAngle) * burstSpeed;
      b.vy = Math.sin(radialAngle) * burstSpeed;
    });
    kickLoopRef.current?.();
  };

  const openPodModal = (
    proj: AdditionalProjectItem,
    e: React.MouseEvent<HTMLElement>
  ) => {
    if (suppressClickIdRef.current === proj.number) {
      suppressClickIdRef.current = null;
      return;
    }
    triggerNeuronWaveFromEvent(e, 'page', GROUP_HEX[proj.groupId] ?? '#FF8AD2');
    setInspectedNumber(proj.number);
  };

  const renderPodCardBody = (
    proj: AdditionalProjectItem,
    isFocused: boolean
  ) => (
    <>
      <div className="flex items-center justify-between gap-2">
        <span
          className="font-mono-num text-[13px] font-extrabold tracking-[0.11em]"
          style={{ color: 'var(--pod-accent)' }}
        >
          {proj.number} · {cleanGroupName(proj.groupLabel)}
        </span>
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-300 ${
            isFocused ? 'scale-125' : 'scale-100 opacity-85'
          }`}
          style={{ backgroundColor: 'var(--pod-accent)' }}
        />
      </div>

      <h3
        className="font-display mt-2 text-[1.18rem] leading-[1.24] font-semibold tracking-[-0.018em]"
        style={{ color: 'var(--pod-ink)' }}
      >
        {proj.title}
      </h3>

      <div
        className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5"
        style={{ borderColor: 'var(--pod-rule)' }}
      >
        <span
          className="font-mono-num truncate text-[13px] font-semibold"
          style={{ color: 'var(--pod-muted)' }}
        >
          {proj.stack.slice(0, 2).join(' · ')}
        </span>
        <span
          aria-hidden="true"
          className="constellation-pod-cue font-mono-num shrink-0 text-[13px] font-extrabold"
          style={{ color: 'var(--pod-accent)' }}
        >
          {isFocused ? 'Inspect →' : '↗'}
        </span>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop & Tablet Shifting Aurora Constellation Playground */}
      <div
        ref={stageRef}
        className={`constellation-stage relative mt-6 hidden w-full md:block ${stageHeightClass}`}
      >
        {/* Slow-Drifting Translucent Aurora Clouds */}
        <div aria-hidden="true" className="constellation-aurora-blob-a" />
        <div aria-hidden="true" className="constellation-aurora-blob-b" />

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

        {/* Continuously Floating, Draggable Sculpted Frosted Ivory Pods */}
        {projects.map((proj, idx) => {
          const isFocused =
            frozenNumber === proj.number || draggedNumber === proj.number;
          const isDragging = draggedNumber === proj.number;
          const shape = getPodShape(idx);

          const buttonEl = (
            <button
              type="button"
              onFocus={() => setHoveredPod(proj.number)}
              onBlur={() => setHoveredPod(null)}
              onClick={(e) => openPodModal(proj, e)}
              aria-label={`${proj.number} ${proj.title} — drag to toss, hover pauses float, click opens details`}
              className={`constellation-pod-card ${shapeClassName(shape)} focus-visible:ring-2 focus-visible:ring-[var(--rose)] focus-visible:outline-none`}
            >
              {renderPodCardBody(proj, isFocused)}
            </button>
          );

          return (
            <div
              key={proj.number}
              ref={(el) => {
                podAnchorRefs.current[proj.number] = el;
              }}
              data-focus-state="idle"
              data-dragging={isDragging ? 'true' : 'false'}
              className={`constellation-pod-anchor pod-tone-${proj.groupId}`}
              onPointerDown={(e) => startPodDrag(proj.number, e)}
              onMouseEnter={() => setHoveredPod(proj.number)}
              onMouseLeave={() => setHoveredPod(null)}
            >
              {shape === 'chamfer' ? (
                <div className="pod-chamfer-shell">{buttonEl}</div>
              ) : (
                buttonEl
              )}
            </div>
          );
        })}

        {/* Floating Bottom Scatter & Drift-Pause HUD Dock */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div className="constellation-hud-dock pointer-events-auto">
            <button
              type="button"
              aria-pressed={isPaused}
              onClick={handleTogglePause}
              className="constellation-hud-btn"
            >
              <span aria-hidden="true">{isPaused ? '▶' : '⏸'}</span>
              <span>{isPaused ? 'Resume Drift' : 'Pause Drift'}</span>
            </button>

            <button
              type="button"
              onClick={handleScatterPods}
              className="constellation-hud-btn"
            >
              <span aria-hidden="true">✦</span>
              <span>Scatter Pods</span>
            </button>

            <span className="hidden px-2 font-ui text-[13px] font-medium text-slate-200 lg:inline">
              Drag to toss · Hover to focus · Click for full dossier
            </span>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Playful Levitating Sculpted Frosted Ivory Cluster (< md screens) */}
      <div className="constellation-stage mt-6 p-4 sm:p-5 md:hidden">
        <div aria-hidden="true" className="constellation-aurora-blob-a" />
        <div aria-hidden="true" className="constellation-aurora-blob-b" />

        <div className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {projects.map((proj, idx) => {
            const shape = getPodShape(idx);
            const mobileBtn = (
              <button
                type="button"
                onClick={(e) => openPodModal(proj, e)}
                style={
                  shape === 'chamfer'
                    ? undefined
                    : ({
                        '--float-delay': `${(idx % 5) * 0.45}s`,
                      } as React.CSSProperties)
                }
                className={`constellation-pod-card ${shapeClassName(shape)} ${
                  shape === 'chamfer' ? '' : 'constellation-mobile-pod'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-[13px] font-extrabold tracking-[0.11em]"
                    style={{ color: 'var(--pod-accent)' }}
                  >
                    {proj.number} · {cleanGroupName(proj.groupLabel)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-mono-num text-[13px] font-extrabold"
                    style={{ color: 'var(--pod-accent)' }}
                  >
                    Inspect →
                  </span>
                </div>

                <h3
                  className="font-display mt-2 text-[1.2rem] leading-snug font-semibold"
                  style={{ color: 'var(--pod-ink)' }}
                >
                  {proj.title}
                </h3>

                <p
                  className="mt-1.5 text-sm leading-relaxed"
                  style={{ color: 'var(--pod-muted)' }}
                >
                  {proj.summary}
                </p>

                <p
                  className="font-mono-num mt-3 border-t pt-2.5 text-[13px] font-semibold"
                  style={{
                    color: 'var(--pod-muted)',
                    borderColor: 'var(--pod-rule)',
                  }}
                >
                  {proj.stack.slice(0, 3).join(' · ')}
                </p>
              </button>
            );

            return shape === 'chamfer' ? (
              <div
                key={proj.number}
                style={
                  {
                    '--float-delay': `${(idx % 5) * 0.45}s`,
                  } as React.CSSProperties
                }
                className={`constellation-mobile-pod pod-chamfer-shell pod-tone-${proj.groupId}`}
              >
                {mobileBtn}
              </div>
            ) : (
              <div key={proj.number} className={`pod-tone-${proj.groupId}`}>
                {mobileBtn}
              </div>
            );
          })}
        </div>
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
