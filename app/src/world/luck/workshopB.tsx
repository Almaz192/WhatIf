// What If 08 "Infinite Luck" (agent B): s10c: the appraiser's workshop, frames 1112-1172. A small shop built where one house of
// the suburban street stands: NightStreet at="L2" (that house is left out, its facade is the plane z = 0, the road at z > 0
// seen through the big front window, the interior at z < 0). Coordinates below are in that frame (metres, y up).
//   table (workbench) at x -0.5, z -1.9: the old painting lies on it; the appraiser stands behind it (window side, facing the
//   lens) in white gloves with a magnifier; the hero beside him; at "million" the magnifier drops, the hero grabs his head.
//   outside the window: the friend's bike leans on the wall; a loiterer (the cyclist) mounts it at 1122 and rides off along the
//   sidewalk; the friend, who was waiting a few metres away with his phone, runs after it (1138-). Silent.
import React from "react";
import * as THREE from "three";
import { NightStreet } from "../sleep/street";
import { You, youMats, YouProps, YouSpec } from "../../cast/You";
import { POSES, WALK } from "../../cast/rig";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { Kid, kidPlaced, HERO, FRIEND, EXTRAS, EXTRA_COLORS, mute } from "../../videos/luck/cast";
import { Bike, bikeAt, ridePath, riderPose, BikeState } from "../last/bike";
import { Parts, V3, box, rbox, cyl, std, StaticParts, wallWithHoles, WallClock } from "../sleep/nightsKit";
import { GarageTable, Painting, Magnifier, Glove, JunkItem, Briefcase, CASE, caseHandle } from "./propsB";
import { CashPile, CashStack, DollarBill } from "../ten/money";
import { blinkList, exprs, fromP, gl5, ikW, key1, lerp, lerp3, mat4, mixMat, ptIn, ss, FriendKid } from "./kitB";
import { W as WORDS } from "../../videos/luck/timeline";

export const WS_LIGHT = { gain: 1.0, tint: 0.3 };
const S0 = 1112;
export const WB = { mount: 1122, ride: 1127, million: WORDS.million, hold: WORDS.million + 3, friendLook: 1134, friendRun: 1138 };
const HK = HERO.height ?? 1, FK = FRIEND.height ?? 1;
const APPR: YouSpec = EXTRAS.appraiser;
const FRIEND_SPEC = mute(FRIEND, 0.12);
const CYC: YouSpec = EXTRAS.cyclist;

// ---------------------------------------------------------------- the room
const ROOM = { x0: -3.6, x1: 3.8, z0: -6.4, z1: -0.02, H: 3.3, win: { a: [-2.8, 1.6] as [number, number], y: [0.95, 2.35] as [number, number] } };
const roomParts = (): Parts => {
  const P: Parts = {}, R = ROOM;
  box(P, "floor", [R.x0, R.x1], [0.0, 0.1], [R.z0, R.z1], 1.2);
  box(P, "ceil", [R.x0 - 0.2, R.x1 + 0.2], [R.H, R.H + 0.2], [R.z0, R.z1 + 0.3], 1);
  wallWithHoles(P, "wall", "z", [R.z1 - 0.3, R.z1], [R.x0 - 0.2, R.x1 + 0.2], R.H, [{ a: R.win.a, y: R.win.y }], 1);   // the front wall (z in [z1-0.3, z1]) with the window
  box(P, "wall", [R.x0 - 0.2, R.x0], [0, R.H], [R.z0, R.z1], 1);
  box(P, "wall", [R.x1, R.x1 + 0.2], [0, R.H], [R.z0, R.z1], 1);
  // window frame + sill + a cross of thin muntins only at the sides (the middle stays clear)
  const wa = R.win.a, wy = R.win.y, zf: [number, number] = [R.z1 - 0.34, R.z1 + 0.04];
  box(P, "trim", [wa[0] - 0.08, wa[1] + 0.08], [wy[0] - 0.07, wy[0]], zf); box(P, "trim", [wa[0] - 0.08, wa[1] + 0.08], [wy[1], wy[1] + 0.08], zf);
  box(P, "trim", [wa[0] - 0.08, wa[0]], [wy[0], wy[1]], zf); box(P, "trim", [wa[1], wa[1] + 0.08], [wy[0], wy[1]], zf);
  box(P, "trim", [wa[0] - 0.12, wa[1] + 0.12], [wy[0] - 0.09, wy[0] - 0.07], [R.z1 - 0.5, R.z1 + 0.08]);
  // skirting, a wainscot band, a shelf wall on the left with junk, a pegboard of tools on the right
  box(P, "wood", [R.x0, R.x0 + 0.03], [0.0, 0.12], [R.z0, R.z1]); box(P, "wood", [R.x1 - 0.03, R.x1], [0.0, 0.12], [R.z0, R.z1]);
  for (let i = 0; i < 4; i++) box(P, "shelf", [R.x0, R.x0 + 0.4], [0.5 + i * 0.5, 0.54 + i * 0.5], [-5.2, -0.9]);
  box(P, "shelfSide", [R.x0, R.x0 + 0.4], [0, 2.1], [-5.24, -5.2]); box(P, "shelfSide", [R.x0, R.x0 + 0.4], [0, 2.1], [-0.9, -0.86]);
  const items: [string, number, number][] = [["vase", 0.5, -4.8], ["clock", 0.5, -4.2], ["bowl", 0.5, -3.5], ["vase2", 0.5, -2.8], ["clock", 1.0, -4.6], ["bowl", 1.0, -3.9], ["vase", 1.0, -3.1], ["vase2", 1.0, -2.2], ["clock", 1.5, -4.4], ["vase", 1.5, -3.3], ["bowl", 1.5, -1.8], ["vase2", 2.0, -4.1], ["clock", 2.0, -2.6]];
  items.forEach(([k, y, z], i) => {
    const x = R.x0 + 0.2;
    if (k === "vase") cyl(P, "teal", [x, y + 0.04, z], 0.07, 0.1, 0.2, 14);
    else if (k === "vase2") cyl(P, "terra", [x, y + 0.04, z], 0.06, 0.05, 0.26, 14);
    else if (k === "bowl") cyl(P, "cream", [x, y + 0.04, z], 0.06, 0.11, 0.08, 16);
    else rbox(P, "brown", [x, y + 0.14, z], [0.14, 0.2, 0.2], 0.012);
    void i;
  });
  box(P, "peg", [R.x1 - 0.04, R.x1], [1.0, 2.0], [-5.0, -2.2]);
  for (let i = 0; i < 7; i++) { const z = -4.8 + i * 0.35; rbox(P, i % 2 ? "metal" : "brownD", [R.x1 - 0.1, 1.55 + 0.25 * Math.sin(i * 2.1), z], [0.08, 0.36 + 0.12 * (i % 3), 0.05], 0.01); }
  return P;
};
const roomMats = () => ({
  floor: std("#9a8264", 0.75), ceil: std("#e8e0d0", 0.95), wall: std("#d9ceb4", 0.95), trim: std("#f3eddf", 0.6), wood: std("#6a4a30", 0.7), shelf: std("#8a6a44", 0.7), shelfSide: std("#6a4a30", 0.7),
  teal: std("#3a8a86", 0.5), terra: std("#b0603e", 0.7), cream: std("#e8d6b0", 0.8), brown: std("#6a4a32", 0.8), brownD: std("#4a3220", 0.8), metal: std("#8d949c", 0.4, 0.7), peg: std("#a88c68", 0.9),
}) as Record<string, THREE.Material>;
const Room: React.FC = () => {
  const M = React.useMemo(roomMats, []);
  return (
    <>
      <StaticParts id="luckWorkshop" build={roomParts} mats={M} noCast={["floor"]} />
      <pointLight position={[-0.2, 2.6, -3.0]} color="#fff0d6" intensity={26} distance={9} decay={1.6} />
      <pointLight position={[-1.0, 2.4, -1.2]} color="#ffe6c0" intensity={14} distance={6} decay={1.6} />
      <pointLight position={[1.6, 1.8, -4.8]} color="#fff4e4" intensity={10} distance={8} decay={1.6} />
    </>
  );
};

// ---------------------------------------------------------------- people
export const TABLE_AT: V3 = [0.2, 0, -1.95];
export const APPR_AT: V3 = [-0.15, 0, -1.3];
export const HERO_AT: V3 = [0.58, 0, -1.3];
const PAINT_AT: V3 = [0.2, 0.742, -1.98];
const hp = (p: V3, d: V3 = [0, 0, 0]): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];

/** magnifier: held over the painting until WB.million, then dropped: falls, hits the table, tumbles off to the floor */
export const magnifierAt = (f: number) => {
  const t = Math.max(0, f - WB.million) / 30;
  const hand: V3 = [-0.03, 1.06, -1.88], top = 0.79, edge = TABLE_AT[2] - 0.38;
  const flat = Math.PI / 2 - 0.2;
  if (f < WB.million) return { pos: hand, rot: [flat, 0, -0.3] as V3, held: true };
  const tFall = Math.sqrt((2 * (hand[1] - top)) / 9.81);
  if (t < tFall) return { pos: [hand[0], hand[1] - 4.9 * t * t, hand[2]] as V3, rot: [flat + 1.5 * t, 0, -0.3 + 2 * t] as V3, held: false };
  const u = t - tFall, tSlide = (hand[2] - edge) / 0.9;
  if (u < tSlide) return { pos: [hand[0] + 0.05 * u, top + 0.025 * Math.max(0, Math.sin(Math.min(1, u / 0.12) * Math.PI)), hand[2] - 0.9 * u] as V3, rot: [flat + 1.5 * tFall + 0.2 * u, 0, -0.3 + 2 * tFall + 1.5 * u] as V3, held: false };
  const v = u - tSlide, tDrop = Math.sqrt((2 * (top - 0.05)) / 9.81);
  const vv = Math.min(v, tDrop);
  return { pos: [hand[0] + 0.05 * u + 0.12 * vv, top - 4.9 * vv * vv, edge - 0.5 * vv] as V3, rot: [flat + 1.5 * tFall + 0.2 * u + 3 * vv, 0.3 * vv, -0.3 + 2 * tFall + 1.5 * u + 2 * vv] as V3, held: false };
};

// ---------------------------------------------------------------- draft 3, ext "case" (scene frames 1172-1292): the case of money
// The appraiser, stunned, bends to the briefcase standing by his left leg, swings it onto the table (thud), flicks the two latches,
// lifts the lid toward the hero: the overstuffed case bursts, bills fly out and flutter down onto the table and the floor.
// The hero lowers his hands, leans in to look ... and stumbles back, both hands to his head, jaw dropped.
export const WC = { turn: 1176, bend0: 1180, grab: 1189, lift1: 1198, thud: 1203, latch0: 1207, latch1: 1211, lid0: 1215, lid1: 1227, burst: 1222, back0: 1242, back1: 1253 };
const CASE_FLOOR: V3 = [-0.66, 0.1, -1.24];                 // standing by his left leg (on the floor boards, y 0.1)
const CASE_TABLE: V3 = [-0.36, 0.742, -1.8];               // lying on the table, its front (latches) toward the hero (+x)
const HANG = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0));   // upright, handle up
const FLAT = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));    // flat, front to +x
const placeM = (rot: THREE.Matrix4, p: V3) => rot.clone().setPosition(p[0], p[1], p[2]);
/** upright: the case's bottom-centre origin sits half its depth above the floor (it stands on its back edge) */
const FLOOR_M = placeM(HANG, [CASE_FLOOR[0], CASE_FLOOR[1] + CASE.d / 2, CASE_FLOOR[2]]);
const TABLE_M = placeM(FLAT, CASE_TABLE);
/** the appraiser's left wrist while the case hangs from it (world) -> the case matrix */
const hangFrom = (wrist: V3) => { const h = caseHandle(), m = HANG.clone(); const off = new THREE.Vector3(...h).applyMatrix4(m); return placeM(HANG, [wrist[0] - off.x, wrist[1] - 0.075 - off.y, wrist[2] - off.z]); };
/** the appraiser's left wrist while he carries the case: from above the handle on the floor, up over the table edge, down onto it */
const HF = ptIn(FLOOR_M, caseHandle()), HT = ptIn(TABLE_M, caseHandle());
const wristPath = (u: number): V3 => { const p = lerp3([HF[0], HF[1] + 0.075, HF[2]], [HT[0], HT[1] + 0.075, HT[2]], u); return [p[0], p[1] + 0.26 * Math.sin(Math.PI * Math.min(1, u * 1.15)), p[2]]; };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const caseOpen = (f: number) => gl5(WC.lid0, WC.lid1, f);
const caseLatch = (f: number): [number, number] => [ss(WC.latch0, WC.latch0 + 3, f), ss(WC.latch1, WC.latch1 + 3, f)];

// ---- the appraiser
const apprPose = (f: number): PoseDef => {
  const magLean = 24 * (1 - ss(WB.million - 6, WB.million + 4, f)) + 4;
  const bend = gl5(WC.bend0, WC.grab, f) * (1 - gl5(WC.grab + 2, WC.lift1, f));             // down to the case and up again
  const overTable = ss(WC.thud - 6, WC.latch0, f) * (1 - ss(WC.lid1 - 2, WC.lid1 + 8, f));  // leaning over it for the latches / the lid
  const present = ss(WC.lid1, WC.lid1 + 10, f);
  const lean = f < WC.turn ? magLean : lerp(magLean, 4, ss(WC.turn, WC.turn + 6, f)) + 34 * bend + 22 * overTable - 6 * present * (1 - overTable);
  const side = 10 * bend, twist = 10 * bend;
  return {
    pelvis: [lean * 0.3 + 10 * bend, 0, 0], spine: [lean, twist, side], neck: [f < WC.turn ? 10 * (1 - ss(WB.million - 2, WB.million + 6, f)) : 6 * bend, 0, 0],
    hipL: [0, 0, 2.5], hipR: [0, 0, -2.5],
  };
};
const apprBase = (f: number): Omit<YouProps, "seed"> => {
  const k = APPR.height ?? 1, drop = ss(WB.million - 2, WB.million + 6, f);
  const look: [number, number, number] = f < WC.turn ? [0, lerp(-26, 6, drop), 0]
    : [key1(f, [[WC.turn, 0], [WC.turn + 4, -30], [WC.bend0, 20], [WC.grab + 4, 10], [WC.thud - 4, 0], [WC.lid1, -10], [WC.lid1 + 8, -34], [1292, -30]]), key1(f, [[WC.turn, 6], [WC.bend0, -20], [WC.grab + 4, -10], [WC.thud, -26], [WC.lid1, -20], [WC.lid1 + 8, 0]]), 0];
  return { spec: APPR, pose: apprPose(f), t: f / 30 + 2, look, position: [APPR_AT[0], 0, APPR_AT[2] + 0.12 * ss(WC.lid1, WC.lid1 + 12, f)], rotationY: 180, scale: k, light: WS_LIGHT };
};
const latchW = (i: number, f: number) => ptIn(caseM(f), [(i === 0 ? -1 : 1) * 0.13, CASE.hb + 0.006, CASE.d / 2 + 0.01]);
const lidFrontW = (sx: number, f: number) => {
  const a = caseOpen(f) * 1.885, d = CASE.d, hb = CASE.hb, hl = CASE.hl;
  const lz = d * Math.cos(a) - hl * Math.sin(a), ly = d * Math.sin(a) + hl * Math.cos(a);   // the lid's front-top edge in case space
  return ptIn(caseM(f), [sx * 0.15, hb + ly, -d / 2 + lz]);
};
function apprReach(f: number): { reachL?: IK; reachR?: IK } {
  const b = apprBase(f), k = b.scale ?? 1, pos = b.position as V3, yaw = 180;
  const hw = (w: V3, pole: V3, rot: V3): IK => ikW(w, fromP(pole, pos, yaw, k), pos, yaw, k, rot);
  if (f < WC.turn) {   // s10c: the magnifier over the painting, then the drop (as before)
    const drop = ss(WB.million - 2, WB.million + 6, f);
    const hand: V3 = [-0.03 + 0.05 * Math.sin(f * 0.07), 1.06 + 0.04 * drop, -1.86];
    return { reachR: hw(lerp3(hand, [hand[0] + 0.1, 1.2, hand[2] + 0.1], drop), [-0.8, 0.3, -0.5], [-60, 0, 0]), reachL: hw([-0.35, 0.8, -1.75], [0.7, 0.3, -0.5], [-85, 0, 10]) };
  }
  // after the drop his hands hung in the air: they settle, then go to work
  const restR = fromP([-0.2, 0.84, 0.1], pos, yaw, k), restL = fromP([0.2, 0.84, 0.1], pos, yaw, k);
  const dropHand: V3 = [0.07, 1.2, -1.76];
  const settle = gl5(WC.turn - 4, WC.turn + 6, f);
  // left hand: the handle -> lifts the case onto the table -> the far latch -> the lid's left corner -> presents
  let wL: V3 = lerp3([-0.35, 0.8, -1.75], restL, settle);
  wL = lerp3(wL, wristPath(0), ss(WC.bend0 + 2, WC.grab, f));
  if (f >= WC.grab) wL = wristPath(gl5(WC.grab, WC.thud, f));
  if (f >= WC.thud) wL = lerp3(wristPath(1), latchW(1, f), ss(WC.thud + 1, WC.latch0, f));
  if (f >= WC.latch0 + 2) wL = lerp3(latchW(1, f), lidFrontW(1, f), ss(WC.latch0 + 2, WC.lid0, f));
  if (f >= WC.lid0) wL = lidFrontW(1, f);
  const pres = ss(WC.burst, WC.lid1 + 8, f);
  if (f >= WC.burst) wL = lerp3(lidFrontW(1, Math.min(f, WC.burst + 2)), fromP([0.3, 0.98, 0.32], pos, yaw, k), pres);
  // right hand: settles, the near latch, the lid's right corner, then presents (palm up toward the money)
  let wR: V3 = lerp3(dropHand, restR, settle);
  wR = lerp3(wR, latchW(0, f), ss(WC.thud + 2, WC.latch1 - 1, f));
  if (f >= WC.latch1 + 2) wR = lerp3(latchW(0, f), lidFrontW(-1, f), ss(WC.latch1 + 2, WC.lid0, f));
  if (f >= WC.lid0) wR = lidFrontW(-1, f);
  if (f >= WC.burst) wR = lerp3(lidFrontW(-1, Math.min(f, WC.burst + 2)), fromP([-0.3, 0.98, 0.32], pos, yaw, k), pres);
  return {
    reachL: hw(wL, [0.7, 0.2, -0.4], [lerp(-80, -30, pres), lerp(0, 60, pres), lerp(10, 0, pres)]),
    reachR: hw(wR, [-0.7, 0.2, -0.4], [lerp(-80, -30, pres), lerp(0, -60, pres), lerp(-10, 0, pres)]),
  };
}
/** the briefcase's world matrix */
export const caseM = (f: number): THREE.Matrix4 => {
  if (f < WC.grab) return FLOOR_M;
  if (f >= WC.thud) return TABLE_M;
  const hung = hangFrom(wristPath(gl5(WC.grab, WC.thud, f)));
  return mixMat(hung, TABLE_M, gl5(WC.lift1 - 2, WC.thud, f));
};
const Appraiser: React.FC<{ f: number }> = ({ f }) => {
  const placed = { ...apprBase(f), ...apprReach(f) };
  const e = f < WC.turn ? exprs(f, [[S0, "curious"], [WB.million - 4, "shock"]], blinkList(S0, WB.million - 8, 52, 12))
    : exprs(f, [[WC.turn - 4, "shock"], [WC.bend0, "determined"], [WC.thud + 2, "wonder"], [WC.burst + 2, "shock"], [WC.burst + 22, "laugh"]], [1200, 1262]);
  const mats = youMats(placed);
  return (
    <>
      <You {...placed} seed={73} expr={e.expr} blink={e.blink} />
      <Glove matrix={mats.haR} /><Glove matrix={mats.haL} />
    </>
  );
};

// ---- the hero
const heroWS = (f: number) => {
  const back = gl5(WC.back0, WC.back1, f);
  const pos: V3 = [HERO_AT[0] + 0.05 * back, 0, HERO_AT[2] + 0.4 * back];
  // hands on the head: at "million" (s10c), down again while he watches, up again when the money bursts out
  const hold = ss(WB.million + 1, WB.million + 6, f) * (1 - gl5(WC.turn, WC.turn + 14, f)) + gl5(WC.back0 + 1, WC.back0 + 9, f);
  const leanIn = ss(WC.lid0 - 6, WC.lid0 + 6, f) * (1 - ss(WC.back0, WC.back0 + 5, f));
  const recoil = ss(WC.back0, WC.back0 + 5, f) * (1 - 0.4 * ss(WC.back1 + 4, WC.back1 + 24, f));
  const stepW = Math.sin(Math.PI * clamp01((f - WC.back0) / (WC.back1 - WC.back0)));   // one quick step back (legs only)
  const lean = 8 * (1 - hold) + 2 + 14 * leanIn - 20 * recoil;
  const stand: PoseDef = { pelvis: [3 - 7 * recoil, 0, 0], spine: [lean, 0, 0], neck: [6 * (1 - hold) + 6 * leanIn - 10 * recoil, 0, 0], head: [-6 * recoil, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] };
  const pose: PoseInput = stepW > 0.02 ? [stand, { pose: POSES.walk as (t: number) => PoseDef, w: 0.75 * stepW, mask: "legs", t: -0.3 * back / WALK.speed * 2 }] : stand;
  const look: [number, number, number] = f < WC.turn ? [lerp(-14, 0, hold), lerp(-14, -2, hold), 0]
    : [key1(f, [[WC.turn, 0], [WC.turn + 10, 22], [WC.thud, 14], [WC.lid0, 8], [WC.back0, 10], [WC.back1, 6], [WC.back1 + 20, 2]]), key1(f, [[WC.turn, -2], [WC.turn + 10, -10], [WC.thud, -20], [WC.lid0, -28], [WC.burst + 4, -6], [WC.back0, -4], [WC.back1, 8], [WC.back1 + 20, 2]]), 0];
  return { pos, hold, pose, look };
};
const Hero: React.FC<{ f: number }> = ({ f }) => {
  const h = heroWS(f), pos = h.pos, yaw = 180, hold = h.hold;
  const placed0: Omit<YouProps, "seed"> = { pose: h.pose, t: f / 30, look: h.look, position: pos, rotationY: yaw, light: WS_LIGHT };
  // hands: on the table edge / at his sides, or both on his head (palms outside the hair: 6 cm clear)
  const head = youMats(kidPlaced("hero", placed0)).head;
  const hh = (side: 1 | -1): IK => {
    const w = (f < WC.turn ? new THREE.Vector3(side * 0.235, 0.06, -0.03) : new THREE.Vector3(side * 0.225, 0.05, 0.035)).applyMatrix4(head);
    const rest: V3 = f < WC.turn ? [pos[0] - side * 0.2, 0.82, -1.72] : fromP([side * 0.19, 0.78, 0.08], pos, yaw, HK);
    const tgt: V3 = [w.x, w.y, w.z];
    return ikW(lerp3(rest, tgt, hold), [pos[0] - side * 0.9, 1.3, pos[2] - 0.5], pos, yaw, HK, [-20, 0, side * -50 * hold - side * 40 * (1 - hold)]);
  };
  const placed = { ...placed0, reachL: hh(1), reachR: hh(-1) };
  const e = f < WC.turn ? exprs(f, [[S0, "curious"], [WB.million - 6, "wonder"], [WB.million + 1, "scared"], [WB.million + 14, "gasp"]], blinkList(S0, S0 + 200, 64, 20))
    : exprs(f, [[WC.turn - 6, "gasp"], [WC.turn + 12, "curious"], [WC.lid0 - 2, "wonder"], [WC.burst + 2, "shock"], [WC.back0, "gasp"]], [1196, 1236, 1282]);
  return <Kid who="hero" {...placed} expr={e.expr} blink={e.blink} />;
};

// ---- the money: stacks in the case, a few stacks that jump out, and loose bills that fly and flutter down
const TABLE_RECT = { x0: TABLE_AT[0] - 1.1, x1: TABLE_AT[0] + 1.1, z0: TABLE_AT[2] - 0.375, z1: TABLE_AT[2] + 0.375, y: 0.744 };
const PAINT_RECT = { x0: 0.04, x1: 0.66, z0: -2.28, z1: -1.78, y: 0.815 };
const CASE_RECT = { x0: CASE_TABLE[0] - 0.17, x1: CASE_TABLE[0] + 0.17, z0: CASE_TABLE[2] - 0.23, z1: CASE_TABLE[2] + 0.23, y: CASE_TABLE[1] + CASE.hb + 0.002 };
const restY = (x: number, z: number) => {
  const inR = (r: { x0: number; x1: number; z0: number; z1: number }) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
  if (inR(CASE_RECT)) return CASE_RECT.y + 0.03;
  if (inR(PAINT_RECT)) return PAINT_RECT.y;
  if (inR(TABLE_RECT)) return TABLE_RECT.y;
  return 0.102;
};
type Flyer = { t0: number; p0: V3; v: V3; spin: V3; yaw: number; seed: number };
const rnd = (i: number) => { const v = Math.sin(i * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const MOUTH = (): V3 => ptIn(TABLE_M, [0, CASE.hb + 0.04, 0]);
const FLYERS: Flyer[] = Array.from({ length: 120 }, (_, i) => {
  const m = MOUTH(), g = rnd(i * 41 + 7), r = (k: number) => rnd(i * k + 3);
  // a: out over the front edge toward the lens (they flutter down onto the floor in front of the table)
  // b: high toward the hero (they drift down through his frame); c: straight up and around
  const v: V3 = g < 0.45 ? [-0.3 + 0.9 * r(5), 1.2 + 1.4 * r(19), -1.2 - 1.4 * r(11)]
    : g < 0.8 ? [1.6 + 1.2 * r(5), 2.0 + 1.2 * r(19), -0.3 + 0.7 * r(11)]
    : [-0.8 + 1.6 * r(5), 2.4 + 1.0 * r(19), -0.8 + 1.2 * r(11)];
  return { t0: WC.burst + Math.floor(Math.pow(r(7), 1.6) * 40), p0: [m[0] + (r(13) - 0.5) * 0.25, m[1], m[2] + (r(17) - 0.5) * 0.3], v, spin: [5 + 7 * r(23), 3 * r(29) - 1.5, 6 * r(31) - 3], yaw: 6.28 * r(37), seed: 1 + (i % 8) };
});
const G = 5.0, VT = 0.75;   // paper: soft gravity, slow terminal fall
/** one flying bill at frame f: position + euler; lands flat where it comes down (table / painting / case / floor) */
const flyerAt = (b: Flyer, f: number): { p: V3; r: V3; on: boolean } | null => {
  if (f < b.t0) return null;
  const t = (f - b.t0) / 30, tUp = (b.v[1] + VT) / G;
  const yOf = (tt: number) => (tt < tUp ? b.p0[1] + b.v[1] * tt - 0.5 * G * tt * tt : b.p0[1] + b.v[1] * tUp - 0.5 * G * tUp * tUp - VT * (tt - tUp));
  const hOf = (tt: number) => 0.45 * (1 - Math.exp(-tt / 0.45));
  const xz = (tt: number): [number, number] => [b.p0[0] + b.v[0] * hOf(tt) + 0.03 * Math.sin(tt * 7 + b.seed), b.p0[2] + b.v[2] * hOf(tt) + 0.03 * Math.cos(tt * 6 + b.seed)];
  // find the landing time (step search; deterministic)
  let tl = Infinity;
  for (let s = 0.02; s < 4; s += 0.02) { const [x, z] = xz(s); if (s > tUp * 0.5 && yOf(s) <= restY(x, z)) { tl = s; break; } }
  const tt = Math.min(t, tl), [x, z] = xz(tt), landed = t >= tl;
  const y = landed ? restY(x, z) : yOf(tt);
  const settle = landed ? 1 : 0;
  const rx = (1 - settle) * Math.sin(tt * b.spin[0]) * 1.25, rz = (1 - settle) * Math.sin(tt * b.spin[2] + 1) * 1.0;
  return { p: [x, y + 0.001 * (b.seed % 3), z], r: [rx, b.yaw + tt * b.spin[1], rz], on: landed };
};
const JUMPERS = Array.from({ length: 10 }, (_, i) => ({ t0: WC.burst + i * 2, local: [(i % 2 ? 1 : -1) * 0.08 + 0.015 * (i % 5), 0, -0.1 + 0.05 * (i % 5)] as V3,
  v: (i % 2 ? [0.5 + 0.4 * rnd(i + 40), 1.2 + 0.5 * rnd(i + 50), -1.1 - 0.7 * rnd(i + 60)] : [0.6 + 0.5 * rnd(i + 40), 1.1 + 0.5 * rnd(i + 50), -0.3 + 0.5 * rnd(i + 60)]) as V3, spin: 3 + 4 * rnd(i + 70) }));
const jumperAt = (j: (typeof JUMPERS)[number], f: number) => {
  const base = ptIn(TABLE_M, [j.local[0], CASE.hb - 0.008, j.local[2]]);
  if (f < j.t0) return { p: base, r: [0, Math.PI / 2, 0] as V3 };
  const t = (f - j.t0) / 30, g = 9.81;
  let x = base[0] + j.v[0] * t, z = base[2] + j.v[2] * t, y = base[1] + j.v[1] * t - 0.5 * g * t * t;
  const floor = restY(x, z), rest = y <= floor && t > 0.1;
  if (rest) {   // first contact time: stop there
    let tc = t; for (let s = 0.1; s <= t; s += 0.01) { const ys = base[1] + j.v[1] * s - 0.5 * g * s * s; if (ys <= restY(base[0] + j.v[0] * s, base[2] + j.v[2] * s)) { tc = s; break; } }
    x = base[0] + j.v[0] * tc; z = base[2] + j.v[2] * tc; y = restY(x, z);
    return { p: [x, y, z] as V3, r: [0, Math.PI / 2 + j.spin * tc * 0.3, 0] as V3 };
  }
  return { p: [x, y, z] as V3, r: [Math.sin(t * j.spin) * 0.8, Math.PI / 2 + j.spin * t * 0.3, Math.cos(t * j.spin) * 0.4] as V3 };
};
const Money: React.FC<{ f: number }> = ({ f }) => {
  if (f < WC.lid0 - 2) return null;   // nothing to see while the lid is shut
  const inside = ptIn(TABLE_M, [0, CASE.t + 0.002, 0]);
  return (
    <>
      {/* the stacks packed in the case (long side across the case: along world z) */}
      <CashPile position={inside} rotation={[0, Math.PI / 2, 0]} nx={2} nz={4} layers={4} gap={0.008} jitter={0.6} seed={8} />
      {JUMPERS.map((j, i) => { const s = jumperAt(j, f); return <CashStack key={i} position={s.p} rotation={s.r} />; })}
      {FLYERS.map((b, i) => { const s = flyerAt(b, f); return s ? <DollarBill key={i} position={s.p} rotation={s.r} denom={100} crumple={0.55} seed={b.seed} /> : null; })}
    </>
  );
};
const CaseOfMoney: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Briefcase matrix={caseM(f)} open={caseOpen(f)} latch={caseLatch(f)} />
    <Money f={f} />
  </>
);

// ---------------------------------------------------------------- outside: the bike, the thief, the friend
const BIKE_PATH = ridePath([[-0.9, 0, 8.4], [-2.6, 0, 8.7], [-6, 0, 9.3], [-14, 0, 9.6], [-40, 0, 9.6], [-70, 0, 9.6]], "luckBikeB4");
const FRIEND_PATH = ridePath([[0.1, 0, 8.0], [-1.5, 0, 8.4], [-4, 0, 9.0], [-12, 0, 9.5], [-40, 0, 9.6], [-70, 0, 9.6]], "luckFriendB4");
const arcAt = (f: number, f0: number, a: number, vmax: number) => {
  const t = Math.max(0, f - f0) / 30, tr = vmax / a;
  return t < tr ? 0.5 * a * t * t : 0.5 * a * tr * tr + vmax * (t - tr);
};
export const bikeState = (f: number): { st: BikeState; riding: boolean; mount: number } => {
  const mount = ss(WB.mount, WB.ride, f);
  if (f < WB.ride) {
    // parked: leaning on the wall (heading +x, leaning toward the wall)
    return { st: { pos: [-0.9, 0, 8.4], yaw: -Math.PI / 2, lean: 0, steer: 0, wheel: 0, crank: 0 }, riding: false, mount };
  }
  const s = arcAt(f, WB.ride, 2.6, 5.6), v = 2.6 * Math.min(1, (f - WB.ride) / 30) * 1 + 0;
  const st = bikeAt(BIKE_PATH, s, Math.min(5.6, 2.6 * (f - WB.ride) / 30), 1);
  void v;
  const turn = ss(WB.ride, WB.ride + 10, f);
  let dy = st.yaw + Math.PI / 2; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  return { st: { ...st, yaw: -Math.PI / 2 + dy * turn, wheel: s / 0.33 }, riding: true, mount };
};
const Thief: React.FC<{ f: number }> = ({ f }) => {
  const { st, riding, mount } = bikeState(f);
  const e = exprs(f, [[S0, "neutral"], [WB.mount, "smirk"]], blinkList(S0, S0 + 200, 60, 5));
  if (!riding) {
    // standing next to the bike (on its left = the wall side is the rider's left: he stands on the street side, the bike's right), hands on the grips
    const base: V3 = [-0.9, 0, 8.4 + 0.55];
    const stand: PoseDef = { pelvis: [2, 0, 0], spine: [6, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] };
    const rp = riderPose({ ...st, lean: 0, wheel: 0 }, {});
    const w = mount;
    // blend: standing beside the bike -> on the saddle
    const pose: PoseDef | ((t: number) => PoseDef) = w < 0.01 ? stand : rp.pose;
    const place: Omit<YouProps, "seed"> = w < 0.01
      ? { spec: CYC, pose, t: f / 30, position: base, rotationY: -90, scale: CYC.height ?? 1, light: WS_LIGHT, look: [0, 0, 0] }
      : { spec: CYC, pose, t: f / 30, reachL: rp.reachL, reachR: rp.reachR, look: rp.look, position: [lerp(base[0], rp.position[0], w), 0, lerp(base[2], rp.position[2], w)], rotationY: lerp(-90, rp.rotationY, w), scale: 1, light: WS_LIGHT };
    return <You {...place} seed={77} expr={e.expr} blink={e.blink} />;
  }
  const rp = riderPose(st, { lookYaw: 0 });
  return <You spec={CYC} {...rp} t={f / 30} seed={77} scale={1} light={WS_LIGHT} expr="smirk" blink={0} />;
};
/** the friend's world position while he runs (frames >= WB.friendRun) */
export const friendRunAt = (f: number): V3 => { const st = bikeAt(FRIEND_PATH, arcAt(f, WB.friendRun, 5.0, 3.3), 0, 0); return [st.pos[0], 0, st.pos[2]]; };
const FriendOutside: React.FC<{ f: number }> = ({ f }) => {
  const run = f >= WB.friendRun;
  const e = exprs(f, [[S0, "neutral"], [WB.friendLook, "shock"]], blinkList(S0, WB.friendLook - 6, 58, 30));
  if (!run) {
    const look = ss(WB.friendLook - 6, WB.friendLook, f);
    const pos: V3 = [0.1, 0, 8.0];
    // standing with his phone in front of him (both hands low), then he looks up
    const pose: PoseDef = { pelvis: [2, 0, 0], spine: [10 * (1 - look), 0, 0], neck: [20 * (1 - look), 0, 0], head: [4, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] };
    const place: Omit<YouProps, "seed"> = { pose, t: f / 30 + 5, reachR: ikW([0.1, 1.12, 7.55], [0.3, 1.0, 7.5], pos, 180, FK, [-60, 0, 0]), look: [-30 * look, -4 + 6 * look, 0], position: pos, rotationY: lerp(180, 284, ss(WB.friendRun - 6, WB.friendRun, f)), light: WS_LIGHT, spec: FRIEND_SPEC };
    return <FriendKid {...place} expr={e.expr} blink={e.blink} />;
  }
  const s = arcAt(f, WB.friendRun, 5.0, 3.3);
  const st = bikeAt(FRIEND_PATH, s, 0, 0);
  const pos: V3 = [st.pos[0], 0, st.pos[2]], t = (f - WB.friendRun) / 30;
  const place: Omit<YouProps, "seed"> = { pose: POSES.run as (t: number) => PoseDef, t, position: pos, rotationY: (((st.yaw * 180) / Math.PI) + 360) % 360, light: WS_LIGHT, spec: FRIEND_SPEC, look: [0, 4, 0] };
  return <FriendKid {...place} expr="shout" blink={0} />;
};

const Bike2: React.FC<{ f: number }> = ({ f }) => {
  const { st } = bikeState(f);
  return <Bike state={st} color="#2f6f6a" />;
};

// ---------------------------------------------------------------- the scene
/** a cloth hanging to the floor on the lens side and the two ends of the workbench (a shop counter; hides the case under it) */
const TableSkirt: React.FC = () => {
  const M = React.useMemo(() => std("#2a4f3c", 0.9), []);
  const x0 = TABLE_AT[0] - 1.1 - 0.006, x1 = TABLE_AT[0] + 1.1 + 0.006, z0 = TABLE_AT[2] - 0.375 - 0.006, z1 = TABLE_AT[2] + 0.375, y0 = 0.1, y1 = 0.738;
  return (
    <>
      <mesh material={M} position={[(x0 + x1) / 2, (y0 + y1) / 2, z0]} receiveShadow><boxGeometry args={[x1 - x0, y1 - y0, 0.008]} /></mesh>
      {[x0, x1].map((x) => <mesh key={x} material={M} position={[x, (y0 + y1) / 2, (z0 + z1) / 2]} receiveShadow><boxGeometry args={[0.008, y1 - y0, z1 - z0]} /></mesh>)}
    </>
  );
};
const ITEMS: JunkItem[] = [{ k: "lamp", x: 0.7, z: 0.2 }, { k: "books", x: -0.98, z: 0.22, yaw: 0.2 }, { k: "bowl", x: 0.35, z: -0.2 }];
export const Workshop: React.FC<{ f: number }> = ({ f }) => {
  const m = magnifierAt(f);
  const mm = mat4(m.pos, m.rot, 1);
  const handMat = React.useMemo(() => new THREE.Matrix4(), []);
  void handMat; void EXTRA_COLORS; void gl5; void hp;
  return (
    <>
      <NightStreet at="L2" sky={1} cars={false} target={[0, 0, 6]} shadow={16} moon={false} stars={0} />
      <Room />
      <WallClock p={[-0.2, 2.9, ROOM.z1 - 0.31]} yaw={Math.PI} h={10} m={9} r={0.24} rim="#2b2622" />
      {[[-1.7, 0.5, 0.36], [1.1, 0.7, 0.3]].map(([x, w, h], i) => <mesh key={i} position={[x, 2.9, ROOM.z1 - 0.315]} rotation={[0, Math.PI, 0]}><boxGeometry args={[w, h, 0.02]} /><meshStandardMaterial color={i ? "#c9b48a" : "#8a6a4a"} roughness={0.8} /></mesh>)}
      <GarageTable id="luckWT" p={TABLE_AT} yaw={0} items={ITEMS} cloth={["#2f5a44", "#2a4f3c"]} len={2.2} />
      <TableSkirt />
      <Painting matrix={mat4([PAINT_AT[0] + 0.15, 0.775, PAINT_AT[2] + 0.2], [-Math.PI / 2 + 0.05, 0, 0.0], 1)} scale={1} />
      <Magnifier matrix={mm} />
      <Appraiser f={f} />
      <CaseOfMoney f={f} />
      <Hero f={f} />
      <Bike2 f={f} />
      <Thief f={f} />
      <FriendOutside f={f} />
    </>
  );
};
