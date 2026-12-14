import React, { useMemo, useState } from 'react';
import type { ResearchInterest } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';

interface ResearchInterestsSectionProps {
  intro: string;
  interests: ResearchInterest[];
}

const RESEARCH_THEMES: Record<
  string,
  { accent: string; softBg: string; waveHex: string }
> = {
  'discrete-optimization': { accent: 'var(--teal)', softBg: 'var(--teal-soft)', waveHex: '#34D399' },
  'ml-drift-reliability': { accent: 'var(--blue)', softBg: 'var(--blue-soft)', waveHex: '#60A5FA' },
  'robust-explainable-ai': { accent: 'var(--rose)', softBg: 'var(--accent-soft)', waveHex: '#FF9AD5' },
  'statistical-learning': { accent: 'var(--violet)', softBg: 'var(--violet-soft)', waveHex: '#A78BFA' },
  'genai-retrieval': { accent: 'var(--rose)', softBg: 'var(--accent-soft)', waveHex: '#FF9AD5' },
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
      className="h-8 w-8"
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
      className="studio-sec border-b-2 border-[var(--border-strong)] bg-[var(--surface)]"
    >
      <div className="studio-wrap">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="t-micro font-bold text-[var(--rose)]">
              05. Research Interests
            </p>
            <h2 className="t-h2 mt-2 text-[var(--ink)]">
              Undergraduate Research &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">Independent Study</em>
            </h2>
          </div>

          <button
            type="button"
            onClick={toggleAll}
            className="btn-secondary btn-sm self-start lg:self-auto"
          >
            {allExpanded ? 'Collapse all' : `Expand all (${interests.length})`}
          </button>
        </div>

        {/* Clean Introduction Widget */}
        <div className="bento-well mt-7 p-6 md:p-7">
          <p className="t-body text-[var(--ink)]">{intro}</p>
          <p className="mt-3 text-sm font-semibold text-[var(--rose)]">
            Undergraduate technical exploration &amp; ongoing study · No formal publications claimed.
          </p>
        </div>

        {/* Five Clean Expandable Pixel-Framed Research Widgets */}
        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
          {interests.map((item, idx) => {
            const isOpen = expandedIds.includes(item.id);
            const theme = RESEARCH_THEMES[item.id] ?? {
              accent: 'var(--rose)',
              softBg: 'var(--accent-soft)',
              waveHex: '#FF9AD5',
            };
            const isLastOdd =
              interests.length % 2 === 1 && idx === interests.length - 1;

            return (
              <div
                key={item.id}
                className={`bento-card bento-card-interactive p-6 ${
                  isOpen ? 'bg-[var(--sodium-soft)]' : 'bg-[var(--surface)]'
                } ${isLastOdd ? 'md:col-span-2' : ''}`}
              >
                <button
                  type="button"
                  onClick={(e) => toggleCard(item.id, theme.waveHex, e)}
                  aria-expanded={isOpen}
                  aria-controls={`research-panel-${item.id}`}
                  className="flex w-full items-start justify-between gap-4 text-left"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-strong)] shadow-[2px_2px_0_var(--shadow-ink)]"
                      style={{ backgroundColor: theme.softBg }}
                    >
                      <PixelResearchEmblem id={item.id} accent={theme.accent} />
                    </div>

                    <div>
                      <p
                        className="font-mono-num text-sm font-extrabold"
                        style={{ color: theme.accent }}
                      >
                        {item.number} · Undergraduate Study
                      </p>
                      <h3 className="t-lead mt-1 text-[var(--ink)]">{item.title}</h3>
                      <p className="t-small mt-2 text-[var(--ink-muted)]">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-strong)] text-xl font-bold transition-colors duration-200 ${
                      isOpen
                        ? 'bg-[var(--tab-active-bg)] text-[var(--tab-active-fg)]'
                        : 'bg-[var(--sakura)] text-[#0B1020]'
                    }`}
                  >
                    {isOpen ? '−' : '+'}
                  </span>
                </button>

                {isOpen && (
                  <div
                    id={`research-panel-${item.id}`}
                    className="pixel-reveal mt-5 border-t-2 border-[var(--border-strong)] pt-4"
                  >
                    <p
                      className="t-micro font-bold"
                      style={{ color: theme.accent }}
                    >
                      Topics Under Exploration
                    </p>
                    <p className="t-small mt-1.5 font-semibold text-[var(--ink)]">
                      {item.focusAreas.join(' · ')}
                    </p>
                    <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                      {item.explorationNote}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
