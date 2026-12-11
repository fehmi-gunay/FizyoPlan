// Çene içe çekme (chin tuck), side view close to the head: standing tall, the head glides straight back (a "double
// chin") with the eyes level and the chin slightly down, holds, then returns. The shoulders do not move.
import * as THREE from 'three';
import { aim, dressAsMannequin, hangArms, measure, rigOf, standUpright, timeline, timelineLength, worldPos } from '../rig3d.js';

// Neutral 1 s, glide back 1.2 s, hold 3 s, return 1.2 s, neutral 0.6 s
const KEYS = [[1.0, 0, 0], [1.2, 0, 1], [3.0, 1, 1], [1.2, 1, 0], [0.6, 0, 0]];
export const model = 'model/Superhero_Female_FullBody.gltf';
export const duration = timelineLength(KEYS);
const GLIDE = 0.055; // metres the head moves back
const NOD = THREE.MathUtils.degToRad(7); // the chin drops a little
const Z = new THREE.Vector3(0, 0, 1);

let rig;
let len;

export function setup({ scene, model, camera }) {
  dressAsMannequin(model);
  standUpright(model, 'x', 0, 0);
  scene.getObjectByName('mat').visible = false;
  rig = rigOf(model);
  len = measure(rig.bones);
  camera.position.set(0.25, 1.58, 1.45);
  camera.lookAt(0.03, 1.48, 0);
}

export function pose(_ctx, t) {
  const b = rig.bones;
  rig.reset();
  hangArms(b, len);
  const k = timeline(KEYS, t % duration);

  const head = worldPos(b.Head);
  const headWorld = b.Head.getWorldQuaternion(new THREE.Quaternion());
  // The neck carries the head straight back (facing +x, so back is -x)
  aim(b.neck_01, b.Head, head.clone().add(new THREE.Vector3(-GLIDE * k, -0.006 * k, 0)));
  // Eyes stay level: the head keeps its standing rotation plus a small nod (facing +x, a nod turns about -z)
  const wanted = new THREE.Quaternion().setFromAxisAngle(Z, -NOD * k).multiply(headWorld);
  const parent = b.Head.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  b.Head.quaternion.copy(parent.multiply(wanted));
  b.Head.updateMatrixWorld(true);
}
