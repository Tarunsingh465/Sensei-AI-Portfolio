import React from 'react';
import { PROJECT_VISUALS } from '../data/projectVisuals';
import type { FeaturedProject } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { InteractivePipelineDiagram } from './InteractivePipelineDiagram';
import type { SakuraMode } from './PixelOverlays';
import { PixelSakuraBranch } from './SakuraArt';

interface ProjectCaseStudyProps {
  project: FeaturedProject;
  allProjects: FeaturedProject[];
  botName: string;
  sakuraMode: SakuraMode;
  isDark: boolean;
  onChangeSakuraMode: (mode: SakuraMode) => void;
  onBack: () => void;
  onSelectProject: (project: FeaturedProject) => void;
  onAskBotAboutProject: (project: FeaturedProject) => void;
  onAskBotPrompt?: (prompt: string) => void;
}

export const ProjectCaseStudy: React.FC<ProjectCaseStudyProps> = ({
  project,
  allProjects,
  botName,
  sakuraMode,
  isDark,
  onChangeSakuraMode,
  onBack,
  onSelectProject,
  onAskBotAboutProject,
  onAskBotPrompt,
}) => {
  const currentIdx = allProjects.findIndex((p) => p.id === project.id);
  const prevProject = currentIdx > 0 ? allProjects[currentIdx - 1] : null;
  const nextProject =
    currentIdx >= 0 && currentIdx < allProjects.length - 1
      ? allProjects[currentIdx + 1]
      : null;
  const vis = PROJECT_VISUALS[project.id];

  return (
    <article
      key={project.id}
      className="pixel-dot-bg pixel-reveal relative overflow-hidden bg-[var(--canvas)] pb-[calc(68px+env(safe-area-inset-bottom,0px))] lg:pb-16"
    >
      {sakuraMode === 'all-pages' && (
        <>
          <PixelSakuraBranch
            darkBg={isDark}
            className="pointer-events-none absolute top-0 left-0 z-[1] h-24 w-48 opacity-80"
          />
          <PixelSakuraBranch
            flipX
            darkBg={isDark}
            className="pointer-events-none absolute top-0 right-0 z-[1] h-24 w-48 opacity-80"
          />
        </>
      )}

      <div className="studio-wrap relative z-10 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
              onBack();
            }}
            className="btn-secondary btn-sm min-h-[44px]"
          >
            ← Back to Projects
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 border-[1.5px] border-[var(--border-strong)] bg-[var(--sakura)]"
              />
              <p className="t-micro font-bold text-[var(--rose)]">
                Featured {project.number} · {project.category}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onChangeSakuraMode(
                  sakuraMode === 'all-pages' ? 'hero-footer' : 'all-pages'
                )
              }
              className="min-h-[44px] rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--sakura)] hover:bg-[var(--sodium-soft)] sm:min-h-0 sm:px-3 sm:py-1"
            >
              {isDark ? 'Sakura & Snow' : 'Sakura'}:{' '}
              {sakuraMode === 'all-pages' ? 'All Pages' : 'Hero & Footer'}
            </button>
          </div>
        </div>

        {/* Balanced 5:7 Visual Case Study Hero Card matching Featured Systems proportions */}
        <div className="bento-card mt-6 overflow-hidden">
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            {vis && (
              <div
                className="relative h-[220px] overflow-hidden border-b-2 border-[var(--border-strong)] sm:h-[260px] lg:col-span-5 lg:h-auto lg:min-h-[280px] lg:max-h-[360px] lg:border-r-2 lg:border-b-0"
                style={{ backgroundColor: vis.tintBg }}
              >
                <img
                  src={vis.src}
                  alt={vis.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}

            <div
              className={`flex flex-col justify-between bg-[var(--surface)] p-6 md:p-8 ${
                vis ? 'lg:col-span-7' : 'lg:col-span-12'
              }`}
            >
              <div>
                <h1 className="t-h1 text-[var(--ink)]">{project.title}</h1>
                <p className="t-body mt-4">{project.summary}</p>
                {project.hasLiveDemoNote && (
                  <p className="t-micro mt-3 font-bold text-[var(--rose)]">
                    {project.hasLiveDemoNote}
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                    onAskBotAboutProject(project);
                  }}
                  className="btn-primary"
                >
                  Ask {botName} about this project
                </button>
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pink"
                >
                  View on GitHub ↗
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Clickable System Architecture Pipeline */}
        <InteractivePipelineDiagram
          projectId={project.id}
          projectTitle={project.title}
          botName={botName}
          onAskBotAboutStage={onAskBotPrompt}
        />

        {/* Highlights + Stack Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="bento-card p-5 sm:p-7 lg:col-span-8">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 border-[1.5px] border-[var(--border-strong)] bg-[var(--sakura)]"
              />
              <p className="t-micro font-bold text-[var(--rose)]">
                System Architecture &amp; Highlights
              </p>
            </div>
            <ul className="mt-4 divide-y divide-[var(--line)]">
              {project.highlights.map((item, i) => (
                <li
                  key={i}
                  className="t-body flex items-baseline gap-4 py-4 text-[var(--ink)]"
                >
                  <span className="font-mono-num shrink-0 rounded-md border-[1.5px] border-[var(--border-strong)] bg-[var(--sakura)] px-2 py-0.5 text-xs font-extrabold text-[#0B1020]">
                    0{i + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {project.metrics.length > 0 && (
              <div className="mt-6 border-t-2 border-[var(--border-strong)] pt-6">
                <p className="t-micro font-bold text-[var(--teal)]">
                  Verified Evaluation Benchmarks
                </p>
                <div className="mt-4 space-y-3">
                  {project.metrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className="bento-well px-4 py-3.5 text-[16px] font-semibold text-[var(--ink)]"
                    >
                      {metric}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bento-card-ink p-5 sm:p-7 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <p className="t-micro font-bold text-[var(--sakura)]">
                Tools &amp; Stack
              </p>
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 bg-[var(--sakura)]"
              />
            </div>
            <ul className="mt-4 divide-y divide-[#26365E]">
              {project.stack.map((tech) => (
                <li
                  key={tech}
                  className="flex items-center gap-2.5 py-3 text-[16px] font-semibold text-[#F6F2F8]"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 bg-[var(--sakura)]"
                  />
                  <span>{tech}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Prev / Next Navigation */}
        <div className="mt-8 flex flex-col justify-between gap-4 border-t-2 border-[var(--border-strong)] pt-6 sm:flex-row sm:items-center">
          <div className="min-w-0">
            {prevProject && (
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                  onSelectProject(prevProject);
                }}
                className="link-clean text-left text-[15px] sm:text-[16px]"
              >
                ← {prevProject.number}. {prevProject.title}
              </button>
            )}
          </div>
          <div className="min-w-0 sm:text-right">
            {nextProject && (
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'page', '#FF9AD5');
                  onSelectProject(nextProject);
                }}
                className="link-clean text-left text-[15px] sm:text-right sm:text-[16px]"
              >
                {nextProject.number}. {nextProject.title} →
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
