import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _vec3 = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function NeuralCareerCore() {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 6.2);

    // Warm key + cool hemisphere fill
    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.2);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x32c8f5, 1.6);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0x8065ff, 0x080b18, 0.9);
    scene.add(hemiLight);

    // Composite 3-12 part Hero Subject: AI Neural Career Core
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // 1. Inner crystalline intelligence core
    const coreGeo = new THREE.IcosahedronGeometry(1.15, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x8065ff,
      metalness: 0.25,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    heroGroup.add(coreMesh);

    // 2. Wireframe neural geodesic cage
    const cageGeo = new THREE.IcosahedronGeometry(1.42, 2);
    const cageMat = new THREE.MeshStandardMaterial({
      color: 0x32c8f5,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
      roughness: 0.4,
      metalness: 0.7,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    heroGroup.add(cageMesh);

    // 3, 4, 5. Three precision orbital career rings
    const ringConfigs = [
      { radius: 1.95, tube: 0.028, color: 0x8065ff, rx: 0.9, ry: 0.2 },
      { radius: 2.25, tube: 0.022, color: 0x32c8f5, rx: -0.65, ry: 0.7 },
      { radius: 2.55, tube: 0.018, color: 0xa68bff, rx: 0.3, ry: -0.9 },
    ];
    const rings: THREE.Mesh[] = [];
    const disposables: { dispose: () => void }[] = [coreGeo, coreMat, cageGeo, cageMat, envTex];

    ringConfigs.forEach((cfg) => {
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 72);
      const rMat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        metalness: 0.85,
        roughness: 0.22,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.rotation.set(cfg.rx, cfg.ry, 0);
      heroGroup.add(ring);
      rings.push(ring);
      disposables.push(rGeo, rMat);
    });

    // 6. Instanced neural satellite nodes
    const nodeCount = 36;
    const nodeGeo = new THREE.OctahedronGeometry(0.075, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xf5f7ff,
      metalness: 0.75,
      roughness: 0.2,
    });
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.9 + (i % 3) * 0.35;
      _vec3.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );
      dummy.position.copy(_vec3);
      const scale = 0.75 + (i % 4) * 0.18;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      nodesMesh.setMatrixAt(i, dummy.matrix);
      color.setHex(i % 2 === 0 ? 0x32c8f5 : 0xa68bff);
      nodesMesh.setColorAt(i, color);
    }
    nodesMesh.instanceMatrix.needsUpdate = true;
    if (nodesMesh.instanceColor) nodesMesh.instanceColor.needsUpdate = true;
    nodesMesh.computeBoundingSphere();
    heroGroup.add(nodesMesh);
    disposables.push(nodeGeo, nodeMat);

    // 7. Neural signal links connecting core to nodes
    const linePositions: number[] = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Matrix4();
      nodesMesh.getMatrixAt(i * 2, m);
      _vec3.setFromMatrixPosition(m);
      linePositions.push(0, 0, 0, _vec3.x, _vec3.y, _vec3.z);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x8065ff, transparent: true, opacity: 0.28 });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    heroGroup.add(lines);
    disposables.push(lineGeo, lineMat);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current.x = ((e.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      pointerRef.current.y = ((e.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let cancelled = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (cancelled) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (cancelled) return;
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      if (!prefersReducedMotion) {
        coreMesh.rotation.y += delta * 0.25;
        coreMesh.rotation.x += delta * 0.12;
        cageMesh.rotation.y -= delta * 0.14;
        rings[0].rotation.z += delta * 0.22;
        rings[1].rotation.x += delta * 0.18;
        rings[2].rotation.y -= delta * 0.16;
        nodesMesh.rotation.y += delta * 0.08;
        lines.rotation.y += delta * 0.08;

        const targetRotY = pointerRef.current.x * 0.28;
        const targetRotX = pointerRef.current.y * 0.18;
        heroGroup.rotation.y = THREE.MathUtils.damp(heroGroup.rotation.y, targetRotY, 4, delta);
        heroGroup.rotation.x = THREE.MathUtils.damp(heroGroup.rotation.x, targetRotX, 4, delta);
      }

      renderer.render(scene, camera);
      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        data-testid="neural-hero-fallback"
        className="w-full h-[380px] lg:h-[460px] rounded-2xl border border-slate-200 dark:border-white/10 bg-gradient-to-br from-[#10162A] via-[#151D35] to-[#080B18] flex flex-col items-center justify-center p-8 text-center"
      >
        <div className="w-24 h-24 rounded-full border border-[#8065FF]/50 flex items-center justify-center mb-4">
          <div className="w-12 h-12 rounded-xl bg-[#8065FF]/20 border border-[#32C8F5]/60 rotate-12" />
        </div>
        <p className="text-sm font-medium text-[#F5F7FF]">Learnova Career Intelligence Graph</p>
        <p className="text-xs text-[#A6B0C8] mt-1 max-w-xs">
          Connecting Skills, Assessments, Job Shield Verification, and Employer Opportunities.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="neural-hero-canvas"
      aria-label="Interactive 3D Neural Career Core"
      className="w-full h-[360px] sm:h-[420px] lg:h-[460px] relative select-none"
    />
  );
}
