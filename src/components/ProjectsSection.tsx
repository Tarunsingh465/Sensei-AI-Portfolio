import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PROJECT_VISUALS } from '../data/projectVisuals';
import type { ArchiveGroup, FeaturedProject } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import {
  AdditionalProjectsConstellation,
  type AdditionalProjectItem,
} from './AdditionalProjectsConstellation';
import { HeroChapterHeader } from './ChapterMarker';
import {
  FeaturedProjectsConveyor,
  type GalleryCardMeta,
} from './FeaturedProjectsConveyor';
import { ScrollReveal } from './ScrollReveal';

interface ProjectsSectionProps {
  featuredProjects: FeaturedProject[];
  archiveGroups: ArchiveGroup[];
  githubUrl: string;
  motionOn?: boolean;
  onSelectProject: (project: FeaturedProject) => void;
}

const GALLERY_META: Record<string, GalleryCardMeta> = {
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
  if (
    typeof document !== 'undefined' &&
    !document.documentElement.classList.contains('motion-on')
  ) {
    return;
  }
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
  motionOn = true,
  onSelectProject,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<'all' | ArchiveGroup['id']>('all');
  const [query, setQuery] = useState('');

  // Animated sliding pill measurement across the enlarged 15px frosted filter dock
  const dockRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillRect, setPillRect] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    ready: boolean;
  }>({ x: 0, y: 0, w: 0, h: 0, ready: false });

  useEffect(() => {
    let active = true;
    let pillRaf = 0;
    const syncPill = () => {
      if (!active) return;
      const btn = tabRefs.current[selectedGroup];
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
  }, [selectedGroup, archiveGroups]);

  // Active slide index synced with the mobile horizontal snap carousel
  const projectCount = featuredProjects.length;
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const safeActiveIdx = Math.min(Math.max(0, activeIndex), Math.max(0, projectCount - 1));
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const scrollToMobileSlide = (idx: number, waveHex?: string, e?: React.MouseEvent<HTMLElement>) => {
    const clamped = Math.min(Math.max(0, idx), Math.max(0, projectCount - 1));
    if (waveHex && e) {
      triggerNeuronWaveFromEvent(e, 'widget', waveHex);
    }
    setActiveIndex(clamped);
    const track = carouselRef.current;
    if (!track) return;
    const card = track.children[clamped] as HTMLElement | undefined;
    if (card) {
      track.scrollTo({
        left: card.offsetLeft - track.offsetLeft,
        behavior: motionOn ? 'smooth' : 'auto',
      });
    }
  };

  const handleMobileCarouselScroll = () => {
    const track = carouselRef.current;
    if (!track || track.children.length === 0) return;
    const center = track.scrollLeft + track.clientWidth * 0.5;
    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < track.children.length; i++) {
      const child = track.children[i] as HTMLElement;
      const childCenter = child.offsetLeft + child.offsetWidth * 0.5;
      const dist = Math.abs(childCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        closest = i;
      }
    }
    if (closest !== activeIndex) {
      setActiveIndex(closest);
    }
  };

  const totalArchiveCount = useMemo(
    () => archiveGroups.reduce((sum, g) => sum + g.projects.length, 0),
    [archiveGroups]
  );

  const visibleArchiveProjects: AdditionalProjectItem[] = useMemo(() => {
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
          .map((p) => ({ ...p, groupLabel: g.label, groupId: g.id }))
      )
      .sort((a, b) => Number(a.number) - Number(b.number));
  }, [archiveGroups, selectedGroup, query]);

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
      <ScrollReveal motionOn={motionOn} variant="elevation-lift">
      <section
        ref={sectionRef}
        id="projects"
        className="featured-gallery-plane studio-sec"
      >
        <div className="studio-wrap">
          <div className="min-w-0 flex-1">
            {/* Bold Horizontal 02 FEATURED PROJECTS Chapter Header */}
            <div data-rv="wipe-left" style={{ '--rv-i': 0 } as React.CSSProperties}>
              <HeroChapterHeader
                english="FEATURED PROJECTS"
                kanji="作"
                number="02"
                meaning="Works"
                className="mb-5 sm:mb-6"
              />
            </div>

            {/* Section Heading + Dynamic Magnetic GitHub Action */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2
                data-rv="wipe-up"
                style={{ '--rv-i': 1 } as React.CSSProperties}
                className="t-h1 text-[var(--ink)]"
              >
                AI, Machine Learning &amp; Data Science{' '}
                <em className="font-editorial-italic text-[var(--rose)]">
                  Projects
                </em>
              </h2>

              <div data-rv="slide-right" style={{ '--rv-i': 2 } as React.CSSProperties} className="shrink-0 self-start sm:self-auto">
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseMove={applyMagneticPull}
                  onMouseLeave={resetMagneticPull}
                  className="btn-magnetic-fill btn-magnetic-surface"
                >
                  <span>All Repositories on GitHub</span>
                  <span aria-hidden="true" className="magnetic-arrow">
                    ↗
                  </span>
                </a>
              </div>
            </div>

            {/* Desktop Continuous Right-to-Left Conveyor (Auto-Opens Center Card, Stops Only On Click) */}
            <div data-rv="scale-lift" style={{ '--rv-i': 2 } as React.CSSProperties}>
              <FeaturedProjectsConveyor
                projects={featuredProjects}
                metaMap={GALLERY_META}
                sectionRef={sectionRef}
                onOpenProject={handleOpenProject}
                onSelectProjectDirect={onSelectProject}
                applyMagneticPull={applyMagneticPull}
                resetMagneticPull={resetMagneticPull}
              />
            </div>

            {/* Mobile & Portrait-Tablet Sharp Horizontal Snap Carousel (< lg screens) */}
            <div className="mt-7 lg:hidden">
              <div
                ref={carouselRef}
                onScroll={handleMobileCarouselScroll}
                role="region"
                aria-label="Featured projects carousel"
                className="mobile-snap-carousel -mx-4 gap-3.5 px-4 pb-2 sm:-mx-6 sm:gap-4 sm:px-6"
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
                      className={`gallery-mobile-card mobile-snap-slide ${meta.accentClass} flex w-[86vw] max-w-[390px] flex-col overflow-hidden sm:w-[47%] sm:max-w-[440px]`}
                    >
                      {vis && (
                        <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#060913] sm:h-52">
                          <img
                            src={vis.src}
                            alt={vis.alt}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050811] via-[#050811]/25 to-transparent"
                          />
                          <span
                            className="font-mono-num absolute top-3 left-3 rounded-lg bg-[#050811]/82 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.14em] uppercase"
                            style={{ color: 'var(--gal-accent)' }}
                          >
                            {proj.number} · {meta.punchValue}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-between bg-[#050811] p-4 sm:p-5">
                        <div>
                          <p
                            className="font-mono-num text-[11px] font-bold tracking-[0.14em] uppercase"
                            style={{ color: 'var(--gal-accent)' }}
                          >
                            {meta.domainTag}
                          </p>
                          <h3 className="font-display mt-1.5 text-[1.28rem] leading-snug font-semibold text-[#FFFFFF]">
                            {proj.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-[#E2E8F0]">
                            {meta.punchLine}
                          </p>

                          <div className="font-mono-num mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-semibold text-[#CBD5E1]">
                            {proj.stack.slice(0, 4).map((tech, tIdx) => (
                              <React.Fragment key={tech}>
                                {tIdx > 0 && <span aria-hidden="true">·</span>}
                                <span className="text-[#F8FAFC]">{tech}</span>
                              </React.Fragment>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => handleOpenProject(proj, e)}
                            className="btn-magnetic-fill btn-magnetic-gallery-primary flex-1 px-4 text-xs sm:text-[13px]"
                          >
                            <span>Case Study</span>
                            <span aria-hidden="true" className="magnetic-arrow">
                              →
                            </span>
                          </button>
                          <a
                            href={proj.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-magnetic-fill btn-magnetic-gallery-ghost px-4 text-xs sm:text-[13px]"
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

              {/* Clean Thumb Controls + Slide Dot Indicator */}
              {projectCount > 1 && (
                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-label="Previous featured project"
                    disabled={safeActiveIdx === 0}
                    onClick={(e) =>
                      scrollToMobileSlide(
                        safeActiveIdx - 1,
                        GALLERY_META[featuredProjects[safeActiveIdx]?.id]?.waveHex,
                        e
                      )
                    }
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line-strong)]/40 bg-[var(--surface-elevated)] font-mono-num text-sm font-bold text-[var(--ink)] transition-opacity disabled:opacity-35"
                  >
                    ←
                  </button>

                  <div className="flex items-center gap-2" role="tablist" aria-label="Choose featured project">
                    {featuredProjects.map((proj, idx) => {
                      const active = idx === safeActiveIdx;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`View ${proj.title}`}
                          onClick={(e) =>
                            scrollToMobileSlide(idx, GALLERY_META[proj.id]?.waveHex, e)
                          }
                          className="flex h-8 items-center justify-center px-1"
                        >
                          <span
                            className={`block h-2 rounded-full transition-all duration-300 ${
                              active
                                ? 'w-6 bg-[var(--rose)]'
                                : 'w-2 bg-[var(--ink-muted)]/35'
                            }`}
                          />
                        </button>
                      );
                    })}
                    <span className="font-mono-num ml-1 text-xs font-bold text-[var(--ink-muted)]">
                      0{safeActiveIdx + 1}/0{projectCount}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-label="Next featured project"
                    disabled={safeActiveIdx >= projectCount - 1}
                    onClick={(e) =>
                      scrollToMobileSlide(
                        safeActiveIdx + 1,
                        GALLERY_META[featuredProjects[safeActiveIdx]?.id]?.waveHex,
                        e
                      )
                    }
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line-strong)]/40 bg-[var(--surface-elevated)] font-mono-num text-sm font-bold text-[var(--ink)] transition-opacity disabled:opacity-35"
                  >
                    →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      </ScrollReveal>

      {/* 03. Additional Projects (06–17) — Zero-Gravity Floating Constellation & Spotlight Modal */}
      <ScrollReveal motionOn={motionOn} variant="radial-bloom">
      <section
        id="project-archive"
        className="additional-projects-plane studio-sec"
      >
        <div className="studio-wrap">
          <div className="min-w-0 flex-1">
            {/* Bold Horizontal 03 ADDITIONAL PROJECTS Chapter Header */}
            <div data-rv="wipe-left" style={{ '--rv-i': 0 } as React.CSSProperties}>
              <HeroChapterHeader
                english="ADDITIONAL PROJECTS"
                kanji="補"
                number="03"
                meaning="More Works"
                className="mb-5 sm:mb-6"
              />
            </div>

            <h2
              data-rv="wipe-up"
              style={{ '--rv-i': 1 } as React.CSSProperties}
              className="t-h1 text-[var(--ink)]"
            >
              12 Additional ML, NLP, Data &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">
                Backend Projects
              </em>
            </h2>

            {/* Enlarged 15px Sliding Frosted Filter Tabs (Left) + Inline 15px Search Input (Right) */}
            <div className="mt-6 flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
              <div
                data-rv="slide-left"
                style={{ '--rv-i': 2 } as React.CSSProperties}
                className="filter-rail-fade w-full min-w-0 xl:w-auto"
              >
              <div
                ref={dockRef}
                className="additional-filter-dock"
                role="group"
                aria-label="Filter additional projects"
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

                <button
                  ref={(el) => {
                    tabRefs.current.all = el;
                  }}
                  type="button"
                  aria-pressed={selectedGroup === 'all'}
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                    setSelectedGroup('all');
                  }}
                  className="additional-filter-btn"
                >
                  All ({totalArchiveCount})
                </button>
                {archiveGroups.map((g) => (
                  <button
                    key={g.id}
                    ref={(el) => {
                      tabRefs.current[g.id] = el;
                    }}
                    type="button"
                    aria-pressed={selectedGroup === g.id}
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                      setSelectedGroup(g.id);
                    }}
                    className="additional-filter-btn"
                  >
                    {g.label
                      .replace(' Projects', '')
                      .replace(' & Exploratory Data Analysis', '')}{' '}
                    ({g.projects.length})
                  </button>
                ))}
              </div>
              </div>

              <div
                data-rv="slide-right"
                style={{ '--rv-i': 2 } as React.CSSProperties}
                className="flex flex-wrap items-center gap-2.5 xl:shrink-0"
              >
                {(query || selectedGroup !== 'all') && (
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget');
                      setQuery('');
                      setSelectedGroup('all');
                    }}
                    className="additional-filter-btn rounded-xl border border-[var(--rose)]/45 bg-[var(--surface-elevated)] text-[var(--rose)]"
                  >
                    Reset
                  </button>
                )}

                <div className="additional-search-shell w-full sm:w-80 xl:w-72">
                  <label htmlFor="archive-search" className="sr-only">
                    Search additional projects
                  </label>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="ml-3.5 h-4.5 w-4.5 shrink-0 text-[var(--ink-muted)]"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                  </svg>
                  <input
                    id="archive-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search FastAPI, BERT, Power BI..."
                    className="h-full w-full bg-transparent py-2.5 pr-4 pl-2.5 font-ui text-[16px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none md:text-[15px]"
                  />
                </div>
              </div>
            </div>

            <div data-rv="bloom" style={{ '--rv-i': 3 } as React.CSSProperties}>
              {visibleArchiveProjects.length === 0 ? (
                <div className="constellation-stage mt-6 py-16 text-center">
                  <p className="t-lead text-[var(--ink)]">
                    No additional projects match that search.
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget');
                      setQuery('');
                      setSelectedGroup('all');
                    }}
                    className="additional-filter-btn mt-4 rounded-xl border border-[var(--rose)]/45 bg-[var(--surface-elevated)] text-[var(--rose)]"
                  >
                    Show all 12 projects
                  </button>
                </div>
              ) : (
                <AdditionalProjectsConstellation projects={visibleArchiveProjects} />
              )}
            </div>
          </div>
        </div>
      </section>
      </ScrollReveal>
    </>
  );
};
