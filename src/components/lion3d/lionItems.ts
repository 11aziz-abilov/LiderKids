import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { EquippedItems } from '@/types';
import {
  blossom,
  buildGlasses,
  cloth,
  glossy,
  mesh,
  metal,
  torsoPatch,
  torsoRadius,
  torsoShell,
  type LionRig,
} from './lionModel';
import { newAccessory, newBackpack, newHat, newOutfit } from './lionNewItems';

/** Market items (ids from marketData.ts) as 3D meshes */
export function addItems(rig: LionRig, skull: THREE.Group, equipped: EquippedItems) {
  if (equipped.outfit) outfit(rig, equipped.outfit);
  if (equipped.backpack) backpack(rig, equipped.backpack);
  if (equipped.hat) hat(skull, equipped.hat);
  if (equipped.accessory) accessory(rig, skull, equipped.accessory);
}

// ---------- shared pieces ----------

export function starShape(r: number, points = 5, inner = 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const k = i % 2 ? r * inner : r;
    if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    else s.moveTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  s.closePath();
  return s;
}

export function solid(shape: THREE.Shape, depth: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function badge(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  draw(c);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
}

export const textBadge = (text: string, color: string, size = 84, bg?: string) =>
  badge((c) => {
    if (bg) {
      c.fillStyle = bg;
      c.beginPath();
      c.arc(64, 64, 60, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = color;
    c.font = `900 ${size}px Arial, sans-serif`;
    c.fillText(text, 64, 70);
  });

/** Rectangular decal on the chest */
export const decal = (x: number, y: number, size: number, offset: number) =>
  torsoPatch(y - size / 2, y + size / 2, () => x - size / 2, () => x + size / 2, offset);

/** Point on the front of the torso */
export function onTorso(x: number, y: number, offset: number): [number, number, number] {
  const r = torsoRadius(y) + offset;
  return [x, y, 0.9 * Math.sqrt(Math.max(0, r * r - x * x))];
}

export function sleeves(rig: LionRig, mat: THREE.Material, long: boolean, cuff?: THREE.Material) {
  for (const arm of rig.arms) {
    arm.shoulder.add(mesh(new THREE.CapsuleGeometry(0.146, 0.22, 10, 26), mat, 0, -0.14, 0));
    if (long) {
      arm.elbow.add(mesh(new THREE.CapsuleGeometry(0.137, 0.1, 10, 26), mat, 0, -0.06, 0));
      if (cuff) arm.elbow.add(mesh(new THREE.CylinderGeometry(0.136, 0.14, 0.05, 26), cuff, 0, -0.17, 0));
    } else if (cuff) {
      arm.shoulder.add(mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.045, 26), cuff, 0, -0.25, 0));
    }
  }
}

export function trousers(rig: LionRig, mat: THREE.Material) {
  rig.torso.add(mesh(torsoShell(0.275, 0.66, 0.022), mat));
  for (const leg of rig.legs) leg.add(mesh(new THREE.CapsuleGeometry(0.19, 0.08, 8, 26), mat, 0, -0.1, 0));
}

export function belt(rig: LionRig, y: number, mat: THREE.Material, h = 0.075, offset = 0.045) {
  rig.torso.add(mesh(torsoShell(y - h / 2, y + h / 2, offset), mat));
}

/** Flared skirt with soft folds that swings a little */
export function skirt(rig: LionRig, top: number, bottom: number, flare: number, mat: THREE.Material, folds = 14, depth = 0.028) {
  const r0 = torsoRadius(top) + 0.03;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    pts.push(new THREE.Vector2(r0 + (flare - r0) * Math.pow(k, 0.75), top + (bottom - top) * k));
  }
  const geo = new THREE.LatheGeometry(pts, 112);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const k = (top - pos.getY(i)) / (top - bottom);
    const f = 1 + (Math.sin(Math.atan2(z, x) * folds) * depth * k) / flare;
    pos.setX(i, x * f);
    pos.setZ(i, z * f * 0.95);
  }
  geo.computeVertexNormals();
  const m = mesh(geo, mat);
  rig.torso.add(m);
  rig.updaters.push((t, motion) => {
    m.rotation.y = Math.sin(t * 2.4) * (0.03 + motion * 0.12);
  });
}

/** Cloth hanging from the shoulders down the back */
export function cape(rig: LionRig, mat: THREE.Material, length: number, trim?: THREE.Material) {
  const W = 26;
  const H = 18;
  const build = (v0: number, v1: number, lift: number, m: THREE.Material) => {
    const geo = new THREE.PlaneGeometry(1, 1, W, H);
    const uv = geo.attributes.uv.clone();
    const obj = mesh(geo, m);
    obj.frustumCulled = false;
    rig.torso.add(obj);
    const update = (t: number, motion: number) => {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i) * 2 - 1;
        const v = v0 + (1 - uv.getY(i)) * (v1 - v0);
        const a = u * (1.45 - v * 0.15);
        const y = 1.34 - v * length;
        const wave = Math.sin(t * 3.2 - v * 4.5 + u * 2.2) * v * (0.025 + motion * 0.09) + Math.sin(u * 9) * 0.022 * v;
        const r = Math.max(torsoRadius(Math.max(y, 0.5)), 0.25) + 0.07 + v * 0.16 + wave + lift;
        pos.setXYZ(i, Math.sin(a) * r * 1.08, y + wave * 0.25, -Math.cos(a) * r - v * motion * 0.16);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    };
    update(0, 0);
    rig.updaters.push(update);
  };
  build(0, 1, 0, mat);
  if (trim) build(0.91, 1.01, 0.012, trim);
}

// ---------- outfits ----------

function outfit(rig: LionRig, id: string) {
  newOutfit(rig, id);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number] = [0, 0, 0]) => {
    const o = mesh(g, m, ...p);
    rig.torso.add(o);
    return o;
  };
  const gold = metal('#f6c22d');
  const button = new THREE.SphereGeometry(0.024, 14, 10);

  switch (id) {
    case 'uniform_pm_boy': {
      const navy = cloth('#1d3272');
      trousers(rig, navy);
      add(torsoShell(0.42, 1.4, 0.034), navy);
      sleeves(rig, navy, true, cloth('#ffffff'));
      const v = (y: number) => Math.max(0.004, (y - 0.82) * 0.36);
      add(torsoPatch(0.82, 1.36, (y) => -v(y), v, 0.042), cloth('#ffffff'));
      const tie = (y: number) => (y > 1.27 ? 0.034 : 0.026 + (1.27 - y) * 0.06);
      add(torsoPatch(0.9, 1.33, (y) => -tie(y), tie, 0.054), cloth('#d3202f', { roughness: 0.4 }));
      for (const s of [1, -1]) {
        const lapel = (y: number) => s * (v(y) + 0.002);
        const edge = (y: number) => s * (v(y) + 0.085 * Math.sin(Math.PI * Math.min(1, (y - 0.82) / 0.6)) + 0.006);
        add(torsoPatch(0.82, 1.34, s > 0 ? lapel : edge, s > 0 ? edge : lapel, 0.05), cloth('#14244f'));
      }
      add(button, gold, onTorso(0, 0.74, 0.045));
      add(button, gold, onTorso(0, 0.6, 0.045));
      add(decal(0.2, 1.06, 0.12, 0.052), textBadge('PM', '#1d3272', 58, '#f6c22d'));
      break;
    }
    case 'royal_cape_boy': {
      const ermine = cloth('#fffaf0');
      cape(rig, cloth('#b3122a', { sheen: 1, sheenColor: new THREE.Color('#ff7a8a') }), 1.12, gold);
      const collar = add(new THREE.TorusGeometry(0.31, 0.085, 16, 48), ermine, [0, 1.31, 0]);
      collar.rotation.x = Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        add(new THREE.SphereGeometry(0.016, 8, 8), cloth('#2a1a12'), [Math.sin(a) * 0.385, 1.325 + (i % 2) * 0.03, Math.cos(a) * 0.385]);
      }
      add(new THREE.SphereGeometry(0.062, 24, 16), gold, [0, 1.25, 0.385]);
      add(new THREE.SphereGeometry(0.042, 20, 14), glossy('#e11d48'), [0, 1.25, 0.425]);
      break;
    }
    case 'superhero_suit_boy':
    case 'superhero_dress_girl': {
      const girl = id === 'superhero_dress_girl';
      const main = cloth(girl ? '#7c3aed' : '#2563eb', { roughness: 0.45 });
      const second = cloth(girl ? '#ec4899' : '#dc2626', { roughness: 0.45 });
      if (!girl) trousers(rig, main);
      add(torsoShell(girl ? 0.5 : 0.42, 1.4, 0.03), main);
      sleeves(rig, main, true, second);
      cape(rig, second, 1.02);
      if (girl) {
        skirt(rig, 0.82, 0.42, 0.66, second, 12);
        const star = add(solid(starShape(0.12), 0.02), gold, onTorso(0, 1.05, 0.045));
        star.rotation.x = -0.28;
      } else {
        const shield = (y: number) => (y > 1.1 ? 0.15 : Math.max(0.004, (y - 0.88) * 0.68));
        add(torsoPatch(0.87, 1.2, (y) => -shield(y) - 0.014, (y) => shield(y) + 0.014, 0.038), cloth('#fde047'));
        add(torsoPatch(0.885, 1.185, (y) => -shield(y), shield, 0.046), second);
        add(
          decal(0, 1.05, 0.22, 0.054),
          badge((c) => {
            c.fillStyle = '#fde047';
            c.beginPath();
            for (const [x, y] of [[76, 6], [30, 70], [60, 70], [48, 122], [98, 52], [66, 52]]) c.lineTo(x, y);
            c.fill();
          })
        );
        belt(rig, 0.64, cloth('#facc15'));
        add(new THREE.SphereGeometry(0.05, 20, 14), second, onTorso(0, 0.64, 0.055));
      }
      break;
    }
    case 'karate_gi_boy': {
      const white = cloth('#f8fafc');
      const black = cloth('#151518');
      trousers(rig, white);
      add(torsoShell(0.46, 1.4, (y) => 0.034 + Math.max(0, 0.7 - y) * 0.16), white);
      sleeves(rig, white, true);
      const chest = (y: number) => Math.max(0.004, (y - 0.98) * 0.36);
      add(torsoPatch(0.98, 1.36, (y) => -chest(y), chest, 0.038), cloth('#fff0cf'));
      const fold = cloth('#dfe6ee');
      add(torsoPatch(0.7, 1.36, (y) => (y - 0.98) * 0.4 - 0.03, (y) => (y - 0.98) * 0.4 + 0.03, 0.05), fold);
      add(torsoPatch(0.98, 1.36, (y) => -(y - 0.98) * 0.4 - 0.03, (y) => -(y - 0.98) * 0.4 + 0.03, 0.046), fold);
      belt(rig, 0.7, black, 0.085, 0.05);
      add(new RoundedBoxGeometry(0.09, 0.1, 0.07, 3, 0.02), black, onTorso(0, 0.7, 0.06));
      for (const s of [1, -1]) {
        const end = add(new RoundedBoxGeometry(0.06, 0.24, 0.02, 2, 0.008), black, onTorso(s * 0.055, 0.57, 0.1));
        end.rotation.z = s * 0.25;
      }
      break;
    }
    case 'space_suit_boy': {
      const suit = cloth('#eef2f7', { roughness: 0.5 });
      const orange = cloth('#f97316');
      trousers(rig, suit);
      add(torsoShell(0.4, 1.4, 0.05), suit);
      sleeves(rig, suit, true, orange);
      const ring = add(new THREE.TorusGeometry(0.31, 0.055, 16, 48), metal('#d8a928'), [0, 1.36, 0]);
      ring.rotation.x = Math.PI / 2;
      belt(rig, 0.6, orange, 0.06, 0.062);
      const panel = add(new RoundedBoxGeometry(0.32, 0.25, 0.08, 4, 0.03), glossy('#14203a'), [0, 0.95, 0.43]);
      panel.rotation.x = -0.22;
      for (const [i, color] of ['#22c55e', '#06b6d4', '#ef4444'].entries()) {
        const led = mesh(
          new THREE.SphereGeometry(0.024, 14, 10),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 }),
          (i - 1) * 0.085,
          0.06,
          0.04
        );
        panel.add(led);
      }
      panel.add(mesh(new RoundedBoxGeometry(0.22, 0.06, 0.02, 2, 0.008), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.8 }), 0, -0.045, 0.04));
      add(
        decal(-0.2, 1.17, 0.13, 0.06),
        badge((c) => {
          // Flag of Uzbekistan
          c.fillStyle = '#0099b5';
          c.fillRect(4, 26, 120, 24);
          c.fillStyle = '#ffffff';
          c.fillRect(4, 50, 120, 28);
          c.fillStyle = '#ce1126';
          c.fillRect(4, 50, 120, 4);
          c.fillRect(4, 74, 120, 4);
          c.fillStyle = '#1eb53a';
          c.fillRect(4, 78, 120, 24);
        })
      );
      break;
    }
    case 'cozy_hoodie_boy':
    case 'cozy_hoodie_girl': {
      const girl = id === 'cozy_hoodie_girl';
      const main = cloth(girl ? '#f9a8d4' : '#ea580c', { roughness: 0.9 });
      const deep = cloth(girl ? '#ec4899' : '#9a3412', { roughness: 0.9 });
      add(torsoShell(0.46, 1.4, 0.042), main);
      belt(rig, 0.48, deep, 0.08, 0.05);
      sleeves(rig, main, true, deep);
      const hood = add(new THREE.TorusGeometry(0.31, 0.1, 18, 48), main, [0, 1.31, -0.05]);
      hood.rotation.x = Math.PI / 2 - 0.16;
      const pocket = (y: number) => 0.26 - (y - 0.56) * 0.42;
      add(torsoPatch(0.56, 0.8, (y) => -pocket(y), pocket, 0.054), deep);
      for (const s of [1, -1]) {
        add(torsoPatch(0.98, 1.24, () => s * 0.085 - 0.009, () => s * 0.085 + 0.009, 0.056), cloth('#ffffff'));
        add(new THREE.SphereGeometry(0.018, 10, 8), cloth('#ffffff'), onTorso(s * 0.085, 0.975, 0.058));
      }
      add(decal(0, 0.92, 0.17, 0.052), textBadge(girl ? '♥' : 'LK', '#ffffff', girl ? 110 : 74));
      break;
    }
    case 'princess_dress_girl': {
      const pink = cloth('#f472b6', { sheen: 1, roughness: 0.45 });
      add(torsoShell(0.7, 1.3, 0.032), cloth('#db2777', { roughness: 0.45, sheen: 1 }));
      skirt(rig, 0.84, 0.16, 0.86, pink, 16, 0.045);
      skirt(rig, 0.85, 0.36, 0.74, cloth('#fdf2f8', { transparent: true, opacity: 0.55, depthWrite: false }), 20, 0.04);
      belt(rig, 0.84, gold, 0.05, 0.05);
      add(new THREE.OctahedronGeometry(0.055), glossy('#38bdf8', { roughness: 0.05 }), onTorso(0, 0.84, 0.07));
      for (const arm of rig.arms) arm.shoulder.add(mesh(new THREE.SphereGeometry(0.19, 28, 20), pink, 0, -0.07, 0));
      for (let i = 0; i < 18; i++) {
        const a = -1.25 + (i / 17) * 2.5;
        const y = 0.3 + (i % 3) * 0.13;
        const r = 0.86 - (y - 0.16) * 0.42;
        add(new THREE.OctahedronGeometry(0.018), glossy(['#fde047', '#ffffff', '#67e8f9'][i % 3]), [Math.sin(a) * r, y, Math.cos(a) * r * 0.97]);
      }
      break;
    }
    case 'school_apron_girl': {
      const navy = cloth('#1e2b4d');
      const white = cloth('#ffffff');
      add(torsoShell(0.6, 1.4, 0.03), navy);
      sleeves(rig, navy, false, white);
      skirt(rig, 0.82, 0.3, 0.68, navy, 18);
      add(torsoPatch(0.78, 1.16, () => -0.18, () => 0.18, 0.046), white);
      for (const s of [1, -1]) {
        add(torsoPatch(1.1, 1.37, () => s * 0.15 - 0.045, () => s * 0.15 + 0.045, 0.05), white);
        add(new THREE.TorusGeometry(0.1, 0.035, 10, 24), white, [s * 0.31, 1.33, 0]).rotation.y = Math.PI / 2;
      }
      belt(rig, 0.8, white, 0.06, 0.055);
      // Apron front follows the skirt
      const apron = new THREE.CylinderGeometry(0.5, 0.71, 0.42, 40, 6, true, -0.75, 1.5);
      apron.scale(1, 1, 0.97);
      add(apron, white, [0, 0.58, 0]);
      add(new THREE.TorusGeometry(0.71, 0.02, 8, 40, 1.5), white, [0, 0.37, 0]).rotation.set(Math.PI / 2, 0, Math.PI / 2 - 0.75);
      const bow = ribbonBow('#f43f5e', 0.6);
      bow.position.set(...onTorso(0, 1.24, 0.09));
      rig.torso.add(bow);
      break;
    }
    case 'ballerina_suit_girl': {
      add(torsoShell(0.5, 1.28, 0.028), cloth('#f472b6', { roughness: 0.4, sheen: 1 }));
      for (const [i, color] of ['#fbcfe8', '#fce7f3', '#f9a8d4'].entries()) {
        skirt(rig, 0.8 - i * 0.02, 0.62 - i * 0.07, 0.84 - i * 0.04, cloth(color, { transparent: true, opacity: 0.88 }), 22, 0.05);
      }
      belt(rig, 0.82, cloth('#db2777'), 0.05, 0.045);
      const bow = ribbonBow('#db2777', 0.6);
      bow.position.set(...onTorso(0, 0.82, 0.09));
      rig.torso.add(bow);
      break;
    }
    case 'spring_dress_girl': {
      const mint = cloth('#6ee7b7');
      add(torsoShell(0.6, 1.36, 0.03), mint);
      sleeves(rig, mint, false, cloth('#ffffff'));
      skirt(rig, 0.82, 0.28, 0.74, cloth('#86efac'), 12);
      belt(rig, 0.82, cloth('#fb7185'), 0.05, 0.045);
      const colors = ['#ffffff', '#fb7185', '#f9a8d4', '#fde047'];
      for (let i = 0; i < 11; i++) {
        const a = -1.2 + (i / 10) * 2.4;
        const low = i % 2;
        const r = low ? 0.735 : 0.665;
        const f = blossom(colors[i % 4], i % 4 === 3 ? '#fb7185' : '#facc15');
        f.scale.setScalar(0.55);
        f.position.set(Math.sin(a) * r, low ? 0.36 : 0.53, Math.cos(a) * r * 0.97);
        f.rotation.set(-0.3, a, 0, 'YXZ');
        rig.torso.add(f);
      }
      break;
    }
  }
}

export function ribbonBow(color: string, scale = 1) {
  const g = new THREE.Group();
  const mat = cloth(color, { roughness: 0.4, sheen: 1 });
  for (const s of [1, -1]) {
    const loop = new THREE.SphereGeometry(0.17, 28, 18);
    const p = loop.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // Taper towards the knot
      const k = 0.35 + 0.65 * THREE.MathUtils.smoothstep(p.getX(i) * s, -0.17, 0.08);
      p.setY(i, p.getY(i) * k * 0.95);
      p.setZ(i, p.getZ(i) * k * 0.5);
    }
    loop.computeVertexNormals();
    const m = mesh(loop, mat, s * 0.17, 0.02, 0);
    m.rotation.z = s * 0.22;
    g.add(m);
    const end = mesh(new RoundedBoxGeometry(0.07, 0.22, 0.025, 2, 0.01), mat, s * 0.075, -0.14, -0.01);
    end.rotation.z = s * 0.35;
    g.add(end);
  }
  g.add(mesh(new THREE.SphereGeometry(0.06, 20, 14), mat, 0, 0, 0.035));
  g.scale.setScalar(scale);
  return g;
}

// ---------- backpacks ----------

function backpack(rig: LionRig, id: string) {
  const gold = metal('#f6c22d');
  if (id === 'briefcase_leather_boy') {
    const leather = glossy('#7a3b12', { roughness: 0.4, clearcoat: 0.4 });
    const g = new THREE.Group();
    g.add(mesh(new RoundedBoxGeometry(0.5, 0.36, 0.13, 4, 0.03), leather, 0, -0.26, 0));
    g.add(mesh(new RoundedBoxGeometry(0.505, 0.16, 0.138, 3, 0.03), glossy('#5c2a0b', { roughness: 0.4, clearcoat: 0.4 }), 0, -0.16, 0));
    g.add(mesh(new RoundedBoxGeometry(0.07, 0.07, 0.02, 2, 0.008), gold, 0, -0.24, 0.075));
    g.add(mesh(new THREE.TorusGeometry(0.075, 0.018, 10, 24, Math.PI), leather, 0, -0.08, 0));
    // Held in the paw that does not wave; counter-rotated so it hangs sideways to the leg
    g.position.set(0, -0.06, 0.02);
    g.rotation.y = -1.1;
    g.scale.setScalar(0.85);
    rig.arms[1].paw.add(g);
    return;
  }

  const colors: Record<string, [string, string]> = {
    backpack_red: ['#ef4444', '#b91c1c'],
    backpack_pink_girl: ['#f9a8d4', '#ec4899'],
    backpack_unicorn_girl: ['#f5d0fe', '#c084fc'],
    backpack_rocket_boy: ['#3b82f6', '#1e40af'],
    backpack_neon: ['#111827', '#0f172a'],
    backpack_gold: ['#f6c22d', '#b7791f'],
    backpack_panda: ['#ffffff', '#1f2937'],
    backpack_dino_boy: ['#22c55e', '#15803d'],
    backpack_strawberry_girl: ['#f43f5e', '#be123c'],
  };
  const [a, b] = colors[id] ?? colors.backpack_red;
  const isGold = id === 'backpack_gold';
  const main = isGold ? gold : cloth(a);
  const second = isGold ? metal(b) : cloth(b);
  const g = new THREE.Group();
  g.position.set(0, 0.96, -0.56);
  rig.torso.add(g);
  g.add(mesh(new RoundedBoxGeometry(0.84, 0.78, 0.32, 5, 0.13), main));
  g.add(mesh(new RoundedBoxGeometry(0.6, 0.36, 0.14, 4, 0.06), second, 0, -0.14, -0.17));
  g.add(mesh(new THREE.TorusGeometry(0.09, 0.024, 10, 24, Math.PI), second, 0, 0.38, 0));
  for (const s of [1, -1]) {
    g.add(mesh(new RoundedBoxGeometry(0.12, 0.34, 0.22, 4, 0.05), second, s * 0.43, -0.16, 0));
    // Shoulder straps curve down the chest and under the arms
    const strap = (y: number) => s * (0.19 + 0.29 * Math.pow((1.36 - y) / 0.56, 2));
    rig.torso.add(mesh(torsoPatch(0.8, 1.36, (y) => strap(y) - 0.035, (y) => strap(y) + 0.035, 0.062), second));
  }

  newBackpack(g, id);
  if (id === 'backpack_unicorn_girl') {
    g.add(mesh(new THREE.ConeGeometry(0.06, 0.3, 20), gold, 0.2, 0.52, 0));
    for (const s of [0, 1]) g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 16), main, 0.05 + s * 0.3, 0.43, 0));
    for (const [i, c] of ['#f472b6', '#67e8f9', '#fde047'].entries()) g.add(mesh(new THREE.SphereGeometry(0.075, 18, 12), cloth(c), -0.12 - i * 0.09, 0.38 - i * 0.05, 0));
  } else if (id === 'backpack_rocket_boy') {
    for (const s of [1, -1]) {
      const r = new THREE.Group();
      r.position.set(s * 0.52, 0.05, 0);
      r.add(mesh(new THREE.CapsuleGeometry(0.12, 0.42, 8, 24), glossy('#e2e8f0')));
      r.add(mesh(new THREE.ConeGeometry(0.122, 0.22, 24), glossy('#ef4444'), 0, 0.36, 0));
      r.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.1, 24), metal('#475569'), 0, -0.34, 0));
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 18), new THREE.MeshBasicMaterial({ color: '#ff9d1e', transparent: true, opacity: 0.9 }));
      flame.rotation.x = Math.PI;
      flame.position.y = -0.52;
      r.add(flame);
      rig.updaters.push((t, motion) => {
        flame.scale.y = 0.75 + Math.sin(t * 31 + s) * 0.14 + motion * 0.8;
      });
      g.add(r);
    }
  } else if (id === 'backpack_neon') {
    for (const [i, c] of ['#10b981', '#06b6d4', '#a3e635'].entries()) {
      const mat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4 });
      g.add(mesh(new RoundedBoxGeometry(0.86, 0.03, 0.335, 2, 0.012), mat, 0, 0.26 - i * 0.12, 0));
    }
  } else if (id === 'backpack_gold' || id === 'backpack_pink_girl') {
    const starMat = isGold ? glossy('#fff6c8') : gold;
    const star = mesh(solid(starShape(0.13), 0.03), starMat, 0, -0.13, -0.26);
    g.add(star);
    for (const s of [1, -1]) {
      const side = mesh(solid(starShape(0.09), 0.02), starMat, s * 0.5, -0.12, 0.02);
      side.rotation.y = s * 1.1;
      g.add(side);
    }
  }
}

// ---------- hats ----------

function hat(skull: THREE.Group, id: string) {
  const g = new THREE.Group();
  skull.add(g);
  newHat(g, id);
  const gold = metal('#f9c82e');
  const jewel = (color: string, r: number, x: number, y: number, z: number) =>
    g.add(mesh(new THREE.SphereGeometry(r, 18, 12), glossy(color, { roughness: 0.05 }), x, y, z));

  switch (id) {
    // Seasonal clothes, not sold in the market
    case 'winter_beanie': {
      const wool = cloth('#dc2626', { roughness: 0.95 });
      const fluff = cloth('#ffffff', { roughness: 1, sheen: 1 });
      g.position.set(0, 0.37, 0);
      g.rotation.x = -0.1;
      const dome = new THREE.SphereGeometry(0.54, 120, 24, 0, Math.PI * 2, 0, Math.PI / 2);
      const p = dome.attributes.position;
      for (let i = 0; i < p.count; i++) {
        // Knitted ribs, fading out towards the pompom
        const flat = Math.hypot(p.getX(i), p.getZ(i));
        const k = 1 + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 24) * 0.018 * (flat / 0.54);
        p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.86, p.getZ(i) * k);
      }
      dome.computeVertexNormals();
      g.add(mesh(dome, wool));
      const cuff = mesh(new THREE.TorusGeometry(0.535, 0.085, 16, 64), fluff, 0, 0.02, 0);
      cuff.rotation.x = Math.PI / 2;
      cuff.scale.z = 1.2;
      g.add(cuff);
      const bobble = new THREE.IcosahedronGeometry(0.135, 5);
      const b = bobble.attributes.position;
      for (let i = 0; i < b.count; i++) {
        const [x, y, z] = [b.getX(i), b.getY(i), b.getZ(i)];
        const k = 1 + Math.sin(x * 70) * Math.sin(y * 70) * Math.sin(z * 70) * 0.09;
        b.setXYZ(i, x * k, y * k, z * k);
      }
      bobble.computeVertexNormals();
      g.add(mesh(bobble, fluff, 0, 0.53, 0));
      break;
    }
    case 'crown_gold': {
      g.position.set(0, 0.5, 0.03);
      g.rotation.x = -0.06;
      const N = 80;
      const geo = new THREE.CylinderGeometry(0.4, 0.36, 1, N, 10, true);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getX(i), p.getZ(i));
        const peak = 0.17 + 0.2 * Math.pow(Math.abs(Math.cos(a * 4)), 1.6);
        p.setY(i, (p.getY(i) + 0.5) * peak);
      }
      geo.computeVertexNormals();
      g.add(mesh(geo, gold));
      for (const [y, r] of [[0.01, 0.365], [0.1, 0.372]]) {
        const ring = mesh(new THREE.TorusGeometry(r, 0.02, 10, 56), gold, 0, y, 0);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
      }
      const velvet = mesh(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), cloth('#b3122a', { sheen: 1 }), 0, 0.02, 0);
      velvet.scale.y = 0.62;
      g.add(velvet);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const c = ['#ef4444', '#3b82f6', '#10b981', '#ec4899'][i % 4];
        jewel('#fff3c4', 0.034, Math.sin(a) * 0.4, 0.385, Math.cos(a) * 0.4);
        jewel(c, 0.032, Math.sin(a) * 0.378, 0.055, Math.cos(a) * 0.378);
      }
      break;
    }
    case 'tiara_princess_girl': {
      g.position.set(0, 0.42, 0.06);
      g.rotation.x = 0.1;
      const silver = metal('#e8ecf5');
      const geo = new THREE.CylinderGeometry(0.46, 0.45, 1, 72, 8, true, -1.35, 2.7);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getX(i), p.getZ(i));
        p.setY(i, (p.getY(i) + 0.5) * (0.05 + 0.22 * Math.pow(Math.max(0, Math.cos(a * 1.1)), 2) * (0.6 + 0.4 * Math.abs(Math.cos(a * 5)))));
      }
      geo.computeVertexNormals();
      g.add(mesh(geo, silver));
      jewel('#ec4899', 0.05, 0, 0.13, 0.47);
      jewel('#ffffff', 0.032, 0, 0.29, 0.46);
      for (const s of [1, -1]) {
        jewel('#67e8f9', 0.034, Math.sin(s * 0.6) * 0.465, 0.09, Math.cos(0.6) * 0.465);
        jewel('#f9a8d4', 0.026, Math.sin(s * 1.0) * 0.46, 0.05, Math.cos(1.0) * 0.46);
      }
      break;
    }
    case 'flower_crown_girl': {
      g.position.set(0, 0.4, 0);
      g.rotation.x = 0.12;
      const vine = mesh(new THREE.TorusGeometry(0.49, 0.028, 10, 56), cloth('#3f9d55'));
      vine.rotation.x = Math.PI / 2;
      g.add(vine);
      const colors = ['#fb7185', '#c084fc', '#fff1f5', '#f9a8d4', '#fdba74'];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const f = blossom(colors[i % 5], '#fde047');
        f.position.set(Math.sin(a) * 0.53, 0.02 + (i % 2) * 0.035, Math.cos(a) * 0.53);
        f.rotation.set(-0.4, a, 0, 'YXZ');
        f.scale.setScalar(i % 2 ? 1 : 1.25);
        g.add(f);
        const leaf = mesh(new THREE.SphereGeometry(0.06, 12, 8), cloth('#4ade80'), Math.sin(a + 0.2) * 0.52, -0.03, Math.cos(a + 0.2) * 0.52);
        leaf.scale.set(0.5, 1, 0.35);
        leaf.rotation.y = a;
        g.add(leaf);
      }
      break;
    }
    case 'pink_bow_girl': {
      const bow = ribbonBow('#f472b6', 1.35);
      bow.position.set(0, 0.62, 0.2);
      bow.rotation.x = -0.3;
      g.add(bow);
      break;
    }
    case 'grad_cap': {
      const black = cloth('#1b1b22');
      g.position.set(0, 0.48, -0.02);
      g.rotation.x = -0.1;
      g.add(mesh(new THREE.CylinderGeometry(0.37, 0.43, 0.22, 48), black, 0, 0.06, 0));
      const board = mesh(new RoundedBoxGeometry(0.96, 0.045, 0.96, 2, 0.015), black, 0, 0.2, 0);
      board.rotation.y = Math.PI / 4;
      g.add(board);
      g.add(mesh(new THREE.SphereGeometry(0.035, 14, 10), gold, 0, 0.235, 0));
      const cord = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.235, 0), new THREE.Vector3(0.3, 0.25, 0.22), new THREE.Vector3(0.42, 0.2, 0.25));
      g.add(mesh(new THREE.TubeGeometry(cord, 16, 0.012, 8), gold));
      g.add(mesh(new THREE.CapsuleGeometry(0.012, 0.16, 4, 8), gold, 0.42, 0.11, 0.25));
      g.add(mesh(new THREE.ConeGeometry(0.04, 0.14, 14), gold, 0.42, -0.02, 0.25));
      break;
    }
    case 'sherlock_hat_boy': {
      const tweed = cloth('#8a5a2b', { roughness: 0.95 });
      const trim = cloth('#5b3413', { roughness: 0.95 });
      g.position.set(0, 0.38, 0);
      const dome = mesh(new THREE.SphereGeometry(0.52, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), tweed);
      dome.scale.set(1, 0.78, 1);
      g.add(dome);
      const band = mesh(new THREE.TorusGeometry(0.515, 0.035, 10, 56), trim);
      band.rotation.x = Math.PI / 2;
      g.add(band);
      for (const s of [1, -1]) {
        const brim = mesh(new THREE.SphereGeometry(0.36, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), trim, 0, -0.03, s * 0.42);
        brim.scale.set(1.05, 0.16, 0.85);
        brim.rotation.x = s * 0.14;
        g.add(brim);
        const flap = mesh(new THREE.SphereGeometry(0.24, 24, 16), tweed, s * 0.3, 0.26, 0);
        flap.scale.set(0.35, 1, 0.9);
        flap.rotation.z = s * 0.62;
        g.add(flap);
      }
      const bow = ribbonBow('#5b3413', 0.5);
      bow.position.set(0, 0.43, 0.06);
      g.add(bow);
      break;
    }
    case 'cap_cool': {
      const blue = cloth('#0ea5e9');
      g.position.set(0, 0.36, 0);
      g.rotation.x = -0.08;
      const dome = mesh(new THREE.SphereGeometry(0.53, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), blue);
      dome.scale.set(1, 0.74, 1);
      g.add(dome);
      const visor = mesh(new THREE.SphereGeometry(0.42, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), cloth('#0369a1'), 0, 0.0, 0.45);
      visor.scale.set(1, 0.13, 0.85);
      visor.rotation.x = 0.1;
      g.add(visor);
      g.add(mesh(new THREE.SphereGeometry(0.035, 14, 10), cloth('#fde047'), 0, 0.395, 0));
      const logo = mesh(solid(starShape(0.1), 0.02), cloth('#fde047'), 0, 0.2, 0.47);
      logo.rotation.x = -0.5;
      g.add(logo);
      break;
    }
  }
}

// ---------- accessories ----------

function accessory(rig: LionRig, skull: THREE.Group, id: string) {
  newAccessory(rig, skull, id);
  switch (id) {
    case 'winter_scarf': {
      const red = cloth('#dc2626', { roughness: 0.95 });
      const white = cloth('#ffffff', { roughness: 0.95 });
      const wrap = mesh(new THREE.TorusGeometry(0.33, 0.095, 18, 56), red, 0, 1.29, 0.01);
      wrap.rotation.x = Math.PI / 2 + 0.1;
      rig.torso.add(wrap);
      rig.torso.add(mesh(new THREE.SphereGeometry(0.105, 24, 16), red, ...onTorso(0.15, 1.2, 0.09)));
      const strip = (y0: number, y1: number, lift: number, mat: THREE.Material) =>
        rig.torso.add(mesh(torsoPatch(y0, y1, () => 0.075, () => 0.235, lift), mat));
      strip(0.74, 1.2, 0.05, red);
      strip(0.82, 0.86, 0.056, white);
      strip(0.92, 0.96, 0.056, white);
      for (let i = 0; i < 5; i++) {
        rig.torso.add(mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 8), white, ...onTorso(0.09 + i * 0.033, 0.71, 0.05)));
      }
      break;
    }
    case 'glasses_genius':
      skull.add(buildGlasses('#d9a514'));
      // The study action must not add a second pair
      rig.studyGlasses.clear();
      break;
    case 'headphones_gamer': {
      const purple = glossy('#7c3aed');
      const neon = new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#22d3ee', emissiveIntensity: 1.3 });
      skull.add(mesh(new THREE.TorusGeometry(0.7, 0.045, 14, 56, Math.PI), purple, 0, 0.02, 0.1));
      skull.add(mesh(new THREE.TorusGeometry(0.75, 0.014, 8, 56, Math.PI), neon, 0, 0.02, 0.1));
      for (const s of [1, -1]) {
        const cup = new THREE.Group();
        cup.position.set(s * 0.68, -0.02, 0.1);
        cup.rotation.z = Math.PI / 2;
        cup.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 32), glossy('#1e1b4b')));
        const ring = mesh(new THREE.TorusGeometry(0.15, 0.02, 10, 32), neon, 0, -s * 0.065, 0);
        ring.rotation.x = Math.PI / 2;
        cup.add(ring);
        skull.add(cup);
      }
      break;
    }
    case 'pearl_necklace_girl': {
      const pearl = glossy('#fffaf5', { sheen: 1, sheenColor: new THREE.Color('#ffd6e8') });
      const geo = new THREE.SphereGeometry(0.036, 18, 12);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const y = 1.22 - 0.1 * Math.cos(a);
        const r = torsoRadius(y) + 0.062;
        rig.torso.add(mesh(geo, pearl, Math.sin(a) * r, y, Math.cos(a) * r * 0.9));
      }
      rig.torso.add(mesh(new THREE.OctahedronGeometry(0.055), glossy('#ec4899', { roughness: 0.05 }), ...onTorso(0, 1.04, 0.07)));
      break;
    }
    case 'gold_medal': {
      const blue = cloth('#1d4ed8');
      for (const s of [1, -1]) {
        const mid = (y: number) => s * (y - 0.94) * 0.5;
        rig.torso.add(mesh(torsoPatch(0.95, 1.36, (y) => mid(y) - 0.032, (y) => mid(y) + 0.032, 0.068), blue));
      }
      const medal = new THREE.Group();
      medal.position.set(...onTorso(0, 0.86, 0.1));
      medal.rotation.x = -0.08;
      const disc = mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.035, 40), metal('#f9c82e'));
      disc.rotation.x = Math.PI / 2;
      medal.add(disc);
      medal.add(mesh(new THREE.TorusGeometry(0.118, 0.014, 10, 40), metal('#d99a13'), 0, 0, 0.018));
      const one = mesh(new THREE.PlaneGeometry(0.17, 0.17), textBadge('1', '#8a4b08', 108), 0, 0, 0.021);
      medal.add(one);
      rig.torso.add(medal);
      rig.updaters.push((t, motion) => {
        medal.rotation.z = Math.sin(t * 5) * motion * 0.25;
      });
      break;
    }
    case 'magic_wand': {
      const g = new THREE.Group();
      g.position.set(0, -0.05, 0.13);
      g.add(mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.62, 14), glossy('#7c3aed'), 0, 0.24, 0));
      const star = mesh(
        solid(starShape(0.13), 0.035),
        new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.7, roughness: 0.3 }),
        0,
        0.62,
        0
      );
      g.add(star);
      const paw = rig.arms[0].paw;
      paw.add(g);
      // Keep the star pointing up and outwards whatever the arm does
      const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, 0, -0.4));
      const body = new THREE.Quaternion();
      rig.updaters.push((t) => {
        star.rotation.y = Math.sin(t * 1.6) * 0.6;
        rig.torso.getWorldQuaternion(body);
        paw.getWorldQuaternion(g.quaternion).invert().multiply(body).multiply(tilt);
      });
      break;
    }
  }
}
