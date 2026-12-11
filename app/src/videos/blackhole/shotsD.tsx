// What If 07 "Black Hole": agent D's shots (s4, s5, s6), tiling [SEG.s4, SEG.s7); hard cuts. v2: the volumetric hole.
// Every shot has ONE hole in world space (position, radius, attitude) and a camera that travels, so the disk opens, the rocks
// and the suns slide past each other and the bent starlight moves by itself. The body turns round its pelvis (Body).
//  D1 [s4, 494)    "a giant": a pull-back from you through drifting rocks until you are a white speck before the black ball.
//  D2 [494, 599)   "four million suns": real-sized suns from every depth swirl in, some past the lens; the hot ball they make falls
//                  into itself at "dark ball"; one Sun comes to rest beside the hole (the ball is 45 Suns wide).
//  D3 [599, 712)   the dark ball bends the stars; from "bends" the light climbs over and under it and closes at "ring"; you watch.
//  D4 [712, 785)   imagined: the giant shrinks to a hole of a few metres, spinning right under your boots; pebbles circle it.
//  D5 [785, 880)   low, close to the little hole: the legs stretch down toward the lens, the head stays where it is.
//  D6 [880, 997)   the noodle: both legs wind round the little hole, behind it and in front of it; the body turns and sways.
//  D7 [997, 1125)  sproing - the legs are back; low over the giant's disk, its far side arching over you; pats, relief at "same".
//  D8 [1125, 1207) across the edge: the whole universe behind you shrinks to one bright bent circle; eyes shut... open: nothing.
//                  In the last second the first violet threads of B1 fade in round it; it ends on the spot where B1 has its dark point.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { glide } from "../../engine/camera";
import type { ExprName } from "../../cast/face";
import type { IK, Noodle, NoodlePath, PoseDef, PoseFn } from "../../cast/rig";
import { Gargantua, GargLights, FarStar, HOLE2_GRADE } from "../../world/hole/gargantua";
import { Asteroid, Asteroids, RockLayer } from "../../world/hole/asteroids";
import { HeroSuit, HeroSuitProps } from "../../world/hole/suit";
import { InsideSky } from "../../world/hole/inside";
import { SunSwarm, SunCore, HoleMask, Climb, EdgeSky, RingArcs, holeWorld, SUN_R } from "../../world/hole/suns";
import { SEG, T, W as W0 } from "./timeline";

/** the coordinator's word beats + the few more this file needs */
const at = T.at;
const W = {
  ...W0, this1: at("this#1"), one1: at("one#1"), dark: at("dark"), smallBlack: at("black#4"), smallHole: at("hole#3"), being: at("being"),
  pulled1: at("pulled#1"), much: at("much"), call: at("call"), one3: at("one#3"), almost: at("almost"), so2: at("so#1"), so3: at("so#3"), at2: at("at#2"),
};

type V3 = [number, number, number];
const D2R = Math.PI / 180, TAU = Math.PI * 2, S = Math.sin, C = Math.cos;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gl01 = (a: number, b: number, x: number) => glide((x - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const vec = (p: V3) => new THREE.Vector3(...p);
/** switch expressions on a blink, both eyes (5 frames, 3 closed); the first entry's frame is ignored */
const exprSeq = (f: number, seq: [number, ExprName][], blinks: number[] = []): { expr: ExprName; blink?: number } => {
  let cur = seq[0][1], blink = 0;
  const b = (c: number) => { const d = Math.abs(f - c); if (d <= 2) blink = Math.max(blink, d <= 1 ? 1 : 0.5); };
  for (let i = 1; i < seq.length; i++) { if (f >= seq[i][0]) cur = seq[i][1]; b(seq[i][0]); }
  blinks.forEach(b);
  return { expr: cur, blink };
};

// ---------------------------------------------------------------- framing by screen pixels (1080 x 1920)
type View = { yaw: number; pitch: number; fov: number };
const dirFrom = (yaw: number, pitch = 0): V3 => [S(yaw * D2R) * C(pitch * D2R), S(pitch * D2R), -C(yaw * D2R) * C(pitch * D2R)];
/** world direction through screen pixel (x, y); its depth along the view axis is 1 */
const rayAt = (v: View, x: number, y: number): THREE.Vector3 => {
  const fw = vec(dirFrom(v.yaw, v.pitch)), r = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, fw);
  const th = Math.tan((v.fov * D2R) / 2);
  return fw.addScaledVector(r, ((x - 540) / 960) * th).addScaledVector(u, (-(y - 960) / 960) * th);
};
/** a camera that shows the world point `a` at pixel (x, y), `d` metres deep */
const camFor = (v: View, a: V3, x: number, y: number, d: number) => {
  const p = vec(a).addScaledVector(rayAt(v, x, y), -d).toArray() as V3;
  return { pos: p, look: add(p, dirFrom(v.yaw, v.pitch), 5) };
};
/** pixel of a world point */
const pxOf = (v: View, cam: V3, p: V3): [number, number] => {
  const c = new THREE.PerspectiveCamera(v.fov, 1080 / 1920, 0.1, 1000); c.position.set(...cam); c.lookAt(...add(cam, dirFrom(v.yaw, v.pitch), 5)); c.updateMatrixWorld();
  const q = vec(p).project(c); return [(q.x + 1) * 540, (1 - q.y) * 960];
};
type Cam = (f: number) => { pos: V3; look: V3 };
const keys = (from: number, cam: Cam, fov: number): Shot["cam"] => [{ f: from, pos: (f: number) => cam(f).pos, look: (f: number) => cam(f).look, fov }];
const base = { grade: HOLE2_GRADE, ink: false as const, bloom: 0.55 };

// ---------------------------------------------------------------- a body that turns round its pelvis (P = pelvis, rot = degrees, YXZ)
type BodyArgs = { P: V3; rot: V3 };
const SUIT_AT: V3 = [0, -0.86, 0];
const bodyM = ({ P, rot }: BodyArgs) => new THREE.Matrix4().compose(vec(P), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")), new THREE.Vector3(1, 1, 1));
/** world -> the person's space (feet origin) */
const personOf = (b: BodyArgs) => { const inv = bodyM(b).invert(); return (w: V3): V3 => { const v = vec(w).applyMatrix4(inv); return [v.x, v.y + 0.86, v.z]; }; };
const Body: React.FC<BodyArgs & { suit: HeroSuitProps }> = ({ P, rot, suit }) => <group position={P} rotation={[rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ"]}><HeroSuit {...suit} position={SUIT_AT} /></group>;
const LIT = { gain: 1.0, tint: 0.3 };

const D1 = SEG.s4, D2 = W.four - 3, D3 = W.so2 - 2, D4 = SEG.s5, D5 = W.being, D6 = W.stretch - 3, D7 = SEG.s6, D8 = W.so3 - 4, END = SEG.s7;
const TILT = 11, ROLL = 24;                                  // the giant's attitude in D1 - D3

// ================================================================ D1: a giant
const d1View: View = { yaw: 0, pitch: 0, fov: 40 };
/** even for most of the way, soft at the end: the rocks slide past at a steady, readable speed */
const d1e = (f: number) => { const u = (f - D1 + 4) / (D2 + 8 - D1 + 4); return 0.3 * u * u + 0.7 * ss(0, 1, u); };
const d1Cam: Cam = (f) => {
  const e = d1e(f), d = lerp(3.0 ** 0.2, 27 ** 0.2, e) ** 5;
  return camFor(d1View, [0, 0, 0], lerp(470, 610, e), lerp(1150, 800, e), d);
};
const D1_HOLE: V3 = [-5, 3.1, -190];
const D1_LAYERS: RockLayer[] = [
  { n: 12, min: [-17, -20, -34], max: [17, 20, 12], size: [0.12, 0.7], pow: 2.2, flow: [0.3, 0.08, 0], spin: 12, detail: "mid" },
  { n: 150, min: [-56, -42, -130], max: [56, 38, -40], size: [0.2, 2.6], pow: 2.3, flow: [0.5, 0.1, 0], spin: 8, detail: "mid", roll: 24, core: 0.4 },
];
const shotD1: Shot = {
  ...base, id: "D1-giant", from: D1, to: D2, cam: keys(D1, d1Cam, d1View.fov),
  scene: ({ f }) => {
    const t = f / 30, ex = exprSeq(f, [[0, "worried"], [W.one1 + 1, "wonder"]]), u = (f - D1) / (D2 - D1);
    return (
      <>
        <Gargantua at={D1_HOLE} r={17.4} face={[0, 2, 60]} tilt={TILT} roll={ROLL} t={t} />
        <GargLights target={[0, 0, 0]} shadowSize={9} />
        <Body P={[0, 0, 0]} rot={[lerp(-4, 10, u), lerp(30, 8, u), lerp(6, -14, u)]} suit={{ pose: "float", t: t * 1.6, ...ex, look: [lerp(-14, 6, ss(W.this1, W.one1 + 8, f)), 6], light: LIT, lamp: 0.4 }} />
        <Asteroids t={t} seed={11} layers={D1_LAYERS} keep={[[0, 0, 0, 2.6], [0, 0, 3, 2], [0, 0, 8, 2.6], [0, 0, 15, 3.4], [-1, 0, 25, 4.5], [0, 2, -30, 9], [0, 4, -60, 16]]} />
        <Asteroid seed={3} size={0.62} position={[-2.3, -1.5, -3.2]} rotation={[20, 40, 0]} spin={14} t={t} />
        <Asteroid seed={6} size={2.6} position={[6.2, -6.6, 5]} rotation={[10, 120, 30]} spin={6} t={t} />
        <Asteroid seed={4} size={1.15} position={[-5.0, 5.2, 6]} rotation={[40, 20, 0]} spin={-9} t={t} />
      </>
    );
  },
};

// ================================================================ D2: four million suns. The hole's radius is the unit; it sits at the origin
const D2_AT: V3 = [0, 0, 0], D2_FACE: V3 = [0, 0, 23], D2_OUT = 8;
const d2Cam: Cam = (f) => {
  const e = gl01(D2 - 24, D3 + 24, f), v: View = { yaw: lerp(5, -3.5, e), pitch: lerp(-3, 0, e), fov: 40 };
  return camFor(v, D2_AT, 540, lerp(1010, 985, e), lerp(26, 22.2, e));
};
const qAt = (f: number) => clamp01((f - D2 + 4) / (W.dark + 2 - D2));
/** the one Sun that stays: it passes the lens, then settles beside the hole (world, hole radii) */
const sunPath = new THREE.CatmullRomCurve3([[-2.9, -3.6, 14.5], [-1.2, -3.7, 10.5], [1.0, -3.6, 6], [2.35, -3.35, 2], [2.7, -3.25, 0]].map((p) => vec(p as V3)), false, "centripetal");
const shotD2: Shot = {
  ...base, id: "D2-suns", from: D2, to: D3, cam: keys(D2, d2Cam, 40), bloom: 0.6,
  scene: ({ f }) => {
    const t = f / 30, q = qAt(f), grow = ss(D2 - 4, W.dark - 8, f), r = lerp(0.3, 1, grow);
    const hw = holeWorld(D2_AT, 1, D2_FACE, TILT, ROLL);
    const fallIn = ss(W.dark - 4, W.ball, f), core = lerp(0.95, 3.0, grow) * (1 + 0.07 * Math.exp(-(((f - W.dark + 3) / 5) ** 2))) * (1 - fallIn);
    const s = sunPath.getPoint(1 - (1 - clamp01((f - D2) / (W.dark + 6 - D2))) ** 2.2).toArray() as V3;
    return (
      <>
        <Gargantua at={D2_AT} r={r} face={D2_FACE} tilt={TILT} roll={ROLL} t={t} outer={D2_OUT} heat={3.2} disk={ss(W.squeezed - 4, W.dark + 4, f)} stars={0.9} band={0.5} />
        <SunSwarm q={q} dq={qAt(f + 0.5) - qAt(f - 0.5)} hole={hw} swallow={core * 0.8 + 0.2} gain={lerp(0.8, 0.34, ss(W.suns, W.squeezed + 12, f)) * (1 - ss(W.squeezed + 4, W.dark - 2, f))} />
        <SunCore at={D2_AT} r={core} gain={lerp(0.75, 1.0, grow) * (1 + 0.5 * ss(0.2, 0.8, fallIn)) * (1 - ss(0.93, 1, fallIn))} t={t} />
        <FarStar at={s} r={SUN_R} glow={12} gain={1.5} />
      </>
    );
  },
};

// ================================================================ D3: the light climbs round it
const D3_R = 13.6;
const d3V = (f: number): View => ({ yaw: lerp(-4.5, 4, (f - D3) / (D4 - D3)), pitch: 3, fov: 40 });
const d3Cam: Cam = (f) => camFor(d3V(f), [0, 0.52, 0], lerp(322, 310, gl01(D3, D4, f)), 1110, lerp(4.1, 3.6, gl01(D3 - 10, D4 + 20, f)));
/** the hole stays by the same pixel while the stars slide past behind it */
const d3Hole = (f: number): V3 => { const c = d3Cam(f); return vec(c.pos).addScaledVector(rayAt(d3V(f), lerp(640, 620, gl01(D3, D4, f)), 620), 300).toArray() as V3; };
const D3_LAYERS: RockLayer[] = [
  { n: 70, min: [-60, -46, -190], max: [60, 30, -40], size: [0.25, 2.6], pow: 2.2, flow: [1.2, 0.3, 0], spin: 10, detail: "mid", roll: 24, core: 0.35 },
];
const shotD3: Shot = {
  ...base, id: "D3-ring", from: D3, to: D4, cam: keys(D3, d3Cam, 40),
  scene: ({ f }) => {
    const t = f / 30, v = d3V(f), c = d3Cam(f), H = d3Hole(f), face = c.pos;
    const front = lerp(-6, 232, 0.35 * clamp01((f - W.bends) / (W.ring + 2 - W.bends)) + 0.65 * ss(W.bends - 4, W.ring + 6, f)), glow = ss(W.starlight, W.ring, f);
    const ex = exprSeq(f, [[0, "worried"], [W.starlight, "wary"], [W.glowing - 1, "wonder"]], [D3 + 16]);
    const hole = { at: H, r: D3_R, face, tilt: TILT, roll: ROLL, t, outer: 9, heat: 3.6, stars: lerp(2.4, 1.5, glow), band: lerp(1.9, 1.1, glow), bandAxis: [0.86, 0.47, 0.16] as V3 };
    return (
      <>
        {front < 231 ? <Gargantua {...hole} disk={0} einstein={lerp(0.04, 0.3, ss(W.bends, W.behind, f))} /> : null}
        {front < 231 ? <RingArcs dir={vec(H).sub(vec(c.pos)).normalize().toArray() as V3} radius={8.15} k={0.64 * clamp01((f - D3 + 10) / (W.behind - D3 + 10))} fade={0.85} fov={40} /> : null}
        {front > 0 ? <Climb center={pxOf(v, c.pos, H)} front={front} ball={312} soft={52} angle={ROLL - 8}><Gargantua {...hole} /></Climb> : null}
        <GargLights target={[0, 0.4, 0]} key_={[lerp(-0.75, 0.2, glow), 0.5, lerp(0.35, 0.42, glow)]} shadowSize={2.4} />
        <Body P={[0, 0, 0]} rot={[lerp(2, -6, ss(D3, D4, f)), lerp(36, 42, ss(D3, W.ring, f)), lerp(8, -3, ss(D3, D4, f))]}
          suit={{ pose: { ...FLOAT_D3(t) }, t, ...ex, look: [lerp(2, 8, glow), 6 + 5 * glow], light: { gain: lerp(0.74, 1.04, glow), tint: lerp(0.2, 0.45, glow) }, lamp: 0.3 }} />
        <Asteroids t={t} seed={21} layers={D3_LAYERS} keep={[[6, 8, -60, 12], [12, 16, -110, 24], [18, 28, -180, 38]]} />
      </>
    );
  },
};
function FLOAT_D3(t: number): PoseDef {
  const a = S(TAU * 0.2 * t), b = S(TAU * 0.16 * t + 1.1);
  return {
    pelvis: [4, 0, 0], spine: [2 + 3 * a, 0, 0], neck: [-4, 0, 0], head: [-8 + 2 * b, 0, 0],
    shL: [-34 + 8 * a, 0, 40 + 6 * b], elL: -42 - 8 * b, haL: [10, 0, 8], shR: [-6 - 8 * b, 0, -40 - 6 * a], elR: -46 + 8 * a, haR: [10, 0, -8],
    hipL: [-34 + 6 * b, 0, 7], knL: 48 + 8 * a, ftL: 18, hipR: [-10 - 6 * a, 0, -6], knR: 60 - 8 * b, ftR: 24,
  };
}

// ================================================================ the imagined small hole (D4 - D6): the ball is 60 cm wide
const SM = { r: 0.115, tilt: 17, roll: 20, spin: 1.5, outer: 6.2, heat: 3.4 };
const Small: React.FC<{ at: V3; r?: number; t: number; face?: V3; outer?: number; spin?: number }> = ({ at: p, r = SM.r, t, face, outer = SM.outer, spin = SM.spin }) =>
  <><Gargantua at={p} r={r} face={face} tilt={SM.tilt} roll={SM.roll} t={t} spin={spin} outer={outer} heat={SM.heat} band={0.4} /><HoleMask at={p} r={r} /></>;
/** pebbles caught by the little hole: they circle it (behind and in front) */
const Pebbles: React.FC<{ hole: V3; face: V3; t: number; list: [number, number, number, number][]; k?: number }> = ({ hole, face, t, list, k = 1 }) => {
  const m = holeWorld(hole, 1, face, SM.tilt + 6, SM.roll).m;
  return <>{list.map(([R, a0, h, size], i) => {
    const a = a0 * D2R + (0.95 / R ** 1.5) * t, p = new THREE.Vector3(C(a) * R, h, S(a) * R).applyMatrix4(m);
    return <Asteroid key={i} seed={31 + i} size={size * k} position={p.toArray() as V3} rotation={[i * 50, i * 80, 0]} spin={50 - i * 22} t={t} detail="mid" />;
  })}</>;
};
/** one pebble that gets caught: from f0 it spirals in, faster and faster, pulled long like a first small noodle, and is gone behind the black at f1 */
const Caught: React.FC<{ hole: V3; face: V3; f: number; f0: number; f1: number; R0: number; end: number; size: number }> = ({ hole, face, f, f0, f1, R0, end, size }) => {
  if (f >= f1) return null;
  const m = holeWorld(hole, 1, face, SM.tilt + 6, SM.roll).m, Rf = (x: number) => { const e = clamp01((x - f0) / (f1 - f0)); return lerp(R0, 0.27, 0.25 * e + 0.75 * e * e * e); };
  let a = end * D2R;                                          // counted back from where it ends
  for (let x = f1; x > f; x -= 0.5) a -= ((0.95 + 1.1 * ss(f0, f1, x)) / Rf(x) ** 1.5 / 30) * 0.5;
  const R = Rf(f), hot = 1 - ss(0.35, 0.85, R), p = new THREE.Vector3(C(a) * R, 0.02, S(a) * R).applyMatrix4(m), q = new THREE.Vector3(C(a + 0.05) * R, 0.02, S(a + 0.05) * R).applyMatrix4(m);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), q.sub(p).normalize()), k = 1 - ss(f1 - 6, f1, f);
  return <group position={p} quaternion={turn} scale={[size * k * (1 + 1.6 * hot), size * k * (1 - 0.4 * hot), size * k * (1 - 0.4 * hot)]}>
    <Asteroid seed={37} size={1} rotation={[20, 60, 0]} spin={0} t={0} detail="mid" tone={`#${new THREE.Color("#8d8377").lerp(new THREE.Color("#ffd9a8"), hot).getHexString()}`} />
  </group>;
};
/** hanging upright, feet down; tread 0..1 = the legs pedal away from what is below */
const upright = (worry = 0, tread = 0) => (t: number): PoseDef => {
  const a = S(TAU * 0.35 * t), b = S(TAU * 0.3 * t + 1.4), p = TAU * 1.05 * t;
  return {
    pelvis: [2, 0, 2 * a], spine: [3 + 10 * worry, 0, 2 * b], neck: [0, 0, 0], head: [-2, 0, 0],
    shL: [-16 + 10 * a, 0, 44 + 10 * b], elL: -34 - 10 * a, haL: [0, 0, 14], shR: [-14 - 10 * b, 0, -46 - 10 * a], elR: -38 + 10 * b, haR: [0, 0, -14],
    hipL: [-12 - tread * (26 + 24 * S(p)), 0, 8], knL: 18 + tread * (40 + 26 * S(p - 0.7)), ftL: 12, hipR: [-8 - tread * (26 - 24 * S(p)), 0, -8], knR: 20 + tread * (40 - 26 * S(p - 0.7)), ftR: 14,
  };
};
const H4: V3 = [0.03, -1.34, 0.05];
const d4View = (f: number): View => { const e = gl01(D4 - 16, D5 + 16, f); return { yaw: lerp(-4.5, 4.5, e), pitch: lerp(-6, -8.5, e), fov: 40 }; };
/** full speed at the cut, even to the middle, then a soft landing: 0..1 */
const land = (x: number) => { const u = clamp01(x), v = 4 / 3; return u < 0.5 ? v * u : 1 - v * (1 - u) ** 2; };
const d4Cam: Cam = (f) => { const e = gl01(D4 - 16, D5 + 16, f); return camFor(d4View(f), [0, 0, 0], 540, lerp(820, 790, e), lerp(6.5, 6.0, e)); };
const D4_FACE = d4Cam(D4 + 36).pos;
const D4_PEB: [number, number, number, number][] = [[1.02, 40, 0.02, 0.05], [1.14, 170, -0.04, 0.035], [1.08, 255, 0.05, 0.06], [1.25, 320, 0, 0.04]];
const shotD4: Shot = {
  ...base, id: "D4-small", from: D4, to: D5, cam: keys(D4, d4Cam, 40),
  scene: ({ f }) => {
    const t = f / 30, e = land((f - D4 + 1) / 41), c = d4Cam(f).pos, big = vec(c).addScaledVector(rayAt(d4View(f), 600, 780), 230);
    // the giant of D3 shrinks and slides under the boots: evenly in the picture (px), its distance on a log scale
    const b = big.sub(vec(c)), h = vec(H4).sub(vec(c)), Lb = b.length(), Lh = h.length(), L = Math.exp(lerp(Math.log(Lb), Math.log(Lh), e));
    const r = L * lerp(13.0 / Lb, SM.r / Lh, e), P = vec(c).addScaledVector(b.normalize().lerp(h.normalize(), e).normalize(), L).toArray() as V3;
    const ex = exprSeq(f, [[0, "worried"], [W.small + 2, "alarm"], [W.feet1 - 2, "ohno"]]), dn = ss(W.small - 10, W.small + 10, f);
    return (
      <>
        <Small at={P} r={r} t={t} face={D4_FACE} outer={lerp(12, SM.outer, e)} />
        <GargLights target={[0, -0.2, 0]} shadowSize={2.2} />
        <Body P={[0, 0.03 * S(t * 1.7) + 0.05 * dn, 0]} rot={[lerp(-6, 1, dn), lerp(-18, 16, ss(D4 - 10, D5 + 10, f)), 5 * S(t * 1.3)]}
          suit={{ pose: upright(dn, dn), t, ...ex, look: [-6 * dn, lerp(6, -8, dn)], light: LIT, lamp: 0.2 }} />
        <Pebbles hole={H4} face={D4_FACE} t={t} list={D4_PEB} k={ss(0.9, 1, e)} />
      </>
    );
  },
};

// ---------------------------------------------------------------- noodle paths
const BANDS: Noodle["bands"] = [{ u: 0.27, color: "#f07a2b" }, { u: 0.76, color: "#f07a2b" }];
/** smooth curve through points (person space), starting at the hip */
const through = (pts: V3[]): NoodlePath => {
  let c: THREE.CatmullRomCurve3 | null = null;
  return (u, hip) => (c ??= new THREE.CatmullRomCurve3([hip.clone(), ...pts.map(vec)], false, "centripetal")).getPoint(clamp01(u));
};

// ================================================================ D5: low, by the little hole
const H5: V3 = [0.12, -1.80, 0.9];
const d5Cam: Cam = (f) => { const e = gl01(D5 - 12, D6 + 14, f), v: View = { yaw: lerp(-20, -9, e), pitch: 13, fov: 50 }; return camFor(v, [0, 0, 0], lerp(500, 530, e), 715, lerp(5.4, 5.05, e)); };
const D5_FACE = d5Cam(D5 + 48).pos;
/** how far the feet are pulled out, 0..1: a first tug at "closer", a hard pull at "harder" */
const pull5 = (f: number) => 0.07 * ss(W.closer, W.closer + 8, f) + 0.07 * ss(W.closer + 9, W.pulled1 - 2, f) + 0.1 * ss(W.pulled1 - 4, W.pulled1 + 8, f) + 0.57 * gl01(W.much - 2, W.head1 + 4, f) + 0.19 * ss(W.head1, D6, f);
const shotD5: Shot = {
  ...base, id: "D5-feet", from: D5, to: D6, cam: keys(D5, d5Cam, 50),
  scene: ({ f }) => {
    const t = f / 30, p = pull5(f), b: BodyArgs = { P: [0.02 * S(t * 1.6), 0.02 * S(t * 2.1), 0], rot: [-7 - 6 * p, -6 + 7 * S(t * 1.4), 3 * S(t * 1.9)] }, toP = personOf(b);
    const leg = (s: number): NoodlePath => through([1, 2, 3, 4, 5, 6, 7].map((i) => {
      // from a hanging leg to one long rubber band toward the hole, a lazy corkscrew running down it
      const u = i / 7, w = 0.11 * p * S(Math.PI * Math.min(1, u * 1.05)), ph = u * 8 - t * 5 + (s > 0 ? 0 : 0.8);
      const hang: V3 = [s * (0.1 + 0.04 * S(Math.PI * u)), -0.05 - 0.74 * u, 0.02 + 0.1 * S(Math.PI * u)];
      const end: V3 = [H5[0] + s * 0.15, H5[1] + 0.47 + (s > 0 ? 0 : 0.07), H5[2] - 0.1], far = lerp3([s * 0.1, -0.05, 0], end, u);
      return toP([lerp(hang[0], far[0], p) + w * C(ph), lerp(hang[1], far[1] + 0.1 * S(Math.PI * u), p), lerp(hang[2], far[2], p) + w * S(ph)]);
    }));
    const ex = exprSeq(f, [[0, "ohno"], [W.pulled1 + 3, "alarm"], [W.head1 - 2, "embarrassed"]]);
    return (
      <>
        <Small at={H5} t={t} face={D5_FACE} />
        <GargLights target={[0, -0.5, 0.3]} shadowSize={2.4} />
        <Body {...b} suit={{ pose: upright(0.9), t, ...ex, look: [lerp(-4, 6, p), -14], light: LIT, lamp: 0.2,
          noodle: { L: leg(1), R: leg(-1), k: 1, thin: lerp(1, 0.74, p), bands: BANDS, footL: [lerp(12, 4, p), 0, 6 * S(t * 5)], footR: [lerp(14, 4, p), 0, 6 * S(t * 5 + 1)] } }} />
        <Pebbles hole={H5} face={D5_FACE} t={t} list={D4_PEB} />
        <Caught hole={H5} face={D5_FACE} f={f} f0={D5 + 6} f1={W.much + 8} R0={0.98} end={150} size={0.085} />
      </>
    );
  },
};

// ================================================================ D6: the noodle, wound round the hole
const H6: V3 = [-0.14, -0.98, -0.1];
const d6Cam: Cam = (f) => {
  const e = gl01(D6 - 24, W.noodle + 22, f), g = ss(W.scientists1, D7 + 10, f);
  return camFor({ yaw: lerp(-4, 0, e) + 6 * g, pitch: lerp(-6, -8, e), fov: 40 }, [lerp(0.08, -0.06, e), lerp(0.1, -0.34, e), 0], 540, lerp(840, 960, e) + 75 * ss(W.scientists1, W.spaghetti, f), lerp(5.4, 6.5, e));
};
const D6_FACE = d6Cam(W.noodle + 30).pos;
const wind6 = (f: number) => 24 + 300 * gl01(D6 - 12, W.noodle + 20, f) + 110 * ss(W.noodle + 4, D7 + 14, f);       // degrees the feet have gone round
const pull6 = (f: number) => lerp(0.55, 1, gl01(D6 - 14, W.noodle + 10, f));
const d6Pose: PoseFn = (t) => {
  const a = S(TAU * 0.5 * t), b = S(TAU * 0.42 * t + 1.2);
  return {
    pelvis: [2, 0, 4 * a], spine: [6, 0, 5 * b], neck: [2, 0, 4], head: [0, 0, 5 + 3 * b],
    shL: [-30 + 14 * a, 0, 70 + 12 * b], elL: -50 - 12 * a, haL: [0, 0, 20], shR: [-26 - 14 * b, 0, -66 - 12 * a], elR: -46 + 12 * b, haR: [0, 0, -20],
    hipL: [-4, 0, 6], knL: 10, ftL: 12, hipR: [-4, 0, -6], knR: 10, ftR: 12,
  };
};
const d6Body = (f: number): BodyArgs => {
  const t = f / 30, g = pull6(f);
  return { P: [0.3 + 0.05 * S(t * 1.5), 0.06 + 0.04 * S(t * 2.1 + 1), 0], rot: [-4 + 5 * S(t * 1.7), -6 + 20 * g * S(t * 1.25 + 0.6), -9 + 7 * S(t * 1.5 + 0.4)] };
};
const M6 = holeWorld(H6, 1, D6_FACE, 19, SM.roll).m;
/** from the hip out to the right, then round the hole with its gas: in front of it to the left, back behind it, in front again, closer and closer */
const d6Leg = (s: number, f: number, b: BodyArgs): NoodlePath => {
  const t = f / 30, toP = personOf(b), wd = wind6(f), A0 = 14;
  // both legs run beside one middle line: sep = half the gap between them
  const mid = (u: number) => {                               // u = degrees along the winding
    const a = (A0 + u) * D2R, w = lerp(1.0, 0.5, clamp01(u / 440)) + 0.035 * S(u * 0.045 - t * 6);
    return { a, w, h: 0.04 + 0.10 * (1 - clamp01(u / 160)) + 0.035 * S(u * 0.035 - t * 5) };
  };
  const ring = (u: number, o = 0) => { const q = mid(u); return new THREE.Vector3(C(q.a) * (q.w + o), q.h, S(q.a) * (q.w + o)).applyMatrix4(M6); };
  const hip = vec([0, -0.05, 0]).applyMatrix4(bodyM(b)), hipX = vec([1, 0, 0]).transformDirection(bodyM(b));
  const a0 = ring(0), tan = ring(5).sub(a0).normalize(), rad = ring(0, 1).sub(a0).normalize();
  // the drop from the hips to the winding: leaves them downward, swings out and joins the circle along its tangent; a wave runs down it
  const c1 = hip.clone().add(new THREE.Vector3(0.02, -0.5, 0.0)), c2 = a0.clone().addScaledVector(tan, -0.55);
  const drop = (x: number) => {
    const y = 1 - x, w = 0.05 * S(Math.PI * x);
    return hip.clone().multiplyScalar(y * y * y).addScaledVector(c1, 3 * x * y * y).addScaledVector(c2, 3 * x * x * y).addScaledVector(a0, x * x * x).add(new THREE.Vector3(w * S(x * 7 - t * 6), 0, w * C(x * 7 - t * 6)));
  };
  const pts: THREE.Vector3[] = [];
  for (let i = 1; i <= 11; i++) {
    const x = i / 12, p = drop(x), T = drop(x + 0.02).sub(drop(x - 0.02)).normalize(), side = new THREE.Vector3(-T.y, T.x, 0);
    const N = hipX.clone().multiplyScalar(1 - ss(0, 0.3, x)).addScaledVector(side, ss(0, 0.3, x) * (1 - ss(0.6, 1, x))).addScaledVector(rad, ss(0.6, 1, x));
    N.addScaledVector(T, -N.dot(T)).normalize();
    pts.push(p.addScaledVector(N, s * lerp(0.1, 0.082, x)));
  }
  const end = Math.max(8, wd - (s > 0 ? 0 : 38)), n = Math.max(1, Math.ceil(end / 22));
  for (let i = 0; i <= n; i++) pts.push(ring((end * i) / n, s * 0.082));
  return through(pts.map((p) => toP(p.toArray() as V3)));
};
/** how far to turn the boot round its leg (deg) so that the toes point along the hole's pole: never into the other leg */
const toeTurn = (path: NoodlePath, s: number, b: BodyArgs) => {
  const hip = new THREE.Vector3(s * 0.1, 0.81, 0), N = new THREE.Vector3().setFromMatrixColumn(M6, 1).normalize().transformDirection(bodyM(b).invert());
  const P = Array.from({ length: 121 }, (_, i) => path(i / 120, hip).clone()), z = new THREE.Vector3(0, 0, 1), y = new THREE.Vector3();
  for (let i = 0; i <= 120; i++) { y.copy(P[Math.max(0, i - 1)]).sub(P[Math.min(120, i + 1)]).normalize(); z.addScaledVector(y, -z.dot(y)).normalize(); }
  return Math.atan2(N.dot(new THREE.Vector3().crossVectors(y, z)), N.dot(z)) / D2R;
};
const shotD6: Shot = {
  ...base, id: "D6-noodle", from: D6, to: D7, cam: keys(D6, d6Cam, 40),
  scene: ({ f }) => {
    const t = f / 30, b = d6Body(f), L = d6Leg(1, f, b), R = d6Leg(-1, f, b);
    const ex = exprSeq(f, [[0, "alarm"], [W.noodle + 6, "embarrassed"], [W.call, "ohno"], [W.spaghetti + 8, "shock"]]);
    return (
      <>
        <Small at={H6} t={t} face={D6_FACE} />
        <GargLights target={[0, -0.4, 0]} shadowSize={2.6} />
        <Body {...b} suit={{ pose: d6Pose, t, ...ex, look: [6 + 6 * S(t * 1.6), -10 - 4 * S(t * 2)], light: LIT, lamp: 0.2,
          noodle: { L, R, k: 1, thin: 0.66, bands: BANDS, footL: [6, toeTurn(L, 1, b), 5 * S(t * 4)], footR: [6, toeTurn(R, -1, b), 5 * S(t * 4 + 1.3)] } }} />
      </>
    );
  },
};

// ================================================================ D7: the legs snap back, low over the giant's disk
const d7V = (f: number): View => ({ yaw: lerp(4, -3, (f - D7) / (D8 - D7)), pitch: 0, fov: 40 });
const d7Cam: Cam = (f) => camFor(d7V(f), [0, 0.1, 0], lerp(560, 530, gl01(D7, D8, f)), 900, lerp(4.0, 3.3, gl01(D7 - 10, D8 + 20, f)));
const D7_HOLE: V3 = [0, 11, -300], D7_FACE: V3 = [0, 0, 4];
/** extra leg length after the snap: long, overshoots short, settles */
const recoil = (f: number) => { const x = Math.max(0, f - D7 + 1); return Math.exp(-x / 6.5) * C(x * 0.55) * 1.5; };
const D7_LAYERS: RockLayer[] = [
  { n: 80, min: [-60, -30, -220], max: [60, 22, -30], size: [0.2, 2.4], pow: 2.2, flow: [1.4, 0.2, 0], spin: 12, detail: "mid", roll: 12, core: 0.4 },
];
const shotD7: Shot = {
  ...base, id: "D7-same", from: D7, to: D8, cam: keys(D7, d7Cam, 40),
  scene: ({ f }) => {
    const t = f / 30, rc = recoil(f), pat = ss(W.huge - 8, W.huge + 4, f) * (1 - ss(W.same - 14, W.same + 8, f));
    // palms pat the thighs, one after the other, ~2.3 pats a second
    const hit = (o: number) => Math.max(0, S(TAU * 1.15 * t + o)) ** 1.5;
    const hand = (s: number): IK => { const up = hit(s > 0 ? 0 : Math.PI); return { hand: [s * (0.17 + 0.03 * up), 0.765 + 0.1 * up, 0.25 + 0.05 * up], pole: [s * 0.95, 0.95, -0.1], rot: [-14, 0, 0] }; };
    const sit = ss(D7 + 12, D7 + 34, f) * (1 - ss(W.same - 12, D8, f));
    const look = ss(D7 + 10, D7 + 22, f) * (1 - ss(W.almost, W.same, f));
    const pose: PoseFn = (tt) => ({ ...upright(0.4)(tt), spine: [3 + 17 * look, 0, 0], neck: [-9 * look, 0, 0], hipL: [lerp(-14, -44, sit), 0, 8], knL: lerp(22, 58, sit), ftL: 16, hipR: [lerp(-10, -40, sit), 0, -8], knR: lerp(26, 62, sit), ftR: 18 });
    const patPose: PoseFn = (tt) => ({ ...(pose(tt)), ikL: hand(1), ikR: hand(-1) });
    const leg = (s: number): NoodlePath => through([1, 2, 3, 4].map((i) => { const u = i / 4; return [s * (0.1 + 0.06 * S(Math.PI * u)) + 0.16 * rc * S(u * 8), 0.81 - (0.74 + Math.max(-0.18, rc)) * u, 0.05 + 0.16 * S(Math.PI * u)] as V3; }));
    const ex = exprSeq(f, [[0, "embarrassed"], [W.one3 + 1, "ohno"], [W.head2, "worried"], [W.same, "relieved"]]);
    return (
      <>
        <Gargantua at={D7_HOLE} r={lerp(19.5, 22.5, (f - D7) / (D8 - D7))} face={D7_FACE} tilt={4.2} roll={13} t={t} outer={22} spin={0.2} density={7} heat={4.8} />
        <GargLights target={[0, 0, 0]} shadowSize={2.2} />
        <Body P={[0, 0.02 * S(t * 1.2), 0]} rot={[2 * S(t * 0.9), lerp(-26, 14, ss(D7, D8, f)), lerp(-9, 5, ss(D7, D8, f)) + 8 * Math.exp(-(f - D7) / 9) * S((f - D7) * 0.5)]}
          suit={{ pose: [pose, { pose: patPose, w: pat }], t, ...ex, look: [0, lerp(2, -5, look)], light: LIT, lamp: 0.2, noodle: { L: leg(1), R: leg(-1), k: 1 - ss(D7 + 6, D7 + 26, f) } }} />
        <Asteroids t={t} seed={33} layers={D7_LAYERS} keep={[[0, 2, -60, 12], [0, 6, -120, 24], [0, 10, -190, 34]]} />
      </>
    );
  },
};

// ================================================================ D8: across the edge, looking back out
const d8View: View = { yaw: 0, pitch: 0, fov: 40 };
/** 0..1 on the way to the first picture of B1: same place of the body and of the point, same light, so the cut only turns the point dark */
const toB1 = (f: number) => gl01(D8 + 10, END - 2, f);
const d8Cam: Cam = (f) => camFor(d8View, [0, 0.19, 0], lerp(540, 428, toB1(f)), lerp(1165, 1014, toB1(f)), 3.52);
/** braced for the worst: fists together in front of the chest pack (clear of the visor), knees up, chin down a little */
const BRACE8: PoseFn = (t) => {
  const a = S(TAU * 0.2 * t);
  return {
    pelvis: [6, 0, 0], spine: [6, 0, 0], neck: [-3, 0, 0], head: [-4, 0, 0], hipL: [-48, 0, 5], knL: 74 + 3 * a, ftL: 20, hipR: [-42, 0, -5], knR: 80 - 3 * a, ftR: 20,
    ikL: { hand: [0.175, 0.13, 0.32], pole: [0.75, -0.3, 0.0], space: "chest", rot: [-18, 0, 0] }, ikR: { hand: [-0.175, 0.13, 0.32], pole: [-0.75, -0.3, 0.0], space: "chest", rot: [-18, 0, 0] },
  };
};
/** rocks that fell in with you: x, y, z, size, how fast they stay behind */
const D8_ROCKS: [number, number, number, number, number][] = [[-1.5, 1.0, -2.5, 0.14, 0.5], [1.7, -0.6, -3.5, 0.22, 0.6], [-2.2, -1.6, -5, 0.3, 0.8], [2.6, 2.4, -7, 0.35, 0.8], [-2.8, 3.2, -9, 0.4, 1.1], [0.9, -3.4, -8, 0.3, 1.0]];
const shotD8: Shot = {
  ...base, id: "D8-edge", from: D8, to: END, cam: keys(D8, d8Cam, d8View.fov),
  scene: ({ f }) => {
    const t = f / 30, ex = exprSeq(f, [[0, "panic"], [W.cross + 2, "braceShut"], [W.nothing2 - 4, "panic"], [W.at2 + 2, "worried"]]);
    const open = ss(W.nothing2 - 2, W.at2 + 6, f), lookY = 16 * S(Math.PI * ss(W.nothing2 - 2, W.all, f));
    // what is left of the sky: a cone of `out` degrees behind you
    const out = Math.exp(lerp(Math.log(58), Math.log(2.5), 0.45 * gl01(D8 - 14, W.feel + 20, f) + 0.55 * ss(D8 - 14, W.feel + 20, f))) * lerp(1, 0.75, ss(W.feel, END + 10, f));
    const dir = rayAt(d8View, lerp(540, 735, gl01(D8, W.at2 + 4, f)), lerp(800, 522, gl01(D8, W.at2 + 4, f))).normalize().toArray() as V3;
    const inB = ss(W.feel - 6, END - 4, f), fall = (f - D8) / 30;                                          // the rocks stay behind: they sink toward the sky
    return (
      <>
        <InsideSky dir={dir} size={out * 1.02} order={0.15} twist={0.14} t={t} gain={0.8 * ss(W.feel - 4, END + 4, f)} />
        <EdgeSky dir={dir} r={out} t={t} roll={-20} band={lerp(0.028, 0.085, ss(D8, W.feel, f))} fill={0.44 * ss(W.cross, W.feel + 10, f)} />
        <GargLights target={[0, 0.1, 0]} shadowSize={2.2} key_={lerp3([-0.75, 0.42, 0.35], [0.35, 0.6, 0.75], inB)} keyColor={`#${new THREE.Color("#ffeeda").lerp(new THREE.Color("#f3ecff"), inB).getHexString()}`} fill={lerp(0.1, 0.35, inB)} />
        <Body P={[0, 0.02 * S(t * 1.1), 0]} rot={[lerp(-10, 2, ss(D8, END, f)), lerp(-22, -6, ss(D8, END, f)), lerp(-6, 5, ss(D8, END, f))]}
          suit={{ pose: [BRACE8, { pose: "float", w: open }], t, ...ex, look: [lookY, lerp(0, 2, open)], lamp: 0.5, light: { gain: lerp(1, 0.9, ss(D8, W.feel, f)), tint: lerp(0.25, 0.05, inB) } }} />
        {D8_ROCKS.map(([x, y, z, size, v], i) => { const k = 1 / (1 + 0.5 * v * fall), q = vec(dir).multiplyScalar((-z + 3.5) / -dir[2] + v * 14 * fall); const p = vec([x, y, 0]).multiplyScalar(k).add(vec([q.x * (1 - k), q.y * (1 - k), q.z + 3.5]));
          return <Asteroid key={i} seed={41 + i} size={size * (1 - ss(W.feel - 14, W.feel + 2, f))} position={p.toArray() as V3} rotation={[i * 60, i * 35, 0]} spin={18 - i * 7} t={t} detail="mid" />; })}
      </>
    );
  },
};

export const shotsD = (): Shot[] => [shotD1, shotD2, shotD3, shotD4, shotD5, shotD6, shotD7, shotD8];
