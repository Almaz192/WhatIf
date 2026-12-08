// What If 03 "Last Human": city geometry (agent B). Buildings are merged per 320 m chunk (frustum + shadow culling
// per chunk), with per-vertex facade data for the shader in cityMats.tsx: aU (metres along the face from its left
// edge, seen from outside), aB (seed, style, face kind, face width), aG (ground-floor h, floor h, roof h, cell w),
// aW (window w, window h, sill). Built once per page (module cache) and shared by every shot and canvas.
import * as THREE from "three";
import { CITY, cityPlan, Bldg, KIND, STYLE } from "./cityLayout";
import { memo, V3 } from "../util";

type Acc = { pos: number[]; nrm: number[]; u: number[]; b: number[]; g: number[]; w: number[]; idx: number[] };
const acc = (): Acc => ({ pos: [], nrm: [], u: [], b: [], g: [], w: [], idx: [] });

type FaceData = { seed: number; style: number; kind: number; W: number; gH: number; fH: number; h: number; cw: number; ww: number; wh: number; sill: number };
function pushV(A: Acc, p: V3, n: V3, u: number, d: FaceData) {
  A.pos.push(p[0], p[1], p[2]); A.nrm.push(n[0], n[1], n[2]); A.u.push(u);
  A.b.push(d.seed, d.style, d.kind, d.W); A.g.push(d.gH, d.fH, d.h, d.cw); A.w.push(d.ww, d.wh, d.sill);
}
/** vertical face: outward normal n (horizontal unit), left edge L (seen from outside), width W, y0..y1, u from u0 */
function vface(A: Acc, n: V3, L: V3, W: number, y0: number, y1: number, d: FaceData, u0 = 0) {
  if (W <= 1e-4 || y1 - y0 <= 1e-4) return;
  const T: V3 = [n[2], 0, -n[0]];
  const i = A.pos.length / 3;
  pushV(A, [L[0], y0, L[2]], n, u0, d);
  pushV(A, [L[0] + T[0] * W, y0, L[2] + T[2] * W], n, u0 + W, d);
  pushV(A, [L[0] + T[0] * W, y1, L[2] + T[2] * W], n, u0 + W, d);
  pushV(A, [L[0], y1, L[2]], n, u0, d);
  A.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
/** horizontal face facing up (or down with up = false) */
function hface(A: Acc, x0: number, x1: number, z0: number, z1: number, y: number, d: FaceData, up = true) {
  if (x1 - x0 <= 1e-4 || z1 - z0 <= 1e-4) return;
  const n: V3 = [0, up ? 1 : -1, 0], i = A.pos.length / 3;
  pushV(A, [x0, y, z0], n, 0, d); pushV(A, [x0, y, z1], n, 0, d); pushV(A, [x1, y, z1], n, 0, d); pushV(A, [x1, y, z0], n, 0, d);
  if (up) A.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); else A.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
}
/** the 4 side faces of a box [x0,x1]x[z0,z1] from y0 to y1: north, south, west, east (outward) */
const SIDES = (x0: number, x1: number, z0: number, z1: number) => [
  { n: [0, 0, -1] as V3, L: [x1, 0, z0] as V3, W: x1 - x0 },   // north (-z)
  { n: [0, 0, 1] as V3, L: [x0, 0, z1] as V3, W: x1 - x0 },    // south (+z)
  { n: [-1, 0, 0] as V3, L: [x0, 0, z0] as V3, W: z1 - z0 },   // west (-x)
  { n: [1, 0, 0] as V3, L: [x1, 0, z1] as V3, W: z1 - z0 },    // east (+x)
];

/** all faces of one building into an accumulator */
export function emitBuilding(A: Acc, b: Bldg) {
  const base = { seed: b.seed, style: b.style, gH: b.gH, fH: b.fH, h: b.h, cw: b.cw, ww: b.ww, wh: b.wh, sill: b.sill };
  SIDES(b.x0, b.x1, b.z0, b.z1).forEach((s, k) => {
    const kind = b.party[k] ? KIND.party : b.street[k] ? KIND.shop : KIND.facade;
    vface(A, s.n, s.L, s.W, 0, b.h, { ...base, kind, W: s.W });
  });
  const roof = { ...base, kind: KIND.roof, W: 0 };
  hface(A, b.x0, b.x1, b.z0, b.z1, b.h, roof);
  if (b.parapet > 0) {
    const t = 0.28, top = b.h + b.parapet, pk = { ...base, kind: KIND.parapet, W: 0 };
    SIDES(b.x0, b.x1, b.z0, b.z1).forEach((s) => vface(A, s.n, s.L, s.W, b.h, top, { ...pk, W: s.W }));
    // inner faces (facing the roof) and the coping on top
    SIDES(b.x0 + t, b.x1 - t, b.z0 + t, b.z1 - t).forEach((s) => {
      // flipped face (seen from the roof): its left edge is the outward face's right end
      const T: V3 = [s.n[2], 0, -s.n[0]];
      const n: V3 = [-s.n[0], 0, -s.n[2]];
      vface(A, n, [s.L[0] + T[0] * s.W, 0, s.L[2] + T[2] * s.W], s.W, b.h, top, { ...pk, W: s.W });
    });
    hface(A, b.x0, b.x1, b.z0, b.z0 + t, top, pk); hface(A, b.x0, b.x1, b.z1 - t, b.z1, top, pk);
    hface(A, b.x0, b.x0 + t, b.z0 + t, b.z1 - t, top, pk); hface(A, b.x1 - t, b.x1, b.z0 + t, b.z1 - t, top, pk);
  }
  for (const x of b.boxes) {
    const bk = { ...base, kind: KIND.box, h: x.h };
    SIDES(x.x0, x.x1, x.z0, x.z1).forEach((s) => vface(A, s.n, s.L, s.W, b.h, x.h, { ...bk, W: s.W }));
    hface(A, x.x0, x.x1, x.z0, x.z1, x.h, { ...bk, kind: KIND.roof, W: 0 });
  }
}

export function toGeometry(A: Acc) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(A.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(A.nrm, 3));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(A.u, 1));
  g.setAttribute("aB", new THREE.Float32BufferAttribute(A.b, 4));
  g.setAttribute("aG", new THREE.Float32BufferAttribute(A.g, 4));
  g.setAttribute("aW", new THREE.Float32BufferAttribute(A.w, 3));
  g.setIndex(A.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(A.idx, 1) : new THREE.Uint16BufferAttribute(A.idx, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

/** building chunks (the home house excluded: cityHomeGeo) */
export const cityChunks = () => memo("last-city-chunks", () => {
  const plan = cityPlan(), C = 320, map = new Map<string, Acc>();
  for (const b of plan.bldgs) {
    if (b.home) continue;
    const key = `${Math.floor((b.x0 + b.x1) / 2 / C)},${Math.floor((b.z0 + b.z1) / 2 / C)}`;
    let A = map.get(key);
    if (!A) { A = acc(); map.set(key, A); }
    emitBuilding(A, b);
  }
  return [...map.values()].map(toGeometry);
});
/** his house on its own (hidden for the view from inside his flat) */
export const cityHomeGeo = () => memo("last-city-home", () => {
  const A = acc();
  emitBuilding(A, cityPlan().bldgs.find((b) => b.home)!);
  return toGeometry(A);
});

// ---------------------------------------------------------------- ground: one road plane + raised sidewalk slabs
/** the road plane: a big square at y = 0 (the ground shader draws roads, markings, far paving) */
export const roadGeo = () => memo("last-road", () => {
  const R = CITY.FAR * CITY.P + 400;
  const g = new THREE.PlaneGeometry(2 * R, 2 * R, 1, 1);
  g.rotateX(-Math.PI / 2);
  return g;
});
/** sidewalk slabs (block + 4 m sidewalk, rounded curb corners, 0.15 m high) of the inner blocks, merged */
export const slabGeo = () => memo("last-slabs", () => {
  const { P, CURB } = CITY, r = 3, s = new THREE.Shape(), a = 34;
  s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.absarc(a - r, -a + r, r, -Math.PI / 2, 0, false);
  s.lineTo(a, a - r); s.absarc(a - r, a - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, a); s.absarc(-a + r, a - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-a, -a + r); s.absarc(-a + r, -a + r, r, Math.PI, Math.PI * 1.5, false);
  const one = new THREE.ExtrudeGeometry(s, { depth: CURB, bevelEnabled: false, curveSegments: 6 });
  one.rotateX(-Math.PI / 2);            // shape xy -> xz, extrusion along +y
  const geos: THREE.BufferGeometry[] = [];
  const N = 12;                          // slabs out to +-12 blocks (beyond that the road plane paints the sidewalks)
  for (let j = -N; j < N; j++) for (let i = -N; i < N; i++) {
    const g = one.clone();
    g.translate(i * P + 40, 0, j * P + 40);
    geos.push(g);
  }
  const pos: number[] = [], nrm: number[] = [];
  for (const g of geos) {
    const ng = g.index ? g.toNonIndexed() : g;
    pos.push(...(ng.attributes.position.array as Float32Array)); nrm.push(...(ng.attributes.normal.array as Float32Array));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  out.computeBoundingSphere();
  return out;
});

// ---------------------------------------------------------------- street furniture
type Part = { g: THREE.BufferGeometry; e: number };
function mergeParts(parts: Part[]) {
  const pos: number[] = [], nrm: number[] = [], em: number[] = [];
  for (const { g, e } of parts) {
    const ng = g.index ? g.toNonIndexed() : g;
    const p = ng.attributes.position.array as Float32Array, n = ng.attributes.normal.array as Float32Array;
    pos.push(...p); nrm.push(...n);
    for (let k = 0; k < p.length / 3; k++) em.push(e);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute("aE", new THREE.Float32BufferAttribute(em, 1));
  out.computeBoundingSphere();
  return out;
}
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
  g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g;
};
/** street lamp: 8 m galvanised pole, arm toward local +x, flat LED head; aE = 1 on the lens */
export const lampGeo = () => memo("last-lamp", () => mergeParts([
  { g: at(new THREE.CylinderGeometry(0.17, 0.19, 0.55, 10), 0, 0.275, 0), e: 0 },
  { g: at(new THREE.CylinderGeometry(0.055, 0.095, 8.0, 10), 0, 4.0, 0), e: 0 },
  { g: at(new THREE.CylinderGeometry(0.04, 0.05, 1.75, 6), 0.82, 7.98, 0, 0, 0, -1.38), e: 0 },
  { g: at(new THREE.BoxGeometry(0.78, 0.13, 0.32), 1.86, 8.12, 0, 0, 0, 0.05), e: 0 },
  { g: at(new THREE.BoxGeometry(0.62, 0.025, 0.24), 1.87, 8.045, 0, 0, 0, 0.05), e: 1 },
]));
/** traffic signal on a 4 m pole: head faces local +z; aE 1 red, 2 amber, 3 green lens */
export const signalGeo = () => memo("last-signal", () => {
  const parts: Part[] = [
    { g: at(new THREE.CylinderGeometry(0.075, 0.09, 4.1, 10), 0, 2.05, 0), e: 0 },
    { g: at(new THREE.CylinderGeometry(0.15, 0.17, 0.3, 10), 0, 0.15, 0), e: 0 },
    { g: at(new THREE.BoxGeometry(0.36, 1.0, 0.26), 0, 3.42, 0.2), e: 0 },
    { g: at(new THREE.BoxGeometry(0.56, 1.2, 0.03), 0, 3.42, 0.06), e: 0 },      // back plate
    { g: at(new THREE.BoxGeometry(0.12, 0.08, 0.2), 0, 3.42, 0.04), e: 0 },      // bracket
  ];
  [3.75, 3.42, 3.09].forEach((y, k) => {
    parts.push({ g: at(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 16), 0, y, 0.335, Math.PI / 2), e: k + 1 });
    parts.push({ g: at(new THREE.CylinderGeometry(0.135, 0.135, 0.2, 12, 1, true, -Math.PI / 2, Math.PI), 0, y + 0.02, 0.43, Math.PI / 2), e: 0 });
  });
  return mergeParts(parts);
});

export type Inst = { p: V3; ry: number };
/** lamp positions: each block owns 2 lamps per side on its own sidewalk (curb edge), heads over the road */
export const lampSpots = (n = 12) => memo(`last-lamps-${n}`, () => {
  const out: Inst[] = [], P = CITY.P, off = CITY.ROAD + 0.55;
  for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) {
    const x0 = i * P, z0 = j * P;
    for (const t of [22, 58]) {
      out.push({ p: [x0 + t, CITY.CURB, z0 + off], ry: Math.PI / 2 });          // north side of the block, arm to -z
      out.push({ p: [x0 + t, CITY.CURB, z0 + P - off], ry: -Math.PI / 2 });    // south side, arm to +z
      out.push({ p: [x0 + off, CITY.CURB, z0 + t], ry: Math.PI });             // west side, arm to -x
      out.push({ p: [x0 + P - off, CITY.CURB, z0 + t], ry: 0 });               // east side, arm to +x
    }
  }
  return out;
});
/** traffic signals at the intersections within n blocks: 4 corner poles, each facing the traffic it serves */
export const signalSpots = (n = 4) => memo(`last-signals-${n}`, () => {
  const out: Inst[] = [], c = CITY.ROAD + 1.0;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const x = i * CITY.P, z = j * CITY.P;
    out.push({ p: [x + c, CITY.CURB, z + c], ry: 0 });              // SE corner faces +z (northbound traffic)
    out.push({ p: [x - c, CITY.CURB, z + c], ry: -Math.PI / 2 });   // SW faces -x (eastbound)
    out.push({ p: [x - c, CITY.CURB, z - c], ry: Math.PI });        // NW faces -z (southbound)
    out.push({ p: [x + c, CITY.CURB, z - c], ry: Math.PI / 2 });    // NE faces +x (westbound)
  }
  return out;
});
export { STYLE };
