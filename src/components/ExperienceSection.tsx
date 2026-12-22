import React, { useEffect, useRef, useState } from 'react';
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
  crestYear: string;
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
    crestYear: '2026',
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
    crestYear: '2026',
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
    crestYear: '2023–27',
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
  // All three milestones stay collapsed by default; users can expand cards, nodes, or crests individually
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  // Tracks which Aged Washi Parchment Letters are clicked & surrounded by glowing sakura flowers
  const [litLetterIds, setLitLetterIds] = useState<string[]>([]);

  // Live-measured SVG zigzag spine connecting alternating desktop blossom nodes diagonally
  const timelineWrapRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [zigzagPath, setZigzagPath] = useState<{ d: string; w: number; h: number }>({
    d: '',
    w: 0,
    h: 0,
  });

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

  useEffect(() => {
    const wrap = timelineWrapRef.current;
    if (!wrap) return;
    let rafId = 0;

    const measureZigzag = () => {
      rafId = 0;
      const wrapEl = timelineWrapRef.current;
      if (!wrapEl) return;
      const wrapRect = wrapEl.getBoundingClientRect();
      if (wrapRect.width < 10 || wrapRect.height < 10) return;

      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < experience.length; i++) {
        const node = nodeRefs.current[i];
        if (!node) continue;
        const r = node.getBoundingClientRect();
        pts.push({
          x: Math.round(r.left - wrapRect.left + r.width / 2),
          y: Math.round(r.top - wrapRect.top + r.height / 2),
        });
      }
      if (pts.length === 0) return;

      const first = pts[0];
      const last = pts[pts.length - 1];
      let d = `M ${first.x} ${Math.max(0, first.y - 38)} L ${first.x} ${first.y}`;
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const midY = Math.round((prev.y + curr.y) / 2);
        const shoulderOffset = 28;
        // Sculpted diagonal zigzag with crisp chamfered shoulder steps
        d += ` L ${prev.x} ${Math.min(midY, prev.y + shoulderOffset)}`;
        d += ` L ${curr.x} ${Math.max(midY, curr.y - shoulderOffset)}`;
        d += ` L ${curr.x} ${curr.y}`;
      }
      d += ` L ${last.x} ${Math.min(Math.round(wrapRect.height), last.y + 48)}`;

      const nextW = Math.round(wrapRect.width);
      const nextH = Math.round(wrapRect.height);
      setZigzagPath((prev) =>
        prev.d === d && prev.w === nextW && prev.h === nextH
          ? prev
          : { d, w: nextW, h: nextH }
      );
    };

    const scheduleMeasure = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(measureZigzag);
    };

    scheduleMeasure();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMeasure)
        : null;
    ro?.observe(wrap);
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    const settleTimer = window.setTimeout(scheduleMeasure, 280);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [experience, expandedIds]);

  const handleSurfacePointerMove = (
    e: React.MouseEvent<HTMLElement>,
    withTilt = true,
    maxTiltDeg = 8.5,
    disabled = false
  ) => {
    if (!resolvedMotion || disabled) return;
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
      el.style.setProperty('--rx', `${(-ny * maxTiltDeg * 2).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(nx * maxTiltDeg * 2).toFixed(2)}deg`);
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

  const renderPearlMilestoneCard = (
    item: ExperienceItem,
    idx: number,
    side: 'left' | 'right' = idx % 2 === 0 ? 'left' : 'right'
  ) => {
    const cfg = ROLE_CONFIG[item.id] ?? {
      toneClass: 'pearl-tone-rose',
      waveHex: '#FF9AD5',
      rightDate: item.period,
      crestYear: item.period.split('–')[0]?.trim() || item.period,
      kanjiMark: '歴',
      eraLabel: item.category,
      blossomStage: 'bloom' as BlossomStage,
      stageTag: 'Milestone',
      aiFocusTitle: 'AI & Data Science Foundations',
      aiFocusDetail: item.highlights.join(' · '),
    };
    const isExpanded = expandedIds.includes(item.id);
    const sideClass = side === 'left' ? 'exp-chamfer-left' : 'exp-chamfer-right';

    return (
      <div
        className={`exp-chamfer-stage ${cfg.toneClass} ${sideClass}`}
        data-expanded={isExpanded ? 'true' : 'false'}
        onMouseMove={(e) => handleSurfacePointerMove(e, true, 8.5, isExpanded)}
        onMouseLeave={(e) => resetSurfacePointer(e, true)}
      >
        <article
          data-expanded={isExpanded ? 'true' : 'false'}
          className={`exp-chamfer-shell ${sideClass}`}
        >
          <div className={`exp-chamfer-inner ${sideClass}`}>
            <span aria-hidden="true" className="exp-chamfer-slash" />
            <span aria-hidden="true" className="pearl-rim-top" />

            <div className="relative z-10 p-4 sm:p-7">
              {/* Clickable Angled Card Header — Single Date Instance (Zero Repetition) */}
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
                  <div className="flex items-center gap-2.5">
                    <span
                      className="font-mono-num text-[14.5px] font-extrabold tracking-[0.11em] uppercase sm:text-[15.5px]"
                      style={{ color: 'var(--pearl-accent)' }}
                    >
                      0{idx + 1} ·{' '}
                      {item.category === 'experience' ? 'Experience' : 'Education'}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-[2px] w-7 -skew-x-24 opacity-80"
                      style={{ backgroundColor: 'var(--pearl-accent)' }}
                    />
                  </div>

                  <h3 className="font-display mt-2.5 text-[1.35rem] leading-snug font-semibold tracking-[-0.018em] text-[#191022] transition-colors group-hover:text-[#8B1551] sm:text-[1.52rem]">
                    {item.title}{' '}
                    <span
                      className="font-editorial-italic"
                      style={{ color: 'var(--pearl-accent)' }}
                    >
                      — {item.org}
                    </span>
                  </h3>
                </div>

                {/* Right Side: Single Crisp Italic Date & Angled Inspect Action */}
                <div className="flex shrink-0 flex-row items-center gap-3 sm:flex-col sm:items-end sm:gap-2.5">
                  <span
                    className="font-display text-[1.16rem] font-semibold italic tracking-[-0.01em] whitespace-nowrap sm:text-[1.28rem]"
                    style={{ color: 'var(--pearl-accent)' }}
                  >
                    {cfg.rightDate}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`exp-inspect-chip font-mono-num border-[1.5px] px-3.5 py-1.5 text-[11.5px] font-extrabold tracking-[0.1em] uppercase transition-all duration-200 ${
                      isExpanded
                        ? 'border-[#1E1035] bg-[#1E1035] text-[#FFFDF8] shadow-[0_4px_14px_rgba(30,16,53,0.28)]'
                        : 'border-[#1E1035]/28 bg-white/82 text-[#191022] group-hover:border-[#8B1551] group-hover:text-[#8B1551]'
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
          </div>
        </article>
      </div>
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
          <div data-rv="wipe-left" style={{ '--rv-i': 0 } as React.CSSProperties}>
            <HeroChapterHeader
              english="EXPERIENCE AND EDUCATION"
              kanji="歴"
              number="04"
              meaning="Journey"
              className="mb-5 sm:mb-6"
            />
          </div>

          {/* Editorial Header Row */}
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <h2
              data-rv="wipe-up"
              style={{ '--rv-i': 1 } as React.CSSProperties}
              className="t-h1 text-[var(--ink)]"
            >
              Engineering Roles, Internships &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">
                B.Tech
              </em>
            </h2>

            <div
              data-rv="slide-right"
              style={{ '--rv-i': 2 } as React.CSSProperties}
              className="flex flex-wrap items-center gap-2.5"
            >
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

          {/* DESKTOP (lg+): Angled Chamfer Cards Around Sculpted Live-Measured Diagonal Zigzag Spine */}
          <div ref={timelineWrapRef} className="relative mt-14 hidden lg:block">
            {/* Live-Measured Diagonal Zigzag Luminous SVG Spine */}
            {zigzagPath.d && (
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${zigzagPath.w} ${zigzagPath.h}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
              >
                <defs>
                  <linearGradient id="expZigzagGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FF8AD2" />
                    <stop offset="50%" stopColor="#60A5FA" />
                    <stop offset="86%" stopColor="#34D399" />
                    <stop offset="100%" stopColor="#F5C76B" />
                  </linearGradient>
                </defs>
                {/* Wide soft aura trail */}
                <path
                  d={zigzagPath.d}
                  fill="none"
                  stroke="url(#expZigzagGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={resolvedDark ? 0.22 : 0.16}
                />
                {/* Crisp main diagonal zigzag ribbon */}
                <path
                  d={zigzagPath.d}
                  fill="none"
                  stroke="url(#expZigzagGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Traveling comet pulse along diagonal path */}
                {resolvedMotion && (
                  <path
                    d={zigzagPath.d}
                    fill="none"
                    stroke="#FFF4FA"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="exp-zigzag-pulse"
                  />
                )}
              </svg>
            )}

            <div className="relative z-10 space-y-12">
              {experience.map((item, idx) => {
                const isLeft = idx % 2 === 0;
                const isExpanded = expandedIds.includes(item.id);
                const cfg = ROLE_CONFIG[item.id] ?? {
                  toneClass: 'pearl-tone-rose',
                  waveHex: '#FF9AD5',
                  rightDate: item.period,
                  crestYear: item.period.split('–')[0]?.trim() || item.period,
                  kanjiMark: '歴',
                  eraLabel: item.category,
                  blossomStage: 'bloom' as BlossomStage,
                  stageTag: 'Milestone',
                  aiFocusTitle: 'AI & Data Science Foundations',
                  aiFocusDetail: item.highlights.join(' · '),
                };

                const yearCrest = (
                  <div
                    className={`flex items-center pt-5 ${
                      isLeft ? 'justify-start pl-6' : 'justify-end pr-6'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      data-active={isExpanded ? 'true' : 'false'}
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
                        toggleMilestone(item.id);
                      }}
                      className={`exp-year-crest ${cfg.toneClass} group flex cursor-pointer items-center gap-6 py-2 focus-visible:ring-2 focus-visible:ring-[#F5C76B] focus-visible:outline-none ${
                        isLeft ? 'text-left' : 'flex-row-reverse text-right'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="exp-crest-kanji font-display select-none"
                      >
                        {cfg.kanjiMark}
                      </span>

                      <span
                        aria-hidden="true"
                        className="exp-crest-slash"
                      />

                      <div className="min-w-0">
                        <p className="exp-crest-year font-display font-semibold italic leading-none tracking-[-0.03em]">
                          {cfg.crestYear}
                        </p>
                        <p className="mt-2 font-display text-[19px] leading-snug font-medium text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                          {cfg.eraLabel}
                        </p>
                        <p className="font-mono-num mt-1.5 text-[12px] font-bold tracking-[0.09em] text-[var(--ink-muted)] uppercase">
                          {isExpanded ? 'Expanded · Click to close −' : 'Click crest to inspect +'}
                        </p>
                      </div>
                    </button>
                  </div>
                );

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-[minmax(0,1fr)_136px_minmax(0,1fr)] items-start"
                  >
                    <div
                      data-rv={isLeft ? 'slide-left' : 'crest-left'}
                      style={{ '--rv-i': Math.min(idx * 2 + 1, 8) } as React.CSSProperties}
                      className={isLeft ? 'pr-2' : ''}
                    >
                      {isLeft
                        ? renderPearlMilestoneCard(item, idx, 'left')
                        : yearCrest}
                    </div>

                    {/* Offset Zigzag Blossom Node & Angled Diagonal Connector Arm */}
                    <div
                      className={`relative flex flex-col items-center pt-7 ${
                        isLeft ? '-translate-x-7' : 'translate-x-7'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-[50px] h-[2px] w-12 origin-center ${
                          isLeft
                            ? '-left-7 -rotate-12'
                            : '-right-7 rotate-12'
                        }`}
                        style={{
                          background: `linear-gradient(${
                            isLeft ? '90deg' : '270deg'
                          }, ${cfg.waveHex}, transparent)`,
                        }}
                      />

                      <button
                        ref={(el) => {
                          nodeRefs.current[idx] = el;
                        }}
                        type="button"
                        aria-label={`Toggle ${item.title} timeline milestone`}
                        onClick={(e) => {
                          triggerNeuronWaveFromEvent(e, 'widget', cfg.waveHex);
                          toggleMilestone(item.id);
                        }}
                        className={`exp-zigzag-node relative z-20 flex h-12 w-12 cursor-pointer items-center justify-center border-2 transition-all duration-300 ${
                          isExpanded
                            ? 'scale-115 border-[#FF8AD2] bg-[#161838] shadow-[0_0_26px_rgba(255,138,210,0.78)]'
                            : 'border-[var(--shoji-hairline-strong)] bg-[var(--surface-elevated)] hover:scale-110 hover:border-[#FF8AD2]'
                        }`}
                      >
                        <span
                          data-rv="node-pop"
                          style={{ '--rv-i': Math.min(idx * 2 + 1, 8) } as React.CSSProperties}
                          className="-rotate-45 flex items-center justify-center"
                        >
                          <PixelBlossomNodeIcon
                            stage={cfg.blossomStage}
                            highlighted={isExpanded}
                          />
                        </span>
                      </button>
                    </div>

                    <div
                      data-rv={!isLeft ? 'slide-right' : 'crest-right'}
                      style={{ '--rv-i': Math.min(idx * 2 + 2, 9) } as React.CSSProperties}
                      className={!isLeft ? 'pl-2' : ''}
                    >
                      {!isLeft
                        ? renderPearlMilestoneCard(item, idx, 'right')
                        : yearCrest}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* MOBILE & TABLET (< lg): Crisp Left Sakura Spine + Frosted Pearl-Ivory Story Cards */}
          <div className="relative mt-9 pl-9 sm:mt-10 sm:pl-12 lg:hidden">
            <div
              aria-hidden="true"
              className="torii-laser-spine pointer-events-none absolute top-4 bottom-4 left-[13px] w-[2.5px] sm:left-[19px]"
            >
              <span className="torii-laser-pulse" />
            </div>

            <div className="space-y-5 sm:space-y-6">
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
                      className={`absolute top-5 -left-[35px] z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 transition-all duration-300 sm:top-6 sm:-left-[43px] ${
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

                    <div
                      data-rv="slide-right"
                      style={{ '--rv-i': Math.min(idx + 1, 6) } as React.CSSProperties}
                    >
                      {renderPearlMilestoneCard(item, idx)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CERTIFICATIONS & ACHIEVEMENTS — 4 AGED WASHI PARCHMENT LETTERS WITH CLICKABLE GLOWING SAKURA WAX SEALS */}
          <div className="mt-16">
            <div
              data-rv="wipe-left"
              style={{ '--rv-i': 2 } as React.CSSProperties}
              className="mb-6 flex items-center gap-3"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rotate-45 bg-[var(--kintsugi)] shadow-[0_0_10px_var(--kintsugi)]"
              />
              <h3 className="font-display text-2xl font-semibold tracking-[-0.018em] text-[var(--ink)]">
                Certifications &amp; Achievements
              </h3>
            </div>

            <div className="mobile-snap-carousel -mx-4 gap-4 px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
              {certifications.map((cert, cIdx) => {
                const ct = CERT_THEMES[cert.id] ?? { code: '01', sealKanji: '桜' };
                const isLit = litLetterIds.includes(cert.id);
                const dealRot = ['-3.2deg', '2.2deg', '-1.8deg', '3deg'][cIdx % 4];

                return (
                  <div
                    key={cert.id}
                    data-rv="card-deal"
                    className="mobile-snap-slide h-full w-[82vw] max-w-[312px] sm:w-auto sm:max-w-none"
                    style={
                      {
                        '--rv-i': cIdx + 3,
                        '--rv-rot': dealRot,
                      } as React.CSSProperties
                    }
                  >
                  <button
                    type="button"
                    aria-pressed={isLit}
                    data-lit={isLit ? 'true' : 'false'}
                    onMouseMove={(e) => handleSurfacePointerMove(e, true, 5)}
                    onMouseLeave={(e) => resetSurfacePointer(e, true)}
                    onClick={(e) => toggleWashiLetter(cert.id, e)}
                    className="washi-letter-card group flex h-full w-full cursor-pointer flex-col justify-between p-5 pt-7 text-left focus-visible:ring-2 focus-visible:ring-[var(--rose)] focus-visible:outline-none sm:p-6 sm:pt-8"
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
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
