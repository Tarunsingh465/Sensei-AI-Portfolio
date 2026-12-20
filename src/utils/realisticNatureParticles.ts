/**
 * Unified Realistic Botanical Sakura & Winter Snow Physics Engine
 *
 * Renders lifelike, non-pixelated organic cherry blossom petals, 5-petal sakura
 * blooms, veined emerald sakura leaves, 6-point dendritic snowflakes, and soft
 * powder snow across both the Kyoto Torii Gate entrance and every portfolio page.
 *
 * Uses stratified column-based spawning so particles remain evenly spread across
 * the entire viewport width (left, center, and right) with zero center gaps or
 * edge clumping at every screen size.
 */

export type RealisticParticleKind =
  | 'petal'
  | 'blossom'
  | 'leaf'
  | 'snow-crystal'
  | 'snow-powder';

export interface RealisticNatureParticle {
  stratum: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  flipPhase: number;
  flipSpeed: number;
  swayPhase: number;
  swayAmp: number;
  swayFreq: number;
  depth: 0 | 1 | 2; // 0 = far, 1 = mid, 2 = foreground soft bokeh
  kind: RealisticParticleKind;
  toneIndex: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

export interface NatureSpawnConfig {
  width: number;
  height: number;
  totalCount: number;
  isDark: boolean;
  includeSnow: boolean;
  /** Ratio of snowflakes when includeSnow is true (0..1) */
  snowRatio?: number;
  /** Wind horizontal direction: +1 drifts right, -1 drifts left */
  windDir?: 1 | -1;
  /** Scale multiplier for compact containers (e.g. portrait vs full screen) */
  sizeScale?: number;
  /** Overall alpha multiplier for readability over text vs full-bleed cinema */
  alphaScale?: number;
  /** Enable foreground soft-focus bokeh layer (great on Torii Gate cinema stage) */
  enableBokeh?: boolean;
}

export interface SakuraSwirlParticle {
  angle: number;
  radius: number;
  angularVel: number;
  radialVel: number;
  size: number;
  rot: number;
  vRot: number;
  flipPhase: number;
  flipSpeed: number;
  kind: 'petal' | 'blossom' | 'leaf' | 'snow-crystal';
  toneIndex: number;
  alpha: number;
  life: number;
  maxLife: number;
}

const PETAL_SUNLIT_LIGHT = [
  { top: '#FFFFFF', mid: '#FFC2E0', tip: '#EB7DB4', vein: 'rgba(196, 58, 126, 0.24)' },
  { top: '#FFF7FB', mid: '#FFB3D9', tip: '#E26BA6', vein: 'rgba(186, 48, 118, 0.22)' },
  { top: '#FFFDF9', mid: '#FFD4E8', tip: '#F09BC3', vein: 'rgba(205, 76, 138, 0.2)' },
  { top: '#FFF4F9', mid: '#FFA6D4', tip: '#D95A98', vein: 'rgba(176, 42, 110, 0.24)' },
  { top: '#FFFAF4', mid: '#FCD5E5', tip: '#E691B6', vein: 'rgba(194, 68, 128, 0.2)' },
];

const PETAL_MOONLIT_DARK = [
  { top: '#FFFFFF', mid: '#FFD6EC', tip: '#F48CC2', vein: 'rgba(255, 224, 242, 0.34)' },
  { top: '#FFF8FC', mid: '#FFBDE0', tip: '#E972B0', vein: 'rgba(255, 210, 236, 0.32)' },
  { top: '#FDF6FF', mid: '#F2C6F7', tip: '#D48CE6', vein: 'rgba(246, 214, 255, 0.3)' },
  { top: '#FFF3F8', mid: '#FFAED9', tip: '#F169AE', vein: 'rgba(255, 200, 230, 0.34)' },
  { top: '#FFFFFF', mid: '#FFE4F2', tip: '#F6A5CF', vein: 'rgba(255, 230, 245, 0.3)' },
];

const LEAF_PALETTES_LIGHT = [
  { top: '#6EE7B7', mid: '#22B573', tip: '#0F764A', vein: 'rgba(232, 255, 244, 0.45)' },
  { top: '#86EFAC', mid: '#28A86B', tip: '#146B43', vein: 'rgba(236, 255, 240, 0.42)' },
  { top: '#A7F3D0', mid: '#34C38F', tip: '#168058', vein: 'rgba(240, 255, 248, 0.45)' },
];

const LEAF_PALETTES_DARK = [
  { top: '#A7F3D0', mid: '#34D399', tip: '#0D946B', vein: 'rgba(236, 255, 248, 0.5)' },
  { top: '#BBF7D0', mid: '#4ADE80', tip: '#15803D', vein: 'rgba(240, 255, 244, 0.46)' },
  { top: '#99F6E4', mid: '#2DD4BF', tip: '#0F766E', vein: 'rgba(236, 255, 252, 0.48)' },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickKind(includeSnow: boolean, snowRatio: number): RealisticParticleKind {
  if (includeSnow && Math.random() < snowRatio) {
    return Math.random() < 0.44 ? 'snow-crystal' : 'snow-powder';
  }
  const r = Math.random();
  if (r < 0.64) return 'petal';
  if (r < 0.82) return 'leaf';
  return 'blossom';
}

export function spawnStratifiedParticle(
  stratum: number,
  totalStrata: number,
  config: NatureSpawnConfig,
  initialSpread: boolean
): RealisticNatureParticle {
  const {
    width,
    height,
    includeSnow,
    snowRatio = 0.44,
    windDir = -1,
    sizeScale = 1,
    alphaScale = 1,
    enableBokeh = false,
  } = config;

  const safeStrata = Math.max(1, totalStrata);
  const colWidth = width / safeStrata;
  // Uniform column placement with organic intra-column jitter -> perfectly even across full screen
  const x = clamp(
    stratum * colWidth + (0.12 + Math.random() * 0.76) * colWidth,
    -12,
    width + 12
  );

  // On initial mount, stratify vertical placement too so there is zero empty band or clumping
  const rowIndex = (stratum * 7 + Math.floor(Math.random() * 3)) % safeStrata;
  const y = initialSpread
    ? ((rowIndex + Math.random()) / safeStrata) * height
    : -14 - Math.random() * Math.min(90, height * 0.14);

  const depthRoll = Math.random();
  const depth: 0 | 1 | 2 = enableBokeh
    ? depthRoll < 0.34
      ? 0
      : depthRoll < 0.86
        ? 1
        : 2
    : depthRoll < 0.42
      ? 0
      : 1;

  const kind = pickKind(includeSnow, snowRatio);

  let baseSize =
    depth === 0
      ? 4.4 + Math.random() * 2.2
      : depth === 1
        ? 6.6 + Math.random() * 3.4
        : 12.0 + Math.random() * 6.0;

  if (kind === 'blossom') baseSize *= 1.18;
  if (kind === 'leaf') baseSize *= 1.12;
  if (kind === 'snow-powder') baseSize *= 0.82;
  if (kind === 'snow-crystal') baseSize *= 0.96;

  const size = baseSize * sizeScale;

  const baseVx =
    kind === 'snow-crystal' || kind === 'snow-powder'
      ? (depth === 0 ? 7 : depth === 1 ? 13 : 20) + Math.random() * 9
      : (depth === 0 ? 11 : depth === 1 ? 19 : 30) + Math.random() * 14;

  const baseVy =
    kind === 'snow-crystal' || kind === 'snow-powder'
      ? (depth === 0 ? 18 : depth === 1 ? 28 : 40) + Math.random() * 14
      : (depth === 0 ? 22 : depth === 1 ? 34 : 48) + Math.random() * 18;

  const baseAlpha =
    depth === 0
      ? 0.56 + Math.random() * 0.2
      : depth === 1
        ? 0.78 + Math.random() * 0.18
        : 0.42 + Math.random() * 0.16;

  return {
    stratum,
    x,
    y,
    vx: windDir * baseVx,
    vy: baseVy,
    size,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * (kind === 'leaf' ? 1.25 : 1.55),
    flipPhase: Math.random() * Math.PI * 2,
    flipSpeed: 1.35 + Math.random() * 1.7,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: (depth === 0 ? 10 : depth === 1 ? 20 : 30) + Math.random() * 10,
    swayFreq: 0.65 + Math.random() * 0.6,
    depth,
    kind,
    toneIndex: Math.floor(Math.random() * 5),
    alpha: clamp(baseAlpha * alphaScale, 0.14, 0.96),
    twinklePhase: Math.random() * Math.PI * 2,
    twinkleSpeed: 1.2 + Math.random() * 1.6,
  };
}

export function createStratifiedNaturePool(
  config: NatureSpawnConfig
): RealisticNatureParticle[] {
  const count = Math.max(8, Math.round(config.totalCount));
  const pool: RealisticNatureParticle[] = new Array(count);
  for (let i = 0; i < count; i += 1) {
    pool[i] = spawnStratifiedParticle(i, count, config, true);
  }
  return pool;
}

/**
 * Draw a realistic Somei-Yoshino cherry blossom petal with heart-shaped notch,
 * soft translucent gradient, subtle central crease vein, and 3D tumble foreshortening.
 */
export function drawRealisticPetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  flipScale: number,
  toneIndex: number,
  isDark: boolean,
  alpha: number,
  isBokeh: boolean,
  lightExposure = 0.75,
  simpleRender = false
) {
  const palette = isDark ? PETAL_MOONLIT_DARK : PETAL_SUNLIT_LIGHT;
  const tone = palette[toneIndex % palette.length];

  ctx.save();
  ctx.scale(1, Math.max(0.24, Math.abs(flipScale)));
  ctx.globalAlpha = alpha * (0.78 + lightExposure * 0.22);

  if (simpleRender) {
    ctx.fillStyle = isBokeh ? tone.mid : tone.top === '#FFFFFF' ? tone.mid : tone.top;
  } else if (isBokeh) {
    const grad = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 1.15);
    grad.addColorStop(0, tone.top);
    grad.addColorStop(0.55, tone.mid);
    grad.addColorStop(1, 'rgba(255, 220, 238, 0)');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, -size, 0, size);
    grad.addColorStop(0, tone.top);
    grad.addColorStop(0.55, tone.mid);
    grad.addColorStop(1, tone.tip);
    ctx.fillStyle = grad;
  }

  ctx.beginPath();
  ctx.moveTo(0, size * 0.92);
  ctx.bezierCurveTo(
    size * 0.82,
    size * 0.46,
    size * 0.88,
    -size * 0.42,
    size * 0.34,
    -size * 0.92
  );
  ctx.lineTo(0, -size * 0.62);
  ctx.lineTo(-size * 0.34, -size * 0.92);
  ctx.bezierCurveTo(
    -size * 0.88,
    -size * 0.42,
    -size * 0.82,
    size * 0.46,
    0,
    size * 0.92
  );
  ctx.closePath();
  ctx.fill();

  if (!isBokeh && !simpleRender) {
    // Delicate central botanical petal crease
    ctx.strokeStyle = tone.vein;
    ctx.lineWidth = Math.max(0.55, size * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.74);
    ctx.lineTo(0, -size * 0.48);
    ctx.stroke();

    // Subtle sunlit / moonlit edge glint on broad face
    if (Math.abs(flipScale) > 0.55) {
      ctx.strokeStyle = isDark
        ? `rgba(255, 245, 252, ${(0.34 * lightExposure).toFixed(2)})`
        : `rgba(255, 252, 244, ${(0.42 * lightExposure).toFixed(2)})`;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw a delicate 5-petal full cherry blossom drifting gently in 3D space.
 */
export function drawRealisticBlossom(
  ctx: CanvasRenderingContext2D,
  size: number,
  flipScale: number,
  toneIndex: number,
  isDark: boolean,
  alpha: number,
  isBokeh: boolean,
  simpleRender = false
) {
  const palette = isDark ? PETAL_MOONLIT_DARK : PETAL_SUNLIT_LIGHT;
  const tone = palette[toneIndex % palette.length];
  const r = size * 0.72;

  ctx.save();
  ctx.scale(1, Math.max(0.42, Math.abs(flipScale)));
  ctx.globalAlpha = alpha;

  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    if (simpleRender) {
      ctx.fillStyle = tone.mid;
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, -r * 1.45);
      grad.addColorStop(0, tone.tip);
      grad.addColorStop(0.55, tone.mid);
      grad.addColorStop(1, tone.top);
      ctx.fillStyle = grad;
    }

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.55, -r * 0.3, r * 0.62, -r * 1.12, r * 0.2, -r * 1.38);
    ctx.lineTo(0, -r * 1.12);
    ctx.lineTo(-r * 0.2, -r * 1.38);
    ctx.bezierCurveTo(-r * 0.62, -r * 1.12, -r * 0.55, -r * 0.3, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (!isBokeh) {
    // Warm sakura center & golden stamen dots
    ctx.fillStyle = isDark ? '#FDE68A' : '#D9468F';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.1, r * 0.22), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, Math.max(0.65, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draw a natural veined emerald cherry leaf (Sakura-ha) with curved botanical profile.
 */
export function drawRealisticLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  flipScale: number,
  toneIndex: number,
  isDark: boolean,
  alpha: number,
  isBokeh: boolean,
  simpleRender = false
) {
  const palette = isDark ? LEAF_PALETTES_DARK : LEAF_PALETTES_LIGHT;
  const tone = palette[toneIndex % palette.length];

  ctx.save();
  ctx.scale(1, Math.max(0.28, Math.abs(flipScale)));
  ctx.globalAlpha = alpha;

  if (simpleRender) {
    ctx.fillStyle = tone.mid;
  } else {
    const grad = ctx.createLinearGradient(-size, -size * 0.4, size, size * 0.4);
    grad.addColorStop(0, tone.tip);
    grad.addColorStop(0.52, tone.mid);
    grad.addColorStop(1, tone.top);
    ctx.fillStyle = grad;
  }

  ctx.beginPath();
  ctx.moveTo(-size * 1.05, 0);
  ctx.bezierCurveTo(
    -size * 0.55,
    -size * 0.66,
    size * 0.42,
    -size * 0.58,
    size * 1.12,
    0
  );
  ctx.bezierCurveTo(
    size * 0.42,
    size * 0.58,
    -size * 0.55,
    size * 0.66,
    -size * 1.05,
    0
  );
  ctx.closePath();
  ctx.fill();

  if (!isBokeh && !simpleRender) {
    // Midrib and delicate lateral veins
    ctx.strokeStyle = tone.vein;
    ctx.lineWidth = Math.max(0.6, size * 0.085);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-size * 0.9, 0);
    ctx.quadraticCurveTo(0, -size * 0.06, size * 0.92, 0);
    ctx.stroke();

    ctx.lineWidth = Math.max(0.45, size * 0.055);
    ctx.beginPath();
    ctx.moveTo(-size * 0.25, -size * 0.02);
    ctx.lineTo(size * 0.12, -size * 0.32);
    ctx.moveTo(-size * 0.25, 0.02);
    ctx.lineTo(size * 0.12, size * 0.32);
    ctx.moveTo(size * 0.2, -size * 0.02);
    ctx.lineTo(size * 0.52, -size * 0.24);
    ctx.moveTo(size * 0.2, 0.02);
    ctx.lineTo(size * 0.52, size * 0.24);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a real 6-point dendritic winter snow crystal or soft powder snowflake (zero pixels).
 */
export function drawRealisticSnowflake(
  ctx: CanvasRenderingContext2D,
  size: number,
  kind: 'snow-crystal' | 'snow-powder',
  twinkle: number,
  alpha: number,
  isBokeh: boolean,
  simpleRender = false
) {
  ctx.save();
  ctx.globalAlpha = alpha * (0.74 + twinkle * 0.26);

  if (simpleRender) {
    ctx.fillStyle = kind === 'snow-powder' ? 'rgba(255,255,255,0.88)' : 'rgba(235,246,255,0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, size * (isBokeh ? 0.9 : 0.52)), 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft luminous ice halo
    const haloR = isBokeh ? size * 1.55 : kind === 'snow-powder' ? size * 1.15 : size * 1.25;
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
    halo.addColorStop(0, `rgba(255, 255, 255, ${(kind === 'snow-powder' ? 0.92 : 0.72 * twinkle).toFixed(3)})`);
    halo.addColorStop(0.45, `rgba(224, 242, 255, ${(kind === 'snow-powder' ? 0.55 : 0.34 * twinkle).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(210, 234, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();
  }

  if (kind === 'snow-crystal' && !isBokeh && !simpleRender) {
    const arm = size * 0.92;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = Math.max(0.75, size * 0.14);
    ctx.lineCap = 'round';

    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -arm);
      // Tiny dendritic side branches
      const bY = -arm * 0.58;
      const bLen = arm * 0.32;
      ctx.moveTo(0, bY);
      ctx.lineTo(bLen * 0.65, bY - bLen * 0.65);
      ctx.moveTo(0, bY);
      ctx.lineTo(-bLen * 0.65, bY - bLen * 0.65);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0.85, size * 0.18), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawRealisticNatureParticle(
  ctx: CanvasRenderingContext2D,
  p: RealisticNatureParticle,
  px: number,
  py: number,
  isDark: boolean,
  lightExposure = 0.75,
  simpleRender = false
) {
  ctx.save();
  ctx.translate(px, py);
  const isBokeh = p.depth === 2;

  if (p.kind === 'snow-crystal' || p.kind === 'snow-powder') {
    if (p.kind === 'snow-crystal') ctx.rotate(p.rot * 0.55);
    const twinkle = 0.62 + 0.38 * Math.sin(p.twinklePhase);
    drawRealisticSnowflake(ctx, p.size, p.kind, twinkle, p.alpha, isBokeh, simpleRender);
  } else if (p.kind === 'leaf') {
    ctx.rotate(p.rot);
    drawRealisticLeaf(ctx, p.size, Math.cos(p.flipPhase), p.toneIndex, isDark, p.alpha, isBokeh, simpleRender);
  } else if (p.kind === 'blossom') {
    ctx.rotate(p.rot);
    drawRealisticBlossom(ctx, p.size, Math.cos(p.flipPhase * 0.65), p.toneIndex, isDark, p.alpha, isBokeh, simpleRender);
  } else {
    ctx.rotate(p.rot);
    drawRealisticPetal(
      ctx,
      p.size,
      Math.cos(p.flipPhase),
      p.toneIndex,
      isDark,
      p.alpha,
      isBokeh,
      lightExposure,
      simpleRender
    );
  }

  ctx.restore();
}

/**
 * Step a stratified particle pool with natural aerodynamic wind gusts and
 * wrap/respawn strictly within each particle's horizontal stratum so full-screen
 * distribution stays evenly balanced forever.
 */
export function stepNaturePool(
  pool: RealisticNatureParticle[],
  dt: number,
  elapsed: number,
  config: NatureSpawnConfig,
  windSurge = 1.0,
  walkWindBoost = 1.0
) {
  const { width, height, windDir = -1 } = config;
  const total = pool.length;
  const colWidth = width / Math.max(1, total);

  for (let i = 0; i < total; i += 1) {
    const p = pool[i];
    const depthWind = p.depth === 0 ? 0.74 : p.depth === 1 ? 1.0 : 1.32;
    const sway = Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;

    p.x += (p.vx * windSurge + sway * 0.42) * dt * walkWindBoost * depthWind;
    p.y += p.vy * (0.88 + windSurge * 0.14) * dt * walkWindBoost;
    p.rot += p.vRot * (0.85 + windSurge * 0.28) * dt;
    p.flipPhase += p.flipSpeed * dt;
    p.twinklePhase += p.twinkleSpeed * dt;

    // Seamless horizontal wrap keeps horizontal density strictly uniform everywhere
    if (p.x < -36 && windDir < 0) {
      p.x = width + 24;
    } else if (p.x > width + 36 && windDir > 0) {
      p.x = -24;
    }

    // Respawn at top within assigned horizontal stratum so no screen region ever goes bare
    if (p.y > height + 36) {
      const fresh = spawnStratifiedParticle(p.stratum, total, config, false);
      fresh.x = clamp(
        p.stratum * colWidth + (0.12 + Math.random() * 0.76) * colWidth,
        -12,
        width + 12
      );
      pool[i] = fresh;
    }
  }
}

/**
 * Create a 360-degree swirling sakura blossom burst for the Torii Gate Welcome Broadcast.
 */
export function createSakuraSwirlBurst(
  count: number,
  includeSnow: boolean
): SakuraSwirlParticle[] {
  const items: SakuraSwirlParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const r = Math.random();
    const kind: SakuraSwirlParticle['kind'] =
      includeSnow && r < 0.22
        ? 'snow-crystal'
        : r < 0.72
          ? 'petal'
          : r < 0.88
            ? 'blossom'
            : 'leaf';
    items.push({
      angle,
      radius: 10 + Math.random() * 44,
      angularVel: (Math.random() < 0.5 ? 1 : -1) * (1.25 + Math.random() * 1.45),
      radialVel: 145 + Math.random() * 290,
      size: 6.5 + Math.random() * 6.8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 4.2,
      flipPhase: Math.random() * Math.PI * 2,
      flipSpeed: 2.8 + Math.random() * 2.4,
      kind,
      toneIndex: Math.floor(Math.random() * 5),
      alpha: 0.92,
      life: 0,
      maxLife: 1.9 + Math.random() * 1.2,
    });
  }
  return items;
}

export function stepAndDrawSakuraSwirlBurst(
  ctx: CanvasRenderingContext2D,
  burst: SakuraSwirlParticle[],
  cx: number,
  cy: number,
  dt: number,
  isDark: boolean,
  simpleRender = false
): boolean {
  let anyAlive = false;
  for (let i = 0; i < burst.length; i += 1) {
    const b = burst[i];
    b.life += dt;
    if (b.life >= b.maxLife) continue;
    anyAlive = true;

    const progress = b.life / b.maxLife;
    const drag = Math.exp(-1.15 * dt);
    b.radialVel *= drag;
    b.angularVel *= Math.exp(-0.55 * dt);
    b.radius += b.radialVel * dt;
    b.angle += b.angularVel * dt;
    b.rot += b.vRot * dt;
    b.flipPhase += b.flipSpeed * dt;

    const x = cx + Math.cos(b.angle) * b.radius;
    const y = cy + Math.sin(b.angle) * b.radius * 0.84;
    const fadeIn = clamp(progress / 0.12, 0, 1);
    const fadeOut = clamp((1 - progress) / 0.34, 0, 1);
    const alpha = b.alpha * fadeIn * fadeOut;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(b.rot);
    if (b.kind === 'snow-crystal') {
      drawRealisticSnowflake(ctx, b.size, 'snow-crystal', 0.92, alpha, false, simpleRender);
    } else if (b.kind === 'leaf') {
      drawRealisticLeaf(ctx, b.size, Math.cos(b.flipPhase), b.toneIndex, isDark, alpha, false, simpleRender);
    } else if (b.kind === 'blossom') {
      drawRealisticBlossom(ctx, b.size, Math.cos(b.flipPhase * 0.7), b.toneIndex, isDark, alpha, false, simpleRender);
    } else {
      drawRealisticPetal(ctx, b.size, Math.cos(b.flipPhase), b.toneIndex, isDark, alpha, false, 0.95, simpleRender);
    }
    ctx.restore();
  }
  return anyAlive;
}
