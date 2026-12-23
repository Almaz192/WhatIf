// READY (agent A) - What If 16: THE POLITE HORSE, in the print look of <Dog> (cast/people.tsx): flat fills, off-register plate, brush hull. Pure function of the props.
//   <Horse position={[-2.3, 0, -1.45]} t={t} hoofUp={1} fork={1} look={[0, 0]} nod={0} />      origin = on the floor under its chest, +z forward, +y up, +x = its left
//   Withers 1.46, top of the head 1.93, ears 2.07, chest z 0, tail z -1.9; the head hangs over a table that starts at z +0.15 (nose at z 0.46, y 1.4).
//   look [yaw, pitch] deg (+ = its left, + = up: head 2/3, pupils the rest)   nod = polite nod, deg (15-25 reads well)   jaw 0..1 chewing / talking   ears -1 back .. 0 .. 1 pricked
//   blink 0..1 (left out: by itself)   napkin (default true) red gingham bib   hoofUp 0..1: the right front hoof goes from the floor onto the edge of a table 0.75 high   fork 0..1: slides out
//   from under the strap on that hoof, tines up, and moves with it.
//   HORSE_EYES = the point between the eyes, HORSE_HOOF_UP = the sole on the table, HORSE_FORK_UP = the tips of the tines (hoofUp 1).   <HoofFork matrix={m} /> = the fork alone (0.24 m, origin
//   at the end of the handle, tines +y, flat side +z).
import React from "react";
import * as THREE from "three";
import { sblob, taper, ring, tubePath, rbox, geo, smoothNormals, lumpy, INK, mixHex, lathe } from "../toon";
import { about, autoBlink, bake, Bones, decal, eyeBones, eyeParts, HIDE, lidGeo, limb, loft, loftSurf, mul, Part, place, Print, Ring, Rx, Ry, Rz, S, smooth, strand, T, V3 } from "./cat";

const D = Math.PI / 180, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SIDES = [["L", 1], ["R", -1]] as ["L" | "R", 1 | -1][];

// ---------------------------------------------------------------- skins
const BODY: Ring[] = [[1.17, -1.64, 0.15, 0.17, 0.2], [1.15, -1.52, 0.26, 0.28, 0.28], [1.14, -1.32, 0.305, 0.315, 0.32], [1.12, -1.05, 0.3, 0.295, 0.335], [1.11, -0.75, 0.3, 0.3, 0.345], [1.13, -0.45, 0.285, 0.325, 0.33], [1.14, -0.22, 0.25, 0.29, 0.28], [1.14, -0.09, 0.19, 0.21, 0.2]];
const NECK: Ring[] = [[1.12, -0.38, 0.17, 0.22, 0.24], [1.3, -0.27, 0.155, 0.205, 0.215], [1.5, -0.15, 0.122, 0.17, 0.175], [1.68, -0.045, 0.097, 0.135, 0.14], [1.81, 0.045, 0.085, 0.108, 0.112]];
const HEAD: Ring[] = [[0, -0.05, 0.088, 0.075, 0.09], [0, 0.04, 0.11, 0.086, 0.15], [-0.006, 0.14, 0.113, 0.083, 0.162], [-0.014, 0.25, 0.092, 0.073, 0.108], [-0.02, 0.36, 0.075, 0.062, 0.064], [-0.022, 0.46, 0.078, 0.06, 0.056], [-0.026, 0.54, 0.084, 0.06, 0.056]];
const JAW: Ring[] = [[-0.1, 0.17, 0.066, 0.05, 0.05], [-0.092, 0.29, 0.054, 0.03, 0.04], [-0.086, 0.41, 0.054, 0.026, 0.034], [-0.088, 0.5, 0.06, 0.026, 0.034]];
const body = loftSurf(BODY, 2.3), neck = loftSurf(NECK, 2.2), head = loftSurf(HEAD, 2.5);
const NECK_PIV: V3 = [0, 1.24, -0.32], POLL: V3 = [0, 1.83, 0.075], PITCH = 50;
const EYE: { at: V3; yaw: number; pitch: number; r: V3 } = { at: [0.082, 0.042, 0.13], yaw: 42, pitch: -50, r: [0.04, 0.0425, 0.025] };

// ---------------------------------------------------------------- hair
const hairAt = (u: number, a: number, lift: number): V3 => neck.P(u, a * D).addScaledVector(neck.N(u, a * D), lift).toArray() as V3;
const mane = (): Part[] => {
  const P: Part[] = [], N = 11;
  for (let i = 0; i < N; i++) {                                                     // locks along the crest, falling to its right
    const u = 0.97 - (0.93 * i) / (N - 1), L = 0.72 + 0.28 * Math.sin(i * 2.4 + 1), d = 0.028 + 0.012 * L, wob = 0.02 * Math.sin(i * 3.1);
    const pts: V3[] = [hairAt(u, 66, 0.006), hairAt(u, 92, 0.034), hairAt(u - d, 122, 0.03), hairAt(u - d * 2.1 + wob, 148, 0.024), hairAt(u - d * 3.4 + wob, 172 + 8 * L, 0.02), hairAt(u - d * 4.7 + wob * 1.5, 186 + 13 * L, 0.028)];
    const nr = [66, 92, 122, 148, 176, 194].map((a) => neck.N(u, a * D).toArray() as V3);
    P.push({ bone: "neck", role: i % 3 === 1 ? "mane2" : "mane", g: strand(`horse:mane${i}`, pts, nr, [0.034, 0.05, 0.053, 0.046, 0.03, 0.004], [0.016, 0.02, 0.018, 0.015, 0.011, 0.003]), hull: 0.5 });
  }
  // the forelock: three locks over the brow, between the eyes
  const hp = (u: number, a: number, l: number): V3 => head.P(u, a * D).addScaledVector(head.N(u, a * D), l).toArray() as V3;
  [[90, 0.44, 0.026], [68, 0.34, 0.021], [113, 0.36, 0.021]].forEach(([a, e, w], i) => P.push({ bone: "head", role: i ? "mane" : "mane2", g: strand(`horse:fore${i}`, [[(90 - a) * 0.0008, 0.06, -0.075], hp(0.03, 90 + (a - 90) * 0.4, 0.03), hp(e * 0.5, 90 + (a - 90) * 0.9, 0.022), hp(e, a, 0.012), hp(e + 0.07, a - 4, 0.012)], [0, 1, 0.1], [w, w * 1.35, w * 1.3, w * 0.8, 0.003], [0.02, 0.018, 0.013, 0.009, 0.003]), hull: 0.5 }));
  return P;
};
const tail = (): Part[] => [[0, 0, 0.062, 1], [0.035, 0.012, 0.045, 0.86], [-0.035, 0.014, 0.045, 0.8]].map(([x, z, w, l], i) => ({ bone: "tail", role: i === 1 ? "mane2" : "mane", hull: i ? 0.5 : 1, g: strand(`horse:tail${i}`, [[x * 0.2, 0.02, 0.06], [x * 0.5, 0.012, -0.045], [x + 0.02, -0.12 * l, -0.125 - z], [x * 1.4 + 0.08, -0.4 * l, -0.15 - z], [x * 1.3 + 0.15, -0.68 * l, -0.12 - z], [x * 0.7 + 0.19, -0.95 * l, -0.1 - z]], [0, 0.2, 1], [0.03, 0.042, w, w * 1.15, w * 0.8, 0.004], [0.03, 0.04, 0.05, 0.05, 0.036, 0.004]) }));

// (the tail hangs over its left hind leg, so from the front nothing shows between the legs)

// ---------------------------------------------------------------- the napkin: gingham bib that hangs on the chest
const frontZ = (() => { let tris: Float32Array | null = null; return (x: number, y: number) => {
  if (!tris) { const a: number[] = []; for (const [k, r, c] of [["horse:body", BODY, [0.1, 0.09]], ["horse:neck", NECK, [0.05, 0.05]]] as [string, Ring[], number[]][]) { const g = loft(k, r, c[0], c[1], HOPT[k]), p = g.attributes.position, ix = g.index!.array; for (let i = 0; i < ix.length; i++) a.push(p.getX(ix[i]), p.getY(ix[i]), p.getZ(ix[i])); } tris = new Float32Array(a); }
  let z = -9; for (let i = 0; i < tris.length; i += 9) { const ax = tris[i], ay = tris[i + 1], bx = tris[i + 3], by = tris[i + 4], cx = tris[i + 6], cy = tris[i + 7], d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(d) < 1e-12) continue; const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / d, w = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / d; if (u < 0 || w < 0 || u + w > 1) continue; z = Math.max(z, tris[i + 2] + (tris[i + 5] - tris[i + 2]) * u + (tris[i + 8] - tris[i + 2]) * w); }
  return z; }; })();
const HOPT: Record<string, { n: number; seg: number; lump: number; seed: number }> = { "horse:body": { n: 2.3, seg: 34, lump: 0.006, seed: 7 }, "horse:neck": { n: 2.2, seg: 26, lump: 0.004, seed: 8 } };
/** the band sits low on the neck, higher at the back */
const bandU = (a: number) => 0.55 + 0.1 * Math.sin(a * D);
const BIB = { top: neck.P(bandU(270), 270 * D).y + 0.012, len: 0.44, nx: 8, ny: 11 };
const bibGrid = () => { const g = GRID; if (g.length) return g; const nx = BIB.nx * 2, ny = BIB.ny * 2; for (let i = 0; i <= nx; i++) { const s = (i / nx) * 2 - 1; const col: THREE.Vector3[] = []; let z = -9; for (let j = 0; j <= ny; j++) { const q = j / ny, w = 0.1 + 0.036 * smooth(q * 2.4), y = BIB.top - BIB.len * q - 0.02 * (1 - s * s) * q, x = s * w; let f = -9; for (let e = 0; e < 5 && f < -5; e++) f = frontZ(x * (1 - e * 0.06), y); z = Math.max(z - 0.007, f + 0.008 + 0.01 * smooth(q * 4)); col.push(v(x, y, z)); } g.push(col); }
  // smooth it like cloth, never closer than 14 mm to the coat; then a few soft folds
  for (let k = 0; k < 6; k++) { const o = g.map((c) => c.map((p) => p.z)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const a = o[Math.max(0, i - 1)][j], b = o[Math.min(nx, i + 1)][j], c = o[i][Math.max(0, j - 1)], d = o[i][Math.min(ny, j + 1)]; g[i][j].z = Math.max(o[i][j], (a + b + c + d) / 4); } }
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) g[i][j].z += (0.007 + 0.007 * Math.sin((i / nx) * 11 + 0.6)) * smooth((j / ny) * 1.6);
  return g; };
const GRID: THREE.Vector3[][] = [];
const bibN = (i: number, j: number) => { const g = bibGrid(), X = g.length - 1, Y = g[0].length - 1; return g[Math.min(X, i + 1)][j].clone().sub(g[Math.max(0, i - 1)][j]).cross(g[i][Math.max(0, j - 1)].clone().sub(g[i][Math.min(Y, j + 1)])).normalize(); };
const bibCells = (sum: number) => geo(`horse:bib${sum}`, () => {
  const pos: number[] = [], idx: number[] = []; const add = (i: number, j: number) => { const p = bibGrid()[i][j].clone().addScaledVector(bibN(i, j), 0.0035); pos.push(p.x, p.y, p.z); return pos.length / 3 - 1; };
  for (let a = 0; a < BIB.nx; a++) for (let b = 0; b < BIB.ny; b++) { if ((a % 2) + (b % 2) !== sum) continue; for (let i = a * 2; i < a * 2 + 2; i++) for (let j = b * 2; j < b * 2 + 2; j++) { const p = add(i, j), q = add(i + 1, j), r = add(i, j + 1), s = add(i + 1, j + 1); idx.push(p, r, q, q, r, s); } }
  return finish(pos, idx);
});
const finish = (pos: number[], idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere(); return g; };
const bibSlab = () => geo("horse:bibSlab", () => {
  const g = bibGrid(), X = g.length, Y = g[0].length, pos: number[] = [], idx: number[] = [];
  for (const off of [0, -0.008]) for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) { const p = g[i][j].clone().addScaledVector(bibN(i, j), off); pos.push(p.x, p.y, p.z); }
  const o = X * Y, at = (i: number, j: number) => i * Y + j;
  for (let i = 0; i < X - 1; i++) for (let j = 0; j < Y - 1; j++) { const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1), s = at(i + 1, j + 1); idx.push(p, r, q, q, r, s, o + p, o + q, o + r, o + q, o + s, o + r); }
  const wall = (a: number, b: number) => idx.push(a, b, o + a, b, o + b, o + a);
  for (let j = 0; j < Y - 1; j++) { wall(at(0, j + 1), at(0, j)); wall(at(X - 1, j), at(X - 1, j + 1)); } for (let i = 0; i < X - 1; i++) { wall(at(i, 0), at(i + 1, 0)); wall(at(i + 1, Y - 1), at(i, Y - 1)); }
  return lumpy(finish(pos, idx), 0, 1, 1);
});
const napkin = (): Part[] => {
  const pt = (a: number, l = 0.012): V3 => { const u = bandU(a); return neck.P(u, a * D).addScaledVector(neck.N(u, a * D), l).toArray() as V3; };
  const band = Array.from({ length: 25 }, (_, i) => pt(i * 15)), bn = Array.from({ length: 25 }, (_, i) => neck.N(bandU(i * 15), i * 15 * D).toArray() as V3), k = pt(28, 0.03), kn = neck.N(bandU(28), 28 * D), side = v(k[0], k[1], k[2]);
  const ear = (dx: V3, i: number): Part => { const e = side.clone().add(v(...dx)); return { bone: "neck", role: i ? "red" : "cloth", hull: 0.5, g: strand(`horse:knot${i}`, [side.toArray() as V3, side.clone().lerp(e, 0.5).addScaledVector(kn, 0.02).toArray() as V3, e.toArray() as V3], kn.toArray() as V3, [0.014, 0.04, 0.034], [0.012, 0.01, 0.006]) }; };
  return [
    { bone: "neck", role: "red", g: strand("horse:band", band, bn, [0.026, 0.026], [0.013, 0.013], 2, 10), hull: 0.5 },
    { bone: "neck", role: "red", g: sblob(0.03, 0.03, 0.026, 2.3, 0.05, 3, 16), m: T(...k), hull: 0.5 }, ear([0.045, 0.075, -0.05], 0), ear([0.04, -0.085, -0.03], 1),
    { bone: "bib", role: "cloth", g: bibSlab(), hull: 0.5 }, { bone: "bib", role: "pinkc", g: bibCells(1), hull: 0 }, { bone: "bib", role: "red", g: bibCells(2), hull: 0 },
  ];
};

// ---------------------------------------------------------------- the fork
const FORK = 0.24;
const forkParts = (bone: string): Part[] => {
  const P: Part[] = [], f = (x: number, y: number, z: number): V3 => [x, y, z];
  P.push({ bone, role: "steel", g: strand("horse:forkH", [f(0, 0, 0), f(0, 0.03, 0.001), f(0, 0.09, 0.002), f(0, 0.135, 0.004), f(0, 0.158, 0.006)], [0, 0, 1], [0.0085, 0.0095, 0.0058, 0.0056, 0.02], [0.0032, 0.0036, 0.003, 0.003, 0.003]), hull: 0.25 });
  P.push({ bone, role: "steel", g: rbox(0.047, 0.026, 0.007, 0.0034), m: T(0, 0.166, 0.006), hull: 0.25 });
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.0134; P.push({ bone, role: "steel", g: strand(`horse:tine${i}`, [f(x, 0.17, 0.006), f(x, 0.195, 0.0045), f(x, 0.22, 0.006), f(x, FORK - 0.002, 0.009)], [0, 0, 1], [0.0036, 0.0036, 0.0033, 0.0016], [0.003, 0.003, 0.0027, 0.0013]), hull: 0.25 }); }
  return P;
};
const ID: Bones = { f: new THREE.Matrix4() };
export const forkModel = () => bake("horse:forkAlone", () => forkParts("f"));
export const HoofFork: React.FC<{ matrix: THREE.Matrix4; color?: string; shadows?: boolean }> = ({ matrix, color = "#cfd5dc", shadows }) => <Print model={forkModel()} bones={ID} root={matrix} colors={{ steel: color }} line={0.008} mid={[0, 0.12, 0]} shadows={shadows} />;

// ---------------------------------------------------------------- parts
const LEG = { fa: 0.42, fc: 0.35, rt: 0.29, rs: 0.47, rc: 0.365 };
const parts = (): Part[] => {
  const P: Part[] = [], w = (a: number, b: number, L: number, s: number, cap = 0.9) => taper(a, b, L, 0.03, s, cap, 2.3);
  P.push({ bone: "body", role: "coat", g: loft("horse:body", BODY, 0.1, 0.09, HOPT["horse:body"]) }, { bone: "neck", role: "coat", g: loft("horse:neck", NECK, 0.05, 0.05, HOPT["horse:neck"]) });
  P.push({ bone: "head", role: "coat", g: loft("horse:head", HEAD, 0.05, 0.035, { n: 2.5, seg: 28, lump: 0.002, seed: 9 }) }, { bone: "jaw", role: "muzzle", g: loft("horse:jaw", JAW, 0.03, 0.026, { n: 2.4, seg: 22, lump: 0.002, seed: 10 }), hull: 0.5 });
  // the soft dark muzzle, the white blaze from the brow to the nose
  const mz = HEAD.slice(4).map((r): Ring => [r[0], r[1], r[2] + 0.004, r[3] + 0.004, r[4] + 0.004]); mz[0] = [-0.021, 0.425, 0.077, 0.06, 0.06]; mz[1] = [-0.022, 0.47, 0.084, 0.065, 0.062];
  P.push({ bone: "head", role: "muzzle", g: loft("horse:muzzle", mz, 0.004, 0.036, { n: 2.5, seg: 28, lump: 0.001, seed: 11 }), hull: 0 });
  P.push({ bone: "head", role: "blaze", g: decal("horse:blaze", head, 0.5, 90, 0.33, 34, 0.0055, (s) => (0.55 + 0.45 * smooth((0.1 - s) * 1.6) - 0.12 * smooth(s * 2)) * Math.min(1, Math.sqrt(Math.max(0, 1 - s * s)) * 1.6)), hull: 0 });
  P.push({ bone: "jaw", role: "mouth", g: sblob(0.044, 0.01, 0.15, 2.4, 0, 12, 18), m: T(0, -0.066, 0.36), hull: 0 }, { bone: "jaw", role: "teeth", g: rbox(0.07, 0.02, 0.022, 0.008), m: T(0, -0.055, 0.5), hull: 0.25 });
  P.push(...mane(), ...tail(), ...napkin(), ...forkParts("fork"));
  for (const [n, k] of SIDES) {
    // nostrils: a soft rim and a wide dark opening
    const at = mul(T(k * 0.051, 0.012, 0.548), Ry(k * 40), Rx(-28), Rz(k * -24));
    P.push({ bone: "head", role: "muzzle", g: sblob(0.031, 0.036, 0.017, 2.2, 0.03, 13, 18), m: at, hull: 0.5 }, { bone: "head", role: "ink", g: sblob(0.0165, 0.024, 0.008, 2.1, 0.03, 14, 14), m: at.clone().multiply(T(k * 0.003, -0.002, 0.0135)), hull: 0 });
    P.push(...eyeParts(n, "coat", [48, 48], [33, 37]), { bone: `eye${n}`, role: "coat", g: lidGeo(), m: mul(Rx(47), Rx(180), S(0.97)), hull: 0.25 });   // + a still lower lid: the eye closes in a soft line
    P.push({ bone: `lid${n}`, role: "ink", g: tubePath("horse:lash", Array.from({ length: 13 }, (_, i): V3 => { const a = (i - 6) * 14 * D; return [Math.sin(a) * 1.19, -0.02, Math.cos(a) * 1.19]; }), 0.075, 24), hull: 0 });
    P.push({ bone: `ear${n}`, role: "coat", g: strand("horse:ear", [[0, -0.025, 0], [0, 0.03, 0.004], [0, 0.085, 0.002], [0, 0.135, -0.004], [0, 0.17, -0.004]], [0, 0, 1], [0.024, 0.036, 0.039, 0.025, 0.004], [0.024, 0.022, 0.016, 0.01, 0.003], 4, 14) }, { bone: `ear${n}`, role: "earIn", g: strand("horse:earIn", [[0, 0.02, 0.022], [0, 0.06, 0.019], [0, 0.1, 0.011], [0, 0.138, 0.003]], [0, 0, 1], [0.009, 0.022, 0.019, 0.003], [0.006, 0.006, 0.006, 0.003]), hull: 0 });
    P.push({ bone: `sh${n}`, role: "coat", g: sblob(0.1, 0.2, 0.15, 2.2, 0.03, 15, 22), hull: 0 }, { bone: `fa${n}`, role: "coat", g: w(0.098, 0.06, LEG.fa, 20 + k) }, { bone: `fc${n}`, role: "coat", g: w(0.059, 0.046, LEG.fc, 22 + k) }, { bone: `fk${n}`, role: "coat", g: sblob(0.064, 0.066, 0.066, 2.3, 0.04, 24, 16), hull: 0.5 });
    P.push({ bone: `th${n}`, role: "coat", g: sblob(0.12, 0.25, 0.2, 2.2, 0.03, 16, 24), hull: 0 }, { bone: `rt${n}`, role: "coat", g: w(0.16, 0.13, LEG.rt, 26 + k) }, { bone: `rg${n}`, role: "coat", g: w(0.128, 0.058, LEG.rs, 28 + k) }, { bone: `rc${n}`, role: "coat", g: w(0.06, 0.047, LEG.rc, 30 + k) });
    for (const e of ["f", "r"]) {
      // foot bone: origin on the sole; the white sock and pastern run up to the fetlock at [0, 0.185, -0.055]
      P.push({ bone: `${e}s${n}`, role: "sock", g: w(0.0535, 0.0505, 0.15, 32 + k), hull: 0.5 }, { bone: `${e}p${n}`, role: "sock", g: w(0.054, 0.058, 0.115, 34 + k), m: limb(v(0, 0.185, -0.055), v(0, 0.085, -0.004), 0.115), hull: 0.5 });
      P.push({ bone: `${e}p${n}`, role: "hoof", g: lathe("horse:hoof", [[0, 0], [0.084, 0], [0.09, 0.008], [0.071, 0.082], [0.062, 0.096], [0, 0.098]], 1, 1.1, 30, 0.01, 5, 2.3) });
    }
  }
  P.push({ bone: "strap", role: "red", g: ring(0.0825, 0.0905, 0.03, 0.009, 0, 6, 2.3), hull: 0.5 }, { bone: "strap", role: "cloth", g: rbox(0.036, 0.038, 0.012, 0.005), m: T(0, 0, 0.1035), hull: 0.25 });
  return P;
};
export const horseModel = () => bake("horse", parts);

// ---------------------------------------------------------------- bones
type HorseIn = { t: number; look?: [number, number]; nod?: number; blink?: number; jaw?: number; ears?: number; napkin?: boolean; fork?: number; hoofUp?: number };
const HOOF0 = v(0.185, 0, -0.27), HOOF1 = v(0.265, 0.755, 0.262), HOOFC = v(0.27, 1.16, -0.26);
const FORK_AT = mul(T(0, 0.028, 0.0985), Rz(7), Rx(3));                                          // on the front of the hoof, under the strap
const headM = (look: [number, number], nod: number, t: number) => {
  const sway = 1.2 * Math.sin(t * 0.8), n = about(NECK_PIV, Ry(look[0] * 0.2 + 0.6 * Math.sin(t * 0.55)), Rx(nod * 0.22 - look[1] * 0.08 + 0.5 * Math.sin(t * 0.8)));
  return { neck: n, head: mul(n, T(...POLL), Ry(look[0] * 0.46), Rx(PITCH + nod * 0.78 - look[1] * 0.5 + sway), Rz(1.2 * Math.sin(t * 0.47))) };
};
export const horseBones = ({ t, look = [0, 0], nod = 0, blink, jaw = 0, ears = 0.4, napkin: nap = true, fork = 0, hoofUp = 0 }: HorseIn): Bones => {
  const B: Bones = {}, br = 1 + 0.008 * Math.sin(t * 1.6); B.body = about([0, 1.1, -0.8], S(br, 1 + (br - 1) * 0.6, 1));
  const h = headM(look, nod, t); B.neck = h.neck; B.head = h.head; B.jaw = mul(h.head, T(0, -0.075, 0.12), Rx(11 * jaw), T(0, 0.075, -0.12));
  if (nap) B.bib = about([0, BIB.top, 0.05], Ry(look[0] * 0.04), Rx(-0.8 + 0.8 * Math.sin(t * 1.6)));
  const lid = blink ?? autoBlink(t, 3, 3.1);
  for (const [n, k] of SIDES) {
    eyeBones(B, n, mul(h.head, T(k * EYE.at[0], EYE.at[1], EYE.at[2]), Ry(k * EYE.yaw), Rx(EYE.pitch)), EYE.r, [look[0] * 0.5 - k * 20, look[1] * 0.5 - 2 + nod * 0.4], lid, 42, 36, 30);
    const tw = 14 * Math.max(0, Math.sin(t * 0.9 + k * 1.4)) ** 16, e = Math.max(-1, Math.min(1, ears));
    B[`ear${n}`] = mul(h.head, T(k * 0.056, 0.062, -0.045), Rx(-44 + 16 * e), Rz(-k * (16 - 6 * e + tw * 0.4)), Ry(k * (26 - 18 * e + tw)));
    // front leg: elbow, knee (forward), fetlock above the hoof
    const up = n === "R" ? smooth(hoofUp) : 0, a = 1 - up, foot = v(0, 0, 0).addScaledVector(HOOF0, a * a).addScaledVector(HOOFC, 2 * a * up).addScaledVector(HOOF1, up * up); foot.x *= k;
    const tilt = 42 * Math.sin(up * Math.PI) * (1 - up * 0.3), F = mul(T(foot.x, foot.y, foot.z), Rx(tilt)); B[`fp${n}`] = F;
    const fet = v(0, 0.185, -0.055).applyMatrix4(F), el = v(k * (0.17 + 0.075 * up), 0.955 - 0.035 * up, -0.285 - 0.055 * up), d = fet.clone().sub(el), L = d.length(), A = LEG.fa, C = LEG.fc;
    const al = Math.min(A, (A * A - C * C + L * L) / (2 * L)), hh = Math.sqrt(Math.max(0, A * A - al * al)), dir = d.clone().divideScalar(L), fw = v(0, 0.25, 1).addScaledVector(dir, -v(0, 0.25, 1).dot(dir)).normalize(), kn = el.clone().addScaledVector(dir, al).addScaledVector(fw, hh);
    B[`fa${n}`] = limb(el, kn, A); B[`fc${n}`] = limb(kn, fet, C); B[`fk${n}`] = T(kn.x, kn.y, kn.z + 0.004); B[`fs${n}`] = limb(fet.clone().lerp(kn, 0.15 / C), fet, 0.15); B[`sh${n}`] = mul(T(k * (0.165 + 0.03 * up), 1.06, -0.27 - 0.02 * up), Rx(-14 * up));
    // hind leg: hip, stifle, hock, fetlock (its right one rests a little)
    const z = k > 0 ? -1.53 : -1.45, f = v(k * 0.185, 0, z); B[`rp${n}`] = T(f.x, f.y, f.z); const ff = v(0, 0.185, -0.055).add(f), hk = v(k * 0.183, 0.545, ff.z - 0.045), st = v(k * 0.185, 0.89, -1.31), hp = v(k * 0.16, 1.16, -1.42);
    B[`rt${n}`] = limb(hp, st, LEG.rt); B[`rg${n}`] = limb(st, hk, LEG.rs); B[`rc${n}`] = limb(hk, ff, LEG.rc); B[`rs${n}`] = limb(ff.clone().lerp(hk, 0.15 / LEG.rc), ff, 0.15); B[`th${n}`] = mul(T(k * 0.185, 1.08, -1.38), Rx(-8));
  }
  B.tail = mul(T(0, 1.32, -1.69), Rz(5 * Math.sin(t * 1.1)), Ry(6 * Math.sin(t * 1.1 - 0.6)));
  B.strap = fork > 0.01 ? mul(B.fpR, T(0, 0.052, 0)) : HIDE;
  B.fork = fork > 0.01 ? mul(B.fpR, FORK_AT, T(0, -0.1 * (1 - smooth(fork)), 0), S(0.3 + 0.7 * smooth(fork))) : HIDE;
  return B;
};
const at = (m: THREE.Matrix4, p: V3) => v(...p).applyMatrix4(m).toArray() as V3;
/** the point between the eyes / the sole on the table / the tips of the tines, in horse space (look [0, 0], nod 0, t 0) */
export const HORSE_EYES: V3 = at(headM([0, 0], 0, 0).head, [0, EYE.at[1], EYE.at[2]]);
export const HORSE_HOOF_UP: V3 = [-HOOF1.x, HOOF1.y, HOOF1.z];
export const HORSE_FORK_UP: V3 = at(mul(T(...HORSE_HOOF_UP), FORK_AT), [0, FORK, 0.008]);

export const horseColors = (color: string): Record<string, string> => ({ coat: color, muzzle: mixHex(color, "#3a2a28", 0.55), blaze: "#fbf1de", sock: "#f4e8d3", hoof: "#5a463c", mane: "#4a2b1e", mane2: "#64402c", earIn: mixHex(color, "#e8a890", 0.6), white: "#fffaf0", iris: "#6a3f24", ink: INK, mouth: "#8a3d38", teeth: "#fbf3dd", cloth: "#fdf7ea", red: "#cf3b30", pinkc: "#ea9a8c", steel: "#cfd5dc" });
export type HorseProps = HorseIn & { position?: V3; rotationY?: number; scale?: number; color?: string; shadows?: boolean };
export const Horse: React.FC<HorseProps> = ({ position, rotationY, scale, color = "#b56f41", shadows, ...p }) => {
  const nap = p.napkin ?? true, all = horseModel(), model = nap ? all : all.filter((m) => m.bone !== "bib" && !(m.bone === "neck" && (m.role === "red" || m.role === "cloth")));
  return <Print model={model} bones={horseBones(p)} root={place(position, rotationY, scale)} colors={horseColors(color)} line={0.0165} mid={[0, 1.5, 0]} shadows={shadows} />;
};
