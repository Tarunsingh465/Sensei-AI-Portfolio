import React, { useEffect, useState } from 'react';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { PixelBitmapText } from './PixelBitmapText';
import type { SakuraMode } from './PixelOverlays';

export type SurfaceName = 'sodium' | 'paper' | 'ink';

interface HeaderProps {
  displayName: string;
  resumeUrl: string;
  resumeFilename: string;
  activeNav: string;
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

export const Header: React.FC<HeaderProps> = ({
  displayName,
  resumeUrl,
  resumeFilename,
  activeNav,
  motionOn,
  sakuraMode,
  onChangeSakuraMode,
  onToggleMotion,
  onOpenRecruiterBrief,
  onReplayIntro,
  onNavigate,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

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

  return (
    <>
      <header className="fixed top-0 right-0 left-0 z-50 flex h-[var(--header-h)] items-center border-b-2 border-[var(--ink)] bg-white/95 backdrop-blur-md">
        <div className="studio-wrap flex items-center justify-between gap-8">
          {/* Zone 1: Decorated Single-line Pixelated Opening Wordmark (TARUN SINGH) */}
          <button
            type="button"
            onClick={(e) => handleLink('home', e)}
            aria-label={`${displayName}, return to top`}
            className="group relative flex shrink-0 items-center gap-2.5 rounded-xl border-2 border-[var(--ink)] bg-[#FFF0FA] px-3.5 py-2 text-[#0A0A0A] shadow-[3px_3px_0_#FF9AD5] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A0A0A] hover:text-[#FF9AD5] hover:shadow-[4px_4px_0_#FF9AD5] whitespace-nowrap"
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
                className="fill-[#B82E96] transition-colors duration-150 group-hover:fill-white"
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
                className="block drop-shadow-[1.5px_1.5px_0_rgba(255,154,213,0.75)] transition-all duration-150 group-hover:drop-shadow-[1.5px_1.5px_0_rgba(184,46,150,0.85)]"
              />
              {/* Crisp stepped pixel sakura accent underline bar */}
              <span
                aria-hidden="true"
                className="mt-1 block h-[3px] w-full origin-left bg-[repeating-linear-gradient(90deg,#0A0A0A_0_4px,#FF9AD5_4px_10px,#22C98A_10px_13px)] transition-all duration-200 group-hover:bg-[repeating-linear-gradient(90deg,#FF9AD5_0_6px,#FFFFFF_6px_9px,#22C98A_9px_13px)]"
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
                className="fill-[#0A0A0A] transition-colors duration-150 group-hover:fill-[#22C98A]"
              />
              <rect x="3" y="3" width="1" height="1" fill="#FFFFFF" />
            </svg>
          </button>

          {/* Zone 2: 5 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => handleLink(item.id, e)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 py-1 text-[15px] font-bold whitespace-nowrap transition-colors ${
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

          {/* Zone 3: Single Primary Action on Desktop, Menu Button strictly on Mobile/Tablet */}
          <div className="flex shrink-0 items-center">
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

      {/* Mobile full-screen Sakura Pink & Black navigation drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-[90] flex flex-col overflow-y-auto bg-[#0A0A0A] text-white"
        >
          <div className="flex h-[var(--header-h)] shrink-0 items-center border-b-2 border-[#2A222D]">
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
                className="t-h2 py-2 text-left text-white hover:text-[var(--sakura)]"
              >
                Home
              </button>
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => handleLink(item.id, e)}
                  className="t-h2 py-2 text-left text-white hover:text-[var(--sakura)]"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="mt-8 space-y-4 border-t border-[#2A222D] pt-6">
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
                      className={`rounded-xl border-2 px-3 py-2 text-sm font-bold ${
                        sakuraMode === opt.id
                          ? 'border-[#FF9AD5] bg-[#FF9AD5] text-[#0A0A0A]'
                          : 'border-neutral-600 text-neutral-200'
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
                  className="btn-secondary btn-sm"
                >
                  Replay Torii Gate
                </button>
                <button
                  type="button"
                  onClick={onToggleMotion}
                  aria-pressed={motionOn}
                  className="btn-secondary btn-sm"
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
