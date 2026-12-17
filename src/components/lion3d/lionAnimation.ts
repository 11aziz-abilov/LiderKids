import * as THREE from 'three';
import type { LionAction } from '../FullBodyLionCharacter';
import { HIP_Y, type LionRig } from './lionModel';

interface ArmPose {
  /** Sideways lift: 0 hangs down, PI points up */
  raise: number;
  /** Forward swing */
  swing: number;
  /** 1 turns the palm to the body, 0 to the viewer */
  twist: number;
  /** Elbow bend to the front */
  bend: number;
  /** Elbow bend in the lifting plane */
  curl: number;
  /** Cartoon stretch so raised paws clear the mane */
  reach: number;
}

const BASE = {
  x: 0, y: 0, yaw: 0, squash: 1,
  hipY: 0, pitch: 0, roll: 0, twist: 0,
  headPitch: 0, headYaw: 0, headRoll: 0,
  legL: 0, legR: 0, liftL: 0, liftR: 0,
  mouth: 0.6, brow: 0.03, browTilt: 0, lid: 0,
  wag: 0.16, wagSpeed: 2, ear: 0, muscle: 0,
  book: 0, band: 0, glasses: 0,
};
type Body = typeof BASE;
interface Pose extends Body {
  arms: [ArmPose, ArmPose];
}

const REST: ArmPose = { raise: 0.46, swing: 0.1, twist: 0.6, bend: 0.5, curl: 0, reach: 1 };
const TAU = Math.PI * 2;
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const pulse = (t: number, a: number, b: number, c: number, d: number) => smoothstep(t, a, b) * (1 - smoothstep(t, c, d));

/** Target pose for an action, t seconds after it began */
function targetPose(action: LionAction, t: number, clock: number): Pose {
  const p: Pose = { ...BASE, arms: [{ ...REST }, { ...REST }] };
  const [a, b] = p.arms; // a: viewer's right, b: viewer's left
  const breath = Math.sin(clock * 1.9);

  // Breathing and slow weight shift run under everything
  p.squash = 1 + breath * 0.009;
  a.raise += breath * 0.025;
  b.raise += breath * 0.025;

  switch (action) {
    case 'idle': {
      const shift = Math.sin(clock * 0.55);
      p.roll = shift * 0.028;
      p.x = shift * 0.025;
      p.headRoll = -shift * 0.05;
      p.yaw = Math.sin(clock * 0.37) * 0.12;
      break;
    }
    case 'wave': {
      const up = smoothstep(t, 0.05, 0.3);
      const w = Math.sin(t * 10.5);
      Object.assign(a, { raise: lerp(0.46, 1.85, up), swing: 0.3 + up * 0.25, twist: 0, bend: 0.35, curl: 0.45 + w * 0.5 * up, reach: 1 + up * 0.35 });
      Object.assign(b, { raise: 0.4, bend: 0.55 });
      p.roll = 0.07 + w * 0.015;
      p.headRoll = -0.16 + w * 0.03;
      p.headPitch = -0.06;
      p.mouth = 0.85;
      p.brow = 0.04;
      p.wag = 0.32;
      p.wagSpeed = 6;
      p.hipY = Math.abs(Math.sin(t * 5.25)) * 0.02;
      break;
    }
    case 'dance': {
      const beat = t * TAU; // one left-right step per second
      const s = Math.sin(beat);
      const hop = Math.abs(Math.sin(beat));
      p.x = s * 0.16;
      p.y = hop * 0.1;
      p.squash = 0.95 + hop * 0.09;
      p.roll = -s * 0.13;
      p.twist = s * 0.34;
      p.headRoll = s * 0.2;
      p.headYaw = -s * 0.16;
      p.liftR = Math.max(0, s) * 0.13;
      p.liftL = Math.max(0, -s) * 0.13;
      p.legR = -p.liftR * 2;
      p.legL = -p.liftL * 2;
      Object.assign(a, { raise: 1.5 + s * 0.55, swing: 0.5, twist: 0, bend: 0.4, curl: 0.8 - s * 0.35, reach: 1.22 });
      Object.assign(b, { raise: 1.5 - s * 0.55, swing: 0.5, twist: 0, bend: 0.4, curl: 0.8 + s * 0.35, reach: 1.22 });
      p.yaw = smoothstep(t, 1.75, 2.65) * TAU; // one full spin
      p.mouth = 0.8;
      p.lid = 0.1;
      p.brow = 0.05;
      p.wag = 0.5;
      p.wagSpeed = TAU;
      break;
    }
    case 'jump': {
      const k = (t % 1.16) / 1.16;
      const crouch = pulse(k, 0, 0.16, 0.2, 0.3);
      const air = clamp((k - 0.25) / 0.45, 0, 1);
      const fly = 4 * air * (1 - air);
      const land = pulse(k, 0.69, 0.75, 0.78, 0.98);
      p.y = fly * 0.5;
      p.squash = 1 - crouch * 0.2 - land * 0.2 + pulse(k, 0.24, 0.3, 0.36, 0.5) * 0.12;
      p.pitch = crouch * 0.18 + land * 0.12 - fly * 0.05;
      p.headPitch = -fly * 0.16 - crouch * 0.1;
      const up = pulse(k, 0.2, 0.32, 0.6, 0.8);
      for (const arm of p.arms) {
        Object.assign(arm, { raise: 0.45 + up * 1.5, swing: up * 0.5 - crouch * 0.8, twist: 0.6 * (1 - up), bend: 0.3, curl: up * 0.45, reach: 1 + up * 0.35 });
      }
      p.legL = fly * 0.75;
      p.legR = fly * 0.35;
      p.liftL = p.liftR = fly * 0.1;
      p.mouth = 0.5 + fly * 0.5;
      p.brow = fly * 0.07;
      p.ear = -fly * 0.35 + land * 0.4;
      p.wag = 0.3;
      p.wagSpeed = 5;
      break;
    }
    case 'roar': {
      const inhale = pulse(t, 0, 0.35, 0.45, 0.6);
      const roar = pulse(t, 0.48, 0.64, 2.5, 2.9);
      const shake = Math.sin(t * 46) * roar;
      p.squash = 1 + inhale * 0.07 - roar * 0.03;
      p.pitch = -inhale * 0.2 + roar * 0.2;
      p.headPitch = -inhale * 0.28 - roar * 0.2 + shake * 0.012;
      p.headRoll = shake * 0.018;
      p.headYaw = Math.sin(t * 2.4) * roar * 0.16;
      p.mouth = lerp(0.42 - inhale * 0.3, 1.75, roar);
      p.brow = -roar * 0.035;
      p.browTilt = roar * 0.5;
      p.lid = roar * 0.22;
      for (const arm of p.arms) {
        Object.assign(arm, { raise: 0.45 + inhale * 0.3 + roar * 0.75, swing: -inhale * 0.5 + roar * 0.45, twist: 0.4 * (1 - roar), bend: 0.4 + roar * 0.5, curl: roar * 0.75, reach: 1 + roar * 0.15 });
      }
      p.legL = -roar * 0.12;
      p.wag = 0.1 + roar * 0.3;
      p.wagSpeed = 9;
      p.ear = roar * 0.45;
      break;
    }
    case 'flex': {
      const squeeze = (1 - Math.cos(t * 5.4)) / 2;
      const on = smoothstep(t, 0, 0.35);
      for (const arm of p.arms) {
        Object.assign(arm, { raise: lerp(0.46, 1.35 + squeeze * 0.1, on), swing: 0.35, twist: 0, bend: 0.45, curl: on * (1.5 + squeeze * 0.45), reach: 1 + on * 0.3 });
      }
      p.muscle = on * (0.12 + squeeze * 0.22);
      p.squash = 1 + squeeze * 0.025;
      p.hipY = -squeeze * 0.02;
      p.headYaw = Math.sin(t * 1.8) * 0.45;
      p.headPitch = -0.05;
      p.twist = Math.sin(t * 1.8) * 0.14;
      p.browTilt = 0.25;
      p.brow = 0.02;
      p.mouth = 0.6;
      p.band = 1;
      break;
    }
    case 'study': {
      for (const arm of p.arms) Object.assign(arm, { raise: -0.1, swing: 0.55, twist: 0.35, bend: 1.05, curl: 0 });
      const scan = Math.sin(t * 2.1);
      const aha = pulse(t, 2.2, 2.4, 3.1, 3.4);
      p.headPitch = 0.2 - aha * 0.3;
      p.headYaw = scan * 0.12 * (1 - aha);
      p.headRoll = aha * 0.12;
      p.lid = 0.2 * (1 - aha);
      p.brow = aha * 0.08;
      p.mouth = 0.35 + aha * 0.55;
      p.book = 1;
      p.glasses = 1;
      break;
    }
  }
  return p;
}

const BODY_KEYS = Object.keys(BASE) as (keyof Body)[];
const ARM_KEYS = Object.keys(REST) as (keyof ArmPose)[];
// Keys that must land exactly on the beat follow their target faster
const FAST = new Set<string>(['y', 'squash', 'yaw', 'mouth', 'legL', 'legR', 'liftL', 'liftR']);

export interface LionAnimator {
  setAction(action: LionAction): void;
  /** Pointer direction, both axes in -1..1 */
  look: THREE.Vector2;
  /** Extra turn from dragging, radians */
  spin: number;
  update(dt: number): void;
  readonly mouthWorld: THREE.Vector3;
  readonly actionTime: number;
}

export function createAnimator(rig: LionRig): LionAnimator {
  let action: LionAction = 'idle';
  let start = 0;
  let clock = 0;
  let blinkAt = 1.4;
  let motion = 0;
  const current: Pose = { ...BASE, arms: [{ ...REST }, { ...REST }] };
  const lag = new THREE.Vector3();
  const lagVel = new THREE.Vector3();
  const prevHead = new THREE.Vector3();
  const headPos = new THREE.Vector3();
  const accel = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const sway = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const q = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  let first = true;

  const api = {
    look: new THREE.Vector2(),
    spin: 0,
    mouthWorld: new THREE.Vector3(),
    actionTime: 0,
    setAction(next: LionAction) {
      if (next === action) return;
      action = next;
      start = clock;
      // Drop finished full turns so the lion does not unwind them
      current.yaw = THREE.MathUtils.euclideanModulo(current.yaw + Math.PI, TAU) - Math.PI;
    },
    update(dt: number) {
      clock += dt;
      const t = clock - start;
      api.actionTime = t;
      const target = targetPose(action, t, clock);

      if (action !== 'roar') {
        target.headYaw += api.look.x * 0.34;
        target.headPitch += api.look.y * 0.2;
      }
      const slow = 1 - Math.exp(-dt * 13);
      const fast = 1 - Math.exp(-dt * 30);
      for (const k of BODY_KEYS) current[k] += (target[k] - current[k]) * (FAST.has(k) ? fast : slow);
      for (let i = 0; i < 2; i++) {
        for (const k of ARM_KEYS) current.arms[i][k] += (target.arms[i][k] - current.arms[i][k]) * slow;
      }
      const c = current;

      // Body
      const wide = 1 / Math.sqrt(c.squash);
      rig.root.position.set(c.x, c.y, 0);
      rig.root.rotation.y = c.yaw + api.spin;
      rig.root.scale.set(wide, c.squash, wide).multiplyScalar(rig.baseScale);
      rig.hips.position.y = HIP_Y + c.hipY;
      rig.hips.rotation.set(c.pitch, c.twist, c.roll);
      rig.head.rotation.set(c.headPitch - c.pitch * 0.5, c.headYaw - c.twist * 0.5, c.headRoll);

      // Limbs
      rig.arms.forEach((arm, i) => {
        const a = c.arms[i];
        arm.shoulder.rotation.set(-a.swing, -arm.side * a.twist * 1.35, arm.side * a.raise);
        arm.elbow.rotation.set(-a.bend, 0, arm.side * a.curl);
        arm.shoulder.scale.setScalar(a.reach);
        arm.upper.scale.set(1 + c.muscle, 1, 1 + c.muscle);
      });
      rig.legs[0].rotation.x = c.legR;
      rig.legs[1].rotation.x = c.legL;
      rig.legs[0].position.y = 0.42 + c.liftR;
      rig.legs[1].position.y = 0.42 + c.liftL;

      // Face
      if (clock > blinkAt + 0.16) blinkAt = clock + (Math.random() < 0.2 ? 0.12 : 1.8 + Math.random() * 3);
      const blink = clock > blinkAt ? Math.sin(((clock - blinkAt) / 0.16) * Math.PI) : 0;
      const lid = Math.max(c.lid, blink);
      for (const l of rig.lids) l.rotation.x = lerp(-1.12, 1.25, clamp(lid, 0, 1));
      const drift = Math.sin(clock * 0.7) > 0.75 ? Math.sin(clock * 1.3) * 0.16 : 0;
      for (const p of rig.pupils) p.rotation.set(api.look.y * 0.22, api.look.x * 0.3 + drift, 0);
      rig.brows.forEach((brow, i) => {
        const s = i === 0 ? 1 : -1;
        brow.position.y = 0.315 + c.brow;
        brow.rotation.z = Math.PI / 2 + s * (c.browTilt + 0.1);
      });
      rig.mouth.scale.set(0.82 + c.mouth * 0.22, Math.max(0.08, c.mouth), 1);
      rig.jaw.position.y = -0.3 - c.mouth * 0.085;

      // Spring that trails the head: drives mane, ears and cloth
      rig.head.getWorldPosition(headPos);
      if (first) prevHead.copy(headPos);
      first = false;
      const h = Math.max(dt, 1 / 240);
      accel.copy(headPos).sub(prevHead).divideScalar(h);
      prevHead.copy(headPos);
      accel.x += c.headRoll * -1.2;
      lagVel.addScaledVector(lag, -120 * h).multiplyScalar(Math.exp(-9 * h)).addScaledVector(accel, -9 * h);
      lag.addScaledVector(lagVel, h).clampLength(0, 0.5);
      motion += (clamp(accel.length() * 0.4 + (action === 'roar' ? Math.min(1, t) * 0.5 : 0), 0, 1) - motion) * slow;

      rig.ears.forEach((ear, i) => {
        const s = i === 0 ? 1 : -1;
        const twitch = Math.sin(clock * 0.9 + i * 2) > 0.985 ? Math.sin(clock * 40) * 0.12 : 0;
        ear.rotation.set(c.ear * 0.5 - lag.y * 0.4, 0, -s * (0.55 + c.ear * 0.5) + lag.x * 0.6 + twitch);
      });

      rig.tufts.forEach((tuft, i) => {
        const flutter = Math.sin(clock * 2.1 + tuft.phase) * (0.025 + motion * 0.05);
        euler.set(lag.y * 0.9 + flutter, 0, -lag.x * 0.9 + flutter * 0.7);
        q.multiplyQuaternions(sway.setFromEuler(euler), tuft.quaternion);
        rig.mane.setMatrixAt(i, matrix.compose(tuft.position, q, scale.setScalar(tuft.scale * (1 + c.ear * 0.12))));
      });
      rig.mane.instanceMatrix.needsUpdate = true;

      // Tail: wave travelling from base to tip
      rig.tail.forEach((seg, i) => {
        const wave = Math.sin(clock * c.wagSpeed - i * 0.42) * c.wag;
        if (i === 0) seg.rotation.set(-1.9, 1.05 + wave, 0);
        else seg.rotation.set(0.27 + Math.sin(clock * 1.3 - i * 0.3) * 0.02, 0, wave * 0.3);
      });

      for (const [obj, k] of [[rig.book, c.book], [rig.studyGlasses, c.glasses], [rig.headband, c.band]] as const) {
        obj.visible = k > 0.03;
        obj.scale.setScalar(Math.max(0.001, k));
      }
      for (const u of rig.updaters) u(clock, motion);

      rig.mouth.getWorldPosition(api.mouthWorld);
    },
  };
  return api;
}
