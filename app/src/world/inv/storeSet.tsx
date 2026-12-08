// What If 02 "Invisible", segment 3 (agent C): the static night convenience store, real metres (storeLayout.ts).
// Room shell (vinyl tile floor, plaster walls with a teal band, acoustic ceiling with fluorescent troffers), three
// double-sided gondolas, a snack wall, a row of glowing drink fridges, the till counter with a side counter, the gum
// wall behind the till with a small night window and a neon cup sign, the glass storefront (the sliding doors are a
// prop, storeProps.tsx) and the sidewalk outside with the window light spilling onto it.
// All packaging comes from the MADE-UP product atlas (storeTex.ts). Everything is NOINK, static, built once per page
// (memo) and shared by every shot. Walls / ceiling do not cast shadows (the key light stands in for the ceiling
// panels and, outside, for the light spilling through the glass); shelves, counter, mullions do.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { usePBR } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { STORE } from "./storeLayout";
import { ATLAS_N, ceilingTexture, floorTexture, neonCupTexture, nightTexture, openNeonTexture, productAtlas, signTexture, stripTexture } from "./storeTex";

type Parts = Record<string, THREE.BufferGeometry[]>;
/** world-space box-projected UVs (metres / scale) so tiled textures keep one size on every face */
function worldUV(g: THREE.BufferGeometry, scale = 1) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = u / scale; uv[i * 2 + 1] = v / scale;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(g.index ? g.toNonIndexed() : g); };
/** axis-aligned box from ranges */
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(Math.max(1e-3, x[1] - x[0]), Math.max(1e-3, y[1] - y[0]), Math.max(1e-3, z[1] - z[0]));
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const UVS: Record<string, number> = { wall: 2.0, floor: 1.2, ceil: 1.2, side: 2.5, out: 2.4, strip: 0 };
const merge = (P: Parts) => {
  const out: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) {
    const s = UVS[k];
    const clean = gs.map((g) => {
      for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal" && !(s === 0 && a === "uv")) g.deleteAttribute(a);
      return s === 0 ? g : worldUV(g, s ?? 1);
    });
    out[k] = mergeGeometries(clean, false)!;
  }
  return out;
};

// ---------------------------------------------------------------- products (instanced, atlas cells)
type Kind = "bag" | "box" | "small" | "can" | "bottle" | "jug" | "cup";
const ROWS: Record<Kind, number[]> = { bag: [0, 1], box: [2], small: [3], can: [4], bottle: [5], jug: [6], cup: [7] };
const DIMS: Record<Kind, [number, number, number]> = {
  bag: [0.21, 0.29, 0.09], box: [0.19, 0.28, 0.07], small: [0.075, 0.1, 0.03], can: [0.066, 0.122, 0.066],
  bottle: [0.072, 0.25, 0.072], jug: [0.12, 0.26, 0.08], cup: [0.1, 0.1, 0.1],
};
const SHAPE: Record<Kind, "box" | "bag" | "cyl" | "bottle"> = { bag: "bag", box: "box", small: "box", can: "cyl", bottle: "bottle", jug: "box", cup: "cyl" };
type Inst = { m: THREE.Matrix4; cell: [number, number] };
type Insts = Record<"box" | "bag" | "cyl" | "bottle", Inst[]>;

/** unit box, bottom at y = 0: the front (+z) shows the whole cell, other faces the cell's plain corner */
const boxGeo = () => memo("inv:store:g:box", () => {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) if (Math.floor(i / 4) !== 4) uv.setXY(i, 0.03 + 0.06 * (uv.getX(i)), 0.92 + 0.06 * uv.getY(i));
  return g;
});
/** a chip bag: a pillow (front / back bulge), crimped top and bottom; bottom at y = 0 */
const bagGeo = () => memo("inv:store:g:bag", () => {
  const g = new THREE.SphereGeometry(0.5, 16, 14);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2;
    const sx = Math.sign(x) * Math.pow(Math.abs(x), 0.35), sy = Math.sign(y) * Math.pow(Math.abs(y), 0.25);
    const bul = (1 - Math.abs(sy) ** 4) * (1 - Math.abs(sx) ** 6);
    p.setXYZ(i, sx * 0.5, sy * 0.5 + 0.5, z * 0.5 * bul);
    uv.setXY(i, sx * 0.5 + 0.5, sy * 0.5 + 0.5);
    if (z < 0) uv.setX(i, 0.5 - sx * 0.5);
  }
  g.computeVertexNormals();
  return g;
});
/** a can / cup: cylinder, bottom at y = 0, the label mirrored round the back */
const cylGeo = () => memo("inv:store:g:cyl", () => {
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 18, 1, false); g.translate(0, 0.5, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(n.getY(i)) > 0.5) { uv.setXY(i, 0.06, 0.95); continue; }
    const u = uv.getX(i); uv.setX(i, Math.abs(((u + 0.25) % 1) * 2 - 1) * 0.98 + 0.01);
  }
  return g;
});
/** a bottle (lathe): body, shoulder, neck, cap; v along the height, label mirrored round the back */
const bottleGeo = () => memo("inv:store:g:bottle", () => {
  const prof: [number, number][] = [[0.001, 0], [0.46, 0], [0.5, 0.04], [0.5, 0.6], [0.42, 0.7], [0.2, 0.82], [0.18, 0.9], [0.22, 0.91], [0.22, 1.0], [0.001, 1.0]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), y = p.getY(i);
    uv.setXY(i, Math.abs(((u + 0.25) % 1) * 2 - 1) * 0.98 + 0.01, Math.min(0.99, Math.max(0.01, y)));
  }
  g.computeVertexNormals();
  return g;
});

/** atlas material: per-instance cell (aCell = cell origin in uv), slight inset against mip bleeding */
function atlasMaterial(o: { roughness: number; metalness?: number }) {
  const m = new THREE.MeshStandardMaterial({ map: productAtlas(), roughness: o.roughness, metalness: o.metalness ?? 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aCell;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n vMapUv = aCell + (0.01 + vMapUv * 0.98) / ${ATLAS_N.toFixed(1)};`);
  };
  m.customProgramCacheKey = () => "inv-atlas";
  return m;
}

/** fill one shelf: products stand on y, their fronts face `face` (+1 = +z / +x side), running along the axis */
function fillShelf(I: Insts, r: () => number, o: { axis: "x" | "z"; a0: number; a1: number; c: number; face: 1 | -1; y: number; depth: number; kinds: Kind[]; maxH?: number }) {
  let a = o.a0 + 0.02;
  while (a < o.a1 - 0.05) {
    const kind = o.kinds[Math.floor(r() * o.kinds.length)];
    const [w0, h0, d0] = DIMS[kind];
    const s = 0.92 + r() * 0.16, w = w0 * s, h = Math.min(o.maxH ?? 9, h0 * s), d = d0 * s;
    const rows = ROWS[kind], cell: [number, number] = [Math.floor(r() * ATLAS_N) / ATLAS_N, 1 - (rows[Math.floor(r() * rows.length)] + 1) / ATLAS_N];
    const n = 2 + Math.floor(r() * 3), deep = Math.max(1, Math.min(3, Math.floor(o.depth / (d + 0.01))));
    const gap = kind === "small" ? 0.006 : 0.012;
    for (let k = 0; k < n && a + w < o.a1; k++) {
      for (let j = 0; j < deep; j++) {
        if (r() < 0.12 && j === 0 && deep > 1) continue;            // an item missing at the front: a sold gap
        const front = o.c + o.face * (o.depth - d / 2 - 0.01 - j * (d + 0.01));
        const yaw = (o.axis === "x" ? (o.face > 0 ? 0 : Math.PI) : (o.face > 0 ? Math.PI / 2 : -Math.PI / 2)) + (r() - 0.5) * 0.08;
        const pos = o.axis === "x" ? new THREE.Vector3(a + w / 2, o.y, front) : new THREE.Vector3(front, o.y, a + w / 2);
        const m = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(w, h, d));
        I[SHAPE[kind]].push({ m, cell });
      }
      a += w + gap;
    }
    a += 0.01 + r() * 0.02;
  }
}

/** shelf unit parts along an axis: uprights, shelves (with price strips), back panel */
type ShelfRun = { axis: "x" | "z"; a0: number; a1: number; c: number; face: 1 | -1; depth: number; levels: number[]; top: number };
function shelfParts(P: Parts, S: ShelfRun) {
  const { axis, a0, a1, c, face, depth } = S;
  const A = (a: [number, number], y: [number, number], d: [number, number]) => (axis === "x" ? box(P, "shelf", a, y, d) : box(P, "shelf", d, y, a));
  const dd = (d0: number, d1: number): [number, number] => (face > 0 ? [c + d0, c + d1] : [c - d1, c - d0]);
  for (const y of S.levels) {
    A([a0, a1], [y - 0.025, y], dd(0, depth));
    const g = new THREE.PlaneGeometry(a1 - a0, 0.04);
    if (axis === "x") { if (face < 0) g.rotateY(Math.PI); g.translate((a0 + a1) / 2, y - 0.012, c + face * (depth + 0.002)); }
    else { g.rotateY(face > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(c + face * (depth + 0.002), y - 0.012, (a0 + a1) / 2); }
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (a1 - a0) / 2.0);
    add(P, "strip", g);
  }
  for (let a = a0; a <= a1 + 1e-6; a += (a1 - a0) / Math.max(1, Math.round((a1 - a0) / 1.25))) A([a - 0.02, a + 0.02], [0, S.top], dd(0, depth));
  A([a0, a1], [0, 0.1], dd(0.02, depth - 0.01));   // kick plate
}

type Built = { parts: Record<string, THREE.BufferGeometry>; insts: Insts };
function build(): Built {
  const P: Parts = {}, I: Insts = { box: [], bag: [], cyl: [], bottle: [] }, r = rng(17), S = STORE;
  const [X0, X1, Z0, Z1, H] = [S.x0, S.x1, S.z0, S.z1, S.h];
  // ---- shell
  box(P, "floor", [X0, X1], [-0.02, 0], [Z0, Z1]);
  box(P, "ceil", [X0, X1], [H, H + 0.02], [Z0, Z1]);
  box(P, "wall", [X0 - 0.1, X0], [0, H], [Z0, Z1]);
  box(P, "wall", [X1, X1 + 0.1], [0, H], [Z0, Z1]);
  // back wall around the night window
  const bw = S.backWindow;
  box(P, "wall", [X0, bw.x[0]], [0, H], [Z0 - 0.1, Z0]);
  box(P, "wall", [bw.x[1], X1], [0, H], [Z0 - 0.1, Z0]);
  box(P, "wall", [bw.x[0], bw.x[1]], [0, bw.y[0]], [Z0 - 0.1, Z0]);
  box(P, "wall", [bw.x[0], bw.x[1]], [bw.y[1], H], [Z0 - 0.1, Z0]);
  box(P, "frame", [bw.x[0] - 0.04, bw.x[1] + 0.04], [bw.y[0] - 0.04, bw.y[0]], [Z0 - 0.02, Z0 + 0.03]);
  box(P, "frame", [bw.x[0] - 0.04, bw.x[1] + 0.04], [bw.y[1], bw.y[1] + 0.04], [Z0 - 0.02, Z0 + 0.03]);
  box(P, "frame", [bw.x[0] - 0.04, bw.x[0]], [bw.y[0], bw.y[1]], [Z0 - 0.02, Z0 + 0.03]);
  box(P, "frame", [bw.x[1], bw.x[1] + 0.04], [bw.y[0], bw.y[1]], [Z0 - 0.02, Z0 + 0.03]);
  // teal band + baseboards
  box(P, "band", [X0 + 0.001, X0 + 0.012], [2.2, 2.34], [Z0, Z1]);
  box(P, "band", [X1 - 0.012, X1 - 0.001], [2.2, 2.34], [Z0, Z1]);
  box(P, "base", [X0, X0 + 0.015], [0, 0.1], [Z0, Z1]);
  box(P, "base", [X1 - 0.015, X1], [0, 0.1], [Z0, Z1]);
  // ceiling troffers: rows along z over the aisles
  for (const x of [-3.5, -1.0, 1.6, 3.6]) for (let z = Z0 + 0.9; z < Z1 - 0.6; z += 2.4) {
    box(P, "trofFrame", [x - 0.33, x + 0.33], [H - 0.02, H], [z - 0.63, z + 0.63]);
    box(P, "trof", [x - 0.3, x + 0.3], [H - 0.025, H - 0.02], [z - 0.6, z + 0.6]);
  }
  // ---- storefront (z = Z1): kick wall, glass panes between mullions, header; doors are a prop
  const D = S.doors, gy = S.glass.y, dx0 = D.x - D.w / 2 - 0.06, dx1 = D.x + D.w / 2 + 0.06;
  box(P, "kick", [X0, dx0], [0, gy[0]], [Z1, Z1 + 0.14]);
  box(P, "kick", [dx1, X1], [0, gy[0]], [Z1, Z1 + 0.14]);
  box(P, "wall", [X0, X1], [gy[1], H], [Z1, Z1 + 0.14]);
  box(P, "facade", [X0 - 0.1, X1 + 0.1], [gy[1], H + 0.6], [Z1 + 0.14, Z1 + 0.2]);
  for (const x of [X0 + 0.02, -3.0, -2.15, dx0, dx1, 0.9, 2.3, 3.6, X1 - 0.02]) box(P, "mullion", [x - 0.035, x + 0.035], [0, gy[1]], [Z1 + 0.02, Z1 + 0.12]);
  box(P, "mullion", [X0, X1], [gy[0] - 0.04, gy[0]], [Z1 + 0.02, Z1 + 0.12]);
  box(P, "mullion", [X0, X1], [gy[1], gy[1] + 0.06], [Z1 + 0.02, Z1 + 0.12]);
  box(P, "mullion", [dx0, dx1], [D.h, D.h + 0.22], [Z1 - 0.06, Z1 + 0.12]);     // door header + track
  for (const [a, b] of [[X0, dx0], [dx1, X1]] as [number, number][]) box(P, "glass", [a, b], [gy[0], gy[1]], [Z1 + 0.065, Z1 + 0.075]);
  box(P, "glass", [dx0, dx1], [D.h + 0.22, gy[1]], [Z1 + 0.065, Z1 + 0.075]);
  // entrance mat
  box(P, "mat", [D.x - 0.9, D.x + 0.9], [0, 0.012], [Z1 - 1.3, Z1 - 0.05]);
  // outside: sidewalk, curb, a strip of road; the window light pool is a decal (Store)
  box(P, "out", [X0 - 6, X1 + 6], [-0.06, -0.02], [Z1 + 0.2, Z1 + 4.2]);
  box(P, "curb", [X0 - 6, X1 + 6], [-0.18, -0.02], [Z1 + 4.2, Z1 + 4.4]);
  box(P, "road", [X0 - 6, X1 + 6], [-0.2, -0.18], [Z1 + 4.4, Z1 + 14]);
  box(P, "facade", [X0 - 6, X0 - 0.1], [-0.02, H + 0.6], [Z1 + 0.14, Z1 + 0.2]);
  box(P, "facade", [X1 + 0.1, X1 + 6], [-0.02, H + 0.6], [Z1 + 0.14, Z1 + 0.2]);

  // ---- gondolas: double-sided, products on both faces
  const levels = [0.12, 0.5, 0.86, 1.22];
  for (const gd of S.gondolas) {
    box(P, "peg", [gd.x - 0.02, gd.x + 0.02], [0.1, S.gh], [S.gz[0], S.gz[1]]);
    for (const face of [-1, 1] as const) {
      shelfParts(P, { axis: "z", a0: S.gz[0], a1: S.gz[1], c: gd.x + face * 0.02, face, depth: gd.w - 0.02, levels, top: S.gh });
      levels.forEach((y, li) => fillShelf(I, r, { axis: "z", a0: S.gz[0], a1: S.gz[1], c: gd.x + face * 0.02, face, y, depth: gd.w - 0.04, maxH: li === 3 ? 0.3 : 0.33,
        kinds: li === 0 ? ["jug", "box", "bag"] : li === 1 ? ["box", "bag", "cup"] : li === 2 ? ["bag", "can", "small", "cup"] : ["bag", "box", "small"] }));
    }
    // end caps facing the aisle ends: a stacked display
    for (const zz of [S.gz[0], S.gz[1]]) {
      const f = zz > 0 ? 1 : -1;
      box(P, "shelf", [gd.x - gd.w, gd.x + gd.w], [0, 0.1], f > 0 ? [zz, zz + 0.36] : [zz - 0.36, zz]);
      for (const y of [0.1, 0.55, 1.0]) {
        box(P, "shelf", [gd.x - gd.w, gd.x + gd.w], [y - 0.02, y], f > 0 ? [zz, zz + 0.36] : [zz - 0.36, zz]);
        fillShelf(I, r, { axis: "x", a0: gd.x - gd.w, a1: gd.x + gd.w, c: zz, face: f as 1 | -1, y, depth: 0.34, kinds: y < 0.5 ? ["jug", "box"] : ["bag", "can", "box"] });
      }
      box(P, "shelf", [gd.x - gd.w, gd.x - gd.w + 0.03], [0, 1.4], f > 0 ? [zz, zz + 0.36] : [zz - 0.36, zz]);
      box(P, "shelf", [gd.x + gd.w - 0.03, gd.x + gd.w], [0, 1.4], f > 0 ? [zz, zz + 0.36] : [zz - 0.36, zz]);
    }
  }
  // ---- snack wall (left)
  const ws = S.wallShelf, wl = [0.12, 0.5, 0.88, 1.26, 1.64];
  box(P, "peg", [X0, X0 + 0.03], [0.1, 2.0], [ws.z[0], ws.z[1]]);
  shelfParts(P, { axis: "z", a0: ws.z[0], a1: ws.z[1], c: X0 + 0.03, face: 1, depth: ws.depth, levels: wl, top: 2.0 });
  wl.forEach((y, li) => fillShelf(I, r, { axis: "z", a0: ws.z[0], a1: ws.z[1], c: X0 + 0.03, face: 1, y, depth: ws.depth - 0.03, maxH: 0.34, kinds: li === 0 ? ["jug", "box"] : li < 3 ? ["bag", "bag", "box"] : ["bag", "small", "cup"] }));
  // ---- fridges (right): a glowing light box behind the bottles, glass doors are drawn by the Store (transparent)
  const fr = S.fridge, fx = X1 - fr.depth;
  box(P, "fridgeBox", [fx, X1], [0, 0.16], [fr.z[0], fr.z[1]]);
  box(P, "fridgeBox", [fx, X1], [2.1, H], [fr.z[0], fr.z[1]]);
  box(P, "fridgeLight", [X1 - 0.03, X1 - 0.01], [0.16, 2.1], [fr.z[0], fr.z[1]]);
  const fl = [0.16, 0.56, 0.96, 1.36, 1.74];
  for (const y of fl) box(P, "wire", [fx + 0.04, X1 - 0.03], [y - 0.012, y], [fr.z[0], fr.z[1]]);
  fl.forEach((y) => fillShelf(I, r, { axis: "z", a0: fr.z[0], a1: fr.z[1], c: X1 - 0.03, face: -1, y, depth: fr.depth - 0.12, maxH: 0.34, kinds: y > 1.5 ? ["can", "cup"] : ["bottle", "bottle", "can"] }));
  const dw = (fr.z[1] - fr.z[0]) / fr.doors;
  for (let i = 0; i <= fr.doors; i++) box(P, "frame", [fx - 0.04, fx], [0.16, 2.1], [fr.z[0] + i * dw - 0.025, fr.z[0] + i * dw + 0.025]);
  box(P, "frame", [fx - 0.04, fx], [2.06, 2.12], [fr.z[0], fr.z[1]]);
  box(P, "frame", [fx - 0.04, fx], [0.14, 0.2], [fr.z[0], fr.z[1]]);
  // ---- till counter + side counter
  const C = S.counter;
  box(P, "counterFront", [C.x[0], C.x[1]], [0.08, C.h - 0.04], [C.z[0] + 0.04, C.z[1]]);
  box(P, "base", [C.x[0], C.x[1]], [0, 0.08], [C.z[0] + 0.06, C.z[1] - 0.04]);
  box(P, "counterTop", [C.x[0] - 0.03, C.x[1] + 0.03], [C.h - 0.04, C.h], [C.z[0] - 0.02, C.z[1] + 0.04]);
  const SC = S.sideCounter;
  box(P, "counterFront", [SC.x[0], SC.x[1]], [0.08, C.h - 0.04], [SC.z[0], SC.z[1]]);
  box(P, "counterTop", [SC.x[0], SC.x[1] + 0.03], [C.h - 0.04, C.h], [SC.z[0], SC.z[1] + 0.04]);
  // counter-front impulse rack: small boxes facing the customers
  box(P, "shelf", [0.4, 1.7], [0.55, 0.57], [C.z[1], C.z[1] + 0.14]);
  box(P, "shelf", [0.4, 1.7], [0.25, 0.27], [C.z[1], C.z[1] + 0.14]);
  for (const y of [0.27, 0.57]) fillShelf(I, r, { axis: "x", a0: 0.4, a1: 1.7, c: C.z[1], face: 1, y, depth: 0.13, kinds: ["small"] });
  // ---- gum wall behind the till (faces +z), cabinet under it
  const B = S.backShelf, bl = [0.9, 1.14, 1.38, 1.62, 1.86];
  box(P, "cabinet", [B.x[0], B.x[1]], [0, B.y[0] - 0.02], [Z0, Z0 + B.depth + 0.08]);
  box(P, "counterTop", [B.x[0], B.x[1]], [B.y[0] - 0.03, B.y[0]], [Z0, Z0 + B.depth + 0.1]);
  box(P, "peg", [B.x[0], B.x[1]], [B.y[0], B.y[1] + 0.06], [Z0, Z0 + 0.03]);
  shelfParts(P, { axis: "x", a0: B.x[0], a1: B.x[1], c: Z0 + 0.03, face: 1, depth: B.depth - 0.04, levels: bl.slice(1), top: B.y[1] + 0.06 });
  box(P, "shelf", [B.x[0], B.x[1]], [B.y[1] + 0.04, B.y[1] + 0.06], [Z0, Z0 + B.depth]);
  bl.forEach((y) => fillShelf(I, r, { axis: "x", a0: B.x[0], a1: B.x[1], c: Z0 + 0.03, face: 1, y, depth: B.depth - 0.06, maxH: 0.13, kinds: ["small", "small", "can"] }));
  // the cashier's corner: a stool, a shelf under the window
  box(P, "frame", [1.62, 2.48], [0.94, 0.97], [Z0, Z0 + 0.25]);
  return { parts: merge(P), insts: I };
}

/** the static store; `products` false drops the shelves' contents (cheap renders) */
export const StoreSet: React.FC<{ products?: boolean }> = ({ products = true }) => {
  const built = memo("inv:store:built", build);
  const plaster = usePBR({ albedo: "inv/store/tex/painted_plaster_wall/color.jpg", normal: "inv/store/tex/painted_plaster_wall/normal_gl.jpg", repeat: [1, 1], color: "#fbf8f2", roughnessValue: 0.9, metalness: 0, normalScale: 0.6 });
  const paving = usePBR({ albedo: "inv/store/tex/large_square_pattern_01/color.jpg", normal: "inv/store/tex/large_square_pattern_01/normal_gl.jpg", arm: "inv/store/tex/large_square_pattern_01/arm.jpg", repeat: [1, 1], color: "#8a8f99", metalness: 0 });
  const mats = useMemo(() => {
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    return {
      floor: std({ map: floorTexture(), roughness: 0.26, metalness: 0, envMapIntensity: 0.9 }),
      ceil: std({ map: ceilingTexture(), roughness: 0.95 }),
      band: std({ color: "#2f8a83", roughness: 0.6 }),
      base: std({ color: "#3d4a4f", roughness: 0.5 }),
      trof: std({ color: "#ffffff", emissive: new THREE.Color("#f2f6ff"), emissiveIntensity: 2.4, toneMapped: true }),
      trofFrame: std({ color: "#d6d6d2", roughness: 0.5, metalness: 0.3 }),
      kick: std({ color: "#3a4348", roughness: 0.6, metalness: 0.2 }),
      facade: std({ color: "#24393d", roughness: 0.7 }),
      mullion: std({ color: "#5b6168", roughness: 0.35, metalness: 0.8 }),
      glass: std({ color: "#c9dde6", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.4 }),
      mat: std({ color: "#3c3533", roughness: 0.95 }),
      curb: std({ color: "#8d8b86", roughness: 0.9 }),
      road: std({ color: "#2a2b2e", roughness: 0.85 }),
      shelf: std({ color: "#e4e3de", roughness: 0.45, metalness: 0.25 }),
      peg: std({ color: "#cfd0cb", roughness: 0.6, metalness: 0.1 }),
      strip: std({ map: stripTexture(), roughness: 0.5 }),
      fridgeBox: std({ color: "#2f3438", roughness: 0.5, metalness: 0.4 }),
      fridgeLight: std({ color: "#ffffff", emissive: new THREE.Color("#e6f1ff"), emissiveIntensity: 1.7 }),
      wire: std({ color: "#c9ccd0", roughness: 0.3, metalness: 0.8 }),
      frame: std({ color: "#2b2f33", roughness: 0.35, metalness: 0.7 }),
      counterFront: std({ color: "#2f8a83", roughness: 0.55 }),
      counterTop: std({ color: "#d9cfbd", roughness: 0.32 }),
      cabinet: std({ color: "#c9b69a", roughness: 0.6 }),
    };
  }, []);
  const prod = useMemo(() => {
    const out: THREE.InstancedMesh[] = [];
    const geos = { box: boxGeo(), bag: bagGeo(), cyl: cylGeo(), bottle: bottleGeo() };
    const pm = { box: atlasMaterial({ roughness: 0.6 }), bag: atlasMaterial({ roughness: 0.32, metalness: 0.15 }), cyl: atlasMaterial({ roughness: 0.3, metalness: 0.45 }), bottle: atlasMaterial({ roughness: 0.18, metalness: 0.05 }) };
    for (const k of ["box", "bag", "cyl", "bottle"] as const) {
      const list = built.insts[k];
      const g = geos[k].clone();
      const cells = new Float32Array(list.length * 2);
      list.forEach((it, i) => { cells[i * 2] = it.cell[0]; cells[i * 2 + 1] = it.cell[1]; });
      g.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
      const im = new THREE.InstancedMesh(g, pm[k], Math.max(1, list.length));
      list.forEach((it, i) => im.setMatrixAt(i, it.m));
      im.count = list.length; im.instanceMatrix.needsUpdate = true;
      im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
      im.layers.set(NOINK);
      out.push(im);
    }
    return out;
  }, [built]);
  const night = useMemo(() => new THREE.MeshBasicMaterial({ map: nightTexture(), toneMapped: true }), []);
  const neon = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff5a9a").multiplyScalar(5), alphaMap: neonCupTexture(), transparent: true, depthWrite: false, toneMapped: true }), []);
  const openNeon = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3b4e").multiplyScalar(5), alphaMap: openNeonTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide }), []);
  const sign = useMemo(() => new THREE.MeshStandardMaterial({ map: signTexture(), emissiveMap: signTexture(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.1, roughness: 0.4 }), []);
  if (!plaster || !paving) return null;
  const NOSHADOW = new Set(["ceil", "wall", "trof", "trofFrame", "glass", "floor", "out", "road", "band", "base", "fridgeLight", "facade"]);
  const RECV_ONLY = new Set(["floor", "out", "wall", "ceil", "band", "base", "facade"]);
  const matOf = (k: string): THREE.Material => (k === "wall" ? plaster : k === "out" ? paving : (mats as Record<string, THREE.Material>)[k]);
  const bw = STORE.backWindow;
  return (
    <group>
      {Object.entries(built.parts).map(([k, g]) => (
        <mesh key={k} geometry={g} material={matOf(k)} castShadow={!NOSHADOW.has(k)} receiveShadow={RECV_ONLY.has(k) || !NOSHADOW.has(k)} layers={NOINK} renderOrder={k === "glass" ? 5 : 0} frustumCulled={false} />
      ))}
      {products ? prod.map((im, i) => <primitive key={`p${i}`} object={im} dispose={null} />) : null}
      {/* the night outside the back window, and the neon cup hanging in it */}
      <mesh position={[(bw.x[0] + bw.x[1]) / 2, (bw.y[0] + bw.y[1]) / 2, STORE.z0 - 0.6]} material={night} layers={NOINK}>
        <planeGeometry args={[bw.x[1] - bw.x[0] + 1.2, bw.y[1] - bw.y[0] + 0.8]} />
      </mesh>
      <mesh position={[(bw.x[0] + bw.x[1]) / 2, (bw.y[0] + bw.y[1]) / 2 + 0.05, STORE.z0 + 0.04]} material={neon} layers={NOINK} renderOrder={6}>
        <planeGeometry args={[0.5, 0.5]} />
      </mesh>
      {/* outside: the light-box sign over the doors, the OPEN neon hanging in the window right of the doors */}
      <mesh position={[STORE.doors.x + 0.4, STORE.glass.y[1] + 0.42, STORE.z1 + 0.205]} material={sign} layers={NOINK}>
        <planeGeometry args={[3.4, 0.53]} />
      </mesh>
      <mesh position={[0.35, 1.75, STORE.z1 - 0.06]} material={openNeon} layers={NOINK} renderOrder={6} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.7, 0.27]} />
      </mesh>
    </group>
  );
};
