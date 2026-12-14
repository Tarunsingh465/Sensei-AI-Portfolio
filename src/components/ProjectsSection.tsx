import React, { useMemo, useState } from 'react';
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

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  featuredProjects,
  archiveGroups,
  githubUrl,
  onSelectProject,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<'all' | ArchiveGroup['id']>('all');
  const [query, setQuery] = useState('');
  const [expandedArchive, setExpandedArchive] = useState<string[]>([]);

  const flagship = featuredProjects[0];
  const otherFeatured = featuredProjects.slice(1);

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
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
    setExpandedArchive((prev) =>
      prev.includes(num) ? prev.filter((x) => x !== num) : [...prev, num]
    );
  };

  const handleOpenProject = (
    project: FeaturedProject,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const vis = PROJECT_VISUALS[project.id];
    triggerNeuronWaveFromEvent(e, 'page', vis?.accentHex ?? '#FF9AD5');
    onSelectProject(project);
  };

  const flagshipVisual = flagship ? PROJECT_VISUALS[flagship.id] : null;

  return (
    <>
      {/* 02. Featured Systems — Asymmetric Magazine Editorial Spreads */}
      <section
        id="projects"
        className="studio-sec border-b shoji-rule bg-[var(--canvas)]"
      >
        <div className="studio-wrap">
          <div className="flex items-stretch gap-8 xl:gap-10">
            <VerticalChapterRail
              english="SYSTEMS"
              kanji="作"
              number="02"
              meaning="Works"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <InlineChapterStamp
                    english="SYSTEMS"
                    kanji="作"
                    number="02"
                    meaning="Works"
                  />
                  <h2 className="t-h2 mt-2.5 text-[var(--ink)]">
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
                  className="link-clean self-start font-ui text-sm font-semibold md:self-auto"
                >
                  All Repositories on GitHub ↗
                </a>
              </div>

              {/* 01. Flagship Lead Editorial Spread — TYRION-2.0 (Unboxed Asymmetric Canvas) */}
              {flagship && (
                <CursorGlow
                  radius={520}
                  glowColor="rgba(255, 154, 213, 0.14)"
                  className="mt-10 border-t border-b shoji-rule py-8 sm:py-10"
                >
                  <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
                    {/* Open Editorial Visual Frame with Floating Metric Bar */}
                    <div className="lg:col-span-6">
                      <div
                        className="group relative aspect-[16/10] w-full overflow-hidden border shoji-rule-strong"
                        style={{ backgroundColor: flagshipVisual?.tintBg ?? '#192442' }}
                      >
                        {flagshipVisual && (
                          <img
                            src={flagshipVisual.src}
                            alt={flagshipVisual.alt}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        )}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#070B17]/85 via-[#070B17]/35 to-transparent" />
                        <div className="absolute right-4 bottom-3.5 left-4 flex flex-wrap items-end justify-between gap-3 text-[#F6F2F8]">
                          <span className="font-mono-num text-[11px] font-bold tracking-[0.18em] text-[#FF9AD5] uppercase">
                            Fig. 01 · Flagship Architecture
                          </span>
                          <span className="font-mono-num text-xs font-semibold text-[#F6F2F8]/90">
                            Hybrid Retrieval + Abstention
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Open Typographic Dossier */}
                    <div className="flex flex-col justify-between lg:col-span-6">
                      <div>
                        <p className="font-mono-num text-xs font-bold tracking-[0.16em] text-[var(--rose)] uppercase">
                          {flagship.number} · Flagship System · {flagship.category}
                        </p>
                        <h3 className="t-h1 mt-2 text-[var(--ink)]">TYRION-2.0</h3>
                        <p className="font-display mt-1.5 text-lg font-medium text-[var(--ink-muted)] italic">
                          Industrial Knowledge RAG &amp; Decision Support System
                        </p>
                        <p className="t-body mt-4">{flagship.summary}</p>

                        {/* Open Hairline Proof Metrics Strip */}
                        <div className="mt-6 grid grid-cols-2 divide-x shoji-rule border-t border-b shoji-rule py-4">
                          <div className="pr-4">
                            <p className="font-mono-num text-2xl font-bold text-[var(--ink)] sm:text-3xl">
                              11/11 · 4/4
                            </p>
                            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                              Retrieval &amp; abstention accuracy
                            </p>
                          </div>
                          <div className="pl-5">
                            <p className="font-mono-num text-2xl font-bold text-[var(--rose)] sm:text-3xl">
                              53/53
                            </p>
                            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                              Automated evaluation tests passed
                            </p>
                          </div>
                        </div>

                        <p className="font-mono-num mt-4 text-xs font-medium tracking-wide text-[var(--ink-muted)]">
                          {flagship.stack.slice(0, 6).join(' · ')}
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center gap-3.5">
                        <button
                          type="button"
                          onClick={(e) => handleOpenProject(flagship, e)}
                          className="btn-primary"
                        >
                          Open Case Study →
                        </button>
                        <a
                          href={flagship.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary"
                        >
                          Inspect GitHub ↗
                        </a>
                      </div>
                    </div>
                  </div>
                </CursorGlow>
              )}

              {/* 02–05 Alternating Asymmetric Open Editorial Spreads (Replaces 2×2 Identical Boxes) */}
              <div className="divide-y shoji-rule">
                {otherFeatured.map((project, idx) => {
                  const vis = PROJECT_VISUALS[project.id];
                  const flip = idx % 2 === 1;
                  const glowRgba =
                    vis?.accentHex === '#60A5FA'
                      ? 'rgba(96, 165, 250, 0.13)'
                      : vis?.accentHex === '#34D399'
                      ? 'rgba(52, 211, 153, 0.13)'
                      : vis?.accentHex === '#A78BFA'
                      ? 'rgba(167, 139, 250, 0.13)'
                      : 'rgba(255, 154, 213, 0.13)';

                  return (
                    <CursorGlow
                      key={project.id}
                      radius={460}
                      glowColor={glowRgba}
                      className="group py-8 transition-colors duration-300 hover:bg-[var(--surface)]/45 sm:py-10"
                    >
                      <article className="relative z-10 grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
                        {/* Editorial Media Plate */}
                        <div
                          className={`lg:col-span-5 ${flip ? 'lg:order-2' : 'lg:order-1'}`}
                        >
                          <div
                            className="relative aspect-[16/10] w-full overflow-hidden border shoji-rule-strong"
                            style={{ backgroundColor: vis?.tintBg ?? '#192442' }}
                          >
                            {vis && (
                              <img
                                src={vis.src}
                                alt={vis.alt}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                              />
                            )}
                            <span className="font-mono-num absolute top-3 left-3 bg-[#070B17]/80 px-2.5 py-1 text-[11px] font-bold tracking-[0.14em] text-[#F6F2F8] backdrop-blur-xs">
                              FIG. {project.number}
                            </span>
                          </div>
                        </div>

                        {/* Open Editorial Typography & Proof Column */}
                        <div
                          className={`flex flex-col justify-between lg:col-span-7 ${
                            flip ? 'lg:order-1' : 'lg:order-2'
                          }`}
                        >
                          <div>
                            <div className="flex flex-wrap items-baseline justify-between gap-3">
                              <p className="font-mono-num text-xs font-bold tracking-[0.16em] text-[var(--rose)] uppercase">
                                {project.number} · {project.category}
                              </p>
                              {vis?.shortMetric && (
                                <span
                                  className="font-mono-num text-xs font-bold sm:text-sm"
                                  style={{ color: vis.accentHex }}
                                >
                                  {vis.shortMetric}
                                </span>
                              )}
                            </div>

                            <h3 className="t-h2 mt-2 text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                              {project.title}
                            </h3>

                            <p className="t-body mt-3">{project.summary}</p>

                            <p className="font-mono-num mt-4 text-xs text-[var(--ink-muted)]">
                              {project.stack.slice(0, 5).join(' · ')}
                            </p>
                          </div>

                          <div className="mt-6 flex flex-wrap items-center gap-5">
                            <button
                              type="button"
                              onClick={(e) => handleOpenProject(project, e)}
                              className="btn-primary btn-sm"
                            >
                              View Case Study →
                            </button>
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-clean text-[15px]"
                            >
                              GitHub ↗
                            </a>
                          </div>
                        </div>
                      </article>
                    </CursorGlow>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03. Project Archive (06–17) — Interactive Typographic Catalog Ledger */}
      <section
        id="project-archive"
        className="studio-sec border-b shoji-rule bg-[var(--surface)]"
      >
        <div className="studio-wrap">
          <div className="flex items-stretch gap-8 xl:gap-10">
            <VerticalChapterRail
              english="ARCHIVE"
              kanji="録"
              number="03"
              meaning="Record"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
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
                </div>

                {/* Hairline Editorial Search Input */}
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
                    className="editorial-input font-ui text-[15px]"
                  />
                </div>
              </div>

              {/* Clean Hairline Category Filter Strip */}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-b shoji-rule pb-2">
                <div
                  className="flex flex-wrap items-center gap-1"
                  role="group"
                  aria-label="Filter archive projects"
                >
                  <button
                    type="button"
                    aria-pressed={selectedGroup === 'all'}
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                      setSelectedGroup('all');
                    }}
                    className={`relative min-h-[36px] px-3 py-1 font-ui text-sm font-semibold transition-colors ${
                      selectedGroup === 'all'
                        ? 'text-[var(--rose)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    All ({totalArchiveCount})
                    {selectedGroup === 'all' && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2 -bottom-[9px] left-2 h-[2px] bg-[var(--rose)]"
                      />
                    )}
                  </button>
                  {archiveGroups.map((g) => {
                    const active = selectedGroup === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                          setSelectedGroup(g.id);
                        }}
                        className={`relative min-h-[36px] px-3 py-1 font-ui text-sm font-semibold transition-colors ${
                          active
                            ? 'text-[var(--rose)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {g.label
                          .replace(' Projects', '')
                          .replace(' & Exploratory Data Analysis', '')}{' '}
                        ({g.projects.length})
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute right-2 -bottom-[9px] left-2 h-[2px] bg-[var(--rose)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {(query || selectedGroup !== 'all') && (
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget');
                      setQuery('');
                      setSelectedGroup('all');
                    }}
                    className="link-clean text-sm"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              {visibleArchiveProjects.length === 0 ? (
                <div className="border-b shoji-rule py-12 text-center">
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
                    className="btn-pink btn-sm mt-4"
                  >
                    Show all 12 projects
                  </button>
                </div>
              ) : (
                <div className="mt-2">
                  {/* Ledger Column Headers (Desktop) */}
                  <div className="hidden grid-cols-12 gap-4 border-b shoji-rule py-3 font-mono-num text-[11px] font-bold tracking-[0.16em] text-[var(--ink-muted)] uppercase lg:grid">
                    <span className="col-span-1">No.</span>
                    <span className="col-span-5">Project &amp; Scope</span>
                    <span className="col-span-4">Core Stack</span>
                    <span className="col-span-2 text-right">Inspect</span>
                  </div>

                  {/* Ruled Typographic Index Rows (Replaces 12 Rectangular Boxes) */}
                  <div className="divide-y shoji-rule border-b shoji-rule">
                    {visibleArchiveProjects.map((proj) => {
                      const isOpen = expandedArchive.includes(proj.number);
                      return (
                        <CursorGlow
                          key={proj.number}
                          radius={340}
                          className={`group transition-colors duration-200 ${
                            isOpen
                              ? 'bg-[var(--sodium-soft)]/70'
                              : 'hover:bg-[var(--sodium-soft)]/35'
                          }`}
                        >
                          <div className="relative z-10 px-2 py-4 sm:px-3 sm:py-5">
                            <div className="grid grid-cols-1 items-baseline gap-3 lg:grid-cols-12 lg:gap-4">
                              <div className="flex items-center justify-between lg:col-span-1">
                                <span className="font-mono-num text-sm font-bold text-[var(--rose)]">
                                  {proj.number}
                                </span>
                                <span className="font-mono-num text-[11px] text-[var(--ink-muted)] lg:hidden">
                                  {proj.stack.slice(0, 2).join(' · ')}
                                </span>
                              </div>

                              <div className="lg:col-span-5">
                                <button
                                  type="button"
                                  aria-expanded={isOpen}
                                  onClick={(e) => toggleArchiveItem(proj.number, e)}
                                  className="text-left"
                                >
                                  <h3 className="font-display text-[1.15rem] font-semibold tracking-[-0.015em] text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                                    {proj.title}
                                  </h3>
                                </button>
                                <p className="t-micro mt-1 text-[var(--ink-muted)]">
                                  {proj.summary}
                                </p>
                              </div>

                              <div className="hidden lg:col-span-4 lg:block">
                                <p className="font-mono-num text-xs leading-relaxed text-[var(--ink-muted)]">
                                  {proj.stack.slice(0, 4).join(' · ')}
                                </p>
                              </div>

                              <div className="flex items-center justify-between gap-4 pt-1 lg:col-span-2 lg:justify-end lg:pt-0">
                                {proj.githubUrl && (
                                  <a
                                    href={proj.githubUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="link-clean text-sm"
                                  >
                                    GitHub ↗
                                  </a>
                                )}
                                <button
                                  type="button"
                                  aria-expanded={isOpen}
                                  onClick={(e) => toggleArchiveItem(proj.number, e)}
                                  className="font-mono-num text-xs font-bold tracking-wider text-[var(--ink)] uppercase transition-colors hover:text-[var(--rose)]"
                                >
                                  {isOpen ? 'Close −' : 'Details +'}
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div className="pixel-reveal mt-4 border-t shoji-rule pt-4 lg:ml-[8.333%]">
                                <ul className="grid grid-cols-1 gap-2.5 text-[15px] text-[var(--ink)] md:grid-cols-2 md:gap-x-8">
                                  {proj.bullets.map((pt, idx) => (
                                    <li key={idx} className="flex gap-2.5 leading-relaxed">
                                      <span
                                        aria-hidden="true"
                                        className="font-mono-num text-xs font-bold text-[var(--rose)] pt-1"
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
