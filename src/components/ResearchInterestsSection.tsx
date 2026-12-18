import React, { useMemo, useState } from 'react';
import type { ResearchInterest } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroChapterHeader } from './ChapterMarker';
import { PixelSakuraBranch, SakuraFallCanvas } from './SakuraArt';

interface ResearchInterestsSectionProps {
  intro: string;
  interests: ResearchInterest[];
  botName?: string;
  motionOn?: boolean;
  fxOn?: boolean;
  isDark?: boolean;
  onAskBotAboutResearch?: (topicTitle: string, prompt: string) => void;
}

type ResearchTrack = 'all' | 'core-math' | 'frontier' | 'systems';
type PaperLens = 'continuous' | 'discrete';

interface FolioMeta {
  toneClass: string;
  waveHex: string;
  track: Exclude<ResearchTrack, 'all'>;
  trackLabel: string;
  equationCue: string;
}

const FOLIO_META: Record<string, FolioMeta> = {
  'optimization-in-ml': {
    toneClass: 'folio-tone-rose',
    waveHex: '#FF8AD2',
    track: 'core-math',
    trackLabel: 'Core Paper Track',
    equationCue: 'min_{θ ∈ ℝᵈ / ℤⁿ}  L(θ) + λΩ(θ)',
  },
  'activation-functions': {
    toneClass: 'folio-tone-gold',
    waveHex: '#F5C76B',
    track: 'core-math',
    trackLabel: 'Deep Math Track',
    equationCue: 'σ_k(x) = x · Φ(βx)  |  ∂y/∂x',
  },
  'cryptographic-hash-ml': {
    toneClass: 'folio-tone-indigo',
    waveHex: '#60A5FA',
    track: 'frontier',
    trackLabel: 'Cryptography & Bitcoin ML',
    equationCue: 'H(m ∥ n) < 2²⁵⁶⁻ᵈ  |  ΔBit ≈ 0.50',
  },
  'quantum-machine-learning': {
    toneClass: 'folio-tone-violet',
    waveHex: '#A78BFA',
    track: 'frontier',
    trackLabel: 'Quantum ML Future',
    equationCue: '|ψ(θ)⟩ = U(θ)|0⟩⊗ⁿ  |  ⟨H⟩_θ',
  },
  'ml-drift-reliability': {
    toneClass: 'folio-tone-cyan',
    waveHex: '#38BDF8',
    track: 'systems',
    trackLabel: 'Reliability & Drift',
    equationCue: 'D_KL(P_live ‖ P_train) > τ',
  },
  'robust-explainable-ai': {
    toneClass: 'folio-tone-magenta',
    waveHex: '#F472B6',
    track: 'systems',
    trackLabel: 'Explainability & Defense',
    equationCue: 'ϕ_i(f, x)  |  ‖δ‖_p ≤ ε',
  },
  'statistical-learning': {
    toneClass: 'folio-tone-emerald',
    waveHex: '#34D399',
    track: 'core-math',
    trackLabel: 'Uncertainty Theory',
    equationCue: 'P(Y ∈ C_α(X)) ≥ 1 − α',
  },
  'genai-retrieval': {
    toneClass: 'folio-tone-teal',
    waveHex: '#2DD4BF',
    track: 'systems',
    trackLabel: 'Grounded Retrieval',
    equationCue: 'RRF(d) = Σ 1 / (k + r_i(d))',
  },
};

const DRAFTING_STAGES = [
  {
    step: '01',
    label: 'Literature & Taxonomy',
    status: 'Complete',
    detail:
      'Mapped gradient curvature methods, convex relaxations, and combinatorial discrete solvers across tabular and deep ML tasks.',
  },
  {
    step: '02',
    label: 'Empirical Experiments',
    status: 'Active',
    detail:
      'Running controlled benchmark trials comparing discrete subset optimization against smooth continuous gradient trajectories.',
  },
  {
    step: '03',
    label: 'Findings Synthesis',
    status: 'Drafting',
    detail:
      'Synthesizing experimental findings to formalize when discrete vs. continuous optimization yields sharper convergence bounds.',
  },
  {
    step: '04',
    label: 'Working Paper Preprint',
    status: 'Upcoming',
    detail:
      'Compiling full reproducible figures, ablation tables, and mathematical derivations for formal undergraduate manuscript release.',
  },
] as const;

const TRACK_FILTERS: { id: ResearchTrack; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'core-math', label: 'Paper & Core Math' },
  { id: 'frontier', label: 'Crypto Hash & QML' },
  { id: 'systems', label: 'Reliability & RAG' },
];

/**
 * Enlarged Crisp Mathematical SVG Motif per Research Folio
 */
const MathMotifSVG: React.FC<{ id: string; strokeColor?: string }> = ({
  id,
  strokeColor = 'var(--folio-accent, #9D1763)',
}) => {
  switch (id) {
    case 'optimization-in-ml':
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          <path
            d="M 8 12 Q 56 58 104 12"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.8"
          />
          <path
            d="M 16 18 Q 40 44 56 38 T 94 20"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
            className="research-svg-pulse"
          />
          <circle cx="18" cy="19" r="3.4" fill="#F5C76B" />
          <circle cx="38" cy="34" r="3.4" fill="#FF8AD2" />
          <circle cx="56" cy="38" r="4.2" fill={strokeColor} />
        </svg>
      );
    case 'activation-functions':
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          <line x1="10" y1="34" x2="102" y2="34" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" />
          <line x1="56" y1="6" x2="56" y2="50" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" />
          <path
            d="M 12 34 C 30 34, 40 44, 56 34 C 70 24, 82 12, 100 8"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
            className="research-svg-pulse"
          />
          <circle cx="43" cy="39" r="3.2" fill="#F5C76B" />
          <circle cx="56" cy="34" r="3.6" fill={strokeColor} />
        </svg>
      );
    case 'cryptographic-hash-ml':
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          {[12, 22, 32, 42, 52, 62, 72, 82, 92].map((x, idx) => {
            const heights = [16, 32, 22, 40, 18, 36, 26, 42, 20];
            const h = heights[idx];
            return (
              <rect
                key={x}
                x={x}
                y={48 - h}
                width="5.5"
                height={h}
                rx="2"
                fill={idx % 3 === 0 ? '#F5C76B' : strokeColor}
                fillOpacity={idx % 2 === 0 ? '0.92' : '0.48'}
              />
            );
          })}
        </svg>
      );
    case 'quantum-machine-learning':
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          <ellipse cx="56" cy="28" rx="38" ry="16" fill="none" stroke={strokeColor} strokeOpacity="0.38" strokeWidth="1.6" />
          <path
            d="M 12 28 Q 34 6, 56 28 T 100 28"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.6"
            className="research-svg-pulse"
          />
          <circle cx="56" cy="28" r="5" fill="#FF8AD2" />
          <circle cx="32" cy="18" r="3.2" fill="#F5C76B" />
          <circle cx="80" cy="38" r="3.2" fill={strokeColor} />
        </svg>
      );
    case 'ml-drift-reliability':
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          <path d="M 10 46 Q 36 8, 62 46" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
          <path
            d="M 42 46 Q 70 8, 100 46"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.8"
            className="research-svg-pulse"
          />
        </svg>
      );
    case 'robust-explainable-ai':
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          <rect x="14" y="12" width="68" height="7" rx="2.5" fill={strokeColor} fillOpacity="0.9" />
          <rect x="14" y="24" width="50" height="7" rx="2.5" fill="#F5C76B" fillOpacity="0.9" />
          <rect x="14" y="36" width="32" height="7" rx="2.5" fill={strokeColor} fillOpacity="0.52" />
        </svg>
      );
    case 'statistical-learning':
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          <path
            d="M 10 46 C 30 46, 40 10, 56 10 C 72 10, 82 46, 102 46"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.8"
            className="research-svg-pulse"
          />
          <line x1="36" y1="28" x2="36" y2="48" stroke="#F5C76B" strokeWidth="2" strokeDasharray="3 3" />
          <line x1="76" y1="28" x2="76" y2="48" stroke="#F5C76B" strokeWidth="2" strokeDasharray="3 3" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 112 56" className="h-14 w-28 shrink-0" aria-hidden="true">
          <circle cx="26" cy="18" r="5" fill={strokeColor} />
          <circle cx="26" cy="38" r="5" fill="#F5C76B" />
          <circle cx="86" cy="28" r="6" fill={strokeColor} />
          <line x1="31" y1="19" x2="80" y2="27" stroke={strokeColor} strokeWidth="2.2" className="research-svg-pulse" />
          <line x1="31" y1="37" x2="80" y2="29" stroke="#F5C76B" strokeWidth="2.2" />
        </svg>
      );
  }
};

export const ResearchInterestsSection: React.FC<ResearchInterestsSectionProps> = ({
  intro,
  interests,
  botName = 'Sensei-AI',
  motionOn,
  fxOn,
  isDark,
  onAskBotAboutResearch,
}) => {
  const [activeTrack, setActiveTrack] = useState<ResearchTrack>('all');
  const [paperLens, setPaperLens] = useState<PaperLens>('continuous');
  const [selectedStageStep, setSelectedStageStep] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const resolvedMotion =
    typeof motionOn === 'boolean'
      ? motionOn
      : typeof document !== 'undefined' &&
        document.documentElement.classList.contains('motion-on');

  const resolvedFx =
    typeof fxOn === 'boolean'
      ? fxOn
      : typeof document !== 'undefined'
        ? !document.documentElement.classList.contains('fx-off')
        : resolvedMotion;

  const resolvedDark =
    typeof isDark === 'boolean'
      ? isDark
      : typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');

  const filteredInterests = useMemo(() => {
    if (activeTrack === 'all') return interests;
    return interests.filter(
      (item) => (FOLIO_META[item.id]?.track ?? 'systems') === activeTrack
    );
  }, [interests, activeTrack]);

  const allVisibleIds = useMemo(
    () => filteredInterests.map((item) => item.id),
    [filteredInterests]
  );

  const allExpanded =
    allVisibleIds.length > 0 &&
    allVisibleIds.every((id) => expandedIds.includes(id));

  const activeStage = selectedStageStep
    ? DRAFTING_STAGES.find((s) => s.step === selectedStageStep) ?? null
    : null;

  const toggleFolio = (
    id: string,
    waveHex: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    triggerNeuronWaveFromEvent(e, 'widget', waveHex);
    // Single-folio accordion on individual clicks: clicking another card auto-closes the previous one
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id]
    );
  };

  const toggleAll = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    if (allExpanded) {
      setExpandedIds((prev) => prev.filter((id) => !allVisibleIds.includes(id)));
    } else {
      setExpandedIds((prev) => Array.from(new Set([...prev, ...allVisibleIds])));
    }
  };

  const handleCardMove = (
    e: React.MouseEvent<HTMLElement>,
    withTilt = true
  ) => {
    if (!resolvedMotion) return;
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
    const py = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
    el.style.setProperty('--mx', `${px.toFixed(1)}%`);
    el.style.setProperty('--my', `${py.toFixed(1)}%`);
    if (withTilt) {
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      el.style.setProperty('--rx', `${(-ny * 4.5).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(nx * 4.5).toFixed(2)}deg`);
    }
  };

  const resetCardMove = (
    e: React.MouseEvent<HTMLElement>,
    withTilt = true
  ) => {
    const el = e.currentTarget;
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '50%');
    if (withTilt) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    }
  };

  const renderFolioCard = (item: ResearchInterest) => {
    const isOpen = expandedIds.includes(item.id);
    const meta = FOLIO_META[item.id] ?? {
      toneClass: 'folio-tone-rose',
      waveHex: '#FF8AD2',
      track: 'systems',
      trackLabel: 'Research Inquiry',
      equationCue: '∇L(θ)',
    };

    return (
      <article
        key={item.id}
        data-open={isOpen ? 'true' : 'false'}
        onMouseMove={(e) => handleCardMove(e, true)}
        onMouseLeave={(e) => resetCardMove(e, true)}
        className={`research-folio-card ${meta.toneClass} flex flex-col md:min-h-[252px]`}
      >
        <span aria-hidden="true" className="research-folio-rim" />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-7">
          <button
            type="button"
            onClick={(e) => toggleFolio(item.id, meta.waveHex, e)}
            aria-expanded={isOpen}
            aria-controls={`research-panel-${item.id}`}
            className="group w-full cursor-pointer text-left focus-visible:ring-2 focus-visible:ring-[#9D1763] focus-visible:outline-none"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span
                    className="font-mono-num tabular-nums text-base font-extrabold tracking-[0.08em] uppercase sm:text-[17px]"
                    style={{ color: 'var(--folio-accent)' }}
                  >
                    {item.number}
                  </span>
                  <span aria-hidden="true" className="text-[#8A6D84]">
                    ·
                  </span>
                  <span className="font-mono-num text-[13px] font-extrabold tracking-[0.12em] text-[#4C3260] uppercase sm:text-[13.5px]">
                    {meta.trackLabel}
                  </span>
                </div>

                <h3 className="font-display mt-3 text-[1.42rem] leading-snug font-semibold italic tracking-[-0.018em] text-[#190E23] transition-colors group-hover:text-[#9D1763] sm:text-[1.58rem]">
                  {item.title}
                </h3>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2.5">
                <MathMotifSVG id={item.id} />
                <span
                  aria-hidden="true"
                  className={`shape-kintsugi font-mono-num inline-flex items-center border-[1.5px] px-3 py-1 text-[13px] font-extrabold uppercase transition-all ${
                    isOpen
                      ? 'border-[#1E1035] bg-[#1E1035] text-[#FFFDF8]'
                      : 'border-[#190E23]/22 bg-white/80 text-[#190E23] group-hover:border-[#9D1763] group-hover:text-[#9D1763]'
                  }`}
                >
                  {isOpen ? 'Close −' : 'Read +'}
                </span>
              </div>
            </div>

            <p className="mt-3.5 text-[16px] leading-relaxed text-[#2D1F3C] sm:text-[16.5px]">
              {item.summary}
            </p>

            <p className="font-mono-num mt-4 text-[13.5px] font-bold text-[#5A3F70]">
              {meta.equationCue}
            </p>
          </button>

          {/* Expandable Research Findings & Focus Areas Drawer */}
          {isOpen && (
            <div
              id={`research-panel-${item.id}`}
              className="pixel-reveal mt-5 space-y-4 border-t border-[#190E23]/14 pt-5"
            >
              <div>
                <p
                  className="font-mono-num text-xs font-extrabold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--folio-accent)' }}
                >
                  Focus Topics &amp; Formulations
                </p>
                <p className="mt-1.5 text-[15.5px] font-semibold text-[#190E23]">
                  {item.focusAreas.join(' · ')}
                </p>
              </div>

              <div className="rounded-xl border border-[#190E23]/12 bg-white/70 p-4">
                <p className="font-mono-num text-xs font-extrabold tracking-[0.14em] text-[#4C3260] uppercase">
                  Experimental &amp; Study Note
                </p>
                <p className="mt-2 text-[15.5px] leading-relaxed text-[#291B36]">
                  {item.explorationNote}
                </p>
              </div>

              {onAskBotAboutResearch && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerNeuronWaveFromEvent(e, 'widget', meta.waveHex);
                      onAskBotAboutResearch(
                        item.title,
                        `Tell me about Tarun's research and experimental direction in "${item.title}"—specifically covering ${item.focusAreas.slice(0, 2).join(' and ')}.`
                      );
                    }}
                    className="btn-sensei-plum shape-kintsugi btn-shimmer-sweep"
                  >
                    Ask {botName} about this topic →
                  </button>

                  <button
                    type="button"
                    onClick={(e) => toggleFolio(item.id, meta.waveHex, e)}
                    className="font-mono-num cursor-pointer rounded-xl border-[1.5px] border-[#190E23]/22 bg-white/80 px-3.5 py-2 text-xs font-bold text-[#190E23] transition-colors hover:border-[#9D1763] hover:text-[#9D1763]"
                  >
                    Close −
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <section
      id="research"
      className="research-twilight-canvas studio-sec"
    >
      {/* Drifting Pixel Sakura Blossoms on Deep Twilight Canvas */}
      <SakuraFallCanvas
        active={resolvedFx}
        density="hero"
        darkBg={resolvedDark}
        className="opacity-65"
      />

      {/* Corner Pixelated Sakura Branch */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-2 z-0 opacity-25 dark:opacity-35 sm:right-8"
      >
        <PixelSakuraBranch
          flipX
          darkBg={resolvedDark}
          className="h-20 w-36 sm:h-28 sm:w-48"
        />
      </div>

      <div className="studio-wrap relative z-10">
        <div className="min-w-0 flex-1">
          {/* Renamed Section 05 — RESEARCH */}
          <HeroChapterHeader
            english="RESEARCH"
            kanji="研"
            number="05"
            meaning="Research"
            className="mb-5 sm:mb-6"
          />

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="font-display text-[clamp(1.65rem,2.85vw,2.85rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-[var(--ink)] lg:whitespace-nowrap">
              Active Research &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">
                Mathematical Research
              </em>
            </h2>

            <button
              type="button"
              onClick={toggleAll}
              className="btn-gold-glow shape-kintsugi btn-shimmer-sweep shrink-0 self-start px-5 py-2.5 text-sm lg:self-auto"
            >
              {allExpanded
                ? `Collapse all (${filteredInterests.length}) −`
                : `Expand all (${filteredInterests.length}) +`}
            </button>
          </div>

          <p className="mt-4 w-full text-[16.5px] leading-relaxed text-[var(--ink-muted)] sm:text-[17.5px]">
            {intro}
          </p>

          {/* =================================================================
              FULL-WIDTH FEATURED WORKING PAPER SPOTLIGHT — OPTIMIZATION IN ML
             ================================================================= */}
          <div
            onMouseMove={(e) => handleCardMove(e, false)}
            onMouseLeave={(e) => resetCardMove(e, false)}
            className="research-manuscript-spotlight mt-9 p-6 sm:p-8"
          >
            <span aria-hidden="true" className="research-folio-rim" />

            <div className="relative z-10 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-center gap-6 lg:col-span-6">
                <div>
                  <p className="font-mono-num text-[13px] font-extrabold tracking-[0.14em] text-[#9D1763] uppercase sm:text-sm">
                    Active Paper In Progress · Discrete &amp; Continuous Optimization
                  </p>

                  <h3 className="font-display mt-3 text-[1.6rem] leading-snug font-semibold italic tracking-[-0.02em] text-[#190E23] sm:text-[1.95rem]">
                    Writing a Research Paper on{' '}
                    <span className="text-[#9D1763]">
                      Optimization in Machine Learning
                    </span>{' '}
                    (Discrete &amp; Continuous Formulations)
                  </h3>

                  <p className="mt-3.5 text-[16px] leading-relaxed text-[#2D1F3C] sm:text-[16.5px]">
                    Depending on experimental evidence and convergence benchmarks, this ongoing manuscript evaluates where <strong>continuous gradient landscapes</strong> (curvature &amp; relaxation) vs. <strong>discrete combinatorial formulations</strong> yield superior structure, stability, and generalization in ML.
                  </p>
                </div>

                {/* Uniform Interactive Drafting Stage Buttons (Equal by Default, Glow on Hover, Toggle Note on Click) */}
                <div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {DRAFTING_STAGES.map((stage) => {
                      const isSelected = selectedStageStep === stage.step;
                      const isActive = stage.status === 'Active';
                      const isDone = stage.status === 'Complete';
                      return (
                        <button
                          key={stage.step}
                          type="button"
                          data-active={isSelected ? 'true' : 'false'}
                          aria-pressed={isSelected}
                          onClick={(e) => {
                            triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                            setSelectedStageStep((prev) =>
                              prev === stage.step ? null : stage.step
                            );
                          }}
                          className="research-stage-btn px-4 py-3.5 focus-visible:ring-2 focus-visible:ring-[#9D1763] focus-visible:outline-none"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num tabular-nums text-[13.5px] font-extrabold text-[#9D1763]">
                              STAGE {stage.step}
                            </span>
                            <span
                              className={`font-mono-num text-xs font-extrabold uppercase ${
                                isActive
                                  ? 'text-[#9D1763]'
                                  : isDone
                                    ? 'text-[#14594B]'
                                    : 'text-[#5A426E]'
                              }`}
                            >
                              {stage.status}
                            </span>
                          </div>
                          <p className="font-display mt-1 text-[16px] leading-snug font-semibold italic text-[#190E23]">
                            {stage.label}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Contextual Stage Note Revealed on Click */}
                  {activeStage && (
                    <p className="pixel-reveal mt-3 rounded-xl border border-[#9D1763]/20 bg-white/75 px-4 py-2.5 text-[14.5px] leading-relaxed text-[#291B36]">
                      <strong className="font-display italic text-[#9D1763]">
                        {activeStage.label} ({activeStage.status}):
                      </strong>{' '}
                      {activeStage.detail}
                    </p>
                  )}
                </div>
              </div>

              {/* Centered Full-Span Continuous vs. Discrete Lens & Animated SVG Plot */}
              <div className="flex flex-col gap-4 rounded-2xl border border-[#190E23]/15 bg-white/80 p-5 shadow-inner sm:p-6 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-display text-base font-semibold italic tracking-[-0.01em] text-[#4C3260]">
                    Paper Finding Visualization
                  </span>

                  <div className="inline-flex rounded-xl border border-[#190E23]/20 bg-[#EFE1EC] p-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                        setPaperLens('continuous');
                      }}
                      className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                        paperLens === 'continuous'
                          ? 'bg-[#1E1035] text-[#FFFDF8] shadow-md'
                          : 'text-[#3B264C] hover:bg-white/60 hover:text-[#190E23]'
                      }`}
                    >
                      Continuous
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', '#60A5FA');
                        setPaperLens('discrete');
                      }}
                      className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                        paperLens === 'discrete'
                          ? 'bg-[#1E1035] text-[#FFFDF8] shadow-md'
                          : 'text-[#3B264C] hover:bg-white/60 hover:text-[#190E23]'
                      }`}
                    >
                      Discrete
                    </button>
                  </div>
                </div>

                {/* Centered Full-Width Animated SVG Plot with Crisp Centered Labels */}
                <div className="flex flex-1 items-center justify-center rounded-2xl border border-[#F5C76B]/35 bg-[#150E26] px-4 py-4 text-white shadow-[inset_0_0_28px_rgba(255,138,210,0.12)] sm:px-5 sm:py-5">
                  {paperLens === 'continuous' ? (
                    <svg
                      viewBox="0 0 560 206"
                      className="block h-auto w-full max-h-[235px]"
                      aria-hidden="true"
                    >
                      {/* Centered coordinate rules */}
                      <line x1="36" y1="146" x2="524" y2="146" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
                      <line x1="36" y1="92" x2="524" y2="92" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="4 4" />
                      <line x1="36" y1="36" x2="36" y2="148" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />

                      {/* Non-convex loss contour */}
                      <path
                        d="M 42 46 C 122 152, 204 156, 280 94 C 354 36, 434 140, 518 48"
                        fill="none"
                        stroke="rgba(255, 138, 210, 0.44)"
                        strokeWidth="3.2"
                      />
                      {/* Active continuous optimization path */}
                      <path
                        id="continuousTrajectory"
                        d="M 58 64 C 146 134, 224 126, 304 82 C 374 44, 444 96, 502 58"
                        fill="none"
                        stroke="#F5C76B"
                        strokeWidth="3.8"
                        strokeLinecap="round"
                        className="research-svg-pulse"
                      />
                      <circle cx="60" cy="66" r="6.5" fill="#FF8AD2" />
                      <circle cx="198" cy="114" r="6.5" fill="#F5C76B" />
                      <circle cx="304" cy="82" r="8" fill="#34D399" />
                      <circle cx="502" cy="58" r="6.5" fill="#FF8AD2" />

                      {resolvedMotion && (
                        <circle r="6" fill="#FFFFFF" stroke="#FF8AD2" strokeWidth="2.2">
                          <animateMotion
                            dur="4.4s"
                            repeatCount="indefinite"
                            path="M 58 64 C 146 134, 224 126, 304 82 C 374 44, 444 96, 502 58"
                          />
                        </circle>
                      )}

                      <text x="50" y="26" fill="#FFD6EE" fontSize="14.5" fontWeight="700" fontFamily="monospace">
                        L(θ) Loss Surface
                      </text>
                      <text x="520" y="26" textAnchor="end" fill="#FDE68A" fontSize="13.5" fontWeight="600" fontFamily="monospace">
                        Smooth Curvature Relaxation
                      </text>
                      <text x="304" y="58" textAnchor="middle" fill="#6EE7B7" fontSize="14.5" fontWeight="700" fontFamily="monospace">
                        Global Basin θ*
                      </text>
                      <text x="280" y="186" textAnchor="middle" fill="#FCE7F3" fontSize="14.5" fontWeight="700" fontFamily="monospace">
                        Continuous: ∇L(θ) Gradient Descent &amp; Hessian Curvature
                      </text>
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 560 206"
                      className="block h-auto w-full max-h-[235px]"
                      aria-hidden="true"
                    >
                      {/* Combinatorial lattice grid */}
                      <line x1="72" y1="60" x2="208" y2="96" stroke="#F5C76B" strokeWidth="3.5" className="research-svg-pulse" />
                      <line x1="72" y1="132" x2="208" y2="96" stroke="rgba(147,197,253,0.44)" strokeWidth="2.2" />
                      <line x1="208" y1="96" x2="352" y2="58" stroke="#F5C76B" strokeWidth="3.5" className="research-svg-pulse" />
                      <line x1="208" y1="96" x2="352" y2="134" stroke="rgba(147,197,253,0.4)" strokeWidth="2.2" />
                      <line x1="352" y1="58" x2="488" y2="94" stroke="#FF8AD2" strokeWidth="3.5" className="research-svg-pulse" />
                      <line x1="352" y1="134" x2="488" y2="94" stroke="rgba(147,197,253,0.38)" strokeWidth="2.2" />

                      <circle cx="72" cy="60" r="7" fill="#93C5FD" />
                      <circle cx="72" cy="132" r="7" fill="#93C5FD" />
                      <circle cx="208" cy="96" r="8" fill="#F5C76B" />
                      <circle cx="352" cy="58" r="8" fill="#FF8AD2" />
                      <circle cx="352" cy="134" r="7" fill="#93C5FD" />
                      <circle cx="488" cy="94" r="8.5" fill="#34D399" />

                      {resolvedMotion && (
                        <circle r="6" fill="#FFFFFF" stroke="#F5C76B" strokeWidth="2.2">
                          <animateMotion
                            dur="3.6s"
                            repeatCount="indefinite"
                            path="M 72 60 L 208 96 L 352 58 L 488 94"
                          />
                        </circle>
                      )}

                      <text x="280" y="26" textAnchor="middle" fill="#FDE68A" fontSize="14.5" fontWeight="700" fontFamily="monospace">
                        Combinatorial Branch-and-Bound Lattice
                      </text>
                      <text x="488" y="68" textAnchor="middle" fill="#6EE7B7" fontSize="14.5" fontWeight="700" fontFamily="monospace">
                        Exact S*
                      </text>
                      <text x="280" y="186" textAnchor="middle" fill="#E0EDFF" fontSize="14.5" fontWeight="700" fontFamily="monospace">
                        Discrete: Integer Bounds ℤⁿ &amp; Subset Selection
                      </text>
                    </svg>
                  )}
                </div>

                <p className="text-[15.5px] leading-relaxed text-[#2D1F3C]">
                  {paperLens === 'continuous'
                    ? 'Evaluating first-order adaptive momentum, smooth non-convex escape behavior, and continuous relaxations across real tabular & deep learning loss surfaces.'
                    : 'Benchmarking combinatorial subset formulations, integer gap bounds, and where discrete structure avoids relaxation drift in outlier & feature selection.'}
                </p>

                {onAskBotAboutResearch && (
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                      onAskBotAboutResearch(
                        'Optimization in Machine Learning Research Paper',
                        'Tell me about Tarun’s research paper in progress on Discrete & Continuous Optimization in Machine Learning and what experimental questions he is testing.'
                      );
                    }}
                    className="btn-sensei-plum shape-kintsugi btn-shimmer-sweep w-full py-3 text-[15px]"
                  >
                    Ask {botName} about the Optimization Paper →
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* =================================================================
              LUMINOUS SAKURA-GOLD TRACK FILTER BAR & LARGE COUNTER CAPTION
             ================================================================= */}
          <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="research-filter-dock">
              {TRACK_FILTERS.map((tab) => {
                const count =
                  tab.id === 'all'
                    ? interests.length
                    : interests.filter(
                        (item) => (FOLIO_META[item.id]?.track ?? 'systems') === tab.id
                      ).length;
                const active = activeTrack === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-active={active ? 'true' : 'false'}
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#F5C76B');
                      setActiveTrack(tab.id);
                    }}
                    className="research-filter-tab"
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            <p className="font-display text-[15.5px] font-medium italic tracking-[-0.008em] text-[#2A173B] dark:text-[#F4E6F9]">
              Showing{' '}
              <span className="font-mono-num not-italic font-extrabold text-[#9D1763] dark:text-[#F5C76B]">
                {filteredInterests.length}
              </span>{' '}
              of{' '}
              <span className="font-mono-num not-italic font-extrabold text-[#9D1763] dark:text-[#F5C76B]">
                {interests.length}
              </span>{' '}
              research folios · Click any card to inspect
            </p>
          </div>

          {/* =================================================================
              SYMMETRICAL 2-COLUMN INDEPENDENT STACKS (NO BLANK VERTICAL GAPS)
             ================================================================= */}
          <div className="mt-7 flex flex-col gap-7 md:hidden">
            {filteredInterests.map((item) => renderFolioCard(item))}
          </div>

          <div className="mt-7 hidden md:grid md:grid-cols-2 md:items-start md:gap-7">
            <div className="flex flex-col gap-7">
              {filteredInterests
                .filter((_, idx) => idx % 2 === 0)
                .map((item) => renderFolioCard(item))}
            </div>
            <div className="flex flex-col gap-7">
              {filteredInterests
                .filter((_, idx) => idx % 2 === 1)
                .map((item) => renderFolioCard(item))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
