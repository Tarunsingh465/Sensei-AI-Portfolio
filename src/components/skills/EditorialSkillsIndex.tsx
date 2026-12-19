import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { SkillCategory } from '../../types/profile';
import { DomainSimCanvas } from './DomainSimCanvas';
import { DOMAIN_NEURAL_META } from './neuralTopology';

interface EditorialSkillsIndexProps {
  categories: SkillCategory[];
  expandedId: string | null;
  onToggleExpand: (id: string, e?: React.MouseEvent<HTMLButtonElement>) => void;
  isInView: boolean;
  reducedMotion: boolean;
}

const LIGHT_ACCENTS: Record<string, string> = {
  'ai-ml': '#A61B68',
  'deep-learning': '#1D4ED8',
  'genai-nlp': '#6D28D9',
  'data-science': '#0F766E',
  'math-stats': '#BE123C',
  optimization: '#047857',
  'computer-vision': '#0369A1',
  'ai-infra': '#B45309',
};

function getRowAccentPair(id: string) {
  const darkHex = DOMAIN_NEURAL_META[id]?.color ?? '#FF8AD2';
  const glowHex = DOMAIN_NEURAL_META[id]?.glowColor ?? '#FBCFE8';
  const lightHex = LIGHT_ACCENTS[id] ?? '#A61B68';
  return { darkHex, glowHex, lightHex };
}

function getSignatureTools(cat: SkillCategory): string[] {
  const preferred =
    cat.groups.find((g) => {
      const h = g.heading.toLowerCase();
      return (
        h.includes('framework') ||
        h.includes('tool') ||
        h.includes('librar') ||
        h.includes('backend') ||
        h.includes('linear algebra') ||
        h.includes('gradient')
      );
    }) ?? cat.groups[0];
  return (preferred?.items ?? []).slice(0, 3);
}

interface RightPreviewColumnProps {
  category: SkillCategory;
  isOpenInLedger: boolean;
  isInView: boolean;
  reducedMotion: boolean;
  onOpenFromPreview: (id: string) => void;
}

const RightPreviewColumn: React.FC<RightPreviewColumnProps> = ({
  category,
  isOpenInLedger,
  isInView,
  reducedMotion,
  onOpenFromPreview,
}) => {
  const meta = DOMAIN_NEURAL_META[category.id] ?? DOMAIN_NEURAL_META['ai-ml'];
  const { darkHex, glowHex, lightHex } = getRowAccentPair(category.id);
  const totalSkills = category.groups.reduce((s, g) => s + g.items.length, 0);
  const signatureTools = getSignatureTools(category);

  return (
    <aside
      aria-label={`Preview of ${category.title}`}
      className="editorial-preview-col sticky top-24 hidden self-start lg:block"
      style={
        {
          '--ed-accent-light': lightHex,
          '--ed-accent-dark': darkHex,
          '--ed-glow': glowHex,
        } as React.CSSProperties
      }
    >
      <div key={category.id} className="editorial-preview-fade">
        {/* Top Editorial Index & Quiet Tier Metadata */}
        <div className="flex items-baseline justify-between gap-4 border-b border-[var(--ed-hairline)] pb-3.5">
          <span className="font-display text-5xl font-light tracking-[-0.04em] text-[var(--ed-accent)] leading-none">
            {category.number}
          </span>
          <span className="font-mono-num text-[11px] font-medium tracking-[0.11em] text-[var(--ink-muted)] uppercase">
            {category.badge} · {totalSkills} skills
          </span>
        </div>

        {/* Minimalist Visual Media Plate (Art-Book Framing) */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[var(--ed-hairline)] bg-[#070512] shadow-[0_18px_40px_-24px_rgba(12,4,24,0.42)]">
          <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2">
            <span
              className="font-mono-num text-[10px] font-semibold tracking-[0.12em] uppercase"
              style={{ color: meta.glowColor }}
            >
              {meta.simTitle}
            </span>
            <span className="font-mono-num text-[10px] text-slate-300/65">
              {meta.roleTag}
            </span>
          </div>
          <div className="h-[158px] w-full">
            <DomainSimCanvas
              domainId={category.id}
              paused={reducedMotion}
              isInView={isInView}
              compact={true}
            />
          </div>
        </div>

        {/* Honest Domain Title & Summary */}
        <h3 className="font-display mt-5 text-[22px] leading-[1.18] font-medium tracking-[-0.02em] text-[var(--ink)]">
          {category.title}
        </h3>
        <p className="mt-2.5 text-[13.5px] leading-[1.64] text-[var(--ink-muted)]">
          {category.summary}
        </p>

        {/* Top 3 Signature Tools — Clean Hairline Rows (Zero Pill Clutter) */}
        <div className="mt-5 border-t border-[var(--ed-hairline)]">
          <p className="pt-3 pb-1.5 font-mono-num text-[10.5px] font-semibold tracking-[0.11em] text-[var(--ed-accent)] uppercase">
            Key Focus
          </p>
          <ul className="divide-y divide-[var(--ed-hairline)]">
            {signatureTools.map((tool) => (
              <li
                key={tool}
                className="py-2 text-[13px] font-medium text-[var(--ink)]/90"
              >
                {tool}
              </li>
            ))}
          </ul>
        </div>

        {/* Subtle Single Action / Status Cue */}
        <button
          type="button"
          onClick={() => onOpenFromPreview(category.id)}
          className="mt-4 inline-flex items-center gap-2 text-[12.5px] font-semibold text-[var(--ed-accent)] transition-opacity hover:opacity-75"
        >
          <span>
            {isOpenInLedger
              ? `Collapse ${category.number}`
              : `Read all ${totalSkills} skills`}
          </span>
          <span aria-hidden="true">{isOpenInLedger ? '↑' : '→'}</span>
        </button>
      </div>
    </aside>
  );
};

export const EditorialSkillsIndex: React.FC<EditorialSkillsIndexProps> = ({
  categories,
  expandedId,
  onToggleExpand,
  isInView,
  reducedMotion,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [labOpenId, setLabOpenId] = useState<string | null>(null);
  const ledgerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Reset open simulation lab whenever a different row expands
  useEffect(() => {
    setLabOpenId((prev) => (prev === expandedId ? prev : null));
  }, [expandedId]);

  const previewCategory = useMemo(() => {
    if (hoveredId) {
      const match = categories.find((c) => c.id === hoveredId);
      if (match) return match;
    }
    if (expandedId) {
      const match = categories.find((c) => c.id === expandedId);
      if (match) return match;
    }
    return categories[0] ?? null;
  }, [categories, hoveredId, expandedId]);

  const handleRowPointerEnter = (
    id: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.pointerType !== 'mouse') return;
    const rowEl = rowRefs.current.get(id);
    if (rowEl) {
      const rect = rowEl.getBoundingClientRect();
      rowEl.dataset.curtainOrigin =
        e.clientY < rect.top + rect.height / 2 ? 'top' : 'bottom';
    }
    setHoveredId(id);
  };

  const handleRowPointerLeave = (
    id: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.pointerType !== 'mouse') return;
    const rowEl = rowRefs.current.get(id);
    if (rowEl) {
      const rect = rowEl.getBoundingClientRect();
      rowEl.dataset.curtainOrigin =
        e.clientY < rect.top + rect.height / 2 ? 'top' : 'bottom';
    }
    setHoveredId((prev) => (prev === id ? null : prev));
  };

  const handleLedgerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(
      ledgerRef.current?.querySelectorAll<HTMLButtonElement>('[data-ed-row-btn="true"]') ?? []
    );
    const currentIdx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIdx === -1) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      buttons[(currentIdx + 1) % buttons.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      buttons[(currentIdx - 1 + buttons.length) % buttons.length]?.focus();
    }
  };

  const anyHovered = hoveredId !== null && hoveredId !== expandedId;

  return (
    <div className="editorial-split mt-10 grid grid-cols-1 gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1.62fr)_minmax(290px,0.88fr)] lg:gap-14">
      {/* Left Column: Monumental Full-Width Typographic Ledger */}
      <div
        ref={ledgerRef}
        onPointerLeave={() => setHoveredId(null)}
        onKeyDown={handleLedgerKeyDown}
        className="editorial-ledger border-t border-[var(--ed-hairline)]"
      >
        {categories.map((cat) => {
          const { darkHex, glowHex, lightHex } = getRowAccentPair(cat.id);
          const meta = DOMAIN_NEURAL_META[cat.id] ?? DOMAIN_NEURAL_META['ai-ml'];
          const totalSkills = cat.groups.reduce((s, g) => s + g.items.length, 0);
          const isOpen = expandedId === cat.id;
          const isHovered = hoveredId === cat.id;
          const isDimmed = anyHovered && !isHovered && !isOpen;
          const isLabOpen = isOpen && labOpenId === cat.id;

          return (
            <div
              key={cat.id}
              ref={(node) => {
                if (node) rowRefs.current.set(cat.id, node);
                else rowRefs.current.delete(cat.id);
              }}
              data-open={isOpen ? 'true' : 'false'}
              data-hovered={isHovered ? 'true' : 'false'}
              data-dimmed={isDimmed ? 'true' : 'false'}
              data-curtain-origin="top"
              onPointerEnter={(e) => handleRowPointerEnter(cat.id, e)}
              onPointerLeave={(e) => handleRowPointerLeave(cat.id, e)}
              className="editorial-row border-b border-[var(--ed-hairline)]"
              style={
                {
                  '--ed-accent-light': lightHex,
                  '--ed-accent-dark': darkHex,
                  '--ed-glow': glowHex,
                } as React.CSSProperties
              }
            >
              {/* Direction-Aware Silk Hover Curtain */}
              <span aria-hidden="true" className="editorial-row-curtain" />

              {/* Disciplined 3-Zone Editorial Row Trigger */}
              <button
                type="button"
                data-ed-row-btn="true"
                aria-expanded={isOpen}
                aria-controls={`editorial-skill-panel-${cat.id}`}
                onFocus={() => setHoveredId(cat.id)}
                onBlur={() => setHoveredId((prev) => (prev === cat.id ? null : prev))}
                onClick={(e) => onToggleExpand(cat.id, e)}
                className="editorial-row-trigger relative z-10 grid w-full grid-cols-[40px_minmax(0,1fr)_28px] items-center gap-x-3 py-6 text-left focus-visible:outline-none sm:grid-cols-[54px_minmax(0,1fr)_132px_28px] sm:gap-x-5 sm:py-7"
              >
                {/* Vertical Slot Index Numeral */}
                <span className="editorial-num-slot font-mono-num text-[13px] font-semibold sm:text-sm">
                  <span className="editorial-num-track">
                    <span className="block">{cat.number}</span>
                    <span className="block text-[var(--ed-accent)]" aria-hidden="true">
                      {cat.number}
                    </span>
                  </span>
                </span>

                {/* Expressive Display Title (Shifts Italic Serif on Hover/Open) */}
                <span className="min-w-0">
                  <span className="editorial-row-title font-display block">
                    {cat.title}
                  </span>
                  <span className="font-mono-num mt-1 block text-[11.5px] text-[var(--ink-muted)] sm:hidden">
                    {cat.badge} · {totalSkills} skills
                  </span>
                </span>

                {/* Quiet Unboxed Right Metadata */}
                <span className="font-mono-num hidden text-right text-[12px] font-medium text-[var(--ink-muted)] sm:block">
                  {cat.badge} · {totalSkills}
                </span>

                {/* Whisper-Thin Rotating Hairline Plus Sign */}
                <span
                  aria-hidden="true"
                  className="editorial-plus-glyph ml-auto inline-flex h-7 w-7 items-center justify-center text-[22px] font-light leading-none"
                >
                  +
                </span>
              </button>

              {/* True Smooth 0fr -> 1fr Height Wipe Expansion */}
              <div
                id={`editorial-skill-panel-${cat.id}`}
                data-open={isOpen ? 'true' : 'false'}
                className="editorial-accordion-wipe relative z-10"
              >
                <div className="overflow-hidden">
                  <div className="pt-1 pb-8 sm:pl-[74px] sm:pr-2">
                    {/* Honest Summary + Optional Show Lab Toggle */}
                    <div className="flex flex-col justify-between gap-4 border-t border-[var(--ed-hairline)] pt-5 sm:flex-row sm:items-start">
                      <p className="max-w-xl text-[14.5px] leading-[1.68] text-[var(--ink)]/88">
                        {cat.summary}
                      </p>

                      <button
                        type="button"
                        aria-expanded={isLabOpen}
                        onClick={() =>
                          setLabOpenId((prev) => (prev === cat.id ? null : cat.id))
                        }
                        className="editorial-lab-toggle shrink-0 self-start whitespace-nowrap"
                      >
                        <span>
                          {isLabOpen ? 'Hide Interactive Lab' : 'Show Interactive Lab'}
                        </span>
                        <span aria-hidden="true">{isLabOpen ? '−' : '→'}</span>
                      </button>
                    </div>

                    {cat.studyDisclaimer && (
                      <p className="mt-4 border-y border-[var(--ed-hairline)] py-3 text-[12.5px] leading-relaxed text-[var(--ink)]/82 italic">
                        <span className="font-semibold not-italic text-[var(--ed-accent)]">
                          Scope Note:{' '}
                        </span>
                        {cat.studyDisclaimer}
                      </p>
                    )}

                    {/* Clean Multi-Column Scannable Vertical Skill Lists */}
                    <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
                      {cat.groups.map((grp) => (
                        <div
                          key={grp.heading}
                          className="border-t border-[var(--ed-hairline)] pt-3"
                        >
                          <p className="font-mono-num text-[10.5px] font-semibold tracking-[0.09em] text-[var(--ed-accent)] uppercase">
                            {grp.heading}
                          </p>
                          {grp.studyOnly && (
                            <span className="mt-1 block text-[11px] font-medium text-[var(--ink-muted)]">
                              Area of Mathematical Study
                            </span>
                          )}
                          <ul className="mt-2.5 space-y-1.5">
                            {grp.items.map((item) => (
                              <li
                                key={item}
                                className="text-[13.5px] leading-[1.45] text-[var(--ink)]/90"
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>

                    {/* Optional On-Demand Full Interactive Canvas Lab (0fr -> 1fr Wipe) */}
                    <div
                      data-open={isLabOpen ? 'true' : 'false'}
                      className="editorial-accordion-wipe"
                    >
                      <div className="overflow-hidden">
                        {isLabOpen && (
                          <div className="mt-7 overflow-hidden rounded-2xl border border-[var(--ed-hairline)] bg-[#070512] shadow-[0_24px_54px_-26px_rgba(10,4,24,0.48)]">
                            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
                              <span
                                className="font-mono-num text-[10.5px] font-semibold tracking-[0.12em] uppercase"
                                style={{ color: meta.glowColor }}
                              >
                                {cat.number} · {meta.simTitle}
                              </span>
                              <span className="hidden text-[11px] text-slate-300/70 sm:inline">
                                {meta.simHint}
                              </span>
                            </div>
                            <DomainSimCanvas
                              domainId={cat.id}
                              paused={reducedMotion}
                              isInView={isInView && isLabOpen}
                              compact={false}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Right Column: Calm Sticky Theme-Matched Preview Column (Desktop lg+) */}
      {previewCategory && (
        <RightPreviewColumn
          category={previewCategory}
          isOpenInLedger={expandedId === previewCategory.id}
          isInView={isInView}
          reducedMotion={reducedMotion}
          onOpenFromPreview={(id) => onToggleExpand(id)}
        />
      )}
    </div>
  );
};
