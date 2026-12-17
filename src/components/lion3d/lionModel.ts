import * as THREE from 'three';
import type { EquippedItems, GradeLevel } from '@/types';
import { addItems } from './lionItems';

/** Everything below is modelled in "lion space": feet on y = 0, facing +z. */
export const HIP_Y = 0.55;
const TORSO_DEPTH = 0.9;
export const HEAD_R = 0.62;

export interface ArmRig {
  side: 1 | -1;
  shoulder: THREE.Group;
  upper: THREE.Mesh;
  elbow: THREE.Group;
  paw: THREE.Group;
}

export interface Tuft {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: number;
  phase: number;
}

export interface LionRig {
  root: THREE.Group;
  baseScale: number;
  hips: THREE.Group;
  /** Child of hips whose coordinates are plain lion space */
  torso: THREE.Group;
  head: THREE.Group;
  arms: [ArmRig, ArmRig];
  legs: [THREE.Group, THREE.Group];
  ears: [THREE.Group, THREE.Group];
  pupils: THREE.Group[];
  lids: THREE.Object3D[];
  brows: THREE.Mesh[];
  mouth: THREE.Group;
  jaw: THREE.Mesh;
  tail: THREE.Group[];
  mane: THREE.InstancedMesh;
  tufts: Tuft[];
  book: THREE.Group;
  studyGlasses: THREE.Group;
  headband: THREE.Mesh;
  /** Per-frame updates owned by items, e.g. cape cloth */
  updaters: ((t: number, motion: number) => void)[];
}

// ---------- torso surface helpers (also used to fit clothes) ----------

const torsoProfile = new THREE.CatmullRomCurve3(
  [
    [0.0, 0.27],
    [0.22, 0.29],
    [0.37, 0.38],
    [0.45, 0.55],
    [0.465, 0.72],
    [0.42, 0.93],
    [0.35, 1.13],
    [0.29, 1.3],
    [0.2, 1.42],
    [0.0, 1.48],
  ].map(([r, y]) => new THREE.Vector3(r, y, 0)),
  false,
  'centripetal'
).getPoints(160);

export function torsoRadius(y: number): number {
  for (let i = 1; i < torsoProfile.length; i++) {
    const a = torsoProfile[i - 1];
    const b = torsoProfile[i];
    if (y <= b.y) {
      const k = THREE.MathUtils.clamp((y - a.y) / (b.y - a.y || 1), 0, 1);
      return Math.max(0, a.x + (b.x - a.x) * k);
    }
  }
  return 0;
}

/** Closed band of cloth around the torso between two heights */
export function torsoShell(
  y0: number,
  y1: number,
  offset: number | ((y: number) => number)
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 28; i++) {
    const y = y0 + ((y1 - y0) * i) / 28;
    const o = typeof offset === 'number' ? offset : offset(y);
    pts.push(new THREE.Vector2(torsoRadius(y) + o, y));
  }
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.scale(1, 1, TORSO_DEPTH);
  return geo;
}

/** Piece of cloth lying on the front of the torso, described by its left and right edge */
export function torsoPatch(
  y0: number,
  y1: number,
  left: (y: number) => number,
  right: (y: number) => number,
  offset: number
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, 14, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = y0 + (pos.getY(i) + 0.5) * (y1 - y0);
    const x = left(y) + (pos.getX(i) + 0.5) * (right(y) - left(y));
    const r = torsoRadius(y) + offset;
    pos.setXYZ(i, x, y, TORSO_DEPTH * Math.sqrt(Math.max(0, r * r - x * x)));
  }
  geo.computeVertexNormals();
  return geo;
}

// ---------- materials ----------

export function cloth(color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.72,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#ffffff'),
    side: THREE.DoubleSide,
    ...extra,
  });
}

export function glossy(color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    ...extra,
  });
}

export function metal(color: string) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.45, envMapIntensity: 1.6, side: THREE.DoubleSide });
}

export function mesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const smooth = THREE.MathUtils.smoothstep;

function paint(geo: THREE.BufferGeometry, fn: (p: THREE.Vector3, out: THREE.Color) => void) {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    fn(p.fromBufferAttribute(pos, i), c);
    c.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function ball(r: number, sx = 1, sy = 1, sz = 1, seg = 32) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
  g.scale(sx, sy, sz);
  return g;
}

// ---------- the lion ----------

export function buildLion(grade: GradeLevel, girl: boolean, equipped: EquippedItems): LionRig {
  const C = {
    fur: new THREE.Color(girl ? '#ffc24a' : '#fbab2c'),
    furDark: new THREE.Color(girl ? '#f2a02e' : '#e98515'),
    cream: new THREE.Color('#fff0cf'),
    pink: new THREE.Color(girl ? '#ff9db0' : '#ffb59a'),
    brown: '#5b2a0e',
  };
  const maneRoot = new THREE.Color(girl ? '#e48a1c' : ['#b9560f', '#a8480d', '#963d0c', '#7c2f0a'][grade - 1]);
  const maneTip = new THREE.Color(girl ? '#ffb53c' : ['#f08a24', '#e6761a', '#d96614', '#c9560f'][grade - 1]);

  const fur = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.68,
    sheen: 1,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffdca0'),
  });
  const furBall = (r: number, sx = 1, sy = 1, sz = 1, seg = 32, color = C.fur) =>
    paint(ball(r, sx, sy, sz, seg), (_p, o) => o.copy(color));
  const pad = new THREE.MeshPhysicalMaterial({ color: C.pink, roughness: 0.5, clearcoat: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: C.brown, roughness: 0.6 });

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  root.add(hips);
  const torso = new THREE.Group();
  torso.position.y = -HIP_Y;
  hips.add(torso);

  // Torso with a soft cream belly painted into the mesh
  const bodyGeo = new THREE.LatheGeometry(torsoProfile.map((p) => new THREE.Vector2(p.x, p.y)), 96);
  bodyGeo.scale(1, 1, TORSO_DEPTH);
  paint(bodyGeo, (p, o) => {
    const d = Math.hypot(p.x / 0.31, (p.y - 0.8) / 0.43);
    const belly = p.z > 0 ? 1 - smooth(d, 0.86, 1.06) : 0;
    o.copy(C.furDark).lerp(C.fur, smooth(p.y, 0.25, 0.75)).lerp(C.cream, belly);
  });
  torso.add(mesh(bodyGeo, fur));

  // Legs
  const legs = ([1, -1] as const).map((s) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.24, 0.42, 0.02);
    leg.add(mesh(paint(new THREE.CapsuleGeometry(0.17, 0.14, 8, 24), (_p, o) => o.copy(C.furDark).lerp(C.fur, 0.5)), fur, 0, -0.14, 0));
    const foot = furBall(0.2, 1, 0.68, 1.3);
    leg.add(mesh(foot, fur, s * 0.02, -0.285, 0.1));
    for (const i of [-1, 0, 1]) {
      leg.add(mesh(furBall(0.075, 1, 0.95, 1.1, 20), fur, s * 0.02 + i * 0.105, -0.315, 0.31 - Math.abs(i) * 0.035));
    }
    root.add(leg);
    return leg;
  }) as [THREE.Group, THREE.Group];

  // Arms. The limb hangs along -y, paw pads look to +z.
  const arms = ([1, -1] as const).map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.3, 1.24, 0.02);
    shoulder.rotation.order = 'ZXY';
    torso.add(shoulder);
    const limb = (r: number, len: number) =>
      paint(new THREE.CapsuleGeometry(r, len, 10, 24), (_p, o) => o.copy(C.fur));
    const upper = mesh(limb(0.125, 0.24), fur, 0, -0.15, 0);
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    elbow.rotation.order = 'ZXY';
    shoulder.add(elbow);
    elbow.add(mesh(limb(0.115, 0.18), fur, 0, -0.1, 0));
    const paw = new THREE.Group();
    paw.position.y = -0.27;
    elbow.add(paw);
    paw.add(mesh(furBall(0.155, 1, 0.95, 0.86), fur));
    for (const i of [-1, 0, 1]) {
      paw.add(mesh(furBall(0.066, 1, 1.15, 1, 18), fur, i * 0.092, -0.115 + Math.abs(i) * 0.028, 0.02));
      paw.add(mesh(ball(0.034, 1, 1.15, 0.5, 14), pad, i * 0.086, -0.11 + Math.abs(i) * 0.028, 0.085));
    }
    paw.add(mesh(ball(0.07, 1.1, 0.85, 0.45, 18), pad, 0, 0.015, 0.118));
    return { side, shoulder, upper, elbow, paw };
  }) as [ArmRig, ArmRig];

  // Tail: chain of overlapping capsules ending in a tuft
  const tail: THREE.Group[] = [];
  let parent: THREE.Object3D = torso;
  for (let i = 0; i < 10; i++) {
    const seg = new THREE.Group();
    if (i === 0) {
      seg.position.set(0, 0.5, -0.34);
      seg.rotation.order = 'YXZ';
    } else seg.position.y = 0.15;
    const r = 0.066 - i * 0.0022;
    seg.add(mesh(paint(new THREE.CapsuleGeometry(r, 0.15, 6, 16), (_p, o) => o.copy(C.furDark).lerp(C.fur, 0.6)), fur, 0, 0.075, 0));
    parent.add(seg);
    parent = seg;
    tail.push(seg);
  }
  const tuftGeo = tuftGeometry(maneRoot, maneTip);
  for (let i = 0; i < 7; i++) {
    const t = mesh(tuftGeo, fur, 0, 0.1, 0);
    const a = (i / 6) * Math.PI * 2;
    const k = i === 6 ? 0 : 0.38;
    t.rotation.set(Math.cos(a) * k, 0, Math.sin(a) * k);
    t.scale.setScalar(0.62);
    parent.add(t);
  }

  // Head pivots at the neck
  const head = new THREE.Group();
  head.position.set(0, 1.4, 0.02);
  torso.add(head);
  const skull = new THREE.Group();
  skull.position.y = 0.5;
  skull.scale.setScalar([1.1, 1.06, 1.02, 1][grade - 1]);
  head.add(skull);

  const headGeo = ball(HEAD_R, 1.03, 0.94, 0.93, 72);
  paint(headGeo, (p, o) => {
    const blush = p.z > 0 ? 1 - smooth(Math.hypot((Math.abs(p.x) - 0.37) / 0.15, (p.y + 0.13) / 0.1), 0.2, 1.15) : 0;
    o.copy(C.furDark).lerp(C.fur, smooth(p.y, -0.6, 0.0)).lerp(C.pink, blush * (girl ? 0.85 : 0.5));
  });
  skull.add(mesh(headGeo, fur));

  // Muzzle, nose, mouth
  const jaw = mesh(furBall(0.15, 1.2, 0.72, 0.95, 28, C.cream), fur, 0, -0.335, 0.45);
  skull.add(jaw);
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.265, 0.5);
  const mouthInner = mesh(ball(0.125, 1.25, 1, 0.9, 28), glossy('#6d1220', { roughness: 0.45 }));
  mouthInner.castShadow = false;
  mouth.add(mouthInner);
  const tongue = mesh(ball(0.085, 1.05, 0.5, 0.95, 20), glossy('#ff6f7d', { roughness: 0.4 }), 0, -0.07, 0.05);
  mouth.add(tongue);
  for (const s of [1, -1]) {
    const fang = mesh(new THREE.ConeGeometry(0.022, 0.06, 12), glossy('#ffffff'), s * 0.07, 0.035, 0.1);
    fang.rotation.x = Math.PI;
    mouth.add(fang);
  }
  skull.add(mouth);
  for (const s of [1, -1]) {
    skull.add(mesh(furBall(0.165, 1.02, 0.84, 0.92, 32, C.cream), fur, s * 0.115, -0.175, 0.52));
    // Smile line hugging the lower edge of the muzzle and curling up at the cheek
    const smile: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = -2.5 + (i / 14) * 2.55;
      const k = 0.86;
      smile.push(new THREE.Vector3(s * (0.115 + 0.168 * k * Math.cos(a)), -0.175 + 0.139 * k * Math.sin(a), 0.52 + 0.152 * Math.sqrt(1 - k * k) + 0.002));
    }
    const line = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smile), 28, 0.0095, 8), dark);
    line.castShadow = false;
    skull.add(line);
    const dimple = mesh(new THREE.SphereGeometry(0.0095, 8, 8), dark);
    dimple.position.copy(smile[14]);
    skull.add(dimple);
    for (const [i, yy] of [0.035, -0.015, -0.065].entries()) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(s * 0.2, -0.17 + yy, 0.63),
        new THREE.Vector3(s * 0.42, -0.14 + yy * 1.5, 0.64),
        new THREE.Vector3(s * 0.62, -0.17 + (1 - i) * 0.07, 0.52)
      );
      const w = mesh(new THREE.TubeGeometry(curve, 12, 0.0055, 5), dark);
      w.castShadow = false;
      skull.add(w);
    }
  }
  const nose = ball(0.095, 1.12, 0.76, 0.72, 28);
  const np = nose.attributes.position;
  for (let i = 0; i < np.count; i++) {
    // Pinch the lower half into a rounded triangle
    const y = np.getY(i);
    if (y < 0) np.setX(i, np.getX(i) * (1 + y * 7));
  }
  nose.computeVertexNormals();
  skull.add(mesh(nose, glossy(girl ? '#e2506a' : '#6a2c12'), 0, -0.06, 0.655));

  // Eyes
  const pupils: THREE.Group[] = [];
  const lids: THREE.Object3D[] = [];
  const brows: THREE.Mesh[] = [];
  const R = girl ? 0.15 : 0.142;
  const iris = glossy(girl ? '#8a4b1c' : '#7a3d12', { emissive: new THREE.Color('#7a3d12'), emissiveIntensity: 0.25 });
  const black = glossy('#120a08', { roughness: 0.08 });
  const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const lidMat = new THREE.MeshPhysicalMaterial({ color: C.fur, roughness: 0.68, sheen: 1, sheenColor: new THREE.Color('#ffdca0'), side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    const eye = new THREE.Group();
    eye.position.set(s * 0.225, 0.075, 0.475);
    eye.rotation.y = s * 0.2;
    eye.scale.set(1, 1.2, 0.78);
    eye.add(mesh(ball(R, 1, 1, 1, 36), glossy('#ffffff', { roughness: 0.15 })));
    const look = new THREE.Group();
    const cap = (r: number, theta: number, mat: THREE.Material) => {
      const g = new THREE.SphereGeometry(r, 36, 14, 0, Math.PI * 2, 0, theta);
      g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(g, mat);
      look.add(m);
    };
    cap(R * 1.012, 0.86, black);
    cap(R * 1.02, 0.78, iris);
    cap(R * 1.03, 0.52, black);
    const big = new THREE.Mesh(ball(R * 0.22, 1, 1, 0.4, 16), shine);
    big.position.set(R * 0.3, R * 0.38, R * 0.93);
    const small = new THREE.Mesh(ball(R * 0.11, 1, 1, 0.4, 12), shine);
    small.position.set(-R * 0.28, -R * 0.3, R * 0.97);
    look.add(big, small);
    eye.add(look);
    pupils.push(look);

    const lid = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    lid.add(dome);
    // Dark lash line along the rim so a closed eye still reads
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 1.075, girl ? 0.014 : 0.009, 8, 40, Math.PI), dark);
    rim.rotation.x = Math.PI / 2;
    lid.add(rim);
    if (girl) {
      for (const k of [0.35, 0.62, 0.9]) {
        const a = s > 0 ? k : Math.PI - k;
        const lash = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.085, 8), dark);
        lash.position.set(Math.cos(a) * R * 1.2, 0.012, Math.sin(a) * R * 1.2);
        lash.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0.45, Math.sin(a)).normalize());
        lid.add(lash);
      }
    }
    eye.add(lid);
    lids.push(lid);
    skull.add(eye);

    const brow = mesh(new THREE.CapsuleGeometry(girl ? 0.018 : 0.028, 0.13, 6, 14), dark, s * 0.235, 0.315, 0.5);
    brow.castShadow = false;
    brow.rotation.z = Math.PI / 2;
    skull.add(brow);
    brows.push(brow);
  }

  // Ears
  const ears = [1, -1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.43, 0.4, 0.02);
    ear.rotation.z = -s * 0.55;
    ear.add(mesh(furBall(0.2, 1, 1.05, 0.5), fur, 0, 0.11, 0));
    ear.add(mesh(furBall(0.135, 1, 1.05, 0.35, 24, C.pink), fur, 0, 0.105, 0.075));
    skull.add(ear);
    return ear;
  }) as [THREE.Group, THREE.Group];

  // Mane
  const tufts: Tuft[] = [];
  const addTuft = (polar: number, around: number, scale: number) => {
    const dir = new THREE.Vector3(Math.sin(polar) * Math.sin(around), Math.sin(polar) * Math.cos(around), Math.cos(polar));
    const jitter = Math.sin(around * 7.3 + polar * 11) * 0.5;
    const out = dir.clone().setZ(dir.z * 0.6 - 0.18 + jitter * 0.12);
    out.y -= 0.12 * (1 - dir.y);
    out.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
    const hatted = equipped.hat && dir.y > 0.62 ? 0.5 : 1;
    tufts.push({
      position: dir.multiplyScalar(HEAD_R * 0.86),
      quaternion: q,
      scale: scale * hatted * (1 + jitter * 0.16),
      phase: around * 2 + polar,
    });
  };
  if (girl) {
    for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) addTuft(1.15, a, 0.62 - Math.abs(a) * 0.35);
    for (const a of [-0.35, 0, 0.35]) addTuft(1.5, a, 0.7);
  } else {
    const size = [0.62, 0.84, 1.06, 1.26][grade - 1];
    for (const [polar, n, k] of [
      [1.3, 17, 0.82],
      [1.62, 19, 1.05],
      [2.0, 17, 1.12],
      [2.45, 11, 1.05],
    ]) {
      for (let i = 0; i < n; i++) addTuft(polar, ((i + (polar * 10) % 1) / n) * Math.PI * 2, size * k);
    }
    // Forelock
    for (const a of [-0.22, 0, 0.22]) addTuft(1.02, a, size * 0.6);
  }
  const mane = new THREE.InstancedMesh(tuftGeo, fur, tufts.length);
  mane.castShadow = true;
  mane.receiveShadow = true;
  mane.frustumCulled = false;
  skull.add(mane);

  if (girl && !equipped.hat) {
    const flower = blossom('#ff7fb0', '#ffe066');
    flower.position.set(0.4, 0.43, 0.3);
    flower.rotation.set(-0.35, 0.5, 0);
    skull.add(flower);
  }

  // Props used by single actions
  const book = buildBook();
  torso.add(book);
  const studyGlasses = buildGlasses('#2563eb');
  skull.add(studyGlasses);
  const headband = mesh(new THREE.TorusGeometry(0.535, 0.045, 12, 56), cloth(girl ? '#ec4899' : '#10b981'), 0, 0.31, 0);
  headband.geometry.rotateX(Math.PI / 2);
  headband.geometry.scale(1.03, 1.25, 0.95);
  headband.rotation.x = -0.1;
  skull.add(headband);

  const rig: LionRig = {
    root,
    baseScale: [0.88, 0.93, 0.97, 1][grade - 1],
    hips,
    torso,
    head,
    arms,
    legs,
    ears,
    pupils,
    lids,
    brows,
    mouth,
    jaw,
    tail,
    mane,
    tufts,
    book,
    studyGlasses,
    headband,
    updaters: [],
  };
  addItems(rig, skull, equipped);
  return rig;
}

/** Curved teardrop lock of hair, root at the origin, pointing to +y */
function tuftGeometry(rootColor: THREE.Color, tipColor: THREE.Color) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    pts.push(new THREE.Vector2(0.15 * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.85)), 0.62) + 0.0005, k * 0.42 - 0.05));
  }
  const geo = new THREE.LatheGeometry(pts, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const k = Math.max(0, pos.getY(i) / 0.4);
    pos.setZ(i, pos.getZ(i) * 0.72 + k * k * 0.13);
  }
  geo.computeVertexNormals();
  return paint(geo, (p, o) => o.copy(rootColor).lerp(tipColor, smooth(p.y, 0.02, 0.36)));
}

export function blossom(petal: string, center: string) {
  const g = new THREE.Group();
  const mat = cloth(petal);
  const geo = ball(0.062, 1, 1, 0.5, 16);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(mesh(geo, mat, Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0));
  }
  g.add(mesh(ball(0.045, 1, 1, 0.8, 14), cloth(center), 0, 0, 0.025));
  return g;
}

export function buildGlasses(color: string) {
  const g = new THREE.Group();
  const mat = glossy(color);
  for (const s of [1, -1]) {
    const ring = mesh(new THREE.TorusGeometry(0.19, 0.019, 12, 44), mat, s * 0.225, 0.07, 0.625);
    ring.rotation.y = s * 0.16;
    g.add(ring);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.185, 32),
      new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false })
    );
    lens.position.copy(ring.position);
    lens.rotation.copy(ring.rotation);
    g.add(lens);
    const temple = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(s * 0.41, 0.09, 0.595),
      new THREE.Vector3(s * 0.64, 0.1, 0.45),
      new THREE.Vector3(s * 0.67, 0.12, 0.05)
    );
    g.add(mesh(new THREE.TubeGeometry(temple, 16, 0.015, 8), mat));
  }
  const bridge = mesh(new THREE.CapsuleGeometry(0.016, 0.06, 4, 10), mat, 0, 0.09, 0.655);
  bridge.rotation.z = Math.PI / 2;
  g.add(bridge);
  return g;
}

function buildBook() {
  const g = new THREE.Group();
  g.position.set(0, 0.95, 0.66);
  g.rotation.x = -0.75;
  const cover = cloth('#2563eb');
  const page = cloth('#fffdf5');
  const line = new THREE.MeshBasicMaterial({ color: '#93b4e8' });
  for (const s of [1, -1]) {
    const half = new THREE.Group();
    half.rotation.y = -s * 0.28;
    half.add(mesh(new THREE.BoxGeometry(0.31, 0.4, 0.022), cover, s * 0.155, 0, 0));
    half.add(mesh(new THREE.BoxGeometry(0.28, 0.36, 0.035), page, s * 0.145, 0, 0.022));
    for (let i = 0; i < 5; i++) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(i === 4 ? 0.12 : 0.2, 0.012), line);
      l.position.set(s * 0.145 - (i === 4 ? 0.04 : 0), 0.11 - i * 0.055, 0.041);
      half.add(l);
    }
    g.add(half);
  }
  return g;
}
