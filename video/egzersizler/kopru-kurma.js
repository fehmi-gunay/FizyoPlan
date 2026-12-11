// Köprü kurma (glute bridge), side view: lying on the back, knees bent, feet flat; the hips rise until shoulders,
// hips and knees are in one line, hold, then lower slowly. Shoulders, head, arms and feet stay on the floor.
import { BODY, FLOOR_Y, along, clamp01, drawFigure, drawScene, easeInOut, lerp, middleJoint } from '../rig.js';

// One repetition: rest 1 s, rise 1.6 s, hold 1.2 s, lower 1.8 s
export const duration = 5.6;
const PHASES = { rest: 1.0, rise: 1.6, hold: 1.2, lower: 1.8 };
const TOP_ANGLE = 27; // torso angle at the top, degrees above the floor

/** 0 = hips on the floor, 1 = top of the bridge. */
function lift(t) {
  const { rest, rise, hold } = PHASES;
  if (t < rest) return 0;
  if (t < rest + rise) return easeInOut((t - rest) / rise);
  if (t < rest + rise + hold) return 1;
  return 1 - easeInOut(clamp01((t - rest - rise - hold) / PHASES.lower));
}

export function draw(ctx, t) {
  drawScene(ctx, { x: 190, width: 860 });
  const k = lift(t % duration);

  // Joint centres sit one body radius above the floor (the back, the arms and the feet touch it)
  const shoulder = { x: 380, y: FLOOR_Y - 33 };
  const hip = along(shoulder, lerp(0, TOP_ANGLE, k), BODY.torso);
  const ankle = { x: 845, y: FLOOR_Y - 14 };
  const knee = middleJoint(hip, ankle, BODY.thigh, BODY.shin, true);
  const toe = { x: ankle.x + BODY.foot, y: FLOOR_Y - 7 };
  const neck = along(shoulder, 180, 26);
  const head = { x: neck.x - BODY.headRadius + 6, y: FLOOR_Y - BODY.headRadius + 5 };
  const nose = { x: head.x - 4, y: head.y - (BODY.headRadius - 5) - 2 };
  // Arms lie on the floor beside the body, palms down
  const elbow = { x: shoulder.x + BODY.upperArm, y: FLOOR_Y - 13 };
  const hand = { x: elbow.x + BODY.forearm, y: FLOOR_Y - 10 };

  // The far leg and arm sit slightly behind the near ones
  const farAnkle = { x: ankle.x - 16, y: ankle.y };
  const farLeg = {
    knee: middleJoint(hip, farAnkle, BODY.thigh, BODY.shin, true),
    ankle: farAnkle,
    toe: { x: toe.x - 16, y: toe.y },
  };
  const farArm = { elbow: { x: elbow.x - 14, y: elbow.y }, hand: { x: hand.x - 14, y: hand.y } };

  drawFigure(ctx, { head, nose, neck, shoulder, hip, knee, ankle, toe, elbow, hand, farLeg, farArm });
}
