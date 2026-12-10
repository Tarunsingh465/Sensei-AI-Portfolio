import * as THREE from 'three';

export const PATH_START_Z = 30.0;
export const PATH_TORII_Z = -18.0;
export const PATH_END_Z = -23.5;

/**
 * Smooth uphill mountain elevation along the central stone shrine staircase.
 * Climbs from y = 0 at z = +30 up to a gently plateaued shrine crest at y = 6.9 near the Torii gate (z = -18).
 */
export function pathHeightAt(z: number): number {
  const t = THREE.MathUtils.clamp((PATH_START_Z - z) / (PATH_START_Z - (PATH_TORII_Z + 2.5)), 0, 1);
  // Gentle ease-out plateau near the Torii gate summit so the gate plaza feels grounded and stately
  const eased = t < 0.82 ? t / 0.82 * 0.91 : 0.91 + 0.09 * Math.sin(((t - 0.82) / 0.18) * (Math.PI / 2));
  return eased * 6.9;
}

/**
 * Full terrain elevation across hillside + uphill path.
 * Slopes rise naturally on both sides of the stone walkway so no empty void is ever visible.
 */
export function terrainHeightAt(x: number, z: number): number {
  const base = pathHeightAt(z);
  const absX = Math.abs(x);
  // Beyond the Torii summit plaza (z < -23), slope drops off softly into golden cloud valley
  const dropOff = z < -23.5 ? Math.min(18, (z + 23.5) * (z + 23.5) * 0.055) : 0;
  if (absX <= 3.15) {
    return base - dropOff * 0.65;
  }
  const bank = absX - 3.15;
  const hill =
    Math.pow(bank, 1.18) * 0.28 +
    Math.sin(x * 0.14 + z * 0.08) * 0.55 +
    Math.cos(z * 0.17 - x * 0.09) * 0.35;
  return base + hill - dropOff;
}

function configureColorTexture(tex: THREE.CanvasTexture, maxAnisotropy: number, repeatX = 1, repeatY = 1) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural weathered mountain granite texture for steps, curbs, lanterns, and Torii pedestals.
 */
export function createStoneTexture(maxAnisotropy: number, repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8b8580';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mineral mottling
  for (let i = 0; i < 4200; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 4.5;
    const tone = 105 + Math.floor(Math.random() * 75);
    const warm = Math.floor(Math.random() * 14);
    ctx.fillStyle = `rgba(${tone + warm}, ${tone + Math.floor(warm * 0.6)}, ${tone}, ${0.14 + Math.random() * 0.25})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine stone pores and faint moss flecks
  for (let i = 0; i < 600; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const isMoss = Math.random() < 0.16;
    ctx.fillStyle = isMoss ? 'rgba(92, 114, 72, 0.22)' : 'rgba(48, 44, 42, 0.2)';
    ctx.fillRect(x, y, 2 + Math.random() * 5, 1.5 + Math.random() * 3);
  }

  // Faint horizontal masonry joints
  ctx.strokeStyle = 'rgba(45, 40, 38, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, repeatX, repeatY);
}

/**
 * Procedural mossy golden-hour spring hillside grass texture with scattered fallen petals.
 */
export function createHillsideTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#4f6540');
  grad.addColorStop(0.5, '#5b7245');
  grad.addColorStop(1, '#465b38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft mossy patches
  for (let i = 0; i < 3200; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 9;
    const g = 88 + Math.floor(Math.random() * 52);
    const rv = Math.floor(g * 0.78);
    const b = Math.floor(g * 0.5);
    ctx.fillStyle = `rgba(${rv}, ${g}, ${b}, ${0.18 + Math.random() * 0.22})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fallen sakura petals nestled in the moss
  const petalTones = ['#ffd6e6', '#ffb7d2', '#fff1f6', '#ffa3c4'];
  for (let i = 0; i < 420; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle = petalTones[i % petalTones.length];
    ctx.globalAlpha = 0.65 + Math.random() * 0.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.5 + Math.random() * 2, 1.4 + Math.random() * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, 16, 16);
}

/**
 * Procedural Japanese cherry bark texture (dark reddish-brown with horizontal lenticel striations).
 */
export function createCherryBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3b2926';
  ctx.fillRect(0, 0, 512, 512);

  // Vertical bark grain
  for (let i = 0; i < 900; i += 1) {
    const x = Math.random() * 512;
    const w = 1 + Math.random() * 4;
    const shade = 34 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgba(${shade + 14}, ${shade + 2}, ${shade}, 0.35)`;
    ctx.fillRect(x, 0, w, 512);
  }

  // Characteristic horizontal sakura bark lenticels
  for (let i = 0; i < 420; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 14 + Math.random() * 44;
    const h = 1.5 + Math.random() * 2.5;
    ctx.fillStyle = Math.random() < 0.6 ? 'rgba(92, 65, 58, 0.55)' : 'rgba(26, 17, 16, 0.65)';
    ctx.fillRect(x, y, w, h);
  }

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, 2, 4);
}

/**
 * High-DPI procedural cedar wooden signboard texture with crisp bilingual lettering:
 * "Tarun's Portfolio" + Japanese "タルンのポートフォリオ" + subtle vermilion hanko seal.
 */
export function createSignboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Warm Hinoki cedar base gradient
  const woodGrad = ctx.createLinearGradient(0, 0, 0, 640);
  woodGrad.addColorStop(0, '#d8b482');
  woodGrad.addColorStop(0.5, '#cfa672');
  woodGrad.addColorStop(1, '#bd915c');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, 1024, 640);

  // Horizontal cedar wood grain streaks
  for (let y = 0; y < 640; y += 2) {
    const wave = Math.sin(y * 0.045) * 0.5 + 0.5;
    const alpha = 0.04 + wave * 0.07;
    ctx.fillStyle = y % 4 === 0 ? `rgba(92, 56, 26, ${alpha})` : `rgba(248, 224, 186, ${alpha * 0.65})`;
    ctx.fillRect(0, y, 1024, 2);
  }
  for (let i = 0; i < 160; i += 1) {
    const y = Math.random() * 640;
    ctx.strokeStyle = `rgba(104, 62, 28, ${0.08 + Math.random() * 0.12})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(320, y + (Math.random() - 0.5) * 18, 700, y + (Math.random() - 0.5) * 18, 1024, y);
    ctx.stroke();
  }

  // Subtle plank seams
  ctx.strokeStyle = 'rgba(72, 42, 18, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 214);
  ctx.lineTo(1024, 214);
  ctx.moveTo(0, 428);
  ctx.lineTo(1024, 428);
  ctx.stroke();

  // Traditional dark sumi-ink double border inset
  ctx.strokeStyle = 'rgba(42, 24, 14, 0.72)';
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, 968, 584);
  ctx.strokeStyle = 'rgba(182, 46, 36, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 940, 556);

  // Delicate corner flourishes
  const corners: [number, number][] = [
    [54, 54],
    [970, 54],
    [54, 586],
    [970, 586],
  ];
  ctx.fillStyle = 'rgba(182, 46, 36, 0.72)';
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Small sakura blossom motif at top center
  ctx.save();
  ctx.translate(512, 104);
  for (let p = 0; p < 5; p += 1) {
    ctx.save();
    ctx.rotate((p * Math.PI * 2) / 5 - Math.PI / 2);
    ctx.fillStyle = '#c83e4d';
    ctx.beginPath();
    ctx.ellipse(0, -15, 7.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#f2c166';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Main English title: "Tarun's Portfolio"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1f130c';
  ctx.font = '700 84px Georgia, "Times New Roman", serif';
  ctx.fillText("Tarun's Portfolio", 512, 248);

  // Subtle vermilion brush divider
  const divGrad = ctx.createLinearGradient(220, 0, 804, 0);
  divGrad.addColorStop(0, 'rgba(196, 44, 34, 0)');
  divGrad.addColorStop(0.25, 'rgba(196, 44, 34, 0.85)');
  divGrad.addColorStop(0.75, 'rgba(196, 44, 34, 0.85)');
  divGrad.addColorStop(1, 'rgba(196, 44, 34, 0)');
  ctx.fillStyle = divGrad;
  ctx.fillRect(220, 326, 584, 5);

  // Japanese title: "タルンのポートフォリオ"
  ctx.fillStyle = '#2c180f';
  ctx.font = '700 62px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Meiryo", serif';
  ctx.fillText('タルンのポートフォリオ', 512, 418);

  // Subtitle caption
  ctx.fillStyle = 'rgba(54, 32, 18, 0.82)';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('AI · MACHINE LEARNING · DATA SCIENCE', 512, 512);

  // Authentic vermilion hanko stamp on bottom right
  ctx.save();
  ctx.translate(888, 514);
  ctx.rotate(-0.06);
  ctx.strokeStyle = '#b92b27';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(-30, -30, 60, 60);
  ctx.fillStyle = 'rgba(185, 43, 39, 0.14)';
  ctx.fillRect(-26, -26, 52, 52);
  ctx.fillStyle = '#b92b27';
  ctx.font = '700 34px "Hiragino Mincho ProN", "Yu Mincho", serif';
  ctx.fillText('櫻', 0, 2);
  ctx.restore();

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

/**
 * Gilded Hengaku shrine name plaque texture mounted in the upper center of the Torii Gate.
 */
export function createToriiPlaqueTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141114';
  ctx.fillRect(0, 0, 256, 384);

  // Gold leaf border
  ctx.strokeStyle = '#e4b856';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 228, 356);
  ctx.strokeStyle = '#9a7122';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 200, 328);

  // Gold vertical calligraphy: 櫻門 (Sakura Gate)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2ca68';
  ctx.font = '700 112px "Hiragino Mincho ProN", "Yu Mincho", serif';
  ctx.fillText('櫻', 128, 134);
  ctx.fillText('門', 128, 258);

  return configureColorTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

/**
 * Soft volumetric-style radial sunset cloud texture.
 */
export function createCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const puffs: [number, number, number, number][] = [
    [128, 132, 92, 0.58],
    [88, 142, 66, 0.48],
    [172, 140, 68, 0.5],
    [118, 108, 62, 0.45],
    [152, 114, 56, 0.42],
  ];

  for (const [x, y, r, alpha] of puffs) {
    const grad = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    grad.addColorStop(0, `rgba(255, 240, 232, ${alpha})`);
    grad.addColorStop(0.45, `rgba(255, 208, 210, ${alpha * 0.7})`);
    grad.addColorStop(0.8, `rgba(244, 170, 188, ${alpha * 0.25})`);
    grad.addColorStop(1, 'rgba(244, 170, 188, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Golden-hour spring sunset sky dome with Mie-scattered solar disc & sakura horizon glow.
 */
export function createGoldenSunsetSky(): { mesh: THREE.Mesh; sunDirection: THREE.Vector3 } {
  const sunDirection = new THREE.Vector3(0.18, 0.19, -0.96).normalize();

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection },
      uZenithColor: { value: new THREE.Color('#4a3c74') },
      uMidSkyColor: { value: new THREE.Color('#c87ea6') },
      uSakuraHorizon: { value: new THREE.Color('#ffacc2') },
      uGoldGlow: { value: new THREE.Color('#ffd394') },
      uSunCore: { value: new THREE.Color('#fff6dd') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uSakuraHorizon;
      uniform vec3 uGoldGlow;
      uniform vec3 uSunCore;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float up = clamp(dir.y, 0.0, 1.0);

        // Smooth golden-apricot horizon -> sakura rose -> twilight lavender zenith
        vec3 col = mix(uGoldGlow, uSakuraHorizon, smoothstep(0.0, 0.22, up));
        col = mix(col, uMidSkyColor, smoothstep(0.16, 0.52, up));
        col = mix(col, uZenithColor, smoothstep(0.42, 0.92, up));

        // Subtle warm ground haze reflection below horizon
        col = mix(vec3(0.95, 0.72, 0.68), col, smoothstep(-0.18, 0.05, dir.y));

        // Warm golden Mie scattering halo + sun disc
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uGoldGlow * pow(sunAmt, 5.0) * 0.42;
        col += uSunCore * pow(sunAmt, 36.0) * 0.55;
        col += uSunCore * smoothstep(0.9965, 0.9992, sunAmt) * 1.15;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 28), skyMat);
  mesh.frustumCulled = false;
  return { mesh, sunDirection };
}

/**
 * Distant snow-capped Mount Fuji silhouette glowing softly in golden-hour alpenglow.
 */
export function createMountFuji(): THREE.Mesh {
  const geo = new THREE.ConeGeometry(54, 34, 48, 12, true);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();
  const baseCol = new THREE.Color('#7f6993');
  const midCol = new THREE.Color('#b689a4');
  const snowCol = new THREE.Color('#ffe8e0');

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const normY = (y + 17) / 34; // 0 at base, 1 at peak

    // Flatten summit slightly for Fuji's unmistakable caldera silhouette + gentle concave slope
    const concave = 1.0 + Math.pow(1.0 - normY, 2.2) * 0.42;
    let ny = y;
    if (normY > 0.9) {
      ny = 17 * 0.9 + (y - 17 * 0.9) * 0.22;
    }
    const ridgeNoise = Math.sin(Math.atan2(z, x) * 9.0) * (1.0 - normY) * 1.3;
    pos.setXYZ(i, x * concave + ridgeNoise * 0.25, ny, z * concave);

    // Snowcap line with natural jagged flutes
    const angle = Math.atan2(z, x);
    const snowLine = 0.66 + Math.sin(angle * 7.0) * 0.045 + Math.cos(angle * 13.0) * 0.025;
    if (normY > snowLine) {
      const blend = THREE.MathUtils.smoothstep(normY, snowLine, snowLine + 0.09);
      tmpColor.lerpColors(midCol, snowCol, blend);
    } else {
      tmpColor.lerpColors(baseCol, midCol, THREE.MathUtils.clamp(normY / snowLine, 0, 1));
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    fog: true,
  });

  const fuji = new THREE.Mesh(geo, mat);
  fuji.position.set(-28, 12, -138);
  return fuji;
}

/**
 * Continuous mossy mountain hillside + 48 weathered granite uphill steps + shrine summit plaza.
 */
export function createTerrainAndStairs(
  hillsideTex: THREE.CanvasTexture,
  stoneTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();

  // 1. Continuous sculpted hillside terrain mesh
  const terrainGeo = new THREE.PlaneGeometry(150, 125, 96, 84);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i += 1) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i) - 6; // shift center forward along path
    tPos.setZ(i, z);
    tPos.setY(i, terrainHeightAt(x, z) - 0.14);
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: hillsideTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Weathered granite uphill stone steps (InstancedMesh for crisp shadows & speed)
  const stepCount = 46;
  const stepGeo = new THREE.BoxGeometry(5.6, 0.36, 1.18);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.86,
    metalness: 0.04,
  });
  const stepsMesh = new THREE.InstancedMesh(stepGeo, stoneMat, stepCount);
  stepsMesh.receiveShadow = true;
  stepsMesh.castShadow = true;

  const dummy = new THREE.Object3D();
  const stepColor = new THREE.Color();
  for (let i = 0; i < stepCount; i += 1) {
    const z = 30.8 - i * 0.98;
    const y = pathHeightAt(z);
    dummy.position.set(0, y - 0.14, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stepsMesh.setMatrixAt(i, dummy.matrix);

    const shade = 0.92 + ((i * 19) % 7) * 0.022;
    stepColor.setRGB(shade, shade * 0.97, shade * 0.95);
    stepsMesh.setColorAt(i, stepColor);
  }
  stepsMesh.instanceMatrix.needsUpdate = true;
  if (stepsMesh.instanceColor) stepsMesh.instanceColor.needsUpdate = true;
  group.add(stepsMesh);

  // 3. Stone side curbs (ishigaki low retaining edges flanking the stairs)
  const curbGeo = new THREE.BoxGeometry(0.46, 0.44, 1.24);
  const curbsMesh = new THREE.InstancedMesh(curbGeo, stoneMat, stepCount * 2);
  curbsMesh.receiveShadow = true;
  curbsMesh.castShadow = true;
  let cIdx = 0;
  for (let i = 0; i < stepCount; i += 1) {
    const z = 30.8 - i * 0.98;
    const y = pathHeightAt(z);
    for (const side of [-1, 1]) {
      dummy.position.set(side * 3.02, y + 0.06, z);
      dummy.rotation.set(0, 0, side * 0.04);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      curbsMesh.setMatrixAt(cIdx, dummy.matrix);
      cIdx += 1;
    }
  }
  curbsMesh.instanceMatrix.needsUpdate = true;
  group.add(curbsMesh);

  // 4. Shrine crest stone flagstone terrace right beneath & beyond the Torii Gate
  const plazaY = pathHeightAt(PATH_TORII_Z);
  const plazaGeo = new THREE.CylinderGeometry(7.2, 7.8, 0.5, 32);
  const plazaMesh = new THREE.Mesh(plazaGeo, stoneMat);
  plazaMesh.position.set(0, plazaY - 0.22, PATH_TORII_Z - 0.8);
  plazaMesh.receiveShadow = true;
  group.add(plazaMesh);

  return group;
}

/**
 * Helper to create an authentic upturned Myojin Torii crossbeam using ExtrudeGeometry.
 */
function createCurvedToriiBeam(
  halfSpan: number,
  thickness: number,
  depth: number,
  curveLift: number,
  bevelSize = 0.04
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const steps = 24;
  // Bottom edge from left to right
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * 2 - 1; // -1..1
    const x = t * halfSpan;
    const lift = Math.pow(Math.abs(t), 2.35) * curveLift;
    if (i === 0) shape.moveTo(x, lift);
    else shape.lineTo(x, lift);
  }
  // Top edge from right back to left (slightly wider flared tips)
  for (let i = steps; i >= 0; i -= 1) {
    const t = (i / steps) * 2 - 1;
    const x = t * (halfSpan + 0.24);
    const lift = Math.pow(Math.abs(t), 2.35) * (curveLift + 0.14) + thickness;
    shape.lineTo(x, lift);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Composite 14-Part Authentic Japanese Myojin Torii Gate perched on the uphill summit.
 */
export function createToriiGate(
  stoneTex: THREE.CanvasTexture,
  plaqueTex: THREE.CanvasTexture
): THREE.Group {
  const torii = new THREE.Group();
  const baseY = pathHeightAt(PATH_TORII_Z);
  torii.position.set(0, baseY, PATH_TORII_Z);

  const vermilionMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c82419'),
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });

  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d191c'),
    roughness: 0.42,
    metalness: 0.58,
  });

  const granitePedestalMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: new THREE.Color('#4a4648'),
    roughness: 0.88,
    metalness: 0.05,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dfaf4c'),
    roughness: 0.32,
    metalness: 0.78,
  });

  const pillarHalfSpan = 3.25;
  const pillarHeight = 7.45;
  const leanAngle = 0.042; // subtle authentic inward korobi tilt

  for (const side of [-1, 1]) {
    // 1. Heavy granite nemaki pedestal (grounded flush into plaza)
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.78, 0.92, 12), granitePedestalMat);
    baseFoot.position.set(side * pillarHalfSpan, 0.36, 0);
    baseFoot.castShadow = true;
    baseFoot.receiveShadow = true;
    torii.add(baseFoot);

    // 2. Dark lacquered base collar ring (nemaki)
    const lowerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.56, 0.52, 24), darkBronzeMat);
    lowerCollar.position.set(side * (pillarHalfSpan - 0.01), 0.96, 0);
    lowerCollar.castShadow = true;
    torii.add(lowerCollar);

    // 3. Tapered vermilion lacquered hashira pillar
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.44, pillarHeight, 28), vermilionMat);
    pillar.position.set(side * (pillarHalfSpan - 0.14), pillarHeight * 0.5 + 0.6, 0);
    pillar.rotation.z = side * leanAngle;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    torii.add(pillar);

    // 4. Upper bronze collar ring (daiwa) right under shimaki
    const daiwa = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.32, 24), darkBronzeMat);
    daiwa.position.set(side * (pillarHalfSpan - 0.28), pillarHeight + 0.28, 0);
    daiwa.castShadow = true;
    torii.add(daiwa);

    // 5. Kusabi wooden locking wedges where nuki pierces pillars
    const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.56), darkBronzeMat);
    wedge.position.set(side * (pillarHalfSpan - 0.21), 6.26, 0);
    wedge.castShadow = true;
    torii.add(wedge);
  }

  // 6. Lower horizontal vermilion tie-beam (nuki) extending cleanly past pillars
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.48, 0.36), vermilionMat);
  nuki.position.set(0, 6.26, 0);
  nuki.castShadow = true;
  nuki.receiveShadow = true;
  torii.add(nuki);

  // 7. Upper curved vermilion beam (shimaki)
  const shimakiGeo = createCurvedToriiBeam(4.55, 0.38, 0.62, 0.52, 0.035);
  const shimaki = new THREE.Mesh(shimakiGeo, vermilionMat);
  shimaki.position.set(0, 7.66, 0);
  shimaki.castShadow = true;
  shimaki.receiveShadow = true;
  torii.add(shimaki);

  // 8. Iconic sweeping dark-bronze top roof beam (kasagi) curving skyward
  const kasagiGeo = createCurvedToriiBeam(4.92, 0.42, 0.88, 0.72, 0.05);
  const kasagi = new THREE.Mesh(kasagiGeo, darkBronzeMat);
  kasagi.position.set(0, 8.02, 0);
  kasagi.castShadow = true;
  torii.add(kasagi);

  // 9. Thin gilded accent ridge along kasagi underside
  const goldStripGeo = createCurvedToriiBeam(4.65, 0.07, 0.68, 0.58, 0.01);
  const goldStrip = new THREE.Mesh(goldStripGeo, goldTrimMat);
  goldStrip.position.set(0, 7.98, 0);
  torii.add(goldStrip);

  // 10. Central vertical strut (gakuzuka) + Ornate gilded Hengaku name plaque
  const gakuzuka = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.32, 0.34), vermilionMat);
  gakuzuka.position.set(0, 7.04, 0);
  gakuzuka.castShadow = true;
  torii.add(gakuzuka);

  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.34, 0.16), goldTrimMat);
  plaqueFrame.position.set(0, 7.04, 0.24);
  plaqueFrame.castShadow = true;
  torii.add(plaqueFrame);

  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 1.2),
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.36,
      metalness: 0.22,
    })
  );
  plaqueFace.position.set(0, 7.04, 0.33);
  torii.add(plaqueFace);

  // 11. Subtle braided shimenawa rope + 3 crisp white shide paper streamers draped beneath nuki
  const ropePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16;
    const x = THREE.MathUtils.lerp(-2.75, 2.75, t);
    const sag = Math.sin(t * Math.PI) * 0.42;
    ropePoints.push(new THREE.Vector3(x, 5.95 - sag, 0.18));
  }
  const ropeCurve = new THREE.CatmullRomCurve3(ropePoints);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#c8a66e', roughness: 0.9 });
  const ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 24, 0.075, 8, false), ropeMat);
  torii.add(ropeMesh);

  const shideMat = new THREE.MeshStandardMaterial({
    color: '#fff8f2',
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  for (const sx of [-1.45, 0, 1.45]) {
    const shide = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.46), shideMat);
    const yDip = sx === 0 ? 5.32 : 5.44;
    shide.position.set(sx, yDip, 0.22);
    shide.rotation.z = sx === 0 ? 0.04 : sx > 0 ? -0.1 : 0.1;
    torii.add(shide);
  }

  return torii;
}

/**
 * Traditional Japanese roofed cedar signboard ("Koma-fuda") placed right beside the Torii Gate
 * displaying "Tarun's Portfolio" and "タルンのポートフォリオ".
 */
export function createWoodenSignboard(
  signTex: THREE.CanvasTexture,
  stoneTex: THREE.CanvasTexture
): THREE.Group {
  const board = new THREE.Group();
  const signX = 4.25;
  const signZ = -12.6;
  const signY = terrainHeightAt(signX, signZ) - 0.05;
  board.position.set(signX, signY, signZ);
  // Gently angled toward the viewer walking up the stairs so the typography is crystal clear
  board.rotation.y = -0.34;

  const darkCedarMat = new THREE.MeshStandardMaterial({
    color: '#4c3221',
    roughness: 0.84,
    metalness: 0.04,
  });

  const roofTileMat = new THREE.MeshStandardMaterial({
    color: '#28252b',
    roughness: 0.62,
    metalness: 0.25,
  });

  const stoneBaseMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#5a5652',
    roughness: 0.9,
  });

  // Twin cedar support posts + stone footings
  for (const side of [-1, 1]) {
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), stoneBaseMat);
    footing.position.set(side * 1.24, 0.14, 0);
    footing.castShadow = true;
    footing.receiveShadow = true;
    board.add(footing);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.17, 2.85, 0.17), darkCedarMat);
    post.position.set(side * 1.24, 1.56, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    board.add(post);

    // Side stabilizer brace
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.88), darkCedarMat);
    brace.position.set(side * 1.24, 0.36, 0);
    board.add(brace);
  }

  // Cedar backing frame
  const frameBack = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.68, 0.14), darkCedarMat);
  frameBack.position.set(0, 1.98, 0);
  frameBack.castShadow = true;
  frameBack.receiveShadow = true;
  board.add(frameBack);

  // High-DPI wooden bilingual face ("Tarun's Portfolio" + "タルンのポートフォリオ")
  const signFaceMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.52), signFaceMat);
  signFace.position.set(0, 1.98, 0.078);
  board.add(signFace);

  // Sloped Japanese gabled timber roof eaves
  const roofSlopeL = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.11, 0.82), roofTileMat);
  roofSlopeL.position.set(0, 3.04, 0.32);
  roofSlopeL.rotation.x = 0.36;
  roofSlopeL.castShadow = true;
  board.add(roofSlopeL);

  const roofSlopeR = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.11, 0.82), roofTileMat);
  roofSlopeR.position.set(0, 3.04, -0.32);
  roofSlopeR.rotation.x = -0.36;
  roofSlopeR.castShadow = true;
  board.add(roofSlopeR);

  // Top ridge beam
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.16, 0.2), roofTileMat);
  ridge.position.set(0, 3.21, 0);
  ridge.castShadow = true;
  board.add(ridge);

  return board;
}

/**
 * Traditional Japanese glowing stone lanterns (Tōrō) flanking both sides of the uphill staircase.
 */
export function createStoneLanterns(stoneTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#9c958d',
    roughness: 0.88,
    metalness: 0.04,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fff0cc',
    emissive: new THREE.Color('#ffaa55'),
    emissiveIntensity: 1.55,
    roughness: 0.4,
  });

  const placements: [number, number][] = [
    [-3.65, 22.5],
    [3.65, 22.5],
    [-3.65, 11.5],
    [3.65, 11.5],
    [-3.65, 0.5],
    [3.65, 0.5],
    [-3.75, -9.8],
    [3.75, -9.8],
    [-5.15, -16.8],
    [5.15, -16.8],
  ];

  for (const [x, z] of placements) {
    const lantern = new THREE.Group();
    const y = terrainHeightAt(x, z) - 0.08;
    lantern.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 0.34, 6), stoneMat);
    base.position.y = 0.17;
    base.castShadow = true;
    lantern.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.12, 8), stoneMat);
    shaft.position.y = 0.86;
    shaft.castShadow = true;
    lantern.add(shaft);

    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.24, 0.22, 6), stoneMat);
    tray.position.y = 1.48;
    lantern.add(tray);

    const firebox = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.46, 6), glowMat);
    firebox.position.y = 1.82;
    lantern.add(firebox);

    // Corner mullions around glowing firebox
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.48, 0.055), stoneMat);
      bar.position.set(Math.cos(a) * 0.28, 1.82, Math.sin(a) * 0.28);
      lantern.add(bar);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.42, 6), stoneMat);
    roof.position.y = 2.24;
    roof.castShadow = true;
    lantern.add(roof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), stoneMat);
    finial.position.y = 2.48;
    lantern.add(finial);

    group.add(lantern);
  }

  return group;
}

export interface SakuraCanopyHandle {
  group: THREE.Group;
  blossomMesh: THREE.InstancedMesh;
  baseMatrices: Float32Array;
  phases: Float32Array;
  count: number;
}

/**
 * Bilateral 3D flowering Japanese cherry (Sakura) grove lining both sides of the uphill path.
 * Uses sculpted curved dark cherry-bark trunks + overarching limbs + a single high-density InstancedMesh
 * of soft multi-tone blossom puffs for lush Blender-style foliage with smooth gentle wind sway.
 */
export function createSakuraGrove(barkTex: THREE.CanvasTexture): SakuraCanopyHandle {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    roughness: 0.9,
    metalness: 0.02,
  });

  // Curated bilateral tree placements flanking left & right slopes of the uphill walk
  const treeSpecs: { x: number; z: number; scale: number; leanIn: number; seed: number }[] = [
    // Left side ascending avenue
    { x: -5.4, z: 25.5, scale: 1.12, leanIn: 0.24, seed: 11 },
    { x: -5.8, z: 17.0, scale: 1.24, leanIn: 0.28, seed: 23 },
    { x: -5.2, z: 8.2, scale: 1.18, leanIn: 0.26, seed: 37 },
    { x: -5.7, z: -0.6, scale: 1.28, leanIn: 0.3, seed: 49 },
    { x: -5.4, z: -8.6, scale: 1.15, leanIn: 0.25, seed: 61 },
    { x: -7.2, z: -16.2, scale: 1.32, leanIn: 0.16, seed: 73 },
    { x: -8.8, z: -22.5, scale: 1.22, leanIn: 0.12, seed: 85 },
    // Right side ascending avenue (keeps clear sightline right in front of signboard at x=4.25, z=-12.6!)
    { x: 5.5, z: 24.0, scale: 1.15, leanIn: -0.25, seed: 17 },
    { x: 5.6, z: 15.2, scale: 1.26, leanIn: -0.28, seed: 29 },
    { x: 5.3, z: 6.4, scale: 1.2, leanIn: -0.27, seed: 41 },
    { x: 5.8, z: -2.4, scale: 1.25, leanIn: -0.29, seed: 53 },
    { x: 7.4, z: -10.8, scale: 1.22, leanIn: -0.18, seed: 67 },
    { x: 7.6, z: -17.6, scale: 1.34, leanIn: -0.16, seed: 79 },
    { x: 9.2, z: -23.0, scale: 1.24, leanIn: -0.1, seed: 91 },
    // Outer hillside framing trees for rich forest depth
    { x: -11.5, z: 20.0, scale: 1.35, leanIn: 0.08, seed: 103 },
    { x: -12.2, z: 4.0, scale: 1.4, leanIn: 0.08, seed: 115 },
    { x: -11.8, z: -11.5, scale: 1.38, leanIn: 0.1, seed: 127 },
    { x: 11.4, z: 18.5, scale: 1.36, leanIn: -0.08, seed: 139 },
    { x: 12.0, z: 2.5, scale: 1.42, leanIn: -0.08, seed: 151 },
    { x: 12.2, z: -14.2, scale: 1.38, leanIn: -0.1, seed: 163 },
  ];

  // Deterministic pseudo-random helper so grove looks artfully composed every load
  const rand = (s: number) => {
    const v = Math.sin(s * 127.1 + 311.7) * 43758.5453123;
    return v - Math.floor(v);
  };

  const clusterPositions: { pos: THREE.Vector3; scale: number; phase: number; colorIdx: number }[] = [];

  for (const spec of treeSpecs) {
    const groundY = terrainHeightAt(spec.x, spec.z) - 0.18;
    const s = spec.scale;

    // Curved trunk using TubeGeometry along a graceful natural S-curve leaning toward the path
    const p0 = new THREE.Vector3(spec.x, groundY, spec.z);
    const p1 = new THREE.Vector3(spec.x + spec.leanIn * 1.4, groundY + 2.1 * s, spec.z + (rand(spec.seed) - 0.5) * 0.7);
    const p2 = new THREE.Vector3(spec.x + spec.leanIn * 3.1, groundY + 4.3 * s, spec.z + (rand(spec.seed + 1) - 0.5) * 1.0);
    const trunkCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 10, 0.34 * s, 9, false);
    // Taper trunk upward organically
    const tPos = trunkGeo.attributes.position;
    for (let i = 0; i < tPos.count; i += 1) {
      const yNorm = THREE.MathUtils.clamp((tPos.getY(i) - groundY) / (4.4 * s), 0, 1);
      const center = trunkCurve.getPoint(yNorm);
      const taper = THREE.MathUtils.lerp(1.22, 0.52, yNorm);
      tPos.setXYZ(
        i,
        center.x + (tPos.getX(i) - center.x) * taper,
        tPos.getY(i),
        center.z + (tPos.getZ(i) - center.z) * taper
      );
    }
    trunkGeo.computeVertexNormals();
    const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    group.add(trunkMesh);

    // 5 overarching primary branches fanning from the upper crown
    const branchCount = 5;
    for (let b = 0; b < branchCount; b += 1) {
      const bSeed = spec.seed * 13 + b * 7;
      const angle = (b / branchCount) * Math.PI * 2 + rand(bSeed) * 0.55;
      // Bias one major limb gracefully over the stone walkway to form a blossom arch
      const reach = (2.2 + rand(bSeed + 2) * 1.8) * s;
      const dirX = Math.cos(angle) * reach + spec.leanIn * (b === 0 ? 4.4 : 1.5);
      const dirZ = Math.sin(angle) * reach;
      const tipY = p2.y + (0.9 + rand(bSeed + 3) * 1.65) * s;

      const bMid = new THREE.Vector3(
        p2.x + dirX * 0.52,
        p2.y + (tipY - p2.y) * 0.68,
        p2.z + dirZ * 0.52
      );
      const bTip = new THREE.Vector3(p2.x + dirX, tipY, p2.z + dirZ);
      const branchCurve = new THREE.CatmullRomCurve3([p2, bMid, bTip]);
      const branchGeo = new THREE.TubeGeometry(branchCurve, 6, 0.11 * s, 6, false);
      const branchMesh = new THREE.Mesh(branchGeo, barkMat);
      branchMesh.castShadow = true;
      group.add(branchMesh);

      // Populate rich organic blossom puffs along the mid-branch and tip
      const puffsPerBranch = 16;
      for (let k = 0; k < puffsPerBranch; k += 1) {
        const pSeed = bSeed * 31 + k * 5;
        const along = 0.4 + rand(pSeed) * 0.7;
        const anchor = branchCurve.getPoint(Math.min(1, along));
        const spreadR = (0.7 + rand(pSeed + 1) * 1.55) * s;
        const theta = rand(pSeed + 2) * Math.PI * 2;
        const phi = (rand(pSeed + 3) - 0.35) * 1.4;
        const pos = new THREE.Vector3(
          anchor.x + Math.cos(theta) * spreadR,
          anchor.y + Math.sin(phi) * spreadR * 0.62 + 0.15,
          anchor.z + Math.sin(theta) * spreadR
        );
        clusterPositions.push({
          pos,
          scale: (0.48 + rand(pSeed + 4) * 0.62) * s,
          phase: rand(pSeed + 5) * Math.PI * 2,
          colorIdx: Math.floor(rand(pSeed + 6) * 5),
        });
      }
    }
  }

  // Smooth sculpted soft blossom cluster geometry (organic flattened icosahedron — zero blockiness)
  const blossomGeo = new THREE.IcosahedronGeometry(0.92, 2);
  const bPos = blossomGeo.attributes.position;
  for (let i = 0; i < bPos.count; i += 1) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const lump = 1.0 + 0.16 * Math.sin(x * 4.2 + y * 3.1) * Math.cos(z * 4.5);
    bPos.setXYZ(i, x * lump * 1.15, y * lump * 0.78, z * lump * 1.15);
  }
  blossomGeo.computeVertexNormals();

  const blossomMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.78,
    metalness: 0.0,
    emissive: new THREE.Color('#ff8fb8'),
    emissiveIntensity: 0.14,
  });

  const count = clusterPositions.length;
  const blossomMesh = new THREE.InstancedMesh(blossomGeo, blossomMat, count);
  blossomMesh.castShadow = false;
  blossomMesh.receiveShadow = true;
  blossomMesh.frustumCulled = false;

  const palette = [
    new THREE.Color('#fff2f6'),
    new THREE.Color('#ffd3e3'),
    new THREE.Color('#ffb3cf'),
    new THREE.Color('#ff9dc3'),
    new THREE.Color('#ffe0e8'),
  ];

  const baseMatrices = new Float32Array(count * 16);
  const phases = new Float32Array(count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i += 1) {
    const c = clusterPositions[i];
    dummy.position.copy(c.pos);
    dummy.rotation.set(c.phase * 0.4, c.phase, c.phase * 0.25);
    dummy.scale.set(c.scale, c.scale * 0.88, c.scale);
    dummy.updateMatrix();
    blossomMesh.setMatrixAt(i, dummy.matrix);
    dummy.matrix.toArray(baseMatrices, i * 16);
    phases[i] = c.phase;
    blossomMesh.setColorAt(i, palette[c.colorIdx]);
  }
  blossomMesh.instanceMatrix.needsUpdate = true;
  if (blossomMesh.instanceColor) blossomMesh.instanceColor.needsUpdate = true;
  group.add(blossomMesh);

  return { group, blossomMesh, baseMatrices, phases, count };
}

export interface CloudSystemHandle {
  group: THREE.Group;
  sprites: { sprite: THREE.Sprite; speed: number; baseX: number; baseY: number }[];
}

/**
 * Soft drifting golden-hour pink-apricot clouds gliding high across the spring sky.
 */
export function createSunsetClouds(cloudTex: THREE.CanvasTexture): CloudSystemHandle {
  const group = new THREE.Group();
  const sprites: { sprite: THREE.Sprite; speed: number; baseX: number; baseY: number }[] = [];
  const tints = ['#ffe4d2', '#ffd2d8', '#ffc4d4', '#fff0e2'];

  for (let i = 0; i < 24; i += 1) {
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: new THREE.Color(tints[i % tints.length]),
      transparent: true,
      opacity: 0.42 + (i % 4) * 0.08,
      depthWrite: false,
      fog: false,
    });
    const sprite = new THREE.Sprite(mat);
    const x = -110 + (i / 24) * 220 + Math.sin(i * 4.3) * 14;
    const y = 21 + (i % 5) * 4.8 + Math.cos(i * 2.1) * 2.5;
    const z = -98 - (i % 4) * 14 + (i > 15 ? 72 : 0);
    const w = 26 + (i % 5) * 8;
    const h = 11 + (i % 3) * 3.5;
    sprite.position.set(x, y, z);
    sprite.scale.set(w, h, 1);
    group.add(sprite);
    sprites.push({
      sprite,
      speed: 0.25 + (i % 4) * 0.14,
      baseX: x,
      baseY: y,
    });
  }

  return { group, sprites };
}

export interface BirdFlockHandle {
  group: THREE.Group;
  birds: {
    root: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    centerX: number;
    centerZ: number;
    radiusX: number;
    radiusZ: number;
    baseY: number;
    speed: number;
    phase: number;
    flapSpeed: number;
  }[];
}

/**
 * Flock of articulated 3D soaring birds with fluidly flapping twin wings gliding across the golden sky.
 */
export function createFlyingBirds(): BirdFlockHandle {
  const group = new THREE.Group();
  const birdMat = new THREE.MeshStandardMaterial({
    color: '#2e2230',
    roughness: 0.6,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  // Tapered bird body + curved swept wing shape
  const bodyGeo = new THREE.ConeGeometry(0.085, 0.56, 6);
  bodyGeo.rotateX(Math.PI / 2);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.12);
  wingShape.quadraticCurveTo(0.32, 0.16, 0.68, -0.08);
  wingShape.quadraticCurveTo(0.35, -0.05, 0, -0.12);
  wingShape.closePath();

  const rightWingGeo = new THREE.ShapeGeometry(wingShape);
  rightWingGeo.rotateX(-Math.PI / 2);

  const leftWingGeo = rightWingGeo.clone();
  leftWingGeo.scale(-1, 1, 1);

  const birds: BirdFlockHandle['birds'] = [];

  for (let i = 0; i < 14; i += 1) {
    const root = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, birdMat);
    const leftWing = new THREE.Mesh(leftWingGeo, birdMat);
    const rightWing = new THREE.Mesh(rightWingGeo, birdMat);
    root.add(body, leftWing, rightWing);

    const scale = 0.72 + (i % 4) * 0.18;
    root.scale.setScalar(scale);
    group.add(root);

    birds.push({
      root,
      leftWing,
      rightWing,
      centerX: (i % 2 === 0 ? -6 : 8) + Math.sin(i * 3.1) * 8,
      centerZ: -16 - (i % 5) * 9,
      radiusX: 14 + (i % 5) * 4.5,
      radiusZ: 10 + (i % 4) * 4.2,
      baseY: 13.5 + (i % 6) * 2.1,
      speed: 0.18 + (i % 4) * 0.045,
      phase: (i / 14) * Math.PI * 2,
      flapSpeed: 5.4 + (i % 3) * 1.15,
    });
  }

  return { group, birds };
}

export interface FallingPetalsHandle {
  mesh: THREE.InstancedMesh;
  count: number;
  positions: Float32Array;
  velocities: Float32Array;
  rotations: Float32Array;
  spins: Float32Array;
  scales: Float32Array;
  phases: Float32Array;
}

/**
 * High-resolution smooth 3D falling sakura petals & blossoms (NOT pixelated!).
 * Gently cupped heart-notched cherry petal geometry drifting across the full screen
 * at the same calm speed & natural visual size as the main portfolio, with lush density.
 */
export function createFallingPetals(count = 540): FallingPetalsHandle {
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, -0.14);
  petalShape.bezierCurveTo(0.11, -0.08, 0.13, 0.08, 0.045, 0.15);
  // Signature cherry-blossom notch at petal tip
  petalShape.lineTo(0, 0.115);
  petalShape.lineTo(-0.045, 0.15);
  petalShape.bezierCurveTo(-0.13, 0.08, -0.11, -0.08, 0, -0.14);

  const petalGeo = new THREE.ShapeGeometry(petalShape, 5);
  // Subtle natural 3D cup curvature so light catches each tumbling petal gracefully
  const pPos = petalGeo.attributes.position;
  for (let i = 0; i < pPos.count; i += 1) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    const cup = (px * px + py * py) * 1.45;
    pPos.setZ(i, cup);
  }
  petalGeo.computeVertexNormals();

  const petalMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.52,
    metalness: 0.0,
    emissive: new THREE.Color('#ffaccb'),
    emissiveIntensity: 0.24,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });

  const mesh = new THREE.InstancedMesh(petalGeo, petalMat, count);
  mesh.frustumCulled = false;

  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const rotations = new Float32Array(count * 3);
  const spins = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const phases = new Float32Array(count);

  const petalPalette = [
    new THREE.Color('#fff3f7'),
    new THREE.Color('#ffd6e6'),
    new THREE.Color('#ffb5d1'),
    new THREE.Color('#ff9cc4'),
    new THREE.Color('#ffe5ee'),
  ];

  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 28;
    positions[i * 3 + 1] = Math.random() * 16;
    positions[i * 3 + 2] = -28 + Math.random() * 64;

    // Gentle spring breeze drift matching the calm fall cadence of the portfolio
    velocities[i * 3] = 0.22 + Math.random() * 0.45;
    velocities[i * 3 + 1] = -(0.52 + Math.random() * 0.48);
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.25;

    rotations[i * 3] = Math.random() * Math.PI * 2;
    rotations[i * 3 + 1] = Math.random() * Math.PI * 2;
    rotations[i * 3 + 2] = Math.random() * Math.PI * 2;

    spins[i * 3] = (Math.random() - 0.5) * 1.4;
    spins[i * 3 + 1] = (Math.random() - 0.5) * 1.8;
    spins[i * 3 + 2] = (Math.random() - 0.5) * 1.1;

    scales[i] = 0.65 + Math.random() * 0.72;
    phases[i] = Math.random() * Math.PI * 2;

    mesh.setColorAt(i, petalPalette[i % petalPalette.length]);
  }

  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return { mesh, count, positions, velocities, rotations, spins, scales, phases };
}
