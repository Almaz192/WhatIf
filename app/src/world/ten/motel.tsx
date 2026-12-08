// What If 04 "Ten Million" (agent B): the roadside motel room at night (s2 hiding the money, s3 the mirror).
// Metres, y up, floor y = 0, ceiling 2.5. The room is x [-2, 2] x z [-2.4, 2.2]:
//   back wall  z = -2.4   the bed (headboard on the wall, x [-1.0, 0.5]), a nightstand with the lamp (the room's key
//                         light), a framed desert print, and LOW on the wall right of the bed a big return-air VENT
//                         (x [1.25, 1.85], y [0.12, 0.5]) with a duct behind it (hiding place 2)
//   left wall  x = -2     the window with drawn curtains; a pink "MOTEL" neon sign outside shows in the curtain gap and
//                         tints the curtains (backlit) and the room (the neon spill light); a wall A/C unit under it
//   right wall x = 2      the bathroom doorway (z [-2.05, -1.25]) -> the bathroom x [2.1, 4.4] x z [-2.4, -0.3]: tiles, a
//                         tub with a shower curtain on a rod (hiding place 4), a toilet, its own ceiling light; and an
//                         open motel closet on the wall (z [0.1, 1.2]): a high shelf, a rail, spare blankets (hiding place 3)
//   front wall z = 2.2    the entry door, a dresser with a mirror (the s3 mirror shot looks out of it) and a boxy TV
//   floor                 wood boards; three of them lift out by the bed foot (x [0.6, 1.5], z [-0.45, 0]) over a
//                         cavity between the joists (hiding place 1)
// <MotelRoom> options: boards (0 = in place, 1 = lifted and lying beside), grille (0 = on the vent, 1 = off, leaning on
// the wall), curtain (bathtub shower curtain 0 = open .. 1 = closed), lamp / neon / bath light strengths, t (neon
// flicker). <MotelLights> is the matching light rig (the toon key points from the hero toward the lamp).
import React, { useMemo } from "react";
import * as THREE from "three";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, plane, mergeAll, wallWithHoles, worldUV, std, glow, canvasTex, neonText } from "./motelKit";

const H = 2.5;
export const MOTEL = {
  H, X0: -2, X1: 2, Z0: -2.4, Z1: 2.2,
  bed: { x0: -1.0, x1: 0.5, z0: -2.36, z1: -0.36, top: 0.6 },
  night: [0.85, 0.6, -2.12] as V3,                 // nightstand top centre
  lampBulb: [0.85, 1.0, -2.12] as V3,
  vent: { x0: 1.25, x1: 1.85, y0: 0.12, y1: 0.5, depth: 0.5 },
  hole: { x0: 0.6, x1: 1.5, z0: -0.45, z1: 0, depth: 0.32 },
  win: { z0: -1.75, z1: -0.15, y0: 0.85, y1: 2.05, gap: -0.92 },   // gap = the curtain gap centre (z)
  bathDoor: { z0: -2.05, z1: -1.25, h: 2.05 },
  bath: { x0: 2.1, x1: 4.4, z0: -2.4, z1: -0.3 },
  tub: { x0: 2.12, x1: 3.88, z0: -2.38, z1: -1.64, h: 0.52 },
  rodZ: -1.6, rodY: 2.02,
  closet: { x0: 1.58, x1: 2.0, z0: 0.1, z1: 1.2, shelf: 1.74 },
  dresser: { x0: 0.15, x1: 1.45, z0: 1.7, z1: 2.2, h: 0.78 },
  mirror: { x: 0.8, y: 1.45, z: 2.17, w: 0.8, h: 0.95 },
  door: { x0: -1.55, x1: -0.65, h: 2.05 },
  neon: [-5.2, 2.5, -0.95] as V3,
};
const { X0, X1, Z0, Z1 } = MOTEL;
const CEIL_LIGHT: V3 = [-0.2, H, -0.7];

// ---------------------------------------------------------------- canvas textures
/** a retro motel bedspread: brown / mustard / rust stripes with a woven speckle (world uv: 1 = 1 m) */
const spreadTex = () => canvasTex("spread", 512, 512, (g) => {
  const cols = ["#6a5440", "#b8924e", "#8a5a3c", "#d8c49a", "#4f4032", "#b8924e"];
  let y = 0, i = 0;
  while (y < 512) { const h = [70, 22, 40, 14, 56, 18][i % 6]; g.fillStyle = cols[i % 6]; g.fillRect(0, y, 512, h); y += h; i++; }
  const r = rng(12);
  for (let k = 0; k < 14000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,20,10" : "255,240,200"},${0.06 + 0.08 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}, [1 / 0.9, 1 / 0.9]);
/** tired motel wallpaper: muted sage with a faint vertical stripe */
const paperTex = () => canvasTex("paper", 512, 512, (g) => {
  g.fillStyle = "#a9ad8c"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,250,225,0.16)"; g.fillRect(x, 0, 22, 512); g.fillStyle = "rgba(60,50,30,0.06)"; g.fillRect(x + 30, 0, 4, 512); }
  const r = rng(8);
  for (let k = 0; k < 6000; k++) { g.fillStyle = `rgba(70,60,40,${0.04 * r()})`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  // water stain near the top
  const grd = g.createRadialGradient(380, 40, 10, 380, 40, 120); grd.addColorStop(0, "rgba(120,90,40,0.18)"); grd.addColorStop(1, "rgba(120,90,40,0)");
  g.fillStyle = grd; g.fillRect(240, 0, 272, 180);
}, [1 / 1.2, 1 / 1.2]);
/** bathroom tiles: pale mint squares, grey grout */
const tileTex = () => canvasTex("btiles", 512, 512, (g) => {
  g.fillStyle = "#9aa39c"; g.fillRect(0, 0, 512, 512);
  const r = rng(21);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = 214 + r() * 14; g.fillStyle = `rgb(${v - 18},${v},${v - 8})`; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
    g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(x * 64 + 6, y * 64 + 6, 50, 5);
  }
}, [1 / 0.6, 1 / 0.6]);
/** a desert-sunset print (no text) */
const printTex = () => canvasTex("print", 320, 240, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 160); sky.addColorStop(0, "#e8a85a"); sky.addColorStop(1, "#f2d6a0");
  g.fillStyle = sky; g.fillRect(0, 0, 320, 240);
  g.fillStyle = "#f6e9c8"; g.beginPath(); g.arc(210, 120, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#b8643a"; g.beginPath(); g.moveTo(0, 170); g.lineTo(60, 110); g.lineTo(110, 150); g.lineTo(170, 96); g.lineTo(250, 160); g.lineTo(320, 130); g.lineTo(320, 240); g.lineTo(0, 240); g.fill();
  g.fillStyle = "#7a4a2c"; g.fillRect(0, 190, 320, 50);
  g.fillStyle = "#3f6a4a"; g.fillRect(60, 150, 8, 50); g.fillRect(50, 165, 10, 5); g.fillRect(66, 158, 12, 5);
});
/** the night outside: a deep blue sky, a dark tree line, a few far lights */
const nightTex = () => canvasTex("night", 1024, 512, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, "#04060e"); sky.addColorStop(0.6, "#0d1426"); sky.addColorStop(1, "#1a1a26");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#05060a"; g.beginPath(); g.moveTo(0, 340);
  const r = rng(3);
  for (let x = 0; x <= 1024; x += 16) g.lineTo(x, 320 + r() * 40);
  g.lineTo(1024, 512); g.lineTo(0, 512); g.fill();
  for (let i = 0; i < 18; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,200,120,0.9)" : "rgba(220,230,255,0.8)"; g.fillRect(r() * 1024, 360 + r() * 60, 3, 3); }
});

// ---------------------------------------------------------------- geometry
const BOARD = 0.15;                                     // floor board width (z); the hole is exactly 3 boards wide
/** the three loose boards: in the hole (k = 0) or lifted out and lying on the floor toward +z (k = 1) */
export const boardMatrix = (i: number, k: number): THREE.Matrix4 => {
  const h = MOTEL.hole, cx = (h.x0 + h.x1) / 2, w = h.x1 - h.x0;
  const z0 = h.z0 + BOARD * (i + 0.5);
  const lie: V3 = [h.x1 + 0.26 + 0.03 * i, 0.012 + 0.024 * i, (h.z0 + h.z1) / 2 + 0.02 * i - 0.02];
  const p: V3 = [cx, -0.012, z0];
  const kk = Math.min(1, Math.max(0, k));
  const pos = new THREE.Vector3(p[0] + (lie[0] - p[0]) * kk, p[1] + (lie[1] - p[1]) * kk, p[2] + (lie[2] - p[2]) * kk);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (Math.PI / 2 + 0.05 * i - 0.06) * kk, 0));
  void w;
  return new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1));
};

function build(): Parts {
  const P: Parts = {};
  const h = MOTEL.hole, v = MOTEL.vent, w = MOTEL.win, bd = MOTEL.bathDoor, B = MOTEL.bath, cl = MOTEL.closet;
  // ---- floor (boards) with the hole, and the cavity under it
  box(P, "floor", [X0, X1], [-0.06, 0], [Z0, h.z0], 1);
  box(P, "floor", [X0, X1], [-0.06, 0], [h.z1, Z1], 1);
  box(P, "floor", [X0, h.x0], [-0.06, 0], [h.z0, h.z1], 1);
  box(P, "floor", [h.x1, X1], [-0.06, 0], [h.z0, h.z1], 1);
  box(P, "cavity", [h.x0 - 0.1, h.x1 + 0.1], [-h.depth - 0.03, -h.depth], [h.z0 - 0.1, h.z1 + 0.1]);
  box(P, "cavity", [h.x0 - 0.002, h.x0], [-h.depth, -0.06], [h.z0, h.z1]); box(P, "cavity", [h.x1, h.x1 + 0.002], [-h.depth, -0.06], [h.z0, h.z1]);
  box(P, "cavity", [h.x0, h.x1], [-h.depth, -0.06], [h.z0 - 0.002, h.z0]); box(P, "cavity", [h.x0, h.x1], [-h.depth, -0.06], [h.z1, h.z1 + 0.002]);
  for (const x of [h.x0 - 0.03, h.x1 + 0.03]) box(P, "joist", [x - 0.025, x + 0.025], [-h.depth, -0.06], [h.z0 - 0.1, h.z1 + 0.1]);
  box(P, "dust", [h.x0 + 0.06, h.x1 - 0.06], [-h.depth + 0.001, -h.depth + 0.004], [h.z0 + 0.02, h.z1 - 0.02]);
  box(P, "bathFloor", [B.x0, B.x1], [-0.06, 0.004], [B.z0, B.z1], 1);
  box(P, "bathFloor", [X1, B.x0], [-0.06, 0.004], [bd.z0, bd.z1], 1);
  box(P, "ceil", [X0, B.x1], [H, H + 0.05], [Z0, Z1], 2);
  // ---- walls: back (with the vent hole), left (window), front (door), right (bath door + closet niche)
  wallWithHoles(P, "paper", "z", [Z0 - 0.12, Z0], [X0, X1], H, [{ a: [v.x0, v.x1], y: [v.y0, v.y1] }], 1);
  box(P, "duct", [v.x0 - 0.04, v.x1 + 0.04], [v.y0 - 0.04, v.y1 + 0.04], [Z0 - v.depth - 0.12, Z0 - v.depth - 0.1]);
  box(P, "duct", [v.x0 - 0.04, v.x1 + 0.04], [v.y0 - 0.04, v.y0 - 0.02], [Z0 - v.depth - 0.12, Z0 - 0.12]);
  box(P, "duct", [v.x0 - 0.04, v.x1 + 0.04], [v.y1 + 0.02, v.y1 + 0.04], [Z0 - v.depth - 0.12, Z0 - 0.12]);
  box(P, "duct", [v.x0 - 0.04, v.x0 - 0.02], [v.y0 - 0.04, v.y1 + 0.04], [Z0 - v.depth - 0.12, Z0 - 0.12]);
  box(P, "duct", [v.x1 + 0.02, v.x1 + 0.04], [v.y0 - 0.04, v.y1 + 0.04], [Z0 - v.depth - 0.12, Z0 - 0.12]);
  box(P, "ventFrame", [v.x0 - 0.03, v.x1 + 0.03], [v.y0 - 0.03, v.y0], [Z0 - 0.01, Z0 + 0.008]);
  box(P, "ventFrame", [v.x0 - 0.03, v.x1 + 0.03], [v.y1, v.y1 + 0.03], [Z0 - 0.01, Z0 + 0.008]);
  box(P, "ventFrame", [v.x0 - 0.03, v.x0], [v.y0, v.y1], [Z0 - 0.01, Z0 + 0.008]);
  box(P, "ventFrame", [v.x1, v.x1 + 0.03], [v.y0, v.y1], [Z0 - 0.01, Z0 + 0.008]);
  wallWithHoles(P, "paper", "x", [X0 - 0.14, X0], [Z0, Z1], H, [{ a: [w.z0, w.z1], y: [w.y0, w.y1] }], 1);
  wallWithHoles(P, "paper", "z", [Z1, Z1 + 0.14], [X0, X1], H, [{ a: [MOTEL.door.x0, MOTEL.door.x1], y: [-1, MOTEL.door.h] }], 1);
  wallWithHoles(P, "paper", "x", [X1, B.x0], [Z0, Z1], H, [{ a: [bd.z0, bd.z1], y: [-1, bd.h] }], 1);
  // the open motel closet on the right wall: a high shelf on brackets, a rail with hangers, folded blankets, a pillow,
  // a luggage rack on the floor
  box(P, "shelf", [cl.x0, cl.x1], [cl.shelf - 0.025, cl.shelf], [cl.z0, cl.z1], 0.6);
  for (const z of [cl.z0 + 0.05, cl.z1 - 0.05]) box(P, "shelf", [cl.x1 - 0.3, cl.x1], [cl.shelf - 0.28, cl.shelf - 0.025], [z - 0.012, z + 0.012], 0.6);
  cyl(P, "metal", [cl.x0 + 0.17, cl.shelf - 0.12, cl.z0 + 0.03], 0.011, 0.011, cl.z1 - cl.z0 - 0.06, 8, [Math.PI / 2, 0, 0]);
  for (const z of [0.45, 0.62, 0.78]) {
    cyl(P, "hanger", [cl.x0 + 0.17, cl.shelf - 0.17, z], 0.006, 0.006, 0.05, 6);
    rbox(P, "hanger", [cl.x0 + 0.17, cl.shelf - 0.19, z], [0.34, 0.012, 0.012], 0.004);
  }
  rbox(P, "blanketA", [cl.x0 + 0.21, cl.shelf + 0.05, 1.0], [0.36, 0.1, 0.3], 0.03);
  rbox(P, "blanketB", [cl.x0 + 0.21, cl.shelf + 0.14, 0.99], [0.34, 0.08, 0.28], 0.03);
  rbox(P, "pillow", [cl.x0 + 0.21, cl.shelf + 0.06, 0.28], [0.34, 0.12, 0.34], 0.05);
  rbox(P, "luggageRack", [cl.x0 + 0.1, 0.42, 0.65], [0.44, 0.04, 0.7], 0.01);
  for (const z of [0.36, 0.94]) for (const x of [cl.x0 - 0.08, cl.x0 + 0.28]) cyl(P, "metal", [x, 0, z], 0.01, 0.01, 0.4, 6);
  // skirting
  box(P, "skirt", [X0, X1], [0, 0.07], [Z0, Z0 + 0.012]); box(P, "skirt", [X0, X0 + 0.012], [0, 0.07], [Z0, Z1]);
  box(P, "skirt", [X1 - 0.012, X1], [0, 0.07], [bd.z1, Z1]); box(P, "skirt", [X1 - 0.012, X1], [0, 0.07], [Z0, bd.z0]);
  box(P, "skirt", [X0, MOTEL.door.x0], [0, 0.07], [Z1 - 0.012, Z1]); box(P, "skirt", [MOTEL.door.x1, X1], [0, 0.07], [Z1 - 0.012, Z1]);
  // ---- the window: frame, glass, sill, the A/C unit under it, the curtain rod
  const zf: [number, number] = [X0 - 0.1, X0 - 0.06];
  box(P, "frame", zf, [w.y0, w.y0 + 0.05], [w.z0, w.z1]); box(P, "frame", zf, [w.y1 - 0.05, w.y1], [w.z0, w.z1]);
  box(P, "frame", zf, [w.y0, w.y1], [w.z0, w.z0 + 0.05]); box(P, "frame", zf, [w.y0, w.y1], [w.z1 - 0.05, w.z1]);
  box(P, "frame", zf, [w.y0, w.y1], [(w.z0 + w.z1) / 2 - 0.025, (w.z0 + w.z1) / 2 + 0.025]);
  plane(P, "glass", [X0 - 0.08, (w.y0 + w.y1) / 2, (w.z0 + w.z1) / 2], w.z1 - w.z0 - 0.06, w.y1 - w.y0 - 0.06, [0, Math.PI / 2, 0]);
  box(P, "sill", [X0 - 0.06, X0 + 0.06], [w.y0 - 0.03, w.y0], [w.z0 - 0.05, w.z1 + 0.05]);
  rbox(P, "ac", [X0 + 0.2, 0.42, (w.z0 + w.z1) / 2], [0.4, 0.42, 1.0], 0.02);
  for (let i = 0; i < 9; i++) box(P, "acGrille", [X0 + 0.395, X0 + 0.405], [0.5 + i * 0.022, 0.51 + i * 0.022], [(w.z0 + w.z1) / 2 - 0.42, (w.z0 + w.z1) / 2 + 0.12]);
  box(P, "acPanel", [X0 + 0.395, X0 + 0.403], [0.47, 0.64], [(w.z0 + w.z1) / 2 + 0.18, (w.z0 + w.z1) / 2 + 0.44]);
  cyl(P, "metal", [X0 + 0.16, 2.28, w.z0 - 0.3], 0.012, 0.012, w.z1 - w.z0 + 0.6, 8, [Math.PI / 2, 0, 0]);
  // ---- the bed: frame, headboard, mattress, the spread, two pillows
  const b = MOTEL.bed, bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2;
  box(P, "wood", [b.x0, b.x1], [0.1, 0.3], [b.z0, b.z1], 0.6);
  for (const x of [b.x0 + 0.04, b.x1 - 0.04]) for (const z of [b.z0 + 0.04, b.z1 - 0.04]) box(P, "woodDark", [x - 0.03, x + 0.03], [0, 0.1], [z - 0.03, z + 0.03]);
  rbox(P, "wood", [bx, 0.75, Z0 + 0.04], [b.x1 - b.x0 + 0.12, 0.95, 0.06], 0.02, 0, 0.6);
  rbox(P, "mattress", [bx, 0.43, bz], [b.x1 - b.x0 - 0.04, 0.26, b.z1 - b.z0 - 0.04], 0.05);
  rbox(P, "spread", [bx, b.top - 0.012, bz + 0.12], [b.x1 - b.x0 + 0.02, 0.04, b.z1 - b.z0 - 0.22], 0.02);
  rbox(P, "spread", [b.x0 - 0.0, 0.42, bz + 0.12], [0.03, 0.34, b.z1 - b.z0 - 0.22], 0.012);
  rbox(P, "spread", [b.x1 + 0.0, 0.42, bz + 0.12], [0.03, 0.34, b.z1 - b.z0 - 0.22], 0.012);
  rbox(P, "spread", [bx, 0.42, b.z1 + 0.0], [b.x1 - b.x0 + 0.02, 0.34, 0.03], 0.012);
  for (const x of [bx - 0.36, bx + 0.36]) rbox(P, "pillow", [x, b.top + 0.04, b.z0 + 0.3], [0.62, 0.13, 0.36], 0.06);
  // ---- nightstand + lamp (shade drawn separately) + phone; the print over the bed
  const n = MOTEL.night;
  rbox(P, "wood", [n[0], n[1] / 2, n[2]], [0.46, n[1], 0.42], 0.012, 0, 0.6);
  box(P, "woodDark", [n[0] - 0.2, n[0] + 0.2], [0.3, 0.32], [n[2] + 0.2, n[2] + 0.212]);
  cyl(P, "lampBase", [n[0], n[1], n[2]], 0.07, 0.05, 0.05, 18); cyl(P, "brass", [n[0], n[1] + 0.05, n[2]], 0.012, 0.012, 0.26, 8);
  rbox(P, "phone", [n[0] - 0.02, n[1] + 0.035, n[2] + 0.12], [0.2, 0.07, 0.16], 0.02, 0.3);
  box(P, "frameDark", [bx - 0.42, bx + 0.42], [1.42, 2.0], [Z0, Z0 + 0.025]);
  plane(P, "print", [bx, 1.71, Z0 + 0.027], 0.76, 0.5, [0, 0, 0]);
  // ---- the dresser, mirror, TV, the entry door
  const d = MOTEL.dresser, mi = MOTEL.mirror;
  rbox(P, "wood", [(d.x0 + d.x1) / 2, d.h / 2, (d.z0 + d.z1) / 2], [d.x1 - d.x0, d.h, d.z1 - d.z0], 0.012, 0, 0.6);
  for (const y of [0.2, 0.45, 0.68]) box(P, "woodDark", [d.x0 + 0.04, d.x1 - 0.04], [y - 0.006, y + 0.006], [d.z0 - 0.004, d.z0]);
  box(P, "frameDark", [mi.x - mi.w / 2 - 0.04, mi.x + mi.w / 2 + 0.04], [mi.y - mi.h / 2 - 0.04, mi.y + mi.h / 2 + 0.04], [Z1 - 0.03, Z1]);
  box(P, "brass", [mi.x - 0.32, mi.x + 0.32], [mi.y + mi.h / 2 + 0.1, mi.y + mi.h / 2 + 0.16], [Z1 - 0.06, Z1]);   // the vanity light bar
  rbox(P, "tv", [d.x1 - 0.28, d.h + 0.2, d.z0 + 0.26], [0.46, 0.4, 0.42], 0.03, -0.35);
  box(P, "door", [MOTEL.door.x0, MOTEL.door.x1], [0, MOTEL.door.h], [Z1 - 0.01, Z1 + 0.04]);
  box(P, "trim", [MOTEL.door.x0 - 0.06, MOTEL.door.x1 + 0.06], [MOTEL.door.h, MOTEL.door.h + 0.06], [Z1 - 0.02, Z1]);
  cyl(P, "brass", [MOTEL.door.x1 - 0.08, 1.0, Z1 - 0.01], 0.025, 0.025, 0.05, 12, [-Math.PI / 2, 0, 0]);
  box(P, "metal", [MOTEL.door.x1 - 0.16, MOTEL.door.x1 - 0.06], [1.45, 1.47], [Z1 - 0.02, Z1 - 0.01]);
  // ---- bathroom: tiles, the tub (shell + inner basin), toilet, sink, the door leaf (open against the wall), the rod
  const tb = MOTEL.tub;
  box(P, "tiles", [B.x0, B.x1], [0, H], [Z0 - 0.1, Z0], 1);
  box(P, "tiles", [B.x1, B.x1 + 0.1], [0, H], [Z0, B.z1], 1);
  box(P, "tiles", [B.x0, B.x1], [0, H], [B.z1, B.z1 + 0.1], 1);
  box(P, "tub", [tb.x0, tb.x1], [0, 0.06], [tb.z0, tb.z1]);
  box(P, "tub", [tb.x0, tb.x1], [0.06, tb.h], [tb.z1 - 0.07, tb.z1]);
  box(P, "tub", [tb.x0, tb.x1], [0.06, tb.h], [tb.z0, tb.z0 + 0.05]);
  box(P, "tub", [tb.x0, tb.x0 + 0.07], [0.06, tb.h], [tb.z0, tb.z1]); box(P, "tub", [tb.x1 - 0.07, tb.x1], [0.06, tb.h], [tb.z0, tb.z1]);
  box(P, "tubIn", [tb.x0 + 0.07, tb.x1 - 0.07], [0.06, 0.07], [tb.z0 + 0.05, tb.z1 - 0.07]);
  cyl(P, "chrome", [tb.x1 - 0.2, 0.75, Z0], 0.02, 0.02, 0.12, 10, [Math.PI / 2, 0, 0]);
  cyl(P, "chrome", [tb.x1 - 0.2, 1.85, Z0], 0.015, 0.015, 0.16, 10, [Math.PI / 2, 0, 0]);
  cyl(P, "chrome", [B.x0 + 0.02, MOTEL.rodY, MOTEL.rodZ], 0.012, 0.012, B.x1 - B.x0 - 0.04, 8, [0, 0, -Math.PI / 2]);
  const tx = B.x1 - 0.36, tz = -0.95;     // the toilet against the far wall, facing -x
  cyl(P, "porcelain", [tx, 0, tz], 0.14, 0.17, 0.4, 20); rbox(P, "porcelain", [tx - 0.02, 0.41, tz], [0.44, 0.04, 0.36], 0.02);
  rbox(P, "porcelain", [B.x1 - 0.1, 0.62, tz], [0.18, 0.36, 0.42], 0.025);
  rbox(P, "porcelain", [3.3, 0.82, B.z1 - 0.2], [0.48, 0.12, 0.36], 0.03); cyl(P, "porcelain", [3.3, 0, B.z1 - 0.22], 0.06, 0.08, 0.78, 14);
  box(P, "frameDark", [3.0, 3.6], [1.1, 1.75], [B.z1 - 0.02, B.z1]);
  box(P, "door", [X1 + 0.1, X1 + 0.14], [0, bd.h - 0.01], [bd.z1 + 0.02, bd.z1 + 0.8]);
  box(P, "trim", [X1 - 0.02, B.x0], [bd.h, bd.h + 0.05], [bd.z0 - 0.05, bd.z1 + 0.05]);
  box(P, "ceil", [B.x0, B.x1], [H, H + 0.05], [Z0, B.z1], 2);
  return P;
}

/** one loose board's geometry centred on its own origin, with the floor's world uvs of its in-place spot (seamless) */
const boardGeo = (i: number) => memo(`ten:m:board${i}`, () => {
  const h = MOTEL.hole, cx = (h.x0 + h.x1) / 2, cz = h.z0 + BOARD * (i + 0.5);
  const g = new THREE.BoxGeometry(h.x1 - h.x0 - 0.004, 0.024, BOARD - 0.004);
  g.translate(cx, -0.012, cz); worldUV(g, 1); g.translate(-cx, 0.012, -cz);
  return g;
});

/** a point light whose shadow camera also sees the NOINK layer (the cast and the props live there) */
export const ShadowPoint: React.FC<{ position: V3; color: string; intensity: number; distance: number; decay?: number; map?: number; bias?: number }> = ({ position, color, intensity, distance, decay = 1.5, map = 1024, bias = -0.002 }) => {
  const l = useMemo(() => {
    const p = new THREE.PointLight();
    p.castShadow = true; p.shadow.mapSize.set(map, map); p.shadow.bias = bias; p.shadow.normalBias = 0.02;
    p.shadow.camera.layers.enable(NOINK); p.shadow.camera.near = 0.05;
    return p;
  }, [map, bias]);
  l.position.set(...position); l.color.set(color); l.intensity = intensity; l.distance = distance; l.decay = decay;
  return <primitive object={l} dispose={null} />;
};

// ---------------------------------------------------------------- moving / lit parts
const D = {
  box: () => memo("ten:m:gbox", () => new THREE.BoxGeometry(1, 1, 1)),
  shade: () => memo("ten:m:gshade", () => new THREE.CylinderGeometry(0.11, 0.17, 0.22, 28, 1, true)),
  bulb: () => memo("ten:m:gbulb", () => new THREE.SphereGeometry(0.035, 14, 10)),
};
const MM = {
  board: () => memo("ten:m:board", () => std("#9a6a42", 0.6)),
  grille: () => memo("ten:m:grille", () => std("#d8d2c2", 0.5, 0.4)),
  shadeOn: () => memo("ten:m:shadeOn", () => new THREE.MeshStandardMaterial({ color: "#f4dcae", roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 0.9 })),
  bulb: () => memo("ten:m:bulb", () => glow("#fff0c8", 4)),
  curtainWin: () => memo("ten:m:curtW", () => new THREE.MeshStandardMaterial({ color: "#8a4a3a", roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color("#ff3a7a"), emissiveIntensity: 0.12 })),
  shower: () => memo("ten:m:shower", () => new THREE.MeshStandardMaterial({ color: "#e9eef0", roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.86 })),
  ring: () => memo("ten:m:ringM", () => std("#d8dde0", 0.2, 1)),
  bathLight: () => memo("ten:m:bathL", () => glow("#f2f6ff", 3)),
  mirror: () => memo("ten:m:mirror", () => std("#9aa4a8", 0.06, 1, { envMapIntensity: 0.8 })),
  tvScreen: () => memo("ten:m:tvS", () => std("#20262a", 0.15, 0.2)),
  tvOn: () => memo("ten:m:tvOn", () => glow("#9cb4e8", 1.3)),
  dome: () => memo("ten:m:dome", () => glow("#ffe2b8", 2.2)),
};
/** a curtain panel: vertical folds (sine), hanging from y1 to y0 along an axis; width w, centre c */
const curtainGeo = (key: string, w: number, h: number, folds: number, amp: number) => memo(`ten:m:curt:${key}`, () => {
  const g = new THREE.PlaneGeometry(w, h, Math.max(8, folds * 8), 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, amp * Math.sin((p.getX(i) / w) * folds * Math.PI * 2));
  g.computeVertexNormals();
  return g;
});
/** the window curtains (two panels with a gap at MOTEL.win.gap) */
const WinCurtains: React.FC = () => {
  const w = MOTEL.win, gap = 0.16, yTop = 2.26, yBot = 0.78, hh = yTop - yBot;
  const zA0 = w.z0 - 0.3, zA1 = w.gap - gap / 2, zB0 = w.gap + gap / 2, zB1 = w.z1 + 0.3;
  const panel = (z0: number, z1: number, key: string) => (
    <mesh key={key} geometry={curtainGeo(`win${key}`, z1 - z0, hh, Math.round((z1 - z0) / 0.14), 0.03)} material={MM.curtainWin()}
      position={[X0 + 0.16, yBot + hh / 2, (z0 + z1) / 2]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow layers={NOINK} />
  );
  return <>{panel(zA0, zA1, "a")}{panel(zB0, zB1, "b")}</>;
};
/** the shower curtain on its rod: open = bunched at the tap end (x1), closed = drawn across the tub */
const ShowerCurtain: React.FC<{ k: number }> = ({ k }) => {
  const t = MOTEL.tub, full = t.x1 - t.x0 - 0.04, wmin = 0.32, wdt = wmin + (full - wmin) * Math.min(1, Math.max(0, k));
  const folds = Math.round(16 * (wmin / wdt) * 0 + 14);
  const h = 1.78, x1 = t.x1 - 0.02, x0 = x1 - wdt;
  const amp = 0.02 + 0.06 * (1 - wdt / full);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(wdt, h, 96, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, amp * Math.sin(((p.getX(i) + wdt / 2) / wdt) * folds * Math.PI * 2));
    g.computeVertexNormals();
    return g;
  }, [wdt, amp, folds]);
  const rings = Array.from({ length: 12 }, (_, i) => x0 + (i / 11) * wdt);
  return (
    <group>
      <mesh geometry={geo} material={MM.shower()} position={[(x0 + x1) / 2, MOTEL.rodY - 0.04 - h / 2, MOTEL.rodZ]} castShadow receiveShadow layers={NOINK} />
      {rings.map((x, i) => <mesh key={i} geometry={D.box()} material={MM.ring()} position={[x, MOTEL.rodY - 0.012, MOTEL.rodZ]} scale={[0.008, 0.05, 0.03]} layers={NOINK} />)}
    </group>
  );
};
/** the vent grille: louvres in a frame; on the opening (k = 0) or lying face up on the floor left of it (k = 1) */
export const ventGrilleMatrix = (k: number) => {
  const v = MOTEL.vent, kk = Math.min(1, Math.max(0, k));
  const on = new THREE.Vector3((v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2, Z0 + 0.012);
  const off = new THREE.Vector3(v.x0 - 0.13, 0.012, Z0 + 0.86);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 * kk, 0.12 * kk, 0));
  return new THREE.Matrix4().compose(on.lerp(off, kk), q, new THREE.Vector3(1, 1, 1));
};
const Grille: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => {
  const v = MOTEL.vent, w = v.x1 - v.x0 + 0.02, h = v.y1 - v.y0 + 0.02, n = 9;
  return (
    <group matrixAutoUpdate={false} matrix={m}>
      {[[0, h / 2 - 0.01, w, 0.02], [0, -h / 2 + 0.01, w, 0.02]].map(([x, y, sx, sy], i) => <mesh key={`h${i}`} geometry={D.box()} material={MM.grille()} position={[x, y, 0]} scale={[sx, sy, 0.02]} castShadow layers={NOINK} />)}
      {[-1, 1].map((s) => <mesh key={`v${s}`} geometry={D.box()} material={MM.grille()} position={[(s * (w - 0.02)) / 2, 0, 0]} scale={[0.02, h, 0.02]} castShadow layers={NOINK} />)}
      {Array.from({ length: n }, (_, i) => <mesh key={i} geometry={D.box()} material={MM.grille()} position={[0, -h / 2 + 0.03 + (i * (h - 0.06)) / (n - 1), 0.0]} rotation={[0.6, 0, 0]} scale={[w - 0.03, 0.028, 0.004]} castShadow layers={NOINK} />)}
    </group>
  );
};

/** the night outside the window: a backdrop, the parking-lot ground and the pink MOTEL neon sign on its pole */
const Outside: React.FC<{ neon: number }> = ({ neon }) => {
  const sky = memo("ten:m:skyMat", () => new THREE.MeshBasicMaterial({ map: nightTex(), fog: false }));
  const sign = memo("ten:m:signMat", () => new THREE.MeshBasicMaterial({ map: neonText("motel", "MOTEL", "#ff3a8a"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: true }));
  sign.color.setScalar(1.8 * neon);
  const N = MOTEL.neon;
  return (
    <group>
      <mesh position={[-16, 3, -1]} rotation={[0, Math.PI / 2, 0]} material={sky} layers={NOINK}><planeGeometry args={[40, 16]} /></mesh>
      <mesh position={[-6, -0.02, -1]} rotation={[-Math.PI / 2, 0, 0]} material={memo("ten:m:lot", () => std("#16161a", 0.9))} receiveShadow layers={NOINK}><planeGeometry args={[12, 14]} /></mesh>
      <mesh position={[N[0] - 0.05, N[1], N[2]]} material={memo("ten:m:signBox", () => std("#1d1e24", 0.6))} layers={NOINK}><boxGeometry args={[0.1, 0.9, 2.6]} /></mesh>
      <mesh position={[N[0] + 0.01, N[1], N[2]]} rotation={[0, Math.PI / 2, 0]} material={sign} layers={NOINK}><planeGeometry args={[2.5, 0.62]} /></mesh>
      <mesh position={[N[0] - 0.05, N[1] / 2 - 0.4, N[2]]} material={memo("ten:m:pole", () => std("#2a2a2e", 0.5, 0.6))} layers={NOINK}><boxGeometry args={[0.1, N[1] + 0.2, 0.1]} /></mesh>
    </group>
  );
};

export type MotelProps = {
  boards?: number;            // 0 in place .. 1 lifted and lying beside the hole
  grille?: number;            // 0 on the vent .. 1 off, leaning on the wall
  shower?: number;            // 0 open .. 1 drawn across the tub
  lamp?: number;              // bedside lamp 0..1
  neon?: number;              // neon sign brightness 0..1 (flicker it from the shot)
  bathLight?: number;         // bathroom ceiling light 0..1
  outside?: boolean;          // draw the night outside the window (default true)
  tvOn?: number;              // the TV left on (a cool glow, default 1)
};
/** the room (static geometry once per page + the moving parts) */
export const MotelRoom: React.FC<MotelProps> = ({ boards = 0, grille = 0, shower = 0, lamp = 1, neon = 1, bathLight = 1, outside = true, tvOn = 1 }) => {
  const TEX = "last/home/tex";
  const floor = usePBR({ albedo: `${TEX}/laminate_floor_02/color.jpg`, normal: `${TEX}/laminate_floor_02/normal_gl.jpg`, arm: `${TEX}/laminate_floor_02/arm.jpg`, roughnessValue: 0.75, metalness: 0, color: "#c89a72" });
  const wood = usePBR({ albedo: `${TEX}/dark_wood/color.jpg`, normal: `${TEX}/dark_wood/normal_gl.jpg`, arm: `${TEX}/dark_wood/arm.jpg`, roughnessValue: 0.6, metalness: 0, color: "#c89870" });
  const plaster = usePBR({ albedo: `${TEX}/painted_plaster_wall/color.jpg`, normal: `${TEX}/painted_plaster_wall/normal_gl.jpg`, roughnessValue: 0.95, normalScale: 0.6, color: "#e6dfcf" });
  const parts = useMemo(() => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]), []);
  const M = memo("ten:m:mats", () => ({
    paper: new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.92 }),
    spread: new THREE.MeshStandardMaterial({ map: spreadTex(), roughness: 1 }),
    tiles: new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.3 }),
    bathFloor: new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.4, color: "#c8ccc4" }),
    print: new THREE.MeshStandardMaterial({ map: printTex(), roughness: 0.7 }),
    cavity: std("#17110c", 1), joist: std("#5a4430", 0.9), dust: std("#3a3026", 1), duct: std("#2a2c2e", 0.6, 0.6),
    ventFrame: std("#d8d2c2", 0.5, 0.4), frame: std("#d9d4c8", 0.5), sill: std("#d9d4c8", 0.5), ac: std("#d9d2bd", 0.55),
    acGrille: std("#8c877a", 0.6), acPanel: std("#bcb5a0", 0.5),
    glass: std("#1a2030", 0.05, 0, { transparent: true, opacity: 0.25, depthWrite: false }),
    mattress: std("#ece6d8", 0.95), pillow: std("#f1ece0", 0.95), woodDark: std("#3a261a", 0.6), lampBase: std("#3f6f73", 0.4),
    brass: std("#b8903a", 0.3, 0.9), phone: std("#c8b89a", 0.5), frameDark: std("#2a2018", 0.5), tv: std("#2a2826", 0.5),
    door: std("#8a5a3a", 0.6), trim: std("#e0d8c8", 0.5), skirt: std("#6a4a32", 0.6), metal: std("#8e9094", 0.35, 0.8),
    hanger: std("#7a7c80", 0.35, 0.8), blanketA: std("#c8913a", 1), blanketB: std("#7a8a6a", 1), luggageRack: std("#6a4a32", 0.6),
    shelf: std("#d0c6b0", 0.7), tub: std("#f1efe8", 0.25), tubIn: std("#e8e6de", 0.2), chrome: std("#dfe3e6", 0.12, 1),
    porcelain: std("#f3f1ea", 0.2), ceil: std("#e8e2d2", 0.95),
  }) as Record<string, THREE.Material>);
  if (!floor || !wood || !plaster) return null;
  const matOf = (k: string): THREE.Material => (k === "floor" ? floor : k === "wood" || k === "board" ? wood : k === "ceil" ? plaster : M[k] ?? M.trim);
  const v = MOTEL.vent, n = MOTEL.night, mi = MOTEL.mirror, tv = MOTEL.dresser;
  return (
    <group>
      {parts.map(([k, g]) => (
        <mesh key={k} geometry={g} material={matOf(k)} castShadow={!["glass", "floor", "ceil", "bathFloor", "print", "cavity", "dust"].includes(k)} receiveShadow={k !== "glass"} frustumCulled={false} layers={NOINK} />
      ))}
      {/* the three loose boards (the floor PBR, so they match the floor) */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} geometry={boardGeo(i)} material={floor} matrixAutoUpdate={false} matrix={boardMatrix(i, boards)} castShadow receiveShadow layers={NOINK} />
      ))}
      <Grille m={ventGrilleMatrix(grille)} />
      {/* bedside lamp: the shade glows, a bulb under it */}
      <mesh geometry={D.shade()} material={lamp > 0 ? MM.shadeOn() : memo("ten:m:shadeOff", () => std("#e8d6b0", 0.9, 0, { side: THREE.DoubleSide }))} position={[n[0], n[1] + 0.33, n[2]]} castShadow={false} layers={NOINK} />
      <mesh geometry={D.bulb()} material={MM.bulb()} position={[n[0], n[1] + 0.3, n[2]]} scale={lamp > 0 ? 1 : 0.001} layers={NOINK} />
      <WinCurtains />
      <ShowerCurtain k={shower} />
      {/* mirror glass, TV screen, the bathroom ceiling light */}
      <mesh geometry={D.box()} material={MM.mirror()} position={[mi.x, mi.y, Z1 - 0.034]} scale={[mi.w, mi.h, 0.006]} layers={NOINK} />
      <mesh geometry={D.box()} material={tvOn > 0 ? MM.tvOn() : MM.tvScreen()} position={[tv.x1 - 0.28 - 0.06, tv.h + 0.2, tv.z0 + 0.04]} rotation={[0, -0.35, 0]} scale={[0.34, 0.28, 0.01]} layers={NOINK} />
      <mesh geometry={D.box()} material={bathLight > 0 ? MM.bathLight() : MM.tvScreen()} position={[3.0, H - 0.02, -1.3]} scale={[0.5, 0.04, 0.3]} layers={NOINK} />
      {[-0.22, 0, 0.22].map((dx) => <mesh key={dx} geometry={D.bulb()} material={MM.bulb()} position={[mi.x + dx, mi.y + mi.h / 2 + 0.1, Z1 - 0.07]} scale={0.9} layers={NOINK} />)}
      {/* the ceiling fixture over the foot of the bed: a frosted glass dome */}
      <mesh geometry={D.bulb()} material={MM.dome()} position={[CEIL_LIGHT[0], H - 0.01, CEIL_LIGHT[2]]} scale={[4, 1.4, 4]} layers={NOINK} />
      {outside ? <Outside neon={neon} /> : null}
    </group>
  );
};

/** the room's lights: bedside lamp (warm key, shadows), neon spill through the curtain gap (pink, pulsing with `neon`),
 *  the bathroom ceiling light (cool, through the open door), a dim ceiling bounce. The toon key (LookRig) points from
 *  `hero` toward the lamp (or `keyFrom`), so the hero is shaded by the lamp. */
export const MotelLights: React.FC<{ hero: V3; lamp?: number; neon?: number; bathLight?: number; tvOn?: number; keyFrom?: V3; keyI?: number; shadow?: number }> = ({ hero, lamp = 1, neon = 1, bathLight = 1, tvOn = 1, keyFrom, keyI = 0.5, shadow = 4 }) => {
  const L = keyFrom ?? MOTEL.lampBulb;
  const dir: V3 = [L[0] - hero[0], L[1] + 0.6 - hero[1], L[2] - hero[2]];
  const g = MOTEL.win.gap;
  return (
    <>
      <LookRig look="night" background={false} sunWorld={dir} target={hero} shadowSize={shadow} keyColor="#ffc890" keyI={keyI * lamp}
        sky="#4a4a6a" ground="#3a2a20" fillI={0.35} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.1} />
      {/* the TV left on (no picture detail, just its cool glow): a soft fill from the front of the room */}
      {tvOn > 0 ? <pointLight position={[1.0, 1.05, 1.35]} color="#90a8e0" intensity={2.0 * tvOn} distance={5} decay={1.4} /> : null}
      {/* the ceiling fixture (warm, no shadows): lifts the room so the khaki bags read */}
      <pointLight position={[CEIL_LIGHT[0], H - 0.12, CEIL_LIGHT[2]]} color="#ffdcb0" intensity={5.5} distance={7} decay={1.3} />
      {lamp > 0 ? <ShadowPoint position={[MOTEL.lampBulb[0], MOTEL.lampBulb[1] - 0.08, MOTEL.lampBulb[2] + 0.04]} color="#ffbf78" intensity={4.2 * lamp} distance={7} decay={1.5} /> : null}
      {lamp > 0 ? <pointLight position={[MOTEL.lampBulb[0], 2.3, MOTEL.lampBulb[2] + 0.4]} color="#ffbf78" intensity={0.8 * lamp} distance={5} decay={1.2} /> : null}
      <pointLight position={[X0 + 0.45, 1.5, g]} color="#ff3c86" intensity={1.3 * neon} distance={3.6} decay={1.7} />
      <pointLight position={[X0 + 0.3, 2.1, g - 0.5]} color="#ff4a90" intensity={0.4 * neon} distance={2.6} decay={1.4} />
      {bathLight > 0 ? <ShadowPoint position={[3.0, 2.3, -1.3]} color="#dfe8ff" intensity={3.0 * bathLight} distance={5} decay={1.6} map={512} bias={-0.003} /> : null}
      <pointLight position={[0.2, 2.35, 0.4]} color="#8890b0" intensity={0.35} distance={6} decay={1.2} />
      {/* the vanity bulbs over the mirror */}
      <pointLight position={[MOTEL.mirror.x, MOTEL.mirror.y + MOTEL.mirror.h / 2 + 0.06, Z1 - 0.2]} color="#ffd9a8" intensity={1.6} distance={3.5} decay={1.6} />
    </>
  );
};
/** the neon sign's slow buzz-flicker (0.8..1) with a rare short drop */
export const neonFlicker = (f: number) => {
  const drop = (f % 97) > 90 && (f % 97) < 93 ? 0.35 : 0;
  return 0.9 + 0.08 * Math.sin(f * 0.7) * Math.sin(f * 0.23) - drop;
};
