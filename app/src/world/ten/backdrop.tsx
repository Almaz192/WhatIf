// What If 04 "Ten Million": the WORLD AROUND the main street (owner, draft 1: "the right side is an empty blue void",
// "the far end of the street is a pit", floating canopies, one repeated tree). Rendered inside <MainStreet> (town.tsx),
// so every town shot (s4 arrival, s5, s6) gets it. Real metres, y up, +x east; the main street runs along x (town.tsx).
//   - TERRAIN: one ground mesh (grass PBR + vertex tints) out to ~1 km: lawns in town, a patchwork of fields outside,
//     low wooded hills from ~500 m that open into a shallow valley along the road. Road strips are cut 0.4 m down so
//     the asphalt boxes sit on them (never coplanar with the grass).
//   - STREETS: two cross streets through the main street (CROSS), residential streets behind both shop rows (z = +-46,
//     +-100) and back lanes, the main road running on east out of town (the arrival road runs west, arrival.tsx).
//   - HOUSES: ~150 gabled houses (1-2 storeys, gable to the street or ridge along it, porches, garages, chimneys,
//     varied paint and roofs), corner buildings at both ends of the main street, a white church with a spire at the
//     east end, a water tower, farms with red barns and silos out in the fields.
//   - TREES (backdropTrees.tsx): yard and street trees in town, the arrival road's trees, hedgerows and woods.
// The haze comes from the scene fog of <TownLight> (town.tsx): the far hills fade into the sky's horizon colour.
// Everything NOINK, merged / instanced, built once per page (memo).
import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { usePBR } from "../../engine/assets";
import { fbm, memo, rng, smooth } from "../util";
import { box, mergeParts, Parts, PartsMesh, useTownMats, P2 } from "./townKit";
import { BackTrees, Sp, TreeI } from "./backdropTrees";

export type Rect = { x0: number; x1: number; z0: number; z1: number };
/** cross streets through the main street (x ranges); the main street's sidewalks are cut there (town.tsx) */
export const CROSS: P2[] = [[-84, -76], [72, 80]];
const GY = -0.06, LOW = -0.4, ROAD_TOP = -0.15;
const RES_Z = [46, 100], RES_HALF = 3.5, RES_X: P2 = [-300, 380], CROSS_Z = 103.5;
const LANES: P2[] = [[-33.5, -26.5], [20.5, 27.5]];   // back lanes between the residential streets (behind the shops)
const inR = (r: Rect, x: number, z: number, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
const overlap = (a: Rect, b: Rect, m = 0) => a.x0 - m < b.x1 && a.x1 + m > b.x0 && a.z0 - m < b.z1 && a.z1 + m > b.z0;

/** every strip of road (for the terrain cut and for keeping houses / trees off the asphalt) */
export const ROADS: Rect[] = (() => {
  const out: Rect[] = [{ x0: -1000, x1: 1000, z0: -6.4, z1: 6.4 }];
  for (const [a, b] of CROSS) out.push({ x0: a, x1: b, z0: -CROSS_Z, z1: CROSS_Z });
  for (const c of RES_Z) for (const s of [-1, 1]) out.push({ x0: RES_X[0], x1: RES_X[1], z0: s * c - RES_HALF, z1: s * c + RES_HALF });
  for (const [a, b] of LANES) { out.push({ x0: a, x1: b, z0: 42.5, z1: CROSS_Z }); out.push({ x0: a, x1: b, z0: -CROSS_Z, z1: -42.5 }); }
  return out;
})();
const onRoad = (x: number, z: number, m = 0) => ROADS.some((r) => inR(r, x, z, m));

// ---------------------------------------------------------------- terrain
const FLAT = { x0: -470, x1: 500, z: 290 };
/** ground height at (x, z) (no road cut): flat in and around town, rolling fields, hills from ~500 m, a valley along the road */
export function groundY(x: number, z: number) {
  const dx = Math.max(FLAT.x0 - x, x - FLAT.x1, 0), dz = Math.max(Math.abs(z) - FLAT.z, 0), d = Math.hypot(dx, dz);
  const valley = smooth(16, 190, Math.abs(z));
  const hills = smooth(0, 380, d) * (20 + 34 * (fbm(x / 280, z / 280, 3, 5) * 0.5 + 0.5));
  const roll = smooth(0, 150, d) * 2.2 * fbm(x / 110, z / 110, 2, 9);
  return GY + valley * Math.max(0, hills + roll);
}
const woods = (x: number, z: number) => fbm(x / 230, z / 230, 3, 17);
const RESID = (x: number, z: number) => x > RES_X[0] - 20 && x < RES_X[1] + 20 && Math.abs(z) < 125;
/** the grass tint: lawns in town, fields (pasture, hay, wheat, ploughed) outside, darker under the woods */
const FIELD_T = ["#e2ecc8", "#cfe0b0", "#f4e9b0", "#ffe6a0", "#e8d6b4", "#d8e6b8", "#f0eec0"].map((h) => new THREE.Color(h));
function tintAt(x: number, z: number, out: THREE.Color) {
  const n = fbm(x / 23, z / 23, 2, 3) * 0.06;
  if (RESID(x, z) || Math.abs(z) < 16) return out.set("#f2f6e6").multiplyScalar(1 + n);
  const fx = Math.floor((x + 37) / 130), fz = Math.floor((z + 11) / 105);
  const h = Math.abs(Math.sin(fx * 12.9898 + fz * 78.233) * 43758.5453) % 1;
  out.copy(FIELD_T[Math.floor(h * FIELD_T.length)]).multiplyScalar(1 + n * 1.5);
  const w = smooth(-0.05, 0.25, woods(x, z));
  return out.lerp(new THREE.Color("#a8b890"), w * 0.7);
}
const terrainGeo = () => memo("ten:bd:terrain", () => {
  const lines = (lo: number, hi: number, step: number, edges: number[][]) => {
    const s = new Set<number>();
    for (let v = lo; v <= hi + 1e-6; v += step) s.add(Math.round(v * 1000) / 1000);
    for (const [a, b] of edges) { for (const v of [a - 0.02, a, b, b + 0.02]) if (v > lo && v < hi) s.add(Math.round(v * 1000) / 1000); }
    return [...s].sort((a, b) => a - b);
  };
  const xs = lines(-1000, 1000, 10, ROADS.map((r) => [r.x0, r.x1]));
  const zs = lines(-950, 950, 10, ROADS.map((r) => [r.z0, r.z1]));
  const nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], k = j * nx + i;
    const y = onRoad(x, z) ? LOW : groundY(x, z);
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    tintAt(x, z, c); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    uv[k * 2] = x / 4; uv[k * 2 + 1] = z / 4;
  }
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;
    idx.push(a, cc, b, b, cc, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
});

// ---------------------------------------------------------------- streets outside the main street
const roadParts = () => memo("ten:bd:roads", () => {
  const P: Parts = {};
  const Y: P2 = [-0.5, ROAD_TOP];
  // the main road on east out of town: asphalt, gravel shoulders, centre and edge lines (lines stop where they would shimmer)
  box(P, "asphalt", [95, 1000], Y, [-5, 5], 6);
  for (const s of [-1, 1]) box(P, "gravel", [95, 1000], [-0.45, -0.17], s < 0 ? [-6.4, -5] : [5, 6.4], 2);
  for (const z of [-0.13, 0.03]) box(P, "lineYellow", [95, 420], [ROAD_TOP, ROAD_TOP + 0.008], [z, z + 0.1]);
  for (const s of [-1, 1]) box(P, "lineWhite", [95, 420], [ROAD_TOP, ROAD_TOP + 0.008], [s * 4.65 - 0.06, s * 4.65 + 0.06]);
  // cross streets (from the main street's asphalt edge out), back lanes
  for (const [a, b] of CROSS) { box(P, "asphalt", [a, b], Y, [5, CROSS_Z], 6); box(P, "asphalt", [a, b], Y, [-CROSS_Z, -5], 6); }
  for (const [a, b] of LANES) { box(P, "asphalt", [a, b], Y, [42.5, CROSS_Z], 6); box(P, "asphalt", [a, b], Y, [-CROSS_Z, -42.5], 6); }
  // residential streets along x, cut where a cross street / lane already covers the crossing (no overlapping tops)
  const cuts = [...CROSS, ...LANES].sort((p, q) => p[0] - q[0]);
  for (const c of RES_Z) for (const s of [-1, 1]) {
    let x = RES_X[0];
    for (const [a, b] of cuts) { if (a > x) box(P, "asphalt", [x, a], Y, [s * c - RES_HALF, s * c + RES_HALF].sort((p, q) => p - q) as P2, 6); x = b; }
    box(P, "asphalt", [x, RES_X[1]], Y, [s * c - RES_HALF, s * c + RES_HALF].sort((p, q) => p - q) as P2, 6);
  }
  return mergeParts(P);
});

// ---------------------------------------------------------------- coloured box geometry (houses, landmarks)
type CG = THREE.BufferGeometry[];
const C = (hex: string) => new THREE.Color(hex);
function colorize(g: THREE.BufferGeometry, col: THREE.Color) {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (!["position", "normal"].includes(k)) o.deleteAttribute(k);
  const a = new Float32Array(o.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; }
  o.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return o;
}
const cbox = (out: CG, col: THREE.Color, x: P2, y: P2, z: P2) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]); g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  out.push(colorize(g, col));
};
const ccyl = (out: CG, col: THREE.Color, c: P2, y: P2, r0: number, r1 = r0, seg = 12) => {
  const g = new THREE.CylinderGeometry(r1, r0, y[1] - y[0], seg); g.translate(c[0], (y[0] + y[1]) / 2, c[1]); out.push(colorize(g, col));
};
/** a triangle list with outward-facing winding (hint: a point inside the solid) */
function solid(out: CG, col: THREE.Color, tris: THREE.Vector3[][], inside: THREE.Vector3) {
  const pos: number[] = [];
  for (const [a, b, c] of tris) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const ctr = a.clone().add(b).add(c).multiplyScalar(1 / 3);
    const flip = n.dot(ctr.sub(inside)) < 0;
    for (const v of flip ? [a, c, b] : [a, b, c]) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  out.push(colorize(g, col));
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** the gable prism on top of a w x d body (ridge along x, eaves at y = h0, ridge rh higher, front at z = 0) */
function gable(out: CG, col: THREE.Color, w: number, d: number, h0: number, rh: number) {
  const a = w / 2, zr = -d / 2, top = h0 + rh;
  solid(out, col, [
    [V(-a, h0, 0), V(-a, h0, -d), V(-a, top, zr)], [V(a, h0, 0), V(a, h0, -d), V(a, top, zr)],
    [V(-a, h0, 0), V(a, h0, 0), V(a, top, zr)], [V(-a, h0, 0), V(a, top, zr), V(-a, top, zr)],
    [V(-a, h0, -d), V(a, h0, -d), V(a, top, zr)], [V(-a, h0, -d), V(a, top, zr), V(-a, top, zr)],
  ], V(0, h0 + rh * 0.3, zr));
}
/** a roof slab lying 3 cm above a sloped face (eave point E, up-slope unit u, outward unit n) */
function slab(out: CG, col: THREE.Color, E: THREE.Vector3, u: THREE.Vector3, n: THREE.Vector3, w: number, len: number, ov: number, th = 0.14) {
  const g = new THREE.BoxGeometry(w, th, len + ov + 0.1);
  const x = V(1, 0, 0), m = new THREE.Matrix4().makeBasis(x, n, x.clone().cross(n));
  g.applyMatrix4(m);
  const c = E.clone().addScaledVector(u, (len - ov + 0.1) / 2).addScaledVector(n, 0.03 + th / 2);
  g.translate(c.x, c.y, c.z);
  out.push(colorize(g, col));
}
function roofOn(out: CG, col: THREE.Color, w: number, d: number, h0: number, rh: number, ov = 0.45) {
  const L = Math.hypot(d / 2, rh);
  const uf = V(0, rh, -d / 2).divideScalar(L), nf = V(0, d / 2, rh).divideScalar(L);
  const ub = V(0, rh, d / 2).divideScalar(L), nb = V(0, d / 2, -rh).divideScalar(L);
  slab(out, col, V(0, h0, 0), uf, nf, w + 0.7, L, ov);
  slab(out, col, V(0, h0, -d), ub, nb, w + 0.7, L, ov);
}
/** windows and a door on a wall: face 0 = front (z = 0, +z), 1 = back (z = -d, -z), 2 = +x end, 3 = -x end */
function wallOpenings(out: CG, w: number, d: number, face: number, rows: number[], glass: THREE.Color, trim: THREE.Color, door?: THREE.Color, r?: () => number) {
  const len = face < 2 ? w : d, n = Math.max(1, Math.floor((len - 1.2) / 2.5));
  const put = (u: number, y: P2, hw: number, col: THREE.Color, proud: number) => {
    // u along the wall (centred), proud = how far out of the wall
    if (face === 0) cbox(out, col, [u - hw, u + hw], y, [0, proud]);
    else if (face === 1) cbox(out, col, [-u - hw, -u + hw], y, [-d - proud, -d]);
    else if (face === 2) cbox(out, col, [w / 2, w / 2 + proud], y, [-d / 2 + u - hw, -d / 2 + u + hw]);
    else cbox(out, col, [-w / 2 - proud, -w / 2], y, [-d / 2 - u - hw, -d / 2 - u + hw]);
  };
  const doorAt = door ? (n > 2 ? 0 : (len / 2 - 1.3) * (r && r() > 0.5 ? 1 : -1) * 0.6) : null;
  for (let k = 0; k < rows.length; k++) for (let i = 0; i < n; i++) {
    const u = -len / 2 + (len * (i + 0.5)) / n;
    if (k === 0 && doorAt !== null && Math.abs(u - doorAt) < 1.2) continue;
    const y0 = rows[k];
    put(u, [y0 - 0.08, y0 + 1.48], 0.62, trim, 0.04);
    put(u, [y0, y0 + 1.4], 0.53, glass, 0.06);
    put(u, [y0 + 0.66, y0 + 0.74], 0.53, trim, 0.08);
  }
  if (door && doorAt !== null) {
    put(doorAt, [0, 2.25], 0.6, trim, 0.04);
    put(doorAt, [0.02, 2.15], 0.5, door, 0.07);
  }
}

// ---------------------------------------------------------------- houses
const WALLS = ["#efebe2", "#e8dcbc", "#ead592", "#a9bcc8", "#adb898", "#9a5142", "#ddb7a4", "#c4c2b8", "#f2efe8", "#c9d2c4", "#b88a5e", "#e6e0cf"];
const ROOFS = ["#4a4d52", "#5b4535", "#3e4552", "#59604f", "#7a3d30", "#6a6660", "#3b3b3d"];
const DOORS = ["#7b2a26", "#2f4f45", "#28466a", "#3b2c22", "#c8641e", "#efebe2"];
const GLASS = C("#56626b"), TRIM = C("#f1eee6");
type House = { x: number; zf: number; face: 1 | -1; w: number; d: number; st: 1 | 2; gable: boolean; seed: number; along: number; deep: number };
function houseGeo(out: CG, h: House) {
  const r = rng(h.seed);
  const wall = C(WALLS[Math.floor(r() * WALLS.length)]).multiplyScalar(0.94 + r() * 0.1);
  const roof = C(ROOFS[Math.floor(r() * ROOFS.length)]), door = C(DOORS[Math.floor(r() * DOORS.length)]);
  const P: CG = [];
  const { w, d, st } = h, h0 = st === 2 ? 5.7 : 3.05, rh = (d / 2) * (0.62 + r() * 0.35);
  // canonical: front wall z = 0, ridge along x; with gable=true the door is on the +x gable end
  cbox(P, wall, [-w / 2, w / 2], [-0.25, h0], [-d, 0]);
  cbox(P, C("#8d877c"), [-w / 2 - 0.06, w / 2 + 0.06], [-0.25, 0.45], [-d - 0.06, 0.06]);   // foundation
  gable(P, wall, w, d, h0, rh);
  roofOn(P, roof, w, d, h0, rh);
  const rows = st === 2 ? [0.95, 3.75] : [0.9];
  const front = h.gable ? 2 : 0;
  for (const f of [0, 1, 2, 3]) wallOpenings(P, w, d, f, f === front ? rows : f < 2 ? rows : rows.slice(0, 1), GLASS, TRIM, f === front ? door : undefined, r);
  if (h.gable) cbox(P, TRIM, [w / 2, w / 2 + 0.05], [h0 + rh * 0.35, h0 + rh * 0.35 + 0.9], [-d / 2 - 0.4, -d / 2 + 0.4]);   // attic vent
  // porch along the door wall (half the houses)
  if (r() > 0.5) {
    const pc = C("#e9e5da");
    if (!h.gable) {
      const pw = Math.min(w - 1, 4 + r() * 4), px = (r() - 0.5) * (w - pw) * 0.5;
      cbox(P, C("#a09a8e"), [px - pw / 2, px + pw / 2], [-0.25, 0.42], [0.06, 2.2]);
      for (const sx of [-1, 1]) cbox(P, pc, [px + sx * (pw / 2 - 0.25) - 0.09, px + sx * (pw / 2 - 0.25) + 0.09], [0.42, 2.7], [1.9, 2.08]);
      cbox(P, roof, [px - pw / 2 - 0.15, px + pw / 2 + 0.15], [2.7, 2.86], [0.1, 2.35]);
    } else {
      const pw = Math.min(d - 1, 4 + r() * 3);
      cbox(P, C("#a09a8e"), [w / 2 + 0.06, w / 2 + 2.2], [-0.25, 0.42], [-d / 2 - pw / 2, -d / 2 + pw / 2]);
      for (const sz of [-1, 1]) cbox(P, pc, [w / 2 + 1.9, w / 2 + 2.08], [0.42, 2.7], [-d / 2 + sz * (pw / 2 - 0.25) - 0.09, -d / 2 + sz * (pw / 2 - 0.25) + 0.09]);
      cbox(P, roof, [w / 2 + 0.1, w / 2 + 2.35], [2.7, 2.86], [-d / 2 - pw / 2 - 0.15, -d / 2 + pw / 2 + 0.15]);
    }
  }
  if (r() > 0.45) { const cx = (r() - 0.5) * w * 0.6, cz = -d * (0.25 + r() * 0.2); cbox(P, C("#8a4a3a"), [cx - 0.35, cx + 0.35], [h0 + rh * 0.4, h0 + rh + 0.9], [cz - 0.35, cz + 0.35]); }
  // a garage beside the house (flat roof), on the side away from nothing in particular
  if (r() > 0.6 && !h.gable) {
    const s = r() > 0.5 ? 1 : -1, gx0 = s > 0 ? w / 2 + 0.02 : -w / 2 - 3.6, gx1 = gx0 + 3.58;
    cbox(P, wall, [gx0, gx1], [-0.25, 2.7], [-6.2, -0.4]);
    cbox(P, roof, [gx0 - 0.1, gx1 + 0.1], [2.7, 2.86], [-6.3, -0.3]);
    cbox(P, TRIM, [gx0 + 0.35, gx1 - 0.35], [0, 2.25], [-0.4, -0.35]);
  }
  // into place: (gable: turn the +x end to face +z, centred, front at z = 0) then face the street and move to the lot
  const m = new THREE.Matrix4();
  if (h.gable) m.makeTranslation(-d / 2, 0, -w / 2).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
  m.premultiply(new THREE.Matrix4().makeTranslation(h.x, 0, h.zf).multiply(new THREE.Matrix4().makeRotationY(h.face > 0 ? 0 : Math.PI)));
  for (const g of P) { g.applyMatrix4(m); out.push(g); }
}
/** a house's footprint (world rect) */
const foot = (h: House): Rect => {
  const zz = h.face > 0 ? [h.zf - h.deep, h.zf + 2.4] : [h.zf - 2.4, h.zf + h.deep];
  return { x0: h.x - h.along / 2 - 0.5, x1: h.x + h.along / 2 + 0.5, z0: zz[0], z1: zz[1] };
};
const mkHouse = (x: number, zf: number, face: 1 | -1, seed: number, o: Partial<House> = {}): House => {
  const r = rng(seed);
  const st: 1 | 2 = r() > 0.55 ? 2 : 1, gableF = r() > 0.6;
  const w = gableF ? 6.5 + r() * 2.5 : 8.5 + r() * 4, d = gableF ? 9 + r() * 3 : 7 + r() * 2;
  const h: House = { x, zf, face, w, d, st, gable: gableF, seed, along: 0, deep: 0, ...o };
  h.along = (h.gable ? h.d : h.w) + (h.gable ? 2.4 : 7.5); h.deep = (h.gable ? h.w : h.d) + 0.3;
  return h;
};

/** the town's houses (lots along the residential streets, the road east, the main street's ends, farms west) */
export const houses = (): House[] => memo("ten:bd:houses", () => {
  const out: House[] = [], r = rng(5);
  const fits = (h: House) => { const f = foot(h); return !ROADS.some((q) => overlap(q, f, 0.8)) && !out.some((o) => overlap(foot(o), f, 1.2)) && !overlap(f, { x0: -96, x1: 96, z0: -23.6, z1: 23.6 }, 0) && !overlap(f, CHURCH_FOOT, 2); };
  const row = (x0: number, x1: number, zf: number, face: 1 | -1) => {
    let x = x0 + r() * 6;
    while (x < x1) {
      const h = mkHouse(x, zf + face * -(r() * 1.5), face, Math.floor(r() * 1e6));
      if (h.deep > 9.5 && Math.abs(zf) < 40) { h.d = Math.min(h.d, 8.2); h.w = Math.min(h.w, 8.2); h.deep = (h.gable ? h.w : h.d) + 0.3; h.along = (h.gable ? h.d : h.w) + (h.gable ? 2.4 : 7.5); }
      if (fits(h)) { out.push(h); x += h.along / 2 + 4 + r() * 6; } else x += 3;
      x += h.along / 2;
    }
  };
  // the corner lots at both ends of the main street (facing it), then the residential rows
  for (const [x, s] of [[-89.5, 1], [-89.5, -1], [-71, 1], [-71, -1], [64.5, 1], [64.5, -1], [88, -1]] as [number, 1 | -1][]) {
    const h = mkHouse(x, s * 11.8, (s > 0 ? -1 : 1) as 1 | -1, 900 + Math.round(x * 3 + s));
    h.gable = true; h.w = 7.2; h.d = 9.5; h.along = h.d + 2.4; h.deep = h.w + 0.3;
    out.push(h);
  }
  for (const c of RES_Z) for (const s of [-1, 1] as (1 | -1)[]) {
    row(RES_X[0] + 8, RES_X[1] - 8, s * (c - RES_HALF - 5), s);          // near side: front toward the street (away from main st)
    row(RES_X[0] + 8, RES_X[1] - 8, s * (c + RES_HALF + 5), (-s) as 1 | -1);
  }
  for (const s of [-1, 1] as (1 | -1)[]) row(100, 470, s * 15.5, (-s) as 1 | -1);
  // farmhouses along the road west of town
  for (const [x, z] of [[-150, 48], [-215, -52], [-290, 58], [-365, -44], [-430, 62]] as P2[]) out.push(mkHouse(x, z, (z > 0 ? -1 : 1) as 1 | -1, 700 + Math.round(-x)));
  return out;
});

// ---------------------------------------------------------------- landmarks
/** the white church at the east end of the main street (south side), its spire seen down the street */
const CHURCH = { x0: 83, x1: 93, z0: 14.5, z1: 33, wallH: 7.2 };
const CHURCH_FOOT: Rect = { x0: 82, x1: 94.5, z0: 10.5, z1: 34 };
function churchGeo(out: CG) {
  const W = C("#f3f0e8"), R = C("#454a52"), G = C("#4a5560"), D = C("#5a3226");
  const { x0, x1, z0, z1, wallH } = CHURCH, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2;
  const P: CG = [];
  // nave: canonical (front z = 0, ridge along x) turned so its gable end faces the street (-z)
  cbox(P, W, [-d / 2, d / 2], [-0.3, wallH], [-w, 0]);
  gable(P, W, d, w, wallH, w * 0.62);
  roofOn(P, R, d, w, wallH, w * 0.62, 0.5);
  for (const f of [0, 1]) for (let i = 0; i < 4; i++) {
    const u = -d / 2 + (d * (i + 0.5)) / 4 + 1.2;
    if (u > d / 2 - 1.5) continue;
    if (f === 0) { cbox(P, TRIM, [u - 0.75, u + 0.75], [1.6, 5.7], [0, 0.04]); cbox(P, G, [u - 0.6, u + 0.6], [1.75, 5.55], [0, 0.07]); }
    else { cbox(P, TRIM, [u - 0.75, u + 0.75], [1.6, 5.7], [-w - 0.04, -w]); cbox(P, G, [u - 0.6, u + 0.6], [1.75, 5.55], [-w - 0.07, -w]); }
  }
  const m = new THREE.Matrix4().makeTranslation(cx, 0, (z0 + z1) / 2).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, w / 2));
  for (const g of P) { g.applyMatrix4(m); out.push(g); }
  // the tower in front (on the street side): square shaft, belfry with dark louvres, a tall four-sided spire
  const tz0 = z0 - 4, tz1 = z0 + 0.4, tx0 = cx - 2.2, tx1 = cx + 2.2;
  cbox(out, W, [tx0, tx1], [-0.3, 13.5], [tz0, tz1]);
  cbox(out, TRIM, [tx0 - 0.15, tx1 + 0.15], [13.5, 13.8], [tz0 - 0.15, tz1 + 0.15]);
  cbox(out, W, [tx0 + 0.2, tx1 - 0.2], [13.8, 17.4], [tz0 + 0.2, tz1 - 0.2]);
  for (const s of [-1, 1]) {
    cbox(out, G, [cx - 0.8, cx + 0.8], [14.4, 16.8], s < 0 ? [tz0 + 0.14, tz0 + 0.2] : [tz1 - 0.2, tz1 - 0.14]);
    cbox(out, G, s < 0 ? [tx0 + 0.14, tx0 + 0.2] : [tx1 - 0.2, tx1 - 0.14], [14.4, 16.8], [(tz0 + tz1) / 2 - 0.8, (tz0 + tz1) / 2 + 0.8]);
  }
  cbox(out, TRIM, [tx0 + 0.05, tx1 - 0.05], [17.4, 17.7], [tz0 + 0.05, tz1 - 0.05]);
  const sp = new THREE.ConeGeometry(2.0 * Math.SQRT2 * 0.92, 12.5, 4); sp.rotateY(Math.PI / 4); sp.translate(cx, 17.7 + 6.25, (tz0 + tz1) / 2); out.push(colorize(sp, R));
  const ball = new THREE.SphereGeometry(0.28, 10, 8); ball.translate(cx, 30.35, (tz0 + tz1) / 2); out.push(colorize(ball, C("#c9a54a")));
  // doors and windows on the tower front, steps
  cbox(out, TRIM, [cx - 1.0, cx + 1.0], [0, 3.6], [tz0 - 0.04, tz0]); cbox(out, D, [cx - 0.85, cx + 0.85], [0.02, 3.45], [tz0 - 0.07, tz0]);
  cbox(out, TRIM, [cx - 0.6, cx + 0.6], [6.5, 9.8], [tz0 - 0.04, tz0]); cbox(out, G, [cx - 0.48, cx + 0.48], [6.62, 9.68], [tz0 - 0.07, tz0]);
  cbox(out, C("#b4aea2"), [cx - 1.6, cx + 1.6], [-0.3, 0.2], [tz0 - 1.4, tz0]);
  cbox(out, C("#b4aea2"), [cx - 1.6, cx + 1.6], [-0.3, 0.4], [tz0 - 0.7, tz0]);
}
/** the water tower north-east of town (pale steel, four legs, a balcony ring) */
const TOWER = { x: 185, z: -34 };
function towerGeo(out: CG) {
  const S = C("#d4d6d0"), L = C("#9a9c96"), { x, z } = TOWER;
  for (const [dx, dz] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) ccyl(out, L, [x + dx, z + dz], [-0.3, 27], 0.42, 0.34, 10);
  for (const y of [9, 18]) for (const [a, b] of [[[-3.4, -3.4], [3.4, -3.4]], [[3.4, -3.4], [3.4, 3.4]], [[3.4, 3.4], [-3.4, 3.4]], [[-3.4, 3.4], [-3.4, -3.4]]] as P2[][]) {
    const g = new THREE.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.3, 0.35, 0.35);
    g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate(x + (a[0] + b[0]) / 2, y, z + (a[1] + b[1]) / 2); out.push(colorize(g, L));
  }
  ccyl(out, L, [x, z], [26.6, 27.0], 7.6, 7.6, 32);
  ccyl(out, S, [x, z], [27, 35.5], 6.8, 6.8, 32);
  const bot = new THREE.SphereGeometry(6.8, 32, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bot.scale(1, 0.32, 1); bot.translate(x, 27.05, z); out.push(colorize(bot, S));
  const roof = new THREE.ConeGeometry(7.1, 3.8, 32); roof.translate(x, 35.5 + 1.9, z); out.push(colorize(roof, S));
  const ball = new THREE.SphereGeometry(0.45, 10, 8); ball.translate(x, 39.5, z); out.push(colorize(ball, S));
}
/** red barns with grey roofs and silos out in the fields */
const FARMS: [number, number, number][] = [[-150, 78, 0.2], [-300, 95, -0.3], [-420, -130, 0.1], [470, 150, 0.4], [560, -160, -0.2], [300, 205, 0.0], [-60, 230, 0.3], [140, -210, -0.1]];
function barnGeo(out: CG, x: number, z: number, yaw: number, seed: number) {
  const r = rng(seed), red = C(r() > 0.3 ? "#8b3a2e" : "#a8a090"), roof = C("#5a5c5e"), P: CG = [];
  const w = 11 + r() * 4, d = 16 + r() * 6, h0 = 5.2;
  cbox(P, red, [-w / 2, w / 2], [-0.3, h0], [-d, 0]);
  gable(P, red, w, d, h0, w * 0.45);
  roofOn(P, roof, w, d, h0, w * 0.45, 0.4);
  cbox(P, TRIM, [-2.2, 2.2], [0, 4.0], [0, 0.04]); cbox(P, red.clone().multiplyScalar(0.8), [-2.0, 2.0], [0.02, 3.85], [0, 0.07]);
  const m = new THREE.Matrix4().makeTranslation(x, groundY(x, z), z).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 + yaw));
  for (const g of P) { g.applyMatrix4(m); out.push(g); }
  const sx = x + Math.cos(yaw) * (w / 2 + 4), sz = z - Math.sin(yaw) * (w / 2 + 4), y0 = groundY(sx, sz);
  ccyl(out, C("#b9b5aa"), [sx, sz], [y0 - 0.3, y0 + 13], 2.7, 2.7, 18);
  const dome = new THREE.SphereGeometry(2.75, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(sx, y0 + 13, sz); out.push(colorize(dome, C("#8d9196")));
}
const buildingsGeo = () => memo("ten:bd:buildings", () => {
  const out: CG = [];
  for (const h of houses()) houseGeo(out, h);
  churchGeo(out); towerGeo(out);
  FARMS.forEach(([x, z, yaw], i) => barnGeo(out, x, z, yaw, 400 + i));
  return mergeGeometries(out, false)!;
});

// ---------------------------------------------------------------- trees
export const treesBD = (): TreeI[] => memo("ten:bd:trees", () => {
  const out: TreeI[] = [], r = rng(808);
  const cell = 6, grid = new Map<string, TreeI[]>();
  const R0: Record<Sp, number> = { 0: 3.7, 1: 1.8, 2: 3.1, 3: 2.4 };
  const houseR = houses().map(foot);
  const shops: Rect = { x0: -66.5, x1: 58.5, z0: -23.2, z1: 23.2 }, walks: Rect = { x0: -96, x1: 96, z0: -9.8, z1: 9.8 };
  const pick = (u: number): Sp => (u < 0.46 ? 0 : u < 0.62 ? 1 : u < 0.8 ? 2 : 3);
  const tryAdd = (x: number, z: number, sp: Sp, s: number, far: boolean, spacing = 0.75) => {
    const rad = R0[sp] * s;
    if (onRoad(x, z, far ? 3 : 1.2)) return false;
    if (houseR.some((f) => inR(f, x, z, rad + 0.4))) return false;
    if (inR(shops, x, z, rad + 0.4) || inR(walks, x, z, rad * 0.5)) return false;
    if (inR(CHURCH_FOOT, x, z, rad + 1)) return false;
    if (Math.hypot(x - TOWER.x, z - TOWER.z) < rad + 8) return false;
    if (FARMS.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < rad + 16)) return false;
    if (Math.abs(x + 100) < 9 && z > 3 && z < 16) return false;                       // the welcome sign
    if (x < -95 && z > 6 && z < 13 + rad && x > -460) return false;                  // the wires along the arrival road
    const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const t of grid.get(`${gx + i}:${gz + j}`) ?? []) {
      if (Math.hypot(t.x - x, t.z - z) < (R0[t.sp] * t.s + rad) * spacing) return false;
    }
    const t: TreeI = { x, y: groundY(x, z) - 0.15, z, s, sy: 0.88 + r() * 0.26, yaw: r() * Math.PI * 2, sp, far, tint: r(), seed: Math.floor(r() * 1e9) };
    out.push(t);
    const k = `${gx}:${gz}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(t);
    return true;
  };
  // the arrival road (west of town): mixed roadside trees, then the residential streets' trees and yards
  for (let x = -104; x > -470; x -= 7 + r() * 9) {
    for (const s of [-1, 1]) if (r() > 0.25) tryAdd(x + r() * 3, s > 0 ? 18 + r() * 14 : -15.5 - r() * 16, pick(r()), 0.8 + r() * 0.55, false);
  }
  // a line of poplars and birches in the yards right behind both shop rows (their tops show over the roofs)
  for (const s of [-1, 1]) for (let x = -64 + r() * 4; x < 57; x += 7 + r() * 7) if (r() > 0.15) tryAdd(x, s * (25.7 + r() * 0.5), r() < 0.65 ? 1 : 3, 0.85 + r() * 0.3, false);
  for (const c of RES_Z) for (const s of [-1, 1]) for (const side of [-1, 1]) for (let x = RES_X[0]; x < RES_X[1]; x += 11 + r() * 7) {
    if (r() < 0.35) continue;
    tryAdd(x, s * (c + side * (RES_HALF + 2.2 + r() * 1.2)), r() < 0.7 ? 0 : pick(r()), 0.75 + r() * 0.5, false);
  }
  for (let i = 0; i < 2600; i++) {
    const x = RES_X[0] - 15 + r() * (RES_X[1] - RES_X[0] + 120), z = (r() > 0.5 ? 1 : -1) * (12 + r() * 118);
    if (r() < 0.25) continue;
    tryAdd(x, z, pick(r()), 0.7 + r() * 0.6, false);
  }
  // near the town ends and around the church
  for (let i = 0; i < 160; i++) tryAdd(-140 + r() * 60, (r() - 0.5) * 120, pick(r()), 0.8 + r() * 0.6, false);
  for (let i = 0; i < 260; i++) { const e = r() > 0.5; tryAdd(e ? 56 + r() * 50 : -100 + r() * 36, (r() > 0.5 ? 1 : -1) * (10 + r() * 34), pick(r()), 0.85 + r() * 0.55, false); }
  // farmland: hedgerows on field edges, copses, woods on the hills (far LOD)
  for (let x = -1000; x < 1000; x += 13) for (let z = -950; z < 950; z += 13) {
    const jx = x + r() * 9, jz = z + r() * 9;
    if (RESID(jx, jz)) continue;
    const dd = Math.hypot(jx + 50, jz);
    if (dd > 1050) continue;
    const w = woods(jx, jz), edge = ((jx + 37) % 130 + 130) % 130 < 7 || ((jz + 11) % 105 + 105) % 105 < 7;
    const p = w > 0.08 ? 0.85 : edge ? 0.4 : 0.015;
    if (r() > p) continue;
    const near = dd < 260;
    tryAdd(jx, jz, r() < 0.28 ? 2 : r() < 0.85 ? 0 : 1, (near ? 0.85 : 1.1) + r() * 0.6, !near, 0.6);
  }
  return out;
});

// ---------------------------------------------------------------- <TownBackdrop>
const backMats = () => memo("ten:bd:mats", () => ({
  build: new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.88 }),
  gravel: new THREE.MeshStandardMaterial({ color: "#8f8676", roughness: 1 }),
}));
const useGround = () => {
  const grass = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", roughness: "ten/grass004/roughness.jpg", repeat: [1, 1], color: "#c9d6a8" });
  return grass ? memo("ten:bd:ground", () => { const m = grass.clone(); m.vertexColors = true; m.color.set("#9dbb6a"); m.envMapIntensity = 0.3; m.roughnessMap = null; m.roughness = 1; return m; }) : null;
};
/** the town's surroundings: terrain, outer streets, houses, church, water tower, farms, trees */
export const TownBackdrop: React.FC<{ trees?: boolean }> = ({ trees = true }) => {
  const M = useTownMats();
  const ground = useGround();
  if (!M || !ground) return null;
  const bm = backMats();
  return (
    <>
      <mesh geometry={terrainGeo()} material={ground} receiveShadow layers={NOINK} frustumCulled={false} />
      <PartsMesh parts={roadParts()} mats={M} extra={{ gravel: bm.gravel }} />
      <mesh geometry={buildingsGeo()} material={bm.build} castShadow receiveShadow layers={NOINK} frustumCulled={false} />
      {trees ? <BackTrees trees={treesBD()} id="town" /> : null}
    </>
  );
};
