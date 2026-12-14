import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PROJECT_VISUALS } from '../data/projectVisuals';
import type { ArchiveGroup, FeaturedProject } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { InlineChapterStamp, VerticalChapterRail } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';

interface ProjectsSectionProps {
  featuredProjects: FeaturedProject[];
  archiveGroups: ArchiveGroup[];
  githubUrl: string;
  onSelectProject: (project: FeaturedProject) => void;
}

const ACCENT_TOKENS: Record<string, { border: string; glow: string; badgeBg: string; text: string }> = {
  '#FF9AD5': {
    border: 'var(--rose)',
    glow: 'rgba(184, 37, 122, 0.14)',
    badgeBg: 'var(--accent-soft)',
    text: 'var(--rose)',
  },
  '#60A5FA': {
    border: 'var(--blue)',
    glow: 'rgba(59, 130, 246, 0.14)',
    badgeBg: 'var(--blue-soft)',
    text: 'var(--blue)',
  },
  '#34D399': {
    border: 'var(--teal)',
    glow: 'rgba(15, 118, 110, 0.14)',
    badgeBg: 'var(--teal-soft)',
    text: 'var(--teal)',
  },
  '#A78BFA': {
    border: 'var(--violet)',
    glow: 'rgba(109, 40, 217, 0.14)',
    badgeBg: 'var(--violet-soft)',
    text: 'var(--violet)',
  },
};

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  featuredProjects,
  archiveGroups,
  githubUrl,
  onSelectProject,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<'all' | ArchiveGroup['id']>('all');
  const [query, setQuery] = useState('');
  const [expandedArchive, setExpandedArchive] = useState<string[]>([]);

  // Trigger lively cascading spring entrance whenever Archive enters viewport
  const archiveListRef = useRef<HTMLDivElement | null>(null);
  const [archiveEntered, setArchiveEntered] = useState(false);

  useEffect(() => {
    const el = archiveListRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setArchiveEntered(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setArchiveEntered(true);
            obs.disconnect();
          }
        }
      },
      { threshold: 0.06 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Scroll-driven overlapping deck state: continuous progress in [0, count - 1]
  const deckTrackRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  const projectCount = featuredProjects.length;
  const activeIndex = Math.min(
    Math.max(0, Math.round(scrollProgress)),
    Math.max(0, projectCount - 1)
  );

  // Sync sticky deck progress continuously on scroll via requestAnimationFrame
  useEffect(() => {
    if (projectCount <= 1) return;
    let rafId = 0;

    const measure = () => {
      rafId = 0;
      const track = deckTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const stickyOffset = 76;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight + stickyOffset);
      const passed = Math.min(scrollable, Math.max(0, -(rect.top - stickyOffset)));
      const next = (passed / scrollable) * (projectCount - 1);
      setScrollProgress((prev) => (Math.abs(prev - next) > 0.0015 ? next : prev));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [projectCount]);

  // Smoothly scroll the deck runway to a specific project index (for Prev / Next / 01–05 buttons)
  const scrollToProjectIndex = useCallback(
    (targetIdx: number) => {
      const track = deckTrackRef.current;
      if (!track || projectCount <= 1) return;
      const clamped = Math.min(projectCount - 1, Math.max(0, targetIdx));
      const stickyOffset = 76;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight + stickyOffset);
      const trackTopDoc = track.getBoundingClientRect().top + window.scrollY - stickyOffset;
      const targetY = trackTopDoc + (clamped / (projectCount - 1)) * scrollable;
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
    },
    [projectCount]
  );

  const totalArchiveCount = useMemo(
    () => archiveGroups.reduce((sum, g) => sum + g.projects.length, 0),
    [archiveGroups]
  );

  const visibleArchiveProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return archiveGroups
      .filter((g) => selectedGroup === 'all' || g.id === selectedGroup)
      .flatMap((g) =>
        g.projects
          .filter((p) => {
            if (!q) return true;
            return (
              p.title.toLowerCase().includes(q) ||
              p.summary.toLowerCase().includes(q) ||
              p.stack.some((s) => s.toLowerCase().includes(q))
            );
          })
          .map((p) => ({ ...p, groupLabel: g.label }))
      );
  }, [archiveGroups, selectedGroup, query]);

  const toggleArchiveItem = (
    num: string,
    e?: React.MouseEvent<HTMLElement>
  ) => {
    if (e) {
      triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    }
    setExpandedArchive((prev) =>
      prev.includes(num) ? prev.filter((x) => x !== num) : [...prev, num]
    );
  };

  const handleOpenProject = (
    project: FeaturedProject,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const vis = PROJECT_VISUALS[project.id];
    triggerNeuronWaveFromEvent(e, 'page', vis?.accentHex ?? '#FF8AD2');
    onSelectProject(project);
  };

  return (
    <>
      {/* 02. Featured Systems (01–05) — Scroll-Driven Sticky Overlapping Stacked Deck */}
      <section
        id="projects"
        className="border-b shoji-rule bg-[var(--canvas)] pt-[var(--sec-pad)] pb-12"
      >
        <div className="studio-wrap">
          <div className="flex items-stretch gap-6 xl:gap-10">
            <VerticalChapterRail
              english="SYSTEMS"
              kanji="作"
              number="02"
              meaning="Works"
            />

            <div className="min-w-0 flex-1">
              {/* Section Heading + Lacquer Capsule GitHub Action */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <InlineChapterStamp
                    english="SYSTEMS"
                    kanji="作"
                    number="02"
                    meaning="Works"
                  />
                  <h2 className="t-h2 mt-2 text-[var(--ink)]">
                    AI, Machine Learning &amp;{' '}
                    <em className="font-editorial-italic text-[var(--rose)]">
                      Engineering Highlights
                    </em>
                  </h2>
                </div>

                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-frosted shape-capsule self-start sm:self-auto"
                >
                  All Repositories on GitHub ↗
                </a>
              </div>

              {/* Tight Sticky Scroll Runway — Zero Dead Gap Above the Deck Bar */}
              <div
                ref={deckTrackRef}
                className="relative mt-4"
                style={{
                  height:
                    projectCount > 1
                      ? `${Math.max(255, projectCount * 64)}vh`
                      : 'auto',
                }}
              >
                {/* Top-Aligned Pinned Viewport Stage (Eliminates Vertical Centering Gap) */}
                <div
                  className="sticky flex flex-col justify-start pt-1"
                  style={{
                    top: 'calc(var(--header-h) + 10px)',
                  }}
                >
                  {/* Glossy Lacquer Capsule Deck Control Bar */}
                  <div className="frosted-bar mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-full px-3.5 py-2 sm:px-5 sm:py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-num mr-1 text-[11px] font-bold tracking-[0.14em] text-[var(--ink-muted)] uppercase">
                        Deck
                      </span>
                      {featuredProjects.map((proj, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            aria-pressed={isActive}
                            onClick={(e) => {
                              triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                              scrollToProjectIndex(idx);
                            }}
                            className="filter-tab-btn shape-capsule min-h-[32px] px-3 py-1 font-mono-num text-xs"
                          >
                            {proj.number}
                          </button>
                        );
                      })}
                      <span className="ml-2 hidden text-xs font-medium text-[var(--ink-muted)] md:inline">
                        Scroll to glide through all 5 builds
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-extrabold text-[var(--rose)]">
                        0{activeIndex + 1} / 0{projectCount}
                      </span>
                      <button
                        type="button"
                        disabled={activeIndex <= 0}
                        onClick={(e) => {
                          triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
                          scrollToProjectIndex(activeIndex - 1);
                        }}
                        aria-label="Previous featured project"
                        className="btn-frosted shape-capsule min-h-[34px] px-3.5 py-1 text-xs"
                      >
                        ← Prev
                      </button>
                      <button
                        type="button"
                        disabled={activeIndex >= projectCount - 1}
                        onClick={(e) => {
                          triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                          scrollToProjectIndex(activeIndex + 1);
                        }}
                        aria-label="Next featured project"
                        className="btn-frosted-accent shape-capsule btn-shimmer-sweep min-h-[34px] px-3.5 py-1 text-xs"
                      >
                        Next →
                      </button>
                    </div>
                  </div>

                  {/* Overlapping Layered Card Stack Container */}
                  <div className="relative mx-auto w-full pt-5 sm:pt-7">
                    {/* Balanced Viewport-Safe Card Stage Height */}
                    <div className="relative h-[535px] sm:h-[505px] lg:h-[445px] xl:h-[460px]">
                      {featuredProjects.map((project, idx) => {
                        const vis = PROJECT_VISUALS[project.id];
                        const accent =
                          ACCENT_TOKENS[vis?.accentHex ?? '#FF9AD5'] ??
                          ACCENT_TOKENS['#FF9AD5'];

                        const delta = idx - scrollProgress;
                        const isUpcoming = delta > 0;
                        const buriedDepth = Math.max(0, -delta);

                        let translateY = '0%';
                        let scale = 1;
                        let opacity = 1;
                        let pointerEvents: 'auto' | 'none' = 'auto';

                        if (isUpcoming) {
                          const clamped = Math.min(1.15, delta);
                          const eased = Math.pow(Math.min(1, clamped), 1.15);
                          translateY = `${(eased * 108).toFixed(2)}%`;
                          scale = 1 - Math.min(0.03, eased * 0.03);
                          opacity =
                            delta > 1.05
                              ? 0
                              : Math.max(0, 1 - Math.max(0, delta - 0.85) * 4);
                          pointerEvents = delta < 0.35 ? 'auto' : 'none';
                        } else {
                          const cappedDepth = Math.min(3.5, buriedDepth);
                          translateY = `${(-cappedDepth * 13).toFixed(1)}px`;
                          scale = Math.max(0.86, 1 - cappedDepth * 0.036);
                          opacity = Math.max(0.32, 1 - cappedDepth * 0.22);
                          pointerEvents = buriedDepth < 0.45 ? 'auto' : 'none';
                        }

                        const isFlagship = idx === 0;

                        return (
                          <div
                            key={project.id}
                            style={{
                              zIndex: 10 + idx,
                              transform: `translate3d(0, ${translateY}, 0) scale(${scale.toFixed(4)})`,
                              opacity: Number(opacity.toFixed(3)),
                              pointerEvents,
                              transformOrigin: 'top center',
                              willChange: 'transform, opacity',
                            }}
                            className="absolute inset-0 transition-shadow duration-300"
                          >
                            <CursorGlow
                              radius={480}
                              glowColor={accent.glow}
                              className="flex h-full flex-col overflow-hidden rounded-2xl border-[1.5px] bg-[var(--surface)] shadow-[0_22px_50px_-14px_rgba(15,23,42,0.22)] dark:bg-[var(--surface-elevated)] dark:shadow-[0_26px_60px_-12px_rgba(2,6,23,0.78)]"
                              style={{ borderColor: accent.border }}
                            >
                              {/* Top Vibrant Accent Ribbon (Peeks Cleanly When Stacked Behind Next Card) */}
                              <div
                                className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2 sm:px-6"
                                style={{
                                  borderColor: 'var(--shoji-hairline)',
                                  backgroundColor: accent.badgeBg,
                                }}
                              >
                                <div className="flex items-center gap-2.5">
                                  <span
                                    aria-hidden="true"
                                    className="h-2.5 w-2.5 rotate-45"
                                    style={{ backgroundColor: accent.text }}
                                  />
                                  <span
                                    className="font-mono-num text-[11px] font-extrabold tracking-[0.15em] uppercase sm:text-xs"
                                    style={{ color: accent.text }}
                                  >
                                    {project.number} ·{' '}
                                    {isFlagship ? 'Flagship System' : project.category}
                                  </span>
                                </div>
                                <span className="font-mono-num truncate text-[11px] font-bold text-[var(--ink)] opacity-90">
                                  {project.title}
                                </span>
                              </div>

                              {/* Responsive Plate Body (Strictly Bounded Inside Card Height — Zero Image Caption Clipping) */}
                              <div className="relative z-10 grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
                                {/* Visual Illustration Plate with High-Contrast Unclipped Caption Overlay */}
                                <div
                                  className="relative h-[185px] min-h-0 overflow-hidden border-b shoji-rule sm:h-[200px] lg:col-span-5 lg:h-full lg:border-r lg:border-b-0"
                                  style={{ backgroundColor: vis?.tintBg ?? '#121B2E' }}
                                >
                                  {vis && (
                                    <img
                                      src={vis.src}
                                      alt={vis.alt}
                                      referrerPolicy="no-referrer"
                                      loading={idx === 0 ? 'eager' : 'lazy'}
                                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.04]"
                                    />
                                  )}
                                  {/* Strong Bottom Scrim + Safe Padding so Image Text Is Always Sharp & Unclipped */}
                                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050914]/95 via-[#050914]/65 to-transparent" />
                                  <div className="absolute right-3.5 bottom-3.5 left-3.5 z-10 flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-mono-num rounded-full border border-white/25 bg-[#070C18]/92 px-3 py-1 text-[11px] font-extrabold tracking-[0.14em] text-[#FFFFFF] uppercase shadow-md backdrop-blur-md">
                                      FIG. {project.number}
                                    </span>
                                    {vis?.shortMetric && (
                                      <span className="font-mono-num max-w-[70%] truncate rounded-full border border-[#FF8AD2]/45 bg-[#070C18]/92 px-3 py-1 text-[11px] font-bold text-[#FFD6EE] shadow-md backdrop-blur-md">
                                        {vis.shortMetric}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Crisp Readable Engineering Narrative & Capsule CTAs */}
                                <div className="flex min-h-0 flex-col justify-between p-4 sm:p-5 lg:col-span-7 lg:p-6">
                                  <div className="min-h-0 overflow-y-auto pr-1">
                                    <h3 className="font-display text-xl leading-snug font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-2xl lg:text-[1.75rem]">
                                      {project.title}
                                    </h3>

                                    {isFlagship && (
                                      <p className="mt-1 text-sm font-semibold text-[var(--rose)]">
                                        Industrial Knowledge RAG &amp; Decision Support System
                                      </p>
                                    )}

                                    <p className="t-small mt-2 text-[var(--ink-muted)] sm:mt-2.5">
                                      {project.summary}
                                    </p>

                                    {/* High-Contrast Proof Metric Strip */}
                                    {isFlagship ? (
                                      <div className="mt-3.5 grid grid-cols-2 gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-3 dark:bg-[var(--canvas)]/75">
                                        <div>
                                          <p className="font-mono-num text-base font-extrabold text-[var(--ink)] sm:text-lg">
                                            11/11 · 4/4
                                          </p>
                                          <p className="text-xs font-medium text-[var(--ink-muted)]">
                                            Retrieval &amp; abstention
                                          </p>
                                        </div>
                                        <div className="border-l shoji-rule pl-3">
                                          <p className="font-mono-num text-base font-extrabold text-[var(--rose)] sm:text-lg">
                                            53/53
                                          </p>
                                          <p className="text-xs font-medium text-[var(--ink-muted)]">
                                            Automated tests passed
                                          </p>
                                        </div>
                                      </div>
                                    ) : (
                                      vis?.shortMetric && (
                                        <div
                                          className="mt-3.5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5"
                                          style={{
                                            borderColor: accent.border,
                                            backgroundColor: accent.badgeBg,
                                          }}
                                        >
                                          <span
                                            className="font-mono-num text-xs font-extrabold sm:text-sm"
                                            style={{ color: accent.text }}
                                          >
                                            {vis.shortMetric}
                                          </span>
                                        </div>
                                      )
                                    )}

                                    <p className="font-mono-num mt-3 text-xs font-medium text-[var(--ink-muted)]">
                                      {project.stack.slice(0, 6).join(' · ')}
                                    </p>
                                  </div>

                                  <div className="mt-3.5 flex shrink-0 flex-wrap items-center gap-2.5 border-t shoji-rule pt-3.5">
                                    <button
                                      type="button"
                                      onClick={(e) => handleOpenProject(project, e)}
                                      className="btn-primary btn-sm shape-capsule btn-shimmer-sweep"
                                    >
                                      {isFlagship ? 'Open Case Study →' : 'View Case Study →'}
                                    </button>
                                    <a
                                      href={project.githubUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn-frosted shape-capsule min-h-[38px] px-4"
                                    >
                                      GitHub ↗
                                    </a>
                                  </div>
                                </div>
                              </div>
                            </CursorGlow>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03. Project Archive (06–17) — Whole-Row Interactive Ledger with Origami Buttons & Spring Cascade */}
      <section
        id="project-archive"
        className="studio-sec border-b shoji-rule bg-[var(--surface)]"
      >
        <div className="studio-wrap">
          <div className="flex items-stretch gap-6 xl:gap-10">
            <VerticalChapterRail
              english="ARCHIVE"
              kanji="録"
              number="03"
              meaning="Record"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                <div>
                  <InlineChapterStamp
                    english="ARCHIVE"
                    kanji="録"
                    number="03"
                    meaning="Record"
                  />
                  <h2 className="t-h2 mt-2.5 text-[var(--ink)]">
                    12 Additional ML, NLP, Data &amp;{' '}
                    <em className="font-editorial-italic text-[var(--rose)]">
                      Backend Builds
                    </em>
                  </h2>
                  <p className="t-micro mt-1.5 text-[var(--ink-muted)]">
                    Click anywhere on any project row to expand its architecture highlights and full stack.
                  </p>
                </div>

                {/* High-Contrast Frosted Search Input */}
                <div className="w-full sm:w-80">
                  <label htmlFor="archive-search" className="sr-only">
                    Search archive projects
                  </label>
                  <input
                    id="archive-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter by BERT, FastAPI, Power BI..."
                    className="h-11 w-full rounded-xl border-[1.5px] border-[var(--btn-glass-border)] bg-[var(--surface-elevated)] px-4 font-ui text-sm font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--rose)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Crisp Origami Asymmetric Category Filter Bar */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div
                  className="filter-tab-bar"
                  role="group"
                  aria-label="Filter archive projects"
                >
                  <button
                    type="button"
                    aria-pressed={selectedGroup === 'all'}
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                      setSelectedGroup('all');
                    }}
                    className="filter-tab-btn shape-origami"
                  >
                    All ({totalArchiveCount})
                  </button>
                  {archiveGroups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={selectedGroup === g.id}
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                        setSelectedGroup(g.id);
                      }}
                      className="filter-tab-btn shape-origami"
                    >
                      {g.label
                        .replace(' Projects', '')
                        .replace(' & Exploratory Data Analysis', '')}{' '}
                      ({g.projects.length})
                    </button>
                  ))}
                </div>

                {(query || selectedGroup !== 'all') && (
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget');
                      setQuery('');
                      setSelectedGroup('all');
                    }}
                    className="btn-gold-glow shape-origami min-h-[36px] text-xs"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              {visibleArchiveProjects.length === 0 ? (
                <div className="mt-8 rounded-2xl border shoji-rule bg-[var(--surface-elevated)] py-12 text-center">
                  <p className="t-lead text-[var(--ink)]">
                    No archive projects match that search.
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget');
                      setQuery('');
                      setSelectedGroup('all');
                    }}
                    className="btn-frosted-accent shape-origami mt-4"
                  >
                    Show all 12 projects
                  </button>
                </div>
              ) : (
                <div ref={archiveListRef} className="mt-6">
                  {/* Ledger Column Headers (Desktop) */}
                  <div className="hidden grid-cols-12 gap-4 border-t border-b shoji-rule py-3 font-mono-num text-[11px] font-bold tracking-[0.16em] text-[var(--ink-muted)] uppercase lg:grid">
                    <span className="col-span-1">No.</span>
                    <span className="col-span-5">Project &amp; Scope</span>
                    <span className="col-span-3">Core Stack</span>
                    <span className="col-span-3 text-right">Actions</span>
                  </div>

                  {/* Whole-Row Clickable Typographic Index Rows with Lively Spring Cascade Entry */}
                  <div
                    key={`${selectedGroup}-${archiveEntered ? 'in' : 'wait'}`}
                    className="divide-y shoji-rule border-b shoji-rule"
                  >
                    {visibleArchiveProjects.map((proj, rowIdx) => {
                      const isOpen = expandedArchive.includes(proj.number);
                      return (
                        <CursorGlow
                          key={proj.number}
                          radius={360}
                          role="button"
                          tabIndex={0}
                          aria-expanded={isOpen}
                          onClick={(e) => toggleArchiveItem(proj.number, e)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleArchiveItem(proj.number);
                            }
                          }}
                          style={{ '--row-index': rowIdx } as React.CSSProperties}
                          className={`group cursor-pointer transition-all duration-250 ${
                            archiveEntered ? 'archive-cascade-row' : ''
                          } ${
                            isOpen
                              ? 'bg-[var(--surface-elevated)]'
                              : 'hover:bg-[var(--surface-elevated)]/70'
                          }`}
                        >
                          <div className="relative z-10 px-2.5 py-4 sm:px-4 sm:py-5">
                            <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-12 lg:gap-4">
                              <div className="flex items-center justify-between lg:col-span-1">
                                <span className="font-mono-num inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--rose)]/40 bg-[var(--accent-soft)] text-xs font-extrabold text-[var(--rose)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                                  {proj.number}
                                </span>
                                <span className="font-mono-num text-[11px] text-[var(--ink-muted)] lg:hidden">
                                  {proj.stack.slice(0, 2).join(' · ')}
                                </span>
                              </div>

                              <div className="lg:col-span-5">
                                <h3 className="font-display text-[1.12rem] font-semibold tracking-[-0.015em] text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                                  {proj.title}
                                </h3>
                                <p className="t-micro mt-1 text-[var(--ink-muted)]">
                                  {proj.summary}
                                </p>
                              </div>

                              <div className="hidden lg:col-span-3 lg:block">
                                <p className="font-mono-num text-xs leading-relaxed text-[var(--ink-muted)]">
                                  {proj.stack.slice(0, 4).join(' · ')}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center justify-start gap-2 pt-1 lg:col-span-3 lg:justify-end lg:pt-0">
                                {proj.githubUrl && (
                                  <a
                                    href={proj.githubUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="btn-frosted shape-origami min-h-[34px] px-3 py-1 text-xs"
                                  >
                                    GitHub ↗
                                  </a>
                                )}
                                <span
                                  aria-hidden="true"
                                  className="btn-frosted-accent shape-origami min-h-[34px] px-3 py-1 text-xs"
                                >
                                  {isOpen ? 'Close −' : 'Details +'}
                                </span>
                              </div>
                            </div>

                            {isOpen && (
                              <div className="pixel-reveal mt-4 border-t shoji-rule pt-4 lg:ml-[8.333%]">
                                <ul className="grid grid-cols-1 gap-2.5 text-[15px] text-[var(--ink)] md:grid-cols-2 md:gap-x-8">
                                  {proj.bullets.map((pt, idx) => (
                                    <li key={idx} className="flex gap-2.5 leading-relaxed">
                                      <span
                                        aria-hidden="true"
                                        className="font-mono-num pt-1 text-xs font-bold text-[var(--rose)]"
                                      >
                                        0{idx + 1}
                                      </span>
                                      <span>{pt}</span>
                                    </li>
                                  ))}
                                </ul>
                                <p className="font-mono-num mt-3.5 text-xs text-[var(--ink-muted)]">
                                  Full stack: {proj.stack.join(' · ')}
                                </p>
                              </div>
                            )}
                          </div>
                        </CursorGlow>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
