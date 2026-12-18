import React, { useEffect, useRef } from 'react';

interface ReadingProgressBarProps {
  isDark?: boolean;
  motionOn?: boolean;
}

/**
 * Razor-thin luminous Kintsugi reading progress thread pinned cleanly
 * along the bottom edge of the sticky header.
 */
export const ReadingProgressBar: React.FC<ReadingProgressBarProps> = ({
  isDark = false,
  motionOn = true,
}) => {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const scrollTop = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
      el.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => onScroll())
        : null;
    ro?.observe(document.documentElement);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [motionOn]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed right-0 left-0 z-50 h-[2px] overflow-hidden bg-transparent"
      style={{ top: 'var(--header-h)' }}
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left will-change-transform"
        style={{
          transform: 'scaleX(0)',
          background:
            'linear-gradient(90deg, var(--rose) 0%, var(--sakura) 52%, var(--kintsugi) 100%)',
          boxShadow: motionOn
            ? isDark
              ? '0 0 12px rgba(255, 154, 213, 0.7), 0 0 22px rgba(244, 200, 106, 0.35)'
              : '0 0 8px rgba(184, 46, 150, 0.35)'
            : 'none',
          transition: motionOn ? 'transform 60ms linear' : 'none',
        }}
      />
    </div>
  );
};
