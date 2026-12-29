// READY (agent D) - What If 18 "Talk to Animals": SCRUFF, the shaggy grey-sand terrier who did it. Pure function of the props. Same print look as cast/say/cat.tsx.
//   <Scruff t={t} pose="sit" position={[x, floorY, z]} rotationY={20} look={[15, 5]} mood="honest" mouth={0.6} />      origin = floor between the paws, +z forward, +x = HIS LEFT, metres
//   pose     sit | stand | walk | sneak | point (sits, one front paw up and forward).  walk / sneak: `phase` in cycles, or `speed` in m/s (phase = t * speed / STRIDE; default 0.65 / 0.22).
//            You move `position` yourself: STRIDE.walk 0.5 m, STRIDE.sneak 0.3 m per cycle and the paws do not slide
//   point    raise 0..1 lifts the paw (default 1; also works with pose="sit" from 0: animate it there), aim [yaw, pitch] deg turns it, paw "L" | "R" (default "R", screen left from the front)
//   look     [yaw, pitch] deg, + = to his left, + = up (head 2/3, pupils the rest).  headTilt deg, + = toward his right shoulder.  blink 0..1 (left out: by itself)
//   mood     honest | sly | sure | worried | guilty | happy (pants with the tongue even at mouth 0), or a blend [from, to, 0..1]; sets brows, lids, ears, moustache, head.  Left out = calm
//   brows    { l, r } over the mood: a number -1..1 (up) or { up, tilt } (tilt deg, + = inner end up = pleading, - = stern)
//   mouth    0..1 talking (jaw, tongue, dark cavity).  tail 0 still, 1 wag, 2 wild
//   leash    WORLD point of the hand: a red 1.4 m ribbon from the collar ring, sagging, lying on the floor (= position y) where it is long, its handle loop hanging from that point
//   inMouth  the bunched leash in his teeth (do not combine with `leash`)
//   glint    0..1 the evidence: 0 = the necklace is not drawn at all; from 0 to 1 the bib parts on HIS LEFT below the collar, 4 stones, a sparkle from 0.55 up.  A flash = 0 -> 1 -> 0 in 12-16 frames
// <Leash position rotationY scale /> lies on the floor, 0.95 x 0.4 m, handle loop at -x, hook at +x.     <Gem position scale rotation size=0.03 glow star seed /> one stone, table toward +z.
// DOG_PTS[pose].eyes | nose | mouth | collar | ring (leash) | jewel (glint) | top | paw : dog space, scale 1, look [0, 0].  Withers 0.45, sitting top 0.74, eyes 0.63 sitting and standing, 0.40 sneaking.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, untone, UNTONE_GLSL } from "../../engine";
import { StageCtx } from "../../engine/context";
import { makeHull, setHull, sblob, taper, ring, tubePath, geo, smoothNormals, INK } from "../toon";
import { autoBlink, about, bake, Baked, blobSurf, Bones, decal, eyeBones, eyeParts, HIDE, lidGeo, limb, loft, loftSurf, mul, Part, place, Print, Ring, Rx, Ry, Rz, S, skin, smooth, strand, Surf, T, V3, vec } from "../say/cat";

const D = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const SIDES = [["L", 1], ["R", -1]] as ["L" | "R", 1 | -1][];

// ================================================================ types
export type DogPose = "sit" | "stand" | "walk" | "sneak" | "point";
export type DogMood = "honest" | "sly" | "sure" | "worried" | "guilty" | "happy";
/** up -1..1 = lower / raise, tilt in deg, + = the inner end goes up (pleading), - = down (stern). A plain number = up */
export type Brow = number | { up: number; tilt: number };
export type ScruffProps = {
  position?: V3; rotationY?: number; scale?: number; t: number; pose?: DogPose;
  phase?: number; speed?: number; raise?: number; aim?: [number, number]; paw?: "L" | "R";
  look?: [number, number]; blink?: number; mouth?: number; mood?: DogMood | [DogMood, DogMood, number]; brows?: { l: Brow; r: Brow };
  tail?: number; headTilt?: number; leash?: V3; inMouth?: boolean; glint?: number; shadows?: boolean; seed?: number;
};
/** metres travelled per cycle of `phase` (move `position` by this much and the paws do not slide) */
export const STRIDE = { walk: 0.5, sneak: 0.3 };

// ================================================================ numbers (metres, +x = his left)
type Body = "sit" | "stand" | "sneak";
type Def = { torso: Ring[]; caps: [number, number]; head: [y: number, z: number, pitch: number]; collar: [y: number, z: number, tilt: number]; fA: V3; fE: V3; fW: V3; rA: V3; rK: V3; rW: V3; haunch: V3; haunchRot: number; tail: V3; curl: [number, number][]; jewel: number };
const FL = [0.15, 0.152], RL = [0.158, 0.15], PAW: V3 = [0.041, 0.027, 0.053], HAUNCH: V3 = [0.062, 0.102, 0.106], TSEG = 0.045, HEAD: V3 = [0.112, 0.1, 0.106], HN = 2.35;
const DEF: Record<Body, Def> = {
  sit: {
    torso: [[0.09, -0.115, 0.118, 0.1, 0.1], [0.165, -0.1, 0.132, 0.115, 0.115], [0.265, -0.055, 0.118, 0.1, 0.108], [0.365, -0.01, 0.097, 0.083, 0.093], [0.45, 0.018, 0.077, 0.068, 0.073], [0.525, 0.034, 0.066, 0.06, 0.062]], caps: [0.085, 0.03],
    head: [0.61, 0.066, 0], collar: [0.482, 0.027, 15], fA: [0.066, 0.335, 0.045], fE: [0.072, 0.19, 0.072], fW: [0.063, 0.043, 0.092], rA: [0.092, 0.14, -0.07], rK: [0.104, 0.13, 0.03], rW: [0.106, 0.045, 0.0], haunch: [0.099, 0.1, -0.04], haunchRot: 0, tail: [0.02, 0.06, -0.2], curl: [[165, 12], [150, 28], [138, 42], [130, 52], [124, 58], [120, 62]], jewel: 0.752,
  },
  stand: {
    torso: [[0.37, -0.25, 0.08, 0.07, 0.074], [0.362, -0.17, 0.108, 0.09, 0.1], [0.35, 0, 0.112, 0.096, 0.108], [0.362, 0.13, 0.11, 0.094, 0.112], [0.415, 0.205, 0.086, 0.08, 0.088], [0.475, 0.245, 0.07, 0.064, 0.068], [0.53, 0.268, 0.062, 0.058, 0.06]], caps: [0.052, 0.03],
    head: [0.61, 0.31, 0], collar: [0.488, 0.251, 30], fA: [0.07, 0.325, 0.15], fE: [0, 0, 0], fW: [0.07, 0.043, 0.155], rA: [0.07, 0.31, -0.18], rK: [0, 0, 0], rW: [0.07, 0.043, -0.2], haunch: [0.064, 0.315, -0.165], haunchRot: 0, tail: [0, 0.41, -0.28], curl: [[180, 30], [180, 48], [180, 62], [180, 76], [180, 88], [0, 84]], jewel: 0.7,
  },
  sneak: {
    torso: [[0.285, -0.25, 0.08, 0.07, 0.074], [0.285, -0.17, 0.108, 0.09, 0.1], [0.262, 0, 0.112, 0.094, 0.108], [0.245, 0.13, 0.11, 0.094, 0.108], [0.262, 0.215, 0.086, 0.08, 0.088], [0.29, 0.275, 0.07, 0.064, 0.068], [0.315, 0.32, 0.062, 0.058, 0.06]], caps: [0.052, 0.03],
    head: [0.365, 0.385, 0], collar: [0.296, 0.286, 58], fA: [0.074, 0.22, 0.145], fE: [0, 0, 0], fW: [0.074, 0.043, 0.165], rA: [0.07, 0.25, -0.175], rK: [0, 0, 0], rW: [0.074, 0.043, -0.185], haunch: [0.066, 0.245, -0.16], haunchRot: 0, tail: [0, 0.32, -0.28], curl: [[180, 6], [180, -4], [180, -12], [180, -14], [180, -8], [180, 4]], jewel: 0.7,
  },
};
const bodyOf = (p: DogPose): Body => (p === "point" ? "sit" : p === "walk" ? "stand" : p);

// ================================================================ fur
/** how far a lock swings sideways before its tip hooks back: -0.45..0.45 of its length */
const hook = (key: string) => { let h = 7; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973; return (rnd(h) - 0.5) * 0.9; };
/** one ragged lock from root to tip; bulge = how far its middle stands off the straight line along n */
const lock = (key: string, root: V3, tip: V3, n: V3, w: number, bulge = 0.012, th = 0.009, bend = hook(key), r0 = 0.7) => {
  const a = vec(root), b = vec(tip), m = vec(n).normalize(), sd = b.clone().sub(a).cross(m), q = (k: number, h: number) => arr(a.clone().lerp(b, k).addScaledVector(m, h * bulge).addScaledVector(sd, bend * k * (1 - k) * 1.3));
  return strand(`dog18:${key}`, [root, q(0.33, 0.9), q(0.68, 0.85), tip], arr(m), [w * r0, w, w * 0.62, 0.001], [th * (r0 + 0.1), th, th * 0.75, 0.001], 3, 8);
};
/** a lock that follows a loft: starts at (u, a deg) and runs toward u = 0, twist deg turns it toward larger a */
const comb = (key: string, s: Surf, u: number, aDeg: number, len: number, w: number, twist = 0, lift = 0.016, th = 0.009) => {
  const a = aDeg * D, e = 0.01, Lu = s.P(Math.min(1, u + e), a).distanceTo(s.P(Math.max(0, u - e), a)) / (Math.min(1, u + e) - Math.max(0, u - e)), R = s.P(u, a + 0.05).distanceTo(s.P(u, a - 0.05)) / 0.1;
  const du = (len * Math.cos(twist * D)) / Lu, da = (len * Math.sin(twist * D)) / R;
  const bend = (hook(key) * len) / R, at = (k: number, h: number): [V3, V3] => { const uu = u - du * k, aa = a + da * k + bend * k * (1 - k) * 1.3, c = Math.max(0.001, uu), n = s.N(c, aa), p = s.P(c, aa); if (uu < 0) { const t = s.P(0, aa).sub(s.P(0.03, aa)).normalize(); p.addScaledVector(t, -uu * Lu); } return [arr(p.addScaledVector(n, h)), arr(n)]; };
  const q = [at(0, -0.008), at(0.33, lift * 0.55), at(0.68, lift * 0.9), at(1, lift)];
  return strand(`dog18:${key}`, q.map((x) => x[0]), q.map((x) => x[1]), [w * 0.7, w, w * 0.62, 0.001], [th * 0.8, th, th * 0.75, 0.001], 3, 8);
};
/** the necklace lies off centre, on his left: the locks over it stand on their own bones f0.. and part */
const GEMS = [267, 288, 309, 330], PART = 298;
type Flap = { bone: string; root: THREE.Vector3; n: THREE.Vector3; side: number };
const FLAPS: Record<Body, Flap[]> = { sit: [], stand: [], sneak: [] };

/** iris / pupil on the unit eyeball: like the kit's, but with a straight rim, so the edge stays round in a close-up */
const disc = (R: number, ax: number, ay: number) => geo(`dog18:disc:${R},${ax},${ay}`, () => {
  const pos: number[] = [0, 0, R], idx: number[] = [], K = 40, M = 5;
  for (let i = 1; i <= M + 1; i++) for (let j = 0; j < K; j++) { const f = (j / K) * TAU, q = Math.min(1, i / M), x = ax * q * Math.cos(f) * D, y = ay * q * Math.sin(f) * D, h = i > M ? 0.9 : R; pos.push(Math.sin(x) * Math.cos(y) * h, Math.sin(y) * h, Math.cos(x) * Math.cos(y) * h); }
  for (let j = 0; j < K; j++) { const j1 = (j + 1) % K; idx.push(0, 1 + j, 1 + j1); for (let i = 0; i < M; i++) { const a = 1 + i * K + j, b = 1 + i * K + j1; idx.push(a, a + K, b, b, a + K, b + K); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere(); return g;
});

// ================================================================ parts
const headParts = (): Part[] => {
  const s = blobSurf(...HEAD, HN), P: Part[] = [{ bone: "head", role: "fur", g: sblob(...HEAD, HN, 0.05, 74, 30) }];
  const on = (az: number, el: number, h = 0): V3 => arr(s.P(az / 180, el * D).addScaledVector(s.N(az / 180, el * D), h)), nn = (az: number, el: number): V3 => arr(s.N(az / 180, el * D));
  // muzzle, nose
  P.push({ bone: "head", role: "fur", g: sblob(0.05, 0.037, 0.072, 2.5, 0.03, 75, 24), m: T(0, -0.027, 0.1), hull: 0.5 }, { bone: "head", role: "ink", g: sblob(0.0285, 0.0215, 0.0195, 2.3, 0.04, 76, 18), m: T(0, 0.0, 0.17), hull: 0 });
  // roof and back of the mouth
  P.push({ bone: "head", role: "mouth", g: sblob(0.036, 0.012, 0.052, 2.4, 0, 81, 16), m: T(0, -0.0575, 0.09), hull: 0 }, { bone: "gullet", role: "mouth", g: sblob(1, 1, 1, 2.2, 0, 82, 16), hull: 0 });
  // jaw with its tongue and beard (bone jaw = the hinge)
  P.push({ bone: "jaw", role: "beard", g: sblob(0.05, 0.017, 0.059, 2.4, 0.03, 78, 20), m: T(0, -0.012, 0.056), hull: 0.5 }, { bone: "jaw", role: "mouth", g: sblob(0.0435, 0.0085, 0.0515, 2.4, 0, 79, 18), m: T(0, 0.001, 0.056), hull: 0 });
  P.push({ bone: "tongue", role: "pink", g: sblob(0.028, 0.0075, 0.045, 2.2, 0.03, 80, 16), hull: 0.25 });
  ([[0, 0.1, 0, -0.088, 0.108, 0.021], [0.02, 0.094, 0.026, -0.08, 0.1, 0.019], [-0.02, 0.094, -0.03, -0.077, 0.1, 0.019], [0.041, 0.077, 0.056, -0.066, 0.078, 0.018], [-0.041, 0.077, -0.058, -0.064, 0.076, 0.018], [0.045, 0.045, 0.062, -0.052, 0.04, 0.017], [-0.045, 0.045, -0.061, -0.054, 0.042, 0.017]] as number[][]).forEach(([x, z, tx, ty, tz, w], i) =>
    P.push({ bone: "jaw", role: "beard", g: lock(`beard${i}`, [x, -0.01, z], [tx, ty, tz], [x * 14, 0.1, z * 8 - 0.2], w, 0.012, 0.011), hull: 0.5 }));
  // the crooked little tooth
  P.push({ bone: "fang", role: "white", g: lock("fang", [-0.036, -0.006, 0.1], [-0.039, 0.019, 0.104], [0, 0, 1], 0.0068, 0.0, 0.005), hull: 0.25 });
  for (const [n, k] of SIDES) {
    // moustache: a fan from beside the nose over the lip (bone mu = under the nose)
    ([[0.012, 0.004, 0.012, 0.046, -0.058, 0.012, 0.019], [0.026, 0.006, -0.008, 0.08, -0.057, -0.016, 0.02], [0.036, 0.006, -0.034, 0.092, -0.046, -0.05, 0.02], [0.042, 0.002, -0.06, 0.094, -0.034, -0.082, 0.019]] as number[][]).forEach(([x, y, z, tx, ty, tz, w], i) =>
      P.push({ bone: `mu${n}`, role: "light", g: lock(`mu${n}${i}`, [k * x, y, z], [k * tx, ty, tz], [k * (0.35 + 0.25 * i), 0.45, 0.8 - 0.25 * i], w, 0.014, 0.01), hull: 0.5 }));
    // cheeks
    ([[62, -14, 0.142, -0.07, 0.052, 0.024], [80, 2, 0.158, -0.042, 0.022, 0.025], [72, -36, 0.125, -0.118, 0.036, 0.025], [100, -22, 0.146, -0.095, -0.02, 0.027], [118, 6, 0.148, -0.03, -0.06, 0.026], [135, -25, 0.11, -0.115, -0.075, 0.028]] as number[][]).forEach(([az, el, tx, ty, tz, w], i) => {
      const j = (rnd(i * 3 + k) - 0.5) * 0.016; P.push({ bone: "head", role: "fur", g: lock(`chk${n}${i}`, on(k * az, el, -0.008), [k * (tx + j), ty + j, tz], nn(k * az, el), w, 0.016), hull: 0.5 });
    });
    P.push(...eyeParts(n, "fur", [44, 44], [33, 35]).filter((e) => e.bone !== `pup${n}`), { bone: `pup${n}`, role: "iris", g: disc(1.05, 39, 40), hull: 0 }, { bone: `pup${n}`, role: "ink", g: disc(1.1, 28, 30), hull: 0 }, { bone: `low${n}`, role: "fur", g: lidGeo(), hull: 0.5 }, { bone: `lash${n}`, role: "ink", g: tubePath("dog18:lash", Array.from({ length: 11 }, (_, i): V3 => { const q = (i / 10 - 0.5) * 112 * D; return [Math.sin(q) * 1.19, -0.02, Math.cos(q) * 1.19]; }), 0.055, 28), hull: 0 });
    // bushy brow: a bar of three locks and a ragged top (bone bro = its middle)
    ([[-0.034, -0.005, 0.034, -0.01, 0.015], [-0.03, 0.002, 0.044, 0.007, 0.014], [-0.024, 0.004, 0.026, 0.026, 0.0115], [-0.028, 0.002, -0.004, 0.028, 0.0105]] as number[][]).forEach(([x, y, tx, ty, w], i) =>
      P.push({ bone: `bro${n}`, role: "patch", g: lock(`bro${n}${i}`, [k * x, y, 0.004 - i * 0.002], [k * tx, ty, -0.004 - i * 0.003], [k * 0.15, 0.2, 1], w, 0.01, 0.0095, undefined, 0.25), hull: 0.5 }));
  }
  // his right ear stands, his left one is broken forward
  P.push({ bone: "earR", role: "patch", g: strand("dog18:earR", [[0.006, -0.03, 0], [0, 0.03, 0.002], [-0.008, 0.078, 0], [-0.014, 0.122, -0.006]], [0, 0, 1], [0.034, 0.042, 0.027, 0.002], [0.012, 0.012, 0.008, 0.002], 4, 12) }, { bone: "earR", role: "ear", g: strand("dog18:earRi", [[0.004, -0.012, 0.009], [0, 0.03, 0.012], [-0.007, 0.07, 0.007], [-0.011, 0.094, 0.002]], [0, 0, 1], [0.017, 0.025, 0.014, 0.002], [0.004, 0.004, 0.003, 0.001], 4, 10), hull: 0 });
  P.push({ bone: "earR", role: "patch", g: lock("earRt0", [-0.024, 0.01, 0.004], [-0.056, 0.036, 0.0], [0, 0, 1], 0.012, 0.004), hull: 0.5 }, { bone: "earR", role: "light", g: lock("earRt1", [0.022, -0.014, 0.012], [0.002, 0.034, 0.02], [0, 0, 1], 0.011, 0.006), hull: 0.5 });
  P.push({ bone: "earL", role: "patch", g: strand("dog18:earL", [[-0.006, -0.03, -0.004], [0, 0.026, -0.006], [0.004, 0.056, 0.003], [0.008, 0.052, 0.022], [0.014, 0.014, 0.031], [0.022, -0.04, 0.03]], [[0, 0, 1], [0, 0, 1], [0, -0.7, 0.7], [0, -0.9, -0.3], [0, -0.1, -1], [0, 0.1, -1]], [0.034, 0.041, 0.042, 0.043, 0.034, 0.003], [0.013, 0.014, 0.013, 0.013, 0.012, 0.002], 4, 12) });
  // topknot
  ([[-20, 62, -0.05, 0.128, 0.088], [15, 60, 0.03, 0.132, 0.094], [0, 80, -0.012, 0.146, 0.03], [70, 66, 0.056, 0.124, 0.02], [-120, 70, -0.042, 0.13, -0.05], [170, 58, 0.014, 0.112, -0.105], [165, 30, 0.05, 0.02, -0.14], [-160, 26, -0.045, 0.012, -0.142], [178, 6, 0.004, -0.03, -0.14], [140, 6, 0.08, -0.035, -0.115], [-140, 4, -0.082, -0.04, -0.112]] as number[][]).forEach(([az, el, x, y, z], i) => P.push({ bone: "head", role: "fur", g: lock(`top${i}`, on(az, el, -0.01), [x, y, z], nn(az, el), 0.021, 0.014), hull: 0.5 }));
  return P;
};
const legFur = (id: string, bone: string, L: number, r: number, k: number, front: boolean): Part[] => {
  const P: Part[] = [];
  // shaggy boots over the paw, feathers behind
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, x = Math.sin(a), z = Math.cos(a), j = rnd(i + k * 5 + (front ? 0 : 20)); P.push({ bone, role: "fur", g: lock(`${id}b${i}`, [x * r * 0.75, -L + 0.052, z * r * 0.75], [x * (r + 0.019), -L - 0.006 - 0.012 * j, z * (r + 0.02)], [x, 0.2, z], 0.018, 0.007, 0.008), hull: 0.5 }); }
  for (let i = 0; i < 2; i++) P.push({ bone, role: "fur", g: lock(`${id}f${i}`, [k * 0.006, -0.02 - i * 0.05, -r * 0.7], [k * (0.012 - i * 0.02), -0.075 - i * 0.05, -r - 0.03], [0, 0.3, -1], 0.018, 0.008), hull: 0.5 });
  return P;
};
const bodyParts = (body: Body): Part[] => {
  const q = DEF[body], s = loftSurf(q.torso), P: Part[] = headParts(), up = body === "sit", id = body;
  P.push({ bone: "torso", role: "fur", g: loft(`dog18:${id}`, q.torso, ...q.caps, { lump: 0.004, seed: 70 }) }, { bone: "torso", role: "patch", g: decal(`dog18:${id}:saddle`, s, up ? 0.4 : 0.34, 84, up ? 0.2 : 0.17, 56, 0.005), hull: 0 });
  const c = (key: string, role: string, u: number, a: number, len: number, w: number, tw: number, lift?: number, bone = "torso", hull = 0.5) => P.push({ bone, role, g: comb(`${id}:${key}`, s, u, a, len * 1.14, w * 0.88, tw, lift), hull });
  // ---- the bib: tiers of big pale locks; the top one hides the necklace
  const tiers: [number, number, number][] = up ? [[0.36, 3, 0.1], [0.5, 5, 0.115], [0.635, 6, 0.115], [0.715, 7, 0.1]] : [[0.53, 4, 0.085], [0.64, 6, 0.095], [0.665, 7, 0.085]];
  tiers.forEach(([u, n, len], i) => { for (let j = 0; j < n; j++) { const f = (j / (n - 1)) * 2 - 1, r = rnd(i * 17 + j * 3 + 2); c(`bib${i}${j}`, "light", u + 0.02 * (r - 0.5), 270 + f * (up ? [20, 26, 36, 60][i] : 22 + i * 21) + 5 * (r - 0.5), len * (0.86 + 0.3 * r), 0.03, f * 16 + 12 * (r - 0.5), 0.022 + 0.007 * i); } });
  FLAPS[body] = [];
  const top = q.jewel + (up ? 0.093 : 0.085);
  [208, 226, 243, 259, 274, 289, 303, 317, 333].forEach((a, i) => {
    const r = rnd(i * 5 + 40), bone = `f${i}`, u = top + 0.012 * (r - 0.5); FLAPS[body].push({ bone, root: s.P(u, a * D), n: s.N(u, a * D), side: a > 255 && a < 335 ? (a < PART ? -1 : 1) * (1 - Math.abs(a - PART) / 62) : 0 });
    c(`flap${i}`, "light", u, a, 0.105 * (0.9 + 0.25 * r), 0.0285, (a - 270) * 0.12 + 8 * (r - 0.5), 0.034, bone);
  });
  // ---- coat: flanks, back, rump
  for (const [n, k] of SIDES) {
    const side = k > 0 ? 0 : 180, F = (key: string, u: number, off: number, len: number, w: number, tw: number, role = "fur") => { const r = rnd(u * 91 + off + k * 7); c(`${key}${n}`, role, u + 0.015 * (r - 0.5), side + k * off, len * (0.85 + 0.3 * r), w, k * tw + 10 * (r - 0.5), 0.02); };
    if (up) { F("s0", 0.84, 12, 0.1, 0.03, 0); F("s1", 0.78, 48, 0.1, 0.03, 0); F("s2", 0.66, 24, 0.11, 0.031, 0); F("s3", 0.56, 54, 0.105, 0.032, 0); F("s4", 0.46, 20, 0.1, 0.03, -6); F("s5", 0.32, 46, 0.1, 0.032, 0); F("s6", 0.16, 50, 0.09, 0.032, 4); F("s7", 0.62, -8, 0.1, 0.028, 0); }
    else { F("s0", 0.8, 6, 0.1, 0.03, -12); F("s1", 0.76, 44, 0.1, 0.03, -10); F("s2", 0.6, 4, 0.1, 0.031, -46); F("s3", 0.55, -40, 0.09, 0.03, -52); F("s4", 0.42, -44, 0.09, 0.031, -56); F("s5", 0.44, 8, 0.1, 0.032, -48); F("s6", 0.3, -42, 0.085, 0.03, -54); F("s7", 0.3, 16, 0.1, 0.032, -40); F("s8", 0.16, 20, 0.09, 0.03, -34); F("s9", 0.62, 42, 0.1, 0.03, -30); }
  }
  (up ? [0.86, 0.7, 0.55, 0.4, 0.24] : [0.84, 0.7, 0.56, 0.42, 0.28, 0.14]).forEach((u, i) => { const r = rnd(i + 60), dark = u > 0.18 && u < 0.6; c(`bk${i}a`, dark ? "patch" : "fur", u, 80 - 10 * r, 0.1, 0.03, 8 - 16 * r, 0.026); c(`bk${i}b`, dark ? "patch" : "fur", u - 0.05, 104 + 12 * r, 0.095, 0.03, 14 * r, 0.026); });
  // ---- collar with its ring
  P.push({ bone: "collar", role: "collar", g: ring(0.0745, 0.07, 0.027, 0.012, 0, 73, 2.2), hull: 0.5 }, { bone: "collar", role: "metal", g: sblob(0.0085, 0.0085, 0.016, 2.8, 0, 96, 14), m: T(0, -0.006, 0.09), hull: 0.5 },
    { bone: "ring", role: "metal", g: tubePath("dog18:oring", Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 12) * TAU) * 0.0145, -0.0145 + Math.cos((i / 12) * TAU) * 0.0145, 0]), 0.0036, 28), hull: 0.5 });
  // ---- legs
  for (const [n, k] of SIDES) {
    const i = k > 0 ? 0 : 1, w = (a: number, b: number, L: number, sd: number) => taper(a, b, L, 0.03, sd, 0.9, 2.3);
    P.push({ bone: `fu${n}`, role: "fur", g: w(0.052, 0.038, FL[0], 80 + i) }, { bone: `fl${n}`, role: "fur", g: w(0.038, 0.033, FL[1], 82 + i) }, { bone: `fp${n}`, role: "light", g: sblob(...PAW, 2.4, 0.04, 88 + i, 20), hull: 0.5 });
    P.push({ bone: `ru${n}`, role: "fur", g: w(0.062, 0.042, RL[0], 84 + i) }, { bone: `rl${n}`, role: "fur", g: w(0.042, 0.032, RL[1], 86 + i) }, { bone: `rp${n}`, role: "light", g: sblob(...PAW, 2.4, 0.04, 90 + i, 20), hull: 0.5 }, { bone: `ha${n}`, role: "fur", g: sblob(...HAUNCH, 2.3, 0.05, 92 + i, 22) });
    for (const b of ["fp", "rp"]) for (const j of [-1, 1]) P.push({ bone: `${b}${n}`, role: "ink", g: tubePath(`dog18:toe${j}`, [[j * 0.0135, 0.012, 0.0495], [j * 0.0142, -0.001, 0.0545], [j * 0.0138, -0.013, 0.053]], 0.0019, 8), hull: 0, fine: true });
    P.push(...legFur(`f${n}`, `fl${n}`, FL[1], 0.033, k, true), ...(up ? [] : legFur(`r${n}`, `rl${n}`, RL[1], 0.032, k, false)));
    const hs = blobSurf(...HAUNCH, 2.3); ([[k * 80, 34, -0.05, -0.012], [k * 110, 4, -0.066, -0.045], [k * 58, 6, -0.07, 0.0], [k * 88, -26, -0.05, -0.02], [k * 140, 36, -0.06, -0.04]] as number[][]).forEach(([az, el, dy, dz], j) => { const p = hs.P(az / 180, el * D), nr = hs.N(az / 180, el * D), tp = p.clone().add(v3(k * 0.012, dy, dz)).addScaledVector(nr, 0.012); P.push({ bone: `ha${n}`, role: "fur", g: lock(`ha${n}${j}`, arr(p.clone().addScaledVector(nr, -0.008)), arr(tp), arr(nr), 0.029, 0.014), hull: 0.5 }); });
  }
  // ---- the bottle-brush tail
  const N = q.curl.length, tr = (x: number) => lerp(0.026, 0.015, x / N);
  for (let i = 0; i < N; i++) {
    P.push({ bone: `t${i}`, role: "fur", g: taper(tr(i), tr(i + 1), TSEG, 0.02, 60 + i, 1, 2) });
    for (let j = 0; j < 3; j++) { const a = (j / 3) * TAU + i * 1.1, r = rnd(i * 7 + j), x = Math.sin(a), z = Math.cos(a), o = 0.026 + 0.024 * Math.sin((Math.PI * (i + 0.6)) / N); P.push({ bone: `t${i}`, role: i >= N - 2 ? "light" : "fur", g: lock(`tl${i}${j}`, [x * tr(i) * 0.4, 0.004, z * tr(i) * 0.4], [x * (tr(i) + o * (0.7 + 0.6 * r)), -0.085 - 0.03 * r, z * (tr(i) + o * (0.7 + 0.6 * r))], [x, -0.3, z], 0.021, 0.02, 0.01), hull: 0.5 }); }
  }
  P.push({ bone: `t${N - 1}`, role: "light", g: lock("tip", [0, -0.02, 0], [0.004, -0.1, 0.004], [0, 0, 1], 0.02, 0.004, 0.012), hull: 0.5 });
  // ---- the leash bunched in his teeth (bone hold = between the teeth, hangs straight down)
  LOOPS.forEach((l, i) => P.push({ bone: "hold", role: i === 0 ? "leash" : "leash", g: ribbonGeo(`hold${i}`, l), hull: 0.5 }));
  P.push({ bone: "hold", role: "metal", g: hookGeo(), m: mul(T(0.083, -0.172, 0.014), Rz(4)), hull: 0.5 });
  return P;
};

// ================================================================ ribbon, hook, gem
/** a flat band along points; nrm = its flat side */
const ribbon = (pts: THREE.Vector3[], nrm: (t: THREE.Vector3, u: number) => THREE.Vector3, w = 0.0115, th = 0.0028, M = 40) => {
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), out: THREE.Vector3[][] = [];
  for (let i = 0; i <= M; i++) { const u = i / M, p = c.getPoint(u), t = c.getTangent(u), b = t.clone().cross(nrm(t, u)).normalize(), m = b.clone().cross(t).normalize(); out.push([[1, 1], [0, 1.25], [-1, 1], [-1, -1], [0, -1.25], [1, -1]].map(([x, y]) => p.clone().addScaledVector(b, x * w).addScaledVector(m, y * th))); }
  return skin(out, 0, 1, 0.1);
};
const X = v3(1, 0, 0), Yv = v3(0, 1, 0), Zv = v3(0, 0, 1);
const ribbonGeo = (key: string, pts: V3[]) => geo(`dog18:rib:${key}`, () => ribbon(pts.map(vec), () => X, 0.0115, 0.0028, 44));
/** the bunch in his mouth, seen from the front: the handle loop on his right, two folds and the hook on his left. Band across the teeth at y = 0 */
const LOOPS: V3[][] = [
  [[0.03, 0, 0.004], [-0.03, 0, 0.004], [-0.066, -0.014, 0.004], [-0.092, -0.07, 0.01], [-0.096, -0.13, 0.012], [-0.078, -0.158, 0.01], [-0.06, -0.13, 0.006], [-0.056, -0.07, 0.0], [-0.05, -0.02, -0.004], [-0.02, -0.004, -0.006]],
  [[-0.02, 0.004, 0.012], [0.03, 0.004, 0.012], [0.062, -0.01, 0.014], [0.08, -0.06, 0.018], [0.082, -0.118, 0.016], [0.083, -0.15, 0.014]],
  [[-0.02, -0.003, -0.012], [0.03, -0.003, -0.012], [0.06, -0.016, -0.012], [0.1, -0.08, -0.008], [0.106, -0.17, -0.004], [0.09, -0.206, -0.004], [0.072, -0.17, -0.006], [0.062, -0.08, -0.012], [0.052, -0.026, -0.018], [0.02, -0.006, -0.02]],
];
/** a snap hook hanging from y = +0.02 to y = -0.05 */
const hookGeo = () => geo("dog18:hook", () => { const pts = [[0, 0.022], [0, 0.004], [0.004, -0.004], [0.013, -0.016], [0.0125, -0.036], [0, -0.047], [-0.0125, -0.036], [-0.013, -0.016], [-0.004, -0.004], [0, 0.004]].map(([x, y]) => v3(x, y, 0)); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 48, 0.0043, 8, false); return smoothNormals(g); });
/** a brilliant: girdle radius 1, the table looks along +z */
const gemGeo = () => geo("dog18:gem", () => {
  const p: number[] = [], tri = (...q: V3[]) => q.forEach((v) => p.push(...v)), tb = (i: number): V3 => [Math.cos((i * TAU) / 8) * 0.6, Math.sin((i * TAU) / 8) * 0.6, 0.42], gd = (i: number): V3 => [Math.cos(((i + 0.5) * TAU) / 8), Math.sin(((i + 0.5) * TAU) / 8), 0];
  for (let i = 0; i < 8; i++) { tri([0, 0, 0.42], tb(i), tb(i + 1)); tri(tb(i), gd(i), tb(i + 1)); tri(tb(i), gd(i - 1), gd(i)); tri(gd(i), gd(i - 1), [0, 0, -0.75]); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); smoothNormals(g, false); g.computeBoundingSphere(); return g;
});
const GEM_V = /* glsl */ `varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// flat facets in four tones, picked by how each facet is turned to the lens: they flip as the stone or the camera moves
const GEM_F = /* glsl */ `varying vec3 vN; uniform float uSeed, uGlow; ${UNTONE_GLSL}
void main() { vec3 n = normalize(vN); float k = 0.5 + 0.5 * sin(dot(n, vec3(7.0, 9.0, 4.0)) + uSeed); float w = step(0.72, k);
  vec3 c = k < 0.2 ? vec3(0.09, 0.30, 0.52) : k < 0.45 ? vec3(0.27, 0.58, 0.80) : k < 0.72 ? vec3(0.62, 0.86, 0.95) : vec3(1.0);
  gl_FragColor = vec4(untoneNeutral(c) * (1.0 + w * uGlow), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const STAR_V = /* glsl */ `uniform float uSize, uRot; void main() { vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float c = cos(uRot), s = sin(uRot); m.xy += mat2(c, s, -s, c) * position.xy * uSize; m.z += uSize * 0.5; gl_Position = projectionMatrix * m; }`;
const STAR_F = /* glsl */ `void main() { gl_FragColor = vec4(vec3(4.5, 5.0, 5.4), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const starGeo = () => geo("dog18:star", () => { const p: number[] = [], P = (i: number) => { const a = (i * TAU) / 8, r = i % 2 ? 0.13 : i % 4 ? 0.62 : 1; return [Math.sin(a) * r, Math.cos(a) * r, 0]; }; for (let i = 0; i < 8; i++) p.push(0, 0, 0, ...P(i + 1), ...P(i)); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); return g; });
type Stone = { m: THREE.Matrix4; r: number; seed: number; star?: number; rot?: number };
const Stones: React.FC<{ list: Stone[]; glow?: number; k?: number }> = ({ list, glow = 1, k = 1 }) => {
  const st = useContext(StageCtx), { gl } = useThree(); void st;
  const M = useMemo(() => ({ hull: makeHull(), fill: list.map(() => new THREE.ShaderMaterial({ vertexShader: GEM_V, fragmentShader: GEM_F, uniforms: { uSeed: { value: 0 }, uGlow: { value: 1 } } })), star: list.map(() => new THREE.ShaderMaterial({ vertexShader: STAR_V, fragmentShader: STAR_F, uniforms: { uSize: { value: 0 }, uRot: { value: 0 } }, side: THREE.DoubleSide })) }), [list.length]);
  useEffect(() => () => { M.hull.dispose(); [...M.fill, ...M.star].forEach((m) => m.dispose()); }, [M]);
  const z = gl.getDrawingBufferSize(new THREE.Vector2()), H = z.y || 1920;
  setHull(M.hull, { res: [z.x || 1080, H], width: 0.0035 * k, pxMin: 1.2, pxMax: 7, pxScale: H / 1920, seed: 1.3, ink: untone("#23405c"), wob: 0.15 });
  return (<>{list.map((s, i) => { const f = M.fill[i], q = M.star[i]; f.uniforms.uSeed.value = s.seed; f.uniforms.uGlow.value = glow; q.uniforms.uSize.value = s.star ?? 0; q.uniforms.uRot.value = s.rot ?? 0; return (
    <group key={i} matrixAutoUpdate={false} matrix={s.m}>
      <group scale={s.r}><mesh geometry={gemGeo()} material={f} layers={NOINK} /><mesh geometry={gemGeo()} material={M.hull} layers={NOINK} renderOrder={2} /></group>
      {(s.star ?? 0) > 0.001 && <group position={[0, 0, s.r * 0.5]}><mesh geometry={starGeo()} material={q} layers={NOINK} renderOrder={3} /></group>}
    </group>); })}</>);
};

// ================================================================ acting
type Face = { bl: [number, number]; br: [number, number]; lid: number; low: number; tilt: number; earL: number; earR: number; pit: number; roll: number; gaze: number; muL: number; muR: number; jaw: number; tongue: number };
const F0: Face = { bl: [0.15, 4], br: [0.15, 4], lid: 46, low: 66, tilt: 6, earL: 0, earR: 0, pit: 0, roll: 0, gaze: 0, muL: 0, muR: 0, jaw: 0, tongue: 0 };
const MOODS: Record<DogMood, Face> = {
  honest: { ...F0, bl: [0.62, 17], br: [0.62, 17], lid: 64, low: 72, tilt: 8, earL: 4, earR: 4, pit: 2, roll: 7, muL: 3, muR: 3 },
  sly: { ...F0, bl: [0.95, 2], br: [-0.55, -14], lid: 14, low: 32, tilt: 0, earL: -4, earR: 8, pit: -2, roll: -6, muL: 16, muR: 2 },
  sure: { ...F0, bl: [-0.3, -13], br: [-0.3, -13], lid: 30, low: 50, tilt: 0, earL: 2, earR: 0, pit: 5, roll: 0, muL: 7, muR: 7 },
  worried: { ...F0, bl: [0.5, 32], br: [0.5, 32], lid: 66, low: 74, tilt: 12, earL: -26, earR: -34, pit: -3, roll: 0, muL: -10, muR: -10 },
  guilty: { ...F0, bl: [0.3, 28], br: [0.3, 28], lid: 34, low: 60, tilt: 16, earL: -34, earR: -48, pit: -15, roll: 7, gaze: 17, muL: -12, muR: -12 },
  happy: { ...F0, bl: [1, 9], br: [1, 9], lid: 58, low: 20, tilt: 4, earL: 6, earR: 6, pit: 1, roll: 4, muL: 11, muR: 11, jaw: 0.42, tongue: 1 },
};
const mixFace = (a: Face, b: Face, k: number): Face => Object.fromEntries(Object.entries(a).map(([n, v]) => { const w = b[n as keyof Face]; return [n, Array.isArray(v) ? v.map((x, i) => lerp(x, (w as number[])[i], k)) : lerp(v as number, w as number, k)]; })) as Face;
const faceOf = (m: ScruffProps["mood"]): Face => (!m ? F0 : Array.isArray(m) ? mixFace(MOODS[m[0]], MOODS[m[1]], smooth(m[2])) : MOODS[m]);
/** the middle joint of a two-bone leg; f = +1 bends forward, -1 back */
const knee = (a: THREE.Vector3, c: THREE.Vector3, L1: number, L2: number, f: number) => {
  const d = c.clone().sub(a), l = clamp(d.length(), 0.02, L1 + L2 - 1e-4); d.normalize(); const x = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)), b = v3(0, 0, f).addScaledVector(d, -d.z * f).normalize();
  return a.clone().addScaledVector(d, x).addScaledVector(b, h);
};
/** one paw of a gait: [z offset, lift 0..1, toe] */
const step = (p: number, duty: number, S0: number): [number, number, number] => { p -= Math.floor(p); if (p < duty) return [S0 * duty * (0.5 - p / duty), 0, 0]; const q = (p - duty) / (1 - duty); return [S0 * duty * (smooth(q) - 0.5), Math.sin(Math.PI * q) ** 0.9, Math.sin(Math.PI * Math.min(1, q * 1.25))]; };

export const dogBones = (p: ScruffProps): Bones => {
  const { t, pose = "sit", look = [0, 0], tail = 1, headTilt = 0, seed = 0, inMouth } = p, body = bodyOf(pose), q = DEF[body], up = body === "sit", B: Bones = {}, ph = seed * 1.7, F = faceOf(p.mood), g = clamp(p.glint ?? 0);
  const m0 = clamp(p.mouth ?? 0), m = Math.max(m0, F.jaw * (1 - 0.35 * m0), inMouth ? 0.2 : 0), blink = p.blink ?? autoBlink(t, seed + 2);
  const gait = pose === "walk" || pose === "sneak", sn = pose === "sneak", S0 = sn ? STRIDE.sneak : STRIDE.walk, cyc = gait ? p.phase ?? (t * (p.speed ?? (sn ? 0.22 : 0.65))) / S0 : 0, W = cyc * TAU;
  // ---- body: breath and, on the move, bob and sway
  const M = gait ? mul(T(0.006 * Math.sin(W), (sn ? 0.006 : 0.009) * Math.cos(W * 2), 0), about([0, 0.33, 0], Ry((sn ? 4 : 2.2) * Math.sin(W)), Rz((sn ? 3 : 2) * Math.sin(W + 0.6)), Rx((sn ? 1.5 : 1) * Math.sin(W * 2)))) : new THREE.Matrix4();
  const br = 1 + 0.012 * Math.sin(t * 2.4 + ph), mid = q.torso[2]; B.torso = mul(M, about([0, mid[0], mid[1]], up ? S(br, 1, br) : S(br, br, 1)));
  const bp = (a: V3, k: number) => v3(a[0] * k, a[1], a[2]).applyMatrix4(M);
  B.collar = mul(B.torso, T(0, q.collar[0], q.collar[1]), Rx(q.collar[2])); { const a = v3(0, -0.007, 0.105).applyMatrix4(B.collar); B.ring = T(a.x, a.y, a.z); }   // the ring hangs plumb
  // ---- the bib parts over the necklace
  const go = smooth(g / 0.8);
  FLAPS[body].forEach((f) => { const ax = f.n.clone(), tan = Yv.clone().cross(ax).normalize(); B[f.bone] = f.side && g > 0 ? mul(B.torso, T(...arr(f.root)), new THREE.Matrix4().makeRotationAxis(ax, f.side * 50 * D * go), new THREE.Matrix4().makeRotationAxis(tan, (f.side > 0 ? -13 : -3) * D * go), T(-f.root.x, -f.root.y, -f.root.z)) : B.torso; });
  // ---- head: 2/3 of the look, the pupils the rest
  const yaw = look[0] * 0.66 + 2.2 * Math.sin(t * 0.7 + ph), pit = look[1] * 0.6 + F.pit + 1.3 * Math.sin(t * 0.9 + 2 + ph) + 4 * m0 + (gait ? (sn ? 2 : 2.5) * Math.sin(W * 2 + 1) : 0), roll = headTilt + F.roll + 1.6 * Math.sin(t * 0.53 + ph);
  const hy = q.head[0] - 0.07, hz = q.head[1] - 0.03, head = mul(M, T(0, hy, hz), Ry(yaw), Rx(q.head[2] - pit), Rz(roll), T(0, 0.07, 0.03)); B.head = head;
  const bl = p.brows ? ([p.brows.l, p.brows.r] as Brow[]).map((b): [number, number] => (typeof b === "number" ? [b, F.bl[1]] : [b.up, b.tilt])) : [F.bl, F.br];
  for (const [n, k] of SIDES) {
    const e = mul(head, T(k * 0.0485, 0.0205, 0.0835), Ry(k * 13), Rx(-4)), r: V3 = [0.0365, 0.0395, 0.0235];
    eyeBones(B, n, e, r, [look[0] * 0.55 - k * 7, look[1] * 0.6 + 1 + F.gaze], blink, F.lid, 13, F.tilt * (1 - blink));
    B[`lash${n}`] = F.lid - (F.lid + 13) * blink < 20 ? B[`lid${n}`] : HIDE;   // a heavier lid line only on a sleepy or closed eye
    B[`low${n}`] = mul(e, S(r[0] * 0.98, r[1] * 0.98, r[2] * 0.98), Rz(180 + k * F.tilt * 0.4), Rx(-lerp(F.low, 10, blink)));
    const [u, tl] = bl[k > 0 ? 0 : 1], up1 = u - 0.32 * blink * (u > -0.2 ? 1 : 0.3);
    B[`bro${n}`] = mul(head, Rx(-clamp(up1, -1.2, 1.4) * 9.5), T(k * 0.0515, 0.069, 0.086 + 0.014 * clamp(-up1)), Ry(k * 17), Rx(-24), Rz(-k * tl));
    const tw = 7 * Math.max(0, Math.sin(t * 1.3 + ph + k * 2)) ** 12, er = (k > 0 ? F.earL : F.earR) + 3 * m0;
    B[`ear${n}`] = k > 0 ? mul(head, T(0.077, 0.074, -0.02), Ry(30), Rz(-20 + Math.min(0, er) * 0.9 - tw), Rx(-4 + er * 0.35)) : mul(head, T(-0.072, 0.076, -0.02), Ry(-26), Rz(15 - Math.min(0, er) * 1.35 + tw), Rx(-6 + Math.min(0, er) * 0.3 + Math.max(0, er)));
    B[`mu${n}`] = mul(head, T(0, -0.013, 0.156), Rz(k * ((k > 0 ? F.muL : F.muR) + 9 * m)));
  }
  // ---- mouth
  B.jaw = mul(head, T(0, -0.055 - 0.017 * m, 0.038), Rx(-2 + 40 * m), S(1 - 0.05 * m, 1, 1)); B.gullet = mul(head, T(0, -0.056 - 0.0085 * m, 0.036), Rx(-1 + 20 * m), T(0, 0, 0.034), S(0.033 + 0.008 * Math.min(1, m * 3), 0.006 + 0.027 * m, 0.046));
  B.fang = m > 0.07 ? B.jaw : HIDE; B.tongue = mul(B.jaw, T(0, 0.006 + 0.003 * m, 0.052 + 0.014 * F.tongue * m), Rx(-4 + 8 * F.tongue));
  B.hold = inMouth ? mul(head, T(0, -0.066 - 0.006 * m, 0.118), Rz(-roll), Rx(pit - q.head[2])) : HIDE;
  // ---- legs
  const rs = clamp(p.raise ?? (pose === "point" ? 1 : 0)), side = p.paw ?? "R", aim = p.aim ?? [0, 0];
  for (const [n, k] of SIDES) {
    const A = bp(q.fA, k), R = bp(q.rA, k); let w = v3(q.fW[0] * k, q.fW[1], q.fW[2]), c = v3(q.rW[0] * k, q.rW[1], q.rW[2]), fp = 0, rp = 0;
    if (gait) {
      const [z, y, a] = step(cyc + (k > 0 ? 0.25 : 0.75), sn ? 0.7 : 0.6, S0), [z2, y2, a2] = step(cyc + (k > 0 ? 0 : 0.5), sn ? 0.7 : 0.6, S0), L = sn ? 0.085 : 0.06;
      w.add(v3(0, y * L, z)); c.add(v3(0, y2 * L * 0.8, z2)); fp = a * 42; rp = a2 * 34;
    }
    let E: THREE.Vector3;
    if (up) {
      const raise = n === side ? smooth(rs) : 0; E = v3(q.fE[0] * k, q.fE[1], q.fE[2]);
      if (raise > 0) {
        const far = v3(k * 0.045, 0.022, 0.262).applyMatrix4(mul(Ry(aim[0]), Rx(-aim[1]))).add(A), arc = Math.sin(Math.PI * raise) * 0.03;
        w = w.clone().lerp(far, raise).add(v3(0, arc, arc)); E = E.lerp(knee(A, w, FL[0], FL[1], -1).add(v3(k * 0.01, -0.01, 0)), smooth(raise * 2.5)); fp = -14 * raise;
      }
      B[`fu${n}`] = limb(A, E, FL[0]); B[`fl${n}`] = limb(E, w, FL[1]);
      const rot = raise > 0 ? mul(Ry(aim[0] * raise), Rx(fp - aim[1] * raise)) : Ry(k * 6); B[`fp${n}`] = mul(T(w.x, w.y + lerp(-0.015, 0.002, raise), w.z), rot, T(0, 0, 0.022 + 0.012 * raise));
      const K = v3(q.rK[0] * k, q.rK[1], q.rK[2]); B[`ru${n}`] = limb(R, K, RL[0]); B[`rl${n}`] = limb(K, c, RL[1]); B[`rp${n}`] = mul(T(k * 0.118, PAW[1] + 0.001, 0.088), Ry(k * 13));
    } else {
      E = knee(A, w, FL[0], FL[1], -1); B[`fu${n}`] = limb(A, E, FL[0]); B[`fl${n}`] = limb(E, w, FL[1]); B[`fp${n}`] = mul(T(w.x, w.y - 0.0145, w.z), Rx(fp), T(0, 0, 0.021));
      const K = knee(R, c, RL[0], RL[1], 1); B[`ru${n}`] = limb(R, K, RL[0]); B[`rl${n}`] = limb(K, c, RL[1]); B[`rp${n}`] = mul(T(c.x, c.y - 0.0145, c.z), Rx(rp), T(0, 0, 0.021));
    }
    const hs = gait ? step(cyc + (k > 0 ? 0 : 0.5), sn ? 0.7 : 0.6, S0)[0] * 40 : 0; B[`ha${n}`] = mul(M, T(k * q.haunch[0], q.haunch[1], q.haunch[2]), Rx(q.haunchRot - hs));
  }
  // ---- tail: the swish travels to the tip
  let a = bp(q.tail, 1), acc = 0; const N = q.curl.length;
  for (let i = 0; i < N; i++) {
    acc += ((16 * tail) / N) * (0.5 + (1.6 * i) / N) * 2; const sw = acc * Math.sin(t * 9 + ph - i * 0.3), [yw, pt] = q.curl[i], cp = Math.cos(pt * D), dir = v3(Math.sin(yw * D) * cp, Math.sin(pt * D), Math.cos(yw * D) * cp).applyAxisAngle(up ? Yv : sn ? Yv : Zv, sw * D), b = a.clone().addScaledVector(dir, TSEG);
    B[`t${i}`] = limb(a, b, TSEG); a = b;
  }
  return B;
};
export const DOG_COLORS: Record<string, string> = { fur: "#aea493", light: "#ece5d6", beard: "#d8cfbf", patch: "#564e4b", ear: "#c98f80", ink: INK, white: "#fffaf0", iris: "#8a5526", pink: "#e58a84", mouth: "#5e1f22", collar: "#d3302a", metal: "#c9ccd0", leash: "#d8332b" };
const LINE = 0.0092;
const modelOf = (body: Body) => bake(`dog18:${body}`, () => bodyParts(body));
const RING: V3 = [0, -0.027, 0];

// ================================================================ points
const pt = (b: Bones, bone: string, p: V3): V3 => arr(vec(p).applyMatrix4(b[bone]));
const ptsOf = (pose: DogPose) => { const b = dogBones({ t: 0, pose, phase: 0, blink: 0, tail: 0 }); modelOf(bodyOf(pose)); const q = DEF[bodyOf(pose)], s = loftSurf(q.torso); return { eyes: pt(b, "head", [0, 0.019, 0.1]), nose: pt(b, "head", [0, 0, 0.19]), mouth: pt(b, "head", [0, -0.075, 0.15]), collar: pt(b, "collar", [0, 0, 0]), ring: pt(b, "ring", RING), jewel: arr(s.P(q.jewel, PART * D)), top: pt(b, "head", [0, 0.14, 0]), paw: pt(b, "fpR", [0, 0, 0.05]) }; };
/** points of each pose in dog space (scale 1, look [0, 0]) */
export const DOG_PTS: Record<DogPose, ReturnType<typeof ptsOf>> = { sit: ptsOf("sit"), stand: ptsOf("stand"), walk: ptsOf("walk"), sneak: ptsOf("sneak"), point: ptsOf("point") };

// ================================================================ the leash in the air
const LEN = 1.4;
const airLeash = (a: THREE.Vector3, b: THREE.Vector3, floor: number) => {
  const d = a.distanceTo(b), sag = d < LEN ? Math.sqrt((3 / 8) * d * (LEN - d)) : 0.01, pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); p.y = Math.max(p.y, Math.min(floor + 0.012, a.y, b.y)); pts.push(p); }
  const h = b.clone().sub(a).setY(0); const s = h.lengthSq() > 1e-6 ? h.normalize().cross(Yv) : X.clone();
  return ribbon(pts, (t) => t.clone().cross(s).normalize(), 0.0135, 0.0028, 48);
};
const Air: React.FC<{ a: THREE.Vector3; b: V3; floor: number; shadows: boolean }> = ({ a, b, floor, shadows }) => {
  const key = [a.x, a.y, a.z, ...b, floor].map((x) => x.toFixed(4)).join();
  const model = useMemo((): Baked[] => {
    const e = vec(b), l = v3(e.x - a.x, 0, e.z - a.z); if (l.lengthSq() < 1e-6) l.set(1, 0, 0); l.normalize(); const g0 = airLeash(a.clone().add(v3(0, -0.06, 0)), e, floor), P = (x: number, y: number) => e.clone().addScaledVector(l, x).add(v3(0, y, 0)), sd = l.clone().cross(Yv);
    const g1 = ribbon([P(-0.004, 0), P(0.03, -0.012), P(0.052, -0.06), P(0.046, -0.125), P(0.016, -0.15), P(-0.012, -0.125), P(-0.016, -0.06), P(-0.006, -0.008)], (t) => t.clone().cross(sd).normalize(), 0.0135, 0.0028, 36);
    return [g0, g1].map((g, i) => ({ key: `air${i}`, bone: "w", role: "leash", hull: 0.5, fine: false, g }));
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => model.forEach((m) => m.g.dispose()), [model]);
  const hook = useMemo(() => bake("dog18:hookm", () => [{ bone: "h", role: "metal", g: hookGeo(), hull: 0.5 }]), []);
  return (<><Print model={model} bones={{ w: new THREE.Matrix4() }} root={new THREE.Matrix4()} colors={DOG_COLORS} line={LINE} mid={arr(a)} shadows={shadows} /><Print model={hook} bones={{ h: new THREE.Matrix4() }} root={mul(T(a.x, a.y - 0.042, a.z), Rx(180))} colors={DOG_COLORS} line={LINE} mid={[0, 0, 0]} shadows={shadows} /></>);
};

// ================================================================ components
export const Scruff: React.FC<ScruffProps> = (p) => {
  const { position = [0, 0, 0], rotationY = 0, scale = 1, pose = "sit", shadows = true, glint = 0, t } = p, body = bodyOf(pose), model = modelOf(body), bones = dogBones(p), root = place(position, rotationY, scale), q = DEF[body], g = clamp(glint);
  const stones = useMemo(() => { const s = loftSurf(q.torso); return GEMS.map((a, i) => { const u = q.jewel - 0.014 * Math.sin((i / 3) * Math.PI), n = s.N(u, a * D), c = s.P(u, a * D).addScaledVector(n, 0.0185), y = Yv.clone().addScaledVector(n, -n.y).normalize(); return { m: new THREE.Matrix4().makeBasis(y.clone().cross(n), y, n).setPosition(c), r: [0.0132, 0.0155, 0.0155, 0.0132][i], seed: i * 1.9 }; }); }, [q]);
  const flash = smooth((g - 0.55) / 0.45);
  return (<>
    <Print model={model} bones={bones} root={root} colors={DOG_COLORS} line={LINE} mid={[0, q.head[0], q.head[1]]} shadows={shadows} />
    {g > 0.01 && <Stones glow={0.6 + 2.4 * flash} k={scale} list={stones.map((s, i) => ({ ...s, m: mul(root, bones.torso, s.m), star: (i === 1 ? 0.05 : i === 2 ? 0.026 : 0) * flash * (0.8 + 0.2 * Math.sin(t * 11 + i * 2)) * scale, rot: 0.25 * Math.sin(t * 2.2 + i) }))} />}
    {p.leash && <Air a={vec(RING).applyMatrix4(mul(root, bones.ring))} b={p.leash} floor={position[1]} shadows={shadows} />}
  </>);
};
/** a cut stone, `size` = its width in m at scale 1; the table looks along +z */
export const Gem: React.FC<{ position?: V3; scale?: number; size?: number; rotation?: V3; glow?: number; star?: number; seed?: number }> = ({ position = [0, 0, 0], scale = 1, size = 0.03, rotation = [0, 0, 0], glow = 1, star = 0, seed = 0 }) => (
  <Stones glow={glow} k={scale} list={[{ m: mul(T(...position), Ry(rotation[1]), Rx(rotation[0]), Rz(rotation[2])), r: (size * scale) / 2, seed, star: star * size * scale * 1.6 }]} />
);
const floorParts = (): Part[] => {
  const y = 0.0095, f = (x: number, z: number, h = 0) => v3(x, y + h, z), up = () => Yv, r = (key: string, pts: THREE.Vector3[], M: number) => geo(`dog18:floor:${key}`, () => ribbon(pts, up, 0.0155, 0.003, M));
  return [
    { bone: "w", role: "leash", hull: 0.5, g: r("s", [f(-0.27, 0.02), f(-0.17, 0.0), f(-0.07, 0.07), f(0.03, 0.15), f(0.14, 0.13), f(0.17, 0.03), f(0.1, -0.06), f(0.09, -0.16), f(0.18, -0.22), f(0.3, -0.18), f(0.37, -0.08), f(0.43, 0.02)], 90) },
    { bone: "w", role: "leash", hull: 0.5, g: r("h", [f(-0.255, 0.018, 0.0075), f(-0.31, 0.055, 0.003), f(-0.4, 0.085), f(-0.475, 0.05), f(-0.475, -0.015), f(-0.4, -0.045), f(-0.31, -0.018, 0.003), f(-0.25, 0.012, 0.0145)], 48) },
    { bone: "w", role: "collar", hull: 0.5, g: sblob(0.022, 0.0085, 0.017, 3.2, 0, 95, 16), m: mul(T(-0.255, 0.018, 0.016), Ry(10)) },
    { bone: "w", role: "metal", hull: 0.5, g: hookGeo(), m: mul(T(0.442, 0.0115, 0.04), Ry(32), Rx(-90)) },
  ];
};
/** the leash left on the floor: about 0.95 x 0.4 m, the handle loop at -x, the hook at +x */
export const Leash: React.FC<{ position?: V3; rotationY?: number; scale?: number; shadows?: boolean }> = ({ position, rotationY, scale, shadows = true }) => <Print model={bake("dog18:leash", floorParts)} bones={{ w: new THREE.Matrix4() }} root={place(position, rotationY, scale)} colors={{ ...DOG_COLORS, collar: "#a3211d" }} line={LINE} mid={[0, 0, 0]} shadows={shadows} />;

/** for checks outside the browser */
export const dogDebug = (p: ScruffProps) => ({ model: modelOf(bodyOf(p.pose ?? "sit")), bones: dogBones(p), colors: DOG_COLORS, line: LINE });
export const leashDebug = () => ({ model: bake("dog18:leash", floorParts), bones: { w: new THREE.Matrix4() }, colors: DOG_COLORS, line: LINE });
export { HIDE };
