import React, { useMemo, useState } from 'react';
import type { ResearchInterest } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { InlineChapterStamp, VerticalChapterRail } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';

interface ResearchInterestsSectionProps {
  intro: string;
  interests: ResearchInterest[];
}

const RESEARCH_THEMES: Record<
  string,
  { accent: string; glow: string; waveHex: string }
> = {
  'discrete-optimization': { accent: 'var(--teal)', glow: 'rgba(52, 211, 153, 0.13)', waveHex: '#34D399' },
  'ml-drift-reliability': { accent: 'var(--blue)', glow: 'rgba(96, 165, 250, 0.13)', waveHex: '#60A5FA' },
  'robust-explainable-ai': { accent: 'var(--rose)', glow: 'rgba(255, 154, 213, 0.13)', waveHex: '#FF9AD5' },
  'statistical-learning': { accent: 'var(--violet)', glow: 'rgba(167, 139, 250, 0.13)', waveHex: '#A78BFA' },
  'genai-retrieval': { accent: 'var(--kintsugi)', glow: 'rgba(244, 200, 106, 0.14)', waveHex: '#F4C86A' },
};

// Crisp 10x10 Pixel-Art Research Area Emblems
const RESEARCH_PIXEL_ART: Record<string, string[]> = {
  'discrete-optimization': [
    '..........',
    'K........K',
    'KA......AK',
    '.KA....AK.',
    '..KA..AK..',
    '...KSSK...',
    '....KK....',
    '...KAAK...',
    '....KK....',
    '..........',
  ],
  'ml-drift-reliability': [
    '..........',
    '........KK',
    '.......KAK',
    '..KK...KA.',
    '.KSSK.KA..',
    'KS..KKA...',
    'K....KK...',
    'KKKKKKKKKK',
    '..........',
    '..........',
  ],
  'robust-explainable-ai': [
    '..........',
    '..KKKKKK..',
    '.KSSSSSSK.',
    '.KSKAAKSK.',
    '.KSKAAKSK.',
    '..KSSSSK..',
    '...KAAK...',
    '....KK....',
    '..........',
    '..........',
  ],
  'statistical-learning': [
    '..........',
    '....KK....',
    '...KSSK...',
    '..KAAAAK..',
    '..KA.KAK..',
    '.KA..K.AK.',
    'KA...K..AK',
    'KKKKKKKKKK',
    '..........',
    '..........',
  ],
  'genai-retrieval': [
    '..........',
    '.KK....KK.',
    'KAAK..KSSK',
    '.KKSSSSKK.',
    '...K..K...',
    '...KAAK...',
    '...KAAK...',
    '....KK....',
    '..........',
    '..........',
  ],
};

const PixelResearchEmblem: React.FC<{ id: string; accent: string }> = ({
  id,
  accent,
}) => {
  const rows = RESEARCH_PIXEL_ART[id] ?? RESEARCH_PIXEL_ART['genai-retrieval'];
  const palette: Record<string, string> = {
    K: 'var(--ink)',
    S: 'var(--sakura)',
    A: accent,
  };
  return (
    <svg
      viewBox="0 0 10 10"
      className="h-7 w-7 shrink-0"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rows.map((row, y) =>
        row.split('').map((ch, x) => {
          const fill = palette[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        })
      )}
    </svg>
  );
};

export const ResearchInterestsSection: React.FC<ResearchInterestsSectionProps> = ({
  intro,
  interests,
}) => {
  const allIds = useMemo(() => interests.map((item) => item.id), [interests]);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const allExpanded = allIds.length > 0 && expandedIds.length === allIds.length;

  const toggleCard = (
    id: string,
    waveHex: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    triggerNeuronWaveFromEvent(e, 'widget', waveHex);
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
    setExpandedIds(allExpanded ? [] : allIds);
  };

  return (
    <section
      id="research"
      className="studio-sec border-b shoji-rule bg-[var(--surface)]"
    >
      <div className="studio-wrap">
        <div className="flex items-stretch gap-8 xl:gap-10">
          <VerticalChapterRail
            english="INQUIRY"
            kanji="研"
            number="05"
            meaning="Study"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div>
                <InlineChapterStamp
                  english="INQUIRY"
                  kanji="研"
                  number="05"
                  meaning="Study"
                />
                <h2 className="t-h2 mt-2.5 text-[var(--ink)]">
                  Undergraduate Research &amp;{' '}
                  <em className="font-editorial-italic text-[var(--rose)]">
                    Independent Study
                  </em>
                </h2>
              </div>

              <button
                type="button"
                onClick={toggleAll}
                className="btn-frosted-accent shape-petal btn-shimmer-sweep self-start lg:self-auto"
              >
                {allExpanded ? 'Collapse all −' : `Expand all (${interests.length}) +`}
              </button>
            </div>

            {/* Open Editorial Lead Statement (Replaces Boxed Intro Well) */}
            <div className="mt-8 border-t border-b shoji-rule py-6 sm:py-7">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-baseline">
                <p className="font-display text-lg leading-relaxed font-normal text-[var(--ink)] sm:text-xl lg:col-span-9">
                  {intro}
                </p>
                <p className="font-mono-num text-xs leading-relaxed font-semibold text-[var(--rose)] lg:col-span-3 lg:text-right">
                  Undergraduate technical exploration · Ongoing study · No formal publications claimed.
                </p>
              </div>
            </div>

            {/* Five Full-Width Editorial Monograph Rows (Replaces 5 Identical Rectangular Cards) */}
            <div className="divide-y shoji-rule border-b shoji-rule">
              {interests.map((item, idx) => {
                const isOpen = expandedIds.includes(item.id);
                const theme = RESEARCH_THEMES[item.id] ?? {
                  accent: 'var(--rose)',
                  glow: 'rgba(255, 154, 213, 0.13)',
                  waveHex: '#FF9AD5',
                };

                return (
                  <CursorGlow
                    key={item.id}
                    glowColor={theme.glow}
                    radius={420}
                    className={`transition-colors duration-250 ${
                      isOpen
                        ? 'bg-[var(--sodium-soft)]/65'
                        : 'hover:bg-[var(--sodium-soft)]/30'
                    }`}
                  >
                    <div className="relative z-10 px-2 py-5 sm:px-4 sm:py-6">
                      <button
                        type="button"
                        onClick={(e) => toggleCard(item.id, theme.waveHex, e)}
                        aria-expanded={isOpen}
                        aria-controls={`research-panel-${item.id}`}
                        className="group grid w-full grid-cols-1 items-center gap-4 text-left md:grid-cols-12"
                      >
                        {/* Oversized Fraunces Monograph Index + Pixel Emblem */}
                        <div className="flex items-center gap-4 md:col-span-2">
                          <span
                            className="font-display text-3xl leading-none font-semibold tracking-tight sm:text-4xl"
                            style={{ color: theme.accent }}
                          >
                            {item.number}
                          </span>
                          <span
                            className="emblem-alive inline-flex"
                            style={{ '--emblem-delay': `${(idx * 0.55).toFixed(2)}s` } as React.CSSProperties}
                          >
                            <PixelResearchEmblem id={item.id} accent={theme.accent} />
                          </span>
                        </div>

                        {/* Title & Concise Thesis */}
                        <div className="md:col-span-8">
                          <h3 className="t-lead text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                            {item.title}
                          </h3>
                          <p className="t-small mt-1.5 text-[var(--ink-muted)]">
                            {item.summary}
                          </p>
                        </div>

                        {/* Petal-Leaf Luminous Toggle Action */}
                        <div className="flex items-center justify-between md:col-span-2 md:justify-end">
                          <span className="font-mono-num text-[11px] font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase md:hidden">
                            Undergraduate Study
                          </span>
                          <span
                            aria-hidden="true"
                            className={`shape-petal font-mono-num inline-flex h-10 w-10 items-center justify-center border-[1.5px] text-lg font-bold transition-all duration-300 ${
                              isOpen
                                ? 'rotate-180 border-[var(--rose)] bg-[var(--tab-active-bg)] text-[var(--tab-active-fg)] shadow-[0_6px_16px_var(--btn-glass-accent-glow)]'
                                : 'border-[var(--btn-glass-border)] bg-[var(--btn-glass-bg)] text-[var(--ink)] shadow-[0_3px_10px_var(--btn-glass-glow)] group-hover:-translate-y-0.5 group-hover:border-[var(--rose)] group-hover:bg-[var(--btn-glass-accent-hover-bg)] group-hover:text-[var(--rose)]'
                            }`}
                          >
                            {isOpen ? '−' : '+'}
                          </span>
                        </div>
                      </button>

                      {isOpen && (
                        <div
                          id={`research-panel-${item.id}`}
                          className="pixel-reveal mt-5 grid grid-cols-1 gap-5 border-t shoji-rule pt-5 md:grid-cols-12"
                        >
                          <div className="md:col-span-4 md:col-start-3">
                            <p
                              className="font-mono-num text-[11px] font-bold tracking-[0.16em] uppercase"
                              style={{ color: theme.accent }}
                            >
                              Topics Under Exploration
                            </p>
                            <p className="t-small mt-2 font-medium text-[var(--ink)]">
                              {item.focusAreas.join(' · ')}
                            </p>
                          </div>
                          <div className="md:col-span-6">
                            <p className="font-mono-num text-[11px] font-bold tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                              Study Note
                            </p>
                            <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                              {item.explorationNote}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </CursorGlow>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
