// What If 05 "No Sleep" (agent D): the HOUSES of the night street (street.tsx). American painted-wood suburban houses:
// clapboard walls, gable roofs (ridge along the street or a front gable), foundation, porches with posts, front doors,
// garages, chimneys, shuttered sash windows. Geometry is built per house in LOCAL metres (front wall = the plane z = 0
// facing +z, body behind it at z < 0, x along the facade, y up), moved to the street with a matrix and merged into three
// vertex-coloured meshes (siding / shingles / paint) once per page (memo). The window PANES are separate quads with a
// vertex colour that street.tsx rewrites every render (lit warm / TV blue / dark glass), so the lights are a pure function
// of the frame (no state). Levels of detail by distance: 2 full, 1 no shutters / porch posts, 0 body + roof + panes only.
// The OLD COUPLE'S HOUSE (id "old") has a real lit room behind its picture window (a hole in the wall).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { metreUV } from "../ten/townKit";
import { memo, rng } from "../util";

type V3 = [number, number, number];
type P2 = [number, number];
export type Win = { k: number; x0: number; x1: number; y0: number; y1: number; floor: number; wide: boolean };
export type House = {
  id: string; alias?: string; side: 1 | -1; sx: number; x: number; z: number; central: boolean; detail: 0 | 1 | 2;
  w: number; d: number; floors: 1 | 2; ridge: "along" | "across"; alpha: number;
  wall: string; roof: string; trim: string; door: string; shutter: string; shutters: boolean;
  porch: boolean; garage: 0 | 1 | -1; chimney: boolean; doorX: number; wins: Win[]; porchK: number; room: boolean;
  yaw: number;
};
export type PaneMeta = { h: House; k: number; quad: number; tone: number; porch: boolean };

export const FRONT = 15;                  // the front wall of a house of the central street: |x| = 15
export const LOT = 22;                    // lot width along the street (m)
const F = 0.45;                           // floor level above the lawn
const H1 = 2.75;                          // storey height
const FOUND = "#9c9a92";

// ---------------------------------------------------------------- layout
const WALLS = ["#d8d2c0", "#a9bccd", "#c9b28f", "#b4c2a4", "#dcb0a2", "#e7e4da", "#8f9fb4", "#cfa27e", "#c3c9b0", "#b8aeb8"];
const ROOFS = ["#4a4642", "#5a4a42", "#3e4650", "#6a5648", "#3a3a3e", "#554a52"];
const DOORS = ["#8e2f2a", "#27456a", "#2f5a44", "#d0a23a", "#4a2c46", "#1f2c3a"];
const SHUT = ["#27456a", "#2f5a44", "#8e2f2a", "#3a3a3e", "#4a6a5a"];

/** every house: the central street (sx = 0, with ids R<i> right / L<i> left and the aliases parents / old / family) and the town's other streets */
export const houses = (): House[] => memo("sleep:street:houses", () => {
  const out: House[] = [];
  const mk = (sx: number, side: 1 | -1, i: number, z: number, id: string) => {
    const r = rng(1000 + Math.abs(sx) * 3 + (side > 0 ? 7 : 13) + i * 31);
    const central = sx === 0;
    const detail: 0 | 1 | 2 = central ? (Math.abs(z) <= 130 ? 2 : 1) : Math.abs(sx) === 80 && Math.abs(z) < 110 ? 1 : 0;
    const floors: 1 | 2 = r() < 0.5 ? 2 : 1;
    const ridge: "along" | "across" = floors === 2 && r() < 0.45 ? "across" : "along";
    const w = 10.2 + Math.floor(r() * 4) * 0.6, d = 8.2 + r() * 1.6;
    const garage: 0 | 1 | -1 = r() < 0.55 ? (r() < 0.5 ? 1 : -1) : 0;
    const h: House = {
      id, side, sx, x: sx + side * FRONT, z, central, detail, w, d, floors, ridge, alpha: 24 + r() * 6,
      wall: WALLS[Math.floor(r() * WALLS.length)], roof: ROOFS[Math.floor(r() * ROOFS.length)], trim: r() < 0.8 ? "#f1ede4" : "#e0d8c4",
      door: DOORS[Math.floor(r() * DOORS.length)], shutter: SHUT[Math.floor(r() * SHUT.length)], shutters: r() < 0.55,
      porch: r() < 0.7, garage, chimney: r() < 0.5, doorX: 0, wins: [], porchK: 0, room: false, yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2,
    };
    layoutFacade(h, r);
    out.push(h);
    return h;
  };
  // central street: right side z = 22 i, left side z = 22 i - 11
  for (let i = -34; i <= 4; i++) mk(0, 1, i, LOT * i, `R${i}`);
  for (let i = -34; i <= 4; i++) mk(0, -1, i, LOT * i - 11, `L${i}`);
  // the town: three more streets each way, back to back with the central one (80 m apart)
  for (const sx of [-240, -160, -80, 80, 160, 240]) {
    for (let i = -22; i <= 3; i++) {
      const off = (Math.abs(sx) / 80) * 5;
      mk(sx, 1, i, LOT * i + off, `S${sx}R${i}`);
      mk(sx, -1, i, LOT * i - 11 + off, `S${sx}L${i}`);
    }
  }
  const byId = (id: string) => out.find((h) => h.id === id)!;
  // the hero's parents' house: a two-storey house with a front gable, porch, no garage; the windows are listed
  // k0 living room (ground, left of the door), k1 kitchen (ground, right), k2 parents' bedroom (upper left),
  // k3 his room (upper middle), k4 bathroom (upper right), k5 porch light
  Object.assign(byId("R0"), { alias: "parents", floors: 2, ridge: "across", garage: 0, porch: true, w: 11.4, d: 9, wall: "#b9c7d4", roof: "#4a4642", door: "#8e2f2a", shutters: true, shutter: "#27456a", chimney: true, alpha: 26 });
  layoutFacade(byId("R0"), rng(77), { forceLiving: true });
  // the old couple's house (the hero's own, forty years later): a one-storey ranch with a big picture window, a lit room behind it
  Object.assign(byId("L0"), { alias: "old", floors: 1, ridge: "along", garage: 0, porch: true, w: 11.6, d: 8.4, wall: "#d9d0b8", roof: "#554a52", door: "#27456a", shutters: false, chimney: true, alpha: 22, room: true });
  layoutFacade(byId("L0"), rng(78), { oldHouse: true });
  // the family's house of video 05 (C may use it as the street view from their windows)
  Object.assign(byId("L1"), { alias: "family", floors: 2, ridge: "along", garage: 1, porch: true, w: 11.4, d: 9, wall: "#d8d2c0", roof: "#3e4650", door: "#2f5a44", shutters: true, shutter: "#2f5a44", chimney: true, alpha: 25 });
  layoutFacade(byId("L1"), rng(79), {});
  return out;
});
export const HOUSE_ALIAS: Record<string, string> = { parents: "R0", old: "L0", family: "L1" };
export const houseById = (id: string) => houses().find((h) => h.id === id || h.alias === id);

/** windows, door position and porch light of a house (local metres) */
function layoutFacade(h: House, r: () => number, o: { forceLiving?: boolean; oldHouse?: boolean } = {}) {
  const w = h.w, x0 = -w / 2, x1 = w / 2, G = 3.4;
  h.wins = [];
  const gx0 = h.garage === -1 ? x0 : x1 - G, gx1 = h.garage === -1 ? x0 + G : x1;
  const a = h.garage === -1 ? x0 + G : x0, b = h.garage === 1 ? x1 - G : x1;       // the main bays
  const nb = o.oldHouse ? 3 : Math.max(2, Math.round((b - a) / 3.3)), bw = (b - a) / nb;
  const doorBay = o.forceLiving ? 1 : o.oldHouse ? nb - 1 : Math.min(nb - 1, Math.floor(r() * nb));
  h.doorX = a + bw * (doorBay + 0.5);
  let k = 0;
  const add = (cx: number, ww: number, floor: number, wide = false) => {
    const y0 = floor === 0 ? F + 0.85 : F + H1 + 0.8, hh = wide ? 1.55 : floor === 0 ? 1.5 : 1.4;
    h.wins.push({ k: k++, x0: cx - ww / 2, x1: cx + ww / 2, y0, y1: y0 + hh, floor, wide });
  };
  // ground floor, left to right
  for (let i = 0; i < nb; i++) {
    if (i === doorBay) continue;
    const cx = a + bw * (i + 0.5);
    const wide = o.oldHouse ? i === 0 : o.forceLiving ? i === 0 : r() < 0.25;
    if (o.oldHouse && i === 0) add(x0 + 2.025, 2.9, 0, true);
    else add(cx, wide ? 1.9 : 1.15, 0, wide);
  }
  // upper floor
  if (h.floors === 2) {
    for (let i = 0; i < nb; i++) add(a + bw * (i + 0.5), 1.1, 1);
    if (h.garage) add((gx0 + gx1) / 2, 1.1, 1);
  }
  h.porchK = k;
}

// ---------------------------------------------------------------- build helpers
type Parts = Record<string, THREE.BufferGeometry[]>;
const _col = new THREE.Color();
const paint = (g: THREE.BufferGeometry, hex: string) => {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  _col.set(hex);
  for (let i = 0; i < n; i++) { c[i * 3] = _col.r; c[i * 3 + 1] = _col.g; c[i * 3 + 2] = _col.b; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
};
const finish = (g: THREE.BufferGeometry, hex: string) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(a)) o.deleteAttribute(a);
  return paint(o, hex);
};
const push = (P: Parts, key: string, g: THREE.BufferGeometry, hex: string, M?: THREE.Matrix4) => {
  const f = finish(g, hex);
  if (M) f.applyMatrix4(M);
  (P[key] ??= []).push(f);
};
function bx(P: Parts, key: string, hex: string, x: P2, y: P2, z: P2, M: THREE.Matrix4, tile = 1.2) {
  const g = new THREE.BoxGeometry(Math.max(1e-3, x[1] - x[0]), Math.max(1e-3, y[1] - y[0]), Math.max(1e-3, z[1] - z[0]));
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  push(P, key, metreUV(g, tile), hex, M);
}
/** a box turned about its own centre (rx / rz radians), metre UVs taken before the turn */
function bxRot(P: Parts, key: string, hex: string, c: V3, size: V3, rx: number, rz: number, M: THREE.Matrix4, tile = 1) {
  const g = metreUV(new THREE.BoxGeometry(size[0], size[1], size[2]), tile);
  g.rotateX(rx); g.rotateZ(rz); g.translate(c[0], c[1], c[2]);
  push(P, key, g, hex, M);
}
/** a triangle prism: 2D points (a, b) extruded; axis "z": shape in x-y, from z0 to z1; axis "x": shape in z-y, from x0 to x1 */
function prism(P: Parts, key: string, hex: string, pts: P2[], axis: "x" | "z", a0: number, a1: number, M: THREE.Matrix4, tile = 1.2) {
  const sh = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.abs(a1 - a0), bevelEnabled: false });
  if (axis === "z") g.translate(0, 0, Math.min(a0, a1));
  else { g.rotateY(-Math.PI / 2); g.translate(Math.max(a0, a1), 0, 0); }
  push(P, key, metreUV(g.index ? g.toNonIndexed() : g, tile), hex, M);
}
/** a front wall with rectangular holes: grid cells outside every hole are boxes (so the reveals are real faces) */
function wallHoles(P: Parts, key: string, hex: string, x: P2, y: P2, zf: number, depth: number, holes: [number, number, number, number][], M: THREE.Matrix4) {
  const xs = [...new Set([x[0], x[1], ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b);
  const ys = [...new Set([y[0], y[1], ...holes.flatMap((h) => [h[2], h[3]])])].sort((a, b) => a - b);
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (holes.some((h) => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3])) continue;
    bx(P, key, hex, [xs[i], xs[i + 1]], [ys[j], ys[j + 1]], [zf - depth, zf], M);
  }
}

/** the matrix that puts a house's local frame into the world */
export const houseMatrix = (h: House) => new THREE.Matrix4().compose(new THREE.Vector3(h.x, 0, h.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.yaw), new THREE.Vector3(1, 1, 1));
/** a local point of a house in world metres */
export const toWorld = (h: House, p: V3): V3 => { const v = new THREE.Vector3(...p).applyMatrix4(houseMatrix(h)); return [v.x, v.y, v.z]; };

/** the picture-window room of the old couple's house (local metres): the chair spot and the room box */
export const OLD_ROOM = (h: House) => {
  const x0 = -h.w / 2, rx0 = x0 + 0.2, rx1 = x0 + 3.85;
  return { rx0, rx1, rz0: -4.4, rz1: -0.2, floor: F, ceil: F + 2.55, win: h.wins[0], chair: [(rx0 + rx1) / 2 - 0.15, F, -1.55] as V3 };
};

// ---------------------------------------------------------------- one house
const BUSH = ["#3f6a34", "#4d7a3c", "#355c2d", "#58803c"];
export type Bush = { p: V3; s: V3; c: string };
function buildHouse(h: House, P: Parts, panes: { pos: number[]; meta: PaneMeta[] }, bushes: Bush[], lights: { p: V3; c: string; I: number; d: number }[]) {
  const M = houseMatrix(h), w = h.w, d = h.d, x0 = -w / 2, x1 = w / 2, Ht = F + H1 * h.floors, a = (h.alpha * Math.PI) / 180, ta = Math.tan(a);
  const D = h.detail, r = rng(500 + Math.abs(h.x) + Math.abs(h.z) * 7);
  const wallKey = "wall", roofKey = "roof";
  const trim = h.trim;
  // foundation + body
  if (D >= 1) bx(P, "paint", FOUND, [x0 - 0.03, x1 + 0.03], [-0.05, F], [-d - 0.03, 0.03], M);
  const room = h.room ? OLD_ROOM(h) : null;
  if (!room) {
    bx(P, wallKey, h.wall, [x0, x1], [F, Ht], [-d, 0], M);
  } else {
    const t = 0.2, win = room.win, holes: [number, number, number, number][] = [[win.x0, win.x1, win.y0, win.y1]];
    wallHoles(P, wallKey, h.wall, [x0, x1], [F, Ht], 0, t, holes, M);                         // front wall with the picture-window hole
    bx(P, wallKey, h.wall, [x0, x0 + t], [F, Ht], [-d, -t], M);                               // left wall
    bx(P, wallKey, h.wall, [room.rx1, x1], [F, Ht], [-d, -t], M);                             // the rest of the house (solid)
    bx(P, wallKey, h.wall, [x0 + t, room.rx1], [F, Ht], [-d, room.rz0 - 0.03], M);            // behind the room
    // the room's inside: warm wallpaper, floor, ceiling (thin boxes against the shell, 3 cm proud)
    const wp = "#dcc6a2", c = 0.03;
    bx(P, "paint", wp, [room.rx0, room.rx0 + c], [F, room.ceil], [room.rz0, room.rz1 - 0.0], M);            // left
    bx(P, "paint", wp, [room.rx1 - c, room.rx1], [F, room.ceil], [room.rz0, room.rz1], M);                    // right
    bx(P, "paint", "#d2ba96", [room.rx0 + c, room.rx1 - c], [F, room.ceil], [room.rz0, room.rz0 + c], M);   // back
    bx(P, "paint", "#7a5a3c", [room.rx0, room.rx1], [F - 0.0, F + 0.02], [room.rz0, room.rz1], M);          // floor
    bx(P, "paint", "#efe6d2", [room.rx0, room.rx1], [room.ceil, Ht], [room.rz0, room.rz1], M);              // ceiling
    bx(P, "paint", "#b8553f", [room.rx0 + 0.55, room.rx1 - 0.55], [F + 0.02, F + 0.045], [-3.9, -0.9], M);  // rug
    // a floor lamp (warm), a side table, a bookshelf, a picture on the back wall
    const cx = (room.rx0 + room.rx1) / 2;
    bx(P, "paint", "#6a4a30", [room.rx1 - 0.75, room.rx1 - 0.2], [F + 0.02, F + 0.55], [-2.6, -2.05], M);   // side table
    bx(P, "paint", "#2c2a28", [room.rx1 - 0.52, room.rx1 - 0.43], [F + 0.55, F + 0.82], [-2.42, -2.33], M); // lamp stem
    bx(P, "paint", "#fff0c8", [room.rx1 - 0.72, room.rx1 - 0.23], [F + 0.82, F + 1.1], [-2.57, -2.08], M);  // shade (reads as a warm lamp)
    bx(P, "paint", "#5a4028", [room.rx0 + 0.15, room.rx0 + 0.45], [F + 0.02, F + 1.9], [-3.9, -2.2], M);   // bookshelf
    for (let s = 0; s < 4; s++) bx(P, "paint", ["#8e2f2a", "#27456a", "#d0a23a", "#2f5a44"][s], [room.rx0 + 0.45, room.rx0 + 0.5], [F + 0.25 + s * 0.42, F + 0.6 + s * 0.42], [-3.8, -2.3], M);
    bx(P, "paint", "#7e8f9c", [cx - 0.5, cx + 0.5], [F + 1.1, F + 1.7], [room.rz0 + c, room.rz0 + c + 0.03], M); // picture
    bx(P, "paint", "#3a2c22", [cx - 0.55, cx + 0.55], [F + 1.05, F + 1.75], [room.rz0 + c - 0.0, room.rz0 + c + 0.01], M);
    // the armchair the hero sits in (facing the window, +z): seat, back, arms
    const ch = room.chair, cz = ch[2];
    bx(P, "paint", "#7a4a3a", [ch[0] - 0.42, ch[0] + 0.42], [F + 0.02, F + 0.46], [cz - 0.42, cz + 0.42], M);
    bx(P, "paint", "#7a4a3a", [ch[0] - 0.42, ch[0] + 0.42], [F + 0.46, F + 1.15], [cz - 0.5, cz - 0.34], M);
    for (const s of [-1, 1]) bx(P, "paint", "#6a3e30", [ch[0] + s * 0.42 - (s > 0 ? 0 : 0.14), ch[0] + s * 0.42 + (s > 0 ? 0.14 : 0)], [F + 0.02, F + 0.66], [cz - 0.5, cz + 0.42], M);
    lights.push({ p: [cx, F + 1.75, -2.4], c: "#ffc98a", I: 3.6, d: 7 });
    {   // the lamp shade glows with the room (a pane of window 0)
      const q = panes.pos.length / 18, zz = -2.075, xa = room.rx1 - 0.72, xb = room.rx1 - 0.23, ya = F + 0.82, yb = F + 1.1;
      panes.pos.push(xa, ya, zz, xb, ya, zz, xb, yb, zz, xa, ya, zz, xb, yb, zz, xa, yb, zz);
      panes.meta.push({ h, k: 0, quad: q, tone: 0.2, porch: false });
    }
  }
  // roof
  const ov = 0.55, gov = 0.35, tt = 0.16;
  if (h.ridge === "along") {
    const half = d / 2, L = (half + ov) / Math.cos(a), ridgeY = Ht + half * ta, ym = Ht + ((half - ov) * ta) / 2, zm = (ov - half) / 2;
    bxRot(P, roofKey, h.roof, [0, ym, zm], [w + 2 * gov, tt, L], a, 0, M);
    bxRot(P, roofKey, h.roof, [0, ym, -d - zm], [w + 2 * gov, tt, L], -a, 0, M);
    if (D >= 1) bx(P, "paint", "#3a3a3e", [x0 - gov, x1 + gov], [ridgeY - 0.04, ridgeY + 0.13], [-half - 0.13, -half + 0.13], M);
    for (const sx of [x0, x1]) prism(P, wallKey, h.wall, [[0, Ht], [-d, Ht], [-half, ridgeY - 0.12]], "x", sx === x0 ? x0 : x1 - 0.12, sx === x0 ? x0 + 0.12 : x1, M);
    if (h.chimney && D >= 1) bx(P, "paint", "#8a5446", [w * 0.22, w * 0.22 + 0.75], [Ht - 0.2, ridgeY + 1.0], [-half - 1.6, -half - 0.85], M);
  } else {
    const half = w / 2, L = (half + ov) / Math.cos(a), ridgeY = Ht + half * ta, ym = Ht + ((half - ov) * ta) / 2, xm = (half + ov) / 2, len = d + 2 * gov;
    bxRot(P, roofKey, h.roof, [xm, ym, -d / 2 + gov / 2 - gov / 2], [L, tt, len], 0, -a, M);      // the right slope comes down toward +x
    bxRot(P, roofKey, h.roof, [-xm, ym, -d / 2], [L, tt, len], 0, a, M);
    prism(P, wallKey, h.wall, [[-half, Ht], [half, Ht], [0, ridgeY - 0.12]], "z", -d, 0, M);
    if (D >= 1) bx(P, "paint", "#3a3a3e", [-0.13, 0.13], [ridgeY - 0.04, ridgeY + 0.13], [-d - gov, gov], M);
    if (h.chimney && D >= 1) bx(P, "paint", "#8a5446", [half * 0.5, half * 0.5 + 0.75], [Ht - 0.2, ridgeY + 0.6], [-d + 1.4, -d + 2.15], M);
  }
  // belt course between the floors
  if (D >= 2 && h.floors === 2) bx(P, "paint", trim, [x0 - 0.02, x1 + 0.02], [F + H1 - 0.08, F + H1 + 0.08], [-0.0, 0.05], M);
  // corner boards
  if (D >= 2) for (const sx of [x0, x1]) bx(P, "paint", trim, [sx - (sx < 0 ? 0.03 : 0.12), sx + (sx < 0 ? 0.12 : 0.03)], [F, Ht], [0, 0.05], M);
  // garage
  if (h.garage) {
    const gx0 = h.garage === -1 ? x0 : x1 - 3.4, gx1 = h.garage === -1 ? x0 + 3.4 : x1;
    bx(P, "paint", "#e4e0d4", [gx0 + 0.3, gx1 - 0.3], [0.02, 2.25], [0, 0.07], M);
    if (D >= 2) for (let i = 1; i <= 3; i++) bx(P, "paint", "#cfcabc", [gx0 + 0.3, gx1 - 0.3], [0.02 + i * 0.55, 0.08 + i * 0.55], [0.07, 0.09], M);
    bx(P, "paint", trim, [gx0 + 0.2, gx1 - 0.2], [2.25, 2.4], [0, 0.08], M);
  }
  // porch, door
  const dx = h.doorX;
  if (h.porch) {
    bx(P, "paint", "#8a8780", [dx - 1.7, dx + 1.7], [0.1, F], [-0.02, 2.0], M);                       // porch floor
    bx(P, "paint", "#8a8780", [dx - 0.8, dx + 0.8], [0.0, F * 0.5], [2.0, 2.55], M);                  // step
    if (D >= 1) {
      bx(P, "paint", trim, [dx - 1.95, dx + 1.95], [F + 2.5, F + 2.66], [-0.02, 2.2], M);             // porch roof (flat)
      for (const s of [-1, 1]) bx(P, "paint", trim, [dx + s * 1.62 - 0.07, dx + s * 1.62 + 0.07], [F, F + 2.5], [1.85, 1.99], M);
    }
  }
  bx(P, "paint", h.door, [dx - 0.5, dx + 0.5], [F, F + 2.1], [0, 0.06], M);
  bx(P, "paint", trim, [dx - 0.6, dx + 0.6], [F + 2.1, F + 2.24], [0, 0.08], M);
  for (const s of [-1, 1]) bx(P, "paint", trim, [dx + s * 0.55 - 0.05, dx + s * 0.55 + 0.05], [F, F + 2.1], [0, 0.08], M);
  bx(P, "paint", "#c9a44a", [dx + 0.3, dx + 0.38], [F + 0.98, F + 1.06], [0.06, 0.1], M);              // knob
  // windows: frames, shutters, panes
  const Z = 0.02;
  for (const wn of h.wins) {
    const { x0: ax, x1: bx1, y0, y1 } = wn, b = 0.07, wide = wn.wide;
    if (!(room && wn.k === 0)) {
      const q = panes.pos.length / 18;
      panes.pos.push(ax, y0, Z, bx1, y0, Z, bx1, y1, Z, ax, y0, Z, bx1, y1, Z, ax, y1, Z);
      panes.meta.push({ h, k: wn.k, quad: q, tone: r(), porch: false });
    }
    if (D >= 1) {
      bx(P, "paint", trim, [ax - 0.1, bx1 + 0.1], [y1, y1 + 0.13], [0, 0.09], M);
      bx(P, "paint", trim, [ax - 0.08, bx1 + 0.08], [y0 - 0.08, y0], [0, 0.11], M);
      bx(P, "paint", trim, [ax - 0.0, ax + b], [y0, y1], [0, 0.07], M);
      bx(P, "paint", trim, [bx1 - b, bx1], [y0, y1], [0, 0.07], M);
      if (!(room && wn.k === 0)) {
        bx(P, "paint", trim, [ax, bx1], [y0, y0 + b], [0, 0.07], M);
        bx(P, "paint", trim, [ax, bx1], [y1 - b, y1], [0, 0.07], M);
        const m = wide ? 2 : 1;
        for (let i = 1; i <= m; i++) { const xm = ax + ((bx1 - ax) * i) / (m + 1); bx(P, "paint", trim, [xm - b * 0.4, xm + b * 0.4], [y0, y1], [0, 0.06], M); }
        bx(P, "paint", trim, [ax, bx1], [(y0 + y1) / 2 - b * 0.4, (y0 + y1) / 2 + b * 0.4], [0, 0.06], M);
      } else {
        bx(P, "paint", trim, [ax, bx1], [y0, y0 + b], [0, 0.07], M);
        bx(P, "paint", trim, [ax, bx1], [y1 - b, y1], [0, 0.07], M);
      }
      if (D >= 2 && h.shutters && !wide && wn.x1 - wn.x0 < 1.3) for (const s of [-1, 1]) {
        const sx0 = s < 0 ? ax - 0.5 : bx1 + 0.05, sx1 = s < 0 ? ax - 0.05 : bx1 + 0.5;
        bx(P, "paint", h.shutter, [sx0, sx1], [y0 - 0.02, y1 + 0.06], [0, 0.05], M);
      }
    }
  }
  // porch light next to the door
  {
    const q = panes.pos.length / 18, px = dx + 0.95, py = F + 1.75;
    panes.pos.push(px - 0.07, py - 0.14, 0.06, px + 0.07, py - 0.14, 0.06, px + 0.07, py + 0.14, 0.06, px - 0.07, py - 0.14, 0.06, px + 0.07, py + 0.14, 0.06, px - 0.07, py + 0.14, 0.06);
    panes.meta.push({ h, k: h.porchK, quad: q, tone: r(), porch: true });
    if (D >= 1) bx(P, "paint", "#2c2a28", [px - 0.1, px + 0.1], [py - 0.18, py + 0.18], [0, 0.05], M);
  }
  // bushes along the foundation + a front hedge strip
  if (D >= 2) for (let i = 0; i < 4; i++) {
    const bxl = x0 + 0.8 + r() * (w - 1.6);
    if (Math.abs(bxl - dx) < 1.7) continue;
    if (h.garage && Math.abs(bxl - (h.garage === -1 ? x0 + 1.7 : x1 - 1.7)) < 1.9) continue;
    const s = 0.5 + r() * 0.35, p = new THREE.Vector3(bxl, s * 0.5, 0.55 + r() * 0.2).applyMatrix4(M);
    bushes.push({ p: [p.x, p.y, p.z], s: [s * 1.2, s, s * 1.1], c: BUSH[Math.floor(r() * BUSH.length)] });
  }
}

/** every house merged: the three vertex-coloured part meshes, the pane quads, bushes and interior lights */
export const houseGeo = () => memo("sleep:street:geo", () => {
  const P: Parts = {}, panes = { pos: [] as number[], meta: [] as PaneMeta[] }, bushes: Bush[] = [], lights: { p: V3; c: string; I: number; d: number }[] = [];
  for (const h of houses()) {
    const startQuad = panes.pos.length / 18, before = panes.meta.length;
    const local = { pos: [] as number[], meta: [] as PaneMeta[] };
    const lp: typeof lights = [];
    buildHouse(h, P, local, bushes, lp);
    const M = houseMatrix(h), v = new THREE.Vector3();
    for (let i = 0; i < local.pos.length; i += 3) { v.set(local.pos[i], local.pos[i + 1], local.pos[i + 2]).applyMatrix4(M); panes.pos.push(v.x, v.y, v.z); }
    local.meta.forEach((m, i) => panes.meta.push({ ...m, quad: startQuad + i }));
    for (const l of lp) { const p = toWorld(h, l.p); lights.push({ ...l, p }); }
    void before;
  }
  const merged: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) if (gs.length) merged[k] = mergeGeometries(gs, false)!;
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.Float32BufferAttribute(panes.pos, 3));
  const col = new THREE.BufferAttribute(new Float32Array(panes.pos.length), 3);
  col.setUsage(THREE.DynamicDrawUsage);
  pg.setAttribute("color", col);
  return { parts: merged, panes: pg, meta: panes.meta, bushes, lights };
});
