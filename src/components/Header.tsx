import React, { useEffect, useRef, useState } from 'react';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { AmbientMusicControl } from './AmbientMusicControl';
import type { SakuraMode } from './PixelOverlays';
import { PWAInstallButton } from './PWAControls';
import { ReadingProgressBar } from './ReadingProgressBar';

export type SurfaceName = 'sodium' | 'paper' | 'ink';
export type ThemeMode = 'light' | 'dark';

interface HeaderProps {
  displayName: string;
  resumeUrl: string;
  resumeFilename: string;
  activeNav: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  motionOn: boolean;
  sakuraMode: SakuraMode;
  onChangeSakuraMode: (mode: SakuraMode) => void;
  onToggleMotion: () => void;
  onOpenAboutPage: () => void;
  onReplayIntro: () => void;
  onNavigate: (target: string) => void;
}

const NAV_ITEMS = [
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'research', label: 'Research' },
  { id: 'contact', label: 'Contact' },
];

const SunIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56" />
  </svg>
);

const MoonIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7Z" />
  </svg>
);

/** Refined 5-petal subtle sakura crest accent for the redesigned Tarun Singh monogram */
const SakuraCrestIcon: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="shrink-0 transition-transform duration-300 group-hover:rotate-45"
  >
    <g transform="translate(12, 12)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={deg}
          transform={`rotate(${deg})`}
          d="M0,-2 C2.8,-4 4.2,-8.6 1.6,-10.8 L0,-9.1 L-1.6,-10.8 C-4.2,-8.6 -2.8,-4 0,-2 Z"
          fill={isDark ? '#FF9AD5' : '#D9469F'}
        />
      ))}
      <circle cx="0" cy="0" r="2.1" fill={isDark ? '#FBBF24' : '#0A0A0A'} />
    </g>
  </svg>
);

export const Header: React.FC<HeaderProps> = ({
  displayName,
  resumeUrl,
  resumeFilename,
  activeNav,
  theme,
  onToggleTheme,
  motionOn,
  sakuraMode,
  onChangeSakuraMode,
  onToggleMotion,
  onOpenAboutPage,
  onReplayIntro,
  onNavigate,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const swipeStartXRef = useRef<number | null>(null);
  const isDark = theme === 'dark';

  const nameParts = displayName.trim().split(/\s+/);
  const firstName = nameParts[0] || 'Tarun';
  const lastName = nameParts.slice(1).join(' ') || 'Singh';

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLink = (id: string, e: React.MouseEvent) => {
    triggerNeuronWaveFromEvent(e, 'page');
    setMenuOpen(false);
    onNavigate(id);
  };

  const handleThemeClick = (e: React.MouseEvent) => {
    triggerNeuronWaveFromEvent(e, 'widget', isDark ? '#FBBF24' : '#FF9AD5');
    onToggleTheme();
  };

  return (
    <>
      <header className="fixed top-0 right-0 left-0 z-50 flex h-[var(--header-h)] items-center border-b border-[var(--line)] bg-[var(--header-bg)] backdrop-blur-md">
        <div className="studio-wrap flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Redesigned Refined Serif & Outfit Monogram with Subtle Sakura Crest */}
          <button
            type="button"
            onClick={(e) => handleLink('home', e)}
            aria-label={`${displayName}, return to top`}
            className="group relative flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left whitespace-nowrap transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none"
          >
            {/* Editorial Serif TS Monogram Medallion */}
            <span
              aria-hidden="true"
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 ${
                isDark
                  ? 'border-[#FF9AD5]/55 bg-gradient-to-br from-[#1B274C] to-[#0D1429] text-[#FFE8F6] shadow-[0_0_16px_rgba(255,154,213,0.22)] group-hover:border-[#FF9AD5] group-hover:shadow-[0_0_22px_rgba(255,154,213,0.42)]'
                  : 'border-[#0A0A0A]/20 bg-gradient-to-br from-[#FFF0FA] to-[#FFD8EF] text-[#0A0A0A] shadow-[0_2px_10px_rgba(184,46,150,0.14)] group-hover:border-[#B82E96]'
              }`}
            >
              <span className="font-serif-brand text-[16px] font-bold italic leading-none tracking-tight">
                TS
              </span>
              <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--surface)] shadow-xs">
                <SakuraCrestIcon isDark={isDark} />
              </span>
            </span>

            {/* Single-Line Adaptive Editorial Wordmark */}
            <span className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span
                className={`font-serif-brand text-[19px] font-bold tracking-tight transition-colors duration-200 sm:text-[21px] ${
                  isDark
                    ? 'text-[#FFF7FB] group-hover:text-[#FF9AD5]'
                    : 'text-[#0A0A0A] group-hover:text-[#B82E96]'
                }`}
              >
                {firstName}
              </span>
              <span
                className={`font-display text-[17px] font-semibold tracking-tight transition-colors duration-200 sm:text-[18.5px] ${
                  isDark
                    ? 'text-[#FF9AD5] group-hover:text-[#FFF7FB]'
                    : 'text-[#B82E96] group-hover:text-[#0A0A0A]'
                }`}
              >
                {lastName}
              </span>
            </span>
          </button>

          {/* Zone 2: 5 Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 xl:gap-8 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => handleLink(item.id, e)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 py-1 font-display text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 ${
                    isActive
                      ? 'text-[var(--ink)] underline decoration-[var(--sakura)] decoration-[3px] underline-offset-8'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Sound Control + Light/Dark Switch + Free PWA Install + Primary CTA */}
          <div className="flex shrink-0 items-center gap-2">
            <AmbientMusicControl variant="popover" />

            <button
              type="button"
              onClick={handleThemeClick}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-2.5 font-display text-xs font-bold text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)] whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sakura)] hover:bg-[var(--sakura)] hover:text-[#0B1020] dark:border-[#3A5085] dark:bg-[#172240] dark:text-[#F6F2F8] dark:hover:border-[var(--sakura)] dark:hover:bg-[var(--sakura)] dark:hover:text-[#0B1020]"
            >
              <span className="inline-flex items-center justify-center text-[var(--rose)] dark:text-[#FBBF24]">
                {isDark ? <SunIcon /> : <MoonIcon />}
              </span>
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <PWAInstallButton compact className="hidden md:inline-flex" />

            <a
              href={resumeUrl}
              download={resumeFilename}
              className="btn-primary btn-sm hidden lg:inline-flex"
            >
              Resume PDF
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-overlay"
              className="btn-pink btn-sm min-h-[40px] lg:hidden"
            >
              Menu
            </button>
          </div>
        </div>
      </header>

      {/* GPU-Composited Thin Top Reading-Progress Bar */}
      <ReadingProgressBar isDark={isDark} />

      {/* Compact Mobile & Tablet Bottom Floating Thumb Quick-Bar (Strictly <= 15% Combined Sticky Height) */}
      <nav
        aria-label="Quick mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--line)] bg-[var(--header-bg)] backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mx-auto grid h-[54px] max-w-xl grid-cols-5 items-center px-1">
          <button
            type="button"
            onClick={(e) => handleLink('home', e)}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-bold transition-colors ${
              activeNav === 'home' ? 'text-[var(--rose)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m3 10 9-7 9 7v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
            </svg>
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleLink('projects', e)}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-bold transition-colors ${
              activeNav === 'projects' ? 'text-[var(--rose)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>Projects</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
              setMenuOpen(false);
              onOpenAboutPage();
            }}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-bold transition-colors ${
              activeNav === 'about-sensei' ? 'text-[var(--rose)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
            <span>Sensei</span>
          </button>

          <button
            type="button"
            onClick={(e) => handleLink('contact', e)}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-bold transition-colors ${
              activeNav === 'contact' ? 'text-[var(--rose)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <span>Contact</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-bold text-[var(--ink-muted)] transition-colors hover:text-[var(--rose)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Swipe-Friendly Mobile & Tablet Indigo Night Drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          onTouchStart={(e) => {
            swipeStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = swipeStartXRef.current;
            const endX = e.changedTouches[0]?.clientX ?? null;
            swipeStartXRef.current = null;
            if (startX !== null && endX !== null && endX - startX > 75) {
              setMenuOpen(false);
            }
          }}
          className="pixel-reveal fixed inset-0 z-[90] flex flex-col overflow-y-auto bg-[#0B1020] text-[#F6F2F8]"
        >
          <div className="flex h-[var(--header-h)] shrink-0 items-center border-b border-[#26365E]">
            <div className="studio-wrap flex items-center justify-between">
              <span className="flex items-baseline gap-1.5">
                <span className="font-serif-brand text-xl font-bold text-[#FFF7FB]">
                  {firstName}
                </span>
                <span className="font-display text-lg font-semibold text-[#FF9AD5]">
                  {lastName}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="btn-pink btn-sm min-h-[44px]"
              >
                Close
              </button>
            </div>
          </div>

          <div className="studio-wrap flex flex-1 flex-col justify-between py-6 pb-10">
            <nav className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-label="Mobile navigation">
              <button
                type="button"
                onClick={(e) => handleLink('home', e)}
                className="min-h-[48px] rounded-xl border border-[#26365E] bg-[#131C33] px-4 py-3 text-left font-display text-base font-bold text-[#F6F2F8] transition-colors hover:border-[#FF9AD5] hover:text-[#FF9AD5]"
              >
                Home
              </button>
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                  setMenuOpen(false);
                  onOpenAboutPage();
                }}
                className="min-h-[48px] rounded-xl border border-[#FF9AD5]/65 bg-[#23193C] px-4 py-3 text-left font-display text-base font-bold text-[#FF9AD5] transition-colors hover:bg-[#FF9AD5] hover:text-[#0B1020]"
              >
                About Sensei
              </button>
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => handleLink(item.id, e)}
                  className="min-h-[48px] rounded-xl border border-[#26365E] bg-[#131C33] px-4 py-3 text-left font-display text-base font-bold text-[#F6F2F8] transition-colors hover:border-[#FF9AD5] hover:text-[#FF9AD5]"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="mt-7 space-y-6 border-t border-[#26365E] pt-6">
              {/* Inline 4-Tune Japanese Ambient Sound Picker */}
              <AmbientMusicControl variant="inline" forceDark />

              {/* Theme Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#26365E] pt-5">
                <div>
                  <p className="text-xs font-bold text-[#FF9AD5]">Appearance Theme</p>
                  <p className="text-xs text-[#B8C3DE]">
                    {isDark ? 'Indigo Night (Snow + Sakura)' : 'Sakura Daylight'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleThemeClick}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#FF9AD5] bg-[#16213F] px-3.5 py-2 font-display text-sm font-bold text-[#F6F2F8] transition-colors hover:bg-[#FF9AD5] hover:text-[#0B1020]"
                >
                  {isDark ? <SunIcon /> : <MoonIcon />}
                  <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
              </div>

              {/* Sakura Scope */}
              <div>
                <p className="mb-2 text-xs font-bold text-[#FF9AD5]">
                  {isDark ? 'Night Sakura & Snowfall Scope' : 'Sakura Petals Scope'}
                </p>
                <div className="flex flex-wrap gap-2">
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
                      className={`min-h-[44px] rounded-xl border-2 px-3.5 py-2 text-sm font-bold transition-colors ${
                        sakuraMode === opt.id
                          ? 'border-[#FF9AD5] bg-[#FF9AD5] text-[#0B1020]'
                          : 'border-[#3A5085] bg-[#131C33] text-[#E6ECF9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Utility & Offline Install Actions */}
              <div className="flex flex-wrap items-center gap-2.5">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onReplayIntro();
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#3A5085] bg-[#131C33] px-4 py-2 font-display text-sm font-bold text-[#F6F2F8] transition-colors hover:border-[#FF9AD5] hover:text-[#FF9AD5]"
                >
                  Replay Torii Gate
                </button>
                <button
                  type="button"
                  onClick={onToggleMotion}
                  aria-pressed={motionOn}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#3A5085] bg-[#131C33] px-4 py-2 font-display text-sm font-bold text-[#F6F2F8] transition-colors hover:border-[#FF9AD5] hover:text-[#FF9AD5]"
                >
                  FX: {motionOn ? 'On' : 'Off'}
                </button>
                <a
                  href={resumeUrl}
                  download={resumeFilename}
                  className="btn-pink btn-sm min-h-[44px]"
                >
                  Download Resume
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
