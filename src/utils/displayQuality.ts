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

function detectSoftwareGpu(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Automatically profiles the visitor's physical display resolution, pixel density,
 * CPU/memory headroom, and hardware GPU acceleration to deliver the sharpest possible
 * upscaled master and lifelike visual richness without cluttering the UI.
 *
 * - Compact mobile phones: Upscaled 1080p CAS WebP master (fast decode + razor crisp)
 * - Standard desktop / 1080p displays (Default): Supersampled 2K (2560x1440) CAS WebP master
 * - High-DPI / Retina / 2K / 4K monitors: Full 4K UHD (3840x2160) CAS WebP studio master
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

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const memGb =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8)
      : 8;
  const isSoftwareGpu = detectSoftwareGpu();

  // Compact mobile gets dedicated crisp 1080p CAS WebP for instant load & smooth touch walk
  if (isCompactMobile) {
    return {
      tier: 'mobile-1080p',
      maxDpr: Math.min(dpr, 2.0),
      petalCount: 138,
      minPetalCount: 82,
      rayCount: 3,
      birdCount: 6,
      dustCount: 24,
      mistLayers: 2,
      canopyShimmerStrength: 0.065,
      archwayHalation: false,
      grainAlpha: 10,
    };
  }

  // 2K / Retina / 4K monitors with real GPU headroom unlock the full 4K UHD studio master
  const qualifiesFor4k =
    !isSoftwareGpu &&
    cores >= 4 &&
    memGb >= 4 &&
    (physicalMaxDim >= 2200 || (dpr >= 1.75 && vw >= 1180));

  if (qualifiesFor4k) {
    return {
      tier: 'studio-4k',
      maxDpr: Math.min(dpr, 3.0),
      petalCount: 285,
      minPetalCount: 156,
      rayCount: 5,
      birdCount: 10,
      dustCount: 56,
      mistLayers: 4,
      canopyShimmerStrength: 0.1,
      archwayHalation: true,
      grainAlpha: 11,
    };
  }

  // Supersampled 2K (2560x1440) CAS WebP is the enhanced default for every standard desktop & 1080p screen
  return {
    tier: 'desktop-2k',
    maxDpr: Math.min(dpr, 2.25),
    petalCount: isSoftwareGpu ? 165 : 225,
    minPetalCount: 112,
    rayCount: 4,
    birdCount: 8,
    dustCount: isSoftwareGpu ? 28 : 40,
    mistLayers: 3,
    canopyShimmerStrength: 0.085,
    archwayHalation: true,
    grainAlpha: 12,
  };
}
