import React, { useMemo, useState } from 'react';
import type { SkillCategory, SkillTier } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { InlineChapterStamp, VerticalChapterRail } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';

interface TieredSkillsSectionProps {
  skillTiers: SkillTier[];
}

type TierFilter = 'all' | 'primary' | 'foundation' | 'supporting';

const CATEGORY_THEMES: Record<
  string,
  { accent: string; glow: string; waveHex: string }
> = {
  'ai-ml': { accent: 'var(--rose)', glow: 'rgba(255, 154, 213, 0.14)', waveHex: '#FF9AD5' },
  'deep-learning': { accent: 'var(--blue)', glow: 'rgba(96, 165, 250, 0.14)', waveHex: '#60A5FA' },
  'genai-nlp': { accent: 'var(--violet)', glow: 'rgba(167, 139, 250, 0.14)', waveHex: '#A78BFA' },
  'data-science': { accent: 'var(--teal)', glow: 'rgba(52, 211, 153, 0.14)', waveHex: '#34D399' },
  'math-stats': { accent: 'var(--rose)', glow: 'rgba(255, 154, 213, 0.14)', waveHex: '#FF9AD5' },
  optimization: { accent: 'var(--teal)', glow: 'rgba(52, 211, 153, 0.14)', waveHex: '#34D399' },
  'computer-vision': { accent: 'var(--blue)', glow: 'rgba(96, 165, 250, 0.14)', waveHex: '#60A5FA' },
  'ai-infra': { accent: 'var(--kintsugi)', glow: 'rgba(244, 200, 106, 0.15)', waveHex: '#F4C86A' },
};

// Crisp 10x10 Pixel-Art AI & Data Science Domain Emblems
const PIXEL_EMBLEMS: Record<string, string[]> = {
  'ai-ml': [
    '..........',
    '......KK..',
    '.....KAAK.',
    '.KK...KK..',
    'KSSK.S....',
    'KSSKS.S...',
    '.KK....KK.',
    '......KAAK',
    '.......KK.',
    '..........',
  ],
  'deep-learning': [
    '..........',
    '.KK....KK.',
    'KSSK..KAAK',
    '.KK.KK.KK.',
    '...KAAK...',
    '.KK.KK.KK.',
    'KAAK..KSSK',
    '.KK....KK.',
    '..........',
    '..........',
  ],
  'genai-nlp': [
    '..........',
    '.KKKKKK...',
    'KSSSSSSK..',
    'KSK..KSK..',
    '.KKKKKKK..',
    '...KAAAAK.',
    '...KAKKAK.',
    '...KKKKKK.',
    '.....KK...',
    '..........',
  ],
  'data-science': [
    '..........',
    '.......KK.',
    '.......AA.',
    '....KK.AA.',
    '....SS.AA.',
    '.KK.SS.AA.',
    '.AA.SS.AA.',
    '.AA.SS.AA.',
    'KKKKKKKKKK',
    '..........',
  ],
  'math-stats': [
    '..........',
    '....KK....',
    '...KSSK...',
    '..KAAAAK..',
    '..KA..AK..',
    '.KA....AK.',
    'KA......AK',
    'KKKKKKKKKK',
    '..........',
    '..........',
  ],
  optimization: [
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
  'computer-vision': [
    '..........',
    '..KKKKKK..',
    '.KSSSSSSK.',
    'KS..KK..SK',
    'KS.KAAK.SK',
    'KS..KK..SK',
    '.KSSSSSSK.',
    '..KKKKKK..',
    '..........',
    '..........',
  ],
  'ai-infra': [
    '..........',
    '.KKKKKKKK.',
    '.KS.AAAAK.',
    '.KKKKKKKK.',
    '....KK....',
    '.KKKKKKKK.',
    '.KA.SSSSK.',
    '.KKKKKKKK.',
    '..........',
    '..........',
  ],
};

const PixelDomainEmblem: React.FC<{ id: string; accent: string }> = ({ id, accent }) => {
  const rows = PIXEL_EMBLEMS[id] ?? PIXEL_EMBLEMS['ai-ml'];
  const palette: Record<string, string> = {
    K: 'var(--ink)',
    S: 'var(--sakura)',
    A: accent,
  };

  return (
    <svg
      viewBox="0 0 10 10"
      className="h-8 w-8 shrink-0"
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

export const TieredSkillsSection: React.FC<TieredSkillsSectionProps> = ({
  skillTiers,
}) => {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const visibleTiers = useMemo(() => {
    if (tierFilter === 'all') return skillTiers;
    return skillTiers.filter((t) => t.id === tierFilter);
  }, [skillTiers, tierFilter]);

  const visibleCategoryIds = useMemo(
    () => visibleTiers.flatMap((t) => t.categories.map((c) => c.id)),
    [visibleTiers]
  );

  const allExpanded =
    visibleCategoryIds.length > 0 &&
    visibleCategoryIds.every((id) => expandedIds.includes(id));

  const toggleCategory = (
    id: string,
    waveHex: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    triggerNeuronWaveFromEvent(e, 'widget', waveHex);
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
    setExpandedIds(allExpanded ? [] : visibleCategoryIds);
  };

  const renderPreviewHighlights = (cat: SkillCategory): string => {
    const toolsGroup =
      cat.groups.find(
        (g) =>
          g.heading.toLowerCase().includes('tool') ||
          g.heading.toLowerCase().includes('framework') ||
          g.heading.toLowerCase().includes('librar') ||
          g.heading.toLowerCase().includes('backend')
      ) ?? cat.groups[0];
    return (toolsGroup?.items ?? []).slice(0, 4).join(' · ');
  };

  return (
    <section
      id="skills"
      className="studio-sec border-b shoji-rule bg-[var(--surface)]"
    >
      <div className="studio-wrap">
        <div className="flex items-stretch gap-8 xl:gap-10">
          {/* Desktop Vertical English → Kanji Margin Rail */}
          <VerticalChapterRail
            english="SKILLS"
            kanji="技"
            number="01"
            meaning="Craft"
          />

          <div className="min-w-0 flex-1">
            {/* Editorial Section Header + Hairline Tier Filter */}
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <InlineChapterStamp
                  english="SKILLS"
                  kanji="技"
                  number="01"
                  meaning="Craft"
                />
                <h2 className="t-h2 mt-2.5 text-[var(--ink)]">
                  AI, Data Science &amp;{' '}
                  <em className="font-editorial-italic text-[var(--rose)]">
                    Mathematical Toolkit
                  </em>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div
                  className="flex flex-wrap items-center gap-1 border-b shoji-rule pb-1"
                  role="group"
                  aria-label="Filter skill tiers"
                >
                  {(
                    [
                      { id: 'all', label: 'All (8)' },
                      { id: 'primary', label: 'Primary (4)' },
                      { id: 'foundation', label: 'Foundation (2)' },
                      { id: 'supporting', label: 'Supporting (2)' },
                    ] as { id: TierFilter; label: string }[]
                  ).map((tab) => {
                    const active = tierFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                          setTierFilter(tab.id);
                        }}
                        className={`relative min-h-[38px] px-3 py-1.5 font-ui text-sm font-semibold transition-colors duration-200 ${
                          active
                            ? 'text-[var(--rose)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {tab.label}
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute right-2 -bottom-[5px] left-2 h-[2px] bg-[var(--rose)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={toggleAll}
                  className="link-clean min-h-[38px] font-ui text-sm font-semibold"
                >
                  {allExpanded ? 'Collapse all −' : 'Expand all +'}
                </button>
              </div>
            </div>

            {/* Open Shoji Hairline Architectural Matrix (Replaces 8 Identical Boxes) */}
            <div className="mt-11 space-y-12">
              {visibleTiers.map((tier) => (
                <div key={tier.id}>
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rotate-45 bg-[var(--rose)]"
                      />
                      <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-[var(--ink)] sm:text-xl">
                        {tier.tierLabel}
                      </h3>
                    </div>
                    <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                      Click any partition to inspect detailed stack
                    </span>
                  </div>

                  {/* Intersecting 1px Shoji Partition Grid */}
                  <div className="grid grid-cols-1 border-t border-b shoji-rule md:grid-cols-2">
                    {tier.categories.map((cat, idx) => {
                      const theme = CATEGORY_THEMES[cat.id] ?? {
                        accent: 'var(--rose)',
                        glow: 'rgba(255, 154, 213, 0.14)',
                        waveHex: '#FF9AD5',
                      };
                      const isOpen = expandedIds.includes(cat.id);
                      const totalItems = cat.groups.reduce(
                        (sum, g) => sum + g.items.length,
                        0
                      );
                      const isRightCol = idx % 2 === 1;
                      const isSecondRowOrLater = idx >= 2;

                      return (
                        <CursorGlow
                          key={cat.id}
                          glowColor={theme.glow}
                          radius={340}
                          className={`transition-colors duration-300 ${
                            isRightCol ? 'md:border-l shoji-rule' : ''
                          } ${
                            idx > 0 ? 'border-t shoji-rule' : ''
                          } ${
                            !isSecondRowOrLater && isRightCol ? 'md:border-t-0' : ''
                          } ${
                            isOpen
                              ? 'bg-[var(--sodium-soft)]/75'
                              : 'bg-transparent hover:bg-[var(--sodium-soft)]/35'
                          }`}
                        >
                          <div className="relative z-10 p-5 sm:p-7">
                            <button
                              type="button"
                              onClick={(e) => toggleCategory(cat.id, theme.waveHex, e)}
                              aria-expanded={isOpen}
                              className="group flex w-full items-start justify-between gap-4 text-left"
                            >
                              <div className="flex items-start gap-4">
                                <div className="pt-0.5 transition-transform duration-300 group-hover:scale-105">
                                  <PixelDomainEmblem id={cat.id} accent={theme.accent} />
                                </div>
                                <div>
                                  <p className="font-mono-num text-xs font-bold tracking-[0.12em] uppercase" style={{ color: theme.accent }}>
                                    {cat.number} · {cat.badge} · {totalItems} skills
                                  </p>
                                  <h4 className="t-lead mt-1.5 text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                                    {cat.title}
                                  </h4>
                                  <p className="t-micro mt-2 text-[var(--ink-muted)]">
                                    {renderPreviewHighlights(cat)}
                                  </p>
                                </div>
                              </div>

                              <span
                                aria-hidden="true"
                                className={`font-mono-num inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shoji-rule-strong text-lg font-medium transition-all duration-300 ${
                                  isOpen
                                    ? 'rotate-180 border-[var(--rose)] bg-[var(--rose)] text-[var(--canvas)]'
                                    : 'text-[var(--ink)] group-hover:border-[var(--rose)] group-hover:text-[var(--rose)]'
                                }`}
                              >
                                {isOpen ? '−' : '+'}
                              </span>
                            </button>

                            {isOpen && (
                              <div className="pixel-reveal mt-5 space-y-4 border-t shoji-rule pt-5">
                                {cat.studyDisclaimer && (
                                  <p className="border-b shoji-rule pb-3.5 text-sm leading-relaxed text-[var(--ink)] italic">
                                    <span className="font-semibold not-italic text-[var(--rose)]">
                                      Scope Note:{' '}
                                    </span>
                                    {cat.studyDisclaimer}
                                  </p>
                                )}

                                {cat.groups.map((grp) => (
                                  <div
                                    key={grp.heading}
                                    className="border-b shoji-rule pb-3.5 last:border-b-0 last:pb-0"
                                  >
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                      <p
                                        className="font-mono-num text-xs font-bold tracking-wider uppercase"
                                        style={{ color: theme.accent }}
                                      >
                                        {grp.heading}
                                      </p>
                                      {grp.studyOnly && (
                                        <span className="text-xs font-semibold text-[var(--rose)]">
                                          Area of Mathematical Study
                                        </span>
                                      )}
                                    </div>
                                    <p className="t-small mt-1.5 text-[var(--ink)]">
                                      {grp.items.join(' · ')}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </CursorGlow>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
