import React from 'react';
import type { ProfileReport } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroPixelCanvas } from './HeroPixelCanvas';
import type { SakuraMode } from './PixelOverlays';
import { PixelSakuraBranch, PixelSakuraTree, SakuraFallCanvas } from './SakuraArt';

interface HeroAndAboutProps {
  profile: ProfileReport;
  motionOn: boolean;
  isDark: boolean;
  sakuraMode: SakuraMode;
  onChangeSakuraMode: (mode: SakuraMode) => void;
  onToggleMotion: () => void;
  onOpenAboutPage: () => void;
  onReplayIntro: () => void;
  onExploreProjects: () => void;
  onOpenBot: () => void;
}

const STAT_ACCENTS = [
  { color: 'var(--rose)', pixelBg: 'var(--sakura-light)', waveHex: '#FF9AD5' },
  { color: 'var(--blue)', pixelBg: 'var(--blue-soft)', waveHex: '#60A5FA' },
  { color: 'var(--teal)', pixelBg: 'var(--teal-soft)', waveHex: '#34D399' },
  { color: 'var(--violet)', pixelBg: 'var(--violet-soft)', waveHex: '#A78BFA' },
];

export const HeroAndAbout: React.FC<HeroAndAboutProps> = ({
  profile,
  motionOn,
  isDark,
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
      className="pixel-dot-bg relative overflow-hidden border-b-2 border-[var(--border-strong)] bg-gradient-to-b from-[#FFD8EF] via-[#FFF0FA] to-[#FFF5FB] pt-4 pb-12 sm:pt-6 sm:pb-16 dark:from-[#121D3A] dark:via-[#0D1429] dark:to-[#0B1020] lg:pt-8 lg:pb-20"
    >
      {/* Pixelated Sakura Trees, Branches & Falling Petals (Blended with Snowfall in Dark Mode) */}
      {heroSakuraOn && (
        <>
          <PixelSakuraBranch
            darkBg={isDark}
            className="pointer-events-none absolute top-0 left-0 z-[1] h-20 w-40 opacity-85 sm:h-24 sm:w-48 lg:h-32 lg:w-64"
          />
          <PixelSakuraBranch
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute top-0 right-0 z-[1] h-20 w-40 opacity-85 sm:h-24 sm:w-48 lg:h-32 lg:w-64"
          />
          <PixelSakuraTree
            darkBg={isDark}
            className="pointer-events-none absolute -bottom-3 -left-6 z-[1] hidden h-52 w-52 opacity-75 xl:block"
          />
          <PixelSakuraTree
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute -right-6 -bottom-3 z-[1] hidden h-52 w-52 opacity-75 xl:block"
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

      <div className="studio-wrap relative z-10">
        {/* Compact Responsive Atmosphere & Dedicated About Sensei Utility Strip */}
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)]/92 px-3.5 py-3 shadow-[3px_3px_0_var(--shadow-ink)] backdrop-blur-xs sm:mb-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num text-[11px] font-extrabold text-[var(--rose)] sm:text-xs">
              {isDark ? 'NIGHT SAKURA & SNOW' : 'SAKURA PETALS'}
            </span>
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--sodium-soft)] p-0.5"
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
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors duration-200 ${
                      active
                        ? 'bg-[var(--tab-active-bg)] text-[var(--tab-active-fg)]'
                        : 'text-[var(--ink)] hover:bg-[var(--sakura-light)]'
                    }`}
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
                triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                onOpenAboutPage();
              }}
              className="min-h-[38px] rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sakura)] px-3 py-1 font-display text-xs font-extrabold text-[#0B1020] whitespace-nowrap transition-colors duration-200 hover:bg-[var(--ink)] hover:text-[var(--canvas)] dark:border-[var(--sakura)]"
            >
              About Sensei →
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className="min-h-[38px] rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 font-display text-xs font-bold text-[var(--ink)] whitespace-nowrap transition-colors duration-200 hover:border-[var(--sakura)] hover:bg-[var(--sodium-soft)]"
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
              className="min-h-[38px] rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-3 py-1 font-display text-xs font-bold text-[var(--ink)] whitespace-nowrap transition-colors duration-200 hover:bg-[var(--sakura)] hover:text-[#0B1020]"
            >
              FX: {motionOn ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        {/* Full-Width Interactive Pixelated TARUN SINGH Hero Banner */}
        <div className="bento-card pixel-corner flex w-full flex-col justify-between p-4 sm:p-6 md:p-8 lg:p-10">
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            <p className="t-micro font-bold text-[var(--rose)]">
              {meta.degree} · Class of {meta.graduationYear} · CGPA {meta.cgpa}
            </p>
            <span className="font-mono-num text-xs font-bold text-[var(--ink-muted)] sm:text-sm">
              {meta.institution} · {meta.location}
            </span>
          </div>

          {/* Edge-to-Edge Interactive Pixelated Wordmark */}
          <div className="mt-4 w-full rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-3 py-4 shadow-[4px_4px_0_#FF9AD5] sm:mt-5 sm:px-5 sm:py-5 md:px-7 md:py-6">
            <HeroPixelCanvas
              wordmark={meta.displayName}
              motionOn={motionOn}
              isDark={isDark}
            />
            <div className="mt-3 flex flex-col gap-1 border-t border-[var(--line)] pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
              <span className="font-mono-num text-[11px] font-extrabold text-[var(--rose)] sm:text-xs">
                INTERACTIVE SAKURA PIXEL WORDMARK
              </span>
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                Hover or tap letters to pulse AI neurons · Open About Sensei for Tarun&apos;s dedicated profile page
              </span>
            </div>
          </div>

          {/* Balanced Identity Copy & Actions Row */}
          <div className="mt-5 grid grid-cols-1 items-end gap-5 border-t-2 border-[var(--border-strong)] pt-5 sm:mt-7 sm:gap-6 sm:pt-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="t-lead font-extrabold text-[var(--ink)]">
                AI, Machine Learning &amp; Data Science Engineer
              </p>
              <p className="t-body mt-2">
                Building grounded RAG pipelines, predictive maintenance models, and FastAPI backends — backed by mathematics, statistics, and optimization.
              </p>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:items-start lg:col-span-6 lg:items-end">
              <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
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

              {/* Direct Links Line */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm font-bold text-[var(--ink)] sm:gap-x-5">
                <a
                  href={meta.github}
                  target="_blank"
                  rel="noreferrer"
                  className="link-clean"
                >
                  GitHub ↗
                </a>
                <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                <a
                  href={meta.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="link-clean"
                >
                  LinkedIn ↗
                </a>
                <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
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
        </div>

        {/* Full-Width 4-Widget Visual KPI Strip (Mobile 2-col -> Tablet 2-col -> Desktop 4-col) */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 lg:grid-cols-4">
          {topStats.map((st, idx) => {
            const theme = STAT_ACCENTS[idx % STAT_ACCENTS.length];
            return (
              <button
                key={st.label}
                type="button"
                onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', theme.waveHex)}
                className="bento-card bento-card-interactive flex flex-col justify-between p-4 text-left sm:p-5 md:p-6"
              >
                <div className="mb-3 flex items-center gap-1.5 sm:mb-4" aria-hidden="true">
                  <span
                    className="inline-block h-3 w-3 border-[1.5px] border-[var(--border-strong)]"
                    style={{ backgroundColor: theme.pixelBg }}
                  />
                  <span
                    className="inline-block h-3 w-6 border-[1.5px] border-[var(--border-strong)]"
                    style={{ backgroundColor: theme.color }}
                  />
                </div>
                <p
                  className="font-mono-num text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl"
                  style={{ color: theme.color }}
                >
                  {st.value}
                </p>
                <p className="t-micro mt-1.5 text-xs font-semibold text-[var(--ink-muted)] sm:mt-2 sm:text-sm">
                  {st.label}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
