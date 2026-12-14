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
  { color: 'var(--rose)', glow: 'rgba(184, 37, 122, 0.14)', waveHex: '#FF8AD2' },
  { color: 'var(--blue)', glow: 'rgba(96, 165, 250, 0.14)', waveHex: '#60A5FA' },
  { color: 'var(--teal)', glow: 'rgba(52, 211, 153, 0.14)', waveHex: '#34D399' },
  { color: 'var(--kintsugi)', glow: 'rgba(245, 199, 107, 0.15)', waveHex: '#F5C76B' },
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
      className="relative overflow-hidden border-b shoji-rule bg-gradient-to-b from-[#F7E9EF] via-[#FAF6F0] to-[var(--canvas)] pt-3.5 pb-12 sm:pt-5 sm:pb-16 dark:from-[#111C35] dark:via-[#0D1529] dark:to-[#0B1120] lg:pt-6 lg:pb-20"
    >
      {/* Softened Atmospheric Sakura Branches & Falling Petals / Snow (Never Obscuring Controls) */}
      {heroSakuraOn && (
        <>
          <PixelSakuraBranch
            darkBg={isDark}
            className="pointer-events-none absolute top-0 left-0 z-[1] h-16 w-32 opacity-40 sm:h-22 sm:w-44 lg:h-28 lg:w-56 dark:opacity-35"
          />
          <PixelSakuraBranch
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute top-0 right-0 z-[1] h-16 w-32 opacity-40 sm:h-22 sm:w-44 lg:h-28 lg:w-56 dark:opacity-35"
          />
          <PixelSakuraTree
            darkBg={isDark}
            className="pointer-events-none absolute -bottom-3 -left-6 z-[1] hidden h-48 w-48 opacity-50 xl:block dark:opacity-45"
          />
          <PixelSakuraTree
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute -right-6 -bottom-3 z-[1] hidden h-48 w-48 opacity-50 xl:block dark:opacity-45"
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

      {/* Keyed by entranceKey so replaying the Torii gate replays the full 4-beat Shoji Hero stagger */}
      <div key={entranceKey} className="studio-wrap relative z-10">
        {/* Beat 1: High-Contrast Frosted-Tinted Utility Control Bar (Zero Background Text Collision) */}
        <div className="hero-beat-1 frosted-bar mb-6 flex flex-col gap-3 rounded-2xl px-3.5 py-3 sm:mb-8 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono-num rounded-lg border border-[var(--rose)]/35 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-extrabold tracking-[0.12em] text-[var(--rose)] uppercase">
              {isDark ? 'Night Sakura & Snow' : 'Sakura Petals'}
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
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
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                      onChangeSakuraMode(opt.id);
                    }}
                    className="filter-tab-btn min-h-[34px] px-3 py-1 text-xs"
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'page', '#FF8AD2');
                onOpenAboutPage();
              }}
              className="btn-frosted-accent shape-petal btn-shimmer-sweep min-h-[36px] px-3.5 py-1.5 text-xs"
            >
              About Sensei →
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className="btn-gold-glow shape-petal min-h-[36px] px-3.5 py-1.5 text-xs"
            >
              Replay Torii Gate
            </button>
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
                onToggleMotion();
              }}
              aria-pressed={motionOn}
              className={`shape-capsule min-h-[36px] border-[1.5px] px-3.5 py-1.5 font-mono-num text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 ${
                motionOn
                  ? 'border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)] shadow-[0_4px_14px_rgba(52,211,153,0.22)]'
                  : 'border-[var(--btn-glass-border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)] hover:border-[var(--rose)] hover:text-[var(--ink)]'
              }`}
            >
              FX: {motionOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Open Ma Editorial Stage with Left Vertical English → Kanji Chapter Rail */}
        <div className="flex items-stretch gap-6 xl:gap-10">
          <VerticalChapterRail
            english="PROFILE"
            kanji="序"
            number="00"
            meaning="Opening"
            className="pt-2"
          />

          <div className="min-w-0 flex-1">
            {/* Credential Metadata Line */}
            <div className="hero-beat-1 flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:justify-between">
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
            <div className="mt-4 sm:mt-6">
              <div className="hero-hairline-sweep h-[1px] w-full bg-gradient-to-r from-[var(--rose)] via-[var(--shoji-hairline-strong)] to-transparent" />
              <CursorGlow
                radius={520}
                glowColor={
                  isDark ? 'rgba(255, 138, 210, 0.14)' : 'rgba(184, 37, 122, 0.08)'
                }
                className="hero-beat-2 overflow-hidden bg-[var(--surface)]/80 px-2.5 py-4 backdrop-blur-sm sm:px-5 sm:py-6 md:px-7 md:py-7"
              >
                <div className="relative z-10">
                  <HeroPixelCanvas
                    wordmark={meta.displayName}
                    motionOn={motionOn}
                    isDark={isDark}
                  />
                  <div className="mt-3 flex flex-col gap-1 border-t shoji-rule pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <span className="font-mono-num text-[11px] font-bold tracking-[0.16em] text-[var(--rose)] uppercase">
                      Interactive Sakura Pixel Wordmark
                    </span>
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      Hover or tap letters to pulse neurons · Press{' '}
                      <kbd className="font-mono-num rounded border border-[var(--btn-glass-border)] bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
                        Ctrl K
                      </kbd>{' '}
                      to jump anywhere
                    </span>
                  </div>
                </div>
              </CursorGlow>
              <div className="hero-hairline-sweep h-[1px] w-full bg-gradient-to-r from-transparent via-[var(--shoji-hairline-strong)] to-[var(--kintsugi)]" />
            </div>

            {/* Beat 3: Asymmetric Open Editorial Identity & Tactile Recruiter Actions */}
            <div className="hero-beat-3 mt-6 grid grid-cols-1 items-end gap-6 sm:mt-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h1 className="t-h2 text-[var(--ink)]">
                  AI, Machine Learning &amp;{' '}
                  <em className="font-editorial-italic text-[var(--rose)]">
                    Data Science
                  </em>{' '}
                  Systems
                </h1>
                <p className="t-body mt-2.5 max-w-2xl">
                  {meta.heroSubLines.join(' ')}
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

                {/* Direct Recruiter Links — Vibrant Three-Tone Luminous Micro-Buttons */}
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

            {/* Beat 4: Unified Architectural KPI Ledger (Adapts Cleanly to Half-Screen Widths) */}
            <div className="hero-beat-4 mt-8 border-t border-b shoji-rule bg-[var(--surface)]/80 backdrop-blur-sm sm:mt-10">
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
        </div>
      </div>
    </section>
  );
};
