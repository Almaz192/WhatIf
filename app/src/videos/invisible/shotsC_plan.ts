// What If 02 "Invisible", segment 3 (agent C): beats, the hero's and the cashier's acting, the money and the security
// cameras as functions of the absolute frame. Pure maths (no scene): the shots, the CCTV views and the props all read
// the same values, so the money in the monitor windows is exactly where it is in the store.
import * as THREE from "three";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { youMats, youPoint } from "../../cast/You";
import { DRAWER_TRAVEL, drawerBillsAt, FlutterBill, REGISTER_KEY, aimAt, CamPose, lensAt } from "../../world/inv/storeProps";
import { STORE, V3 } from "../../world/inv/storeLayout";
import { SEG, W } from "./timeline";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** shot boundaries (absolute frames) */
export const C = {
  s1: SEG.store,            // 538 "Next, a store. You open the cash register" - down the aisle to the till
  s2: W.grab,               // 612 "and grab a pile of money" - hands in the drawer, cash to the chest
  s3: W.isnt - 9,           // 662 "But money isn't invisible" - the cashier turns to a floating stack
  s4: W.every + 2,          // 712 "Every camera in the store" - the security monitor, 4 live windows
  s5: W.floating - 10,      // 772 "films a stack of cash floating down the aisle by itself" - the ceiling camera turns
  s6: 836,                  // "So you run" - out through the sliding doors (runs into the next segment's dissolve)
  end: SEG.area,            // 871
};
/** key sound events */
export const EV = {
  press: W.register + 2,    // 592 the big green key goes down
  ding: W.register + 8,     // 598 till ding, the drawer pops
  scoop: W.pile + 2,        // 625 bills rustle up out of the drawer
  turn: W.isnt - 2,         // 669 the cashier turns round
  gumDrop: W.isnt + 7,      // 678 the gum pack slips from his hand (lands ~689)
  camTurn: C.s5 + 6,        // 778 the ceiling camera starts to whirr round
  doors: 845,               // the sliding doors start to open (fully open ~857)
  out: 858,                 // he bursts out through the doors
};

// ---------------------------------------------------------------- the till: drawer, key, cash
/** drawer opening 0..1 with a little spring overshoot when it pops */
export const drawerAt = (f: number) => {
  if (f < EV.ding) return 0;
  const u = (f - EV.ding) / 30;
  return Math.min(1.06, 1 - Math.exp(-u * 16) * Math.cos(u * 30)) * 1;
};
export const pressAt = (f: number) => ss(EV.press, EV.press + 4, f) * (1 - ss(EV.ding + 1, EV.ding + 5, f));
/** what is left in the drawer (1 full .. 0.15) and how many notes each hand holds */
const SCOOP0 = EV.scoop - 2, SCOOP1 = EV.scoop + 12;
export const drawerCashAt = (f: number) => 1 - 0.85 * ss(SCOOP0, SCOOP1, f);

// ---------------------------------------------------------------- the hero's path after the till (walk -> run)
const PATH: [number, number, number][] = [   // frame, x, z
  [C.s4, -1.85, -3.05], [C.s4 + 28, -1.15, -2.25], [C.s5, -1.0, -0.6], [C.s6, -1.0, 2.55], [C.s6 + 9, -1.0, 3.35],
  [EV.out, -1.0, 5.0], [EV.out + 8, -1.15, 6.2], [EV.out + 18, -1.6, 7.3], [EV.out + 28, -2.6, 8.2], [EV.out + 40, -4.0, 8.9],
];
type PathPts = [number, number, number][];
function pathOn(P: PathPts, f: number) {
  let i = 0;
  while (i < P.length - 2 && f >= P[i + 1][0]) i++;
  const [f0, x0, z0] = P[i], [f1, x1, z1] = P[i + 1];
  const u = clamp01((f - f0) / (f1 - f0));
  const x = mix(x0, x1, u), z = mix(z0, z1, u);
  // heading from a small look-ahead (smooth turns), distance walked for the cycles
  const g = (ff: number) => { let j = 0; while (j < P.length - 2 && ff >= P[j + 1][0]) j++; const [a0, ax, az] = P[j], [a1, bx, bz] = P[j + 1], k = clamp01((ff - a0) / (a1 - a0)); return [mix(ax, bx, k), mix(az, bz, k)]; };
  const [ax, az] = g(f - 4), [bx, bz] = g(f + 4);
  const heading = Math.atan2(bx - ax, bz - az) * 180 / Math.PI;
  let s = 0;
  for (let j = 0; j < P.length - 1; j++) {
    const [fa, xa, za] = P[j], [fb, xb, zb] = P[j + 1];
    if (f <= fa) break;
    const k = clamp01((f - fa) / (fb - fa));
    s += Math.hypot(xb - xa, zb - za) * k;
  }
  return { x, z, heading, s, moving: f > P[0][0] && f < P[P.length - 1][0] };
}
const pathAt = (f: number) => pathOn(PATH, f);

// ---------------------------------------------------------------- poses
/** hugging the money to the chest (chest space: rides on any walk / run / stand) */
const HUG: PoseDef = {
  ikL: { hand: [0.09, 0.15, 0.25], pole: [0.55, -0.25, 0.1], space: "chest", rot: [-10, -55, -10] },
  ikR: { hand: [-0.09, 0.15, 0.25], pole: [-0.55, -0.25, 0.1], space: "chest", rot: [-10, 55, 10] },
};
const lean = (deg: number, twist = 0): PoseDef => ({ ...{ shL: [3, 0, 8], shR: [3, 0, -8], elL: -10, elR: -10, hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] } as PoseDef, pelvis: [deg * 0.35, twist * 0.3, 0], spine: [deg * 0.65, twist * 0.7, 0], head: [-deg * 0.4, 0, 0], hipL: [-deg * 0.35, 0, 2.5], hipR: [-deg * 0.35, 0, -2.5] });

export type HeroState = {
  pos: V3; rotY: number; pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number];
  look: [number, number, number?]; reachL?: IK; reachR?: IK;
  /** notes in each hand (L, R) and where they sit: blend 0 = in the palms, 1 = pressed to the chest */
  notes: [number, number]; hug: number;
};
const TILL = STORE.heroAtTill;
const toPerson = (w: V3, pos: V3, rotY: number): V3 => {
  const a = -rotY * Math.PI / 180, dx = w[0] - pos[0], dz = w[2] - pos[2];
  return [dx * Math.cos(a) + dz * Math.sin(a), w[1] - pos[1], -dx * Math.sin(a) + dz * Math.cos(a)];
};
/** the hero at frame f (the whole segment and a little past it: the next segment dissolves in over 12 frames) */
export function heroAt(f: number): HeroState {
  const t = f / 30;
  if (f < C.s4) {
    // ---- at the till
    let rotY = 0;
    const pos: V3 = [TILL[0], 0, TILL[2] + 0.04 * ss(EV.ding, EV.ding + 4, f) * (1 - ss(C.s2, C.s2 + 10, f)) * -1];
    // C3: he turns to sneak off to his right (the counter's open end), then freezes when the cashier turns
    rotY = -28 * ss(C.s3 + 1, C.s3 + 12, f);
    const keyP = toPerson(REGISTER_KEY, pos, rotY);
    const drawerP = toPerson(drawerBillsAt(Math.min(1, drawerAt(f))), pos, rotY);
    const rest = (s: 1 | -1): V3 => [s * 0.2, 0.84, 0.06];
    const chestStand = (s: 1 | -1): V3 => [s * 0.1, 1.08, 0.24];
    // reach for the key (574-590), press (592), pull back startled (599-606)
    const reach = ss(W.open - 1, W.register, f) * (1 - ss(EV.ding + 1, EV.ding + 8, f));
    const keyW: V3 = [keyP[0] + 0.01, keyP[1] + 0.07 - 0.018 * pressAt(f), keyP[2] - 0.075];
    // delight after the pop: hands up a little, open (602-612)
    const joy = ss(EV.ding + 3, EV.ding + 10, f) * (1 - ss(C.s2 + 1, C.s2 + 8, f));
    const joyP = (s: 1 | -1): V3 => [s * 0.24, 1.12 + 0.02 * Math.sin(t * 18), 0.22];
    // grab: both hands into the drawer (614-624), scoop to the chest (624-636), hug from 636
    const inDrawer = ss(C.s2 + 1, C.s2 + 11, f);
    const lift = ss(SCOOP0 + 2, SCOOP1 + 2, f);
    const drawerHand = (s: 1 | -1): V3 => [drawerP[0] + s * 0.085, drawerP[1] + 0.06 + 0.02 * Math.sin(t * 22 + s), drawerP[2] - 0.05];
    const hand = (s: 1 | -1) => {
      let p = rest(s);
      if (s < 0) p = mix3(p, keyW, reach);
      p = mix3(p, joyP(s), joy);
      p = mix3(p, drawerHand(s), inDrawer * (1 - lift));
      p = mix3(p, chestStand(s), lift);
      return p;
    };
    const leanDeg = 22 * reach + 26 * inDrawer * (1 - lift) - 4 * joy;
    const bounce = f >= SCOOP1 && f < C.s3 + 6 ? 2.5 * Math.sin((f - SCOOP1) * 0.55) : 0;
    const freezeStep = ss(C.s3 + 4, C.s3 + 12, f);
    const pose: PoseInput = [lean(leanDeg + bounce, 0), { pose: "walk", t: 0.2, w: 0.75 * freezeStep, mask: "legs" }];
    const hugK = ss(SCOOP1 - 2, SCOOP1 + 4, f);
    const glance = ss(C.s1 + 6, C.s1 + 18, f) * (1 - ss(C.s1 + 30, C.s1 + 38, f));
    const lookAtCashier = ss(EV.turn + 3, EV.turn + 9, f);
    // C2: head up a little and turned toward the camera (front-right) so the glee reads over the drawer
    const c2face = ss(C.s2, C.s2 + 6, f) * (1 - ss(C.s3, C.s3 + 10, f));
    const look: [number, number, number] = [62 * glance + 48 * lookAtCashier + 22 * c2face, -6 * glance - 14 * reach - 20 * inDrawer * (1 - lift) * (1 - c2face) + 2 * c2face, 0];
    let expr: HeroState["expr"] = "curious";
    if (f >= W.open - 2) expr = ["curious", "determined", ss(W.open - 2, W.open + 4, f)];
    if (f >= EV.ding) expr = ["determined", "wonder", ss(EV.ding, EV.ding + 3, f)];
    if (f >= EV.ding + 8) expr = ["wonder", "laugh", ss(EV.ding + 8, EV.ding + 13, f)];
    if (f >= C.s2) expr = ["wonder", "laugh", ss(C.s2 + 29, C.s2 + 34, f)];   // wide-eyed "wow" at the cash, then the laugh
    if (f >= EV.turn + 3) expr = ["laugh", "gasp", ss(EV.turn + 3, EV.turn + 6, f)];
    if (f >= EV.turn + 12) expr = ["gasp", "ohno", ss(EV.turn + 12, EV.turn + 18, f)];
    const nNotes = Math.round(18 * ss(SCOOP0, SCOOP1, f));
    return {
      pos, rotY, pose, t, expr, look,
      reachL: { hand: hand(1), pole: [0.7, 0.6, -0.3], rot: [-50 * inDrawer * (1 - lift), -20 * joy - 40 * lift, 0] },
      reachR: { hand: hand(-1), pole: [-0.7, 0.6, -0.3], rot: [-60 * Math.max(reach, inDrawer * (1 - lift)), 20 * joy + 40 * lift, 0] },
      notes: [nNotes, nNotes], hug: hugK,
    };
  }
  // ---- sneaking down the aisle with the cash (walk), then the run out of the doors
  const p = pathAt(f);
  const runK = ss(C.s6 + 2, C.s6 + 10, f);
  const sRun0 = pathAt(C.s6 + 2).s;
  const tw = p.s / 1.22, tr = Math.max(0, p.s - sRun0) / 3.1 * 1.0;
  const pose: PoseInput = [{ pose: "walk", t: tw }, { pose: "run", t: tr, w: runK }, { pose: HUG, mask: "arms" }];
  const up = ss(EV.camTurn + 10, EV.camTurn + 20, f) * (1 - ss(C.s6 - 6, C.s6, f));
  const look: [number, number, number] = [-10 * up, 30 * up, 0];
  let expr: HeroState["expr"] = "determined";
  if (f >= EV.camTurn + 12) expr = ["determined", "scared", ss(EV.camTurn + 12, EV.camTurn + 16, f)];
  if (f >= C.s6) expr = ["scared", "shout", ss(C.s6 + 4, C.s6 + 8, f)];
  // notes flutter off during the run: each hand keeps 18 minus what has been released
  const lostL = DROPS.filter((d) => d.f0 <= f && d.side > 0).length, lostR = DROPS.filter((d) => d.f0 <= f && d.side < 0).length;
  return { pos: [p.x, 0, p.z], rotY: p.heading, pose, t, expr, look, notes: [Math.max(3, 18 - lostL), Math.max(3, 18 - lostR)], hug: 1 };
}

/** world frames of the two handfuls (centre, the face of the notes = local +z) for a hero state */
export function handfulFrames(h: HeroState): THREE.Matrix4[] {
  const placed = { pose: h.pose, t: h.t, look: h.look, reachL: h.reachL, reachR: h.reachR, position: h.pos, rotationY: h.rotY };
  const m = youMats(placed);
  const spineQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m.spine));
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0, 0));
  return ([1, -1] as const).map((s) => {
    const palm = youPoint(placed, s > 0 ? "haL" : "haR", [-s * 0.01, -0.07, 0.035]);
    const chest = youPoint(placed, "spine", [s * 0.06, 0.16, 0.25]);
    const c = palm.lerp(chest, h.hug);
    const q = spineQ.clone().multiply(tilt).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * 0.25)));
    return new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1));
  });
}

// ---------------------------------------------------------------- bills fluttering off (C5 a couple, C6 a stream)
type Drop = FlutterBill & { side: 1 | -1 };
export const DROPS: Drop[] = (() => {
  const out: Drop[] = [];
  const add = (f0: number, side: 1 | -1, seed: number) => {
    const a = pathAt(f0), b = pathAt(f0 + 1), vx = (b.x - a.x) * 30, vz = (b.z - a.z) * 30;
    out.push({ f0, side, seed, p: [a.x + side * 0.08, 1.12, a.z + 0.22 * Math.sign(vz || 1)], v: [vx * 0.45 + (seed % 3 - 1) * 0.35, 0.6 + (seed % 5) * 0.12, vz * 0.45 - 0.3] });
  };
  add(801, 1, 11); add(818, -1, 12);
  let k = 0;
  for (let f = C.s6 + 4; f < EV.out + 14; f += 2) add(f, k % 2 ? 1 : -1, 20 + k++);
  return out;
})();

// ---------------------------------------------------------------- the cashier
export type CashierState = { pos: V3; rotY: number; pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number]; look: [number, number, number?]; reachL?: IK; reachR?: IK; gum: THREE.Matrix4 | null; blink?: number };
const CASH0: V3 = [0.9, 0, -5.28];
function cashierHeld(f: number) {
  const t = f / 30;
  const turn = ss(EV.turn, EV.turn + 13, f);
  let target: V3;
  if (f < C.s4) {
    const h = heroAt(f), a = h.rotY * Math.PI / 180;
    target = [h.pos[0] + Math.sin(a) * 0.3, 1.2, h.pos[2] + Math.cos(a) * 0.3];
  } else { const h = heroAt(f); target = [h.pos[0], 1.2, h.pos[2]]; }
  const face = Math.atan2(target[0] - CASH0[0], target[2] - CASH0[2]) * 180 / Math.PI;
  const faceU = face < 0 ? face + 360 : face;
  const rotY = mix(180, Math.min(faceU, 300), turn);
  // right hand: from the box in the left hand to the shelf and back (one item every ~1.4 s)
  const n = Math.floor((f - 520) / 42), cyc = ((f - 520) % 42) / 42, place = Math.sin(Math.PI * clamp01(cyc * 1.6));
  const shelfW: V3 = [-0.25 + 0.12 * (n % 4), 1.48 + 0.12 * (n % 2), 0.3];
  const shock = ss(EV.gumDrop - 2, EV.gumDrop + 6, f);
  const handR = mix3(mix3([0.0, 1.16, 0.27], shelfW, place * (1 - turn)), [-0.15, 1.12, 0.28], shock);
  const handL = mix3([0.1, 1.12, 0.26], [0.17, 1.14, 0.27], shock);
  const pose: PoseInput = ["stand", { pose: "stepBack", w: 0.6 * shock, mask: "trunk" }, { pose: "stepBack", w: 0.4 * shock, mask: "legs" }];
  return { pose, t, position: CASH0, rotationY: rotY, turn, shock,
    reachL: { hand: handL, pole: [0.7, 0.4, -0.3] as V3, rot: [-60 + 20 * shock, -30, 0] as V3 },
    reachR: { hand: handR, pole: [-0.7, 0.5, -0.3] as V3, rot: [-50 + 10 * shock, 10, 0] as V3 } };
}
/** after the shock he comes round the counter's left end and follows the money up the aisle (right of it, a few metres
 *  behind), and stops near the front, mouth open, as it flies out of the doors */
const CPATH: PathPts = [
  [C.s4 + 4, CASH0[0], CASH0[2]], [C.s4 + 31, -1.0, -4.75], [C.s4 + 49, -2.25, -4.3], [C.s4 + 65, -2.2, -3.1],
  [C.s4 + 85, -1.2, -2.0], [C.s4 + 101, -0.35, -1.2], [C.s4 + 126, -0.3, 0.6], [EV.out - 2, -0.55, 1.9],   // ~2.2 m/s
  // (he crosses to the right side of the aisle so the C5 camera sees him beside the money, not behind it)
];
export function cashierAt(f: number): CashierState {
  const t = f / 30;
  const held = cashierHeld(f);
  const lastF = CPATH[CPATH.length - 1][0];
  // the gum pack: in the left hand, then it slips and tumbles to the floor (and stays there)
  let gum: THREE.Matrix4;
  if (f < EV.gumDrop) {
    const hp = youPoint(held, "haL", [0, -0.07, 0.04]);
    gum = new THREE.Matrix4().compose(hp, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, held.rotationY * Math.PI / 180, 0.2)), new THREE.Vector3(1, 1, 1));
  } else {
    const h0 = cashierHeld(EV.gumDrop), hp0 = youPoint(h0, "haL", [0, -0.07, 0.04]);
    const u = (f - EV.gumDrop) / 30, y = Math.max(0.015, hp0.y - 4.9 * u * u);
    const landed = y <= 0.015, ul = Math.min(u, 0.37);
    gum = new THREE.Matrix4().compose(new THREE.Vector3(hp0.x + 0.1 * ul, y, hp0.z + 0.08 * ul),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(landed ? 0 : 0.3 + u * 9, h0.rotationY * Math.PI / 180 + 0.4, landed ? 0 : u * 6)), new THREE.Vector3(1, 1, 1));
  }
  if (f < CPATH[0][0]) {
    // stocking the gum wall with his back to the till, then the turn to the floating money
    const expr: CashierState["expr"] = f < EV.gumDrop - 3 ? "neutral" : ["neutral", "gasp", ss(EV.gumDrop - 3, EV.gumDrop + 1, f)];
    return { pos: CASH0, rotY: held.rotationY, pose: held.pose, t, expr, look: [0, -6 * held.turn, 0], reachL: held.reachL, reachR: held.reachR, gum, blink: f >= EV.gumDrop - 3 ? 0 : undefined };
  }
  // following the money: a stunned quick walk, arms half out; he keeps looking at the stack (he cannot see the hero)
  const p = pathOn(CPATH, f);
  const go = ss(CPATH[0][0], CPATH[0][0] + 8, f) * (1 - ss(lastF - 6, lastF + 2, f));
  const rotY = f < CPATH[0][0] + 8 ? mix(held.rotationY, p.heading < 0 ? p.heading + 360 : p.heading, ss(CPATH[0][0], CPATH[0][0] + 8, f)) : (f > lastF - 4 ? mix(p.heading, -14, ss(lastF - 4, lastF + 6, f)) : p.heading);
  const m = moneyAt(f), dx = m[0] - p.x, dz = m[2] - p.z;
  let yaw = Math.atan2(dx, dz) * 180 / Math.PI - rotY;
  while (yaw > 180) yaw -= 360; while (yaw < -180) yaw += 360;
  const pose: PoseInput = [{ pose: "walk", t: p.s / 1.15, w: go }, { pose: "amazed", w: 0.35 + 0.4 * (1 - go), mask: "arms" }];
  const expr: CashierState["expr"] = f < lastF ? "gasp" : ["gasp", "wonder", ss(lastF - 4, lastF + 4, f)];
  return { pos: [p.x, 0, p.z], rotY, pose, t, expr, look: [Math.max(-60, Math.min(60, yaw)), 4, 0], gum, blink: 0 };   // stunned: a wide stare, no blinks
}

// ---------------------------------------------------------------- the security cameras
/** the money's centre at frame f (what the cameras follow) */
export const moneyAt = (f: number): V3 => {
  const h = heroAt(f);
  const fr = handfulFrames(h);
  const a = new THREE.Vector3().setFromMatrixPosition(fr[0]), b = new THREE.Vector3().setFromMatrixPosition(fr[1]);
  return a.add(b).multiplyScalar(0.5).toArray() as V3;
};
const SC = STORE.secCams;
const D = Math.PI / 180;
/** sc2 (the ceiling camera of shot C5) tracks the money from EV.camTurn with a little lag */
export function sc2Aim(f: number): [number, number] {
  const home = aimAt(SC.sc2.pos, SC.sc2.look);
  if (f < EV.camTurn) return home;
  const k = ss(EV.camTurn, EV.camTurn + 10, f);
  const m = moneyAt(Math.max(EV.camTurn, f - 3));
  const a = aimAt(SC.sc2.pos, m);
  return [mix(home[0], a[0], k), mix(home[1], a[1], k)];
}
/** sc1, sc3 and the dome sc4 lock on to the money as he leaves the till (auto-tracking: the monitor in C4 shows
 *  the stack big in their windows; sc2 stays fixed until C5, the money crosses its window) */
export function trackAim(c: { pos: readonly number[]; look: readonly number[] }, f: number): [number, number] {
  const home = aimAt(c.pos as V3, c.look as V3);
  const k = ss(C.s4 - 4, C.s4 + 6, f);
  if (k <= 0) return home;
  const a = aimAt(c.pos as V3, moneyAt(Math.max(C.s4, f - 3)));
  return [mix(home[0], a[0], k), mix(home[1], a[1], k)];
}
const view = (pos: V3, pan: number, tilt: number, fov: number): CamPose => {
  const d = 3, look: V3 = [pos[0] + Math.sin(pan * D) * Math.cos(tilt * D) * d, pos[1] + Math.sin(tilt * D) * d, pos[2] + Math.cos(pan * D) * Math.cos(tilt * D) * d];
  return { pos: lensAt(pos, pan, tilt), look, fov };
};
/** the four windows of the monitor, seen from just in front of each lens */
export function cctvViews(f: number): CamPose[] {
  const [p2, t2] = sc2Aim(f), [p1, t1] = trackAim(SC.sc1, f), [p3, t3] = trackAim(SC.sc3, f);
  return [
    view(SC.sc1.pos as V3, p1, t1, SC.sc1.fov),
    view(SC.sc2.pos as V3, p2, t2, SC.sc2.fov),
    view(SC.sc3.pos as V3, p3, t3, SC.sc3.fov),
    (() => { const [p4, t4] = trackAim(SC.sc4, f), d4: V3 = [SC.sc4.pos[0], SC.sc4.pos[1] - 0.06, SC.sc4.pos[2]], v = view(d4, p4, t4, SC.sc4.fov); return { ...v, pos: d4 }; })(),
  ];
}
/** the sliding doors: open as the money comes near (EV.doors), fully open in ~12 frames */
export const doorsAt = (f: number) => ss(EV.doors, EV.doors + 12, f);
export { DRAWER_TRAVEL };
