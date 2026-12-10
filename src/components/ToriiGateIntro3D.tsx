import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  PATH_END_Z,
  PATH_TORII_Z,
  createCherryBarkTexture,
  createCloudTexture,
  createFallingPetals,
  createFlyingBirds,
  createGoldenSunsetSky,
  createHillsideTexture,
  createMountFuji,
  createSakuraGrove,
  createSignboardTexture,
  createStoneLanterns,
  createStoneTexture,
  createSunsetClouds,
  createTerrainAndStairs,
  createToriiGate,
  createToriiPlaqueTexture,
  createWoodenSignboard,
  pathHeightAt,
} from './torii3d/sceneAssets';
import { PixelBitmapText } from './PixelBitmapText';
import {
  loadSavedSoundLevel,
  playEnvelopeOpen,
  unlockAudioOnGesture,
} from '../utils/chiptuneAudio';
import { triggerNeuronWave } from '../utils/neuronWave';

interface ToriiGateIntro3DProps {
  motionOn: boolean;
  onComplete: () => void;
}

type PortalPhase = 'walking' | 'entering' | 'welcome' | 'fadeout';

const WALK_START_Z = 27.6;
const GATE_TRIGGER_Z = PATH_TORII_Z + 2.4; // z = -15.6 triggers smooth glide through the Torii arch

export const ToriiGateIntro3D: React.FC<ToriiGateIntro3DProps> = ({ motionOn, onComplete }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [phase, setPhase] = useState<PortalPhase>('walking');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [nearSignboard, setNearSignboard] = useState<boolean>(false);
  const [autoWalk, setAutoWalk] = useState<boolean>(false);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  const phaseRef = useRef<PortalPhase>('walking');
  const autoWalkRef = useRef<boolean>(false);
  const portalTimersRef = useRef<number[]>([]);

  useEffect(() => {
    autoWalkRef.current = autoWalk;
  }, [autoWalk]);

  // Lock background page scroll while the 3D Torii Gate approach is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const clearPortalTimers = useCallback(() => {
    portalTimersRef.current.forEach((id) => window.clearTimeout(id));
    portalTimersRef.current = [];
  }, []);

  const handleSkip = useCallback(() => {
    clearPortalTimers();
    triggerNeuronWave({ variant: 'page', accent: '#FF9AD5' });
    onCompleteRef.current();
  }, [clearPortalTimers]);

  const startGatePortalSequence = useCallback(() => {
    if (phaseRef.current !== 'walking') return;
    phaseRef.current = 'entering';
    setPhase('entering');
    setProgressPct(100);
    setAutoWalk(false);

    unlockAudioOnGesture();
    playEnvelopeOpen(loadSavedSoundLevel());

    const t1 = window.setTimeout(() => {
      phaseRef.current = 'welcome';
      setPhase('welcome');
      triggerNeuronWave({ variant: 'page', accent: '#FF9AD5' });
    }, 520);

    const t2 = window.setTimeout(() => {
      phaseRef.current = 'fadeout';
      setPhase('fadeout');
    }, 1820);

    const t3 = window.setTimeout(() => {
      onCompleteRef.current();
    }, 2380);

    portalTimersRef.current.push(t1, t2, t3);
  }, []);

  // ESC shortcut to skip cleanly anytime
  useEffect(() => {
    const onKeyEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyEsc);
    return () => window.removeEventListener('keydown', onKeyEsc);
  }, [handleSkip]);

  // Cleanup portal timers on unmount
  useEffect(() => clearPortalTimers, [clearPortalTimers]);

  // Main Three.js Golden-Hour Japanese Sakura Torii Gate 3D Engine
  useEffect(() => {
    if (!motionOn) return;
    const container = mountRef.current;
    if (!container) return;

    // 1. Detect software WebGL vs GPU safely before creating final renderer
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const glProbe =
        probeCanvas.getContext('webgl2') ||
        probeCanvas.getContext('webgl') ||
        probeCanvas.getContext('experimental-webgl');
      if (!glProbe) {
        setWebglUnavailable(true);
        return;
      }
      const glCtx = glProbe as WebGLRenderingContext;
      const dbg = glCtx.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg ? String(glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    } catch {
      setWebglUnavailable(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // 2. Scene, Horizon-Matched Sunset Fog, Studio IBL Environment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f4b4c0');
    scene.fog = new THREE.FogExp2('#f4b4c0', 0.0112);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(
      54,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      360
    );

    // 3. Golden-Hour Sky Dome, Mount Fuji & Warm Sunset Lighting Rig
    const { mesh: skyDome, sunDirection } = createGoldenSunsetSky();
    scene.add(skyDome);

    const fuji = createMountFuji();
    scene.add(fuji);

    const hemiLight = new THREE.HemisphereLight('#ffd2e3', '#52443a', 0.98);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#ffd096', 2.75);
    sunLight.position.copy(sunDirection).multiplyScalar(75);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 160;
      sunLight.shadow.camera.left = -36;
      sunLight.shadow.camera.right = 36;
      sunLight.shadow.camera.top = 34;
      sunLight.shadow.camera.bottom = -22;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.03;
    }
    scene.add(sunLight);

    // Subtle sakura-pink back rim light to bathe the cherry petals & vermilion lacquer
    const sakuraRim = new THREE.DirectionalLight('#ffa8cc', 0.72);
    sakuraRim.position.set(-28, 18, 26);
    scene.add(sakuraRim);

    // Warm golden shrine lantern glow illuminating the wooden signboard and Torii front face
    const toriiWarmLight = new THREE.PointLight('#ffcf8a', 6.5, 22, 1.5);
    toriiWarmLight.position.set(3.2, pathHeightAt(-13.0) + 3.4, -9.8);
    scene.add(toriiWarmLight);

    // 4. Procedural PBR Textures & Architectural Japanese Shrine Scene
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const stoneTex = createStoneTexture(maxAniso, 2, 2);
    const hillsideTex = createHillsideTexture(maxAniso);
    const barkTex = createCherryBarkTexture(maxAniso);
    const signTex = createSignboardTexture(maxAniso);
    const plaqueTex = createToriiPlaqueTexture(maxAniso);
    const cloudTex = createCloudTexture();

    const terrainAndStairs = createTerrainAndStairs(hillsideTex, stoneTex);
    scene.add(terrainAndStairs);

    const toriiGate = createToriiGate(stoneTex, plaqueTex);
    scene.add(toriiGate);

    const woodenSignboard = createWoodenSignboard(signTex, stoneTex);
    scene.add(woodenSignboard);

    const stoneLanterns = createStoneLanterns(stoneTex);
    scene.add(stoneLanterns);

    const sakuraGrove = createSakuraGrove(barkTex);
    scene.add(sakuraGrove.group);

    const clouds = createSunsetClouds(cloudTex);
    scene.add(clouds.group);

    const birdFlock = createFlyingBirds();
    scene.add(birdFlock.group);

    // Dense smooth high-resolution 3D falling sakura petals across entire viewport
    const fallingPetals = createFallingPetals(540);
    scene.add(fallingPetals.mesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. Smooth Uphill Navigation State (Scroll, WASD, Arrows, Subtle Mouse Look, Touch)
    let targetZ = WALK_START_Z;
    let currentZ = WALK_START_Z;
    let targetX = 0;
    let currentX = 0;
    let lookTargetYaw = 0;
    let lookTargetPitch = 0;
    let lookYaw = 0;
    let lookPitch = 0;
    let walkBobPhase = 0;
    let lastReportedPct = -1;
    let lastNearSign = false;

    const keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'walking') return;
      e.preventDefault();
      unlockAudioOnGesture();
      // Natural scroll down (deltaY > 0) walks smoothly uphill toward the Torii Gate
      const step = THREE.MathUtils.clamp(e.deltaY, -140, 140) * 0.022;
      targetZ = THREE.MathUtils.clamp(targetZ - step, GATE_TRIGGER_Z - 0.5, WALK_START_Z);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'walking') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        keys.forward = true;
        unlockAudioOnGesture();
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        keys.backward = true;
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        keys.left = true;
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        keys.right = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keys.forward = false;
      else if (k === 's' || e.key === 'ArrowDown') keys.backward = false;
      else if (k === 'a' || e.key === 'ArrowLeft') keys.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') keys.right = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      lookTargetYaw = -nx * 0.2;
      lookTargetPitch = -ny * 0.1;
    };

    let touchStartY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
        unlockAudioOnGesture();
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (phaseRef.current !== 'walking' || touchStartY === null || e.touches.length === 0) return;
      const dy = touchStartY - e.touches[0].clientY;
      touchStartY = e.touches[0].clientY;
      targetZ = THREE.MathUtils.clamp(targetZ - dy * 0.045, GATE_TRIGGER_Z - 0.5, WALK_START_Z);
    };
    const onTouchEnd = () => {
      touchStartY = null;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 6. Zero-GC Pre-Allocated Math Objects for Render Loop
    const dummy = new THREE.Object3D();
    const tmpMat = new THREE.Matrix4();
    const swayMat = new THREE.Matrix4();
    const lookTargetVec = new THREE.Vector3();
    const clock = new THREE.Clock();

    // Software WebGL pacing helper (strictly avoids setTimeout(tick, n) immediately after render)
    const gl2 = renderer.getContext() as WebGL2RenderingContext;
    let rafId = 0;
    let pauseTimerId = 0;
    let disposed = false;

    const afterDraw = (fn: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(fn);
        return;
      }
      if (typeof gl2.fenceSync === 'function') {
        const fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (fence) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(fence);
              return;
            }
            const status = gl2.clientWaitSync(fence, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              pauseTimerId = window.setTimeout(poll, 16);
              return;
            }
            gl2.deleteSync(fence);
            pauseTimerId = window.setTimeout(() => {
              if (!disposed) rafId = window.requestAnimationFrame(fn);
            }, 64);
          };
          pauseTimerId = window.setTimeout(poll, 16);
          return;
        }
      }
      pauseTimerId = window.setTimeout(() => {
        if (!disposed) rafId = window.requestAnimationFrame(fn);
      }, 64);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (!contextLost) {
        // --- A. Uphill Walking & Portal Glide Kinematics ---
        if (phaseRef.current === 'walking') {
          const walkSpeed = 8.4;
          if (keys.forward || autoWalkRef.current) {
            targetZ = Math.max(GATE_TRIGGER_Z - 0.5, targetZ - walkSpeed * dt);
          }
          if (keys.backward) {
            targetZ = Math.min(WALK_START_Z, targetZ + walkSpeed * dt);
          }
          if (keys.left) {
            targetX = Math.max(-1.75, targetX - 3.6 * dt);
          }
          if (keys.right) {
            targetX = Math.min(1.75, targetX + 3.6 * dt);
          }

          const prevZ = currentZ;
          const damp = 1 - Math.exp(-6.2 * dt);
          currentZ = THREE.MathUtils.lerp(currentZ, targetZ, damp);
          currentX = THREE.MathUtils.lerp(currentX, targetX, damp);

          const moveVelocity = Math.abs(currentZ - prevZ) / Math.max(dt, 0.001);
          if (moveVelocity > 0.12) {
            walkBobPhase += dt * Math.min(9.5, 4.5 + moveVelocity * 0.65);
          }

          const rawPct = Math.round(
            THREE.MathUtils.clamp(
              ((WALK_START_Z - currentZ) / (WALK_START_Z - GATE_TRIGGER_Z)) * 100,
              0,
              100
            )
          );
          if (rawPct !== lastReportedPct) {
            lastReportedPct = rawPct;
            setProgressPct(rawPct);
          }

          const isNearSign = currentZ < -4.5 && currentZ > -14.8;
          if (isNearSign !== lastNearSign) {
            lastNearSign = isNearSign;
            setNearSignboard(isNearSign);
          }

          if (currentZ <= GATE_TRIGGER_Z + 0.15) {
            startGatePortalSequence();
          }
        } else {
          // Smooth cinematic glide right through the towering vermilion Torii Gate archway
          const portalDamp = 1 - Math.exp(-2.6 * dt);
          currentZ = THREE.MathUtils.lerp(currentZ, PATH_END_Z - 2.2, portalDamp);
          currentX = THREE.MathUtils.lerp(currentX, 0, portalDamp);
          camera.fov = THREE.MathUtils.lerp(camera.fov, 64, 1 - Math.exp(-2.4 * dt));
          camera.updateProjectionMatrix();
        }

        // Smooth mouse-look damping
        const lookDamp = 1 - Math.exp(-5.5 * dt);
        lookYaw = THREE.MathUtils.lerp(lookYaw, phaseRef.current === 'walking' ? lookTargetYaw : 0, lookDamp);
        lookPitch = THREE.MathUtils.lerp(
          lookPitch,
          phaseRef.current === 'walking' ? lookTargetPitch : 0.03,
          lookDamp
        );

        // Anchor camera naturally above the uphill stone steps + subtle walking head-bob
        const floorY = pathHeightAt(currentZ);
        const bobY = phaseRef.current === 'walking' ? Math.sin(walkBobPhase) * 0.045 : 0;
        camera.position.set(currentX, floorY + 1.92 + bobY, currentZ);

        // Look gracefully uphill along the staircase toward the towering Torii Gate crest
        const aheadZ = currentZ - 14.0;
        const aheadY = pathHeightAt(Math.max(PATH_TORII_Z, aheadZ)) + 3.05;
        lookTargetVec.set(
          currentX * 0.35 + Math.sin(lookYaw) * 14.0,
          aheadY + Math.sin(lookPitch) * 9.0,
          aheadZ
        );
        camera.lookAt(lookTargetVec);

        // Keep sky dome centered on camera so horizon stays infinite
        skyDome.position.copy(camera.position);

        // --- B. Gentle Spring Breeze in Sakura Canopy ---
        for (let i = 0; i < sakuraGrove.count; i += 1) {
          tmpMat.fromArray(sakuraGrove.baseMatrices, i * 16);
          const ph = sakuraGrove.phases[i];
          const sx = Math.sin(elapsed * 1.15 + ph) * 0.085;
          const sy = Math.cos(elapsed * 0.92 + ph * 1.3) * 0.045;
          swayMat.makeTranslation(sx, sy, 0);
          tmpMat.premultiply(swayMat);
          sakuraGrove.blossomMesh.setMatrixAt(i, tmpMat);
        }
        sakuraGrove.blossomMesh.instanceMatrix.needsUpdate = true;

        // --- C. Drifting Golden-Hour Clouds ---
        for (let i = 0; i < clouds.sprites.length; i += 1) {
          const c = clouds.sprites[i];
          c.sprite.position.x += c.speed * dt;
          if (c.sprite.position.x > 130) {
            c.sprite.position.x = -130;
          }
          c.sprite.position.y = c.baseY + Math.sin(elapsed * 0.25 + i) * 0.35;
        }

        // --- D. Soaring Articulated 3D Birds With Flapping Wings ---
        for (let i = 0; i < birdFlock.birds.length; i += 1) {
          const b = birdFlock.birds[i];
          const angle = elapsed * b.speed + b.phase;
          const nextAngle = angle + 0.04;
          const bx = b.centerX + Math.cos(angle) * b.radiusX;
          const bz = b.centerZ + Math.sin(angle) * b.radiusZ;
          const by = b.baseY + Math.sin(angle * 2.0 + b.phase) * 1.15;

          const nx = b.centerX + Math.cos(nextAngle) * b.radiusX;
          const nz = b.centerZ + Math.sin(nextAngle) * b.radiusZ;
          const ny = b.baseY + Math.sin(nextAngle * 2.0 + b.phase) * 1.15;

          b.root.position.set(bx, by, bz);
          b.root.lookAt(nx, ny, nz);

          // Natural alternating wingbeat + brief soaring glide
          const glideWindow = Math.sin(elapsed * 0.7 + b.phase) > -0.35 ? 1.0 : 0.22;
          const flap = Math.sin(elapsed * b.flapSpeed + b.phase * 3.0) * 0.62 * glideWindow;
          b.leftWing.rotation.z = -flap;
          b.rightWing.rotation.z = flap;
        }

        // --- E. High-Resolution Smooth 3D Falling Sakura Petals ---
        const { mesh: pMesh, count: pCount, positions, velocities, rotations, spins, scales, phases } =
          fallingPetals;
        const minY = floorY - 1.5;
        const maxY = floorY + 13.5;

        for (let i = 0; i < pCount; i += 1) {
          const i3 = i * 3;
          const ph = phases[i];

          positions[i3] += (velocities[i3] + Math.sin(elapsed * 1.15 + ph) * 0.38) * dt;
          positions[i3 + 1] += velocities[i3 + 1] * dt;
          positions[i3 + 2] += (velocities[i3 + 2] + Math.cos(elapsed * 0.9 + ph) * 0.22) * dt;

          // Keep dense sakura snowfall gracefully wrapped around the ascending viewer
          if (positions[i3 + 1] < minY) {
            positions[i3 + 1] = maxY + Math.random() * 2.5;
            positions[i3] = currentX + (Math.random() - 0.5) * 26;
            positions[i3 + 2] = currentZ - 26 + Math.random() * 32;
          }
          if (positions[i3] > currentX + 16) positions[i3] -= 32;
          if (positions[i3] < currentX - 16) positions[i3] += 32;
          if (positions[i3 + 2] > currentZ + 8) positions[i3 + 2] -= 36;
          if (positions[i3 + 2] < currentZ - 30) positions[i3 + 2] += 36;

          rotations[i3] += spins[i3] * dt;
          rotations[i3 + 1] += spins[i3 + 1] * dt;
          rotations[i3 + 2] += spins[i3 + 2] * dt;

          dummy.position.set(positions[i3], positions[i3 + 1], positions[i3 + 2]);
          dummy.rotation.set(rotations[i3], rotations[i3 + 1], rotations[i3 + 2]);
          const sc = scales[i];
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          pMesh.setMatrixAt(i, dummy.matrix);
        }
        pMesh.instanceMatrix.needsUpdate = true;

        renderer.render(scene, camera);
      }

      afterDraw(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(pauseTimerId);

      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      // Thorough GPU resource disposal
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });

      stoneTex.dispose();
      hillsideTex.dispose();
      barkTex.dispose();
      signTex.dispose();
      plaqueTex.dispose();
      cloudTex.dispose();
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [motionOn, startGatePortalSequence]);

  // Clean reduced-motion or WebGL-unavailable fallback
  if (!motionOn || webglUnavailable) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sakura Torii Gate Entrance"
        className="fixed inset-0 z-[150] flex items-center justify-center p-6"
        style={{
          background:
            'linear-gradient(180deg, #4b3b72 0%, #c87ea6 38%, #ffb2c6 72%, #ffd79e 100%)',
        }}
      >
        <div className="w-full max-w-lg rounded-2xl border border-white/25 bg-[#161019]/88 p-8 text-center text-white shadow-2xl">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#ffb8d4] uppercase">
            Sakura Shrine Approach · 桜参道
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
            Tarun&apos;s Portfolio
          </h1>
          <p className="mt-1 text-base font-medium text-[#ffd6e6]">
            タルンのポートフォリオ
          </p>
          <p className="mt-4 text-sm text-white/75">
            {webglUnavailable
              ? '3D hardware acceleration is unavailable on this browser. Enter directly below.'
              : 'Reduced motion is active. Step directly into Tarun’s AI & Data Science portfolio.'}
          </p>
          <button
            type="button"
            onClick={handleSkip}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#ff9ad5] px-6 py-3 text-sm font-bold text-[#140e16] transition-transform hover:-translate-y-0.5 hover:bg-[#ffb3e0]"
          >
            Enter Portfolio →
          </button>
        </div>
      </div>
    );
  }

  const showPortalBloom = phase === 'entering' || phase === 'welcome' || phase === 'fadeout';
  const showPixelWelcome = phase === 'welcome' || phase === 'fadeout';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D Golden-Hour Japanese Sakura Torii Gate Entrance"
      className={`fixed inset-0 z-[150] select-none overflow-hidden bg-[#1b1220] transition-opacity duration-500 ${
        phase === 'fadeout' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Isolated Three.js WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Top Minimal Non-Pixelated Header Overlay (Zero backdrop-filter over WebGL!) */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-4 sm:px-7 sm:py-5 transition-opacity duration-500 ${
          showPortalBloom ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className="rounded-xl border border-[#ffd8e8]/25 px-3.5 py-2 text-left shadow-lg"
          style={{ backgroundColor: 'rgba(18, 12, 24, 0.72)' }}
        >
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#ffbcd8] uppercase">
            Sakura Season · 桜の季節
          </p>
          <p className="text-sm font-medium text-white/95">
            Tarun&apos;s Portfolio <span className="ml-1.5 text-xs text-[#ffd7e7]/85">タルンのポートフォリオ</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="pointer-events-auto rounded-xl border border-[#ffd8e8]/30 px-4 py-2 text-xs font-semibold tracking-wide text-white transition-colors hover:border-[#ff9ad5] hover:bg-[#ff9ad5] hover:text-[#140e16]"
          style={{ backgroundColor: 'rgba(18, 12, 24, 0.76)' }}
        >
          Skip to Portfolio →
        </button>
      </div>

      {/* Subtle contextual signboard callout when approaching the cedar wooden board */}
      {nearSignboard && phase === 'walking' && (
        <div className="pointer-events-none absolute right-6 top-24 z-10 hidden sm:block">
          <div
            className="rounded-xl border border-[#ffd8a8]/35 px-4 py-2.5 text-right shadow-lg"
            style={{ backgroundColor: 'rgba(22, 14, 18, 0.76)' }}
          >
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#ffd7a2] uppercase">
              Shrine Signboard
            </p>
            <p className="text-sm font-semibold text-white">Tarun&apos;s Portfolio</p>
            <p className="text-xs text-[#ffd5e4]">タルンのポートフォリオ</p>
          </div>
        </div>
      )}

      {/* Bottom Clean Modern Control Dock (Smooth typography, zero pixelation, zero backdrop-filter) */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-5 sm:pb-6 transition-all duration-500 ${
          showPortalBloom ? 'translate-y-6 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div
          className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#ffd8e8]/25 px-4 py-3.5 text-white shadow-2xl sm:px-5"
          style={{ backgroundColor: 'rgba(16, 11, 22, 0.8)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/90 sm:text-[13px]">
              <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#ffe0ec]">
                Scroll
              </span>
              <span className="text-white/45">or</span>
              <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#ffe0ec]">
                W A S D
              </span>
              <span className="text-white/45">/</span>
              <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-semibold text-[#ffe0ec]">
                ↑ ↓ ← →
              </span>
              <span className="text-white/85">to climb uphill to the Torii Gate · Move mouse to look</span>
            </div>

            <button
              type="button"
              onClick={() => setAutoWalk((v) => !v)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                autoWalk
                  ? 'bg-[#ff9ad5] text-[#140e16]'
                  : 'border border-[#ff9ad5]/60 bg-[#ff9ad5]/15 text-[#ffd9ec] hover:bg-[#ff9ad5] hover:text-[#140e16]'
              }`}
            >
              {autoWalk ? 'Walking Uphill…' : 'Walk Forward →'}
            </button>
          </div>

          {/* Smooth Uphill Distance Meter */}
          <div className="mt-3 flex items-center gap-3">
            <span className="text-[11px] font-medium tracking-wide text-[#ffd6e6]/90">
              Shrine Steps
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, #ffba86 0%, #ff9ad5 65%, #ffe6f2 100%)',
                }}
              />
            </div>
            <span className="w-20 text-right text-[11px] font-semibold text-white/90">
              {progressPct < 98 ? `${progressPct}% to Gate` : 'Entering…'}
            </span>
          </div>
        </div>
      </div>

      {/* Torii Gate Entry Portal Overlay: Smooth Golden-Sakura Radiance + PIXELATED "WELCOME" Wording */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500 ${
          showPortalBloom ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255, 245, 249, 0.96) 0%, rgba(255, 194, 222, 0.94) 46%, rgba(26, 14, 30, 0.96) 100%)',
        }}
      >
        <div
          className={`flex flex-col items-center transition-all duration-500 ${
            showPixelWelcome ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
          }`}
        >
          {/* Crisp Pixelated WELCOME Wordmark as explicitly requested on Torii Gate entry */}
          <div className="rounded-2xl border-2 border-[#0A0A0A] bg-[#0A0A0A] px-7 py-5 shadow-[6px_6px_0_#FF9AD5] sm:px-10 sm:py-7">
            <div className="flex justify-center">
              <PixelBitmapText
                text="WELCOME"
                cellSize={7}
                color="#FF9AD5"
                bold
                motionOn={false}
                className="mx-auto max-w-[80vw]"
              />
            </div>
            <div className="mt-4 flex justify-center">
              <PixelBitmapText
                text="TARUN PORTFOLIO"
                cellSize={3}
                color="#FFF7FB"
                bold={false}
                motionOn={false}
                className="mx-auto max-w-[78vw]"
              />
            </div>
          </div>

          <p className="mt-5 font-mono text-xs font-bold tracking-[0.26em] text-[#0A0A0A] uppercase">
            ようこそ · ENTERING PORTFOLIO
          </p>
        </div>
      </div>
    </div>
  );
};
