import React, { useEffect, useRef, useState } from 'react';
import type { ProfileStat } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { CursorGlow } from './CursorGlow';

interface DynamicMetricStripProps {
  stats: ProfileStat[];
  motionOn: boolean;
  isDark: boolean;
}

const DARK_WAVE_HEXES = ['#FF8AD2', '#F472B6', '#FB71B8', '#FDA4D5'];
const LIGHT_WAVE_HEXES = ['#B8257A', '#D61F69', '#C94A38', '#B46E18'];

const AnimatedScrollMetricValue: React.FC<{
  rawValue: string;
  motionOn: boolean;
  revealed: boolean;
  delayMs: number;
}> = ({ rawValue, motionOn, revealed, delayMs }) => {
  const [display, setDisplay] = useState(rawValue);

  useEffect(() => {
    if (!motionOn || !revealed) {
      setDisplay(rawValue);
      return;
    }

    const match = rawValue.match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
    if (!match) {
      setDisplay(rawValue);
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const target = Number.parseFloat(numStr);
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;

    let rafId = 0;
    const durationMs = 820;
    const timer = window.setTimeout(() => {
      const startTime = performance.now();
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = target * eased;
        const formatted =
          decimals > 0 ? current.toFixed(decimals) : Math.round(current).toString();
        setDisplay(`${prefix}${formatted}${suffix}`);
        if (t < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          setDisplay(rawValue);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [rawValue, motionOn, revealed, delayMs]);

  return <>{display}</>;
};

export const DynamicMetricStrip: React.FC<DynamicMetricStripProps> = ({
  stats,
  motionOn,
  isDark,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(!motionOn);
  const [settled, setSettled] = useState(!motionOn);
  const revealedRef = useRef(!motionOn);
  const topStats = stats.slice(0, 4);

  useEffect(() => {
    if (!motionOn) {
      revealedRef.current = true;
      setRevealed(true);
      setSettled(true);
      return;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      revealedRef.current = true;
      setRevealed(true);
      setSettled(true);
      return;
    }

    const evaluate = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      if (!revealedRef.current) {
        const scrolledTrigger = window.scrollY > 24 && rect.top < vh * 0.94;
        const tallViewportTrigger = rect.top < vh * 0.78 && rect.bottom > 24;
        if (scrolledTrigger || tallViewportTrigger) {
          revealedRef.current = true;
          setRevealed(true);
          setSettled(false);
        }
      } else if (rect.bottom < -96 || rect.top > vh + 96) {
        revealedRef.current = false;
        setRevealed(false);
        setSettled(false);
      }
    };

    evaluate();

    const observer = new IntersectionObserver(
      () => {
        evaluate();
      },
      { threshold: [0, 0.05, 0.25], rootMargin: '120px 0px 120px 0px' }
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

  useEffect(() => {
    if (!motionOn || !revealed) return;
    const timer = window.setTimeout(() => setSettled(true), 1100);
    return () => window.clearTimeout(timer);
  }, [motionOn, revealed]);

  return (
    <section
      ref={sectionRef}
      data-reveal={revealed ? 'in' : 'out'}
      data-rv-settled={settled ? 'true' : 'false'}
      aria-label="Key portfolio metrics"
      className="rv-stage relative py-8 sm:py-10 lg:py-12"
    >
      <div
        aria-hidden="true"
        data-rv="hairline"
        className="rv-stage-hairline pointer-events-none absolute top-0 right-0 left-0 z-10 h-[1px] origin-left bg-gradient-to-r from-[var(--rose)] via-[var(--sakura)] to-transparent"
      />
      <div className="studio-wrap">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {topStats.map((st, idx) => {
            const shadeClass = `kpi-shade-${idx + 1}`;
            const waveHex = isDark
              ? DARK_WAVE_HEXES[idx % DARK_WAVE_HEXES.length]
              : LIGHT_WAVE_HEXES[idx % LIGHT_WAVE_HEXES.length];
            const staggerMs = idx * 95;

            return (
              <div
                key={st.label}
                data-rv="counter-rise"
                style={{ '--rv-i': idx } as React.CSSProperties}
              >
                <CursorGlow
                  data-revealed={revealed ? 'true' : 'false'}
                  style={{ '--kpi-delay': `${staggerMs + 120}ms` } as React.CSSProperties}
                  glowColor={
                    isDark
                      ? 'rgba(255, 170, 224, 0.22)'
                      : 'rgba(184, 37, 122, 0.14)'
                  }
                  radius={260}
                  className={`kpi-shade-card ${shadeClass} group h-full hover:-translate-y-1.5`}
                >
                  <div className="h-full w-full">
                    <button
                      type="button"
                      onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', waveHex)}
                      className="relative z-10 flex h-full w-full flex-col justify-between px-3.5 py-4 text-left sm:px-6 sm:py-6"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono-num text-[11px] font-extrabold tracking-[0.16em] sm:text-xs sm:tracking-[0.18em]"
                          style={{ color: 'var(--kpi-idx)' }}
                        >
                          0{idx + 1}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-[2.5px] w-5 rounded-full transition-all duration-300 group-hover:w-12 sm:w-7"
                          style={{ backgroundColor: 'var(--kpi-bar)' }}
                        />
                      </div>

                      <p
                        className="font-mono-num mt-2.5 text-[1.6rem] leading-tight font-extrabold tracking-tight min-[380px]:text-3xl sm:mt-3.5 sm:text-4xl xl:text-[2.65rem]"
                        style={{ color: 'var(--kpi-num)' }}
                      >
                        <AnimatedScrollMetricValue
                          rawValue={st.value}
                          motionOn={motionOn}
                          revealed={revealed}
                          delayMs={staggerMs + 140}
                        />
                      </p>

                      <p
                        className="t-small mt-1.5 text-[12.5px] font-semibold leading-snug min-[380px]:text-[13.5px] sm:mt-2 sm:text-sm"
                        style={{ color: 'var(--kpi-label)' }}
                      >
                        {st.label}
                      </p>
                    </button>
                  </div>
                </CursorGlow>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
