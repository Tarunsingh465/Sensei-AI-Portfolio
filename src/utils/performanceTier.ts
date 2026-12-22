export type PerfTier = 'full' | 'balanced' | 'lite';

type TierListener = (tier: PerfTier) => void;

const listeners = new Set<TierListener>();
let currentTier: PerfTier | null = null;
let cachedSoftwareGpu: boolean | null = null;
let watchdogStarted = false;

function isSoftwareGpu(): boolean {
  if (cachedSoftwareGpu !== null) return cachedSoftwareGpu;
  if (typeof document === 'undefined') {
    cachedSoftwareGpu = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      cachedSoftwareGpu = true;
      return true;
    }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) {
      cachedSoftwareGpu = false;
      return false;
    }
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    cachedSoftwareGpu = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    // Explicitly release temporary probe context so low-end browsers don't leak WebGL slots
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return cachedSoftwareGpu;
  } catch {
    cachedSoftwareGpu = false;
    return false;
  }
}

function detectInitialTier(): PerfTier {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'full';
  }

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return 'lite';

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };

  const effType = nav.connection?.effectiveType;
  if (nav.connection?.saveData || effType === 'slow-2g' || effType === '2g') {
    return 'lite';
  }

  const hasCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0;
  const cores = hasCores ? nav.hardwareConcurrency! : 6;
  const hasMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0;
  const memGb = hasMem ? nav.deviceMemory! : 6;
  const softGpu = isSoftwareGpu();

  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;
  const isCoarseMobile =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches &&
    vw < 900;

  if (softGpu || cores <= 2 || memGb <= 2) {
    return 'lite';
  }

  if (
    effType === '3g' ||
    cores <= 4 ||
    memGb <= 4 ||
    (isCoarseMobile && (!hasMem || dpr >= 2.5) && cores <= 6) ||
    (!hasMem && cores <= 4 && vw * vh > 900_000)
  ) {
    return 'balanced';
  }

  return 'full';
}

function applyTier(next: PerfTier) {
  currentTier = next;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.perfTier = next;
  }
  listeners.forEach((cb) => {
    try {
      cb(next);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function getPerformanceTier(): PerfTier {
  if (currentTier === null) {
    const detected = detectInitialTier();
    applyTier(detected);
  }
  return currentTier!;
}

export function subscribePerformanceTier(cb: TierListener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * Adaptive DPR cap: keeps capable systems at full crisp sharpness while preventing
 * low-end laptops/phones from quadrupling pixel fill-rate on 2x/3x screens.
 */
export function getAdaptiveDpr(maxFull = 2): number {
  if (typeof window === 'undefined') return 1;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const tier = getPerformanceTier();
  if (tier === 'lite') return 1;
  if (tier === 'balanced') return Math.min(dpr, Math.min(maxFull, 1.25));
  return Math.min(dpr, maxFull);
}

/**
 * Ambient particle count multiplier (1.0 on full systems, gently scaled on weaker ones).
 */
export function getParticleScale(): number {
  const tier = getPerformanceTier();
  if (tier === 'lite') return 0.34;
  if (tier === 'balanced') return 0.62;
  return 1;
}

/**
 * Minimum frame gap (ms) for decorative ambient loops.
 * Returns 0 on full systems (native 60/120Hz), ~50fps on balanced, ~26fps on lite hardware.
 */
export function getAmbientFrameIntervalMs(): number {
  const tier = getPerformanceTier();
  if (tier === 'lite') return 38;
  if (tier === 'balanced') return 20;
  return 0;
}

/**
 * Initializes hardware tier detection immediately and runs a quiet adaptive FPS watchdog
 * while the tab is visible. High-end systems stay untouched on 'full'; genuinely struggling
 * devices smoothly step down tiers early (even mid-intro) without flickering.
 */
export function initPerformanceTier(): () => void {
  const tier = getPerformanceTier();
  if (typeof window === 'undefined' || watchdogStarted || tier === 'lite') {
    return () => {};
  }
  watchdogStarted = true;

  let rafId = 0;
  let cancelled = false;
  let startTime = 0;
  let frameCount = 0;
  let badWindows = 0;
  let lastCheck = 0;

  const stop = () => {
    cancelled = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  // Start probing quickly so lagging devices step down smoothly right during the intro animation
  const delayTimer = window.setTimeout(() => {
    if (cancelled || document.hidden) {
      stop();
      return;
    }
    startTime = performance.now();
    lastCheck = startTime;

    const sample = (now: number) => {
      if (cancelled || document.hidden) {
        stop();
        return;
      }
      frameCount += 1;
      const elapsed = now - lastCheck;

      if (elapsed >= 800) {
        const fps = (frameCount * 1000) / Math.max(elapsed, 1);
        frameCount = 0;
        lastCheck = now;

        const cur = getPerformanceTier();
        const threshold = cur === 'full' ? 38 : 28;
        const severeThreshold = cur === 'full' ? 24 : 18;

        if (fps < severeThreshold) {
          badWindows = 0;
          if (cur === 'full') {
            applyTier('balanced');
          } else if (cur === 'balanced') {
            applyTier('lite');
            stop();
            return;
          }
        } else if (fps < threshold) {
          badWindows += 1;
          if (badWindows >= 2) {
            badWindows = 0;
            if (cur === 'full') {
              applyTier('balanced');
            } else if (cur === 'balanced') {
              applyTier('lite');
              stop();
              return;
            }
          }
        } else {
          badWindows = 0;
        }

        // Finish probing cleanly after ~16 seconds so scroll throttling is also caught
        if (now - startTime >= 16000) {
          stop();
          return;
        }
      }

      rafId = window.requestAnimationFrame(sample);
    };

    rafId = window.requestAnimationFrame(sample);
  }, 600);

  return () => {
    window.clearTimeout(delayTimer);
    stop();
  };
}
