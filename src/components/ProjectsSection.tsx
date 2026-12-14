import React, { useMemo, useState } from 'react';
import { PROJECT_VISUALS } from '../data/projectVisuals';
import type { ArchiveGroup, FeaturedProject } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';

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
      {/* 02. Featured Projects — Framed Illustrated Bento Showcase */}
      <section
        id="projects"
        className="pixel-dot-bg studio-sec border-b-2 border-[var(--border-strong)] bg-[var(--canvas)]"
      >
        <div className="studio-wrap">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="t-micro font-bold text-[var(--rose)]">
                02. Featured Systems (01–05)
              </p>
              <h2 className="t-h2 mt-2 text-[var(--ink)]">
                AI, Machine Learning &amp;{' '}
                <em className="font-editorial-italic text-[var(--rose)]">Engineering Highlights</em>
              </h2>
            </div>

            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm self-start md:self-auto"
            >
              All Repositories on GitHub ↗
            </a>
          </div>

          {/* 01. Flagship Balanced Illustrated Widget — TYRION-2.0 */}
          {flagship && (
            <div className="bento-card bento-card-interactive mt-9 overflow-hidden">
              <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
                {/* Compact, well-proportioned AI illustration */}
                <div
                  className="relative h-[220px] overflow-hidden border-b-2 border-[var(--border-strong)] sm:h-[260px] lg:col-span-5 lg:h-auto lg:min-h-[300px] lg:max-h-[350px] lg:border-r-2 lg:border-b-0"
                  style={{ backgroundColor: flagshipVisual?.tintBg ?? '#192442' }}
                >
                  {flagshipVisual && (
                    <img
                      src={flagshipVisual.src}
                      alt={flagshipVisual.alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
                    />
                  )}
                </div>

                {/* Crisp, scannable flagship summary */}
                <div className="flex flex-col justify-between bg-[var(--surface)] p-6 md:p-7 lg:col-span-7">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-block h-3 w-3 border-[1.5px] border-[var(--border-strong)] bg-[var(--sakura)]"
                      />
                      <p className="t-micro font-bold text-[var(--rose)]">
                        {flagship.number} · Flagship System · {flagship.category}
                      </p>
                    </div>
                    <h3 className="t-h2 mt-2 text-[var(--ink)]">TYRION-2.0</h3>
                    <p className="t-small mt-1 font-semibold text-[var(--ink-muted)]">
                      Industrial Knowledge RAG &amp; Decision Support System
                    </p>
                    <p className="t-body mt-3.5">
                      {flagship.summary}
                    </p>

                    <div className="bento-well mt-4 grid grid-cols-2 gap-4 p-4">
                      <div>
                        <p className="font-mono-num text-xl font-extrabold text-[var(--ink)]">
                          11/11 · 4/4
                        </p>
                        <p className="text-sm font-medium text-[var(--ink-muted)]">
                          Retrieval &amp; abstention
                        </p>
                      </div>
                      <div>
                        <p className="font-mono-num text-xl font-extrabold text-[var(--rose)]">
                          53/53
                        </p>
                        <p className="text-sm font-medium text-[var(--ink-muted)]">
                          Automated tests passed
                        </p>
                      </div>
                    </div>

                    <p className="t-micro mt-4 font-semibold text-[var(--ink-muted)]">
                      {flagship.stack.slice(0, 6).join(' · ')}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => handleOpenProject(flagship, e)}
                      className="btn-primary"
                    >
                      Open Case Study
                    </button>
                    <a
                      href={flagship.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-pink"
                    >
                      GitHub ↗
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 02–05 Parallel Symmetric 2×2 Visual Bento Grid */}
          <div className="mt-6 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            {otherFeatured.map((project) => {
              const vis = PROJECT_VISUALS[project.id];
              return (
                <article
                  key={project.id}
                  className="bento-card bento-card-interactive flex h-full flex-col overflow-hidden"
                >
                  <div
                    className="h-[200px] w-full shrink-0 overflow-hidden border-b-2 border-[var(--border-strong)] sm:h-[220px]"
                    style={{ backgroundColor: vis?.tintBg ?? '#192442' }}
                  >
                    {vis && (
                      <img
                        src={vis.src}
                        alt={vis.alt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
                      />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between bg-[var(--surface)] p-6">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-block h-2.5 w-2.5 border border-[var(--border-strong)]"
                          style={{ backgroundColor: vis?.accentHex ?? '#FF9AD5' }}
                        />
                        <p className="t-micro font-bold text-[var(--rose)]">
                          {project.number} · {project.category}
                        </p>
                      </div>
                      <h3 className="t-lead mt-1.5 text-[var(--ink)]">
                        {project.title}
                      </h3>
                      <p className="t-small mt-2.5 text-[var(--ink-muted)]">
                        {project.summary}
                      </p>

                      {vis?.shortMetric && (
                        <p className="font-mono-num mt-4 text-sm font-bold text-[var(--ink)]">
                          {vis.shortMetric}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[var(--line)] pt-4">
                      <button
                        type="button"
                        onClick={(e) => handleOpenProject(project, e)}
                        className="btn-primary btn-sm"
                      >
                        View Case Study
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
              );
            })}
          </div>
        </div>
      </section>

      <div className="pixel-stair-bar" aria-hidden="true" />

      {/* 03. Compact Project Archive (06–17) */}
      <section
        id="project-archive"
        className="studio-sec border-b-2 border-[var(--border-strong)] bg-[var(--surface)]"
      >
        <div className="studio-wrap">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="t-micro font-bold text-[var(--rose)]">
                03. Project Archive (06–17)
              </p>
              <h2 className="t-h2 mt-2 text-[var(--ink)]">
                12 Additional ML, NLP, Data &amp; Backend Builds
              </h2>
            </div>

            <div className="w-full sm:w-72">
              <label htmlFor="archive-search" className="sr-only">
                Search archive projects
              </label>
              <input
                id="archive-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search BERT, FastAPI, Power BI..."
                className="h-11 w-full rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-4 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--sakura)]"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="tab-group" role="group" aria-label="Filter archive projects">
              <button
                type="button"
                aria-pressed={selectedGroup === 'all'}
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                  setSelectedGroup('all');
                }}
                className="tab-btn"
              >
                All ({totalArchiveCount})
              </button>
              {archiveGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={selectedGroup === g.id}
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                    setSelectedGroup(g.id);
                  }}
                  className="tab-btn"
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
                className="link-clean text-[15px]"
              >
                Reset filters
              </button>
            )}
          </div>

          {visibleArchiveProjects.length === 0 ? (
            <div className="bento-well mt-8 p-8 text-center">
              <p className="t-lead text-[var(--ink)]">No projects match that search.</p>
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'widget');
                  setQuery('');
                  setSelectedGroup('all');
                }}
                className="btn-pink mt-4"
              >
                Show all 12 projects
              </button>
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibleArchiveProjects.map((proj) => {
                const isOpen = expandedArchive.includes(proj.number);
                return (
                  <div
                    key={proj.number}
                    className={`bento-card bento-card-interactive flex h-full flex-col justify-between p-5 ${
                      isOpen ? 'bg-[var(--sodium-soft)]' : 'bg-[var(--surface)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-sm font-extrabold text-[var(--rose)]">
                          {proj.number}
                        </span>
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
                      </div>

                      <h3 className="t-lead mt-2 text-[1.15rem] text-[var(--ink)]">
                        {proj.title}
                      </h3>
                      <p className="t-micro mt-1.5 text-[var(--ink-muted)]">
                        {proj.summary}
                      </p>

                      {isOpen && (
                        <ul className="pixel-reveal mt-4 space-y-2 border-t-2 border-[var(--border-strong)] pt-3.5 text-[15px] text-[var(--ink)]">
                          {proj.bullets.map((pt, idx) => (
                            <li key={idx} className="flex gap-2 leading-relaxed">
                              <span
                                aria-hidden="true"
                                className="font-bold text-[var(--rose)]"
                              >
                                ▪
                              </span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                      <p className="truncate text-sm font-medium text-[var(--ink-muted)]">
                        {proj.stack.slice(0, 3).join(' · ')}
                      </p>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={(e) => toggleArchiveItem(proj.number, e)}
                        className="shrink-0 text-sm font-extrabold text-[var(--ink)] underline decoration-[var(--sakura)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--rose)]"
                      >
                        {isOpen ? 'Less −' : 'Details +'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
};
