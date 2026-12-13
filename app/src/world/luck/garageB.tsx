// What If 08 "Infinite Luck" (agent B): s10a/b: the garage sale, frames 996-1112. The daytime suburban street of
// world/sleep/street.tsx (sky = 1, mid-morning); the garage sale stands on the driveway of the "family" house (L1: a garage,
// local x 2.3..5.7). Everything below is in HOUSE-LOCAL metres (the facade is the plane z = 0, +z = toward the road, +x
// along the facade) inside one group placed by the house matrix; `W(p)` converts a local point to world for cameras / lights.
//   table A (along z at x = 4.5, z 2.4..4.2): the main table with the seller on its right (x 5.15) and the hero on its left
//   (x 3.85), facing each other in profile for the camera on the road (+z); the old painting stands propped on the table.
//   table B (along x at z = 0.95, x 2.1..3.9): the friend browses it, his back (the small orange backpack) to the camera.
// Hero: walks in from the left (996-1062), looks at the painting, pays with a crumpled $5 (1074-1086), the seller drops it in
// the cash box, he lifts the painting to his chest, turns to the lens grinning and walks off (1100-1112).
import React from "react";
import * as THREE from "three";
import { NightStreet, houseById, toWorld } from "../sleep/street";
import { You, youMats, youPoint, YouProps, YouSpec } from "../../cast/You";
import { POSES, WALK } from "../../cast/rig";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { Kid, kidPlaced, Backpack, HERO, FRIEND, EXTRAS, mute } from "../../videos/luck/cast";
import { GarageTable, Painting, PAINTING, Bill5, SaleSign, PriceTag, CashBox, LawnChair, JunkItem } from "./propsB";
import { V3, blinkList, exprs, fromP, gl5, ikW, key1, lerp, lerp3, mat4, mixMat, ptIn, ss, toP, FriendKid } from "./kitB";
import { W as WORDS, SEG } from "../../videos/luck/timeline";

const H = () => houseById("family")!;
/** house-local point -> world */
export const GW = (p: V3): V3 => toWorld(H(), p);
export const GLIGHT = { gain: 1.0, tint: 0.3 };
const SUN: V3 = [-0.55, 0.8, 0.45];

const A = SEG.s10;
export const GB = { buy: WORDS.five - 4, pay: WORDS.five + 4, lift: WORDS.bucks + 2, away: WORDS.bucks + 14 };   // 1074, 1082, 1091, 1103

// ---------------------------------------------------------------- people
const HK = HERO.height ?? 1, FK = FRIEND.height ?? 1;
const FRIEND_SPEC = mute(FRIEND, 0.12);
const SELLER: YouSpec = EXTRAS.seller;

// where things stand (house-local)
const TA: V3 = [4.5, 0, 3.3];                       // table A centre
const HERO_AT: V3 = [3.95, 0, 3.5];                // where he stands to buy
const SELLER_AT: V3 = [5.02, 0, 3.45];
const FRIEND_AT: V3 = [3.4, 0, 1.75];
const PAINT_ON: V3 = [4.27, 0.742, 3.05];           // painting on the table (bottom middle), face +z, leaning back a little; rests on the table's left edge side
const PS = 0.85;                                    // painting scale

// ---- the hero's path: walks in at an even pace, slows over his last two steps (the cycle follows the distance, so the feet
// never slide), settles turned toward the table; after the buy he turns to the lens and walks off with the painting.
const WALK_IN = { f0: A, stop: GB.buy - 10, settle: GB.buy - 2 };          // 996 -> 1066 stopped, 1074 settled
const DECEL = 14;                                                          // frames of slowing down before the stop
const V = WALK.speed / 30;                                                 // metres per frame at full pace
const S_TOTAL = V * (WALK_IN.stop - WALK_IN.f0 - DECEL) + V * DECEL / 2;   // the walked distance
const START: V3 = [HERO_AT[0] - S_TOTAL * 0.985, 0, HERO_AT[2] + 0.32];
/** distance walked by frame f (constant speed, then a linear slow-down to 0 at the stop) */
const walkS = (f: number) => {
  const a = WALK_IN.stop - DECEL;
  if (f <= WALK_IN.f0) return 0;
  if (f <= a) return V * (f - WALK_IN.f0);
  const u = Math.min(DECEL, f - a);
  return V * (a - WALK_IN.f0) + V * (u - (u * u) / (2 * DECEL));
};
/** walking off: from GB.away, toward the lens, speeding up over 10 frames */
const offS = (f: number) => { const u = Math.max(0, f - GB.away); return V * 0.9 * (u < 10 ? (u * u) / 20 : u - 5); };
const OFF_YAW = 14;
export const heroPos = (f: number): { pos: V3; yaw: number; walkW: number; cycle: number } => {
  const s = walkS(f), k = Math.min(1, s / S_TOTAL);
  const pos: V3 = [lerp(START[0], HERO_AT[0], k), 0, lerp(START[2], HERO_AT[2], gl5(0, 1, k))];
  const yaw = key1(f, [[A, 76], [WALK_IN.stop - 16, 86], [WALK_IN.settle, 70], [GB.lift - 4, 70], [GB.away - 2, OFF_YAW]]);
  const o = offS(f), ya = (OFF_YAW * Math.PI) / 180;
  if (o > 0) { pos[0] += Math.sin(ya) * o; pos[2] += Math.cos(ya) * o; }
  const walkW = f < WALK_IN.stop + 6 ? 1 - ss(WALK_IN.stop - 6, WALK_IN.stop + 6, f) : ss(GB.away - 2, GB.away + 8, f);
  const cycle = f < GB.away - 2 ? s / WALK.speed : (s + o) / WALK.speed;
  return { pos, yaw, walkW, cycle };
};
/** the painting: on the table, then carried in front of his chest, its face to the lens (house-local matrix) */
const PAINT_TABLE = (() => new THREE.Matrix4().compose(new THREE.Vector3(...PAINT_ON), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, 0)), new THREE.Vector3(1, 1, 1)))();
const carried = (f: number) => {
  const hp = heroPos(f);
  const p = fromP([0, 0.7, 0.28], hp.pos, hp.yaw, HK);
  return new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, (hp.yaw * Math.PI) / 180, 0, "YXZ")), new THREE.Vector3(1, 1, 1));
};
export const paintingM = (f: number) => {
  const k = gl5(GB.lift - 2, GB.lift + 12, f);
  if (k <= 0) return PAINT_TABLE.clone();
  const m = mixMat(PAINT_TABLE, carried(f), k);
  return new THREE.Matrix4().makeTranslation(0, 0.08 * Math.sin(Math.PI * k), 0).multiply(m);   // lifted clear of the table
};
/** painting-local grips on its side frames (scaled by PS) */
const PGRIP = (side: 1 | -1): V3 => [side * (PAINTING.w / 2 - 0.02) * PS, PAINTING.h * 0.45 * PS, -0.02];

const heroBase = (f: number): Omit<YouProps, "seed"> => {
  const hp = heroPos(f);
  const lean = key1(f, [[A, 4], [GB.lift - 12, 4], [GB.lift - 4, 13], [GB.lift + 6, 5], [GB.away, 3]]);
  const stand: PoseDef = { pelvis: [lean * 0.3, 0, 0], spine: [lean, 0, 0], neck: [3, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5], shL: [3, 0, 8], shR: [3, 0, -8], elL: -12, elR: -12 };
  const pose: PoseInput = hp.walkW > 0.01 ? [stand, { pose: POSES.walk as (t: number) => PoseDef, w: hp.walkW, t: hp.cycle, ...(f > GB.away - 4 ? { mask: "legs" as const } : {}) }] : stand;
  const look: [number, number, number] = [
    key1(f, [[A, -4], [A + 40, -10], [WALK_IN.stop, -14], [GB.buy - 2, -8], [GB.buy + 4, 10], [GB.pay + 4, 12], [GB.pay + 8, -14], [GB.lift + 4, -6], [GB.away, 4]]),
    key1(f, [[A, -2], [A + 40, -8], [WALK_IN.stop, -12], [GB.buy - 2, -14], [GB.buy + 4, -2], [GB.pay + 8, -16], [GB.lift + 2, -10], [GB.lift + 10, -2]]),
    0,
  ];
  return { pose, t: f / 30, look, position: hp.pos, rotationY: hp.yaw, light: GLIGHT };
};
/** the hero's hands: the right hand fishes the five out of his pocket and holds it out; both hands then lift the painting */
const heroHands = (f: number): { reachL?: IK; reachR?: IK } => {
  const b = heroBase(f), hp = heroPos(f);
  const hw = (w: V3, pole: V3, rot: V3): IK => ikW(w, fromP(pole, hp.pos, hp.yaw, HK), hp.pos, hp.yaw, HK, rot);
  const freeR = youPoint(kidPlaced("hero", b), "haR"), freeL = youPoint(kidPlaced("hero", b), "haL");
  const fr: V3 = [freeR.x, freeR.y, freeR.z], fl: V3 = [freeL.x, freeL.y, freeL.z];
  const pocket = fromP([-0.13, 0.86, 0.07], hp.pos, hp.yaw, HK), mid = fromP([-0.16, 0.98, 0.24], hp.pos, hp.yaw, HK);
  const inPocket = ss(GB.buy - 9, GB.buy - 4, f), out = ss(GB.buy - 2, GB.pay - 2, f), back = ss(GB.pay + 3, GB.pay + 10, f);
  let wR = lerp3(fr, pocket, inPocket * (1 - ss(GB.buy - 3, GB.buy + 1, f)));
  if (f >= GB.buy - 3) wR = lerp3(lerp3(pocket, mid, ss(GB.buy - 3, GB.buy + 2, f)), BILL_MEET, out);
  if (f >= GB.pay + 3) wR = lerp3(BILL_MEET, fr, back);
  const grab = ss(GB.lift - 9, GB.lift - 2, f), pm = paintingM(f);
  const gL = ptIn(pm, PGRIP(1)), gR = ptIn(pm, PGRIP(-1));
  // his left = the grip on the person's +x side
  const pl = toP(gL, hp.pos, hp.yaw, HK)[0] > toP(gR, hp.pos, hp.yaw, HK)[0] ? [gL, gR] : [gR, gL];
  const wL = lerp3(fl, pl[0], grab);
  if (grab > 0) wR = lerp3(wR, pl[1], grab);
  const active = f >= GB.buy - 10;
  return {
    reachL: grab > 0 ? hw(wL, [0.6, 0.4, -0.3], [lerp(-20, -10, grab), lerp(0, 70, grab), lerp(0, -10, grab)]) : undefined,
    reachR: active ? hw(wR, [-0.6, 0.4, -0.3], [lerp(-60, -10, grab), lerp(0, -70, grab), lerp(10, 10, grab)]) : undefined,
  };
};
/** where the five changes hands, above the table edge between them */
const BILL_MEET: V3 = [4.42, 1.0, 3.6];
const Hero: React.FC<{ f: number }> = ({ f }) => {
  const placed = { ...heroBase(f), ...heroHands(f) };
  const e = exprs(f, [[A, "curious"], [A + 54, "wonder"], [GB.buy - 4, "smirk"], [GB.pay + 6, "smile"], [GB.lift + 6, "laugh"], [GB.away + 2, "smile"]], [1022, 1046]);
  return <Kid who="hero" {...placed} expr={e.expr} blink={e.blink} />;
};
/** the crumpled five: in his right hand (out of the pocket) -> in her left hand -> dropped in the cash box */
const billM = (f: number): THREE.Matrix4 | null => {
  if (f < GB.buy - 3 || f > GB.pay + 13) return null;
  const inHand = (m: THREE.Matrix4) => m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, -0.085, 0.03), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0.2, 1.2)), new THREE.Vector3(1.7, 1.7, 1.7)));
  if (f < GB.pay) return inHand(youMats(kidPlaced("hero", { ...heroBase(f), ...heroHands(f) })).haR);
  return inHand(youMats(sellerPlaced(f)).haL);
};

const Friend: React.FC<{ f: number }> = ({ f }) => {
  // browsing table B: he leans to look at an item, picks it up, puts it back, moves along the table
  const sway = Math.sin(f * 0.045) * 0.18, pos: V3 = [FRIEND_AT[0] + sway, 0, FRIEND_AT[2]];
  const lean = 10 + 8 * Math.sin(f * 0.09 + 1);
  const hw = (w: V3, pole: V3, rot: V3 = [-70, 0, 0]): IK => ikW(w, pole, pos, 180, FK, rot);
  const pose: PoseDef = { pelvis: [lean * 0.5, 0, 0], spine: [lean, 0, 0], neck: [10, 0, 0], head: [4, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] };
  const item: V3 = [pos[0] + 0.08 * Math.sin(f * 0.11), 0.95, 1.02];
  const placed: Omit<YouProps, "seed"> = { pose, t: f / 30 + 4, reachL: hw([pos[0] - 0.2, 0.84, 1.05], [pos[0] - 0.5, 0.8, 1.6]), reachR: hw(item, [pos[0] + 0.5, 0.9, 1.6]), look: [10 * Math.sin(f * 0.05), -14, 0], position: pos, rotationY: 180, light: GLIGHT, spec: FRIEND_SPEC };
  return <FriendKid {...placed} expr="curious" blink={exprs(f, [[0, "curious"]], blinkList(A, A + 400, 78, 30)).blink} />;
};

const SELLER_YAW = -62;
const sellerPlaced = (f: number): Omit<YouProps, "seed"> => {
  const k = SELLER.height ?? 1, pos = SELLER_AT, yaw = SELLER_YAW;
  const hw = (w: V3, pole: V3, rot: V3 = [-70, 0, 0]): IK => ikW(w, fromP(pole, pos, yaw, k), pos, yaw, k, rot);
  const restL = fromP([0.2, 0.84, 0.12], pos, yaw, k), restR = fromP([-0.2, 0.84, 0.12], pos, yaw, k);
  const meet: V3 = [BILL_MEET[0] + 0.05, BILL_MEET[1] + 0.01, BILL_MEET[2] - 0.01], box: V3 = [4.72, 0.93, 2.86];
  // her left hand takes the five (meets his hand), carries it to the cash box, then back; her right hand rests on the table edge
  const take = ss(GB.pay - 7, GB.pay - 1, f), toBox = ss(GB.pay + 2, GB.pay + 11, f), home = ss(GB.pay + 14, GB.pay + 24, f);
  let wL = lerp3(restL, meet, take);
  if (f >= GB.pay + 2) wL = lerp3(lerp3(meet, box, toBox), restL, home);
  const reachL = hw(wL, [0.6, 0.4, -0.4], [-60, 0, 10]);
  const reachR = hw([lerp(restR[0], 4.86, 0.6), lerp(restR[1], 0.78, 0.6), lerp(restR[2], 3.3, 0.6)], [-0.6, 0.4, -0.4], [-80, 0, -10]);
  const look: [number, number, number] = [key1(f, [[A, 0], [GB.buy, -8], [GB.pay + 4, 10], [GB.pay + 12, -6], [GB.lift + 4, -12]]), key1(f, [[A, -4], [GB.pay - 4, -10], [GB.pay + 6, -18], [GB.pay + 14, -4]]), 0];
  const lean = 2 + 6 * take * (1 - home);
  return { spec: SELLER, pose: { pelvis: [lean * 0.3, 0, 0], spine: [lean, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: f / 30 + 8, reachL, reachR, look, position: pos, rotationY: yaw, scale: k, light: GLIGHT };
};
const Seller: React.FC<{ f: number }> = ({ f }) => {
  const e = exprs(f, [[A, "smile"], [GB.pay + 6, "smile"]], blinkList(A, GB.away + 20, 72, 9));
  return <You {...sellerPlaced(f)} seed={71} expr={e.expr} blink={e.blink} />;
};

// ---------------------------------------------------------------- the junk
const ITEMS_A: JunkItem[] = [
  { k: "books", x: -0.7, z: 0.1, yaw: 0.3 }, { k: "bowl", x: -0.4, z: -0.15 }, { k: "shoebox", x: -0.15, z: 0.15, yaw: 0.4 }, { k: "truck", x: -0.05, z: -0.15, yaw: 1.9 },
  { k: "lamp", x: 0.62, z: 0.15 }, { k: "bear", x: 0.4, z: -0.12, yaw: 2.6 }, { k: "clock", x: 0.85, z: -0.1, yaw: 3.0 }, { k: "teapot", x: 0.2, z: 0.15, yaw: 0.6 },
];
const ITEMS_B: JunkItem[] = [
  { k: "vase", x: -0.7, z: 0.0 }, { k: "shoebox", x: -0.3, z: 0.1, yaw: 0.2 }, { k: "robot", x: 0.05, z: -0.05, yaw: 3.3 }, { k: "bowl", x: 0.4, z: 0.1 }, { k: "frame", x: 0.7, z: -0.1, yaw: 0.5 }, { k: "box", x: 0.15, z: 0.22, yaw: 0.7, s: 0.7 },
];

export const GarageSale: React.FC<{ f: number }> = ({ f }) => {
  const h = H();
  const bill = billM(f);
  const pm = paintingM(f).multiply(new THREE.Matrix4().makeScale(PS, PS, PS));
  return (
    <>
      <NightStreet sky={1} target={GW([4, 0, 4])} shadow={14} moon={false} stars={0} cars={false} />
      <group position={[h.x, 0, h.z]} rotation={[0, h.yaw, 0]}>
        <GarageTable id="luckGA" p={[TA[0], 0, TA[2]]} yaw={Math.PI / 2} items={ITEMS_A} cloth={["#e8d9b4", "#d6ba7c"]} />
        <GarageTable id="luckGB" p={[3.4, 0, 0.95]} yaw={0} items={ITEMS_B} cloth={["#d6e4ea", "#b9cfd8"]} />
        <GarageTable id="luckGC" p={[1.0, 0, 2.2]} yaw={0.3} items={[{ k: "box", x: -0.4, z: 0 }, { k: "books", x: 0.1, z: 0.1 }, { k: "vase", x: 0.5, z: 0, s: 0.8 }]} cloth={["#e7d0d0", "#c99a9a"]} len={1.4} />
        {/* boxes on the ground by the garage door */}
        {[[2.6, 0.7, 0.4], [3.1, 0.35, 0.3], [5.4, 0.6, 0.5]].map(([x, z, s], i) => (
          <mesh key={i} position={[x, 0.17 + 0.0, z]} rotation={[0, 0.3 * i, 0]} castShadow><boxGeometry args={[0.5 * (1 + s), 0.34, 0.38 * (1 + s)]} /><meshStandardMaterial color={i % 2 ? "#b99a6a" : "#a88a5a"} roughness={0.9} /></mesh>
        ))}
        <SaleSign p={[7.0, 0, 8.6]} yaw={0.15} />
        <LawnChair p={[5.7, 0, 2.5]} yaw={-1.2} />
        <CashBox p={[4.72, 0.742, 2.8]} yaw={0.5} />
        <PriceTag p={[4.1, 0.76, 3.6]} yaw={0.3} />
        <Painting matrix={pm} />
        {bill ? <Bill5 matrix={bill} /> : null}
        {f > GB.pay + 13 ? <Bill5 matrix={mat4([4.7, 0.845, 2.84], [-Math.PI / 2, 0.5, 0], 1.6)} seed={5} /> : null}
        <Friend f={f} />
        <Seller f={f} />
        <Hero f={f} />
      </group>
    </>
  );
};
void Backpack;
