import React, { useState } from 'react';
import senseiCleanPortraitUrl from '../assets/images/sensei_clean_portrait_1796842402329.jpg';
import {
  PORTRAIT_THEMES,
  TARUN_PIXEL_PORTRAIT,
  type PortraitThemeId,
} from '../data/pixelPortrait';
import type { ProfileReport } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import type { SakuraMode } from './PixelOverlays';
import { PixelSakuraBranch, SakuraFallCanvas } from './SakuraArt';

interface AboutSenseiPageProps {
  profile: ProfileReport;
  isDark: boolean;
  motionOn: boolean;
  sakuraMode: SakuraMode;
  onChangeSakuraMode: (mode: SakuraMode) => void;
  onBack: () => void;
  onReplayIntro: () => void;
  onOpenBot: () => void;
}

const THEME_ORDER: PortraitThemeId[] = ['pinkInk', 'neuralBlue', 'neonMint'];

export const AboutSenseiPage: React.FC<AboutSenseiPageProps> = ({
  profile,
  isDark,
  motionOn,
  sakuraMode,
  onChangeSakuraMode,
  onBack,
  onReplayIntro,
  onOpenBot,
}) => {
  const [copied, setCopied] = useState(false);
  const [portraitLocked, setPortraitLocked] = useState(false);
  const [portraitHovered, setPortraitHovered] = useState(false);
  const [portraitTheme, setPortraitTheme] = useState<PortraitThemeId>('pinkInk');
  const [imgError, setImgError] = useState(false);

  const { meta, about } = profile;
  const activePalette = PORTRAIT_THEMES[portraitTheme];
  const showEnhancedPortrait = !imgError && (portraitLocked || portraitHovered);

  const handleTogglePortrait = (e: React.MouseEvent) => {
    triggerNeuronWaveFromEvent(e, 'widget', activePalette.sparkPrimary);
    setPortraitLocked((prev) => !prev);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(meta.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="pixel-dot-bg pixel-reveal relative overflow-hidden bg-[var(--canvas)] pb-20">
      {sakuraMode !== 'off' && (
        <>
          <PixelSakuraBranch
            darkBg={isDark}
            className="pointer-events-none absolute top-0 left-0 z-[1] h-20 w-40 opacity-85 sm:h-24 sm:w-48"
          />
          <PixelSakuraBranch
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute top-0 right-0 z-[1] h-20 w-40 opacity-85 sm:h-24 sm:w-48"
          />
        </>
      )}

      <div className="studio-wrap relative z-10 pt-6 sm:pt-8">
        {/* Top Action & Return Bar (Mirrors Project Case Study Flow) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
              onBack();
            }}
            className="btn-secondary btn-sm min-h-[44px]"
          >
            ← Back to Portfolio
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onReplayIntro}
              className="min-h-[44px] rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] whitespace-nowrap transition-colors hover:border-[var(--sakura)] hover:bg-[var(--sodium-soft)]"
            >
              Walk Kyoto Trail
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeSakuraMode(
                  sakuraMode === 'all-pages' ? 'hero-footer' : 'all-pages'
                )
              }
              className="min-h-[44px] rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] whitespace-nowrap transition-colors hover:border-[var(--sakura)] hover:bg-[var(--sodium-soft)]"
            >
              {isDark ? 'Sakura & Snow' : 'Sakura'}:{' '}
              {sakuraMode === 'all-pages' ? 'All Pages' : 'Hero & Footer'}
            </button>
          </div>
        </div>

        {/* Dedicated Editorial Profile & Interactive Portrait Split */}
        <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left Column: Interactive Pixel <-> Studio Portrait Stage */}
          <div className="bento-card flex flex-col items-center justify-between p-5 sm:p-6 lg:col-span-5">
            <div className="flex w-full items-center justify-between gap-2 pb-3">
              <span className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                {showEnhancedPortrait ? 'ENHANCED PORTRAIT' : 'SAKURA PIXEL MODE'}
              </span>
              <span className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">
                Hover / Tap
              </span>
            </div>

            <button
              type="button"
              onClick={handleTogglePortrait}
              onMouseEnter={() => setPortraitHovered(true)}
              onMouseLeave={() => setPortraitHovered(false)}
              aria-pressed={portraitLocked}
              aria-label={
                showEnhancedPortrait
                  ? 'Switch back to pixelated Sakura portrait'
                  : 'Reveal enhanced studio portrait of Tarun'
              }
              className="group relative aspect-square w-full max-w-[300px] overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] shadow-[4px_4px_0_var(--shadow-ink)] focus:outline-none"
            >
              <div
                className={`absolute inset-0 transition-all duration-300 ${
                  showEnhancedPortrait ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
                }`}
              >
                <svg
                  viewBox="0 0 32 32"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                  className="block h-full w-full"
                >
                  {TARUN_PIXEL_PORTRAIT.map((row, y) =>
                    row.split('').map((ch, x) => {
                      const fill = activePalette.colors[ch];
                      if (!fill) return null;
                      return (
                        <rect
                          key={`${x}-${y}`}
                          x={x}
                          y={y}
                          width={1.02}
                          height={1.02}
                          fill={fill}
                        />
                      );
                    })
                  )}
                </svg>
                <SakuraFallCanvas
                  active={motionOn && !showEnhancedPortrait}
                  density="portrait"
                  darkBg={isDark}
                  snowfall={isDark}
                />
              </div>

              {!imgError && (
                <img
                  src={senseiCleanPortraitUrl}
                  alt="Studio portrait of Tarun Singh"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-300 ${
                    showEnhancedPortrait ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
                  }`}
                />
              )}

              <div className="pointer-events-none absolute right-2 bottom-2 left-2 rounded-lg border border-[#0A0A0A] bg-[#0A0A0A]/85 px-2.5 py-1.5 text-center font-mono-num text-[11px] font-bold text-[#FF9AD5]">
                {portraitLocked
                  ? 'Tap to return to Pixel Art'
                  : showEnhancedPortrait
                    ? 'Tap to lock Studio Portrait'
                    : 'Tap to reveal Studio Portrait'}
              </div>
            </button>

            <div className="mt-4 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePortrait}
                className="btn-pink btn-sm min-h-[44px] w-full"
              >
                {portraitLocked ? 'Switch to Pixel Portrait' : 'Reveal Enhanced Portrait'}
              </button>

              <div
                className="grid grid-cols-3 gap-2"
                role="group"
                aria-label="Pixel portrait color palette"
              >
                {THEME_ORDER.map((id) => {
                  const theme = PORTRAIT_THEMES[id];
                  const active = portraitTheme === id && !showEnhancedPortrait;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', theme.sparkPrimary);
                        setPortraitTheme(id);
                        setPortraitLocked(false);
                      }}
                      className={`min-h-[40px] rounded-xl border-[1.5px] border-[var(--border-strong)] px-2 py-1 text-xs font-extrabold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[var(--tab-active-bg)] text-[var(--tab-active-fg)]'
                          : 'bg-[var(--sodium-soft)] text-[var(--ink)] hover:bg-[var(--sakura-light)]'
                      }`}
                    >
                      {theme.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Bio, Verified Credentials & Actions */}
          <div className="bento-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="t-micro font-bold text-[var(--rose)]">
                About Sensei · Personal Profile &amp; Journey
              </p>
              <h1 className="t-h1 mt-2 text-[var(--ink)]">{meta.displayName}</h1>
              <p className="font-editorial-italic mt-3 text-[1.2rem] leading-snug text-[var(--rose)] sm:text-[1.35rem]">
                {about.headline}
              </p>

              <div className="mt-4 space-y-3">
                {about.paragraphs.map((para, idx) => (
                  <p key={idx} className="t-body">
                    {para}
                  </p>
                ))}
              </div>

              {/* Clean Unboxed Key Details Grid */}
              <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--line)] pt-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-mono-num text-xs font-bold text-[var(--rose)]">
                    Degree &amp; Batch
                  </dt>
                  <dd className="mt-1 font-semibold text-[var(--ink)]">
                    {meta.degree} · Class of {meta.graduationYear}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-num text-xs font-bold text-[var(--rose)]">
                    Institution &amp; CGPA
                  </dt>
                  <dd className="mt-1 font-semibold text-[var(--ink)]">
                    {meta.institution} · {meta.cgpa} CGPA
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-num text-xs font-bold text-[var(--rose)]">
                    Location
                  </dt>
                  <dd className="mt-1 font-semibold text-[var(--ink)]">{meta.location}</dd>
                </div>
                <div>
                  <dt className="font-mono-num text-xs font-bold text-[var(--rose)]">
                    Daily Discipline
                  </dt>
                  <dd className="mt-1 font-semibold text-[var(--ink)]">
                    1100+ Day Japanese Language Streak
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3 border-t-2 border-[var(--border-strong)] pt-5">
              <a
                href={meta.resumeUrl}
                download={meta.resumeFilename}
                className="btn-primary min-h-[44px]"
              >
                Download Resume PDF
              </a>
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="btn-pink min-h-[44px]"
              >
                {copied ? 'Email Copied!' : 'Copy Email'}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'widget', '#2370E8');
                  onOpenBot();
                }}
                className="btn-secondary min-h-[44px]"
              >
                Ask {meta.botProjectName}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
