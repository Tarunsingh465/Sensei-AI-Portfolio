import React from 'react';
import type { ProfileMeta } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { FooterShrineScene } from './FooterShrineScene';
import { PixelBitmapText } from './PixelBitmapText';
import type { SakuraMode } from './PixelOverlays';
import { PixelSakuraBranch, SakuraFallCanvas } from './SakuraArt';

interface FooterProps {
  meta: ProfileMeta;
  motionOn: boolean;
  fxOn?: boolean;
  isDark: boolean;
  sakuraMode: SakuraMode;
  onChangeSakuraMode: (mode: SakuraMode) => void;
  onOpenRecruiterBrief: () => void;
  onReplayIntro: () => void;
  onNavigate: (target: string) => void;
  onOpenBot: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  meta,
  motionOn,
  fxOn = motionOn,
  isDark,
  sakuraMode,
  onChangeSakuraMode,
  onOpenRecruiterBrief,
  onReplayIntro,
  onNavigate,
  onOpenBot,
}) => {
  const footerSakuraOn = sakuraMode !== 'off';

  return (
    <footer className="relative overflow-hidden bg-[#0A0A0A] text-white dark:bg-[#060914]">
      <div className="pixel-stair-bar relative z-20" aria-hidden="true" />

      {/* Falling Realistic Sakura Petals, Leaves & Snow (Hero & Footer mode) */}
      {sakuraMode === 'hero-footer' && (
        <SakuraFallCanvas
          active={fxOn && sakuraMode === 'hero-footer'}
          density="footer"
          darkBg
          snowfall={isDark}
          className={`z-[1] ${isDark ? 'opacity-78' : 'opacity-65'}`}
        />
      )}

      {/* Dedicated Top Overhanging Sakura Branches Zone (Clear Above All Footer Text) */}
      {footerSakuraOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none relative z-[2] h-16 w-full overflow-hidden md:h-20"
        >
          <PixelSakuraBranch
            darkBg
            className="absolute top-0 left-0 h-16 w-36 opacity-90 md:h-20 md:w-48"
          />
          <PixelSakuraBranch
            flipX
            darkBg
            className="absolute top-0 right-0 h-16 w-36 opacity-90 md:h-20 md:w-48"
          />
        </div>
      )}

      <div
        className={`studio-wrap relative z-10 ${
          footerSakuraOn ? 'pt-2 pb-6' : 'pt-12 pb-6'
        }`}
      >
        {/* Closing Full-Name Pixelated Heading + Quick Actions */}
        <div className="flex flex-col justify-between gap-8 border-b border-[#34253B] pb-9 dark:border-[#243359] lg:flex-row lg:items-end">
          <div
            data-rv="wipe-left"
            style={{ '--rv-i': 0 } as React.CSSProperties}
            className="max-w-[560px] flex-1"
          >
            <p className="font-mono-num text-sm font-bold tracking-wide text-[#FF9AD5]">
              AI &amp; DATA SCIENCE PORTFOLIO · SAKURA PIXEL EDITION
            </p>
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                onNavigate('home');
              }}
              aria-label={`${meta.displayName} closing pixel wordmark, return to top`}
              className="group mt-4 block w-full text-left"
            >
              <span className="sr-only">{meta.displayName}</span>
              <PixelBitmapText
                text={meta.displayName}
                bold
                fluid
                color="#FF9AD5"
                jitterOnHover
                motionOn={motionOn}
                className="block max-h-[68px] w-full drop-shadow-[3px_3px_0_#B82E96] transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </button>
          </div>

          <div
            data-rv="slide-right"
            style={{ '--rv-i': 1 } as React.CSSProperties}
            className="flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                onOpenRecruiterBrief();
              }}
              className="btn-pink btn-sm min-h-[44px] sm:min-h-[38px]"
            >
              About Sensei
            </button>
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                onOpenBot();
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#FF9AD5] bg-[#140D17] px-4 py-2 text-sm font-bold text-[#FF9AD5] transition-colors hover:bg-[#FF9AD5] hover:text-[#0A0A0A] sm:min-h-[38px]"
            >
              Chat with {meta.botProjectName}
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className="btn-gold-glow shape-petal min-h-[44px] px-4 py-2 text-sm sm:min-h-[38px]"
            >
              Replay Torii Gate
            </button>
          </div>
        </div>

        {/* Four Refined Bento Footer Cards */}
        <div className="mt-8 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div
            data-rv="rise"
            style={{ '--rv-i': 1 } as React.CSSProperties}
            className="footer-bento-card p-5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-[#FF9AD5] via-[#F5C76B] to-transparent"
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-[#FF9AD5]">Profile</p>
              <span className="font-mono-num text-[11px] font-bold text-[#9C86A8] dark:text-[#6B86BA]">
                01
              </span>
            </div>
            <p className="mt-2.5 text-base font-bold text-white">
              {meta.shortName}
            </p>
            <p className="mt-1 text-[15px] font-medium text-[#EFE6F2]">
              {meta.degree}
            </p>
            <p className="mt-1 text-sm font-medium text-[#D6C6DC]">
              {meta.location}
            </p>
          </div>

          <div
            data-rv="rise"
            style={{ '--rv-i': 2 } as React.CSSProperties}
            className="footer-bento-card p-5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-[#F5C76B] via-[#FF9AD5] to-transparent"
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-[#FF9AD5]">Sections</p>
              <span className="font-mono-num text-[11px] font-bold text-[#9C86A8] dark:text-[#6B86BA]">
                02
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2.5">
              {['home', 'skills', 'projects', 'experience', 'research', 'contact'].map(
                (sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                      onNavigate(sec);
                    }}
                    className="cursor-pointer text-[15px] font-semibold capitalize text-[#F5EDF7] transition-colors hover:text-[#FF9AD5]"
                  >
                    {sec}
                  </button>
                )
              )}
            </div>
          </div>

          <div
            data-rv="rise"
            style={{ '--rv-i': 3 } as React.CSSProperties}
            className="footer-bento-card p-5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-[#60A5FA] via-[#FF9AD5] to-transparent"
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-[#FF9AD5]">Links</p>
              <span className="font-mono-num text-[11px] font-bold text-[#9C86A8] dark:text-[#6B86BA]">
                03
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2.5 text-[15px]">
              <a
                href={meta.github}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white underline decoration-[#FF9AD5] decoration-2 underline-offset-4 hover:text-[#FF9AD5]"
              >
                GitHub ↗
              </a>
              <a
                href={meta.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white underline decoration-[#FF9AD5] decoration-2 underline-offset-4 hover:text-[#FF9AD5]"
              >
                LinkedIn ↗
              </a>
              <a
                href={`mailto:${meta.email}`}
                className="font-semibold text-white underline decoration-[#FF9AD5] decoration-2 underline-offset-4 hover:text-[#FF9AD5]"
              >
                Email
              </a>
            </div>
          </div>

          <div
            data-rv="rise"
            style={{ '--rv-i': 4 } as React.CSSProperties}
            className="footer-bento-card p-5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-[#34D399] via-[#FF9AD5] to-transparent"
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-[#FF9AD5]">
                {isDark ? 'Sakura & Snowfall' : 'Sakura Atmosphere'}
              </p>
              <span className="font-mono-num text-[11px] font-bold text-[#9C86A8] dark:text-[#6B86BA]">
                04
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  { id: 'hero-footer', label: 'Hero & Footer' },
                  { id: 'all-pages', label: 'All Pages' },
                  { id: 'off', label: 'Off' },
                ] as { id: SakuraMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={sakuraMode === opt.id}
                  onClick={() => onChangeSakuraMode(opt.id)}
                  className={`min-h-[40px] cursor-pointer rounded-lg border-2 px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors sm:min-h-0 sm:py-1.5 ${
                    sakuraMode === opt.id
                      ? 'border-[#FF9AD5] bg-[#FF9AD5] text-[#0B1020]'
                      : 'border-[#64506D] bg-[#0A0A0A] text-[#F2E9F5] hover:border-[#FF9AD5] hover:text-white dark:border-[#3A5085] dark:bg-[#0B1020]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Crisp High-Contrast Legal & Contact Row */}
        <div
          data-rv="fade"
          style={{ '--rv-i': 5 } as React.CSSProperties}
          className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#34253B] pt-5 text-sm font-medium text-[#E5D7EA] dark:border-[#243359]"
        >
          <p>
            © {new Date().getFullYear()} {meta.displayName} · Powered by{' '}
            {meta.botProjectName}
          </p>
          <a
            href={`mailto:${meta.email}`}
            className="font-mono-num font-semibold text-white underline decoration-[#FF9AD5]/70 underline-offset-4 hover:text-[#FF9AD5]"
          >
            {meta.email}
          </a>
        </div>
      </div>

      {/* Scenic Kyoto Shrine Path Horizon (Flush to Footer Bottom Edge) */}
      <FooterShrineScene />
      <div
        aria-hidden="true"
        className="mobile-bottom-spacer h-[calc(54px+env(safe-area-inset-bottom,0px))] w-full bg-[#1F172B] dark:bg-[#131F3D] lg:hidden"
      />
    </footer>
  );
};
