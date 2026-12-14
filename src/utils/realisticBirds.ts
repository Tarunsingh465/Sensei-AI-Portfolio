/**
 * Photorealistic anatomical 2D-canvas avian flight engine for the Kyoto Torii entrance.
 * Renders soft flocks of graceful White Kyoto Doves (Hato) and Japanese Barn Swallows (Tsubame)
 * with two-jointed articulated wings, primary wingtip feathers, sunlit rim highlights,
 * natural flap-and-glide thermal cycles, and 3D aerial depth perspective.
 */

export type BirdSpecies = 'dove' | 'swallow';

export interface RealisticFlockBird {
  species: BirdSpecies;
  flockId: number;
  depth: 0 | 1 | 2; // 0 = distant mountain ridge, 1 = mid sky, 2 = closer sunlit sky
  x: number;
  y: number;
  baseY: number;
  vx: number;
  vy: number;
  scale: number;
  wingPhase: number;
  wingSpeed: number;
  glideTimer: number;
  isGliding: boolean;
  glideBlend: number; // 0 = flapping, 1 = full serene dihedral glide
  thermalPhase: number;
  thermalAmp: number;
  bankAngle: number;
  alpha: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Spawns natural, staggered flocks of white doves and Japanese swallows across the upper Kyoto sky,
 * kept cleanly above Tarun's wooden signboard while framing the sunlit Torii roofline.
 */
export function createKyotoBirdFlocks(
  width: number,
  height: number,
  birdBudget: number
): RealisticFlockBird[] {
  const count = clamp(Math.max(birdBudget, 8), 8, 14);
  const birds: RealisticFlockBird[] = [];

  // Flock 0: Graceful sunlit White Doves gliding left -> right across upper-mid sky (3–4 birds)
  const doveFlockCount = count >= 11 ? 4 : 3;
  const doveOriginX = width * 0.16;
  const doveOriginY = height * 0.14;
  for (let i = 0; i < doveFlockCount; i += 1) {
    const depth: 0 | 1 | 2 = i === 0 ? 2 : i === 1 ? 2 : 1;
    const depthScale = depth === 2 ? 1.18 : 0.88;
    const yOff = (i - 1.2) * height * 0.026 + (i % 2 === 0 ? -6 : 8);
    birds.push({
      species: 'dove',
      flockId: 0,
      depth,
      x: doveOriginX - i * (width * 0.048) + (i % 2) * 14,
      y: clamp(doveOriginY + yOff, height * 0.055, height * 0.27),
      baseY: clamp(doveOriginY + yOff, height * 0.055, height * 0.27),
      vx: (32 + depth * 10 + (i % 2) * 3.5),
      vy: -2.4 + (i % 3) * 1.4,
      scale: depthScale * (0.94 + (i % 3) * 0.07),
      wingPhase: i * 1.45,
      wingSpeed: 5.4 + (i % 2) * 0.45,
      glideTimer: 1.2 + i * 0.65,
      isGliding: i % 2 === 1,
      glideBlend: i % 2 === 1 ? 0.85 : 0.1,
      thermalPhase: i * 1.1,
      thermalAmp: 7 + depth * 3.2,
      bankAngle: 0,
      alpha: depth === 2 ? 0.96 : 0.84,
    });
  }

  // Flock 1: Agile Japanese Barn Swallows curving right -> left through upper canopy air (3 birds)
  const swallowCount = count >= 10 ? 3 : 2;
  const swallowOriginX = width * 0.78;
  const swallowOriginY = height * 0.18;
  for (let i = 0; i < swallowCount; i += 1) {
    const depth: 0 | 1 | 2 = i === 0 ? 2 : 1;
    const depthScale = depth === 2 ? 1.06 : 0.82;
    const yOff = (i - 0.8) * height * 0.028;
    birds.push({
      species: 'swallow',
      flockId: 1,
      depth,
      x: swallowOriginX + i * (width * 0.052),
      y: clamp(swallowOriginY + yOff, height * 0.06, height * 0.29),
      baseY: clamp(swallowOriginY + yOff, height * 0.06, height * 0.29),
      vx: -(46 + depth * 12 + i * 2.5),
      vy: 1.8 - i * 1.3,
      scale: depthScale * (0.92 + (i % 2) * 0.1),
      wingPhase: 0.7 + i * 1.9,
      wingSpeed: 7.4 + (i % 3) * 0.55,
      glideTimer: 0.9 + i * 0.55,
      isGliding: i === 1,
      glideBlend: i === 1 ? 0.75 : 0.05,
      thermalPhase: 2.3 + i * 1.4,
      thermalAmp: 9 + depth * 3.5,
      bankAngle: 0,
      alpha: depth === 2 ? 0.94 : 0.82,
    });
  }

  // Flock 2: High distant serene White Doves & Swallows drifting over the Kyoto ridge
  const remaining = Math.max(2, count - birds.length);
  for (let i = 0; i < remaining; i += 1) {
    const species: BirdSpecies = i % 3 === 0 ? 'swallow' : 'dove';
    const dir = i % 2 === 0 ? 1 : -1;
    const yBase = height * (0.045 + (i % 4) * 0.032);
    birds.push({
      species,
      flockId: 2,
      depth: 0,
      x: width * (0.28 + (i / Math.max(1, remaining)) * 0.46),
      y: yBase,
      baseY: yBase,
      vx: dir * (species === 'swallow' ? 30 + (i % 2) * 6 : 21 + (i % 3) * 4),
      vy: (i % 2 === 0 ? -1 : 1) * 1.4,
      scale: 0.56 + (i % 3) * 0.1,
      wingPhase: i * 1.8,
      wingSpeed: species === 'swallow' ? 6.8 + (i % 2) * 0.6 : 5.0 + (i % 2) * 0.4,
      glideTimer: 1.4 + (i % 3) * 0.7,
      isGliding: i % 2 === 0,
      glideBlend: i % 2 === 0 ? 0.8 : 0.15,
      thermalPhase: i * 1.7,
      thermalAmp: 5.5,
      bankAngle: 0,
      alpha: 0.68 + (i % 2) * 0.09,
    });
  }

  return birds;
}

/**
 * Advances all birds with realistic flap/glide cycles, mountain wind drift, and smooth sky wrap-around.
 */
export function stepKyotoBirdFlocks(
  birds: RealisticFlockBird[],
  dt: number,
  elapsed: number,
  width: number,
  height: number,
  windSurge: number
): void {
  const margin = Math.max(90, width * 0.09);

  for (let i = 0; i < birds.length; i += 1) {
    const b = birds[i];

    // Alternate organically between rhythmic wingbeats and serene outstretched glides
    b.glideTimer -= dt;
    if (b.glideTimer <= 0) {
      b.isGliding = !b.isGliding;
      b.glideTimer = b.isGliding
        ? (b.species === 'dove' ? 1.55 : 1.15) + ((i * 0.37 + elapsed * 0.13) % 1.35)
        : (b.species === 'dove' ? 1.65 : 1.35) + ((i * 0.53 + elapsed * 0.17) % 1.45);
    }

    const targetGlide = b.isGliding ? 1 : 0;
    b.glideBlend = lerp(b.glideBlend, targetGlide, 1 - Math.exp(-4.6 * dt));

    // Advance wingbeat smoothly (slows near horizontal dihedral while gliding)
    const flapRate = b.wingSpeed * (1 - b.glideBlend * 0.82);
    b.wingPhase += dt * flapRate;

    // Subtle wind gust response + graceful thermal vertical curve
    const gustPush = (windSurge - 0.85) * (b.depth === 2 ? 12 : b.depth === 1 ? 8 : 4);
    const curVx = b.vx + gustPush * (b.vx > 0 ? 0.55 : 0.28);
    const thermalVel = Math.cos(elapsed * (b.species === 'swallow' ? 1.15 : 0.72) + b.thermalPhase) * b.thermalAmp;
    const curVy = b.vy + thermalVel * 0.42;

    b.x += curVx * dt;
    b.y += curVy * dt;

    // Gentle vertical tether around natural sky corridor
    const desiredY = b.baseY + Math.sin(elapsed * 0.48 + b.thermalPhase) * b.thermalAmp;
    b.y = lerp(b.y, desiredY, 1 - Math.exp(-0.9 * dt));

    // Subtle flight banking tilt matching climb/descent slope
    const targetBank = clamp(curVy / Math.max(24, Math.abs(curVx)), -0.24, 0.24);
    b.bankAngle = lerp(b.bankAngle, targetBank, 1 - Math.exp(-5.0 * dt));

    // Seamless edge wrap-around outside viewport so birds never pop in mid-sky
    if (b.vx > 0 && b.x > width + margin) {
      b.x = -margin * (0.85 + (i % 3) * 0.22);
      b.baseY = clamp(height * (0.06 + ((i * 0.19 + elapsed * 0.03) % 0.21)), height * 0.05, height * 0.28);
      b.y = b.baseY;
    } else if (b.vx < 0 && b.x < -margin) {
      b.x = width + margin * (0.85 + (i % 3) * 0.22);
      b.baseY = clamp(height * (0.065 + ((i * 0.23 + elapsed * 0.04) % 0.21)), height * 0.055, height * 0.29);
      b.y = b.baseY;
    }
  }
}

/**
 * Draws a single articulated wing (inner covert + phase-lagged outer primaries with soft feather tips).
 */
function drawArticulatedWing(
  ctx: CanvasRenderingContext2D,
  species: BirdSpecies,
  isNearWing: boolean,
  flapInner: number,
  flapOuter: number,
  isDark: boolean,
  alpha: number
): void {
  const isDove = species === 'dove';

  // Wing geometry (bird faces +X in local space)
  const shoulderX = isDove ? 1.8 : 2.2;
  const shoulderY = isNearWing ? 0.6 : -1.0;

  // Inner wing wrist (carpal joint)
  const wristX = (isDove ? -3.4 : -2.6) + (isNearWing ? 0.6 : -0.9);
  const wristY = shoulderY + flapInner * (isDove ? 9.5 : 8.4) - (isNearWing ? 0.4 : 2.0);

  // Outer wingtip (primary feathers) with graceful swept-back trailing edge
  const tipSpanX = isDove ? -15.6 : -17.8;
  const tipX = wristX + tipSpanX * (0.84 + Math.cos(flapInner * 0.9) * 0.16);
  const tipY = wristY + flapOuter * (isDove ? 12.8 : 11.4) - (isNearWing ? 0.2 : 1.4);

  // Mid trailing-edge control point for realistic cambered airfoil
  const trailMidX = isDove ? -7.2 : -6.6;
  const trailMidY = shoulderY + flapInner * (isDove ? 5.6 : 4.2) + (isDove ? 3.2 : 1.8);

  const grad = ctx.createLinearGradient(shoulderX, shoulderY, tipX, tipY);
  if (isDove) {
    if (isNearWing) {
      grad.addColorStop(0, isDark ? `rgba(244, 240, 248, ${alpha})` : `rgba(255, 253, 248, ${alpha})`);
      grad.addColorStop(0.58, isDark ? `rgba(218, 214, 232, ${alpha * 0.96})` : `rgba(246, 242, 236, ${alpha * 0.98})`);
      grad.addColorStop(1, isDark ? `rgba(182, 186, 214, ${alpha * 0.88})` : `rgba(222, 224, 232, ${alpha * 0.9})`);
    } else {
      grad.addColorStop(0, isDark ? `rgba(202, 198, 220, ${alpha * 0.88})` : `rgba(228, 224, 222, ${alpha * 0.9})`);
      grad.addColorStop(0.65, isDark ? `rgba(176, 178, 206, ${alpha * 0.82})` : `rgba(212, 214, 224, ${alpha * 0.84})`);
      grad.addColorStop(1, isDark ? `rgba(154, 162, 194, ${alpha * 0.72})` : `rgba(196, 202, 216, ${alpha * 0.76})`);
    }
  } else {
    // Sleek glossy indigo-slate Japanese Barn Swallow wings
    if (isNearWing) {
      grad.addColorStop(0, isDark ? `rgba(42, 54, 82, ${alpha})` : `rgba(34, 46, 72, ${alpha})`);
      grad.addColorStop(0.6, isDark ? `rgba(56, 72, 108, ${alpha * 0.95})` : `rgba(46, 62, 94, ${alpha * 0.96})`);
      grad.addColorStop(1, isDark ? `rgba(74, 92, 128, ${alpha * 0.86})` : `rgba(60, 74, 102, ${alpha * 0.88})`);
    } else {
      grad.addColorStop(0, isDark ? `rgba(30, 40, 66, ${alpha * 0.85})` : `rgba(24, 34, 56, ${alpha * 0.86})`);
      grad.addColorStop(1, isDark ? `rgba(52, 66, 98, ${alpha * 0.74})` : `rgba(44, 56, 82, ${alpha * 0.78})`);
    }
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  // Leading edge: shoulder -> carpal wrist -> aerodynamic primary wingtip
  ctx.quadraticCurveTo(
    (shoulderX + wristX) * 0.5 + 1.8,
    (shoulderY + wristY) * 0.5 - 1.4,
    wristX,
    wristY
  );
  ctx.quadraticCurveTo(
    lerp(wristX, tipX, 0.55) + 1.1,
    lerp(wristY, tipY, 0.45) - 1.2,
    tipX,
    tipY
  );

  // Subtle notched primary wingtip feathers for close-up photographic realism
  if (isDove) {
    const f1x = lerp(tipX, trailMidX, 0.24) - 0.8;
    const f1y = lerp(tipY, trailMidY, 0.26) + 1.4;
    const f2x = lerp(tipX, trailMidX, 0.48) - 0.3;
    const f2y = lerp(tipY, trailMidY, 0.52) + 1.5;
    ctx.lineTo(f1x + 1.6, f1y - 0.4);
    ctx.lineTo(f1x, f1y);
    ctx.lineTo(f2x + 1.4, f2y - 0.5);
    ctx.lineTo(f2x, f2y);
  }

  // Soft cambered trailing edge back into body
  ctx.quadraticCurveTo(trailMidX, trailMidY, shoulderX - 5.2, shoulderY + (isDove ? 2.4 : 1.6));
  ctx.closePath();
  ctx.fill();

  // Warm Kyoto morning sunlight rim highlight along upper leading edge of the near wing
  if (isNearWing) {
    ctx.strokeStyle = isDove
      ? isDark
        ? `rgba(255, 240, 248, ${(alpha * 0.58).toFixed(3)})`
        : `rgba(255, 250, 232, ${(alpha * 0.82).toFixed(3)})`
      : isDark
        ? `rgba(176, 206, 255, ${(alpha * 0.42).toFixed(3)})`
        : `rgba(255, 236, 210, ${(alpha * 0.44).toFixed(3)})`;
    ctx.lineWidth = isDove ? 0.9 : 0.75;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.quadraticCurveTo(
      (shoulderX + wristX) * 0.5 + 1.6,
      (shoulderY + wristY) * 0.5 - 1.3,
      wristX,
      wristY
    );
    ctx.quadraticCurveTo(
      lerp(wristX, tipX, 0.55) + 1.0,
      lerp(wristY, tipY, 0.45) - 1.1,
      tipX,
      tipY
    );
    ctx.stroke();
  }
}

/**
 * Draws a single photorealistic white dove or Japanese barn swallow in flight.
 */
export function drawRealisticFlockBird(
  ctx: CanvasRenderingContext2D,
  bird: RealisticFlockBird,
  screenX: number,
  screenY: number,
  isDark: boolean
): void {
  const facingRight = bird.vx >= 0;
  const s = bird.scale;
  const a = bird.alpha;

  // Articulated wing angles: outer primaries lag inner wing by 0.58 rad for lifelike flexible stroke
  const activeInner = Math.sin(bird.wingPhase);
  const activeOuter = Math.sin(bird.wingPhase - 0.58);
  const glideInner = -0.26; // gentle serene upward dihedral during soaring glides
  const glideOuter = -0.18;

  const flapInner = lerp(activeInner, glideInner, bird.glideBlend);
  const flapOuter = lerp(activeOuter, glideOuter, bird.glideBlend);

  // Far wing is slightly offset upward/forward in perspective
  const farInner = flapInner * 0.82 - 0.22;
  const farOuter = flapOuter * 0.82 - 0.16;

  ctx.save();
  ctx.translate(screenX, screenY);
  if (!facingRight) {
    ctx.scale(-1, 1);
  }
  ctx.rotate(facingRight ? bird.bankAngle : -bird.bankAngle);
  ctx.scale(s, s);

  // 1. Far wing (behind body)
  drawArticulatedWing(ctx, bird.species, false, farInner, farOuter, isDark, a * 0.92);

  // 2. Tail feathers (fanned dove wedge vs deeply forked Japanese swallowtail)
  if (bird.species === 'dove') {
    const spread = 2.6 + bird.glideBlend * 1.4;
    const tailGrad = ctx.createLinearGradient(-5, 0, -14.5, 0);
    tailGrad.addColorStop(0, isDark ? `rgba(226, 224, 240, ${a})` : `rgba(248, 245, 240, ${a})`);
    tailGrad.addColorStop(1, isDark ? `rgba(186, 192, 218, ${a * 0.85})` : `rgba(226, 228, 236, ${a * 0.88})`);
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-4.8, 0.2);
    ctx.lineTo(-14.2, -spread * 0.55);
    ctx.quadraticCurveTo(-15.4, 0.5, -13.8, spread);
    ctx.lineTo(-4.4, 2.2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Deeply forked swallowtail streamers
    ctx.fillStyle = isDark ? `rgba(42, 54, 82, ${a})` : `rgba(30, 42, 66, ${a})`;
    ctx.beginPath();
    ctx.moveTo(-4.4, 0.1);
    ctx.lineTo(-15.5, -2.5); // upper fork streamer
    ctx.lineTo(-9.6, 0.4); // deep center notch
    ctx.lineTo(-14.6, 3.1); // lower fork streamer
    ctx.lineTo(-4.2, 1.8);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Streamlined feathered torso, neck, head & delicate beak
  if (bird.species === 'dove') {
    const bodyGrad = ctx.createLinearGradient(0, -3.2, 0, 3.6);
    bodyGrad.addColorStop(0, isDark ? `rgba(250, 246, 252, ${a})` : `rgba(255, 254, 250, ${a})`);
    bodyGrad.addColorStop(0.55, isDark ? `rgba(228, 224, 240, ${a})` : `rgba(246, 242, 236, ${a})`);
    bodyGrad.addColorStop(1, isDark ? `rgba(186, 190, 216, ${a * 0.94})` : `rgba(214, 216, 226, ${a * 0.94})`);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(8.6, -1.0); // head crown
    ctx.quadraticCurveTo(4.2, -3.1, -5.6, -0.4); // arched back
    ctx.quadraticCurveTo(-6.2, 1.8, -3.6, 2.5); // tail base
    ctx.quadraticCurveTo(2.4, 3.7, 7.6, 0.8); // rounded dove breast
    ctx.quadraticCurveTo(9.8, -0.1, 8.6, -1.0);
    ctx.closePath();
    ctx.fill();

    // Small rounded dove head & tiny warm beak
    ctx.beginPath();
    ctx.arc(8.4, -0.7, 2.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isDark ? `rgba(228, 196, 168, ${a * 0.9})` : `rgba(186, 146, 118, ${a * 0.92})`;
    ctx.beginPath();
    ctx.moveTo(10.1, -0.9);
    ctx.lineTo(12.2, -0.4);
    ctx.lineTo(10.0, 0.2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Swallow glossy dark back + crisp ivory belly + subtle rufous throat
    ctx.fillStyle = isDark ? `rgba(42, 54, 82, ${a})` : `rgba(30, 42, 66, ${a})`;
    ctx.beginPath();
    ctx.moveTo(8.2, -1.1);
    ctx.quadraticCurveTo(3.4, -2.6, -5.4, -0.4);
    ctx.quadraticCurveTo(-4.8, 1.4, 6.8, 0.8);
    ctx.closePath();
    ctx.fill();

    // Ivory breast & belly
    ctx.fillStyle = isDark ? `rgba(238, 236, 246, ${a * 0.95})` : `rgba(249, 246, 240, ${a * 0.96})`;
    ctx.beginPath();
    ctx.moveTo(6.6, 0.3);
    ctx.quadraticCurveTo(1.2, 2.8, -4.4, 1.4);
    ctx.quadraticCurveTo(0.8, 0.5, 6.6, 0.3);
    ctx.closePath();
    ctx.fill();

    // Subtle warm rufous swallow throat accent
    ctx.fillStyle = `rgba(186, 86, 62, ${(a * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(7.4, 0.2, 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Delicate beak
    ctx.fillStyle = isDark ? `rgba(54, 64, 88, ${a})` : `rgba(34, 40, 56, ${a})`;
    ctx.beginPath();
    ctx.moveTo(8.8, -0.8);
    ctx.lineTo(10.9, -0.4);
    ctx.lineTo(8.7, 0.0);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Near wing (in front of body with warm sunlight rim highlight)
  drawArticulatedWing(ctx, bird.species, true, flapInner, flapOuter, isDark, a);

  ctx.restore();
}
