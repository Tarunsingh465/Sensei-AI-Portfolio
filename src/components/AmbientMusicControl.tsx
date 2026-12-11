import React, { useEffect, useRef, useState } from 'react';
import {
  JAPANESE_TUNES,
  japaneseAmbientAudio,
  type JapaneseTuneId,
} from '../utils/japaneseAmbientAudio';

interface AmbientMusicControlProps {
  /** Compact icon trigger for top bar vs expanded inline picker for mobile drawer */
  variant?: 'popover' | 'inline';
  /** Dark surface context (e.g. inside intro HUD or dark mobile drawer) */
  forceDark?: boolean;
}

const SpeakerIcon: React.FC<{ muted: boolean; low: boolean }> = ({ muted, low }) =>
  muted ? (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </svg>
  ) : (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      {!low && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
    </svg>
  );

const SoundBarSlider: React.FC<{
  volumePercent: number;
  muted: boolean;
  darkSurface: boolean;
  onChangePercent: (pct: number) => void;
  onToggleMute: () => void;
}> = ({ volumePercent, muted, darkSurface, onChangePercent, onToggleMute }) => {
  const displayPct = muted ? 0 : volumePercent;
  const fillGradient = darkSurface
    ? `linear-gradient(90deg, #FF9AD5 0%, #FBBF24 ${displayPct}%, rgba(255,255,255,0.16) ${displayPct}%, rgba(255,255,255,0.16) 100%)`
    : `linear-gradient(90deg, #B82E96 0%, #FF7BC6 ${displayPct}%, rgba(15,23,42,0.16) ${displayPct}%, rgba(15,23,42,0.16) 100%)`;

  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute ambient sound' : 'Mute ambient sound'}
        title={muted ? 'Unmute sound' : 'Mute sound'}
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
          darkSurface
            ? 'border-[#3A5085] bg-[#131C33] text-[#FF9AD5] hover:border-[#FF9AD5] hover:bg-[#FF9AD5] hover:text-[#0B1020]'
            : 'border-[var(--border-strong)] bg-[var(--sodium-soft)] text-[var(--rose)] hover:border-[var(--rose)] hover:bg-[var(--sakura)] hover:text-[#0B1020]'
        }`}
      >
        <SpeakerIcon muted={muted} low={displayPct < 45} />
      </button>

      <div className="relative flex flex-1 items-center">
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={displayPct}
          aria-label="Ambient sound volume"
          onChange={(e) => onChangePercent(Number(e.target.value))}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          style={{ background: fillGradient }}
          className={`h-2.5 w-full touch-pan-x cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#FF9AD5] [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 ${
            darkSurface
              ? '[&::-webkit-slider-thumb]:border-[#0B1020] [&::-webkit-slider-thumb]:bg-[#FFF5FB] [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,154,213,0.75)] [&::-moz-range-thumb]:border-[#0B1020] [&::-moz-range-thumb]:bg-[#FFF5FB]'
              : '[&::-webkit-slider-thumb]:border-[#0A0A0A] [&::-webkit-slider-thumb]:bg-[#FF9AD5] [&::-webkit-slider-thumb]:shadow-[0_1px_4px_rgba(0,0,0,0.28)] [&::-moz-range-thumb]:border-[#0A0A0A] [&::-moz-range-thumb]:bg-[#FF9AD5]'
          }`}
        />
      </div>

      <span
        className={`w-9 shrink-0 text-right font-mono-num text-[11px] font-bold tabular-nums ${
          darkSurface ? 'text-[#FFE6F4]' : 'text-[var(--ink)]'
        }`}
      >
        {displayPct}%
      </span>
    </div>
  );
};

export const AmbientMusicControl: React.FC<AmbientMusicControlProps> = ({
  variant = 'popover',
  forceDark = false,
}) => {
  const [audioState, setAudioState] = useState(() => japaneseAmbientAudio.getState());
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    japaneseAmbientAudio.bindAutoUnlock();
    const unsub = japaneseAmbientAudio.subscribe(() => {
      setAudioState(japaneseAmbientAudio.getState());
    });
    if (!japaneseAmbientAudio.getState().muted) {
      void japaneseAmbientAudio.start();
    }
    return unsub;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeTune =
    JAPANESE_TUNES.find((t) => t.id === audioState.tune) ?? JAPANESE_TUNES[0];
  const isMuted = audioState.muted;

  const handleSelectTune = (id: JapaneseTuneId) => {
    japaneseAmbientAudio.setTune(id);
  };

  const handleChangeVolumePercent = (pct: number) => {
    japaneseAmbientAudio.setVolume(pct / 100);
  };

  const handleToggleMute = () => {
    japaneseAmbientAudio.toggleMute();
  };

  if (variant === 'inline') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#FF9AD5]">
              Kyoto Ambient Sound · {activeTune.japanese}
            </p>
            <p className="text-xs text-[#B8C3DE]">{activeTune.title}</p>
          </div>
          <span className="font-mono-num text-[11px] font-bold text-[#B8C3DE] tabular-nums">
            {isMuted ? 'Muted' : `${audioState.volumePercent}%`}
          </span>
        </div>

        <SoundBarSlider
          volumePercent={audioState.volumePercent}
          muted={isMuted}
          darkSurface
          onChangePercent={handleChangeVolumePercent}
          onToggleMute={handleToggleMute}
        />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {JAPANESE_TUNES.map((t) => {
            const active = audioState.tune === t.id && !isMuted;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectTune(t.id)}
                className={`flex min-h-[48px] flex-col items-start rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-[#FF9AD5] bg-[#241B3E] text-white'
                    : 'border-[#2D3E6A] bg-[#131C33] text-[#E6ECF9] hover:border-[#FF9AD5]/65'
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2 text-xs font-bold">
                  <span>{t.title}</span>
                  <span className="text-[11px] font-medium text-[#FF9AD5]">{t.japanese}</span>
                </span>
                <span className="mt-0.5 text-[11px] text-[#B8C3DE]">{t.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!open && audioState.waitingForGesture && !isMuted) {
            void japaneseAmbientAudio.start();
          }
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Japanese ambient sound (${isMuted ? 'Muted' : `${activeTune.title}, ${audioState.volumePercent}%`})`}
        title={`Kyoto Sound: ${isMuted ? 'Muted' : `${activeTune.title} (${audioState.volumePercent}%)`}`}
        className={`inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 font-display text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-200 sm:h-[40px] sm:min-h-[40px] sm:min-w-[40px] ${
          forceDark
            ? 'border-white/25 bg-[#0D1326]/80 text-white hover:border-[#FF9AD5] hover:text-[#FF9AD5]'
            : 'border-[var(--border-strong)] bg-[var(--sodium-soft)] text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)] hover:-translate-y-0.5 hover:border-[var(--sakura)] hover:bg-[var(--sakura)] hover:text-[#0B1020] dark:border-[#3A5085] dark:bg-[#172240] dark:text-[#F6F2F8] dark:hover:border-[var(--sakura)] dark:hover:bg-[var(--sakura)] dark:hover:text-[#0B1020]'
        }`}
      >
        <span
          className={
            isMuted
              ? 'opacity-65'
              : forceDark
                ? 'text-[#FF9AD5]'
                : 'text-[var(--rose)] dark:text-[#FF9AD5]'
          }
        >
          <SpeakerIcon muted={isMuted} low={audioState.volumePercent < 45} />
        </span>
        <span className="hidden xl:inline">{isMuted ? 'Muted' : 'Sound'}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose Japanese ambient soundscape and volume"
          className={`absolute -right-14 mt-2.5 w-[min(312px,calc(100vw-24px))] rounded-2xl border-2 p-3.5 shadow-2xl z-[160] sm:right-0 sm:p-4 ${
            forceDark
              ? 'border-[#3A5085] bg-[#0B1020]/96 text-[#F6F2F8]'
              : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[5px_5px_0_var(--shadow-ink)]'
          }`}
        >
          <div className="space-y-2.5 border-b border-[var(--line)] pb-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono-num text-[11px] font-bold text-[var(--rose)]">
                KYOTO AMBIENT SOUND
              </p>
              <span
                className={`text-[11px] font-semibold ${
                  forceDark ? 'text-[#B8C3DE]' : 'text-[var(--ink-muted)]'
                }`}
              >
                Royalty-free real audio
              </span>
            </div>

            <SoundBarSlider
              volumePercent={audioState.volumePercent}
              muted={isMuted}
              darkSurface={forceDark}
              onChangePercent={handleChangeVolumePercent}
              onToggleMute={handleToggleMute}
            />
          </div>

          <div className="mt-3 space-y-1.5">
            {JAPANESE_TUNES.map((t) => {
              const active = audioState.tune === t.id && !isMuted;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectTune(t.id)}
                  className={`flex w-full flex-col rounded-xl border-[1.5px] px-3 py-2 text-left transition-all ${
                    active
                      ? forceDark
                        ? 'border-[#FF9AD5] bg-[#1F1A3D] text-white'
                        : 'border-[var(--rose)] bg-[var(--sakura-light)] text-[var(--ink)] dark:bg-[#2A1E42]'
                      : forceDark
                        ? 'border-transparent bg-[#131C33]/80 text-[#E6ECF9] hover:border-[#3A5085]'
                        : 'border-transparent bg-[var(--sodium-soft)] text-[var(--ink)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <span className="flex w-full items-center justify-between gap-2 text-xs font-bold">
                    <span>{t.title}</span>
                    <span className="font-mono-num text-[11px] font-semibold text-[var(--rose)]">
                      {t.japanese}
                    </span>
                  </span>
                  <span
                    className={`mt-0.5 text-[11px] ${
                      forceDark ? 'text-[#B8C3DE]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {t.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
