// 2D side-view figure for the exercise videos (KAPSAM § 2 "Videos", Fehmi 2026-12-11: drawn by code, served from our
// own server). An exercise module returns joint positions for a time t; this file draws them the same way for every
// exercise so all videos share one look. Canvas units are pixels of a 1280 x 720 frame.

export const FRAME = { width: 1280, height: 720 };
export const FLOOR_Y = 560;

// Colours from design/tasarim-dili.md (light theme): primary, primaryContainer, background, outline, textSecondary
export const COLOURS = {
  figure: '#2F5470',
  figureFar: '#8FA9BF',
  mat: '#DCE6EF',
  background: '#F4F6F8',
  floor: '#6B7A88',
  cue: '#495765',
};

// Body sizes, shared by every exercise
export const BODY = {
  headRadius: 38,
  torso: 230,
  upperArm: 120,
  forearm: 110,
  thigh: 175,
  shin: 165,
  foot: 62,
  limbWidth: 30,
  torsoWidth: 46,
};

export const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** Point at `length` from `from`, in direction `angleDeg` (0 = right, 90 = up). */
export function along(from, angleDeg, length) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: from.x + Math.cos(a) * length, y: from.y - Math.sin(a) * length };
}

/**
 * Two-bone inverse kinematics: the middle joint (knee, elbow) between `root` and `end` for bones `a` and `b`.
 * `bendUp` picks which of the two solutions: the one above the root-end line (a knee pointing up) or below.
 */
export function middleJoint(root, end, a, b, bendUp = true) {
  const dx = end.x - root.x;
  const dy = end.y - root.y;
  const d = Math.min(Math.hypot(dx, dy), a + b - 0.001);
  const along1 = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along1 * along1));
  const ux = dx / d;
  const uy = dy / d;
  const px = root.x + ux * along1;
  const py = root.y + uy * along1;
  const sign = bendUp ? 1 : -1;
  // Perpendicular (-uy, ux) points "up" on screen for a left-to-right bone
  return { x: px + sign * uy * h, y: py - sign * ux * h };
}

/** A tapered body part: a circle of radius ra at a, a circle of radius rb at b, joined by their outer tangents. */
function capsule(ctx, a, ra, b, rb) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  ctx.beginPath();
  if (d <= Math.abs(ra - rb)) {
    const big = ra >= rb ? { p: a, r: ra } : { p: b, r: rb };
    ctx.arc(big.p.x, big.p.y, big.r, 0, Math.PI * 2);
  } else {
    const ang = Math.atan2(dy, dx);
    const phi = Math.acos((ra - rb) / d);
    ctx.arc(a.x, a.y, ra, ang + phi, ang - phi + Math.PI * 2);
    ctx.arc(b.x, b.y, rb, ang - phi, ang + phi);
    ctx.closePath();
  }
  ctx.fill();
}

const mid = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

// Half widths (px) of the body parts at their joints: a slim adult, no gender marks
const R = {
  chest: 33, waist: 26, pelvis: 31, glute: 30,
  neck: 12,
  shoulderArm: 16, elbow: 12, wrist: 8, hand: 10,
  hipLeg: 25, knee: 16, calf: 18, ankle: 10, heel: 12, toe: 7,
};

function leg(ctx, hip, knee, ankle, toe) {
  capsule(ctx, hip, R.hipLeg, knee, R.knee);
  const calf = mid(knee, ankle, 0.3);
  capsule(ctx, knee, R.knee - 1, calf, R.calf);
  capsule(ctx, calf, R.calf, ankle, R.ankle);
  // Foot: heel just behind and below the ankle, then to the toes
  const dx = toe.x - ankle.x;
  const dy = toe.y - ankle.y;
  const len = Math.hypot(dx, dy) || 1;
  const heel = { x: ankle.x - (dx / len) * 10, y: ankle.y - (dy / len) * 10 + 4 };
  capsule(ctx, heel, R.heel, toe, R.toe);
}

function arm(ctx, shoulder, elbow, hand) {
  capsule(ctx, shoulder, R.shoulderArm, elbow, R.elbow);
  const wrist = mid(elbow, hand, 0.82);
  capsule(ctx, elbow, R.elbow, wrist, R.wrist);
  capsule(ctx, wrist, R.wrist, hand, R.hand);
}

/** Background, floor and mat. */
export function drawScene(ctx, mat = { x: 200, width: 820 }) {
  ctx.fillStyle = COLOURS.background;
  ctx.fillRect(0, 0, FRAME.width, FRAME.height);
  ctx.fillStyle = COLOURS.mat;
  ctx.beginPath();
  ctx.roundRect(mat.x, FLOOR_Y, mat.width, 16, 8);
  ctx.fill();
  ctx.strokeStyle = COLOURS.floor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(80, FLOOR_Y + 16);
  ctx.lineTo(FRAME.width - 80, FLOOR_Y + 16);
  ctx.stroke();
}

/**
 * Draws a figure from its joints. `far` limbs (the other arm and leg) are drawn first in a lighter colour, so a side
 * view still shows both sides. Every joint is { x, y }.
 */
export function drawFigure(ctx, j) {
  ctx.fillStyle = COLOURS.figureFar;
  if (j.farLeg) leg(ctx, j.hip, j.farLeg.knee, j.farLeg.ankle, j.farLeg.toe);
  if (j.farArm) arm(ctx, j.shoulder, j.farArm.elbow, j.farArm.hand);

  ctx.fillStyle = COLOURS.figure;
  // Torso: chest near the shoulders, narrower waist, then the pelvis; `j.front` is the chest side (1 = up on screen)
  const waist = mid(j.shoulder, j.hip, 0.62);
  const chest = mid(j.shoulder, j.hip, 0.18);
  capsule(ctx, j.shoulder, R.chest - 4, chest, R.chest);
  capsule(ctx, chest, R.chest, waist, R.waist);
  capsule(ctx, waist, R.waist, j.hip, R.pelvis);
  capsule(ctx, j.neck, R.neck, j.shoulder, R.neck + 2);
  // Head: a slightly long oval along the neck, with a small nose on the face side so the viewer sees where it faces
  const headAngle = Math.atan2(j.head.y - j.neck.y, j.head.x - j.neck.x);
  ctx.beginPath();
  ctx.ellipse(j.head.x, j.head.y, BODY.headRadius, BODY.headRadius - 5, headAngle, 0, Math.PI * 2);
  ctx.fill();
  if (j.nose) {
    ctx.beginPath();
    ctx.ellipse(j.nose.x, j.nose.y, 7, 9, headAngle, 0, Math.PI * 2);
    ctx.fill();
  }
  leg(ctx, j.hip, j.knee, j.ankle, j.toe);
  arm(ctx, j.shoulder, j.elbow, j.hand);
}

/** A small arrow that shows the direction of the movement (no text in the videos). */
export function drawCue(ctx, at, angleDeg, opacity) {
  if (opacity <= 0) return;
  const tip = along(at, angleDeg, 46);
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = COLOURS.cue;
  ctx.fillStyle = COLOURS.cue;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(at.x, at.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  const left = along(tip, angleDeg + 150, 20);
  const right = along(tip, angleDeg - 150, 20);
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(left.x, left.y);
  ctx.lineTo(right.x, right.y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}
