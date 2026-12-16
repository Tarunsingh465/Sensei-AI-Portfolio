import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PROJECT_VISUALS } from '../data/projectVisuals';
import type { ArchiveGroup, FeaturedProject } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroChapterHeader } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';

interface ProjectsSectionProps {
  featuredProjects: FeaturedProject[];
  archiveGroups: ArchiveGroup[];
  githubUrl: string;
  onSelectProject: (project: FeaturedProject) => void;
}

const GALLERY_META: Record<
  string,
  {
    accentClass: string;
    shortTitle: string;
    domainTag: string;
    punchValue: string;
    punchLine: string;
    waveHex: string;
  }
> = {
  'tyrion-2': {
    accentClass: 'proj-accent-tyrion',
    shortTitle: 'TYRION-2.0',
    domainTag: 'Hybrid RAG · Guardrails',
    punchValue: '11/11 Hits · 53/53 Tests',
    punchLine: 'Deterministic hybrid vector + BM25 retrieval across 255 indexed document records.',
    waveHex: '#FF8AD2',
  },
  'turbofan-rul': {
    accentClass: 'proj-accent-turbofan',
    shortTitle: 'Turbofan RUL',
    domainTag: 'NASA C-MAPSS · Conformal',
    punchValue: '11–13 RMSE · 0.89 Cov.',
    punchLine: 'Bi-GRU degradation modeling calibrated with split conformal prediction bounds.',
    waveHex: '#60A5FA',
  },
  'guardian-sentinel': {
    accentClass: 'proj-accent-guardian',
    shortTitle: 'Guardian-Sentinel',
    domainTag: 'Deep IDS · Zero-Day',
    punchValue: '78 Flows · 3-Model',
    punchLine: 'Triple-ensemble intrusion detection fused across CIC-IDS2017 telemetry streams.',
    waveHex: '#A78BFA',
  },
  'barracuda-delisting': {
    accentClass: 'proj-accent-barracuda',
    shortTitle: 'Barracuda Ops',
    domainTag: 'Playwright · SQLite Ops',
    punchValue: 'E2E IP Reputation Ops',
    punchLine: 'Automated Playwright delisting workflow backed by transactional SQLite state.',
    waveHex: '#38BDF8',
  },
  thoraxlens: {
    accentClass: 'proj-accent-thoraxlens',
    shortTitle: 'ThoraxLens XAI',
    domainTag: 'DenseNet-121 · Grad-CAM',
    punchValue: 'Multi-Label Grad-CAM',
    punchLine: 'Clinical thoracic pathology scoring paired with spatial localization heatmaps.',
    waveHex: '#34D399',
  },
};

function applyMagneticPull(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const relX = e.clientX - rect.left - rect.width / 2;
  const relY = e.clientY - rect.top - rect.height / 2;
  const pullX = Math.max(-6, Math.min(6, relX * 0.22));
  const pullY = Math.max(-4, Math.min(4, relY * 0.22));
  el.style.setProperty('--mx', `${pullX.toFixed(2)}px`);
  el.style.setProperty('--my', `${pullY.toFixed(2)}px`);
}

function resetMagneticPull(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  el.style.setProperty('--mx', '0px');
  el.style.setProperty('--my', '0px');
}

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

  // Active expanded panel index in the Horizontal Kinetic Photo Gallery
  const projectCount = featuredProjects.length;
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const safeActiveIdx = Math.min(Math.max(0, activeIndex), Math.max(0, projectCount - 1));

  const activatePanel = (idx: number, waveHex: string, fireWave: boolean, e?: React.MouseEvent<HTMLElement>) => {
    if (fireWave && e) {
      triggerNeuronWaveFromEvent(e, 'widget', waveHex);
    }
    setActiveIndex(idx);
  };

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
    e.stopPropagation();
    const vis = PROJECT_VISUALS[project.id];
    triggerNeuronWaveFromEvent(e, 'page', vis?.accentHex ?? '#FF8AD2');
    onSelectProject(project);
  };

  return (
    <>
      {/* 02. Featured Projects (01–05) — Horizontal Kinetic Expanding Photo Gallery */}
      <section
        id="projects"
        className="featured-gallery-plane studio-sec"
      >
        <div className="studio-wrap">
          <div className="min-w-0 flex-1">
            {/* Bold Horizontal 02 FEATURED PROJECTS Chapter Header */}
            <HeroChapterHeader
              english="FEATURED PROJECTS"
              kanji="作"
              number="02"
              meaning="Works"
              className="mb-5 sm:mb-6"
            />

            {/* Section Heading + Dynamic Magnetic GitHub Action */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2 className="t-h1 text-[var(--ink)]">
                AI, Machine Learning &amp; Data Science{' '}
                <em className="font-editorial-italic text-[var(--rose)]">
                  Projects
                </em>
              </h2>

              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onMouseMove={applyMagneticPull}
                onMouseLeave={resetMagneticPull}
                className="btn-magnetic-fill btn-magnetic-surface shrink-0 self-start sm:self-auto"
              >
                <span>All Repositories on GitHub</span>
                <span aria-hidden="true" className="magnetic-arrow">
                  ↗
                </span>
              </a>
            </div>

            {/* Desktop Horizontal Kinetic Expanding Gallery (All 5 Real Photographs Visible Simultaneously) */}
            <div
              role="region"
              aria-label="Featured AI and Data Science projects gallery"
              className="mt-7 hidden h-[476px] items-stretch gap-3.5 lg:flex"
            >
              {featuredProjects.map((proj, idx) => {
                const isSelected = idx === safeActiveIdx;
                const vis = PROJECT_VISUALS[proj.id];
                const meta = GALLERY_META[proj.id] ?? {
                  accentClass: 'proj-accent-tyrion',
                  shortTitle: proj.title,
                  domainTag: proj.category,
                  punchValue: proj.status,
                  punchLine: proj.summary.slice(0, 120),
                  waveHex: '#FF8AD2',
                };

                return (
                  <article
                    key={proj.id}
                    data-active={isSelected ? 'true' : 'false'}
                    tabIndex={0}
                    aria-expanded={isSelected}
                    onMouseEnter={() => activatePanel(idx, meta.waveHex, false)}
                    onFocus={() => activatePanel(idx, meta.waveHex, false)}
                    onClick={(e) => {
                      if (!isSelected) {
                        activatePanel(idx, meta.waveHex, true, e);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        const next = (idx + 1) % projectCount;
                        const nextId = featuredProjects[next]?.id;
                        activatePanel(next, GALLERY_META[nextId]?.waveHex ?? '#FF8AD2', false);
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        const prev = (idx - 1 + projectCount) % projectCount;
                        const prevId = featuredProjects[prev]?.id;
                        activatePanel(prev, GALLERY_META[prevId]?.waveHex ?? '#FF8AD2', false);
                      } else if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (!isSelected) {
                          activatePanel(idx, meta.waveHex, false);
                        } else {
                          onSelectProject(proj);
                        }
                      }
                    }}
                    className={`gallery-accordion-panel ${meta.accentClass} flex flex-col justify-between focus-visible:ring-2 focus-visible:ring-[var(--rose)] focus-visible:outline-none`}
                  >
                    {/* Realistic Leica Hardware / Lab Photograph */}
                    {vis && (
                      <img
                        src={vis.src}
                        alt={vis.alt}
                        referrerPolicy="no-referrer"
                        className="gallery-panel-photo"
                      />
                    )}

                    {/* Multi-Stop Editorial Dark Vignette Scrim (Guaranteed WCAG Contrast in Light & Dark Modes) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: isSelected
                          ? 'linear-gradient(180deg, rgba(6,9,19,0.34) 0%, rgba(6,9,19,0.52) 38%, rgba(5,8,16,0.92) 70%, rgba(5,8,16,0.98) 100%)'
                          : 'linear-gradient(180deg, rgba(5,8,16,0.78) 0%, rgba(5,8,16,0.52) 48%, rgba(5,8,16,0.94) 100%)',
                      }}
                    />

                    {/* Top Index Chrome */}
                    <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
                      <span
                        className="font-mono-num text-xs font-extrabold tracking-[0.18em] uppercase"
                        style={{ color: 'var(--gal-accent)' }}
                      >
                        {proj.number}
                      </span>

                      <span
                        aria-hidden="true"
                        className={`h-1.5 rounded-full transition-all duration-500 ${
                          isSelected ? 'w-9 opacity-100' : 'w-2.5 opacity-75'
                        }`}
                        style={{ backgroundColor: 'var(--gal-accent)' }}
                      />
                    </div>

                    {/* Compressed Spine Title (Readable Sideways Label on Non-Active Frames) */}
                    <div className="gallery-collapsed-spine pointer-events-none absolute inset-x-0 bottom-5 z-10 flex flex-col items-center justify-end gap-3 px-2">
                      <h3 className="gallery-vertical-title font-display text-[1.15rem] font-semibold tracking-[-0.01em] whitespace-nowrap text-[#F8FAFC] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                        {meta.shortTitle}
                      </h3>
                      <span
                        className="font-mono-num max-w-full truncate text-[10px] font-bold tracking-[0.12em] uppercase"
                        style={{ color: 'var(--gal-accent)' }}
                      >
                        {proj.category.split(' ')[0]}
                      </span>
                    </div>

                    {/* Expanded Editorial Showcase Overlay */}
                    <div className="gallery-expanded-content relative z-10 mt-auto p-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/15 pb-3">
                        <span
                          className="font-mono-num text-xs font-extrabold tracking-[0.15em] uppercase"
                          style={{ color: 'var(--gal-accent)' }}
                        >
                          {proj.number} · {proj.category}
                        </span>
                        <span
                          className="font-mono-num text-xs font-extrabold tracking-[0.06em]"
                          style={{ color: 'var(--gal-accent)' }}
                        >
                          {meta.punchValue}
                        </span>
                      </div>

                      <h3 className="font-display mt-3 text-[1.58rem] leading-[1.18] font-semibold tracking-[-0.02em] text-[#FFFFFF]">
                        {proj.title}
                      </h3>

                      <p className="mt-2 max-w-[54ch] text-[14.5px] leading-relaxed text-[#E2E8F0]">
                        {meta.punchLine}
                      </p>

                      {/* 4 Crisp Unboxed Stack Keywords */}
                      <div className="font-mono-num mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#CBD5E1]">
                        {proj.stack.slice(0, 4).map((tech, tIdx) => (
                          <React.Fragment key={tech}>
                            {tIdx > 0 && (
                              <span aria-hidden="true" className="text-white/40">
                                ·
                              </span>
                            )}
                            <span className="text-[#F8FAFC]">{tech}</span>
                          </React.Fragment>
                        ))}
                      </div>

                      {/* Dynamic Magnetic Sliding-Fill Action Buttons */}
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onMouseMove={applyMagneticPull}
                          onMouseLeave={resetMagneticPull}
                          onClick={(e) => handleOpenProject(proj, e)}
                          className="btn-magnetic-fill btn-magnetic-gallery-primary"
                        >
                          <span>Open Case Study</span>
                          <span aria-hidden="true" className="magnetic-arrow">
                            →
                          </span>
                        </button>

                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          onMouseMove={applyMagneticPull}
                          onMouseLeave={resetMagneticPull}
                          className="btn-magnetic-fill btn-magnetic-gallery-ghost"
                        >
                          <span>GitHub</span>
                          <span aria-hidden="true" className="magnetic-arrow">
                            ↗
                          </span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Mobile & Tablet Clean Expandable Photo Gallery (< lg screens) */}
            <div className="mt-7 flex flex-col gap-3 lg:hidden">
              {featuredProjects.map((proj, idx) => {
                const isSelected = idx === safeActiveIdx;
                const vis = PROJECT_VISUALS[proj.id];
                const meta = GALLERY_META[proj.id] ?? {
                  accentClass: 'proj-accent-tyrion',
                  shortTitle: proj.title,
                  domainTag: proj.category,
                  punchValue: proj.status,
                  punchLine: proj.summary.slice(0, 120),
                  waveHex: '#FF8AD2',
                };

                return (
                  <article
                    key={proj.id}
                    data-active={isSelected ? 'true' : 'false'}
                    className={`gallery-mobile-card ${meta.accentClass}`}
                  >
                    <button
                      type="button"
                      aria-expanded={isSelected}
                      onClick={(e) => activatePanel(idx, meta.waveHex, true, e)}
                      className="relative flex min-h-[76px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                    >
                      {vis && (
                        <img
                          src={vis.src}
                          alt={vis.alt}
                          referrerPolicy="no-referrer"
                          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-35 blur-[2.5px]"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060913]/92 via-[#060913]/82 to-[#060913]/72"
                      />

                      <div className="relative z-10 min-w-0">
                        <p
                          className="font-mono-num text-[11px] font-bold tracking-[0.14em] uppercase"
                          style={{ color: 'var(--gal-accent)' }}
                        >
                          {proj.number} · {meta.domainTag}
                        </p>
                        <h3 className="font-display mt-0.5 truncate text-lg font-semibold text-[#FFFFFF]">
                          {meta.shortTitle}
                        </h3>
                      </div>

                      <div className="relative z-10 flex shrink-0 items-center gap-2.5">
                        <span
                          className="font-mono-num hidden text-xs font-extrabold sm:inline"
                          style={{ color: 'var(--gal-accent)' }}
                        >
                          {meta.punchValue}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`font-mono-num inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-xs font-extrabold text-[#FFFFFF] transition-transform duration-300 ${
                            isSelected ? 'rotate-90 bg-white/15' : ''
                          }`}
                        >
                          →
                        </span>
                      </div>
                    </button>

                    {isSelected && (
                      <div className="relative border-t border-white/15">
                        {vis && (
                          <div className="relative h-52 w-full overflow-hidden sm:h-64">
                            <img
                              src={vis.src}
                              alt={vis.alt}
                              referrerPolicy="no-referrer"
                              className="h-full w-full scale-105 object-cover object-center blur-[1.5px] brightness-[0.82]"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050811] via-transparent to-transparent"
                            />
                          </div>
                        )}

                        <div className="bg-[#050811] px-4 pt-2 pb-5 sm:px-5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span
                              className="font-mono-num text-xs font-extrabold tracking-[0.14em] uppercase"
                              style={{ color: 'var(--gal-accent)' }}
                            >
                              {proj.category}
                            </span>
                            <span
                              className="font-mono-num text-xs font-extrabold"
                              style={{ color: 'var(--gal-accent)' }}
                            >
                              {meta.punchValue}
                            </span>
                          </div>

                          <h4 className="font-display mt-1.5 text-xl font-semibold text-[#FFFFFF]">
                            {proj.title}
                          </h4>
                          <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">
                            {meta.punchLine}
                          </p>

                          <div className="font-mono-num mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#CBD5E1]">
                            {proj.stack.slice(0, 4).map((tech, tIdx) => (
                              <React.Fragment key={tech}>
                                {tIdx > 0 && <span aria-hidden="true">·</span>}
                                <span className="text-[#F8FAFC]">{tech}</span>
                              </React.Fragment>
                            ))}
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={(e) => handleOpenProject(proj, e)}
                              className="btn-magnetic-fill btn-magnetic-gallery-primary"
                            >
                              <span>Open Case Study</span>
                              <span aria-hidden="true" className="magnetic-arrow">
                                →
                              </span>
                            </button>
                            <a
                              href={proj.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-magnetic-fill btn-magnetic-gallery-ghost"
                            >
                              <span>GitHub</span>
                              <span aria-hidden="true" className="magnetic-arrow">
                                ↗
                              </span>
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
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
          <div className="min-w-0 flex-1">
            {/* Bold Horizontal 03 ARCHIVE Chapter Header */}
            <HeroChapterHeader
              english="ARCHIVE"
              kanji="録"
              number="03"
              meaning="Record"
              className="mb-5 sm:mb-6"
            />

            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <h2 className="t-h1 text-[var(--ink)]">
                12 Additional ML, NLP, Data &amp;{' '}
                <em className="font-editorial-italic text-[var(--rose)]">
                  Backend Builds
                </em>
              </h2>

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
      </section>
    </>
  );
};
