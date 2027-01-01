/**
 * Idle & hover-intent prefetch helpers so code-split chunks and project images
 * feel instantaneous with zero blank flash while keeping initial load fast.
 */

const prefetched = new Set<string>();
const decodedImages = new Set<string>();

function shouldSkipBackgroundPrefetch(): boolean {
  if (typeof navigator === 'undefined') return true;
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (!conn) return false;
  return Boolean(conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g');
}

export function scheduleIdleTask(cb: () => void, timeoutMs = 2200): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as Window & {
    requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(cb, { timeout: timeoutMs });
    return () => win.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(cb, Math.min(timeoutMs, 1400));
  return () => window.clearTimeout(timer);
}

export function runOncePrefetch(key: string, loader: () => Promise<unknown>): void {
  if (prefetched.has(key)) return;
  prefetched.add(key);
  loader().catch(() => {
    prefetched.delete(key);
  });
}

export function predecodeImage(src: string): void {
  if (typeof window === 'undefined' || !src || decodedImages.has(src)) return;
  decodedImages.add(src);
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  if (typeof img.decode === 'function') {
    img.decode().catch(() => {
      // Browser will decode lazily on paint if decode rejects
    });
  }
}

export function predecodeImageList(srcs: string[]): () => void {
  if (shouldSkipBackgroundPrefetch() || srcs.length === 0) return () => {};
  let cancelled = false;
  let index = 0;
  let cancelNext: (() => void) | null = null;

  const step = () => {
    if (cancelled || index >= srcs.length) return;
    const nextSrc = srcs[index++];
    predecodeImage(nextSrc);
    if (index < srcs.length) {
      cancelNext = scheduleIdleTask(step, 1600);
    }
  };

  cancelNext = scheduleIdleTask(step, 1800);
  return () => {
    cancelled = true;
    cancelNext?.();
  };
}

export function prefetchChunksOnIdle(tasks: Array<[string, () => Promise<unknown>]>): () => void {
  if (shouldSkipBackgroundPrefetch() || tasks.length === 0) return () => {};
  let cancelled = false;
  let index = 0;
  let cancelNext: (() => void) | null = null;

  const step = () => {
    if (cancelled || index >= tasks.length) return;
    const [key, loader] = tasks[index++];
    runOncePrefetch(key, loader);
    if (index < tasks.length) {
      cancelNext = scheduleIdleTask(step, 2000);
    }
  };

  cancelNext = scheduleIdleTask(step, 2200);
  return () => {
    cancelled = true;
    cancelNext?.();
  };
}
