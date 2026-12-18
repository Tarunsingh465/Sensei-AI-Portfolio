import React from 'react';
import type { ProfileReport } from '../types/profile';
import { HeroChapterHeader } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';
import { HeroPixelCanvas } from './HeroPixelCanvas';
import type { SakuraMode } from './PixelOverlays';
import { PixelSakuraBranch, PixelSakuraTree, SakuraFallCanvas } from './SakuraArt';

interface HeroAndAboutProps {
  profile: ProfileReport;
  motionOn: boolean;
  fxOn?: boolean;
  isDark: boolean;
  entranceKey: number;
  sakuraMode: SakuraMode;
}

export const HeroAndAbout: React.FC<HeroAndAboutProps> = ({
  profile,
  motionOn,
  fxOn = motionOn,
  isDark,
  entranceKey,
  sakuraMode,
}) => {
  const { meta } = profile;
  const heroSakuraOn = sakuraMode !== 'off';

  return (
    <section
      id="home"
      className="hero-stage-plane relative overflow-hidden pt-6 pb-8 sm:pt-8 sm:pb-10 lg:pt-10 lg:pb-12"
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
            className="pointer-events-none absolute -bottom-3 -left-6 z-[1] hidden h-44 w-44 opacity-35 xl:block dark:opacity-30"
          />
          <PixelSakuraTree
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute -right-6 -bottom-3 z-[1] hidden h-44 w-44 opacity-35 xl:block dark:opacity-30"
          />
          <SakuraFallCanvas
            active={fxOn && sakuraMode === 'hero-footer'}
            density="hero"
            darkBg={isDark}
            snowfall={isDark}
            className="z-[2]"
          />
        </>
      )}

      {/* Keyed by entranceKey so replaying the Torii gate replays the full staggered Hero rise */}
      <div key={entranceKey} className="studio-wrap relative z-10">
        {/* Beat 1: Prominent Bold Horizontal 00 PROFILE Chapter Header */}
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

        {/* Beat 3: Pure Unboxed Centered Display Headline with Subtle Sakura Accent */}
        <div className="hero-beat-3 mt-7 flex flex-col items-center text-center sm:mt-9">
          <h1 className="t-h1 max-w-4xl text-[var(--ink)]">
            AI, Machine Learning &amp;{' '}
            <em className="font-editorial-italic text-[var(--rose)]">
              Data Science
            </em>{' '}
            Systems
          </h1>
          <div
            aria-hidden="true"
            className="mt-4 flex w-40 items-center justify-center gap-3 sm:w-52"
          >
            <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[var(--rose)] to-[var(--sakura)]" />
            <span className="h-2 w-2 rotate-45 border border-[var(--kintsugi)] bg-[var(--rose)]" />
            <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[var(--rose)] to-[var(--sakura)]" />
          </div>
        </div>
      </div>
    </section>
  );
};
