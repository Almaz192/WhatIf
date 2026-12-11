// What If 07 "Black Hole": agent A's shots, tiling [SEG.s1, SEG.s4) = s1, s2, s3; hard cuts.
//  A1 [0, 44)      3/4 front: you hang on the stretched rope between your ship (right, two crew members in the lit round window)
//                  and the black ball in its ring of light (left); at "sucked" the rope SNAPS, both ends whip apart, you are yanked off.
//  A2 [44, s2)     front: you fly backward, away from the camera, arms and legs trailing toward us; the ball grows behind you.
//  A3 [s2, 136)    medium 3/4: you slap the chest button at "fire", the thrusters light at "jetpack" and roar at "power".
//  A4 [136, s3)    side: thrusters full, reaching for the ship (right), and you still slide left toward the ball; the ship shrinks.
//  A5 [s3, 300)    3/4: you stare at the ball, get an idea, pull the flashlight off the belt and switch it on at "light".
//  A6 [300, 385)   wide side view: the beam passes the ball, bends round it and is swallowed.
//  A7 [385, s4)    close: the flashlight dies; gulp.
// Every body is drawn in a <group> that turns round the pelvis (Body); points on it come from the same matrices (solve()).
import React from "react";
import * as THREE from "three";
import type { Shot, ShotCtx } from "../../engine/Stage";
import { NOINK } from "../../engine";
import type { CamState } from "../../engine/camera";
import { You, youMats } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { HoleSky, HoleLights, HOLE_GRADE } from "../../world/hole/sky";
import { HeroSuit, HERO07, HeroSuitProps } from "../../world/hole/suit";
import { Ship, SHIP, ShipPlace, shipPoint, TETHER } from "../../world/hole/ship";
import { Beam, beamPath, Fibres, FLASH_LENS, Flashlight, Frayed, Glow, Rope, ropeLoose, ropeTaut } from "../../world/hole/propsA";
import { CREW1, CREW1_SEED, CREW2, CREW2_SEED } from "./crew";
import { SEG, T, W } from "./timeline";
const W_YOUD = T.at("you'd#1"), W_NOT = T.at("not#1"), W_IT = T.at("it#1");

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const out3 = (a: number, b: number, x: number) => 1 - (1 - clamp01((x - a) / (b - a))) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const D2R = Math.PI / 180;
const vec = (p: V3) => new THREE.Vector3(...p);
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) <= 1 ? 1 : Math.abs(f - at) === 2 ? 0.5 : undefined });
const exprSeq = (f: number, seq: [number, ExprName][], blinks: number[] = []) => {
  for (let i = 1; i < seq.length; i++) if (Math.abs(f - seq[i][0]) < 3) return swap(f, seq[i][0], seq[i - 1][1], seq[i][1]);
  let cur = seq[0][1];
  for (let i = 1; i < seq.length; i++) if (f >= seq[i][0]) cur = seq[i][1];
  const b = blinks.find((x) => Math.abs(f - x) < 3);
  return { expr: cur, blink: b === undefined ? 0 : Math.abs(f - b) <= 1 ? 1 : 0.5 };
};

// ---------------------------------------------------------------- the frame: cameras look along -z; design in output pixels
const FOV = 40, FOC = 960 / Math.tan((FOV / 2) * D2R);
/** world point seen at pixel (px, py) of 1080x1920 at depth z by the camera at (0, 0, d) looking along -z */
const at = (d: number, px: number, py: number, z = 0): V3 => [((px - 540) * (d - z)) / FOC, ((960 - py) * (d - z)) / FOC, z];
/** direction toward pixel (px, py) (for the hole at infinity) */
const dirPx = (px: number, py: number): V3 => [(px - 540) / FOC, (960 - py) / FOC, -1];
const degPx = (r: number) => Math.atan(r / FOC) / D2R;
const camZ = (from: number, d: number, push = 0.08) => [{ f: from, pos: [0, 0, d] as V3, look: [0, 0, 0] as V3, fov: FOV, push }];

// ---------------------------------------------------------------- bodies
type BodyArgs = { P: V3; rot: V3 };                      // pelvis point, rotation in degrees (YXZ)
const bodyMatrix = ({ P, rot }: BodyArgs) => new THREE.Matrix4().compose(vec(P), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")), new THREE.Vector3(1, 1, 1));
const SUIT_AT: V3 = [0, -0.86, 0];
/** world -> the person's space (feet origin) of a Body */
const toPerson = (w: THREE.Vector3, b: BodyArgs): V3 => { const v = w.clone().applyMatrix4(bodyMatrix(b).invert()); return [v.x, v.y + 0.86, v.z]; };
const solve = (b: BodyArgs, p: Omit<HeroSuitProps, "jet">) => {
  const m = youMats({ ...p, spec: HERO07, position: SUIT_AT }), g = bodyMatrix(b);
  return {
    bone: (k: keyof typeof m) => g.clone().multiply(m[k]),
    pt: (k: keyof typeof m, l: V3) => vec(l).applyMatrix4(m[k]).applyMatrix4(g),
  };
};
const D_RING: V3 = [0.185, 0.0, 0.085];
const Body: React.FC<BodyArgs & { suit: HeroSuitProps }> = ({ P, rot, suit }) => (
  <group position={P} rotation={[rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ"]}><HeroSuit {...suit} position={SUIT_AT} /></group>
);
/** long exhaust plumes under both thrusters (on top of the suit's own flames) */
const Plumes: React.FC<{ s: ReturnType<typeof solve>; j: number; t: number }> = ({ s, j, t }) => j < 0.02 ? null : <>{[1, -1].map((k) => {
  const n: V3 = [0.285 * k, -0.15, -0.24], a = s.pt("spine", n), len = 0.45 + 0.85 * j * (1 + 0.04 * Math.sin(t * 13 + k)), e = s.pt("spine", [n[0] + 0.03 * k, n[1] - len, n[2] - 0.1]);
  return <React.Fragment key={k}>
    <Beam pts={ropeTaut(a, e, 0, 0, 60)} head={1.1} width={0.3 + 0.14 * j} k={0.85 * Math.sqrt(j)} t={t * 3} end={0.05} tip={0} warm={[0.2, 0.42, 1]} />
    <Glow at={a} size={0.5 + 0.35 * j} k={0.4 * j} />
  </React.Fragment>;
})}</>;
/** the wrist under the cuff: the suit's glove colour over the bare joint (close shots, bent wrists) */
const wristG = new THREE.SphereGeometry(0.05, 20, 14), wristM = new THREE.MeshBasicMaterial({ color: "#97a0a8" });
const Wrist: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => <group matrixAutoUpdate={false} matrix={m}><mesh geometry={wristG} material={wristM} position={[0, -0.002, 0.004]} scale={[1.14, 1.15, 1.14]} layers={NOINK} /><mesh geometry={wristG} material={wristM} position={[0, -0.034, 0.05]} scale={[0.5, 0.66, 0.6]} layers={NOINK} /></group>;
/** flashlight matrix: at world point p, shining along `aim` */
const flashAt = (p: THREE.Vector3, aim: THREE.Vector3) => {
  const z = aim.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p);
};
const FS = 1.45;                                            // Flashlight default scale
const lensOf = (m: THREE.Matrix4) => vec([0, 0, FLASH_LENS[2] * FS]).applyMatrix4(m);
/** stowed on the belt, front left, lens down */
const beltFlash = (pelvis: THREE.Matrix4) => pelvis.clone().multiply(new THREE.Matrix4().compose(vec([0.085, -0.045, 0.178]), new THREE.Quaternion().setFromEuler(new THREE.Euler(90 * D2R, 0, 0)), new THREE.Vector3(1, 1, 1)));
const mixM = (a: THREE.Matrix4, b: THREE.Matrix4, k: number) => {
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), s = new THREE.Vector3();
  a.decompose(pa, qa, s); b.decompose(pb, qb, s);
  return new THREE.Matrix4().compose(pa.lerp(pb, k), qa.slerp(qb, k), new THREE.Vector3(1, 1, 1));
};

// ---------------------------------------------------------------- the crew behind the window (ship space)
const Crew: React.FC<{ f: number; snap: number; end?: ExprName }> = ({ f, snap, end = "alarm" }) => {
  const t = f / 30, k = ss(snap + 3, snap + 13, f);
  const hand = (s: 1 | -1, x: number, y: number, z0: number): IK => ({ hand: lerp3([s * 0.2, 1.12, 0.22], [x, y, 1.36 - z0], k), pole: [s * 0.7, 0.8, 0.1], rot: [-150 * k, 0, s * 50 * k] });
  const e1 = exprSeq(f, [[0, "worried"], [snap + 4, end]]), e2 = exprSeq(f, [[0, "scared"], [snap + 6, "shock"]]);
  return <>
    <You spec={CREW1} seed={CREW1_SEED} {...e1} pose="stand" t={t} position={[-0.31, -1.4, 0.82 + 0.06 * k]} rotationY={-6} look={[-8, -2]} reachL={hand(1, 0.16, 1.3, 0.88)} reachR={hand(-1, -0.22, 1.32, 0.88)} shadows={false} light={{ gain: 1.02, tint: 0.1 }} />
    <You spec={CREW2} seed={CREW2_SEED} {...e2} pose="stand" t={t + 1.3} position={[0.34, -1.38, 0.7 + 0.06 * k]} rotationY={-14} look={[-6, -3]} reachL={hand(1, 0.24, 1.3, 0.76)} shadows={false} light={{ gain: 1.02, tint: 0.1 }} />
  </>;
};

// ================================================================ A1: the rope snaps
const A1_END = W.black1 - 2, SNAP = W.sucked - 2, D1 = 6;
const SHIP1: ShipPlace = { position: at(D1, 872, 680, -9.2), rotation: [5, -14, -6] };
const BREAK = 0.4;                                          // where the rope breaks (from you)
const ship1Ring = () => shipPoint(TETHER, SHIP1);
const a1Body = (f: number): BodyArgs => {
  const t = f / 30, p = ss(0, SNAP, f), g = out3(SNAP, SNAP + 44, f);   // pulled, then let go
  const a = at(D1, 330, 1340, 0), b = at(D1, 314, 1354, -0.06), c = at(D1, 290, 1130, -2.2);
  const P = lerp3(lerp3(a, b, p), c, g);
  return { P: [P[0], P[1] + 0.012 * Math.sin(t * 2.2), P[2]], rot: [lerp(6, -16, g), lerp(38, 22, g), lerp(-20 - 3 * p, 18, g)] };
};
const REACH1: PoseDef = {
  pelvis: [0, 0, 0], spine: [4, -6, -6], neck: [0, 0, 4], head: [-4, 0, 6],
  shL: [-40, 0, 80], elL: -20, shR: [-18, 0, -62], elR: -42, haR: [10, 0, -10],
  hipL: [-12, 0, 8], knL: 26, ftL: 26, hipR: [10, 0, -10], knR: 44, ftR: 26,
};
const a1Suit = (f: number, b: BodyArgs): HeroSuitProps => {
  const t = f / 30, g = ss(SNAP, SNAP + 12, f);
  // the left arm strains toward the ship above the rope; after the snap it snatches at it and misses
  const hold = toPerson(vec(b.P).add(vec([0.66, 0.6, 0.12])), b), grab = toPerson(vec(b.P).add(vec([0.62, 0.5 + 0.05 * Math.sin(t * 9), 0.3])), b);
  return {
    pose: [{ pose: REACH1, t }, { pose: "tumble", w: 0.7 * ss(SNAP + 1, SNAP + 14, f), t: t * 0.75, mask: "all" }], t,
    reachL: { hand: lerp3(hold, grab, g), pole: [0.9, 1.5, -0.2], rot: [lerp(-10, -50, g), 0, 0] },
    look: [lerp(-26, -14, g), lerp(0, 6, g), lerp(-10, 4, g)], ...exprSeq(f, [[0, "alarm"], [SNAP - 3, "scream"]]),
  };
};
const A1Scene: React.FC<{ f: number }> = ({ f }) => {
  const b = a1Body(f), suit = a1Suit(f, b), s = solve(b, suit);
  const A = s.pt("pelvis", D_RING), B = ship1Ring(), T = (f - SNAP) / 30;
  // the break point, fixed at the moment of the snap
  const b0 = a1Body(SNAP), A0 = solve(b0, a1Suit(SNAP, b0)).pt("pelvis", D_RING), cut = A0.clone().lerp(B, BREAK), dir = B.clone().sub(A0).normalize();
  let rope: React.ReactNode;
  if (f < SNAP) {
    const mid = A.clone().lerp(B, BREAK), fr = ss(2, SNAP - 1, f);
    rope = <><Rope pts={ropeTaut(A, B, 0.01 * (1 - 0.5 * fr), f / 30)} /><Frayed pts={ropeTaut(A, mid)} k={0.75 * fr} size={0.13} /><Frayed pts={ropeTaut(B, mid)} k={0.75 * fr} size={0.13} /></>;
  } else {
    const mine = ropeLoose(A, A.clone().add(cut.clone().sub(A0)), T, { amp: 0.2, keep: 0.66, seed: 0.4, pull: [0.5, 0, 0.9] });
    const theirs = ropeLoose(B, cut, T, { amp: 0.15, keep: 0.5, seed: 2.2, pull: [0.1, 0.3, 0.7] });
    rope = <><Rope pts={mine} /><Frayed pts={mine} size={0.15} /><Rope pts={theirs} /><Frayed pts={theirs} size={0.17} /><Fibres at={cut} t={T} dir={dir} /></>;
  }
  return <>
    <HoleSky dir={dirPx(lerp(222, 232, ss(0, 44, f)), 760)} size={lerp(3.05, 3.6, ss(0, 60, f))} ring={1.1} />
    <HoleLights target={[0, 0, -2]} shadowSize={7} />
    <Ship {...SHIP1} glow={0.7} cabin={1.05} crew={<Crew f={f} snap={SNAP} />} />
    <Body {...b} suit={suit} />
    {rope}
  </>;
};

// ================================================================ A2: backward into the dark
const SUCK: PoseDef = {
  pelvis: [14, 0, 0], spine: [22, 0, 0], neck: [-10, 0, 0], head: [-18, 0, 0],
  shL: [-92, 0, 22], elL: -16, haL: [-20, 0, 0], shR: [-100, 0, -24], elR: -20, haR: [-20, 0, 0],
  hipL: [-84, 0, 14], knL: 34, ftL: -10, hipR: [-70, 0, -16], knR: 46, ftR: -8,
};
const A2Scene: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, u = (f - A1_END) / (SEG.s2 - A1_END), e = u * (0.45 + 0.55 * u);
  const z = lerp(0.9, -4.4, e), P = at(6, lerp(575, 540, u), lerp(1050, 985, u), z);
  const b: BodyArgs = { P, rot: [2, 6 * Math.sin(t * 1.8), lerp(-12, 9, ss(0, 1, u))] };
  const w = Math.sin(t * 7), w2 = Math.sin(t * 6.1 + 1);
  const suit: HeroSuitProps = {
    pose: SUCK, t, look: [0, 4, 2 * w2], ...exprSeq(f, [[0, "scream"], [66, "panic"]]),
    reachL: { hand: [0.5 + 0.05 * w, 1.3 + 0.07 * w2, 0.5], pole: [0.9, 0.8, 0], rot: [-40, 0, 0] }, reachR: { hand: [-0.5 + 0.04 * w2, 1.34 - 0.07 * w, 0.5], pole: [-0.9, 0.8, 0], rot: [-40, 0, 0] },
  };
  const A = solve(b, suit).pt("pelvis", D_RING);
  const rope = ropeLoose(A, A.clone().add(vec([0.75, -0.15, 1.25])), 0.5 + (f - A1_END) / 30, { amp: 0.16, keep: 0.8, seed: 0.4 });
  return <>
    <HoleSky dir={dirPx(540, 945)} size={lerp(4.1, 7.3, e)} ring={1.05} />
    <HoleLights target={P} shadowSize={2.5} />
    <Body {...b} suit={suit} />
    <Rope pts={rope} /><Frayed pts={rope} size={0.15} />
  </>;
};

// ================================================================ A3: the jetpack
const A3_END = W.power + 2;
const jetA3 = (f: number) => 0.42 * ss(W.jetpack - 1, W.jetpack + 4, f) + 0.22 * ss(W.full - 4, W.full + 4, f) + 0.36 * ss(W.power - 8, W.power, f);
const READY: PoseDef = {
  pelvis: [6, 0, 0], spine: [8, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0],
  shL: [-22, 0, 40], elL: -62, haL: [0, 0, 0], shR: [-22, 0, -40], elR: -62,
  hipL: [-22, 0, 8], knL: 40, ftL: 18, hipR: [-12, 0, -8], knR: 52, ftR: 22,
};
const A3Scene: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, j = jetA3(f);
  const up = 0.5 * ss(W.jetpack, W.jetpack + 12, f) + 0.5 * ss(W.power - 9, W.power + 4, f);
  const hitK = 0.4 + 0.6 * clamp01((f - SEG.s2 - 1) / (W.fire - SEG.s2 - 1)) ** 2, off = ss(W.fire + 9, W.fire + 20, f);
  const P = at(3.35, 548, lerp(1165, 1115, up) + 5 * Math.sin(t * 1.9), 0);
  const b: BodyArgs = { P, rot: [lerp(2, 9, up), 9, lerp(5, -2, up) + 1.2 * Math.sin(t * 1.5)] };
  const rest = [-0.3, -0.02, 0.2] as V3, air = [-0.3, 0.2, 0.42] as V3, hit = [-0.185, 0.115, 0.275] as V3;
  const a = hitK < 0.5 ? lerp3(rest, air, hitK * 2) : lerp3(air, hit, (hitK - 0.5) * 2);
  const suit: HeroSuitProps = {
    pose: READY, t, jet: j, look: [-8 + 4 * up, lerp(-12, 2, ss(W.fire + 4, W.fire + 14, f)), 0],
    reachR: { hand: lerp3(a, [-0.3, 0.0, 0.24], off), pole: [-0.8, -0.1, 0.0], space: "chest", rot: [-30 * (1 - off), 0, 0] },
    ...exprSeq(f, [[0, "scared"], [W.fire + 6, "panic"], [W.full - 3, "strain"]]),
  };
  const s = solve(b, suit);
  return <>
    <HoleSky dir={dirPx(285, 800)} size={lerp(6.2, 7.0, ss(SEG.s2 - 20, A3_END + 20, f))} ring={1} />
    <HoleLights target={P} shadowSize={1.8} />
    <Body {...b} suit={suit} />
    <Plumes s={s} j={j} t={t} />
    <Flashlight matrix={beltFlash(s.bone("pelvis"))} />
  </>;
};

// ================================================================ A4: full power, and still sliding back
const A4Scene: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, hope = ss(A3_END, W.still, f), back = ss(W.still - 2, SEG.s3 + 14, f);
  const P = at(6.6, lerp(360, 400, hope) - 60 * back, lerp(1300, 1270, hope) - 60 * back, 0);
  const b: BodyArgs = { P: [P[0], P[1] + 0.01 * Math.sin(t * 2.3), P[2]], rot: [lerp(42, 36, back), 50, 0] };
  const reach: IK = { hand: toPerson(vec(b.P).add(vec([0.95, 0.42 + 0.02 * Math.sin(t * 3), -0.3])), b), pole: [0.9, 0.9, 0.2], rot: [-10, 0, 0] };
  const suit: HeroSuitProps = {
    pose: [{ pose: READY, t }, { pose: { hipL: [4, 0, 6], knL: 22, ftL: 34, hipR: [12, 0, -6], knR: 34, ftR: 34 }, mask: "legs", t }], t, jet: 1,
    look: [-30, lerp(38, 30, back), 0], reachL: reach, reachR: { hand: [-0.3, 0.74, 0.12], pole: [-0.9, 0.9, -0.4], rot: [-20, 0, 0] }, ...exprSeq(f, [[0, "strain"], [A3_END + 10, "smile"], [W.still + 4, "worried"], [W.backward, "scream"]]),
  };
  const z = lerp(lerp(-11.8, -11.0, hope), -33, back * back * 0.55 + back * 0.45);
  const s = solve(b, suit);
  return <>
    <HoleSky dir={dirPx(lerp(120, 150, back), 900)} size={lerp(4.4, 6.6, ss(A3_END, SEG.s3 + 20, f))} ring={1.05} />
    <HoleLights target={[0, 0, -2]} shadowSize={7} rim={[-1, 0, -0.5]} />
    <Ship position={at(6.6, lerp(875, 805, back), lerp(690, 670, back), z)} rotation={[3, -14, -6]} glow={0.8} crew={<Crew f={f} snap={-30} end="worried" />} />
    <Body {...b} suit={suit} />
    <Plumes s={s} j={1} t={t} />
    <Flashlight matrix={beltFlash(s.bone("pelvis"))} />
  </>;
};

// ================================================================ A5: the flashlight
const A5_END = W.light1 + 10, GRAB = W.fly + 4, ON = W.light1;
const FLOAT5: PoseDef = {
  pelvis: [4, 0, 0], spine: [6, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0],
  shL: [-12, 0, 24], elL: -40, haL: [0, 0, 0], shR: [-16, 0, -34], elR: -48,
  hipL: [-26, 0, 7], knL: 42, ftL: 18, hipR: [-12, 0, -7], knR: 54, ftR: 22,
};
const onK = (f: number) => ss(ON - 1, ON + 2, f);
/** the arm that aims the flashlight: hand target in the world + the matrix of the flashlight */
const A5Scene: React.FC<{ f: number; ctx: ShotCtx }> = ({ f }) => {
  const t = f / 30;
  const P = at(3.7, lerp(690, 705, ss(SEG.s3, A5_END, f)), 1150 + 8 * Math.sin(t * 1.4), 0);
  const b: BodyArgs = { P, rot: [2, -40, 3 * Math.sin(t * 0.9)] };
  const down = ss(W_YOUD - 4, GRAB, f), up = ss(GRAB + 2, ON - 8, f);
  const idle = { pose: FLOAT5, t };
  const s0 = solve(b, idle), belt = beltFlash(s0.bone("pelvis"));
  const atBelt = vec([0.16, 0.085, 0.2]).applyMatrix4(s0.bone("pelvis"));
  const rest = s0.pt("haL", [0, 0, 0]);
  const aimP = vec(P).add(vec([-0.42, 0.42, 0.34])), press = 0.012 * (ss(ON - 4, ON - 1, f) - ss(ON, ON + 4, f));
  const h = rest.clone().lerp(atBelt, down).lerp(aimP, up); h.y -= press; h.z += 0.16 * Math.sin(Math.PI * up);
  const suit: HeroSuitProps = {
    ...idle, reachL: { hand: toPerson(h, b), pole: [0.8, 0.7, -0.2], rot: [-10, 0, 0] },
    look: [lerp(lerp(-4, 8, down), 4, up), lerp(lerp(10, -22, ss(W_YOUD - 2, W.fly, f)), 8, up), 0],
    ...exprSeq(f, [[0, "wonder"], [W.escape + 6, "worried"], [W_YOUD - 2, "curious"], [GRAB + 10, "worried"]], [SEG.s3 + 16]),
  };
  const s = solve(b, suit), aim = vec([-1, 0.1, 0.08]).normalize();
  const held = flashAt(s.pt("haL", [0, -0.1, 0.045]).addScaledVector(aim, 0.07), aim), m = mixM(belt, held, ss(GRAB - 1, GRAB + 12, f));
  const L = lensOf(m), on = onK(f), far = L.clone().addScaledVector(aim, 2.4);
  return <>
    <HoleSky dir={dirPx(235, 700)} size={lerp(5.0, 5.6, ss(SEG.s3 - 20, A5_END + 20, f))} ring={1} />
    <HoleLights target={P} shadowSize={1.8} />
    <Body {...b} suit={suit} /><Wrist m={s.bone("haL")} /><Wrist m={s.bone("haR")} />
    <Flashlight matrix={m} on={on} />
    <Beam pts={ropeTaut(L, far, 0, 0, 80)} head={out3(ON, ON + 9, f)} width={0.26} k={on * 0.9} t={t} end={2} soft={0.08} tip={0} />
    <Glow at={L} size={0.42} k={on * 0.5} />
  </>;
};

// ================================================================ A6: the beam bends and is swallowed
const A6_END = 385, B6: V3 = [430, 730, 205];              // the ball: px, py, radius px
const a6Plane = (cam: CamState, L: THREE.Vector3, hole: V3, size: number) => {
  const c = vec(cam.pos), n = vec(cam.look).sub(c).normalize(), d = vec(hole).normalize(), k = L.clone().sub(c).dot(n) / d.dot(n);
  const right = n.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), up = right.clone().cross(n);
  return { C: c.clone().addScaledVector(d, k), R: k * d.dot(n) * Math.tan(size * D2R), right, up };
};
const A6Scene: React.FC<{ f: number; ctx: ShotCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const P = at(7.2, 862, 1290 + 5 * Math.sin(t * 1.4), 0), b: BodyArgs = { P, rot: [2, -50, 2 * Math.sin(t * 0.9)] };
  const hole = dirPx(B6[0], B6[1]), size = degPx(B6[2]);
  const h = vec(P).add(vec([-0.5, 0.36, 0.2]));
  const seen = ss(W.light2 - 8, W.light2 + 6, f);
  const suit: HeroSuitProps = {
    pose: FLOAT5, t, reachL: { hand: toPerson(h, b), pole: [0.8, 0.7, -0.2], rot: [-10, 0, 0] },
    look: [lerp(8, 2, seen), lerp(2, 18, seen), 0], ...exprSeq(f, [[0, "worried"], [W_NOT - 4, "wonder"], [W.itself + 4, "shock"]]),
  };
  const s = solve(b, suit), hand = s.pt("haL", [0, -0.1, 0.045]).add(vec([-0.07, 0.01, 0]));
  const pl = a6Plane(ctx.cam, hand, hole, size);
  // aim the flashlight along the first metres of its own ray
  let aim = vec([-1, 0.15, 0]), m = flashAt(hand, aim), pts: THREE.Vector3[] = [];
  for (let i = 0; i < 2; i++) { pts = beamPath(lensOf(m), pl.C, pl.R, pl.right, pl.up, -1, 5.4); aim = pts[6].clone().sub(pts[0]); m = flashAt(hand, aim); }
  // the head of the beam: shoots out, slows as it bends, is wound round the ball and drops in at "light itself"
  const head = 0.12 + 0.3 * ss(298, 334, f) + 0.36 * ss(326, 366, f) + 0.22 * ss(352, 383, f);
  return <>
    <HoleSky dir={hole} size={size} ring={0.85 + 0.35 * ss(368, 382, f)} />
    <HoleLights target={P} shadowSize={1.8} />
    <Body {...b} suit={suit} /><Wrist m={s.bone("haL")} /><Wrist m={s.bone("haR")} />
    <Flashlight matrix={m} on={1} />
    <Beam pts={pts} head={head} width={0.36} t={t} />
    <Glow at={lensOf(m)} size={0.6} k={0.5} />
  </>;
};

// ================================================================ A7: it goes dark
const A7Scene: React.FC<{ f: number; ctx: ShotCtx }> = ({ f }) => {
  const t = f / 30, die = 1 - ss(W_IT, W.looks + 3, f), g = ss(W.black3 + 1, W.black3 + 6, f) - ss(W.black3 + 7, W.black3 + 13, f);
  const P = at(2.3, 735, 1765 + 4 * Math.sin(t * 1.4), 0), b: BodyArgs = { P, rot: [2, -30, 1.5 * Math.sin(t * 0.9)] };
  const h = vec(P).add(vec([-0.2, 0.32, 0.4]));
  const suit: HeroSuitProps = {
    pose: FLOAT5, t, reachL: { hand: toPerson(h, b), pole: [0.9, 0.6, 0.1], rot: [-10, 0, 0] },
    look: [lerp(-16, 2, ss(W_IT + 4, W.looks + 8, f)), lerp(6, -12, ss(W_IT, W.looks + 2, f)) + 12 * ss(W.looks + 4, W.black3, f) - 7 * g, 0],
    ...exprSeq(f, [[0, "shock"], [W_IT, "worried"], [W.black3 - 1, "panic"]]),
  };
  const s = solve(b, suit), aim = vec([-0.8, 0.55, -0.1]).normalize(), m = flashAt(s.pt("haL", [0, -0.1, 0.045]).addScaledVector(aim, 0.05), aim), L = lensOf(m);
  return <>
    <HoleSky dir={dirPx(200, 610)} size={lerp(5.6, 6.2, ss(380, 450, f))} ring={1} />
    <HoleLights target={P} shadowSize={1.6} />
    <Body {...b} suit={suit} /><Wrist m={s.bone("haL")} /><Wrist m={s.bone("haR")} />
    <Flashlight matrix={m} on={die} />
    <Beam pts={ropeTaut(L, L.clone().addScaledVector(aim, 1.4), 0, 0, 80)} head={1} width={0.2} k={0.9 * die} t={t} end={2} tip={0} />
    <Glow at={L} size={0.3} k={0.5 * die} />
  </>;
};

export const shotsA = (): Shot[] => {
  const base = { grade: HOLE_GRADE, ink: false as const };
  return [
    { ...base, id: "A1-snap", from: SEG.s1, to: A1_END, cam: camZ(SEG.s1, D1, 0.12), scene: ({ f }) => <A1Scene f={f} /> },
    { ...base, id: "A2-sucked", from: A1_END, to: SEG.s2, cam: camZ(A1_END, 6, 0.05), scene: ({ f }) => <A2Scene f={f} /> },
    { ...base, id: "A3-jet", from: SEG.s2, to: A3_END, cam: camZ(SEG.s2, 3.35, 0.14), scene: ({ f }) => <A3Scene f={f} /> },
    { ...base, id: "A4-slide", from: A3_END, to: SEG.s3, cam: camZ(A3_END, 6.6, 0.06), scene: ({ f }) => <A4Scene f={f} /> },
    { ...base, id: "A5-flashlight", from: SEG.s3, to: A5_END, cam: camZ(SEG.s3, 3.7, 0.08), scene: (c) => <A5Scene f={c.f} ctx={c} /> },
    { ...base, id: "A6-beam", from: A5_END, to: A6_END, cam: camZ(A5_END, 7.2, 0.05), scene: (c) => <A6Scene f={c.f} ctx={c} /> },
    { ...base, id: "A7-dark", from: A6_END, to: SEG.s4, cam: camZ(A6_END, 2.3, 0.1), scene: (c) => <A7Scene f={c.f} ctx={c} /> },
  ];
};
