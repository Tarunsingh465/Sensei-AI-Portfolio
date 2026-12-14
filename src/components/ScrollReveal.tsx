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

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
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
              transform: visible ? 'translate3d(0, 0, 0) scale(1)' : hiddenTransform,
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
