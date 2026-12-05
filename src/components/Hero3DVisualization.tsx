import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Box, Move3d, RotateCcw } from 'lucide-react';

interface Hero3DVisualizationProps {
  darkMode: boolean;
}

interface TreeNodeDef {
  id: string;
  value: number;
  position: [number, number, number];
  parentId?: string;
}

// Separate illustrative dataset (never uses the main practice array)
const TREE_NODES: TreeNodeDef[] = [
  { id: 'n22', value: 22, position: [0, 1.35, 0] },
  { id: 'n9', value: 9, position: [-1.7, 0.15, 0.25], parentId: 'n22' },
  { id: 'n35', value: 35, position: [1.7, 0.15, -0.2], parentId: 'n22' },
  { id: 'n4', value: 4, position: [-2.55, -1.1, 0.5], parentId: 'n9' },
  { id: 'n15', value: 15, position: [-0.9, -1.1, 0.45], parentId: 'n9' },
  { id: 'n28', value: 28, position: [0.9, -1.1, -0.4], parentId: 'n35' },
  { id: 'n41', value: 41, position: [2.55, -1.1, -0.45], parentId: 'n35' },
];

const SEARCH_PATH_STEPS = [
  {
    nodeId: 'n22',
    edgeKey: null as string | null,
    label: 'Step 1: Compare root 22 < target 28 → branch right',
    badge: 'Root Check',
  },
  {
    nodeId: 'n35',
    edgeKey: 'n22->n35',
    label: 'Step 2: Compare node 35 > target 28 → branch left',
    badge: 'Range Halved',
  },
  {
    nodeId: 'n28',
    edgeKey: 'n35->n28',
    label: 'Step 3: Node 28 == target 28 → target located!',
    badge: 'Found (O(log n))',
  },
];

function createNodeLabelTexture(value: number, active: boolean, found: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 48, 0, Math.PI * 2);
    ctx.fillStyle = found
      ? 'rgba(16, 185, 129, 0.94)'
      : active
      ? 'rgba(37, 99, 235, 0.94)'
      : 'rgba(15, 23, 42, 0.84)';
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), 64, 66);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function Hero3DVisualization({ darkMode }: Hero3DVisualizationProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const dragStateRef = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
    targetRotY: -0.18,
    targetRotX: 0.1,
    hoverX: 0,
    hoverY: 0,
  });

  const activeStepRef = useRef(0);
  activeStepRef.current = activeStepIdx;

  // Cycle the highlighted binary search traversal path gently
  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % SEARCH_PATH_STEPS.length);
    }, 2200);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 0.35, 7.2);

    // Lighting for realistic depth & shadows
    const ambientLight = new THREE.AmbientLight(0xffffff, darkMode ? 0.75 : 0.95);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(4, 6.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    scene.add(keyLight);

    const blueRimLight = new THREE.PointLight(0x3b82f6, 2.4, 14);
    blueRimLight.position.set(-4.5, 2.2, 3.5);
    scene.add(blueRimLight);

    const violetRimLight = new THREE.PointLight(0x8b5cf6, 2.2, 14);
    violetRimLight.position.set(4.5, -1.5, 3.2);
    scene.add(violetRimLight);

    // Soft shadow-catching ground plane
    const groundGeo = new THREE.PlaneGeometry(12, 12);
    const groundMat = new THREE.ShadowMaterial({ opacity: darkMode ? 0.32 : 0.12 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.0;
    ground.receiveShadow = true;
    scene.add(ground);

    // Root tree group that rotates with user interaction
    const treeGroup = new THREE.Group();
    scene.add(treeGroup);

    // Subtle background wireframe orbit rings for algorithmic depth
    const ringGeo = new THREE.TorusGeometry(3.15, 0.012, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: darkMode ? 0x3b82f6 : 0x93c5fd,
      transparent: true,
      opacity: darkMode ? 0.22 : 0.35,
    });
    const orbitRing = new THREE.Mesh(ringGeo, ringMat);
    orbitRing.rotation.x = Math.PI / 2.35;
    orbitRing.position.y = -0.15;
    treeGroup.add(orbitRing);

    const disposables: Array<{ dispose: () => void }> = [
      groundGeo,
      groundMat,
      ringGeo,
      ringMat,
    ];

    const sphereGeo = new THREE.SphereGeometry(0.42, 32, 32);
    const haloGeo = new THREE.TorusGeometry(0.58, 0.028, 16, 48);
    disposables.push(sphereGeo, haloGeo);

    const nodeEntries = new Map<
      string,
      {
        mesh: THREE.Mesh;
        material: THREE.MeshStandardMaterial;
        sprite: THREE.Sprite;
        basePos: THREE.Vector3;
        phase: number;
      }
    >();

    const edgeEntries = new Map<
      string,
      {
        mesh: THREE.Mesh;
        material: THREE.MeshStandardMaterial;
      }
    >();

    // Build nodes
    TREE_NODES.forEach((def, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: darkMode ? 0x1e293b : 0xe2e8f0,
        roughness: 0.25,
        metalness: 0.2,
        emissive: 0x000000,
        emissiveIntensity: 0.2,
      });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.position.set(...def.position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      treeGroup.add(mesh);

      const labelTexture = createNodeLabelTexture(def.value, false, false);
      const spriteMat = new THREE.SpriteMaterial({
        map: labelTexture,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(def.position[0], def.position[1], def.position[2] + 0.48);
      sprite.scale.set(0.62, 0.62, 1);
      treeGroup.add(sprite);

      disposables.push(mat, labelTexture, spriteMat);

      nodeEntries.set(def.id, {
        mesh,
        material: mat,
        sprite,
        basePos: new THREE.Vector3(...def.position),
        phase: idx * 0.85,
      });
    });

    // Build connecting edges
    TREE_NODES.forEach((def) => {
      if (!def.parentId) return;
      const parentDef = TREE_NODES.find((n) => n.id === def.parentId);
      if (!parentDef) return;

      const start = new THREE.Vector3(...parentDef.position);
      const end = new THREE.Vector3(...def.position);
      const direction = new THREE.Vector3().subVectors(end, start);
      const length = direction.length();

      const edgeGeo = new THREE.CylinderGeometry(0.045, 0.045, length, 16);
      const edgeMat = new THREE.MeshStandardMaterial({
        color: darkMode ? 0x475569 : 0xcbd5e1,
        roughness: 0.4,
        metalness: 0.15,
        emissive: 0x000000,
      });
      const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
      edgeMesh.position.copy(start).add(end).multiplyScalar(0.5);
      edgeMesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.clone().normalize()
      );
      edgeMesh.castShadow = true;
      treeGroup.add(edgeMesh);

      disposables.push(edgeGeo, edgeMat);
      edgeEntries.set(`${def.parentId}->${def.id}`, {
        mesh: edgeMesh,
        material: edgeMat,
      });
    });

    // Active indicator torus ring
    const activeHaloMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.4,
    });
    const activeHalo = new THREE.Mesh(haloGeo, activeHaloMat);
    treeGroup.add(activeHalo);
    disposables.push(activeHaloMat);

    // Resize handling
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let lastRenderedStep = -1;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const step = SEARCH_PATH_STEPS[activeStepRef.current];

      // Update node and edge colors when search step changes
      if (lastRenderedStep !== activeStepRef.current) {
        lastRenderedStep = activeStepRef.current;

        const visitedNodeIds = new Set(
          SEARCH_PATH_STEPS.slice(0, activeStepRef.current + 1).map((s) => s.nodeId)
        );
        const visitedEdgeKeys = new Set(
          SEARCH_PATH_STEPS.slice(0, activeStepRef.current + 1)
            .map((s) => s.edgeKey)
            .filter((k): k is string => Boolean(k))
        );

        TREE_NODES.forEach((def) => {
          const entry = nodeEntries.get(def.id);
          if (!entry) return;
          const isCurrent = def.id === step.nodeId;
          const isFound = isCurrent && activeStepRef.current === SEARCH_PATH_STEPS.length - 1;
          const isVisited = visitedNodeIds.has(def.id);

          if (isFound) {
            entry.material.color.setHex(0x10b981);
            entry.material.emissive.setHex(0x059669);
            entry.material.emissiveIntensity = 0.45;
          } else if (isCurrent) {
            entry.material.color.setHex(0x2563eb);
            entry.material.emissive.setHex(0x1d4ed8);
            entry.material.emissiveIntensity = 0.45;
          } else if (isVisited) {
            entry.material.color.setHex(0x7c3aed);
            entry.material.emissive.setHex(0x6d28d9);
            entry.material.emissiveIntensity = 0.25;
          } else {
            entry.material.color.setHex(darkMode ? 0x334155 : 0xe2e8f0);
            entry.material.emissive.setHex(0x000000);
            entry.material.emissiveIntensity = 0;
          }

          const newTex = createNodeLabelTexture(def.value, isCurrent || isVisited, isFound);
          const spriteMat = entry.sprite.material as THREE.SpriteMaterial;
          if (spriteMat.map) spriteMat.map.dispose();
          spriteMat.map = newTex;
          spriteMat.needsUpdate = true;
          disposables.push(newTex);
        });

        edgeEntries.forEach((edge, key) => {
          if (visitedEdgeKeys.has(key)) {
            edge.material.color.setHex(0x3b82f6);
            edge.material.emissive.setHex(0x2563eb);
            edge.material.emissiveIntensity = 0.35;
          } else {
            edge.material.color.setHex(darkMode ? 0x475569 : 0xcbd5e1);
            edge.material.emissive.setHex(0x000000);
            edge.material.emissiveIntensity = 0;
          }
        });

        const isFinal = activeStepRef.current === SEARCH_PATH_STEPS.length - 1;
        activeHaloMat.color.setHex(isFinal ? 0x10b981 : 0x3b82f6);
        activeHaloMat.emissive.setHex(isFinal ? 0x059669 : 0x2563eb);
      }

      // Gentle floating node motion
      nodeEntries.forEach((entry, id) => {
        const floatY = Math.sin(elapsed * 1.4 + entry.phase) * 0.055;
        entry.mesh.position.y = entry.basePos.y + floatY;
        entry.sprite.position.y = entry.basePos.y + floatY;

        if (id === step.nodeId) {
          activeHalo.position.copy(entry.mesh.position);
          activeHalo.rotation.x = elapsed * 1.1;
          activeHalo.rotation.y = elapsed * 1.4;
          const pulse = 1 + Math.sin(elapsed * 3.5) * 0.06;
          entry.mesh.scale.setScalar(pulse);
        } else {
          entry.mesh.scale.setScalar(1);
        }
      });

      // Smooth pointer rotation + subtle auto-sway when idle
      const drag = dragStateRef.current;
      const idleSway = drag.isDragging ? 0 : Math.sin(elapsed * 0.45) * 0.08;
      const desiredY = drag.targetRotY + drag.hoverX * 0.22 + idleSway;
      const desiredX = drag.targetRotX + drag.hoverY * 0.14;

      treeGroup.rotation.y += (desiredY - treeGroup.rotation.y) * 0.07;
      treeGroup.rotation.x += (desiredX - treeGroup.rotation.x) * 0.07;
      orbitRing.rotation.z = elapsed * 0.15;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [darkMode]);

  function handleResetCamera() {
    dragStateRef.current.targetRotY = -0.18;
    dragStateRef.current.targetRotX = 0.1;
    dragStateRef.current.hoverX = 0;
    dragStateRef.current.hoverY = 0;
  }

  const currentStep = SEARCH_PATH_STEPS[activeStepIdx];

  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Box className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              3D Binary Search Tree
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Drag to rotate • Live O(log n) traversal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
            {currentStep.badge}
          </span>
          <button
            type="button"
            onClick={handleResetCamera}
            aria-label="Reset 3D view"
            title="Reset 3D camera"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <div className="relative h-[280px] w-full bg-[radial-gradient(circle_at_50%_40%,_rgba(59,130,246,0.12),_rgba(139,92,246,0.06)_45%,_transparent_75%)] sm:h-[340px]">
        {webglUnavailable ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            <Move3d className="mb-2 h-8 w-8 text-blue-500" />
            Interactive 3D Tree preview requires WebGL support.
          </div>
        ) : (
          <div
            ref={containerRef}
            onPointerDown={(e) => {
              dragStateRef.current.isDragging = true;
              dragStateRef.current.lastX = e.clientX;
              dragStateRef.current.lastY = e.clientY;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const drag = dragStateRef.current;
              if (drag.isDragging) {
                const dx = e.clientX - drag.lastX;
                const dy = e.clientY - drag.lastY;
                drag.targetRotY += dx * 0.008;
                drag.targetRotX = Math.max(-0.55, Math.min(0.65, drag.targetRotX + dy * 0.006));
                drag.lastX = e.clientX;
                drag.lastY = e.clientY;
              } else if (rect.width > 0 && rect.height > 0) {
                drag.hoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                drag.hoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
              }
            }}
            onPointerUp={(e) => {
              dragStateRef.current.isDragging = false;
              try {
                (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
              } catch {
                // Ignore if pointer capture already released
              }
            }}
            onPointerLeave={() => {
              dragStateRef.current.isDragging = false;
              dragStateRef.current.hoverX = 0;
              dragStateRef.current.hoverY = 0;
            }}
            className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
          />
        )}

        {/* Overlay Step Pills */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-700 backdrop-blur-xs dark:border-slate-700/80 dark:bg-slate-900/85 dark:text-slate-200">
            {currentStep.label}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-white/90 px-2 py-1 text-[10px] font-medium text-slate-500 backdrop-blur-xs dark:border-slate-700/80 dark:bg-slate-900/85 dark:text-slate-400">
            <Move3d className="h-3 w-3 text-blue-600 dark:text-blue-400" />
            Interactive 3D
          </span>
        </div>
      </div>
    </div>
  );
}
