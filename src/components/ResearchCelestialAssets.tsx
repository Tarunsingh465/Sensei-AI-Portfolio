import React, { useEffect, useId, useRef } from 'react';
import type { ResearchTrack } from './ResearchOrbitalLab';

export type PlanetTextureKind =
  | 'rocky'
  | 'ocean'
  | 'gas-giant'
  | 'biosphere'
  | 'violet-ringed'
  | 'citadel'
  | 'ice'
  | 'binary';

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
  'optimization-in-ml': {
    toneClass: 'folio-tone-rose',
    waveHex: '#F472B6',
    rimHex: '#FBCFE8',
    coreHex: '#FDE8F1',
    midHex: '#A63A6A',
    darkHex: '#260B18',
    bandHex: 'rgba(255, 224, 178, 0.34)',
    textureKind: 'rocky',
    track: 'core-math',
    trackLabel: 'Core Paper Track',
    shortLabel: 'ML Optimization',
    equationCue: 'min_{θ ∈ ℝᵈ / ℤⁿ}  L(θ) + λΩ(θ)',
    planetClass: 'Inner Terrestrial · Rose-Quartz',
    globeSize: 38,
    orbitIndex: 0,
    orbitTiltDeg: -4.8,
    eccentricity: 0.032,
    baseAngle: 2.28,
    speed: 0.19,
    plotCaption: 'Loss trajectory descending toward global basin θ*',
    plotAlternateCaption: 'Curvature overlay tracing saddle-point escape',
    conciseSummary: 'Comparing continuous gradient curvature against discrete combinatorial formulations in ML.',
    conciseNote: 'Benchmarks convergence speed, stability, and generalization gaps across both regimes.',
  },
  'ml-drift-reliability': {
    toneClass: 'folio-tone-cyan',
    waveHex: '#38BDF8',
    rimHex: '#BAE6FD',
    coreHex: '#E0F2FE',
    midHex: '#12649B',
    darkHex: '#041424',
    bandHex: 'rgba(255, 255, 255, 0.38)',
    textureKind: 'ocean',
    track: 'systems',
    trackLabel: 'Reliability & Drift',
    shortLabel: 'Drift & Reliability',
    equationCue: 'D_KL(P_live ‖ P_train) > τ',
    planetClass: 'Oceanic World · Cerulean',
    globeSize: 42,
    orbitIndex: 1,
    orbitTiltDeg: -3.6,
    eccentricity: 0.025,
    baseAngle: 5.55,
    speed: 0.14,
    plotCaption: 'Live distribution shifting across training baseline P_train',
    plotAlternateCaption: 'Threshold τ trigger flagging recalibration windows',
    conciseSummary: 'Tracking covariate shift, concept drift, and silent decay in deployed pipelines.',
    conciseNote: 'Pairs lightweight statistical drift tests with targeted model recalibration.',
  },
  'activation-functions': {
    toneClass: 'folio-tone-gold',
    waveHex: '#F5C76B',
    rimHex: '#FEF08A',
    coreHex: '#FFF6D6',
    midHex: '#B6722E',
    darkHex: '#2B1605',
    bandHex: 'rgba(255, 240, 196, 0.45)',
    textureKind: 'gas-giant',
    track: 'core-math',
    trackLabel: 'Deep Math Track',
    shortLabel: 'Activation Curves',
    equationCue: 'σ_k(x) = x · Φ(βx)  |  ∂y/∂x',
    planetClass: 'Ringed Amber Gas Giant',
    globeSize: 50,
    hasRing: true,
    ringTiltDeg: -16,
    ringHex: 'rgba(242, 212, 152, 0.72)',
    ringOuterHex: 'rgba(202, 168, 108, 0.42)',
    orbitIndex: 2,
    orbitTiltDeg: -2.8,
    eccentricity: 0.02,
    baseAngle: 0.56,
    speed: 0.105,
    plotCaption: 'Smooth non-monotonic σ(x) with live gradient flow ∂y/∂x',
    plotAlternateCaption: 'Derivative envelope highlighting dead-neuron avoidance',
    conciseSummary: 'Studying smooth, learnable activations that sharpen gradient flow and conditioning.',
    conciseNote: 'Evaluates Jacobian health and convergence across SiLU, GELU, Mish, and rational forms.',
  },
  'statistical-learning': {
    toneClass: 'folio-tone-emerald',
    waveHex: '#34D399',
    rimHex: '#A7F3D0',
    coreHex: '#D1FAE5',
    midHex: '#0F6F56',
    darkHex: '#041C16',
    bandHex: 'rgba(167, 243, 208, 0.34)',
    textureKind: 'biosphere',
    track: 'core-math',
    trackLabel: 'Uncertainty Theory',
    shortLabel: 'Conformal Stats',
    equationCue: 'P(Y ∈ C_α(X)) ≥ 1 − α',
    planetClass: 'Ringed Emerald Biosphere',
    globeSize: 45,
    hasRing: true,
    ringTiltDeg: -11,
    ringHex: 'rgba(134, 239, 172, 0.56)',
    ringOuterHex: 'rgba(74, 180, 140, 0.32)',
    orbitIndex: 3,
    orbitTiltDeg: -4.2,
    eccentricity: 0.022,
    baseAngle: 3.55,
    speed: 0.082,
    plotCaption: 'Conformal set C_α(X) flexing to preserve coverage guarantee',
    plotAlternateCaption: 'Adaptive α-quantile interval tightening under calibration',
    conciseSummary: 'Finite-sample uncertainty bounds and calibrated prediction sets without normality assumptions.',
    conciseNote: 'Focuses on distribution-free coverage stability under noisy real-world tabular data.',
  },
  'quantum-machine-learning': {
    toneClass: 'folio-tone-violet',
    waveHex: '#A78BFA',
    rimHex: '#DDD6FE',
    coreHex: '#F3EEFF',
    midHex: '#59369E',
    darkHex: '#13092A',
    bandHex: 'rgba(221, 214, 254, 0.32)',
    textureKind: 'violet-ringed',
    track: 'frontier',
    trackLabel: 'Quantum ML Future',
    shortLabel: 'Quantum ML',
    equationCue: '|ψ(θ)⟩ = U(θ)|0⟩⊗ⁿ  |  ⟨H⟩_θ',
    planetClass: 'Ringed Violet Exoplanet',
    globeSize: 52,
    hasRing: true,
    ringTiltDeg: 18,
    ringHex: 'rgba(204, 188, 255, 0.66)',
    ringOuterHex: 'rgba(148, 128, 218, 0.36)',
    orbitIndex: 4,
    orbitTiltDeg: -2.2,
    eccentricity: 0.028,
    baseAngle: 1.56,
    speed: 0.064,
    plotCaption: 'Variational qubit phase states orbiting the Bloch core',
    plotAlternateCaption: 'Multi-axis entanglement field easing barren plateaus',
    conciseSummary: 'Exploring parameterized quantum circuits, variational training, and post-classical ML.',
    conciseNote: 'Studies barren-plateau mitigation and hybrid classical-quantum optimization loops.',
  },
  'robust-explainable-ai': {
    toneClass: 'folio-tone-magenta',
    waveHex: '#FB7185',
    rimHex: '#FECDD3',
    coreHex: '#FFE4E6',
    midHex: '#8E283E',
    darkHex: '#22060D',
    bandHex: 'rgba(251, 207, 232, 0.28)',
    textureKind: 'citadel',
    track: 'systems',
    trackLabel: 'Explainability & Defense',
    shortLabel: 'Robust XAI',
    equationCue: 'ϕ_i(f, x)  |  ‖δ‖_p ≤ ε',
    planetClass: 'Ruby-Iron Citadel',
    globeSize: 42,
    hasShield: true,
    orbitIndex: 5,
    orbitTiltDeg: -3.9,
    eccentricity: 0.02,
    baseAngle: 4.18,
    speed: 0.05,
    plotCaption: 'Shapley feature attributions shifting across decision boundaries',
    plotAlternateCaption: 'Adversarial ε-perturbation band testing rank stability',
    conciseSummary: 'Building explanations that stay faithful and stable under noisy or adversarial inputs.',
    conciseNote: 'Checks attribution consistency when small input perturbations target high-impact features.',
  },
  'cryptographic-hash-ml': {
    toneClass: 'folio-tone-indigo',
    waveHex: '#60A5FA',
    rimHex: '#BFDBFE',
    coreHex: '#DBEAFE',
    midHex: '#244A9B',
    darkHex: '#060F24',
    bandHex: 'rgba(191, 219, 254, 0.34)',
    textureKind: 'ice',
    track: 'frontier',
    trackLabel: 'Cryptography & Bitcoin ML',
    shortLabel: 'Crypto Hash ML',
    equationCue: 'H(m ∥ n) < 2²⁵⁶⁻ᵈ  |  ΔBit ≈ 0.50',
    planetClass: 'Outer Ice Giant · Sapphire',
    globeSize: 44,
    hasMoon: true,
    moonHex: '#E5E7EB',
    orbitIndex: 6,
    orbitTiltDeg: -3.1,
    eccentricity: 0.032,
    baseAngle: 0.14,
    speed: 0.038,
    plotCaption: 'SHA-256 avalanche spectrum centered near uniform 0.50 entropy',
    plotAlternateCaption: 'Nonce-space variance mapping pseudo-random search limits',
    conciseSummary: 'Probing learned heuristics and statistical limits across cryptographic hash and nonce spaces.',
    conciseNote: 'Maps where strict avalanche diffusion defeats gradient and pattern-based prediction.',
  },
  'genai-retrieval': {
    toneClass: 'folio-tone-teal',
    waveHex: '#2DD4BF',
    rimHex: '#99F6E4',
    coreHex: '#CCFBF1',
    midHex: '#156A68',
    darkHex: '#041A1A',
    bandHex: 'rgba(153, 246, 228, 0.34)',
    textureKind: 'binary',
    track: 'systems',
    trackLabel: 'Grounded Retrieval',
    shortLabel: 'Hybrid RAG',
    equationCue: 'RRF(d) = Σ 1 / (k + r_i(d))',
    planetClass: 'Outer Binary Node · Teal',
    globeSize: 40,
    hasMoon: true,
    moonHex: '#F5C76B',
    orbitIndex: 7,
    orbitTiltDeg: -1.9,
    eccentricity: 0.025,
    baseAngle: 2.92,
    speed: 0.03,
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

  const isGas =
    meta.textureKind === 'gas-giant' ||
    meta.textureKind === 'violet-ringed' ||
    meta.textureKind === 'ice';
  const isOcean = meta.textureKind === 'ocean' || meta.textureKind === 'biosphere';
  const isRocky = meta.textureKind === 'rocky' || meta.textureKind === 'citadel';

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (v - 0.5) * Math.PI;
    const polarCap = Math.pow(Math.abs(Math.sin(lat)), 6.2);

    for (let x = 0; x < w; x++) {
      // Seamless horizontal wrapping in cylinder noise space
      const u = x / w;
      const theta = u * Math.PI * 2;
      const nx = Math.cos(theta) * 1.9 + 4.0;
      const nz = Math.sin(theta) * 1.9 + 4.0;

      let rgb: [number, number, number];
      if (isGas) {
        const warp = fbm(nx * 1.1, v * 5.2 + nz * 0.4, seed, 4);
        const bands = Math.sin((v * 14.0 + warp * 2.15) * Math.PI * 0.5) * 0.5 + 0.5;
        const fine = fbm(nx * 2.4, v * 16.0, seed + 7.1, 3);
        const tone = bands * 0.68 + fine * 0.32;
        rgb = tone > 0.55 ? mixRgb(midRgb, coreRgb, (tone - 0.55) / 0.45) : mixRgb(darkRgb, midRgb, tone / 0.55);

        // Signature subtle anticyclonic storm oval on gas giant
        if (meta.textureKind === 'gas-giant') {
          const du = ((u - 0.36 + 1.5) % 1) - 0.5;
          const dv = v - 0.62;
          const storm = Math.exp(-(du * du * 240 + dv * dv * 950));
          rgb = mixRgb(rgb, [244, 152, 92], storm * 0.72);
        }
        if (meta.textureKind === 'ice') {
          const cirrus = smoothNoise(nx * 3.1, v * 18.0 + warp * 1.2, seed + 2.4);
          if (cirrus > 0.68) rgb = mixRgb(rgb, [235, 248, 255], (cirrus - 0.68) * 1.6);
        }
      } else if (isOcean) {
        const land = fbm(nx * 1.65, v * 3.8 + nz * 0.85, seed, 5);
        const cloud = fbm(nx * 2.2 + 2.0, v * 5.0 + nz * 0.9, seed + 17.5, 4);
        if (land > 0.56) {
          const landTint: [number, number, number] =
            meta.textureKind === 'biosphere' ? [52, 168, 122] : [76, 134, 152];
          rgb = mixRgb(landTint, coreRgb, (land - 0.56) * 1.2);
        } else {
          rgb = mixRgb(darkRgb, midRgb, 0.35 + land * 1.05);
        }
        // Wispy planetary weather clouds
        if (cloud > 0.54) {
          rgb = mixRgb(rgb, [244, 250, 255], Math.min(0.82, (cloud - 0.54) * 2.1));
        }
        // Subtle icy poles
        rgb = mixRgb(rgb, [238, 246, 255], polarCap * 0.68);
      } else if (isRocky) {
        const relief = fbm(nx * 2.8, v * 5.6 + nz * 1.2, seed, 5);
        const maria = fbm(nx * 1.1, v * 2.6 + nz * 0.5, seed + 5.7, 3);
        const baseMix = relief * 0.68 + maria * 0.32;
        rgb =
          baseMix > 0.54
            ? mixRgb(midRgb, coreRgb, (baseMix - 0.54) / 0.46)
            : mixRgb(darkRgb, midRgb, baseMix / 0.54);
        // Subtle crater pitting highlight/shadow
        const pit = smoothNoise(nx * 8.5, v * 16.0 + nz * 3.2, seed + 29.4);
        if (pit < 0.22) rgb = mixRgb(rgb, darkRgb, (0.22 - pit) * 2.4);
        else if (pit > 0.84) rgb = mixRgb(rgb, rimRgb, (pit - 0.84) * 1.8);
      } else {
        // Binary crystalline ice-ocean world
        const ridge = fbm(nx * 2.1, v * 4.9 + nz * 0.7, seed, 5);
        const band = Math.sin(v * Math.PI * 8 + ridge * 3.1) * 0.5 + 0.5;
        rgb = mixRgb(darkRgb, mixRgb(midRgb, coreRgb, band * 0.72), 0.35 + ridge * 0.75);
        rgb = mixRgb(rgb, [230, 255, 250], polarCap * 0.52);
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
  const ringTilt = ((meta.ringTiltDeg ?? -15) * Math.PI) / 180;
  const rxOuter = radius * 2.18;
  const ryOuter = radius * 0.56;
  const rxInner = radius * 1.44;
  const ryInner = radius * 0.37;

  const drawRingHalf = (front: boolean) => {
    if (!meta.hasRing) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ringTilt);
    const start = front ? 0 : Math.PI;
    const end = front ? Math.PI : Math.PI * 2;

    // Outer B/A faint dust ring
    ctx.beginPath();
    ctx.ellipse(0, 0, rxOuter, ryOuter, 0, start, end);
    ctx.strokeStyle = meta.ringOuterHex ?? 'rgba(220,210,190,0.34)';
    ctx.lineWidth = Math.max(2, radius * 0.14);
    ctx.globalAlpha = front ? 0.8 : 0.48;
    ctx.stroke();

    // Cassini Division gap creates unmistakable NASA realism
    ctx.beginPath();
    ctx.ellipse(0, 0, rxOuter * 0.86, ryOuter * 0.86, 0, start, end);
    ctx.strokeStyle = 'rgba(2, 3, 8, 0.72)';
    ctx.lineWidth = Math.max(1, radius * 0.065);
    ctx.globalAlpha = 0.8;
    ctx.stroke();

    // Bright inner ring band
    ctx.beginPath();
    ctx.ellipse(0, 0, (rxInner + rxOuter * 0.78) * 0.5, (ryInner + ryOuter * 0.78) * 0.5, 0, start, end);
    ctx.strokeStyle = meta.ringHex ?? meta.rimHex;
    ctx.lineWidth = Math.max(2.2, radius * 0.17);
    ctx.globalAlpha = front ? 0.92 : 0.56;
    ctx.stroke();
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
  const pad = Math.ceil(size * 0.72);
  const boxW = size + pad * 2;
  const boxH = size + pad;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(boxW * dpr);
    canvas.height = Math.ceil(boxH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = boxW * 0.5;
    const cy = boxH * 0.5;
    const radius = size * 0.5;
    const lightRad = (lightAngleDeg * Math.PI) / 180;
    let rafId = 0;
    let phase = meta.orbitIndex * 0.17;
    let lastTime = performance.now();

    const draw = (dt: number) => {
      if (spin) phase = (phase + dt * 0.032) % 1;
      ctx.clearRect(0, 0, boxW, boxH);
      drawTexturedPlanetOnCtx(ctx, meta, cx, cy, radius, lightRad, phase, 'all');
    };

    draw(0);
    if (spin) {
      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        draw(dt);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(rafId);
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
