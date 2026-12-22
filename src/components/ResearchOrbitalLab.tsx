import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ResearchInterest } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { getAdaptiveDpr, subscribePerformanceTier } from '../utils/performanceTier';
import {
  CELESTIAL_META,
  DeepSpaceBackdrop,
  drawTexturedPlanetOnCtx,
  FALLBACK_CELESTIAL_META,
  getSolarSurfaceCanvas,
  SolarSystemGlobe,
} from './ResearchCelestialAssets';

export type ResearchTrack = 'all' | 'core-math' | 'frontier' | 'systems';

interface ResearchOrbitalLabProps {
  interests: ResearchInterest[];
  activeTrack: ResearchTrack;
  onSelectResearch?: (topic: ResearchInterest) => void;
}

interface OrbitGeometry {
  rx: number;
  ry: number;
  tiltDeg: number;
  focusOffsetX: number;
}

interface StarParticle {
  nx: number;
  ny: number;
  r: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

interface DustParticle {
  belt: 'inner' | 'outer';
  angle: number;
  rRatioX: number;
  rRatioY: number;
  speed: number;
  size: number;
  alpha: number;
  tiltDeg: number;
  warm: boolean;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  len: number;
}

interface PlanetFrameState {
  topic: ResearchInterest;
  index: number;
  meta: (typeof CELESTIAL_META)[string];
  geom: OrbitGeometry;
  angle: number;
  x: number;
  y: number;
  depth: number;
  depthNorm: number;
  radius: number;
  scale: number;
  isHovered: boolean;
  matches: boolean;
  lightAngleRad: number;
  phaseShift: number;
}

// Unified ecliptic dust-belt inclination matching inner & outer orbital planes
const UNIFIED_BELT_TILT_DEG = -3.4;

// 8 distinct sequential orbits (01 inner rocky -> 04 rocky -> asteroid belt -> 05/06 large gas giants -> 07/08 ice giants)
const ORBIT_RX_FRACTIONS = [0.20, 0.285, 0.375, 0.465, 0.625, 0.76, 0.87, 0.975];
const ORBIT_RY_FRACTIONS = [0.22, 0.305, 0.395, 0.485, 0.64, 0.77, 0.875, 0.975];

function computeSunRadius(stageW: number, stageH: number): number {
  return Math.max(32, Math.min(44, Math.min(stageW * 0.034, stageH * 0.064)));
}

function fracToRadius(frac: number, minF: number, maxF: number, minR: number, maxR: number): number {
  return minR + ((frac - minF) / (maxF - minF)) * (maxR - minR);
}

function computeAllOrbits(
  stageW: number,
  stageH: number,
  sunR: number,
  interests: ResearchInterest[]
): { orbits: OrbitGeometry[]; minRx: number; maxRx: number; minRy: number; maxRy: number } {
  const halfW = stageW * 0.5;
  const halfH = stageH * 0.5;
  const maxRx = Math.max(248, Math.min(halfW - 68, 790));
  const maxRy = Math.max(158, Math.min(halfH - 64, 352));
  const minRx = Math.max(sunR * 2.2, maxRx * 0.2);
  const minRy = Math.max(sunR + 42, maxRy * 0.23);

  const orbits = interests.map((topic, idx) => {
    const meta = CELESTIAL_META[topic.id] ?? FALLBACK_CELESTIAL_META;
    const oIdx = Math.min(7, Math.max(0, meta.orbitIndex ?? idx));
    const rxBase = fracToRadius(ORBIT_RX_FRACTIONS[oIdx], 0.2, 0.975, minRx, maxRx);
    const ryBase = fracToRadius(ORBIT_RY_FRACTIONS[oIdx], 0.22, 0.975, minRy, maxRy);
    return {
      rx: rxBase,
      ry: ryBase,
      tiltDeg: meta.orbitTiltDeg,
      focusOffsetX: rxBase * meta.eccentricity,
    };
  });

  return { orbits, minRx, maxRx, minRy, maxRy };
}

function getOrbitPoint(cx: number, cy: number, geom: OrbitGeometry, angle: number) {
  const lx = Math.cos(angle) * geom.rx + geom.focusOffsetX;
  const ly = Math.sin(angle) * geom.ry;
  const rad = (geom.tiltDeg * Math.PI) / 180;
  const cosT = Math.cos(rad);
  const sinT = Math.sin(rad);
  return {
    x: cx + lx * cosT - ly * sinT,
    y: cy + lx * sinT + ly * cosT,
    depth: Math.sin(angle), // -1 = behind sun, +1 = closest to viewer
  };
}

function createStarfield(): StarParticle[] {
  const palette = [
    '#FFFFFF',
    '#FFFFFF',
    '#F8FAFC',
    '#FEF3C7',
    '#CFE4FF',
    '#DCEBFF',
    '#FDE6D2',
    '#E2E8F0',
  ];
  return Array.from({ length: 240 }, (_, i) => {
    const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const nx = s1 - Math.floor(s1);
    const ny = s2 - Math.floor(s2);
    const hero = i % 23 === 0;
    const bright = i % 8 === 0;
    return {
      nx,
      ny,
      r: hero ? 1.75 : bright ? 1.2 : i % 3 === 0 ? 0.8 : 0.48,
      alpha: hero ? 0.98 : bright ? 0.78 : i % 4 === 0 ? 0.5 : 0.3,
      twinkleSpeed: 0.75 + (i % 9) * 0.22,
      phase: i * 1.17,
      color: palette[i % palette.length],
    };
  });
}

function createDustBelts(): DustParticle[] {
  const particles: DustParticle[] = [];
  // Inner main asteroid belt strictly between Orbit 04 (0.465/0.485) and Orbit 05 (0.625/0.640)
  for (let i = 0; i < 230; i++) {
    const rand = Math.sin(i * 91.7 + 12.3) * 19583.2;
    const f = rand - Math.floor(rand);
    const spread = (f - 0.5) * 0.056;
    particles.push({
      belt: 'inner',
      angle: (i / 230) * Math.PI * 2 + f * 0.22,
      rRatioX: 0.545 + spread,
      rRatioY: 0.562 + spread,
      speed: 0.02 + f * 0.012,
      size: 0.55 + (i % 4) * 0.26,
      alpha: 0.16 + f * 0.36,
      tiltDeg: UNIFIED_BELT_TILT_DEG,
      warm: i % 3 !== 0,
    });
  }
  // Faint outer Kuiper dust belt beyond Orbit 08 (0.975)
  for (let i = 0; i < 160; i++) {
    const rand = Math.sin(i * 57.3 + 41.1) * 28117.7;
    const f = rand - Math.floor(rand);
    particles.push({
      belt: 'outer',
      angle: (i / 160) * Math.PI * 2 + f * 0.3,
      rRatioX: 1.035 + f * 0.08,
      rRatioY: 1.035 + f * 0.08,
      speed: 0.008 + f * 0.005,
      size: 0.45 + (i % 3) * 0.24,
      alpha: 0.11 + f * 0.24,
      tiltDeg: UNIFIED_BELT_TILT_DEG,
      warm: i % 4 === 0,
    });
  }
  return particles;
}

export const ResearchOrbitalLab: React.FC<ResearchOrbitalLabProps> = ({
  interests,
  activeTrack,
  onSelectResearch,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const labelRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const anglesRef = useRef<number[]>(
    interests.map((item) => (CELESTIAL_META[item.id] ?? FALLBACK_CELESTIAL_META).baseAngle)
  );
  const starsRef = useRef<StarParticle[] | null>(null);
  const dustRef = useRef<DustParticle[] | null>(null);
  const meteorRef = useRef<ShootingStar | null>(null);
  const meteorCooldownRef = useRef<number>(4.2);

  const speedScaleRef = useRef<number>(1);
  const hoveredIdRef = useRef<string | null>(null);
  const isPausedRef = useRef<boolean>(false);
  const trackRef = useRef<ResearchTrack>(activeTrack);

  hoveredIdRef.current = hoveredId;
  isPausedRef.current = isPaused;
  trackRef.current = activeTrack;

  if (!starsRef.current) starsRef.current = createStarfield();
  if (!dustRef.current) dustRef.current = createDustBelts();

  useEffect(() => {
    if (anglesRef.current.length !== interests.length) {
      anglesRef.current = interests.map(
        (item) => (CELESTIAL_META[item.id] ?? FALLBACK_CELESTIAL_META).baseAngle
      );
    }
  }, [interests]);

  const hoveredMeta = hoveredId
    ? CELESTIAL_META[hoveredId] ?? FALLBACK_CELESTIAL_META
    : FALLBACK_CELESTIAL_META;

  // High-DPI NASA-style solar-system canvas engine
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    if (!stageEl || !canvas || interests.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;

    const solarTex = getSolarSurfaceCanvas();

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let width = 1280;
    let height = 700;

    let resizeRaf = 0;
    const resizeCanvas = () => {
      const rect = stageEl.getBoundingClientRect();
      width = Math.max(480, Math.floor(rect.width));
      height = Math.max(380, Math.floor(rect.height));
      const dpr = getAdaptiveDpr(2);
      const nextW = Math.floor(width * dpr);
      const nextH = Math.floor(height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const scheduleResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        resizeCanvas();
      });
    };

    resizeCanvas();
    const obs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleResize) : null;
    obs?.observe(stageEl);
    window.addEventListener('resize', scheduleResize, { passive: true });

    const drawHalfEllipse = (
      cx: number,
      cy: number,
      geom: OrbitGeometry,
      start: number,
      end: number,
      strokeStyle: string,
      lineWidth: number,
      dash?: number[]
    ) => {
      ctx.save();
      ctx.beginPath();
      if (dash) ctx.setLineDash(dash);
      const steps = 48;
      for (let s = 0; s <= steps; s++) {
        const a = start + ((end - start) * s) / steps;
        const p = getOrbitPoint(cx, cy, geom, a);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
      ctx.restore();
    };

    // NASA SDO-style volumetric sun: granulation photosphere, organic corona scattering, magnetic limb prominences
    const drawRealisticSun = (cx: number, cy: number, sunR: number, t: number) => {
      ctx.save();

      // 1) Wide layered atmospheric corona bloom (screen blend for luminous deep-space falloff)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const outerBloom = ctx.createRadialGradient(cx, cy, sunR * 0.5, cx, cy, sunR * 4.8);
      outerBloom.addColorStop(0, 'rgba(255, 240, 192, 0.52)');
      outerBloom.addColorStop(0.18, 'rgba(248, 178, 72, 0.28)');
      outerBloom.addColorStop(0.42, 'rgba(205, 102, 24, 0.11)');
      outerBloom.addColorStop(0.72, 'rgba(138, 52, 12, 0.03)');
      outerBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerBloom;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR * 4.8, 0, Math.PI * 2);
      ctx.fill();

      // Organic asymmetrical solar corona wisps (irregular drift, no rigid spoke star)
      const wisps = [
        { ang: 0.28 + Math.sin(t * 0.11) * 0.06, len: 2.95, wide: 0.92, alpha: 0.14 },
        { ang: 3.34 + Math.cos(t * 0.09) * 0.06, len: 2.8, wide: 0.85, alpha: 0.13 },
        { ang: 1.72 + Math.sin(t * 0.08 + 1.2) * 0.05, len: 2.05, wide: 1.05, alpha: 0.09 },
        { ang: 4.85 + Math.cos(t * 0.1 + 0.7) * 0.05, len: 2.2, wide: 0.98, alpha: 0.1 },
      ];
      for (let i = 0; i < wisps.length; i++) {
        const w = wisps[i];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(w.ang);
        ctx.scale(w.len, w.wide);
        const wGrad = ctx.createRadialGradient(0, 0, sunR * 0.25, 0, 0, sunR);
        wGrad.addColorStop(0, `rgba(255, 224, 152, ${w.alpha})`);
        wGrad.addColorStop(0.55, `rgba(245, 162, 64, ${w.alpha * 0.42})`);
        wGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(0, 0, sunR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Razor-thin delicate horizontal optical lens sheen
      const flareW = sunR * 6.8;
      const flare = ctx.createLinearGradient(cx - flareW, cy, cx + flareW, cy);
      flare.addColorStop(0, 'rgba(245, 199, 107, 0)');
      flare.addColorStop(0.35, 'rgba(245, 199, 107, 0.05)');
      flare.addColorStop(0.5, 'rgba(255, 248, 224, 0.24)');
      flare.addColorStop(0.65, 'rgba(245, 199, 107, 0.05)');
      flare.addColorStop(1, 'rgba(245, 199, 107, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(cx - flareW, cy - 1, flareW * 2, 2);

      // Delicate arching magnetic limb prominence loops (SDO active flare feel)
      const loops = [
        { baseAng: -0.62, span: 0.34, height: 0.28 + Math.sin(t * 0.9) * 0.04, alpha: 0.55 },
        { baseAng: 2.38, span: 0.28, height: 0.22 + Math.cos(t * 0.72 + 1) * 0.035, alpha: 0.44 },
        { baseAng: 0.92, span: 0.22, height: 0.16 + Math.sin(t * 1.15 + 2) * 0.025, alpha: 0.38 },
      ];
      for (let i = 0; i < loops.length; i++) {
        const lp = loops[i];
        const a0 = lp.baseAng - lp.span * 0.5;
        const a1 = lp.baseAng + lp.span * 0.5;
        const x0 = cx + Math.cos(a0) * (sunR * 0.97);
        const y0 = cy + Math.sin(a0) * (sunR * 0.97);
        const x1 = cx + Math.cos(a1) * (sunR * 0.97);
        const y1 = cy + Math.sin(a1) * (sunR * 0.97);
        const cpR = sunR * (1.06 + lp.height);
        const cpx = cx + Math.cos(lp.baseAng) * cpR;
        const cpy = cy + Math.sin(lp.baseAng) * cpR;

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cpx, cpy, x1, y1);
        ctx.strokeStyle = `rgba(255, 138, 42, ${lp.alpha})`;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cpx, cpy, x1, y1);
        ctx.strokeStyle = `rgba(255, 232, 168, ${lp.alpha * 0.85})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.restore();

      // 2) Main solar photosphere sampled from procedural SDO granulation & limb-darkening texture
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
      ctx.clip();

      if (solarTex) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 0.032);
        ctx.drawImage(solarTex, -sunR, -sunR, sunR * 2, sunR * 2);
        ctx.restore();
      } else {
        const photosphere = ctx.createRadialGradient(
          cx - sunR * 0.12,
          cy - sunR * 0.12,
          sunR * 0.05,
          cx,
          cy,
          sunR
        );
        photosphere.addColorStop(0, '#FFFDF2');
        photosphere.addColorStop(0.35, '#FFD976');
        photosphere.addColorStop(0.76, '#E0791B');
        photosphere.addColorStop(1, '#7A2506');
        ctx.fillStyle = photosphere;
        ctx.fillRect(cx - sunR, cy - sunR, sunR * 2, sunR * 2);
      }

      // Soft warm core incandescence breathing over rotating convection texture
      const breathe = 0.92 + Math.sin(t * 0.8) * 0.06;
      const coreGlow = ctx.createRadialGradient(cx, cy, sunR * 0.05, cx, cy, sunR);
      coreGlow.addColorStop(0, `rgba(255, 252, 232, ${(0.28 * breathe).toFixed(3)})`);
      coreGlow.addColorStop(0.62, 'rgba(255, 198, 88, 0.08)');
      coreGlow.addColorStop(1, 'rgba(130, 32, 4, 0.34)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(cx - sunR, cy - sunR, sunR * 2, sunR * 2);
      ctx.restore();

      // 3) Crisp glowing chromosphere rim
      const rimGrad = ctx.createRadialGradient(cx, cy, sunR * 0.95, cx, cy, sunR + 3.5);
      rimGrad.addColorStop(0, 'rgba(255, 240, 185, 0.92)');
      rimGrad.addColorStop(0.45, 'rgba(251, 146, 60, 0.56)');
      rimGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR + 0.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    };

    const drawMoonlet = (
      px: number,
      py: number,
      planetR: number,
      moonHex: string,
      moonAngle: number,
      lightAngleRad: number,
      alpha: number
    ) => {
      const mOrbitRx = planetR * 1.62;
      const mOrbitRy = planetR * 0.48;
      const mx = px + Math.cos(moonAngle) * mOrbitRx;
      const my = py + Math.sin(moonAngle) * mOrbitRy;
      const mr = Math.max(2.6, planetR * 0.16);

      ctx.save();
      ctx.globalAlpha = alpha;
      const litX = mx + Math.cos(lightAngleRad) * mr * 0.4;
      const litY = my + Math.sin(lightAngleRad) * mr * 0.4;
      const mGrad = ctx.createRadialGradient(litX, litY, mr * 0.08, mx, my, mr);
      mGrad.addColorStop(0, '#FFFFFF');
      mGrad.addColorStop(0.45, moonHex);
      mGrad.addColorStop(1, '#111827');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawPlanetUnit = (p: PlanetFrameState, cx: number, cy: number) => {
      const { meta, geom, angle, x, y, depthNorm, radius, isHovered, matches, lightAngleRad, phaseShift } = p;
      const baseAlpha = isHovered ? 1 : matches ? 0.92 : 0.24 + depthNorm * 0.12;

      // Tapered luminous wake along planet's own elliptical trajectory
      const wakeSpan = isHovered ? 0.44 : 0.28;
      const segs = 14;
      const trailAlpha = matches ? (isHovered ? 0.88 : 0.36 + depthNorm * 0.26) : 0.08;
      ctx.save();
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        const p0 = getOrbitPoint(cx, cy, geom, angle - wakeSpan * (1 - t0));
        const p1 = getOrbitPoint(cx, cy, geom, angle - wakeSpan * (1 - t1));
        ctx.strokeStyle = meta.rimHex;
        ctx.globalAlpha = trailAlpha * t1 * t1;
        ctx.lineWidth = 0.85 + t1 * (isHovered ? 2.4 : 1.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle dashed gravitational sightline from SDO Sun to hovered planet
      if (isHovered) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = meta.waveHex;
        ctx.globalAlpha = 0.54;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.restore();
      }

      const moonAngle = elapsed * 0.92 + p.index * 1.85;
      const moonBehind = meta.hasMoon && Math.sin(moonAngle) < 0;

      ctx.save();
      ctx.globalAlpha = baseAlpha;

      // 1) Orbiting moon behind planet
      if (moonBehind) {
        drawMoonlet(x, y, radius, meta.moonHex ?? '#E5E7EB', moonAngle, lightAngleRad, 0.88);
      }

      // 2) Back Cassini-division ring half
      drawTexturedPlanetOnCtx(ctx, meta, x, y, radius, lightAngleRad, phaseShift, 'back-ring');

      // 3) Rotating textured planet sphere + sun-facing terminator + Rayleigh limb glow
      drawTexturedPlanetOnCtx(ctx, meta, x, y, radius, lightAngleRad, phaseShift, 'body');

      // 4) Front Cassini-division ring half
      drawTexturedPlanetOnCtx(ctx, meta, x, y, radius, lightAngleRad, phaseShift, 'front-ring');

      // 5) Orbiting moon in front of planet
      if (meta.hasMoon && !moonBehind) {
        drawMoonlet(x, y, radius, meta.moonHex ?? '#E5E7EB', moonAngle, lightAngleRad, 1);
      }

      // Subtle telemetry lock ring around hovered globe
      if (isHovered) {
        ctx.save();
        ctx.strokeStyle = meta.rimHex;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(x, y, radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    const render = (dt: number) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const sunR = computeSunRadius(width, height);
      const { orbits, minRx, maxRx, minRy, maxRy } = computeAllOrbits(width, height, sunR, interests);

      const targetSpeed = isPausedRef.current || reducedMotion ? 0 : hoveredIdRef.current ? 0.14 : 1;
      if (dt > 0) {
        speedScaleRef.current += (targetSpeed - speedScaleRef.current) * (1 - Math.exp(-7 * dt));
      }
      elapsed += dt * speedScaleRef.current;

      // 1) Crisp Deep-Obsidian Cosmos Backdrop (high contrast separating every world cleanly)
      const bg = ctx.createRadialGradient(cx, cy, sunR * 0.7, cx, cy, Math.max(width, height) * 0.74);
      bg.addColorStop(0, '#141118');
      bg.addColorStop(0.24, '#090B14');
      bg.addColorStop(0.62, '#04060D');
      bg.addColorStop(1, '#020308');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Subtle warm-gold & slate-blue galactic plane dust band
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((UNIFIED_BELT_TILT_DEG * Math.PI) / 180);
      const band = ctx.createLinearGradient(0, -height * 0.28, 0, height * 0.28);
      band.addColorStop(0, 'rgba(148, 163, 184, 0)');
      band.addColorStop(0.42, 'rgba(245, 199, 107, 0.032)');
      band.addColorStop(0.56, 'rgba(147, 197, 253, 0.028)');
      band.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = band;
      ctx.fillRect(-width, -height * 0.28, width * 2, height * 0.56);
      ctx.restore();

      // 2) Crisp Color-Temperature Pinpoint Starfield
      const stars = starsRef.current ?? [];
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const sx = s.nx * width;
        const sy = s.ny * height;
        const twinkle = reducedMotion
          ? 1
          : 0.58 + 0.42 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.r >= 1.65) {
          ctx.globalAlpha = s.alpha * twinkle * 0.5;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 0.72;
          ctx.beginPath();
          ctx.moveTo(sx - 5.5, sy);
          ctx.lineTo(sx + 5.5, sy);
          ctx.moveTo(sx, sy - 5.5);
          ctx.lineTo(sx, sy + 5.5);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // 3) Occasional crisp shooting star
      if (!reducedMotion && !isPausedRef.current) {
        meteorCooldownRef.current -= dt;
        if (meteorCooldownRef.current <= 0 && !meteorRef.current) {
          meteorRef.current = {
            x: width * (0.14 + Math.random() * 0.52),
            y: height * (0.06 + Math.random() * 0.26),
            vx: 490,
            vy: 150,
            life: 0,
            maxLife: 0.8,
            len: 108,
          };
          meteorCooldownRef.current = 7.5 + Math.random() * 6.5;
        }
        const m = meteorRef.current;
        if (m) {
          m.life += dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          const p = Math.sin((m.life / m.maxLife) * Math.PI);
          if (m.life >= m.maxLife) {
            meteorRef.current = null;
          } else {
            const norm = Math.hypot(m.vx, m.vy);
            const tx = m.x - (m.vx / norm) * m.len;
            const ty = m.y - (m.vy / norm) * m.len;
            const mGrad = ctx.createLinearGradient(tx, ty, m.x, m.y);
            mGrad.addColorStop(0, 'rgba(255,255,255,0)');
            mGrad.addColorStop(1, `rgba(255,248,224,${(0.9 * p).toFixed(2)})`);
            ctx.strokeStyle = mGrad;
            ctx.lineWidth = 1.45;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }
      }

      // 4) Unified Elliptical Main Asteroid Belt (between 04 & 05) & Outer Dust Halo (beyond 08)
      const dust = dustRef.current ?? [];
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        d.angle += d.speed * speedScaleRef.current * dt;
        const rad = (d.tiltDeg * Math.PI) / 180;
        const rxBelt =
          d.belt === 'inner'
            ? fracToRadius(d.rRatioX, 0.2, 0.975, minRx, maxRx)
            : maxRx * d.rRatioX;
        const ryBelt =
          d.belt === 'inner'
            ? fracToRadius(d.rRatioY, 0.22, 0.975, minRy, maxRy)
            : maxRy * d.rRatioY;
        const lx = Math.cos(d.angle) * rxBelt;
        const ly = Math.sin(d.angle) * ryBelt;
        const dx = cx + lx * Math.cos(rad) - ly * Math.sin(rad);
        const dy = cy + lx * Math.sin(rad) + ly * Math.cos(rad);
        const depthFade = 0.52 + 0.48 * ((Math.sin(d.angle) + 1) * 0.5);
        ctx.globalAlpha = d.alpha * depthFade;
        ctx.fillStyle = d.warm ? '#F5D594' : '#BBD4F5';
        ctx.beginPath();
        ctx.arc(dx, dy, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const hoverId = hoveredIdRef.current;
      const activeT = trackRef.current;

      // Compute all 8 planet frame states first for true 3D depth sorting around the sun
      const planets: PlanetFrameState[] = interests.map((topic, i) => {
        const meta = CELESTIAL_META[topic.id] ?? FALLBACK_CELESTIAL_META;
        const geom = orbits[i];
        const nextAngle =
          (anglesRef.current[i] ?? meta.baseAngle) + meta.speed * speedScaleRef.current * dt;
        anglesRef.current[i] = nextAngle;
        const pt = getOrbitPoint(cx, cy, geom, nextAngle);
        const isHovered = topic.id === hoverId;
        const matches = activeT === 'all' || meta.track === activeT;
        const depthNorm = (pt.depth + 1) * 0.5;
        const scale = isHovered ? 1.24 : 0.88 + depthNorm * 0.2;
        const radius = meta.globeSize * 0.5 * scale;
        return {
          topic,
          index: i,
          meta,
          geom,
          angle: nextAngle,
          x: pt.x,
          y: pt.y,
          depth: pt.depth,
          depthNorm,
          radius,
          scale,
          isHovered,
          matches,
          lightAngleRad: Math.atan2(cy - pt.y, cx - pt.x),
          phaseShift: elapsed * (0.045 + (i % 3) * 0.015) + i * 0.13,
        };
      });

      const behindSun = planets
        .filter((p) => p.depth < 0)
        .sort((a, b) => a.depth - b.depth);
      const frontOfSun = planets
        .filter((p) => p.depth >= 0)
        .sort((a, b) => a.depth - b.depth);

      // 5) Back Halves of All 8 Separate Orbits
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        const stroke = p.isHovered
          ? p.meta.waveHex
          : p.matches
            ? 'rgba(245, 199, 107, 0.20)'
            : 'rgba(245, 199, 107, 0.06)';
        drawHalfEllipse(
          cx,
          cy,
          p.geom,
          Math.PI,
          Math.PI * 2,
          stroke,
          p.isHovered ? 1.6 : 0.92,
          p.meta.orbitIndex >= 6 && !p.isHovered ? [2, 6] : undefined
        );
      }

      // 6) Planets Passing Behind the Sun
      for (let i = 0; i < behindSun.length; i++) {
        drawPlanetUnit(behindSun[i], cx, cy);
      }

      // 7) NASA SDO-Style Volumetric Solar Core
      drawRealisticSun(cx, cy, sunR, elapsed);

      // 8) Front Halves of All 8 Separate Orbits
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        const stroke = p.isHovered
          ? p.meta.waveHex
          : p.matches
            ? 'rgba(245, 199, 107, 0.34)'
            : 'rgba(245, 199, 107, 0.09)';
        drawHalfEllipse(
          cx,
          cy,
          p.geom,
          0,
          Math.PI,
          stroke,
          p.isHovered ? 1.85 : 1.05,
          p.meta.orbitIndex >= 6 && !p.isHovered ? [2, 6] : undefined
        );
      }

      // 9) Planets Passing In Front of the Sun
      for (let i = 0; i < frontOfSun.length; i++) {
        drawPlanetUnit(frontOfSun[i], cx, cy);
      }

      // 10) Sync transparent accessible hit-targets + crisp unscaled labels directly below each world
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        const opacity = p.isHovered
          ? 1
          : p.matches
            ? 0.88 + p.depthNorm * 0.12
            : 0.24 + p.depthNorm * 0.14;
        const zIndex = p.isHovered ? 45 : Math.round(12 + p.depthNorm * 22);

        const node = nodeRefs.current[p.topic.id];
        if (node) {
          node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          node.style.opacity = opacity.toFixed(3);
          node.style.zIndex = String(zIndex);
        }

        const labelEl = labelRefs.current[p.topic.id];
        if (labelEl) {
          const offsetY = p.radius + 8;
          labelEl.style.transform = `translate(-50%, ${offsetY.toFixed(1)}px)`;
        }
      }
    };

    let inView = true;
    let disposed = false;

    const shouldRun = () => inView && !document.hidden && !disposed;

    const startLoop = () => {
      if (shouldRun() && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const frame = (now: number) => {
      rafId = 0;
      if (!shouldRun()) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      render(dt);
      if (shouldRun()) {
        rafId = requestAnimationFrame(frame);
      }
    };

    render(0);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) startLoop();
              else stopLoop();
            },
            { threshold: 0.01, rootMargin: '120px' }
          )
        : null;
    io?.observe(stageEl);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const unsubTier = subscribePerformanceTier(scheduleResize);

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      io?.disconnect();
      obs?.disconnect();
      unsubTier();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', scheduleResize);
    };
  }, [interests]);

  const handleOpenTopic = (topic: ResearchInterest, e: React.MouseEvent<HTMLButtonElement>) => {
    const meta = CELESTIAL_META[topic.id] ?? FALLBACK_CELESTIAL_META;
    triggerNeuronWaveFromEvent(e, 'page', meta.waveHex);
    onSelectResearch?.(topic);
  };

  const filteredInterests = useMemo(() => {
    if (activeTrack === 'all') return interests;
    return interests.filter(
      (i) => (CELESTIAL_META[i.id] ?? FALLBACK_CELESTIAL_META).track === activeTrack
    );
  }, [interests, activeTrack]);

  return (
    <div className="mt-4 w-full">
      {/* =================================================================
          FULL-VIEWPORT NASA-STYLE DEEP-OBSIDIAN SOLAR SYSTEM (8 ORBITS)
         ================================================================= */}
      <div
        ref={stageRef}
        data-nasa-space-band="true"
        className="research-orbital-stage hidden md:landscape:block lg:block"
        style={
          {
            '--orbit-accent': hoveredId ? hoveredMeta.waveHex : '#F5C76B',
          } as React.CSSProperties
        }
      >
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 block h-full w-full"
          aria-hidden="true"
        />

        {/* 8 Accessible Transparent Hit Targets + Crisp Enlarged Planet Labels */}
        {interests.map((topic) => {
          const meta = CELESTIAL_META[topic.id] ?? FALLBACK_CELESTIAL_META;
          const isHovered = hoveredId === topic.id;
          const hitSize = Math.max(54, meta.globeSize + 14);
          return (
            <button
              key={topic.id}
              ref={(el) => {
                nodeRefs.current[topic.id] = el;
              }}
              type="button"
              data-hovered={isHovered ? 'true' : 'false'}
              onMouseEnter={() => setHoveredId(topic.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === topic.id ? null : prev))}
              onFocus={() => setHoveredId(topic.id)}
              onBlur={() => setHoveredId((prev) => (prev === topic.id ? null : prev))}
              onClick={(e) => handleOpenTopic(topic, e)}
              aria-label={`Open ${topic.title} observatory page`}
              className="research-planet-node focus-visible:outline-none"
              style={
                {
                  '--node-accent': meta.waveHex,
                  width: `${hitSize}px`,
                  height: `${hitSize}px`,
                } as React.CSSProperties
              }
            >
              <span
                ref={(el) => {
                  labelRefs.current[topic.id] = el;
                }}
                className="research-planet-label"
              >
                <span
                  className="font-mono-num text-[12px] font-extrabold tracking-[0.06em]"
                  style={{ color: isHovered ? meta.rimHex : '#F5C76B' }}
                >
                  {topic.number}
                </span>
                <span className="whitespace-nowrap">{meta.shortLabel}</span>
              </span>
            </button>
          );
        })}

        {/* Clean Bottom HUD: Pause Orbit Bottom-Left, Hint Centered (clear of Sensei-AI mascot) */}
        <button
          type="button"
          aria-pressed={isPaused}
          onClick={(e) => {
            triggerNeuronWaveFromEvent(e, 'widget', '#F5C76B');
            setIsPaused((prev) => !prev);
          }}
          className="research-orbital-ctrl absolute bottom-5 left-6 z-50 lg:left-10"
        >
          <span aria-hidden="true">{isPaused ? '▶' : '⏸'}</span>
          <span>{isPaused ? 'Resume Orbit' : 'Pause Orbit'}</span>
        </button>

        <p className="research-orbital-hint pointer-events-none absolute bottom-5 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap">
          {hoveredId
            ? `Open ${hoveredMeta.shortLabel} →`
            : '8 Separate Orbits · Click any world to inspect'}
        </p>
      </div>

      {/* =================================================================
          MOBILE & PORTRAIT-TABLET DEEP-OBSIDIAN PLANET STRIP / GRID
         ================================================================= */}
      <div
        data-nasa-space-band="true"
        className="research-mobile-sky relative w-full overflow-hidden border-y border-[#F5C76B]/28 px-4 py-5 md:landscape:hidden lg:hidden"
      >
        <DeepSpaceBackdrop tintHex="#F5C76B" dense={false} animated={!isPaused} />
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
          <span className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] text-[#F5C76B] uppercase">
            Research Worlds · Tap to open
          </span>
          <span className="font-mono-num text-[11px] font-semibold text-[#B8C1D6]">
            {filteredInterests.length}
          </span>
        </div>

        <div className="mobile-snap-carousel relative z-10 -mx-1 gap-3 px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-4">
          {filteredInterests.map((topic) => {
            const meta = CELESTIAL_META[topic.id] ?? FALLBACK_CELESTIAL_META;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={(e) => handleOpenTopic(topic, e)}
                className="research-mobile-planet-card mobile-snap-slide min-h-[126px] w-[132px] sm:w-auto"
                style={{ '--node-accent': meta.waveHex } as React.CSSProperties}
              >
                <div className="flex h-16 w-16 items-center justify-center">
                  <SolarSystemGlobe meta={meta} size={42} lightAngleDeg={-30} spin={!isPaused} />
                </div>
                <span
                  className="font-mono-num text-[11px] font-extrabold tracking-[0.08em]"
                  style={{ color: meta.waveHex }}
                >
                  {topic.number}
                </span>
                <span className="max-w-[118px] truncate text-[12.5px] font-semibold text-[#F5F2EB] sm:max-w-full">
                  {meta.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
