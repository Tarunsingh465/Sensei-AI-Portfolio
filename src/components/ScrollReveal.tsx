import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant = 'curtain-up' | 'shoji-slide' | 'hairline-draw' | 'stagger-rise';

interface ScrollRevealProps {
  children: React.ReactNode;
  motionOn: boolean;
  className?: string;
  variant?: RevealVariant;
  delayMs?: number;
}

/**
 * Tailored editorial scroll choreography wrapper.
 * Supports distinct non-repetitive entrance curves plus an animated top Shoji hairline
 * that draws cleanly across the viewport as sections arrive.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  motionOn,
  className = '',
  variant = 'curtain-up',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(!motionOn);

  useEffect(() => {
    if (!motionOn) {
      setVisible(true);
      return;
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const checkVisible = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.top <= vh + 24 && rect.bottom >= -24) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (checkVisible()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || checkVisible()) {
            setVisible(true);
            observer.disconnect();
            window.removeEventListener('scroll', onScroll);
          }
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 40px 0px' }
    );

    const onScroll = () => {
      if (checkVisible()) {
        observer.disconnect();
        window.removeEventListener('scroll', onScroll);
      }
    };

    observer.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [motionOn]);

  const hiddenTransform =
    variant === 'shoji-slide'
      ? 'translate3d(-20px, 0, 0)'
      : variant === 'stagger-rise'
      ? 'translate3d(0, 30px, 0) scale(0.992)'
      : 'translate3d(0, 22px, 0)';

  return (
    <div
      ref={ref}
      className={`relative ${className}`}
      style={
        motionOn
          ? {
              opacity: visible ? 1 : 0,
              transform: visible ? 'none' : hiddenTransform,
              transition: `opacity 640ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 760ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
              willChange: visible ? 'auto' : 'opacity, transform',
            }
          : undefined
      }
    >
      {variant === 'hairline-draw' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 left-0 z-10 h-[1px] origin-left bg-gradient-to-r from-[var(--rose)] via-[var(--sakura)] to-transparent"
          style={
            motionOn
              ? {
                  transform: visible ? 'scaleX(1)' : 'scaleX(0)',
                  opacity: visible ? 0.65 : 0,
                  transition: `transform 920ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs + 80}ms, opacity 500ms ease`,
                }
              : { opacity: 0.45 }
          }
        />
      )}
      {children}
    </div>
  );
};
