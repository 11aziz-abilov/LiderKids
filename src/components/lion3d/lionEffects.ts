import * as THREE from 'three';
import type { LionAction } from '../FullBodyLionCharacter';

interface Particle {
  sprite: THREE.Sprite;
  velocity: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  grow: number;
  spin: number;
}

function glyph(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d')!;
  c.translate(48, 48);
  draw(c);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Notes, stars, dust and roar rings */
export function createEffects(scene: THREE.Scene) {
  const textures = {
    star: glyph((c) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 18 : 42;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.lineJoin = 'round';
      c.lineWidth = 6;
      c.strokeStyle = c.fillStyle = '#ffffff';
      c.stroke();
      c.fill();
    }),
    note: glyph((c) => {
      c.fillStyle = c.strokeStyle = '#ffffff';
      c.beginPath();
      c.ellipse(-16, 26, 14, 10, -0.35, 0, Math.PI * 2);
      c.ellipse(24, 18, 14, 10, -0.35, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(-5, 24);
      c.lineTo(-5, -28);
      c.lineTo(35, -36);
      c.lineTo(35, 16);
      c.stroke();
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(-5, -24);
      c.lineTo(35, -32);
      c.stroke();
    }),
    dust: glyph((c) => {
      const g = c.createRadialGradient(0, 0, 4, 0, 0, 44);
      g.addColorStop(0, 'rgba(255,255,255,.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(-48, -48, 96, 96);
    }),
    ring: glyph((c) => {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, 40, 0, Math.PI * 2);
      c.stroke();
    }),
  };

  const pool: Particle[] = Array.from({ length: 26 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, velocity: new THREE.Vector3(), age: 1, life: 0, size: 0, grow: 0, spin: 0 };
  });

  const emit = (kind: keyof typeof textures, color: string, at: THREE.Vector3, v: [number, number, number], size: number, life: number, grow = 0) => {
    const p = pool.find((x) => !x.sprite.visible);
    if (!p) return;
    const m = p.sprite.material;
    m.map = textures[kind];
    m.color.set(color);
    m.needsUpdate = true;
    m.rotation = 0;
    p.sprite.position.copy(at);
    p.velocity.set(...v);
    Object.assign(p, { age: 0, life, size, grow, spin: kind === 'star' ? (Math.random() - 0.5) * 5 : 0 });
    p.sprite.visible = true;
  };

  const tmp = new THREE.Vector3();
  let nextAt = 0;
  let last: LionAction = 'idle';
  const rnd = (r: number) => (Math.random() - 0.5) * 2 * r;
  const palette = ['#ec4899', '#8b5cf6', '#f59e0b', '#0ea5e9'];

  return {
    update(dt: number, action: LionAction, t: number, mouth: THREE.Vector3) {
      if (action !== last) {
        last = action;
        nextAt = action === 'roar' ? 0.6 : 0.2;
      }
      if (t >= nextAt) {
        if (action === 'dance') {
          const side = Math.random() < 0.5 ? -1 : 1;
          emit('note', palette[Math.floor(Math.random() * 4)], tmp.set(side * (0.75 + Math.random() * 0.3), 1.5 + Math.random() * 0.7, 0.2), [side * 0.18, 0.6, 0], 0.34, 1.4);
          nextAt = t + 0.28;
        } else if (action === 'jump') {
          // Lift-off and landing, in step with the 1.16 s jump cycle
          for (const s of [1, -1]) {
            emit('dust', '#e8c79a', tmp.set(s * 0.35, 0.08, 0.2), [s * 0.8, 0.25, 0], 0.42, 0.55, 1);
            emit('star', palette[2], tmp.set(s * 0.6, 1.2 + Math.random(), 0.3), [s * 0.5 + rnd(0.2), 0.9, 0], 0.26, 0.9);
          }
          nextAt = t + 0.58;
        } else if (action === 'roar' && t < 2.4) {
          emit('ring', '#f97316', tmp.copy(mouth).setZ(mouth.z + 0.1), [0, 0.1, 0.5], 0.35, 0.8, 2.6);
          nextAt = t + 0.26;
        } else if (action === 'flex' || action === 'wave' || action === 'study') {
          emit('star', action === 'study' ? '#3b82f6' : '#fbbf24', tmp.set(rnd(0.95), 1.7 + Math.random() * 0.9, 0.2), [0, 0.3, 0], 0.2, 1);
          nextAt = t + 0.42;
        }
      }
      for (const p of pool) {
        if (!p.sprite.visible) continue;
        p.age += dt;
        const k = p.age / p.life;
        if (k >= 1) {
          p.sprite.visible = false;
          continue;
        }
        p.sprite.position.addScaledVector(p.velocity, dt);
        p.sprite.material.rotation += p.spin * dt;
        p.sprite.material.opacity = Math.min(1, k * 8) * (1 - k * k);
        p.sprite.scale.setScalar(p.size * (Math.min(1, 0.4 + k * 5) + p.grow * k));
      }
    },
    dispose() {
      for (const p of pool) p.sprite.material.dispose();
      for (const t of Object.values(textures)) t.dispose();
    },
  };
}
