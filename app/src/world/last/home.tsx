// What If 03 "Last Human" (agent A): the hero's small city flat on a high floor. Metres, y up, floor y = 0, ceiling
// 2.7. The FACADE (the street side, all the windows) is the plane z = 0 (inside face; the outer face is z = WALL_T),
// the interior lies at z < 0, the street at z > 0 (far below). Two rooms side by side along x:
//   bedroom      x [0, 3.2]: a single bed under the window (head at the x = 0 wall), nightstand with an alarm clock and
//                a glass of water, wardrobe, rug, a picture, a radiator, curtains, the door to the living room
//   living room  x [3.32, 8.6]: an L-shaped kitchen (sink under its own window, hob, fridge, wall cabinets), a dining
//                corner with a table for four under a pendant lamp by the second window, a shelf, a wall clock, a plant
// Options: `mode` day (morning sun + HDRI bounce) / night (the pendant lamp, a dim moon fill), `months` (time has
// passed: tins and water bottles everywhere, the plant is dry), `view` (a painted backdrop of the buildings across the
// street - "day" / "night" - or "none" when the shot draws the real city), `outside` (the facade's outer skin, for shots
// from the street side). Every light has a lamp. Built once per page (memo); PBR textures from last/home/tex.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { usePBR, useGLB, HDRI } from "../../engine/assets";
import { untone } from "../../engine/tone";
import { memo, rng } from "../util";
import { HOME_WINDOW } from "./cityLayout";

export type V3 = [number, number, number];
type Rect = { x0: number; x1: number; y0: number; y1: number };
/** the plan of the flat (local metres) */
export const HOME = {
  H: 2.8, WALL_T: 0.25, X0: 0, X1: 9.4, Z0: -4.6, PART: 3.2,
  // the windows sit on the city's window grid of his west front (cityLayout HOME_WINDOW: 1.5 x 1.75 m, sill 0.85)
  win: {
    bed: { x0: 0.95, x1: 2.45, y0: 0.85, y1: 2.6 } as Rect,
    dine: { x0: 4.15, x1: 5.65, y0: 0.85, y1: 2.6 } as Rect,
    kitchen: { x0: 7.35, x1: 8.85, y0: 0.92, y1: 2.6 } as Rect,
  },
  door: { z0: -3.95, z1: -3.05, h: 2.05 },                       // bedroom <-> living room, in the partition
  bed: { x0: 0.04, x1: 2.06, z0: -2.36, z1: -1.46, top: 0.53 },  // mattress top
  pillow: { x0: 0.1, x1: 0.62 },
  night: [0.26, 0.56, -1.2] as V3,                                // nightstand top centre (between the bed and the window)
  table: { c: [4.9, 0, -1.5] as V3, w: 1.3, d: 0.86, h: 0.75 },
  /** chair seats [x, z, rotY]: 0 = his (window side, facing the room), 1 beside him, 2 / 3 across the table */
  chairs: [[4.55, -0.86, 180], [5.25, -0.86, 180], [4.55, -2.14, 0], [5.25, -2.14, 0]] as [number, number, number][],
  seatY: 0.46,
  counter: { y: 0.92, d: 0.62 },
  sink: { x: 8.1, z: -0.36, w: 0.56, d: 0.4, depth: 0.2 },
  spout: [8.1, 1.22, -0.4] as V3,                                 // the tap's mouth (water falls from here)
  tapLever: [8.1, 1.0, -0.1] as V3,                               // tap base (the lever sits on it, pointing to his right)
  lamp: [4.9, 1.9, -1.5] as V3,                                   // pendant bulb
};
/** where the flat sits in the city: his bedroom window centre on HOME_WINDOW (west front, facing -x), floor at its
 *  floor level. Local -> world: (x, y, z) -> (P.x - z, P.y + y, P.z + x); the group rotation is -90 deg about y. */
export const HOME_POS: V3 = [HOME_WINDOW.center[0] + HOME.WALL_T, HOME_WINDOW.floorY, HOME_WINDOW.center[2] - (HOME.win.bed.x0 + HOME.win.bed.x1) / 2];
export const HOME_ROT = -Math.PI / 2;
export const homeToWorld = (p: V3): V3 => [HOME_POS[0] - p[2], HOME_POS[1] + p[1], HOME_POS[2] + p[0]];
export const homeDir = (d: V3): V3 => [-d[2], d[1], d[0]];
/** a person's rotationY in the flat (deg; 0 = facing the windows) -> world rotationY */
export const homeYaw = (deg: number) => deg - 90;
const { H, WALL_T: WT, X1, Z0, PART } = HOME;

// ---------------------------------------------------------------- textures (canvas)
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => memo(`homeTex:${key}`, () => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  return t;
});
/** white subway tiles (world uv: 1 unit = 1 m) */
const tilesTex = () => canvasTex("tiles", 512, 512, (g) => {
  g.fillStyle = "#cfcac0"; g.fillRect(0, 0, 512, 512);
  const r = rng(4);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 5; i++) {
    const x = i * 128 + (row % 2) * 64, y = row * 64, v = 236 + r() * 10;
    g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x + 3, y + 3, 122, 58);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x + 6, y + 6, 116, 6);
  }
}, [1 / 0.5, 1 / 0.5]);
/** a woven rug with a retro border */
const rugTex = () => canvasTex("rug", 512, 512, (g) => {
  g.fillStyle = "#b9a27c"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#7a5a3c"; g.lineWidth = 22; g.strokeRect(26, 26, 460, 460);
  g.strokeStyle = "#3f6a6a"; g.lineWidth = 8; g.strokeRect(60, 60, 392, 392);
  const r = rng(9);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,40,20" : "255,240,210"},${0.05 + 0.06 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 3); }
});
/** an abstract retro print (no text) */
const artTex = (v: number) => canvasTex(`art${v}`, 256, 320, (g) => {
  const pal = [["#e8dcc4", "#c8643c", "#3f6f73", "#d8a840"], ["#2f3b52", "#d8a840", "#c87a6a", "#efe6d4"]][v];
  g.fillStyle = pal[0]; g.fillRect(0, 0, 256, 320);
  g.fillStyle = pal[1]; g.beginPath(); g.arc(v ? 165 : 95, v ? 115 : 135, 66, 0, Math.PI * 2); g.fill();
  g.fillStyle = pal[2]; g.fillRect(v ? 30 : 118, 186, 150, 92);
  g.fillStyle = pal[3]; g.beginPath(); g.moveTo(36, 300); g.lineTo(222, 300); g.lineTo(130, 196); g.fill();
});
/** the clock faces: ticks only, no numerals; hands drawn by geometry */
const clockTex = () => canvasTex("clock", 256, 256, (g) => {
  g.fillStyle = "#f4efe4"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#2b2622"; g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r0 = i % 3 ? 100 : 88; g.lineWidth = i % 3 ? 5 : 9; g.beginPath(); g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); g.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); g.stroke(); }
});
/** the buildings across the street, seen out of the windows: morning (warm sun on the facades) or night (dark, stars) */
const viewTex = (night: boolean) => canvasTex(`view${night ? "N" : "D"}`, 1024, 768, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 768);
  if (night) { sky.addColorStop(0, "#050914"); sky.addColorStop(0.55, "#0c1528"); sky.addColorStop(1, "#1a2238"); }
  else { sky.addColorStop(0, "#8fb4dc"); sky.addColorStop(0.6, "#c8d8e6"); sky.addColorStop(1, "#ecdcc6"); }
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 768);
  const r = rng(night ? 31 : 17);
  if (night) for (let i = 0; i < 700; i++) { const a = r(); g.fillStyle = `rgba(230,236,255,${0.25 + 0.7 * a * a})`; g.fillRect(r() * 1024, r() * 420, a > 0.92 ? 2 : 1, a > 0.92 ? 2 : 1); }
  // back row (far, paler), front row (across the street)
  for (const row of [0, 1]) {
    let x = -20;
    while (x < 1044) {
      const w = (row ? 150 : 90) + r() * (row ? 120 : 80), top = row ? 250 + r() * 220 : 160 + r() * 200;
      const base = night ? (row ? [22, 26, 38] : [30, 34, 48]) : row ? [[196, 168, 140], [214, 200, 178], [168, 120, 96], [190, 184, 170]][Math.floor(r() * 4)] : [[176, 186, 196], [200, 196, 186]][Math.floor(r() * 2)];
      g.fillStyle = `rgb(${base.join(",")})`; g.fillRect(x, top, w, 768 - top);
      if (!night) { g.fillStyle = "rgba(255,236,200,0.18)"; g.fillRect(x, top, w * 0.45, 768 - top); }
      const cw = row ? 18 : 10, ch = row ? 26 : 14, gx = row ? 34 : 20, gy = row ? 44 : 26;
      for (let yy = top + 16; yy < 760; yy += gy) for (let xx = x + 12; xx < x + w - cw - 6; xx += gx) {
        g.fillStyle = night ? "rgba(8,10,18,0.9)" : `rgba(${70 + r() * 30},${90 + r() * 30},${110 + r() * 30},0.85)`;
        g.fillRect(xx, yy, cw, ch);
        if (!night && r() < 0.3) { g.fillStyle = "rgba(255,250,235,0.5)"; g.fillRect(xx, yy, cw * 0.4, ch); }
      }
      x += w + (row ? 8 + r() * 30 : 2 + r() * 10);
    }
  }
});

// ---------------------------------------------------------------- geometry kit (world-metre uvs, merged per material)
type Parts = Record<string, THREE.BufferGeometry[]>;
const keepAttrs = (g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
  if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  return n;
};
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(keepAttrs(g)); };
/** box mapping: each face gets uv = its two world coordinates / s (so a texture tiles in metres) */
function worldUV(g: THREE.BufferGeometry, s = 1) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / s; uv[i * 2 + 1] = v / s;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number], s = 1) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, worldUV(g, s));
};
const rbox = (P: Parts, k: string, c: V3, sz: V3, r: number, rotY = 0, s = 1) => {
  const g = new RoundedBoxGeometry(sz[0], sz[1], sz[2], 3, r);
  if (rotY) g.rotateY(rotY);
  g.translate(...c);
  add(P, k, worldUV(g, s));
};
const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20, rot?: V3) => {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg);
  g.translate(0, h / 2, 0);
  if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); }
  g.translate(...c);
  add(P, k, g);
};
const plane = (P: Parts, k: string, c: V3, w: number, h: number, rot: V3) => {
  const g = new THREE.PlaneGeometry(w, h);
  g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]);
  g.translate(...c);
  add(P, k, g);
};
const mergeAll = (gs: THREE.BufferGeometry[]) => (gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!);

/** a wall slab in the plane x = const or z = const with rectangular holes (windows / doors): split into strips */
function wallWithHoles(P: Parts, k: string, axis: "x" | "z", at: [number, number], span: [number, number], holes: { a: [number, number]; y: [number, number] }[], s = 1) {
  const cuts = [span[0], ...holes.flatMap((h) => h.a), span[1]].sort((a, b) => a - b);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a0 = cuts[i], a1 = cuts[i + 1];
    if (a1 - a0 < 1e-4) continue;
    const hole = holes.find((h) => h.a[0] <= a0 + 1e-6 && h.a[1] >= a1 - 1e-6);
    const ys: [number, number][] = hole ? [[0, hole.y[0]], [hole.y[1], H]] : [[0, H]];
    for (const y of ys) if (y[1] - y[0] > 1e-4) {
      if (axis === "z") box(P, k, [a0, a1], y, at, s); else box(P, k, at, y, [a0, a1], s);
    }
  }
}

/** a window in the facade: white frame, a mullion for wide ones, an outer sill, an inner sill board, the glass */
function windowUnit(P: Parts, w: Rect, mullion: boolean) {
  const f = 0.06, zf: [number, number] = [0.05, 0.13];
  box(P, "frame", [w.x0, w.x1], [w.y0, w.y0 + f], zf); box(P, "frame", [w.x0, w.x1], [w.y1 - f, w.y1], zf);
  box(P, "frame", [w.x0, w.x0 + f], [w.y0, w.y1], zf); box(P, "frame", [w.x1 - f, w.x1], [w.y0, w.y1], zf);
  if (mullion) { const m = (w.x0 + w.x1) / 2; box(P, "frame", [m - 0.035, m + 0.035], [w.y0, w.y1], zf); }
  // reveal (the opening's sides inside the wall thickness)
  box(P, "reveal", [w.x0 - 0.002, w.x0], [w.y0, w.y1], [0, WT]); box(P, "reveal", [w.x1, w.x1 + 0.002], [w.y0, w.y1], [0, WT]);
  box(P, "reveal", [w.x0, w.x1], [w.y1, w.y1 + 0.002], [0, WT]);
  // sills: inner board, outer metal sill
  box(P, "sill", [w.x0 - 0.06, w.x1 + 0.06], [w.y0 - 0.03, w.y0], [-0.2, 0.06]);
  box(P, "sillOut", [w.x0 - 0.03, w.x1 + 0.03], [w.y0 - 0.04, w.y0 - 0.01], [0.13, WT + 0.06]);
  plane(P, "glass", [(w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, 0.09], w.x1 - w.x0 - 0.1, w.y1 - w.y0 - 0.1, [0, 0, 0]);
}
/** a panel radiator under a window */
function radiator(P: Parts, x: number, w: number) {
  for (let i = 0; i < Math.round(w / 0.06); i++) box(P, "radiator", [x - w / 2 + i * 0.06, x - w / 2 + i * 0.06 + 0.045], [0.14, 0.68], [-0.13, -0.05]);
  box(P, "radiator", [x - w / 2, x + w / 2], [0.16, 0.2], [-0.12, -0.06]); box(P, "radiator", [x - w / 2, x + w / 2], [0.62, 0.66], [-0.12, -0.06]);
}
/** a chair facing +z at the origin (rotated / placed by the caller) */
function chair(P: Parts, c: [number, number, number]) {
  const [cx, cz, ry] = c, a = (ry * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
  const put = (k: string, p: V3, sz: V3, r = 0.01) => rbox(P, k, [cx + p[0] * cs + p[2] * sn, p[1], cz - p[0] * sn + p[2] * cs], sz, r, a, 0.6);
  put("wood", [0, HOME.seatY - 0.02, 0], [0.44, 0.04, 0.42], 0.012);
  for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) put("wood", [lx, (HOME.seatY - 0.04) / 2, lz], [0.035, HOME.seatY - 0.04, 0.035], 0.008);
  for (const lx of [-0.19, 0.19]) put("wood", [lx, HOME.seatY + 0.22, -0.19], [0.035, 0.44, 0.03], 0.008);
  put("wood", [0, HOME.seatY + 0.36, -0.195], [0.42, 0.1, 0.022], 0.008);
  put("wood", [0, HOME.seatY + 0.2, -0.195], [0.42, 0.05, 0.02], 0.008);
}

function build(months: boolean) {
  const P: Parts = {};
  const W = HOME.win;
  // ---- shell: floor, ceiling, facade with three windows, side / back walls, partition with a doorway
  box(P, "floor", [0, X1], [-0.05, 0], [Z0, 0], 1.6);
  box(P, "ceil", [0, X1], [H, H + 0.05], [Z0, 0], 2);
  wallWithHoles(P, "wallIn", "z", [-0.002, 0], [0, X1], [W.bed, W.dine, W.kitchen].map((w) => ({ a: [w.x0, w.x1] as [number, number], y: [w.y0, w.y1] as [number, number] })), 2);
  wallWithHoles(P, "facade", "z", [0, WT - 0.02], [-0.4, X1 + 0.4], [W.bed, W.dine, W.kitchen].map((w) => ({ a: [w.x0, w.x1] as [number, number], y: [w.y0, w.y1] as [number, number] })), 2);
  box(P, "wallBed", [-0.15, 0], [0, H], [Z0, 0], 2);
  box(P, "wallLiv", [X1, X1 + 0.15], [0, H], [Z0, 0], 2);
  box(P, "wallBed", [0, PART], [0, H], [Z0 - 0.15, Z0], 2);
  box(P, "wallLiv", [PART + 0.12, X1], [0, H], [Z0 - 0.15, Z0], 2);
  // partition (bedroom side / living side share a box; the doorway cut out)
  wallWithHoles(P, "wallBed", "x", [PART, PART + 0.06], [Z0, 0], [{ a: [HOME.door.z0, HOME.door.z1], y: [-1, HOME.door.h] }], 2);
  wallWithHoles(P, "wallLiv", "x", [PART + 0.06, PART + 0.12], [Z0, 0], [{ a: [HOME.door.z0, HOME.door.z1], y: [-1, HOME.door.h] }], 2);
  box(P, "frame", [PART - 0.02, PART + 0.14], [HOME.door.h, HOME.door.h + 0.06], [HOME.door.z0 - 0.06, HOME.door.z1 + 0.06]);
  box(P, "frame", [PART - 0.02, PART + 0.14], [0, HOME.door.h], [HOME.door.z0 - 0.06, HOME.door.z0]);
  box(P, "frame", [PART - 0.02, PART + 0.14], [0, HOME.door.h], [HOME.door.z1, HOME.door.z1 + 0.06]);
  // the door leaf, open into the bedroom against the partition
  box(P, "door", [PART - 0.84, PART - 0.04], [0.005, HOME.door.h - 0.01], [HOME.door.z0 - 0.04, HOME.door.z0 - 0.0]);
  // skirting
  box(P, "skirt", [0, X1], [0, 0.08], [-0.014, -0.002]);
  box(P, "skirt", [0, 0.014], [0, 0.08], [Z0, 0]); box(P, "skirt", [X1 - 0.014, X1], [0, 0.08], [Z0, 0]);
  box(P, "skirt", [0, PART], [0, 0.08], [Z0, Z0 + 0.014]); box(P, "skirt", [PART + 0.12, X1], [0, 0.08], [Z0, Z0 + 0.014]);
  // windows + radiators + curtains (bedroom)
  windowUnit(P, W.bed, true); windowUnit(P, W.dine, true); windowUnit(P, W.kitchen, false);
  radiator(P, (W.bed.x0 + W.bed.x1) / 2, 0.9); radiator(P, (W.dine.x0 + W.dine.x1) / 2, 1.0);
  box(P, "curtain", [W.bed.x0 - 0.42, W.bed.x0 - 0.02], [0.4, 2.52], [-0.17, -0.1]);
  box(P, "curtain", [W.bed.x1 + 0.02, W.bed.x1 + 0.4], [0.4, 2.52], [-0.17, -0.1]);
  cyl(P, "metal", [W.bed.x0 - 0.5, 2.56, -0.14], 0.012, 0.012, W.bed.x1 - W.bed.x0 + 1.0, 8, [0, 0, -Math.PI / 2]);

  // ---- bedroom
  const B = HOME.bed;
  box(P, "wood", [B.x0, B.x1], [0.12, 0.3], [B.z0, B.z1], 0.6);                                    // frame
  for (const x of [B.x0 + 0.04, B.x1 - 0.04]) for (const z of [B.z0 + 0.04, B.z1 - 0.04]) box(P, "wood", [x - 0.03, x + 0.03], [0, 0.12], [z - 0.03, z + 0.03]);
  rbox(P, "wood", [0.03, 0.62, (B.z0 + B.z1) / 2], [0.05, 0.86, 0.98], 0.02, 0, 0.6);              // headboard
  rbox(P, "mattress", [(B.x0 + B.x1) / 2 + 0.02, 0.415, (B.z0 + B.z1) / 2], [1.98, 0.23, 0.88], 0.05);
  rbox(P, "pillow", [(HOME.pillow.x0 + HOME.pillow.x1) / 2, B.top + 0.06, (B.z0 + B.z1) / 2], [0.5, 0.13, 0.7], 0.06);
  // nightstand + alarm clock + glass of water + a small lamp (off)
  const N = HOME.night;
  rbox(P, "wood", [N[0], 0.28, N[2]], [0.44, 0.56, 0.42], 0.015, 0, 0.6);
  box(P, "woodDark", [N[0] + 0.215, N[0] + 0.222], [0.3, 0.5], [N[2] - 0.17, N[2] + 0.17]);
  rbox(P, "clock", [N[0] - 0.06, N[1] + 0.06, N[2] + 0.1], [0.1, 0.12, 0.06], 0.02, -0.5);
  cyl(P, "glassObj", [N[0] + 0.1, N[1], N[2] + 0.09], 0.032, 0.036, 0.11, 16);
  cyl(P, "lampBase", [N[0] - 0.02, N[1], N[2] - 0.1], 0.06, 0.05, 0.03, 16); cyl(P, "metal", [N[0] - 0.02, N[1], N[2] - 0.1], 0.008, 0.008, 0.3, 8);
  cyl(P, "shadeOff", [N[0] - 0.02, N[1] + 0.25, N[2] - 0.1], 0.12, 0.08, 0.16, 20);
  // wardrobe (back wall), rug, picture above the bed, ceiling lamp
  rbox(P, "cabinet", [1.85, 1.06, Z0 + 0.31], [1.3, 2.12, 0.6], 0.015);
  box(P, "gap", [1.845, 1.855], [0.06, 2.08], [Z0 + 0.6, Z0 + 0.615]);
  for (const x of [1.79, 1.91]) box(P, "metal", [x - 0.008, x + 0.008], [0.95, 1.25], [Z0 + 0.615, Z0 + 0.64]);
  plane(P, "rug", [1.15, 0.004, -0.85], 1.6, 0.9, [-Math.PI / 2, 0, 0]);
  box(P, "frameDark", [0.002, 0.03], [1.3, 1.9], [-2.24, -1.58]);
  plane(P, "art0", [0.032, 1.6, -1.91], 0.58, 0.52, [0, Math.PI / 2, 0]);
  cyl(P, "shadeOff", [1.6, H - 0.1, -2.0], 0.22, 0.16, 0.1, 24);

  // ---- kitchen: base run along the facade (sink under the kitchen window) and down the right wall (hob), fridge
  const C = HOME.counter, S = HOME.sink;
  const xa = 6.85;
  box(P, "cabinet", [xa, X1], [0.1, C.y - 0.04], [-C.d + 0.02, 0]);
  box(P, "cabinet", [X1 - C.d + 0.02, X1], [0.1, C.y - 0.04], [-2.75, -C.d]);
  box(P, "plinth", [xa + 0.03, X1], [0, 0.1], [-C.d + 0.07, 0]);
  box(P, "plinth", [X1 - C.d + 0.07, X1], [0, 0.1], [-2.75, -C.d]);
  for (let x = xa + 0.6; x < X1 - 0.1; x += 0.6) box(P, "gap", [x - 0.004, x + 0.004], [0.12, C.y - 0.06], [-C.d + 0.018, -C.d + 0.025]);
  for (let x = xa + 0.3; x < X1 - 0.3; x += 0.6) box(P, "metal", [x - 0.12, x + 0.12], [C.y - 0.13, C.y - 0.11], [-C.d + 0.0, -C.d + 0.02]);
  for (let z = -C.d - 0.6; z > -2.75; z -= 0.6) box(P, "gap", [X1 - C.d + 0.012, X1 - C.d + 0.02], [0.12, C.y - 0.06], [z - 0.004, z + 0.004]);
  // worktop with the sink cut out
  const top: [number, number] = [C.y - 0.04, C.y];
  box(P, "worktop", [xa - 0.02, S.x - S.w / 2], top, [-C.d - 0.02, 0]);
  box(P, "worktop", [S.x + S.w / 2, X1], top, [-C.d - 0.02, 0]);
  box(P, "worktop", [S.x - S.w / 2, S.x + S.w / 2], top, [-C.d - 0.02, S.z - S.d / 2]);
  box(P, "worktop", [S.x - S.w / 2, S.x + S.w / 2], top, [S.z + S.d / 2, 0]);
  box(P, "worktop", [X1 - C.d - 0.02, X1], top, [-2.77, -C.d - 0.02]);
  // the sink bowl (open box, stainless)
  const sy = C.y - S.depth;
  box(P, "steel", [S.x - S.w / 2, S.x + S.w / 2], [sy - 0.01, sy], [S.z - S.d / 2, S.z + S.d / 2]);
  box(P, "steel", [S.x - S.w / 2, S.x - S.w / 2 + 0.01], [sy, C.y], [S.z - S.d / 2, S.z + S.d / 2]);
  box(P, "steel", [S.x + S.w / 2 - 0.01, S.x + S.w / 2], [sy, C.y], [S.z - S.d / 2, S.z + S.d / 2]);
  box(P, "steel", [S.x - S.w / 2, S.x + S.w / 2], [sy, C.y], [S.z - S.d / 2, S.z - S.d / 2 + 0.01]);
  box(P, "steel", [S.x - S.w / 2, S.x + S.w / 2], [sy, C.y], [S.z + S.d / 2 - 0.01, S.z + S.d / 2]);
  cyl(P, "darkMetal", [S.x, sy + 0.001, S.z], 0.035, 0.035, 0.003, 16);
  // the tap: a base, a gooseneck (tube) and a lever on top of the base
  cyl(P, "chrome", [S.x, C.y, HOME.tapLever[2]], 0.028, 0.026, 0.12, 20);
  const neck = new THREE.CatmullRomCurve3([[S.x, C.y + 0.1, HOME.tapLever[2]], [S.x, 1.3, HOME.tapLever[2] - 0.02], [S.x, 1.36, -0.24], [S.x, 1.3, -0.34], [S.x, HOME.spout[1] + 0.02, HOME.spout[2]]].map((p) => new THREE.Vector3(...(p as V3))));
  add(P, "chrome", new THREE.TubeGeometry(neck, 40, 0.016, 12, false));
  cyl(P, "chrome", [S.x, HOME.spout[1] - 0.005, HOME.spout[2]], 0.019, 0.019, 0.03, 16);
  // splashback tiles, window sill already in; wall cabinets on the right wall; the hob and oven; fridge
  box(P, "tiles", [xa, X1], [C.y, 1.5], [-0.004, 0], 1);
  box(P, "tiles", [X1 - 0.004, X1], [C.y, 1.5], [-2.75, 0], 1);
  box(P, "cabinet", [X1 - 0.36, X1], [1.52, 2.25], [-2.75, -0.62]);
  for (let z = -1.2; z > -2.7; z -= 0.55) box(P, "gap", [X1 - 0.365, X1 - 0.358], [1.54, 2.23], [z - 0.004, z + 0.004]);
  box(P, "hob", [X1 - 0.58, X1 - 0.06], [C.y, C.y + 0.006], [-1.92, -1.36]);
  box(P, "ovenGlass", [X1 - C.d - 0.005, X1 - C.d + 0.01], [0.2, 0.62], [-1.9, -1.38]);
  box(P, "metal", [X1 - C.d - 0.04, X1 - C.d - 0.02], [0.66, 0.68], [-1.85, -1.43]);
  rbox(P, "fridge", [X1 - 0.33, 0.93, -3.12], [0.64, 1.86, 0.64], 0.03);
  box(P, "gap", [X1 - 0.66, X1 - 0.648], [1.18, 1.2], [-3.42, -2.82]);
  for (const y of [[0.75, 1.05], [1.3, 1.7]] as [number, number][]) box(P, "metal", [X1 - 0.68, X1 - 0.66], y, [-2.88, -2.85]);
  // kettle, mug, cutting board, dish rack
  cyl(P, "kettle", [X1 - 0.3, C.y, -2.35], 0.085, 0.07, 0.2, 18); cyl(P, "darkMetal", [X1 - 0.3, C.y + 0.2, -2.35], 0.03, 0.03, 0.02, 12);
  cyl(P, "mug", [7.15, C.y, -0.3], 0.04, 0.042, 0.095, 16);
  rbox(P, "woodLight", [X1 - 0.3, C.y + 0.012, -1.0], [0.28, 0.024, 0.42], 0.008);
  // ---- dining: table for four, chairs, pendant lamp
  const T = HOME.table;
  rbox(P, "wood", [T.c[0], T.h - 0.02, T.c[2]], [T.w, 0.04, T.d], 0.012, 0, 0.8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(P, "wood", [T.c[0] + sx * (T.w / 2 - 0.08) - 0.03, T.c[0] + sx * (T.w / 2 - 0.08) + 0.03], [0, T.h - 0.04], [T.c[2] + sz * (T.d / 2 - 0.08) - 0.03, T.c[2] + sz * (T.d / 2 - 0.08) + 0.03]);
  box(P, "wood", [T.c[0] - T.w / 2 + 0.06, T.c[0] + T.w / 2 - 0.06], [T.h - 0.12, T.h - 0.04], [T.c[2] - T.d / 2 + 0.06, T.c[2] - T.d / 2 + 0.08]);
  box(P, "wood", [T.c[0] - T.w / 2 + 0.06, T.c[0] + T.w / 2 - 0.06], [T.h - 0.12, T.h - 0.04], [T.c[2] + T.d / 2 - 0.08, T.c[2] + T.d / 2 - 0.06]);
  HOME.chairs.forEach((c) => chair(P, c));
  const L = HOME.lamp;
  cyl(P, "cord", [L[0], L[1] + 0.12, L[2]], 0.005, 0.005, H - L[1] - 0.12, 6);
  cyl(P, "ceilCup", [L[0], H - 0.03, L[2]], 0.05, 0.05, 0.03, 16);
  // ---- living room back wall: a low shelf with books, a picture, a wall clock; a plant on the dining window sill
  box(P, "woodLight", [5.2, 6.8], [0, 0.8], [Z0, Z0 + 0.36], 0.6);
  for (const y of [0.4]) box(P, "woodDark", [5.22, 6.78], [y - 0.01, y + 0.01], [Z0 + 0.02, Z0 + 0.34]);
  const rb = rng(5);
  for (const y0 of [0.42, 0.81]) { let x = 5.26; while (x < 6.7) { const w = 0.025 + rb() * 0.04, h = 0.2 + rb() * 0.13; box(P, `book${Math.floor(rb() * 4)}`, [x, x + w], [y0, y0 + h], [Z0 + 0.06, Z0 + 0.28]); x += w + 0.004 + (rb() < 0.08 ? 0.12 : 0); } }
  box(P, "frameDark", [4.05, 4.75], [1.3, 1.95], [Z0, Z0 + 0.03]);
  plane(P, "art1", [4.4, 1.625, Z0 + 0.032], 0.62, 0.57, [0, 0, 0]);
  cyl(P, "frameDark", [6.0, 1.95, Z0], 0.17, 0.17, 0.04, 32, [Math.PI / 2, 0, 0]);
  plane(P, "clockFace", [6.0, 1.95, Z0 + 0.042], 0.31, 0.31, [0, 0, 0]);
  // ---- months later: tins on the worktop and the table edge, water bottles by the fridge
  if (months) {
    const r = rng(77);
    for (let i = 0; i < 14; i++) { const x = X1 - 0.5 + (i % 3) * 0.09, z = -1.45 - Math.floor(i / 6) * 0.1 - (i % 6 < 3 ? 0 : 0.1), y = C.y + (i % 6 < 3 ? 0 : 0.11); if (x > X1 - 0.1) continue; cyl(P, `tin${i % 3}`, [x, y, z + r() * 0.01], 0.037, 0.037, 0.105, 14); }
    for (let i = 0; i < 6; i++) cyl(P, `tin${i % 3}`, [7.0 + i * 0.085, C.y + (i > 3 ? 0.105 : 0), -0.18 - (i > 3 ? 0 : 0)], 0.037, 0.037, 0.105, 14);
    for (let i = 0; i < 4; i++) { cyl(P, "bottle", [7.3 + (i % 2) * 0.26, 0, -4.32 + Math.floor(i / 2) * 0.26], 0.12, 0.12, 0.36, 18); cyl(P, "bottleCap", [7.3 + (i % 2) * 0.26, 0.36, -4.32 + Math.floor(i / 2) * 0.26], 0.035, 0.03, 0.05, 10); }
  }
  return P;
}

// ---------------------------------------------------------------- materials
const std = (c: string, r = 0.8, m = 0, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
const SIMPLE: Record<string, () => THREE.Material> = {
  frame: () => std("#f1efe9", 0.45), reveal: () => std("#e9e4dc", 0.9), sill: () => std("#f3f1ec", 0.4), sillOut: () => std("#9a9c9e", 0.5, 0.6),
  glass: () => std("#cfdbe2", 0.04, 0, { transparent: true, opacity: 0.1, depthWrite: false }),
  radiator: () => std("#efede8", 0.35), curtain: () => std("#b88a5a", 0.95), metal: () => std("#8e9094", 0.35, 0.8), darkMetal: () => std("#3a3a3c", 0.4, 0.6),
  woodDark: () => std("#4a3022", 0.6), woodLight: () => std("#c39a6c", 0.55), skirt: () => std("#f2eee6", 0.5), door: () => std("#f0ece4", 0.45),
  mattress: () => std("#eeebe4", 0.95), pillow: () => std("#f4f1ea", 0.95), clock: () => std("#d8a840", 0.4),
  glassObj: () => std("#d6eef6", 0.05, 0, { transparent: true, opacity: 0.35 }), lampBase: () => std("#3f6f73", 0.5), shadeOff: () => std("#efe2c6", 0.9),
  cabinet: () => std("#e9e5dc", 0.5), gap: () => std("#4a4640", 0.9), plinth: () => std("#3c3a38", 0.7), worktop: () => std("#6f6a64", 0.55),
  steel: () => std("#c5c8cb", 0.28, 0.9), chrome: () => std("#dfe3e6", 0.12, 1.0), hob: () => std("#151516", 0.2), ovenGlass: () => std("#1c1d1f", 0.15),
  fridge: () => std("#eceae4", 0.35), kettle: () => std("#c8643c", 0.35), mug: () => std("#3f6f73", 0.4),
  cord: () => std("#2a2826", 0.6), ceilCup: () => std("#efede8", 0.5), frameDark: () => std("#2e2722", 0.5),
  book0: () => std("#a8503a", 0.8), book1: () => std("#3f6f73", 0.8), book2: () => std("#d8a840", 0.8), book3: () => std("#efe6d4", 0.8),
  tin0: () => std("#b6b9bc", 0.3, 0.85), tin1: () => std("#c8643c", 0.6), tin2: () => std("#5a7a5a", 0.6),
  bottle: () => std("#bcd8e6", 0.15, 0, { transparent: true, opacity: 0.55 }), bottleCap: () => std("#2f5f9a", 0.5),
  rug: () => new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 }),
  tiles: () => new THREE.MeshStandardMaterial({ map: tilesTex(), roughness: 0.3 }),
  art0: () => new THREE.MeshStandardMaterial({ map: artTex(0), roughness: 0.8 }), art1: () => new THREE.MeshStandardMaterial({ map: artTex(1), roughness: 0.8 }),
  clockFace: () => new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.6 }),
};
const homeMats = () => memo("home:mats", () => Object.fromEntries(Object.entries(SIMPLE).map(([k, f]) => [k, f()])) as Record<string, THREE.Material>);
const TEX = "last/home/tex";

export type HomeProps = {
  mode?: "day" | "night";
  months?: boolean;            // time has passed (tins, bottles, a dry plant)
  view?: "day" | "night" | "none";
  lamp?: number;               // pendant lamp 0..1 (night)
  hdri?: number | false;       // environment intensity (default: day 0.55, night 0.06); false = none (the shot's rig sets it)
  clock?: number;              // wall clock time in hours (hands)
};
/** the flat (local frame: the facade at z = 0); place it with a parent group */
export const HomeFlat: React.FC<HomeProps> = ({ mode = "day", months = false, view = mode, lamp = mode === "night" ? 1 : 0, hdri, clock = mode === "night" ? 8.3 : 7.1 }) => {
  const floor = usePBR({ albedo: `${TEX}/laminate_floor_02/color.jpg`, normal: `${TEX}/laminate_floor_02/normal_gl.jpg`, arm: `${TEX}/laminate_floor_02/arm.jpg`, roughnessValue: 0.8, metalness: 0, color: "#e8d8c4" });
  const wallBed = usePBR({ albedo: `${TEX}/painted_plaster_wall/color.jpg`, normal: `${TEX}/painted_plaster_wall/normal_gl.jpg`, roughnessValue: 0.95, normalScale: 0.5, color: "#c9d2cc" });
  const wallLiv = usePBR({ albedo: `${TEX}/painted_plaster_wall/color.jpg`, normal: `${TEX}/painted_plaster_wall/normal_gl.jpg`, roughnessValue: 0.95, normalScale: 0.5, color: "#efe4d2" });
  const wood = usePBR({ albedo: `${TEX}/dark_wood/color.jpg`, normal: `${TEX}/dark_wood/normal_gl.jpg`, arm: `${TEX}/dark_wood/arm.jpg`, roughnessValue: 0.7, metalness: 0, color: "#d8b898" });
  const plant = useGLB("last/home/models/potted_plant_04/potted_plant_04.glb");
  const parts = useMemo(() => {
    const P = build(months);
    return Object.entries(P).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]);
  }, [months]);
  const M = homeMats();
  const night = mode === "night";
  const outer = memo("home:facadeMat", () => std("#b9ab98", 0.9));
  const ceil = memo("home:ceilMat", () => std("#f2eee6", 0.95));
  if (!floor || !wallBed || !wallLiv || !wood) return null;
  const matOf = (k: string): THREE.Material => k === "floor" ? floor : k === "wallBed" ? wallBed : k === "wallIn" || k === "wallLiv" ? wallLiv : k === "wood" ? wood : k === "facade" ? outer : k === "ceil" ? ceil : (M[k] ?? std("#ff00ff"));
  const lampOn = Math.max(0, Math.min(1, lamp));
  const hand = (len: number, w: number, a: number, k: string) => <mesh key={k} position={[6.0 + Math.sin(a) * len * 0.45, 1.95 + Math.cos(a) * len * 0.45, Z0 + 0.05]} rotation={[0, 0, -a]} material={M.frameDark}><boxGeometry args={[w, len, 0.004]} /></mesh>;
  const ha = ((clock % 12) / 12) * Math.PI * 2, ma = ((clock % 1)) * Math.PI * 2;
  return (
    <group>
      {parts.map(([k, g]) => (
        <mesh key={k} geometry={g} material={matOf(k)} castShadow={!["glass", "floor", "ceil", "rug", "wallIn", "tiles", "art0", "art1", "clockFace"].includes(k)} receiveShadow={k !== "glass"} frustumCulled={false} />
      ))}
      {hand(0.15, 0.012, ha, "hh")}{hand(0.22, 0.008, ma, "mh")}
      {/* the pendant lamp over the table: shade (cone, open at the bottom) + bulb */}
      <group position={HOME.lamp}>
        <mesh position={[0, 0.07, 0]} material={memo("home:shadeMat", () => std("#d9a441", 0.5, 0.2, { side: THREE.DoubleSide }))} castShadow>
          <cylinderGeometry args={[0.05, 0.23, 0.2, 32, 1, true]} />
        </mesh>
        <mesh position={[0, -0.01, 0]} material={lampOn > 0 ? memo("home:bulbOn", () => new THREE.MeshBasicMaterial({ color: untone("#fff1c8").multiplyScalar(6) })) : memo("home:bulbOff", () => std("#efe8d8", 0.3))}>
          <sphereGeometry args={[0.045, 16, 12]} />
        </mesh>
      </group>
      {lampOn > 0 ? <pointLight position={[HOME.lamp[0], HOME.lamp[1] - 0.06, HOME.lamp[2]]} color="#ffcf8a" intensity={5.5 * lampOn} distance={9} decay={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.002} /> : null}
      {lampOn > 0 ? <pointLight position={[HOME.lamp[0], HOME.lamp[1] + 0.2, HOME.lamp[2]]} color="#ffcf8a" intensity={0.9 * lampOn} distance={6} decay={1.2} /> : null}
      {/* the duvet's static fallback is drawn by the shots (homeProps Duvet); plant on the dining sill */}
      {plant ? <primitive object={plant} position={[HOME.win.dine.x1 - 0.12, HOME.win.dine.y0, -0.08]} scale={months ? [0.9, 0.75, 0.9] : 1} /> : null}
      {view !== "none" ? <ViewBackdrop night={view === "night"} /> : null}
      {hdri === false ? null : <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={hdri ?? (night ? 0.05 : 0.55)} />}
      {/* window bounce (day): soft fill just inside each window */}
      {!night ? <>
        <pointLight position={[1.7, 1.6, -0.6]} color="#fff2e0" intensity={2.2} distance={5} decay={1.5} />
        <pointLight position={[4.9, 1.6, -0.6]} color="#fff2e0" intensity={2.0} distance={5} decay={1.5} />
        <pointLight position={[8.1, 1.7, -0.7]} color="#fff2e0" intensity={1.6} distance={4} decay={1.5} />
      </> : <pointLight position={[2.0, 2.0, -0.8]} color="#7088c0" intensity={0.25} distance={6} decay={1.5} />}
    </group>
  );
};
/** the buildings across the street (a painted plane far outside the windows) */
export const ViewBackdrop: React.FC<{ night?: boolean }> = ({ night = false }) => {
  const mat = memo(`home:view${night}`, () => new THREE.MeshBasicMaterial({ map: viewTex(night), fog: false, toneMapped: true, color: night ? new THREE.Color(0.9, 0.9, 1) : new THREE.Color(0.95, 0.95, 0.95) }));
  return <mesh position={[4.3, 2, 34]} rotation={[0, Math.PI, 0]} material={mat}><planeGeometry args={[110, 82]} /></mesh>;
};
/** the duvet material (waffle cotton) for homeProps */
export const useDuvetMat = () => usePBR({ albedo: `${TEX}/waffle_pique_cotton/color.jpg`, normal: `${TEX}/waffle_pique_cotton/normal_gl.jpg`, roughnessValue: 1, color: "#9db3c4", repeat: [3, 3] });
