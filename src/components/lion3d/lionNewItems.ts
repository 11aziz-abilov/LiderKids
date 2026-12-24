import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  belt,
  badge,
  cape,
  decal,
  onTorso,
  ribbonBow,
  skirt,
  sleeves,
  solid,
  starShape,
  textBadge,
  trousers,
} from './lionItems';
import { blossom, buildGlasses, cloth, glossy, mesh, metal, torsoPatch, torsoRadius, torsoShell, type LionRig } from './lionModel';

/** Second market collection. Every function ignores ids it does not know. */

// ---------- helpers ----------

/** Repeating woven pattern drawn on a 128 px tile */
function woven(draw: (c: CanvasRenderingContext2D) => void, u: number, v: number, extra: THREE.MeshPhysicalMaterialParameters = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(u, v);
  map.anisotropy = 4;
  return cloth('#ffffff', { map, ...extra });
}

const stripes = (colors: string[], u: number, v: number, horizontal = false) =>
  woven(
    (c) =>
      colors.forEach((color, i) => {
        const w = 128 / colors.length;
        c.fillStyle = color;
        if (horizontal) c.fillRect(0, i * w, 128, w + 1);
        else c.fillRect(i * w, 0, w + 1, 128);
      }),
    u,
    v
  );

/** Jacket shell that stays open at the front; gap is the opening angle */
function openShell(y0: number, y1: number, offset: number, gap: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const y = y0 + ((y1 - y0) * i) / 24;
    pts.push(new THREE.Vector2(torsoRadius(y) + offset, y));
  }
  const geo = new THREE.LatheGeometry(pts, 48, gap / 2, Math.PI * 2 - gap);
  geo.scale(1, 1, 0.9);
  return geo;
}

/** Strips along both edges of an openShell */
function edging(rig: LionRig, y0: number, y1: number, offset: number, gap: number, width: number, mat: THREE.Material) {
  for (const s of [1, -1]) {
    const x = (y: number) => s * Math.sin(gap / 2) * (torsoRadius(y) + offset);
    rig.torso.add(mesh(torsoPatch(y0, y1, (y) => x(y) - width / 2, (y) => x(y) + width / 2, offset + 0.008), mat));
  }
}

function drawSnowflake(c: CanvasRenderingContext2D, color: string) {
  c.translate(64, 64);
  c.strokeStyle = color;
  c.lineWidth = 8;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const at = (r: number, d: number): [number, number] => [Math.cos(a + d) * r, Math.sin(a + d) * r];
    c.moveTo(0, 0);
    c.lineTo(...at(54, 0));
    for (const s of [1, -1]) {
      c.moveTo(...at(28, 0));
      c.lineTo(...at(46, s * 0.4));
    }
  }
  c.stroke();
}

// ---------- outfits ----------

export function newOutfit(rig: LionRig, id: string) {
  const add = (g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number] = [0, 0, 0]) => {
    const o = mesh(g, m, ...p);
    rig.torso.add(o);
    return o;
  };
  const gold = metal('#f6c22d');

  switch (id) {
    case 'football_kit_boy': {
      const blue = cloth('#1d6fe0', { roughness: 0.6 });
      const white = cloth('#ffffff');
      trousers(rig, white);
      add(torsoShell(0.52, 1.4, 0.036), blue);
      sleeves(rig, blue, false, white);
      const collar = add(new THREE.TorusGeometry(0.3, 0.035, 12, 48), white, [0, 1.36, 0]);
      collar.rotation.x = Math.PI / 2;
      belt(rig, 0.55, white, 0.04, 0.044);
      add(decal(0, 0.98, 0.34, 0.046), textBadge('10', '#ffffff', 92));
      break;
    }
    case 'chapan_boy': {
      const pattern = () => stripes(['#7c1d4f', '#f2b632', '#14746f', '#f8f1dc', '#1e3a8a', '#d9342b'], 6, 1);
      const coat = pattern();
      const trim = cloth('#f6c22d', { roughness: 0.5 });
      add(torsoShell(0.5, 1.4, 0.022), cloth('#fffdf6'));
      add(openShell(0.46, 1.4, 0.05, 0.62), coat);
      edging(rig, 0.6, 1.34, 0.05, 0.62, 0.05, trim);
      skirt(rig, 0.7, 0.2, 0.6, coat, 8, 0.012);
      sleeves(rig, pattern(), true, trim);
      const sash = cloth('#d9342b', { roughness: 0.6 });
      belt(rig, 0.7, sash, 0.12, 0.066);
      add(new THREE.SphereGeometry(0.06, 18, 12), sash, onTorso(0.12, 0.7, 0.09));
      for (const s of [0, 1]) {
        const end = add(new RoundedBoxGeometry(0.09, 0.26, 0.02, 2, 0.008), sash, onTorso(0.08 + s * 0.09, 0.54, 0.16));
        end.rotation.set(-0.2, 0.2, s ? 0.2 : -0.12);
      }
      break;
    }
    case 'pirate_suit_boy': {
      const vest = cloth('#7f1d1d');
      const white = cloth('#fffaf0');
      trousers(rig, cloth('#27272a'));
      add(torsoShell(0.46, 1.4, 0.03), stripes(['#ffffff', '#1e3a5f'], 1, 5, true));
      add(openShell(0.5, 1.4, 0.05, 1.3), vest);
      edging(rig, 0.6, 1.32, 0.05, 1.3, 0.035, gold);
      sleeves(rig, white, true, white);
      belt(rig, 0.62, cloth('#3f2410'), 0.1, 0.062);
      const buckle = add(new THREE.TorusGeometry(0.06, 0.018, 8, 4), gold, onTorso(0, 0.62, 0.075));
      buckle.rotation.z = Math.PI / 4;
      break;
    }
    case 'knight_armor_boy': {
      const steel = metal('#c3ccd8');
      const darkSteel = metal('#7b8798');
      trousers(rig, darkSteel);
      add(torsoShell(0.46, 1.4, 0.04), steel);
      sleeves(rig, darkSteel, true, gold);
      for (const arm of rig.arms) {
        const plate = mesh(new THREE.SphereGeometry(0.2, 28, 16, 0, Math.PI * 2, 0, Math.PI / 1.8), steel, 0, -0.06, 0);
        plate.rotation.z = arm.side * 0.4;
        arm.shoulder.add(plate);
      }
      const red = cloth('#b91c1c');
      add(torsoPatch(0.42, 1.24, () => -0.205, () => 0.205, 0.05), gold);
      add(torsoPatch(0.42, 1.225, () => -0.185, () => 0.185, 0.056), red);
      const star = add(solid(starShape(0.12), 0.02), gold, onTorso(0, 1, 0.065));
      star.rotation.x = -0.2;
      belt(rig, 0.66, cloth('#4a2a12'), 0.07, 0.066);
      add(new RoundedBoxGeometry(0.1, 0.09, 0.03, 2, 0.01), gold, onTorso(0, 0.66, 0.08));
      break;
    }
    case 'scientist_coat': {
      const white = cloth('#ffffff');
      trousers(rig, cloth('#334155'));
      add(torsoShell(0.46, 1.4, 0.024), cloth('#7dd3fc'));
      add(openShell(0.6, 1.4, 0.045, 0.75), white);
      add(openShell(0.3, 0.62, 0.08, 0.75), white);
      sleeves(rig, white, true);
      add(torsoPatch(0.72, 0.86, () => 0.17, () => 0.32, 0.054), cloth('#e2e8f0'));
      add(new THREE.CapsuleGeometry(0.012, 0.09, 4, 8), glossy('#2563eb'), onTorso(0.22, 0.87, 0.062));
      // Stethoscope
      const rubber = glossy('#1f2937');
      const tube = (points: [number, number][]) =>
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(...onTorso(x, y, 0.075)))), 40, 0.014, 8), rubber);
      tube([[-0.2, 1.33], [-0.18, 1.16], [0, 1.0], [0.18, 1.16], [0.2, 1.33]]);
      tube([[0, 1.0], [0.01, 0.9], [-0.02, 0.83]]);
      const chest = add(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 28), metal('#cbd5e1'), onTorso(-0.02, 0.8, 0.08));
      chest.rotation.x = Math.PI / 2;
      break;
    }
    case 'winter_puffer': {
      const main = cloth('#0e7490', { roughness: 0.4 });
      const fluff = cloth('#fff7ed', { roughness: 1, sheen: 1 });
      trousers(rig, cloth('#1e293b'));
      add(torsoShell(0.48, 1.4, (y) => 0.045 + 0.045 * Math.abs(Math.sin((y - 0.48) * 17))), main);
      sleeves(rig, main, true, fluff);
      const collar = add(new THREE.TorusGeometry(0.32, 0.1, 16, 48), fluff, [0, 1.32, 0]);
      collar.rotation.x = Math.PI / 2;
      add(torsoPatch(0.5, 1.26, () => -0.018, () => 0.018, 0.095), gold);
      add(decal(0.19, 1.02, 0.15, 0.098), badge((c) => drawSnowflake(c, '#ffffff')));
      break;
    }
    case 'atlas_dress_girl': {
      // Khan-atlas: feathered bands of colour running down the silk
      const silk = (u: number, v: number) =>
        woven(
          (c) => {
            c.fillStyle = '#c0185c';
            c.fillRect(0, 0, 128, 128);
            const band = (x: number, w: number, y: number, h: number, color: string) => {
              c.fillStyle = color;
              c.beginPath();
              c.moveTo(x, y);
              for (let i = 0; i <= 8; i++) c.lineTo(x + w * Math.sin((Math.PI * i) / 8) + (i % 2 ? 3 : 0), y + (h * i) / 8);
              for (let i = 8; i >= 0; i--) c.lineTo(x - w * Math.sin((Math.PI * i) / 8) - (i % 2 ? 3 : 0), y + (h * i) / 8);
              c.fill();
            };
            for (const [x, y] of [[32, 4], [96, -60], [96, 68]]) {
              band(x, 28, y, 120, '#fde047');
              band(x, 20, y + 12, 96, '#0f766e');
              band(x, 12, y + 26, 68, '#ffffff');
              band(x, 6, y + 38, 44, '#1e3a8a');
            }
          },
          u,
          v,
          { roughness: 0.35, sheen: 1 }
        );
      add(torsoShell(0.62, 1.4, 0.032), silk(5, 1));
      sleeves(rig, silk(3, 1), true, cloth('#fde047'));
      skirt(rig, 0.88, 0.2, 0.74, silk(7, 1), 12, 0.02);
      const collar = add(new THREE.TorusGeometry(0.3, 0.03, 12, 48), gold, [0, 1.36, 0]);
      collar.rotation.x = Math.PI / 2;
      break;
    }
    case 'mermaid_dress_girl': {
      const scales = woven(
        (c) => {
          c.fillStyle = '#0d9488';
          c.fillRect(0, 0, 128, 128);
          for (let row = 4; row >= -1; row--) {
            for (let i = -1; i < 4; i++) {
              c.beginPath();
              c.arc(i * 42.67 + (row % 2 ? 21.3 : 0), row * 32, 24, 0, Math.PI * 2);
              c.fillStyle = (i + row) % 2 ? '#2dd4bf' : '#5eead4';
              c.fill();
              c.lineWidth = 3;
              c.strokeStyle = '#0f766e';
              c.stroke();
            }
          }
        },
        9,
        3,
        { roughness: 0.25, clearcoat: 0.6 }
      );
      add(torsoShell(0.64, 1.24, 0.032), cloth('#a855f7', { roughness: 0.4, sheen: 1 }));
      skirt(rig, 0.86, 0.26, 0.6, scales, 10, 0.012);
      skirt(rig, 0.4, 0.1, 0.84, cloth('#99f6e4', { transparent: true, opacity: 0.8, roughness: 0.3 }), 12, 0.07);
      const pearl = glossy('#fff7fb');
      const bead = new THREE.SphereGeometry(0.027, 12, 8);
      const r = torsoRadius(0.85) + 0.055;
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        add(bead, pearl, [Math.sin(a) * r, 0.86, Math.cos(a) * r * 0.9]);
      }
      const star = add(solid(starShape(0.11, 5, 0.55), 0.03), cloth('#fb923c'), onTorso(0, 1.08, 0.05));
      star.rotation.x = -0.25;
      break;
    }
    case 'snow_queen_girl': {
      const ice = cloth('#7dd3fc', { roughness: 0.3, sheen: 1 });
      const fluff = cloth('#ffffff', { roughness: 1, sheen: 1 });
      cape(rig, cloth('#e0f2fe', { sheen: 1 }), 1.08, fluff);
      add(torsoShell(0.66, 1.4, 0.032), ice);
      sleeves(rig, ice, true, fluff);
      skirt(rig, 0.84, 0.16, 0.82, cloth('#38bdf8', { roughness: 0.35, sheen: 1 }), 14, 0.035);
      skirt(rig, 0.85, 0.34, 0.74, cloth('#ffffff', { transparent: true, opacity: 0.5, depthWrite: false }), 18, 0.04);
      const collar = add(new THREE.TorusGeometry(0.31, 0.08, 16, 48), fluff, [0, 1.32, 0]);
      collar.rotation.x = Math.PI / 2;
      add(decal(0, 1.02, 0.24, 0.046), badge((c) => drawSnowflake(c, '#ffffff')));
      belt(rig, 0.84, metal('#e8ecf5'), 0.045, 0.05);
      break;
    }
    case 'fairy_dress_girl': {
      const leaf = cloth('#65a30d', { sheen: 1 });
      add(torsoShell(0.64, 1.28, 0.032), leaf);
      skirt(rig, 0.84, 0.34, 0.78, cloth('#bef264', { sheen: 1 }), 9, 0.1);
      skirt(rig, 0.85, 0.52, 0.68, leaf, 9, 0.12);
      for (let i = 0; i < 9; i++) {
        const a = -1.2 + (i / 8) * 2.4;
        const r = torsoRadius(0.84) + 0.06;
        const f = blossom(['#f9a8d4', '#ffffff', '#c4b5fd'][i % 3], '#fde047');
        f.scale.setScalar(0.5);
        f.position.set(Math.sin(a) * r, 0.85, Math.cos(a) * r * 0.9);
        f.rotation.y = a;
        rig.torso.add(f);
      }
      const film = new THREE.MeshPhysicalMaterial({
        color: '#f0abfc',
        transparent: true,
        opacity: 0.62,
        roughness: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const petal = (len: number, w: number) => {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.bezierCurveTo(len * 0.3, w, len * 0.95, w * 1.1, len, w * 0.3);
        s.bezierCurveTo(len, -w * 0.4, len * 0.4, -w * 0.5, 0, 0);
        return new THREE.ShapeGeometry(s, 20);
      };
      for (const s of [1, -1]) {
        const wing = new THREE.Group();
        wing.position.set(s * 0.08, 1.08, -0.44);
        const inner = new THREE.Group();
        inner.scale.x = s;
        for (const [len, w, turn] of [[1.0, 0.36, 0.45], [0.75, 0.28, -0.45]]) {
          const part = mesh(petal(len, w), film);
          part.castShadow = false;
          part.rotation.z = turn;
          inner.add(part);
        }
        wing.add(inner);
        rig.torso.add(wing);
        rig.updaters.push((t) => {
          wing.rotation.y = s * (0.3 + Math.sin(t * 5) * 0.2);
        });
      }
      break;
    }
  }
}

// ---------- backpacks ----------

/** Extra parts on top of the common backpack body `g` */
export function newBackpack(g: THREE.Group, id: string) {
  if (id === 'backpack_panda') {
    const black = cloth('#1f2937');
    for (const s of [1, -1]) {
      g.add(mesh(new THREE.SphereGeometry(0.13, 24, 16), black, s * 0.33, 0.42, 0));
      const patch = mesh(new THREE.SphereGeometry(0.085, 20, 14), black, s * 0.17, 0.2, -0.15);
      patch.scale.set(1, 1.2, 0.35);
      g.add(patch);
      g.add(mesh(new THREE.SphereGeometry(0.03, 14, 10), glossy('#ffffff'), s * 0.16, 0.22, -0.185));
    }
    g.add(mesh(new THREE.SphereGeometry(0.04, 16, 10), black, 0, 0.09, -0.17));
  } else if (id === 'backpack_dino_boy') {
    const yellow = cloth('#facc15');
    const spike = (x: number, y: number, z: number, rx: number, rz: number) => {
      const m = mesh(new THREE.ConeGeometry(0.09, 0.22, 4), yellow, x, y, z);
      m.rotation.set(rx, 0, rz);
      g.add(m);
    };
    for (const x of [-0.3, 0, 0.3]) spike(x, 0.46, 0, 0, -x * 1.3);
    for (const y of [0.24, 0.02, -0.2]) for (const s of [1, -1]) spike(s * 0.47, y, 0, 0, -s * 1.5);
    for (const y of [0.24, 0.02]) spike(0, y, -0.22, -1.5, 0);
  } else if (id === 'backpack_strawberry_girl') {
    const leaf = cloth('#22c55e');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const l = mesh(new THREE.SphereGeometry(0.15, 16, 10), leaf, Math.sin(a) * 0.17, 0.4, Math.cos(a) * 0.1);
      l.scale.set(0.5, 0.2, 1);
      l.rotation.y = a;
      g.add(l);
    }
    const seedGeo = new THREE.SphereGeometry(0.022, 10, 8);
    seedGeo.scale(1, 1.5, 1);
    const seedMat = cloth('#fef08a');
    for (const y of [0.24, 0.12]) {
      for (let i = 0; i < 5; i++) g.add(mesh(seedGeo, seedMat, -0.28 + i * 0.14, y, -0.16));
      for (const s of [1, -1]) g.add(mesh(seedGeo, seedMat, s * 0.42, y, 0));
    }
  }
}

// ---------- hats ----------

export function newHat(g: THREE.Group, id: string) {
  const gold = metal('#f9c82e');
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    const m = mesh(geo, mat, x, y, z);
    g.add(m);
    return m;
  };

  switch (id) {
    case 'doppi': {
      const embroidery = woven(
        (c) => {
          c.fillStyle = '#14141b';
          c.fillRect(0, 0, 128, 128);
          c.strokeStyle = '#ffffff';
          c.lineWidth = 4;
          c.strokeRect(-4, 6, 136, 116);
          // The white "pepper" of the Chust doppi
          for (const [x, s] of [[34, 1], [94, -1]]) {
            c.save();
            c.translate(x, 64);
            c.scale(s, 1);
            c.fillStyle = '#ffffff';
            c.beginPath();
            c.moveTo(14, -38);
            c.bezierCurveTo(-34, -22, -32, 36, 2, 36);
            c.bezierCurveTo(32, 34, 24, -2, 2, -4);
            c.bezierCurveTo(0, -18, 6, -30, 14, -38);
            c.fill();
            c.fillStyle = '#14141b';
            c.beginPath();
            c.arc(0, 16, 8, 0, Math.PI * 2);
            c.fill();
            c.restore();
          }
        },
        1,
        1
      );
      g.position.set(0, 0.5, 0);
      g.rotation.x = -0.08;
      const box = new RoundedBoxGeometry(0.84, 0.4, 0.84, 5, 0.07);
      const p = box.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = 1 - (p.getY(i) + 0.2) * 0.36;
        p.setX(i, p.getX(i) * k);
        p.setZ(i, p.getZ(i) * k);
      }
      add(box, embroidery, 0, 0.1, 0).rotation.y = Math.PI / 4;
      break;
    }
    case 'wizard_hat': {
      const purple = cloth('#5b21b6', { sheen: 1 });
      g.position.set(0, 0.38, 0);
      g.rotation.x = -0.1;
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 24; i++) pts.push(new THREE.Vector2(0.5 * Math.pow(1 - i / 24, 0.9) + 0.012, (i / 24) * 0.88));
      const cone = new THREE.LatheGeometry(pts, 48);
      const p = cone.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.3 * Math.pow(p.getY(i) / 0.88, 3));
      cone.computeVertexNormals();
      add(cone, purple);
      add(new THREE.CylinderGeometry(0.76, 0.8, 0.035, 56), purple);
      add(new THREE.TorusGeometry(0.49, 0.045, 10, 56), gold, 0, 0.05, 0).rotation.x = Math.PI / 2;
      for (const [x, y, z, r] of [[0, 0.24, 0.41, 0.09], [-0.25, 0.4, 0.2, 0.06], [0.24, 0.44, 0.2, 0.055], [0.05, 0.6, 0.18, 0.05]]) {
        add(solid(starShape(r), 0.015), gold, x, y, z).rotation.set(-0.45, Math.atan2(x, z), 0, 'YXZ');
      }
      break;
    }
    case 'chef_hat': {
      const white = cloth('#ffffff');
      g.position.set(0, 0.42, 0);
      g.rotation.x = -0.08;
      add(new THREE.CylinderGeometry(0.46, 0.45, 0.26, 48), white, 0, 0.12, 0);
      const puff = new THREE.SphereGeometry(0.23, 24, 16);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(puff, white, Math.sin(a) * 0.33, 0.38, Math.cos(a) * 0.33);
      }
      add(new THREE.SphereGeometry(0.34, 28, 18), white, 0, 0.42, 0);
      break;
    }
    case 'cowboy_hat_boy': {
      const leather = cloth('#a4642c', { roughness: 0.85 });
      g.position.set(0, 0.4, 0);
      g.rotation.x = -0.1;
      const brim = new THREE.RingGeometry(0.4, 0.84, 56, 8);
      brim.rotateX(-Math.PI / 2);
      const b = brim.attributes.position;
      for (let i = 0; i < b.count; i++) b.setY(i, 0.3 * b.getX(i) ** 2 - 0.06 * Math.abs(b.getZ(i)));
      brim.computeVertexNormals();
      add(brim, leather);
      const crown = new THREE.SphereGeometry(0.5, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2);
      const p = crown.attributes.position;
      for (let i = 0; i < p.count; i++) {
        // Straight walls and a crease along the top
        const y = Math.max(0, p.getY(i) / 0.5);
        p.setY(i, Math.pow(y, 0.6) * 0.48 - 0.14 * Math.exp(-Math.pow(p.getX(i) / 0.1, 2)) * y);
      }
      crown.computeVertexNormals();
      add(crown, leather, 0, -0.02, 0);
      add(new THREE.CylinderGeometry(0.505, 0.51, 0.08, 48, 1, true), cloth('#3f2410'), 0, 0.09, 0);
      add(solid(starShape(0.08), 0.02), gold, 0, 0.11, 0.52);
      break;
    }
    case 'pirate_hat_boy': {
      const black = cloth('#18181b');
      g.position.set(0, 0.38, 0);
      g.rotation.x = -0.08;
      add(new THREE.SphereGeometry(0.52, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), black).scale.y = 0.8;
      const flap = (k: number) => {
        const s = new THREE.Shape();
        s.moveTo(-0.72 * k, 0.02);
        s.bezierCurveTo(-0.5 * k, 0.16 * k, -0.42 * k, 0.5 * k, 0, 0.54 * k);
        s.bezierCurveTo(0.42 * k, 0.5 * k, 0.5 * k, 0.16 * k, 0.72 * k, 0.02);
        s.bezierCurveTo(0.4 * k, -0.08, -0.4 * k, -0.08, -0.72 * k, 0.02);
        return s;
      };
      for (const s of [1, -1]) {
        add(solid(flap(1.04), 0.02), gold, 0, 0, s * 0.5).rotation.x = -s * 0.14;
        add(solid(flap(0.97), 0.03), black, 0, 0, s * 0.515).rotation.x = -s * 0.14;
      }
      const skull = badge((c) => {
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(64, 52, 36, 0, Math.PI * 2);
        c.fill();
        c.fillRect(44, 76, 40, 26);
        c.fillStyle = '#18181b';
        for (const x of [50, 78]) {
          c.beginPath();
          c.arc(x, 54, 9, 0, Math.PI * 2);
          c.fill();
        }
        c.fillRect(56, 86, 4, 16);
        c.fillRect(68, 86, 4, 16);
      });
      add(new THREE.PlaneGeometry(0.34, 0.34), skull, 0, 0.24, 0.515).rotation.x = -0.14;
      break;
    }
    case 'cat_ears_girl': {
      const pink = cloth('#f472b6');
      add(new THREE.TorusGeometry(0.62, 0.04, 12, 56, Math.PI), pink, 0, 0, 0.12).scale.y = 0.96;
      for (const s of [1, -1]) {
        const ear = add(new THREE.ConeGeometry(0.19, 0.36, 28), pink, s * 0.25, 0.7, 0.12);
        ear.scale.z = 0.5;
        ear.rotation.z = -s * 0.3;
        const inner = mesh(new THREE.ConeGeometry(0.09, 0.18, 24), cloth('#fff1f7'), 0, -0.05, 0.12);
        inner.scale.z = 0.6;
        ear.add(inner);
      }
      const bow = ribbonBow('#db2777', 0.42);
      bow.position.set(0.4, 0.5, 0.24);
      g.add(bow);
      break;
    }
    case 'ice_crown_girl': {
      const ice = glossy('#a5e8ff', { roughness: 0.08, emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 0.25 });
      g.position.set(0, 0.46, 0.03);
      add(new THREE.TorusGeometry(0.42, 0.03, 12, 56), metal('#e8ecf5')).rotation.x = Math.PI / 2;
      const crystal = new THREE.OctahedronGeometry(0.5);
      for (let i = 0; i < 13; i++) {
        const a = ((i - 6) / 6) * 1.9;
        const h = 0.42 - Math.abs(i - 6) * 0.045 - (i % 2 ? 0.08 : 0) + (i === 6 ? 0.12 : 0);
        const shard = add(crystal, ice, Math.sin(a) * 0.43, h * 0.4, Math.cos(a) * 0.43);
        shard.scale.set(0.12, h, 0.12);
        shard.rotation.set(0.12, a, 0, 'YXZ');
      }
      break;
    }
  }
}

// ---------- accessories ----------

export function newAccessory(rig: LionRig, skull: THREE.Group, id: string) {
  switch (id) {
    case 'sunglasses_cool': {
      skull.add(buildGlasses('#111827'));
      const lens = glossy('#0b1220', { roughness: 0.05 });
      for (const s of [1, -1]) {
        const disc = mesh(new THREE.CylinderGeometry(0.186, 0.186, 0.016, 40), lens, s * 0.225, 0.07, 0.632);
        disc.rotation.set(Math.PI / 2, s * 0.16, 0, 'YXZ');
        skull.add(disc);
      }
      // The study action must not add a second pair
      rig.studyGlasses.clear();
      break;
    }
    case 'heart_glasses_girl': {
      const heart = (k: number) => {
        const s = new THREE.Shape();
        s.moveTo(0, -0.2 * k);
        s.bezierCurveTo(-0.32 * k, 0.02 * k, -0.2 * k, 0.26 * k, 0, 0.12 * k);
        s.bezierCurveTo(0.2 * k, 0.26 * k, 0.32 * k, 0.02 * k, 0, -0.2 * k);
        return s;
      };
      const frame = glossy('#ec4899');
      const lens = new THREE.MeshPhysicalMaterial({ color: '#f9a8d4', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false });
      for (const s of [1, -1]) {
        const shape = heart(1.12);
        shape.holes.push(heart(0.94));
        const pair = new THREE.Group();
        pair.position.set(s * 0.235, 0.065, 0.635);
        pair.rotation.y = s * 0.16;
        pair.add(mesh(solid(shape, 0.02), frame));
        pair.add(new THREE.Mesh(new THREE.ShapeGeometry(heart(0.96)), lens));
        skull.add(pair);
        const temple = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(s * 0.44, 0.13, 0.6),
          new THREE.Vector3(s * 0.64, 0.12, 0.45),
          new THREE.Vector3(s * 0.67, 0.12, 0.05)
        );
        skull.add(mesh(new THREE.TubeGeometry(temple, 16, 0.015, 8), frame));
      }
      const bridge = mesh(new THREE.CapsuleGeometry(0.016, 0.06, 4, 10), frame, 0, 0.12, 0.655);
      bridge.rotation.z = Math.PI / 2;
      skull.add(bridge);
      rig.studyGlasses.clear();
      break;
    }
    case 'bow_tie': {
      const bow = ribbonBow('#dc2626', 0.72);
      bow.position.set(...onTorso(0, 1.22, 0.12));
      bow.rotation.x = -0.2;
      rig.torso.add(bow);
      break;
    }
    case 'football_ball': {
      const ball = new THREE.Group();
      const R = 0.21;
      ball.position.set(0.68, R, 0.42);
      ball.add(mesh(new THREE.SphereGeometry(R, 36, 24), glossy('#ffffff', { roughness: 0.35, clearcoat: 0.4 })));
      const ink = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 });
      // Pentagon bent on to the sphere, one at each icosahedron corner
      const spot = new THREE.RingGeometry(0.001, R * 0.38, 5, 5);
      const sp = spot.attributes.position;
      for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sqrt(R * R - sp.getX(i) ** 2 - sp.getY(i) ** 2) + 0.003);
      const corners = new THREE.IcosahedronGeometry(1).attributes.position;
      const seen = new Set<string>();
      for (let i = 0; i < corners.count; i++) {
        const dir = new THREE.Vector3().fromBufferAttribute(corners, i).normalize();
        const k = dir.toArray().map((n) => Math.round(n * 10) + 0).join();
        if (seen.has(k)) continue;
        seen.add(k);
        const m = new THREE.Mesh(spot, ink);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
        ball.add(m);
      }
      ball.rotation.set(0.3, 0.2, 0.2);
      rig.root.add(ball);
      rig.updaters.push((t, motion) => {
        ball.position.y = R + Math.abs(Math.sin(t * 4)) * motion * 0.35;
      });
      break;
    }
    case 'smart_watch': {
      const strap = glossy('#0f172a', { roughness: 0.5 });
      const elbow = rig.arms[1].elbow;
      elbow.add(mesh(new THREE.CylinderGeometry(0.147, 0.147, 0.07, 32), strap, 0, -0.15, 0));
      // The forearm is turned inwards, so the face sits on its outer side to look at the viewer
      const face = new THREE.Group();
      face.position.y = -0.15;
      face.rotation.y = -1.1;
      elbow.add(face);
      face.add(mesh(new RoundedBoxGeometry(0.17, 0.17, 0.05, 4, 0.025), strap, 0, 0, 0.15));
      const screen = badge((c) => {
        c.fillStyle = '#0ea5e9';
        c.fillRect(0, 0, 128, 128);
        c.fillStyle = '#ffffff';
        c.font = '900 46px Arial, sans-serif';
        c.fillText('9:00', 64, 50);
        c.fillStyle = '#fde047';
        c.fillRect(18, 88, 92, 14);
      });
      face.add(mesh(new THREE.PlaneGeometry(0.14, 0.14), screen, 0, 0, 0.177));
      break;
    }
  }
}
