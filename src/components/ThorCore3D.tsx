import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { GraphicsMode, OperatingMode } from '../core/types';

interface ThorCore3DProps {
  graphicsMode: GraphicsMode;
  operatingMode: OperatingMode;
  isProcessing: boolean;
  isSpeaking: boolean;
  activeDepartmentLabel: string;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function createRadialTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.35, innerHex);
    grad.addColorStop(1, outerHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 12, c, c, c);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    grad.addColorStop(0.45, 'rgba(212, 168, 83, 0.08)');
    grad.addColorStop(0.85, 'rgba(14, 165, 233, 0.02)');
    grad.addColorStop(1, 'rgba(4, 8, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.5;
    for (const r of [68, 122, 178, 232]) {
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(212, 168, 83, 0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 68, c + Math.sin(a) * 68);
      ctx.lineTo(c + Math.cos(a) * 232, c + Math.sin(a) * 232);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function updateLightningBolt(
  positions: Float32Array,
  start: THREE.Vector3,
  end: THREE.Vector3,
  jitter: number,
  seed: number
) {
  const segments = positions.length / 3 - 1;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let x = THREE.MathUtils.lerp(start.x, end.x, t);
    let y = THREE.MathUtils.lerp(start.y, end.y, t);
    let z = THREE.MathUtils.lerp(start.z, end.z, t);
    if (i > 0 && i < segments) {
      const envelope = Math.sin(t * Math.PI);
      x += Math.sin(seed * 17.3 + i * 7.1) * jitter * envelope;
      y += Math.cos(seed * 13.7 + i * 11.3) * jitter * envelope;
      z += Math.sin(seed * 21.1 + i * 5.7) * jitter * envelope;
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }
}

export function ThorCore3D({
  graphicsMode,
  operatingMode,
  isProcessing,
  isSpeaking,
  activeDepartmentLabel,
}: ThorCore3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    graphicsMode,
    operatingMode,
    isProcessing,
    isSpeaking,
  });

  useEffect(() => {
    stateRef.current = { graphicsMode, operatingMode, isProcessing, isSpeaking };
  }, [graphicsMode, operatingMode, isProcessing, isSpeaking]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly from renderer string
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) {
      setWebglUnavailable(true);
      return;
    }
    const debugExt = probeGl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      probeGl.getParameter(debugExt ? debugExt.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER)
    );
    probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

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

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040814');
    scene.fog = new THREE.FogExp2('#040814', 0.048);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.8;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.target.set(0, 0.05, 0);

    // Warm/cool cinematic 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight('#7dd3fc', '#0b142c', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#f8d58c', 2.2);
    keyLight.position.set(6, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 2.4);
    rimLight.position.set(-5, 3, -6);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight('#38bdf8', 5.0, 14, 1.8);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // Disposable tracking lists
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Core Assembly Group
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // 1. Primary crystalline energy core
    const crystalGeo = trackGeo(new THREE.IcosahedronGeometry(0.86, 1));
    const crystalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        emissive: '#0ea5e9',
        emissiveIntensity: 1.85,
        roughness: 0.12,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        flatShading: true,
      })
    );
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    coreGroup.add(crystalMesh);

    // 1b. Inner gold containment ring around the crystal core
    const innerGoldGeo = trackGeo(new THREE.TorusGeometry(1.02, 0.018, 12, 56));
    const innerGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2ca7e',
        metalness: 0.95,
        roughness: 0.18,
        emissive: '#7a5210',
        emissiveIntensity: 0.55,
      })
    );
    const innerGoldRing = new THREE.Mesh(innerGoldGeo, innerGoldMat);
    innerGoldRing.rotation.x = Math.PI * 0.28;
    innerGoldRing.rotation.y = Math.PI * 0.22;
    coreGroup.add(innerGoldRing);

    // 2. Inner electric wireframe lattice
    const cageGeo = trackGeo(new THREE.OctahedronGeometry(1.18, 1));
    const cageMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#e0f2fe',
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      })
    );
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    coreGroup.add(cageMesh);

    // 3. Translucent plasma halo shell
    const shellGeo = trackGeo(new THREE.SphereGeometry(1.06, 24, 24));
    const shellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.0,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      })
    );
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.renderOrder = 2;
    coreGroup.add(shellMesh);

    // 4. Outer metallic brushed steel ring
    const ringOuterGroup = new THREE.Group();
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#3b4f73',
        metalness: 0.92,
        roughness: 0.24,
      })
    );
    const outerTorusGeo = trackGeo(new THREE.TorusGeometry(2.25, 0.055, 16, 80));
    const outerTorus = new THREE.Mesh(outerTorusGeo, steelMat);
    ringOuterGroup.add(outerTorus);

    // Instanced armor fins on outer ring
    const finGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.26, 0.14));
    const finCount = 24;
    const outerFins = new THREE.InstancedMesh(finGeo, steelMat, finCount);
    for (let i = 0; i < finCount; i++) {
      const angle = (i / finCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(angle) * 2.25, Math.sin(angle) * 2.25, 0);
      _dummy.rotation.set(0, 0, angle + Math.PI / 2);
      const scaleY = i % 3 === 0 ? 1.35 : 0.85;
      _dummy.scale.set(1, scaleY, 1);
      _dummy.updateMatrix();
      outerFins.setMatrixAt(i, _dummy.matrix);
    }
    outerFins.computeBoundingSphere();
    ringOuterGroup.add(outerFins);
    ringOuterGroup.rotation.x = Math.PI * 0.18;
    coreGroup.add(ringOuterGroup);

    // 5. Middle Asgardian brushed gold gyro ring
    const ringMidGroup = new THREE.Group();
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d4a853',
        metalness: 0.94,
        roughness: 0.22,
        emissive: '#3d2a05',
        emissiveIntensity: 0.25,
      })
    );
    const midTorusGeo = trackGeo(new THREE.TorusGeometry(1.78, 0.048, 16, 72));
    const midTorus = new THREE.Mesh(midTorusGeo, goldMat);
    ringMidGroup.add(midTorus);

    // Gold rune studs
    const studGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 0));
    const studCount = 16;
    const midStuds = new THREE.InstancedMesh(studGeo, goldMat, studCount);
    for (let i = 0; i < studCount; i++) {
      const angle = (i / studCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(angle) * 1.78, Math.sin(angle) * 1.78, 0);
      _dummy.rotation.set(0, 0, angle);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      midStuds.setMatrixAt(i, _dummy.matrix);
    }
    midStuds.computeBoundingSphere();
    ringMidGroup.add(midStuds);
    ringMidGroup.rotation.y = Math.PI * 0.32;
    coreGroup.add(ringMidGroup);

    // 6. Inner electric cyan arc ring
    const ringInnerGroup = new THREE.Group();
    const arcMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        emissive: '#38bdf8',
        emissiveIntensity: 1.8,
        roughness: 0.2,
        metalness: 0.4,
      })
    );
    const innerTorusGeo = trackGeo(new THREE.TorusGeometry(1.42, 0.024, 12, 64));
    ringInnerGroup.add(new THREE.Mesh(innerTorusGeo, arcMat));
    ringInnerGroup.rotation.x = Math.PI * 0.5;
    coreGroup.add(ringInnerGroup);

    // 7. Four beveled octagonal cradle anchors (ExtrudeGeometry)
    const anchorShape = new THREE.Shape();
    anchorShape.moveTo(-0.14, -0.32);
    anchorShape.lineTo(0.14, -0.32);
    anchorShape.lineTo(0.24, 0.08);
    anchorShape.lineTo(0.08, 0.36);
    anchorShape.lineTo(-0.08, 0.36);
    anchorShape.lineTo(-0.24, 0.08);
    anchorShape.closePath();

    const anchorGeo = trackGeo(
      new THREE.ExtrudeGeometry(anchorShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
      })
    );
    anchorGeo.center();

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const anchor = new THREE.Mesh(anchorGeo, steelMat);
      anchor.position.set(Math.cos(angle) * 2.58, -0.1, Math.sin(angle) * 2.58);
      anchor.rotation.y = -angle + Math.PI / 2;
      coreGroup.add(anchor);

      // Curved conduit connecting anchor toward lower pedestal
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(angle) * 2.56, -0.4, Math.sin(angle) * 2.56),
        new THREE.Vector3(Math.cos(angle) * 2.15, -1.55, Math.sin(angle) * 2.15),
        new THREE.Vector3(Math.cos(angle) * 1.35, -2.28, Math.sin(angle) * 1.35),
      ]);
      const conduitGeo = trackGeo(new THREE.TubeGeometry(curve, 16, 0.032, 8, false));
      const conduit = new THREE.Mesh(conduitGeo, goldMat);
      scene.add(conduit);
    }

    // 8. Grounded horizon platform disc
    const floorTex = createFloorGridTexture();
    textures.push(floorTex);
    const floorGeo = trackGeo(new THREE.CircleGeometry(3.8, 64));
    const floorMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: floorTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.32;
    scene.add(floorMesh);

    // 9. Procedural Lightning Arcs
    const boltCount = 5;
    const boltSegments = 16;
    const bolts: Array<{ line: THREE.Line; positions: Float32Array; mat: THREE.LineBasicMaterial }> = [];
    for (let i = 0; i < boltCount; i++) {
      const positions = new Float32Array((boltSegments + 1) * 3);
      const boltGeo = trackGeo(new THREE.BufferGeometry());
      boltGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const boltMat = trackMat(
        new THREE.LineBasicMaterial({
          color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
          transparent: true,
          opacity: 0.78,
        })
      );
      const line = new THREE.Line(boltGeo, boltMat);
      coreGroup.add(line);
      bolts.push({ line, positions, mat: boltMat });
    }

    // 10. Orbiting Storm Particles
    const maxParticles = 620;
    const particlePositions = new Float32Array(maxParticles * 3);
    for (let i = 0; i < maxParticles; i++) {
      const radius = 2.0 + Math.random() * 4.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.75;
      particlePositions[i * 3] = Math.cos(theta) * Math.cos(phi) * radius;
      particlePositions[i * 3 + 1] = Math.sin(phi) * radius * 0.7;
      particlePositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * radius;
    }
    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const pTex = createRadialTexture('rgba(186, 230, 253, 1)', 'rgba(56, 189, 248, 0)');
    textures.push(pTex);
    const pMat = trackMat(
      new THREE.PointsMaterial({
        map: pTex,
        color: '#bae6fd',
        size: 0.14,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lightningTimer = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      const { graphicsMode: gfx, operatingMode: opMode, isProcessing: busy, isSpeaking: speaking } =
        stateRef.current;

      const energyBoost = busy ? 2.4 : speaking ? 1.8 : 1.0;
      const isOffline = opMode === 'offline';

      // Palette mood shift for offline vs online vs processing
      const targetEmissive = isOffline
        ? 0xd4a853
        : busy
          ? 0xe0f2fe
          : speaking
            ? 0x22d3ee
            : 0x0ea5e9;
      crystalMat.emissive.setHex(targetEmissive);
      coreLight.color.setHex(targetEmissive);
      coreLight.intensity = isOffline ? 3.2 : 4.6 + Math.sin(elapsed * 3.5 * energyBoost) * 1.1;

      // Smooth rotations
      crystalMesh.rotation.y += dt * 0.45 * energyBoost;
      crystalMesh.rotation.x += dt * 0.22 * energyBoost;
      innerGoldRing.rotation.z += dt * 0.4 * energyBoost;
      innerGoldRing.rotation.x -= dt * 0.25 * energyBoost;
      cageMesh.rotation.y -= dt * 0.35 * energyBoost;
      cageMesh.rotation.z += dt * 0.18 * energyBoost;

      ringOuterGroup.rotation.z += dt * 0.2 * energyBoost;
      ringOuterGroup.rotation.y += dt * 0.12;
      ringMidGroup.rotation.x += dt * 0.34 * energyBoost;
      ringMidGroup.rotation.y -= dt * 0.22;
      ringInnerGroup.rotation.z -= dt * 0.65 * energyBoost;
      ringInnerGroup.rotation.x = Math.PI * 0.5 + Math.sin(elapsed * 0.8) * 0.18;

      const pulseScale = 1 + Math.sin(elapsed * (speaking ? 8 : busy ? 5 : 2)) * (speaking ? 0.08 : 0.035);
      crystalMesh.scale.setScalar(pulseScale);
      shellMesh.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.05);

      // Particle budget by graphics tier
      const visibleParticles = gfx === 'low' ? 140 : gfx === 'medium' ? 340 : maxParticles;
      pGeo.setDrawRange(0, visibleParticles);
      particles.rotation.y += dt * (gfx === 'low' ? 0.04 : 0.08 * energyBoost);
      pMat.color.setHex(isOffline ? 0xd4a853 : 0xbae6fd);

      // Procedural lightning arcs scaled by graphics tier
      const activeBolts = gfx === 'low' ? 1 : gfx === 'medium' ? 3 : boltCount;
      lightningTimer += dt;
      if (lightningTimer > (busy ? 0.05 : 0.11)) {
        lightningTimer = 0;
        for (let i = 0; i < boltCount; i++) {
          const bolt = bolts[i];
          bolt.line.visible = i < activeBolts;
          if (!bolt.line.visible) continue;
          const a = (i / activeBolts) * Math.PI * 2 + elapsed * 1.4;
          const b = a + Math.PI * 0.6 + Math.sin(elapsed * 3 + i) * 0.6;
          _vec3A.set(Math.cos(a) * 0.88, Math.sin(a * 1.3) * 0.72, Math.sin(a) * 0.88);
          _vec3B.set(Math.cos(b) * 1.76, Math.cos(b * 0.9) * 1.0, Math.sin(b) * 1.76);
          updateLightningBolt(
            bolt.positions,
            _vec3A,
            _vec3B,
            busy ? 0.28 : speaking ? 0.22 : 0.16,
            elapsed * 10 + i
          );
          bolt.line.geometry.attributes.position.needsUpdate = true;
          bolt.mat.color.setHex(isOffline ? 0xd4a853 : i % 2 === 0 ? 0xe0f2fe : 0x38bdf8);
          bolt.mat.opacity = isOffline ? 0.45 : busy ? 0.95 : 0.68;
        }
      }

      if (!isSoftwareGl) {
        controls.update();
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        data-testid="thor-core-fallback"
        className="w-full h-full flex items-center justify-center bg-[#040814]"
      >
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <circle cx="120" cy="120" r="102" fill="none" stroke="#3b4f73" strokeWidth="3" />
            <circle
              cx="120"
              cy="120"
              r="82"
              fill="none"
              stroke="#d4a853"
              strokeWidth="2.5"
              strokeDasharray="16 10"
            />
            <circle
              cx="120"
              cy="120"
              r="60"
              fill="none"
              stroke={operatingMode === 'offline' ? '#d4a853' : '#38bdf8'}
              strokeWidth="2"
            />
            <polygon
              points="120,76 158,120 120,164 82,120"
              fill={operatingMode === 'offline' ? 'rgba(212,168,83,0.22)' : 'rgba(56,189,248,0.25)'}
              stroke="#e0f2fe"
              strokeWidth="2"
            />
          </svg>
          <span className="sr-only">THOR Core visualization ({activeDepartmentLabel})</span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="thor-core-canvas"
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label={`Interactive 3D THOR Core — ${activeDepartmentLabel}, ${operatingMode} mode, ${graphicsMode} graphics`}
    />
  );
}
