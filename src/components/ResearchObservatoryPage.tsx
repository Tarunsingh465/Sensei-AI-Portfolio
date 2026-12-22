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

  const handleCardMove = (e: React.MouseEvent<HTMLElement>) => {
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
    const py = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
    el.style.setProperty('--mx', `${px.toFixed(1)}%`);
    el.style.setProperty('--my', `${py.toFixed(1)}%`);
  };

  const resetCardMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '50%');
  };

  return (
    <article className="observatory-page-shell relative flex min-h-[100dvh] flex-col overflow-hidden pt-[calc(var(--header-h)+env(safe-area-inset-top,0px)+14px)] pb-[calc(64px+env(safe-area-inset-bottom,0px))] text-[#F5F2EB] lg:pb-10">
      {/* Subtle twilight starfield matching outer Section 05 mood */}
      <DeepSpaceBackdrop tintHex="#FF8AD2" dense={false} animated={plotPlaying} />

      <div className="relative z-10 mx-auto flex w-full max-w-[1220px] flex-1 flex-col justify-between gap-4 px-4 sm:px-8">
        {/* Top Utility Strip — Deep-Plum Gold-Trimmed Pills Matching Outer Section 05 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5C76B]/20 pb-3.5">
          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', '#F5C76B');
              onBack();
            }}
            className="observatory-ghost-btn min-h-[44px] sm:min-h-0"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Orbit</span>
          </button>

          <nav
            aria-label="Switch research planet"
            className="no-scrollbar flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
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
                  className={`observatory-jump-dot min-h-[38px] shrink-0 sm:min-h-0 ${active ? 'is-active' : ''}`}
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

        {/* Blush-Ivory Gold-Rimmed Framed Observatory Card (Matched to Outer Section 05 Spotlight) */}
        <div
          key={topic.id}
          onMouseMove={handleCardMove}
          onMouseLeave={resetCardMove}
          className="observatory-spotlight-shell pixel-reveal my-auto p-5 sm:p-7"
        >
          <span aria-hidden="true" className="research-folio-rim" />

          <div className="relative z-10">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              {/* Left: Unique Dark-Plum Cosmic Planet Frame + Plum Editorial Typography */}
              <div className="flex flex-col gap-4 lg:col-span-5">
                <div className="flex items-center gap-5">
                  <div
                    className="observatory-planet-frame flex h-[112px] w-[112px] shrink-0 items-center justify-center rounded-2xl"
                    style={{ '--planet-glow': meta.waveHex } as React.CSSProperties}
                  >
                    <SolarSystemGlobe
                      meta={meta}
                      size={
                        meta.hasRing && meta.ringStyle === 'wide'
                          ? 46
                          : meta.hasRing && meta.ringStyle === 'narrow'
                            ? 52
                            : 70
                      }
                      lightAngleDeg={-28}
                      spin={plotPlaying}
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="font-mono-num text-[11.5px] font-extrabold tracking-[0.14em] text-[#9D1763] uppercase">
                      {topic.number} · {meta.trackLabel}
                    </p>
                    <p className="mt-1 text-[12px] font-semibold tracking-[0.02em] text-[#4C3260]">
                      {meta.planetClass}
                    </p>
                    <p className="mt-2 font-mono-num inline-block rounded-md border border-[#9D1763]/28 bg-white/80 px-2.5 py-1 text-[11.5px] font-bold text-[#1E1035] shadow-sm">
                      {meta.equationCue}
                    </p>
                  </div>
                </div>

                <div>
                  <h1 className="font-display text-[clamp(1.55rem,2.45vw,2.2rem)] leading-[1.12] font-semibold italic tracking-[-0.02em] text-[#190E23]">
                    {topic.title}
                  </h1>
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#2D1F3C]">
                    {meta.conciseSummary}
                  </p>
                </div>
              </div>

              {/* Right: Frosted Pearl Outer Panel Wrapping Deep-Plum Live Plot Chamber */}
              <div className="observatory-plot-chamber flex flex-col gap-3 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-[15px] font-semibold italic tracking-[-0.01em] text-[#4C3260]">
                    Live Plot
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={!plotPlaying}
                      onClick={() => setPlotPlaying((p) => !p)}
                      className="observatory-ctrl-btn min-h-[40px] sm:min-h-0"
                    >
                      {plotPlaying ? '⏸ Pause' : '▶ Play'}
                    </button>

                    <button
                      type="button"
                      aria-pressed={altMode}
                      onClick={() => setAltMode((a) => !a)}
                      className="observatory-ctrl-btn min-h-[40px] sm:min-h-0"
                    >
                      {altMode ? 'Standard' : 'Overlay'}
                    </button>

                    <div className="inline-flex rounded-lg border border-[#190E23]/20 bg-[#EFE1EC] p-0.5">
                      {SPEED_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setPlotSpeed(opt.value)}
                          className={`rounded-md px-2.5 py-0.5 font-mono-num text-[11px] font-bold transition-all cursor-pointer ${
                            plotSpeed === opt.value
                              ? 'bg-[#1E1035] text-[#FFFDF8] shadow-sm'
                              : 'text-[#3B264C] hover:bg-white/60 hover:text-[#190E23]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center rounded-2xl border border-[#F5C76B]/35 bg-[#150E26] px-3 py-3 shadow-[inset_0_0_28px_rgba(255,138,210,0.12)]">
                  <ObservatoryLivePlot
                    id={topic.id}
                    accent={meta.waveHex}
                    animate={plotPlaying}
                    speed={plotSpeed}
                    altMode={altMode}
                  />
                </div>

                <p className="text-[12.5px] font-medium leading-snug text-[#3B264C]">
                  {altMode ? meta.plotAlternateCaption : meta.plotCaption}
                </p>
              </div>
            </div>

            {/* Bottom Strip: Pearl Focus Cards + Concise Key Note & Outer Deep-Plum CTA */}
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="observatory-glass-card lg:col-span-7">
                <p className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] text-[#9D1763] uppercase">
                  Focus Areas
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {topic.focusAreas.map((area, idx) => {
                    const active = idx === selectedFocusIdx;
                    return (
                      <button
                        key={area}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                          setSelectedFocusIdx(idx);
                        }}
                        className={`observatory-focus-card ${active ? 'is-active' : ''}`}
                      >
                        <span
                          className={`font-mono-num mr-2 text-[11px] font-extrabold ${
                            active ? 'text-[#9D1763]' : 'text-[#5A426E]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <span className="text-[13px] font-semibold text-[#190E23]">{area}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="observatory-glass-card flex flex-col justify-between gap-3 lg:col-span-5">
                <div>
                  <p className="font-mono-num text-[11px] font-extrabold tracking-[0.14em] text-[#14594B] uppercase">
                    Key Note
                  </p>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#2D1F3C]">
                    {meta.conciseNote}
                  </p>
                </div>

                {onAskBotAboutResearch && (
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerNeuronWaveFromEvent(e, 'widget', '#FF8AD2');
                      onAskBotAboutResearch(
                        topic.title,
                        `Tell me concisely about Tarun's research in "${topic.title}", focusing on "${activeFocusArea}".`
                      );
                    }}
                    className="btn-sensei-plum shape-kintsugi btn-shimmer-sweep w-full py-2.5 text-[13.5px]"
                  >
                    Ask {botName}: {activeFocusArea} →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Slim Footer Prev / Next Links — Deep-Plum Gold-Trimmed Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F5C76B]/20 pt-3.5">
          <button
            type="button"
            onClick={(e) => {
              triggerNeuronWaveFromEvent(e, 'page', prevMeta.waveHex);
              onSelectTopic(prevTopic);
            }}
            className="observatory-warp-link text-left"
          >
            <SolarSystemGlobe meta={prevMeta} size={24} lightAngleDeg={-25} />
            <span className="text-[12.5px] text-[#E9C46A]">←</span>
            <span className="font-display text-[14.5px] font-semibold italic text-[#FFFDF8]">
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
            <span className="text-[12.5px] text-[#E9C46A]">→</span>
            <span className="font-display text-[14.5px] font-semibold italic text-[#FFFDF8]">
              {nextMeta.shortLabel}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};
