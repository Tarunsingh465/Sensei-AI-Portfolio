import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant =
  | 'curtain-up'
  | 'shoji-slide'
  | 'hairline-draw'
  | 'stagger-rise'
  | 'calm-stage'
  | 'elevation-lift'
  | 'radial-bloom'
  | 'timeline-stage'
  | 'observatory-veil'
  | 'letterpress-rise'
  | 'footer-wave';

interface ScrollRevealProps {
  children: React.ReactNode;
  motionOn: boolean;
  className?: string;
  variant?: RevealVariant;
  delayMs?: number;
  /** Keep the outer wrapper free of transforms so position: sticky descendants stay intact. */
  stickySafe?: boolean;
  /** Optional accessible wrapper tag (defaults to div). */
  as?: 'div' | 'section';
}

const HAIRLINE_VARIANTS = new Set<RevealVariant>([
  'hairline-draw',
  'letterpress-rise',
  'footer-wave',
]);

/**
 * Bidirectional editorial scroll choreography wrapper.
 * Broadcasts `data-reveal="in" | "out"` down to child `[data-rv]` elements so each
 * section plays its own distinct entrance choreography and replays gently on re-entry.
 * Generous exit hysteresis prevents flickering near viewport boundaries.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  motionOn,
  className = '',
  variant = 'curtain-up',
  delayMs = 0,
  stickySafe = false,
  as = 'div',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState<boolean>(() => !motionOn);
  const [settled, setSettled] = useState<boolean>(() => !motionOn);
  const inViewRef = useRef<boolean>(!motionOn);

  useEffect(() => {
    if (!motionOn) {
      inViewRef.current = true;
      setInView(true);
      setSettled(true);
      return;
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      inViewRef.current = true;
      setInView(true);
      setSettled(true);
      return;
    }

    const ENTRY_PAD = 24;
    const EXIT_BUFFER = 96;

    const evaluate = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      if (!inViewRef.current) {
        // Reveal once the section enters the viewport with a subtle lead-in
        if (rect.top < vh - ENTRY_PAD && rect.bottom > ENTRY_PAD) {
          inViewRef.current = true;
          setInView(true);
          setSettled(false);
        }
      } else {
        // Reset only after the section completely clears the viewport + hysteresis buffer
        if (rect.bottom < -EXIT_BUFFER || rect.top > vh + EXIT_BUFFER) {
          inViewRef.current = false;
          setInView(false);
          setSettled(false);
        }
      }
    };

    // Immediate initial check for already-visible sections or hash jumps
    evaluate();

    const observer = new IntersectionObserver(
      () => {
        evaluate();
      },
      {
        threshold: [0, 0.01, 0.08],
        rootMargin: '120px 0px 120px 0px',
      }
    );

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        evaluate();
      });
    };

    observer.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [motionOn]);

  // Release GPU layer hints after the entrance finishes settling
  useEffect(() => {
    if (!motionOn || !inView) return;
    const timer = window.setTimeout(() => {
      setSettled(true);
    }, 1150 + delayMs);
    return () => window.clearTimeout(timer);
  }, [motionOn, inView, delayMs]);

  const showHairline = HAIRLINE_VARIANTS.has(variant);
  const Tag = as === 'section' ? 'section' : 'div';

  return (
    <Tag
      ref={ref as React.RefObject<HTMLDivElement>}
      data-reveal={inView ? 'in' : 'out'}
      data-rv-variant={variant}
      data-rv-settled={settled ? 'true' : 'false'}
      data-rv-sticky={stickySafe ? 'true' : 'false'}
      className={`rv-stage relative ${className}`}
      style={
        delayMs > 0
          ? ({ '--rv-base-delay': `${delayMs}ms` } as React.CSSProperties)
          : undefined
      }
    >
      {showHairline && (
        <div
          aria-hidden="true"
          data-rv="hairline"
          className="rv-stage-hairline pointer-events-none absolute top-0 right-0 left-0 z-10 h-[1px] origin-left bg-gradient-to-r from-[var(--rose)] via-[var(--sakura)] to-transparent"
        />
      )}
      {children}
    </Tag>
  );
};
