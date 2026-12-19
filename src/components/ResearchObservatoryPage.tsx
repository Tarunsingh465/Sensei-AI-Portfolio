import React, { useEffect, useState } from 'react';
import type { ResearchInterest } from '../types/profile';
import { triggerNeuronWaveFromEvent } from '../utils/neuronWave';
import {
  CELESTIAL_META,
  DeepSpaceBackdrop,
  FALLBACK_CELESTIAL_META,
  ObservatoryLivePlot,
  SolarSystemGlobe,
} from './ResearchCelestialAssets';

interface ResearchObservatoryPageProps {
  topic: ResearchInterest;
  allTopics: ResearchInterest[];
  botName?: string;
  onBack: () => void;
  onSelectTopic: (topic: ResearchInterest) => void;
  onAskBotAboutResearch?: (topicTitle: string, prompt: string) => void;
}

const SPEED_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0.5, label: '0.5×' },
  { value: 1, label: '1×' },
  { value: 2, label: '2×' },
];

export const ResearchObservatoryPage: React.FC<ResearchObservatoryPageProps> = ({
  topic,
  allTopics,
  botName = 'Sensei-AI',
  onBack,
  onSelectTopic,
  onAskBotAboutResearch,
}) => {
  const [plotPlaying, setPlotPlaying] = useState<boolean>(true);
  const [plotSpeed, setPlotSpeed] = useState<number>(1);
  const [altMode, setAltMode] = useState<boolean>(false);
  const [selectedFocusIdx, setSelectedFocusIdx] = useState<number>(0);

  useEffect(() => {
    setSelectedFocusIdx(0);
    setAltMode(false);
    setPlotPlaying(true);
  }, [topic.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  const meta = CELESTIAL_META[topic.id] ?? FALLBACK_CELESTIAL_META;
  const currentIdx = Math.max(0, allTopics.findIndex((t) => t.id === topic.id));
  const prevTopic = allTopics[(currentIdx - 1 + allTopics.length) % allTopics.length] ?? topic;
  const nextTopic = allTopics[(currentIdx + 1) % allTopics.length] ?? topic;
  const prevMeta = CELESTIAL_META[prevTopic.id] ?? FALLBACK_CELESTIAL_META;
  const nextMeta = CELESTIAL_META[nextTopic.id] ?? FALLBACK_CELESTIAL_META;

  const activeFocusArea = topic.focusAreas[selectedFocusIdx] ?? topic.focusAreas[0] ?? topic.title;

  return (
    <article className="observatory-page-shell relative flex min-h-[calc(100vh-4rem)] flex-col overflow-hidden pb-10 pt-24 text-[#F5F2EB] sm:pt-24">
      <DeepSpaceBackdrop tintHex={meta.waveHex} dense={false} animated={plotPlaying} />

      <div className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col justify-between px-5 sm:px-8 relative z-10">
        {/* Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', meta.waveHex);
              onBack();
            }}
            className="observatory-ghost-btn"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Orbit</span>
          </button>

          <nav aria-label="Switch research planet" className="flex flex-wrap items-center gap-1.5">
            {allTopics.map((item) => {
              const im = CELESTIAL_META[item.id] ?? FALLBACK_CELESTIAL_META;
              const active = item.id === topic.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.number} · ${item.title}`}
                  aria-label={`Open ${item.title}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', im.waveHex);
                    onSelectTopic(item);
                  }}
                  className={`observatory-jump-dot ${active ? 'is-active' : ''}`}
                  style={{ '--jump-accent': im.waveHex } as React.CSSProperties}
                >
                  <span
                    className="block h-2.5 w-2.5 rounded-full"
                    style={{
                      background: `radial-gradient(circle at 35% 32%, ${im.coreHex}, ${im.midHex} 68%, ${im.darkHex})`,
                      boxShadow: active ? `0 0 10px ${im.waveHex}` : 'none',
                    }}
                  />
                  <span className="font-mono-num text-[10.5px] font-bold">{item.number}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Compact Single-Screen Center Grid */}
        <div key={topic.id} className="pixel-reveal my-auto py-6 sm:py-7">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* Left: Compact Planet Emblem + Concise Title & 1-Line Summary */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="flex items-center gap-5">
                <div className="flex h-[108px] w-[108px] shrink-0 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0B0F1C]/80">
                  <SolarSystemGlobe
                    meta={meta}
                    size={72}
                    lightAngleDeg={-28}
                    spin={plotPlaying}
                  />
                </div>

                <div className="min-w-0">
                  <p
                    className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] uppercase"
                    style={{ color: meta.waveHex }}
                  >
                    {topic.number} · {meta.trackLabel}
                  </p>
                  <p className="mt-1 text-[11.5px] font-medium tracking-[0.04em] text-[#94A3B8]">
                    {meta.planetClass}
                  </p>
                  <p className="mt-2 font-mono-num inline-block rounded-md border border-[#F5C76B]/25 bg-[#F5C76B]/[0.07] px-2.5 py-1 text-[11.5px] font-semibold text-[#FDE68A]">
                    {meta.equationCue}
                  </p>
                </div>
              </div>

              <div>
                <h1 className="font-display text-[clamp(1.5rem,2.4vw,2.15rem)] leading-[1.12] font-semibold italic tracking-[-0.02em] text-[#F5F2EB]">
                  {topic.title}
                </h1>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#B8C1D6]">
                  {meta.conciseSummary}
                </p>
              </div>
            </div>

            {/* Right: Right-Sized Frosted Obsidian Live Plot Chamber */}
            <div
              className="observatory-plot-chamber flex flex-col gap-3 lg:col-span-7"
              style={{ '--plot-accent': meta.waveHex } as React.CSSProperties}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] uppercase"
                  style={{ color: meta.waveHex }}
                >
                  Live Plot
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={!plotPlaying}
                    onClick={() => setPlotPlaying((p) => !p)}
                    className="observatory-ctrl-btn"
                  >
                    {plotPlaying ? '⏸ Pause' : '▶ Play'}
                  </button>

                  <button
                    type="button"
                    aria-pressed={altMode}
                    onClick={() => setAltMode((a) => !a)}
                    className="observatory-ctrl-btn"
                  >
                    {altMode ? 'Standard' : 'Overlay'}
                  </button>

                  <div className="inline-flex rounded-md border border-white/12 bg-black/30 p-0.5">
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPlotSpeed(opt.value)}
                        className={`rounded px-2 py-0.5 font-mono-num text-[11px] font-bold transition-colors ${
                          plotSpeed === opt.value
                            ? 'bg-[#F5C76B] text-[#0A0C14]'
                            : 'text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center rounded-xl border border-white/[0.08] bg-[#04060D] px-3 py-3">
                <ObservatoryLivePlot
                  id={topic.id}
                  accent={meta.waveHex}
                  animate={plotPlaying}
                  speed={plotSpeed}
                  altMode={altMode}
                />
              </div>

              <p className="text-[12.5px] leading-snug text-[#9AA6BD]">
                {altMode ? meta.plotAlternateCaption : meta.plotCaption}
              </p>
            </div>
          </div>

          {/* Compact Bottom Strip: 4 Focus Chips + Concise Note & Sensei-AI Action */}
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="observatory-glass-card lg:col-span-7">
              <p
                className="font-mono-num text-[10.5px] font-extrabold tracking-[0.14em] uppercase"
                style={{ color: meta.waveHex }}
              >
                Focus Areas
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {topic.focusAreas.map((area, idx) => {
                  const active = idx === selectedFocusIdx;
                  return (
                    <button
                      key={area}
                      type="button"
                      aria-pressed={active}
                      onClick={(e) => {
                        triggerNeuronWaveFromEvent(e, 'widget', meta.waveHex);
                        setSelectedFocusIdx(idx);
                      }}
                      className={`observatory-focus-card ${active ? 'is-active' : ''}`}
                      style={{ '--plot-accent': meta.waveHex } as React.CSSProperties}
                    >
                      <span
                        className="font-mono-num mr-2 text-[10.5px] font-bold"
                        style={{ color: active ? meta.waveHex : '#64748B' }}
                      >
                        0{idx + 1}
                      </span>
                      <span className="text-[13px] font-semibold text-[#F1F5F9]">{area}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="observatory-glass-card flex flex-col justify-between gap-3 lg:col-span-5">
              <div>
                <p className="font-mono-num text-[10.5px] font-extrabold tracking-[0.14em] text-[#F5C76B] uppercase">
                  Key Note
                </p>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#CBD5E1]">
                  {meta.conciseNote}
                </p>
              </div>

              {onAskBotAboutResearch && (
                <button
                  type="button"
                  onClick={(e) => {
                    triggerNeuronWaveFromEvent(e, 'widget', meta.waveHex);
                    onAskBotAboutResearch(
                      topic.title,
                      `Tell me concisely about Tarun's research in "${topic.title}", focusing on "${activeFocusArea}".`
                    );
                  }}
                  className="btn-gold-glow shape-kintsugi btn-shimmer-sweep w-full py-2.5 text-[13px]"
                >
                  Ask {botName}: {activeFocusArea} →
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Slim Footer Prev / Next Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', prevMeta.waveHex);
              onSelectTopic(prevTopic);
            }}
            className="observatory-warp-link text-left"
          >
            <SolarSystemGlobe meta={prevMeta} size={24} lightAngleDeg={-25} />
            <span className="text-[12.5px] text-[#94A3B8]">←</span>
            <span className="font-display text-[14.5px] font-semibold italic text-[#F1F5F9]">
              {prevMeta.shortLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', nextMeta.waveHex);
              onSelectTopic(nextTopic);
            }}
            className="observatory-warp-link flex-row-reverse text-right"
          >
            <SolarSystemGlobe meta={nextMeta} size={24} lightAngleDeg={-25} />
            <span className="text-[12.5px] text-[#94A3B8]">→</span>
            <span className="font-display text-[14.5px] font-semibold italic text-[#F1F5F9]">
              {nextMeta.shortLabel}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};
