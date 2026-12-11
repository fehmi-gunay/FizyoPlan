// Duvarda omuz kaydırma (wall slide), front view at an angle: back, head and arms against the wall; the arms start in
// a "W" (upper arms level with the shoulders, elbows bent 90°, palms forward) and slide up the wall to a "Y", then
// slowly back down. The lower back stays on the wall.
import * as THREE from 'three';
import {
  aim, dressAsMannequin, measure, rigOf, standUpright, timeline, timelineLength, twistForearm, worldPos,
} from '../rig3d.js';

// W 1 s, up 1.8 s, top 0.6 s, down 1.8 s, W 0.4 s
const KEYS = [[1.0, 0, 0], [1.8, 0, 1], [0.6, 1, 1], [1.8, 1, 0], [0.4, 0, 0]];
export const model = 'model/Superhero_Female_FullBody.gltf';
export const duration = timelineLength(KEYS);
const WALL_Z = -0.32;

let rig;
let len;

export function setup({ scene, model, camera }) {
  dressAsMannequin(model);
  standUpright(model, 'z', 0, WALL_Z + 0.16);
  scene.getObjectByName('mat').visible = false;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 0.12), new THREE.MeshStandardMaterial({ color: '#DDE4EA' }));
  wall.position.set(0, 1.3, WALL_Z - 0.06);
  wall.receiveShadow = true;
  scene.add(wall);
  rig = rigOf(model);
  len = measure(rig.bones);
  camera.position.set(1.7, 1.3, 3.9);
  camera.lookAt(0.0, 1.1, 0);
}

const lerpV = (a, b, k) => a.clone().lerp(b, k);

export function pose(_ctx, t) {
  const b = rig.bones;
  rig.reset();
  const k = timeline(KEYS, t % duration);
  const centre = worldPos(b.spine_03);

  for (const s of ['l', 'r']) {
    const shoulder = worldPos(b[`upperarm_${s}`]);
    const sx = Math.sign(shoulder.x - centre.x);
    const back = WALL_Z + 0.06 - shoulder.z; // arms touch the wall
    // W: elbow out at shoulder height, forearm up. Y: arms up and out, elbows almost straight.
    const elbowW = shoulder.clone().add(new THREE.Vector3(sx * len.upperArm * 0.97, -0.02, back));
    const handW = elbowW.clone().add(new THREE.Vector3(sx * 0.03, len.forearm, 0));
    const elbowY = shoulder.clone().add(new THREE.Vector3(sx * len.upperArm * 0.55, len.upperArm * 0.8, back));
    const handY = shoulder.clone().add(new THREE.Vector3(sx * (len.upperArm + len.forearm) * 0.5, (len.upperArm + len.forearm) * 0.86, back));
    const elbow = lerpV(elbowW, elbowY, k);
    const hand = lerpV(handW, handY, k);
    aim(b[`upperarm_${s}`], b[`lowerarm_${s}`], elbow);
    aim(b[`lowerarm_${s}`], b[`hand_${s}`], hand);
    // Palms face forward: the thumb points away from the head
    twistForearm(b[`lowerarm_${s}`], b[`hand_${s}`], b[`thumb_01_${s}`], new THREE.Vector3(sx, 0, 0.6));
    const along = hand.clone().sub(elbow).normalize();
    aim(b[`hand_${s}`], b[`middle_01_${s}`], hand.clone().add(along.multiplyScalar(0.15)));
  }
}
