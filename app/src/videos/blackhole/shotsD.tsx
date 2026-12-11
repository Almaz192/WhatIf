// What If 07 "Black Hole": agent D's shots (s4, s5, s6), tiling [SEG.s4, SEG.s7); hard cuts.
//  D1 [s4, 494)    THE scale shot: you turn and see it; one smooth pull-back until you are a white speck on the black ball
//                  whose glowing edge arches across the whole frame.
//  D2 [494, 593)   "four million suns": thousands of suns swirl in from all sides, squeeze into one blazing ball, and
//                  blackness eats it from the middle out at "dark ball".
//  D3 [593, 712)   you (3/4 side) before the black ball: stars behind it smear into arcs that close into the ring at "ring";
//                  the warm light of the ring comes up on you.
//  D4 [712, 785)   imagined: at "small" the giant shrinks to a little ball right under your boots; you look down, worried.
//  D5 [785, 880)   from below: boots near, head far; the legs start to stretch down, the head stays where it is.
//  D6 [880, 997)   the noodle: both legs one long rubbery S-wave winding to the little ball; goggle eyes.
//  D7 [997, 1125)  sproing - the legs are back; the giant's edge arches over you; you pat your legs, relief at "same".
//  D8 [1125, 1207) across the edge: the sky closes to one small round patch behind you; eyes shut... open: nothing.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { glide } from "../../engine/camera";
import type { ExprName } from "../../cast/face";
import type { IK, Noodle, NoodlePath, PoseFn } from "../../cast/rig";
import { HoleSky, HoleLights, HOLE_GRADE, dirFrom } from "../../world/hole/sky";
import { HeroSuit } from "../../world/hole/suit";
import { SunSwarm, SunBall, RingArcs, SkyPatch } from "../../world/hole/suns";
import { SEG, T, W as W0 } from "./timeline";

/** the coordinator's word beats + the few more this file needs */
const at = T.at;
const W = {
  ...W0, this1: at("this#1"), one1: at("one#1"), dark: at("dark"), smallBlack: at("black#4"), smallHole: at("hole#3"), being: at("being"),
  pulled1: at("pulled#1"), much: at("much"), call: at("call"), one3: at("one#3"), almost: at("almost"), so3: at("so#3"), at2: at("at#2"),
};

type V3 = [number, number, number];
const D2R = Math.PI / 180, TAU = Math.PI * 2, S = Math.sin, C = Math.cos;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gl01 = (a: number, b: number, x: number) => glide((x - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixHex = (a: string, b: string, k: number) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, "0")).join("");
/** switch expressions on a blink, both eyes (5 frames, 3 closed); the first entry's frame is ignored */
const exprSeq = (f: number, seq: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let cur = seq[0][1], blink = 0;
  for (let i = 1; i < seq.length; i++) {
    if (f >= seq[i][0]) cur = seq[i][1];
    const d = Math.abs(f - seq[i][0]);
    if (d <= 2) blink = d <= 1 ? 1 : 0.5;
  }
  return { expr: cur, blink };
};
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- framing by screen pixels (1080 x 1920)
type View = { yaw: number; pitch: number; fov: number };
/** world direction through screen pixel (x, y); its depth along the view axis is 1 */
const rayAt = (v: View, x: number, y: number): THREE.Vector3 => {
  const fw = new THREE.Vector3(...dirFrom(v.yaw, v.pitch)), r = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, fw);
  const th = Math.tan((v.fov * D2R) / 2);
  return fw.addScaledVector(r, ((x - 540) / 960) * th).addScaledVector(u, (-(y - 960) / 960) * th);
};
const skyAt = (v: View, x: number, y: number): V3 => rayAt(v, x, y).normalize().toArray() as V3;
/** a camera that shows the world point `a` at pixel (x, y), `d` metres deep */
const camFor = (v: View, a: V3, x: number, y: number, d: number) => {
  const p = new THREE.Vector3(...a).addScaledVector(rayAt(v, x, y), -d).toArray() as V3;
  return { pos: p, look: add(p, dirFrom(v.yaw, v.pitch), 5) };
};
/** a small ball in the world, drawn by the sky (bends the stars, sits behind every object) */
const ballSky = (cam: V3, p: V3, r: number) => {
  const d = new THREE.Vector3(...p).sub(new THREE.Vector3(...cam)), L = d.length();
  return { dir: d.normalize().toArray() as V3, size: Math.asin(Math.min(0.99, r / L)) / D2R };
};
type Cam = (f: number) => { pos: V3; look: V3 };
const keys = (from: number, cam: Cam, fov: number): Shot["cam"] => [{ f: from, pos: (f: number) => cam(f).pos, look: (f: number) => cam(f).look, fov }];

const D1 = SEG.s4, D2 = W.four - 3, D3 = W.ball + 12, D4 = SEG.s5, D5 = W.being, D6 = W.stretch - 3, D7 = SEG.s6, D8 = W.so3 - 4, END = SEG.s7;

// ================================================================ D1
const d1View: View = { yaw: 0, pitch: 0, fov: 40 };
const d1Cam: Cam = (f) => {
  const e = gl01(D1 - 6, D2 + 8, f), d = Math.exp(lerp(Math.log(2.75), Math.log(30), e));
  return camFor(d1View, [0, 1.25, 0], lerp(500, 540, e), lerp(760, 1010, e), d);
};
const shotD1: Shot = {
  id: "D1-giant", from: D1, to: D2, grade: HOLE_GRADE, ink: false, cam: keys(D1, d1Cam, d1View.fov),
  scene: ({ f }) => {
    const t = f / 30, ex = exprSeq(f, [[0, "worried"], [W.one1 + 1, "wonder"]]);
    return (
      <>
        <HoleSky dir={skyAt(d1View, 540, 1330)} size={lerp(13.4, 15.2, (f - D1) / (D2 - D1))} ring={1} />
        <HoleLights target={[0, 1, 0]} />
        <HeroSuit pose="float" t={t} {...ex} position={[0, 0, 0]} rotationY={lerp(24, 28, ss(D1, D2, f))} look={[lerp(-8, 8, ss(W.this1, W.one1 + 8, f)), 5]} lamp={0.4} />
      </>
    );
  },
};

// ================================================================ D2
const d2View: View = { yaw: 0, pitch: 0, fov: 40 };
const D2_C: V3 = [0, 0, 0];
const d2Cam: Cam = (f) => camFor(d2View, D2_C, 540, 985, lerp(15.5, 13, gl01(D2 - 20, D3 + 20, f)));
const qAt = (f: number) => { const a = (f - D2 + 6) / (W.dark - D2 + 6); return clamp01(0.55 * a + 0.45 * ss(W.squeezed - 22, W.dark + 8, f)); };
const shotD2: Shot = {
  id: "D2-suns", from: D2, to: D3, grade: HOLE_GRADE, ink: false, cam: keys(D2, d2Cam, d2View.fov), bloom: 0.6,
  scene: ({ f, cam }) => {
    const q = qAt(f), grow = ss(D2 - 6, W.dark, f), black = ss(W.dark - 1, W.ball + 3, f);
    const r = lerp(0.42, 1.28, grow) * (1 + 0.1 * Math.exp(-(((f - W.dark) / 7) ** 2)));
    const sk = ballSky(cam.pos, D2_C, r);
    return (
      <>
        <HoleSky dir={sk.dir} size={black > 0 ? sk.size * ss(0, 0.5, black) : 0} ring={0.32 * ss(0.35, 1, black)} stars={0.55} band={0.35} />
        <SunSwarm q={q} dq={qAt(f + 0.5) - qAt(f - 0.5)} center={D2_C} swallow={r * 0.9} gain={lerp(1.15, 0.4, ss(W.squeezed - 12, W.dark - 8, f))} core={lerp(1, 0.2, ss(W.squeezed - 12, W.dark - 12, f))} />
        {black < 1 ? <SunBall center={D2_C} r={r} hot={lerp(0.9, 1.1, grow)} black={black} t={f / 30} /> : null}
      </>
    );
  },
};

// ================================================================ D3
const d3V = (f: number): View => ({ yaw: lerp(-4, 5, (f - D3) / (D4 - D3)), pitch: 4, fov: 40 });
const D3_H: V3 = [0, 1.45, 0];
const d3Cam: Cam = (f) => camFor(d3V(f), D3_H, 330, 1130, lerp(4.3, 3.95, gl01(D3 - 10, D4 + 20, f)));
const shotD3: Shot = {
  id: "D3-ring", from: D3, to: D4, grade: HOLE_GRADE, ink: false, cam: keys(D3, d3Cam, 40),
  scene: ({ f }) => {
    const t = f / 30, v = d3V(f), dir = skyAt(v, 610, 610), size = 6.0;
    const k = clamp01((f - D3 + 8) / (W.ring + 2 - D3 + 8)), full = ss(W.glowing - 10, W.ring + 5, f), glow = 0.25 * ss(W.bends, W.glowing, f) + 0.75 * full;
    const ex = exprSeq(f, [[0, "worried"], [W.starlight, "curious"], [W.glowing - 1, "wonder"]]);
    return (
      <>
        <HoleSky dir={dir} size={size} ring={0.015 + 1.1 * full} stars={0.95} band={0.6} glow={0.6 + 0.6 * full} />
        <RingArcs dir={dir} radius={size * 1.42} k={k} fade={1 - 0.75 * full} fov={40} />
        <HoleLights target={D3_H} key_={[lerp(-0.2, 0.75, glow), 0.5, lerp(0.8, 0.45, glow)]} keyColor={mixHex("#e6eeff", "#ffc58a", glow)} keyI={3} />
        <HeroSuit pose="float" t={t} {...ex} position={[0, 0, 0]} rotationY={33} look={[10, 9 + 5 * glow]} light={{ gain: lerp(0.74, 1.04, glow), tint: lerp(0.25, 0.5, glow) }} lamp={0.3} />
      </>
    );
  },
};

// ================================================================ the imagined small ball (D4 - D6)
/** hanging upright, feet down, arms out for balance */
const upright = (worry = 0) => (t: number) => {
  const a = S(TAU * 0.16 * t), b = S(TAU * 0.13 * t + 1.4);
  return {
    pelvis: [2, 0, 1.5 * a] as V3, spine: [3 + 6 * worry, 0, 0] as V3, neck: [0, 0, 0] as V3, head: [-2, 0, 0] as V3,
    shL: [-12 + 4 * a, 0, 34 + 5 * b] as V3, elL: -34 - 5 * a, haL: [0, 0, 14] as V3, shR: [-10 - 4 * b, 0, -36 - 5 * a] as V3, elR: -38 + 5 * b, haR: [0, 0, -14] as V3,
    hipL: [-5 + 3 * b, 0, 6] as V3, knL: 10 + 4 * a, ftL: 12, hipR: [-2 - 3 * a, 0, -6] as V3, knR: 13 - 4 * b, ftR: 14,
  };
};
const d4View: View = { yaw: 0, pitch: -3, fov: 40 };
const BALL4: V3 = [0, -0.4, 0.05];
const d4Cam: Cam = (f) => camFor(d4View, [0, 0.62, 0], 540, 850, lerp(5.35, 5.0, gl01(D4 - 10, D5 + 20, f)));
const shotD4: Shot = {
  id: "D4-small", from: D4, to: D5, grade: HOLE_GRADE, ink: false, cam: keys(D4, d4Cam, d4View.fov),
  scene: ({ f, cam }) => {
    const t = f / 30, e = gl01(D4 - 4, W.smallBlack + 3, f), b = ballSky(cam.pos, BALL4, 0.27);
    const dir = new THREE.Vector3(...skyAt(d4View, 540, 1120)).lerp(new THREE.Vector3(...b.dir), e).normalize().toArray() as V3;
    const ex = exprSeq(f, [[0, "worried"], [W.small + 3, "alarm"], [W.feet1 + 2, "ohno"]]), dn = ss(W.small - 10, W.small + 12, f);
    return (
      <>
        <HoleSky dir={dir} size={Math.exp(lerp(Math.log(12), Math.log(b.size), e))} ring={1.05} />
        <HoleLights target={[0, 0.9, 0]} />
        <HeroSuit pose={upright(dn)} t={t} {...ex} position={[0, 0.02 * S(t * 1.1), 0]} rotationY={14} look={[-4 * dn, lerp(4, -12, dn)]} lamp={0.2} />
      </>
    );
  },
};

// ---------------------------------------------------------------- noodle paths
const BANDS: Noodle["bands"] = [{ u: 0.27, color: "#f07a2b" }, { u: 0.76, color: "#f07a2b" }];
/** smooth curve through points (person space), starting at the hip */
const through = (pts: V3[]): NoodlePath => {
  let c: THREE.CatmullRomCurve3 | null = null;
  return (u, hip) => (c ??= new THREE.CatmullRomCurve3([hip.clone(), ...pts.map((p) => new THREE.Vector3(...p))], false, "centripetal")).getPoint(clamp01(u));
};

// ================================================================ D5: from below
const d5View: View = { yaw: -11, pitch: 23, fov: 54 };
const d5Cam: Cam = (f) => { const b = 0.12 * gl01(D5 - 10, D6 + 20, f); return { pos: [0.5, -0.9 - 0.4 * b, 2.6 + b], look: add([0.5, -0.9 - 0.4 * b, 2.6 + b], dirFrom(d5View.yaw, d5View.pitch), 5) }; };
/** how far the feet are pulled out, metres: a first tug at "closer", a hard pull at "harder" */
const pull5 = (f: number) => 0.04 * ss(W.closer, W.closer + 10, f) + 0.09 * ss(W.pulled1 - 4, W.pulled1 + 8, f) + 0.4 * gl01(W.much - 2, W.head1 + 6, f) + 0.14 * ss(W.head1, D6, f);
const shotD5: Shot = {
  id: "D5-feet", from: D5, to: D6, grade: HOLE_GRADE, ink: false, cam: keys(D5, d5Cam, d5View.fov),
  scene: ({ f, cam }) => {
    const t = f / 30, p = pull5(f), b = ballSky(cam.pos, [0.02, -1.15, 0.1], 0.34);
    const leg = (s: number): NoodlePath => {
      const w = (0.03 + 0.1 * p) * ss(0, 0.3, p), ph = t * 5.2 + (s > 0 ? 0 : 1.1);
      return through([1, 2, 3, 4, 5, 6].map((i) => {
        const u = i / 6, y = 0.81 - (0.73 + p) * u;
        return [s * (0.09 + 0.05 * S(Math.PI * u)) + w * S(u * 7 - ph) * u, y, 0.02 + 0.06 * S(Math.PI * u) + 0.5 * w * C(u * 6 - ph) * u] as V3;
      }));
    };
    const ex = exprSeq(f, [[0, "ohno"], [W.pulled1 + 3, "alarm"], [W.head1 - 2, "embarrassed"]]);
    return (
      <>
        <HoleSky dir={b.dir} size={b.size} ring={1.1} />
        <HoleLights target={[0, 0.7, 0]} key_={[-0.5, 0.35, 0.75]} />
        <HeroSuit pose={(tt: number) => ({ ...upright(1)(tt), spine: [14, 0, 0], neck: [4, 0, 0], head: [2, 0, 0] })} t={t} {...ex} position={[0, 0, 0]} rotationY={11} look={[0, -19]} lamp={0.2}
          noodle={{ L: leg(1), R: leg(-1), k: 1, thin: lerp(1, 0.78, clamp01(p)), bands: BANDS, footL: [lerp(12, 22, p), 0, 4 * S(t * 5)], footR: [lerp(14, 24, p), 0, 4 * S(t * 5 + 1)] }} />
      </>
    );
  },
};

// ================================================================ D6: the noodle
const D6_ROT = 8, D6_POS: V3 = [-0.42, 0.1, 0];
const BALL6: V3 = [0.5, 0.02, -0.1];
const d6View: View = { yaw: 0, pitch: -2, fov: 40 };
const d6Cam: Cam = (f) => {
  const e = gl01(D6 - 8, W.noodle + 26, f);
  return camFor(d6View, [lerp(-0.36, -0.03, e), lerp(0.95, 0.6, e), 0], 540, lerp(900, 950, e), lerp(4.15, 6.05, e) - 0.25 * ss(W.scientists1, D7, f));
};
const pull6 = (f: number) => lerp(0.3, 1, gl01(D6 - 14, W.noodle + 18, f));
const d6Pose: PoseFn = (t) => {
  const a = S(TAU * 0.45 * t), b = S(TAU * 0.4 * t + 1.2);
  return {
    pelvis: [2, 0, 9 + 2 * a], spine: [8, 0, 4], neck: [2, 0, -4], head: [0, 0, -5 + 2 * b],
    shL: [-30 + 9 * a, 0, 62 + 8 * b], elL: -50 - 8 * a, haL: [0, 0, 20], shR: [-26 - 8 * b, 0, -66 - 8 * a], elR: -54 + 8 * b, haR: [0, 0, -20],
    hipL: [-4, 0, 6], knL: 10, ftL: 12, hipR: [-4, 0, -6], knR: 10, ftR: 12,
  };
};
const d6Leg = (s: number, t: number, g: number): NoodlePath => {
  // world points of the full S-wave; each sways on a slow travelling wave; g pulls them out of the straight hanging leg
  const toP = (w: V3): V3 => { const v = new THREE.Vector3(w[0] - D6_POS[0], w[1] - D6_POS[1], w[2] - D6_POS[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), -D6_ROT * D2R); return [v.x, v.y, v.z]; };
  const orb = 0.5 * S(t * 2.1) + (s > 0 ? 0 : 0.75), z = s > 0 ? 0.2 : -0.02, [bx, by] = BALL6;
  const full: V3[] = [
    [-0.52 + s * 0.06, 0.52, z], [-0.78 + s * 0.05, 0.2, z * 1.1], [-0.66 + s * 0.02, -0.18, z * 1.2], [-0.28, -0.24 - s * 0.05, z * 1.3], [-0.04 + s * 0.02, 0.12, z * 1.3],
    [0.12 + s * 0.04, 0.5 + s * 0.04, z * 1.3], [0.42, 0.64 + s * 0.05, z * 1.3], [bx + 0.48 * C(0.75 - orb), by + 0.5 * S(0.75 - orb), z * 1.4], [bx + 0.42 * C(-0.15 - orb), by + 0.42 * S(-0.15 - orb), 0.12 + z * 1.4],
  ];
  const n = full.length, ph = t * 4.6 + (s > 0 ? 0 : 0.9);
  return through(full.map((p, i) => {
    const u = (i + 1) / n, w = 0.075 * g * S(Math.PI * Math.min(1, u * 1.1));
    const q = toP([p[0] + w * S(u * 11 - ph), p[1] + w * C(u * 11 - ph), p[2]]);
    const h: V3 = [s * 0.1 + 0.03 * S(u * 6 - ph), 0.81 - 0.95 * u, 0.04];        // hanging straight
    return [lerp(h[0], q[0], g), lerp(h[1], q[1], g), lerp(h[2], q[2], g)] as V3;
  }));
};
const shotD6: Shot = {
  id: "D6-noodle", from: D6, to: D7, grade: HOLE_GRADE, ink: false, cam: keys(D6, d6Cam, d6View.fov),
  scene: ({ f, cam }) => {
    const t = f / 30, g = pull6(f), b = ballSky(cam.pos, BALL6, 0.27);
    const ex = exprSeq(f, [[0, "alarm"], [W.noodle + 6, "embarrassed"], [W.call, "ohno"], [W.spaghetti + 8, "shock"]]);
    return (
      <>
        <HoleSky dir={b.dir} size={b.size} ring={1.05} />
        <HoleLights target={[0, 0.6, 0]} shadowSize={2.6} />
        <HeroSuit pose={d6Pose} t={t} {...ex} position={D6_POS} rotationY={D6_ROT} look={[lerp(2, 6, g), -9 - 3 * S(t * 2)]} lamp={0.2}
          noodle={{ L: d6Leg(1, t, g), R: d6Leg(-1, t, g), k: 1, thin: lerp(0.85, 0.68, g), bands: BANDS, footL: [10, 0, 8 * S(t * 4)], footR: [10, 0, 8 * S(t * 4 + 1.3)] }} />
      </>
    );
  },
};

// ================================================================ D7: the legs snap back
const d7View: View = { yaw: 0, pitch: 0, fov: 40 };
const d7Cam: Cam = (f) => camFor(d7View, [0, 0.95, 0], 540, 930, lerp(3.55, 3.1, gl01(D7 - 10, D8 + 20, f)));
/** extra leg length after the snap: long, overshoots short, settles */
const recoil = (f: number) => { const x = Math.max(0, f - D7 + 1); return Math.exp(-x / 6.5) * C(x * 0.55) * 1.5; };
const shotD7: Shot = {
  id: "D7-same", from: D7, to: D8, grade: HOLE_GRADE, ink: false, cam: keys(D7, d7Cam, d7View.fov),
  scene: ({ f }) => {
    const t = f / 30, rc = recoil(f), pat = ss(W.huge - 8, W.huge + 4, f) * (1 - ss(W.same - 14, W.same + 8, f));
    // palms pat the thighs, one after the other, ~2.3 pats a second
    const hit = (o: number) => Math.max(0, S(TAU * 1.15 * t + o)) ** 1.5;
    const hand = (s: number): IK => { const up = hit(s > 0 ? 0 : Math.PI); return { hand: [s * (0.17 + 0.03 * up), 0.765 + 0.1 * up, 0.25 + 0.05 * up], pole: [s * 0.95, 0.95, -0.1], rot: [-14, 0, 0] }; };
    const sit = ss(D7 + 12, D7 + 34, f) * (1 - ss(W.same - 12, D8, f));
    const look = ss(D7 + 10, D7 + 22, f) * (1 - ss(W.almost, W.same, f));
    const pose: PoseFn = (tt) => ({ ...upright(0.5)(tt), spine: [3 + 17 * look, 0, 0], neck: [-9 * look, 0, 0], hipL: [lerp(-14, -44, sit), 0, 8], knL: lerp(22, 58, sit), ftL: 16, hipR: [lerp(-10, -40, sit), 0, -8], knR: lerp(26, 62, sit), ftR: 18 });
    const patPose: PoseFn = (tt) => ({ ...(pose(tt)), ikL: hand(1), ikR: hand(-1) });
    const leg = (s: number): NoodlePath => through([1, 2, 3, 4].map((i) => { const u = i / 4; return [s * (0.1 + 0.06 * S(Math.PI * u)) + 0.16 * rc * S(u * 8), 0.81 - (0.74 + Math.max(-0.18, rc)) * u, 0.05 + 0.16 * S(Math.PI * u)] as V3; }));
    const ex = exprSeq(f, [[0, "embarrassed"], [W.one3 + 1, "ohno"], [W.head2, "curious"], [W.same, "relieved"]]);
    return (
      <>
        <HoleSky dir={skyAt(d7View, 540, 1560)} size={lerp(20.5, 22.5, (f - D7) / (D8 - D7))} ring={1} />
        <HoleLights target={[0, 0.9, 0]} />
        <HeroSuit pose={[pose, { pose: patPose, w: pat }]} t={t} {...ex} position={[0, 0.015 * S(t * 1.2), 0]} rotationY={-10} look={[0, lerp(2, -5, look)]} lamp={0.2}
          noodle={{ L: leg(1), R: leg(-1), k: 1 - ss(D7 + 6, D7 + 26, f) }} />
      </>
    );
  },
};

// ================================================================ D8: across the edge
const d8View: View = { yaw: 0, pitch: 0, fov: 40 };
const d8Cam: Cam = (f) => camFor(d8View, [0, 1.05, 0], 540, 1165, lerp(3.4, 3.15, gl01(D8 - 10, END + 20, f)));
/** braced for the worst: fists together in front of the chest pack (clear of the visor), knees up, chin down a little */
const BRACE8: PoseFn = (t) => {
  const a = S(TAU * 0.2 * t);
  return {
    pelvis: [6, 0, 0], spine: [6, 0, 0], neck: [-3, 0, 0], head: [-4, 0, 0], hipL: [-48, 0, 5], knL: 74 + 3 * a, ftL: 20, hipR: [-42, 0, -5], knR: 80 - 3 * a, ftR: 20,
    ikL: { hand: [0.175, 0.13, 0.32], pole: [0.75, -0.3, 0.0], space: "chest", rot: [-18, 0, 0] }, ikR: { hand: [-0.175, 0.13, 0.32], pole: [-0.75, -0.3, 0.0], space: "chest", rot: [-18, 0, 0] },
  };
};
const shotD8: Shot = {
  id: "D8-edge", from: D8, to: END, grade: HOLE_GRADE, ink: false, cam: keys(D8, d8Cam, d8View.fov),
  scene: ({ f }) => {
    const t = f / 30, r = Math.exp(lerp(Math.log(30), Math.log(1.9), gl01(D8 - 14, W.feel + 18, f))) * lerp(1, 0.82, ss(W.feel, END, f));
    const ex = exprSeq(f, [[0, "panic"], [W.cross + 2, "braceShut"], [W.nothing2 - 4, "panic"], [W.at2 + 2, "deadpan"]]);
    const open = ss(W.nothing2 - 2, W.at2 + 6, f), lookY = 16 * S(Math.PI * ss(W.nothing2 - 2, W.all, f));
    return (
      <>
        <HoleSky dir={[0, 0, -1]} size={0} stars={1.1 * (1 - ss(D8 + 4, W.edge1 - 4, f))} band={0.9 * (1 - ss(D8 + 4, W.edge1, f))} />
        <SkyPatch dir={skyAt(d8View, 560, lerp(760, 345, gl01(D8, W.feel + 10, f)))} r={r} rim={0.7} stars={ss(D8 - 2, W.cross + 4, f) * (1 - 0.35 * ss(W.edge1, W.feel, f))} fill={0.8 * ss(W.edge1 - 12, W.feel, f)} fov={d8View.fov} />
        <HoleLights target={[0, 1, 0]} />
        <HeroSuit pose={[BRACE8, { pose: "float", w: open }]} t={t} {...ex} position={[0, 0.01 * S(t), 0]} rotationY={-8} look={[lookY, lerp(0, 2, open)]} lamp={0.5} light={{ gain: lerp(1, 0.9, ss(D8, W.feel, f)), tint: 0.25 }} />
      </>
    );
  },
};

export const shotsD = (): Shot[] => [shotD1, shotD2, shotD3, shotD4, shotD5, shotD6, shotD7, shotD8];
