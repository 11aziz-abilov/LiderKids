'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { EquippedItems, GradeLevel } from '@/types';
import type { LionAction } from '../FullBodyLionCharacter';
import { buildLion } from './lionModel';
import { createAnimator, type LionAnimator } from './lionAnimation';
import { createEffects } from './lionEffects';

interface LionCanvasProps {
  grade: GradeLevel;
  gender: 'boy' | 'girl';
  equipped: EquippedItems;
  action: LionAction;
  onError: () => void;
}

interface Stage {
  scene: THREE.Scene;
  animator: LionAnimator | null;
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const mat of m.material ? [m.material].flat() : []) {
      (mat as THREE.MeshStandardMaterial).map?.dispose();
      mat.dispose();
    }
    if (o instanceof THREE.InstancedMesh) o.dispose();
  });
}

export default function LionCanvas({ grade, gender, equipped, action, onError }: LionCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const actionRef = useRef(action);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Renderer, lights and loop live as long as the component
  useEffect(() => {
    const host = hostRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      onErrorRef.current();
      return;
    }
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    room.dispose();
    pmrem.dispose();

    const key = new THREE.DirectionalLight('#fff1da', 2.5);
    key.position.set(1.5, 5.6, 3.6);
    key.target.position.set(0, 1.2, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5;
    key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -1.7, right: 1.7, top: 2.4, bottom: -2, near: 1, far: 12 });
    const rim = new THREE.DirectionalLight('#ffb36b', 2.2);
    rim.position.set(-3, 3.2, -3.5);
    const fill = new THREE.DirectionalLight('#bcd7ff', 0.5);
    fill.position.set(-3.5, 1.5, 3);
    scene.add(key, key.target, rim, fill);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.8, 40), new THREE.ShadowMaterial({ opacity: 0.22, color: '#5b2a0e', depthWrite: false }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 30);
    const effects = createEffects(scene);
    const stage: Stage = { scene, animator: null };
    stageRef.current = stage;

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Keep both the jump height and the arm span in frame
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const dist = Math.max(1.82 / half, 1.42 / (half * camera.aspect));
      camera.position.set(0, 1.95, dist);
      camera.lookAt(0, 1.55, 0);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(host);
    resize();

    // Head follows the pointer; horizontal drag turns the lion
    const look = new THREE.Vector2();
    let lookUntil = 0;
    let drag: { x: number; spin: number; moved: boolean } | null = null;
    let spin = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      look.set(
        THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / 320, -1, 1),
        THREE.MathUtils.clamp((e.clientY - r.top - r.height * 0.38) / 320, -1, 1)
      );
      lookUntil = performance.now() + 2500;
      if (drag) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 6) drag.moved = true;
        if (drag.moved) spin = drag.spin + dx * 0.013;
      }
    };
    let suppressClick = false;
    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX, spin, moved: false };
      suppressClick = false;
    };
    const onUp = () => {
      if (drag?.moved) suppressClick = true;
      drag = null;
      spin = THREE.MathUtils.euclideanModulo(spin + Math.PI, Math.PI * 2) - Math.PI;
      if (stage.animator) stage.animator.spin = THREE.MathUtils.euclideanModulo(stage.animator.spin + Math.PI, Math.PI * 2) - Math.PI;
    };
    const onClick = (e: MouseEvent) => {
      if (suppressClick) e.stopPropagation();
      suppressClick = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerdown', onDown);
    host.addEventListener('click', onClick);

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = 0;
    let visible = true;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // The first frame's timestamp can lie before last; a negative step would blow up the springs
      const dt = THREE.MathUtils.clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      const a = stage.animator;
      if (!a) return;
      const follow = 1 - Math.exp(-dt * 6);
      const looking = now < lookUntil;
      a.look.x += ((looking ? look.x : 0) - a.look.x) * follow;
      a.look.y += ((looking ? look.y : 0) - a.look.y) * follow;
      // Released: ease back to face the viewer
      if (!drag) spin += (0 - spin) * (1 - Math.exp(-dt * 1.6));
      a.spin += (spin - a.spin) * (1 - Math.exp(-dt * 14));
      const still = calm.matches && actionRef.current === 'idle';
      a.update(still ? 1e-5 : dt);
      effects.update(dt, calm.matches ? 'idle' : actionRef.current, a.actionTime, a.mouthWorld);
      renderer.render(scene, camera);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    // Do not burn battery while scrolled away or in a background tab
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    watcher.observe(host);
    document.addEventListener('visibilitychange', run);
    const onLost = (e: Event) => {
      e.preventDefault();
      onErrorRef.current();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    run();

    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      resizer.disconnect();
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      host.removeEventListener('click', onClick);
      canvas.removeEventListener('webglcontextlost', onLost);
      effects.dispose();
      disposeTree(scene);
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      stageRef.current = null;
    };
  }, []);

  // Rebuild the character only when its look changes
  const { outfit, backpack, hat, accessory } = equipped;
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rig = buildLion(grade, gender === 'girl', { outfit, backpack, hat, accessory });
    const animator = createAnimator(rig);
    animator.setAction(actionRef.current);
    stage.scene.add(rig.root);
    stage.animator = animator;
    return () => {
      stage.scene.remove(rig.root);
      disposeTree(rig.root);
      if (stage.animator === animator) stage.animator = null;
    };
  }, [grade, gender, outfit, backpack, hat, accessory]);

  useEffect(() => {
    actionRef.current = action;
    stageRef.current?.animator?.setAction(action);
  }, [action]);

  return <div ref={hostRef} className="w-full h-full" style={{ touchAction: 'pan-y' }} />;
}
