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
  const topStats = stats.slice(0, 4);

  useEffect(() => {
    if (!motionOn) {
      setRevealed(true);
      return;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const checkAndReveal = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Trigger immediately once user scrolls or when comfortably inside the viewport on tall displays
      const scrolledTrigger = window.scrollY > 24 && rect.top < vh * 0.92;
      const tallViewportTrigger = rect.top < vh * 0.72;
      if (scrolledTrigger || tallViewportTrigger) {
        setRevealed(true);
        return true;
      }
      return false;
    };

    if (checkAndReveal()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && checkAndReveal()) {
            observer.disconnect();
            window.removeEventListener('scroll', onScroll);
          }
        }
      },
      { threshold: [0.05, 0.25, 0.5] }
    );

    const onScroll = () => {
      if (checkAndReveal()) {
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

  return (
    <section
      ref={sectionRef}
      aria-label="Key portfolio metrics"
      className="relative py-8 sm:py-10 lg:py-12"
    >
      <div className="studio-wrap">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {topStats.map((st, idx) => {
            const shadeClass = `kpi-shade-${idx + 1}`;
            const waveHex = isDark
              ? DARK_WAVE_HEXES[idx % DARK_WAVE_HEXES.length]
              : LIGHT_WAVE_HEXES[idx % LIGHT_WAVE_HEXES.length];
            const staggerMs = idx * 95;

            return (
              <div
                key={st.label}
                style={
                  motionOn
                    ? ({
                        opacity: revealed ? 1 : 0,
                        transform: revealed
                          ? 'translate3d(0, 0, 0) scale(1)'
                          : 'translate3d(0, 32px, 0) scale(0.94)',
                        transition: `opacity 600ms cubic-bezier(0.22, 1, 0.36, 1) ${staggerMs}ms, transform 720ms cubic-bezier(0.22, 1, 0.36, 1) ${staggerMs}ms`,
                        willChange: revealed ? 'auto' : 'opacity, transform',
                      } as React.CSSProperties)
                    : undefined
                }
              >
                <CursorGlow
                  glowColor={
                    isDark
                      ? 'rgba(255, 170, 224, 0.22)'
                      : 'rgba(184, 37, 122, 0.14)'
                  }
                  radius={260}
                  className={`kpi-shade-card ${shadeClass} group h-full hover:-translate-y-1.5`}
                >
                  <div
                    data-revealed={revealed ? 'true' : 'false'}
                    style={{ '--kpi-delay': `${staggerMs + 120}ms` } as React.CSSProperties}
                    className="h-full w-full"
                  >
                    <button
                      type="button"
                      onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', waveHex)}
                      className="relative z-10 flex h-full w-full flex-col justify-between px-5 py-5 text-left sm:px-6 sm:py-6"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono-num text-xs font-extrabold tracking-[0.18em]"
                          style={{ color: 'var(--kpi-idx)' }}
                        >
                          0{idx + 1}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-[2.5px] w-7 rounded-full transition-all duration-300 group-hover:w-12"
                          style={{ backgroundColor: 'var(--kpi-bar)' }}
                        />
                      </div>

                      <p
                        className="font-mono-num mt-3.5 text-3xl font-extrabold tracking-tight sm:text-4xl xl:text-[2.65rem]"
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
                        className="t-small mt-2 font-semibold leading-snug"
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
