// Duvara yaslanarak çömelme (wall sit), side view: back flat on the wall, feet forward about hip width apart; slide
// down until the thighs are nearly level with the floor (knees over the ankles), hold, slide back up.
import * as THREE from 'three';
import { aim, hangArms, measure, middleJoint, moveTo, rigOf, standUpright, timeline, timelineLength, worldPos } from '../rig3d.js';
import { dressAsMannequin } from '../rig3d.js';

// Stand 1 s, slide down 2 s, hold 3 s, slide up 2 s, stand 0.6 s
const KEYS = [[1.0, 0, 0], [2.0, 0, 1], [3.0, 1, 1], [2.0, 1, 0], [0.6, 0, 0]];
export const duration = timelineLength(KEYS);
const WALL_X = -0.42;
const FORWARD = new THREE.Vector3(1, 0, 0);

let rig;
let len;
let standHip;

export function setup({ scene, model, camera }) {
  dressAsMannequin(model);
  standUpright(model, 'x', WALL_X + 0.14, 0);
  scene.getObjectByName('mat').visible = false;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 3), new THREE.MeshStandardMaterial({ color: '#DDE4EA' }));
  wall.position.set(WALL_X - 0.06, 1.3, 0);
  wall.receiveShadow = true;
  scene.add(wall);
  rig = rigOf(model);
  len = measure(rig.bones);
  standHip = worldPos(rig.bones.pelvis);
  camera.position.set(1.1, 0.95, 4.4);
  camera.lookAt(0.1, 0.62, 0);
}

export function pose(_ctx, t) {
  const b = rig.bones;
  rig.reset();
  const k = timeline(KEYS, t % duration);

  // Feet forward from the wall; at the bottom the shins are vertical and the thighs level
  const ankleX = WALL_X + 0.16 + len.thigh;
  const ankleY = worldPos(b.foot_l).y;
  // Hip slides down the wall: from standing (legs almost straight toward the forward feet) to knee height
  const bottomY = ankleY + len.calf;
  const topY = ankleY + Math.sqrt(Math.max(0, (0.97 * (len.thigh + len.calf)) ** 2 - (ankleX - standHip.x) ** 2));
  const hipY = topY + (bottomY - topY) * k;
  moveTo(b.pelvis, new THREE.Vector3(standHip.x, hipY + (standHip.y - worldPos(b.thigh_l).y), standHip.z));

  for (const s of ['l', 'r']) {
    const hip = worldPos(b[`thigh_${s}`]);
    const ankle = new THREE.Vector3(ankleX, ankleY, hip.z);
    const knee = middleJoint(hip, ankle, len.thigh, len.calf, FORWARD);
    aim(b[`thigh_${s}`], b[`calf_${s}`], knee);
    aim(b[`calf_${s}`], b[`foot_${s}`], ankle);
    const ball = new THREE.Vector3(ankle.x + len.foot * 0.95, 0.03, ankle.z);
    aim(b[`foot_${s}`], b[`ball_${s}`], ball);
  }
  hangArms(b, len);
}
