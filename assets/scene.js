/**
 * Hero neural-network scene.
 *
 * Loaded lazily by script.js after first paint. Everything here is progressive
 * enhancement: without WebGL, without JavaScript, or with reduced motion the
 * CSS gradient fallback stays visible.
 *
 * Three.js r170 is vendored as a tree-shaken build at
 * assets/vendor/three-lite.module.js (MIT).
 */

import * as THREE from './vendor/three-lite.module.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const isDarkTheme = () => document.documentElement.dataset.theme !== 'light';

const PALETTES = {
  dark: {
    nodeA: new THREE.Color('#63e9ff'),
    nodeB: new THREE.Color('#b6a2ff'),
    lineA: new THREE.Color('#3fd7ff'),
    lineB: new THREE.Color('#9d8cff'),
    fog: new THREE.Color('#05070f'),
    pulse: new THREE.Color('#e6fdff'),
    pointOpacity: 0.95,
    lineOpacity: 0.2,
    pointSize: 0.24,
    pulseSize: 0.4,
    pulseGlowSize: 1.15,
    pulseGlowOpacity: 0.22,
    blending: THREE.AdditiveBlending,
    fogDensity: 0.048,
  },
  light: {
    nodeA: new THREE.Color('#0e7490'),
    nodeB: new THREE.Color('#6d28d9'),
    lineA: new THREE.Color('#0b6079'),
    lineB: new THREE.Color('#5b21b6'),
    fog: new THREE.Color('#f3f6ff'),
    pulse: new THREE.Color('#083344'),
    pointOpacity: 0.82,
    lineOpacity: 0.26,
    pointSize: 0.2,
    pulseSize: 0.34,
    pulseGlowSize: 0.95,
    pulseGlowOpacity: 0.12,
    blending: THREE.NormalBlending,
    fogDensity: 0.036,
  },
};

function makeGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.22, 'rgba(255, 255, 255, 0.92)');
  gradient.addColorStop(0.48, 'rgba(255, 255, 255, 0.34)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildEdges(nodes, count, neighbours) {
  const edges = [];
  const seen = new Set();

  for (let i = 0; i < count; i += 1) {
    const candidates = [];

    for (let j = i + 1; j < count; j += 1) {
      const dx = nodes[j * 3] - nodes[i * 3];
      const dy = nodes[j * 3 + 1] - nodes[i * 3 + 1];
      const dz = nodes[j * 3 + 2] - nodes[i * 3 + 2];
      candidates.push([dx * dx + dy * dy + dz * dz, j]);
    }

    candidates.sort((a, b) => a[0] - b[0]);

    for (let k = 0; k < Math.min(neighbours, candidates.length); k += 1) {
      const j = candidates[k][1];
      const key = `${i}:${j}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([i, j]);
    }
  }

  return edges;
}

export async function initHeroScene({ sceneEl, heroEl }) {
  if (!sceneEl || !heroEl) return null;

  const width = window.innerWidth;
  const compact = width < 760 || (navigator.hardwareConcurrency || 8) <= 4;
  const tiny = width < 480;
  const count = tiny ? 66 : compact ? 100 : 148;
  const neighbourCount = compact ? 2 : 3;
  const pulseCount = tiny ? 4 : compact ? 6 : 8;

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: !compact,
    powerPreference: 'high-performance',
    stencil: false,
  });

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  sceneEl.appendChild(renderer.domElement);

  /* If the GPU process drops the context, stop drawing and let the CSS
     gradient fallback take over instead of leaving a frozen canvas. */
  const onContextLost = (event) => {
    event.preventDefault();
    stop();
    heroEl.classList.remove('is-3d');
    heroEl.classList.add('no-3d');
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
  camera.position.set(0, 0, 15.5);

  const root = new THREE.Group();
  scene.add(root);

  const sprite = makeGlowTexture();
  let palette = isDarkTheme() ? PALETTES.dark : PALETTES.light;

  const aspect = Math.max(0.4, sceneEl.clientWidth / Math.max(1, sceneEl.clientHeight));
  const spreadX = 11.2 * clamp(aspect / 1.55, 0.42, 1);
  const spreadY = 6.1;
  const spreadZ = 5.2;

  const base = new Float32Array(count * 3);
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const colourArray = new Float32Array(count * 3);
  const nodeColours = [];
  const nodeMix = [];

  for (let i = 0; i < count; i += 1) {
    const radius = Math.pow(Math.random(), 0.62);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const sinPhi = Math.sin(phi);

    const x = Math.cos(theta) * sinPhi * spreadX * radius;
    const y = Math.cos(phi) * spreadY * radius * 0.92;
    const z = Math.sin(theta) * sinPhi * spreadZ * radius;

    base[i * 3] = x;
    base[i * 3 + 1] = y;
    base[i * 3 + 2] = z;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    phases[i] = Math.random() * Math.PI * 2;
    nodeMix[i] = Math.random();

    const colour = palette.nodeA.clone().lerp(palette.nodeB, nodeMix[i]);
    nodeColours.push(colour);
    colourArray[i * 3] = colour.r;
    colourArray[i * 3 + 1] = colour.g;
    colourArray[i * 3 + 2] = colour.b;
  }

  const pointsGeometry = new THREE.BufferGeometry();
  pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pointsGeometry.setAttribute('color', new THREE.BufferAttribute(colourArray, 3));

  const pointsMaterial = new THREE.PointsMaterial({
    size: palette.pointSize,
    map: sprite,
    vertexColors: true,
    transparent: true,
    opacity: palette.pointOpacity,
    depthWrite: false,
    blending: palette.blending,
    sizeAttenuation: true,
    fog: true,
  });

  const points = new THREE.Points(pointsGeometry, pointsMaterial);
  points.frustumCulled = false;
  root.add(points);

  const edgePairs = buildEdges(base, count, neighbourCount);
  const edgePositions = new Float32Array(edgePairs.length * 2 * 3);
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));

  const lineMaterial = new THREE.LineBasicMaterial({
    color: palette.lineA.clone(),
    transparent: true,
    opacity: palette.lineOpacity,
    depthWrite: false,
    blending: palette.blending,
    fog: true,
  });

  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  lines.frustumCulled = false;
  root.add(lines);

  /* Seed the line buffer from the base positions so the first paint is complete. */
  for (let e = 0; e < edgePairs.length; e += 1) {
    const [a, b] = edgePairs[e];
    const out = e * 6;
    edgePositions[out] = base[a * 3];
    edgePositions[out + 1] = base[a * 3 + 1];
    edgePositions[out + 2] = base[a * 3 + 2];
    edgePositions[out + 3] = base[b * 3];
    edgePositions[out + 4] = base[b * 3 + 1];
    edgePositions[out + 5] = base[b * 3 + 2];
  }
  lineGeometry.attributes.position.needsUpdate = true;

  const pulsePositions = new Float32Array(pulseCount * 3);
  const pulseGeometry = new THREE.BufferGeometry();
  pulseGeometry.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));

  const pulseMaterial = new THREE.PointsMaterial({
    size: palette.pulseSize,
    map: sprite,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: palette.blending,
    sizeAttenuation: true,
    color: palette.pulse.clone(),
    fog: true,
  });

  const pulses = new THREE.Points(pulseGeometry, pulseMaterial);
  pulses.frustumCulled = false;
  root.add(pulses);

  /* A second, larger pass over the same positions turns each pulse into a soft
     comet-like glow without a shader or postprocessing. */
  const pulseGlowMaterial = new THREE.PointsMaterial({
    size: palette.pulseGlowSize,
    map: sprite,
    transparent: true,
    opacity: palette.pulseGlowOpacity,
    depthWrite: false,
    blending: palette.blending,
    sizeAttenuation: true,
    color: palette.pulse.clone(),
    fog: true,
  });

  const pulseGlow = new THREE.Points(pulseGeometry, pulseGlowMaterial);
  pulseGlow.frustumCulled = false;
  root.add(pulseGlow);

  const pulseState = Array.from({ length: pulseCount }, () => ({
    edge: Math.floor(Math.random() * Math.max(1, edgePairs.length)),
    progress: Math.random(),
    speed: 0.2 + Math.random() * 0.4,
  }));

  pulseState.forEach((pulse, index) => {
    const [a, b] = edgePairs[pulse.edge] || [0, 0];
    const eased = pulse.progress * pulse.progress * (3 - 2 * pulse.progress);
    pulsePositions[index * 3] = base[a * 3] + (base[b * 3] - base[a * 3]) * eased;
    pulsePositions[index * 3 + 1] =
      base[a * 3 + 1] + (base[b * 3 + 1] - base[a * 3 + 1]) * eased;
    pulsePositions[index * 3 + 2] =
      base[a * 3 + 2] + (base[b * 3 + 2] - base[a * 3 + 2]) * eased;
  });
  pulseGeometry.attributes.position.needsUpdate = true;

  /* Interaction ----------------------------------------------------------- */

  const pointerNdc = new THREE.Vector2(0, 0);
  const parallax = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  let pointerActive = false;

  const raycaster = new THREE.Raycaster();
  const mousePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const mouseWorld = new THREE.Vector3();
  const mouseLocal = new THREE.Vector3(9999, 9999, 9999);

  const onPointerMove = (event) => {
    const rect = heroEl.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const y = -(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    pointerNdc.set(clamp(x, -1, 1), clamp(y, -1, 1));
    parallax.x = clamp(x, -1, 1);
    parallax.y = clamp(y, -1, 1);
    pointerActive = true;
  };

  const onPointerLeave = () => {
    pointerActive = false;
    parallax.x = 0;
    parallax.y = 0;
  };

  heroEl.addEventListener('pointermove', onPointerMove, { passive: true });
  heroEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const onOrientation = (event) => {
    if (event.gamma == null || event.beta == null) return;
    tilt.x = clamp(event.gamma / 45, -1, 1);
    tilt.y = clamp((event.beta - 45) / 45, -1, 1);
  };

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const tiltGain = coarsePointer ? 0.6 : 0.35;

  if (coarsePointer) {
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
  }

  /* Scroll + theme -------------------------------------------------------- */

  let heroProgress = 0;
  let documentProgress = 0;

  const readScroll = () => {
    const rect = heroEl.getBoundingClientRect();
    heroProgress = clamp(-rect.top / Math.max(1, rect.height), 0, 1);

    const max = document.documentElement.scrollHeight - window.innerHeight;
    documentProgress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
  };

  readScroll();
  window.addEventListener('scroll', readScroll, { passive: true });

  const applyPalette = () => {
    palette = isDarkTheme() ? PALETTES.dark : PALETTES.light;

    pointsMaterial.size = palette.pointSize;
    pointsMaterial.opacity = palette.pointOpacity;
    pointsMaterial.blending = palette.blending;
    pointsMaterial.needsUpdate = true;

    lineMaterial.opacity = palette.lineOpacity;
    lineMaterial.blending = palette.blending;
    lineMaterial.needsUpdate = true;

    pulseMaterial.size = palette.pulseSize;
    pulseMaterial.color.copy(palette.pulse);
    pulseMaterial.blending = palette.blending;
    pulseMaterial.needsUpdate = true;

    pulseGlowMaterial.size = palette.pulseGlowSize;
    pulseGlowMaterial.opacity = palette.pulseGlowOpacity;
    pulseGlowMaterial.color.copy(palette.pulse);
    pulseGlowMaterial.blending = palette.blending;
    pulseGlowMaterial.needsUpdate = true;

    scene.fog.color.copy(palette.fog);
    scene.fog.density = palette.fogDensity;

    nodeColours.forEach((colour, index) => {
      colour.copy(palette.nodeA).lerp(palette.nodeB, nodeMix[index]);
      colourArray[index * 3] = colour.r;
      colourArray[index * 3 + 1] = colour.g;
      colourArray[index * 3 + 2] = colour.b;
    });
    pointsGeometry.attributes.color.needsUpdate = true;
  };

  scene.fog = new THREE.FogExp2(palette.fog.clone(), palette.fogDensity);

  const themeObserver = new MutationObserver(() => {
    applyPalette();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  /* Resize ---------------------------------------------------------------- */

  const resize = () => {
    const rect = sceneEl.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2));
    renderer.setSize(w, h, false);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  resize();

  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(sceneEl);
  } else {
    window.addEventListener('resize', resize);
  }

  /* Animation loop -------------------------------------------------------- */

  let frame = 0;
  let running = false;
  let visible = true;
  let pageHidden = document.hidden;
  const clock = new THREE.Clock();
  const lineTargetA = new THREE.Color();
  const lineTargetB = new THREE.Color();

  const render = () => {
    const delta = Math.min(0.05, clock.getDelta());
    const time = clock.elapsedTime;

    if (pointerActive) {
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(mousePlane, mouseWorld)) {
        mouseLocal.copy(mouseWorld);
        root.worldToLocal(mouseLocal);
      }
    } else {
      mouseLocal.set(9999, 9999, 9999);
    }

    const damp = Math.pow(0.015, delta);
    const spring = 13;

    for (let i = 0; i < count; i += 1) {
      const index = i * 3;
      const driftX = Math.sin(time * 0.42 + phases[i]) * 0.16;
      const driftY = Math.cos(time * 0.36 + phases[i] * 1.3) * 0.2;
      const driftZ = Math.sin(time * 0.3 + phases[i] * 0.7) * 0.14;

      const targetX = base[index] + driftX;
      const targetY = base[index + 1] + driftY;
      const targetZ = base[index + 2] + driftZ;

      let forceX = (targetX - positions[index]) * spring;
      let forceY = (targetY - positions[index + 1]) * spring;
      let forceZ = (targetZ - positions[index + 2]) * spring;

      if (pointerActive) {
        const dx = positions[index] - mouseLocal.x;
        const dy = positions[index + 1] - mouseLocal.y;
        const dz = positions[index + 2] - mouseLocal.z;
        const distanceSq = dx * dx + dy * dy + dz * dz;

        if (distanceSq < 9 && distanceSq > 0.0001) {
          const distance = Math.sqrt(distanceSq);
          const strength = (1 - distance / 3) * 16;
          forceX += (dx / distance) * strength;
          forceY += (dy / distance) * strength;
          forceZ += (dz / distance) * strength;
        }
      }

      velocities[index] = (velocities[index] + forceX * delta) * damp;
      velocities[index + 1] = (velocities[index + 1] + forceY * delta) * damp;
      velocities[index + 2] = (velocities[index + 2] + forceZ * delta) * damp;

      positions[index] += velocities[index] * delta;
      positions[index + 1] += velocities[index + 1] * delta;
      positions[index + 2] += velocities[index + 2] * delta;
    }

    pointsGeometry.attributes.position.needsUpdate = true;

    /* A slow wave travels up through the lattice while each node breathes on
       its own phase. Both run off the CPU colour buffer, so no shader build is
       needed and the points keep their theme colours. */
    const wave = time * 1.05;
    for (let i = 0; i < count; i += 1) {
      const wavePhase = wave - positions[i * 3 + 1] * 0.55 + nodeMix[i] * 2.4;
      const glow = 0.78 + 0.34 * (0.5 + 0.5 * Math.sin(wavePhase));
      colourArray[i * 3] = nodeColours[i].r * glow;
      colourArray[i * 3 + 1] = nodeColours[i].g * glow;
      colourArray[i * 3 + 2] = nodeColours[i].b * glow;
    }
    pointsGeometry.attributes.color.needsUpdate = true;
    pointsMaterial.size = palette.pointSize * (1 + 0.055 * Math.sin(time * 1.15));

    for (let e = 0; e < edgePairs.length; e += 1) {
      const [a, b] = edgePairs[e];
      const out = e * 6;
      edgePositions[out] = positions[a * 3];
      edgePositions[out + 1] = positions[a * 3 + 1];
      edgePositions[out + 2] = positions[a * 3 + 2];
      edgePositions[out + 3] = positions[b * 3];
      edgePositions[out + 4] = positions[b * 3 + 1];
      edgePositions[out + 5] = positions[b * 3 + 2];
    }

    lineGeometry.attributes.position.needsUpdate = true;
    lineMaterial.opacity = palette.lineOpacity * (0.82 + 0.24 * Math.sin(time * 0.9 + 0.6));

    for (let p = 0; p < pulseState.length; p += 1) {
      const pulse = pulseState[p];
      pulse.progress += delta * pulse.speed;

      if (pulse.progress >= 1) {
        pulse.progress = 0;
        pulse.edge = Math.floor(Math.random() * Math.max(1, edgePairs.length));
        pulse.speed = 0.2 + Math.random() * 0.4;
      }

      const pair = edgePairs[pulse.edge] || [0, 0];
      const [a, b] = pair;
      const eased = pulse.progress * pulse.progress * (3 - 2 * pulse.progress);

      pulsePositions[p * 3] =
        positions[a * 3] + (positions[b * 3] - positions[a * 3]) * eased;
      pulsePositions[p * 3 + 1] =
        positions[a * 3 + 1] + (positions[b * 3 + 1] - positions[a * 3 + 1]) * eased;
      pulsePositions[p * 3 + 2] =
        positions[a * 3 + 2] + (positions[b * 3 + 2] - positions[a * 3 + 2]) * eased;
    }

    pulseGeometry.attributes.position.needsUpdate = true;

    root.rotation.y += delta * (0.045 + heroProgress * 0.06);
    root.rotation.x = Math.sin(time * 0.11) * 0.05;
    root.rotation.z = Math.sin(time * 0.07) * 0.025;

    const targetZ = 15.5 - heroProgress * 8.5;
    camera.position.z += (targetZ - camera.position.z) * 0.06;
    camera.position.x += (parallax.x * 0.85 + tilt.x * tiltGain - camera.position.x) * 0.05;
    camera.position.y += (parallax.y * 0.55 + tilt.y * tiltGain - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);

    lineTargetA.copy(palette.lineA);
    lineTargetB.copy(palette.lineB);
    lineMaterial.color.copy(lineTargetA.lerp(lineTargetB, documentProgress * 0.45));
    scene.fog.density = palette.fogDensity + heroProgress * 0.012;

    renderer.render(scene, camera);
    frame = window.requestAnimationFrame(render);
  };

  const canRun = () => !reducedMotionQuery.matches && visible && !pageHidden;

  const start = () => {
    if (running || !canRun()) return;
    running = true;
    clock.start();
    frame = window.requestAnimationFrame(render);
  };

  const stop = () => {
    running = false;
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const onReducedMotion = () => {
    if (reducedMotionQuery.matches) {
      stop();
      renderer.domElement.style.opacity = '0';
    } else {
      renderer.domElement.style.opacity = '';
      start();
    }
  };

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', onReducedMotion);
  }

  if ('IntersectionObserver' in window) {
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(heroEl);
  }

  document.addEventListener('visibilitychange', () => {
    pageHidden = document.hidden;
    if (pageHidden) stop();
    else start();
  });

  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', start);

  resize();
  renderer.render(scene, camera);
  heroEl.classList.add('is-3d');

  if (!reducedMotionQuery.matches) start();

  return {
    destroy() {
      stop();
      themeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      heroEl.removeEventListener('pointermove', onPointerMove);
      heroEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('scroll', readScroll);
      pointsGeometry.dispose();
      lineGeometry.dispose();
      pulseGeometry.dispose();
      pointsMaterial.dispose();
      lineMaterial.dispose();
      pulseMaterial.dispose();
      pulseGlowMaterial.dispose();
      sprite.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
