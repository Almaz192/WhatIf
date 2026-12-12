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
import { POSES } from "../../cast/rig";
import type { IK, PoseDef } from "../../cast/rig";
import { Kid, kidPlaced, HERO, FRIEND, EXTRAS, EXTRA_COLORS, mute } from "../../videos/luck/cast";
import { Bike, bikeAt, ridePath, riderPose, BikeState } from "../last/bike";
import { Parts, V3, box, rbox, cyl, std, StaticParts, wallWithHoles, WallClock } from "../sleep/nightsKit";
import { GarageTable, Painting, Magnifier, Glove, JunkItem } from "./propsB";
import { blinkList, exprs, gl5, ikW, lerp, lerp3, mat4, ss, FriendKid } from "./kitB";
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

const Appraiser: React.FC<{ f: number }> = ({ f }) => {
  const k = APPR.height ?? 1, pos = APPR_AT, yaw = 180;
  const drop = ss(WB.million - 2, WB.million + 6, f), lean = 24 * (1 - ss(WB.million - 6, WB.million + 4, f)) + 4;
  const hw = (w: V3, pole: V3, rot: V3 = [-60, 0, 0]): IK => ikW(w, pole, pos, yaw, k, rot);
  // right hand (his right = world +x when he faces -z... he faces the lens (-z): his right is world -x): the magnifier over the painting; left hand flat on the table
  const m = magnifierAt(f);
  const hand: V3 = [-0.03 + 0.05 * Math.sin(f * 0.07), 1.06 + 0.04 * drop, -1.86];
  const reachR = hw(lerp3(hand, [hand[0] + 0.1, 1.2, hand[2] + 0.1], drop), [pos[0] + 0.8, 1.1, pos[2] - 0.5], [-60, 0, 0]);
  const reachL = hw([-0.35, 0.8, -1.75], [pos[0] - 0.7, 1.1, pos[2] - 0.5], [-85, 0, 10]);
  const e = exprs(f, [[S0, "curious"], [WB.million - 4, "shock"]], blinkList(S0, WB.million - 8, 52, 12));
  const placed: Omit<YouProps, "seed"> = { spec: APPR, pose: { pelvis: [lean * 0.3, 0, 0], spine: [lean, 0, 0], neck: [10 * (1 - drop), 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: f / 30 + 2, reachL, reachR, look: [lerp(0, 0, 0), lerp(-26, 6, drop), 0], position: pos, rotationY: yaw, scale: k, light: WS_LIGHT };
  const mats = youMats(placed);
  void m;
  return (
    <>
      <You {...placed} seed={73} expr={e.expr} blink={e.blink} />
      <Glove matrix={mats.haR} /><Glove matrix={mats.haL} />
    </>
  );
};

const Hero: React.FC<{ f: number }> = ({ f }) => {
  const pos = HERO_AT, yaw = 180, hold = ss(WB.million + 1, WB.million + 6, f);
  const placed0: Omit<YouProps, "seed"> = { pose: { pelvis: [3, 0, 0], spine: [8 * (1 - hold) + 2, 0, 0], neck: [6 * (1 - hold), 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: f / 30, look: [lerp(-14, 0, hold), lerp(-14, -2, hold), 0], position: pos, rotationY: yaw, light: WS_LIGHT };
  // hands: on the table edge until "million", then both hands on his head (palms outside the hair: 6 cm clear)
  const hh = (side: 1 | -1): IK => {
    const head = youMats(kidPlaced("hero", placed0)).head;
    const w = new THREE.Vector3(side * 0.235, 0.06, -0.03).applyMatrix4(head);
    const rest: V3 = [pos[0] - side * 0.2, 0.82, -1.72];
    const tgt: V3 = [w.x, w.y, w.z];
    return ikW(lerp3(rest, tgt, hold), [pos[0] - side * 0.9, 1.3, pos[2] - 0.5], pos, yaw, HK, [-20 + 0 * hold, 0, side * -50 * hold - side * 40 * (1 - hold)]);
  };
  const placed = { ...placed0, reachL: hh(1), reachR: hh(-1) };
  const e = exprs(f, [[S0, "curious"], [WB.million - 6, "wonder"], [WB.million + 1, "scared"], [WB.million + 14, "gasp"]], blinkList(S0, S0 + 200, 64, 20));
  return <Kid who="hero" {...placed} expr={e.expr} blink={e.blink} />;
};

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
const ITEMS: JunkItem[] = [{ k: "lamp", x: 0.7, z: 0.2 }, { k: "books", x: -0.7, z: 0.2, yaw: 0.2 }, { k: "bowl", x: 0.35, z: -0.2 }];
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
      <Painting matrix={mat4([PAINT_AT[0] + 0.15, 0.775, PAINT_AT[2] + 0.2], [-Math.PI / 2 + 0.05, 0, 0.0], 1)} scale={1} />
      <Magnifier matrix={mm} />
      <Appraiser f={f} />
      <Hero f={f} />
      <Bike2 f={f} />
      <Thief f={f} />
      <FriendOutside f={f} />
    </>
  );
};
