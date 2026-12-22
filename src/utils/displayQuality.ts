import { getPerformanceTier } from './performanceTier';

export type DisplayQualityTier = 'mobile-1080p' | 'desktop-2k' | 'studio-4k';

export interface DisplayQualityProfile {
  tier: DisplayQualityTier;
  maxDpr: number;
  petalCount: number;
  minPetalCount: number;
  rayCount: number;
  birdCount: number;
  dustCount: number;
  mistLayers: number;
  canopyShimmerStrength: number;
  archwayHalation: boolean;
  grainAlpha: number;
}

/**
 * Automatically profiles the visitor's physical display resolution, pixel density,
 * CPU/memory headroom, and adaptive performance tier to deliver the sharpest possible
 * master and lifelike visual richness without cluttering the UI.
 *
 * - Lite hardware / Save-Data / Reduced-Motion: Crisp 1080p WebP + lean particle/VFX budget
 * - Balanced mid-range hardware: Softened DPR (1.5x) & moderate particle density, no heavy film grain
 * - Full capable systems: 100% untouched maximum 2K/4K fidelity & cinematic atmosphere
 */
export function resolveDisplayQualityProfile(): DisplayQualityProfile {
  if (typeof window === 'undefined') {
    return {
      tier: 'desktop-2k',
      maxDpr: 2.25,
      petalCount: 225,
      minPetalCount: 112,
      rayCount: 4,
      birdCount: 8,
      dustCount: 40,
      mistLayers: 3,
      canopyShimmerStrength: 0.08,
      archwayHalation: true,
      grainAlpha: 13,
    };
  }

  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const vw = window.innerWidth || 1280;
  const sw = window.screen?.width || vw;
  const sh = window.screen?.height || window.innerHeight || 720;

  const physicalMaxDim = Math.max(sw, sh, vw) * dpr;
  const isCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const isCompactMobile = vw < 768 && (isCoarsePointer || sw < 820);

  const perfTier = getPerformanceTier();

  // Low-end hardware / software GPU / Save-Data / Reduced-Motion: fast 1080p WebP + silky-smooth budget
  if (perfTier === 'lite') {
    return {
      tier: 'mobile-1080p',
      maxDpr: 1,
      petalCount: isCompactMobile ? 26 : 36,
      minPetalCount: 16,
      rayCount: 2,
      birdCount: 3,
      dustCount: 8,
      mistLayers: 1,
      canopyShimmerStrength: 0.035,
      archwayHalation: false,
      grainAlpha: 0,
    };
  }

  // Mid-range laptops / integrated GPUs: sharp 2K/1080p with capped DPR & lean overdraw
  if (perfTier === 'balanced') {
    return {
      tier: isCompactMobile ? 'mobile-1080p' : 'desktop-2k',
      maxDpr: Math.min(dpr, 1.25),
      petalCount: isCompactMobile ? 52 : 82,
      minPetalCount: 36,
      rayCount: 3,
      birdCount: 5,
      dustCount: 14,
      mistLayers: 2,
      canopyShimmerStrength: 0.055,
      archwayHalation: false,
      grainAlpha: 0,
    };
  }

  // Compact mobile on capable hardware gets dedicated crisp upscaled 1080p WebP
  if (isCompactMobile) {
    return {
      tier: 'mobile-1080p',
      maxDpr: Math.min(dpr, 2.5),
      petalCount: 152,
      minPetalCount: 92,
      rayCount: 3,
      birdCount: 6,
      dustCount: 28,
      mistLayers: 2,
      canopyShimmerStrength: 0.07,
      archwayHalation: true,
      grainAlpha: 9,
    };
  }

  // 2K / Retina / 4K monitors with real GPU headroom unlock the full 4K UHD studio master
  const qualifiesFor4k = physicalMaxDim >= 2200 || (dpr >= 1.75 && vw >= 1180);

  if (qualifiesFor4k) {
    return {
      tier: 'studio-4k',
      maxDpr: Math.min(dpr, 3.0),
      petalCount: 310,
      minPetalCount: 168,
      rayCount: 5,
      birdCount: 10,
      dustCount: 62,
      mistLayers: 4,
      canopyShimmerStrength: 0.105,
      archwayHalation: true,
      grainAlpha: 10,
    };
  }

  // Supersampled 2K (2560x1440) WebP is the enhanced ultra-sharp default for every capable desktop
  return {
    tier: 'desktop-2k',
    maxDpr: Math.min(dpr, 2.5),
    petalCount: 245,
    minPetalCount: 120,
    rayCount: 4,
    birdCount: 8,
    dustCount: 46,
    mistLayers: 3,
    canopyShimmerStrength: 0.09,
    archwayHalation: true,
    grainAlpha: 11,
  };
}
