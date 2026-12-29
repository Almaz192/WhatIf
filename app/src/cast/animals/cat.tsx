// READY (agent C) - What If 18 "Talk to Animals": MADAME, the cat who knows everything. Smoke-black long hair, cream bib and socks, amber eyes, heavy lids. A pure function of its props.
//   <Madame t={t} position={[x, floorY, z]} rotationY={20} pose="sit" look={[15, 0]} gaze={[-25, 0]} lids={0.4} mood="knowing" mouth={m} />      (or matrix={...} instead of position / rotationY / scale)
//   Origin = on the floor between the paws, +z forward, +y up, +x = her left; metres, degrees. Sitting: 0.43 m to the tips of the ear tufts, 0.36 m wide with the tail.
//   pose   sit | loaf (paws tucked in, for a window sill) | eat (crouched, mouth in a bowl standing at CAT_PTS.eat.bowl); dip 1..0 (eat only) lifts the head from the bowl: 0 = she looks up
//   look   [yaw, pitch] + = to her left / up: the head takes 3/4 of it, the eyes the rest.  gaze [yaw, pitch] = the eyes alone on top of look: [+-30, 0] is the full side eye with a still head
//   lids   0 wide open, 0.4 bored (default), 0.55 very heavy, 1 closed.  blink 0..1 on top of it (left out: she blinks slowly by herself from t).  pupil 0 slit .. 1 big (0.45)
//   mood   bored | knowing (one brow up, half a smile) | sharp (brows down, ears back) | pleased; [from, to, k] blends two moods, k 0..1
//   mouth  0..1 speech (dark mouth, tongue, two fangs).  chew 0..1 = how strongly she chews (moves by itself from t).  lick 0..1 = one lick of the lips from start to end (0 and 1 = no tongue)
//   tail   0 still round the paws, 1 the tip flicks lazily (default), 2 swings out to her left and lashes (needs 0.5 m of room there)
//   CAT_PTS[sit | loaf | eat | eatUp] = { eyes, mouth, bowl } in her own space at scale 1, look [0, 0] (eatUp = eat with dip 0). The bowl itself: <CatBowl> in food.tsx
import React from "react";
import * as THREE from "three";
import { sblob, taper, tubePath, facets, geo, smoothNormals, mixHex, INK } from "../toon";
import { type V3, type Ring, type Surf, type Part, type Bones, T, S, Rx, Ry, Rz, mul, about, place, smooth, autoBlink, loft, loftSurf, blobSurf, decal, strand, lidGeo, eyeParts, limb, bake, Print, HIDE, vec } from "../say/cat";

const TAU = Math.PI * 2, c01 = (x: number) => Math.min(1, Math.max(0, x)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const SIDES = [["L", 1], ["R", -1]] as ["L" | "R", 1 | -1][];
export type MadamePose = "sit" | "loaf" | "eat";
export type MadameMood = "bored" | "knowing" | "sharp" | "pleased";
export type MadameProps = {
  position?: V3; rotationY?: number; scale?: number; matrix?: THREE.Matrix4; t: number; pose?: MadamePose; look?: [number, number]; gaze?: [number, number]; lids?: number; blink?: number; mouth?: number;
  mood?: MadameMood | [MadameMood, MadameMood, number]; tail?: number; chew?: number; lick?: number; dip?: number; pupil?: number; shadows?: boolean;
};

// ================================================================ numbers (metres, side +1 = her left)
const H: V3 = [0.1, 0.075, 0.074], HN = 2.4;
const EYE = { at: [0.0445, 0.004, 0.0585] as V3, yaw: 13, r: [0.0325, 0.031, 0.019] as V3 };
const MOUTH: V3 = [0, -0.05, 0.083];
/** z of the face surface at x, y */
const faceZ = (x: number, y: number) => H[2] * Math.pow(Math.max(0, 1 - Math.abs(x / H[0]) ** HN - Math.abs(y / H[1]) ** HN), 1 / HN);
type Seat = { torso: Ring[]; caps: [number, number]; head: V3; mane: V3; neck: V3; front?: [V3, V3, V3]; pawF: V3; pawR: V3; haunch: V3; haunchR: V3; tail: V3; curl: number[]; whip: number[]; bowl: V3 };
// head / mane = [y, z, pitch (+ = down)]
const SEAT: Record<MadamePose, Seat> = {
  sit: {
    torso: [[0.055, -0.05, 0.092, 0.078, 0.075], [0.1, -0.042, 0.1, 0.084, 0.076], [0.15, -0.02, 0.086, 0.07, 0.066], [0.2, 0.002, 0.066, 0.052, 0.054], [0.235, 0.012, 0.054, 0.045, 0.046]], caps: [0.05, 0.03],
    head: [0.29, 0.036, 0], mane: [0.236, 0.016, 0], neck: [0, 0.21, 0.004], front: [[0.042, 0.165, 0.04], [0.046, 0.098, 0.056], [0.04, 0.03, 0.062]], pawF: [0.041, 0.0185, 0.078], pawR: [0.088, 0.0185, 0.05], haunch: [0.07, 0.062, -0.018], haunchR: [0.045, 0.062, 0.072],
    tail: [0.02, 0.036, -0.1], curl: [100, 66, 36, 18, 6, -10, -40, -74, -88], whip: [160, 152, 142, 132, 124, 118, 114, 112, 110], bowl: [0, 0, 0.215],
  },
  loaf: {
    torso: [[0.075, -0.13, 0.078, 0.07, 0.07], [0.086, -0.085, 0.104, 0.084, 0.081], [0.088, -0.01, 0.104, 0.08, 0.083], [0.098, 0.055, 0.09, 0.068, 0.086], [0.135, 0.085, 0.062, 0.05, 0.066]], caps: [0.05, 0.03],
    head: [0.202, 0.118, 0], mane: [0.152, 0.094, 8], neck: [0, 0.13, 0.075], pawF: [0.036, 0.0185, 0.132], pawR: [0.1, 0.0185, 0.0], haunch: [0.072, 0.064, -0.07], haunchR: [0.045, 0.062, 0.076],
    tail: [0.03, 0.036, -0.155], curl: [100, 62, 34, 18, 8, 0, -12, -30, -44], whip: [160, 150, 140, 130, 122, 116, 112, 110, 108], bowl: [0, 0, 0.262],
  },
  eat: {
    torso: [[0.068, -0.15, 0.084, 0.072, 0.066], [0.095, -0.11, 0.1, 0.085, 0.082], [0.118, -0.04, 0.092, 0.07, 0.078], [0.134, 0.03, 0.078, 0.058, 0.07], [0.142, 0.066, 0.06, 0.05, 0.056]], caps: [0.05, 0.03],
    head: [0.252, 0.112, 0], mane: [0.2, 0.09, 14], neck: [0, 0.142, 0.05], front: [[0.052, 0.12, 0.05], [0.062, 0.078, 0.042], [0.048, 0.03, 0.07]], pawF: [0.048, 0.0185, 0.086], pawR: [0.094, 0.0185, -0.03], haunch: [0.072, 0.066, -0.095], haunchR: [0.045, 0.064, 0.072],
    tail: [0.02, 0.036, -0.175], curl: [100, 64, 36, 20, 10, 4, 0, -8, -14], whip: [160, 150, 140, 130, 122, 116, 112, 110, 108], bowl: [0, 0, 0.212],
  },
};
/** the lowered head of "eat" (mouth in the food) */
const DIP = { head: [0.162, 0.155, 34] as V3, mane: [0.158, 0.112, 46] as V3 };
const TS = 0.05, TR = [0.028, 0.032, 0.035, 0.036, 0.035, 0.032, 0.027, 0.021, 0.014, 0.006];

// ================================================================ parts
type P3 = [V3, V3, V3];
/** the outline of a lock of fur, root to tip (one value per ring of a 3-point strand) */
const LOCK = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return u < 0.35 ? 0.6 + 0.4 * Math.sin((u / 0.35) * (Math.PI / 2)) : Math.cos(((u - 0.35) / 0.65) * (Math.PI / 2)); });
const tuft = (id: string, bone: string, role: string, p: P3 | V3[], n: V3, w: number, th: number, hull = 0.5, fine = false): Part => ({ bone, role, g: strand(`madame:${id}`, p, n, LOCK.map((q) => q * w), LOCK.map((q) => q * th)), hull, fine });
/** the lash line on the rim of a lid (unit eye): an ink arc, upper = with a wing at the outer corner */
const lash = (k: number, upper: boolean) => geo(`madame:lash${k}${upper}`, () => {
  const p: THREE.Vector3[] = [], R = 1.19; for (let i = 0; i <= 12; i++) { const a = (-82 + (164 * i) / 12) * (Math.PI / 180) * k; p.push(new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R)); }
  if (upper) p.push(new THREE.Vector3(k * 1.3, 0.12, 0.05), new THREE.Vector3(k * 1.46, 0.3, 0.0));
  const c = new THREE.CatmullRomCurve3(p), N = 44, seg = 8, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, q = c.getPoint(u), r = (upper ? 0.105 : 0.055) * Math.min(1, 0.25 + 5 * u) * (upper ? Math.min(1, (1 - u) * 5 + 0.05) : Math.min(1, 0.25 + 5 * (1 - u))), t = c.getTangent(u), y = new THREE.Vector3(0, 1, 0).addScaledVector(t, -t.y).normalize(), x = t.clone().cross(y); for (let j = 0; j < seg; j++) { const f = (j / seg) * TAU; pos.push(q.x + (x.x * Math.cos(f) + y.x * Math.sin(f)) * r, q.y + (x.y * Math.cos(f) + y.y * Math.sin(f)) * r, q.z + (x.z * Math.cos(f) + y.z * Math.sin(f)) * r); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); idx.push(a, a + seg, b, b, a + seg, b + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return smoothNormals(g);
});
/** a smooth round cap on the unit eye (iris, rim, pupil): R above the ball, half angles in degrees */
const cap = (R: number, ax: number, ay: number) => geo(`madame:cap:${R},${ax},${ay}`, () => {
  const pos: number[] = [0, 0, R], idx: number[] = [], K = 44, M = 6, Q = Math.PI / 180;
  for (let i = 1; i <= M; i++) for (let j = 0; j < K; j++) { const f = (j / K) * TAU, x = ((ax * i) / M) * Math.cos(f) * Q, y = ((ay * i) / M) * Math.sin(f) * Q, q = i === M ? 0.97 : R; pos.push(Math.sin(x) * Math.cos(y) * q, Math.sin(y) * q, Math.cos(x) * Math.cos(y) * q); }
  for (let j = 0; j < K; j++) { const j1 = (j + 1) % K; idx.push(0, 1 + j, 1 + j1); for (let i = 0; i < M - 1; i++) { const a = 1 + i * K, b = a + K; idx.push(a + j, b + j, a + j1, a + j1, b + j, b + j1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return smoothNormals(g);
});
/** tufts lying on a body like roof tiles: spots = [u, a deg], dir = du, da of the way the fur falls */
const coat = (id: string, bone: string, s: Surf, spots: [number, number][], fall: [number, number], w: number, lift = 0.007, light: (i: number) => boolean = () => false): Part[] => spots.flatMap(([u, a], i) => {
  const at = (k: number, up: number) => { const uu = u + fall[0] * k, aa = ((a + fall[1] * k) * Math.PI) / 180; return s.P(uu, aa).addScaledVector(s.N(uu, aa), up).toArray() as V3; }, n = s.N(u + fall[0] * 0.5, ((a + fall[1] * 0.5) * Math.PI) / 180).toArray() as V3, out: Part[] = [];
  if (light(i)) out.push(tuft(`${id}${i}s`, bone, "smoke", [at(0.1, -0.002), at(0.6, lift * 0.35), at(1.2, lift * 1.1)], n, w * 1.05, 0.004));
  return [...out, tuft(`${id}${i}`, bone, i % 2 ? "fur" : "fur2", [at(0, -0.003), at(0.5, lift * 0.5), at(1, lift * 1.5)], n, w, 0.005)];
});
const headParts = (): Part[] => {
  const s = blobSurf(...H, HN), P: Part[] = [{ bone: "head", role: "fur", g: sblob(...H, HN, 0.03, 174, 36) }];
  // the back of the head and the beard under the chin
  P.push(...coat("hb", "head", s, [[1, 50], [0.8, 44], [-0.8, 44], [0.62, 30], [-0.62, 30], [0.9, 18], [-0.9, 18], [0.72, 2], [-0.72, 2], [1, -6]], [0, -46], 0.026, 0.01, (i) => i > 4));
  for (const [i, x] of [-0.062, 0.062, -0.043, 0.043, -0.02, 0.02].entries()) P.push(tuft(`beard${i}`, "head", i < 2 || i > 3 ? "fur" : "fur2", [[x * 0.95, -0.045, 0.04 - Math.abs(x) * 0.2], [x * 1.12, -0.072, 0.05 - Math.abs(x) * 0.25], [x * 1.25, -0.096 + Math.abs(x) * 0.12, 0.044 - Math.abs(x) * 0.3]], [x * 3, 0, 1], 0.017, 0.007));
  // crown: three small tufts between the ears
  for (const [i, x] of [-0.018, 0.018, 0].entries()) P.push(tuft(`crown${i}`, "head", i === 2 ? "fur2" : "fur", [[x * 0.7, 0.062, 0.016], [x, 0.08, 0.013], [x * 1.9, 0.103 - Math.abs(x) * 0.7, -0.002]], [0, 0, 1], 0.0085, 0.006));
  for (const [n, k] of SIDES) {
    // cheek ruff: a dark fan over a longer smoke-grey one, so the edge of the fur is light
    const fan = [[30, 0.03], [8, 0.045], [-14, 0.058], [-36, 0.058], [-60, 0.046]];
    fan.forEach(([a, L], i) => { for (const under of [true, false]) {
      const al = ((a - (under ? 8 : 0)) * Math.PI) / 180, l = L + (under ? 0.012 : 0), z = under ? -0.004 : 0.008, b: V3 = [k * Math.cos(al) * 0.078, Math.sin(al) * 0.056, z + 0.004], d = [k * Math.cos(al), Math.sin(al)];
      P.push(tuft(`ruff${n}${i}${under}`, "head", under ? "smoke" : i % 2 ? "fur2" : "fur", [b, [b[0] + d[0] * (0.022 + l * 0.45), b[1] + d[1] * (0.02 + l * 0.45) + 0.004, z], [b[0] + d[0] * (0.022 + l), b[1] + d[1] * (0.02 + l) - 0.008, z - 0.012]], [k * 0.3, 0, 1], (under ? 0.019 : 0.018) * (i ? 1 : 0.7), 0.008));
    } });
    // strokes of light fur on the cheeks
    for (const j of [0, 1]) P.push({ bone: "head", role: "smoke", g: decal(`madame:ck${n}${j}`, s, k * (0.4 + j * 0.03), -20 - j * 13, 0.06, 2.6, 0.0025), hull: 0 });
    // muzzle, whisker dots, whiskers
    P.push({ bone: "head", role: "light", g: sblob(0.028, 0.0205, 0.025, 2.2, 0.03, 175 + k, 24), m: T(k * 0.0205, -0.0355, 0.0625), hull: 0.5 });
    for (const j of [0, 1, 2]) { const h = [0.01, 0.0, -0.011][j]; P.push({ bone: `wh${n}`, role: "whisk", g: tubePath(`madame:wh${n}${j}`, [[k * 0.04, -0.034 + h * 0.6, 0.076], [k * 0.085, -0.028 + h * 1.5, 0.088], [k * 0.152, -0.036 + h * 3, 0.066]], 0.0011, 14), hull: 0, fine: true }); }
    // the lip line and its corner
    P.push({ bone: "head", role: "ink", g: tubePath(`madame:lip${n}`, [[0, -0.037, 0.0842], [k * 0.007, -0.0495, 0.0812], [k * 0.02, -0.0555, 0.0712], [k * 0.034, -0.0535, 0.0722], [k * 0.0445, -0.0475, 0.0705]], 0.0017, 20), hull: 0 });
    P.push({ bone: `mc${n}`, role: "ink", g: tubePath(`madame:mc${n}`, [[0, 0, 0], [k * 0.006, 0.0015, -0.002], [k * 0.0135, 0.0065, -0.009]], 0.0017, 10), hull: 0 });
    // ear: broad, a lynx tip, light fur inside
    P.push({ bone: `ear${n}`, role: "fur", g: facets(`madame:ear${n}`, [[-0.037, -0.016, 0.005], [0.037, -0.016, 0.005], [0.026, -0.016, -0.024], [-0.026, -0.016, -0.024], [k * 0.01 - 0.006, 0.056, -0.004], [k * 0.01 + 0.006, 0.056, -0.004], [-0.029, 0.018, 0.007], [0.029, 0.018, 0.007]]) });
    P.push({ bone: `ear${n}`, role: "pink", g: facets(`madame:earIn${n}`, [[-0.022, -0.006, 0.002], [0.022, -0.006, 0.002], [-0.022, -0.006, 0.0115], [0.022, -0.006, 0.0115], [k * 0.008, 0.043, 0.002], [k * 0.008, 0.041, 0.0065]]), hull: 0 });
    P.push(tuft(`etA${n}`, `ear${n}`, "smoke", [[k * 0.009, 0.044, -0.002], [k * 0.012, 0.066, -0.003], [k * 0.022, 0.09, -0.008]], [0, 0, 1], 0.0075, 0.005), tuft(`etB${n}`, `ear${n}`, "fur", [[k * 0.008, 0.042, 0.003], [k * 0.008, 0.06, 0.002], [k * 0.013, 0.077, -0.003]], [0, 0, 1], 0.0075, 0.005));
    P.push(tuft(`eiA${n}`, `ear${n}`, "light", [[-k * 0.014, -0.006, 0.012], [-k * 0.007, 0.01, 0.0155], [k * 0.007, 0.024, 0.0165]], [0, 0, 1], 0.0085, 0.004), tuft(`eiB${n}`, `ear${n}`, "light", [[-k * 0.002, -0.007, 0.0145], [k * 0.006, 0.005, 0.0185], [k * 0.02, 0.012, 0.018]], [0, 0, 1], 0.0085, 0.004));
    P.push({ bone: `brow${n}`, role: "smoke", g: strand(`madame:brow${n}`, [[-k * 0.021, -0.003, 0.004], [-k * 0.004, 0.003, 0.0035], [k * 0.02, -0.002, -0.007]], [0, 0, 1], [0.001, 0.0066, 0.005, 0], [0.0012, 0.0045, 0.004, 0]), hull: 0.25 });
  }
  P.push({ bone: "head", role: "pink", g: sblob(0.0125, 0.0082, 0.009, 2.5, 0.03, 177, 16), m: T(0, -0.0185, 0.0815), hull: 0.5 }, { bone: "head", role: "ink", g: tubePath("madame:phil", [[0, -0.024, 0.0868], [0, -0.031, 0.0862], [0, -0.038, 0.0835]], 0.0015, 8), hull: 0 });
  P.push({ bone: "jaw", role: "light", g: sblob(0.0265, 0.0145, 0.021, 2.3, 0.03, 178, 20), hull: 0.5 });
  P.push({ bone: "mouth", role: "mouth", g: sblob(1, 1, 1, 2.4, 0, 5, 22), hull: 0.5 }, { bone: "tongue", role: "tongue", g: sblob(1, 1, 1, 2, 0, 6, 18), hull: 0 }, { bone: "lick", role: "tongue", g: strand("madame:lick", [[0, -0.024, -0.02], [0, -0.014, -0.003], [0, 0.0, 0.0015], [0, 0.012, 0.001], [0, 0.02, -0.001]], [0, 0, 1], [0.009, 0.0115, 0.0128, 0.0125, 0.0105, 0.0045], [0.004, 0.0045, 0.0045, 0.0045, 0.004, 0.003], 6, 18), hull: 0.5 });
  for (const [n] of SIDES) P.push({ bone: `fang${n}`, role: "white", g: taper(0.0036, 0.0009, 0.0135, 0, 3, 0.6), hull: 0.25 });
  return P;
};
/** the eyes are printed on their own (no cast shadows on them: the look must always read) */
const eyeModel = (): Part[] => SIDES.flatMap(([n, k]): Part[] => {
  const [ball, , , lid] = eyeParts(n, "lid", [47, 50], [17, 37]), pup = `pup${n}`;
  return [ball, { bone: pup, role: "rim", g: cap(1.055, 53, 56), hull: 0 }, { bone: pup, role: "iris", g: cap(1.075, 47, 50), hull: 0 }, { bone: `slit${n}`, role: "ink", g: cap(1.14, 17, 37), hull: 0 }, lid, { bone: `lid${n}`, role: "ink", g: lash(k, true), hull: 0 }, { bone: `low${n}`, role: "lid", g: lidGeo(), m: Rx(180), hull: 0.5 }, { bone: `low${n}`, role: "ink", g: lash(k, false), hull: 0 }];
});
/** a coat of tufts lying on a body: rows of [u-ring index is not needed] world-space anchors */
const maneParts = (): Part[] => {
  const P: Part[] = [{ bone: "mane", role: "bib2", g: sblob(0.066, 0.066, 0.05, 2.2, 0.05, 180, 26), m: T(0, -0.05, 0.026), hull: 0.5 }];
  const row = (id: string, N: number, off: number, y0: number, r0: number, r1: number, drop: number, w: number) => { for (let i = 0; i < N; i++) {
    const f = ((i + off) / N) * TAU, a = f > Math.PI ? f - TAU : f, fr = 0.5 + 0.5 * Math.cos(a), sx = Math.sin(a), sz = Math.cos(a), lt = Math.abs(a) < 1.25, L = drop * (0.62 + 0.38 * fr) * (1 + 0.1 * Math.sin(i * 2.7)), rz = sz > 0 ? 1 : 0.95, e = 0.92 + 0.08 * fr;
    const p: P3 = [[sx * r0, y0, sz * r0 * rz], [sx * r1 * e, y0 - L * 0.42, sz * r1 * e * rz + 0.004], [sx * r1 * 0.98 + sx * 0.004, y0 - L, sz * (r1 - 0.004) * rz + 0.004 * fr]];
    if (!lt) P.push(tuft(`${id}s${i}`, "mane", "smoke", [[p[0][0] * 0.94, p[0][1], p[0][2] * 0.94], [p[1][0] * 0.95, p[1][1] - 0.006, p[1][2] * 0.95], [p[2][0], p[2][1] - 0.013, p[2][2]]], [sx, 0.1, sz], w * 1.05, 0.007));
    P.push(tuft(`${id}${i}`, "mane", lt ? (i % 2 ? "bib2" : "bib") : i % 2 ? "fur2" : "fur", p, [sx, 0.15, sz], w, 0.009));
  } };
  row("maB", 14, 0, -0.008, 0.034, 0.084, 0.118, 0.024); row("maA", 12, 0.5, 0.016, 0.026, 0.08, 0.092, 0.024);
  return P;
};
const bodyParts = (pose: MadamePose): Part[] => {
  const q = SEAT[pose], P: Part[] = [{ bone: "torso", role: "fur", g: loft(`madame:${pose}:torso`, q.torso, ...q.caps, { lump: 0.003, seed: 170 }) }, { bone: "neck", role: "fur", g: taper(0.052, 0.05, 0.08, 0.02, 171, 0.8), hull: 0 }];
  for (const [n, k] of SIDES) {
    const i = k > 0 ? 0 : 1;
    if (q.front) {
      P.push({ bone: `fu${n}`, role: "fur", g: taper(0.034, 0.028, 0.07, 0.04, 180 + i, 0.9, 2.3) }, { bone: `fl${n}`, role: "light", g: taper(0.0265, 0.0215, 0.068, 0.04, 182 + i, 0.9, 2.3) });
      // the ragged edge of the sock
      for (const [j, a] of [-60, 0, 60, 130, 230].entries()) { const f = (a * Math.PI) / 180, x = Math.sin(f), z = Math.cos(f); P.push(tuft(`sock${n}${j}`, `fl${n}`, j % 2 ? "fur2" : "fur", [[x * 0.022, 0.012, z * 0.022], [x * 0.0285, -0.008, z * 0.0285], [x * 0.0275, -0.034 + 0.005 * (j % 2), z * 0.0275]], [x, 0, z], 0.0145, 0.005)); }
    }
    P.push({ bone: `fp${n}`, role: "light", g: sblob(0.0285, 0.0185, 0.036, 2.4, 0.04, 188 + i, 22), hull: 0.5 }, { bone: `rp${n}`, role: "light", g: sblob(0.029, 0.0185, 0.042, 2.4, 0.04, 190 + i, 22), hull: 0.5 });
    for (const b of ["fp", "rp"]) for (const x of [-0.0095, 0.0095]) P.push({ bone: b + n, role: "ink", g: tubePath(`madame:toe${b}${n}${x}`, b === "fp" ? [[x * 0.9, 0.007, 0.0305], [x, 0.0, 0.0358], [x, -0.008, 0.0345]] : [[x * 0.9, 0.007, 0.0362], [x, 0.0, 0.0416], [x, -0.008, 0.04]], 0.0011, 8), hull: 0, fine: true });
    P.push({ bone: `ha${n}`, role: "fur", g: sblob(...q.haunchR, 2.3, 0.04, 192 + i, 26) });
    // feathering of the thigh: light tips over the hind paw and along the back
    const [rx, ry, rz] = q.haunchR, hs = blobSurf(rx, ry, rz, 2.3);
    ([[0.42, 20, 0.036], [0.24, 2, 0.036], [0.62, 4, 0.036], [0.42, -8, 0.032], [0.8, 14, 0.034]] as V3[]).forEach(([u, a, L], j) => {
      const b = hs.P(k * u, ((a + 16) * Math.PI) / 180), m = hs.P(k * (u + 0.05), ((a - 8) * Math.PI) / 180), nr = hs.N(k * u, (a * Math.PI) / 180), e = m.clone().addScaledVector(nr, 0.008).add(new THREE.Vector3(0, -L * 0.6, -L * 0.45)); e.y = Math.max(-q.haunch[1] + 0.012, e.y);
      if (j === 0 || j === 3) P.push(tuft(`th${pose}${n}${j}s`, `ha${n}`, "smoke", [b.toArray() as V3, m.clone().addScaledVector(nr, 0.002).add(new THREE.Vector3(0, -0.004, -0.003)).toArray() as V3, e.clone().add(new THREE.Vector3(0, -0.004, -0.008)).toArray() as V3], nr.toArray() as V3, 0.017, 0.005)); P.push(tuft(`th${pose}${n}${j}`, `ha${n}`, j % 2 ? "fur" : "fur2", [b.toArray() as V3, m.clone().addScaledVector(nr, 0.004).toArray() as V3, e.toArray() as V3], nr.toArray() as V3, 0.016, 0.006));
    });
  }
  const bs = loftSurf(q.torso), up = pose === "sit";
  P.push(...coat(`bk${pose}`, "torso", bs, (up ? [[0.74, 90], [0.7, 50], [0.7, 130], [0.52, 70], [0.52, 110], [0.5, 28], [0.5, 152], [0.32, 90], [0.32, 48], [0.32, 132], [0.16, 70], [0.16, 110]] : [[0.72, 70], [0.72, 110], [0.7, 30], [0.7, 150], [0.52, 90], [0.52, 48], [0.52, 132], [0.5, 10], [0.5, 170], [0.32, 70], [0.32, 110], [0.32, 28], [0.32, 152], [0.14, 90], [0.14, 50], [0.14, 130]]) as [number, number][], [-0.2, 0], 0.024, 0.008, (i) => i % 3 === 1));
  // the plume
  const N = q.curl.length; for (let i = 0; i < N; i++) {
    P.push({ bone: `t${i}`, role: "fur", g: taper(TR[i], TR[i + 1], TS, 0.03, 160 + i, 1, 2) });
    if (i > 0) for (const [j, a] of [0, 180, 90, 270, 45, 135].entries()) { const f = ((a + (i % 2) * 24) * Math.PI) / 180, x = Math.cos(f), z = Math.sin(f), r = TR[i], L = (0.064 + 0.014 * ((i + j) % 2)) * (i > 6 ? 0.78 : 1), lt = j < 2;
      if (lt) P.push(tuft(`pl${i}${j}s`, `t${i}`, "smoke", [[x * r * 0.8, 0.004, z * r * 0.8], [x * (r + 0.008), -L * 0.55, z * (r + 0.008)], [x * (r + 0.014), -L - 0.013, z * (r + 0.014)]], [x, 0, z], 0.014, 0.005)); P.push(tuft(`pl${i}${j}`, `t${i}`, (i + j) % 2 ? "fur" : "fur2", [[x * r * 0.85, 0.008, z * r * 0.85], [x * (r + 0.008), -L * 0.5, z * (r + 0.008)], [x * (r + 0.009), -L, z * (r + 0.009)]], [x, 0, z], 0.015, 0.006)); }
  }
  return [...P, ...maneParts(), ...headParts()];
};

// ================================================================ the acting
/** brow height L / R (m), brow slope (deg, + = inner end down), upper lid offset L / R, lower lid 0..1, lid slope (deg, + = outer corner hangs), corners of the mouth L / R (deg), ears back (deg), pupil */
type Face = [bL: number, bR: number, bs: number, uL: number, uR: number, lo: number, ls: number, cL: number, cR: number, ear: number, pu: number];
const MOODS: Record<MadameMood, Face> = {
  bored: [0, 0, -4, 0, 0, 0.1, 6, -4, -4, 0, 0],
  knowing: [0.0075, -0.003, 0, -0.12, 0.08, 0.34, 1, 34, 2, 0, -0.1],
  sharp: [-0.005, -0.005, 20, 0.02, 0.02, 0.3, -13, -26, -26, 16, -0.25],
  pleased: [0.007, 0.007, -9, 0.06, 0.06, 0.62, 5, 36, 36, -3, 0.15],
};
const faceOf = (m: NonNullable<MadameProps["mood"]>): Face => (Array.isArray(m) ? (MOODS[m[0]].map((a, i) => mix(a, MOODS[m[1]][i], smooth(m[2]))) as Face) : MOODS[m]);
const lerp3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const headAt = (pose: MadamePose, dip: number) => { const q = SEAT[pose], d = pose === "eat" ? smooth(dip) : 0; return { head: lerp3(q.head, DIP.head, d), mane: lerp3(q.mane, DIP.mane, d), d }; };
type BoneIn = Required<Pick<MadameProps, "t" | "look" | "gaze" | "lids" | "mouth" | "mood" | "tail" | "chew" | "lick" | "dip" | "pupil" | "pose">> & { blink: number };
export const madameBones = (i: BoneIn): Bones => {
  const { t, pose } = i, q = SEAT[pose], F = faceOf(i.mood), B: Bones = {}, { head: hd, mane, d } = headAt(pose, i.dip), ch = c01(i.chew), li = c01(i.lick), cy = Math.sin(t * 13), live = 1 - 0.8 * d;
  const br = 1 + 0.01 * Math.sin(t * 2.1), mid = q.torso[2]; B.torso = about([0, mid[0], mid[1]], S(br, 1, br));
  B.mane = mul(T(0, mane[0] + 0.0012 * Math.sin(t * 2.1), mane[1]), Rx(mane[2]));
  // head: slow and economical, it takes 3/4 of the look
  const yaw = i.look[0] * 0.76 + 1.2 * live * Math.sin(t * 0.6), pit = i.look[1] * 0.7 + 0.8 * live * Math.sin(t * 0.8 + 2) - 1.5 * ch * cy, roll = 1.2 * live * Math.sin(t * 0.47) + ch * 1.6 * Math.sin(t * 6.5);
  const head = mul(T(0, hd[0] - 0.04, hd[1] - 0.02), Ry(yaw), Rx(hd[2] - pit), Rz(roll), T(0, 0.04, 0.02)); B.head = head;
  const nk = new THREE.Vector3(0, -0.02, -0.03).applyMatrix4(head); B.neck = limb(nk, vec(q.neck), 0.08);
  for (const [n, k] of SIDES) {
    const L = n === "L", u = c01(c01(i.lids + (L ? F[3] : F[4])) * (1 - i.blink) + i.blink), lo = c01(F[5] * (1 - i.blink) + i.blink * 0.7);
    const e = mul(head, T(k * EYE.at[0], EYE.at[1], EYE.at[2]), Ry(k * EYE.yaw), Rx(-3), S(...EYE.r)); B[`eye${n}`] = e;
    const gx = i.look[0] * 0.3 + i.gaze[0] - k * EYE.yaw * 0.8, gy = i.look[1] * 0.35 + i.gaze[1] - (i.lids > 0.3 ? 3 : 0), pu = mul(e, Ry(Math.max(-40, Math.min(40, gx))), Rx(-Math.max(-28, Math.min(28, gy)))); B[`pup${n}`] = pu;
    B[`slit${n}`] = mul(pu, S(0.55 + 0.95 * c01(i.pupil + F[10]), 0.96 + 0.12 * c01(i.pupil + F[10]), 1));
    B[`lid${n}`] = mul(e, Rz(-k * F[6] * (1 - i.blink)), Rx(-60 + 92 * u)); B[`low${n}`] = mul(e, Rz(k * F[6] * -0.3), Rx(66 - 36 * lo));
    const bx = k * 0.041, by = 0.0505 + (L ? F[0] : F[1]) - 0.002 * i.blink; B[`brow${n}`] = mul(head, T(bx, by, faceZ(bx, Math.min(by, 0.058)) + 0.006), Rz(k * F[2]), Ry(k * 6));
    const tw = 9 * Math.max(0, Math.sin(t * 1.1 + k * 2)) ** 14; B[`ear${n}`] = mul(head, T(k * 0.065, 0.06, -0.006), Ry(k * (18 + F[9] * 1.4)), Rz(-k * (24 + tw + F[9])), Rx(-4 - F[9] * 0.5));
    B[`wh${n}`] = mul(head, about([k * 0.04, -0.034, 0.076], Rz(k * 30 * d)));
    B[`mc${n}`] = mul(head, T(k * 0.0445, -0.0475, 0.0705), Rz(k * ((L ? F[7] : F[8]) - 14)));
  }
  // mouth
  const lk = Math.sin(Math.PI * li), m = c01(Math.max(i.mouth, ch * (0.16 + 0.16 * cy), 0.16 * lk)), jx = ch * 0.003 * Math.sin(t * 6.5);
  B.jaw = mul(head, T(jx, -0.0565 - 0.029 * m, 0.0585 - 0.004 * m), Rx(10 * m));
  B.mouth = m > 0.02 ? mul(head, T(jx * 0.5, -0.05 - 0.013 * m, 0.0585), S(0.0215 + 0.004 * m, 0.003 + 0.0265 * m, 0.0205)) : HIDE;
  B.tongue = m > 0.12 ? mul(head, T(jx, -0.052 - 0.0225 * m, 0.0675), S(0.0155, 0.0035 + 0.0085 * m, 0.0145)) : HIDE;
  for (const [n, k] of SIDES) B[`fang${n}`] = m > 0.12 && lk < 0.08 ? mul(head, T(k * 0.0135, -0.0495, 0.0785), Rz(k * 3), S(1, smooth(m * 2.2), 1)) : HIDE;
  // licking her lips: the tongue sweeps from one corner over the muzzle to the other
  const lx = mix(-1, 1, smooth(li)); B.lick = lk > 0.08 ? mul(head, T(0, -0.054, 0.072), Rz(-lx * 52), T(0, -0.016 + 0.032 * smooth(lk * 1.3), 0.0215), Rx(4)) : HIDE;
  // legs
  for (const [n, k] of SIDES) {
    const M = (p: V3) => new THREE.Vector3(p[0] * k, p[1], p[2]);
    if (q.front) { const [a, b, c] = q.front.map(M); B[`fu${n}`] = limb(a, b, 0.07); B[`fl${n}`] = limb(b, c, 0.068); }
    B[`fp${n}`] = mul(T(k * q.pawF[0], q.pawF[1], q.pawF[2]), Ry(k * 5)); B[`rp${n}`] = mul(T(k * q.pawR[0], q.pawR[1], q.pawR[2]), Ry(k * 14)); B[`ha${n}`] = T(k * q.haunch[0], q.haunch[1], q.haunch[2]);
  }
  // tail: lies round the paws; 1 = the tip flicks lazily; 2 = it swings out and lashes
  const w = smooth(i.tail - 1), idle = c01(i.tail), N = q.curl.length; let p = vec(q.tail);
  for (let j = 0; j < N; j++) {
    const tip = Math.max(0, j - 3.6) / (N - 4.6), fl = Math.max(0, Math.sin(t * 2.0)) ** 3 + 0.35 * Math.max(0, Math.sin(t * 2.0 + 2.4)) ** 3, lash = 34 * Math.sin(t * 6.2 - j * 0.42) * (0.35 + (0.65 * j) / N);
    const yw = mix(q.curl[j], q.whip[j] + lash, w) * (Math.PI / 180), pt = mix(idle * fl * tip * 20, 5 + 10 * Math.max(0, Math.sin(t * 12.4 - j * 0.5)) * (j / N), w) * (Math.PI / 180);
    const r1 = TR[j + 1], dir = new THREE.Vector3(Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt)), e = p.clone().addScaledVector(dir, TS); if (pt < 0.02) e.y = Math.max(0.012, mix(p.y, r1 + 0.004, 0.5));
    B[`t${j}`] = limb(p, e, TS); p = e;
  }
  return B;
};

// ================================================================ the component
export const MADAME = { fur: "#3d3442", cream: "#f8ecd6", amber: "#f2a324" };
const COLORS: Record<string, string> = {
  fur: MADAME.fur, fur2: "#4b4152", smoke: "#9b8aa3", light: MADAME.cream, bib: mixHex(MADAME.cream, "#d9b98f", 0.32), bib2: mixHex(MADAME.cream, "#c9a27a", 0.5), whisk: "#efe2d2", ink: INK, white: "#fff6dc", iris: MADAME.amber, rim: "#b4601a", lid: "#7d6a88", pink: "#d08e90", tongue: "#e8808a", mouth: "#5c1f28",
};
/** in her own space, scale 1: metres from the origin (floor between the paws) */
const pt = (pose: MadamePose, dip: number, p: V3): V3 => { const { head } = headAt(pose, dip); return new THREE.Vector3(...p).applyMatrix4(mul(T(0, head[0] - 0.04, head[1] - 0.02), Rx(head[2]), T(0, 0.04, 0.02))).toArray().map((x) => Math.round(x * 1e4) / 1e4) as V3; };
const EYEPT: V3 = [0, EYE.at[1], EYE.at[2] + EYE.r[2]];
export const CAT_PTS: Record<MadamePose | "eatUp", { eyes: V3; mouth: V3; bowl: V3 }> = {
  sit: { eyes: pt("sit", 0, EYEPT), mouth: pt("sit", 0, MOUTH), bowl: SEAT.sit.bowl }, loaf: { eyes: pt("loaf", 0, EYEPT), mouth: pt("loaf", 0, MOUTH), bowl: SEAT.loaf.bowl },
  eat: { eyes: pt("eat", 1, EYEPT), mouth: pt("eat", 1, MOUTH), bowl: SEAT.eat.bowl }, eatUp: { eyes: pt("eat", 0, EYEPT), mouth: pt("eat", 0, MOUTH), bowl: SEAT.eat.bowl },
};
export const Madame: React.FC<MadameProps> = ({ position, rotationY, scale, matrix, t, pose = "sit", look = [0, 0], gaze = [0, 0], lids = 0.4, blink, mouth = 0, mood = "bored", tail = 1, chew = 0, lick = 0, dip = 1, pupil = 0.45, shadows = true }) => {
  const root = matrix ?? place(position, rotationY, scale), bones = madameBones({ t, pose, look, gaze, lids: c01(lids), blink: c01(blink ?? autoBlink(t, 3, 4.6)), mouth, mood, tail, chew, lick, dip, pupil }), mid: V3 = [0, SEAT[pose].head[0], 0];
  return (<>
    <Print model={bake(`madame:${pose}`, () => bodyParts(pose))} bones={bones} root={root} colors={COLORS} line={0.0068} mid={mid} shadows={shadows} />
    <Print model={bake("madame:eyes", eyeModel)} bones={bones} root={root} colors={COLORS} line={0.0058} mid={mid} shadows={false} />
  </>);
};
