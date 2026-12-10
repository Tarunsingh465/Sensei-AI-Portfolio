import React, { useEffect, useRef, useState } from 'react';
import {
  loadSavedSoundLevel,
  playEnvelopeOpen,
  playEnvelopeThrow,
  playPixelBlast,
  playShurikenSpin,
  unlockAudioOnGesture,
} from '../utils/chiptuneAudio';
import { triggerNeuronWave } from '../utils/neuronWave';
import { PixelBitmapText } from './PixelBitmapText';
import { PixelSakuraBranch, PixelSakuraTree, SakuraFallCanvas } from './SakuraArt';

interface EnvelopeIntroProps {
  motionOn: boolean;
  onComplete: () => void;
}

type IntroPhase = 'ready' | 'windup' | 'throw' | 'spinning' | 'blast' | 'clearing';
type HumanPose = 'waveA' | 'waveB' | 'windup' | 'throw';

/**
 * Full-body tall pixelated male human character (24x40 pixel matrix)
 * styled in a Sakura Pink & Jet Black hoodie, dark jeans, and sneakers.
 * Color legend:
 *  K = Jet Ink (#0A0A0A)         H = Hair Dark (#17121E)     h = Hair Highlight (#392E47)
 *  F = Warm Skin (#F4C29F)       f = Skin Shade (#DA9D79)    E = Eye / Mouth (#0A0A0A)
 *  W = White (#FFFFFF)           P = Sakura Pink (#FF9AD5)   R = Deep Rose (#B82E96)
 *  D = Hoodie Dark (#19141F)     G = Dark Jeans (#241E2E)    g = Jeans Highlight (#3C324B)
 *  M = Mint Leaf Detail (#22C98A)
 */
const HUMAN_PALETTE: Record<string, string> = {
  K: '#0A0A0A',
  H: '#16111C',
  h: '#3B2F4A',
  F: '#F4C29F',
  f: '#DA9D79',
  E: '#0A0A0A',
  W: '#FFFFFF',
  P: '#FF9AD5',
  R: '#B82E96',
  D: '#1A1420',
  G: '#231D2D',
  g: '#3D334D',
  M: '#22C98A',
};

const HUMAN_HEAD_UPPER = [
  '........HHHHHH..........',
  '.......HHhhHHHH.........',
  '......HHhHHHHHHH........',
  '......HHHHHHHHHH........',
  '......HHFFFFFFHH........',
  '......HFFFFFFFFH........',
  '......FFEWFFWEFF........',
  '......FFKKFFKKFF........',
  '......FFFFfFFFFF........',
  '.......FFfEEfFF.........',
  '........FFFFFF..........',
  '.........ffff...........',
];

const HUMAN_TORSO_WAVE_A = [
  '.......KPPPPPPK.........',
  '......KDDPPPPDDK....FF..',
  '.....KDDPPWWPPDDK..FFF..',
  '....KDDPPPRRPPPDDK.FF...',
  '....KDDPPPPPPPPDDKPP....',
  '...KDDKPPPMMPPPKDDP.....',
  '...KDDKPPPPPPPPKDD......',
  '...KDDKPPPPPPPPK........',
  '...KPPKDDDDDDDDK........',
  '...KFFKDDPPPPDDK........',
  '....FFKDDPPPPDDK........',
  '......KPPPPPPPPK........',
  '......KKKKKKKKKK........',
];

const HUMAN_TORSO_WAVE_B = [
  '.......KPPPPPPK.....FF..',
  '......KDDPPPPDDK...FFF..',
  '.....KDDPPWWPPDDK..FF...',
  '....KDDPPPRRPPPDDKPP....',
  '....KDDPPPPPPPPDDKP.....',
  '...KDDKPPPMMPPPKDD......',
  '...KDDKPPPPPPPPK........',
  '...KDDKPPPPPPPPK........',
  '...KPPKDDDDDDDDK........',
  '...KFFKDDPPPPDDK........',
  '....FFKDDPPPPDDK........',
  '......KPPPPPPPPK........',
  '......KKKKKKKKKK........',
];

const HUMAN_TORSO_WINDUP = [
  '.......KPPPPPPK.........',
  '......KDDPPPPDDK........',
  '.....KDDPPWWPPDDKK......',
  '....KDDPPPRRPPPDDDK.....',
  '...KDDKPPPPPPPPKDDDK....',
  '..KDD.KPPPMMPPPK.KDDK...',
  '..KPP.KPPPPPPPPK..KPPK..',
  '..KFF.KDDDDDDDDK...KFFK.',
  '......KDDPPPPDDK....FF..',
  '......KDDPPPPDDK........',
  '......KDDPPPPDDK........',
  '......KPPPPPPPPK........',
  '......KKKKKKKKKK........',
];

const HUMAN_TORSO_THROW = [
  '.......KPPPPPPK.........',
  '......KDDPPPPDDK........',
  '....KKDDPPWWPPDDKKKK....',
  '...KDDKPPPRRPPPDDDDPK...',
  '..KPP.KPPPPPPPPK..KPPFF.',
  '..KFF.KPPPMMPPPK....FFF.',
  '......KPPPPPPPPK........',
  '......KDDDDDDDDK........',
  '......KDDPPPPDDK........',
  '......KDDPPPPDDK........',
  '......KDDPPPPDDK........',
  '......KPPPPPPPPK........',
  '......KKKKKKKKKK........',
];

const HUMAN_LEGS_STANDING = [
  '......KGGGGGGGGK........',
  '......KGgGGGGgGK........',
  '......KGgGKKGgGK........',
  '......KGGGK.KGGK........',
  '......KGgGK.KGgK........',
  '......KGGGK.KGGK........',
  '......KGGGK.KGGK........',
  '......KGgGK.KGgK........',
  '......KGGGK.KGGK........',
  '......KGGGK.KGGK........',
  '......KKKKK.KKKK........',
  '.....KPPWWK.KWWPPK......',
  '.....KPPPPK.KPPPPK......',
  '....KWWWWWK.KWWWWWK.....',
  '....KKKKKKK.KKKKKKK.....',
];

const HUMAN_LEGS_LUNGE = [
  '......KGGGGGGGGK........',
  '......KGgGGGGgGK........',
  '.....KGGgGKKGgGGK.......',
  '.....KGGGK..KGGGK.......',
  '....KGGgGK..KGgGGK......',
  '....KGGGK....KGGGK......',
  '...KGGGK......KGGGK.....',
  '...KGgGK......KGgGK.....',
  '..KGGGK........KGGGK....',
  '..KGGGK........KGGGK....',
  '..KKKKK........KKKKK....',
  '.KPPWWK........KWWPPK...',
  '.KPPPPK........KPPPPK...',
  'KWWWWWK........KWWWWWK..',
  'KKKKKKK........KKKKKKK..',
];

const PixelHumanCharacter: React.FC<{ pose: HumanPose; className?: string }> = ({
  pose,
  className = 'h-[210px] sm:h-[250px] md:h-[272px] w-auto',
}) => {
  const torso =
    pose === 'waveA'
      ? HUMAN_TORSO_WAVE_A
      : pose === 'waveB'
        ? HUMAN_TORSO_WAVE_B
        : pose === 'windup'
          ? HUMAN_TORSO_WINDUP
          : HUMAN_TORSO_THROW;

  const legs = pose === 'throw' ? HUMAN_LEGS_LUNGE : HUMAN_LEGS_STANDING;
  const rows = [...HUMAN_HEAD_UPPER, ...torso, ...legs];

  return (
    <svg
      viewBox="0 0 24 40"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`block drop-shadow-[4px_4px_0_rgba(10,10,10,0.35)] ${className}`}
    >
      {rows.map((row, y) =>
        row.split('').map((ch, x) => {
          const fill = HUMAN_PALETTE[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fill} />;
        })
      )}
    </svg>
  );
};

/**
 * Pixelated Japan Sakura Season Scenery Backdrop:
 * Distant Mount Fuji with snowcap, pixel clouds, Japanese Torii gate,
 * glowing Stone Lantern (Tōrō), and pixel garden stone path.
 */
const JapanSakuraBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 320 180"
    preserveAspectRatio="xMidYMax slice"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full"
  >
    {/* Soft Glowing Pixel Spring Sun */}
    <rect x="142" y="24" width="36" height="36" fill="#FFF8FC" />
    <rect x="138" y="28" width="44" height="28" fill="#FFF8FC" />
    <rect x="146" y="20" width="28" height="44" fill="#FFF8FC" />
    <rect x="148" y="28" width="24" height="24" fill="#FFD6EE" opacity="0.65" />

    {/* Drifting Pixel Spring Clouds */}
    <g fill="#FFFFFF" opacity="0.9">
      <rect x="34" y="34" width="28" height="5" />
      <rect x="40" y="30" width="16" height="4" />
      <rect x="234" y="28" width="36" height="5" />
      <rect x="242" y="24" width="20" height="4" />
      <rect x="206" y="48" width="22" height="4" />
    </g>

    {/* Distant Pixelated Mount Fuji Silhouette + Crisp Snowcap */}
    <g>
      <polygon points="88,128 144,68 176,68 232,128" fill="#6D517D" opacity="0.45" />
      {/* Stepped pixel Fuji body */}
      <rect x="144" y="68" width="32" height="5" fill="#FFFFFF" />
      <rect x="138" y="73" width="44" height="5" fill="#FFFFFF" />
      <rect x="132" y="78" width="56" height="5" fill="#FFF0FA" />
      <rect x="126" y="83" width="68" height="4" fill="#FFD6EE" />
      <rect x="134" y="83" width="10" height="7" fill="#FFFFFF" />
      <rect x="155" y="83" width="12" height="8" fill="#FFFFFF" />
      <rect x="176" y="83" width="10" height="6" fill="#FFFFFF" />

      <rect x="118" y="87" width="84" height="8" fill="#8A699E" opacity="0.58" />
      <rect x="108" y="95" width="104" height="10" fill="#77588C" opacity="0.62" />
      <rect x="96" y="105" width="128" height="11" fill="#65497A" opacity="0.66" />
      <rect x="82" y="116" width="156" height="12" fill="#523A66" opacity="0.7" />
    </g>

    {/* Distant Sakura Hills Horizon */}
    <rect x="0" y="122" width="320" height="18" fill="#F8B5DF" opacity="0.68" />
    <rect x="0" y="128" width="110" height="12" fill="#FF9AD5" opacity="0.72" />
    <rect x="210" y="126" width="110" height="14" fill="#FF9AD5" opacity="0.72" />

    {/* Classic Pixelated Japanese Torii Gate (Left Midground) */}
    <g>
      {/* Top Kasagi Curved Beam */}
      <rect x="44" y="86" width="44" height="4" fill="#0A0A0A" />
      <rect x="40" y="84" width="6" height="3" fill="#0A0A0A" />
      <rect x="86" y="84" width="6" height="3" fill="#0A0A0A" />
      <rect x="45" y="89" width="42" height="3" fill="#D9386B" />
      {/* Secondary Nuki Crossbeam */}
      <rect x="48" y="96" width="36" height="3" fill="#D9386B" />
      <rect x="48" y="99" width="36" height="1" fill="#0A0A0A" />
      {/* Center Plaque */}
      <rect x="63" y="91" width="6" height="6" fill="#0A0A0A" />
      <rect x="64" y="92" width="4" height="4" fill="#FF9AD5" />
      {/* Two Pillars */}
      <rect x="52" y="92" width="4" height="46" fill="#D9386B" />
      <rect x="55" y="92" width="1" height="46" fill="#8C1D43" />
      <rect x="76" y="92" width="4" height="46" fill="#D9386B" />
      <rect x="79" y="92" width="1" height="46" fill="#8C1D43" />
      {/* Pillar Stone Bases */}
      <rect x="50" y="135" width="8" height="4" fill="#1F1824" />
      <rect x="74" y="135" width="8" height="4" fill="#1F1824" />
    </g>

    {/* Pixelated Japanese Stone Lantern (Tōrō, Right Midground) */}
    <g>
      <rect x="248" y="106" width="4" height="2" fill="#4B3E54" />
      <rect x="242" y="108" width="16" height="3" fill="#4B3E54" />
      <rect x="240" y="111" width="20" height="2" fill="#2F2536" />
      <rect x="244" y="113" width="12" height="7" fill="#2F2536" />
      {/* Warm Lantern Glow */}
      <rect x="246" y="114" width="8" height="5" fill="#FFE6A3" />
      <rect x="248" y="115" width="4" height="3" fill="#FFFFFF" />
      <rect x="243" y="120" width="14" height="2" fill="#4B3E54" />
      <rect x="247" y="122" width="6" height="14" fill="#63536E" />
      <rect x="243" y="136" width="14" height="3" fill="#3B2F45" />
    </g>

    {/* Sakura Blossom Lawn & Pixel Cobblestone Garden Path */}
    <rect x="0" y="138" width="320" height="42" fill="#FFD3EE" />
    <rect x="0" y="138" width="320" height="3" fill="#B82E96" opacity="0.35" />

    {/* Perspective Garden Stone Walkway */}
    <polygon points="122,138 198,138 242,180 78,180" fill="#FFF7FC" />
    <rect x="134" y="144" width="22" height="5" fill="#F2D7EA" />
    <rect x="164" y="144" width="20" height="5" fill="#F2D7EA" />
    <rect x="118" y="154" width="32" height="6" fill="#F2D7EA" />
    <rect x="158" y="154" width="34" height="6" fill="#F2D7EA" />
    <rect x="104" y="166" width="44" height="7" fill="#EBCBE2" />
    <rect x="156" y="166" width="48" height="7" fill="#EBCBE2" />

    {/* Fallen Pixel Petals & Mint Leaves Resting on Ground */}
    <rect x="28" y="146" width="4" height="2" fill="#FF9AD5" />
    <rect x="64" y="158" width="4" height="2" fill="#22C98A" />
    <rect x="88" y="149" width="3" height="2" fill="#FFFFFF" />
    <rect x="224" y="150" width="4" height="2" fill="#FF9AD5" />
    <rect x="260" y="162" width="4" height="2" fill="#22C98A" />
    <rect x="286" y="148" width="3" height="2" fill="#FFFFFF" />
  </svg>
);

const PixelEnvelopeSvg: React.FC<{
  spinning?: boolean;
  className?: string;
}> = ({ spinning = false, className = 'w-[210px] sm:w-[240px]' }) => (
  <svg
    viewBox="0 0 36 26"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={`block h-auto drop-shadow-[6px_6px_0_#0A0A0A] ${className}`}
  >
    {/* Ninja-Star Wind Corner Flashes While Spinning */}
    {spinning && (
      <g>
        <rect x="0" y="2" width="5" height="2" fill="#FF9AD5" />
        <rect x="31" y="22" width="5" height="2" fill="#FF9AD5" />
        <rect x="31" y="2" width="4" height="2" fill="#FFFFFF" />
        <rect x="1" y="22" width="4" height="2" fill="#22C98A" />
      </g>
    )}

    {/* Envelope Jet Ink Frame */}
    <rect x="1" y="5" width="34" height="1" fill="#0A0A0A" />
    <rect x="1" y="23" width="34" height="1" fill="#0A0A0A" />
    <rect x="1" y="5" width="1" height="19" fill="#0A0A0A" />
    <rect x="34" y="5" width="1" height="19" fill="#0A0A0A" />

    {/* Envelope Paper Body */}
    <rect x="2" y="6" width="32" height="17" fill="#FFFFFF" />
    <rect x="2" y="20" width="32" height="3" fill="#FFD6EE" />

    {/* Pixel Diagonal Fold */}
    <rect x="2" y="6" width="2" height="1" fill="#0A0A0A" />
    <rect x="4" y="7" width="2" height="1" fill="#0A0A0A" />
    <rect x="6" y="8" width="2" height="1" fill="#0A0A0A" />
    <rect x="8" y="9" width="2" height="1" fill="#0A0A0A" />
    <rect x="10" y="10" width="2" height="1" fill="#0A0A0A" />
    <rect x="12" y="11" width="2" height="1" fill="#0A0A0A" />
    <rect x="14" y="12" width="2" height="1" fill="#0A0A0A" />
    <rect x="16" y="13" width="4" height="1" fill="#0A0A0A" />
    <rect x="20" y="12" width="2" height="1" fill="#0A0A0A" />
    <rect x="22" y="11" width="2" height="1" fill="#0A0A0A" />
    <rect x="24" y="10" width="2" height="1" fill="#0A0A0A" />
    <rect x="26" y="9" width="2" height="1" fill="#0A0A0A" />
    <rect x="28" y="8" width="2" height="1" fill="#0A0A0A" />
    <rect x="30" y="7" width="2" height="1" fill="#0A0A0A" />
    <rect x="32" y="6" width="2" height="1" fill="#0A0A0A" />

    {/* Sakura Flap Shading */}
    <rect x="4" y="6" width="28" height="1" fill="#FFD6EE" />
    <rect x="6" y="7" width="24" height="1" fill="#FFD6EE" />
    <rect x="8" y="8" width="20" height="1" fill="#FF9AD5" />
    <rect x="10" y="9" width="16" height="1" fill="#FF9AD5" />
    <rect x="12" y="10" width="12" height="1" fill="#F3ACF0" />
    <rect x="14" y="11" width="8" height="1" fill="#F3ACF0" />
    <rect x="16" y="12" width="4" height="1" fill="#F3ACF0" />

    {/* Sakura Wax Seal */}
    <rect x="16" y="11" width="4" height="1" fill="#0A0A0A" />
    <rect x="15" y="12" width="6" height="4" fill="#0A0A0A" />
    <rect x="16" y="16" width="4" height="1" fill="#0A0A0A" />
    <rect x="16" y="12" width="4" height="4" fill="#B82E96" />
    <rect x="17" y="12" width="2" height="1" fill="#FF9AD5" />
    <rect x="16" y="13" width="1" height="2" fill="#FF9AD5" />
    <rect x="19" y="13" width="1" height="2" fill="#FF9AD5" />
    <rect x="17" y="15" width="2" height="1" fill="#FF9AD5" />
    <rect x="17" y="13" width="2" height="2" fill="#FFFFFF" />
  </svg>
);

interface SakuraBurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  maxSize: number;
  color: string;
  trim: string;
  alpha: number;
  born: number;
  life: number;
  kind: 'puff' | 'blossom' | 'petal';
}

/**
 * 60fps Crisp Pure White & Sakura Pink Pixel Puffs + Blossom Burst Canvas
 * Zero muddy/dark fog — clean anime pixel clouds & petals that part swiftly into the Homepage.
 */
const PixelBlastSmogCanvas: React.FC<{ active: boolean }> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const startTime = performance.now();

    const puffPalette = [
      { c: '#FFFFFF', t: '#FFD6EE' },
      { c: '#FFF5FB', t: '#FF9AD5' },
      { c: '#FFD6EE', t: '#FF9AD5' },
      { c: '#FF9AD5', t: '#B82E96' },
    ];

    const particles: SakuraBurstParticle[] = [];

    // 1) Crisp, airy ring of Pure White & Sakura Pink stepped anime pixel puffs (no grey/black fog!)
    const puffCount = 42;
    for (let i = 0; i < puffCount; i++) {
      const angle = (Math.PI * 2 * i) / puffCount + (Math.random() - 0.5) * 0.2;
      const ringOffset = 34 + Math.random() * 48;
      const speed = 220 + Math.random() * Math.max(w, h) * 0.44;
      const pal = puffPalette[i % puffPalette.length];
      const baseSize = 18 + Math.floor(Math.random() * 22);
      particles.push({
        x: cx + Math.cos(angle) * ringOffset,
        y: cy + Math.sin(angle) * ringOffset,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        size: baseSize,
        maxSize: baseSize * (1.35 + Math.random() * 0.45),
        color: pal.c,
        trim: pal.t,
        alpha: 0.92,
        born: startTime + Math.random() * 90,
        life: 820 + Math.random() * 260,
        kind: 'puff',
      });
    }

    // 2) Crisp 5-pixel Sakura Blossom Flowers & Petals bursting cleanly outward
    for (let i = 0; i < 64; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 260 + Math.random() * 520;
      const isFlower = i % 2 === 0;
      particles.push({
        x: cx + (Math.random() - 0.5) * 32,
        y: cy + (Math.random() - 0.5) * 32,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: isFlower ? 5 : 6,
        maxSize: isFlower ? 6 : 7,
        color: i % 5 === 0 ? '#22C98A' : i % 3 === 0 ? '#FFFFFF' : '#FF9AD5',
        trim: '#B82E96',
        alpha: 1,
        born: startTime + Math.random() * 60,
        life: 780 + Math.random() * 340,
        kind: isFlower ? 'blossom' : 'petal',
      });
    }

    let rafId = 0;
    let lastNow = startTime;

    const drawParticle = (p: SakuraBurstParticle, curSize: number, alpha: number) => {
      const snap = 6;
      const px = Math.round(p.x / snap) * snap;
      const py = Math.round(p.y / snap) * snap;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      if (p.kind === 'blossom') {
        const s = Math.max(4, Math.round(curSize));
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py - s, s, s);
        ctx.fillRect(px - s, py, s, s);
        ctx.fillRect(px + s, py, s, s);
        ctx.fillRect(px, py + s, s, s);
        ctx.fillStyle = p.trim;
        ctx.fillRect(px, py, s, s);
      } else if (p.kind === 'petal') {
        const s = Math.max(4, Math.round(curSize));
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, s, s);
        ctx.fillRect(px + s, py + Math.round(s * 0.5), s, s);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px, py, 2, 2);
      } else {
        // Crisp stepped Pure White / Sakura Pink anime cloud puff (no dark muddy fill)
        const s = Math.max(12, Math.round(curSize / snap) * snap);
        const half = Math.round(s / 2);

        // Soft sakura pixel rim
        ctx.fillStyle = p.trim;
        ctx.fillRect(px - half + 3, py - half + 4, s, s);
        ctx.fillRect(px - half - snap + 3, py - Math.round(half * 0.45) + 4, s + snap * 2, Math.round(s * 0.65));

        // Crisp pure white / blush cloud cluster
        ctx.fillStyle = p.color;
        ctx.fillRect(px - half, py - half, s, s);
        ctx.fillRect(px - half - snap, py - Math.round(half * 0.45), s + snap * 2, Math.round(s * 0.62));
        ctx.fillRect(px - Math.round(half * 0.55), py - half - snap, Math.round(s * 0.72), s + snap);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      ctx.clearRect(0, 0, w, h);

      let aliveCount = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (now < p.born) {
          aliveCount += 1;
          continue;
        }
        const age = now - p.born;
        if (age >= p.life) continue;
        aliveCount += 1;

        const t = age / p.life;
        const drag = p.kind === 'puff' ? 0.93 : 0.965;
        p.vx *= Math.pow(drag, dt * 60);
        p.vy *= Math.pow(drag, dt * 60);
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Crisp pop-in and clean shrink-out so puffs vanish cleanly with zero fogginess
        const scaleCurve = t < 0.35 ? 0.7 + (t / 0.35) * 0.45 : 1.15 - ((t - 0.35) / 0.65) * 0.65;
        const curSize = p.size + (p.maxSize - p.size) * Math.max(0.25, scaleCurve);
        const fade = t < 0.14 ? t / 0.14 : t > 0.55 ? (1 - t) / 0.45 : 1;
        drawParticle(p, curSize, p.alpha * fade);
      }

      if (aliveCount > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[165] h-full w-full"
    />
  );
};

export const EnvelopeIntro: React.FC<EnvelopeIntroProps> = ({
  motionOn,
  onComplete,
}) => {
  const [phase, setPhase] = useState<IntroPhase>('ready');
  const [waveTick, setWaveTick] = useState(false);
  const timersRef = useRef<number[]>([]);

  // Friendly wave loop while waiting for the visitor to click the envelope
  useEffect(() => {
    if (!motionOn || phase !== 'ready') return;
    const id = window.setInterval(() => {
      setWaveTick((w) => !w);
    }, 340);
    return () => window.clearInterval(id);
  }, [motionOn, phase]);

  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, [onComplete]);

  const handleLaunch = () => {
    if (phase !== 'ready') return;
    unlockAudioOnGesture();
    const soundLevel = loadSavedSoundLevel();

    if (!motionOn) {
      playEnvelopeOpen(soundLevel);
      onComplete();
      return;
    }

    // Beat 1: Human character winds up and throws the envelope
    playEnvelopeThrow(soundLevel);
    setPhase('windup');

    const t1 = window.setTimeout(() => {
      setPhase('throw');
    }, 160);

    // Beat 2: Spinning Ninja-Star / Disc envelope flies straight at the viewer
    const t2 = window.setTimeout(() => {
      setPhase('spinning');
      playShurikenSpin(soundLevel);
    }, 380);

    // Beat 3: Screen Impact -> Luminous Sakura Flash + Crisp White & Pink Pixel Puffs + Petals
    const t3 = window.setTimeout(() => {
      setPhase('blast');
      playPixelBlast(soundLevel);
      triggerNeuronWave({
        x: Math.round(window.innerWidth * 0.5),
        y: Math.round(window.innerHeight * 0.5),
        variant: 'page',
        accent: '#FF9AD5',
      });
    }, 1110);

    // Beat 4: Puffs and petals part briskly revealing the crisp Homepage underneath
    const t4 = window.setTimeout(() => {
      setPhase('clearing');
    }, 1780);

    const t5 = window.setTimeout(() => {
      onComplete();
    }, 2320);

    timersRef.current.push(t1, t2, t3, t4, t5);
  };

  const humanPose: HumanPose =
    phase === 'windup'
      ? 'windup'
      : phase === 'throw' || phase === 'spinning'
        ? 'throw'
        : waveTick
          ? 'waveB'
          : 'waveA';

  const sceneVisible = phase !== 'clearing';
  const blastActive = phase === 'blast' || phase === 'clearing';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tarun Portfolio Japan Sakura Season Envelope Launch"
      className="fixed inset-0 z-[150] flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Main Japan Sakura Backdrop Layer (fades cleanly as crisp puffs & petals part) */}
      <div
        className={`absolute inset-0 bg-gradient-to-b from-[#FFC7E7] via-[#FFF1FA] to-[#FFD8EE] transition-opacity duration-400 ${
          sceneVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <JapanSakuraBackdrop />

        {/* Falling Pixel Sakura Petals, Flowers & Leaves */}
        <SakuraFallCanvas active={motionOn && sceneVisible} density="intro" />

        {/* Lush Overhanging Sakura Branches & Flanking Pixel Cherry Trees */}
        <PixelSakuraBranch className="pointer-events-none absolute top-0 left-0 h-28 w-56 md:h-36 md:w-72" />
        <PixelSakuraBranch
          flipX
          className="pointer-events-none absolute top-0 right-0 h-28 w-56 md:h-36 md:w-72"
        />
        <PixelSakuraTree className="pointer-events-none absolute -bottom-2 -left-4 hidden h-56 w-56 sm:block lg:h-72 lg:w-72" />
        <PixelSakuraTree
          flipX
          className="pointer-events-none absolute -right-4 -bottom-2 hidden h-56 w-56 sm:block lg:h-72 lg:w-72"
        />
      </div>

      {/* Quiet Skip Button */}
      {sceneVisible && (
        <button
          type="button"
          onClick={onComplete}
          className="btn-secondary btn-sm absolute top-5 right-5 z-[175]"
        >
          Skip Intro →
        </button>
      )}

      {/* Stage 1 & 2: Standing Waving Pixelated Human Character + Clickable Envelope */}
      {(phase === 'ready' || phase === 'windup' || phase === 'throw') && (
        <div className="relative z-20 flex w-full max-w-4xl flex-col items-center px-6 text-center">
          <div className="rounded-xl border-2 border-[var(--ink)] bg-white/95 px-4 py-1.5 font-mono-num text-xs font-extrabold tracking-widest text-[var(--rose)] shadow-[3px_3px_0_#FF9AD5] sm:text-sm">
            SAKURA SEASON · TARUN&apos;S AI &amp; DATA SCIENCE PORTFOLIO
          </div>

          <div className="mt-6 flex flex-col items-center justify-center gap-6 sm:mt-8 sm:flex-row sm:items-end sm:gap-12">
            {/* Tall Standing Full-Body Pixelated Male Human Character (Waving -> Throwing) */}
            <div
              className={`relative flex flex-col items-center ${
                phase === 'throw' ? 'human-throw-lunge' : ''
              }`}
            >
              {/* Playful Speech Bubble */}
              <div className="mb-2.5 rounded-2xl border-2 border-[var(--ink)] bg-white px-4 py-2 text-sm font-extrabold text-[var(--ink)] shadow-[4px_4px_0_#FF9AD5]">
                {phase === 'ready'
                  ? 'Hey there! Click the envelope!'
                  : phase === 'windup'
                    ? 'Ready... steady...'
                    : 'Incoming!! Catch it!'}
              </div>

              {/* Tall Standing Human Pixel Sprite */}
              <div className="relative flex flex-col items-center">
                <PixelHumanCharacter pose={humanPose} />
                <div
                  aria-hidden="true"
                  className="-mt-1 h-2.5 w-28 rounded-full bg-[#0A0A0A]/22"
                />
              </div>
            </div>

            {/* Clickable Pixelated Sakura Envelope */}
            <button
              type="button"
              onClick={handleLaunch}
              aria-label="Click envelope so Tarun throws it and opens the portfolio"
              className={`group mb-4 flex flex-col items-center focus:outline-none ${
                phase === 'ready' ? 'envelope-float cursor-pointer' : 'pointer-events-none opacity-85'
              }`}
            >
              <div className="transition-transform duration-150 group-hover:scale-108">
                <PixelEnvelopeSvg />
              </div>
              <span className="mt-4 inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ink)] bg-[#0A0A0A] px-5 py-2.5 text-sm font-extrabold text-[#FF9AD5] shadow-[4px_4px_0_#FF9AD5] transition-colors group-hover:bg-[#FF9AD5] group-hover:text-[#0A0A0A]">
                Open Tarun&apos;s Portfolio
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Stage 3: Ninja-Star / Disc Spinning Envelope Flying Straight At Screen */}
      {phase === 'spinning' && (
        <div className="relative z-30 flex flex-col items-center justify-center">
          <svg
            viewBox="0 0 200 200"
            shapeRendering="crispEdges"
            aria-hidden="true"
            className="pointer-events-none absolute h-[420px] w-[420px] opacity-85 sm:h-[560px] sm:w-[560px]"
          >
            <rect x="98" y="4" width="4" height="32" fill="#FF9AD5" />
            <rect x="98" y="164" width="4" height="32" fill="#FF9AD5" />
            <rect x="4" y="98" width="32" height="4" fill="#FF9AD5" />
            <rect x="164" y="98" width="32" height="4" fill="#FF9AD5" />
            <rect x="26" y="26" width="16" height="6" fill="#0A0A0A" />
            <rect x="158" y="26" width="16" height="6" fill="#FFFFFF" />
            <rect x="26" y="168" width="16" height="6" fill="#FFFFFF" />
            <rect x="158" y="168" width="16" height="6" fill="#22C98A" />
          </svg>

          <div className="envelope-shuriken-zoom">
            <PixelEnvelopeSvg spinning className="w-[230px] sm:w-[270px]" />
          </div>
        </div>
      )}

      {/* Stage 4: Luminous Sakura Pink Impact Flash + Welcome Crest */}
      {phase === 'blast' && (
        <>
          <div
            aria-hidden="true"
            className="sakura-blast-flash pointer-events-none fixed inset-0 z-[160] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.92)_0%,rgba(255,154,213,0.62)_52%,rgba(255,214,238,0)_100%)]"
          />

          <div className="letter-pop-out relative z-[170] w-[min(90vw,540px)] rounded-2xl border-2 border-[var(--ink)] bg-[#0A0A0A] px-7 py-6 text-center shadow-[7px_7px_0_#FF9AD5]">
            <p className="font-mono-num text-xs font-extrabold tracking-widest text-[#FF9AD5]">
              WELCOME TO THE PORTFOLIO OF
            </p>
            <div className="mt-3 flex justify-center">
              <PixelBitmapText
                text="TARUN"
                bold
                fluid
                color="#FF9AD5"
                className="block max-h-[68px] w-full max-w-[360px] drop-shadow-[3px_3px_0_#B82E96]"
              />
            </div>
            <p className="mt-3 text-base font-bold text-white">
              AI · Machine Learning · Data Science
            </p>
          </div>
        </>
      )}

      {/* Crisp White & Sakura Pink Pixel Cloud Puffs + Petals Canvas */}
      {blastActive && <PixelBlastSmogCanvas active={blastActive} />}
    </div>
  );
};
