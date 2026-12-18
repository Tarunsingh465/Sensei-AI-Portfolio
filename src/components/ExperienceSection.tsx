import React, { useState } from 'react';
import type { CertificationItem, ExperienceItem, ProfileMeta } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { HeroChapterHeader } from './ChapterMarker';
import { PixelSakuraBranch, SakuraFallCanvas } from './SakuraArt';

interface ExperienceSectionProps {
  experience: ExperienceItem[];
  certifications: CertificationItem[];
  meta: ProfileMeta;
  botName: string;
  motionOn?: boolean;
  fxOn?: boolean;
  isDark?: boolean;
  onAskBotAboutExperience: (item: ExperienceItem) => void;
}

type BlossomStage = 'bloom' | 'opening' | 'bud';

interface RoleConfig {
  toneClass: string;
  waveHex: string;
  rightDate: string;
  kanjiMark: string;
  eraLabel: string;
  blossomStage: BlossomStage;
  stageTag: string;
  aiFocusTitle: string;
  aiFocusDetail: string;
}

const ROLE_CONFIG: Record<string, RoleConfig> = {
  'exp-alphainfo': {
    toneClass: 'pearl-tone-rose',
    waveHex: '#FF9AD5',
    rightDate: 'Aug 2026 – Present',
    kanjiMark: '咲',
    eraLabel: 'Engineering & Math Kernels',
    blossomStage: 'bloom',
    stageTag: 'Full Bloom',
    aiFocusTitle: 'Vectorized Math & ML Kernels',
    aiFocusDetail:
      'Builds low-level linear algebra, matrix decomposition, and vectorized NumPy habits crucial for training fast ML pipelines and custom optimization kernels.',
  },
  'exp-alfido': {
    toneClass: 'pearl-tone-azure',
    waveHex: '#60A5FA',
    rightDate: 'May 2026 – July 2026',
    kanjiMark: '実',
    eraLabel: 'Applied Predictive Modeling',
    blossomStage: 'opening',
    stageTag: 'Opening Blossom',
    aiFocusTitle: 'Tabular Modeling & Validation',
    aiFocusDetail:
      'Sharpens production tabular data discipline—from IQR anomaly detection and feature crafting to regression benchmarking on noisy multi-segment datasets.',
  },
  'edu-ips': {
    toneClass: 'pearl-tone-jade',
    waveHex: '#34D399',
    rightDate: '2023 – 2027',
    kanjiMark: '学',
    eraLabel: 'B.Tech CS (Data Science)',
    blossomStage: 'bud',
    stageTag: 'Rooted Foundation',
    aiFocusTitle: 'Statistical & Deep AI Systems',
    aiFocusDetail:
      'Establishes rigorous theory in probability, convex optimization, neural architectures, and reliable data systems engineering from first principles.',
  },
};

const CERT_THEMES: Record<string, { code: string; sealKanji: string }> = {
  'cert-1': { code: 'PY', sealKanji: '桜' },
  'cert-2': { code: 'SQL', sealKanji: '匠' },
  'cert-3': { code: 'JP', sealKanji: '言' },
  'cert-4': { code: 'VP', sealKanji: '詩' },
};

/**
 * Crisp 5x5 Pixel-Art Sakura Timeline Growth Icons
 */
const PixelBlossomNodeIcon: React.FC<{
  stage: BlossomStage;
  highlighted: boolean;
}> = ({ stage, highlighted }) => {
  const petal = highlighted ? '#FF8AD2' : '#F3ACF0';
  const bright = '#FFD6EE';
  const center = '#F5C76B';
  const leaf = '#34D399';

  if (stage === 'bud') {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 5 5"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="2" y="0" width="1" height="1" fill={bright} />
        <rect x="1" y="1" width="1" height="1" fill={petal} />
        <rect x="2" y="1" width="1" height="1" fill={petal} />
        <rect x="3" y="1" width="1" height="1" fill={petal} />
        <rect x="0" y="2" width="1" height="1" fill={leaf} />
        <rect x="2" y="2" width="1" height="1" fill={center} />
        <rect x="4" y="2" width="1" height="1" fill={leaf} />
        <rect x="1" y="3" width="1" height="1" fill={leaf} />
        <rect x="2" y="3" width="1" height="1" fill={leaf} />
        <rect x="3" y="3" width="1" height="1" fill={leaf} />
        <rect x="2" y="4" width="1" height="1" fill={leaf} />
      </svg>
    );
  }

  if (stage === 'opening') {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 5 5"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="1" y="0" width="1" height="1" fill={petal} />
        <rect x="3" y="0" width="1" height="1" fill={petal} />
        <rect x="0" y="1" width="1" height="1" fill={bright} />
        <rect x="2" y="1" width="1" height="1" fill={petal} />
        <rect x="4" y="1" width="1" height="1" fill={bright} />
        <rect x="1" y="2" width="1" height="1" fill={petal} />
        <rect x="2" y="2" width="1" height="1" fill={center} />
        <rect x="3" y="2" width="1" height="1" fill={petal} />
        <rect x="1" y="3" width="1" height="1" fill={leaf} />
        <rect x="2" y="3" width="1" height="1" fill={petal} />
        <rect x="3" y="3" width="1" height="1" fill={leaf} />
        <rect x="2" y="4" width="1" height="1" fill={leaf} />
      </svg>
    );
  }

  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="2" y="0" width="1" height="1" fill={bright} />
      <rect x="1" y="1" width="1" height="1" fill={petal} />
      <rect x="2" y="1" width="1" height="1" fill={petal} />
      <rect x="3" y="1" width="1" height="1" fill={petal} />
      <rect x="0" y="2" width="1" height="1" fill={bright} />
      <rect x="1" y="2" width="1" height="1" fill={petal} />
      <rect x="2" y="2" width="1" height="1" fill={center} />
      <rect x="3" y="2" width="1" height="1" fill={petal} />
      <rect x="4" y="2" width="1" height="1" fill={bright} />
      <rect x="1" y="3" width="1" height="1" fill={petal} />
      <rect x="3" y="3" width="1" height="1" fill={petal} />
      <rect x="1" y="4" width="1" height="1" fill={bright} />
      <rect x="3" y="4" width="1" height="1" fill={bright} />
    </svg>
  );
};

/**
 * Corner Pixelated Pink Sakura Blossom SVG used when a Washi Letter is clicked/lit
 */
const CornerPixelSakuraFlower: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 5 5"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <rect x="2" y="0" width="1" height="1" fill="#FFD6EE" />
    <rect x="1" y="1" width="1" height="1" fill="#FF7EC8" />
    <rect x="2" y="1" width="1" height="1" fill="#FF9AD5" />
    <rect x="3" y="1" width="1" height="1" fill="#FF7EC8" />
    <rect x="0" y="2" width="1" height="1" fill="#FFD6EE" />
    <rect x="1" y="2" width="1" height="1" fill="#FF9AD5" />
    <rect x="2" y="2" width="1" height="1" fill="#FFE07D" />
    <rect x="3" y="2" width="1" height="1" fill="#FF9AD5" />
    <rect x="4" y="2" width="1" height="1" fill="#FFD6EE" />
    <rect x="1" y="3" width="1" height="1" fill="#FF7EC8" />
    <rect x="3" y="3" width="1" height="1" fill="#FF7EC8" />
    <rect x="1" y="4" width="1" height="1" fill="#FFD6EE" />
    <rect x="3" y="4" width="1" height="1" fill="#FFD6EE" />
  </svg>
);

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({
  experience,
  certifications,
  meta,
  botName,
  motionOn,
  fxOn,
  isDark,
  onAskBotAboutExperience,
}) => {
  // All three milestones stay collapsed by default; users can expand cards, nodes, or plaques individually
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  // Tracks which Aged Washi Parchment Letters are clicked & surrounded by glowing sakura flowers
  const [litLetterIds, setLitLetterIds] = useState<string[]>([]);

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

  const allExpanded =
    experience.length > 0 &&
    experience.every((item) => expandedIds.includes(item.id));

  const toggleMilestone = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllMilestones = () => {
    if (allExpanded) {
      setExpandedIds([]);
    } else {
      setExpandedIds(experience.map((item) => item.id));
    }
  };

  const toggleWashiLetter = (
    certId: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
    setLitLetterIds((prev) =>
      prev.includes(certId) ? prev.filter((id) => id !== certId) : [...prev, certId]
    );
  };

  const handleSurfacePointerMove = (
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
      el.style.setProperty('--rx', `${(-ny * 4).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(nx * 4).toFixed(2)}deg`);
    }
  };

  const resetSurfacePointer = (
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

  const renderPearlMilestoneCard = (item: ExperienceItem, idx: number) => {
    const cfg = ROLE_CONFIG[item.id] ?? {
      toneClass: 'pearl-tone-rose',
      waveHex: '#FF9AD5',
      rightDate: item.period,
      kanjiMark: '歴',
      eraLabel: item.category,
      blossomStage: 'bloom' as BlossomStage,
      stageTag: 'Milestone',
      aiFocusTitle: 'AI & Data Science Foundations',
      aiFocusDetail: item.highlights.join(' · '),
    };
    const isExpanded = expandedIds.includes(item.id);

    return (
      <article
        onMouseMove={(e) => handleSurfacePointerMove(e, true)}
        onMouseLeave={(e) => resetSurfacePointer(e, true)}
        data-expanded={isExpanded ? 'true' : 'false'}
        className={`pearl-story-card ${cfg.toneClass}`}
      >
        <span aria-hidden="true" className="pearl-rim-top" />

        <div className="relative z-10 p-5 sm:p-6">
          {/* Clickable Story Card Header (Expands on Closed Click, Collapses on Open Click) */}
          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
              toggleMilestone(item.id);
            }}
            className="group flex w-full cursor-pointer flex-col gap-3 text-left sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0">
              {/* Enlarged Readable 15px–16px Index & Period Kicker */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span
                  className="font-mono-num text-[15px] font-extrabold tracking-[0.09em] uppercase sm:text-base"
                  style={{ color: 'var(--pearl-accent)' }}
                >
                  0{idx + 1} ·{' '}
                  {item.category === 'experience' ? 'Experience' : 'Education'}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full opacity-75"
                  style={{ backgroundColor: 'var(--pearl-accent)' }}
                />
                <span className="font-ui text-[15px] font-bold text-[#382B45] sm:text-base">
                  {item.period}
                </span>
              </div>

              <h3 className="font-display mt-2 text-xl leading-snug font-semibold tracking-[-0.018em] text-[#191022] transition-colors group-hover:text-[#8B1551] sm:text-[1.42rem]">
                {item.title}{' '}
                <span
                  className="font-editorial-italic"
                  style={{ color: 'var(--pearl-accent)' }}
                >
                  — {item.org}
                </span>
              </h3>
            </div>

            {/* Right Side: Stylized Start–End Date & True Collapse/Inspect Action */}
            <div className="flex shrink-0 flex-row items-center gap-3 sm:flex-col sm:items-end sm:gap-2">
              <span
                className="font-display text-lg font-semibold italic tracking-[-0.01em] whitespace-nowrap sm:text-[1.28rem]"
                style={{ color: 'var(--pearl-accent)' }}
              >
                {cfg.rightDate}
              </span>

              <span
                aria-hidden="true"
                className={`shape-kintsugi font-mono-num border-[1.5px] px-3 py-1 text-xs font-extrabold tracking-wider uppercase transition-all duration-200 ${
                  isExpanded
                    ? 'border-[#1E1035] bg-[#1E1035] text-[#FFFDF8] shadow-[0_4px_14px_rgba(30,16,53,0.28)]'
                    : 'border-[#1E1035]/25 bg-white/75 text-[#191022] group-hover:border-[#8B1551] group-hover:text-[#8B1551]'
                }`}
              >
                {isExpanded ? 'Collapse −' : 'Inspect +'}
              </span>
            </div>
          </button>

          {/* Expandable Story Drawer: AI & Data Science Milestone + Contributions */}
          {isExpanded && (
            <div className="pixel-reveal mt-5 space-y-5 border-t border-[#14111D]/12 pt-5">
              <div
                className="rounded-2xl p-4 sm:p-5"
                style={{
                  background: 'var(--pearl-impact)',
                  border: '1px solid var(--pearl-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className="font-mono-num text-xs font-extrabold tracking-[0.14em] uppercase"
                    style={{ color: 'var(--pearl-accent)' }}
                  >
                    AI &amp; Data Science Milestone
                  </p>
                  <span className="font-mono-num text-xs font-bold text-[#4B435D]">
                    {cfg.stageTag}
                  </span>
                </div>

                <h4 className="font-display mt-1.5 text-lg font-semibold text-[#14111D]">
                  {cfg.aiFocusTitle}
                </h4>

                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#2C253B]">
                  {cfg.aiFocusDetail}
                </p>

                <p className="mt-3 border-t border-[#14111D]/10 pt-2.5 font-mono-num text-xs font-bold text-[#4A415D]">
                  {item.highlights.join(' · ')}
                </p>
              </div>

              <div>
                <p
                  className="font-mono-num text-xs font-extrabold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--pearl-accent)' }}
                >
                  {item.category === 'experience'
                    ? 'Key Engineering Contributions'
                    : 'Academic & Curriculum Highlights'}
                </p>
                <ul className="mt-2.5 divide-y divide-[#14111D]/10">
                  {item.bullets.map((bullet, bIdx) => (
                    <li
                      key={bIdx}
                      className="flex items-baseline gap-3.5 py-2.5 text-[14.5px] leading-relaxed text-[#1A1626] first:pt-1.5 last:pb-0"
                    >
                      <span
                        className="font-mono-num shrink-0 text-xs font-extrabold"
                        style={{ color: 'var(--pearl-accent)' }}
                      >
                        0{bIdx + 1}
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#191022]/12 pt-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
                    onAskBotAboutExperience(item);
                  }}
                  className="btn-sensei-plum shape-kintsugi btn-shimmer-sweep"
                >
                  Ask {botName} about this role →
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
                    toggleMilestone(item.id);
                  }}
                  className="font-mono-num cursor-pointer rounded-xl border-[1.5px] border-[#1E1035]/25 bg-white/80 px-3.5 py-2 text-xs font-bold text-[#191022] transition-colors hover:border-[#8B1551] hover:text-[#8B1551]"
                >
                  Close −
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <section id="experience" className="experience-sakura-plane studio-sec">
      {/* Subtle Drifting Pixelated Pink Sakura Blossoms */}
      <SakuraFallCanvas
        active={resolvedFx}
        density="portrait"
        darkBg={resolvedDark}
        className="opacity-70"
      />

      {/* Overhanging Pixelated Sakura Branch Corner Motif */}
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
          {/* Bold Horizontal 04 EXPERIENCE AND EDUCATION Chapter Header */}
          <HeroChapterHeader
            english="EXPERIENCE AND EDUCATION"
            kanji="歴"
            number="04"
            meaning="Journey"
            className="mb-5 sm:mb-6"
          />

          {/* Editorial Header Row */}
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <h2 className="t-h1 text-[var(--ink)]">
              Engineering Roles, Internships &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">
                B.Tech
              </em>
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'widget', '#F5C76B');
                  toggleAllMilestones();
                }}
                className="btn-gold-glow shape-kintsugi btn-shimmer-sweep"
              >
                {allExpanded
                  ? `Collapse all (${experience.length}) −`
                  : `Expand all (${experience.length}) +`}
              </button>
              <a
                href={meta.resumeUrl}
                download={meta.resumeFilename}
                className="btn-primary btn-sm shape-kintsugi"
              >
                Resume PDF
              </a>
            </div>
          </div>

          {/* DESKTOP (lg+): Alternating Left-Right Story Cards Around Central Sakura Spine */}
          <div className="relative mt-12 hidden lg:block">
            {/* Central Luminous Vertical Sakura Growth Spine */}
            <div
              aria-hidden="true"
              className="torii-laser-spine pointer-events-none absolute top-4 bottom-4 left-1/2 w-[3px] -translate-x-1/2"
            >
              <span className="torii-laser-pulse" />
            </div>

            <div className="space-y-10">
              {experience.map((item, idx) => {
                const isLeft = idx % 2 === 0;
                const isExpanded = expandedIds.includes(item.id);
                const cfg = ROLE_CONFIG[item.id] ?? {
                  toneClass: 'pearl-tone-rose',
                  waveHex: '#FF9AD5',
                  rightDate: item.period,
                  kanjiMark: '歴',
                  eraLabel: item.category,
                  blossomStage: 'bloom' as BlossomStage,
                  stageTag: 'Milestone',
                  aiFocusTitle: 'AI & Data Science Foundations',
                  aiFocusDetail: item.highlights.join(' · '),
                };

                const landmarkEcho = (
                  <div
                    className={`flex items-center pt-4 ${
                      isLeft ? 'justify-start pl-3' : 'justify-end pr-3'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      data-active={isExpanded ? 'true' : 'false'}
                      style={{ '--plaque-delay': `${idx * 1.4}s` } as React.CSSProperties}
                      onMouseMove={(e) => handleSurfacePointerMove(e, false)}
                      onMouseLeave={(e) => resetSurfacePointer(e, false)}
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
                        toggleMilestone(item.id);
                      }}
                      className={`timeline-landmark-plaque ${cfg.toneClass} group inline-flex max-w-[360px] cursor-pointer items-center gap-4 px-5 py-4 focus-visible:ring-2 focus-visible:ring-[#F5C76B] focus-visible:outline-none ${
                        isLeft ? 'text-left' : 'flex-row-reverse text-right'
                      }`}
                    >
                      <span
                        className="font-display relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#F5C76B]/45 bg-[#1C1030]/90 text-3xl leading-none font-bold shadow-[inset_0_1px_0_rgba(245,199,107,0.35)] transition-transform duration-200 group-hover:scale-105"
                        style={{ color: 'var(--plaque-kanji)' }}
                      >
                        {cfg.kanjiMark}
                      </span>

                      <div className="relative z-10 min-w-0">
                        <p className="font-mono-num tabular-nums text-[15px] font-extrabold tracking-[0.06em] text-[#8B1551] uppercase dark:text-[#F5C76B]">
                          {cfg.rightDate}
                        </p>
                        <p className="font-display mt-0.5 text-[18px] leading-snug font-semibold tracking-[-0.014em] text-[#1A1124] dark:text-[#FAF3F7]">
                          {cfg.eraLabel}
                        </p>
                        <p className="font-mono-num mt-1 text-xs font-bold text-[#4C385C] dark:text-[#D5C3DF]">
                          {isExpanded ? 'Expanded · Click to close −' : 'Click to inspect +'}
                        </p>
                      </div>
                    </button>
                  </div>
                );

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-[minmax(0,1fr)_80px_minmax(0,1fr)] items-start"
                  >
                    <div className={isLeft ? 'pr-3' : ''}>
                      {isLeft ? renderPearlMilestoneCard(item, idx) : landmarkEcho}
                    </div>

                    {/* Central Interactive Pixel Sakura Blossom Node & Connector Branch */}
                    <div className="relative flex flex-col items-center pt-5">
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-[40px] h-[2px] w-10 ${
                          isLeft ? 'left-0' : 'right-0'
                        }`}
                        style={{
                          background: `linear-gradient(${
                            isLeft ? '90deg' : '270deg'
                          }, ${cfg.waveHex}, transparent)`,
                        }}
                      />

                      <button
                        type="button"
                        aria-label={`Toggle ${item.title} timeline milestone`}
                        onClick={(e) => {
                          triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
                          toggleMilestone(item.id);
                        }}
                        className={`relative z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border-2 transition-all duration-300 ${
                          isExpanded
                            ? 'scale-115 border-[#FF8AD2] bg-[#161838] shadow-[0_0_24px_rgba(255,138,210,0.72)]'
                            : 'border-[var(--shoji-hairline-strong)] bg-[var(--surface-elevated)] hover:scale-105 hover:border-[#FF8AD2]'
                        }`}
                      >
                        <PixelBlossomNodeIcon
                          stage={cfg.blossomStage}
                          highlighted={isExpanded}
                        />
                      </button>
                    </div>

                    <div className={!isLeft ? 'pl-3' : ''}>
                      {!isLeft ? renderPearlMilestoneCard(item, idx) : landmarkEcho}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* MOBILE & TABLET (< lg): Crisp Left Sakura Spine + Frosted Pearl-Ivory Story Cards */}
          <div className="relative mt-10 pl-10 sm:pl-12 lg:hidden">
            <div
              aria-hidden="true"
              className="torii-laser-spine pointer-events-none absolute top-4 bottom-4 left-[15px] w-[2.5px] sm:left-[19px]"
            >
              <span className="torii-laser-pulse" />
            </div>

            <div className="space-y-6">
              {experience.map((item, idx) => {
                const isExpanded = expandedIds.includes(item.id);
                const cfg = ROLE_CONFIG[item.id] ?? {
                  waveHex: '#FF9AD5',
                  blossomStage: 'bloom' as BlossomStage,
                };

                return (
                  <div key={item.id} className="relative">
                    <button
                      type="button"
                      aria-label={`Toggle ${item.title} milestone`}
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
                        toggleMilestone(item.id);
                      }}
                      className={`absolute top-6 -left-[37px] z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 transition-all duration-300 sm:-left-[43px] ${
                        isExpanded
                          ? 'scale-110 border-[#FF8AD2] bg-[#161838] shadow-[0_0_20px_rgba(255,138,210,0.65)]'
                          : 'border-[var(--shoji-hairline-strong)] bg-[var(--surface-elevated)]'
                      }`}
                    >
                      <PixelBlossomNodeIcon
                        stage={cfg.blossomStage}
                        highlighted={isExpanded}
                      />
                    </button>

                    {renderPearlMilestoneCard(item, idx)}
                  </div>
                );
              })}
            </div>
          </div>

          {/* CERTIFICATIONS & ACHIEVEMENTS — 4 AGED WASHI PARCHMENT LETTERS WITH CLICKABLE GLOWING SAKURA WAX SEALS */}
          <div className="mt-16">
            <div className="mb-6 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rotate-45 bg-[var(--kintsugi)] shadow-[0_0_10px_var(--kintsugi)]"
              />
              <h3 className="font-display text-2xl font-semibold tracking-[-0.018em] text-[var(--ink)]">
                Certifications &amp; Achievements
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {certifications.map((cert) => {
                const ct = CERT_THEMES[cert.id] ?? { code: '01', sealKanji: '桜' };
                const isLit = litLetterIds.includes(cert.id);

                return (
                  <button
                    key={cert.id}
                    type="button"
                    aria-pressed={isLit}
                    data-lit={isLit ? 'true' : 'false'}
                    onClick={(e) => toggleWashiLetter(cert.id, e)}
                    className="washi-letter-card group flex h-full cursor-pointer flex-col justify-between p-6 pt-8 text-left focus-visible:ring-2 focus-visible:ring-[var(--rose)] focus-visible:outline-none"
                  >
                    {/* Folded Parchment Envelope Top V-Flap Crease */}
                    <span aria-hidden="true" className="washi-envelope-flap" />

                    {/* Corner Pixelated Sakura Flowers that Glow Brightly Around the Letter When Clicked */}
                    <span
                      aria-hidden="true"
                      className="washi-sakura-orbit -top-3.5 -left-3.5"
                      style={{ '--sakura-delay': '0s' } as React.CSSProperties}
                    >
                      <CornerPixelSakuraFlower size={28} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="washi-sakura-orbit -top-3 -right-3"
                      style={{ '--sakura-delay': '0.45s' } as React.CSSProperties}
                    >
                      <CornerPixelSakuraFlower size={24} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="washi-sakura-orbit -bottom-3 -left-3"
                      style={{ '--sakura-delay': '0.85s' } as React.CSSProperties}
                    >
                      <CornerPixelSakuraFlower size={24} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="washi-sakura-orbit -right-3.5 -bottom-3.5"
                      style={{ '--sakura-delay': '1.25s' } as React.CSSProperties}
                    >
                      <CornerPixelSakuraFlower size={28} />
                    </span>

                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono-num text-xs font-extrabold tracking-[0.16em] text-[#9D1763] uppercase">
                            {ct.code} · SEALED LETTER
                          </span>
                          <p className="font-ui mt-0.5 text-[11px] font-bold tracking-wider text-[#6E5341] uppercase">
                            {cert.org}
                          </p>
                        </div>

                        {/* Interactive Sakura Crimson Wax Seal Stamp */}
                        <span aria-hidden="true" className="washi-wax-seal shrink-0">
                          <span className="font-display text-base font-bold text-[#FFF5F9] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                            {ct.sealKanji}
                          </span>
                        </span>
                      </div>

                      <h4 className="font-display mt-4 text-[1.18rem] leading-snug font-semibold tracking-[-0.015em] text-[#241913] transition-colors group-hover:text-[#9D1763]">
                        {cert.title}
                      </h4>
                    </div>

                    <div className="relative z-10 mt-5 border-t border-dashed border-[#8A5C36]/30 pt-3">
                      <p className="text-sm leading-relaxed text-[#4E3B2F]">
                        {cert.detail}
                      </p>
                      <p className="font-mono-num mt-2.5 text-[11px] font-extrabold tracking-wider text-[#9D1763] uppercase">
                        {isLit ? '✿ Sakura Seal Lit' : 'Hover or Click to Lock Seal ✿'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
