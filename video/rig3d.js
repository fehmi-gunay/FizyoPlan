// 3D posing helpers for the exercise videos (Three.js, a CC0 Quaternius base character with an Unreal-style skeleton).
// A pose is built from world-space targets: a bone is turned so that its child joint points at a target point, the
// way the 2D rig places joints. World axes: x = along the mat (head at -x), y = up, z = toward the camera.
import * as THREE from 'three';

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const q3 = new THREE.Quaternion();

export const MANNEQUIN = { skin: '#A9BCCB', roughness: 0.55 };

/** Every bone by name, plus its rest transform so each frame starts from the same pose. */
export function rigOf(model) {
  const bones = {};
  model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const rest = Object.values(bones).map((b) => [b, b.position.clone(), b.quaternion.clone()]);
  return {
    bones,
    reset() {
      for (const [b, p, q] of rest) { b.position.copy(p); b.quaternion.copy(q); }
      model.updateMatrixWorld(true);
    },
  };
}

export const worldPos = (bone) => bone.getWorldPosition(new THREE.Vector3());

/** Turns `bone` (shortest rotation) so that `child` lies on the line from the bone to `target` (world). */
export function aim(bone, child, target) {
  const p = bone.getWorldPosition(v1);
  const current = child.getWorldPosition(v2).sub(p).normalize();
  const wanted = target.clone().sub(p).normalize();
  q1.setFromUnitVectors(current, wanted);
  bone.getWorldQuaternion(q2);
  q1.multiply(q2); // new world rotation
  bone.parent.getWorldQuaternion(q3).invert();
  bone.quaternion.copy(q3.multiply(q1));
  bone.updateMatrixWorld(true);
}

/** Rotates `bone` (and everything under it) by `angle` radians about a world axis through a world pivot point. */
export function rotateAbout(bone, pivot, axis, angle) {
  const r = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  const pos = worldPos(bone).sub(pivot).applyQuaternion(r).add(pivot);
  const wq = bone.getWorldQuaternion(new THREE.Quaternion());
  const parentWq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(parentWq.clone().invert().multiply(r.multiply(wq)));
  bone.parent.updateMatrixWorld(true);
  bone.position.copy(bone.parent.worldToLocal(pos));
  bone.updateMatrixWorld(true);
}

/**
 * Turns the forearm about its own line (elbow → wrist) so the thumb points toward `towards` (a world direction):
 * lying on the back with the palms flat on the floor, the thumbs point toward the body.
 */
export function twistForearm(lowerarm, hand, thumb, towards) {
  const elbow = worldPos(lowerarm);
  const axis = worldPos(hand).sub(elbow).normalize();
  const flat = (v) => v.sub(axis.clone().multiplyScalar(axis.dot(v))).normalize();
  const current = flat(worldPos(thumb).sub(worldPos(hand)));
  const wanted = flat(towards.clone());
  const angle = Math.atan2(axis.dot(current.clone().cross(wanted)), current.dot(wanted));
  rotateAbout(lowerarm, elbow, axis, angle);
}

/** Knee or elbow position between root and end (world), bending toward `bendDir` (a world unit vector). */
export function middleJoint(root, end, a, b, bendDir) {
  const axis = end.clone().sub(root);
  const d = Math.min(axis.length(), a + b - 1e-4);
  axis.normalize();
  const along = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along * along));
  const side = bendDir.clone().sub(axis.clone().multiplyScalar(bendDir.dot(axis))).normalize();
  return root.clone().add(axis.multiplyScalar(along)).add(side.multiplyScalar(h));
}

/** Lays the standing model on its back: head toward -x, face up, back on the floor (y = 0). */
export function laySupine(model) {
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, -1), // model x (its left/right) → world -z
    new THREE.Vector3(-1, 0, 0), // model up → toward the head end of the mat
    new THREE.Vector3(0, 1, 0), // model front → up
  );
  model.quaternion.setFromRotationMatrix(m);
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);
}

/** Stands the model up, facing `facing` ('x' = toward +x, side view; 'z' = toward the camera), feet on the floor. */
export function standUpright(model, facing = 'x', x = 0, z = 0) {
  model.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), facing === 'x' ? Math.PI / 2 : 0);
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  model.position.set(x, -box.min.y, z);
  model.updateMatrixWorld(true);
}

/** Lays the model face down and horizontal (head toward -x), for kneeling on all fours; height is set by the pose. */
export function layProne(model) {
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, -1, 0),
  );
  model.quaternion.setFromRotationMatrix(m);
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);
}

/** Moves a bone (and everything under it) so that its joint is at a world point. */
export function moveTo(bone, target) {
  bone.parent.updateMatrixWorld(true);
  bone.position.copy(bone.parent.worldToLocal(target.clone()));
  bone.updateMatrixWorld(true);
}

/** Arms hanging beside the body, slightly away from the thighs. `out` is the world direction away from the body. */
export function hangArms(b, len, sides = ['l', 'r']) {
  for (const s of sides) {
    const shoulder = worldPos(b[`upperarm_${s}`]);
    const out = Math.sign(shoulder.z - worldPos(b.spine_03).z) || 1;
    const outX = Math.sign(shoulder.x - worldPos(b.spine_03).x);
    const lateral = Math.abs(shoulder.z - worldPos(b.spine_03).z) > Math.abs(shoulder.x - worldPos(b.spine_03).x)
      ? new THREE.Vector3(0, 0, out) : new THREE.Vector3(outX, 0, 0);
    const elbow = shoulder.clone().add(new THREE.Vector3(0, -len.upperArm, 0)).add(lateral.clone().multiplyScalar(0.05));
    aim(b[`upperarm_${s}`], b[`lowerarm_${s}`], elbow);
    const hand = elbow.clone().add(new THREE.Vector3(0, -len.forearm, 0)).add(lateral.clone().multiplyScalar(0.03));
    aim(b[`lowerarm_${s}`], b[`hand_${s}`], hand);
  }
}

/** Bone lengths every exercise needs, measured on the model. */
export function measure(b) {
  const d = (x, y) => worldPos(b[x]).distanceTo(worldPos(b[y]));
  return {
    thigh: d('thigh_l', 'calf_l'), calf: d('calf_l', 'foot_l'), foot: d('foot_l', 'ball_l'),
    upperArm: d('upperarm_l', 'lowerarm_l'), forearm: d('lowerarm_l', 'hand_l'), hand: d('hand_l', 'middle_01_l'),
  };
}

/** Piecewise timeline: [[seconds, from, to], …] → the value at t, eased between keys. */
export function timeline(keys, t) {
  let start = 0;
  for (const [secs, from, to] of keys) {
    if (t < start + secs) return from + (to - from) * easeInOut(clamp01((t - start) / secs));
    start += secs;
  }
  return keys[keys.length - 1][2];
}
export const timelineLength = (keys) => keys.reduce((sum, [secs]) => sum + secs, 0);

/** One plain material on every mesh: a neutral mannequin, no skin tone or underwear on screen. */
export function dressAsMannequin(model) {
  const material = new THREE.MeshStandardMaterial({ color: MANNEQUIN.skin, roughness: MANNEQUIN.roughness });
  model.traverse((o) => { if (o.isMesh) { o.material = material; o.castShadow = true; o.receiveShadow = true; } });
}

export const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
