import React, { useState } from 'react';

interface ChapterMarkerProps {
  /** Crisp uppercase English chapter name shown by default */
  english: string;
  /** Authentic Japanese Kanji revealed smoothly on hover, focus, or tap */
  kanji: string;
  /** Optional numerical chapter code (e.g. "01") */
  number?: string;
  /** Short poetic tooltip/aria hint */
  meaning?: string;
  /** Optional class override */
  className?: string;
}

/**
 * Desktop vertical editorial margin marker (Tategaki orientation).
 * Displays crisp English by default for recruiter clarity, and smoothly morphs into
 * Japanese Kanji on hover, keyboard focus, or tap.
 */
export const VerticalChapterRail: React.FC<ChapterMarkerProps> = ({
  english,
  kanji,
  number,
  meaning,
  className = '',
}) => {
  const [revealed, setRevealed] = useState(false);

  return (
    <button
      type="button"
      onMouseEnter={() => setRevealed(true)}
      onMouseLeave={() => setRevealed(false)}
      onFocus={() => setRevealed(true)}
      onBlur={() => setRevealed(false)}
      onClick={() => setRevealed((prev) => !prev)}
      aria-label={`${english} section marker${meaning ? ` — ${kanji} (${meaning})` : ''}`}
      title={`${english} ↔ ${kanji}${meaning ? ` (${meaning})` : ''}`}
      className={`group hidden shrink-0 cursor-pointer flex-col items-center gap-3 self-start pt-1 select-none xl:flex ${className}`}
    >
      {number && (
        <span className="font-mono-num text-[11px] font-bold tracking-widest text-[var(--rose)] opacity-85">
          {number}
        </span>
      )}

      {/* Subtle Shoji hairline leader */}
      <span
        aria-hidden="true"
        className={`h-8 w-[1px] transition-all duration-300 ${
          revealed
            ? 'h-10 bg-[var(--rose)] shadow-[0_0_10px_var(--sakura)]'
            : 'bg-[var(--line-strong)] opacity-35'
        }`}
      />

      {/* Interactive English → Kanji Vertical Morph */}
      <span className="relative flex min-h-[78px] w-7 items-center justify-center">
        {/* Default English vertical text */}
        <span
          className={`tategaki font-mono-num text-[11px] font-bold tracking-[0.26em] uppercase transition-all duration-300 ease-out ${
            revealed
              ? '-translate-y-1.5 scale-90 text-[var(--rose)] opacity-0'
              : 'translate-y-0 scale-100 text-[var(--ink-muted)] opacity-90'
          }`}
        >
          {english}
        </span>

        {/* Hover / Active Japanese Kanji */}
        <span
          aria-hidden={!revealed}
          className={`font-display absolute inset-0 flex items-center justify-center text-[1.55rem] leading-none font-semibold text-[var(--rose)] transition-all duration-300 ease-out ${
            revealed
              ? 'translate-y-0 scale-100 opacity-100 drop-shadow-[0_0_10px_rgba(255,154,213,0.45)]'
              : 'translate-y-2 scale-75 opacity-0'
          }`}
        >
          {kanji}
        </span>
      </span>

      {/* Hanko-inspired miniature seal dot */}
      <span
        aria-hidden="true"
        className={`h-2 w-2 rotate-45 border transition-all duration-300 ${
          revealed
            ? 'scale-110 border-[var(--rose)] bg-[var(--sakura)] shadow-[0_0_8px_var(--sakura)]'
            : 'border-[var(--line-strong)] bg-transparent opacity-45'
        }`}
      />
    </button>
  );
};

/**
 * Compact inline interactive chapter stamp for tablet/mobile & section eyebrows.
 * Shows crisp English by default and cross-fades cleanly to Kanji on hover or tap.
 */
export const InlineChapterStamp: React.FC<ChapterMarkerProps> = ({
  english,
  kanji,
  number,
  meaning,
  className = '',
}) => {
  const [revealed, setRevealed] = useState(false);

  return (
    <button
      type="button"
      onMouseEnter={() => setRevealed(true)}
      onMouseLeave={() => setRevealed(false)}
      onFocus={() => setRevealed(true)}
      onBlur={() => setRevealed(false)}
      onClick={() => setRevealed((prev) => !prev)}
      aria-label={`${number ? `${number} ` : ''}${english}${meaning ? ` — hover or tap for ${kanji}` : ''}`}
      title={`Hover or tap to reveal Kanji: ${kanji}${meaning ? ` (${meaning})` : ''}`}
      className={`group inline-flex cursor-pointer items-center gap-2.5 text-left select-none ${className}`}
    >
      {number && (
        <span className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[var(--rose)]">
          {number}
        </span>
      )}
      <span
        aria-hidden="true"
        className={`h-[1px] transition-all duration-300 ${
          revealed ? 'w-7 bg-[var(--rose)]' : 'w-5 bg-[var(--line-strong)] opacity-45'
        }`}
      />
      <span className="relative inline-flex min-w-[74px] items-center">
        <span
          className={`font-mono-num text-xs font-bold tracking-[0.18em] uppercase transition-all duration-300 ease-out ${
            revealed
              ? '-translate-y-1 text-[var(--rose)] opacity-0'
              : 'translate-y-0 text-[var(--rose)] opacity-100'
          }`}
        >
          {english}
        </span>
        <span
          aria-hidden={!revealed}
          className={`font-display absolute left-0 inline-flex items-center gap-1.5 text-base leading-none font-semibold text-[var(--rose)] transition-all duration-300 ease-out ${
            revealed
              ? 'translate-y-0 opacity-100'
              : 'translate-y-1.5 opacity-0'
          }`}
        >
          <span>{kanji}</span>
          {meaning && (
            <span className="font-mono-num text-[10px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
              · {meaning}
            </span>
          )}
        </span>
      </span>
    </button>
  );
};

/**
 * Prominent horizontal editorial chapter header placed cleanly above the Hero stage.
 * Clearly legible at a glance (bold 00 · PROFILE) without narrowing or crowding the wordmark,
 * smoothly morphing into Japanese Kanji on hover, keyboard focus, or tap.
 */
export const HeroChapterHeader: React.FC<ChapterMarkerProps> = ({
  english,
  kanji,
  number,
  meaning,
  className = '',
}) => {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className={`flex w-full items-center gap-4 sm:gap-5 ${className}`}>
      <button
        type="button"
        onMouseEnter={() => setRevealed(true)}
        onMouseLeave={() => setRevealed(false)}
        onFocus={() => setRevealed(true)}
        onBlur={() => setRevealed(false)}
        onClick={() => setRevealed((prev) => !prev)}
        aria-label={`${number ? `${number} ` : ''}${english}${meaning ? ` — hover or tap for ${kanji} (${meaning})` : ''}`}
        title={`${number ? `${number} ` : ''}${english} ↔ ${kanji}${meaning ? ` (${meaning})` : ''}`}
        className="group inline-flex shrink-0 cursor-pointer items-center gap-3 py-1 text-left select-none sm:gap-3.5"
      >
        {number && (
          <span className="font-mono-num text-base font-extrabold tracking-[0.16em] text-[var(--rose)] transition-transform duration-300 group-hover:scale-105 sm:text-lg">
            {number}
          </span>
        )}

        <span
          aria-hidden="true"
          className={`h-[2px] rounded-full transition-all duration-300 ${
            revealed
              ? 'w-10 bg-[var(--rose)] shadow-[0_0_12px_var(--sakura)] sm:w-14'
              : 'w-7 bg-gradient-to-r from-[var(--rose)] to-[var(--kintsugi)] sm:w-10'
          }`}
        />

        <span className="inline-grid items-center">
          <span
            className={`font-mono-num col-start-1 row-start-1 text-base font-extrabold tracking-[0.22em] whitespace-nowrap text-[var(--ink)] uppercase transition-all duration-300 ease-out sm:text-lg ${
              revealed
                ? '-translate-y-1.5 opacity-0'
                : 'translate-y-0 opacity-100'
            }`}
          >
            {english}
          </span>
          <span
            aria-hidden={!revealed}
            className={`font-display col-start-1 row-start-1 inline-flex items-center gap-2 text-lg leading-none font-semibold whitespace-nowrap text-[var(--rose)] transition-all duration-300 ease-out sm:text-xl ${
              revealed
                ? 'translate-y-0 opacity-100 drop-shadow-[0_0_12px_rgba(255,138,210,0.45)]'
                : 'translate-y-2 opacity-0'
            }`}
          >
            <span>{kanji}</span>
            {meaning && (
              <span className="font-mono-num text-xs font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase">
                · {meaning}
              </span>
            )}
          </span>
        </span>
      </button>

      {/* Architectural Shoji Horizon Rule & Hanko Diamond */}
      <div aria-hidden="true" className="flex flex-1 items-center gap-3">
        <span className="h-[1px] flex-1 bg-gradient-to-r from-[var(--rose)]/55 via-[var(--shoji-hairline-strong)] to-transparent" />
        <span className="h-2 w-2 shrink-0 rotate-45 border border-[var(--rose)]/70 bg-[var(--sakura)]/35" />
      </div>
    </div>
  );
};

