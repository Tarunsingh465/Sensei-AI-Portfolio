import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { SkillCategory, SkillTier } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroChapterHeader } from './ChapterMarker';
import { EditorialSkillsIndex } from './skills/EditorialSkillsIndex';
import { DOMAIN_NEURAL_META, type TierFilter } from './skills/neuralTopology';

interface TieredSkillsSectionProps {
  skillTiers: SkillTier[];
}

export const TieredSkillsSection: React.FC<TieredSkillsSectionProps> = ({
  skillTiers,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<TierFilter, HTMLButtonElement | null>>>({});
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isInView, setIsInView] = useState<boolean>(true);
  const [pillRect, setPillRect] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    ready: boolean;
  }>({ x: 0, y: 0, w: 0, h: 0, ready: false });
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.04 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const allCategories = useMemo<SkillCategory[]>(() => {
    return skillTiers.flatMap((tier) => tier.categories);
  }, [skillTiers]);

  const visibleCategories = useMemo<SkillCategory[]>(() => {
    if (tierFilter === 'all') return allCategories;
    return allCategories.filter((c) => c.badge.toLowerCase() === tierFilter);
  }, [allCategories, tierFilter]);

  const totalSkillsCount = useMemo(() => {
    return allCategories.reduce(
      (acc, cat) => acc + cat.groups.reduce((s, g) => s + g.items.length, 0),
      0
    );
  }, [allCategories]);

  const tierCounts = useMemo(() => {
    const counts = { all: allCategories.length, primary: 0, foundation: 0, supporting: 0 };
    for (const tier of skillTiers) {
      counts[tier.id] = tier.categories.length;
    }
    return counts;
  }, [skillTiers, allCategories.length]);

  useEffect(() => {
    let active = true;
    let pillRaf = 0;
    const syncPill = () => {
      if (!active) return;
      const btn = tabRefs.current[tierFilter];
      if (!btn) return;
      const next = {
        x: btn.offsetLeft,
        y: btn.offsetTop,
        w: btn.offsetWidth,
        h: btn.offsetHeight,
        ready: true,
      };
      setPillRect((prev) =>
        prev.ready &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.w === next.w &&
        prev.h === next.h
          ? prev
          : next
      );
    };
    const scheduleSync = () => {
      if (pillRaf) return;
      pillRaf = window.requestAnimationFrame(() => {
        pillRaf = 0;
        syncPill();
      });
    };

    syncPill();
    window.addEventListener('resize', scheduleSync);
    const ro =
      typeof ResizeObserver !== 'undefined' && dockRef.current
        ? new ResizeObserver(scheduleSync)
        : null;
    if (ro && dockRef.current) ro.observe(dockRef.current);

    const fontsPromise =
      typeof document !== 'undefined' && 'fonts' in document
        ? (document as Document & { fonts?: FontFaceSet }).fonts?.ready
        : undefined;
    if (fontsPromise) {
      fontsPromise.then(scheduleSync).catch(() => {});
    }

    return () => {
      active = false;
      if (pillRaf) window.cancelAnimationFrame(pillRaf);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleSync);
    };
  }, [tierFilter, tierCounts]);

  const handleToggleExpand = (
    id: string,
    e?: React.MouseEvent<HTMLButtonElement>
  ) => {
    const accent = DOMAIN_NEURAL_META[id]?.color ?? '#FF8AD2';
    if (e) triggerNeuronWaveFromEvent(e, 'widget', accent);
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleTierFilter = (
    nextFilter: TierFilter,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    setTierFilter(nextFilter);
    setExpandedId(null);
  };

  return (
    <section
      ref={sectionRef}
      id="skills"
      className="skills-stage-plane studio-sec relative overflow-hidden"
    >
      <div className="studio-wrap relative z-10">
        {/* Consistent Bold Horizontal 01 SKILLS Header */}
        <div data-rv="wipe-left" style={{ '--rv-i': 0 } as React.CSSProperties}>
          <HeroChapterHeader
            english="SKILLS"
            kanji="技"
            number="01"
            meaning="Craft"
            className="mb-5 sm:mb-6"
          />
        </div>

        {/* Single-Line Headline Aligned with Section 03–Matched Sliding Pill Dock */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <h2
            data-rv="wipe-up"
            style={{ '--rv-i': 1 } as React.CSSProperties}
            className="font-display min-w-0 text-[clamp(1.4rem,2.25vw,2.65rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-[var(--ink)] lg:whitespace-nowrap"
          >
            AI, Data Science &amp;{' '}
            <em className="font-editorial-italic text-[var(--rose)]">
              Mathematical Toolkit
            </em>
          </h2>

          <div
            data-rv="slide-right"
            style={{ '--rv-i': 2 } as React.CSSProperties}
            className="filter-rail-fade w-full min-w-0 lg:w-auto lg:shrink-0"
          >
            <div
              ref={dockRef}
              className="additional-filter-dock shrink-0 self-start sm:flex-nowrap lg:self-auto"
              role="group"
              aria-label="Filter skill tiers"
            >
              <span
                aria-hidden="true"
                className="additional-sliding-pill"
                style={{
                  transform: `translate3d(${pillRect.x}px, ${pillRect.y}px, 0)`,
                  width: `${pillRect.w}px`,
                  height: `${pillRect.h}px`,
                  opacity: pillRect.ready ? 1 : 0,
                }}
              />
              {(
                [
                  { id: 'all', label: `All (${tierCounts.all})` },
                  { id: 'primary', label: `Primary (${tierCounts.primary})` },
                  { id: 'foundation', label: `Foundation (${tierCounts.foundation})` },
                  { id: 'supporting', label: `Supporting (${tierCounts.supporting})` },
                ] as { id: TierFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  aria-pressed={tierFilter === tab.id}
                  onClick={(e) => handleTierFilter(tab.id, e)}
                  className="additional-filter-btn"
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Unboxed Metadata Row Beneath the Aligned Heading & Tabs */}
        <p
          data-rv="fade"
          style={{ '--rv-i': 2 } as React.CSSProperties}
          className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15.5px] text-[var(--ink-muted)] sm:text-[16.5px]"
        >
          <span className="font-mono-num font-semibold text-[var(--ink)]">
            {totalSkillsCount} skills
          </span>
          <span aria-hidden="true">·</span>
          <span>{allCategories.length} domains</span>
          <span aria-hidden="true">·</span>
          <span>{skillTiers.length} tiers</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">Hover to peek, click to unfold</span>
        </p>

        {/* Full-Width Monumental Editorial Typographic Index Ledger */}
        <EditorialSkillsIndex
          categories={visibleCategories}
          expandedId={expandedId}
          onToggleExpand={handleToggleExpand}
          isInView={isInView}
          reducedMotion={reducedMotion}
        />
      </div>
    </section>
  );
};
