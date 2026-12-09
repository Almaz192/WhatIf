// What If 05 "No Sleep": agent C's helpers for the family-home shots (shotsC*.tsx): maths, expression swaps on a
// blink, person <-> world space, the poses (cradling the baby, sitting in the armchair, waving, the shh), lights.
import React from "react";
import type { ExprName } from "../../cast/face";
import type { PoseDef, IK } from "../../cast/rig";
import { LookRig } from "../../engine/rig";
import type { V3 } from "../../world/sleep/houseKit";

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const D2R = Math.PI / 180;
export const norm3 = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** direction from a subject toward a light (for LookRig sunWorld: the toon key on faces comes from there) */
export const toward = (from: V3, light: V3): V3 => norm3([light[0] - from[0], light[1] - from[1], light[2] - from[2]]);

/** switch expressions only on a blink: the eyes are closed around each switch frame */
export const exprSeq = (f: number, seq: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = seq[0][1], blink: number | undefined;
  for (let i = 1; i < seq.length; i++) {
    const [at, x] = seq[i];
    if (f >= at) e = x;
    if (Math.abs(f - at) < 3) blink = 1 - Math.abs(f - at) / 3;
  }
  return { expr: e, blink };
};
/** lip flap for a line: between f0 and f1 alternate `talk` with `rest` every 4 frames (no eye change: talk keeps the
 *  arch eyes; rest must be an arch-eyed face too) */
export const talkAt = (f: number, f0: number, f1: number, rest: ExprName): ExprName | null =>
  f >= f0 && f < f1 ? (Math.floor((f - f0) / 4) % 2 === 0 ? "talk" : rest) : null;

/** person space (origin P on the floor, facing yaw deg; +x = the person's left) <-> world */
export const toWorld = (P: V3, yaw: number, p: V3): V3 => { const a = yaw * D2R; return [P[0] + p[0] * Math.cos(a) + p[2] * Math.sin(a), P[1] + p[1], P[2] - p[0] * Math.sin(a) + p[2] * Math.cos(a)]; };
export const toPerson = (P: V3, yaw: number, w: V3): V3 => { const a = yaw * D2R, x = w[0] - P[0], z = w[2] - P[2]; return [x * Math.cos(a) - z * Math.sin(a), w[1] - P[1], x * Math.sin(a) + z * Math.cos(a)]; };
/** yaw (deg) that faces from a toward b on the floor */
export const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]) / D2R;

// ---------------------------------------------------------------- poses
/** standing, relaxed; `bend` 0..1 bends forward at the hips over a crib rail (knees soft) */
export const bendPose = (bend: number): PoseDef => ({
  pelvis: [26 * bend, 0, 0], spine: [2 + 30 * bend, 0, 0], neck: [6 * bend, 0, 0], head: [-1 + 10 * bend, 0, 0],
  hipL: [-6 * bend, 0, 3], hipR: [-6 * bend, 0, -3], knL: 6 + 10 * bend, knR: 6 + 10 * bend, ftL: -2 - 4 * bend, ftR: -2 - 4 * bend,
  root: [0, -0.02 * bend, -0.1 * bend],
});
/** sitting in a chair: thighs level, feet on the floor (leg IK), a tired slouch to one side (`lean` deg, + = to the
 *  person's right) */
export const sitPose = (lean = 0, slump = 0): PoseDef => ({
  root: [0, -0.27, 0], pelvis: [-8 - 4 * slump, 0, 0], spine: [12 + 6 * slump, 0, -lean * 0.6], neck: [6 + 4 * slump, 0, -lean * 0.3], head: [4, 0, -lean * 0.4],
  hipL: [-86, 0, 7], hipR: [-86, 0, -7],
  ikFL: { ankle: [0.15, 0.08, 0.46], pole: [0.25, 1.0, 1.2], yaw: 8 }, ikFR: { ankle: [-0.13, 0.08, 0.42], pole: [-0.25, 1.0, 1.2], yaw: 4 },
  shL: [4, 0, 10], elL: -30, shR: [4, 0, -10], elR: -30,
});
/** a wave: the hand beside the head, wagging; side 1 = left hand, -1 = right; u 0..1 how far up */
export const waveIK = (side: 1 | -1, u: number, t: number, scale = 1): IK => {
  const w = Math.sin(t * Math.PI * 2 * 1.7) * u;
  const rest: V3 = [side * 0.2, 0.86, 0.06], up: V3 = [side * (0.3 + 0.05 * w), 1.5 + 0.02 * w, 0.14];
  const h = lerp3(rest, up, u);
  return { hand: [h[0] * scale, h[1] * scale, h[2] * scale], pole: [side * 0.9, 0.6, -0.4], rot: [-10 * u, side * -20 * u, side * (-15 + 25 * w) * u] };
};

/** a night light rig: LookRig "night" without the sky background, the key (and the toon light on faces) from `keyDir`
 *  (world direction toward the source), warm or cool */
export const RoomRig: React.FC<{ keyDir: V3; target: V3; color: string; keyI: number; sky: string; ground: string; fillI: number; look?: "night" | "interior" | "golden"; shadow?: number }> = (p) => (
  <LookRig look={p.look ?? "night"} background={false} sunWorld={p.keyDir} target={p.target} shadowSize={p.shadow ?? 4} keyColor={p.color} keyI={p.keyI} sky={p.sky} ground={p.ground} fillI={p.fillI} fog={undefined} />
);
