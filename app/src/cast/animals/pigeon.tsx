// READY (agent F) - What If 18 "Talk to Animals": THE RUDE CITY PIGEON and his bread. Print style of the animals of What If 16.
//   <Pigeon position={[x, floorY, z]} rotationY={0} t={sec} mood="demanding" mouth={m} full={0} wing={0} />     origin = on the ground between the feet, +z forward, +x = his left
//   look [yaw, pitch] deg (+ = his left, + = up): the head takes 0.7, the pupils the rest      blink 0..1 (left out: by itself)      mouth 0..1 the beak opens (dark inside, tongue)
//   bob  0..1 one forward thrust of the head (nod: feed 0 -> 1 -> 0 per beat)      peck 0..1 he bends down, at 1 the beak touches the ground at PIGEON.peck
//   full 0..1 he swells with bread: the belly grows round      wing 0..1 his left wing held out in front like an open palm ("more")      shrug 0..1 both wings out, head between the shoulders
//   mood "demanding" (lids pulled down to the beak) | "smug" (half-shut, head back) | "blank" (wide, small pupils)      shadows
// 0.34 m tall at scale 1. PIGEON.eyes / beak / palm / peck = his space, scale 1, look [0, 0], rest pose (palm: wing 1).
//   <BreadSlice matrix bite={0..3} />          origin = its middle, it stands in the x-y plane, 0.10 x 0.10 x 0.014; whole bites are gone from its upper corner
//   <Crumbs position={[x, y, z]} n={14} r={0.12} seed={1} amount={1} />     lying on a surface at y; amount 0..1 = how many are there
//   <CrumbFall from={[x, y, z]} floor={y} t={sec since the first one} n={8} seed={1} spread={0.1} />     bits that drop, hop once and stay
//   <BreadBag matrix empty={0..1} slices={3} />    plain paper bag, origin = the middle of its foot, 0.15 x 0.09 x 0.21, slices stick out; empty 1 = upside down (it still stands on y = 0), crumpled, no slices
import React, { useMemo } from "react";
import * as THREE from "three";
import { geo, INK, sblob, taper } from "../toon";
import { autoBlink, bake, Baked, Bones, eyeBones, eyeParts, HIDE, limb, loftSurf, mul, Part, place, Print, Ring, Rx, Ry, Rz, S, skin, smooth, Surf, T, V3 } from "../say/cat";
import { rng } from "../../world/util";
import { clamp01, live, mix, sheet, useLive } from "./fish";

const D = Math.PI / 180, TAU = Math.PI * 2, SIDES = [["L", 1], ["R", -1]] as ["L" | "R", 1 | -1][];
const v3 = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
const lerpA = (a: number[], u: number) => { const x = clamp01(u) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); return mix(a[i], a[i + 1], smooth(x - i)); };

// ================================================================ the body: one skin from the rump to the head, rebuilt from the pose
const HIP = [0.085, 0.0];
/** body rings at full 0 and what full 1 adds: y, z, half width, back, belly */
const BODY: Ring[] = [[0.137, -0.118, 0.026, 0.018, 0.02], [0.137, -0.08, 0.055, 0.042, 0.046], [0.141, -0.028, 0.077, 0.056, 0.068], [0.162, 0.018, 0.081, 0.058, 0.079], [0.197, 0.036, 0.066, 0.05, 0.064], [0.232, 0.038, 0.045, 0.037, 0.045]];
const FULL: Ring[] = [[0.02, -0.004, 0.006, 0.006, 0.006], [0.018, -0.008, 0.028, 0.014, 0.022], [0.018, -0.006, 0.05, 0.026, 0.044], [0.014, 0.006, 0.056, 0.024, 0.062], [0.01, 0.002, 0.034, 0.014, 0.034], [0.006, 0, 0.01, 0.006, 0.008]];
type Pose = { rings: Ring[]; body: THREE.Matrix4; head: THREE.Matrix4 };
type PoseIn = { t: number; look: [number, number]; bob: number; peck: number; full: number; shrug: number; mood: PigeonMood };
const poseOf = ({ t, look, bob, peck, full, shrug, mood }: PoseIn): Pose => {
  const pk = smooth(peck), br = 0.0016 * Math.sin(t * 2.6), pitch = pk * mix(44, 24, full) + shrug * -4 + (mood === "smug" ? -5 : 0) * (1 - pk), body = mul(T(0, HIP[0], HIP[1]), Rx(pitch), T(0, -HIP[0], -HIP[1]));
  const inv = body.clone().invert(), base = BODY.map((r, i): Ring => [r[0] + FULL[i][0] * full, r[1] + FULL[i][1] * full, r[2] + FULL[i][2] * full + br, r[3] + FULL[i][3] * full, r[4] + FULL[i][4] * full + br]);
  // where the head wants to be (his space): standing, thrust forward, on the ground
  const b = smooth(bob), y = mix(0.3 + 0.012 * full - 0.02 * shrug - 0.012 * b, 0.069, pk), z = mix(0.052 + 0.034 * b + (mood === "smug" ? -0.012 : 0), 0.178 + 0.016 * full, pk) + 0.034 * 4 * pk * (1 - pk);
  const hp = mix(-look[1] * 0.7 + (mood === "smug" ? -9 : mood === "demanding" ? 4 : 0) + 7 * b, 62, pk) + 1.2 * Math.sin(t * 1.3), yaw = look[0] * 0.7 * (1 - 0.7 * pk) + 1.5 * Math.sin(t * 0.8);
  const head = mul(T(0, y, z), Ry(yaw), Rx(hp), Rz(shrug * 9 + 1.5 * Math.sin(t * 0.6)));
  const q = v3(0, y, z).applyMatrix4(inv), an = mix(hp * 0.6, 112, pk) * D, dn = v3(0, -Math.cos(an), -Math.sin(an)).transformDirection(inv), A = base[5], P = (k: number) => {
    const p0 = [A[0], A[1]], p3 = [q.y + dn.y * 0.012, q.z + dn.z * 0.012], L = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) * 0.4, a = [A[0] - base[4][0], A[1] - base[4][1]], al = Math.hypot(a[0], a[1]) || 1, p1 = [p0[0] + (a[0] / al) * L, p0[1] + (a[1] / al) * L], p2 = [p3[0] + dn.y * L, p3[1] + dn.z * L], m = 1 - k;
    return [0, 1].map((i) => m * m * m * p0[i] + 3 * m * m * k * p1[i] + 3 * m * k * k * p2[i] + k * k * k * p3[i]);
  };
  const neck = ([[0.36, 0.036, 0.032, 0.036], [0.7, 0.0305, 0.028, 0.03], [1, 0.028, 0.026, 0.027]] as number[][]).map(([k, rx, a, c]): Ring => { const p = P(k); return [p[0], p[1], rx, a, c]; });
  return { rings: [...base, ...neck], body, head };
};
const SEG = 30, NR = 8;
const hull = (s: Surf, rings: number, c0: number, c1: number) => {
  const M = rings * 4, rg = (u: number) => Array.from({ length: SEG }, (_, j) => s.P(u, (j / SEG) * TAU)), out: THREE.Vector3[][] = [];
  const cap = (u: number, u2: number, d: number, th: number) => { const r = rg(u), mid = (x: number) => s.P(x, Math.PI / 2).add(s.P(x, -Math.PI / 2)).multiplyScalar(0.5), c = mid(u), dir = c.clone().sub(mid(u2)).normalize(); return r.map((p) => p.sub(c).multiplyScalar(Math.cos(th)).add(c).addScaledVector(dir, d * Math.sin(th))); };
  for (const k of [0.96, 0.75, 0.5, 0.25]) out.push(cap(0, 0.03, c0, (k * Math.PI) / 2)); for (let i = 0; i <= M; i++) out.push(rg(i / M)); for (const k of [0.25, 0.5, 0.75, 0.96]) out.push(cap(1, 0.97, c1, (k * Math.PI) / 2));
  return skin(out);
};
/** a printed band or patch on the skin: a from a0 to a1 (deg), u between lo(a) and hi(a) */
const print = (s: Surf, a0: number, a1: number, lo: (a: number) => number, hi: (a: number) => number, lift: number, N = 48, M = 7) => sheet((p, q) => {
  const a = mix(a0, a1, (p + 1) / 2), u = Math.min(0.999, mix(lo(a), hi(a), (q + 1) / 2)), e = Math.max(Math.abs(q), a1 - a0 > 359 ? 0 : Math.abs(p)); return s.P(u, a * D).addScaledVector(s.N(u, a * D), lift * (1 - 1.6 * e ** 8));
}, 0.0006, N, M);
/** several live meshes as one */
const join = (l: THREE.BufferGeometry[]) => {
  const g = new THREE.BufferGeometry(), idx: number[] = []; let o = 0;
  for (const x of l) { const ix = x.index!.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + o); o += x.attributes.position.count; }
  for (const k of ["position", "normal", "hullN"]) g.setAttribute(k, new THREE.Float32BufferAttribute(l.flatMap((x) => Array.from(x.attributes[k].array)), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere(); l.forEach((x) => x.dispose()); return g;
};
/** neck flecks: angle, ring, 0 green / 1 violet: three staggered rows */
const FLECKS: [number, number, 0 | 1][] = [0, 1, 2].flatMap((row) => Array.from({ length: 9 }, (_, i): [number, number, 0 | 1] => [i * 40 + (row % 2) * 20 + 10, 4.78 + row * 0.62, row === 2 ? 0 : row === 0 ? 1 : i % 2 ? 0 : 1]));
const zig = (a: number, n: number) => Math.abs((((a / 360) * n) % 1 + 1) % 1 - 0.5) * 2;

// ---------------------------------------------------------------- wings: one feathered paddle from the shoulder, folded -> palm / shrug
type Wing = { c: V3[]; n: V3[]; w: number[] };
const FOLD: Wing = { c: [[0.058, 0.2, 0.048], [0.081, 0.182, 0.0], [0.074, 0.158, -0.062], [0.05, 0.138, -0.122], [0.026, 0.126, -0.168]], n: [[0.92, 0.3, 0.3], [0.96, 0.28, 0.02], [0.93, 0.32, -0.2], [0.86, 0.46, -0.22], [0.8, 0.58, -0.16]], w: [0.024, 0.046, 0.047, 0.034, 0.014] };
const PALM: Wing = { c: [[0.056, 0.198, 0.044], [0.1, 0.168, 0.07], [0.122, 0.164, 0.108], [0.134, 0.18, 0.148], [0.138, 0.21, 0.178]], n: [[0.5, 0.85, 0.1], [0.0, 0.95, 0.2], [-0.3, 0.85, 0.35], [-0.42, 0.62, 0.45], [-0.45, 0.5, 0.55]], w: [0.022, 0.032, 0.036, 0.043, 0.045] };
const SHRG: Wing = { c: [[0.058, 0.202, 0.04], [0.1, 0.162, 0.052], [0.134, 0.16, 0.074], [0.163, 0.184, 0.092], [0.183, 0.218, 0.1]], n: [[0.2, 0.92, 0.35], [0.0, 0.8, 0.55], [-0.12, 0.72, 0.65], [-0.34, 0.55, 0.75], [-0.42, 0.4, 0.8]], w: [0.022, 0.032, 0.036, 0.043, 0.045] };
const wingParts = (k: 1 | -1, side: string, palm: number, shrug: number, full: number, t: number, bodyM: THREE.Matrix4): Baked[] => {
  const e = Math.max(palm, shrug), b = palm + shrug > 0 ? shrug / (palm + shrug) : 0, a = smooth(e), arc = 4 * a * (1 - a), fx = [0.026, 0.052, 0.044, 0.02, 0.006];
  const pt = (i: number) => { const o = v3(...PALM.c[i]).lerp(v3(...SHRG.c[i]), b), f = v3(...FOLD.c[i]); f.x += fx[i] * full; f.y += 0.012 * full; o.x += 0.03 * full * (1 - b * 0.4); o.y += 0.01 * full; o.z += 0.012 * full * (1 - b); if (palm > 0.5) o.y += 0.004 * (i / 4) * Math.sin(t * 6); f.lerp(o, a); f.x += arc * 0.055 * (i / 4); f.y += arc * 0.014 * (i / 4); return f.applyMatrix4(bodyM); };
  const nr = (i: number) => v3(...FOLD.n[i]).lerp(v3(...PALM.n[i]).lerp(v3(...SHRG.n[i]), b), a).normalize().transformDirection(bodyM);
  const C = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map(pt)), NN = [0, 1, 2, 3, 4].map(nr), W = FOLD.w.map((w, i) => mix(w, mix(PALM.w[i], SHRG.w[i], b), a));
  const F = (u: number, v: number, lift = 0) => {
    const p = C.getPoint(u), tg = C.getTangent(u), x = u * 4, i = Math.min(3, Math.floor(x)), n = NN[i].clone().lerp(NN[i + 1], x - i), s = tg.clone().cross(n).normalize(), m = s.clone().cross(tg).normalize(), w = lerpA(W, u) * Math.sqrt(Math.min(1, u * 9 + 0.12));
    p.addScaledVector(s, v * w).addScaledVector(m, lift - v * v * w * 0.16); p.x *= k; return p;
  };
  const id = `w${side}`, uH = mix(1, 0.64, a), out: Baked[] = [live(id, "wing", sheet((p, q) => F(uH * (p + 1) / 2, q * (p > 0.93 ? 1 - (1 - a) * (p - 0.93) * 6 : 1)), 0.0042, 22, 8))];
  // two dark bars, the city pigeon's mark
  [[0.52, 0.026], [0.66, 0.024]].forEach(([u, d], i) => out.push({ ...live(id, "bar", sheet((p, q) => { const vv = q * 0.93; return F(Math.min(uH, (u + d * p + 0.03 * Math.abs(q)) * mix(1, 0.8, a)), vv); }, 0.0056, 5, 12), 0), key: `${id}bar${i}` }));
  // four flight feathers: closed fan when folded, fingers of a palm when the wing is out
  for (let i = 0; i < 4; i++) {
    const c = (i - 1.5) / 1.5, L = mix(1, [0.86, 1, 0.97, 0.8][i], a);
    out.push({ ...live(id, i % 2 ? "tip2" : "tip", sheet((p, q) => {
      const s = (p + 1) / 2, u = mix(mix(0.62, 0.52, a), 1, s * L), fan = mix(0.42 * c, c * (0.62 + 0.62 * s), a), hw = mix(0.4, 0.27, a) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (s - 0.6) / 0.4) ** 2)) * (1 - 0.12 * s), pf = F(u, fan + q * hw, mix(0.0012 * (i - 1.5), 0.0006 * (i % 2), a)); return pf;
    }, mix(0.003, 0.0044, a), 14, 6), 0.5), key: `${id}f${i}` });
  }
  return out;
};

// ---------------------------------------------------------------- fixed parts: head, beak, legs, tail
const HD: V3 = [0.0335, 0.0325, 0.0365], EYE = { x: 0.0205, y: 0.0085, z: 0.0195, yaw: 36, r: [0.0148, 0.0158, 0.0115] as V3 };
const beak = (key: string, L: number, w: number, h: number, up: 1 | -1, hook: number) => geo(`an18:beak:${key}`, () => sheet((p, q) => { const s = (p + 1) / 2, a = q * Math.PI * 0.5, k = Math.sqrt(Math.max(0.012, 1 - s ** 2.2)); return v3(Math.sin(a) * w * k, up * (Math.cos(a) * h * k) - hook * s * s * s, s * L); }, 0.0014, 16, 14));
const fixedParts = (): Part[] => {
  const P: Part[] = [{ bone: "head", role: "slate", g: sblob(...HD, 2.2, 0.02, 31, 32) }];
  // the beak: base inside the head, white cere on top
  P.push({ bone: "beakU", role: "beak", g: beak("u", 0.037, 0.0125, 0.0105, 1, 0.006), hull: 0.5 }, { bone: "beakU", role: "roof", g: sblob(0.0105, 0.0016, 0.0135, 2.4, 0, 7, 14), m: T(0, 0.0012, 0.0125), hull: 0 }, { bone: "beakU", role: "cere", g: sblob(0.0095, 0.0062, 0.0078, 2.2, 0.06, 32, 16), m: T(0, 0.0098, 0.0085), hull: 0.5 });
  P.push({ bone: "beakD", role: "beak", g: beak("d", 0.031, 0.0112, 0.0085, -1, 0), hull: 0.5 }, { bone: "beakD", role: "roof", g: sblob(0.0092, 0.0014, 0.0115, 2.4, 0, 8, 14), m: T(0, -0.0008, 0.0115), hull: 0 }, { bone: "beakD", role: "pink", g: sblob(0.0056, 0.0026, 0.0112, 2.2, 0, 9, 12), m: mul(T(0, 0.0016, 0.0125), Rx(-5)), hull: 0 });
  P.push({ bone: "gape", role: "mouth", g: sblob(1, 1, 1, 2.2, 0, 10, 16), hull: 0 });
  for (const [n, k] of SIDES) {
    P.push(...eyeParts(n, "lid", [56, 56], [27, 27]));
    P.push({ bone: `leg${n}`, role: "pink", g: taper(0.0088, 0.0068, 0.055, 0.03, 40 + k, 1, 2), hull: 0.5 }, { bone: `thigh${n}`, role: "fur", g: sblob(0.024, 0.026, 0.026, 2.2, 0.05, 42 + k, 18), hull: 0.5 });
    for (const [a, L] of [[-32, 0.034], [0, 0.04], [32, 0.034], [180, 0.02]]) P.push({ bone: `foot${n}`, role: "pink", g: taper(0.0068, 0.0046, L, 0.03, 44, 1, 2), m: mul(T(0, 0.0068, 0), Ry(a), Rx(-88)), hull: 0.5 });
  }
  P.push({ bone: "tail", role: "wing", g: geo("an18:ptail", () => sheet((p, q) => { const s = (p + 1) / 2; return v3(q * (0.022 + 0.03 * s), -0.034 * s - 0.006 * q * q * s, -0.092 * s * (1 - 0.06 * q * q)); }, 0.0036, 12, 10)), hull: 1 }, { bone: "tail", role: "bar", g: geo("an18:ptailb", () => sheet((p, q) => { const s = 0.8 + 0.09 * p; return v3(q * (0.022 + 0.03 * s) * 0.99, -0.034 * s - 0.006 * q * q * s, -0.092 * s * (1 - 0.06 * q * q)); }, 0.0048, 4, 10)), hull: 0 });
  return P;
};
export type PigeonMood = "demanding" | "smug" | "blank";
const MOODS: Record<PigeonMood, { open: [number, number]; tilt: number; pupil: number; gaze: [number, number] }> = {
  demanding: { open: [27, 27], tilt: -19, pupil: 1, gaze: [0, 0] }, smug: { open: [4, 15], tilt: 3, pupil: 1.05, gaze: [0, -7] }, blank: { open: [62, 62], tilt: 6, pupil: 0.62, gaze: [0, 2] },
};
const COL = { fur: "#93a3bb", belly: "#aebbcd", slate: "#5b6883", green: "#3f9c7c", violet: "#8c5aa6", wing: "#b4bfce", bar: "#46506a", tip: "#8693ad", tip2: "#98a5bb", lid: "#7f8cab", beak: "#4b4552", cere: "#f3ecdf", roof: "#8e3336", mouth: "#5a181d", pink: "#ec8a86", white: "#fff6e6", iris: "#f58a1f", ink: INK };

export type PigeonProps = { position?: V3; rotationY?: number; scale?: number; t: number; look?: [number, number]; bob?: number; peck?: number; mouth?: number; full?: number; wing?: number; shrug?: number; mood?: PigeonMood; blink?: number; shadows?: boolean };
export const Pigeon: React.FC<PigeonProps> = ({ position, rotationY, scale, t, look = [0, 0], bob = 0, peck = 0, mouth = 0, full = 0, wing = 0, shrug = 0, mood = "demanding", blink, shadows = true }) => {
  const root = place(position, rotationY, scale), I = useMemo(() => new THREE.Matrix4(), []), fu = clamp01(full), pose = poseOf({ t, look, bob: clamp01(bob), peck: clamp01(peck), full: fu, shrug: clamp01(shrug), mood });
  const parts = useLive([t, look, bob, peck, full, wing, shrug, mood].join("|"), () => {
    const s = loftSurf(pose.rings, 2.15), n = (x: number) => x / NR;
    const L = [
      live("body", "fur", hull(s, NR, 0.02, 0.012)),
      { ...live("body", "belly", print(s, 212, 328, (a) => n(1.15) - 0.05 * Math.cos((a - 270) * D * 1.4), (a) => n(3.7) + 0.05 * Math.cos((a - 270) * D * 1.4), 0.0024 + 0.0022 * fu, 34, 18), 0), key: "belly" },
      // the neck: dark, with flat green and violet feather flecks
      live("body", "slate", print(s, 0, 360, (a) => n(4.5) - 0.05 * zig(a, 10), () => 0.999, 0.0024), 0),
      ...(["green", "violet"] as const).map((c, k) => live("body", c, join(FLECKS.filter((q) => q[2] === k).map(([a, x]) => sheet((p, q) => { const u = n(x) + 0.043 * p, aa = (a + q * 15.5 * Math.sqrt(Math.max(0.02, 1 - Math.abs(p) ** 2.4)) * (1 - 0.25 * p)) * D; return s.P(u, aa).addScaledVector(s.N(u, aa), 0.0044 - 0.003 * Math.max(Math.abs(p), Math.abs(q)) ** 8); }, 0.0006, 7, 5))), 0)),
    ];
    return [...L, ...wingParts(1, "L", clamp01(wing), clamp01(shrug), fu, t, pose.body), ...wingParts(-1, "R", 0, clamp01(shrug), fu, t, pose.body)];
  });
  const q = MOODS[mood], m = clamp01(mouth), B: Bones = { body: pose.body, wL: I, wR: I, head: pose.head }, bl = blink ?? autoBlink(t, 11, 3.1);
  B.beakU = mul(pose.head, T(0, -0.0045, 0.0285), Rx(9 - 19 * m)); B.beakD = mul(pose.head, T(0, -0.0062, 0.0275), Rx(9 + 40 * m));
  B.gape = m > 0.04 ? mul(pose.head, T(0, -0.0062 - 0.0035 * m, 0.0305), Rx(9 + 10 * m), S(0.0098, 0.0015 + 0.0092 * m, 0.0085)) : HIDE;
  const leanF = 0.012 * fu;
  for (const [n, k] of SIDES) {
    const e = mul(pose.head, T(k * EYE.x, EYE.y, EYE.z), Ry(k * EYE.yaw), Rx(-3)); eyeBones(B, n, e, EYE.r, [look[0] * 0.45 + q.gaze[0] - k * EYE.yaw * 0.68 + (mood === "blank" ? k * 8 : 0), look[1] * 0.45 + q.gaze[1]], bl, q.open[k > 0 ? 0 : 1], 60, q.tilt);
    B[`pup${n}`] = B[`pup${n}`].clone().multiply(S(q.pupil < 1 ? 0.86 : 1, q.pupil < 1 ? 0.86 : 1, 1));
    const fx = k * (0.032 + leanF), hip = v3(k * (0.034 + leanF), 0.066, -0.002), an = v3(fx, 0.0105, 0.004);
    B[`leg${n}`] = limb(hip, an, 0.055); B[`foot${n}`] = mul(T(fx, 0, 0.004), Ry(k * (12 + 12 * fu))); B[`thigh${n}`] = mul(pose.body, T(k * (0.036 + 0.014 * fu), 0.09 - 0.008 * fu, 0));
  }
  B.tail = mul(pose.body, T(0, 0.146 + 0.02 * fu, -0.112 - 0.012 * fu), Rx(-6 + 5 * bob + 3 * Math.sin(t * 1.9)));
  return <Print model={[...bake("an18:pigeon", fixedParts), ...parts]} bones={B} root={root} colors={COL} line={0.0066} mid={[0, 0.2, 0]} shadows={shadows} />;
};
/** his space, scale 1, look [0, 0], rest pose; palm = the middle of the open wing at wing 1; peck = where the beak meets the ground at peck 1 */
export const PIGEON: { eyes: V3; beak: V3; palm: V3; peck: V3; h: number } = { eyes: [0, 0.309, 0.079], beak: [0, 0.288, 0.108], palm: [0.136, 0.195, 0.163], peck: [0, 0.005, 0.194], h: 0.335 };

// ================================================================ bread
const BITES: [number, number, number][] = [[0.043, 0.045, 0.028], [0.014, 0.037, 0.027], [0.046, 0.008, 0.029]];
/** the outline of a slice as a distance from its middle; f = angle; b = bites taken */
const sliceR = (f: number) => { const x = Math.cos(f), y = Math.sin(f), n = 5, k = 1 / Math.pow(Math.abs(x / 0.044) ** n + Math.abs(y / 0.049) ** n, 1 / n), top = 0.0075 * Math.exp(-(((Math.abs(f - Math.PI / 2) - 0.78) / 0.3) ** 2)); return k + top - 0.003 * Math.exp(-(((f - Math.PI / 2) / 0.2) ** 2)); };
const biteR = (f: number, b: number) => { let r = 9; for (let i = 0; i < b; i++) { const [x, y, q] = BITES[i], p = x * Math.cos(f) + y * Math.sin(f), h = q * q - (x * x + y * y - p * p); if (h > 0 && p > 0) r = Math.min(r, p - Math.sqrt(h) + 0.0012 * Math.sin(f * 38)); } return Math.max(0.006, r); };
const sliceParts = (b: number): Part[] => {
  const N = 90, H = 0.0062, F0 = -Math.PI / 2, rg = (z: number, k: number) => Array.from({ length: N }, (_, j) => { const f = F0 + (j / N) * TAU, r = Math.min(sliceR(f) * 0.94, biteR(f, b)) * k; return v3(Math.cos(f) * r, Math.sin(f) * r, z); });
  const P: Part[] = [{ bone: "a", role: "crumb", g: geo(`an18:slice${b}`, () => skin([rg(-H, 0.35), rg(-H, 0.99), rg(-H * 0.6, 1), rg(H * 0.6, 1), rg(H, 0.99), rg(H, 0.35)])), hull: b ? 0.25 : 0 }];
  // the crust: a rim wherever it is not bitten off (one run of angles; starts at the foot of the slice)
  const ok = (f: number) => biteR(f, b) > sliceR(f) * 0.97; let a0 = 0, a1 = 1;
  if (b) { const K = 720; let first = -1, last = -1; for (let i = 0; i < K; i++) if (!ok(F0 + (i / K) * TAU)) { if (first < 0) first = i; last = i; } a0 = (last + 1) / K; a1 = 1 + first / K; }
  P.push({ bone: "a", role: "crust", g: geo(`an18:crust${b}`, () => sheet((p, q) => { const f = F0 + mix(a0, a1, (p + 1) / 2) * TAU, r = sliceR(f) * 0.955; return v3(Math.cos(f) * r, Math.sin(f) * r, q * 0.0074); }, 0.0046, 80, 4)), hull: 0.25 });
  return P;
};
const BREAD = { crumb: "#f7dfab", crust: "#b8682c", paper: "#c99a62", dark: "#7a5230", stripe: "#e9c892" };
export const BreadSlice: React.FC<{ matrix?: THREE.Matrix4; bite?: number; shadows?: boolean }> = ({ matrix, bite = 0, shadows = true }) => {
  const I = useMemo(() => new THREE.Matrix4(), []), b = Math.max(0, Math.min(3, Math.round(bite)));
  return <Print model={bake(`an18:slice:${b}`, () => sliceParts(b))} bones={{ a: I }} root={matrix ?? I} colors={BREAD} line={0.0036} mid={[0, 0, 0]} shadows={shadows} />;
};
const bit = (i: number) => sblob(0.0062 - 0.0007 * (i % 4), 0.0042, 0.005 + 0.0006 * (i % 3), 2.4, 0.35, 200 + (i % 7), 9);
export const Crumbs: React.FC<{ position?: V3; n?: number; r?: number; seed?: number; amount?: number; shadows?: boolean }> = ({ position, n = 14, r = 0.12, seed = 1, amount = 1, shadows = true }) => {
  const k = Math.round(n * clamp01(amount)), I = useMemo(() => new THREE.Matrix4(), []);
  const model = bake(`an18:crumbs:${n}:${r}:${seed}:${k}`, () => { const q = rng(seed * 31 + 7); return Array.from({ length: n }, (_, i): Part => { const a = i * 2.4 + q(), R = r * Math.sqrt((i + 0.3) / n), s = 0.75 + 0.75 * q(); return { bone: "a", role: i % 3 === 2 ? "crust" : "crumb", g: bit(i), m: mul(T(Math.sin(a) * R, 0.0034 * s, Math.cos(a) * R), Ry(q() * 360), S(s)), hull: 0.25 }; }).slice(0, k); });
  return <Print model={model} bones={{ a: I }} root={place(position)} colors={BREAD} line={0.0036} mid={[0, 0, 0]} shadows={shadows} />;
};
export const CrumbFall: React.FC<{ from: V3; floor?: number; t: number; n?: number; seed?: number; spread?: number; every?: number; shadows?: boolean }> = ({ from, floor = 0, t, n = 8, seed = 1, spread = 0.1, every = 0.07, shadows = true }) => {
  const I = useMemo(() => new THREE.Matrix4(), []), model = bake(`an18:fall:${n}`, () => Array.from({ length: n }, (_, i): Part => ({ bone: `b${i}`, role: i % 3 === 2 ? "crust" : "crumb", g: bit(i), hull: 0.25 }))), B: Bones = {}, q = rng(seed * 17 + 3);
  for (let i = 0; i < n; i++) {
    const a = q() * TAU, d = spread * (0.35 + 0.65 * q()), s = 0.8 + 0.8 * q(), u = t - i * every, h = Math.max(0.001, from[1] - floor - 0.0034 * s), T1 = Math.sqrt((2 * h) / 9.8), T2 = 0.16, k = clamp01(u / (T1 + T2)), y = u < T1 ? h - 4.9 * u * u : u < T1 + T2 ? 0.1 * Math.min(0.2, h) * 4 * ((u - T1) / T2) * (1 - (u - T1) / T2) : 0;
    B[`b${i}`] = u < 0 ? HIDE : mul(T(from[0] + Math.sin(a) * d * k, floor + 0.0034 * s + y, from[2] + Math.cos(a) * d * k), Ry(q() * 360), Rx(k < 1 ? 700 * u : 0), S(s));
  }
  return <Print model={model} bones={B} root={I} colors={BREAD} line={0.0036} mid={from} shadows={shadows} />;
};
const bagParts = (c: number): Part[] => {
  const N = 64, rough = (f: number, v: number) => (0.0016 + 0.0066 * c) * (Math.sin(f * 5 + v * 9) * Math.sin(f * 3 - v * 14 + 1) + 0.6 * Math.sin(f * 9 + v * 17 + 2)), H = 0.205 * (1 - 0.14 * c);
  const rg = (y: number, off: number, k = 1, zz = 0) => Array.from({ length: N }, (_, j) => { const f = (j / N) * TAU, x = Math.cos(f), z = Math.sin(f), n = 7, r = 1 / Math.pow(Math.abs(x / 0.072) ** n + Math.abs(z / 0.043) ** n, 1 / n), v = y / 0.205, w = rough(f, v * 1.0) * Math.min(1, v * 4); return v3(x * ((r - off) * k + w), y + zz * (0.0045 * (((j % 4) < 2 ? 1 : -1))) + c * zz * 0.01 * Math.sin(f * 3), z * ((r - off) * k * (1 - 0.22 * c * v) + w)); });
  const Y = [0.0008, 0.012, 0.035, 0.06, 0.085, 0.11, 0.135, 0.16, 0.18].map((y) => y * (H / 0.205)), rings = [rg(0, 0.004, 0.5), rg(0, 0.002), ...Y.slice(1).map((y) => rg(y, 0)), rg(H, 0, 1, 1), rg(H, 0.0028, 1, 1), ...Y.slice(2).reverse().map((y) => rg(y, 0.0042)), rg(Y[2] - 0.004, 0.0042, 0.5)];
  return [{ bone: "bag", role: "paper", g: skin(rings) }, { bone: "bag", role: "stripe", g: sheet((p, q) => { const i = ((p + 1) / 2) * N, a = Math.floor(i) % N, y = (0.052 + 0.014 * q) * (H / 0.205), r = rg(y, -0.0004), u = i - Math.floor(i); return r[a].clone().lerp(r[(a + 1) % N], u); }, 0.0012, N, 3), hull: 0 }];
};
export const BreadBag: React.FC<{ matrix?: THREE.Matrix4; empty?: number; slices?: number; shadows?: boolean }> = ({ matrix, empty = 0, slices = 3, shadows = true }) => {
  const I = useMemo(() => new THREE.Matrix4(), []), root = matrix ?? I, e = clamp01(empty), c = Math.round(e * 6) / 6, h = 0.205 * (1 - 0.14 * c), turn = mul(T(0, h / 2 + 0.006 * e, 0), Rz(180 * smooth(e)), T(0, -h / 2, 0));
  return (<>
    <Print model={bake(`an18:bag:${c}`, () => bagParts(c))} bones={{ bag: turn }} root={root} colors={BREAD} line={0.0052} mid={[0, 0.1, 0]} shadows={shadows} />
    {e < 0.35 && Array.from({ length: Math.min(4, slices) }, (_, i) => <BreadSlice key={i} matrix={mul(root, turn, T([-0.012, 0.014, -0.006, 0.01][i], [0.196, 0.184, 0.205, 0.175][i], [0.021, 0.004, -0.013, -0.028][i]), Rz([7, -9, 3, -4][i]), Rx(-4))} shadows={shadows} />)}
  </>);
};
