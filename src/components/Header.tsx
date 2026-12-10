import React, { useEffect, useState } from 'react';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { PixelBitmapText } from './PixelBitmapText';
import type { SakuraMode } from './PixelOverlays';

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
  onOpenRecruiterBrief: () => void;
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

const SunIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56" />
  </svg>
);

const MoonIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7Z" />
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
  onOpenRecruiterBrief,
  onReplayIntro,
  onNavigate,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const isDark = theme === 'dark';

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
      <header className="fixed top-0 right-0 left-0 z-50 flex h-[var(--header-h)] items-center border-b-2 border-[var(--border-strong)] bg-[var(--header-bg)] backdrop-blur-md">
        <div className="studio-wrap flex items-center justify-between gap-4 lg:gap-6">
          {/* Zone 1: Decorated Single-line Pixelated Opening Wordmark (TARUN SINGH) */}
          <button
            type="button"
            onClick={(e) => handleLink('home', e)}
            aria-label={`${displayName}, return to top`}
            className="group relative flex shrink-0 items-center gap-2.5 rounded-xl border-2 border-[var(--border-strong)] bg-[#FFF0FA] px-3 py-2 text-[#0A0A0A] shadow-[3px_3px_0_#FF9AD5] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0A0A0A] hover:text-[#FF9AD5] hover:shadow-[4px_4px_0_#FF9AD5] dark:border-[#3A5085] dark:bg-[#172240] dark:text-[#F6F2F8] dark:shadow-[3px_3px_0_#FF9AD5] dark:hover:border-[#FF9AD5] dark:hover:bg-[#FF9AD5] dark:hover:text-[#0B1020] sm:px-3.5 whitespace-nowrap"
          >
            <span className="sr-only">{displayName}</span>

            {/* Left Pixel Sakura Blossom Crest */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 8 8"
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="shrink-0 transition-transform duration-200 group-hover:rotate-45 group-hover:scale-110"
            >
              <rect x="3" y="0" width="2" height="2" fill="#FF9AD5" />
              <rect x="0" y="3" width="2" height="2" fill="#FF9AD5" />
              <rect x="6" y="3" width="2" height="2" fill="#FF9AD5" />
              <rect x="3" y="6" width="2" height="2" fill="#FF9AD5" />
              <rect x="2" y="2" width="1" height="1" fill="#F3ACF0" />
              <rect x="5" y="2" width="1" height="1" fill="#F3ACF0" />
              <rect x="2" y="5" width="1" height="1" fill="#F3ACF0" />
              <rect x="5" y="5" width="1" height="1" fill="#F3ACF0" />
              <rect
                x="3"
                y="3"
                width="2"
                height="2"
                className="fill-[#B82E96] transition-colors duration-150 group-hover:fill-white dark:fill-[#F6F2F8] dark:group-hover:fill-[#0B1020]"
              />
            </svg>

            <span className="relative flex flex-col items-start">
              <PixelBitmapText
                text={displayName}
                cellSize={2.05}
                bold
                color="currentColor"
                jitterOnHover
                motionOn={motionOn}
                className="block drop-shadow-[1.5px_1.5px_0_rgba(255,154,213,0.72)] transition-all duration-150 group-hover:drop-shadow-[1.5px_1.5px_0_rgba(184,46,150,0.7)]"
              />
              {/* Crisp stepped pixel sakura accent underline bar */}
              <span
                aria-hidden="true"
                className="mt-1 block h-[3px] w-full origin-left bg-[repeating-linear-gradient(90deg,#0A0A0A_0_4px,#FF9AD5_4px_10px,#22C98A_10px_13px)] transition-all duration-200 group-hover:bg-[repeating-linear-gradient(90deg,#FF9AD5_0_6px,#FFFFFF_6px_9px,#22C98A_9px_13px)] dark:bg-[repeating-linear-gradient(90deg,#F6F2F8_0_4px,#FF9AD5_4px_10px,#34D399_10px_13px)] dark:group-hover:bg-[repeating-linear-gradient(90deg,#0B1020_0_5px,#FFFFFF_5px_9px,#149E6B_9px_13px)]"
              />
            </span>

            {/* Right Pixel Sakura Spark Accent */}
            <svg
              width="14"
              height="14"
              viewBox="0 0 7 7"
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="hidden shrink-0 transition-transform duration-200 sm:block group-hover:-rotate-45 group-hover:scale-110"
            >
              <rect x="3" y="0" width="1" height="2" fill="#FF9AD5" />
              <rect x="3" y="5" width="1" height="2" fill="#FF9AD5" />
              <rect x="0" y="3" width="2" height="1" fill="#FF9AD5" />
              <rect x="5" y="3" width="2" height="1" fill="#FF9AD5" />
              <rect
                x="2"
                y="2"
                width="3"
                height="3"
                className="fill-[#0A0A0A] transition-colors duration-150 group-hover:fill-[#22C98A] dark:fill-[#FF9AD5] dark:group-hover:fill-[#0B1020]"
              />
              <rect x="3" y="3" width="1" height="1" fill="#FFFFFF" />
            </svg>
          </button>

          {/* Zone 2: 5 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 xl:gap-8 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => handleLink(item.id, e)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 py-1 font-display text-[15.5px] font-bold whitespace-nowrap transition-colors duration-200 ${
                    isActive
                      ? 'text-[var(--ink)] underline decoration-[var(--sakura)] decoration-4 underline-offset-8'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Light/Dark Switcher + Resume PDF (Desktop) / Menu (Mobile) */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleThemeClick}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-[38px] items-center justify-center gap-2 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-3 font-display text-xs font-bold text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sakura)] hover:bg-[var(--sakura)] hover:text-[#0B1020] hover:shadow-[3px_3px_0_var(--sakura)] dark:border-[#3A5085] dark:bg-[#172240] dark:text-[#F6F2F8] dark:hover:border-[var(--sakura)] dark:hover:bg-[var(--sakura)] dark:hover:text-[#0B1020]"
            >
              <span className="inline-flex items-center justify-center text-[var(--rose)] transition-transform duration-300 group-hover:rotate-12 dark:text-[#FBBF24]">
                {isDark ? <SunIcon /> : <MoonIcon />}
              </span>
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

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
              className="btn-pink btn-sm lg:hidden"
            >
              Menu
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full-screen Indigo Night & Sakura navigation drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="pixel-reveal fixed inset-0 z-[90] flex flex-col overflow-y-auto bg-[#0B1020] text-[#F6F2F8]"
        >
          <div className="flex h-[var(--header-h)] shrink-0 items-center border-b-2 border-[#26365E]">
            <div className="studio-wrap flex items-center justify-between">
              <PixelBitmapText
                text={displayName}
                cellSize={1.85}
                bold
                color="#FF9AD5"
                className="block"
              />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="btn-pink btn-sm"
              >
                Close
              </button>
            </div>
          </div>

          <div className="studio-wrap flex flex-1 flex-col justify-between py-8">
            <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
              <button
                type="button"
                onClick={(e) => handleLink('home', e)}
                className="t-h2 py-2 text-left text-[#F6F2F8] transition-colors hover:text-[#FF9AD5]"
              >
                Home
              </button>
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => handleLink(item.id, e)}
                  className="t-h2 py-2 text-left text-[#F6F2F8] transition-colors hover:text-[#FF9AD5]"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="mt-8 space-y-5 border-t border-[#26365E] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#FF9AD5]">Appearance Theme</p>
                  <p className="text-xs text-[#B8C3DE]">
                    Currently in {isDark ? 'Indigo Night (Dark)' : 'Sakura Daylight (Light)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleThemeClick}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#FF9AD5] bg-[#16213F] px-3.5 py-2 font-display text-sm font-bold text-[#F6F2F8] transition-colors hover:bg-[#FF9AD5] hover:text-[#0B1020]"
                >
                  {isDark ? <SunIcon /> : <MoonIcon />}
                  <span>Switch to {isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-[#FF9AD5]">
                  Sakura Petals Scope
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
                      className={`rounded-xl border-2 px-3 py-2 text-sm font-bold transition-colors ${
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

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenRecruiterBrief();
                  }}
                  className="btn-pink btn-sm"
                >
                  About Sensei
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onReplayIntro();
                  }}
                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl border-2 border-[#3A5085] bg-[#131C33] px-4 py-2 font-display text-sm font-bold text-[#F6F2F8] transition-colors hover:border-[#FF9AD5] hover:text-[#FF9AD5]"
                >
                  Replay Torii Gate
                </button>
                <button
                  type="button"
                  onClick={onToggleMotion}
                  aria-pressed={motionOn}
                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl border-2 border-[#3A5085] bg-[#131C33] px-4 py-2 font-display text-sm font-bold text-[#F6F2F8] transition-colors hover:border-[#FF9AD5] hover:text-[#FF9AD5]"
                >
                  FX: {motionOn ? 'On' : 'Off'}
                </button>
                <a
                  href={resumeUrl}
                  download={resumeFilename}
                  className="btn-pink btn-sm"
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
