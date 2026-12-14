import React from 'react';
import type { ProfileMeta } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { PixelBitmapText } from './PixelBitmapText';
import type { SakuraMode } from './PixelOverlays';
import { PixelSakuraBranch, PixelSakuraTree, SakuraFallCanvas } from './SakuraArt';

interface FooterProps {
  meta: ProfileMeta;
  motionOn: boolean;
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

      {/* Falling Realistic Sakura Petals, Leaves & Snow (Active in Hero & Footer mode; All Pages uses unified full-screen layer) */}
      {sakuraMode === 'hero-footer' && (
        <SakuraFallCanvas
          active={motionOn && sakuraMode === 'hero-footer'}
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
          footerSakuraOn ? 'pt-2 pb-10' : 'py-14'
        }`}
      >
        {/* Closing Full-Name Pixelated Heading (TARUN SINGH in Sakura Pink on Jet Ink) */}
        <div className="flex flex-col justify-between gap-8 border-b border-[#34253B] pb-10 dark:border-[#243359] lg:flex-row lg:items-end">
          <div className="max-w-[560px] flex-1">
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

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                onOpenRecruiterBrief();
              }}
              className="btn-pink btn-sm"
            >
              About Sensei
            </button>
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                onOpenBot();
              }}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl border-2 border-[#FF9AD5] bg-[#140D17] px-4 py-2 text-sm font-bold text-[#FF9AD5] transition-colors hover:bg-[#FF9AD5] hover:text-[#0A0A0A]"
            >
              Chat with {meta.botProjectName}
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl border-2 border-[#7E6A85] bg-[#140D17] px-4 py-2 text-sm font-bold text-white transition-colors hover:border-[#FF9AD5] hover:text-[#FF9AD5]"
            >
              Replay Torii Gate
            </button>
          </div>
        </div>

        {/* High-Contrast Footer Columns with Solid Dark Ink Readability Backing */}
        <div className="mt-8 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#34253B] bg-[#140E18]/95 p-5 dark:border-[#26365E] dark:bg-[#0E162B]/95">
            <p className="text-sm font-extrabold text-[#FF9AD5]">Profile</p>
            <p className="mt-2 text-base font-bold text-white">
              {meta.shortName}
            </p>
            <p className="mt-1 text-[15px] font-medium text-[#EFE6F2]">
              {meta.degree}
            </p>
            <p className="mt-1 text-sm font-medium text-[#D6C6DC]">
              {meta.location}
            </p>
          </div>

          <div className="rounded-2xl border border-[#34253B] bg-[#140E18]/95 p-5 dark:border-[#26365E] dark:bg-[#0E162B]/95">
            <p className="text-sm font-extrabold text-[#FF9AD5]">Sections</p>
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
                    className="text-[15px] font-semibold capitalize text-[#F5EDF7] transition-colors hover:text-[#FF9AD5]"
                  >
                    {sec}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#34253B] bg-[#140E18]/95 p-5 dark:border-[#26365E] dark:bg-[#0E162B]/95">
            <p className="text-sm font-extrabold text-[#FF9AD5]">Links</p>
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

          <div className="rounded-2xl border border-[#34253B] bg-[#140E18]/95 p-5 dark:border-[#26365E] dark:bg-[#0E162B]/95">
            <p className="text-sm font-extrabold text-[#FF9AD5]">
              {isDark ? 'Sakura & Snowfall' : 'Sakura Atmosphere'}
            </p>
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
                  className={`rounded-lg border-2 px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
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

        {/* Crisp High-Contrast Legal & Contact Bottom Row (Zero Tree Overlap) */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#34253B] pt-6 text-sm font-medium text-[#E5D7EA] dark:border-[#243359]">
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

      {/* Dedicated Scenic Japanese Sakura Horizon Strip Below All Text */}
      {footerSakuraOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none relative z-[2] mt-2 h-24 w-full overflow-hidden border-t border-[#24192A] bg-gradient-to-t from-[#1A0E1E] to-transparent dark:border-[#1E2B4F] dark:from-[#0C142B] sm:h-28"
        >
          <PixelSakuraTree
            darkBg
            className="absolute bottom-0 left-3 h-24 w-24 opacity-90 sm:left-8 sm:h-28 sm:w-28"
          />
          <PixelSakuraTree
            flipX
            darkBg
            className="absolute right-3 bottom-0 h-24 w-24 opacity-90 sm:right-8 sm:h-28 sm:w-28"
          />
          {/* Subtle Center Pixel Japanese Torii Silhouette + Ground Blossom Pixels */}
          <svg
            viewBox="0 0 120 28"
            shapeRendering="crispEdges"
            className="absolute bottom-0 left-1/2 h-14 w-auto -translate-x-1/2 opacity-80 sm:h-16"
          >
            {/* Pixel Torii Gate Silhouette */}
            <rect x="44" y="4" width="32" height="2" fill="#FF9AD5" />
            <rect x="42" y="3" width="3" height="2" fill="#FF9AD5" />
            <rect x="75" y="3" width="3" height="2" fill="#FF9AD5" />
            <rect x="47" y="9" width="26" height="2" fill="#B82E96" />
            <rect x="51" y="6" width="3" height="22" fill="#B82E96" />
            <rect x="66" y="6" width="3" height="22" fill="#B82E96" />
            <rect x="58" y="6" width="4" height="3" fill="#FF9AD5" />
            {/* Scattered Fallen Sakura Petals Along Ground */}
            <rect x="8" y="25" width="4" height="2" fill="#FF9AD5" />
            <rect x="18" y="26" width="3" height="2" fill="#F3ACF0" />
            <rect x="29" y="25" width="3" height="2" fill="#22C98A" />
            <rect x="38" y="26" width="4" height="2" fill="#FFD6EE" />
            <rect x="82" y="25" width="4" height="2" fill="#FF9AD5" />
            <rect x="92" y="26" width="3" height="2" fill="#22C98A" />
            <rect x="104" y="25" width="4" height="2" fill="#F3ACF0" />
          </svg>
        </div>
      )}
    </footer>
  );
};
