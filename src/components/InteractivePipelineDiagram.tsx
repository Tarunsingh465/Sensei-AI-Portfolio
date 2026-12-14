import React, { useEffect, useState } from 'react';
import { PROJECT_PIPELINES, type PipelineStage } from '../data/projectPipelines';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';

interface InteractivePipelineDiagramProps {
  projectId: string;
  projectTitle: string;
  botName: string;
  onAskBotAboutStage?: (prompt: string) => void;
}

export const InteractivePipelineDiagram: React.FC<InteractivePipelineDiagramProps> = ({
  projectId,
  projectTitle,
  botName,
  onAskBotAboutStage,
}) => {
  const stages: PipelineStage[] = PROJECT_PIPELINES[projectId] ?? [];
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [projectId]);

  if (stages.length === 0) return null;

  const activeStage = stages[activeIdx] ?? stages[0];

  return (
    <section
      aria-label="Interactive system architecture pipeline"
      className="bento-card mt-6 p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-3 w-3 border-[1.5px] border-[var(--border-strong)] bg-[var(--sakura)]"
          />
          <p className="t-micro font-bold text-[var(--rose)]">
            Interactive Architecture Pipeline
          </p>
        </div>
        <span className="font-mono-num text-xs font-bold text-[var(--ink-muted)]">
          Click any stage to inspect ({activeIdx + 1}/{stages.length})
        </span>
      </div>

      {/* Connected Pipeline Nodes (Horizontal on Desktop/Tablet, Clean Vertical Flow on Phone) */}
      <div
        role="tablist"
        aria-label="Architecture stages"
        className="mt-5 flex flex-col items-stretch gap-2.5 lg:flex-row lg:items-center lg:gap-2"
      >
        {stages.map((stage, idx) => {
          const isSelected = idx === activeIdx;
          return (
            <React.Fragment key={stage.step}>
              <button
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'widget', stage.accent);
                  setActiveIdx(idx);
                }}
                className={`group relative flex min-h-[68px] flex-1 flex-col justify-between rounded-2xl border-2 px-3.5 py-3 text-left transition-all duration-200 focus-visible:outline-none ${
                  isSelected
                    ? 'border-[var(--border-strong)] bg-[#0B1020] text-[#FFF7FB] shadow-[4px_4px_0_#FF9AD5] -translate-y-0.5 dark:border-[#FF9AD5] dark:bg-[#192344]'
                    : 'border-[var(--border-strong)]/55 bg-[var(--surface)] text-[var(--ink)] hover:-translate-y-0.5 hover:border-[var(--sakura)] hover:bg-[var(--sodium-soft)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num inline-flex items-center rounded-md border border-[var(--border-strong)] px-1.5 py-0.5 text-[11px] font-extrabold text-[#0B1020]"
                    style={{ backgroundColor: stage.accent }}
                  >
                    {stage.step}
                  </span>
                  <span
                    className={`truncate font-mono-num text-[10.5px] font-bold ${
                      isSelected ? 'text-[#FF9AD5]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {stage.shortTag}
                  </span>
                </div>
                <span className="mt-2 font-ui text-[13.5px] leading-snug font-semibold">
                  {stage.label}
                </span>
              </button>

              {idx < stages.length - 1 && (
                <div
                  aria-hidden="true"
                  className="flex shrink-0 items-center justify-center text-[var(--rose)]"
                >
                  <span className="hidden text-base font-black lg:inline">→</span>
                  <span className="inline text-sm font-black lg:hidden">↓</span>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Selected Stage Engineering Breakdown */}
      <div
        role="tabpanel"
        className="bento-well mt-5 rounded-2xl border-2 border-[var(--border-strong)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono-num text-xs font-extrabold tracking-wider text-[var(--rose)] uppercase">
              Stage {activeStage.step} · {activeStage.shortTag}
            </p>
            <h3 className="font-display mt-1 text-lg font-semibold tracking-[-0.015em] text-[var(--ink)] sm:text-xl">
              {activeStage.label}
            </h3>
          </div>

          {onAskBotAboutStage && (
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', activeStage.accent);
                onAskBotAboutStage(
                  `Explain Stage ${activeStage.step} (${activeStage.label}) in Tarun's ${projectTitle} project and why this design choice matters.`
                );
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] shadow-[2px_2px_0_#FF9AD5] transition-all hover:-translate-y-0.5 hover:bg-[var(--sakura)] hover:text-[#0B1020]"
            >
              <span>Ask {botName} about this stage</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>

        <p className="t-body mt-3 text-[var(--ink)]">{activeStage.summary}</p>

        <div className="mt-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--ink)]">
          <span className="mr-1.5 font-mono-num text-xs font-extrabold text-[var(--teal)] uppercase">
            Verified:
          </span>
          {activeStage.verifiedDetail}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {activeStage.tools.map((tool) => (
            <span
              key={tool}
              className="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 font-mono-num text-xs font-bold text-[var(--ink)]"
            >
              {tool}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
