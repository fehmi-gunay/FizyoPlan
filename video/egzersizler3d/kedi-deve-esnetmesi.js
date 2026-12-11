// Kedi-deve esnetmesi (cat-cow), side view: on hands and knees, hands under the shoulders and knees under the hips.
// "Cow": the belly drops, the chest and head lift. "Cat": the back rounds up, the head and tailbone drop. Slow, in
// both directions from a neutral back; the hands and knees do not move.
import * as THREE from 'three';
import {
  aim, dressAsMannequin, layProne, measure, middleJoint, moveTo, rigOf, rotateAbout, timeline, timelineLength, worldPos,
} from '../rig3d.js';

// Neutral 0.8 s, to cow 1.6 s, hold 0.6 s, through to cat 2.4 s, hold 0.6 s, back to neutral 1.6 s, rest 0.4 s
// The value goes -1 (cow) … 0 (neutral) … +1 (cat)
const KEYS = [[0.8, 0, 0], [1.6, 0, -1], [0.6, -1, -1], [2.4, -1, 1], [0.6, 1, 1], [1.6, 1, 0], [0.4, 0, 0]];
export const duration = timelineLength(KEYS);
const SPINE = THREE.MathUtils.degToRad(16); // per spine bone at full cat / cow
const HEAD = THREE.MathUtils.degToRad(18);
const NEUTRAL_HEAD = THREE.MathUtils.degToRad(22);
const PELVIS = THREE.MathUtils.degToRad(9);
const Z = new THREE.Vector3(0, 0, 1);
const DOWN = new THREE.Vector3(0, -1, 0);
const BACK = new THREE.Vector3(1, 0, 0); // head toward -x, so +x is behind the figure

let rig;
let len;

export function setup({ model, camera }) {
  dressAsMannequin(model);
  layProne(model);
  rig = rigOf(model);
  len = measure(rig.bones);
  camera.position.set(0.45, 1.05, 2.9);
  camera.lookAt(-0.05, 0.42, 0);
  calibrate();
}

export function pose(_ctx, t) {
  const b = rig.bones;
  rig.reset();
  const k = timeline(KEYS, t % duration);

  // Hips over the knees: the hip joints at thigh height above the floor (knees rest on the mat)
  const kneeY = 0.06;
  const hipNow = worldPos(b.thigh_l);
  const pelvisNow = worldPos(b.pelvis);
  const hipTarget = new THREE.Vector3(0.25, kneeY + len.thigh, 0);
  moveTo(b.pelvis, pelvisNow.clone().add(hipTarget.clone().sub(new THREE.Vector3(hipNow.x, hipNow.y, 0))));
  // Tilt the trunk so the shoulders are at arm height above the hands (a level back)
  const shoulderY = 0.035 + (len.upperArm + len.forearm) * 0.97;
  // Cat-cow (positive k = cat: the middle of the back rises, head and tailbone drop; negative = cow: the belly
  // drops, chest and head lift). The lower spine turns one way and the upper spine back the other way, so only the
  // middle of the back moves and the shoulders stay over the hands. Head at -x: turning about +z lowers the -x end.
  rotateAbout(b.spine_01, worldPos(b.spine_01), Z, -k * SPINE);
  rotateAbout(b.spine_02, worldPos(b.spine_02), Z, -k * SPINE * 0.4);
  rotateAbout(b.spine_03, worldPos(b.spine_03), Z, k * SPINE * 2.2);
  // The pelvis tilts with the spine: tailbone down in cat (the hip end turns about the hips)
  rotateAbout(b.pelvis, worldPos(b.thigh_l).setZ(0), Z, k * PELVIS);

  // Then the trunk turns about the hips until the shoulders are back at arm height (a few small steps, the spine is
  // curved and one turn does not land exactly)
  for (let i = 0; i < 4; i += 1) {
    const hip = worldPos(b.thigh_l);
    const sh = worldPos(b.upperarm_l);
    const trunk = Math.atan2(shoulderY - sh.y, Math.abs(sh.x - hip.x));
    rotateAbout(b.pelvis, hip.setZ(0), Z, -trunk);
  }
  // Head: in the neutral position the eyes look at the floor a little ahead of the hands (the model's head hangs down
  // after it is laid face down); cat tucks the chin, cow lifts the head. Turning about +z lowers the head end (-x).
  rotateAbout(b.neck_01, worldPos(b.neck_01), Z, k * HEAD - NEUTRAL_HEAD);
  rotateAbout(b.Head, worldPos(b.Head), Z, k * HEAD);

  for (const s of ['l', 'r']) {
    // Knees under the hips, shins flat on the mat behind, tops of the feet on the floor
    const hip = worldPos(b[`thigh_${s}`]);
    const knee = new THREE.Vector3(0.25, kneeY, hip.z);
    aim(b[`thigh_${s}`], b[`calf_${s}`], knee);
    const ankle = new THREE.Vector3(knee.x + len.calf * 0.99, 0.07, hip.z);
    aim(b[`calf_${s}`], b[`foot_${s}`], ankle);
    aim(b[`foot_${s}`], b[`ball_${s}`], new THREE.Vector3(ankle.x + len.foot, 0.03, hip.z));

    // Hands fixed on the floor under where the shoulders are in the neutral position
    const shoulder = worldPos(b[`upperarm_${s}`]);
    const hand = new THREE.Vector3(handX, 0.035, shoulder.z);
    const elbow = middleJoint(shoulder, hand, len.upperArm, len.forearm, BACK);
    aim(b[`upperarm_${s}`], b[`lowerarm_${s}`], elbow);
    aim(b[`lowerarm_${s}`], b[`hand_${s}`], hand);
    aim(b[`hand_${s}`], b[`middle_01_${s}`], new THREE.Vector3(hand.x - len.hand, 0.02, hand.z));
  }
}

// The hands' x: under the shoulders of the neutral pose, found once
let handX = -0.35;
export function calibrate() {
  rig.reset();
  pose(null, 0);
  handX = worldPos(rig.bones.upperarm_l).x;
}
