import React, { useEffect, useState } from 'react';
import type { ProfileReport } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroChapterHeader } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';
import { HeroPixelCanvas } from './HeroPixelCanvas';
import type { SakuraMode } from './PixelOverlays';
import { PixelSakuraBranch, PixelSakuraTree, SakuraFallCanvas } from './SakuraArt';

interface HeroAndAboutProps {
  profile: ProfileReport;
  motionOn: boolean;
  isDark: boolean;
  entranceKey: number;
  sakuraMode: SakuraMode;
  onOpenAboutPage: () => void;
  onExploreProjects: () => void;
  onOpenBot: () => void;
}

const STAT_ACCENTS = [
  { color: 'var(--rose)', glow: 'rgba(255, 138, 210, 0.16)', waveHex: '#FF8AD2' },
  { color: 'var(--blue)', glow: 'rgba(96, 165, 250, 0.16)', waveHex: '#60A5FA' },
  { color: 'var(--teal)', glow: 'rgba(52, 211, 153, 0.16)', waveHex: '#34D399' },
  { color: 'var(--kintsugi)', glow: 'rgba(245, 199, 107, 0.17)', waveHex: '#F5C76B' },
];

/**
 * Smoothly counts up numeric KPI strings (e.g., "17", "8.3", "2027")
 * right after the Torii entrance crossfade settles. Instant when FX is off.
 */
const AnimatedMetricValue: React.FC<{
  rawValue: string;
  motionOn: boolean;
  triggerKey: number;
}> = ({ rawValue, motionOn, triggerKey }) => {
  const [display, setDisplay] = useState(rawValue);

  useEffect(() => {
    if (!motionOn || triggerKey <= 0) {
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
    const delayMs = 520;
    const durationMs = 900;
    const startTimer = window.setTimeout(() => {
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
      window.clearTimeout(startTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [rawValue, motionOn, triggerKey]);

  return <>{display}</>;
};

export const HeroAndAbout: React.FC<HeroAndAboutProps> = ({
  profile,
  motionOn,
  isDark,
  entranceKey,
  sakuraMode,
  onOpenAboutPage,
  onExploreProjects,
  onOpenBot,
}) => {
  const { meta, stats } = profile;
  const topStats = stats.slice(0, 4);
  const heroSakuraOn = sakuraMode !== 'off';

  return (
    <section
      id="home"
      className="hero-stage-plane relative overflow-hidden pt-7 pb-12 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20"
    >
      {/* Subtle Atmospheric Sakura Corner Framing & Falling Petals / Snow */}
      {heroSakuraOn && (
        <>
          <PixelSakuraBranch
            darkBg={isDark}
            className="pointer-events-none absolute top-0 left-0 z-[1] h-16 w-32 opacity-30 sm:h-22 sm:w-44 lg:h-28 lg:w-56 dark:opacity-28"
          />
          <PixelSakuraBranch
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute top-0 right-0 z-[1] h-16 w-32 opacity-30 sm:h-22 sm:w-44 lg:h-28 lg:w-56 dark:opacity-28"
          />
          <PixelSakuraTree
            darkBg={isDark}
            className="pointer-events-none absolute -bottom-3 -left-6 z-[1] hidden h-48 w-48 opacity-40 xl:block dark:opacity-35"
          />
          <PixelSakuraTree
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute -right-6 -bottom-3 z-[1] hidden h-48 w-48 opacity-40 xl:block dark:opacity-35"
          />
          <SakuraFallCanvas
            active={motionOn && sakuraMode === 'hero-footer'}
            density="hero"
            darkBg={isDark}
            snowfall={isDark}
            className="z-[2]"
          />
        </>
      )}

      {/* Keyed by entranceKey so replaying the Torii gate replays the full staggered Hero rise */}
      <div key={entranceKey} className="studio-wrap relative z-10">
        {/* Beat 1: Prominent Bold Horizontal 00 PROFILE Chapter Header with Clean Breathing Room */}
        <div className="hero-beat-1 mb-5 sm:mb-7">
          <HeroChapterHeader
            english="PROFILE"
            kanji="序"
            number="00"
            meaning="Opening"
          />
        </div>

        {/* Beat 2: Sculpted Dark-Glass / Porcelain Shoji Stage Framing Pixelated TARUN SINGH */}
        <div className="hero-beat-2">
          <CursorGlow
            radius={560}
            glowColor={
              isDark ? 'rgba(255, 138, 210, 0.16)' : 'rgba(184, 37, 122, 0.09)'
            }
            className="shoji-wordmark-stage overflow-hidden px-4 py-5 sm:px-7 sm:py-7 md:px-9 md:py-8"
          >
            {/* Delicate Top Specular Rim Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 z-10 h-[1px] bg-gradient-to-r from-transparent via-[var(--sakura)]/75 to-transparent"
            />

            {/* Architectural Shoji Corner Joinery Ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 left-2.5 z-10 h-3.5 w-3.5 rounded-tl-md border-t-2 border-l-2 border-[var(--rose)]/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 right-2.5 z-10 h-3.5 w-3.5 rounded-tr-md border-t-2 border-r-2 border-[var(--kintsugi)]/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 h-3.5 w-3.5 rounded-bl-md border-b-2 border-l-2 border-[var(--kintsugi)]/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 h-3.5 w-3.5 rounded-br-md border-r-2 border-b-2 border-[var(--rose)]/70"
            />

            <div className="relative z-10">
              <HeroPixelCanvas
                wordmark={meta.displayName}
                motionOn={motionOn}
                isDark={isDark}
              />
            </div>
          </CursorGlow>
        </div>

        {/* Beat 3: Concise Recruiter Headline, 1-Line Summary & Primary Actions */}
        <div className="hero-beat-3 mt-7 grid grid-cols-1 items-end gap-6 sm:mt-9 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="t-h2 text-[var(--ink)]">
              AI, Machine Learning &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">
                Data Science
              </em>{' '}
              Systems
            </h1>
            <p className="t-body mt-2.5 max-w-xl">
              Grounded RAG pipelines, calibrated forecasting models, and production FastAPI ML systems.
            </p>
          </div>

          <div className="flex flex-col items-stretch gap-3.5 sm:items-start lg:col-span-5 lg:items-end">
            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'page', '#FF8AD2');
                  onExploreProjects();
                }}
                className="btn-primary shape-petal btn-shimmer-sweep btn-alive-nudge flex-1 sm:flex-none"
                style={{ '--nudge-delay': '0.4s' } as React.CSSProperties}
              >
                Explore Projects
              </button>
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'page', '#FF8AD2');
                  onOpenAboutPage();
                }}
                className="btn-frosted-accent shape-petal min-h-[44px] flex-1 px-4 sm:flex-none"
              >
                About Sensei →
              </button>
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
                  onOpenBot();
                }}
                className="btn-frosted shape-petal min-h-[44px] w-full px-4 sm:w-auto"
              >
                Ask {meta.botProjectName}
              </button>
            </div>

            {/* Direct Recruiter Links */}
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={meta.github}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-frosted shape-capsule min-h-[34px] px-3.5 py-1 text-xs"
              >
                GitHub ↗
              </a>
              <a
                href={meta.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold-glow shape-capsule min-h-[34px] px-3.5 py-1 text-xs"
              >
                LinkedIn ↗
              </a>
              <a
                href={meta.resumeUrl}
                download={meta.resumeFilename}
                className="btn-frosted-accent shape-capsule min-h-[34px] px-3.5 py-1 text-xs"
              >
                Resume PDF ↗
              </a>
            </div>
          </div>
        </div>

        {/* Beat 4: Elevated Architectural KPI Ledger */}
        <div className="hero-beat-4 mt-8 overflow-hidden rounded-2xl border border-[var(--line-strong)]/60 bg-[var(--surface)]/85 shadow-sm backdrop-blur-md sm:mt-10 dark:border-[var(--line-strong)]/70 dark:bg-[#0D162B]/85 dark:shadow-[0_14px_36px_rgba(2,5,14,0.5)]">
          <div className="grid grid-cols-2 divide-y sm:divide-y-0 lg:grid-cols-4 lg:divide-x shoji-rule">
            {topStats.map((st, idx) => {
              const theme = STAT_ACCENTS[idx % STAT_ACCENTS.length];
              return (
                <CursorGlow
                  key={st.label}
                  glowColor={theme.glow}
                  radius={260}
                  className={`group transition-colors duration-200 hover:bg-[var(--surface-elevated)] ${
                    idx % 2 === 1 ? 'border-l shoji-rule lg:border-l-0' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', theme.waveHex)}
                    className="relative z-10 flex h-full w-full flex-col justify-between px-4 py-4 text-left sm:px-5 sm:py-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-[11px] font-bold tracking-[0.16em] text-[var(--ink-muted)]">
                        0{idx + 1}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[2px] w-6 transition-all duration-300 group-hover:w-10"
                        style={{ backgroundColor: theme.color }}
                      />
                    </div>
                    <p
                      className="font-mono-num mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl xl:text-4xl"
                      style={{ color: theme.color }}
                    >
                      <AnimatedMetricValue
                        rawValue={st.value}
                        motionOn={motionOn}
                        triggerKey={entranceKey}
                      />
                    </p>
                    <p className="t-micro mt-1 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                      {st.label}
                    </p>
                  </button>
                </CursorGlow>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
