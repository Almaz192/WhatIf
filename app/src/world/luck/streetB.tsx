// What If 08 "Infinite Luck" (agent B): the daytime main street of world/ten/town.tsx for two beats of the montage (s11):
//   TrafficScene (1172-1222) "Every guess is right": he walks along the north sidewalk toward the lens; the traffic lights down
//     the street turn green by themselves, one after the other, just as he comes level. The friend walks two steps behind him,
//     out of focus, eyes on his phone (grey hoodie, orange backpack).
//   BusScene (1262-1306) "Every bus waits for you": a clean modern bus stands at the stop; its front doors open exactly in
//     front of him (1268-1276); he steps up; the friend hurries up behind him; the doors close in his face (1296-1304).
// All in the world frame of MainStreet (x east, the north sidewalk at z -7.1, the roadway z -5..5).
import React from "react";
import * as THREE from "three";
import { TownLight, MainStreet } from "../ten/town";
import { Bus, BUS_X, BUS_Z, DOOR_X } from "./busB";
import { YouProps } from "../../cast/You";
import { POSES, RUN } from "../../cast/rig";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { Kid, kidPlaced, HERO, FRIEND, mute } from "../../videos/luck/cast";
import { youMats } from "../../cast/You";
import { Parts, V3, box, cyl, std, StaticParts } from "../sleep/nightsKit";
import { blinkList, exprs, ikW, lerp, ss, FriendKid } from "./kitB";

export const ST_LIGHT = { gain: 1.0, tint: 0.3 };
const FK = FRIEND.height ?? 1;
const FRIEND_SPEC = mute(FRIEND, 0.12);
export const T_START = 1172;
/** a phone in the friend's right hand (a slab with a lit screen), held up to read */
const FriendPhone: React.FC<{ p: YouProps }> = ({ p }) => {
  const m = youMats(p).haR;
  const M = React.useMemo(() => ({ body: std("#1e2026", 0.35, 0.3), scr: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#9fd0ff", emissiveIntensity: 1.1 }) }), []);
  return (
    <group matrixAutoUpdate={false} matrix={m}>
      <group position={[0, -0.1, 0.045]} rotation={[-1.2, 0, 0]}>
        <mesh material={M.body}><boxGeometry args={[0.07, 0.15, 0.008]} /></mesh>
        <mesh material={M.scr} position={[0, 0, 0.0045]}><planeGeometry args={[0.064, 0.142]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- traffic signals
const sigMats = () => ({ pole: std("#3a4046", 0.5, 0.6), head: std("#23262a", 0.6), hood: std("#1a1c1f", 0.7) }) as Record<string, THREE.Material>;
/** a signal on a mast arm: the pole stands at the curb (z -5.75), the arm reaches over the road (+z) and the head hangs at its end
 *  with the lamps on its -x face (looking west, toward the lens). green 0 = red, 1 = green */
export const Signal: React.FC<{ x: number; green: number }> = ({ x, green }) => {
  const M = React.useMemo(sigMats, []);
  const lamp = React.useMemo(() => ({
    red: new THREE.MeshStandardMaterial({ color: "#5a1410", emissive: "#ff2a1a", emissiveIntensity: 0, roughness: 0.4 }),
    yel: new THREE.MeshStandardMaterial({ color: "#3a3010", roughness: 0.4 }),
    grn: new THREE.MeshStandardMaterial({ color: "#10501c", emissive: "#2aff5a", emissiveIntensity: 0, roughness: 0.4 }),
  }), []);
  const g = ss(0, 1, green);
  lamp.red.emissiveIntensity = 4.2 * (1 - g); lamp.grn.emissiveIntensity = 4.6 * g;
  const zp = -5.75, arm = 3.4, zh = zp + arm;
  const build = () => {
    const P: Parts = {};
    cyl(P, "pole", [0, 0, 0], 0.13, 0.1, 5.6, 12);
    box(P, "pole", [-0.06, 0.06], [5.18, 5.3], [0, arm]);
    box(P, "head", [-0.2, 0.2], [4.22, 5.38], [arm - 0.2, arm + 0.2]);
    for (let i = 0; i < 3; i++) box(P, "hood", [-0.3, -0.2], [4.36 + i * 0.36 + 0.2, 4.36 + i * 0.36 + 0.26], [arm - 0.2, arm + 0.2]);
    return P;
  };
  return (
    <group position={[x, 0, zp]}>
      <StaticParts id="luckSignal" build={build} mats={M} />
      {([["red", 5.06], ["yel", 4.7], ["grn", 4.34]] as const).map(([k, y]) => (
        <mesh key={k} position={[-0.205, y, arm]} rotation={[0, -Math.PI / 2, 0]} material={lamp[k]}><circleGeometry args={[0.13, 20]} /></mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- the walk
const heroWalk = (f: number): { pos: V3; yaw: number } => ({ pos: [11.8 - 1.22 * ((f - T_START) / 30), 0, -7.1], yaw: -90 });
const SIG_X = [13, 20, 27, 34, 41];
export const sigGreen = (i: number, f: number) => ss(T_START + 10 + i * 9, T_START + 14 + i * 9, f);

export const TrafficScene: React.FC<{ f: number }> = ({ f }) => {
  const h = heroWalk(f), t = (f - T_START) / 30;
  const e = exprs(f, [[T_START, "smirk"], [T_START + 20, "smile"], [T_START + 40, "smirk"]], blinkList(T_START, T_START + 60, 58, 8));
  const hero: Omit<YouProps, "seed"> = { pose: POSES.walk as (t: number) => PoseDef, t, position: h.pos, rotationY: h.yaw, light: ST_LIGHT, look: [0, 0, 0] };
  const fx = h.pos[0] + 1.9, fz = -6.55;
  const fr: Omit<YouProps, "seed"> = { pose: POSES.walk as (t: number) => PoseDef, t: t + 0.3, position: [fx, 0, fz], rotationY: -90, light: ST_LIGHT, spec: FRIEND_SPEC, look: [0, -26, 0],
    reachR: ikW([fx - 0.18, 1.12, fz + 0.16], [fx, 1.0, fz + 0.5], [fx, 0, fz], -90, FK, [-50, 0, 0]) };
  return (
    <>
      <TownLight target={[h.pos[0], 1, -7]} shadowSize={14} />
      <MainStreet coupe={false} />
      {SIG_X.map((x, i) => <Signal key={x} x={x} green={sigGreen(i, f)} />)}
      <Kid who="hero" {...hero} expr={e.expr} blink={e.blink} />
      <FriendKid {...fr} expr="neutral" blink={exprs(f, [[0, "neutral"]], blinkList(T_START, T_START + 60, 70, 30)).blink} />
      <FriendPhone p={kidPlaced("friend", fr)} />
    </>
  );
};

// ---------------------------------------------------------------- the bus stop
export const BUS = { x: BUS_X, z: BUS_Z, doorX: DOOR_X, open0: 1266, open1: 1276, close0: 1296, close1: 1304 };
export const busDoor = (f: number) => ss(BUS.open0, BUS.open1, f) * (1 - ss(BUS.close0, BUS.close1, f));
const BusStopFurniture: React.FC = () => {
  const M = React.useMemo(() => ({ pole: std("#3a4046", 0.5, 0.6), sign: std("#2f6fa8", 0.6), white: std("#f4f1e8", 0.6), bench: std("#8a6a44", 0.8) }) as Record<string, THREE.Material>, []);
  const build = () => {
    const P: Parts = {};
    cyl(P, "pole", [BUS.doorX - 1.9, 0, -5.9], 0.04, 0.04, 2.6, 8);
    box(P, "sign", [BUS.doorX - 1.9 - 0.22, BUS.doorX - 1.9 + 0.22], [2.1, 2.55], [-5.94, -5.9]);
    box(P, "white", [BUS.doorX - 1.9 - 0.12, BUS.doorX - 1.9 + 0.12], [2.2, 2.45], [-5.9, -5.895]);
    box(P, "bench", [BUS.doorX + 2.0, BUS.doorX + 3.6], [0.45, 0.5], [-8.1, -7.7]); box(P, "bench", [BUS.doorX + 2.0, BUS.doorX + 3.6], [0.5, 0.95], [-8.14, -8.1]);
    for (const x of [BUS.doorX + 2.1, BUS.doorX + 3.5]) box(P, "pole", [x - 0.03, x + 0.03], [0, 0.45], [-8.0, -7.8]);
    return P;
  };
  return <StaticParts id="luckBusStop2" build={build} mats={M} />;
};
/** the hero's path in: waits at the curb facing the doors, steps up (curb 0 -> step 0.15 -> floor 0.30) and walks down the aisle */
export const heroBus = (f: number): { pos: V3; yaw: number; walking: boolean } => {
  const a = ss(1277, 1292, f), b = ss(1292, 1300, f);
  const z = a < 1 ? lerp(-5.8, -4.0, a) : -4.0, x = DOOR_X + 0.9 * b;
  const y = 0.15 * ss(0.3, 0.45, a) + 0.15 * ss(0.5, 0.7, a);
  return { pos: [x, y, z], yaw: a < 1 ? 0 : lerp(0, 90, ss(0, 1, b * 2)), walking: (a > 0.01 && a < 1) || (b > 0.01 && b < 1) };
};
export const busFriendAt = (f: number): V3 => { const fk = ss(1264, 1297, f); return [lerp(BUS.doorX - 4.2, BUS.doorX - 0.2, fk), 0, lerp(-6.5, -5.65, fk)]; };
// ---- draft 3, ext "bus" (scene frames 1306-1381): the bus pulls away west; the friend spins round and sprints after it along
// the sidewalk, keeps level with the doors for a moment, falls behind, slows and stops, arms dropping. (Frames < 1305 unchanged.)
export const BUS_GO = 1305;
/** how far the bus has driven west by frame f (pulls away briskly: 5 m/s2, to 13 m/s) */
export const busDx = (f: number) => { const t = Math.max(0, f - BUS_GO) / 30, a = 6.5, vm = 13, tr = vm / a; return t < tr ? 0.5 * a * t * t : 0.5 * a * tr * tr + vm * (t - tr); };
/** the bus doors' world x at frame f (the gap the friend loses) */
export const busDoorX = (f: number) => DOOR_X - busDx(f);
const CH = { go: 1308, slow: 1345, stop: 1362, a: 7.0, v: 4.6 };
/** the friend's chase: distance run west from his spot at the doors (a hard sprint, then he gives up) */
const chaseS = (f: number) => {
  const t = Math.max(0, f - CH.go) / 30, tr = CH.v / CH.a, ts = (CH.slow - CH.go) / 30, td = (CH.stop - CH.slow) / 30;
  const run = (x: number) => (x < tr ? 0.5 * CH.a * x * x : 0.5 * CH.a * tr * tr + CH.v * (x - tr));
  if (t <= ts) return run(t);
  const u = Math.min(td, t - ts);
  return run(ts) + CH.v * (u - (u * u) / (2 * td));
};
export const friendChaseX = (f: number) => busFriendAt(1297)[0] - chaseS(f);
/** a flat-out sprint: the run cycle with a deeper forward lean, a bigger arm pump and longer strides */
const sprint = (t: number): PoseDef => {
  const p = (POSES.run as (t: number) => PoseDef)(t), v = (k: keyof PoseDef) => p[k] as V3;
  const amp = (x: V3, kx: number, add = 0): V3 => [x[0] * kx + add, x[1], x[2]];
  return { ...p, pelvis: amp(v("pelvis"), 1, 8), spine: amp(v("spine"), 1, 12), neck: amp(v("neck"), 1, -8), head: amp(v("head"), 1, -6),
    shL: amp(v("shL"), 1.45, -4), shR: amp(v("shR"), 1.45, -4), hipL: amp(v("hipL"), 1.2), hipR: amp(v("hipR"), 1.2) };
};
const friendChase = (f: number): Omit<YouProps, "seed"> => {
  const p0 = busFriendAt(1297), s = chaseS(f);
  const pos: V3 = [p0[0] - s, 0, lerp(p0[2], -6.15, ss(CH.go, CH.go + 16, f))];   // the middle of the sidewalk: clear of the hydrant at the curb
  const runW = ss(CH.go - 2, CH.go + 3, f) * (1 - ss(CH.slow + 4, CH.stop - 1, f));
  const slump = ss(CH.stop - 3, CH.stop + 8, f), pant = slump * 0.5 * (1 + Math.sin((f - CH.stop) * 0.55));
  // gives up: shoulders and arms drop, head hangs, panting
  const stand: PoseDef = { pelvis: [3 + 6 * slump, 0, 0], spine: [6 + 16 * slump + 2 * pant, 0, 0], neck: [26 * slump, 0, 0], head: [8 * slump, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5], shL: [6 * slump, 0, 4], shR: [6 * slump, 0, -4], elL: -6, elR: -6 };
  const pose: PoseInput = runW > 0.01 ? [stand, { pose: sprint, w: runW, t: s / (RUN.speed * 1.18) + 0.1 }] : stand;
  // he had turned away (195) as the doors shut: spins back to face west (270) and goes
  const yaw = 195 + 75 * ss(1304, 1309, f);
  return { pose, t: f / 30, position: pos, rotationY: yaw, light: ST_LIGHT, look: [0, lerp(4, -10, slump), 0] };
};
export const BusScene: React.FC<{ f: number }> = ({ f }) => {
  const door = busDoor(f), h = heroBus(f), dx = busDx(f);
  const hero: Omit<YouProps, "seed"> = { pose: h.walking ? (POSES.walk as (t: number) => PoseDef) : { pelvis: [2, 0, 0], spine: [4, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: ((f - 1277) / 30) * 1.5, position: [h.pos[0] - dx, h.pos[1], h.pos[2]], rotationY: h.yaw, light: ST_LIGHT, look: [lerp(24, 0, ss(1266, 1276, f)), 0, 0] };
  const e = exprs(f, [[1262, "wonder"], [1272, "smile"]], blinkList(1262, 1306, 60, 7));
  // the friend hurries up from the west (ahead of the bus) and reaches the doors just as they shut, then turns away
  const fk = ss(1264, 1297, f), p = busFriendAt(f);
  const fr: Omit<YouProps, "seed"> = f >= 1305 ? friendChase(f) : { pose: fk > 0.02 && fk < 0.97 ? (POSES.run as (t: number) => PoseDef) : { pelvis: [-4 * ss(0.97, 1, fk), 0, 0], spine: [4, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: (f - 1264) / 30, position: p, rotationY: 90 * (1 - ss(0.82, 1, fk)) + 105 * ss(1299, 1306, f), light: ST_LIGHT, look: [0, 0, 0] };
  const fe = f < 1305 ? (fk > 0.9 ? "ohno" : "worried") : f < CH.stop - 4 ? "shout" : "sad";
  return (
    <>
      <TownLight target={[f < 1305 ? BUS.doorX + 1 : lerp(BUS.doorX + 1, friendChaseX(f) - 2, ss(1305, 1345, f)), 1, -6]} shadowSize={f < 1305 ? 12 : 18} />
      <MainStreet coupe={false} skipCars={(i) => i === 4} />
      <BusStopFurniture />
      <group position={[-dx, 0, 0]}><Bus door={door} /></group>
      <Kid who="hero" {...hero} expr={e.expr} blink={e.blink} />
      <FriendKid {...fr} expr={fe} blink={0} />
    </>
  );
};
void gl5Unused();
function gl5Unused() { return 0; }
void (null as unknown as IK);
