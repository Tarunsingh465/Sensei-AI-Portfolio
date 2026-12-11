import React, { useEffect, useRef } from 'react';

interface ReadingProgressBarProps {
  isDark: boolean;
}

/**
 * Ultra-lightweight 3px reading progress bar pinned cleanly below the fixed header.
 * Uses GPU-only transform: scaleX(...) with passive scroll + rAF throttling.
 */
export const ReadingProgressBar: React.FC<ReadingProgressBarProps> = ({ isDark }) => {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      el.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-[var(--header-h)] right-0 left-0 z-[51] h-[3px] w-full bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left will-change-transform"
        style={{
          transform: 'scaleX(0)',
          background: isDark
            ? 'linear-gradient(90deg, #60A5FA 0%, #A78BFA 45%, #FF9AD5 100%)'
            : 'linear-gradient(90deg, #B82E96 0%, #FF9AD5 65%, #F3ACF0 100%)',
        }}
      />
    </div>
  );
};
