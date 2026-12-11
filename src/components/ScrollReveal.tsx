import React, { useEffect, useRef, useState } from 'react';

interface ScrollRevealProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
  motionOn?: boolean;
}

/**
 * GPU-composited (transform + opacity only) scroll reveal with graceful
 * reduced-motion fallback so content is always accessible immediately.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  delayMs = 0,
  className = '',
  motionOn = true,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (!motionOn) return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!motionOn || visible) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [motionOn, visible]);

  return (
    <div
      ref={ref}
      className={className}
      style={
        motionOn
          ? {
              opacity: visible ? 1 : 0,
              transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 18px, 0)',
              transition: `opacity 560ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 620ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
              willChange: visible ? 'auto' : 'transform, opacity',
            }
          : undefined
      }
    >
      {children}
    </div>
  );
};
