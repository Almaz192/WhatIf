// What If 08 "Infinite Luck": agent A's shots. shotsA() tiles s1, s2, s6-s9, s15, s16, s18 (hard cuts); s17 is two
// separate shots split17Left / split17Right (WiLuck clips x 0-540 of the left one and x 540-1080 of the right one);
// replayPhone(from, to) = s9 frozen at the friend's broken phone (B uses it in s13).
import React from "react";
import type { Shot } from "../../engine/Stage";
import type { V3 } from "../../engine/camera";
import { Coin } from "../../world/luck/coinA";
import { LuckStreet, COIN_AT } from "../../world/luck/wetStreetA";
import { SEG, W, EXT_AT, EXT_LEN } from "./timeline";
import * as THREE from "three";
import type { ExprName } from "../../cast/face";
import type { PoseInput, PoseDef } from "../../cast/rig";
import { WALK } from "../../cast/rig";
import { youMats } from "../../cast/You";
import { Kid, kidPlaced, HERO, FRIEND, KidWho } from "./cast";
import { FriendPhone, placeM, Hoodie } from "../../world/luck/propsA";
import { Rain } from "../../world/luck/rainA";
import { Flock, Pigeon } from "../../world/last/birds";
import { rng } from "../../world/util";
import { JOG } from "../../cast/rig";
import { LuckArena, PrizeCar, Spot, Confetti, Streamers, CrowdFlashes, seatW, seatNear, seatNextW, seatKey } from "../../world/luck/arenaA";
import { sitPose, sitCheer, sitClap, Ball, PLAYERS } from "../../world/inv/arenaCast";
import { starTex } from "../../world/luck/coinA";
import { NOINK } from "../../engine/ink";
import { youPoint } from "../../cast/You";
import { EXTRAS } from "./cast";
import { You } from "../../cast/You";
import { useCamRange } from "../../world/util";

/** the clip range for a shot (close-ups of a 24 mm coin need a near plane of 1-2 cm) */
const Near: React.FC<{ n?: number; far?: number }> = ({ n = 0.03, far = 1200 }) => { useCamRange(n, far); return null; };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a quadratic bezier a -> c -> b at u (smooth crane moves) */
const crane3 = (a: V3, c: V3, b: V3, u: number): V3 => lerp3(lerp3(a, c, u), lerp3(c, b, u), u);

// ================================================================ the coin on the wet street (s1, s15, s18): one framing
const C = COIN_AT;
/** a coin close-up pulled back by k with the lens narrowed by k: the same coin size and place on screen, but the coin
 *  farther than the engine's 0.3 m minimum focus distance (post.tsx clamps it), so it stays sharp */
type CoinCam = { pos: V3; look: V3; fov: number };
const DEG = Math.PI / 180;
const macro = (c: CoinCam, k: number): CoinCam => {
  // dolly back along the view axis about the coin's depth plane, lens narrowed by k: the coin keeps its size and its place on screen
  const P = new THREE.Vector3(...c.pos), F = new THREE.Vector3(...c.look).sub(P).normalize();
  const plane = P.clone().addScaledVector(F, new THREE.Vector3(...C).sub(P).dot(F));
  const p2 = plane.clone().addScaledVector(P.clone().sub(plane), k), l2 = p2.clone().add(F);
  return { pos: [p2.x, p2.y, p2.z], look: [l2.x, l2.y, l2.z], fov: (2 * Math.atan(Math.tan((c.fov / 2) * DEG) / k)) / DEG };
};
const lerpCam = (a: CoinCam, b: CoinCam, u: number): CoinCam => ({ pos: lerp3(a.pos, b.pos, u), look: lerp3(a.look, b.look, u), fov: lerp(a.fov, b.fov, u) });
/** the loop framing: s1 starts here, s18 ends here (the coin at y ~1230, above the captions) */
export const COIN_CAM0: CoinCam = macro({ pos: add(C, [0.012, 0.075, 0.2]), look: add(C, [0.0, 0.024, 0.0]), fov: 44 }, 1.5);
const COIN_CAM1: CoinCam = macro({ pos: add(C, [0.009, 0.06, 0.15]), look: add(C, [0.0, 0.02, 0.0]), fov: 44 }, 2.1);
const NIGHT = { look: "night" as const, ink: false, bloom: 0.75 };

/** the soft glint: a warm light low behind the coin (a far streetlamp), only for the coin's close-ups */
const CoinGlint: React.FC<{ k?: number; deg?: number }> = ({ k = 1, deg = 0 }) => {
  // deg: turned round the coin with an orbiting camera, so the coin keeps catching the lamp like on frame 0
  const r = (deg * Math.PI) / 180, o: V3 = [-0.15, 0.5, -1.2];
  return <pointLight position={add(C, [Math.cos(r) * o[0] + Math.sin(r) * o[2], o[1], -Math.sin(r) * o[0] + Math.cos(r) * o[2]])} color="#ffc98a" intensity={0.9 * k} distance={2.2} decay={2} />;
};
/** the coin's size in the wider shots (= in the hand): reads at 2-3 m; the close-ups keep 1 */
const COIN_FAR = 1.25;
/** ...and a brighter metal there (more env reflection; seen from 2-3 m at 10-20 deg the old coin read black) */
const FAR_SHINE = 0.6;

/** a coin framing turned about the vertical axis through the coin by `deg` (an orbit) */
const orbitCam = (c: CoinCam, deg: number): CoinCam => {
  const r = deg * DEG, co = Math.cos(r), si = Math.sin(r);
  const rot = (v: V3): V3 => { const x = v[0] - C[0], z = v[2] - C[2]; return [C[0] + co * x + si * z, v[1], C[2] - si * x + co * z]; };
  return { pos: rot(c.pos), look: rot(c.look), fov: c.fov };
};
/** s1 (draft 3: the camera never stands still): the push-in plus a slow orbit round the glowing coin (frame 0 = COIN_CAM0) */
const orbit1 = (f: number) => -20 * ss(SEG.s1, SEG.s2 + 40, f);
const cam1 = (f: number) => orbitCam(lerpCam(COIN_CAM0, COIN_CAM1, ss(SEG.s1, SEG.s2 + 30, f)), orbit1(f));
const s1: Shot = {
  id: "A1-coin", from: SEG.s1, to: SEG.s2, ...NIGHT,
  cam: [{ f: SEG.s1, pos: (f) => cam1(f).pos, look: (f) => cam1(f).look, fov: (f) => cam1(f).fov }],
  dof: { blur: 14, focus: add(C, [0, 0.002, 0]) },
  scene: ({ f }) => (
    <>
      <Near />
      <LuckStreet f={f} />
      <Coin position={C} />
      <CoinGlint deg={orbit1(f)} />
    </>
  ),
};

// ================================================================ people kit
const D2R = Math.PI / 180;
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) <= 1 ? 1 : Math.abs(f - at) === 2 ? 0.5 : undefined });
/** expressions change only on a closed blink of both eyes */
const exprs = (f: number, seq: [number, ExprName][]) => {
  for (let i = 1; i < seq.length; i++) if (Math.abs(f - seq[i][0]) < 3) return swap(f, seq[i][0], seq[i - 1][1], seq[i][1]);
  let cur = seq[0][1];
  for (let i = 1; i < seq.length; i++) if (f >= seq[i][0]) cur = seq[i][1];
  return { expr: cur, blink: undefined as number | undefined };
};
type Look = [number, number, number?];
export type Actor = { pose: PoseInput; t: number; position: V3; rotationY: number; look?: Look; expr?: ExprName; blink?: number; reachL?: { hand: V3; pole?: V3; rot?: V3 }; reachR?: { hand: V3; pole?: V3; rot?: V3 } };
const SPEC = { hero: HERO, friend: FRIEND, friendTee: FRIEND };
/** placement props of an actor (scale with the height) for youMats / handMatrix */
const placed = (who: KidWho, a: Actor) => kidPlaced(who, { pose: a.pose, t: a.t, position: a.position, rotationY: a.rotationY, look: a.look, reachL: a.reachL, reachR: a.reachR, spec: SPEC[who] });
/** a world point -> the person space of an actor (for IK goals) */
const toLocal = (who: KidWho, a: Actor, w: V3): V3 => {
  const k = SPEC[who].height ?? 1, r = -a.rotationY * D2R;
  const dx = (w[0] - a.position[0]) / k, dy = (w[1] - a.position[1]) / k, dz = (w[2] - a.position[2]) / k;
  return [Math.cos(r) * dx + Math.sin(r) * dz, dy, -Math.sin(r) * dx + Math.cos(r) * dz];
};
/** a hand matrix (world) of a placed actor with an extra local offset / rotation */
const handM = (who: KidWho, a: Actor, side: 1 | -1, local: V3 = [0, -0.1, 0.03], rot: V3 = [0, 0, 0]) =>
  youMats(placed(who, a))[side > 0 ? "haL" : "haR"].clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...local), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
/** walking from p0 to p1 over [f0, f1] (ease out into a stand over the last `settle` frames); cycle locked to the ground */
const walkAlong = (who: KidWho, f: number, f0: number, f1: number, p0: V3, p1: V3, settle = 10) => {
  const k = SPEC[who].height ?? 1, L = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  const T = (f1 - f0) / 30, ts = settle / 30, v = L / Math.max(1e-3, T - ts / 2);
  const t = Math.min(Math.max(0, (f - f0) / 30), T), tau = t - (T - ts);
  const dist = tau <= 0 ? v * t : v * (T - ts) + v * (tau - (tau * tau) / (2 * ts));
  const pos = lerp3(p0, p1, Math.min(1, dist / Math.max(1e-6, L)));
  const w = 1 - ss(f1 - settle * 0.6, f1 + 2, f);
  const yaw = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) / D2R;
  return { position: pos, rotationY: yaw, pose: [{ pose: "stand" as const }, { pose: "walk" as const, w, t: dist / (WALK.speed * k) * WALK.period }] as PoseInput, t: f / 30 };
};
/** looking down at a phone held in the right hand at the chest (add to a walk / stand) */
const PHONE_HOLD: PoseDef = { ikR: { hand: [-0.06, 1.0, 0.26], pole: [-0.6, 0.4, -0.3], rot: [-60, 10, 0] } };
const phoneLayer = { pose: PHONE_HOLD, mask: "armR" as const };
const FPHONE_LOCAL: V3 = [0.0, -0.1, 0.035], FPHONE_ROT: V3 = [-1.2, 0, 0];

const Actor: React.FC<{ who: KidWho; a: Actor; gain?: number }> = ({ who, a, gain }) => (
  <Kid who={who} pose={a.pose} t={a.t} position={a.position} rotationY={a.rotationY} look={a.look} expr={a.expr} blink={a.blink} reachL={a.reachL} reachR={a.reachR} light={gain ? { gain } : undefined} />
);

// ================================================================ s2: he picks up the coin
// the hero walks toward us on the road by the curb, sees it ("coin"), stops; crouches ("heads"), picks it up ("pick" 232)
const HERO_STOP: V3 = [C[0] + 0.14, 0, C[2] - 0.3];
const HERO_START: V3 = [C[0] + 0.05, 0, C[2] - 4.6];
const FR_OFF: V3 = [-1.45, 0, -3.4];          // the friend: two steps behind, to the hero's left (screen left from the front)
const S2 = { stop: 196, cut: 200, crouch: [200, 216] as [number, number], reach: [214, 230] as [number, number], pick: W.pick, lift: [233, 249] as [number, number] };
/** a deep crouch, leaning over the coin in front of the right foot (the right hand reaches it) */
const PICK: PoseDef = {
  root: [0, -0.47, -0.08], pelvis: [32, 0, 0], spine: [38, 0, 0], neck: [-14, 0, 0], head: [-22, 0, 0],
  ikFL: { ankle: [0.14, 0.08, 0.06], pole: [0.35, 0.6, 1.2], yaw: 8 }, ikFR: { ankle: [-0.13, 0.08, 0.02], pole: [-0.35, 0.6, 1.2], yaw: 8 },
  ikL: { hand: [0.12, 0.36, 0.34], pole: [0.6, 0.6, 0.2], rot: [0, -20, 0] },
};
const heroS2 = (f: number): Actor => {
  if (f < S2.cut) {
    const w = walkAlong("hero", f, SEG.s2, S2.stop, HERO_START, HERO_STOP, 12);
    const see = ss(W.coin - 6, W.coin + 6, f);
    const e = exprs(f, [[0, "neutral"], [W.coin + 2, "curious"]]);
    return { ...w, look: [0, -6 - 30 * see], ...e };
  }
  const t = f / 30;
  const cr = ss(S2.crouch[0], S2.crouch[1], f);
  const reach = ss(S2.reach[0], S2.reach[1], f), lift = ss(S2.lift[0], S2.lift[1], f);
  const rise = lift;
  const a: Actor = { pose: [{ pose: "stand" }, { pose: PICK, w: cr * (1 - rise) }], t, position: HERO_STOP, rotationY: 0, look: [-8 * lift, -12 + 14 * lift], ...exprs(f, [[0, "curious"], [W.pick + 8, "wonder"]]) };
  // the right hand: down to the coin (wrist 9 cm above it), then up in front of the face, turning the coin
  const coinL = toLocal("hero", a, [C[0], C[1] + 0.09, C[2]]);
  const rest: V3 = [-0.12, 0.42, 0.3];
  const down = lerp3(rest, coinL, reach);
  const up: V3 = [-0.33, 1.16, 0.46];
  const hand = lerp3(down, up, lift);
  a.reachR = { hand, pole: [-0.7, 0.4, -0.2], rot: [lerp(-90, -20, lift), lerp(0, 30 + 25 * Math.sin((f - S2.lift[0]) / 5), lift), 0] };
  return a;
};
const friendS2 = (f: number): Actor => {
  const w = walkAlong("friend", f, SEG.s2 - 10, S2.stop + 16, add(HERO_START, FR_OFF), add(HERO_STOP, [FR_OFF[0], 0, FR_OFF[2] - 0.1]), 16);
  return { ...w, pose: [...(w.pose as Exclude<PoseInput, string>[] as never[]), phoneLayer] as PoseInput, look: [4, -28], expr: "neutral" };
};
/** the coin held up between the finger tips: its face turned toward the camera, turning slowly (he examines it) */
const coinHeld = (who: KidWho, a: Actor, camPos: V3, turn: number, side: 1 | -1 = -1) => {
  const p = new THREE.Vector3().setFromMatrixPosition(handM(who, a, side, [0.0, -0.115, 0.04]));
  const to = new THREE.Vector3(...camPos).sub(p).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to);
  q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn));
  return new THREE.Matrix4().compose(p, q, new THREE.Vector3(1.25, 1.25, 1.25)).multiply(new THREE.Matrix4().makeTranslation(0, -0.0012, 0));
};
const coinS2 = (f: number, h: Actor, camPos: V3): THREE.Matrix4 | null => {
  if (f < W.pick - 1) return null;
  return coinHeld("hero", h, camPos, 0.5 * Math.sin((f - W.pick) / 7));
};
const S2Scene: React.FC<{ f: number; cam: V3 }> = ({ f, cam }) => {
  const h = heroS2(f), fr = friendS2(f), cm = coinS2(f, h, cam);
  return (
    <>
      <Near />
      <LuckStreet f={f} target={[HERO_STOP[0], 0.8, HERO_STOP[2]]} />
      <Actor who="hero" a={h} />
      <Actor who="friend" a={fr} />
      <FriendPhone matrix={handM("friend", fr, -1, FPHONE_LOCAL, FPHONE_ROT)} />
      {cm ? <Coin position={[0, 0, 0]} matrix={cm} /> : <Coin position={C} scale={COIN_FAR} gold={FAR_SHINE} />}
    </>
  );
};
const s2a: Shot = {
  id: "A2a-walk", from: SEG.s2, to: S2.cut, ...NIGHT,
  cam: [{ f: SEG.s2, pos: (f) => crane3(add(C, [0.03, 0.09, 0.36]), add(C, [0.06, 0.3, 1.2]), add(C, [0.1, 0.55, 1.9]), ss(SEG.s2 + 8, S2.stop, f)), look: (f) => crane3(add(C, [-0.06, 0.22, -2.6]), add(C, [-0.04, 0.85, -1.8]), add(HERO_STOP, [-0.1, 1.02, 0]), ss(SEG.s2 + 8, S2.stop, f)), fov: 42 }],
  dof: { blur: 14, focus: (f) => { const h = heroS2(f); return lerp3(add(C, [0, 0.01, 0]), [h.position[0], 1.2, h.position[2]], ss(W.sidewalk - 6, W.sidewalk + 8, f)); } },
  scene: ({ f, cam }) => <S2Scene f={f} cam={cam.pos} />,
};
const s2b: Shot = {
  id: "A2b-pick", from: S2.cut, to: SEG.s3, ...NIGHT,
  cam: [{ f: S2.cut, pos: (f) => crane3(add(HERO_STOP, [-1.15, 0.42, 2.2]), add(HERO_STOP, [-0.95, 0.5, 2.0]), add(HERO_STOP, [-0.55, 0.7, 1.75]), ss(S2.cut, SEG.s3 + 6, f)), look: (f) => lerp3(add(HERO_STOP, [-0.05, 0.5, 0.2]), add(HERO_STOP, [-0.08, 0.92, 0.2]), ss(S2.cut + 26, SEG.s3, f)), fov: 40 }],
  dof: { blur: 12, focus: (f) => { const h = heroS2(f); return f < W.pick - 4 ? [C[0], 0.25, C[2] - 0.1] : [h.position[0], 0.7, h.position[2] + 0.2]; } },
  scene: ({ f, cam }) => <S2Scene f={f} cam={cam.pos} />,
};

// ================================================================ the arena (s6-s9)
const ARENA = { look: "interior" as const, ink: false, bloom: 0.6 };
const HSEAT = seatW(0, 3.0), FSEAT = seatNextW(HSEAT, -1);     // the front row of the -x end stands: nobody in front of them
const EMPTY = [seatNextW(HSEAT, 1)];    // an empty seat on his other side (keeps the close-up clear)
const NEIGH = [seatNextW(HSEAT, 1, 2), seatNextW(FSEAT, -1), seatNextW(FSEAT, -1, 2), seatW(1, 3.0), seatW(1, 2.45), seatW(1, 3.56), seatW(1, 1.9), seatW(1, 4.1), seatW(1, 1.34), seatW(2, 2.7), seatW(2, 3.3)];
const FANS = [EXTRAS.fan1, EXTRAS.fan2, EXTRAS.fan3, EXTRAS.fan4, EXTRAS.fan5, EXTRAS.fan6, EXTRAS.fan2, EXTRAS.fan4, EXTRAS.fan1, EXTRAS.fan3, EXTRAS.fan6, EXTRAS.fan5];
const SKIP = [HSEAT, FSEAT, ...EMPTY, ...NEIGH].map(seatKey);
const seatTop = (st: { pos: V3 }) => st.pos[1] + 0.455;
/** a kid seated in a bowl seat (person scale k): sitPose with the root set for the seat height */
const kidSit = (k: number, o: Parameters<typeof sitPose>[0] = {}): PoseDef => ({ ...sitPose(o), root: [0, 0.455 / k + 0.155 - 0.86, 0.0] });
const sitAt = (st: { pos: V3; yaw: number }) => ({ position: st.pos, rotationY: st.yaw / D2R });
const KH = HERO.height ?? 1, KF = FRIEND.height ?? 1;
/** the neighbours (full people near the hero, the rest of the crowd is the lite crowd) */
const Neighbours: React.FC<{ f: number; cheer?: number; t?: number }> = ({ f, cheer = 0, t }) => (
  <>{NEIGH.map((st, i) => {
    const sp = FANS[i], k = sp.height ?? 1, tt = (t ?? f / 30) + i * 0.37;
    const base: PoseDef = { ...sitPose({ lean: 3 }), root: [0, 0.455 / k + 0.155 - 0.86, 0] };
    const pose: PoseInput = cheer > 0.5 ? [{ pose: { ...sitCheer(tt), root: base.root } }] : i % 3 === 0 ? [{ pose: { ...sitClap(tt), root: base.root } }] : [{ pose: base }];
    return <You key={i} spec={sp} seed={60 + i * 7} pose={pose} t={tt} expr={cheer > 0.5 ? "laugh" : i % 2 ? "smile" : "neutral"} look={[8 * Math.sin(tt * 0.6 + i), 4, 0]} {...sitAt(st)} scale={k} />;
  })}</>
);

// ---- s6: the big screen, the arena, the spotlight finds him
const S6 = { b: 636, c: 700, stop: 738 };
const SPOT_FROM: V3 = [6, 30.5, -2.0];
/** where the follow spot points on the +z stands (it roams the rows, then settles on the hero's face) */
const spotAim = (f: number): V3 => {
  const h: V3 = [HSEAT.pos[0], seatTop(HSEAT) + 0.55, HSEAT.pos[2]];
  if (f >= S6.stop) return h;
  const u = (f - S6.b) / (S6.stop - S6.b);
  const roam: V3 = [h[0] - 1.6 * Math.sin(u * 7.1) * (1 - u), h[1] + 1.4 * Math.sin(u * 7.1) * (1 - u), h[2] + 6 * Math.sin(u * 5.2 + 0.4) * (1 - u) ** 0.8];
  return lerp3(roam, h, ss(S6.stop - 14, S6.stop, f));
};
const heroSeat = (f: number, spotOn: number): Actor => {
  const t = f / 30;
  const look: Look = [6 * Math.sin(t * 0.8), 8 - 4 * spotOn];
  const e = exprs(f, [[0, "smile"], [S6.stop + 4, "shock"], [W.pickYou - 6, "gasp"]]);
  const flinch = ss(S6.stop, S6.stop + 6, f) * (1 - ss(S6.stop + 10, S6.stop + 30, f));
  return { pose: [{ pose: kidSit(KH, { lean: 2 - 6 * flinch }) }], t, ...sitAt(HSEAT), look: [look[0] * (1 - spotOn) - 8 * spotOn, look[1] + 6 * flinch], ...e };
};
const friendSeat = (f: number): Actor => {
  const t = f / 30;
  return { pose: [{ pose: kidSit(KF, { lean: 4 }) }, { pose: { ikR: { hand: [-0.06, 0.92, 0.3], pole: [-0.6, 0.4, -0.3], rot: [-50, 10, 0] }, ikL: { hand: [0.06, 0.9, 0.3], pole: [0.6, 0.4, -0.3], rot: [-50, -10, 0] } }, mask: "arms" }], t, ...sitAt(FSEAT), look: [0, -24], expr: "neutral" };
};
const s6a: Shot = {
  id: "A6a-screen", from: SEG.s6, to: S6.b, ...ARENA,
  cam: [{ f: SEG.s6, pos: (f) => lerp3([0.8, 12.4, -17.4], [0.2, 13.5, -14.6], ss(SEG.s6, S6.b + 10, f)), look: (f) => lerp3([0.0, 19.6, -4.2], [0.0, 19.5, -4.2], ss(SEG.s6, S6.b, f)), fov: 52 }],
  dof: { blur: 3, focus: [0, 20.4, -4.2] },
  scene: ({ f }) => <LuckArena f={f} target={[0, 0, 0]} skip={SKIP} />,
};
const s6b: Shot = {
  id: "A6b-arena", from: S6.b, to: S6.c, ...ARENA,
  cam: [{ f: S6.b, pos: (f) => lerp3([13.6, 7.3, 8.0], [12.0, 6.7, 5.4], ss(S6.b, S6.c, f)), look: (f) => lerp3([-14, 3.0, -1.5], [-16, 3.4, -0.8], ss(S6.b, S6.c, f)), fov: 50 }],
  dof: { blur: 0 },
  scene: ({ f }) => (
    <>
      <LuckArena f={f} target={[0, 0, 6]} skip={SKIP} dim={0.6} shadow={14} />
      <Spot from={SPOT_FROM} to={spotAim(f)} k={ss(S6.b, S6.b + 8, f)} r={1.1} />
      <Neighbours f={f} />
      <Actor who="hero" a={heroSeat(f, 0)} />
      <Actor who="friend" a={friendSeat(f)} />
    </>
  ),
};
const s6c: Shot = {
  id: "A6c-spot", from: S6.c, to: SEG.s7, ...ARENA,
  cam: [{ f: S6.c, pos: (f) => lerp3(add(HSEAT.pos, [2.35, 1.38, 3.15]), add(HSEAT.pos, [1.45, 1.22, 2.6]), ss(S6.c, SEG.s7, f)), look: (f) => lerp3(add(HSEAT.pos, [0.05, 0.85, -0.1]), add(HSEAT.pos, [0.0, 0.9, -0.25]), ss(S6.c, SEG.s7, f)), fov: 34 }],
  dof: { blur: 40, focus: add(HSEAT.pos, [0.1, 1.05, 0]) },
  scene: ({ f }) => {
    const on = ss(S6.stop - 6, S6.stop, f);
    return (
      <>
        <LuckArena f={f} target={HSEAT.pos} skip={SKIP} dim={0.6} shadow={4} />
        <Spot from={SPOT_FROM} to={spotAim(f)} k={1} r={1.1 - 0.35 * on} />
        <Neighbours f={f} />
        <Actor who="hero" a={heroSeat(f, on)} gain={lerp(0.72, 1.35, on)} />
        <Actor who="friend" a={friendSeat(f)} gain={lerp(0.72, 0.85, on)} />
      </>
    );
  },
};

// ---- s7: on the court, the ball shaking in his hands; he shuts his eyes and throws
const RIM: V3 = [12.75, 3.05, 0];
const COURT_AT: V3 = [-0.4, 0, 0.6];          // just behind the half-court line, facing the +x basket
const S7 = { b: 800, shut: 829, dip: 834, rel: W.throw + 2 };
/** holding the ball at the chest with both hands (person space), shaking `sh` 0..1, the throw u 0..1 */
const BALL_R = 0.12;
const holdBall = (f: number, sh: number, u: number): { pose: PoseDef; ball: V3 } => {
  const jit = sh * (0.006 * Math.sin(f * 2.3) + 0.004 * Math.sin(f * 3.7 + 1));
  const dip = ss(S7.dip, S7.rel - 3, f) * (1 - u);
  const c: V3 = lerp3([0, 1.02 - 0.06 * dip + jit, 0.3], [0, 1.78, 0.5], u);
  const hx = BALL_R + 0.03;
  const pose: PoseDef = {
    root: [0, -0.08 * dip + 0.04 * u, 0], hipL: [-14 * dip, 0, 3], hipR: [-14 * dip, 0, -3], knL: 30 * dip, knR: 30 * dip, ftL: -14 * dip, ftR: -14 * dip,
    spine: [4 + 4 * dip - 8 * u, 0, 0], neck: [0, 0, 0], head: [-4 - 10 * u, 0, 0],
    ikL: { hand: [c[0] + hx, c[1] - 0.02 + jit * 0.5, c[2] - 0.02], pole: [0.8, 0.3, -0.4], rot: [-10 - 60 * u, -80, 0] },
    ikR: { hand: [c[0] - hx, c[1] - 0.02 - jit * 0.5, c[2] - 0.02], pole: [-0.8, 0.3, -0.4], rot: [-10 - 60 * u, 80, 0] },
  };
  return { pose, ball: c };
};
const heroCourt = (f: number): Actor & { ball: V3 | null } => {
  const t = f / 30, sh = ss(W.hands - 10, W.shaking, f) * (1 - ss(S7.shut, S7.dip, f) * 0.6);
  const u = ss(S7.rel - 5, S7.rel + 3, f);
  const hb = holdBall(f, sh, u);
  const e = exprs(f, [[0, "worried"], [W.hands - 4, "tense"], [S7.shut, "braceShut"], [S7.rel + 8, "strain"]]);
  const a: Actor = { pose: [{ pose: "stand" }, { pose: hb.pose }], t, position: COURT_AT, rotationY: 90, look: f < S7.b ? [14 * Math.sin((f - SEG.s7) / 14), 6] : [0, 8 + 10 * u], ...e };
  // the ball in world space (released: it leaves along its arc toward the rim)
  const toW = (l: V3): V3 => { const k = KH, r = 90 * D2R; return [COURT_AT[0] + (Math.cos(r) * l[0] + Math.sin(r) * l[2]) * k, COURT_AT[1] + l[1] * k, COURT_AT[2] + (-Math.sin(r) * l[0] + Math.cos(r) * l[2]) * k]; };
  let ball: V3 | null = toW(hb.ball);
  if (f > S7.rel) ball = ballArc(f, toW([0, 1.78, 0.5]));
  return { ...a, ball };
};
/** the ball's flight from the release point p0 (real time), apex ~7.5 m, into the rim */
const FLIGHT = 1.55;     // seconds
const ballArc = (f: number, p0: V3, slow = 1, fRel = S7.rel): V3 => {
  const t = ((f - fRel) / 30) * slow, T = FLIGHT, g = 9.81;
  const vx = (RIM[0] - p0[0]) / T, vz = (RIM[2] - p0[2]) / T, vy = (RIM[1] + 0.12 - p0[1] + 0.5 * g * T * T) / T;
  return [p0[0] + vx * t, p0[1] + vy * t - 0.5 * g * t * t, p0[2] + vz * t];
};
const COURT_SKIP = SKIP;
const CourtSet: React.FC<{ f: number; spot?: number; net?: number; crowdT?: number; excite?: number; cheer?: number; target?: V3; shadow?: number }> = ({ f, spot = 1, net = 0, crowdT, excite = 0.75, cheer = 0, target = COURT_AT, shadow = 6 }) => (
  <>
    <LuckArena f={f} target={target} skip={COURT_SKIP} dim={0.55} excite={excite} cheer={cheer} net={net} crowdT={crowdT} shadow={shadow} />
    {spot > 0 ? <Spot from={SPOT_FROM} to={add(COURT_AT, [0, 0.9, 0])} k={0.22 * spot} r={1.4} /> : null}
    <Actor who="friend" a={friendSeat(f)} gain={0.72} />
    <Neighbours f={f} t={crowdT} cheer={cheer} />
  </>
);
const s7a: Shot = {
  id: "A7a-court", from: SEG.s7, to: S7.b, ...ARENA,
  cam: [{ f: SEG.s7, pos: (f) => lerp3([6.3, 1.28, 1.75], [5.2, 1.18, 0.85], ss(SEG.s7, S7.b, f)), look: (f) => lerp3([-3, 1.6, 0.4], [-3, 1.5, 0.45], ss(SEG.s7, S7.b, f)), fov: 40 }],
  dof: { blur: 6, focus: add(COURT_AT, [0, 1.2, 0]) },
  scene: ({ f }) => { const h = heroCourt(f); return (<><CourtSet f={f} /><Actor who="hero" a={h} gain={1.25} />{h.ball ? <Ball at={h.ball} spin={0} /> : null}</>); },
};
const s7b: Shot = {
  id: "A7b-throw", from: S7.b, to: SEG.s8, ...ARENA,
  cam: [{ f: S7.b, pos: (f) => lerp3(add(COURT_AT, [1.9, 0.98, -0.85]), add(COURT_AT, [1.55, 1.08, -0.38]), ss(S7.b, SEG.s8, f)), look: (f) => lerp3(add(COURT_AT, [0.1, 1.12, 0.05]), add(COURT_AT, [0.1, 1.42, 0.05]), ss(S7.shut, SEG.s8, f)), fov: 42 }],
  dof: { blur: 12, focus: add(COURT_AT, [0.25, 1.15, 0]) },
  scene: ({ f }) => { const h = heroCourt(f); return (<><CourtSet f={f} /><Actor who="hero" a={h} gain={1.25} />{h.ball ? <Ball at={h.ball} spin={f > S7.rel ? (f - S7.rel) * 0.35 : 0} /> : null}</>); },
};

// ---- s8: slow motion: the ball drops clean through the rim at "swish"
const SLOW = 0.22;               // slow-motion factor
const S8 = { swish: W.swish };
/** the ball in s8: the same arc, in slow motion, timed so it passes the rim at "swish" */
const ball8 = (f: number): V3 => {
  const p0 = add(COURT_AT, [0.5 * KH, 1.78 * KH, 0]);
  // the arc reaches the rim at t = FLIGHT: choose the virtual release frame so that happens at swish
  const fRel = S8.swish - (FLIGHT * 30) / SLOW;
  const p = ballArc(f, p0, SLOW, fRel);
  // after the rim: it falls through the net, slowed by it, keeps a bit of forward drift
  if (f > S8.swish) { const t = ((f - S8.swish) / 30) * SLOW; return [RIM[0] + 0.35 * t, RIM[1] + 0.12 - 2.2 * t - 3.2 * t * t, RIM[2]]; }
  return p;
};
const s8: Shot = {
  id: "A8-swish", from: SEG.s8, to: SEG.s9, ...ARENA, bloom: 0.5,
  cam: [{ f: SEG.s8, pos: (f) => lerp3([11.05, 3.25, -2.4], [11.55, 3.08, -1.85], ss(SEG.s8, SEG.s9, f)), look: (f) => lerp3(add(RIM, [-0.5, 0.35, 0]), add(RIM, [-0.15, -0.05, 0]), ss(SEG.s8, S8.swish + 6, f)), fov: 42 }],
  dof: { blur: 10, focus: (f) => ball8(f) },
  scene: ({ f }) => {
    const tS = SEG.s8 / 30 + ((f - SEG.s8) / 30) * SLOW;     // slow-motion crowd time
    const net = ss(S8.swish - 1, S8.swish + 3, f) * (1 - ss(S8.swish + 6, S8.swish + 26, f));
    return (<><CourtSet f={f} crowdT={tS} net={net} spot={0} target={RIM} excite={0.9} /><Ball at={ball8(f)} spin={tS * 4} /></>);
  },
};

// ---- s9 (+ the draft-3 ext "car"): confetti and streamers, he hugs the car laughing; people run up and congratulate him
// (a tall player pats his back, another high-fives him and raises his arm, fans cheer, a photographer's flash pops, phone
// flashes in the stands), the car gleams like new. In the stands behind him the friend's phone slips and breaks (silent).
// One continuous camera from s9 into the ext window (no cut at 996: the scene clock runs on in old frames), then a closer
// angle for the arm raise.
const CAR_AT: V3 = [-9.8, 0, 0.9];          // in front of the -x end stands, nose toward +x (the court)
const CAR_YAW = Math.PI / 2;
const S9 = { slip: 944, land: 958 };
/** beside the hood (the car's +z side), chest down on it, arms spread over it, the face turned to us, laughing */
const HERO9: V3 = [CAR_AT[0] + 1.45, 0, CAR_AT[2] + 1.18];
const E0 = EXT_AT.car, E1 = EXT_AT.car + EXT_LEN.car;      // the ext window in old frames (996..1086): our own scene clock
const C9 = { rise: [1000, 1016] as [number, number], turn: [1001, 1018] as [number, number], hf: [1008, 1021] as [number, number], cutB: E0 + 44, lift: [1047, 1061] as [number, number] };
const HERO9B: V3 = [HERO9[0] + 0.15, 0, HERO9[2] + 0.12], YAW9B = 115;     // standing after the hug, turned to the court
/** a point in a person's space (pos, yaw deg, scale k) -> world */
const pW = (pos: V3, yaw: number, k: number, l: V3): V3 => { const r = yaw * D2R; return [pos[0] + (Math.cos(r) * l[0] + Math.sin(r) * l[2]) * k, pos[1] + l[1] * k, pos[2] + (-Math.sin(r) * l[0] + Math.cos(r) * l[2]) * k]; };
/** world -> a person's space */
const pL = (pos: V3, yaw: number, k: number, w: V3): V3 => { const r = -yaw * D2R, dx = (w[0] - pos[0]) / k, dy = (w[1] - pos[1]) / k, dz = (w[2] - pos[2]) / k; return [Math.cos(r) * dx + Math.sin(r) * dz, dy, -Math.sin(r) * dx + Math.cos(r) * dz]; };
const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
/** moving from p0 to p1 over [f0, f1] with a walk / jog cycle locked to the ground, easing into a stand */
const moveAlong = (k: number, f: number, f0: number, f1: number, p0: V3, p1: V3, gait: "walk" | "jog", settle = 10) => {
  const G = gait === "walk" ? WALK : JOG, L = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  const T = (f1 - f0) / 30, ts = settle / 30, v = L / Math.max(1e-3, T - ts / 2);
  const t = Math.min(Math.max(0, (f - f0) / 30), T), tau = t - (T - ts);
  const dist = tau <= 0 ? v * t : v * (T - ts) + v * (tau - (tau * tau) / (2 * ts));
  const pos = lerp3(p0, p1, Math.min(1, dist / Math.max(1e-6, L)));
  const w = (f < f0 ? 0 : 1) * (1 - ss(f1 - settle * 0.6, f1 + 2, f));
  const yaw = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) / D2R;
  return { pos, yaw, gait: { pose: gait, w, t: (dist / (G.speed * k)) * G.period } as const };
};
/** a standing clap (t seconds) */
const standClap = (t: number): PoseDef => {
  const c = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 2.4);
  return { ikL: { hand: [0.03 + 0.09 * c, 1.18, 0.3], pole: [0.7, 0.6, -0.2], rot: [-20, -70, 0] }, ikR: { hand: [-0.03 - 0.09 * c, 1.18, 0.3], pole: [-0.7, 0.6, -0.2], rot: [-20, 70, 0] } };
};
/** both arms up, waving (standing; t seconds) */
const armsUp = (t: number, ph = 0): PoseDef => {
  const w = Math.sin(2 * Math.PI * 1.7 * t + ph);
  return { neck: [-6, 0, 0], head: [-8, 0, 0], ikL: { hand: [0.36 + 0.06 * w, 1.72, 0.14], pole: [0.9, 1.1, -0.2], rot: [0, 0, -10 + 20 * w] }, ikR: { hand: [-0.36 + 0.06 * w, 1.72, 0.14], pole: [-0.9, 1.1, -0.2], rot: [0, 0, 10 + 20 * w] } };
};

// ---- the hero
const LEAN9 = (b: number): PoseDef => ({
  pelvis: [18, 0, 0], spine: [40 + 2 * b, -14, 0], neck: [-18, 0, 0], head: [-14, 0, 0], hipL: [-14, 0, 4], hipR: [-14, 0, -4], knL: 8, knR: 8,
  ikL: { hand: [0.52, 0.95, 0.62], pole: [0.9, 0.6, -0.3], rot: [-80, 0, 20] }, ikR: { hand: [-0.38, 0.97, 0.7], pole: [-0.9, 0.6, -0.3], rot: [-80, 0, -20] },
});
/** the high-five point (world): between his right shoulder and the player's left hand, a little above his head */
const HF_W: V3 = [-8.05, 1.55, 2.62];      // between him and the player (P1 at [-7.9, 3.05]), beside his head
/** his right wrist when the player lifts his arm (straight up, a little out to the side) */
const UP_W: V3 = pW(HERO9B, YAW9B, KH, [-0.42, 1.72, 0.0]);
const heroBase = (f: number): Actor => {
  const t = f / 30, b = Math.sin(t * 2 * Math.PI * 4.2);
  const rise = ss(C9.rise[0], C9.rise[1], f), turn = ss(C9.turn[0], C9.turn[1], f);
  const pose: PoseInput = [{ pose: "stand" }, { pose: LEAN9(b), w: 1 - rise }, { pose: "laugh", t, w: 0.35 * rise }];
  const lookHug: Look = [-62, 12, 4 * b];
  const lookHF: Look = [-34, 14, 0], lookUp: Look = [-12, 20, 0], lookCam: Look = [-14, 6, 0];
  const lift = ss(C9.lift[0], C9.lift[1], f);
  const lk = f < C9.cutB ? lerp3(lookHug as V3, lookHF as V3, ss(1002, 1014, f)) : lerp3(lerp3(lookHF as V3, lookUp as V3, ss(C9.lift[0] - 2, C9.lift[1] - 4, f)), lookCam as V3, ss(1068, 1078, f));
  return { pose, t, position: lerp3(HERO9, HERO9B, rise), rotationY: lerp(180, YAW9B, turn), look: lk as Look, ...exprs(f, [[0, "laugh"], [1005, "smile"], [1024, "laugh"], [1056, "smile"], [1072, "laugh"]]) };
};
/** the right wrist goal (world) through the high five, the clasp and the lift; null = the pose's own arm */
const heroWristR = (f: number): { w: number; at: V3 } => {
  if (f < C9.hf[0] - 4) return { w: 0, at: HF_W };
  const p = clamp01((f - C9.hf[0]) / (C9.hf[1] - C9.hf[0])), go = Math.sin((p * Math.PI) / 2) ** 0.9;
  const recoil = f >= C9.hf[1] ? 0.035 * Math.exp(-(f - C9.hf[1]) / 3) * Math.sin((f - C9.hf[1]) * 0.9) : 0;
  const shake = f >= C9.hf[1] + 4 && f < C9.lift[0] ? 0.012 * Math.sin((f - C9.hf[1]) * 0.45) : 0;
  const lift = ss(C9.lift[0], C9.lift[1], f), pump = f > C9.lift[1] ? 0.025 * Math.sin((f - C9.lift[1]) * 0.33) : 0;
  const at = lerp3(add(HF_W, [0, recoil + shake, 0]), add(UP_W, [0, pump, 0]), lift);
  return { w: go, at };
};
const heroCar = (f: number): Actor => {
  const a = heroBase(f);
  const g = heroWristR(f);
  if (g.w > 0.001) {
    const nat = v3(youPoint(placed("hero", a), "haR"));
    const hand = pL(a.position, a.rotationY, KH, lerp3(nat, g.at, g.w));
    a.reachR = { hand, pole: [-0.9, 0.2, -0.4], rot: [lerp(-20, 0, g.w), lerp(0, 60, g.w), lerp(-10, 10, g.w)] };
  }
  return a;
};

// ---- the people who run up (arrival frames in old frames; the ext window runs their clock on)
const P1 = { spec: PLAYERS.star, k: PLAYERS.star.height ?? 1, seed: 71, from: [-7.0, 0, 6.6] as V3, at: [-7.9, 0, 3.05] as V3, run: [966, 1002] as [number, number], yaw: 150 };
const P2 = { spec: PLAYERS.mate, k: PLAYERS.mate.height ?? 1, seed: 73, from: [-10.9, 0, 5.4] as V3, at: [-8.92, 0, 2.18] as V3, run: [932, 972] as [number, number], yaw: 96 };
const F3 = { spec: EXTRAS.fan3, k: EXTRAS.fan3.height ?? 1, seed: 75, from: [-9.2, 0, 7.4] as V3, at: [-8.6, 0, 3.85] as V3, run: [996, 1024] as [number, number], yaw: 120 };
const F4 = { spec: EXTRAS.fan4, k: EXTRAS.fan4.height ?? 1, seed: 77, from: [-11.9, 0, 5.6] as V3, at: [-9.6, 0, 3.0] as V3, run: [988, 1026] as [number, number], yaw: 105 };
const PH = { spec: EXTRAS.photog, k: EXTRAS.photog.height ?? 1, seed: 79, from: [-5.2, 0, -0.6] as V3, at: [-6.6, 0, 2.0] as V3, run: [998, 1030] as [number, number], yaw: -83 };
type Who9 = typeof P1;
type Person9 = { pos: V3; yaw: number; pose: PoseInput; t: number; look?: Look; expr?: ExprName; blink?: number; reachL?: Actor["reachL"]; reachR?: Actor["reachR"] };
/** arrival (run in, ease to a stand, turn to the final yaw) */
const arrive = (P: Who9, f: number, gait: "walk" | "jog" = "jog"): Person9 => {
  const m = moveAlong(P.k, f, P.run[0], P.run[1], P.from, P.at, gait, 12);
  const yaw = lerp(m.yaw, P.yaw, ss(P.run[1] - 10, P.run[1] + 6, f));
  return { pos: m.pos, yaw, pose: [{ pose: "stand" }, m.gait as never], t: f / 30 };
};
const pPlaced = (P: Who9, p: Person9) => ({ spec: P.spec, pose: p.pose, t: p.t, position: p.pos, rotationY: p.yaw, scale: P.k, look: p.look, reachL: p.reachL, reachR: p.reachR });
/** P1 (the star player): runs in from the left, high-fives him, grips his wrist and lifts his arm; his right fist up */
const p1At = (f: number, hero: Actor): Person9 => {
  const p = arrive(P1, f);
  const lift = ss(C9.lift[0], C9.lift[1], f);
  p.pose = [...(p.pose as never[]), { pose: "laugh", t: p.t + 0.3, w: 0.4 * ss(P1.run[1] - 6, P1.run[1] + 6, f) }] as PoseInput;
  p.look = [lerp(0, 18, ss(P1.run[1] - 12, P1.run[1], f)), 4 + 14 * lift];
  Object.assign(p, exprs(f, [[0, "smile"], [C9.hf[1] + 3, "laugh"]]));
  const wHF = ss(C9.hf[0] - 2, C9.hf[1], f);
  if (wHF > 0.001) {
    const nat = v3(youPoint(pPlaced(P1, p), "haL"));
    const wr = v3(youPoint(placed("hero", hero), "haR", [0, -0.06, 0]));      // his real hand (after his IK)
    const toMe = new THREE.Vector3(p.pos[0] - wr[0], 0, p.pos[2] - wr[2]).normalize();
    const grip = add(wr, [toMe.x * 0.08, 0.02, toMe.z * 0.08]);
    p.reachL = { hand: pL(p.pos, p.yaw, P1.k, lerp3(nat, grip, wHF)), pole: [0.9, 0.1, -0.4], rot: [lerp(-20, 10, wHF), lerp(0, -70, wHF), 0] };
  }
  // his free fist pumps out to his side (not in front of his face)
  if (lift > 0.001) p.reachR = { hand: lerp3([-0.2, 1.0, 0.2], [-0.5, 1.52, -0.06], lift), pole: [-0.9, 0.6, -0.5], rot: [0, 0, 20] };
  return p;
};
/** P2 (the tall teammate): runs in from behind, pats his back (while he hugs the car, and again during the lift), claps */
const PAT1: [number, number] = [976, 1012], PAT2: [number, number] = [1046, 1086];
/** after the pats he steps back and aside (clapping), so in the closer angle his head sits clear between the hero's and
 *  P1's (coordinator fix: no stacked heads); there he cheers with both arms up */
const P2B: V3 = [-9.15, 0, 2.45], P2_STEP: [number, number] = [1016, 1040];
const p2At = (f: number, hero: Actor): Person9 => {
  const p = arrive(P2, f);
  const t = f / 30;
  if (f > P2_STEP[0]) {
    const m = moveAlong(P2.k, f, P2_STEP[0], P2_STEP[1], P2.at, P2B, "walk", 12);
    p.pos = m.pos; p.yaw = lerp(P2.yaw, 100, ss(P2_STEP[0], P2_STEP[1], f));
    p.pose = [{ pose: "stand" }, m.gait as never] as PoseInput;
  }
  Object.assign(p, exprs(f, [[0, "laugh"]]));
  p.look = f < P2_STEP[0] ? [-14, -10] : [lerp(-14, -24, ss(P2_STEP[0], P2_STEP[1], f)), lerp(-10, 6, ss(P2_STEP[0], P2_STEP[1], f))];
  const patW = ss(PAT1[0] - 6, PAT1[0], f) * (1 - ss(PAT1[1] - 2, PAT1[1] + 4, f));
  const clapW = ss(PAT1[1], PAT1[1] + 6, f) * (1 - ss(PAT2[0] - 8, PAT2[0] - 2, f));
  const upW = ss(PAT2[0] - 8, PAT2[0], f);
  if (clapW > 0.001) p.pose = [...(p.pose as never[]), { pose: standClap(t), w: clapW }] as PoseInput;
  if (upW > 0.001) p.pose = [...(p.pose as never[]), { pose: armsUp(t, 1.9), w: upW }] as PoseInput;
  if (patW > 0.001) {
    const back = v3(youPoint(placed("hero", hero), "spine", [-0.08, 0.27, -0.16]));
    const bounce = 0.07 * Math.max(0, Math.sin(t * 2 * Math.PI * 2.3)) ** 1.5;
    const tgt = add(back, [0, 0.03 + bounce, 0]);
    const nat = v3(youPoint(pPlaced(P2, { ...p, reachL: undefined }), "haL"));
    p.reachL = { hand: pL(p.pos, p.yaw, P2.k, lerp3(nat, tgt, patW)), pole: [0.9, 0.3, -0.4], rot: [-80, 0, 0] };
  }
  return p;
};
const f3At = (f: number): Person9 => {
  const p = arrive(F3, f);
  const t = f / 30, on = ss(F3.run[1] - 4, F3.run[1] + 4, f);
  const hop = on * 0.1 * Math.abs(Math.sin(Math.PI * 2.0 * (t - F3.run[1] / 30)));
  p.pos = [p.pos[0], hop, p.pos[2]];
  p.pose = [...(p.pose as never[]), { pose: armsUp(t, 0.6), w: on }] as PoseInput;
  Object.assign(p, exprs(f, [[0, "smile"], [F3.run[1] + 2, "laugh"]]));
  p.look = [-20, 8];
  return p;
};
const f4At = (f: number): Person9 => {
  const p = arrive(F4, f, "walk");
  const on = ss(F4.run[1] - 8, F4.run[1], f);
  p.pose = [...(p.pose as never[]), { pose: standClap(f / 30 + 0.2), w: on }] as PoseInput;
  Object.assign(p, exprs(f, [[0, "smile"], [F4.run[1] + 6, "laugh"]]));
  p.look = [0, 2];
  return p;
};
/** the photographer: walks in, raises the camera to his eye and shoots; flash frames */
const FLASH9 = [1033, 1049, 1060, 1071, 1081];
const flashK = (f: number) => { let k = 0; for (const x of FLASH9) k = Math.max(k, [1, 0.45, 0.12][f - x] ?? 0); return k; };
const phAt = (f: number): Person9 => {
  const p = arrive(PH, f, "walk");
  const up = ss(PH.run[1] - 10, PH.run[1] - 2, f);
  if (up > 0.001) {
    p.pose = [...(p.pose as never[]), { pose: { ikL: { hand: [0.09, 1.5, 0.22], pole: [0.8, 0.2, -0.3], rot: [-10, -80, 0] }, ikR: { hand: [-0.09, 1.5, 0.22], pole: [-0.8, 0.2, -0.3], rot: [-10, 80, 0] }, spine: [2, 0, 0] } as PoseDef, w: up, mask: "upper" }] as PoseInput;
  }
  p.look = [0, -4 * up];
  Object.assign(p, exprs(f, [[0, "neutral"]]));
  return p;
};
const PCam: React.FC<{ p: Person9 }> = ({ p }) => {
  const at = pW(p.pos, p.yaw, PH.k, [0, 1.52, 0.27]);
  const M = placeM(at, [0, p.yaw * D2R, 0]);
  const fk = flashK(Math.round(p.t * 30));
  const lens = pW(p.pos, p.yaw, PH.k, [0, 1.52, 0.36]);
  return (
    <>
      <group matrixAutoUpdate={false} matrix={M}>
        <mesh castShadow layers={NOINK}><boxGeometry args={[0.15, 0.1, 0.08]} /><meshStandardMaterial color="#17181b" roughness={0.5} /></mesh>
        <mesh position={[0, -0.005, 0.07]} rotation={[Math.PI / 2, 0, 0]} castShadow layers={NOINK}><cylinderGeometry args={[0.035, 0.038, 0.08, 20]} /><meshStandardMaterial color="#222327" roughness={0.35} /></mesh>
        <mesh position={[0, 0.075, 0.0]} layers={NOINK}><boxGeometry args={[0.06, 0.045, 0.05]} /><meshStandardMaterial color="#1c1d20" roughness={0.5} emissive="#ffffff" emissiveIntensity={4 * fk} /></mesh>
      </group>
      <pointLight position={[lens[0], lens[1] + 0.1, lens[2]]} color="#eef3ff" intensity={45 * fk} distance={9} decay={2} />
      {fk > 0 ? <FlashPop at={[lens[0], lens[1] + 0.1, lens[2]]} k={fk} /> : null}
    </>
  );
};
const FlashPop: React.FC<{ at: V3; k: number }> = ({ at, k }) => (
  <sprite position={at} scale={[0.9 * k + 0.2, 0.9 * k + 0.2, 1]} renderOrder={9} layers={NOINK}>
    <spriteMaterial map={starTex()} color="#f4f8ff" blending={THREE.AdditiveBlending} transparent depthWrite={false} opacity={k} toneMapped={false} fog={false} />
  </sprite>
);
const Person: React.FC<{ P: Who9; p: Person9 }> = ({ P, p }) => (
  <You spec={P.spec} seed={P.seed} pose={p.pose} t={p.t} position={p.pos} rotationY={p.yaw} scale={P.k} look={p.look} expr={p.expr} blink={p.blink} reachL={p.reachL} reachR={p.reachR} />
);

// ---- the car: glint sweeps and star twinkles (car space: +z = nose, +x = the car's left side, y up)
const SWEEPS: [number, number][] = [[913, 936], [1012, 1034], [1060, 1082]];
const sweepAt = (f: number) => { for (const [a, b] of SWEEPS) if (f >= a - 1 && f <= b + 1) { const u = clamp01((f - a) / (b - a)); return { u, k: Math.sin(Math.PI * u) ** 0.8 }; } return { u: 0, k: 0 }; };
const STARS: { p: V3; f: number; d: number }[] = [
  { p: [-0.62, 1.38, 0.55], f: 933, d: 12 },     // the windshield's top corner (court side)
  { p: [-0.7, 0.78, 1.98], f: 948, d: 10 },      // the headlight
  { p: [-0.62, 1.38, 0.55], f: 1030, d: 12 },    // the windshield again, as the second glint passes (the wide)
  { p: [-0.6, 1.45, -0.2], f: 1077, d: 12 },     // the roof's front corner as the third glint passes ("ting")
];
const starsAt = (f: number): [V3, number][] => STARS.map((s) => [s.p, Math.max(0, Math.sin(Math.PI * clamp01((f - s.f + s.d / 2) / s.d)))]);

const friendPhone = (f: number): { a: Actor; phone: THREE.Matrix4 } => {
  const t = f / 30;
  // filming the shot with his phone held up; it slips at S9.slip and falls to the concrete step in front of his feet
  const hold: PoseDef = { ikR: { hand: [-0.05, 1.1, 0.36], pole: [-0.6, 0.4, -0.3], rot: [-10, 0, 0] }, ikL: { hand: [0.05, 1.08, 0.36], pole: [0.6, 0.4, -0.3], rot: [-10, 0, 0] } };
  const drop = ss(S9.slip, S9.slip + 4, f);
  const reach: PoseDef = { ikR: { hand: [-0.05, 0.9, 0.5], pole: [-0.6, 0.4, -0.3], rot: [-60, 0, 0] }, ikL: { hand: [0.12, 0.95, 0.45], pole: [0.6, 0.4, -0.3], rot: [-60, 0, 0] } };
  const a: Actor = { pose: [{ pose: kidSit(KF, { lean: 4 + 6 * drop }) }, { pose: hold, mask: "arms", w: 1 - drop }, { pose: reach, mask: "arms", w: drop }], t, ...sitAt(FSEAT), look: [0, f < S9.slip + 1 ? 4 : f < S9.land ? -14 : -22], ...exprs(f, [[0, "smile"], [S9.slip + 1, "shock"], [S9.land + 8, "sad"]]) };
  const hand = handM("friend", a, -1, [0.0, -0.1, 0.035], [-1.4, 0, 0]);
  if (f < S9.slip) return { a, phone: hand };
  // falling: from the hand to the step below his seat (world), tumbling; then lying broken, screen up
  const p0 = new THREE.Vector3().setFromMatrixPosition(handM("friend", { ...a, pose: [{ pose: kidSit(KF, { lean: 4 }) }, { pose: hold, mask: "arms" }] }, -1, [0, -0.1, 0.035]));
  const ground: V3 = [FSEAT.pos[0] + 0.3, FSEAT.pos[1] + 0.006, FSEAT.pos[2] - 0.12];     // onto the concrete in front of his feet
  const u = Math.min(1, (f - S9.slip) / (S9.land - S9.slip));
  const pos = lerp3([p0.x, p0.y, p0.z], ground, u);
  pos[1] = lerp(p0.y, ground[1], u * u) + (u < 1 ? 0.1 * Math.sin(Math.PI * u) : 0);
  return { a, phone: placeM(pos, u < 1 ? [-0.5 * u, Math.PI / 2 - 0.35, 0.3 + 1.4 * u] : [-Math.PI / 2, 0, 0.4]) };   // screen toward the court while it tumbles
};
/** round-1 s9 camera: kept for replayPhone (s13 starts from it) */
const s9Cam = { pos: (f: number) => lerp3(add(HERO9, [3.7, 1.2, 0.55]), add(HERO9, [3.35, 1.24, 0.5]), ss(SEG.s9, SEG.s10, f)), look: (f: number) => lerp3(add(HERO9, [-1.2, 1.32, -0.2]), add(HERO9, [-1.3, 1.36, -0.2]), ss(SEG.s9, SEG.s10, f)), fov: 44 };
/** draft 3: s9 + the first ext shot, one move: a slow push on the hug, then (as the people arrive) a pull-back, crane up
 *  and arc to the left: the wide of the crowd round him */
const cam9 = (f: number) => {
  const u1 = ss(SEG.s9, 968, f), u2 = ss(960, C9.cutB + 2, f);
  const pos = lerp3(lerp3(add(HERO9, [3.7, 1.2, 0.55]), add(HERO9, [3.25, 1.22, 0.85]), u1), add(HERO9, [5.5, 2.15, 2.75]), u2);
  const look = lerp3(lerp3(add(HERO9, [-1.2, 1.32, -0.2]), add(HERO9, [-1.25, 1.3, -0.05]), u1), add(HERO9B, [-0.35, 1.0, 0.45]), u2);
  return { pos, look, fov: lerp(44, 47, u2) };
};
/** the closer angle (ext, from frame cutB): 3/4 front, a slow push and arc toward his face as his arm goes up */
const cam9b = (f: number) => {
  const u = ss(C9.cutB, E1 + 4, f);
  // a little above their heads (looking slightly down): the far heads clear the near arms
  return { pos: lerp3(add(HERO9B, [4.0, 1.95, 1.15]), add(HERO9B, [3.3, 2.0, 0.85]), u), look: lerp3(add(HERO9B, [-0.1, 1.38, 0.42]), add(HERO9B, [-0.1, 1.45, 0.4]), u), fov: 44 };
};
/** streamers never fall within these circles (x, z, r): the lenses of cam9 / cam9b and the hero's face */
const STREAM_AVOID: [number, number, number][] = [
  ...[0, 0.25, 0.5, 0.75, 1].map((u) => { const p = cam9(lerp(SEG.s9, C9.cutB, u)).pos; return [p[0], p[2], 1.0] as [number, number, number]; }),
  ...[0, 0.5, 1].map((u) => { const p = cam9b(lerp(C9.cutB, E1, u)).pos; return [p[0], p[2], 1.2] as [number, number, number]; }),
  [HERO9B[0] + 0.4, HERO9B[2] + 0.5, 0.9],
  // the whole sight line of the closer angle (camera -> him)
  ...[0.25, 0.5, 0.75].map((k) => { const p = cam9b(E1).pos; return [lerp(p[0], HERO9B[0], k), lerp(p[2], HERO9B[2] + 0.3, k), 0.75] as [number, number, number]; }),
];
const S9Scene: React.FC<{ f: number; frozen?: number }> = ({ f, frozen }) => {
  const fh = f, ff = frozen ?? f;
  const fp = friendPhone(ff), h = heroCar(fh), sw = sweepAt(fh);
  const p1 = p1At(fh, h), p2 = p2At(fh, h), f3 = f3At(fh), f4 = f4At(fh), ph = phAt(fh);
  return (
    <>
      <LuckArena f={fh} target={CAR_AT} skip={SKIP} dim={0.15} excite={1} cheer={1} shadow={8} />
      <PrizeCar position={CAR_AT} yaw={CAR_YAW} gleam sweep={sw.u} sweepK={sw.k} stars={starsAt(fh)} />
      <Confetti f={fh} f0={SEG.s9 - 14} center={[HERO9[0] - 0.5, 0, HERO9[2]]} n={1400} spread={6} height={3.2} />
      <Confetti f={fh} f0={998} center={[HERO9B[0] + 0.6, 0, HERO9B[2] + 0.6]} n={700} spread={3.2} height={3.4} />
      <Streamers f={fh} f0={SEG.s9 - 8} center={[HERO9[0] - 0.2, 0, HERO9[2] + 0.4]} n={64} spread={4} height={4.6} avoid={STREAM_AVOID} />
      <CrowdFlashes f={fh} a={SEG.s9 + 4} b={E1} n={150} size={0.7} />
      <Actor who="hero" a={h} />
      <Actor who="friend" a={fp.a} gain={0.8} />
      <FriendPhone matrix={fp.phone} broken={ff >= S9.land} glow={0.9} />
      <Neighbours f={fh} cheer={1} />
      {fh >= P1.run[0] ? <Person P={P1} p={p1} /> : null}
      {fh >= P2.run[0] ? <Person P={P2} p={p2} /> : null}
      {fh >= F3.run[0] ? <Person P={F3} p={f3} /> : null}
      {fh >= F4.run[0] ? <Person P={F4} p={f4} /> : null}
      {fh >= PH.run[0] ? <><Person P={PH} p={ph} /><PCam p={ph} /></> : <pointLight intensity={0} />}
    </>
  );
};
const s9: Shot = {
  id: "A9-car", from: SEG.s9, to: SEG.s10, ...ARENA,
  cam: [{ f: SEG.s9, pos: (f) => cam9(f).pos, look: (f) => cam9(f).look, fov: (f) => cam9(f).fov }],
  dof: { blur: 10, focus: (f) => add(heroCar(f).position, [0, 1.0, 0]) },
  scene: ({ f }) => <S9Scene f={f} />,
};
/** s13: s9 frozen at the friend's broken phone; the camera starts at s9's and pushes toward him, focus moves onto him */
const PHONE_MOMENT = S9.slip + 9;     // frozen with the phone tumbling out of his hands
export const replayPhone = (from: number, to: number): Shot => {
  const p0 = s9Cam.pos(PHONE_MOMENT), l0 = s9Cam.look(PHONE_MOMENT), fr: V3 = add(FSEAT.pos, [0.25, 0.95, -0.05]);   // his face and the phone falling from his hands
  return {
    id: "A-replayPhone", from, to, ...ARENA,
    cam: [{ f: from, pos: (f) => lerp3(p0, lerp3(p0, fr, 0.55), ss(from, to + 10, f)), look: (f) => lerp3(l0, fr, ss(from, from + 14, f)), fov: (f) => lerp(s9Cam.fov, 30, ss(from, to + 10, f)) }],
    dof: { blur: 12, focus: (f) => lerp3(add(HERO9, [0, 1.0, 0]), add(FSEAT.pos, [0.5, 0.3, 0]), ss(from, from + 8, f)) },
    scene: () => <S9Scene f={PHONE_MOMENT} frozen={PHONE_MOMENT} />,
  };
};
/** the ext window "car" (local frames 0..90): the s9 move carries on (same camera function, the scene clock in old frames
 *  E0 + g), then the closer angle for the arm raise; ends on the held arm-up beat for the cut to the garage sale */
const extCar: Shot[] = [
  { id: "A9x-crowd", from: 0, to: C9.cutB - E0, ...ARENA,
    cam: [{ f: 0, pos: (g) => cam9(E0 + g).pos, look: (g) => cam9(E0 + g).look, fov: (g) => cam9(E0 + g).fov }],
    dof: { blur: 8, focus: (g) => add(heroCar(E0 + g).position, [0, 1.1, 0]) },
    scene: ({ f: g }) => <S9Scene f={E0 + g} /> },
  { id: "A9y-arm", from: C9.cutB - E0, to: EXT_LEN.car, ...ARENA,
    cam: [{ f: C9.cutB - E0, pos: (g) => cam9b(E0 + g).pos, look: (g) => cam9b(E0 + g).look, fov: (g) => cam9b(E0 + g).fov }],
    dof: { blur: 10, focus: (g) => add(heroCar(E0 + g).position, [0, 1.3, 0]) },
    scene: ({ f: g }) => <S9Scene f={E0 + g} /> },
];

// ================================================================ s15: he puts it back, heads up, and walks away
const S15 = { lower: [1699, 1713] as [number, number], place: W.coin2, let: [1721, 1737] as [number, number], cutB: 1742, rise: [1757, 1771] as [number, number], cutC: 1772, turn: [1775, 1789] as [number, number], go: W.walk - 1 };
const H15: V3 = [C[0] + 0.28, 0, C[2] - 0.26], Y15 = -30;     // crouched right-behind the coin, turned to it (his feet out of the s1-style close-up)
const HAND_UP: V3 = [-0.33, 1.16, 0.46], HAND_REST: V3 = [-0.12, 0.42, 0.3], HAND_SIDE: V3 = [-0.21, 0.8, 0.03];
/** walking off from p0 along yaw (deg) from frame f0, easing in over `acc` s; cycle locked to the ground */
const walkOff = (who: KidWho, f: number, f0: number, p0: V3, yaw: number, acc = 0.4) => {
  const k = SPEC[who].height ?? 1, v = WALK.speed * k * 0.9, t = Math.max(0, (f - f0) / 30);
  const dist = t < acc ? (v * t * t) / (2 * acc) : v * (t - acc / 2);
  const r = yaw * D2R, pos: V3 = [p0[0] + Math.sin(r) * dist, p0[1], p0[2] + Math.cos(r) * dist];
  return { pos, dist, w: ss(f0 - 2, f0 + 8, f), cyc: (dist / (WALK.speed * k)) * WALK.period };
};
const hero15 = (f: number): Actor => {
  const t = f / 30, rise = ss(S15.rise[0], S15.rise[1], f);
  const e = exprs(f, [[0, "wonder"], [S15.let[0] + 6, "smile"]]);
  if (f < S15.cutC) {
    const a: Actor = { pose: [{ pose: "stand" }, { pose: PICK, w: 1 - rise }], t, position: H15, rotationY: Y15, look: [-6 * (1 - ss(S15.lower[0], S15.lower[1], f)), lerp(2, -14, ss(S15.lower[0], S15.lower[1], f)) - 10 * rise], ...e };
    const coinL = toLocal("hero", a, [C[0], C[1] + 0.09, C[2]]);
    const dn = ss(S15.lower[0], S15.lower[1], f), off = ss(S15.let[0], S15.let[1], f);
    const hand = f < S15.let[0] ? lerp3(HAND_UP, coinL, dn) : f < S15.rise[0] ? lerp3(coinL, HAND_REST, off) : lerp3(HAND_REST, HAND_SIDE, rise);
    a.reachR = { hand, pole: [-0.7, 0.4, -0.2], rot: [lerp(-20, -90, dn) * (1 - rise), 0, 0] };
    return a;
  }
  // standing over the coin, a last look (face to us), then turning and walking away down the street (-z)
  const yaw = 180 - 6, turn = ss(S15.turn[0], S15.turn[1], f);
  const w = walkOff("hero", f, S15.go, H15, yaw);
  return { pose: [{ pose: "stand" }, { pose: "walk", w: w.w, t: w.cyc }], t, position: w.pos, rotationY: lerp(Y15, yaw, turn), look: [0, lerp(-28, -4, ss(S15.turn[0] - 2, S15.turn[0] + 8, f))], ...e };
};
/** the coin while he lowers it: from the finger tips to lying heads up on the asphalt exactly where it was */
const coin15 = (f: number, h: Actor, camPos: V3): THREE.Matrix4 | null => {
  if (f >= S15.place) return null;
  const held = coinHeld("hero", h, camPos, 0.25 * Math.sin((f - 1690) / 9));
  const u = ss(S15.lower[0] + 4, S15.place, f);
  if (u <= 0) return held;
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  held.decompose(p, q, sc);
  return new THREE.Matrix4().compose(p.lerp(new THREE.Vector3(...C), u), q.slerp(new THREE.Quaternion(), u), sc.lerp(new THREE.Vector3(COIN_FAR, COIN_FAR, COIN_FAR), u));
};
const S15Scene: React.FC<{ f: number; cam: V3; close?: boolean }> = ({ f, cam, close = false }) => {
  const h = hero15(f), cm = coin15(f, h, cam);
  return (
    <>
      <Near />
      <LuckStreet f={f} target={[H15[0], 0.8, H15[2]]} />
      <Actor who="hero" a={h} />
      {cm ? <Coin position={[0, 0, 0]} matrix={cm} /> : <Coin position={C} scale={close ? 1 : COIN_FAR} gold={close ? 0.35 : FAR_SHINE} />}
      {close ? <pointLight position={add(C, [-0.35, 0.3, -0.25])} color="#ffc98a" intensity={0.7} distance={1.2} decay={2} /> : null}
    </>
  );
};
const s15a: Shot = {
  id: "A15a-put", from: SEG.s15, to: S15.cutB, ...NIGHT,
  cam: [{ f: SEG.s15, pos: (f) => lerp3(add(H15, [-1.35, 0.76, 2.35]), add(H15, [-0.74, 0.52, 1.7]), ss(SEG.s15 + 2, S15.place + 10, f)), look: (f) => lerp3(add(H15, [-0.12, 0.72, 0.2]), add(C, [0.08, 0.32, -0.1]), ss(SEG.s15 + 2, S15.place + 8, f)), fov: 40 }],
  dof: { blur: 12, focus: (f) => lerp3([H15[0], 0.8, H15[2] + 0.2], [C[0], 0.2, C[2] - 0.05], ss(S15.lower[0], S15.place, f)) },
  scene: ({ f, cam }) => <S15Scene f={f} cam={cam.pos} />,
};
const CAM15B0 = macro({ pos: add(C, [0.14, 0.058, 0.07]), look: add(C, [-0.01, 0.018, -0.004]), fov: 44 }, 2), CAM15B1 = macro({ pos: add(C, [0.15, 0.062, 0.08]), look: add(C, [-0.01, 0.018, -0.004]), fov: 44 }, 2);
/** a slow orbit round the coin as his hand lets go (draft 3) */
const cam15b = (f: number) => orbitCam(lerpCam(CAM15B0, CAM15B1, ss(S15.cutB, S15.cutC, f)), -16 * ss(S15.cutB, S15.cutC + 6, f));
const s15b: Shot = {
  id: "A15b-heads", from: S15.cutB, to: S15.cutC, ...NIGHT,
  cam: [{ f: S15.cutB, pos: (f) => cam15b(f).pos, look: (f) => cam15b(f).look, fov: (f) => cam15b(f).fov }],     // from the curb side: his feet stay out of frame
  dof: { blur: 18, focus: add(C, [0, 0.002, 0]) },
  scene: ({ f, cam }) => <S15Scene f={f} cam={cam.pos} close />,
};
const s15c: Shot = {
  id: "A15c-away", from: S15.cutC, to: SEG.s16, ...NIGHT,
  cam: [{ f: S15.cutC, pos: (f) => lerp3(add(C, [0.3, 0.46, 1.95]), add(C, [0.4, 0.62, 2.1]), ss(S15.cutC, SEG.s16, f)), look: (f) => lerp3(add(H15, [-0.08, 0.68, 0]), add(H15, [-0.08, 0.55, -1.2]), ss(S15.go, SEG.s16 + 6, f)), fov: 50 }],
  dof: { blur: 10, focus: (f) => { const h = hero15(f); return lerp3([h.position[0], 0.9, h.position[2]], add(C, [0, 0.01, 0]), ss(W.away, W.away + 14, f)); } },
  scene: ({ f, cam }) => <S15Scene f={f} cam={cam.pos} />,
};

// ================================================================ s16: the downpour, the pigeon, the laugh, the hoodie
const HP: V3 = [C[0] - 0.05, 0, C[2] - 5.4];          // where he stops (walking down the street toward -z, facing us)
const FP: V3 = add(HP, [-0.44, 0, 0.06]);              // the friend arrives at his left (screen right)
const S16 = { stop: 1824, rain: [1804, 1817] as [number, number], land: 1849, ground: W.bird + 30, laugh: [1886, 1897] as [number, number], run: [1876, 1899] as [number, number], raise: [1899, 1912] as [number, number], fly: 1904 };
const rainAmt = (f: number) => ss(S16.rain[0], S16.rain[1], f);
const hero16 = (f: number): Actor => {
  const t = f / 30;
  const w = walkAlong("hero", f, SEG.s16 - 6, S16.stop, add(HP, [0.02, 0, 1.45]), HP, 12);
  const up = ss(S16.rain[1] - 4, S16.rain[1] + 6, f) * (1 - ss(S16.land - 12, S16.land - 2, f));
  const lg = ss(S16.laugh[0], S16.laugh[1], f);
  const bird = ss(S16.land - 3, S16.land + 4, f);
  const e = exprs(f, [[0, "neutral"], [S16.rain[1] + 1, "wary"], [S16.land + 2, "shock"], [W.head + 4, "forced"], [S16.laugh[0] + 2, "laugh"]]);
  const pose = [...(w.pose as unknown as object[]), { pose: "lookUp" as const, w: 0.55 * up }, { pose: "laugh" as const, t, w: lg }, { pose: { neck: [-10, 0, 0], head: [-12, 0, 0] } as PoseDef, w: lg }] as PoseInput;
  return { ...w, rotationY: 180, pose, look: [0, 22 * up + 16 * bird * (1 - lg)], ...e };
};
/** the pigeon (Flock, one bird) in the hero's head space: comes in (its takeoff played backwards), lands on the top of
 *  his head at S16.land, stays (pecking, no walking), flies off when the hoodie comes over (S16.fly) */
const PIGEON: Pigeon[] = [{ p: [0, 0.446, -0.01], yaw: 0, seed: 0.5 }];
const PIG_DELAY = rng(Math.floor(0.5 * 1e6) + 7)() * 6;
const PIG_F0 = 50.25;            // a ground-time window where this bird's "walk" is off (pecks only)
const pigGround = (f: number) => PIG_F0 + (f - S16.land) * 0.8;
const PigeonOnHead: React.FC<{ f: number; head: THREE.Matrix4 }> = ({ f, head }) => {
  let fe: number, take: number | undefined;
  if (f <= S16.land) { fe = 2 * S16.land - f; take = S16.land - PIG_DELAY; }
  else if (f <= S16.fly) { fe = pigGround(f); take = undefined; }
  else { const g = pigGround(S16.fly); fe = g + (f - S16.fly); take = g - PIG_DELAY; }
  return <group matrixAutoUpdate={false} matrix={head}><Flock birds={PIGEON} f={fe} takeoff={take} away={[-0.55, 0, 0.8]} climb={50} /></group>;
};
const headM = (who: KidWho, a: Actor) => youMats(placed(who, a)).head.clone();
const HOOD_TOP = (() => { const h = hero16(1912); return new THREE.Vector3(0, 0.446, 0).applyMatrix4(headM("hero", h)); })();
const HOOD_C: V3 = [HOOD_TOP.x - 0.2, HOOD_TOP.y + 0.15, HOOD_TOP.z];
const friend16 = (f: number): { a: Actor; hood: THREE.Matrix4; open: number } => {
  const t = f / 30, start = add(FP, [-2.3, 0, -0.55]);
  const k = KF, L = Math.hypot(FP[0] - start[0], FP[2] - start[2]);
  const u = ss(S16.run[0], S16.run[1] + 4, f) * 0.15 + clamp01((f - S16.run[0]) / (S16.run[1] - S16.run[0])) * 0.85;
  const pos = lerp3(start, FP, Math.min(1, u)), dist = L * Math.min(1, u);
  const runYaw = Math.atan2(FP[0] - start[0], FP[2] - start[2]) / D2R;
  const arrive = ss(S16.run[1] - 4, S16.run[1] + 6, f), o = ss(S16.raise[0], S16.raise[1], f);
  const jogW = 1 - ss(S16.run[1] - 3, S16.run[1] + 3, f);
  const a: Actor = {
    pose: [{ pose: "stand" }, { pose: "jog", w: jogW, t: (dist / (JOG.speed * k)) * JOG.period }, { pose: "laugh", t: t + 0.4, w: 0.6 * arrive }] as PoseInput,
    t, position: pos, rotationY: lerp(runYaw, 180, arrive), look: [lerp(-20, 12, arrive), 4], ...exprs(f, [[0, "laugh"]]),
  };
  // the hoodie: bunched at his chest while he runs, then lifted and spread over both heads
  const chestL: V3 = [0.1, 1.0, 0.3], chestR: V3 = [-0.1, 1.0, 0.3];
  const gripO = toLocal("friendTee", a, add(HOOD_C, [-0.34, -0.02, 0.02])), gripI = toLocal("friendTee", a, add(HOOD_C, [0.06, 0.0, 0.04]));
  a.reachL = { hand: lerp3(chestL, gripO, o), pole: [0.8, 0.2, -0.3], rot: [lerp(-40, -150, o), 0, 0] };
  a.reachR = { hand: lerp3(chestR, gripI, o), pole: [-0.8, 0.2, -0.3], rot: [lerp(-40, -150, o), 0, 0] };
  const hl = new THREE.Vector3().setFromMatrixPosition(handM("friendTee", a, 1)), hr = new THREE.Vector3().setFromMatrixPosition(handM("friendTee", a, -1));
  const mid = hl.clone().add(hr).multiplyScalar(0.5).add(new THREE.Vector3(0, -0.02, 0.06).applyAxisAngle(new THREE.Vector3(0, 1, 0), a.rotationY * D2R));
  const c = mid.lerp(new THREE.Vector3(...HOOD_C), o);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), lerp(a.rotationY * D2R, Math.PI, o));
  return { a, hood: new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1)), open: o };
};
const S16Scene: React.FC<{ f: number; friend?: boolean }> = ({ f, friend = true }) => {
  const h = hero16(f), fr = friend && f >= S16.run[0] ? friend16(f) : null;
  return (
    <>
      <LuckStreet f={f} rain={rainAmt(f)} target={[HP[0], 0.8, HP[2]]} puddles={0.5 + 0.3 * rainAmt(f)} />
      <Rain f={f} amount={rainAmt(f)} count={9000} speed={8.5} wind={[0.06, 0.03]} seed={8} />
      {/* a soft cool fill from the front (the pigeon and the hoodie are lit materials: under the lamps alone they went black) */}
      <pointLight position={add(HP, [0.2, 2.3, -1.4])} color="#cdd6ff" intensity={7} distance={4.5} decay={2} />
      <Actor who="hero" a={h} />
      {f >= S16.land - 26 && f < S16.fly + 40 ? <PigeonOnHead f={f} head={headM("hero", h)} /> : null}
      {fr ? <><Actor who="friendTee" a={fr.a} /><Hoodie matrix={fr.hood} open={fr.open} /></> : null}
      <Coin position={C} scale={COIN_FAR} gold={FAR_SHINE} />
    </>
  );
};
const s16a: Shot = {
  id: "A16a-pour", from: SEG.s16, to: 1838, ...NIGHT,
  cam: [{ f: SEG.s16, pos: (f) => lerp3(add(HP, [0.6, 0.95, -3.1]), add(HP, [0.18, 1.12, -2.45]), ss(SEG.s16, 1838, f)), look: (f) => lerp3(add(HP, [0.05, 0.95, 0.4]), add(HP, [0.02, 1.05, 0]), ss(SEG.s16, 1838, f)), fov: 40 }],
  dof: { blur: 8, focus: (f) => add(hero16(f).position, [0, 1.1, 0]) },
  scene: ({ f }) => <S16Scene f={f} friend={false} />,
};
const s16b: Shot = {
  id: "A16b-bird", from: 1838, to: S16.run[0], ...NIGHT,
  cam: [{ f: 1838, pos: (f) => lerp3(add(HP, [0.42, 1.36, -2.2]), add(HP, [0.04, 1.46, -1.75]), ss(1838, S16.run[0], f)), look: add(HP, [0, 1.42, 0]), fov: 40 }],
  dof: { blur: 10, focus: add(HP, [0, 1.35, 0]) },
  scene: ({ f }) => <S16Scene f={f} friend={false} />,
};
const s16c: Shot = {
  id: "A16c-laugh", from: S16.run[0], to: SEG.s17, ...NIGHT,
  cam: [{ f: S16.run[0], pos: (f) => lerp3(add(HP, [-0.62, 1.2, -2.75]), add(HP, [-0.14, 1.3, -2.3]), ss(S16.run[0], SEG.s17, f)), look: add(HP, [-0.24, 1.2, 0]), fov: 40 }],
  dof: { blur: 6, focus: add(HP, [-0.2, 1.3, 0]) },
  scene: ({ f }) => <S16Scene f={f} />,
};

// ================================================================ s17: the split (each half framed for a 540 px column)
/** left half: the coin turned gold (a stronger warm glint), framed in x 0-540: the camera is shifted so the coin sits at x ~270 */
const SH17 = 0.227 * 0.5;        // half of the horizontal half-fov tangent (fov 44, 9:16): the coin at -0.5 of the half-width
const CAM17L = (f: number) => { const d = lerp(0.17, 0.14, ss(SEG.s17, SEG.s18, f)); return macro({ pos: add(C, [d * SH17 * 1.3, 0.06, d]), look: add(C, [d * SH17 * 1.3, 0.016, 0]), fov: 44 }, 2.2); };
export const split17Left: Shot = {
  id: "A17L-gold", from: SEG.s17, to: SEG.s18, ...NIGHT, bloom: 0.9,
  cam: [{ f: SEG.s17, pos: (f) => CAM17L(f).pos, look: (f) => CAM17L(f).look, fov: (f) => CAM17L(f).fov }],
  dof: { blur: 14, focus: add(C, [0, 0.002, 0]) },
  scene: ({ f }) => (
    <>
      <Near />
      <LuckStreet f={f} />
      <Coin position={C} gold={1} />
      <CoinGlint k={2.6} />
    </>
  ),
};
/** right half: both laughing in the rain under the hoodie, framed in x 540-1080 (faces ~ y 700-1300) */
const D17 = 3.9, SH17R = D17 * 0.2047 * 0.5;
export const split17Right: Shot = {
  id: "A17R-friends", from: SEG.s17, to: SEG.s18, ...NIGHT,
  cam: [{ f: SEG.s17, pos: (f) => add(HP, [-0.22 + SH17R, 1.42, -lerp(D17, D17 - 0.25, ss(SEG.s17, SEG.s18, f))]), look: (f) => add(HP, [-0.22 + SH17R, 1.22, 0]), fov: 40 }],
  dof: { blur: 6, focus: add(HP, [-0.22, 1.3, 0]) },
  scene: ({ f }) => <S16Scene f={f} />,
};

// ================================================================ s18: the loop: a stranger's sneakers stop by the coin
const STR_STOP: V3 = add(C, [-0.4, 0, -0.04]);     // left of the coin; he turns to it and crouches: body and knees stay above / left of frame 0's view
const STR_YAW = 90;                                 // facing +x (the coin); his right hand is on the camera side
const S18 = { walk: [2056, 2092] as [number, number], crouch: [2100, 2114] as [number, number], reach: [2108, 2130] as [number, number], cam: [2094, SEG.end - 10] as [number, number] };
const STR_K = EXTRAS.stranger.height ?? 1;
const stranger18 = (f: number) => {
  const start = add(STR_STOP, [-0.1, 0, -4.2]);
  const L = Math.hypot(STR_STOP[0] - start[0], STR_STOP[2] - start[2]), T = (S18.walk[1] - S18.walk[0]) / 30, ts = 0.4, v = L / (T - ts / 2);
  const tt = Math.min(Math.max(0, (f - S18.walk[0]) / 30), T), tau = tt - (T - ts);
  const dist = tau <= 0 ? v * tt : v * (T - ts) + v * (tau - (tau * tau) / (2 * ts));
  const pos = lerp3(start, STR_STOP, Math.min(1, dist / L));
  const ww = 1 - ss(S18.walk[1] - 6, S18.walk[1] + 2, f), cr = ss(S18.crouch[0], S18.crouch[1], f), rc = ss(S18.reach[0], S18.reach[1], f);
  const yaw = lerp(Math.atan2(STR_STOP[0] - start[0], STR_STOP[2] - start[2]) / D2R, STR_YAW, ss(S18.walk[1] - 8, S18.walk[1] + 8, f));
  // his right hand comes down just left of the coin; the camera's last push (to frame 0's framing) leaves it out of frame
  const r = -STR_YAW * D2R, w: V3 = [C[0] - 0.13 - STR_STOP[0], C[1] + 0.07, C[2] - STR_STOP[2]];
  const coinL: V3 = [(Math.cos(r) * w[0] + Math.sin(r) * w[2]) / STR_K, w[1] / STR_K, (-Math.sin(r) * w[0] + Math.cos(r) * w[2]) / STR_K];
  const pose: PoseInput = [{ pose: "stand" }, { pose: "walk", w: ww, t: (dist / (WALK.speed * STR_K)) * WALK.period }, { pose: PICK, w: cr }];
  return { pose, pos, yaw, reachR: cr > 0 ? { hand: lerp3(HAND_REST, coinL, rc), pole: [-0.7, 0.4, -0.2] as V3, rot: [-80, 0, 0] as V3 } : undefined, t: f / 30 };
};
const s18: Shot = {
  id: "A18-loop", from: SEG.s18, to: SEG.end, ...NIGHT,
  cam: [{ f: SEG.s18, pos: (f) => crane3(add(C, [0.1, 0.24, 0.95]), add(C, [0.04, 0.14, 0.5]), COIN_CAM0.pos, ss(S18.cam[0], S18.cam[1], f)), look: (f) => crane3(add(C, [-0.18, 0.06, -0.45]), add(C, [-0.06, 0.04, -0.15]), COIN_CAM0.look, ss(S18.cam[0], S18.cam[1], f)), fov: (f) => lerp(44, COIN_CAM0.fov, ss(S18.cam[0], S18.cam[1], f)) }],
  dof: { blur: (f) => lerp(10, 14, ss(S18.cam[0], S18.cam[1], f)), focus: add(C, [0, 0.002, 0]) },
  scene: ({ f }) => {
    const st = stranger18(f);
    return (
      <>
        <Near />
        <LuckStreet f={f - SEG.end} />
        <You spec={EXTRAS.stranger} seed={STRANGER_SEED_A} pose={st.pose} t={st.t} position={st.pos} rotationY={st.yaw} reachR={st.reachR} look={[0, -30]} expr="curious" scale={STR_K} />
        <Coin position={C} />
        <CoinGlint />
      </>
    );
  },
};
const STRANGER_SEED_A = 47;

export function shotsA(): Shot[] {
  return [s1, s2a, s2b, s6a, s6b, s6c, s7a, s7b, s8, s9, s15a, s15b, s15c, s16a, s16b, s16c, s18];
}

// What If 08 draft 2 (user): no split screen in s17 - one full-frame shot of the two friends laughing under the hoodie
// (the same camera as split17Right, centred on them instead of shifted into the right half).
export const friends17: Shot = {
  ...split17Right, id: "A17-friends",
  // draft 3: a slow arc round them (left to right) with a push in, never standing still
  cam: [{ f: SEG.s17, pos: (f) => { const u = ss(SEG.s17, SEG.s18, f), a = lerp(-16, 12, u) * DEG, d = lerp(D17 + 0.1, D17 - 0.55, u); return add(HP, [-0.22 - Math.sin(a) * d, lerp(1.46, 1.36, u), -Math.cos(a) * d]); }, look: (f) => add(HP, [-0.22, 1.22, 0]), fov: 40 }],
};

// draft 3: ext windows owned by A (timeline.ts EXT): shots in LOCAL frames 0..len-1, keyed by ext id
export const extA: Partial<Record<"car", Shot[]>> = { car: extCar };
