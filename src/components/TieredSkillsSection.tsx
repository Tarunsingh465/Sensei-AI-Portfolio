import React, { useMemo, useState } from 'react';
import type { SkillCategory, SkillTier } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';

interface TieredSkillsSectionProps {
  skillTiers: SkillTier[];
}

type TierFilter = 'all' | 'primary' | 'foundation' | 'supporting';

const CATEGORY_THEMES: Record<
  string,
  { accent: string; softBg: string; waveHex: string }
> = {
  'ai-ml': { accent: 'var(--rose)', softBg: 'var(--accent-soft)', waveHex: '#FF9AD5' },
  'deep-learning': { accent: 'var(--blue)', softBg: 'var(--blue-soft)', waveHex: '#60A5FA' },
  'genai-nlp': { accent: 'var(--violet)', softBg: 'var(--violet-soft)', waveHex: '#A78BFA' },
  'data-science': { accent: 'var(--teal)', softBg: 'var(--teal-soft)', waveHex: '#34D399' },
  'math-stats': { accent: 'var(--rose)', softBg: 'var(--accent-soft)', waveHex: '#FF9AD5' },
  optimization: { accent: 'var(--teal)', softBg: 'var(--teal-soft)', waveHex: '#34D399' },
  'computer-vision': { accent: 'var(--blue)', softBg: 'var(--blue-soft)', waveHex: '#60A5FA' },
  'ai-infra': { accent: 'var(--blue)', softBg: 'var(--accent-soft)', waveHex: '#60A5FA' },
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
      className="h-9 w-9"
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
      className="studio-sec border-b-2 border-[var(--border-strong)] bg-[var(--surface)]"
    >
      <div className="studio-wrap">
        {/* Clean Header + Tier Filter */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="t-micro font-bold text-[var(--rose)]">
              01. Technical Skills
            </p>
            <h2 className="t-h2 mt-2 text-[var(--ink)]">
              AI, Data Science &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">Mathematical Toolkit</em>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="tab-group" role="group" aria-label="Filter skill tiers">
              {(
                [
                  { id: 'all', label: 'All (8)' },
                  { id: 'primary', label: 'Primary (4)' },
                  { id: 'foundation', label: 'Foundation (2)' },
                  { id: 'supporting', label: 'Supporting (2)' },
                ] as { id: TierFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={tierFilter === tab.id}
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                    setTierFilter(tab.id);
                  }}
                  className="tab-btn"
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleAll}
              className="btn-secondary btn-sm"
            >
              {allExpanded ? 'Collapse all' : 'Expand all'}
            </button>
          </div>
        </div>

        {/* Visual Bento Skill Widgets grouped by Tier */}
        <div className="mt-10 space-y-10">
          {visibleTiers.map((tier) => (
            <div key={tier.id}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 border-2 border-[var(--border-strong)] bg-[var(--sakura)]"
                  />
                  <h3 className="t-lead text-[var(--ink)]">{tier.tierLabel}</h3>
                </div>
                <span className="t-micro text-[var(--ink-muted)]">
                  Select any domain to expand topics
                </span>
              </div>

              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                {tier.categories.map((cat) => {
                  const theme = CATEGORY_THEMES[cat.id] ?? {
                    accent: 'var(--rose)',
                    softBg: 'var(--accent-soft)',
                    waveHex: '#FF9AD5',
                  };
                  const isOpen = expandedIds.includes(cat.id);
                  const totalItems = cat.groups.reduce(
                    (sum, g) => sum + g.items.length,
                    0
                  );

                  return (
                    <div
                      key={cat.id}
                      className={`bento-card bento-card-interactive overflow-hidden p-6 ${
                        isOpen ? 'bg-[var(--sodium-soft)]' : 'bg-[var(--surface)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => toggleCategory(cat.id, theme.waveHex, e)}
                        aria-expanded={isOpen}
                        className="flex w-full items-start justify-between gap-4 text-left"
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-strong)] shadow-[2px_2px_0_var(--shadow-ink)]"
                            style={{ backgroundColor: theme.softBg }}
                          >
                            <PixelDomainEmblem id={cat.id} accent={theme.accent} />
                          </div>
                          <div>
                            <p className="font-mono-num text-sm font-bold text-[var(--rose)]">
                              {cat.number} · {cat.badge} · {totalItems} skills
                            </p>
                            <h4 className="t-lead mt-1 text-[var(--ink)]">
                              {cat.title}
                            </h4>
                            <p className="t-micro mt-2 text-[var(--ink-muted)]">
                              {renderPreviewHighlights(cat)}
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
                        <div className="pixel-reveal mt-5 space-y-4 border-t-2 border-[var(--border-strong)] pt-5">
                          {cat.studyDisclaimer && (
                            <div className="rounded-xl border-[1.5px] border-[var(--border-strong)] bg-[var(--surface)] p-4 text-[15px] text-[var(--ink)]">
                              <span className="font-bold text-[var(--rose)]">
                                Scope Note:{' '}
                              </span>
                              {cat.studyDisclaimer}
                            </div>
                          )}

                          {cat.groups.map((grp) => (
                            <div
                              key={grp.heading}
                              className="border-b border-[var(--line)] pb-3.5 last:border-b-0 last:pb-0"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p
                                  className="t-small font-bold"
                                  style={{ color: theme.accent }}
                                >
                                  {grp.heading}
                                </p>
                                {grp.studyOnly && (
                                  <span className="text-sm font-semibold text-[var(--rose)]">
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
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
