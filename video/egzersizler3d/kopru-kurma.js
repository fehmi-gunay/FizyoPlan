// Köprü kurma (glute bridge) in 3D: lying on the back, knees bent, feet flat; the hips rise until shoulders, hips and
// knees are in one line, hold, then lower slowly. Upper back, head, arms and feet stay on the floor.
import * as THREE from 'three';
import {
  aim, clamp01, dressAsMannequin, easeInOut, laySupine, middleJoint, rigOf, rotateAbout, twistForearm, worldPos,
} from '../rig3d.js';

// One repetition: rest 1 s, rise 1.6 s, hold 1.2 s, lower 1.8 s
export const duration = 5.6;
const PHASES = { rest: 1.0, rise: 1.6, hold: 1.2, lower: 1.8 };
const TOP_ANGLE = THREE.MathUtils.degToRad(24); // torso angle at the top
// Hip-to-ankle distance as a share of the leg length: 0.52 ≈ knees bent about 63°, heels pulled in toward the hips
const FEET_IN = 0.52;
const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

function lift(t) {
  const { rest, rise, hold, lower } = PHASES;
  if (t < rest) return 0;
  if (t < rest + rise) return easeInOut((t - rest) / rise);
  if (t < rest + rise + hold) return 1;
  return 1 - easeInOut(clamp01((t - rest - rise - hold) / lower));
}

let rig;
let len;

export function setup({ model, camera }) {
  dressAsMannequin(model);
  laySupine(model);
  const box = new THREE.Box3().setFromObject(model);
  model.position.set(-(box.min.x + box.max.x) / 2 + 0.12, -box.min.y, 0);
  model.updateMatrixWorld(true);
  rig = rigOf(model);
  const b = rig.bones;
  const d = (x, y) => worldPos(b[x]).distanceTo(worldPos(b[y]));
  len = {
    thigh: d('thigh_l', 'calf_l'), calf: d('calf_l', 'foot_l'), foot: d('foot_l', 'ball_l'),
    upperArm: d('upperarm_l', 'lowerarm_l'), forearm: d('lowerarm_l', 'hand_l'),
  };
  camera.position.set(0.3, 0.85, 2.7);
  camera.lookAt(0.05, 0.25, 0);
}

export function pose(_ctx, t) {
  const b = rig.bones;
  rig.reset();
  const k = lift(t % duration);

  // Rest positions (lying flat) that stay fixed during the movement
  const headRest = worldPos(b.Head);
  const spine = worldPos(b.spine_03);
  const pivot = new THREE.Vector3(spine.x, 0, spine.z);
  const hipRest = { l: worldPos(b.thigh_l), r: worldPos(b.thigh_r) };

  // Hips rise: the pelvis (with the spine) turns about the upper back on the floor
  rotateAbout(b.pelvis, pivot, Z, k * TOP_ANGLE);
  // The head stays on the floor
  aim(b.neck_01, b.Head, headRest);

  for (const s of ['l', 'r']) {
    // Arms flat on the floor beside the body
    const shoulder = worldPos(b[`upperarm_${s}`]);
    const side = shoulder.z + Math.sign(shoulder.z) * 0.04;
    const elbow = new THREE.Vector3(shoulder.x + len.upperArm * 0.97, 0.07, side);
    aim(b[`upperarm_${s}`], b[`lowerarm_${s}`], elbow);
    const hand = new THREE.Vector3(elbow.x + len.forearm * 0.99, 0.05, side);
    aim(b[`lowerarm_${s}`], b[`hand_${s}`], hand);
    // Palms flat on the floor: fingers forward along the floor, thumbs toward the body
    aim(b[`hand_${s}`], b[`middle_01_${s}`], new THREE.Vector3(hand.x + 0.2, 0.025, side));
    twistForearm(b[`lowerarm_${s}`], b[`hand_${s}`], b[`thumb_01_${s}`], new THREE.Vector3(0, -0.35, -Math.sign(side)));
    aim(b[`hand_${s}`], b[`middle_01_${s}`], new THREE.Vector3(hand.x + 0.2, 0.025, side));

    // Feet flat on the floor close to the hips (heels pulled in), knees pointing up
    const hip = worldPos(b[`thigh_${s}`]);
    const reach = FEET_IN * (len.thigh + len.calf);
    const ankle = new THREE.Vector3(hipRest[s].x + Math.sqrt(Math.max(0, reach ** 2 - (hipRest[s].y - 0.085) ** 2)), 0.085, hip.z);
    const knee = middleJoint(hip, ankle, len.thigh, len.calf, UP);
    aim(b[`thigh_${s}`], b[`calf_${s}`], knee);
    aim(b[`calf_${s}`], b[`foot_${s}`], ankle);
    const drop = ankle.y - 0.03;
    const ball = new THREE.Vector3(ankle.x + Math.sqrt(Math.max(0, len.foot ** 2 - drop ** 2)), 0.03, ankle.z);
    aim(b[`foot_${s}`], b[`ball_${s}`], ball);
  }
}
