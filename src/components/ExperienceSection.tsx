import React, { useState } from 'react';
import type { CertificationItem, ExperienceItem, ProfileMeta } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import { InlineChapterStamp, VerticalChapterRail } from './ChapterMarker';
import { CursorGlow } from './CursorGlow';

interface ExperienceSectionProps {
  experience: ExperienceItem[];
  certifications: CertificationItem[];
  meta: ProfileMeta;
  botName: string;
  onAskBotAboutExperience: (item: ExperienceItem) => void;
}

const ROLE_STYLES: Record<
  string,
  { accent: string; glow: string; waveHex: string; metric: string; metricLabel: string }
> = {
  'exp-alphainfo': {
    accent: 'var(--rose)',
    glow: 'rgba(255, 154, 213, 0.14)',
    waveHex: '#FF9AD5',
    metric: 'Active',
    metricLabel: 'Aug 2026 – Present',
  },
  'exp-alfido': {
    accent: 'var(--blue)',
    glow: 'rgba(96, 165, 250, 0.14)',
    waveHex: '#60A5FA',
    metric: '0.872 R²',
    metricLabel: '10,683 Flight Records',
  },
  'edu-ips': {
    accent: 'var(--teal)',
    glow: 'rgba(52, 211, 153, 0.14)',
    waveHex: '#34D399',
    metric: '8.3 CGPA',
    metricLabel: 'Expected 2027',
  },
};

const CERT_THEMES: Record<
  string,
  { accent: string; glow: string; waveHex: string; code: string }
> = {
  'cert-1': { accent: 'var(--rose)', glow: 'rgba(255, 154, 213, 0.14)', waveHex: '#FF9AD5', code: 'PY' },
  'cert-2': { accent: 'var(--blue)', glow: 'rgba(96, 165, 250, 0.14)', waveHex: '#60A5FA', code: 'SQL' },
  'cert-3': { accent: 'var(--violet)', glow: 'rgba(167, 139, 250, 0.14)', waveHex: '#A78BFA', code: 'Japanese' },
  'cert-4': { accent: 'var(--kintsugi)', glow: 'rgba(244, 200, 106, 0.15)', waveHex: '#F4C86A', code: 'VP' },
};

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({
  experience,
  certifications,
  meta,
  botName,
  onAskBotAboutExperience,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    experience[0]?.id ?? 'exp-alphainfo'
  );
  const [showAll, setShowAll] = useState<boolean>(false);

  return (
    <section
      id="experience"
      className="studio-sec border-b shoji-rule bg-[var(--canvas)]"
    >
      <div className="studio-wrap">
        <div className="flex items-stretch gap-8 xl:gap-10">
          <VerticalChapterRail
            english="JOURNEY"
            kanji="歴"
            number="04"
            meaning="History"
          />

          <div className="min-w-0 flex-1">
            {/* Editorial Header Row */}
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <InlineChapterStamp
                  english="JOURNEY"
                  kanji="歴"
                  number="04"
                  meaning="History"
                />
                <h2 className="t-h2 mt-2.5 text-[var(--ink)]">
                  Engineering Roles, Internships &amp;{' '}
                  <em className="font-editorial-italic text-[var(--rose)]">
                    B.Tech
                  </em>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', '#F5C76B');
                    setShowAll((s) => !s);
                  }}
                  className="btn-gold-glow shape-kintsugi btn-shimmer-sweep"
                >
                  {showAll ? 'Focus single milestone −' : 'Expand all (3) +'}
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

            {/* Continuous Vertical Kintsugi Timeline Rail with Autonomous Traveling Light Bead */}
            <div className="relative mt-11 pl-7 sm:pl-10">
              {/* Luminous vertical Kintsugi gold-to-sakura seam */}
              <div
                aria-hidden="true"
                className="kintsugi-spine pointer-events-none absolute top-3 bottom-3 left-[9px] w-[2px] sm:left-[13px]"
              >
                <span className="kintsugi-pulse-bead absolute left-1/2 h-3 w-3 rounded-full bg-[#F5C76B] shadow-[0_0_14px_#F5C76B,0_0_24px_#FF8AD2]" />
              </div>

              <div className="divide-y shoji-rule border-t border-b shoji-rule">
                {experience.map((item, idx) => {
                  const st = ROLE_STYLES[item.id] ?? {
                    accent: 'var(--rose)',
                    glow: 'rgba(255, 154, 213, 0.14)',
                    waveHex: '#FF9AD5',
                    metric: item.period,
                    metricLabel: item.category,
                  };
                  const isExpanded = showAll || selectedId === item.id;

                  return (
                    <CursorGlow
                      key={item.id}
                      glowColor={st.glow}
                      radius={440}
                      className={`relative transition-colors duration-300 ${
                        isExpanded
                          ? 'bg-[var(--surface)]/70'
                          : 'bg-transparent hover:bg-[var(--surface)]/40'
                      }`}
                    >
                      {/* Glowing Kintsugi diamond node on the vertical spine */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-7 -left-[25px] z-20 flex h-4 w-4 rotate-45 items-center justify-center border transition-all duration-300 sm:-left-[33px] ${
                          isExpanded
                            ? 'scale-115 border-[var(--kintsugi)] bg-[var(--sakura)] shadow-[0_0_14px_rgba(255,154,213,0.75)]'
                            : 'border-[var(--shoji-hairline-strong)] bg-[var(--canvas)]'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5"
                          style={{
                            backgroundColor: isExpanded ? '#0B1020' : st.accent,
                          }}
                        />
                      </span>

                      <div className="relative z-10 px-3 py-6 sm:px-6 sm:py-7">
                        {/* Clickable Milestone Header */}
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={(e) => {
                            triggerNeuronWaveFromEvent(e, 'widget', st.waveHex);
                            if (showAll) {
                              setShowAll(false);
                              setSelectedId(item.id);
                            } else {
                              setSelectedId(item.id);
                            }
                          }}
                          className="group flex w-full flex-col gap-2 text-left sm:flex-row sm:items-baseline sm:justify-between"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-3">
                              <span
                                className="font-mono-num text-xs font-bold tracking-[0.14em] uppercase"
                                style={{ color: st.accent }}
                              >
                                0{idx + 1} ·{' '}
                                {item.category === 'experience'
                                  ? 'Experience'
                                  : 'Education'}
                              </span>
                              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                                {item.period}
                              </span>
                            </div>

                            <h3 className="t-lead mt-1.5 text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                              {item.title}{' '}
                              <span className="font-editorial-italic text-[var(--rose)]">
                                — {item.org}
                              </span>
                            </h3>
                          </div>

                          <div className="flex items-center gap-3 sm:shrink-0">
                            <span
                              className="font-mono-num text-lg font-bold sm:text-xl"
                              style={{ color: st.accent }}
                            >
                              {st.metric}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`shape-kintsugi font-mono-num border-[1.5px] px-3 py-1 text-[11px] font-bold tracking-wider uppercase transition-all duration-200 ${
                                isExpanded
                                  ? 'border-[var(--kintsugi)] bg-[var(--amber-soft)] text-[var(--kintsugi)] shadow-[0_3px_12px_rgba(245,199,107,0.25)]'
                                  : 'border-[var(--btn-glass-border)] bg-[var(--btn-glass-bg)] text-[var(--ink)] group-hover:border-[var(--rose)] group-hover:text-[var(--rose)]'
                              }`}
                            >
                              {isExpanded ? 'Active' : 'Inspect +'}
                            </span>
                          </div>
                        </button>

                        {/* Open Asymmetric Detail Spread along the Spine */}
                        {isExpanded && (
                          <div className="pixel-reveal mt-6 grid grid-cols-1 gap-7 border-t shoji-rule pt-6 lg:grid-cols-12">
                            <div className="flex flex-col justify-between lg:col-span-4 lg:border-r shoji-rule lg:pr-6">
                              <div>
                                <p className="font-mono-num text-[11px] font-bold tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                                  Milestone Proof
                                </p>
                                <p
                                  className="font-mono-num mt-1.5 text-3xl font-bold"
                                  style={{ color: st.accent }}
                                >
                                  {st.metric}
                                </p>
                                <p className="mt-1 text-sm font-medium text-[var(--ink-muted)]">
                                  {st.metricLabel}
                                </p>
                                <p className="mt-4 text-sm leading-relaxed text-[var(--ink)]">
                                  {item.highlights.join(' · ')}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  triggerNeuronWaveFromEvent(e, 'widget', st.waveHex);
                                  onAskBotAboutExperience(item);
                                }}
                                className="btn-gold-glow shape-kintsugi btn-shimmer-sweep mt-5 self-start text-xs"
                              >
                                Ask {botName} about this role →
                              </button>
                            </div>

                            <div className="lg:col-span-8">
                              <p
                                className="font-mono-num text-[11px] font-bold tracking-[0.16em] uppercase"
                                style={{ color: st.accent }}
                              >
                                {item.category === 'experience'
                                  ? 'Key Engineering Contributions'
                                  : 'Academic & Curriculum Highlights'}
                              </p>
                              <ul className="mt-3 divide-y shoji-rule">
                                {item.bullets.map((bullet, bIdx) => (
                                  <li
                                    key={bIdx}
                                    className="t-body flex items-baseline gap-4 py-3.5 text-[var(--ink)] first:pt-2 last:pb-0"
                                  >
                                    <span className="font-mono-num shrink-0 text-xs font-bold text-[var(--rose)]">
                                      0{bIdx + 1}
                                    </span>
                                    <span>{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    </CursorGlow>
                  );
                })}
              </div>
            </div>

            {/* Certifications & Achievements — Open 4-Column Hairline Honour Strip (No Stacked Boxes) */}
            <div className="mt-14">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rotate-45 bg-[var(--kintsugi)]"
                  />
                  <h3 className="font-display text-xl font-semibold tracking-[-0.015em] text-[var(--ink)]">
                    Certifications &amp; Achievements
                  </h3>
                </div>
                <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                  Verified training, languages &amp; leadership
                </span>
              </div>

              <div className="grid grid-cols-1 border-t border-b shoji-rule sm:grid-cols-2 lg:grid-cols-4">
                {certifications.map((cert, cIdx) => {
                  const ct = CERT_THEMES[cert.id] ?? {
                    accent: 'var(--rose)',
                    glow: 'rgba(255, 154, 213, 0.14)',
                    waveHex: '#FF9AD5',
                    code: '01',
                  };
                  return (
                    <CursorGlow
                      key={cert.id}
                      glowColor={ct.glow}
                      radius={280}
                      onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', ct.waveHex)}
                      className={`group cursor-pointer transition-colors duration-200 hover:bg-[var(--surface)]/65 ${
                        cIdx > 0 ? 'border-t shoji-rule sm:border-t-0' : ''
                      } ${
                        cIdx % 2 === 1 ? 'sm:border-l shoji-rule' : ''
                      } ${
                        cIdx >= 2 ? 'sm:border-t shoji-rule lg:border-t-0' : ''
                      } ${
                        cIdx > 0 ? 'lg:border-l shoji-rule' : ''
                      }`}
                    >
                      <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-mono-num text-sm font-extrabold tracking-wider"
                              style={{ color: ct.accent }}
                            >
                              {ct.code}
                            </span>
                            <span
                              aria-hidden="true"
                              className="h-[1px] w-8 transition-all duration-300 group-hover:w-12"
                              style={{ backgroundColor: ct.accent }}
                            />
                          </div>
                          <h4 className="font-display mt-3.5 text-[1.08rem] leading-snug font-semibold tracking-[-0.012em] text-[var(--ink)] transition-colors group-hover:text-[var(--rose)]">
                            {cert.title}
                          </h4>
                          <p className="mt-1 text-xs font-semibold tracking-wide text-[var(--rose)] uppercase">
                            {cert.org}
                          </p>
                        </div>
                        <p className="mt-3.5 border-t shoji-rule pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                          {cert.detail}
                        </p>
                      </div>
                    </CursorGlow>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
