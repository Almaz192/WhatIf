// READY (agent C) - What If 18 "Talk to Animals": the cat's food, in the print style of the animals. Everything takes matrix or position / rotationY / scale; origin = on the table under the middle; metres, degrees.
//   <CatBowl level={0..1} kind="dry" | "good" />  blue and white china, 0.14 m across, 0.046 high; dry = a heap of kibble, good = piped pate, a slice of salmon, a leaf, pearls. For the cat: position = CAT_PTS[pose].bowl
//   <KibbleBag tilt={deg} />  0.3 m tall, open at the top, a fish on the front (+z). tilt turns it about its middle in the plane of the front: about 115 pours to +x. bagMouth(matrix, tilt) = the point the kibble leaves
//   <Kibble from={V3} to={V3} t={s} t0 t1 />  the falling stream in world space (no matrix); pieces leave between t0 and t1 seconds
//   <FancyTin open={0..1} />  the little gold tin, 0.08 across, 0.028 high, a cat on the lid and on the label; the lid swings up on a hinge at the back (-z)
import React from "react";
import * as THREE from "three";
import { sblob, lathe, ring, rbox, tubePath, geo, smoothNormals, INK } from "../toon";
import { type V3, type Part, type Bones, type Surf, T, S, Rx, Ry, Rz, mul, about, place, smooth, decal, strand, bake, Print, HIDE } from "../say/cat";

const TAU = Math.PI * 2, c01 = (x: number) => Math.min(1, Math.max(0, x)), mix = (a: number, b: number, k: number) => a + (b - a) * k, D = 180 / Math.PI;
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export type Placed = { matrix?: THREE.Matrix4; position?: V3; rotationY?: number; scale?: number; shadows?: boolean };
const rootOf = (p: Placed) => p.matrix ?? place(p.position, p.rotationY, p.scale);

const COLORS: Record<string, string> = {
  china: "#f6f1e6", blue: "#2f5f9e", inside: "#e6ddcd", k0: "#8a5428", k1: "#a86c36", k2: "#6f4020", salmon: "#f07a50", fat: "#ffd9bd", pate: "#f3cfa6", pate2: "#e4b183", leaf: "#5f9a3c", vein: "#3f7430", roe: "#f2932a",
  bag: "#c9553a", bag2: "#f4e3c0", fish: "#f8efdc", inner: "#6b4a35", gold: "#dda83a", gold2: "#f3cf72", label: "#fbf1da", plum: "#3d3442", ink: INK,
};
/** one kibble: a little fat lentil */
const kib = (i: number) => sblob(0.0078, 0.0047, 0.0066, 2.5, 0.12, 210 + (i % 5), 10);

// ================================================================ the bowl
/** rim radius, foot radius, height of the bowl (m) */
export const BOWL = { r: 0.07, foot: 0.044, h: 0.046 };
const inner = (y: number) => mix(0.04, 0.064, Math.sqrt(c01((y - 0.008) / 0.036)));
const bowlSurf: Surf = (() => { const P = (u: number, a: number) => { const y = a * 0.1, k = c01(y / BOWL.h), r = mix(BOWL.foot + 0.002, BOWL.r, Math.pow(k, 0.7)); return new THREE.Vector3(Math.sin(u * Math.PI) * r, y, Math.cos(u * Math.PI) * r); }; return { P, N: (u, a) => { const e = 1e-3; const n = P(u + e, a).sub(P(u - e, a)).cross(P(u, a + 0.02).sub(P(u, a - 0.02))).normalize(); return n; } }; })();
const bowlParts = (): Part[] => {
  const out: [number, number][] = [], k = 10; out.push([0, 0.002], [BOWL.foot - 0.002, 0], [BOWL.foot, 0.002]);
  for (let i = 1; i <= k; i++) { const u = i / k; out.push([mix(BOWL.foot, BOWL.r, Math.pow(u, 0.7)), u * BOWL.h]); }
  out.push([BOWL.r - 0.002, BOWL.h + 0.0022], [BOWL.r - 0.005, BOWL.h]); for (let i = 7; i >= 0; i--) { const y = 0.008 + (i / 7) * 0.035; out.push([inner(y), y]); } out.push([0, 0.0075]);
  const P: Part[] = [{ bone: "b", role: "china", g: lathe("madame:bowl", out, 1, 1, 56, 0.004, 201) }];
  P.push({ bone: "b", role: "blue", g: ring(BOWL.r - 0.0015, BOWL.r - 0.0015, 0.0055, 0.0024, 0, 202), m: T(0, BOWL.h - 0.0025, 0), hull: 0 }, { bone: "b", role: "blue", g: ring(BOWL.foot + 0.0045, BOWL.foot + 0.0045, 0.0042, 0.0024, 0, 203), m: T(0, 0.0062, 0), hull: 0 });
  // brushed blue sprigs all round: a leaf pair and a dot
  const N = 9, y = (m: number) => (m / 0.1) * D; for (let i = 0; i < N; i++) { const u = (i / N) * 2; for (const s of [-1, 1]) P.push({ bone: "b", role: "blue", g: decal(`madame:bw${i}${s}`, bowlSurf, u + s * 0.037, y(0.025), 0.0165, y(0.0085), 0.0014, (x) => Math.sqrt(Math.max(0, 1 - x * x)) * (0.75 + 0.35 * x), "a"), hull: 0 }); P.push({ bone: "b", role: "blue", g: decal(`madame:bd${i}`, bowlSurf, u + 1 / N, y(0.026), 0.013, y(0.0032), 0.0014), hull: 0 }); }
  return P;
};
/** a heap of kibble with its top at y = 0.021 above the bone */
const dryParts = (): Part[] => {
  const P: Part[] = [{ bone: "food", role: "k2", g: sblob(0.06, 0.016, 0.06, 2, 0.05, 220, 30), hull: 0 }], N = 92;
  for (let i = 0; i < N; i++) { const q = Math.sqrt((i + 0.5) / N) * 0.057, f = i * 2.39996, y = 0.016 * Math.sqrt(Math.max(0, 1 - (q / 0.062) ** 2)) + 0.0016; P.push({ bone: "food", role: `k${i % 3}`, g: kib(i), m: mul(T(Math.cos(f) * q, y, Math.sin(f) * q), Ry(hash(i) * 360), Rx((hash(i + 40) - 0.5) * 70), Rz((hash(i + 80) - 0.5) * 60)), hull: 0.25 }); }
  return P;
};
/** the good stuff: a piped swirl of cream pate, a thick slice of salmon, a leaf, three pearls */
const goodParts = (): Part[] => {
  const P: Part[] = [{ bone: "food", role: "pate2", g: sblob(0.06, 0.014, 0.06, 2, 0.05, 230, 30), hull: 0.25 }];
  // swirl: a rope of pate winding up
  const c: V3[] = []; for (let i = 0; i <= 40; i++) { const u = i / 40, f = u * TAU * 2.6 + 0.6, r = 0.036 * (1 - u) ** 0.85 + 0.002; c.push([-0.014 + Math.cos(f) * r, 0.012 + u * 0.027, -0.012 + Math.sin(f) * r]); }
  P.push({ bone: "food", role: "pate", g: tubePath("madame:swirl", c, 0.0105, 120), hull: 0.5 }, { bone: "food", role: "pate", g: sblob(0.0105, 0.012, 0.0105, 2, 0.05, 231, 14), m: T(c[40][0], c[40][1] + 0.004, c[40][2]), hull: 0.5 });
  // salmon: a slab leaning on the swirl, pale stripes across its top
  const sm = mul(T(0.018, 0.026, 0.02), Ry(-32), Rz(-6), Rx(24)), slab = [0.031, 0.0105, 0.0185] as V3; P.push({ bone: "salmon", role: "salmon", g: rbox(slab[0] * 2, slab[1] * 2, slab[2] * 2, 0.0075, 0.04, 232), m: sm, hull: 0.5 });
  for (const x of [-0.019, -0.0065, 0.006, 0.0185]) P.push({ bone: "salmon", role: "fat", g: tubePath(`madame:fat${x}`, [[x - 0.004, slab[1] + 0.0002, -0.0135], [x + 0.0025, slab[1] + 0.0006, 0], [x - 0.004, slab[1] - 0.0004, 0.0135], [x - 0.0045, slab[1] - 0.0075, 0.0184]], 0.0017, 16), m: sm, hull: 0 });
  // leaf and pearls
  const lf = mul(T(-0.012, 0.047, 0.004), Ry(35), Rx(-28)); P.push({ bone: "leaf", role: "leaf", g: strand("madame:leaf", [[0, 0, 0.002], [0, 0.006, 0.016], [0, 0.006, 0.032], [0, -0.001, 0.045]], [0, 1, 0.1], [0.003, 0.0125, 0.0105, 0], [0.0014, 0.0018, 0.0016, 0]), m: lf, hull: 0.5 }, { bone: "leaf", role: "leaf", g: strand("madame:leaf2", [[0, 0, 0.002], [0.012, 0.007, 0.012], [0.024, 0.007, 0.02], [0.033, 0.001, 0.025]], [0, 1, 0.1], [0.003, 0.0095, 0.008, 0], [0.0014, 0.0018, 0.0016, 0]), m: lf, hull: 0.5 }, { bone: "leaf", role: "vein", g: tubePath("madame:vein", [[0, 0.0022, 0.003], [0, 0.0082, 0.016], [0, 0.0082, 0.031], [0, 0.0022, 0.041]], 0.0009, 12), m: lf, hull: 0 });
  for (const [i, p] of ([[-0.043, 0.0165, 0.013], [-0.036, 0.0165, 0.024], [-0.0455, 0.0145, 0.0245]] as V3[]).entries()) P.push({ bone: "food", role: "roe", g: sblob(0.0058, 0.0058, 0.0058, 2, 0, 240 + i, 14), m: T(...p), hull: 0.5 });
  return P;
};
/** height of the food's edge in the bowl (bowl space, m) */
const foodY = (level: number) => mix(0.004, 0.034, c01(level));
export type CatBowlProps = Placed & { level?: number; kind?: "dry" | "good" };
export const CatBowl: React.FC<CatBowlProps> = ({ level = 1, kind = "dry", shadows = true, ...p }) => {
  const l = c01(level), y = foodY(l), k = inner(y + 0.004) / 0.064 * 0.98, B: Bones = { b: new THREE.Matrix4(), food: l > 0.02 ? mul(T(0, y - (kind === "good" ? 0.004 : 0.002), 0), S(k, mix(0.45, 1, l), k)) : HIDE };
  const e = smooth((l - 0.25) / 0.6), sk = mix(0.62, 1, e); B.salmon = l > 0.2 ? mul(B.food, S(sk, sk, sk)) : HIDE; B.leaf = l > 0.55 ? B.food : HIDE;
  return <Print model={bake(`madame:bowl:${kind}`, () => [...bowlParts(), ...(kind === "dry" ? dryParts() : goodParts())])} bones={B} root={rootOf(p)} colors={COLORS} line={0.0034} mid={[0, 0.03, 0]} shadows={shadows} />;
};

// ================================================================ the bag of dry food
/** the bag: h tall, w half width, d half depth; it stands on y = 0, the fish looks to +z, the open mouth is at the top */
const BAG = { h: 0.3, w: 0.098, d: 0.044 };
const bagAt = (v: number) => { const k = c01(v); return { w: BAG.w * (0.93 + 0.09 * Math.sin(Math.PI * Math.min(1, k * 1.15)) - 0.06 * smooth((k - 0.75) / 0.25)), d: BAG.d * (0.72 + 0.4 * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.9)) - 0.12 * k) }; };
/** u = angle / 180 deg from +z toward +x, a (rad) * 0.1 = height */
const bagSurf: Surf = (() => {
  const P = (u: number, a: number) => { const y = a * 0.1, q = bagAt(y / BAG.h), s = Math.sin(u * Math.PI), c = Math.cos(u * Math.PI), n = 3, k = 1 / Math.pow(Math.abs(s) ** n + Math.abs(c) ** n, 1 / n); return new THREE.Vector3(s * k * q.w, y, c * k * q.d); };
  return { P, N: (u, a) => { const e = 1e-3; return P(u + e, a).sub(P(u - e, a)).cross(P(u, a + 0.02).sub(P(u, a - 0.02))).normalize(); } };
})();
const closed = (rows: THREE.Vector3[][]) => { const n = rows[0].length, pos: number[] = [], idx: number[] = []; rows.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z))); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return smoothNormals(g); };
const bagParts = (): Part[] => {
  const seg = 56, row = (y: number, sc = 1, wave = 0) => Array.from({ length: seg }, (_, j) => { const u = (j / seg) * 2, p = bagSurf.P(u, y * 10); return new THREE.Vector3(p.x * sc, y + wave * Math.sin(j * 1.37) * 0.0018, p.z * sc); }), rows: THREE.Vector3[][] = [row(0.002, 0.02), row(0.002, 0.6), row(0.0015, 0.93), row(0.006, 0.99)];
  for (let i = 1; i <= 16; i++) rows.push(row(0.006 + (i / 16) * (BAG.h - 0.006), 1, i === 16 ? 1 : 0)); for (const [y, s] of [[0.297, 0.955], [0.27, 0.93], [0.252, 0.9]]) rows.push(row(y, s)); rows.push(row(0.25, 0.02));
  const deg = (m: number) => m * 10 * D, dec = (id: string, u: number, y: number, du: number, dy: number, lift: number, sh?: (s: number) => number, al?: "u" | "a") => decal(`madame:bag:${id}`, bagSurf, u, deg(y), du, deg(dy), lift, sh, al), P: Part[] = [{ bone: "bag", role: "bag", g: geo("madame:bagbody", () => closed(rows)) }];
  // kibble just inside the mouth
  for (let i = 0; i < 46; i++) { const f = i * 2.39996, q = Math.sqrt((i + 0.5) / 46); P.push({ bone: "bag", role: `k${i % 3}`, g: kib(i), m: mul(T(Math.cos(f) * q * 0.078, 0.257 + 0.006 * hash(i), Math.sin(f) * q * 0.026), Ry(hash(i) * 360), Rx(hash(i + 9) * 60 - 30)), hull: 0.25 }); }
  // cream panel, the fish: body, tail, fin, eye, gill; three kibbles under it; a stripe on top
  const box = (n: number) => (x: number) => Math.pow(Math.max(0, 1 - Math.abs(x) ** n), 1 / n);
  P.push({ bone: "bag", role: "bag2", g: dec("panel", 0, 0.143, 0.27, 0.082, 0.0016, box(5)), hull: 0.25 }, { bone: "bag", role: "bag2", g: dec("s1", 0, 0.262, 0.3, 0.007, 0.0016, box(8)), hull: 0 });
  P.push({ bone: "bag", role: "blue", g: dec("fish", 0.035, 0.155, 0.15, 0.035, 0.0036, (x) => Math.pow(Math.max(0, 1 - x * x), 0.62) * (1 + 0.12 * x)), hull: 0.25 }, { bone: "bag", role: "blue", g: dec("tail", -0.15, 0.155, 0.055, 0.031, 0.0033, (x) => 0.12 + 0.88 * c01(0.5 - x * 0.5)), hull: 0.25 }, { bone: "bag", role: "bag2", g: dec("eye", 0.115, 0.163, 0.013, 0.0055, 0.0052), hull: 0 }, { bone: "bag", role: "ink", g: dec("pup", 0.118, 0.163, 0.0065, 0.0028, 0.0062), hull: 0 }, { bone: "bag", role: "bag2", g: dec("gill", 0.075, 0.155, 0.005, 0.018, 0.005, undefined, "a"), hull: 0 });
  for (const j of [0, 1, 2]) P.push({ bone: "bag", role: `k${j}`, g: dec(`kb${j}`, -0.075 + j * 0.075, 0.093, 0.024, 0.0085, 0.0036), hull: 0.25 });
  return P;
};
const bagTilt = (tilt: number) => about([0, BAG.h * 0.55, 0], Rz(-tilt));
/** the world point where the kibble leaves the bag: the lower lip of the mouth */
export const bagMouth = (matrix: THREE.Matrix4, tilt = 0): V3 => new THREE.Vector3(BAG.w * 0.8, BAG.h - 0.004, 0).applyMatrix4(mul(matrix, bagTilt(tilt))).toArray() as V3;
export type KibbleBagProps = Placed & { tilt?: number };
export const KibbleBag: React.FC<KibbleBagProps> = ({ tilt = 0, shadows = true, ...p }) => <Print model={bake("madame:bag", bagParts)} bones={{ bag: bagTilt(tilt) }} root={rootOf(p)} colors={COLORS} line={0.006} mid={[0, 0.15, 0]} shadows={shadows} />;

// ================================================================ falling kibble
const NK = 30;
export type KibbleProps = { from: V3; to: V3; t: number; t0?: number; t1?: number; spread?: number; shadows?: boolean };
/** a stream of kibble from the bag's mouth down to the bowl: pieces leave between t0 and t1 (seconds), each falls under gravity */
export const Kibble: React.FC<KibbleProps> = ({ from, to, t, t0 = 0, t1 = 1e6, spread = 0.03, shadows = true }) => {
  const h = Math.max(0.02, from[1] - to[1]), v0 = 0.25, fall = (-v0 + Math.sqrt(v0 * v0 + 2 * 9.8 * h)) / 9.8, B: Bones = {};
  for (let i = 0; i < NK; i++) {
    const age0 = t / fall + i / NK, lap = Math.floor(age0), a = (age0 - lap) * fall, born = t - a, s = i * 7 + lap * 131; if (born < t0 || born > t1) { B[`k${i}`] = HIDE; continue; }
    const u = a / fall, w = (0.25 + 0.75 * u) * spread; B[`k${i}`] = mul(T(mix(from[0], to[0], u) + (hash(s) - 0.5) * w * 2, from[1] - v0 * a - 4.9 * a * a, mix(from[2], to[2], u) + (hash(s + 3) - 0.5) * w * 2), Ry(hash(s + 5) * 360), Rx(hash(s + 1) * 360 + a * 900), Rz(hash(s + 2) * 360 + a * 500), S(1.15));
  }
  return <Print model={bake("madame:stream", () => Array.from({ length: NK }, (_, i): Part => ({ bone: `k${i}`, role: `k${i % 3}`, g: kib(i), hull: 0.5 })))} bones={B} root={new THREE.Matrix4()} colors={COLORS} line={0.0034} mid={to} shadows={shadows} />;
};

// ================================================================ the gold tin
/** the tin: radius, height */
export const TIN = { r: 0.04, h: 0.028 };
const tinSide: Surf = (() => { const P = (u: number, a: number) => new THREE.Vector3(Math.sin(u * Math.PI) * TIN.r, a * 0.1, Math.cos(u * Math.PI) * TIN.r); return { P, N: (u) => new THREE.Vector3(Math.sin(u * Math.PI), 0, Math.cos(u * Math.PI)) }; })();
/** a flat top: u = x / 0.1, a = -z / 0.1 (rad) */
const flat = (y: number): Surf => ({ P: (u, a) => new THREE.Vector3(u * 0.1, y, -a * 0.1), N: () => new THREE.Vector3(0, 1, 0) });
/** the sitting-cat silhouette as patches: at(x, y m from its foot) on any surface; k = size of 1 m in u */
const catMark = (id: string, bone: string, s: Surf, ku: number, y0: number, z: number, lift: number): Part[] => {
  const d = (n: string, x: number, y: number, dx: number, dy: number, sh?: (q: number) => number, al?: "u" | "a"): Part => ({ bone, role: "plum", g: decal(`madame:mark:${id}${n}`, s, x * z * ku, (y0 + y * z) * 10 * D, dx * z * ku, dy * z * 10 * D, lift, sh, al), hull: 0 });
  return [d("body", 0, 0.32, 0.27, 0.34, (x) => Math.pow(Math.max(0, 1 - Math.abs(x) ** 2.4), 0.5) * (0.78 - 0.24 * x), "a"), d("head", 0, 0.76, 0.21, 0.17), d("eL", -0.125, 0.94, 0.075, 0.13, (x) => 0.5 - 0.5 * x, "a"), d("eR", 0.125, 0.94, 0.075, 0.13, (x) => 0.5 - 0.5 * x, "a"), d("tail", 0.34, 0.12, 0.2, 0.055)];
};
const tinParts = (): Part[] => {
  const { r, h } = TIN, P: Part[] = [{ bone: "tin", role: "gold", g: lathe("madame:tin", [[0, 0.001], [r - 0.003, 0], [r, 0.002], [r, h - 0.001], [r + 0.0014, h], [r + 0.0012, h + 0.0014], [r - 0.002, h + 0.0014], [r - 0.003, h - 0.004], [0, h - 0.0042]], 1, 1, 56) }, { bone: "tin", role: "gold2", g: ring(r, r, 0.0026, 0.0014, 0, 250), m: T(0, 0.0035, 0), hull: 0 }];
  P.push({ bone: "tin", role: "label", g: decal("madame:tinlab", tinSide, 0, h * 5 * D, 0.42, 0.0085 * 10 * D, 0.0012, (x) => Math.pow(Math.max(0, 1 - Math.abs(x) ** 8), 1 / 8)), hull: 0 }, ...catMark("side", "tin", tinSide, 1 / (Math.PI * r), h * 0.5 - 0.0075, 0.0145, 0.0026));
  // pate inside: a smooth pink top with a swirl
  P.push({ bone: "tin", role: "pate2", g: sblob(r - 0.0035, 0.0035, r - 0.0035, 2.4, 0.05, 251, 30), m: T(0, h - 0.0035, 0), hull: 0 }, { bone: "tin", role: "pate", g: tubePath("madame:tinsw", Array.from({ length: 30 }, (_, i): V3 => { const u = i / 29, f = u * TAU * 2.2, q = 0.027 * (1 - u) + 0.002; return [Math.cos(f) * q, h - 0.0012 + u * 0.002, Math.sin(f) * q]; }), 0.0032, 80), hull: 0.25 });
  // lid: hinged at the back; its own space = the hinge
  const L = (y: number) => T(0, y, r - 0.002);
  P.push({ bone: "lid", role: "gold2", g: lathe("madame:tinlid", [[0, 0], [r - 0.0045, 0], [r - 0.0035, 0.001], [r - 0.004, 0.002], [r - 0.007, 0.0014], [0, 0.0014]], 1, 1, 48), m: L(0), hull: 0.5 }, { bone: "lid", role: "gold", g: ring(0.0265, 0.0265, 0.0012, 0.0011, 0, 252), m: L(0.0018), hull: 0 });
  P.push(...catMark("lid", "lid", flat(0.0014), 10, -0.0195, 0.036, 0.0009).map((p) => ({ ...p, m: L(0) })), { bone: "lid", role: "gold", g: geo("madame:pull", () => smoothNormals(new THREE.TorusGeometry(0.0062, 0.0014, 8, 24).rotateX(Math.PI / 2))), m: mul(L(0.004), T(0, 0, r - 0.0135)), hull: 0.25 });
  return P;
};
export type FancyTinProps = Placed & { open?: number };
export const FancyTin: React.FC<FancyTinProps> = ({ open = 0, shadows = true, ...p }) => <Print model={bake("madame:tin", tinParts)} bones={{ tin: new THREE.Matrix4(), lid: mul(T(0, TIN.h + 0.0016, -TIN.r + 0.002), Rx(-108 * smooth(open))) }} root={rootOf(p)} colors={COLORS} line={0.0028} mid={[0, 0.014, 0]} shadows={shadows} />;
