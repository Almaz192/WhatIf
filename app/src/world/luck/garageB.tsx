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
import { You, youMats, YouProps, YouSpec } from "../../cast/You";
import { POSES } from "../../cast/rig";
import type { IK, PoseDef } from "../../cast/rig";
import { Kid, kidPlaced, Backpack, HERO, FRIEND, EXTRAS, mute } from "../../videos/luck/cast";
import { GarageTable, Painting, PAINTING, Bill5, SaleSign, PriceTag, CashBox, LawnChair, JunkItem } from "./propsB";
import { V3, blinkList, exprs, gl5, ikW, lerp, lerp3, mat4, ss, FriendKid } from "./kitB";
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

export const heroPos = (f: number): { pos: V3; yaw: number; walking: boolean } => {
  const walkEnd = GB.buy - 12;                     // arrives and stops at 1062
  const x0 = HERO_AT[0] - 1.22 * ((walkEnd - A) / 30);
  if (f < walkEnd) return { pos: [lerp(x0, HERO_AT[0], (f - A) / (walkEnd - A)), 0, HERO_AT[2] + 0.3 * (1 - ss(A, walkEnd, f))], yaw: 90 - 16 * (1 - ss(A, walkEnd, f)) + 0 * f, walking: true };
  const turn = ss(GB.lift - 6, GB.lift + 8, f), away = f > GB.away ? (f - GB.away) / 30 : 0;
  const yaw = lerp(62, 12, turn);
  const pos: V3 = [HERO_AT[0] + 0.05 * turn, 0, HERO_AT[2] + 0.4 * turn + 1.0 * away * 1.1];
  return { pos, yaw, walking: false };
};
export const painting = (f: number) => {
  const k = gl5(GB.lift - 2, GB.lift + 10, f);
  const hp = heroPos(f);
  const held: V3 = [hp.pos[0] + 0.08, 0.72, hp.pos[2] + 0.34];
  const pos = lerp3(PAINT_ON, [held[0], held[1] - 0.0, held[2]], k);
  return { pos, rot: [lerp(-0.2, -0.12, k), 0, 0] as V3, k };
};

const Hero: React.FC<{ f: number }> = ({ f }) => {
  const hp = heroPos(f), t = f / 30;
  const pay = ss(GB.buy, GB.pay, f) * (1 - ss(GB.pay + 6, GB.pay + 14, f)), pa = painting(f);
  const hw = (w: V3, pole: V3, rot: V3 = [-60, 0, 0]): IK => ikW(w, pole, hp.pos, hp.yaw, HK, rot);
  const fwdX = Math.sin((hp.yaw * Math.PI) / 180), fwdZ = Math.cos((hp.yaw * Math.PI) / 180);
  let pose: PoseDef | ((t: number) => PoseDef) = hp.walking ? (POSES.walk as (t: number) => PoseDef) : { pelvis: [2, 0, 0], spine: [6, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] };
  let reachL: IK | undefined, reachR: IK | undefined;
  const look: [number, number, number] = [0, 0, 0];
  if (!hp.walking) {
    const billAt: V3 = [4.47, 1.02, 3.58];
    // right hand (the -z side when he faces +x): out with the crumpled five and back to the pocket-side after
    const pocket: V3 = [hp.pos[0] + 0.12 * fwdX, 0.8, hp.pos[2] - 0.02 + 0.12 * fwdZ];
    const out = pay;
    reachR = out > 0.01 ? hw(lerp3(pocket, billAt, out), [hp.pos[0], 1.1, hp.pos[2] - 0.6], [-70, 0, 10]) : undefined;
    // the painting: both hands on it (the left hand on its left edge, the right below) as it comes to his chest
    const lifting = ss(GB.lift - 8, GB.lift - 1, f);
    if (lifting > 0.01) {
      const grabL: V3 = [pa.pos[0] - 0.25, pa.pos[1] + 0.3, pa.pos[2] - 0.07], grabR: V3 = [pa.pos[0] + 0.25, pa.pos[1] + 0.12, pa.pos[2] - 0.07];
      const rest: V3 = [hp.pos[0], 0.85, hp.pos[2]];
      reachL = hw(lerp3(rest, grabL, lifting), [hp.pos[0] - 0.4, 1.0, hp.pos[2] + 0.2], [-70, 0, -30]);
      reachR = hw(lerp3(reachR ? billAt : rest, grabR, lifting), [hp.pos[0] + 0.4, 0.9, hp.pos[2] + 0.2], [-70, 0, 30]);
    }
    look[0] = lerp(-10, 0, ss(GB.lift - 10, GB.lift + 8, f)); look[1] = -4 + 4 * ss(GB.lift, GB.lift + 10, f);
  } else {
    look[0] = -8 * ss(A + 30, A + 56, f) * 0;   // (kept: head turns toward the painting below)
    look[1] = 0;
  }
  // head: eyes on the painting once he is close (the head turns toward +x / the table), a glance at the seller
  const toTable = ss(A + 40, A + 58, f);
  if (hp.walking) { look[0] = 0; look[1] = -6 * toTable; }
  void pose;
  const e = exprs(f, [[A, "curious"], [A + 54, "wonder"], [GB.buy, "smirk"], [GB.pay + 8, "smile"], [GB.lift + 4, "smile"]], blinkList(A, GB.away + 14, 66, 22));
  const placed: Omit<YouProps, "seed"> = { pose: hp.walking ? (POSES.walk as (t: number) => PoseDef) : pose as PoseDef, t: hp.walking ? (t - A / 30) : t, reachL, reachR, look, position: hp.pos, rotationY: hp.yaw, light: GLIGHT };
  const m = youMats(kidPlaced("hero", placed));
  // the bill sits in his right hand while he holds it out; the seller takes it at GB.pay
  const taken = f >= GB.pay + 2;
  void m;
  return <Kid who="hero" {...placed} expr={e.expr} blink={e.blink} />;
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

const Seller: React.FC<{ f: number }> = ({ f }) => {
  const k = SELLER.height ?? 1, pos = SELLER_AT, yaw = -62;
  const take = ss(GB.pay - 2, GB.pay + 3, f) * (1 - ss(GB.pay + 6, GB.pay + 16, f));
  const box = ss(GB.pay + 4, GB.pay + 14, f) * (1 - ss(GB.pay + 14, GB.pay + 24, f));
  const hw = (w: V3, pole: V3, rot: V3 = [-70, 0, 0]): IK => ikW(w, pole, pos, yaw, k, rot);
  // her left hand (toward the hero: she faces -x, so her left is the -z... she is turned 3/4 to the lens) takes the bill
  const reachL = hw(lerp3([pos[0] - 0.1, 0.85, pos[2] - 0.05], [4.52, 1.02, 3.58], take), [pos[0], 1.1, pos[2] - 0.6]);
  const reachR = hw(lerp3([pos[0] - 0.12, 0.85, pos[2] + 0.1], [4.7, 0.9, 3.1], box), [pos[0], 1.1, pos[2] + 0.6]);
  const e = exprs(f, [[A, "smile"], [GB.pay + 6, "smile"]], blinkList(A, GB.away + 20, 72, 9));
  const placed: Omit<YouProps, "seed"> = { spec: SELLER, pose: { pelvis: [2, 0, 0], spine: [4, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: f / 30 + 8, reachL, reachR, look: [lerp(0, -10, take), -4, 0], position: pos, rotationY: yaw, scale: k, light: GLIGHT };
  return <You {...placed} seed={71} expr={e.expr} blink={e.blink} />;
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
  const h = H(), pa = painting(f);
  const held = pa.k > 0.5;
  // a crumpled five in his hand while he holds it out, in the seller's hand after
  const bill = (() => {
    const pay = ss(GB.buy, GB.pay, f);
    if (f < GB.buy || f > GB.pay + 6) return null;
    const p: V3 = lerp3([HERO_AT[0] + 0.18, 0.85, HERO_AT[2]], [4.48, 1.03, 3.58], pay);
    return mat4(p, [Math.PI / 2 - 0.3, 0.4, 0], 1.7);
  })();
  const boxBill = f > GB.pay + 6 ? mat4([5.0, 0.77, 3.0], [-Math.PI / 2, 0.3, 0], 1) : null;
  void boxBill;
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
        <Painting p={pa.pos} rot={pa.rot} scale={PS} />
        {bill ? <Bill5 matrix={bill} /> : null}
        <Friend f={f} />
        <Seller f={f} />
        <Hero f={f} />
      </group>
    </>
  );
};
void Backpack;
