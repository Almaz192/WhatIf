// What If 06 "No Spacesuit": agent A's shared helpers (v3: split out of shotsA.tsx, code unchanged): easings, expression
// swaps on a blink, person space, the safety cord to the hatch, the free-float state, the shot defaults.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { youHead, youPoint } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { PoseInput } from "../../cast/rig";
import { SPACE_GRADE } from "../../world/space/backdrop";
import { AIR, HATCH, WINCH } from "../../world/space/layout";
import { SafetyCord } from "./cast";

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const D2R = Math.PI / 180;
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
export const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) <= 1 ? 1 : Math.abs(f - at) === 2 ? 0.5 : undefined });   // 5 frames, 3 closed
/** several swaps in a row: [[frame, expr], ...] (the first entry's frame is ignored) */
export const exprSeq = (f: number, seq: [number, ExprName][]) => {
  for (let i = 1; i < seq.length; i++) if (Math.abs(f - seq[i][0]) < 3) return swap(f, seq[i][0], seq[i - 1][1], seq[i][1]);
  let cur = seq[0][1];
  for (let i = 1; i < seq.length; i++) if (f >= seq[i][0]) cur = seq[i][1];
  // natural blinks (both eyes) every ~2.8 s, skipped right next to an expression change
  const d = (f + 31) % 83, near = seq.some(([at], i) => i > 0 && Math.abs(f - at) < 8);
  return { expr: cur, blink: !near && d < 5 ? [0.5, 1, 1, 1, 0.5][d] : undefined };
};
export const mixHex = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, "0")}`;
};
/** world point -> person space of a <You position rotationY> */
export const toPerson = (w: V3, pos: V3, rotY: number): V3 => {
  const v = new THREE.Vector3(w[0] - pos[0], w[1] - pos[1], w[2] - pos[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY * D2R);
  return [v.x, v.y, v.z];
};
/** the cord: from the harness D-ring, out over the hatch rim, into the airlock to the winch */
export const cordFrom = (harness: THREE.Vector3, t: number, slack: number, out = 1) => (
  <SafetyCord from={harness} via={[[HATCH.cordExit[0] + 0.05 + 0.3 * out, HATCH.cordExit[1] - 0.05 * out, HATCH.cordExit[2] + 0.08 + 0.27 * out], HATCH.cordExit, [AIR.x + 0.25, -0.5, AIR.zOut - 0.4]]} to={[WINCH[0] + 0.12, WINCH[1] + 0.05, WINCH[2]]} slack={slack} bend={[0.25, -0.35, 1]} t={t} />
);

/** v3 opening: the cord from the harness to the hatch: one free arc outside to the hatch rim, then a straight run to the
 *  winch inside (so it always meets the hatch at the same point). slack 0 = taut; bend = which way the loop drifts */
export const CORD_EXIT: V3 = [AIR.x + 0.3, -0.36, HATCH.center[2] + 0.02];
export const openCord = (harness: THREE.Vector3, t: number, slack: number, bend: V3 = [0.6, -0.5, 0.8], radius = 0.011) => (
  <>
    <SafetyCord from={harness} to={CORD_EXIT} slack={slack} bend={bend} t={t} radius={radius} />
    <SafetyCord from={CORD_EXIT} to={[WINCH[0] + 0.12, WINCH[1] + 0.05, WINCH[2]]} slack={0} t={t} radius={radius} segments={24} />
  </>
);
/** both eyes: only the designed two-eye blinks (no second automatic blink on top) */
export const eyes = (f: number, seq: [number, ExprName][]) => { const e = exprSeq(f, seq); return { expr: e.expr, blink: e.blink ?? 0 }; };

export const FREE_POS: V3 = [5.0, -0.95, 7.0];
export const freeBase = (f: number, rot: number, look?: [number, number, number?]) => {
  const t = f / 30;
  const pos: V3 = [FREE_POS[0] + 0.03 * Math.sin(t * 0.6), FREE_POS[1] + 0.03 * Math.sin(t * 0.5 + 1), FREE_POS[2] + 0.02 * Math.sin(t * 0.4 + 2)];
  return { pose: "float" as PoseInput, t, position: pos, rotationY: rot + 2 * Math.sin(t * 0.35), look };
};
export const spaceShot = (o: Partial<Shot> & Pick<Shot, "id" | "from" | "to" | "cam" | "scene">): Shot => ({ look: "day", grade: SPACE_GRADE, ink: false, bloom: 0.7, fov: 40, ...o });

export const freeHead = (f: number, rot: number) => { const h = youHead(freeBase(f, rot)); return [h.x, h.y, h.z] as V3; };
export const freeChest = (f: number, rot: number) => { const h = youPoint(freeBase(f, rot), "spine", [0, 0.12, 0]); return [h.x, h.y, h.z] as V3; };
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
