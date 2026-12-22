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
  w: number;
  h: number;
  vx: number;
  vy: number;
  phase: number;
  freq: number;
  accentHex: string;
}

interface PointerSample {
  x: number;
  y: number;
  t: number;
}

interface DragState {
  id: string;
  grabOffsetX: number;
  grabOffsetY: number;
  startClientX: number;
  startClientY: number;
  samples: PointerSample[];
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
const DEFAULT_POD_WIDTH = 298;
const DEFAULT_POD_HEIGHT = 178;
const STAGE_PAD = 14;
const COLLISION_GAP = 10;
const WALL_RESTITUTION = 0.92;
const POD_RESTITUTION = 0.90;
const MAX_TOSS_SPEED = 11.5;
const BURST_DAMP_RATE = 0.042; // smooth decay for fast scatter/toss impulses back to cruise
const CRUISE_MIN_SPEED = 0.28;
const CRUISE_MAX_SPEED = 0.72;
const NEIGHBOR_DIST = 435;

function recordPodSample(
  samples: PointerSample[],
  x: number,
  y: number,
  now: number
): void {
  samples.push({ x, y, t: now });
  while (samples.length > 1 && now - samples[0].t > 85) {
    samples.shift();
  }
}

function computePodReleaseVelocity(
  samples: PointerSample[],
  now: number
): { vx: number; vy: number } {
  while (samples.length > 1 && now - samples[0].t > 95) {
    samples.shift();
  }
  if (samples.length < 2) return { vx: 0, vy: 0 };
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (now - last.t > 70) return { vx: 0, vy: 0 };
  const dtFrames = (last.t - first.t) / 16.6667;
  if (dtFrames < 0.45) return { vx: 0, vy: 0 };
  const rawVx = ((last.x - first.x) / dtFrames) * 0.78;
  const rawVy = ((last.y - first.y) / dtFrames) * 0.78;
  const mag = Math.hypot(rawVx, rawVy);
  if (mag <= MAX_TOSS_SPEED) return { vx: rawVx, vy: rawVy };
  const scale = MAX_TOSS_SPEED / mag;
  return { vx: rawVx * scale, vy: rawVy * scale };
}

function resolvePodCollision(
  a: PodBody,
  b: PodBody,
  aPinned: boolean,
  bPinned: boolean,
  applyImpulse: boolean
): void {
  if (aPinned && bPinned) return;

  const aCx = a.x + a.w * 0.5;
  const aCy = a.y + a.h * 0.5;
  const bCx = b.x + b.w * 0.5;
  const bCy = b.y + b.h * 0.5;

  const dx = aCx - bCx;
  const dy = aCy - bCy;
  const halfSumW = (a.w + b.w) * 0.5 + COLLISION_GAP;
  const halfSumH = (a.h + b.h) * 0.5 + COLLISION_GAP;

  const overlapX = halfSumW - Math.abs(dx);
  const overlapY = halfSumH - Math.abs(dy);
  if (overlapX <= 0 || overlapY <= 0) return;

  // Determine collision normal along shallowest penetration axis (with subtle corner softening)
  let nx = 0;
  let ny = 0;
  let penetration = 0;

  const cornerZone = Math.min(overlapX, overlapY) > 0 && Math.abs(overlapX - overlapY) < 12;
  if (cornerZone) {
    const dist = Math.hypot(dx, dy) || 1;
    nx = dx / dist;
    ny = dy / dist;
    penetration = Math.min(overlapX, overlapY);
  } else if (overlapX < overlapY) {
    nx = dx >= 0 ? 1 : -1;
    penetration = overlapX;
  } else {
    ny = dy >= 0 ? 1 : -1;
    penetration = overlapY;
  }

  // Positional separation (MTV) so pods never overlap or sink into one another
  if (aPinned) {
    b.x -= nx * penetration;
    b.y -= ny * penetration;
  } else if (bPinned) {
    a.x += nx * penetration;
    a.y += ny * penetration;
  } else {
    const half = penetration * 0.5;
    a.x += nx * half;
    a.y += ny * half;
    b.x -= nx * half;
    b.y -= ny * half;
  }

  if (!applyImpulse) return;

  // Relative velocity along normal from b to a
  const rvx = (aPinned ? 0 : a.vx) - (bPinned ? 0 : b.vx);
  const rvy = (aPinned ? 0 : a.vy) - (bPinned ? 0 : b.vy);
  const velAlongNormal = rvx * nx + rvy * ny;

  // Only bounce if pods are moving toward each other
  if (velAlongNormal >= 0) return;

  if (aPinned) {
    // Moving b bounces crisply off stationary/dragged a (infinite mass)
    const impulse = -(1 + POD_RESTITUTION) * velAlongNormal;
    b.vx -= impulse * nx;
    b.vy -= impulse * ny;
  } else if (bPinned) {
    // Moving a bounces crisply off stationary/dragged b (infinite mass)
    const impulse = -(1 + POD_RESTITUTION) * velAlongNormal;
    a.vx += impulse * nx;
    a.vy += impulse * ny;
  } else {
    // Equal-mass elastic momentum exchange
    const impulse = (-(1 + POD_RESTITUTION) * velAlongNormal) * 0.5;
    a.vx += impulse * nx;
    a.vy += impulse * ny;
    b.vx -= impulse * nx;
    b.vy -= impulse * ny;
  }
}

function clampPodToStage(b: PodBody, stageW: number, stageH: number): void {
  const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - b.w);
  const maxY = Math.max(STAGE_PAD, stageH - STAGE_PAD - b.h);
  if (b.x < STAGE_PAD) b.x = STAGE_PAD;
  else if (b.x > maxX) b.x = maxX;
  if (b.y < STAGE_PAD) b.y = STAGE_PAD;
  else if (b.y > maxY) b.y = maxY;
}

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
  const [mobileView, setMobileView] = useState<'deck' | 'grid'>('deck');
  const modalSwipeYRef = useRef<number | null>(null);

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

      const stageW = Math.max(stageEl.clientWidth, 480);
      const stageH = Math.max(stageEl.clientHeight, 400);
      const minX = STAGE_PAD;
      const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - body.w);
      const minY = STAGE_PAD;
      const maxY = Math.max(STAGE_PAD, stageH - STAGE_PAD - body.h);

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

      recordPodSample(drag.samples, e.clientX, e.clientY, performance.now());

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
          const { vx, vy } = computePodReleaseVelocity(drag.samples, performance.now());
          body.vx = vx;
          body.vy = vy;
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

    const measurePodSizes = () => {
      for (const b of bodiesRef.current) {
        const node = podAnchorRefs.current[b.id];
        if (!node) continue;
        const w = node.offsetWidth;
        const h = node.offsetHeight;
        if (w > 40) b.w = w;
        if (h > 40) b.h = h;
      }
    };

    const seedBodies = (w: number, h: number) => {
      const count = projects.length;
      const cols = Math.min(
        count,
        Math.max(2, Math.floor((w - STAGE_PAD * 2) / (DEFAULT_POD_WIDTH + 14)))
      );
      const rows = Math.max(1, Math.ceil(count / cols));

      bodiesRef.current = projects.map((proj, idx) => {
        const node = podAnchorRefs.current[proj.number];
        const pw = node && node.offsetWidth > 40 ? node.offsetWidth : DEFAULT_POD_WIDTH;
        const ph = node && node.offsetHeight > 40 ? node.offsetHeight : DEFAULT_POD_HEIGHT;

        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const availW = Math.max(pw, w - STAGE_PAD * 2 - pw);
        const availH = Math.max(ph, h - STAGE_PAD * 2 - ph);
        const cellW = cols > 1 ? availW / (cols - 1) : availW * 0.5;
        const cellH = rows > 1 ? availH / (rows - 1) : availH * 0.5;

        const seedA = ((idx * 41) % 19) - 9;
        const seedB = ((idx * 59) % 17) - 8;
        const x =
          cols === 1
            ? STAGE_PAD + availW * 0.5
            : Math.min(STAGE_PAD + availW, Math.max(STAGE_PAD, STAGE_PAD + col * cellW + seedA));
        const y =
          rows === 1
            ? STAGE_PAD + availH * 0.5
            : Math.min(STAGE_PAD + availH, Math.max(STAGE_PAD, STAGE_PAD + row * cellH + seedB));

        const angle = (idx * 2.39996 + 0.45) % (Math.PI * 2);
        const baseSpeed = 0.42 + (idx % 4) * 0.065;

        return {
          id: proj.number,
          x,
          y,
          w: pw,
          h: ph,
          vx: Math.cos(angle) * baseSpeed,
          vy: Math.sin(angle) * baseSpeed,
          phase: idx * 1.15,
          freq: 0.0011 + (idx % 3) * 0.00022,
          accentHex: GROUP_HEX[proj.groupId] ?? '#FF8AD2',
        };
      });

      // Multi-pass initial separation so pods start cleanly spaced edge-to-edge
      const bodies = bodiesRef.current;
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            resolvePodCollision(bodies[i], bodies[j], false, false, false);
          }
          clampPodToStage(bodies[i], w, h);
        }
      }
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

    let resizeRaf = 0;
    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect) return;
            const nextW = Math.max(rect.width, 480);
            const nextH = Math.max(rect.height, 400);
            if (resizeRaf) cancelAnimationFrame(resizeRaf);
            resizeRaf = requestAnimationFrame(() => {
              resizeRaf = 0;
              const prevW = stageW;
              const prevH = stageH;
              stageW = nextW;
              stageH = nextH;
              const scaleX = prevW > 0 ? stageW / prevW : 1;
              const scaleY = prevH > 0 ? stageH / prevH : 1;

              measurePodSizes();
              for (const b of bodiesRef.current) {
                b.x *= scaleX;
                b.y *= scaleY;
                clampPodToStage(b, stageW, stageH);
              }
            });
          })
        : null;

    if (resizeObs) resizeObs.observe(stageEl);

    // Re-measure heights once web fonts finish loading so bottom bounds stay pixel-exact
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        measurePodSizes();
        for (const b of bodiesRef.current) {
          clampPodToStage(b, stageW, stageH);
        }
      }).catch(() => {
        // Ignore font promise errors
      });
    }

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

      if (fxEnabled && !pausedAll) {
        // Sub-step physics when velocity is high to guarantee zero tunneling through pods or walls
        let maxSpeed = 0;
        for (const b of bodies) {
          const sp = Math.hypot(b.vx, b.vy);
          if (sp > maxSpeed) maxSpeed = sp;
        }
        const subSteps = maxSpeed * dt > 12 ? 3 : maxSpeed * dt > 6 ? 2 : 1;
        const subDt = dt / subSteps;

        // First decelerate hovered pod cleanly to zero & apply ambient float/damping
        for (const b of bodies) {
          if (b.id === draggedId) {
            continue;
          }
          if (b.id === frozenId) {
            const freezeDamp = Math.exp(-0.28 * dt);
            b.vx *= freezeDamp;
            b.vy *= freezeDamp;
            if (Math.abs(b.vx) < 0.015) b.vx = 0;
            if (Math.abs(b.vy) < 0.015) b.vy = 0;
            continue;
          }

          const speed = Math.hypot(b.vx, b.vy);
          if (speed > CRUISE_MAX_SPEED) {
            // Smooth frame-rate-independent exponential damping from toss/scatter back to float
            const damp = Math.exp(-BURST_DAMP_RATE * dt);
            b.vx *= damp;
            b.vy *= damp;
          } else {
            // Gentle organic float current keeps pods drifting naturally across the whole stage
            b.vx += Math.cos(now * b.freq + b.phase) * 0.0042 * dt;
            b.vy += Math.sin(now * b.freq * 1.17 + b.phase) * 0.0042 * dt;

            const postSpeed = Math.hypot(b.vx, b.vy);
            if (postSpeed > CRUISE_MAX_SPEED) {
              const s = CRUISE_MAX_SPEED / postSpeed;
              b.vx *= s;
              b.vy *= s;
            } else if (postSpeed < CRUISE_MIN_SPEED) {
              const angle = postSpeed > 0.02 ? Math.atan2(b.vy, b.vx) : b.phase;
              const target = Math.min(CRUISE_MIN_SPEED, postSpeed + 0.018 * dt);
              b.vx = Math.cos(angle) * target;
              b.vy = Math.sin(angle) * target;
            }
          }
        }

        // Sub-stepped integration + crisp elastic wall rebound + MTV pair collisions
        for (let s = 0; s < subSteps; s++) {
          for (const b of bodies) {
            if (b.id === draggedId || b.id === frozenId) continue;

            b.x += b.vx * subDt;
            b.y += b.vy * subDt;

            const maxX = Math.max(STAGE_PAD, stageW - STAGE_PAD - b.w);
            const maxY = Math.max(STAGE_PAD, stageH - STAGE_PAD - b.h);

            if (b.x <= STAGE_PAD) {
              b.x = STAGE_PAD;
              if (b.vx < 0) b.vx = Math.abs(b.vx) * WALL_RESTITUTION;
              if (Math.abs(b.vx) < 0.14) b.vx = 0.2;
            } else if (b.x >= maxX) {
              b.x = maxX;
              if (b.vx > 0) b.vx = -Math.abs(b.vx) * WALL_RESTITUTION;
              if (Math.abs(b.vx) < 0.14) b.vx = -0.2;
            }

            if (b.y <= STAGE_PAD) {
              b.y = STAGE_PAD;
              if (b.vy < 0) b.vy = Math.abs(b.vy) * WALL_RESTITUTION;
              if (Math.abs(b.vy) < 0.14) b.vy = 0.2;
            } else if (b.y >= maxY) {
              b.y = maxY;
              if (b.vy > 0) b.vy = -Math.abs(b.vy) * WALL_RESTITUTION;
              if (Math.abs(b.vy) < 0.14) b.vy = -0.2;
            }
          }

          // Pass 1: Elastic impulse exchange + positional separation
          // Pass 2: Extra separation-only pass to prevent multi-pod sandwich overlap
          for (let pass = 0; pass < 2; pass++) {
            const applyImpulse = pass === 0;
            for (let i = 0; i < bodies.length; i++) {
              for (let j = i + 1; j < bodies.length; j++) {
                const a = bodies[i];
                const b = bodies[j];
                const aPinned = a.id === frozenId || a.id === draggedId;
                const bPinned = b.id === frozenId || b.id === draggedId;
                resolvePodCollision(a, b, aPinned, bPinned, applyImpulse);
              }
            }
            for (const b of bodies) {
              if (b.id !== draggedId && b.id !== frozenId) {
                clampPodToStage(b, stageW, stageH);
              }
            }
          }
        }

        // Paint live positions directly to GPU compositor transforms
        for (const b of bodies) {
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
          const ax = a.x + a.w * 0.5;
          const ay = a.y + a.h * 0.5;
          const bx = b.x + b.w * 0.5;
          const by = b.y + b.h * 0.5;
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

      if (fxEnabled && !pausedAll && !document.hidden && isStageVisible) {
        rafId = requestAnimationFrame(step);
      }
    };

    let isStageVisible = true;
    const onVisibilityOrMotionChange = () => kickLoop();
    const classObs =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(onVisibilityOrMotionChange)
        : null;
    classObs?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    const visObs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              isStageVisible = Boolean(entry?.isIntersecting);
              if (isStageVisible) kickLoop();
              else if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { threshold: 0.01, rootMargin: '120px' }
          )
        : null;
    visObs?.observe(stageEl);
    document.addEventListener('visibilitychange', onVisibilityOrMotionChange);

    rafId = requestAnimationFrame(step);

    return () => {
      kickLoopRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      visObs?.disconnect();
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
    const now = performance.now();
    dragStateRef.current = {
      id: projNumber,
      grabOffsetX: e.clientX - rect.left - body.x,
      grabOffsetY: e.clientY - rect.top - body.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      samples: [{ x: e.clientX, y: e.clientY, t: now }],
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
    const cy = (stageEl?.clientHeight ?? 760) * 0.5;

    bodiesRef.current.forEach((b, idx) => {
      const dx = b.x + b.w * 0.5 - cx;
      const dy = b.y + b.h * 0.5 - cy;
      const baseAngle = Math.hypot(dx, dy) > 8 ? Math.atan2(dy, dx) : (idx * 2.39996);
      const scatterAngle = baseAngle + ((idx % 3) - 1) * 0.42;
      const burstSpeed = 4.6 + (idx % 4) * 0.7;
      b.vx = Math.cos(scatterAngle) * burstSpeed;
      b.vy = Math.sin(scatterAngle) * burstSpeed;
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

      </div>

      {/* Centered External Control Bar Directly Below the Aurora Box (Light/Dark Adaptive) */}
      <div className="mt-4 hidden justify-center px-2 md:flex">
        <div className="constellation-hud-dock">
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

          <span aria-hidden="true" className="constellation-hud-divider hidden lg:inline-block" />

          <span className="constellation-hud-hint hidden lg:inline">
            Drag to toss · Hover to focus · Click for full dossier
          </span>
        </div>
      </div>

      {/* Mobile & Tablet Playful Levitating Sculpted Frosted Ivory Cluster (< md screens) */}
      <div className="constellation-stage mt-6 p-4 sm:p-5 md:hidden">
        <div aria-hidden="true" className="constellation-aurora-blob-a" />
        <div aria-hidden="true" className="constellation-aurora-blob-b" />

        <div className="relative z-10 mb-3 flex items-center justify-between gap-2">
          <span className="font-mono-num text-[11px] font-extrabold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
            {projects.length} {projects.length === 1 ? 'Project' : 'Projects'} · Tap to inspect
          </span>
          {projects.length > 1 && (
            <div className="inline-flex rounded-lg border border-[var(--line-strong)]/25 bg-[var(--surface-elevated)]/85 p-0.5">
              <button
                type="button"
                aria-pressed={mobileView === 'deck'}
                onClick={() => setMobileView('deck')}
                className={`min-h-[34px] rounded-md px-2.5 text-[11px] font-bold transition-colors ${
                  mobileView === 'deck'
                    ? 'bg-[var(--rose)] text-white'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                Swipe
              </button>
              <button
                type="button"
                aria-pressed={mobileView === 'grid'}
                onClick={() => setMobileView('grid')}
                className={`min-h-[34px] rounded-md px-2.5 text-[11px] font-bold transition-colors ${
                  mobileView === 'grid'
                    ? 'bg-[var(--rose)] text-white'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                Grid
              </button>
            </div>
          )}
        </div>

        <div
          className={
            mobileView === 'deck' && projects.length > 1
              ? 'mobile-snap-carousel relative z-10 -mx-4 gap-3.5 px-4 pb-1 sm:-mx-5 sm:px-5'
              : 'relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2'
          }
        >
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

            const slideClass =
              mobileView === 'deck' && projects.length > 1
                ? 'mobile-snap-slide w-[84vw] max-w-[340px]'
                : '';

            return shape === 'chamfer' ? (
              <div
                key={proj.number}
                style={
                  {
                    '--float-delay': `${(idx % 5) * 0.45}s`,
                  } as React.CSSProperties
                }
                className={`constellation-mobile-pod pod-chamfer-shell pod-tone-${proj.groupId} ${slideClass}`}
              >
                {mobileBtn}
              </div>
            ) : (
              <div key={proj.number} className={`pod-tone-${proj.groupId} ${slideClass}`}>
                {mobileBtn}
              </div>
            );
          })}
        </div>
      </div>

      {/* Spotlight Detail Modal (Renders as Bottom Sheet on Phones) */}
      {inspectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="spotlight-modal-title"
          className="spotlight-modal-backdrop"
          onClick={() => setInspectedNumber(null)}
        >
          <div
            className={`spotlight-modal-card pod-tone-${inspectedProject.groupId} p-5 sm:p-8`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Sheet Pull Handle + Swipe-Down Dismiss */}
            <div
              onTouchStart={(e) => {
                modalSwipeYRef.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                const sy = modalSwipeYRef.current;
                const ey = e.changedTouches[0]?.clientY ?? null;
                modalSwipeYRef.current = null;
                if (sy !== null && ey !== null && ey - sy > 60) {
                  setInspectedNumber(null);
                }
              }}
              className="flex justify-center pb-3 md:hidden"
              aria-hidden="true"
            >
              <span className="h-1 w-10 rounded-full bg-[var(--ink-muted)]/35" />
            </div>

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
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--line-strong)]/25 bg-[var(--surface-elevated)] font-mono-num text-base font-bold text-[var(--ink)] transition-colors hover:border-[var(--rose)] hover:text-[var(--rose)]"
              >
                ✕
              </button>
            </div>

            <p className="mt-4 text-[15.5px] leading-relaxed text-[var(--ink-muted)] sm:text-base">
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
                  className="additional-filter-btn min-h-[44px] border border-[var(--line-strong)]/20 px-4"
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
                  className="additional-filter-btn min-h-[44px] border border-[var(--line-strong)]/20 px-4"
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
