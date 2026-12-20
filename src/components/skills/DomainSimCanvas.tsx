import React, { useEffect, useRef, useState } from 'react';
import { getAdaptiveDpr, subscribePerformanceTier } from '../../utils/performanceTier';
import { DOMAIN_NEURAL_META } from './neuralTopology';

interface DomainSimCanvasProps {
  domainId: string;
  paused: boolean;
  isInView: boolean;
  compact?: boolean;
}

interface SamplePt {
  x: number;
  y: number;
  cls: 0 | 1;
}

const DEFAULT_ML_POINTS: SamplePt[] = [
  { x: 0.22, y: 0.28, cls: 0 },
  { x: 0.28, y: 0.36, cls: 0 },
  { x: 0.18, y: 0.44, cls: 0 },
  { x: 0.33, y: 0.22, cls: 0 },
  { x: 0.38, y: 0.39, cls: 0 },
  { x: 0.72, y: 0.68, cls: 1 },
  { x: 0.65, y: 0.76, cls: 1 },
  { x: 0.8, y: 0.56, cls: 1 },
  { x: 0.59, y: 0.61, cls: 1 },
  { x: 0.75, y: 0.33, cls: 0 },
  { x: 0.27, y: 0.72, cls: 1 },
  { x: 0.52, y: 0.48, cls: 1 },
  { x: 0.48, y: 0.34, cls: 0 },
];

const NLP_TOKENS = ['hybrid', 'RAG', 'retrieves', 'grounded', 'chunks', 'via', 'RRF'];
const ATTENTION_MATRIX: number[][] = [
  [0.32, 0.48, 0.12, 0.04, 0.02, 0.01, 0.01],
  [0.26, 0.24, 0.18, 0.08, 0.14, 0.02, 0.08],
  [0.06, 0.28, 0.18, 0.16, 0.22, 0.02, 0.08],
  [0.08, 0.14, 0.16, 0.26, 0.28, 0.02, 0.06],
  [0.03, 0.18, 0.22, 0.24, 0.2, 0.02, 0.11],
  [0.04, 0.1, 0.18, 0.12, 0.18, 0.1, 0.28],
  [0.14, 0.28, 0.16, 0.06, 0.14, 0.02, 0.2],
];

const DATA_SAMPLES = [
  -2.1, -1.65, -1.35, -1.2, -0.95, -0.82, -0.7, -0.58, -0.42, -0.35, -0.25, -0.18,
  -0.12, -0.05, 0.02, 0.09, 0.16, 0.21, 0.28, 0.36, 0.44, 0.56, 0.65, 0.78, 0.92,
  1.15, 1.38, 1.72, 2.08, 3.18,
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type MatrixPreset = 'shear' | 'scale' | 'rotate';
type LossPreset = 'bowl' | 'rosenbrock' | 'saddle';

const MATRIX_TARGETS: Record<MatrixPreset, [number, number, number, number]> = {
  shear: [1.18, 0.62, 0.0, 0.92],
  scale: [1.42, 0.0, 0.0, 0.68],
  rotate: [0.84, -0.54, 0.54, 0.84],
};

function lossValue(x: number, y: number, preset: LossPreset): number {
  if (preset === 'bowl') {
    return 0.7 * x * x + 1.9 * y * y;
  }
  if (preset === 'saddle') {
    return x * x * 0.85 - y * y * 0.55 + 0.25 * Math.pow(y, 4);
  }
  // Scaled Rosenbrock-style banana valley centered nicely
  const a = x * 1.15;
  const b = y * 1.15 + 0.35;
  return 0.12 * (Math.pow(1 - a, 2) + 8 * Math.pow(b - a * a, 2));
}

function lossGrad(x: number, y: number, preset: LossPreset): [number, number] {
  const eps = 0.002;
  const gx = (lossValue(x + eps, y, preset) - lossValue(x - eps, y, preset)) / (2 * eps);
  const gy = (lossValue(x, y + eps, preset) - lossValue(x, y - eps, preset)) / (2 * eps);
  return [gx, gy];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Smooth high-DPI interactive canvas simulations tailored to each of the 8 skill domains */
export const DomainSimCanvas: React.FC<DomainSimCanvasProps> = ({
  domainId,
  paused,
  isInView,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef(0);
  const pointerRef = useRef<{ x: number; y: number; inside: boolean }>({
    x: 0.5,
    y: 0.5,
    inside: false,
  });

  // Per-domain interactive states
  const [mlKernel, setMlKernel] = useState<'rbf' | 'linear'>('rbf');
  const [mlClass, setMlClass] = useState<0 | 1>(1);
  const mlPointsRef = useRef<SamplePt[]>(DEFAULT_ML_POINTS.map((p) => ({ ...p })));
  const [mlResetTick, setMlResetTick] = useState(0);
  const [simInteractTick, setSimInteractTick] = useState(0);

  const [matrixPreset, setMatrixPreset] = useState<MatrixPreset>('shear');
  const [lossPreset, setLossPreset] = useState<LossPreset>('rosenbrock');
  const [spread, setSpread] = useState(1.0);
  const [shift, setShift] = useState(0.0);
  const [burstMode, setBurstMode] = useState(false);

  const hoveredNeuronRef = useRef<{ layer: number; idx: number }>({ layer: 0, idx: 1 });
  const pulseWaveRef = useRef<{ t: number; dir: 'fwd' | 'bwd'; layer: number; idx: number }>({
    t: 0,
    dir: 'fwd',
    layer: 0,
    idx: 1,
  });

  const hoveredTokenRef = useRef<number>(1);
  const optRef = useRef({
    startX: -1.15,
    startY: 0.85,
    sgd: [] as [number, number][],
    mom: [] as [number, number][],
    adam: [] as [number, number][],
    vx: 0,
    vy: 0,
    mx: 0,
    my: 0,
    ax: 0,
    ay: 0,
    step: 0,
  });

  const resetOptimizer = (sx: number, sy: number) => {
    optRef.current = {
      startX: sx,
      startY: sy,
      sgd: [[sx, sy]],
      mom: [[sx, sy]],
      adam: [[sx, sy]],
      vx: 0,
      vy: 0,
      mx: 0,
      my: 0,
      ax: 0,
      ay: 0,
      step: 0,
    };
  };

  useEffect(() => {
    if (domainId === 'optimization') {
      if (lossPreset === 'bowl') resetOptimizer(-1.25, 0.88);
      else if (lossPreset === 'saddle') resetOptimizer(-0.08, -1.02);
      else resetOptimizer(-1.05, 0.92);
    }
  }, [domainId, lossPreset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const meta = DOMAIN_NEURAL_META[domainId] ?? DOMAIN_NEURAL_META['ai-ml'];
    let rafId = 0;
    let last = performance.now();

    // Offscreen low-res raster buffer for smooth heatmap simulations
    const heatCanvas = document.createElement('canvas');
    heatCanvas.width = 96;
    heatCanvas.height = 58;
    const heatCtx = heatCanvas.getContext('2d');

    const infraPackets: { lane: number; prog: number; speed: number; cached: boolean }[] = Array.from(
      { length: 11 },
      (_, i) => ({
        lane: i % 3,
        prog: (i * 0.19) % 1,
        speed: 0.24 + (i % 4) * 0.045,
        cached: i % 3 === 0,
      })
    );

    const resize = () => {
      const target = canvas.parentElement ?? canvas;
      const rect = target.getBoundingClientRect();
      const dpr = getAdaptiveDpr(2);
      const nextW = Math.max(1, Math.floor(rect.width * dpr));
      const nextH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: rect.width, h: rect.height };
    };

    let { w, h } = resize();
    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        ({ w, h } = resize());
      });
    });
    ro.observe(canvas.parentElement ?? canvas);

    const drawGridBg = (alpha = 0.06) => {
      ctx.fillStyle = '#070512';
      ctx.fillRect(0, 0, w, h);

      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, hexToRgba(meta.color, 0.13));
      bgGrad.addColorStop(1, 'rgba(7,5,18,0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = 1;
      const step = 28;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    };

    const drawML = () => {
      ctx.fillStyle = '#070512';
      ctx.fillRect(0, 0, w, h);
      const pts = mlPointsRef.current;

      if (heatCtx) {
        const hw = heatCanvas.width;
        const hh = heatCanvas.height;
        const img = heatCtx.createImageData(hw, hh);
        const data = img.data;

        // Compute linear centroid normal for linear mode
        let c0x = 0, c0y = 0, n0 = 0, c1x = 0, c1y = 0, n1 = 0;
        for (const p of pts) {
          if (p.cls === 0) { c0x += p.x; c0y += p.y; n0++; }
          else { c1x += p.x; c1y += p.y; n1++; }
        }
        c0x /= Math.max(1, n0); c0y /= Math.max(1, n0);
        c1x /= Math.max(1, n1); c1y /= Math.max(1, n1);
        const nx = c1x - c0x;
        const ny = c1y - c0y;
        const mx = (c0x + c1x) * 0.5;
        const my = (c0y + c1y) * 0.5;

        for (let py = 0; py < hh; py++) {
          const y = py / (hh - 1);
          for (let px = 0; px < hw; px++) {
            const x = px / (hw - 1);
            let score = 0;
            if (mlKernel === 'linear') {
              score = (x - mx) * nx * 6 + (y - my) * ny * 6;
            } else {
              let num = 0;
              let den = 0.0001;
              for (const p of pts) {
                const dx = x - p.x;
                const dy = y - p.y;
                const wt = Math.exp(-(dx * dx + dy * dy) / 0.036);
                num += wt * (p.cls === 1 ? 1 : -1);
                den += wt;
              }
              score = (num / den) * 2.4;
            }
            const prob = 1 / (1 + Math.exp(-score));
            const boundary = Math.exp(-Math.pow(score, 2) * 14);
            const idx = (py * hw + px) * 4;
            // Rose (#FF8AD2) for class 0 vs Cobalt-Cyan (#60A5FA) for class 1
            data[idx] = Math.round(255 * (1 - prob) * 0.34 + 52 * prob * 0.35 + boundary * 245 * 0.52);
            data[idx + 1] = Math.round(118 * (1 - prob) * 0.34 + 178 * prob * 0.35 + boundary * 240 * 0.52);
            data[idx + 2] = Math.round(196 * (1 - prob) * 0.34 + 255 * prob * 0.4 + boundary * 255 * 0.6);
            data[idx + 3] = 255;
          }
        }
        heatCtx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(heatCanvas, 0, 0, w, h);
      }

      // Subtle breathing radar ring
      const pulse = 0.5 + 0.5 * Math.sin(timeRef.current * 2.1);
      for (const p of pts) {
        const px = p.x * w;
        const py = p.y * h;
        const col = p.cls === 0 ? '#FF8AD2' : '#60A5FA';
        ctx.beginPath();
        ctx.arc(px, py, 9 + pulse * 3, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(col, 0.14);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#070512';
        ctx.stroke();
      }

      // Subtle corner readout
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.fillText(`${mlKernel.toUpperCase()} · ${pts.length} pts`, 10, h - 10);
    };

    const drawDL = (dt: number) => {
      drawGridBg(0.045);
      const layers = [3, 5, 4, 2];
      const coords: { x: number; y: number; layer: number; idx: number }[][] = layers.map((count, li) => {
        const lx = w * (0.14 + (li / (layers.length - 1)) * 0.72);
        return Array.from({ length: count }, (_, ni) => {
          const span = Math.min(h * 0.74, count * 42);
          const ly = h * 0.5 - span * 0.5 + (count === 1 ? span * 0.5 : (ni / (count - 1)) * span);
          return { x: lx, y: ly, layer: li, idx: ni };
        });
      });

      const wave = pulseWaveRef.current;
      if (!paused) {
        wave.t += dt * 1.15;
        if (wave.t > 1.55) {
          wave.t = 0;
          wave.dir = wave.dir === 'fwd' ? 'bwd' : 'fwd';
        }
      }

      const activeX =
        wave.dir === 'fwd'
          ? 0.12 + (wave.t / 1.35) * 0.76
          : 0.88 - (wave.t / 1.35) * 0.76;
      const waveCol = wave.dir === 'fwd' ? '#2DD4BF' : '#FF8AD2';

      // Draw weighted edges + traveling signals
      for (let li = 0; li < coords.length - 1; li++) {
        for (const a of coords[li]) {
          for (const b of coords[li + 1]) {
            const weight = Math.sin(a.idx * 2.1 + b.idx * 1.7 + li * 0.9);
            const focused =
              hoveredNeuronRef.current.layer === a.layer && hoveredNeuronRef.current.idx === a.idx ||
              hoveredNeuronRef.current.layer === b.layer && hoveredNeuronRef.current.idx === b.idx;
            const midNorm = (a.x + b.x) * 0.5 / w;
            const waveBoost = Math.exp(-Math.pow((midNorm - activeX) * 5.2, 2));

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = focused || waveBoost > 0.35
              ? hexToRgba(waveBoost > 0.35 ? waveCol : '#60A5FA', 0.28 + waveBoost * 0.62)
              : hexToRgba(weight > 0 ? '#60A5FA' : '#A78BFA', 0.14 + Math.abs(weight) * 0.12);
            ctx.lineWidth = focused ? 1.9 : 1 + waveBoost * 1.4;
            ctx.stroke();

            if (waveBoost > 0.4 && (a.idx + b.idx) % 2 === 0) {
              const p = clamp((activeX * w - a.x) / (b.x - a.x), 0, 1);
              const px = a.x + (b.x - a.x) * p;
              const py = a.y + (b.y - a.y) * p;
              ctx.beginPath();
              ctx.arc(px, py, 2.4, 0, Math.PI * 2);
              ctx.fillStyle = waveCol;
              ctx.fill();
            }
          }
        }
      }

      // Draw neurons
      for (const layerNodes of coords) {
        for (const n of layerNodes) {
          const isHover =
            hoveredNeuronRef.current.layer === n.layer &&
            hoveredNeuronRef.current.idx === n.idx;
          const waveDist = Math.exp(-Math.pow((n.x / w - activeX) * 6, 2));
          const act = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeRef.current * 2 + n.layer + n.idx));

          ctx.beginPath();
          ctx.arc(n.x, n.y, (isHover ? 14 : 9) + waveDist * 5, 0, Math.PI * 2);
          ctx.fillStyle = hexToRgba(waveDist > 0.3 ? waveCol : '#60A5FA', 0.18 + waveDist * 0.28);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(n.x, n.y, isHover ? 7.5 : 6, 0, Math.PI * 2);
          ctx.fillStyle = '#0D1530';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isHover ? '#FFFFFF' : waveDist > 0.3 ? waveCol : '#60A5FA';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(n.x, n.y, 2.5 + act * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = hexToRgba(waveCol, 0.5 + act * 0.5);
          ctx.fill();
        }
      }

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = wave.dir === 'fwd' ? '#5EEAD4' : '#F9A8D4';
      ctx.fillText(wave.dir === 'fwd' ? 'FORWARD →' : '← BACKPROP ∂L/∂w', 10, h - 10);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.56)';
      ctx.fillText('IN   HIDDEN   OUT', w - 118, h - 10);
    };

    const drawNLP = () => {
      drawGridBg(0.045);
      const count = NLP_TOKENS.length;
      const padX = 24;
      const usableW = w - padX * 2;
      const tokY = h * 0.36;
      const tokPositions = NLP_TOKENS.map((_, i) => padX + (i / (count - 1)) * usableW);

      const src = hoveredTokenRef.current;
      const row = ATTENTION_MATRIX[src] ?? ATTENTION_MATRIX[0];

      // Draw multi-head curved attention arcs above/below tokens
      for (let j = 0; j < count; j++) {
        const wt = row[j];
        if (wt < 0.04) continue;
        const x1 = tokPositions[src];
        const x2 = tokPositions[j];
        const midX = (x1 + x2) * 0.5;
        const archH = Math.min(62, 18 + Math.abs(x2 - x1) * 0.32);

        ctx.beginPath();
        ctx.moveTo(x1, tokY - 12);
        ctx.quadraticCurveTo(midX, tokY - 12 - archH, x2, tokY - 12);
        ctx.strokeStyle = hexToRgba(j === src ? '#FDE68A' : '#A78BFA', 0.25 + wt * 1.4);
        ctx.lineWidth = 1.1 + wt * 6.5;
        ctx.stroke();

        // Moving token signal bead
        if (!paused) {
          const rawT = timeRef.current * (0.45 + wt) + j * 0.17;
          const t = ((rawT % 1) + 1) % 1;
          const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
          const by = (1 - t) * (1 - t) * (tokY - 12) + 2 * (1 - t) * t * (tokY - 12 - archH) + t * t * (tokY - 12);
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = '#F5F3FF';
          ctx.fill();
        }
      }

      // Draw token pills
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < count; i++) {
        const x = tokPositions[i];
        const wt = row[i];
        const isSrc = i === src;
        const bw = Math.max(40, ctx.measureText(NLP_TOKENS[i]).width + 12);
        ctx.fillStyle = isSrc ? '#A78BFA' : hexToRgba('#1E163B', 0.92);
        ctx.strokeStyle = isSrc ? '#FFFFFF' : hexToRgba('#A78BFA', 0.28 + wt * 1.2);
        ctx.lineWidth = isSrc ? 1.8 : 1;
        ctx.beginPath();
        ctx.roundRect(x - bw / 2, tokY - 11, bw, 22, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isSrc ? '#090615' : `rgba(245, 243, 255, ${0.58 + wt * 0.9})`;
        ctx.fillText(NLP_TOKENS[i], x, tokY);
      }

      // Bottom RRF Fusion bars (Dense + BM25)
      ctx.textAlign = 'left';
      const barTop = h * 0.62;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(221, 214, 254, 0.72)';
      ctx.fillText('HYBRID RETRIEVAL · RRF (k=60)', padX, barTop - 8);

      const docs = [
        { label: 'Doc 04', dense: 0.78, lex: 0.64 },
        { label: 'Doc 01', dense: 0.62, lex: 0.81 },
        { label: 'Doc 07', dense: 0.44, lex: 0.35 },
      ];
      docs.forEach((d, idx) => {
        const y = barTop + idx * 17 + 8;
        const sway = Math.sin(timeRef.current * 1.6 + idx) * 0.05;
        const dW = (usableW - 60) * (d.dense + sway) * 0.56;
        const lW = (usableW - 60) * (d.lex - sway * 0.7) * 0.42;

        ctx.fillStyle = 'rgba(248, 250, 252, 0.68)';
        ctx.fillText(d.label, padX, y + 1);

        ctx.fillStyle = '#A78BFA';
        ctx.fillRect(padX + 46, y - 4, Math.max(8, dW), 8);
        ctx.fillStyle = '#34D399';
        ctx.fillRect(padX + 48 + Math.max(8, dW), y - 4, Math.max(6, lW), 8);
      });
    };

    const drawDataScience = () => {
      drawGridBg(0.045);
      const padX = 24;
      const baseY = h * 0.78;
      const topY = h * 0.16;
      const plotW = w - padX * 2;
      const plotH = baseY - topY;
      const xMin = -3.8;
      const xMax = 4.2;
      const mapX = (v: number) => padX + ((v - xMin) / (xMax - xMin)) * plotW;

      const transformed = DATA_SAMPLES.map((s) => s * spread + shift);

      // Histogram bins
      const bins = 18;
      const counts = new Array(bins).fill(0);
      for (const v of transformed) {
        const bi = Math.floor(((v - xMin) / (xMax - xMin)) * bins);
        if (bi >= 0 && bi < bins) counts[bi]++;
      }
      const maxC = Math.max(1, ...counts);
      const binW = plotW / bins;
      for (let i = 0; i < bins; i++) {
        const bh = (counts[i] / maxC) * plotH * 0.66;
        ctx.fillStyle = 'rgba(52, 211, 153, 0.18)';
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
        ctx.lineWidth = 1;
        ctx.fillRect(padX + i * binW + 1, baseY - bh, binW - 2, bh);
        ctx.strokeRect(padX + i * binW + 1, baseY - bh, binW - 2, bh);
      }

      // Compute smooth Gaussian KDE
      const bw = 0.42 * spread + 0.12;
      const kdePts: [number, number][] = [];
      let maxD = 0.001;
      for (let i = 0; i <= 90; i++) {
        const xv = xMin + (i / 90) * (xMax - xMin);
        let d = 0;
        for (const s of transformed) {
          const z = (xv - s) / bw;
          d += Math.exp(-0.5 * z * z);
        }
        if (d > maxD) maxD = d;
        kdePts.push([xv, d]);
      }

      // Filled KDE curve
      ctx.beginPath();
      ctx.moveTo(mapX(xMin), baseY);
      for (const [xv, d] of kdePts) {
        const breathe = 1 + 0.025 * Math.sin(timeRef.current * 2 + xv);
        ctx.lineTo(mapX(xv), baseY - (d / maxD) * plotH * 0.9 * breathe);
      }
      ctx.lineTo(mapX(xMax), baseY);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, topY, 0, baseY);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0.42)');
      grad.addColorStop(1, 'rgba(52, 211, 153, 0.02)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      kdePts.forEach(([xv, d], idx) => {
        const breathe = 1 + 0.025 * Math.sin(timeRef.current * 2 + xv);
        const px = mapX(xv);
        const py = baseY - (d / maxD) * plotH * 0.9 * breathe;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#6EE7B7';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Mean & ±3σ whiskers
      const mean = transformed.reduce((a, b) => a + b, 0) / transformed.length;
      const std = Math.sqrt(
        transformed.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / transformed.length
      );
      const hi3 = mean + 2.2 * std;

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#F5C76B';
      ctx.beginPath();
      ctx.moveTo(mapX(mean), topY);
      ctx.lineTo(mapX(mean), baseY);
      ctx.stroke();
      ctx.strokeStyle = '#FB7185';
      ctx.beginPath();
      ctx.moveTo(mapX(hi3), topY + 12);
      ctx.lineTo(mapX(hi3), baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Highlight outlier point(s)
      for (const v of transformed) {
        if (Math.abs(v - mean) > 2.2 * std) {
          ctx.beginPath();
          ctx.arc(mapX(v), baseY - 6, 6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(mapX(v), baseY - 6, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#FB7185';
          ctx.fill();
        }
      }

      // Baseline axis
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(padX, baseY);
      ctx.lineTo(w - padX, baseY);
      ctx.stroke();

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText(`μ=${mean.toFixed(2)}  σ=${std.toFixed(2)}`, padX, h - 10);
      ctx.fillStyle = '#FDA4AF';
      ctx.fillText('Outlier tail', Math.min(w - 86, mapX(hi3) - 18), topY + 8);
    };

    const drawMathStats = () => {
      drawGridBg(0.03);
      const cx = w * 0.5;
      const cy = h * 0.53;
      const unit = Math.min(w, h) * 0.23;

      const target = MATRIX_TARGETS[matrixPreset];
      const morph = 0.5 - 0.5 * Math.cos(timeRef.current * 1.15);
      const a = 1 + (target[0] - 1) * morph;
      const b = target[1] * morph;
      const c = target[2] * morph;
      const d = 1 + (target[3] - 1) * morph;
      const det = a * d - b * c;

      const tx = (x: number, y: number) => cx + (a * x + b * y) * unit;
      const ty = (x: number, y: number) => cy - (c * x + d * y) * unit;

      // Subtle reference identity axes
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy); ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
      ctx.stroke();

      // Warped coordinate lattice
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.28)';
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(tx(i, -2.5), ty(i, -2.5));
        ctx.lineTo(tx(i, 2.5), ty(i, 2.5));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tx(-3, i), ty(-3, i));
        ctx.lineTo(tx(3, i), ty(3, i));
        ctx.stroke();
      }

      // Shaded determinant parallelogram
      ctx.beginPath();
      ctx.moveTo(tx(0, 0), ty(0, 0));
      ctx.lineTo(tx(1, 0), ty(1, 0));
      ctx.lineTo(tx(1, 1), ty(1, 1));
      ctx.lineTo(tx(0, 1), ty(0, 1));
      ctx.closePath();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.24)';
      ctx.fill();
      ctx.strokeStyle = '#FDA4AF';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Eigenvector span ray (for shear/scale)
      if (matrixPreset !== 'rotate') {
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - unit * 2.6, cy);
        ctx.lineTo(cx + unit * 2.6, cy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Basis vectors i-hat & j-hat
      const drawVec = (vx: number, vy: number, col: string) => {
        const ex = tx(vx, vy);
        const ey = ty(vx, vy);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      };
      drawVec(1, 0, '#F5C76B');
      drawVec(0, 1, '#60A5FA');

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FDA4AF';
      ctx.fillText(`det(A) = ${det.toFixed(2)}`, 10, h - 10);
      ctx.fillStyle = '#FDE68A';
      ctx.fillText(`î [${a.toFixed(2)}, ${c.toFixed(2)}]`, w - 118, h - 10);
    };

    const drawOptimization = () => {
      ctx.fillStyle = '#070512';
      ctx.fillRect(0, 0, w, h);

      // Contour heatmap
      if (heatCtx) {
        const hw = heatCanvas.width;
        const hh = heatCanvas.height;
        const img = heatCtx.createImageData(hw, hh);
        const data = img.data;
        for (let py = 0; py < hh; py++) {
          const y = 1.35 - (py / (hh - 1)) * 2.7;
          for (let px = 0; px < hw; px++) {
            const x = -1.75 + (px / (hw - 1)) * 3.5;
            const val = lossValue(x, y, lossPreset);
            const lv = Math.log1p(Math.max(0, val + 1.1));
            const contour = Math.pow(0.5 + 0.5 * Math.cos(lv * 16), 10);
            const norm = clamp(lv / 3.4, 0, 1);
            const idx = (py * hw + px) * 4;
            data[idx] = Math.round(14 + norm * 38 + contour * 44);
            data[idx + 1] = Math.round(62 * (1 - norm * 0.65) + contour * 98);
            data[idx + 2] = Math.round(74 * (1 - norm * 0.4) + 32 + contour * 92);
            data[idx + 3] = 255;
          }
        }
        heatCtx.putImageData(img, 0, 0);
        ctx.drawImage(heatCanvas, 0, 0, w, h);
      }

      const o = optRef.current;
      if (!paused && o.step < 180) {
        // SGD
        const [sx, sy] = o.sgd[o.sgd.length - 1];
        const [gsx, gsy] = lossGrad(sx, sy, lossPreset);
        o.sgd.push([clamp(sx - 0.032 * gsx, -1.7, 1.7), clamp(sy - 0.032 * gsy, -1.3, 1.3)]);

        // Momentum
        const [mx, my] = o.mom[o.mom.length - 1];
        const [gmx, gmy] = lossGrad(mx, my, lossPreset);
        o.vx = 0.84 * o.vx - 0.025 * gmx;
        o.vy = 0.84 * o.vy - 0.025 * gmy;
        o.mom.push([clamp(mx + o.vx, -1.7, 1.7), clamp(my + o.vy, -1.3, 1.3)]);

        // Adam
        const [ax, ay] = o.adam[o.adam.length - 1];
        const [gax, gay] = lossGrad(ax, ay, lossPreset);
        o.mx = 0.85 * o.mx + 0.15 * gax;
        o.my = 0.85 * o.my + 0.15 * gay;
        o.ax = 0.94 * o.ax + 0.06 * gax * gax;
        o.ay = 0.94 * o.ay + 0.06 * gay * gay;
        o.adam.push([
          clamp(ax - 0.065 * (o.mx / (Math.sqrt(o.ax) + 0.01)), -1.7, 1.7),
          clamp(ay - 0.065 * (o.my / (Math.sqrt(o.ay) + 0.01)), -1.3, 1.3),
        ]);
        o.step++;
      } else if (!paused && o.step >= 180) {
        resetOptimizer(o.startX, o.startY);
      }

      const toPx = (x: number, y: number): [number, number] => [
        ((x + 1.75) / 3.5) * w,
        ((1.35 - y) / 2.7) * h,
      ];

      const drawTrail = (pts: [number, number][], col: string) => {
        if (pts.length < 2) return;
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          const [px, py] = toPx(x, y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        const [lx, ly] = toPx(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#070512';
        ctx.stroke();
      };

      drawTrail(o.sgd, '#FB7185');
      drawTrail(o.mom, '#F5C76B');
      drawTrail(o.adam, '#2DD4BF');

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FB7185'; ctx.fillText('● SGD', 10, h - 10);
      ctx.fillStyle = '#F5C76B'; ctx.fillText('● Momentum', 58, h - 10);
      ctx.fillStyle = '#2DD4BF'; ctx.fillText('● Adam', 138, h - 10);
    };

    const drawCV = () => {
      drawGridBg(0.05);
      // Draw geometric architectural test image on left & edge map on right
      const cells = 12;
      const box = Math.min(h * 0.72, w * 0.34);
      const lx = w * 0.14;
      const rx = w * 0.54;
      const ty = h * 0.14;
      const cell = box / cells;

      const shapeVal = (gx: number, gy: number): number => {
        const dx = gx - 5.5;
        const dy = gy - 5.5;
        const ring = Math.abs(Math.hypot(dx, dy) - 3.2) < 1.1 ? 1 : 0;
        const core = Math.hypot(dx, dy) < 1.6 ? 0.85 : 0;
        const bar = gx >= 2 && gx <= 9 && gy === 9 ? 0.9 : 0;
        return Math.max(ring, core, bar);
      };

      // Scan kernel position
      const scanSpan = (cells - 2) * (cells - 2);
      const scanIdx = ((Math.floor(timeRef.current * 4.5) % scanSpan) + scanSpan) % scanSpan;
      const kx = 1 + (scanIdx % (cells - 2));
      const ky = 1 + Math.floor(scanIdx / (cells - 2));

      for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
          const v = shapeVal(x, y);
          // Input tile
          ctx.fillStyle = `rgba(56, 189, 248, ${0.08 + v * 0.78})`;
          ctx.fillRect(lx + x * cell + 0.8, ty + y * cell + 0.8, cell - 1.6, cell - 1.6);

          // Sobel-like edge response tile
          const gx = shapeVal(x + 1, y) - shapeVal(x - 1, y);
          const gy = shapeVal(x, y + 1) - shapeVal(x, y - 1);
          const edge = clamp(Math.hypot(gx, gy), 0, 1);
          ctx.fillStyle = `rgba(125, 211, 252, ${0.06 + edge * 0.9})`;
          ctx.fillRect(rx + x * cell + 0.8, ty + y * cell + 0.8, cell - 1.6, cell - 1.6);
        }
      }

      // Highlight active 3x3 convolution kernel box
      ctx.strokeStyle = '#F5C76B';
      ctx.lineWidth = 2;
      ctx.strokeRect(lx + (kx - 1) * cell, ty + (ky - 1) * cell, cell * 3, cell * 3);
      ctx.strokeStyle = '#FF8AD2';
      ctx.strokeRect(rx + kx * cell, ty + ky * cell, cell, cell);

      // Grad-CAM cursor spotlight overlay
      const pt = pointerRef.current;
      const gx = pt.inside ? pt.x * w : lx + box * (0.5 + 0.28 * Math.sin(timeRef.current * 1.3));
      const gy = pt.inside ? pt.y * h : ty + box * (0.5 + 0.22 * Math.cos(timeRef.current * 1.1));
      const cam = ctx.createRadialGradient(gx, gy, 4, gx, gy, 48);
      cam.addColorStop(0, 'rgba(251, 113, 133, 0.62)');
      cam.addColorStop(0.45, 'rgba(245, 199, 107, 0.34)');
      cam.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = cam;
      ctx.beginPath();
      ctx.arc(gx, gy, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#7DD3FC';
      ctx.fillText('INPUT', lx, ty + box + 15);
      ctx.fillStyle = '#FDE68A';
      ctx.fillText('3×3 EDGE + GRAD-CAM', rx, ty + box + 15);
    };

    const drawInfra = (dt: number) => {
      drawGridBg(0.045);
      const nodes = [
        { id: 'Client', x: 0.12, y: 0.5, col: '#F5C76B' },
        { id: 'FastAPI', x: 0.35, y: 0.5, col: '#60A5FA' },
        { id: 'Redis', x: 0.58, y: 0.26, col: '#34D399' },
        { id: 'Vector+BM25', x: 0.62, y: 0.72, col: '#A78BFA' },
        { id: 'Postgres', x: 0.87, y: 0.5, col: '#38BDF8' },
      ];
      const pt = (n: typeof nodes[number]): [number, number] => [n.x * w, n.y * h];
      const links: [number, number, string][] = [
        [0, 1, '#F5C76B'],
        [1, 2, '#34D399'],
        [2, 4, '#34D399'],
        [1, 3, '#A78BFA'],
        [3, 4, '#60A5FA'],
      ];

      links.forEach(([a, b, col]) => {
        const [ax, ay] = pt(nodes[a]);
        const [bx, by] = pt(nodes[b]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = hexToRgba(col, 0.34);
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      const speedMult = burstMode ? 2.1 : 1.0;
      infraPackets.forEach((pk) => {
        if (!paused) {
          const nextProg = pk.prog + Math.max(0, dt) * pk.speed * speedMult;
          pk.prog = ((nextProg % 1) + 1) % 1;
        }
        const path = pk.cached ? [0, 1, 2, 4] : [0, 1, 3, 4];
        const segFloat = clamp(pk.prog, 0, 0.9999) * (path.length - 1);
        const segIdx = clamp(Math.floor(segFloat), 0, path.length - 2);
        const localT = segFloat - segIdx;
        const nA = nodes[path[segIdx]];
        const nB = nodes[path[segIdx + 1]];
        if (!nA || !nB) return;
        const [ax, ay] = pt(nA);
        const [bx, by] = pt(nB);
        const x = ax + (bx - ax) * localT;
        const y = ay + (by - ay) * localT;

        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(pk.cached ? '#34D399' : '#60A5FA', 0.32);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = pk.cached ? '#6EE7B7' : '#BFDBFE';
        ctx.fill();
      });

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      nodes.forEach((n) => {
        const [nx, ny] = pt(n);
        const bw = Math.max(54, ctx.measureText(n.id).width + 14);
        ctx.fillStyle = '#0D0A1E';
        ctx.strokeStyle = n.col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(nx - bw / 2, ny - 13, bw, 26, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(n.id, nx, ny);
      });
      ctx.textAlign = 'left';
      ctx.fillStyle = burstMode ? '#FDE68A' : '#6EE7B7';
      ctx.fillText(burstMode ? '● BURST TRAFFIC' : '● CACHE-HIT FAST PATH', 10, h - 10);
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!paused) timeRef.current += dt;

      if (domainId === 'ai-ml') drawML();
      else if (domainId === 'deep-learning') drawDL(dt);
      else if (domainId === 'genai-nlp') drawNLP();
      else if (domainId === 'data-science') drawDataScience();
      else if (domainId === 'math-stats') drawMathStats();
      else if (domainId === 'optimization') drawOptimization();
      else if (domainId === 'computer-vision') drawCV();
      else drawInfra(dt);

      if (isInView && !paused && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (isInView && !paused && !rafId) {
        last = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const unsubTier = subscribePerformanceTier(() => {
      ({ w, h } = resize());
    });

    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      unsubTier();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [domainId, paused, isInView, mlKernel, mlResetTick, simInteractTick, matrixPreset, lossPreset, spread, shift, burstMode]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = clamp((e.clientX - rect.left) / rect.width, 0.04, 0.96);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0.06, 0.94);

    if (domainId === 'ai-ml') {
      const cls: 0 | 1 = e.shiftKey ? (mlClass === 1 ? 0 : 1) : mlClass;
      mlPointsRef.current = [...mlPointsRef.current.slice(-28), { x: nx, y: ny, cls }];
      setMlResetTick((v) => v + 1);
    } else if (domainId === 'optimization') {
      const sx = -1.75 + nx * 3.5;
      const sy = 1.35 - ny * 2.7;
      resetOptimizer(sx, sy);
      setSimInteractTick((v) => v + 1);
    } else if (domainId === 'deep-learning') {
      pulseWaveRef.current = {
        t: 0,
        dir: pulseWaveRef.current.dir === 'fwd' ? 'bwd' : 'fwd',
        layer: nx < 0.3 ? 0 : nx < 0.5 ? 1 : nx < 0.72 ? 2 : 3,
        idx: Math.floor(ny * 4),
      };
      setSimInteractTick((v) => v + 1);
    } else if (domainId === 'genai-nlp') {
      hoveredTokenRef.current = clamp(Math.round(nx * (NLP_TOKENS.length - 1)), 0, NLP_TOKENS.length - 1);
      setSimInteractTick((v) => v + 1);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    pointerRef.current = { x: nx, y: ny, inside: true };

    if (domainId === 'deep-learning') {
      const layer = nx < 0.28 ? 0 : nx < 0.5 ? 1 : nx < 0.72 ? 2 : 3;
      const maxIdx = [2, 4, 3, 1][layer];
      hoveredNeuronRef.current = { layer, idx: clamp(Math.round(ny * maxIdx), 0, maxIdx) };
    } else if (domainId === 'genai-nlp') {
      hoveredTokenRef.current = clamp(Math.round(nx * (NLP_TOKENS.length - 1)), 0, NLP_TOKENS.length - 1);
    }
  };

  return (
    <div
      className={
        compact
          ? 'relative h-full w-full overflow-hidden bg-[#070512]'
          : 'editorial-sim-shell'
      }
    >
      <canvas
        ref={canvasRef}
        onClick={compact ? undefined : handleCanvasClick}
        onPointerMove={compact ? undefined : handlePointerMove}
        onPointerLeave={() => {
          pointerRef.current.inside = false;
        }}
        className={
          compact
            ? 'pointer-events-none absolute inset-0 block h-full w-full'
            : 'block h-[228px] w-full cursor-crosshair sm:h-[256px]'
        }
        aria-label={`Interactive simulation for ${DOMAIN_NEURAL_META[domainId]?.simTitle ?? 'skill domain'}`}
      />

      {/* Bespoke Micro Controls per Simulation (Full Mode Only) */}
      {!compact && (
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0B0818]/92 px-3.5 py-2.5">
        {domainId === 'ai-ml' && (
          <>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="neural-sim-btn"
                aria-pressed={mlKernel === 'rbf'}
                onClick={() => setMlKernel('rbf')}
              >
                RBF
              </button>
              <button
                type="button"
                className="neural-sim-btn"
                aria-pressed={mlKernel === 'linear'}
                onClick={() => setMlKernel('linear')}
              >
                Linear
              </button>
              <button
                type="button"
                className="neural-sim-btn"
                onClick={() => setMlClass((c) => (c === 1 ? 0 : 1))}
              >
                {mlClass === 1 ? 'Class B ●' : 'Class A ●'}
              </button>
            </div>
            <button
              type="button"
              className="neural-sim-btn"
              onClick={() => {
                mlPointsRef.current = DEFAULT_ML_POINTS.map((p) => ({ ...p }));
                setMlResetTick((v) => v + 1);
              }}
            >
              Reset
            </button>
          </>
        )}

        {domainId === 'math-stats' && (
          <div className="flex items-center gap-1.5">
            {(['shear', 'scale', 'rotate'] as MatrixPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                className="neural-sim-btn capitalize"
                aria-pressed={matrixPreset === p}
                onClick={() => setMatrixPreset(p)}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {domainId === 'optimization' && (
          <div className="flex items-center gap-1.5">
            {(['rosenbrock', 'bowl', 'saddle'] as LossPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                className="neural-sim-btn capitalize"
                aria-pressed={lossPreset === p}
                onClick={() => setLossPreset(p)}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {domainId === 'data-science' && (
          <div className="flex w-full items-center gap-4 text-[11px] font-medium text-slate-300">
            <label className="flex flex-1 items-center gap-2">
              <span className="whitespace-nowrap">Spread</span>
              <input
                type="range"
                min="0.55"
                max="1.55"
                step="0.05"
                value={spread}
                onChange={(e) => setSpread(parseFloat(e.target.value))}
                className="h-1 flex-1 accent-[#34D399]"
              />
            </label>
            <label className="flex flex-1 items-center gap-2">
              <span className="whitespace-nowrap">Shift</span>
              <input
                type="range"
                min="-1.2"
                max="1.2"
                step="0.05"
                value={shift}
                onChange={(e) => setShift(parseFloat(e.target.value))}
                className="h-1 flex-1 accent-[#6EE7B7]"
              />
            </label>
          </div>
        )}

        {domainId === 'ai-infra' && (
          <button
            type="button"
            className="neural-sim-btn"
            aria-pressed={burstMode}
            onClick={() => setBurstMode((v) => !v)}
          >
            {burstMode ? 'Standard Traffic' : 'Simulate Burst'}
          </button>
        )}

        {(domainId === 'deep-learning' ||
          domainId === 'genai-nlp' ||
          domainId === 'computer-vision') && (
          <span className="text-[11px] text-slate-300/80">
            {DOMAIN_NEURAL_META[domainId]?.simHint}
          </span>
        )}
      </div>
      )}
    </div>
  );
};
