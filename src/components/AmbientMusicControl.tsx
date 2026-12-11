import React, { useEffect, useRef, useState } from 'react';
import {
  JAPANESE_TUNES,
  japaneseAmbientAudio,
  type AmbientVolume,
  type JapaneseTuneId,
} from '../utils/japaneseAmbientAudio';

interface AmbientMusicControlProps {
  /** Compact icon trigger for top bar vs expanded inline picker for mobile drawer */
  variant?: 'popover' | 'inline';
  /** Dark surface context (e.g. inside intro HUD or dark mobile drawer) */
  forceDark?: boolean;
}

const SpeakerWaveIcon: React.FC<{ muted: boolean }> = ({ muted }) =>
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
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );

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
    // Attempt immediate low-volume ambient playback; gracefully unlocks on first tap if suspended
    if (japaneseAmbientAudio.getState().volume !== 'off') {
      void japaneseAmbientAudio.start();
    }
    return unsub;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeTune =
    JAPANESE_TUNES.find((t) => t.id === audioState.tune) ?? JAPANESE_TUNES[0];
  const isMuted = audioState.volume === 'off';

  const handleSelectTune = (id: JapaneseTuneId) => {
    japaneseAmbientAudio.setTune(id);
  };

  const handleSelectVol = (vol: AmbientVolume) => {
    japaneseAmbientAudio.setVolume(vol);
  };

  if (variant === 'inline') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#FF9AD5]">
              Kyoto Ambient Sound · {activeTune.japanese}
            </p>
            <p className="text-xs text-[#B8C3DE]">{activeTune.title}</p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#3A5085] bg-[#131C33] p-1">
            {(['off', 'low', 'medium'] as AmbientVolume[]).map((vol) => (
              <button
                key={vol}
                type="button"
                aria-pressed={audioState.volume === vol}
                onClick={() => handleSelectVol(vol)}
                className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold capitalize transition-colors ${
                  audioState.volume === vol
                    ? 'bg-[#FF9AD5] text-[#0B1020]'
                    : 'text-[#E6ECF9] hover:text-[#FF9AD5]'
                }`}
              >
                {vol === 'medium' ? 'Med' : vol}
              </button>
            ))}
          </div>
        </div>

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
        aria-label={`Japanese ambient music (${isMuted ? 'Muted' : activeTune.title})`}
        title={`Kyoto Music: ${isMuted ? 'Off' : activeTune.title}`}
        className={`inline-flex h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 font-display text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-200 ${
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
          <SpeakerWaveIcon muted={isMuted} />
        </span>
        <span className="hidden xl:inline">{isMuted ? 'Muted' : 'Tunes'}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose Japanese ambient tune and volume"
          className={`absolute right-0 mt-2.5 w-[296px] rounded-2xl border-2 p-4 shadow-2xl z-[160] ${
            forceDark
              ? 'border-[#3A5085] bg-[#0B1020]/96 text-[#F6F2F8]'
              : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-[5px_5px_0_var(--shadow-ink)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
            <div>
              <p className="font-mono-num text-[11px] font-bold text-[var(--rose)]">
                KYOTO AMBIENT TUNES
              </p>
              <p
                className={`text-xs font-medium ${
                  forceDark ? 'text-[#B8C3DE]' : 'text-[var(--ink-muted)]'
                }`}
              >
                Piano, koto, flute &amp; wind chimes
              </p>
            </div>
            <div
              className={`inline-flex items-center gap-0.5 rounded-lg border p-0.5 ${
                forceDark
                  ? 'border-[#3A5085] bg-[#131C33]'
                  : 'border-[var(--border-strong)] bg-[var(--sodium-soft)]'
              }`}
              role="group"
              aria-label="Ambient volume"
            >
              {(['off', 'low', 'medium'] as AmbientVolume[]).map((vol) => (
                <button
                  key={vol}
                  type="button"
                  aria-pressed={audioState.volume === vol}
                  onClick={() => handleSelectVol(vol)}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold capitalize transition-colors ${
                    audioState.volume === vol
                      ? forceDark
                        ? 'bg-[#FF9AD5] text-[#0B1020]'
                        : 'bg-[var(--tab-active-bg)] text-[var(--tab-active-fg)]'
                      : forceDark
                        ? 'text-[#E6ECF9] hover:text-[#FF9AD5]'
                        : 'text-[var(--ink)] hover:bg-[var(--sakura-light)]'
                  }`}
                >
                  {vol === 'medium' ? 'Med' : vol}
                </button>
              ))}
            </div>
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
