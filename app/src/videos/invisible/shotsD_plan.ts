// What If 02 "Invisible", segment 4 (Area 51): beats, poses and per-frame states of the hero, the guards and the
// aliens (pure functions of the frame, so cameras and props can ask where anyone is). Owner: agent D.
import * as THREE from "three";
import { SEG, W } from "./timeline";
import { POSES } from "../../cast/rig";
import type { PoseDef, PoseInput, V3 as RV3 } from "../../cast/rig";
import { EXPRS } from "../../cast/face";
import type { ExprName } from "../../cast/face";
import { YOU, youPoint } from "../../cast/You";
import type { YouSpec } from "../../cast/You";
import { alienHead, aimGoal, alienGunTip } from "../../cast/aliens";
import type { AlienName, AlienProps } from "../../cast/aliens";
import { DESERT } from "../../world/inv/area51";
import { BASE } from "../../world/inv/area51_base";
import { TABLE, RIG, RIG_STAND, CORR, ROOM, DOOR } from "../../world/inv/area51_lab";
const ROOM_Z = ROOM.z, DOOR_CY = DOOR.cy, DOOR_R = DOOR.r;

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** 0 -> 1 -> 0 bump with soft edges */
export const bump = (f: number, a: number, b: number, c: number, d: number) => ss(a, b, f) * (1 - ss(c, d, f));

// ---------------------------------------------------------------- shots and beats (absolute frames)
export const S = {
  base: SEG.area, gate: 915, guards: 968, lift: 1030, door: 1092, room: 1152, turn: 1210, terror: 1252, ots: 1300, hands: 1398, run: 1436, end: SEG.finale,
};
export const B = {
  duck: 946,                 // under the barrier arm (centre)
  sneeze: 1003,              // "guard after guard": the last guard (nearest the lens) sneezes in his face, he freezes
  unfreeze: 1019,
  liftStop: 1088,            // the lift settles at the bottom ("underground")
  door0: 1100, door1: 1128,  // "the last door opens...": the round door rolls aside
  gulp: 1136,                // "and inside,"
  zap1: 1166, zap2: 1190,    // the probe zaps the specimen (test pulses)
  turn: W.turn,              // "They all TURN": every head at once
  heat0: W.heat - 8, heat1: W.heat + 4,   // into the heat view ("They see HEAT")
  raise: 1412,               // "like a light bulb": they raise their blasters (charge-up whine)
  alarm: 1424,               // the red alarm beacon starts over the door
  close0: 1458, close1: 1472, // the round door rolls shut ever faster behind him and SLAMS on close1
};

// ---------------------------------------------------------------- expressions (extra drawings from the face kit's parts)
type FaceSpec = { eye: string; brow: string; mouth: string; blush: number; look?: [number, number] };
const X = EXPRS as unknown as Record<string, FaceSpec>;
X.dSly ??= { eye: "half", brow: "curious", mouth: "smile", blush: 0.9 };          // pleased with himself
X.dNervous ??= { eye: "kid", brow: "worried", mouth: "grin", blush: 1.1 };        // a nervous smile
X.dGulp ??= { eye: "kid", brow: "worried", mouth: "line", blush: 0.5, look: [0.8, -1.5] };
X.dSneeze ??= { eye: "closed", brow: "worried", mouth: "small", blush: 0.9 };
X.dAh ??= { eye: "half", brow: "shock", mouth: "gasp", blush: 0.8 };
export const EX = { sly: "dSly", nervous: "dNervous", gulp: "dGulp", sneeze: "dSneeze", ah: "dAh" } as unknown as Record<string, ExprName>;

// ---------------------------------------------------------------- the hero
/** the hero in the heat view: the iron palette as print colours (skin white-hot, clothes cooler, shoes coolest) */
export const HOT: YouSpec = { ...YOU, skin: "#fffbe8", hair: "#ffb347", hairDots: "#f07a24", hoodie: "#ffe066", jeans: "#ff9a2e", shoe: "#ff5a3a", sole: "#c2306a", accent: "#ff8a2a" };
export type HeroState = { pose: PoseInput; t: number; pos: V3; rotY: number; expr: ExprName | [ExprName, ExprName, number]; look?: [number, number, number?]; blink?: number };

const S_ = Math.sin, C_ = Math.cos, TAU = Math.PI * 2;
/** tiptoe sneak cycle (t s): knees bent, high careful steps on the toes, hunched, hands up like paws */
export const SNEAK_PERIOD = 0.84, SNEAK_SPEED = 1.0;
export const sneak = (t: number): PoseDef => {
  const p = (TAU * t) / SNEAK_PERIOD;
  const hl = -26 * S_(p) - 10, hr = 26 * S_(p) - 10;
  const kl = 26 + 52 * Math.max(0, C_(p)) ** 1.4, kr = 26 + 52 * Math.max(0, -C_(p)) ** 1.4;
  return {
    root: [0, -0.06 + 0.025 * Math.abs(C_(p)), 0],
    pelvis: [10, 5 * S_(p), 0], spine: [14, -6 * S_(p), 0], neck: [-6, 2 * S_(p), 0], head: [-16, 0, 0],
    hipL: [hl, 0, 3], knL: kl, ftL: -0.5 * (hl + kl) + 32, hipR: [hr, 0, -3], knR: kr, ftR: -0.5 * (hr + kr) + 32,
    ikL: { hand: [0.15, 0.2 + 0.02 * S_(p), 0.27], pole: [0.6, -0.2, -0.2], space: "chest", rot: [70, 0, 0] },
    ikR: { hand: [-0.15, 0.2 - 0.02 * S_(p), 0.27], pole: [-0.6, -0.2, -0.2], space: "chest", rot: [70, 0, 0] },
  };
};
/** the walk with a duck under the barrier blended in by w (trunk folds, knees bend, the head stays up) */
const duckWalk = (t: number, w: number): PoseDef => {
  const d = POSES.walk(t) as PoseDef;
  const add = (v: RV3 | number | undefined, o: RV3): RV3 => { const a: RV3 = typeof v === "number" ? [v, 0, 0] : v ?? [0, 0, 0]; return [a[0] + o[0], a[1] + o[1], a[2] + o[2]]; };
  const r = (d.root ?? [0, 0, 0]) as RV3;
  return {
    ...d, root: [r[0], r[1] - 0.3 * w, r[2] - 0.05 * w],
    pelvis: add(d.pelvis, [42 * w, 0, 0]), spine: add(d.spine, [26 * w, 0, 0]), neck: add(d.neck, [-22 * w, 0, 0]), head: add(d.head, [-30 * w, 0, 0]),
    hipL: add(d.hipL, [-34 * w, 0, 0]), hipR: add(d.hipR, [-34 * w, 0, 0]),
    knL: (d.knL as number) + 44 * w, knR: (d.knR as number) + 44 * w,
    ftL: (d.ftL as number) - 6 * w, ftR: (d.ftR as number) - 6 * w,
    shL: add(d.shL, [-18 * w, 0, 6 * w]), shR: add(d.shR, [-18 * w, 0, -6 * w]),
  };
};
/** standing with the right hand on the lift rail (person space goal) and the left hand at the chest */
const railHold: PoseDef = {
  ...(POSES.stand as PoseDef),
  ikR: { hand: [-0.52, 1.02, 0.08], pole: [-0.9, 0.8, -0.5], rot: [-10, 0, -20] },
  ikL: { hand: [0.02, 0.24, 0.2], pole: [0.6, -0.3, 0.3], space: "chest", rot: [0, -70, 0] },
};
/** waving a hand slowly in front of the face ("can you see me?"), t s */
const waveTest = (t: number): PoseDef => ({
  ...(POSES.stand as PoseDef), spine: [3, 0, 0], head: [-4, 0, 0],
  ikR: { hand: [-0.08 + 0.16 * S_(TAU * 0.8 * t), 0.4, 0.42], pole: [-0.8, -0.4, 0.0], space: "chest", rot: [-15, 0, 18 * S_(TAU * 0.8 * t)] },
  ikL: { hand: [0.1, 0.1, 0.22], pole: [0.6, -0.3, 0.2], space: "chest", rot: [0, -50, 0] },
});
/** both hands up in front of the face, palms toward him (looking at his glowing hands) */
const handsLook = (t: number): PoseDef => ({
  ...(POSES.stand as PoseDef), spine: [4, 0, 0], neck: [10, 0, 0], head: [8, 0, 0], root: [0, 0.004 * S_(TAU * 0.5 * t), 0],
  ikL: { hand: [0.13 + 0.012 * S_(TAU * 0.7 * t), 0.17, 0.36], pole: [0.7, -0.4, -0.1], space: "chest", rot: [-50, 30, 0] },
  ikR: { hand: [-0.13 - 0.012 * S_(TAU * 0.7 * t + 1), 0.17, 0.36], pole: [-0.7, -0.4, -0.1], space: "chest", rot: [-50, -30, 0] },
});

/** where the hero is and what he does on frame f */
export type Leg = "gate" | "guards" | "lift";
/** `at` pins the desert / lift legs for the outgoing shot of a dissolve (both shots render the same frames) */
export function heroD(f: number, at?: Leg): HeroState {
  const t = f / 30;
  const leg: Leg | null = at ?? (f < S.guards ? "gate" : f < S.lift ? "guards" : f < S.door ? "lift" : null);
  if (leg === "gate") { // the gate: walks in, ducks under the barrier arm, slows to a stop inside and looks round, sly
    const v = 1.22 / 30, f0 = B.duck + 10, T = 18;           // walking speed (m / frame); slows to a stop over T frames
    const u = clamp01((f - f0) / T);
    const d = v * (Math.min(f, f0) - B.duck) + (f > f0 ? v * T * (u - u ** 3 + u ** 4 / 2) : 0);
    const z = 0.12 - d, tw = (d + 40) / 1.22;                // the walk cycle follows the distance (no foot sliding)
    const w = bump(f, B.duck - 18, B.duck - 8, B.duck + 8, B.duck + 17);
    const stop = ss(f0 + 2, f0 + T, f), peek = ss(f0 + T - 4, f0 + T + 10, f);
    const pose: PoseInput = [{ pose: duckWalk(tw, w) }, { pose: "stand", w: stop }];
    return { pose, t, pos: [0.12, 0, z], rotY: 180, expr: EX.sly, look: [-18 * peek, lerp(14, 0, ss(S.gate, B.duck - 20, f)) + 10 * w - 4 * peek, 0] };
  }
  if (leg === "guards") { // the guards: tiptoeing past them, the sneeze, a freeze, on again
    const moving = Math.min(f, B.sneeze) - S.guards + Math.max(0, f - B.unfreeze);
    const tt = moving / 30;
    const x = -2.53 - SNEAK_SPEED * tt;
    const frozen = f >= B.sneeze && f < B.unfreeze;
    const flinch = bump(f, B.sneeze, B.sneeze + 3, B.unfreeze - 6, B.unfreeze);
    const e: HeroState["expr"] = f < B.sneeze ? EX.sly : f < B.unfreeze + 4 ? "scared" : "ohno";
    return { pose: sneak(tt), t: frozen ? B.sneeze / 30 : t, pos: [x, 0, DESERT.guardZ + 0.78], rotY: -90, expr: e, look: [8 * flinch, 4 * flinch, -6 * flinch] };
  }
  if (leg === "lift") { // the lift: hand on the rail, looks up at the lamps rushing past, then down ("uh-oh")
    const up = bump(f, S.lift, S.lift + 8, 1060, 1072);
    return { pose: railHold, t, pos: [-1.25, 0, -0.35], rotY: 6, expr: f < 1062 ? "wonder" : "ohno", look: [lerp(10, -6, ss(1040, 1075, f)), lerp(-8, 24, up), 0] };
  }
  if (f < S.turn) { // the round door opens on him; he gulps; (the room reveal does not show him)
    const g = bump(f, B.gulp, B.gulp + 3, B.gulp + 7, B.gulp + 12);
    const e: HeroState["expr"] = f < B.door0 + 10 ? "curious" : f < B.gulp - 2 ? "wonder" : EX.gulp;
    return { pose: [{ pose: "stand" }, { pose: "amazed", w: 0.35 * ss(B.door0, B.door1, f) }], t, pos: f < S.room ? [0.05, 0, 6.1] : [0, 0, 3.6], rotY: 180, expr: e, look: [0, 4 - 10 * g, 0] };
  }
  if (f < S.ots) { // they turn: terror; step back; "oh no"
    const e: HeroState["expr"] = f < 1276 ? "scared" : "ohno";
    return { pose: [{ pose: "stepBack" }, { pose: "ohNo", w: ss(1270, 1286, f) }], t, pos: [0, 0, 3.6], rotY: 180, expr: e };
  }
  if (f < S.hands) { // "can you see me?": a slow wave in front of his face; then the heat view: he looks down at himself
    const down = ss(B.heat1 + 4, B.heat1 + 20, f);
    const e: HeroState["expr"] = f < 1318 ? "curious" : f < B.heat1 + 6 ? "ohno" : "gasp";
    return { pose: [{ pose: waveTest(t) }, { pose: "gasp", w: down }], t, pos: [0, 0, 3.6], rotY: 180, expr: e, look: [0, -16 * down, 0] };
  }
  if (f < S.run) { // the glowing hands, a nervous smile; then they raise their blasters: he looks up, terrified, backs off
    const up = ss(B.raise + 2, B.raise + 10, f), back = ss(B.raise + 12, S.run, f);
    const e: HeroState["expr"] = f < B.raise + 4 ? EX.nervous : "scared";
    return { pose: [{ pose: handsLook(t) }, { pose: "stepBack", w: 0.35 * up + 0.65 * back }], t, pos: [0, 0, 3.6 + 0.12 * back], rotY: 180, expr: e, look: [0, lerp(-13, 6, up), 0] };
  }
  // the run: a flinch at the first bolt, he spins round and sprints out through the round door and down the corridor
  // toward the lens; a glance back over his shoulder after the door slams
  const spin = ss(S.run + 1, S.run + 7, f);
  const z = 3.72 + runDist(f);
  const glance = bump(f, B.close1 + 1, B.close1 + 5, B.close1 + 9, B.close1 + 14);
  return {
    pose: [{ pose: "flinch" }, { pose: "run", w: ss(S.run + 3, S.run + 9, f) }], t, pos: [0.05, 0, z], rotY: lerp(180, 0, spin),
    expr: f < S.run + 8 ? "scared" : glance > 0.3 ? "ohno" : "scared", look: [-48 * glance, 4 * glance, 0],
  };
}
/** run distance (m) from S.run: accelerates to RUN_V over 10 frames */
export const RUN_V = 0.12;
export function runDist(f: number) {
  const a = S.run + 2, b = S.run + 12;
  if (f <= a) return 0;
  const u = (f - a) / (b - a);
  return u < 1 ? RUN_V * (b - a) * (u ** 3 - u ** 4 / 2) : RUN_V * ((b - a) / 2 + (f - b));
}
export const heroHead = (f: number, at?: Leg): V3 => { const h = heroD(f, at); return youPoint({ pose: h.pose, t: h.t, position: h.pos, rotationY: h.rotY, look: h.look }, "head", [0, 0.18, 0.04]).toArray() as V3; };
export const heroHand = (f: number, side: 1 | -1): V3 => { const h = heroD(f); return youPoint({ pose: h.pose, t: h.t, position: h.pos, rotationY: h.rotY, look: h.look }, side > 0 ? "haL" : "haR", [0, -0.07, 0.02]).toArray() as V3; };
export const heroChest = (f: number): V3 => { const h = heroD(f); return youPoint({ pose: h.pose, t: h.t, position: h.pos, rotationY: h.rotY }, "spine", [0, 0.2, 0]).toArray() as V3; };

// ---------------------------------------------------------------- guards
const guardSpec = (skin: string, hair: string, k: number): YouSpec => ({
  ...YOU, skin, hair, hairDots: "#1a120c", hairStyle: "cap", cap: k % 2 ? "#5b5f34" : "#626436", top: "jacket", hoodie: k % 2 ? "#5f6238" : "#666a3c", top2: "#8a7c52",
  jeans: "#585a34", shoe: "#3a2a1e", sole: "#24180f", accent: "#3a2a1e", glasses: k === 2 ? "#1d1a18" : undefined, beard: k === 4 ? "#2e2420" : undefined, build: 1.06 + 0.03 * (k % 2), height: 1.0 + 0.02 * (k % 3),
});
const SKINS = ["#e8b088", "#8a5a3c", "#f0c0a0", "#c98c5d", "#b47a52", "#6e4630", "#f1c6a2", "#a8704a"];
const HAIRS = ["#3a2722", "#1a1210", "#6b4a2a", "#2e2420", "#1d1512", "#120c0a", "#4a3020", "#24180f"];
/** the guard formation: the front rank (5, the last one nearest the lens sneezes) + two ranks behind (draft 2) */
export const RANKS = { z: [DESERT.guardZ, DESERT.guardZ - 1.15, DESERT.guardZ - 2.3], x0: [1.25, 1.9, 1.25], n: [5, 6, 6], dx: 1.25 };
export const GUARDS: YouSpec[] = RANKS.n.flatMap((n, r) => Array.from({ length: n }, (_, k) => {
  const i = r * 7 + k;
  return guardSpec(SKINS[(i * 3) % 8], HAIRS[(i * 5) % 8], r === 0 ? k : i);
}));
const guardSlot = (i: number): [number, number] => { let r = 0; while (i >= RANKS.n[r]) { i -= RANKS.n[r]; r++; } return [r, i]; };
/** the two guards at the gate (D1) and the jeep driver */
export const GATE_GUARDS: YouSpec[] = [guardSpec("#c98c5d", "#2e2420", 1), guardSpec("#f0c0a0", "#3a2722", 4)];
export const DRIVER: YouSpec = guardSpec("#b47a52", "#1d1512", 3);
/** parade rest: feet apart, hands clasped behind the back */
const paradeRest: PoseDef = {
  ...(POSES.stand as PoseDef), hipL: [0, 0, 6], hipR: [0, 0, -6], spine: [-2, 0, 0], head: [-2, 0, 0],
  ikL: { hand: [0.05, -0.02, -0.2], pole: [0.6, 0.0, -0.6], space: "chest", rot: [0, 40, 0] },
  ikR: { hand: [-0.05, -0.04, -0.2], pole: [-0.6, 0.0, -0.6], space: "chest", rot: [0, -40, 0] },
};
/** the sneeze: "ah..." (head back, chest up) -> "CHOO" (head and shoulders jerk forward, hand to the mouth) -> sniff */
const sneezePose = (f: number): PoseDef => {
  const ah = bump(f, B.sneeze - 14, B.sneeze - 4, B.sneeze - 1, B.sneeze + 1);
  const choo = bump(f, B.sneeze - 1, B.sneeze + 1, B.sneeze + 6, B.sneeze + 14);
  const hand = bump(f, B.sneeze - 5, B.sneeze, B.sneeze + 9, B.sneeze + 18);
  const base = paradeRest;
  return {
    ...base, spine: [-2 - 8 * ah + 14 * choo, 0, 0], neck: [-12 * ah + 16 * choo, 0, 0], head: [-2 - 16 * ah + 18 * choo, 0, 0], pelvis: [4 * choo, 0, 0],
    ikR: hand > 0.01 ? { hand: lerp3([-0.05, -0.04, -0.2], [-0.02, 0.5, 0.2], hand), pole: [-0.6, -0.2, 0.1], space: "chest", rot: [-40 * hand, 40 * hand, 0] } : base.ikR,
  };
};
export type GuardState = { pose: PoseInput; t: number; pos: V3; rotY: number; expr: ExprName; look: [number, number, number?] };
export const guardD = (i: number, f: number): GuardState => {
  const [r, k] = guardSlot(i);
  const pos: V3 = [RANKS.x0[r] - k * RANKS.dx, 0, RANKS.z[r]];
  const t = f / 30 + i * 1.3;
  const idle = 2.5 * Math.sin(t * 0.6 + i);       // tiny head drift: always straight ahead, never at him
  if (r > 0) return { pose: paradeRest, t, pos, rotY: 0, expr: (i % 3) ? "neutral" : "determined", look: [idle, 0, 0] };
  if (i === 4) {
    const e: ExprName = f < B.sneeze - 12 ? "neutral" : f < B.sneeze ? EX.ah : f < B.sneeze + 12 ? EX.sneeze : "neutral";
    return { pose: sneezePose(f), t, pos, rotY: 0, expr: e, look: [idle * 0.3, 0, 0] };
  }
  return { pose: paradeRest, t, pos, rotY: 0, expr: i === 1 ? "determined" : "neutral", look: [idle, 0, 0] };
};

/** the gate guards: parade rest facing the desert (+z); heads follow the jet as it roars in over the gate */
export const gateGuardD = (i: number, f: number): GuardState => {
  const p = BASE.gateGuards[i];
  const up = bump(f, 924 + i * 2, 933, 944, 958);
  return { pose: paradeRest, t: f / 30 + i, pos: p, rotY: i ? 8 : -6, expr: up > 0.4 ? "wonder" : "neutral", look: [(i ? -6 : 6) * up, 26 * up, 0] };
};
/** a squad jogging in two files across the apron (D1a): [position, t] of soldier k (0..5) */
export const SQUAD: YouSpec[] = [0, 1, 2, 3, 4, 5].map((k) => guardSpec(SKINS[(k * 5 + 1) % 8], HAIRS[(k * 3 + 2) % 8], k + 2));
export const squadD = (k: number, f: number): { pos: V3; t: number } => {
  const file = k % 2, row = Math.floor(k / 2), d = 2.2 * (f - 871) / 30;
  return { pos: [9.8 + file * 0.9, 0, -35.5 + d + row * 1.35], t: d / 2.2 };
};
/** the jeep driver: seated, hands on the wheel (person space, the jeep's seat) */
export const driverPose: PoseDef = {
  ...(POSES.stand as PoseDef), hipL: [-86, 0, 4], hipR: [-86, 0, -4], knL: 84, knR: 84, ftL: 4, ftR: 4, spine: [-4, 0, 0], head: [2, 0, 0],
  ikL: { hand: [0.14, 1.06, 0.36], pole: [0.8, 0.6, -0.4], rot: [-60, 0, 0] },
  ikR: { hand: [-0.12, 1.08, 0.36], pole: [-0.8, 0.6, -0.4], rot: [-60, 0, 0] },
};

// ---------------------------------------------------------------- aliens (draft 2: stern scientists testing a specimen)
export type AlienStand = { name: AlienName; a: number; armour: boolean; scanner: boolean; pre?: V3; go?: V3 };
/** where they stand round the test rig (`a` = angle from +z round TABLE, 0 = toward the door), and where four of them
 *  advance to after the light bulb (`go`, by the round door); the boss and kit stay at the rig */
export const STANDS: AlienStand[] = [
  { name: "bo", a: 2.62, armour: true, scanner: true },
  { name: "pip", a: 1.62, armour: false, scanner: true, go: [0.95, 0, 2.5] },
  { name: "ula", a: -1.62, armour: false, scanner: true, go: [-0.95, 0, 2.5] },
  { name: "zed", a: 0.5, armour: true, scanner: false, pre: [0.5, 0, 1.15], go: [0.3, 0, 3.0] },
  { name: "mo", a: -0.5, armour: true, scanner: false, pre: [-0.5, 0, 1.15], go: [-0.3, 0, 3.0] },
  { name: "kit", a: -2.62, armour: true, scanner: false },
];
export const AL = { bo: 0, pip: 1, ula: 2, zed: 3, mo: 4, kit: 5 } as const;
const standPos = (a: number): V3 => [TABLE[0] + Math.sin(a) * RIG_STAND, 0, TABLE[2] + Math.cos(a) * RIG_STAND];
const yawTo = (a: V3, b: V3) => (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI;
const wrapDeg = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const lerpAng = (a: number, b: number, t: number) => a + wrapDeg(b - a) * t;
const dist2 = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[2] - a[2]);
/** the advance after the light bulb: eases in, walks at v (m / frame), settles softly at the end of the path; the two
 *  guards nearest the door already step toward him (`pre`) while he is frozen in terror (off screen) */
export const ADV = { f0: 1414, v: 0.045, acc: 8 };
export const PRE = { f0: 1262, f1: 1292 };
function travel(f: number, L: number) {
  const { f0, v, acc } = ADV;
  if (f <= f0) return 0;
  const u = (f - f0) / acc;
  const raw = u < 1 ? v * acc * (u ** 3 - u ** 4 / 2) : v * (acc / 2 + (f - f0 - acc));
  const h = v * 5;
  return raw <= L - h ? raw : L - h * Math.exp(-(raw - (L - h)) / h);
}
/** where alien i stands and faces on frame f, and its step cycle */
export function alienPlace(i: number, f: number) {
  const s = STANDS[i], p0 = standPos(s.a), rot0 = (s.a * 180) / Math.PI + 180;
  const turnK = ss(B.turn + 2, B.turn + 16, f);
  let pos = p0, rotY = lerpAng(rot0, yawTo(p0, [0, 0, 3.6]), 0.6 * turnK);
  let walk = turnK * 0.9, stride = 0.55 * bump(f, B.turn + 1, B.turn + 4, B.turn + 13, B.turn + 18);   // a shuffle round
  let p1 = p0;
  if (s.pre) {
    const k = ss(PRE.f0, PRE.f1, f), Lp = dist2(p0, s.pre);
    pos = p1 = lerp3(p0, s.pre, k);
    rotY = lerpAng(rotY, yawTo(p0, [0, 0, 3.6]), 0.4 * k);
    walk += (Lp * k) / 0.42;
    stride = Math.max(stride, bump(f, PRE.f0, PRE.f0 + 5, PRE.f1 - 6, PRE.f1));
  }
  if (s.go) {
    const L = dist2(p1, s.go), d = travel(f, L);
    pos = lerp3(p1, s.go, d / L);
    rotY = lerpAng(rotY, yawTo(p1, s.go), ss(ADV.f0 - 4, ADV.f0 + 8, f));
    walk += d / 0.42;
    stride = Math.max(stride, clamp01((L - d) / 0.1) * ss(ADV.f0, ADV.f0 + 6, f));
  }
  return { pos, rotY, walk, stride };
}
/** the yaw / pitch (deg) an alien needs to look at world point q: split between the upper body and the head */
function aimAt(base: { pos: V3; rotY: number }, name: AlienName, q: V3) {
  const h = alienHead({ spec: name, position: base.pos, rotationY: base.rotY, seat: null });
  const d = new THREE.Vector3(q[0] - h[0], q[1] - h[1], q[2] - h[2]);
  const r = (base.rotY * Math.PI) / 180;
  const lx = d.x * Math.cos(r) - d.z * Math.sin(r), lz = d.x * Math.sin(r) + d.z * Math.cos(r);
  const yaw = wrapDeg((Math.atan2(lx, lz) * 180) / Math.PI);
  const pitch = (Math.atan2(d.y, Math.hypot(lx, lz)) * 180) / Math.PI;
  const turn = Math.abs(yaw) > 35 ? Math.sign(yaw) * Math.min(75, (Math.abs(yaw) - 25) * 0.75) : 0;
  return { turn, yaw: Math.max(-80, Math.min(80, yaw - turn)), pitch: Math.max(-30, Math.min(35, pitch)) };
}
/** the probe's test zaps into the specimen (0..1) */
export const zapAt = (f: number) => Math.max(bump(f, B.zap1 - 2, B.zap1, B.zap1 + 5, B.zap1 + 11), bump(f, B.zap2 - 2, B.zap2, B.zap2 + 5, B.zap2 + 11));

// ---------------- the bolts (the chase): each leaves a shooter's emitter on f0 toward its `aim` point and flies on until
// it hits something: the round tunnel through the door wall, or a corridor wall / the ceiling; sparks there. They hit
// near the door, behind or well beside him: nothing ever crosses the hero.
export type BoltPlan = { f0: number; who: number; aim: V3 };
export const BOLT_V = 0.95;                       // m / frame
export const BOLT_PLAN: BoltPlan[] = [
  { f0: 1440, who: AL.mo, aim: [-1.5, 1.55, 6.6] },      // flies past him (still in the room) down the corridor
  { f0: 1446, who: AL.zed, aim: [0.78, 2.15, 4.35] },    // the tunnel, over his right shoulder
  { f0: 1451, who: AL.pip, aim: [0.45, 2.7, 5.6] },
  { f0: 1456, who: AL.mo, aim: [-1.0, 1.92, 4.5] },
  { f0: 1461, who: AL.zed, aim: [0.3, 2.7, 5.4] },
  { f0: 1466, who: AL.zed, aim: [1.5, 1.6, 6.2] },
];
export type Bolt = { f0: number; from: V3; to: V3; n: V3; fHit: number };
const TUN = { z0: ROOM_Z, z1: ROOM_Z + 0.5, cy: DOOR_CY, r: DOOR_R };
/** the first surface a bolt from p along dir hits: the round tunnel (z0..z1) or the corridor walls / ceiling / floor */
export function labHit(p: THREE.Vector3, dir: THREE.Vector3): { to: V3; n: V3 } {
  const at = (t: number) => p.clone().addScaledVector(dir, t);
  // the tunnel: |(x, y - cy)| = r, exiting root
  const a = dir.x ** 2 + dir.y ** 2, b = 2 * (p.x * dir.x + (p.y - TUN.cy) * dir.y), c = p.x ** 2 + (p.y - TUN.cy) ** 2 - TUN.r ** 2;
  const disc = b * b - 4 * a * c;
  if (a > 1e-9 && disc > 0) {
    const t = (-b + Math.sqrt(disc)) / (2 * a), q = at(t);
    if (t > 0 && q.z >= TUN.z0 && q.z <= TUN.z1) return { to: q.toArray() as V3, n: new THREE.Vector3(-q.x, TUN.cy - q.y, 0).normalize().toArray() as V3 };
  }
  let best = 1e9, n: V3 = [0, 0, -1];
  const W_ = CORR.w - 0.005, H_ = CORR.h - 0.005;
  if (dir.x > 1e-6) { const t = (W_ - p.x) / dir.x; if (t < best) { best = t; n = [-1, 0, 0]; } }
  if (dir.x < -1e-6) { const t = (-W_ - p.x) / dir.x; if (t < best) { best = t; n = [1, 0, 0]; } }
  if (dir.y > 1e-6) { const t = (H_ - p.y) / dir.y; if (t < best) { best = t; n = [0, -1, 0]; } }
  if (dir.y < -1e-6) { const t = (0.005 - p.y) / dir.y; if (t < best) { best = t; n = [0, 1, 0]; } }
  return { to: at(best).toArray() as V3, n };
}
let _bolts: Bolt[] | null = null;
export function bolts(): Bolt[] {
  if (_bolts) return _bolts;
  _bolts = BOLT_PLAN.map((b) => {
    const from = alienGunTip(alienD(b.who, b.f0)), P = new THREE.Vector3(...from);
    const { to, n } = labHit(P, new THREE.Vector3(...b.aim).sub(P).normalize());
    return { f0: b.f0, from, to, n, fHit: b.f0 + new THREE.Vector3(...to).distanceTo(P) / BOLT_V };
  });
  return _bolts;
}

/** each alien on frame f: watching the test -> all heads snap round at once to the hero -> glaring; on the light bulb
 *  they raise their blasters, four of them advance; in the chase the shooters fire through the door. `heat`: palette */
export function alienD(i: number, f: number, heat = 0): AlienProps {
  const s = STANDS[i], pl = alienPlace(i, f), t = f / 30 + i * 0.77;
  const base = { pos: pl.pos, rotY: pl.rotY };
  const hero = heroHead(f);
  const aim = aimAt(base, s.name, hero);
  // before the turn: eyes on the specimen (the boss reads his scanner between the zaps)
  const specimen: V3 = [TABLE[0], RIG.spec, TABLE[2]];
  const zap = zapAt(f);
  let pre = aimAt(base, s.name, specimen);
  if (s.name === "bo") pre = { turn: 0, yaw: lerp(-10, pre.yaw, ss(1160, 1166, f)), pitch: lerp(-28, pre.pitch, Math.max(ss(1160, 1166, f) * (1 - ss(1176, 1184, f)), ss(1184, 1190, f))) };
  if (s.name === "pip") pre = { ...pre, yaw: pre.yaw + 14 * bump(f, 1172, 1178, 1184, 1190) };     // a glance at bo
  const k = ss(B.turn, B.turn + 5, f);                                  // the synchronized snap turn
  const after = f - B.turn;
  const swayDir = Math.sign(aim.yaw + aim.turn - pre.yaw) || 1;
  const sway = after >= 0 ? -swayDir * 26 * Math.exp(-after / 6) * Math.cos(after * 0.8) : 0;
  // follow the hero's waving hand a little (head roll / yaw) in their point-of-view shot
  const follow = f >= S.ots && f < B.heat1 ? 6 * Math.sin(TAU * 0.9 * (f / 30)) * ss(S.ots, S.ots + 10, f) : 0;
  const startle = bump(f, B.turn, B.turn + 3, B.turn + 16, B.turn + 34);
  const stern = Math.min(1, (0.78 + 0.22 * ss(B.turn + 20, B.turn + 40, f)) * (1 - 0.75 * startle) + 0.3 * ss(B.raise - 4, B.raise + 4, f));
  const p: AlienProps = {
    spec: s.name, position: pl.pos, rotationY: pl.rotY, seat: null, t, walk: pl.walk, stride: pl.stride,
    turn: lerp(pre.turn, aim.turn, k), lean: 5 * (1 - k) + 6 * zap * (1 - k) + 4 * pl.stride * ss(ADV.f0, ADV.f0 + 6, f),
    look: [lerp(pre.yaw, aim.yaw, k) + follow * 0.6, lerp(pre.pitch, aim.pitch, k), follow * 0.8],
    gaze: k > 0.5 ? hero : specimen, wide: 0.85 * startle + 0.3 * zap * (1 - k), stern,
    mouth: startle > 0.45 ? "o" : "frown", sway, thermal: heat, armour: s.armour, scanner: s.scanner,
    light: heat > 0 ? { gain: 0.72 + 0.45 * heat, tint: 0.45 * (1 - heat) } : undefined,   // heat view: flat, readable cold bodies
  };
  // the right hand: the blaster, low-ready (pointing at the floor ahead) until the light bulb, then aimed
  const place = { spec: s.name, position: pl.pos, rotationY: pl.rotY, seat: null, turn: p.turn, lean: p.lean };
  const r = (pl.rotY * Math.PI) / 180;
  const fwd: V3 = [pl.pos[0] + Math.sin(r) * 1.3, 0.15, pl.pos[2] + Math.cos(r) * 1.3];
  const low = aimGoal(place, fwd, 0.86);
  const raise = ss(B.raise, B.raise + 9, f);
  let target: V3 = heroChest(Math.min(f, S.run - 1));
  let fire = 0;
  if (f >= S.run) {                                     // the chase (a cut): each shooter aims at its next shot
    const mine = BOLT_PLAN.filter((b) => b.who === i);
    const next = mine.find((b) => b.f0 + 3 >= f);
    target = next ? next.aim : mine.length ? mine[mine.length - 1].aim : [pl.pos[0] * 2.4 + Math.sign(pl.pos[0]) * 0.6, 2.2, 4.45];
    for (const b of mine) fire = Math.max(fire, bump(f, b.f0 - 4, b.f0, b.f0 + 1, b.f0 + 5));
  }
  p.handR = lerp3(low, aimGoal(place, target, 0.95), raise);
  p.rotR = 0;
  p.blaster = 0.2 + 0.55 * raise + 0.15 * raise * Math.sin(f * 0.9 + i) + 0.6 * fire;
  // the left hand: scientists hold a scanner up at the tube (higher at the zaps), the guards a fist at the belt
  if (s.scanner) {
    const upK = Math.max(zap, bump(f, 1160, 1164, 1194, 1200)) * (1 - k);
    p.handL = lerp3(lerp3([0.1, 0.34, 0.28], [0.07, 0.5, 0.33], upK), [0.13, 0.27, 0.24], k);
  } else p.handL = [0.13, 0.25, 0.2];
  return p;
}
export const alienHeadAt = (i: number, f: number): V3 => { const p = alienD(i, f); return alienHead(p); };
export { TABLE };

// ---------------------------------------------------------------- the set's moving parts
/** lift descent (m): already cruising when the shot starts, eases to a stop at the bottom (SHAFT.total = 30) */
export const LIFT = { v: 0.16, d0: 1064, stop: B.liftStop };
export function liftDrop(f: number) {
  const T = LIFT.stop - LIFT.d0, brake = (LIFT.v * T) / 2;
  if (f >= LIFT.stop) return 30;
  if (f <= LIFT.d0) return 30 - brake - LIFT.v * (LIFT.d0 - f);
  const u = (f - LIFT.d0) / T;                     // linear deceleration: v(1-u)
  return 30 - brake + LIFT.v * T * (u - (u * u) / 2);
}
/** the round door: rolls open on "the last door opens"; in the chase it rolls shut ever faster and SLAMS (close1) */
export const doorOpen = (f: number) => {
  if (f < B.close0) return ss(B.door0, B.door1, f);
  const u = clamp01((f - B.close0) / (B.close1 - B.close0));
  const reb = f > B.close1 ? 0.014 * Math.max(0, Math.sin((Math.PI * (f - B.close1)) / 4)) * Math.exp(-(f - B.close1) / 5) : 0;
  return 1 - u * u + reb;
};
/** heat view 0..1 (the aliens' eyes): from "They see HEAT" to the end of the light-bulb shot */
export const heatAt = (f: number) => (f < S.run ? ss(B.heat0, B.heat1, f) : 0);
/** the red alarm beacon over the door (corridor side): on while the door opens, then the alarm from the raise */
export const beaconAt = (f: number) => (f >= B.alarm ? 1 : f >= S.door && f < S.room ? 0.6 : 0);
