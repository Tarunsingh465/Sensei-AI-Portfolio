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

  if (nav.connection?.saveData) return 'lite';

  const cores = nav.hardwareConcurrency || 8;
  const memGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const softGpu = isSoftwareGpu();

  if (softGpu || cores <= 2 || memGb <= 2) {
    return 'lite';
  }

  if (cores <= 4 || memGb <= 4) {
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
  if (tier === 'balanced') return Math.min(dpr, Math.min(maxFull, 1.5));
  return Math.min(dpr, maxFull);
}

/**
 * Ambient particle count multiplier (1.0 on full systems, gently scaled on weaker ones).
 */
export function getParticleScale(): number {
  const tier = getPerformanceTier();
  if (tier === 'lite') return 0.36;
  if (tier === 'balanced') return 0.68;
  return 1;
}

/**
 * Minimum frame gap (ms) for decorative ambient loops.
 * Returns 0 on full systems (native 60/120Hz), ~30fps on lite hardware.
 */
export function getAmbientFrameIntervalMs(): number {
  const tier = getPerformanceTier();
  if (tier === 'lite') return 33;
  if (tier === 'balanced') return 0;
  return 0;
}

/**
 * Initializes hardware tier detection immediately and runs a quiet one-shot FPS watchdog
 * while the tab is visible. High-end systems stay untouched on 'full'; genuinely struggling
 * devices smoothly step down one tier without any flickering.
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

  // Start probing slightly after mount so initial paint/hydration never skews FPS readings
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

      if (elapsed >= 1200) {
        const fps = (frameCount * 1000) / Math.max(elapsed, 1);
        frameCount = 0;
        lastCheck = now;

        const cur = getPerformanceTier();
        const threshold = cur === 'full' ? 27 : 22;
        if (fps < threshold) {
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

        // Finish probing cleanly after ~7 seconds of healthy frames
        if (now - startTime >= 7200) {
          stop();
          return;
        }
      }

      rafId = window.requestAnimationFrame(sample);
    };

    rafId = window.requestAnimationFrame(sample);
  }, 1800);

  return () => {
    window.clearTimeout(delayTimer);
    stop();
  };
}
