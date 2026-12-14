import React, { useState } from 'react';
import type { CertificationItem, ExperienceItem, ProfileMeta } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';

interface ExperienceSectionProps {
  experience: ExperienceItem[];
  certifications: CertificationItem[];
  meta: ProfileMeta;
  botName: string;
  onAskBotAboutExperience: (item: ExperienceItem) => void;
}

const ROLE_STYLES: Record<
  string,
  { accent: string; softBg: string; waveHex: string; metric: string; metricLabel: string }
> = {
  'exp-alphainfo': {
    accent: 'var(--rose)',
    softBg: 'var(--accent-soft)',
    waveHex: '#FF9AD5',
    metric: 'Active',
    metricLabel: 'Aug 2026 – Present',
  },
  'exp-alfido': {
    accent: 'var(--blue)',
    softBg: 'var(--blue-soft)',
    waveHex: '#60A5FA',
    metric: '0.872 R²',
    metricLabel: '10,683 Flight Records',
  },
  'edu-ips': {
    accent: 'var(--teal)',
    softBg: 'var(--teal-soft)',
    waveHex: '#34D399',
    metric: '8.3 CGPA',
    metricLabel: 'Expected 2027',
  },
};

const CERT_THEMES: Record<
  string,
  { accent: string; softBg: string; waveHex: string; code: string }
> = {
  'cert-1': { accent: 'var(--rose)', softBg: 'var(--accent-soft)', waveHex: '#FF9AD5', code: 'PY' },
  'cert-2': { accent: 'var(--blue)', softBg: 'var(--blue-soft)', waveHex: '#60A5FA', code: 'SQL' },
  'cert-3': { accent: 'var(--violet)', softBg: 'var(--violet-soft)', waveHex: '#A78BFA', code: '1100+' },
  'cert-4': { accent: 'var(--teal)', softBg: 'var(--teal-soft)', waveHex: '#34D399', code: 'VP' },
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

  const visibleItems = showAll
    ? experience
    : experience.filter((item) => item.id === selectedId);

  return (
    <section
      id="experience"
      className="pixel-dot-bg studio-sec border-b-2 border-[var(--border-strong)] bg-[var(--canvas)]"
    >
      <div className="studio-wrap">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="t-micro font-bold text-[var(--rose)]">
              04. Experience &amp; Education
            </p>
            <h2 className="t-h2 mt-2 text-[var(--ink)]">
              Engineering Roles, Internships &amp;{' '}
              <em className="font-editorial-italic text-[var(--rose)]">B.Tech</em>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                triggerNeuronWaveFromEvent(e, 'widget', '#FF9AD5');
                setShowAll((s) => !s);
              }}
              className="btn-secondary btn-sm"
            >
              {showAll ? 'Focus view' : 'View all (3)'}
            </button>
            <a
              href={meta.resumeUrl}
              download={meta.resumeFilename}
              className="btn-primary btn-sm"
            >
              Resume PDF
            </a>
          </div>
        </div>

        {/* Interactive 3-Widget Milestone Selector */}
        <div className="mt-8 grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
          {experience.map((item) => {
            const st = ROLE_STYLES[item.id] ?? {
              accent: 'var(--rose)',
              softBg: 'var(--accent-soft)',
              waveHex: '#FF9AD5',
              metric: item.period,
              metricLabel: item.category,
            };
            const isSelected = !showAll && selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  triggerNeuronWaveFromEvent(e, 'widget', st.waveHex);
                  setShowAll(false);
                  setSelectedId(item.id);
                }}
                aria-pressed={isSelected}
                className={`flex flex-col justify-between rounded-[18px] border-2 p-5 text-left transition-all duration-200 ${
                  isSelected
                    ? 'border-[var(--border-strong)] bg-[var(--surface-dark)] text-[#F6F2F8] shadow-[5px_5px_0_#FF9AD5] dark:border-[#FF9AD5]'
                    : 'bento-card bento-card-interactive bg-[var(--surface)] text-[var(--ink)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-sm font-extrabold"
                    style={{ color: isSelected ? '#FF9AD5' : st.accent }}
                  >
                    {st.metric}
                  </span>
                  <span
                    className={`text-sm font-semibold ${
                      isSelected ? 'text-[#CBD5F0]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {item.category === 'experience' ? 'Experience' : 'Education'}
                  </span>
                </div>

                <div className="mt-3">
                  <p
                    className={`t-lead text-[1.15rem] ${
                      isSelected ? 'text-[#F6F2F8]' : 'text-[var(--ink)]'
                    }`}
                  >
                    {item.org}
                  </p>
                  <p
                    className={`t-micro mt-1 ${
                      isSelected ? 'text-[#CBD5F0]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {item.title}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
                  <span
                    className="h-2.5 w-2.5 border border-[var(--border-strong)]"
                    style={{ backgroundColor: isSelected ? '#FF9AD5' : st.accent }}
                  />
                  <span
                    className="h-2.5 flex-1 border border-[var(--border-strong)]"
                    style={{
                      backgroundColor: isSelected ? '#FF9AD5' : st.softBg,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Clean Focused Role Detail Widget(s) */}
        <div className="mt-6 space-y-5">
          {visibleItems.map((item) => {
            const st = ROLE_STYLES[item.id] ?? {
              accent: 'var(--rose)',
              softBg: 'var(--accent-soft)',
              waveHex: '#FF9AD5',
              metric: item.period,
              metricLabel: item.location,
            };
            return (
              <article
                key={item.id}
                className="bento-card pixel-reveal overflow-hidden p-6 md:p-8"
              >
                <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
                  <div className="lg:col-span-4">
                    <div
                      className="rounded-2xl border-2 border-[var(--border-strong)] p-5 shadow-[3px_3px_0_var(--shadow-ink)]"
                      style={{ backgroundColor: st.softBg }}
                    >
                      <p
                        className="font-mono-num text-2xl font-extrabold"
                        style={{ color: st.accent }}
                      >
                        {st.metric}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                        {item.period}
                      </p>
                    </div>

                    <h3 className="t-lead mt-5 text-[var(--ink)]">{item.title}</h3>
                    <p className="t-small mt-1 font-bold text-[var(--rose)]">
                      {item.org}
                    </p>
                    <p className="t-micro mt-3 text-[var(--ink-muted)]">
                      {item.highlights.join(' · ')}
                    </p>

                    <button
                      type="button"
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', st.waveHex);
                        onAskBotAboutExperience(item);
                      }}
                      className="btn-pink btn-sm mt-5"
                    >
                      Ask {botName} about this
                    </button>
                  </div>

                  <div className="border-t-2 border-[var(--border-strong)] pt-5 lg:col-span-8 lg:border-t-0 lg:border-l-2 lg:pt-0 lg:pl-7">
                    <p
                      className="t-micro font-bold"
                      style={{ color: st.accent }}
                    >
                      {item.category === 'experience'
                        ? 'Key Contributions'
                        : 'Academic Highlights'}
                    </p>
                    <ul className="mt-3 divide-y divide-[var(--line)]">
                      {item.bullets.map((bullet, idx) => (
                        <li
                          key={idx}
                          className="t-body flex items-baseline gap-4 py-3.5 text-[var(--ink)]"
                        >
                          <span className="font-mono-num shrink-0 rounded-md border-[1.5px] border-[var(--border-strong)] bg-[var(--sakura)] px-2 py-0.5 text-xs font-extrabold text-[#0B1020]">
                            0{idx + 1}
                          </span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Certifications & Achievements — 4 Clean Visual Widgets */}
        <div className="mt-12">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 border-2 border-[var(--border-strong)] bg-[var(--sakura)]"
              />
              <h3 className="t-lead text-[var(--ink)]">
                Certifications &amp; Achievements
              </h3>
            </div>
            <span className="t-micro text-[var(--ink-muted)]">
              Verified training, languages &amp; leadership
            </span>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {certifications.map((cert) => {
              const ct = CERT_THEMES[cert.id] ?? {
                accent: 'var(--rose)',
                softBg: 'var(--accent-soft)',
                waveHex: '#FF9AD5',
                code: '01',
              };
              return (
                <div
                  key={cert.id}
                  onClick={(e) => triggerNeuronWaveFromEvent(e, 'widget', ct.waveHex)}
                  className="bento-card bento-card-interactive flex h-full cursor-pointer flex-col justify-between p-5"
                >
                  <div>
                    <div
                      className="inline-flex h-11 min-w-[48px] items-center justify-center rounded-xl border-2 border-[var(--border-strong)] px-3 font-mono-num text-sm font-extrabold shadow-[2px_2px_0_var(--shadow-ink)]"
                      style={{ backgroundColor: ct.softBg, color: ct.accent }}
                    >
                      {ct.code}
                    </div>
                    <h4 className="font-display mt-4 text-[1.05rem] leading-snug font-semibold tracking-[-0.012em] text-[var(--ink)]">
                      {cert.title}
                    </h4>
                    <p className="mt-1 text-sm font-semibold text-[var(--rose)]">
                      {cert.org}
                    </p>
                  </div>
                  <p className="mt-3 border-t border-[var(--line)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {cert.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
