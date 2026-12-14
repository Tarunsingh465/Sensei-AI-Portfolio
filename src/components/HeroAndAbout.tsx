import React, { useEffect, useState } from 'react';
import type { ProfileReport } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { InlineChapterStamp, VerticalChapterRail } from './ChapterMarker';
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
  onChangeSakuraMode: (mode: SakuraMode) => void;
  onToggleMotion: () => void;
  onOpenAboutPage: () => void;
  onReplayIntro: () => void;
  onExploreProjects: () => void;
  onOpenBot: () => void;
}

const STAT_ACCENTS = [
  { color: 'var(--rose)', glow: 'rgba(255, 154, 213, 0.16)', waveHex: '#FF9AD5' },
  { color: 'var(--blue)', glow: 'rgba(96, 165, 250, 0.15)', waveHex: '#60A5FA' },
  { color: 'var(--teal)', glow: 'rgba(52, 211, 153, 0.15)', waveHex: '#34D399' },
  { color: 'var(--kintsugi)', glow: 'rgba(244, 200, 106, 0.16)', waveHex: '#F4C86A' },
];

/**
 * Smoothly counts up numeric KPI strings (e.g., "17", "8.3", "100%", "5+")
 * right after the Shoji curtain parts. Instant when motion is off.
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
        // Cubic ease-out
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
  onChangeSakuraMode,
  onToggleMotion,
  onOpenAboutPage,
  onReplayIntro,
  onExploreProjects,
  onOpenBot,
}) => {
  const { meta, stats } = profile;
  const topStats = stats.slice(0, 4);
  const heroSakuraOn = sakuraMode !== 'off';

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b shoji-rule bg-gradient-to-b from-[#FFE2F3] via-[#FFF4FA] to-[var(--canvas)] pt-3 pb-14 sm:pt-5 sm:pb-18 dark:from-[#121D3A] dark:via-[#0D1429] dark:to-[#0B1020] lg:pt-6 lg:pb-24"
    >
      {/* Atmospheric Pixelated Sakura Branches, Trees & Falling Petals / Snow */}
      {heroSakuraOn && (
        <>
          <PixelSakuraBranch
            darkBg={isDark}
            className="pointer-events-none absolute top-0 left-0 z-[1] h-20 w-40 opacity-80 sm:h-24 sm:w-48 lg:h-32 lg:w-64"
          />
          <PixelSakuraBranch
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute top-0 right-0 z-[1] h-20 w-40 opacity-80 sm:h-24 sm:w-48 lg:h-32 lg:w-64"
          />
          <PixelSakuraTree
            darkBg={isDark}
            className="pointer-events-none absolute -bottom-3 -left-6 z-[1] hidden h-52 w-52 opacity-70 xl:block"
          />
          <PixelSakuraTree
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute -right-6 -bottom-3 z-[1] hidden h-52 w-52 opacity-70 xl:block"
          />
          <SakuraFallCanvas
            active={motionOn && heroSakuraOn}
            density="hero"
            darkBg={isDark}
            snowfall={isDark}
            className="z-[2]"
          />
        </>
      )}

      {/* Keyed by entranceKey so replaying the Torii gate replays the full 4-beat Shoji Hero stagger */}
      <div key={entranceKey} className="studio-wrap relative z-10">
        {/* Beat 1: Sleek Hairline Atmosphere & Utility Ribbon (No Heavy Outer Box) */}
        <div className="hero-beat-1 mb-7 flex flex-col gap-3 border-b shoji-rule pb-3.5 sm:mb-9 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-num text-[11px] font-bold tracking-[0.14em] text-[var(--rose)] uppercase">
              {isDark ? 'Night Sakura & Snow' : 'Sakura Petals'}
            </span>
            <div
              className="inline-flex items-center gap-1 border-l shoji-rule pl-3"
              role="group"
              aria-label="Sakura foliage scope"
            >
              {(
                [
                  { id: 'hero-footer', label: 'Hero & Footer' },
                  { id: 'all-pages', label: 'All Pages' },
                  { id: 'off', label: 'Off' },
                ] as { id: SakuraMode; label: string }[]
              ).map((opt) => {
                const active = sakuraMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                      onChangeSakuraMode(opt.id);
                    }}
                    className={`min-h-[34px] rounded-md px-2.5 py-1 font-ui text-xs font-semibold whitespace-nowrap transition-colors duration-200 ${
                      active
                        ? 'bg-[var(--tab-active-bg)] text-[var(--tab-active-fg)]'
                        : 'text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                onOpenAboutPage();
              }}
              className="link-clean min-h-[36px] px-1 font-ui text-xs font-bold tracking-wide"
            >
              About Sensei →
            </button>
            <span aria-hidden="true" className="text-[var(--ink-muted)] opacity-45">
              /
            </span>
            <button
              type="button"
              onClick={onReplayIntro}
              className="min-h-[36px] px-1 font-ui text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:text-[var(--rose)]"
            >
              Replay Torii Gate
            </button>
            <span aria-hidden="true" className="text-[var(--ink-muted)] opacity-45">
              /
            </span>
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
                onToggleMotion();
              }}
              aria-pressed={motionOn}
              className="min-h-[36px] rounded-md border shoji-rule-strong bg-[var(--surface)]/70 px-2.5 py-1 font-mono-num text-[11px] font-bold text-[var(--ink)] backdrop-blur-xs transition-colors hover:border-[var(--rose)] hover:text-[var(--rose)]"
            >
              FX: {motionOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Open Ma Editorial Stage with Left Vertical English → Kanji Chapter Rail */}
        <div className="flex items-stretch gap-8 xl:gap-10">
          <VerticalChapterRail
            english="PROFILE"
            kanji="序"
            number="00"
            meaning="Opening"
            className="pt-2"
          />

          <div className="min-w-0 flex-1">
            {/* Credential Metadata Line */}
            <div className="hero-beat-1 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <InlineChapterStamp
                  english="PROFILE"
                  kanji="序"
                  number="00"
                  meaning="Opening"
                  className="xl:hidden"
                />
                <p className="t-micro font-semibold text-[var(--ink)]">
                  {meta.degree} · Class of {meta.graduationYear} ·{' '}
                  <span className="font-mono-num font-bold text-[var(--rose)]">
                    CGPA {meta.cgpa}
                  </span>
                </p>
              </div>
              <span className="font-mono-num text-xs font-medium tracking-wide text-[var(--ink-muted)]">
                {meta.institution} · {meta.location}
              </span>
            </div>

            {/* Beat 2: Unboxed Architectural Wordmark Canvas between Sweeping Shoji Hairlines */}
            <div className="mt-5 sm:mt-6">
              <div className="hero-hairline-sweep h-[1px] w-full bg-gradient-to-r from-[var(--rose)] via-[var(--shoji-hairline-strong)] to-transparent" />
              <CursorGlow
                radius={520}
                glowColor={
                  isDark ? 'rgba(255, 154, 213, 0.14)' : 'rgba(184, 46, 150, 0.09)'
                }
                className="hero-beat-2 overflow-hidden bg-[var(--surface)]/58 px-2 py-5 backdrop-blur-xs sm:px-5 sm:py-6 md:px-7 md:py-8"
              >
                <div className="relative z-10">
                  <HeroPixelCanvas
                    wordmark={meta.displayName}
                    motionOn={motionOn}
                    isDark={isDark}
                  />
                  <div className="mt-3.5 flex flex-col gap-1 border-t shoji-rule pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <span className="font-mono-num text-[11px] font-bold tracking-[0.16em] text-[var(--rose)] uppercase">
                      Interactive Sakura Pixel Wordmark
                    </span>
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      Hover or tap letters to pulse neurons · Press{' '}
                      <kbd className="font-mono-num rounded border shoji-rule-strong px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
                        Ctrl K
                      </kbd>{' '}
                      to jump anywhere
                    </span>
                  </div>
                </div>
              </CursorGlow>
              <div className="hero-hairline-sweep h-[1px] w-full bg-gradient-to-r from-transparent via-[var(--shoji-hairline-strong)] to-[var(--kintsugi)]" />
            </div>

            {/* Beat 3: Asymmetric 7/5 Open Editorial Identity & Recruiter Actions */}
            <div className="hero-beat-3 mt-7 grid grid-cols-1 items-end gap-7 sm:mt-9 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h1 className="t-h2 text-[var(--ink)]">
                  AI, Machine Learning &amp;{' '}
                  <em className="font-editorial-italic text-[var(--rose)]">
                    Data Science
                  </em>{' '}
                  Systems
                </h1>
                <p className="t-body mt-3 max-w-2xl">
                  {meta.heroSubLines.join(' ')}
                </p>
              </div>

              <div className="flex flex-col items-stretch gap-4 sm:items-start lg:col-span-5 lg:items-end">
                <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3 lg:justify-end">
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                      onExploreProjects();
                    }}
                    className="btn-primary w-full sm:w-auto"
                  >
                    Explore Projects
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                      onOpenAboutPage();
                    }}
                    className="btn-pink w-full sm:w-auto"
                  >
                    About Sensei →
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
                      onOpenBot();
                    }}
                    className="btn-secondary w-full sm:w-auto"
                  >
                    Ask {meta.botProjectName}
                  </button>
                </div>

                {/* Direct Recruiter Links Strip */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-[var(--ink)] sm:gap-x-5">
                  <a
                    href={meta.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-clean"
                  >
                    GitHub ↗
                  </a>
                  <span aria-hidden="true" className="text-[var(--ink-muted)] opacity-50">
                    ·
                  </span>
                  <a
                    href={meta.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-clean"
                  >
                    LinkedIn ↗
                  </a>
                  <span aria-hidden="true" className="text-[var(--ink-muted)] opacity-50">
                    ·
                  </span>
                  <a
                    href={meta.resumeUrl}
                    download={meta.resumeFilename}
                    className="link-clean"
                  >
                    Download Resume PDF ↗
                  </a>
                </div>
              </div>
            </div>

            {/* Beat 4: Unified Architectural KPI Ledger (Replaces 4 Identical Boxes) */}
            <div className="hero-beat-4 mt-10 border-t border-b shoji-rule bg-[var(--surface)]/55 backdrop-blur-xs sm:mt-12">
              <div className="grid grid-cols-2 divide-y sm:divide-y-0 lg:grid-cols-4 lg:divide-x shoji-rule">
                {topStats.map((st, idx) => {
                  const theme = STAT_ACCENTS[idx % STAT_ACCENTS.length];
                  return (
                    <CursorGlow
                      key={st.label}
                      glowColor={theme.glow}
                      radius={260}
                      className={`group transition-colors duration-200 hover:bg-[var(--surface)]/75 ${
                        idx % 2 === 1 ? 'border-l shoji-rule lg:border-l-0' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', theme.waveHex)}
                        className="relative z-10 flex h-full w-full flex-col justify-between px-4 py-5 text-left sm:px-6 sm:py-6"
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
                          className="font-mono-num mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
                          style={{ color: theme.color }}
                        >
                          <AnimatedMetricValue
                            rawValue={st.value}
                            motionOn={motionOn}
                            triggerKey={entranceKey}
                          />
                        </p>
                        <p className="t-micro mt-1.5 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                          {st.label}
                        </p>
                      </button>
                    </CursorGlow>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
