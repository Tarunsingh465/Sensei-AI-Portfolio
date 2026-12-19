import React, { useEffect, useRef, useState } from 'react';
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

function getPreviewSkillStream(cat: SkillCategory): string {
  const collected: string[] = [];
  for (const grp of cat.groups) {
    for (const item of grp.items) {
      collected.push(item);
      if (collected.length >= 16) return collected.join('  ·  ');
    }
  }
  return collected.join('  ·  ');
}

interface ExpandedMonographProps {
  category: SkillCategory;
  isInView: boolean;
  reducedMotion: boolean;
}

const ExpandedMonograph: React.FC<ExpandedMonographProps> = ({
  category,
  isInView,
  reducedMotion,
}) => {
  const [selectedGroupIdx, setSelectedGroupIdx] = useState<number | 'all'>('all');
  const meta = DOMAIN_NEURAL_META[category.id] ?? DOMAIN_NEURAL_META['ai-ml'];
  const totalItems = category.groups.reduce((s, g) => s + g.items.length, 0);

  useEffect(() => {
    setSelectedGroupIdx('all');
  }, [category.id]);

  const visibleGroups =
    selectedGroupIdx === 'all'
      ? category.groups
      : category.groups[selectedGroupIdx]
      ? [category.groups[selectedGroupIdx]]
      : category.groups;

  return (
    <div
      id={`editorial-skill-panel-${category.id}`}
      className="editorial-expand-body"
    >
      <div className="grid grid-cols-1 gap-8 pt-6 pb-8 lg:grid-cols-[minmax(0,1.32fr)_minmax(340px,0.92fr)] lg:gap-12 lg:pt-8 lg:pb-10">
        {/* Left Column: Honest Monograph Summary + Subgroup Tabs + Hairline Skill Rows */}
        <div className="flex min-w-0 flex-col">
          <p className="max-w-2xl text-[15px] leading-[1.68] text-[var(--ink)]/90 sm:text-[16px]">
            {category.summary}
          </p>

          {category.studyDisclaimer && (
            <p className="mt-4 border-y border-[var(--ed-hairline)] py-3 text-[13px] leading-relaxed text-[var(--ink)]/85 italic">
              <span className="font-semibold not-italic text-[var(--ed-accent)]">
                Scope Note:{' '}
              </span>
              {category.studyDisclaimer}
            </p>
          )}

          {category.groups.length > 1 && (
            <div
              className="mt-6 flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={`Filter subgroups inside ${category.title}`}
            >
              <button
                type="button"
                aria-pressed={selectedGroupIdx === 'all'}
                onClick={() => setSelectedGroupIdx('all')}
                className="editorial-subtab"
              >
                All ({totalItems})
              </button>
              {category.groups.map((grp, idx) => (
                <button
                  key={grp.heading}
                  type="button"
                  aria-pressed={selectedGroupIdx === idx}
                  onClick={() => setSelectedGroupIdx(idx)}
                  className="editorial-subtab"
                >
                  {grp.heading.split('(')[0].trim()} ({grp.items.length})
                </button>
              ))}
            </div>
          )}

          {/* Hairline-Divided Skill Index (Zero Pill Box Clutter) */}
          <div className="mt-6 divide-y divide-[var(--ed-hairline)] border-t border-[var(--ed-hairline)]">
            {visibleGroups.map((grp) => (
              <div
                key={grp.heading}
                className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[minmax(160px,220px)_minmax(0,1fr)] sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="font-mono-num text-[11px] font-semibold tracking-[0.09em] text-[var(--ed-accent)] uppercase">
                    {grp.heading}
                  </p>
                  {grp.studyOnly && (
                    <span className="mt-1 block text-[11px] font-medium text-[var(--ink-muted)]">
                      Area of Mathematical Study
                    </span>
                  )}
                </div>
                <p className="text-[14px] leading-[1.72] text-[var(--ink)]/92">
                  {grp.items.join('  ·  ')}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Live Interactive Canvas Lab */}
        <div className="flex flex-col justify-start">
          <div className="overflow-hidden rounded-2xl border border-[var(--ed-accent-border)] bg-[#070512] shadow-[0_24px_60px_-28px_rgba(10,4,22,0.55)]">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p
                  className="font-mono-num text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: meta.glowColor }}
                >
                  Interactive Lab · {category.number}
                </p>
                <h4 className="truncate text-sm font-semibold text-white">
                  {meta.simTitle}
                </h4>
              </div>
              <span className="font-mono-num shrink-0 text-[11px] text-slate-300/70">
                Live Canvas
              </span>
            </div>

            <DomainSimCanvas
              domainId={category.id}
              paused={reducedMotion}
              isInView={isInView}
              compact={false}
            />
          </div>
          <p className="mt-2.5 px-1 text-[12px] text-[var(--ink-muted)]">
            {meta.simHint}
          </p>
        </div>
      </div>
    </div>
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
  const ledgerRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Spring-damped cursor tracker state (zero React re-renders per mouse move)
  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const pointerCurrentRef = useRef({ x: 0, y: 0, vx: 0, vy: 0, scale: 0.85 });

  // Clear preview cleanly when a row opens or leaves view
  const showPreview =
    !reducedMotion &&
    isInView &&
    hoveredId !== null &&
    hoveredId !== expandedId;

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;

    const animate = () => {
      const el = previewRef.current;
      const target = pointerTargetRef.current;
      const cur = pointerCurrentRef.current;

      // Smart offset: float right of cursor unless close to right viewport edge
      const cardW = 310;
      const cardH = 212;
      const margin = 24;
      const flipLeft = target.x + cardW + margin + 28 > window.innerWidth;
      const goalX = flipLeft ? target.x - cardW - margin : target.x + margin;
      const goalY = Math.max(
        76,
        Math.min(window.innerHeight - cardH - 28, target.y - cardH * 0.5)
      );

      const dx = goalX - cur.x;
      const dy = goalY - cur.y;
      cur.vx = dx * 0.14;
      cur.vy = dy * 0.14;
      cur.x += cur.vx;
      cur.y += cur.vy;

      const targetScale = target.active ? 1 : 0.86;
      cur.scale += (targetScale - cur.scale) * 0.16;

      if (el) {
        const tilt = Math.max(-4.5, Math.min(4.5, cur.vy * 0.12 + cur.vx * 0.04));
        el.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${cur.scale.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  useEffect(() => {
    pointerTargetRef.current.active = showPreview;
  }, [showPreview]);

  const handleRowPointerEnter = (
    id: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.pointerType !== 'mouse') return;
    const rowEl = rowRefs.current.get(id);
    if (rowEl) {
      const rect = rowEl.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      rowEl.dataset.curtainOrigin = e.clientY < mid ? 'top' : 'bottom';
    }
    // Snap initial preview coordinates on first reveal so it doesn't fly across screen
    if (!pointerTargetRef.current.active) {
      const cardW = 310;
      const flipLeft = e.clientX + cardW + 52 > window.innerWidth;
      pointerCurrentRef.current.x = flipLeft ? e.clientX - cardW - 24 : e.clientX + 24;
      pointerCurrentRef.current.y = e.clientY - 106;
    }
    pointerTargetRef.current.x = e.clientX;
    pointerTargetRef.current.y = e.clientY;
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
      const mid = rect.top + rect.height / 2;
      rowEl.dataset.curtainOrigin = e.clientY < mid ? 'top' : 'bottom';
    }
    setHoveredId((prev) => (prev === id ? null : prev));
  };

  const handleLedgerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    pointerTargetRef.current.x = e.clientX;
    pointerTargetRef.current.y = e.clientY;
  };

  const handleLedgerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const activeButtons = Array.from(
      ledgerRef.current?.querySelectorAll<HTMLButtonElement>('[data-ed-row-btn="true"]') ?? []
    );
    const currentIndex = activeButtons.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIndex === -1) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeButtons[(currentIndex + 1) % activeButtons.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeButtons[(currentIndex - 1 + activeButtons.length) % activeButtons.length]?.focus();
    }
  };

  const hoveredCat = hoveredId ? categories.find((c) => c.id === hoveredId) ?? null : null;
  const hoveredMeta = hoveredId ? DOMAIN_NEURAL_META[hoveredId] : null;
  const isAnyRowDimming = hoveredId !== null && hoveredId !== expandedId;

  return (
    <>
      <div
        ref={ledgerRef}
        onPointerMove={handleLedgerPointerMove}
        onPointerLeave={() => {
          setHoveredId(null);
          pointerTargetRef.current.active = false;
        }}
        onKeyDown={handleLedgerKeyDown}
        className="editorial-ledger mt-10 border-t border-[var(--ed-hairline)] sm:mt-12"
      >
        {categories.map((cat) => {
          const { darkHex, glowHex, lightHex } = getRowAccentPair(cat.id);
          const totalSkills = cat.groups.reduce((s, g) => s + g.items.length, 0);
          const isOpen = expandedId === cat.id;
          const isHovered = hoveredId === cat.id;
          const isDimmed = isAnyRowDimming && !isHovered && !isOpen;
          const skillStream = getPreviewSkillStream(cat);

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

              {/* Full-Width Interactive Typographic Trigger */}
              <button
                type="button"
                data-ed-row-btn="true"
                aria-expanded={isOpen}
                aria-controls={`editorial-skill-panel-${cat.id}`}
                onFocus={() => setHoveredId(cat.id)}
                onBlur={() => setHoveredId((prev) => (prev === cat.id ? null : prev))}
                onClick={(e) => {
                  if (hoveredId === cat.id && !isOpen) {
                    pointerTargetRef.current.active = false;
                  }
                  onToggleExpand(cat.id, e);
                }}
                className="editorial-row-trigger group relative z-10 grid w-full grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-4 py-6 text-left focus-visible:outline-none sm:grid-cols-[64px_minmax(0,1fr)_130px_92px_48px] sm:gap-x-6 sm:py-8 lg:grid-cols-[84px_minmax(0,1fr)_160px_110px_54px]"
              >
                {/* Masked Vertical Flip Index Numeral */}
                <span className="editorial-num-slot font-mono-num text-sm font-semibold sm:text-base">
                  <span className="editorial-num-track">
                    <span className="block">{cat.number}</span>
                    <span className="block text-[var(--ed-accent)]" aria-hidden="true">
                      {cat.number}
                    </span>
                  </span>
                </span>

                {/* Monumental Editorial Display Title */}
                <span className="editorial-title-wrap min-w-0">
                  <span className="editorial-row-title font-display block truncate sm:whitespace-normal">
                    {cat.title}
                  </span>
                  <span className="mt-1 flex items-center gap-2 text-[12px] text-[var(--ink-muted)] sm:hidden">
                    <span>{cat.badge}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{totalSkills} skills</span>
                  </span>
                </span>

                {/* Aligned Editorial Tier Column (Tablet+) */}
                <span className="hidden text-xs font-medium tracking-[0.12em] text-[var(--ink-muted)] uppercase sm:block">
                  {cat.badge}
                </span>

                {/* Aligned Tabular Count Column (Tablet+) */}
                <span className="font-mono-num hidden text-right text-[13px] font-medium text-[var(--ink-muted)] sm:block">
                  {totalSkills} skills
                </span>

                {/* Minimal Architectural + / − Affordance */}
                <span
                  aria-hidden="true"
                  className="editorial-row-toggle ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ed-hairline)] text-lg font-normal text-[var(--ink)] transition-all duration-300"
                >
                  {isOpen ? '−' : '+'}
                </span>
              </button>

              {/* Subtle Kinetic Skill Marquee Whispering Across Hovered Closed Row */}
              {!isOpen && (
                <div aria-hidden="true" className="editorial-marquee-band">
                  <div className="editorial-marquee-track font-mono-num text-[11px] tracking-[0.06em]">
                    <span>{skillStream}</span>
                    <span className="mx-8 text-[var(--ed-accent)]">✦</span>
                    <span>{skillStream}</span>
                    <span className="mx-8 text-[var(--ed-accent)]">✦</span>
                  </div>
                </div>
              )}

              {/* Smooth Inline Full-Width Monograph Expansion */}
              {isOpen && (
                <div className="editorial-expand-reveal relative z-10">
                  <ExpandedMonograph
                    category={cat}
                    isInView={isInView}
                    reducedMotion={reducedMotion}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Magnetic Velocity-Tilted Floating Live Preview Lens */}
      {!reducedMotion && (
        <div
          ref={previewRef}
          aria-hidden="true"
          data-visible={showPreview ? 'true' : 'false'}
          className="editorial-preview-lens hidden lg:block"
        >
          {hoveredCat && hoveredMeta && (
            <div className="overflow-hidden rounded-2xl border border-white/20 bg-[#070512] shadow-[0_32px_70px_-20px_rgba(0,0,0,0.68)]">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2">
                <span
                  className="font-mono-num text-[10px] font-semibold tracking-[0.12em] uppercase"
                  style={{ color: hoveredMeta.glowColor }}
                >
                  {hoveredCat.number} · {hoveredMeta.simTitle}
                </span>
                <span className="font-mono-num text-[10px] text-slate-300/75">
                  Click row
                </span>
              </div>
              <div className="h-[178px] w-full">
                <DomainSimCanvas
                  domainId={hoveredCat.id}
                  paused={false}
                  isInView={showPreview}
                  compact={true}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
