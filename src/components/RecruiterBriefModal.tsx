import React, { useEffect, useState } from 'react';
import senseiCleanPortraitUrl from '../assets/images/sensei_clean_portrait_1796842402329.jpg';
import {
  PORTRAIT_THEMES,
  TARUN_PIXEL_PORTRAIT,
  type PortraitThemeId,
} from '../data/pixelPortrait';
import type { FeaturedProject, ProfileReport } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { SakuraFallCanvas } from './SakuraArt';

interface RecruiterBriefModalProps {
  profile: ProfileReport;
  isOpen: boolean;
  isDark?: boolean;
  onClose: () => void;
  onOpenFlagship?: (project: FeaturedProject) => void;
  onOpenBot: () => void;
}

const THEME_ORDER: PortraitThemeId[] = ['pinkInk', 'neuralBlue', 'neonMint'];

export const RecruiterBriefModal: React.FC<RecruiterBriefModalProps> = ({
  profile,
  isOpen,
  isDark = false,
  onClose,
  onOpenBot,
}) => {
  const [copied, setCopied] = useState(false);
  const [portraitLocked, setPortraitLocked] = useState(false);
  const [portraitHovered, setPortraitHovered] = useState(false);
  const [portraitTheme, setPortraitTheme] = useState<PortraitThemeId>('pinkInk');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setPortraitLocked(false);
      setPortraitHovered(false);
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { meta } = profile;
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-sensei-title"
      onClick={onClose}
      className="fixed inset-0 z-[140] flex items-center justify-center bg-[#0A0A0A]/75 p-3 sm:p-5 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pixel-reveal relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] shadow-[8px_8px_0_#FF9AD5]"
      >
        {/* Sticky Dark Ink & Sakura Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b-2 border-[var(--border-strong)] bg-[var(--surface-dark)] px-5 py-4 text-white sm:px-6">
          <div className="min-w-0">
            <p className="font-mono-num text-xs font-extrabold tracking-widest text-[#FF9AD5]">
              ABOUT SENSEI · PERSONAL PROFILE
            </p>
            <h2
              id="about-sensei-title"
              className="font-display mt-0.5 text-xl font-semibold tracking-[-0.02em] text-white sm:text-2xl"
            >
              {meta.displayName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About Sensei"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FF9AD5] bg-[#160F1A] text-base font-extrabold text-[#FF9AD5] transition-colors hover:bg-[#FF9AD5] hover:text-[#0B1020] dark:bg-[#131C33]"
          >
            ✕
          </button>
        </div>

        {/* Clean Personal Profile Card Body (Zero Button Overflow) */}
        <div className="flex-1 overflow-y-auto bg-[var(--canvas)] p-5 sm:p-6">
          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12">
            {/* Left Column: Interactive Pixelated <-> Clean-Shaven Studio Portrait */}
            <div className="flex flex-col items-center rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] p-4 shadow-[4px_4px_0_#FF9AD5] md:col-span-5">
              <div className="flex w-full items-center justify-between gap-2 pb-3">
                <span className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                  {showEnhancedPortrait ? 'ENHANCED PORTRAIT' : 'SAKURA PIXEL MODE'}
                </span>
                <span className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">
                  Hover / Click
                </span>
              </div>

              {/* Interactive Square Portrait Stage */}
              <button
                type="button"
                onClick={handleTogglePortrait}
                onMouseEnter={() => setPortraitHovered(true)}
                onMouseLeave={() => setPortraitHovered(false)}
                aria-pressed={portraitLocked}
                aria-label={
                  showEnhancedPortrait
                    ? 'Switch back to pixelated Sakura portrait'
                    : 'Reveal enhanced clean-shaven studio portrait of Tarun'
                }
                className="group relative aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] shadow-[4px_4px_0_var(--shadow-ink)] focus:outline-none"
              >
                {/* Layer 1: Crisp 32x32 Pixelated Portrait + Falling Sakura Petals */}
                <div
                  className={`absolute inset-0 transition-all duration-300 ${
                    showEnhancedPortrait
                      ? 'scale-105 opacity-0'
                      : 'scale-100 opacity-100'
                  }`}
                >
                  <svg
                    viewBox="0 0 32 32"
                    shapeRendering="crispEdges"
                    aria-hidden="true"
                    className="h-full w-full block"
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
                    active={!showEnhancedPortrait}
                    density="portrait"
                    darkBg={isDark}
                    snowfall={isDark}
                  />
                </div>

                {/* Layer 2: Enhanced Clean-Shaven Studio Portrait */}
                {!imgError && (
                  <img
                    src={senseiCleanPortraitUrl}
                    alt="Clean-shaven studio portrait of Tarun Singh"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-300 ${
                      showEnhancedPortrait
                        ? 'scale-100 opacity-100'
                        : 'scale-95 opacity-0'
                    }`}
                  />
                )}

                {/* Subtle Bottom Interaction Hint Bar */}
                <div className="pointer-events-none absolute right-2 bottom-2 left-2 rounded-lg border border-[#0A0A0A] bg-[#0A0A0A]/85 px-2.5 py-1 text-center font-mono-num text-[11px] font-bold text-[#FF9AD5]">
                  {portraitLocked
                    ? 'Click to return to Pixel Art'
                    : showEnhancedPortrait
                      ? 'Click to lock Enhanced View'
                      : 'Interact to reveal portrait'}
                </div>
              </button>

              {/* Explicit Toggle Button + Pixel Palette Controls */}
              <div className="mt-3.5 flex w-full flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleTogglePortrait}
                  className="btn-pink btn-sm w-full"
                >
                  {portraitLocked ? 'Switch to Pixel Portrait' : 'Reveal Enhanced Portrait'}
                </button>

                <div
                  className="grid grid-cols-3 gap-1.5"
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
                        className={`rounded-lg border-[1.5px] border-[var(--border-strong)] px-2 py-1 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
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

            {/* Right Column: Clean Personal & Academic Info Only */}
            <div className="flex flex-col gap-3.5 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[4px_4px_0_var(--shadow-ink)] md:col-span-7">
              <div className="border-b border-[var(--line)] pb-3">
                <p className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                  PERSONAL &amp; ACADEMIC DETAILS
                </p>
                <p className="mt-1 text-sm font-medium text-[var(--ink-muted)]">
                  Verified profile identity &amp; direct contact links.
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--line)] bg-[var(--sodium-soft)] p-3">
                  <dt className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                    Name
                  </dt>
                  <dd className="mt-1 font-display text-base font-semibold tracking-[-0.012em] text-[var(--ink)]">
                    {meta.displayName}
                  </dd>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--sodium-soft)] p-3">
                  <dt className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                    Batch &amp; CGPA
                  </dt>
                  <dd className="mt-1 font-mono-num text-base font-extrabold text-[var(--ink)]">
                    Class of {meta.graduationYear} · {meta.cgpa} CGPA
                  </dd>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--sodium-soft)] p-3 sm:col-span-2">
                  <dt className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                    Degree
                  </dt>
                  <dd className="mt-1 text-[15px] font-bold text-[var(--ink)]">
                    {meta.degree}
                  </dd>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--sodium-soft)] p-3 sm:col-span-2">
                  <dt className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                    College / Institution
                  </dt>
                  <dd className="mt-1 text-[15px] font-bold text-[var(--ink)]">
                    {meta.institution}
                  </dd>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--sodium-soft)] p-3">
                  <dt className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                    Location
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-[var(--ink)]">
                    {meta.location}
                  </dd>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--sodium-soft)] p-3">
                  <dt className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                    Email
                  </dt>
                  <dd className="mt-1 truncate font-mono-num text-sm font-bold text-[var(--ink)]">
                    {meta.email}
                  </dd>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--sodium-soft)] p-3 sm:col-span-2">
                  <dt className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                    Core Focus
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-[var(--ink)]">
                    AI &amp; Machine Learning · Generative AI / RAG · Data Science · FastAPI
                  </dd>
                </div>
              </dl>

              {/* Clean Direct Links Row */}
              <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--line)] pt-3.5 text-sm font-bold">
                <a
                  href={meta.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-clean"
                >
                  GitHub ↗
                </a>
                <a
                  href={meta.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-clean"
                >
                  LinkedIn ↗
                </a>
                <a
                  href={`mailto:${meta.email}`}
                  className="link-clean"
                >
                  Send Email ↗
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bounded Action Bar (Zero Overflow On Any Screen) */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={meta.resumeUrl}
              download={meta.resumeFilename}
              className="btn-primary btn-sm"
            >
              Download Resume PDF
            </a>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="btn-pink btn-sm"
            >
              {copied ? 'Email Copied!' : 'Copy Email'}
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'widget', '#2370E8');
              onClose();
              onOpenBot();
            }}
            className="btn-secondary btn-sm"
          >
            Ask {meta.botProjectName}
          </button>
        </div>
      </div>
    </div>
  );
};
