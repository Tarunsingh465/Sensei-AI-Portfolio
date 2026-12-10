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
  onOpenRecruiterBrief: () => void;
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
  onOpenRecruiterBrief,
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
      className="pixel-dot-bg relative overflow-hidden border-b-2 border-[var(--border-strong)] bg-gradient-to-b from-[#FFD8EF] via-[#FFF0FA] to-[#FFF5FB] pt-6 pb-16 dark:from-[#121D3A] dark:via-[#0D1429] dark:to-[#0B1020] lg:pt-8 lg:pb-20"
    >
      {/* Heavy Pixelated Sakura Trees, Branches & Falling Petals on the Front Section */}
      {heroSakuraOn && (
        <>
          <PixelSakuraBranch
            darkBg={isDark}
            className="pointer-events-none absolute top-0 left-0 z-[1] h-24 w-48 opacity-90 lg:h-32 lg:w-64"
          />
          <PixelSakuraBranch
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute top-0 right-0 z-[1] h-24 w-48 opacity-90 lg:h-32 lg:w-64"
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
            className="z-[2]"
          />
        </>
      )}

      <div className="studio-wrap relative z-10">
        {/* Compact Sakura & About Sensei Utility Strip */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)]/92 px-4 py-2.5 shadow-[3px_3px_0_var(--shadow-ink)] backdrop-blur-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
              SAKURA PETALS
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
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors duration-200 ${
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
                triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                onOpenRecruiterBrief();
              }}
              className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sakura)] px-3 py-1 font-display text-xs font-extrabold text-[#0B1020] whitespace-nowrap transition-colors duration-200 hover:bg-[var(--ink)] hover:text-[var(--canvas)] dark:border-[var(--sakura)]"
            >
              About Sensei
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 font-display text-xs font-bold text-[var(--ink)] whitespace-nowrap transition-colors duration-200 hover:border-[var(--sakura)] hover:bg-[var(--sodium-soft)]"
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
              className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-3 py-1 font-display text-xs font-bold text-[var(--ink)] whitespace-nowrap transition-colors duration-200 hover:bg-[var(--sakura)] hover:text-[#0B1020]"
            >
              FX: {motionOn ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        {/* Full-Width Interactive Pixelated TARUN SINGH Hero Banner (Spans Entire Horizontal Space) */}
        <div className="bento-card pixel-corner flex w-full flex-col justify-between p-6 md:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="t-micro font-bold text-[var(--rose)]">
              {meta.degree} · Class of {meta.graduationYear} · CGPA {meta.cgpa}
            </p>
            <span className="font-mono-num text-sm font-bold text-[var(--ink-muted)]">
              {meta.institution} · {meta.location}
            </span>
          </div>

          {/* Edge-to-Edge Interactive Pixelated TARUN SINGH Wordmark */}
          <div className="mt-5 w-full rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-4 py-5 shadow-[4px_4px_0_#FF9AD5] md:px-7 md:py-6">
            <HeroPixelCanvas
              wordmark={meta.displayName}
              motionOn={motionOn}
              isDark={isDark}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5">
              <span className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                INTERACTIVE SAKURA PIXEL WORDMARK
              </span>
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                Hover or click letters to pulse AI neurons · Open About Sensei for Tarun&apos;s interactive portrait
              </span>
            </div>
          </div>

          {/* Balanced Full-Width Identity Copy & Actions Row */}
          <div className="mt-7 grid grid-cols-1 items-end gap-6 border-t-2 border-[var(--border-strong)] pt-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="t-lead font-extrabold text-[var(--ink)]">
                AI, Machine Learning &amp; Data Science Engineer
              </p>
              <p className="t-body mt-2">
                Building grounded RAG pipelines, predictive maintenance models, and FastAPI backends — backed by mathematics, statistics, and optimization.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 lg:col-span-6 lg:items-end">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                    onExploreProjects();
                  }}
                  className="btn-primary"
                >
                  Explore Projects
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                    onOpenRecruiterBrief();
                  }}
                  className="btn-pink"
                >
                  About Sensei
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
                    onOpenBot();
                  }}
                  className="btn-secondary"
                >
                  Ask {meta.botProjectName}
                </button>
              </div>

              {/* Direct Links Line */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm font-bold text-[var(--ink)]">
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

        {/* Full-Width 4-Widget Visual KPI Strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {topStats.map((st, idx) => {
            const theme = STAT_ACCENTS[idx % STAT_ACCENTS.length];
            return (
              <button
                key={st.label}
                type="button"
                onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', theme.waveHex)}
                className="bento-card bento-card-interactive flex flex-col justify-between p-5 text-left md:p-6"
              >
                <div className="mb-4 flex items-center gap-1.5" aria-hidden="true">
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
                  className="font-mono-num text-3xl font-extrabold tracking-tight md:text-4xl"
                  style={{ color: theme.color }}
                >
                  {st.value}
                </p>
                <p className="t-micro mt-2 font-semibold text-[var(--ink-muted)]">
                  {st.label}
                </p>
              </button>
            );
          })}
        </div>

        {/* Concise Visual About Strip */}
        <div
          id="about"
          className="bento-card mt-6 grid grid-cols-1 items-stretch overflow-hidden lg:grid-cols-12"
        >
          <div className="flex flex-col justify-center bg-[var(--surface-dark)] p-6 text-[#F6F2F8] md:p-7 lg:col-span-4">
            <p className="t-micro font-bold text-[var(--sakura)]">
              About {meta.shortName}
            </p>
            <h2 className="t-lead mt-1.5 text-[#F6F2F8]">
              Mathematical depth meets production AI engineering.
            </h2>
          </div>
          <div className="flex items-center bg-[var(--surface)] p-6 md:p-7 lg:col-span-8">
            <p className="t-body text-[var(--ink)]">
              {meta.shortName} is a B.Tech Computer Science (Data Science) student at IPS Academy Indore working across hybrid RAG systems, predictive time-series ensembles, and FastAPI services — with hands-on experience at AlphaInfo Lab and Alfido Tech.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
