import React, { useMemo, useState } from 'react';
import type { SkillCategory, SkillTier } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroChapterHeader } from './ChapterMarker';

interface TieredSkillsSectionProps {
  skillTiers: SkillTier[];
}

type TierFilter = 'all' | 'primary' | 'foundation' | 'supporting';
type CardVariant = 'glass' | 'lacquer' | 'origami';

interface DomainVisualConfig {
  variant: CardVariant;
  toneClass: string;
  waveHex: string;
  emblemAccent: string;
}

const DOMAIN_CONFIG: Record<string, DomainVisualConfig> = {
  'ai-ml': {
    variant: 'glass',
    toneClass: 'skill-tone-1',
    waveHex: '#FF8AD2',
    emblemAccent: 'var(--sk-accent)',
  },
  'deep-learning': {
    variant: 'lacquer',
    toneClass: 'skill-tone-2',
    waveHex: '#60A5FA',
    emblemAccent: 'var(--sk-accent)',
  },
  'genai-nlp': {
    variant: 'glass',
    toneClass: 'skill-tone-3',
    waveHex: '#A78BFA',
    emblemAccent: 'var(--sk-accent)',
  },
  'data-science': {
    variant: 'lacquer',
    toneClass: 'skill-tone-4',
    waveHex: '#34D399',
    emblemAccent: 'var(--sk-accent)',
  },
  'math-stats': {
    variant: 'origami',
    toneClass: 'skill-tone-5',
    waveHex: '#FB7185',
    emblemAccent: 'var(--sk-accent)',
  },
  optimization: {
    variant: 'origami',
    toneClass: 'skill-tone-6',
    waveHex: '#2DD4BF',
    emblemAccent: 'var(--sk-accent)',
  },
  'computer-vision': {
    variant: 'lacquer',
    toneClass: 'skill-tone-7',
    waveHex: '#38BDF8',
    emblemAccent: 'var(--sk-accent)',
  },
  'ai-infra': {
    variant: 'glass',
    toneClass: 'skill-tone-8',
    waveHex: '#F5C76B',
    emblemAccent: 'var(--sk-accent)',
  },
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

interface SkillCardProps {
  cat: SkillCategory;
  index: number;
  isOpen: boolean;
  onToggle: (id: string, waveHex: string, e: React.MouseEvent<HTMLButtonElement>) => void;
}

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

const SkillDomainCard: React.FC<SkillCardProps> = ({
  cat,
  index,
  isOpen,
  onToggle,
}) => {
  const cfg = DOMAIN_CONFIG[cat.id] ?? {
    variant: 'glass' as CardVariant,
    toneClass: 'skill-tone-1',
    waveHex: '#FF8AD2',
    emblemAccent: 'var(--sk-accent)',
  };

  const totalItems = cat.groups.reduce((sum, g) => sum + g.items.length, 0);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--gx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--gy', `${e.clientY - rect.top}px`);
  };

  const innerContent = (
    <div className="relative z-10 p-5 sm:p-6">
      {/* Living Bioluminescent Ambient Breathing Core */}
      <span
        aria-hidden="true"
        className="living-bio-core -top-12 -right-10 h-44 w-44"
        style={{ '--bio-delay': `${(index * 0.8).toFixed(2)}s` } as React.CSSProperties}
      />

      <button
        type="button"
        onClick={(e) => onToggle(cat.id, cfg.waveHex, e)}
        aria-expanded={isOpen}
        aria-controls={`skill-panel-${cat.id}`}
        className="group relative z-10 flex w-full items-start justify-between gap-4 text-left"
      >
        <div className="flex items-start gap-4">
          <div
            className="emblem-alive flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-110"
            style={{
              '--emblem-delay': `${(index * 0.65).toFixed(2)}s`,
              backgroundColor: 'var(--sk-badge-bg)',
              borderColor: 'var(--sk-border)',
            } as React.CSSProperties}
          >
            <PixelDomainEmblem id={cat.id} accent={cfg.emblemAccent} />
          </div>

          <div className="min-w-0">
            <p
              className="font-mono-num text-xs font-extrabold tracking-[0.13em] uppercase"
              style={{ color: 'var(--sk-accent)' }}
            >
              {cat.number} · {cat.badge} · {totalItems} skills
            </p>
            <h4 className="t-lead mt-1.5 text-[var(--ink)] transition-colors">
              {cat.title}
            </h4>
            <p className="t-micro mt-2 text-[var(--ink-muted)]">
              {renderPreviewHighlights(cat)}
            </p>
          </div>
        </div>

        <span
          aria-hidden="true"
          className={`shape-chamfer font-mono-num inline-flex h-10 w-10 shrink-0 items-center justify-center border text-lg font-extrabold transition-all duration-300 ${
            isOpen ? 'rotate-180 scale-105' : 'group-hover:scale-110'
          }`}
          style={{
            backgroundColor: isOpen ? 'var(--sk-accent)' : 'var(--sk-badge-bg)',
            borderColor: 'var(--sk-border)',
            color: isOpen ? 'var(--canvas)' : 'var(--sk-accent)',
          }}
        >
          {isOpen ? '−' : '+'}
        </span>
      </button>

      {isOpen && (
        <div
          id={`skill-panel-${cat.id}`}
          className="pixel-reveal relative z-10 mt-5 space-y-4 border-t pt-5"
          style={{ borderColor: 'var(--sk-border)' }}
        >
          {cat.studyDisclaimer && (
            <p
              className="border-b pb-3.5 text-sm leading-relaxed text-[var(--ink)] italic"
              style={{ borderColor: 'var(--shoji-hairline)' }}
            >
              <span
                className="font-semibold not-italic"
                style={{ color: 'var(--sk-accent)' }}
              >
                Scope Note:{' '}
              </span>
              {cat.studyDisclaimer}
            </p>
          )}

          {cat.groups.map((grp) => (
            <div
              key={grp.heading}
              className="border-b pb-3.5 last:border-b-0 last:pb-0"
              style={{ borderColor: 'var(--shoji-hairline)' }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p
                  className="font-mono-num text-xs font-extrabold tracking-wider uppercase"
                  style={{ color: 'var(--sk-accent)' }}
                >
                  {grp.heading}
                </p>
                {grp.studyOnly && (
                  <span
                    className="font-mono-num text-[11px] font-bold uppercase"
                    style={{ color: 'var(--sk-accent)' }}
                  >
                    Area of Mathematical Study
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {grp.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border px-2.5 py-1 text-xs font-semibold text-[var(--ink)] transition-transform duration-200 hover:-translate-y-0.5"
                    style={{
                      backgroundColor: 'var(--sk-badge-bg)',
                      borderColor: 'var(--sk-border)',
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (cfg.variant === 'lacquer') {
    return (
      <div
        onPointerMove={handlePointerMove}
        className={`skill-spring-card ${cfg.toneClass}`}
      >
        <div className="skill-lacquer-shell" data-open={isOpen ? 'true' : 'false'}>
          <div className="skill-lacquer-inner">{innerContent}</div>
        </div>
      </div>
    );
  }

  if (cfg.variant === 'origami') {
    return (
      <div
        onPointerMove={handlePointerMove}
        data-open={isOpen ? 'true' : 'false'}
        className={`skill-spring-card skill-card-origami ${cfg.toneClass}`}
      >
        <span aria-hidden="true" className="skill-origami-flap" />
        {innerContent}
      </div>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      data-open={isOpen ? 'true' : 'false'}
      className={`skill-spring-card skill-card-glass ${cfg.toneClass}`}
    >
      <span aria-hidden="true" className="skill-luminous-ring" />
      {innerContent}
    </div>
  );
};

export const TieredSkillsSection: React.FC<TieredSkillsSectionProps> = ({
  skillTiers,
}) => {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visibleTiers = useMemo(() => {
    if (tierFilter === 'all') return skillTiers;
    return skillTiers.filter((t) => t.id === tierFilter);
  }, [skillTiers, tierFilter]);

  const toggleCategory = (
    id: string,
    waveHex: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    triggerNeuronWaveFromEvent(e, 'widget', waveHex);
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="skills"
      className="skills-stage-plane studio-sec relative overflow-hidden"
    >
      <div className="studio-wrap relative z-10">
        <div className="min-w-0 flex-1">
          {/* Consistent Bold Horizontal 01 SKILLS Header (Matches 00 PROFILE) */}
          <HeroChapterHeader
            english="SKILLS"
            kanji="技"
            number="01"
            meaning="Craft"
            className="mb-5 sm:mb-6"
          />

          {/* Display Title (.t-h1 Matching Hero) + Tier Filter Controls */}
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <h2 className="t-h1 text-[var(--ink)]">
              AI, Data Science &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">
                Mathematical Toolkit
              </em>
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <div
                className="filter-tab-bar"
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
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={tierFilter === tab.id}
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                      setTierFilter(tab.id);
                      setExpandedId(null);
                    }}
                    className="filter-tab-btn shape-chamfer"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Independent Two-Track Column Architecture: Expanding 1 Skill Never Moves or Stretches Siblings */}
          <div className="mt-10 space-y-12">
            {visibleTiers.map((tier, tierIdx) => {
              const leftCats = tier.categories.filter((_, idx) => idx % 2 === 0);
              const rightCats = tier.categories.filter((_, idx) => idx % 2 === 1);
              const baseOffset = tierIdx * 3;

              return (
                <div key={tier.id}>
                  <div className="mb-5 flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rotate-45 bg-[var(--rose)] shadow-[0_0_10px_var(--sakura)]"
                    />
                    <h3 className="font-display text-xl font-semibold tracking-[-0.015em] text-[var(--ink)] sm:text-2xl">
                      {tier.tierLabel}
                    </h3>
                  </div>

                  {/* Mobile / Small Screens: Natural Sequential Vertical Stack */}
                  <div className="flex flex-col gap-5 md:hidden">
                    {tier.categories.map((cat, idx) => (
                      <SkillDomainCard
                        key={cat.id}
                        cat={cat}
                        index={baseOffset + idx}
                        isOpen={expandedId === cat.id}
                        onToggle={toggleCategory}
                      />
                    ))}
                  </div>

                  {/* Tablet & Desktop: Independent Left & Right Vertical Flex Columns (Zero Cross-Column Stretch) */}
                  <div className="hidden items-start gap-6 md:flex">
                    <div className="flex min-w-0 flex-1 flex-col gap-6">
                      {leftCats.map((cat, colIdx) => (
                        <SkillDomainCard
                          key={cat.id}
                          cat={cat}
                          index={baseOffset + colIdx * 2}
                          isOpen={expandedId === cat.id}
                          onToggle={toggleCategory}
                        />
                      ))}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-6">
                      {rightCats.map((cat, colIdx) => (
                        <SkillDomainCard
                          key={cat.id}
                          cat={cat}
                          index={baseOffset + colIdx * 2 + 1}
                          isOpen={expandedId === cat.id}
                          onToggle={toggleCategory}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
