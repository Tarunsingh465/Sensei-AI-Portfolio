import React, { useEffect, useId, useRef } from 'react';
import type { ResearchTrack } from './ResearchOrbitalLab';

export type PlanetTextureKind =
  | 'cratered'
  | 'cloud-amber'
  | 'ocean-clouds'
  | 'rust-desert'
  | 'banded-storm'
  | 'pale-ringed'
  | 'cyan-ice'
  | 'azure-ice';

export interface CelestialTopicMeta {
  toneClass: string;
  waveHex: string;
  rimHex: string;
  coreHex: string;
  midHex: string;
  darkHex: string;
  bandHex: string;
  textureKind: PlanetTextureKind;
  track: Exclude<ResearchTrack, 'all'>;
  trackLabel: string;
  shortLabel: string;
  equationCue: string;
  planetClass: string;
  globeSize: number;
  hasRing?: boolean;
  ringStyle?: 'wide' | 'narrow';
  ringTiltDeg?: number;
  ringHex?: string;
  ringOuterHex?: string;
  hasMoon?: boolean;
  moonHex?: string;
  hasShield?: boolean;
  /** Unique dedicated orbital track 0 (innermost) .. 7 (outermost) */
  orbitIndex: number;
  /** Subtle ecliptic plane inclination per planet (degrees) */
  orbitTiltDeg: number;
  /** Slight orbital eccentricity feel (0..0.04) */
  eccentricity: number;
  baseAngle: number;
  speed: number;
  plotCaption: string;
  plotAlternateCaption: string;
  conciseSummary: string;
  conciseNote: string;
}

export const CELESTIAL_META: Record<string, CelestialTopicMeta> = {
  // 01 — Innermost cratered silicate world
  'optimization-in-ml': {
    toneClass: 'folio-tone-slate',
    waveHex: '#CBD5E1',
    rimHex: '#E2E8F0',
    coreHex: '#D6D3D1',
    midHex: '#78716C',
    darkHex: '#1C1917',
    bandHex: 'rgba(226, 232, 240, 0.28)',
    textureKind: 'cratered',
    track: 'core-math',
    trackLabel: 'Core Paper Track',
    shortLabel: 'ML Optimization',
    equationCue: 'min_{θ ∈ ℝᵈ / ℤⁿ}  L(θ) + λΩ(θ)',
    planetClass: 'Cratered Silicate World',
    globeSize: 30,
    orbitIndex: 0,
    orbitTiltDeg: -4.4,
    eccentricity: 0.036,
    baseAngle: 1.92,
    speed: 0.21,
    plotCaption: 'Loss trajectory descending toward global basin θ*',
    plotAlternateCaption: 'Curvature overlay tracing saddle-point escape',
    conciseSummary: 'Comparing continuous gradient curvature against discrete combinatorial formulations in ML.',
    conciseNote: 'Benchmarks convergence speed, stability, and generalization gaps across both regimes.',
  },
  // 02 — Cloud-veiled amber world
  'activation-functions': {
    toneClass: 'folio-tone-gold',
    waveHex: '#F5C76B',
    rimHex: '#FDE68A',
    coreHex: '#FEF3C7',
    midHex: '#C2843C',
    darkHex: '#4A2A0A',
    bandHex: 'rgba(254, 243, 199, 0.44)',
    textureKind: 'cloud-amber',
    track: 'core-math',
    trackLabel: 'Deep Math Track',
    shortLabel: 'Activation Curves',
    equationCue: 'σ_k(x) = x · Φ(βx)  |  ∂y/∂x',
    planetClass: 'Cloud-Veiled Amber World',
    globeSize: 36,
    orbitIndex: 1,
    orbitTiltDeg: -3.2,
    eccentricity: 0.015,
    baseAngle: 4.95,
    speed: 0.155,
    plotCaption: 'Smooth non-monotonic σ(x) with live gradient flow ∂y/∂x',
    plotAlternateCaption: 'Derivative envelope highlighting dead-neuron avoidance',
    conciseSummary: 'Studying smooth, learnable activations that sharpen gradient flow and conditioning.',
    conciseNote: 'Evaluates Jacobian health and convergence across SiLU, GELU, Mish, and rational forms.',
  },
  // 03 — Oceanic living world with orbiting moon
  'cryptographic-hash-ml': {
    toneClass: 'folio-tone-cyan',
    waveHex: '#38BDF8',
    rimHex: '#BAE6FD',
    coreHex: '#E0F2FE',
    midHex: '#1D6FB8',
    darkHex: '#082447',
    bandHex: 'rgba(240, 249, 255, 0.45)',
    textureKind: 'ocean-clouds',
    track: 'frontier',
    trackLabel: 'Cryptography & Bitcoin ML',
    shortLabel: 'Crypto Hash ML',
    equationCue: 'H(m ∥ n) < 2²⁵⁶⁻ᵈ  |  ΔBit ≈ 0.50',
    planetClass: 'Oceanic Living World',
    globeSize: 38,
    hasMoon: true,
    moonHex: '#D1D5DB',
    orbitIndex: 2,
    orbitTiltDeg: -3.6,
    eccentricity: 0.018,
    baseAngle: 0.58,
    speed: 0.12,
    plotCaption: 'SHA-256 avalanche spectrum centered near uniform 0.50 entropy',
    plotAlternateCaption: 'Nonce-space variance mapping pseudo-random search limits',
    conciseSummary: 'Probing learned heuristics and statistical limits across cryptographic hash and nonce spaces.',
    conciseNote: 'Maps where strict avalanche diffusion defeats gradient and pattern-based prediction.',
  },
  // 04 — Iron-oxide desert world
  'quantum-machine-learning': {
    toneClass: 'folio-tone-orange',
    waveHex: '#FB923C',
    rimHex: '#FED7AA',
    coreHex: '#FDBA74',
    midHex: '#B54A28',
    darkHex: '#3B1106',
    bandHex: 'rgba(254, 215, 170, 0.30)',
    textureKind: 'rust-desert',
    track: 'frontier',
    trackLabel: 'Quantum ML Future',
    shortLabel: 'Quantum ML',
    equationCue: '|ψ(θ)⟩ = U(θ)|0⟩⊗ⁿ  |  ⟨H⟩_θ',
    planetClass: 'Iron-Oxide Desert World',
    globeSize: 34,
    orbitIndex: 3,
    orbitTiltDeg: -2.8,
    eccentricity: 0.028,
    baseAngle: 3.35,
    speed: 0.095,
    plotCaption: 'Variational qubit phase states orbiting the Bloch core',
    plotAlternateCaption: 'Multi-axis entanglement field easing barren plateaus',
    conciseSummary: 'Exploring parameterized quantum circuits, variational training, and post-classical ML.',
    conciseNote: 'Studies barren-plateau mitigation and hybrid classical-quantum optimization loops.',
  },
  // 05 — Largest banded storm gas giant (outside main dust belt)
  'ml-drift-reliability': {
    toneClass: 'folio-tone-ochre',
    waveHex: '#E7A977',
    rimHex: '#FDE2C4',
    coreHex: '#F5E1C8',
    midHex: '#A6633C',
    darkHex: '#33180A',
    bandHex: 'rgba(245, 225, 200, 0.42)',
    textureKind: 'banded-storm',
    track: 'systems',
    trackLabel: 'Reliability & Drift',
    shortLabel: 'Drift & Reliability',
    equationCue: 'D_KL(P_live ‖ P_train) > τ',
    planetClass: 'Banded Storm Gas Giant',
    globeSize: 58,
    orbitIndex: 4,
    orbitTiltDeg: -3.5,
    eccentricity: 0.022,
    baseAngle: 1.15,
    speed: 0.068,
    plotCaption: 'Live distribution shifting across training baseline P_train',
    plotAlternateCaption: 'Threshold τ trigger flagging recalibration windows',
    conciseSummary: 'Tracking covariate shift, concept drift, and silent decay in deployed pipelines.',
    conciseNote: 'Pairs lightweight statistical drift tests with targeted model recalibration.',
  },
  // 06 — Second largest pale-gold ringed giant
  'robust-explainable-ai': {
    toneClass: 'folio-tone-champagne',
    waveHex: '#E9D28A',
    rimHex: '#FEF3C7',
    coreHex: '#FAF0CE',
    midHex: '#B89B5E',
    darkHex: '#3D2E14',
    bandHex: 'rgba(250, 240, 206, 0.36)',
    textureKind: 'pale-ringed',
    track: 'systems',
    trackLabel: 'Explainability & Defense',
    shortLabel: 'Robust XAI',
    equationCue: 'ϕ_i(f, x)  |  ‖δ‖_p ≤ ε',
    planetClass: 'Ringed Pale-Gold Giant',
    globeSize: 50,
    hasRing: true,
    ringStyle: 'wide',
    ringTiltDeg: -18,
    ringHex: 'rgba(239, 219, 168, 0.78)',
    ringOuterHex: 'rgba(196, 172, 122, 0.44)',
    orbitIndex: 5,
    orbitTiltDeg: -3.9,
    eccentricity: 0.024,
    baseAngle: 4.02,
    speed: 0.052,
    plotCaption: 'Shapley feature attributions shifting across decision boundaries',
    plotAlternateCaption: 'Adversarial ε-perturbation band testing rank stability',
    conciseSummary: 'Building explanations that stay faithful and stable under noisy or adversarial inputs.',
    conciseNote: 'Checks attribution consistency when small input perturbations target high-impact features.',
  },
  // 07 — Tilted cyan ice giant with delicate steep ring
  'statistical-learning': {
    toneClass: 'folio-tone-icecyan',
    waveHex: '#67E8F9',
    rimHex: '#CFFAFE',
    coreHex: '#E6FBFE',
    midHex: '#5AA8B8',
    darkHex: '#163C47',
    bandHex: 'rgba(207, 250, 254, 0.34)',
    textureKind: 'cyan-ice',
    track: 'core-math',
    trackLabel: 'Uncertainty Theory',
    shortLabel: 'Conformal Stats',
    equationCue: 'P(Y ∈ C_α(X)) ≥ 1 − α',
    planetClass: 'Tilted Cyan Ice Giant',
    globeSize: 44,
    hasRing: true,
    ringStyle: 'narrow',
    ringTiltDeg: 74,
    ringHex: 'rgba(207, 250, 254, 0.48)',
    ringOuterHex: 'rgba(165, 243, 252, 0.22)',
    orbitIndex: 6,
    orbitTiltDeg: -3.0,
    eccentricity: 0.02,
    baseAngle: 2.55,
    speed: 0.038,
    plotCaption: 'Conformal set C_α(X) flexing to preserve coverage guarantee',
    plotAlternateCaption: 'Adaptive α-quantile interval tightening under calibration',
    conciseSummary: 'Finite-sample uncertainty bounds and calibrated prediction sets without normality assumptions.',
    conciseNote: 'Focuses on distribution-free coverage stability under noisy real-world tabular data.',
  },
  // 08 — Outermost deep-azure ice giant
  'genai-retrieval': {
    toneClass: 'folio-tone-indigo',
    waveHex: '#60A5FA',
    rimHex: '#BFDBFE',
    coreHex: '#93C5FD',
    midHex: '#214EA8',
    darkHex: '#07143A',
    bandHex: 'rgba(191, 219, 254, 0.38)',
    textureKind: 'azure-ice',
    track: 'systems',
    trackLabel: 'Grounded Retrieval',
    shortLabel: 'Hybrid RAG',
    equationCue: 'RRF(d) = Σ 1 / (k + r_i(d))',
    planetClass: 'Deep-Azure Ice Giant',
    globeSize: 42,
    orbitIndex: 7,
    orbitTiltDeg: -2.4,
    eccentricity: 0.018,
    baseAngle: 5.82,
    speed: 0.028,
    plotCaption: 'Dense semantic + BM25 signals fusing via reciprocal rank fusion',
    plotAlternateCaption: 'Citation grounding packets routing to final verified answer',
    conciseSummary: 'Hybrid dense-plus-lexical retrieval designed for low-hallucination grounded synthesis.',
    conciseNote: 'Benchmarks rank-fusion weighting, reranker recall, and citation faithfulness.',
  },
};

export const FALLBACK_CELESTIAL_META: CelestialTopicMeta = CELESTIAL_META['optimization-in-ml'];

/* =====================================================================
   PROCEDURAL NASA-STYLE PLANETARY & SOLAR SURFACE TEXTURE CACHE
   Generated once offscreen so all planets render crisply at 60fps offline
   ===================================================================== */

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq, seed + i * 19.3);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

const PLANET_TEX_CACHE = new Map<string, HTMLCanvasElement>();

export function getPlanetSurfaceCanvas(meta: CelestialTopicMeta): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${meta.textureKind}-${meta.midHex}-${meta.coreHex}`;
  const cached = PLANET_TEX_CACHE.get(key);
  if (cached) return cached;

  const w = 192;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const coreRgb = parseHexRgb(meta.coreHex);
  const midRgb = parseHexRgb(meta.midHex);
  const darkRgb = parseHexRgb(meta.darkHex);
  const rimRgb = parseHexRgb(meta.rimHex);
  const seed = meta.orbitIndex * 11.7 + 3.1;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (v - 0.5) * Math.PI;
    const polarCap = Math.pow(Math.abs(Math.sin(lat)), 6.0);

    for (let x = 0; x < w; x++) {
      // Seamless horizontal wrapping in cylinder noise space
      const u = x / w;
      const theta = u * Math.PI * 2;
      const nx = Math.cos(theta) * 1.9 + 4.0;
      const nz = Math.sin(theta) * 1.9 + 4.0;

      let rgb: [number, number, number];
      if (meta.textureKind === 'cratered') {
        const relief = fbm(nx * 2.9, v * 5.8 + nz * 1.2, seed, 5);
        const maria = fbm(nx * 1.2, v * 2.8 + nz * 0.5, seed + 5.7, 3);
        const baseMix = relief * 0.64 + maria * 0.36;
        rgb =
          baseMix > 0.53
            ? mixRgb(midRgb, coreRgb, (baseMix - 0.53) / 0.47)
            : mixRgb(darkRgb, midRgb, baseMix / 0.53);
        const pit = smoothNoise(nx * 9.5, v * 18.0 + nz * 3.4, seed + 29.4);
        if (pit < 0.24) rgb = mixRgb(rgb, darkRgb, (0.24 - pit) * 2.7);
        else if (pit > 0.8) rgb = mixRgb(rgb, rimRgb, (pit - 0.8) * 2.1);
      } else if (meta.textureKind === 'cloud-amber') {
        const swirl = fbm(nx * 1.5, v * 4.4 + nz * 0.6, seed, 4);
        const chevron = Math.sin((v * 9.5 + Math.cos(theta) * 0.28 + swirl * 1.9) * Math.PI * 0.5) * 0.5 + 0.5;
        const haze = fbm(nx * 2.6, v * 11.0, seed + 9.3, 3);
        const tone = chevron * 0.66 + haze * 0.34;
        rgb = tone > 0.52 ? mixRgb(midRgb, coreRgb, (tone - 0.52) / 0.48) : mixRgb(darkRgb, midRgb, tone / 0.52);
        rgb = mixRgb(rgb, [255, 244, 214], polarCap * 0.35);
      } else if (meta.textureKind === 'ocean-clouds') {
        const land = fbm(nx * 1.75, v * 4.1 + nz * 0.9, seed + 3.4, 5);
        const cloud = fbm(nx * 2.4 + 2.5, v * 5.2 + nz * 1.1, seed + 17.5, 4);
        if (land > 0.535) {
          const elev = (land - 0.535) / 0.465;
          const forest: [number, number, number] = [48, 128, 72];
          const arid: [number, number, number] = [176, 154, 102];
          const coast: [number, number, number] = [74, 158, 92];
          rgb = elev > 0.42 ? mixRgb(forest, arid, (elev - 0.42) * 1.45) : mixRgb(coast, forest, elev / 0.42);
        } else {
          const depth = land / 0.535;
          rgb = mixRgb(darkRgb, midRgb, 0.22 + depth * 0.85);
          if (depth > 0.86) rgb = mixRgb(rgb, [46, 178, 212], (depth - 0.86) * 3.8);
        }
        if (cloud > 0.53) {
          rgb = mixRgb(rgb, [248, 252, 255], Math.min(0.88, (cloud - 0.53) * 2.4));
        }
        rgb = mixRgb(rgb, [242, 248, 255], Math.pow(Math.abs(Math.sin(lat)), 5.4) * 0.86);
      } else if (meta.textureKind === 'rust-desert') {
        const terrain = fbm(nx * 2.4, v * 4.8 + nz * 1.0, seed, 5);
        const basalt = fbm(nx * 1.25 + 1.4, v * 2.9 + nz * 0.7, seed + 13.1, 3);
        const dustMix = terrain * 0.65 + basalt * 0.35;
        rgb =
          dustMix > 0.56
            ? mixRgb(midRgb, coreRgb, (dustMix - 0.56) / 0.44)
            : mixRgb(darkRgb, midRgb, dustMix / 0.56);
        const canyon = smoothNoise(nx * 6.5, v * 12.0 + nz * 2.1, seed + 4.8);
        if (canyon < 0.22) rgb = mixRgb(rgb, [74, 24, 10], (0.22 - canyon) * 2.4);
        rgb = mixRgb(rgb, [252, 245, 238], Math.pow(Math.abs(Math.sin(lat)), 9.5) * 0.88);
      } else if (meta.textureKind === 'banded-storm') {
        const warp = fbm(nx * 1.25, v * 7.2 + nz * 0.45, seed, 4);
        const bands = Math.sin((v * 18.0 + warp * 2.6) * Math.PI * 0.5) * 0.5 + 0.5;
        const micro = fbm(nx * 2.8, v * 20.0, seed + 7.1, 3);
        const tone = bands * 0.72 + micro * 0.28;
        if (tone > 0.66) {
          rgb = mixRgb([214, 166, 120], coreRgb, (tone - 0.66) / 0.34);
        } else if (tone > 0.36) {
          rgb = mixRgb(midRgb, [224, 178, 128], (tone - 0.36) / 0.3);
        } else {
          rgb = mixRgb(darkRgb, midRgb, tone / 0.36);
        }
        // Signature warm reddish-terracotta anticyclonic storm oval
        const du = ((u - 0.34 + 1.5) % 1) - 0.5;
        const dv = v - 0.63;
        const storm = Math.exp(-(du * du * 210 + dv * dv * 880));
        rgb = mixRgb(rgb, [196, 78, 42], storm * 0.92);
        const stormEye = Math.exp(-(du * du * 700 + dv * dv * 2600));
        rgb = mixRgb(rgb, [238, 142, 92], stormEye * 0.45);
      } else if (meta.textureKind === 'pale-ringed') {
        const warp = fbm(nx * 0.95, v * 6.0 + nz * 0.35, seed, 3);
        const bands = Math.sin((v * 15.0 + warp * 1.35) * Math.PI * 0.5) * 0.5 + 0.5;
        const fine = fbm(nx * 1.8, v * 14.0, seed + 4.4, 2);
        const tone = bands * 0.74 + fine * 0.26;
        rgb = tone > 0.5 ? mixRgb(midRgb, coreRgb, (tone - 0.5) / 0.5) : mixRgb(darkRgb, midRgb, tone / 0.5);
        rgb = mixRgb(rgb, [140, 126, 98], polarCap * 0.42);
      } else if (meta.textureKind === 'cyan-ice') {
        const smooth = fbm(nx * 0.8, v * 3.8 + nz * 0.25, seed, 3);
        const band = Math.sin((v * 6.5 + smooth * 0.8) * Math.PI * 0.5) * 0.5 + 0.5;
        rgb = mixRgb(darkRgb, mixRgb(midRgb, coreRgb, 0.35 + band * 0.55), 0.58 + smooth * 0.38);
        rgb = mixRgb(rgb, [224, 250, 255], polarCap * 0.32);
      } else {
        // Deep-azure outer ice giant with methane cirrus streaks & dark vortex oval
        const warp = fbm(nx * 1.35, v * 6.4 + nz * 0.45, seed, 4);
        const bands = Math.sin((v * 13.0 + warp * 1.9) * Math.PI * 0.5) * 0.5 + 0.5;
        rgb = bands > 0.55 ? mixRgb(midRgb, coreRgb, (bands - 0.55) / 0.45) : mixRgb(darkRgb, midRgb, bands / 0.55);
        const cirrus = smoothNoise(nx * 3.2, v * 19.0 + warp * 1.1, seed + 2.4);
        if (cirrus > 0.69) rgb = mixRgb(rgb, [232, 246, 255], Math.min(0.85, (cirrus - 0.69) * 2.5));
        const du = ((u - 0.58 + 1.5) % 1) - 0.5;
        const dv = v - 0.56;
        const vortex = Math.exp(-(du * du * 300 + dv * dv * 1150));
        rgb = mixRgb(rgb, [10, 24, 72], vortex * 0.78);
      }

      const idx = (y * w + x) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  PLANET_TEX_CACHE.set(key, canvas);
  return canvas;
}

let SOLAR_TEX_CACHE: HTMLCanvasElement | null = null;

export function getSolarSurfaceCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (SOLAR_TEX_CACHE) return SOLAR_TEX_CACHE;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const radius = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / radius;
      const dy = (y - cy) / radius;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) {
        const idx = (y * size + x) * 4;
        data[idx + 3] = 0;
        continue;
      }

      // Authentic Eddington limb darkening: cos(theta) = sqrt(1 - r^2)
      const mu = Math.sqrt(Math.max(0, 1 - dist * dist));
      const limb = 0.28 + 0.72 * Math.pow(mu, 0.48);

      // Multi-scale turbulent SDO-like solar granulation & plasma filaments
      const gran1 = fbm(dx * 5.8 + 10, dy * 5.8 + 10, 11.4, 4);
      const gran2 = fbm(dx * 13.5 + 22, dy * 13.5 + 22, 31.7, 3);
      const filament = smoothNoise(dx * 9.0 + gran1 * 2.2, dy * 9.0 - gran1 * 2.2, 5.9);
      const intensity = Math.max(
        0,
        Math.min(1, (gran1 * 0.44 + gran2 * 0.36 + filament * 0.26) * limb * 1.24)
      );

      // Incandescent white-gold core -> amber plasma -> burnt-orange solar limb
      let rgb: [number, number, number];
      if (intensity > 0.72) {
        rgb = mixRgb([255, 224, 130], [255, 253, 240], (intensity - 0.72) / 0.28);
      } else if (intensity > 0.42) {
        rgb = mixRgb([238, 128, 22], [255, 224, 130], (intensity - 0.42) / 0.30);
      } else {
        rgb = mixRgb([122, 34, 4], [238, 128, 22], intensity / 0.42);
      }

      // Two subtle dark active-region sunspot pores
      const sp1 = Math.exp(-(((dx + 0.24) ** 2 + (dy - 0.14) ** 2) * 190));
      const sp2 = Math.exp(-(((dx - 0.28) ** 2 + (dy + 0.21) ** 2) * 260));
      rgb = mixRgb(rgb, [74, 18, 2], Math.min(0.75, (sp1 + sp2) * 0.85));

      const idx = (y * size + x) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  SOLAR_TEX_CACHE = canvas;
  return canvas;
}

/**
 * Helper to draw a textured planet sphere with dynamic sun-facing terminator,
 * Rayleigh atmospheric glow, and optional split Cassini-division rings.
 */
export function drawTexturedPlanetOnCtx(
  ctx: CanvasRenderingContext2D,
  meta: CelestialTopicMeta,
  x: number,
  y: number,
  radius: number,
  lightAngleRad: number,
  phaseShift: number,
  layer: 'all' | 'back-ring' | 'body' | 'front-ring' = 'all'
) {
  const ringTilt = ((meta.ringTiltDeg ?? -18) * Math.PI) / 180;
  const isNarrow = meta.ringStyle === 'narrow';
  const rxOuter = radius * (isNarrow ? 1.72 : 2.26);
  const ryOuter = radius * (isNarrow ? 0.34 : 0.58);
  const rxInner = radius * (isNarrow ? 1.54 : 1.4);
  const ryInner = radius * (isNarrow ? 0.3 : 0.36);

  const drawRingHalf = (front: boolean) => {
    if (!meta.hasRing) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ringTilt);
    const start = front ? 0 : Math.PI;
    const end = front ? Math.PI : Math.PI * 2;

    if (isNarrow) {
      // Delicate steeply tilted ice ring
      ctx.beginPath();
      ctx.ellipse(0, 0, rxOuter, ryOuter, 0, start, end);
      ctx.strokeStyle = meta.ringHex ?? meta.rimHex;
      ctx.lineWidth = Math.max(1.2, radius * 0.055);
      ctx.globalAlpha = front ? 0.62 : 0.34;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, rxInner, ryInner, 0, start, end);
      ctx.strokeStyle = meta.ringOuterHex ?? 'rgba(180,235,245,0.28)';
      ctx.lineWidth = Math.max(0.8, radius * 0.035);
      ctx.globalAlpha = front ? 0.45 : 0.25;
      ctx.stroke();
    } else {
      // Outer A dust ring
      ctx.beginPath();
      ctx.ellipse(0, 0, rxOuter, ryOuter, 0, start, end);
      ctx.strokeStyle = meta.ringOuterHex ?? 'rgba(210,190,145,0.4)';
      ctx.lineWidth = Math.max(2.2, radius * 0.16);
      ctx.globalAlpha = front ? 0.85 : 0.5;
      ctx.stroke();

      // Crisp Cassini Division gap
      ctx.beginPath();
      ctx.ellipse(0, 0, rxOuter * 0.85, ryOuter * 0.85, 0, start, end);
      ctx.strokeStyle = 'rgba(3, 4, 10, 0.82)';
      ctx.lineWidth = Math.max(1.2, radius * 0.075);
      ctx.globalAlpha = 0.85;
      ctx.stroke();

      // Luminous main B ring band
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        (rxInner + rxOuter * 0.78) * 0.5,
        (ryInner + ryOuter * 0.78) * 0.5,
        0,
        start,
        end
      );
      ctx.strokeStyle = meta.ringHex ?? meta.rimHex;
      ctx.lineWidth = Math.max(2.8, radius * 0.21);
      ctx.globalAlpha = front ? 0.96 : 0.6;
      ctx.stroke();
    }
    ctx.restore();
  };

  if (layer === 'all' || layer === 'back-ring') drawRingHalf(false);

  if (layer === 'all' || layer === 'body') {
    ctx.save();

    // Soft atmospheric Rayleigh scattering halo around sunlit planet limb
    const halo = ctx.createRadialGradient(
      x + Math.cos(lightAngleRad) * radius * 0.28,
      y + Math.sin(lightAngleRad) * radius * 0.28,
      radius * 0.65,
      x,
      y,
      radius * 1.48
    );
    halo.addColorStop(0, `${meta.waveHex}58`);
    halo.addColorStop(0.55, `${meta.waveHex}1E`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Defensive dashed orbit shield for Robust XAI
    if (meta.hasShield) {
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.arc(x, y, radius * 1.32, 0, Math.PI * 2);
      ctx.strokeStyle = `${meta.rimHex}82`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // Clip to planet sphere & sample rotating procedural surface texture
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();

    const tex = getPlanetSurfaceCanvas(meta);
    if (tex) {
      const span = radius * 4;
      const offset = ((phaseShift % 1) + 1) % 1;
      const drawX = x - radius - offset * radius * 2;
      ctx.drawImage(tex, drawX, y - radius, span, radius * 2);
      ctx.drawImage(tex, drawX + span, y - radius, span, radius * 2);
    } else {
      const fallbackGrad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      fallbackGrad.addColorStop(0, meta.coreHex);
      fallbackGrad.addColorStop(0.6, meta.midHex);
      fallbackGrad.addColorStop(1, meta.darkHex);
      ctx.fillStyle = fallbackGrad;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    // Physically grounded day/night terminator facing the sun angle
    const lx = x + Math.cos(lightAngleRad) * radius * 0.92;
    const ly = y + Math.sin(lightAngleRad) * radius * 0.92;
    const nx = x - Math.cos(lightAngleRad) * radius * 1.05;
    const ny = y - Math.sin(lightAngleRad) * radius * 1.05;
    const term = ctx.createLinearGradient(lx, ly, nx, ny);
    term.addColorStop(0, 'rgba(255, 250, 232, 0.24)');
    term.addColorStop(0.28, 'rgba(255, 255, 255, 0.04)');
    term.addColorStop(0.54, 'rgba(3, 4, 12, 0.42)');
    term.addColorStop(0.84, 'rgba(1, 2, 7, 0.88)');
    term.addColorStop(1, 'rgba(0, 1, 5, 0.96)');
    ctx.fillStyle = term;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    // Specular sunlit atmospheric crescent rim highlight
    const rimGrad = ctx.createRadialGradient(
      x + Math.cos(lightAngleRad) * radius * 0.58,
      y + Math.sin(lightAngleRad) * radius * 0.58,
      radius * 0.42,
      x,
      y,
      radius * 1.02
    );
    rimGrad.addColorStop(0, 'rgba(255,255,255,0)');
    rimGrad.addColorStop(0.8, 'rgba(255,255,255,0)');
    rimGrad.addColorStop(1, `${meta.rimHex}B5`);
    ctx.fillStyle = rimGrad;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    ctx.restore();
  }

  if (layer === 'all' || layer === 'front-ring') drawRingHalf(true);
}

interface BrightStar {
  x: number;
  y: number;
  r: number;
  color: string;
  opacity: number;
  delay: string;
  dur: string;
}

const STAR_COLORS = ['#FFFFFF', '#F8FAFC', '#DBEAFE', '#FEF3C7', '#E2E8F0'];

const CALM_STARS: BrightStar[] = Array.from({ length: 84 }, (_, i) => ({
  x: ((i * 31.17 + 5.3) % 98) + 1,
  y: ((i * 47.71 + 11.1) % 96) + 2,
  r: i % 13 === 0 ? 1.5 : i % 5 === 0 ? 1.05 : 0.65,
  color: STAR_COLORS[i % STAR_COLORS.length],
  opacity: i % 11 === 0 ? 0.9 : i % 3 === 0 ? 0.62 : 0.36,
  delay: `${((i * 0.43) % 5.0).toFixed(2)}s`,
  dur: `${(3.2 + (i % 5) * 0.9).toFixed(2)}s`,
}));

const QUIET_SPARKLES = [
  { x: 10, y: 18, size: 7.5, color: '#FEF3C7', delay: '0.4s', dur: '4.2s' },
  { x: 84, y: 16, size: 8.2, color: '#E0F2FE', delay: '1.6s', dur: '4.6s' },
  { x: 92, y: 72, size: 6.5, color: '#FFFBEB', delay: '2.4s', dur: '4.0s' },
  { x: 14, y: 80, size: 6.8, color: '#DBEAFE', delay: '0.9s', dur: '4.8s' },
];

/**
 * Calm deep-obsidian starfield backdrop for the compact Observatory page & mobile sky strip.
 */
export const DeepSpaceBackdrop: React.FC<{
  tintHex?: string;
  dense?: boolean;
  animated?: boolean;
}> = ({ tintHex = '#F5C76B', dense = false, animated = true }) => {
  const starGlowId = `starGlow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="celestial-nebula-a"
        style={{
          background: `radial-gradient(ellipse 62% 38% at 50% 42%, ${tintHex}18 0%, rgba(245,199,107,0.06) 44%, transparent 74%)`,
        }}
      />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <filter id={starGlowId} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="0.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {CALM_STARS.map((s, idx) => (
          <circle
            key={idx}
            cx={s.x}
            cy={s.y}
            r={dense ? s.r * 0.2 : s.r * 0.17}
            fill={s.color}
            opacity={s.opacity}
            className={animated ? 'celestial-star-twinkle' : undefined}
            style={{ animationDelay: s.delay, animationDuration: s.dur }}
          />
        ))}

        {QUIET_SPARKLES.map((sp, idx) => {
          const s = sp.size * 0.19;
          return (
            <g
              key={`sp-${idx}`}
              transform={`translate(${sp.x} ${sp.y})`}
              filter={`url(#${starGlowId})`}
              className={animated ? 'celestial-sparkle-twinkle' : undefined}
              style={{ animationDelay: sp.delay, animationDuration: sp.dur }}
            >
              <path
                d={`M 0 ${-s} L ${s * 0.13} ${-s * 0.13} L ${s} 0 L ${s * 0.13} ${s * 0.13} L 0 ${s} L ${-s * 0.13} ${s * 0.13} L ${-s} 0 L ${-s * 0.13} ${-s * 0.13} Z`}
                fill={sp.color}
              />
              <circle cx="0" cy="0" r={s * 0.18} fill="#FFFFFF" />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * High-DPI Canvas-rendered NASA-style planet globe (reused across Observatory & mobile strip).
 */
export const SolarSystemGlobe: React.FC<{
  meta: CelestialTopicMeta;
  size: number;
  lightAngleDeg?: number;
  spin?: boolean;
  className?: string;
}> = ({ meta, size, lightAngleDeg = -32, spin = false, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pad = Math.ceil(size * 0.78);
  const padY = meta.hasRing && meta.ringStyle === 'narrow' ? pad : Math.ceil(size * 0.52);
  const boxW = size + pad * 2;
  const boxH = size + padY * 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(
      window.devicePixelRatio || 1,
      document.documentElement.dataset.perfTier === 'lite'
        ? 1
        : document.documentElement.dataset.perfTier === 'balanced'
          ? 1.25
          : 2
    );
    canvas.width = Math.ceil(boxW * dpr);
    canvas.height = Math.ceil(boxH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = boxW * 0.5;
    const cy = boxH * 0.5;
    const radius = size * 0.5;
    const lightRad = (lightAngleDeg * Math.PI) / 180;
    let rafId = 0;
    let disposed = false;
    let inView = true;
    let phase = meta.orbitIndex * 0.17;
    let lastTime = performance.now();

    const draw = (dt: number) => {
      if (spin) phase = (phase + dt * 0.032) % 1;
      ctx.clearRect(0, 0, boxW, boxH);
      drawTexturedPlanetOnCtx(ctx, meta, cx, cy, radius, lightRad, phase, 'all');
    };

    draw(0);
    if (!spin) return;

    const minFrameGap =
      document.documentElement.dataset.perfTier === 'lite'
        ? 45
        : document.documentElement.dataset.perfTier === 'balanced'
          ? 24
          : 0;

    const shouldRun = () => inView && !document.hidden && !disposed;
    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    const tick = (now: number) => {
      rafId = 0;
      if (!shouldRun()) return;
      if (minFrameGap > 0 && now - lastTime < minFrameGap) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      draw(dt);
      rafId = requestAnimationFrame(tick);
    };
    const startLoop = () => {
      if (rafId || !shouldRun()) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const obs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
              if (shouldRun()) startLoop();
              else stopLoop();
            },
            { rootMargin: '120px 0px' }
          )
        : null;
    obs?.observe(canvas);

    const onVisibility = () => {
      if (shouldRun()) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      obs?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [meta, size, lightAngleDeg, spin, boxW, boxH]);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute"
        style={{ width: boxW, height: boxH }}
      />
    </span>
  );
};

/**
 * Compact interactive scientific SVG plot tailored for the single-screen Observatory page.
 */
export const ObservatoryLivePlot: React.FC<{
  id: string;
  accent: string;
  animate: boolean;
  speed: number;
  altMode: boolean;
}> = ({ id, accent, animate, speed, altMode }) => {
  const dur = (base: number) => `${(base / speed).toFixed(2)}s`;

  switch (id) {
    case 'optimization-in-ml':
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <line x1="28" y1="146" x2="394" y2="146" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <line x1="28" y1="96" x2="394" y2="96" stroke="rgba(255,255,255,0.07)" strokeWidth="1" strokeDasharray="4 5" />
          <line x1="28" y1="20" x2="28" y2="148" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <path
            d="M 32 34 C 110 156, 178 156, 224 88 C 272 20, 336 138, 390 42"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2.4"
          />
          {altMode && (
            <path
              d="M 32 66 C 122 126, 184 114, 224 88 C 266 60, 332 94, 390 66"
              fill="none"
              stroke="#60A5FA"
              strokeOpacity="0.68"
              strokeWidth="1.9"
              strokeDasharray="6 5"
              className={animate ? 'orbital-dash-flow' : undefined}
            />
          )}
          <path
            d="M 46 50 C 116 132, 166 124, 224 88 C 280 52, 326 96, 376 54"
            fill="none"
            stroke={accent}
            strokeWidth="3.2"
            strokeLinecap="round"
            className={animate ? 'orbital-dash-flow' : undefined}
          />
          <circle cx="224" cy="88" r="6.5" fill="#34D399" />
          {animate && (
            <circle r="6" fill="#FFFFFF" stroke={accent} strokeWidth="2.4">
              <animateMotion
                dur={dur(3.8)}
                repeatCount="indefinite"
                path="M 46 50 C 116 132, 166 124, 224 88 C 280 52, 326 96, 376 54"
              />
            </circle>
          )}
          <text x="224" y="68" textAnchor="middle" fill="#6EE7B7" fontSize="11.5" fontWeight="700" fontFamily="monospace">
            θ*
          </text>
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'Hessian Curvature Envelope' : 'Loss Trajectory L(θ)'}
          </text>
        </svg>
      );
    case 'activation-functions':
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <line x1="28" y1="108" x2="392" y2="108" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
          <line x1="210" y1="18" x2="210" y2="152" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
          <path
            d="M 32 108 C 102 108, 146 138, 210 108 C 274 78, 324 34, 388 26"
            fill="none"
            stroke={accent}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M 32 108 C 122 108, 166 122, 210 82 C 252 44, 308 48, 388 48"
            fill="none"
            stroke={altMode ? '#38BDF8' : '#F472B6'}
            strokeOpacity={altMode ? '0.92' : '0.68'}
            strokeWidth={altMode ? '2.6' : '2'}
            strokeDasharray="6 5"
            className={animate ? 'orbital-dash-flow' : undefined}
          />
          {animate && (
            <circle r="6" fill="#FFFDF8" stroke={accent} strokeWidth="2.4">
              <animateMotion
                dur={dur(3.2)}
                repeatCount="indefinite"
                path="M 32 108 C 102 108, 146 138, 210 108 C 274 78, 324 34, 388 26"
              />
            </circle>
          )}
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'Derivative ∂σ/∂x' : 'Smooth Activation σ_k(x)'}
          </text>
        </svg>
      );
    case 'cryptographic-hash-ml':
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <line x1="28" y1="88" x2="392" y2="88" stroke="#F5C76B" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="6 5" />
          {[42, 74, 106, 138, 170, 202, 234, 266, 298, 330, 362, 390].map((x, idx) => {
            const base = altMode ? [70, 82, 60, 78, 66, 86, 72, 80, 64, 78, 68, 76] : [48, 92, 64, 108, 42, 102, 74, 112, 56, 86, 68, 98];
            const h = base[idx];
            return (
              <rect
                key={x}
                x={x - 9}
                y={146 - h}
                width="14"
                height={h}
                rx="3.5"
                fill={idx % 3 === 0 ? '#F5C76B' : accent}
                fillOpacity={idx % 2 === 0 ? 0.92 : 0.6}
                className={animate ? 'orbital-eq-bar' : undefined}
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: '50% 100%',
                  animationDelay: `${(idx * 0.12).toFixed(2)}s`,
                  animationDuration: dur(1.25 + (idx % 4) * 0.22),
                }}
              />
            );
          })}
          <line x1="24" y1="146" x2="396" y2="146" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'Uniform Target ΔBit ≈ 0.50' : 'SHA-256 Avalanche Spectrum'}
          </text>
        </svg>
      );
    case 'quantum-machine-learning':
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <ellipse cx="210" cy="84" rx="126" ry="42" fill="none" stroke={accent} strokeOpacity="0.52" strokeWidth="1.8" />
          <ellipse
            cx="210"
            cy="84"
            rx="114"
            ry="38"
            fill="none"
            stroke="#F472B6"
            strokeOpacity="0.48"
            strokeWidth="1.6"
            transform="rotate(24 210 84)"
          />
          {altMode && (
            <ellipse
              cx="210"
              cy="84"
              rx="114"
              ry="38"
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              transform="rotate(-24 210 84)"
            />
          )}
          <circle cx="210" cy="84" r="12" fill={accent} className={animate ? 'orbital-core-breathe' : undefined} />
          <circle cx="210" cy="84" r="5" fill="#FFFFFF" />
          {animate && (
            <>
              <circle r="6" fill="#F5C76B">
                <animateMotion dur={dur(3.6)} repeatCount="indefinite" path="M 84 84 A 126 42 0 1 0 336 84 A 126 42 0 1 0 84 84" />
              </circle>
              <circle r="5" fill="#F472B6">
                <animateMotion dur={dur(2.9)} repeatCount="indefinite" path="M 336 84 A 126 42 0 1 1 84 84 A 126 42 0 1 1 336 84" />
              </circle>
            </>
          )}
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'Entanglement Interference' : 'Variational State |ψ(θ)⟩'}
          </text>
        </svg>
      );
    case 'ml-drift-reliability':
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <line x1="28" y1="146" x2="392" y2="146" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <path
            d="M 34 146 C 92 146, 120 26, 162 26 C 204 26, 232 146, 290 146"
            fill="rgba(255,255,255,0.07)"
            stroke="rgba(255,255,255,0.52)"
            strokeWidth="2.1"
          />
          {altMode && (
            <line x1="210" y1="22" x2="210" y2="148" stroke="#F5C76B" strokeWidth="1.8" strokeDasharray="5 4" />
          )}
          <g className={animate ? 'orbital-drift-shift' : undefined} style={{ animationDuration: dur(3.6) }}>
            <path
              d="M 134 146 C 192 146, 220 32, 262 32 C 304 32, 332 146, 390 146"
              fill={`${accent}28`}
              stroke={accent}
              strokeWidth="3"
            />
          </g>
          <text x="162" y="18" textAnchor="middle" fill="#CBD5E1" fontSize="10.5" fontFamily="monospace">P_train</text>
          <text x="278" y="24" textAnchor="middle" fill={accent} fontSize="10.5" fontFamily="monospace">P_live</text>
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'Threshold τ Alert Boundary' : 'D_KL(P_live ‖ P_train)'}
          </text>
        </svg>
      );
    case 'robust-explainable-ai':
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <line x1="210" y1="20" x2="210" y2="146" stroke="rgba(255,255,255,0.24)" strokeWidth="1.4" />
          {altMode && (
            <rect x="176" y="20" width="68" height="126" fill="rgba(251,113,133,0.12)" stroke="#FB7185" strokeOpacity="0.4" strokeDasharray="4 4" />
          )}
          {[
            { y: 28, w: 122, dir: 1, color: accent },
            { y: 58, w: 90, dir: -1, color: '#F5C76B' },
            { y: 88, w: 108, dir: 1, color: '#F472B6' },
            { y: 118, w: 66, dir: -1, color: '#38BDF8' },
          ].map((bar, idx) => (
            <rect
              key={bar.y}
              x={bar.dir > 0 ? 210 : 210 - bar.w}
              y={bar.y}
              width={bar.w}
              height="16"
              rx="4"
              fill={bar.color}
              fillOpacity="0.9"
              className={animate ? 'orbital-shap-bar' : undefined}
              style={{
                transformBox: 'fill-box',
                transformOrigin: bar.dir > 0 ? '0% 50%' : '100% 50%',
                animationDelay: `${idx * 0.22}s`,
                animationDuration: dur(2.4),
              }}
            />
          ))}
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'ε-Perturbation Stability Band' : 'Attribution ϕ_i(f, x)'}
          </text>
        </svg>
      );
    case 'statistical-learning':
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <line x1="28" y1="146" x2="392" y2="146" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <path
            d="M 32 146 C 112 146, 150 26, 210 26 C 270 26, 308 146, 388 146"
            fill={`${accent}28`}
            stroke={accent}
            strokeWidth="3.2"
          />
          <g className={animate ? 'orbital-band-pulse' : undefined} style={{ animationDuration: dur(3.2) }}>
            <line x1={altMode ? 148 : 124} y1="36" x2={altMode ? 148 : 124} y2="146" stroke="#F5C76B" strokeWidth="2.2" strokeDasharray="5 4" />
            <line x1={altMode ? 272 : 296} y1="36" x2={altMode ? 272 : 296} y2="146" stroke="#F5C76B" strokeWidth="2.2" strokeDasharray="5 4" />
            <rect x={altMode ? 148 : 124} y="135" width={altMode ? 124 : 172} height="11" fill="#F5C76B" fillOpacity="0.28" />
          </g>
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'Tight α-Quantile Band' : 'Coverage P(Y ∈ C_α(X)) ≥ 1 − α'}
          </text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 420 184" className="h-auto w-full max-h-[188px]" aria-hidden="true">
          <line x1="88" y1="48" x2="210" y2="86" stroke={accent} strokeWidth="2.4" strokeOpacity="0.78" />
          <line x1="88" y1="124" x2="210" y2="86" stroke="#F5C76B" strokeWidth="2.4" strokeOpacity="0.78" />
          <line x1="210" y1="86" x2="338" y2="86" stroke="#F472B6" strokeWidth="3" />
          <circle cx="88" cy="48" r="12" fill={accent} />
          <circle cx="88" cy="124" r="12" fill="#F5C76B" />
          <circle cx="210" cy="86" r="15" fill="#0B1120" stroke={accent} strokeWidth="2.8" />
          <circle cx="338" cy="86" r="13" fill="#34D399" />
          <text x="88" y="26" textAnchor="middle" fill="#99F6E4" fontSize="10.5" fontFamily="monospace">Dense</text>
          <text x="88" y="150" textAnchor="middle" fill="#FDE68A" fontSize="10.5" fontFamily="monospace">BM25</text>
          <text x="210" y="58" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontFamily="monospace">RRF</text>
          <text x="338" y="60" textAnchor="middle" fill="#6EE7B7" fontSize="10.5" fontFamily="monospace">Cited</text>
          {animate && (
            <>
              <circle r="5" fill="#FFFFFF">
                <animateMotion dur={dur(1.9)} repeatCount="indefinite" path="M 88 48 L 210 86 L 338 86" />
              </circle>
              <circle r="5" fill="#FDE68A">
                <animateMotion dur={dur(2.2)} begin="0.55s" repeatCount="indefinite" path="M 88 124 L 210 86 L 338 86" />
              </circle>
            </>
          )}
          <text x="210" y="172" textAnchor="middle" fill="#B8C1D6" fontSize="11" fontFamily="monospace">
            {altMode ? 'Citation Verification Trace' : 'Hybrid Dense + BM25 Fusion'}
          </text>
        </svg>
      );
  }
};
