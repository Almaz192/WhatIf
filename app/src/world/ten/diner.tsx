// What If 04 "Ten Million" (agent B): the roadside diner at night - ONE set for s3 (the cheapest order, the one-dollar
// tip), s10 (the flashback: the waitress shows a detective the camera footage) and s11a (the dollar pinned on the wall).
// Metres, y up, floor y = 0, ceiling 3.0. Interior x [-4.2, 3.4] x z [-2.3, 3.6]:
//   counter     along x [-3.2, 2.6], top 1.05, z [-0.34, 0.36]; customers on the +z side on red chrome stools
//               (STOOL_X at z 0.74, the hero on stool 5), staff on the -z side; the till (REGISTER) on the counter near
//               the right end, a small CCTV MONITOR next to it (screen to the staff; it can be turned to the customer side)
//   back wall   z = -2.3: a back counter (coffee machine with two pots, a pie stand under a dome, a shake mixer, mugs),
//               the kitchen pass-through (warm light), a letter menu board, the red "DINER" neon in a blue tube frame,
//               the wall of "first dollars" (framed $1 bills, left), and above the till a small wall-mounted security
//               CAMERA aimed at the counter stools (red LED) - it pays off in s10
//   front       z = 3.6: big windows onto the dark parking lot (his old car; in s10 a police car with its light bar going),
//               booths along the windows; the entry door on the right
//   lights      pendant lamps over the counter (warm, the key), the neon (red spill), the kitchen pass, the jukebox glow,
//               the police lights through the windows (s10)
// The CCTV camera can render a live picture into the monitor (<CctvMonitor>): it sees the set (layer 0) and the FOOTAGE
// layer (FOOT) only, never NOINK - so the present-day cast (on NOINK) is not in the picture, while a "recorded" hero and
// props put on FOOT appear only on the monitor. Render-safe: geometry / textures once per page (memo); uniforms, camera
// poses and visibility set during render; the render-target pass runs in useFrame before the engine's composer.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { UNTONE_GLSL } from "../../engine/tone";
import { memo, rng } from "../util";
import { Car } from "../last/cars";
import { Parts, V3, box, rbox, cyl, plane, mergeAll, wallWithHoles, std, glow, canvasTex, neonText } from "./motelKit";
import { ShadowPoint } from "./motel";

/** the layer of things that exist only in the recorded footage (the CCTV camera sees it, the shot camera does not) */
export const FOOT = 5;
const H = 3.0;
const D2R = Math.PI / 180;
export const DINER = {
  H, X0: -4.2, X1: 3.4, Z0: -2.3, Z1: 3.6,
  counter: { x0: -3.2, x1: 2.6, z0: -0.34, z1: 0.36, top: 1.05 },
  stoolZ: 0.74, stoolX: [-2.6, -1.85, -1.1, -0.35, 0.4, 1.15, 1.9], seat: 0.76,
  hero: 5,                                         // his stool index (x 1.15)
  back: { x0: -3.4, x1: 2.8, z0: -2.3, z1: -1.68, top: 0.95 },
  pass: { x0: -1.6, x1: 0.0, y0: 1.35, y1: 2.0 },
  menu: { x0: 0.45, x1: 2.05, y0: 2.05, y1: 2.62 },
  neon: { x: -2.7, y: 2.42, w: 1.6, h: 0.5 },
  dollars: { x0: -3.55, x1: -2.15, y0: 1.32, y1: 1.98 },
  pin: [-2.0, 1.65, -2.3] as V3,                   // where his dollar gets pinned (s11a), on the wall surface, beside the frames
  register: [2.2, 1.05, -0.04] as V3,
  monitor: [2.45, 1.05, -0.12] as V3,
  cam: [2.2, 2.5, -2.1] as V3,                     // the CCTV lens (on its wall bracket)
  win: { y0: 0.95, y1: 2.55 },
  door: { x0: 2.45, x1: 3.25 },
  pendants: [-2.4, -0.9, 0.6, 2.0],
  pendY: 2.3,
};
export const stoolAt = (i: number): V3 => [DINER.stoolX[i], DINER.seat, DINER.stoolZ];
/** where the CCTV looks (zoomed on his place at the counter: his hands, the check, his face) */
export const CAM_AIM: V3 = [1.3, 1.16, 0.42];
const { X0, X1, Z0, Z1 } = DINER;

// ---------------------------------------------------------------- textures
const checkerTex = () => canvasTex("checker", 512, 512, (g) => {
  const r = rng(31);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const dark = (x + y) % 2 === 1, v = dark ? 28 + r() * 8 : 226 + r() * 10;
    g.fillStyle = dark ? `rgb(${v},${v},${v + 4})` : `rgb(${v},${v - 4},${v - 14})`; g.fillRect(x * 64, y * 64, 64, 64);
  }
  g.strokeStyle = "rgba(90,80,70,0.5)"; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
  for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.05 * r()})`; g.fillRect(r() * 512, r() * 512, 3, 2); }
}, [1 / 2.4, 1 / 2.4]);
/** the counter top: cream laminate with the 50s boomerang flecks */
const laminateTex = () => canvasTex("laminate", 512, 512, (g) => {
  g.fillStyle = "#efe6d0"; g.fillRect(0, 0, 512, 512);
  const r = rng(5), cols = ["#d8a840", "#3f8f8a", "#c8643c", "#8a8a8a"];
  for (let k = 0; k < 140; k++) {
    g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * Math.PI * 2);
    g.strokeStyle = cols[k % 4]; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, 4); g.quadraticCurveTo(0, -8, 12, 4); g.stroke(); g.restore();
  }
  for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(60,50,40,${0.08 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}, [1 / 0.8, 1 / 0.8]);
/** wall: cream plaster above, teal wainscot below with a red stripe (the uv v is the height in metres) */
const wallTex = () => canvasTex("dwall", 256, 1024, (g) => {
  const y = (m: number) => 1024 - (m / 3) * 1024;
  g.fillStyle = "#efe2c4"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#3f8f8a"; g.fillRect(0, y(1.0), 256, 1024 - y(1.0));
  g.fillStyle = "#c8343a"; g.fillRect(0, y(1.08), 256, y(1.0) - y(1.08));
  g.fillStyle = "#d8dcde"; g.fillRect(0, y(1.11), 256, y(1.08) - y(1.11));
  const r = rng(77);
  for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(60,50,30,${0.05 * r()})`; g.fillRect(r() * 256, r() * 1024, 2, 2); }
}, [1 / 1.0, 1 / 3.0]);
/** the letter menu board: white plastic letters on black felt (prices, the cheapest is the toast) */
const menuTex = () => canvasTex("menu", 1024, 360, (g) => {
  g.fillStyle = "#151515"; g.fillRect(0, 0, 1024, 360);
  for (let y = 0; y < 360; y += 6) { g.fillStyle = "rgba(255,255,255,0.03)"; g.fillRect(0, y, 1024, 2); }
  g.fillStyle = "#f4f0e6"; g.font = "bold 46px 'Courier New', monospace"; g.textBaseline = "middle";
  const rows = [["BURGER", "6.95"], ["EGGS + BACON", "4.95"], ["PIE", "3.25"], ["COFFEE", "1.25"], ["TOAST", "0.95"]];
  rows.forEach(([a, b], i) => { g.textAlign = "left"; g.fillText(a, 60, 44 + i * 66); g.textAlign = "right"; g.fillText(b, 964, 44 + i * 66); });
});
/** a framed first dollar (different bills, a note under some), drawn into one atlas cell */
const dollarFrameTex = (i: number) => canvasTex(`dframe${i}`, 256, 200, (g) => {
  g.fillStyle = ["#f4efe2", "#efe6d4", "#f6f0e0"][i % 3]; g.fillRect(0, 0, 256, 200);
  g.save(); g.translate(128, 86); g.rotate((rng(i + 3)() - 0.5) * 0.12);
  g.fillStyle = "#d9dcc6"; g.fillRect(-100, -42, 200, 84);
  g.strokeStyle = "#3d5a44"; g.lineWidth = 4; g.strokeRect(-96, -38, 192, 76);
  g.fillStyle = "#b9c4a8"; g.beginPath(); g.ellipse(0, 0, 24, 28, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2f4a38"; g.font = "bold 26px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("1", -74, -20); g.fillText("1", 74, 20); g.font = "bold 34px Georgia, serif"; g.fillText("1", 0, 2);
  g.restore();
  // a handwritten line under the bill (no readable words: scribble)
  g.strokeStyle = "#3a3040"; g.lineWidth = 2; g.beginPath();
  const r = rng(i * 7 + 1);
  for (let x = 40; x < 216; x += 4) { const yy = 168 + Math.sin(x * 0.4 + i) * 4 + (r() - 0.5) * 3; x === 40 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
  g.stroke();
});
const nightLotTex = () => canvasTex("lot", 1024, 512, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, "#03050c"); sky.addColorStop(0.55, "#0a1222"); sky.addColorStop(1, "#141826");
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
  const r = rng(9);
  g.fillStyle = "#04050a"; g.beginPath(); g.moveTo(0, 330);
  for (let x = 0; x <= 1024; x += 14) g.lineTo(x, 300 + r() * 50);
  g.lineTo(1024, 512); g.lineTo(0, 512); g.fill();
  for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.6 ? "rgba(255,190,110,0.9)" : "rgba(210,225,255,0.85)"; g.fillRect(r() * 1024, 330 + r() * 70, 3, 3); }
});

// ---------------------------------------------------------------- the static set
function build(): Parts {
  const P: Parts = {};
  const c = DINER.counter, b = DINER.back, ps = DINER.pass, w = DINER.win, dr = DINER.door;
  box(P, "floor", [X0, X1], [-0.06, 0], [Z0, Z1], 1);
  box(P, "ceil", [X0, X1], [H, H + 0.05], [Z0, Z1], 2);
  // walls (the wall texture maps v = height)
  wallWithHoles(P, "wall", "z", [Z0 - 0.15, Z0], [X0, X1], H, [{ a: [ps.x0, ps.x1], y: [ps.y0, ps.y1] }], 1);
  box(P, "wall", [X0 - 0.15, X0], [0, H], [Z0, Z1], 1);
  box(P, "wall", [X1, X1 + 0.15], [0, H], [Z0, Z1], 1);
  // front: a low wall under the windows, a header over them, mullions; the door
  box(P, "wall", [X0, dr.x0], [0, w.y0], [Z1, Z1 + 0.15], 1);
  box(P, "wall", [X0, X1], [w.y1, H], [Z1, Z1 + 0.15], 1);
  box(P, "wall", [dr.x1, X1], [0, w.y1], [Z1, Z1 + 0.15], 1);
  for (let x = X0; x <= dr.x0 + 1e-6; x += (dr.x0 - X0) / 5) box(P, "chrome", [x - 0.04, x + 0.04], [w.y0, w.y1], [Z1 + 0.02, Z1 + 0.1]);
  box(P, "chrome", [X0, dr.x0], [w.y0 - 0.04, w.y0], [Z1 - 0.06, Z1 + 0.12]);
  box(P, "chrome", [dr.x0 - 0.04, dr.x1 + 0.04], [0, w.y1], [Z1 + 0.04, Z1 + 0.1]);
  plane(P, "glass", [(X0 + dr.x0) / 2, (w.y0 + w.y1) / 2, Z1 + 0.06], dr.x0 - X0, w.y1 - w.y0, [0, Math.PI, 0]);
  // ---- the counter: base, chrome band, front panel, top, overhang edge; the staff-side shelves
  box(P, "panel", [c.x0, c.x1], [0.1, 0.96], [c.z0 + 0.08, c.z1 - 0.06]);
  box(P, "kick", [c.x0 + 0.02, c.x1 - 0.02], [0, 0.1], [c.z0 + 0.1, c.z1 - 0.12]);
  box(P, "chrome", [c.x0, c.x1], [0.88, 0.94], [c.z1 - 0.065, c.z1 - 0.05]);
  box(P, "chrome", [c.x0, c.x1], [0.3, 0.33], [c.z1 - 0.065, c.z1 - 0.05]);
  box(P, "top", [c.x0 - 0.04, c.x1 + 0.04], [c.top - 0.04, c.top], [c.z0, c.z1], 1);
  box(P, "chrome", [c.x0 - 0.04, c.x1 + 0.04], [c.top - 0.05, c.top - 0.005], [c.z1, c.z1 + 0.012]);
  box(P, "chrome", [c.x0 - 0.052, c.x0 - 0.04], [c.top - 0.05, c.top - 0.005], [c.z0, c.z1]);
  box(P, "chrome", [c.x1 + 0.04, c.x1 + 0.052], [c.top - 0.05, c.top - 0.005], [c.z0, c.z1]);
  for (const y of [0.35, 0.7]) box(P, "steel", [c.x0 + 0.05, c.x1 - 0.05], [y - 0.012, y], [c.z0 - 0.02, c.z0 + 0.08]);
  // stacked plates and glasses on the staff shelves
  for (let i = 0; i < 6; i++) cyl(P, "plate", [-2.4 + i * 0.9, 0.7, c.z0 + 0.0], 0.11, 0.11, 0.08, 18);
  // ---- stools
  DINER.stoolX.forEach((x) => {
    cyl(P, "chrome", [x, 0, DINER.stoolZ], 0.2, 0.2, 0.03, 24);
    cyl(P, "chrome", [x, 0.03, DINER.stoolZ], 0.035, 0.035, DINER.seat - 0.11, 12);
    cyl(P, "chrome", [x, 0.3, DINER.stoolZ], 0.16, 0.16, 0.02, 20);
    cyl(P, "chrome", [x, DINER.seat - 0.1, DINER.stoolZ], 0.16, 0.18, 0.02, 24);
    cyl(P, "vinyl", [x, DINER.seat - 0.08, DINER.stoolZ], 0.19, 0.19, 0.08, 28);
    cyl(P, "vinylTop", [x, DINER.seat - 0.004, DINER.stoolZ], 0.18, 0.16, 0.012, 28);
  });
  // ---- back counter + its stuff
  box(P, "panelBack", [b.x0, b.x1], [0, b.top - 0.04], [b.z0, b.z1 - 0.02]);
  box(P, "top", [b.x0, b.x1], [b.top - 0.04, b.top], [b.z0, b.z1], 1);
  box(P, "chrome", [b.x0, b.x1], [b.top - 0.045, b.top - 0.005], [b.z1, b.z1 + 0.01]);
  for (let x = b.x0 + 0.6; x < b.x1; x += 0.6) box(P, "gap", [x - 0.005, x + 0.005], [0.12, b.top - 0.08], [b.z1 - 0.025, b.z1 - 0.015]);
  // coffee machine (two warmers, two pots), the shake mixer, mugs, the pie stand
  rbox(P, "steel", [-0.6, b.top + 0.3, -2.12], [0.5, 0.6, 0.34], 0.02);
  box(P, "black", [-0.82, -0.38], [b.top, b.top + 0.02], [-2.0, -1.78]);
  for (const x of [-0.72, -0.48]) { cyl(P, "potGlass", [x, b.top + 0.02, -1.9], 0.07, 0.065, 0.16, 18); cyl(P, "black", [x, b.top + 0.16, -1.9], 0.06, 0.04, 0.05, 16); }
  rbox(P, "mint", [0.7, b.top + 0.22, -2.1], [0.16, 0.44, 0.2], 0.03); cyl(P, "steel", [0.7, b.top + 0.04, -1.98], 0.05, 0.06, 0.18, 14);
  for (let i = 0; i < 8; i++) cyl(P, "mugW", [1.1 + (i % 4) * 0.11, b.top + Math.floor(i / 4) * 0.1, -1.95], 0.042, 0.042, 0.095, 14);
  cyl(P, "chrome", [-2.1, b.top, -1.95], 0.12, 0.05, 0.16, 18); cyl(P, "plate", [-2.1, b.top + 0.16, -1.95], 0.17, 0.17, 0.015, 22);
  cyl(P, "pie", [-2.1, b.top + 0.175, -1.95], 0.14, 0.13, 0.05, 22);
  // ---- the kitchen pass-through: a shelf, the kitchen box behind (lit), a bell, ticket rail
  box(P, "steel", [ps.x0 - 0.06, ps.x1 + 0.06], [ps.y0 - 0.03, ps.y0], [Z0 - 0.15, Z0 + 0.14]);
  box(P, "kitchen", [ps.x0 - 0.3, ps.x1 + 0.3], [0, H], [Z0 - 1.2, Z0 - 1.18]);
  box(P, "kitchen", [ps.x0 - 0.3, ps.x1 + 0.3], [ps.y0 - 0.4, ps.y0 - 0.38], [Z0 - 1.2, Z0 - 0.15]);
  box(P, "steel", [ps.x0 - 0.2, ps.x1 + 0.2], [1.6, 1.62], [Z0 - 1.18, Z0 - 0.9]);
  box(P, "kitchen", [ps.x0 - 0.3, ps.x0 - 0.28], [0, H], [Z0 - 1.2, Z0 - 0.15]); box(P, "kitchen", [ps.x1 + 0.28, ps.x1 + 0.3], [0, H], [Z0 - 1.2, Z0 - 0.15]);
  box(P, "kitchen", [ps.x0 - 0.3, ps.x1 + 0.3], [H - 0.02, H], [Z0 - 1.2, Z0 - 0.15]);
  cyl(P, "chrome", [ps.x1 - 0.2, ps.y0, Z0 + 0.06], 0.04, 0.03, 0.04, 14); cyl(P, "chrome", [ps.x1 - 0.2, ps.y0 + 0.04, Z0 + 0.06], 0.008, 0.008, 0.02, 6);
  box(P, "chrome", [ps.x0, ps.x1], [ps.y1 - 0.06, ps.y1 - 0.045], [Z0 + 0.0, Z0 + 0.03]);
  for (let i = 0; i < 4; i++) box(P, "paper", [ps.x0 + 0.2 + i * 0.32, ps.x0 + 0.3 + i * 0.32], [ps.y1 - 0.2, ps.y1 - 0.05], [Z0 + 0.03, Z0 + 0.032]);
  // menu board + frame, the neon backing board, the dollar frames (each frame a box, its picture a plane)
  const m = DINER.menu;
  box(P, "frameDark", [m.x0 - 0.04, m.x1 + 0.04], [m.y0 - 0.04, m.y1 + 0.04], [Z0, Z0 + 0.03]);
  plane(P, "menu", [(m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2, Z0 + 0.032], m.x1 - m.x0, m.y1 - m.y0);
  const d = DINER.dollars, cols = 4, rows = 2, fw = (d.x1 - d.x0) / cols, fh = (d.y1 - d.y0) / rows;
  for (let i = 0; i < cols * rows; i++) {
    const cx = d.x0 + fw * (i % cols + 0.5), cy = d.y1 - fh * (Math.floor(i / cols) + 0.5) + (i % 2 ? 0.02 : -0.01);
    box(P, i % 3 ? "frameDark" : "frameGold", [cx - fw * 0.42, cx + fw * 0.42], [cy - fh * 0.4, cy + fh * 0.4], [Z0, Z0 + 0.022]);
    plane(P, `df${i % 3}`, [cx, cy, Z0 + 0.024], fw * 0.74, fh * 0.66);
  }
  // ---- booths along the windows: tables + benches
  for (const x of [-3.2, -1.6, 0.0, 1.5]) {
    rbox(P, "top", [x, 0.76, 3.12], [0.76, 0.04, 0.8], 0.02, 0, 1);
    box(P, "chrome", [x - 0.36, x + 0.36], [0.7, 0.74], [3.12 - 0.4, 3.12 - 0.39]);
    cyl(P, "chrome", [x, 0, 3.12], 0.04, 0.04, 0.74, 10); cyl(P, "chrome", [x, 0, 3.12], 0.22, 0.22, 0.02, 18);
    for (const s of [-1, 1]) {
      rbox(P, "vinyl", [x + s * 0.62, 0.24, 3.1], [0.46, 0.48, 0.92], 0.04);
      rbox(P, "vinyl", [x + s * 0.82, 0.78, 3.1], [0.12, 0.62, 0.92], 0.04);
    }
    cyl(P, "chrome", [x - 0.2, 0.78, 3.3], 0.025, 0.025, 0.1, 10); cyl(P, "red", [x - 0.12, 0.78, 3.3], 0.025, 0.02, 0.14, 10);
  }
  // ---- jukebox on the left wall
  rbox(P, "jukeWood", [X0 + 0.3, 0.7, 1.4], [0.5, 1.4, 0.9], 0.05);
  // ---- the till and the monitor bases are separate (moving); a napkin dispenser + sugar on the counter
  for (const x of [-2.25, -0.75, 0.75]) { rbox(P, "chrome", [x, c.top + 0.07, 0.12], [0.1, 0.14, 0.08], 0.01); cyl(P, "sugarGlass", [x + 0.12, c.top, 0.12], 0.035, 0.035, 0.12, 12); }
  return P;
}

// ---------------------------------------------------------------- materials (once per page)
const mats = () => memo("ten:d:mats", () => {
  const M: Record<string, THREE.Material> = {
    floor: new THREE.MeshStandardMaterial({ map: checkerTex(), roughness: 0.32 }),
    top: new THREE.MeshStandardMaterial({ map: laminateTex(), roughness: 0.35 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.85 }),
    menu: new THREE.MeshStandardMaterial({ map: menuTex(), roughness: 0.9 }),
    ceil: std("#e8dfcc", 0.95), chrome: std("#e2e6ea", 0.14, 1), steel: std("#c3c7cb", 0.3, 0.9), panel: std("#3f8f8a", 0.45),
    panelBack: std("#d8d2c0", 0.5), kick: std("#2a2a2c", 0.6), vinyl: std("#c8343a", 0.42), vinylTop: std("#d43a40", 0.38),
    red: std("#c8343a", 0.4), mint: std("#8fd0c0", 0.4), gap: std("#4a4640", 0.9), black: std("#141414", 0.3),
    potGlass: std("#3a2414", 0.08, 0, { transparent: true, opacity: 0.8 }), mugW: std("#f2efe6", 0.3), plate: std("#f3f1ea", 0.25),
    pie: std("#c88a4a", 0.7), kitchen: std("#b8b2a4", 0.6), paper: std("#f4f0e2", 0.8), frameDark: std("#2a2018", 0.5), frameGold: std("#b8903a", 0.3, 0.8),
    glass: std("#20283a", 0.05, 0.2, { transparent: true, opacity: 0.18, depthWrite: false }),
    jukeWood: std("#7a3a22", 0.45), sugarGlass: std("#e8eef0", 0.1, 0, { transparent: true, opacity: 0.6 }),
  };
  for (let i = 0; i < 3; i++) M[`df${i}`] = new THREE.MeshStandardMaterial({ map: dollarFrameTex(i), roughness: 0.6 });
  return M;
});
const G = {
  box: () => memo("ten:d:gbox", () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: () => memo("ten:d:gcyl", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 24)),
  sph: () => memo("ten:d:gsph", () => new THREE.SphereGeometry(0.5, 18, 12)),
  bowl: () => memo("ten:d:gbowl", () => new THREE.SphereGeometry(0.2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
};
const X = {
  bulb: () => memo("ten:d:bulb", () => glow("#fff0c8", 5)),
  shade: () => memo("ten:d:shade", () => std("#c8343a", 0.35, 0.3, { side: THREE.DoubleSide })),
  shadeIn: () => memo("ten:d:shadeIn", () => new THREE.MeshStandardMaterial({ color: "#ffe6c0", roughness: 0.6, side: THREE.BackSide, emissive: new THREE.Color("#ffd8a0"), emissiveIntensity: 1.2 })),
  white: () => memo("ten:d:white", () => std("#ece9e0", 0.4)),
  dark: () => memo("ten:d:dark", () => std("#26282c", 0.45, 0.3)),
  cream: () => memo("ten:d:cream", () => std("#e6dcc4", 0.5)),
  led: () => memo("ten:d:led", () => glow("#ff2a2a", 6)),
  ledOff: () => memo("ten:d:ledOff", () => std("#3a1010", 0.4)),
  smoke: () => memo("ten:d:smoke", () => std("#101216", 0.08, 0.3)),
  key: () => memo("ten:d:key", () => std("#d8d2c0", 0.5)),
  jukeGlow: () => memo("ten:d:juke", () => glow("#ffb050", 2.2)),
  jukeGlow2: () => memo("ten:d:juke2", () => glow("#ff5a8a", 1.6)),
};
type BxP = { p: V3; s: V3; m: THREE.Material; r?: V3; cast?: boolean; layer?: number };
const Bx: React.FC<BxP> = ({ p, s, m, r, cast = true, layer }) => <mesh geometry={G.box()} material={m} position={p} scale={s} rotation={r} castShadow={cast} receiveShadow layers={layer} />;

// ---------------------------------------------------------------- moving / lit parts
/** the till: a cream body, a sloped key block, a small display on a stalk, the cash drawer below */
export const Register: React.FC<{ drawer?: number }> = ({ drawer = 0 }) => {
  const r = DINER.register;
  return (
    <group position={r}>
      <Bx p={[0, 0.07, 0]} s={[0.42, 0.14, 0.4]} m={X.cream()} />
      <Bx p={[0, 0.06, -0.05 - 0.22 * drawer]} s={[0.38, 0.06, 0.34]} m={X.dark()} />
      <Bx p={[0, 0.2, -0.02]} s={[0.38, 0.1, 0.3]} m={X.cream()} r={[-0.35, 0, 0]} />
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} p={[-0.12 + (i % 4) * 0.08, 0.26 - Math.floor(i / 4) * 0.03, -0.1 + Math.floor(i / 4) * 0.08]} s={[0.05, 0.02, 0.05]} m={X.key()} r={[-0.35, 0, 0]} cast={false} />)}
      <Bx p={[0, 0.36, 0.1]} s={[0.03, 0.18, 0.03]} m={X.dark()} />
      <Bx p={[0, 0.46, 0.1]} s={[0.22, 0.07, 0.05]} m={X.dark()} />
      <Bx p={[0, 0.46, 0.127]} s={[0.18, 0.045, 0.004]} m={memo("ten:d:disp", () => glow("#7dffa0", 1.1))} cast={false} />
    </group>
  );
};
/** the wall-mounted security camera above the till (bracket + box body + lens + red LED) aimed at CAM_AIM */
export const WallCam: React.FC<{ led?: boolean; scale?: number }> = ({ led = true, scale = 1.25 }) => {
  const c = DINER.cam, dx = CAM_AIM[0] - c[0], dy = CAM_AIM[1] - c[1], dz = CAM_AIM[2] - c[2];
  const pan = Math.atan2(dx, dz), tilt = Math.atan2(dy, Math.hypot(dx, dz));
  return (
    <group>
      <Bx p={[c[0], c[1] + 0.06, Z0 + 0.02]} s={[0.12, 0.16, 0.03]} m={X.white()} />
      <Bx p={[c[0], c[1] + 0.06, (Z0 + c[2]) / 2]} s={[0.03, 0.03, c[2] - Z0]} m={X.white()} />
      <group position={c} rotation={[0, pan, 0]} scale={scale}>
        <group rotation={[-tilt, 0, 0]}>
          <Bx p={[0, 0, -0.04]} s={[0.085, 0.075, 0.2]} m={X.white()} />
          <Bx p={[0, 0.045, -0.02]} s={[0.1, 0.012, 0.26]} m={X.white()} />
          <mesh geometry={G.cyl()} material={X.dark()} position={[0, -0.004, 0.07]} rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.03, 0.05]} />
          <mesh geometry={G.cyl()} material={X.smoke()} position={[0, -0.004, 0.086]} rotation={[Math.PI / 2, 0, 0]} scale={[0.038, 0.004, 0.038]} />
          <mesh geometry={G.sph()} material={led ? X.led() : X.ledOff()} position={[0.03, 0.022, 0.061]} scale={0.011} />
        </group>
      </group>
    </group>
  );
};
/** the CCTV camera's view (lens just in front of the body) */
export const camView = () => {
  const c = DINER.cam, d = new THREE.Vector3(CAM_AIM[0] - c[0], CAM_AIM[1] - c[1], CAM_AIM[2] - c[2]).normalize();
  return { pos: [c[0] + d.x * 0.12, c[1] + d.y * 0.12, c[2] + d.z * 0.12] as V3, look: CAM_AIM, fov: 24 };
};

const CCTV_FRAG = /* glsl */ `
uniform sampler2D uT;
uniform float uFrame;
uniform float uOn;
varying vec2 vUv;
${UNTONE_GLSL}
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 c = vUv - 0.5; c *= 1.0 + 0.08 * dot(c, c);
  vec2 q = clamp(c + 0.5, 0.002, 0.998);
  vec3 col = texture2D(uT, q).rgb;
  col = col / (1.0 + col);
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  vec3 g = mix(vec3(l), col, 0.35) * vec3(0.9, 1.0, 0.92) * 1.25;
  // noise grain and scan lines, faded out when they get finer than a few screen pixels (anti-flicker rule)
  float fw = fwidth(vUv.y * 120.0);
  float fine = 1.0 - smoothstep(0.15, 0.35, fw);
  float n = h21(floor(vUv * vec2(160.0, 120.0)) + floor(uFrame) * 1.7);
  g += (n - 0.5) * 0.06 * fine;
  g *= 1.0 - 0.1 * fine * (0.5 + 0.5 * sin(vUv.y * 120.0 * 6.2832 + uFrame * 0.5));
  g *= 1.0 - 1.4 * dot(c, c);
  float dotm = 1.0 - smoothstep(0.016, 0.024, length((vUv - vec2(0.08, 0.9)) * vec2(1.33, 1.0)));
  g = mix(g, vec3(1.0, 0.1, 0.08), dotm * step(0.5, fract(uFrame / 30.0)));
  float bar = step(0.06, vUv.x) * step(vUv.x, 0.4) * step(0.085, vUv.y) * step(vUv.y, 0.1);   // a plain time bar (no digits)
  g = mix(g, vec3(0.85), bar * 0.6);
  gl_FragColor = vec4(untoneNeutral(g * uOn), 1.0);
}`;
const CCTV_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const MONITOR = { w: 0.26, h: 0.2 };
/** the little CCTV monitor next to the till: a boxy screen on a swivel foot; yaw 0 = screen to the staff (-z), 180 =
 *  turned to the customer side. live: the CCTV camera renders the set + the FOOT layer into it every frame */
export const CctvMonitor: React.FC<{ yaw?: number; frame: number; live?: boolean }> = ({ yaw = 0, frame, live = true }) => {
  const { gl, scene } = useThree();
  const kit = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(320, 240, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.NoColorSpace });
    const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: rt.texture }, uFrame: { value: 0 }, uOn: { value: 1 } }, vertexShader: CCTV_VERT, fragmentShader: CCTV_FRAG, toneMapped: false });
    const cam = new THREE.PerspectiveCamera(24, 4 / 3, 0.05, 40);
    cam.layers.set(0); cam.layers.enable(FOOT);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(MONITOR.w, MONITOR.h), mat);
    screen.layers.set(NOINK);
    return { rt, mat, cam, screen };
  }, []);
  useEffect(() => () => { kit.rt.dispose(); kit.mat.dispose(); kit.screen.geometry.dispose(); }, [kit]);
  kit.mat.uniforms.uFrame.value = frame;
  kit.mat.uniforms.uOn.value = live ? 1 : 0.05;
  const v = camView();
  kit.cam.position.set(...v.pos); kit.cam.up.set(0, 1, 0); kit.cam.lookAt(...v.look); kit.cam.updateMatrixWorld();
  useFrame(() => {
    if (!live) return;
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(kit.rt); gl.render(scene, kit.cam); gl.setRenderTarget(prev);
  }, 0.3);
  const m = DINER.monitor;
  return (
    <group position={m} rotation={[0, (yaw + 180) * D2R, 0]}>
      <Bx p={[0, 0.02, 0]} s={[0.18, 0.04, 0.16]} m={X.dark()} />
      <Bx p={[0, 0.07, 0]} s={[0.05, 0.08, 0.05]} m={X.dark()} />
      <Bx p={[0, 0.24, -0.04]} s={[MONITOR.w + 0.06, MONITOR.h + 0.06, 0.2]} m={X.cream()} />
      <primitive object={kit.screen} position={[0, 0.24, 0.061]} dispose={null} />
      <Bx p={[0.11, 0.115, 0.062]} s={[0.012, 0.012, 0.004]} m={memo("ten:d:pwr", () => glow("#7dffa0", 2))} cast={false} />
    </group>
  );
};

/** the pendant lamps over the counter: a red enamel bowl, a glowing inside, a bulb */
const Pendants: React.FC = () => (
  <>
    {DINER.pendants.map((x) => (
      <group key={x} position={[x, DINER.pendY, 0.02]}>
        <mesh geometry={G.cyl()} material={X.dark()} position={[0, (H - DINER.pendY) / 2, 0]} scale={[0.008, H - DINER.pendY, 0.008]} />
        <mesh geometry={G.bowl()} material={X.shade()} position={[0, -0.02, 0]} scale={[1, 0.9, 1]} />
        <mesh geometry={G.bowl()} material={X.shadeIn()} position={[0, -0.021, 0]} scale={[0.985, 0.89, 0.985]} />
        <mesh geometry={G.sph()} material={X.bulb()} position={[0, 0.03, 0]} scale={0.07} />
      </group>
    ))}
  </>
);
/** the DINER neon on the back wall: a blue tube frame, red letters */
const NeonSign: React.FC<{ k: number }> = ({ k }) => {
  const n = DINER.neon;
  const letters = memo("ten:d:neonMat", () => new THREE.MeshBasicMaterial({ map: neonText("diner", "DINER", "#ff2a3a", 1024, 256, "bold 190px 'Arial Black', Arial, sans-serif"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  letters.color.setScalar(1.7 * k);
  const tube = memo("ten:d:tube", () => glow("#3aa8ff", 2.4));
  const t = 0.018;
  return (
    <group position={[n.x, n.y, Z0 + 0.06]}>
      <Bx p={[0, 0, -0.04]} s={[n.w + 0.12, n.h + 0.12, 0.02]} m={memo("ten:d:neonBack", () => std("#151518", 0.6))} />
      <mesh position={[0, 0, -0.025]} material={letters}><planeGeometry args={[n.w * 0.92, n.h * 0.92]} /></mesh>
      {[[0, n.h / 2, n.w, t], [0, -n.h / 2, n.w, t], [-n.w / 2, 0, t, n.h], [n.w / 2, 0, t, n.h]].map(([x, y, sx, sy], i) => (
        <mesh key={i} geometry={G.box()} material={tube} position={[x, y, -0.02]} scale={[sx, sy, t]} />
      ))}
    </group>
  );
};
/** the jukebox front: a glowing arch and a strip */
const Jukebox: React.FC = () => (
  <group position={[X0 + 0.56, 0, 1.4]} rotation={[0, Math.PI / 2, 0]}>
    <mesh geometry={G.box()} material={X.jukeGlow()} position={[0, 1.12, 0]} scale={[0.7, 0.28, 0.02]} />
    <mesh geometry={G.box()} material={X.jukeGlow2()} position={[0, 0.62, 0]} scale={[0.6, 0.04, 0.02]} />
    <mesh geometry={G.box()} material={X.dark()} position={[0, 0.86, 0.004]} scale={[0.5, 0.2, 0.02]} />
  </group>
);
/** the police light bar on the roof of the car outside (red / blue, alternating) */
const PoliceBar: React.FC<{ at: V3; yaw: number; f: number; on: number }> = ({ at, yaw, f, on }) => {
  const ph = Math.floor(f / 5) % 2;
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh geometry={G.box()} material={X.dark()} scale={[1.1, 0.06, 0.24]} />
      <mesh geometry={G.box()} material={memo(`ten:d:pr${ph && on > 0 ? 1 : 0}`, () => (ph && on > 0 ? glow("#ff2030", 6) : std("#601018", 0.3)))} position={[-0.3, 0.06, 0]} scale={[0.46, 0.09, 0.2]} />
      <mesh geometry={G.box()} material={memo(`ten:d:pb${!ph && on > 0 ? 1 : 0}`, () => (!ph && on > 0 ? glow("#2a60ff", 6) : std("#101a50", 0.3)))} position={[0.3, 0.06, 0]} scale={[0.46, 0.09, 0.2]} />
    </group>
  );
};
export const POLICE_CAR: { p: V3; yaw: number } = { p: [-0.6, 0, 6.6], yaw: Math.PI / 2 };
/** red / blue light from the police car through the windows (s10) */
export const policePhase = (f: number) => Math.floor(f / 5) % 2;

const Outside: React.FC<{ police: number; f: number }> = ({ police, f }) => (
  <group>
    <mesh position={[0, 3, 22]} rotation={[0, Math.PI, 0]} material={memo("ten:d:lotSky", () => new THREE.MeshBasicMaterial({ map: nightLotTex(), fog: false }))}><planeGeometry args={[60, 20]} /></mesh>
    <mesh position={[0, -0.02, 10]} rotation={[-Math.PI / 2, 0, 0]} material={memo("ten:d:asphalt", () => std("#18181c", 0.85))} receiveShadow><planeGeometry args={[30, 13]} /></mesh>
    {/* lot lamp posts */}
    {[[-5, 9], [4, 11]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <mesh geometry={G.cyl()} material={X.dark()} position={[0, 2.5, 0]} scale={[0.1, 5, 0.1]} />
        <mesh geometry={G.box()} material={memo("ten:d:lotLamp", () => glow("#ffd8a0", 4))} position={[0, 5, 0]} scale={[0.5, 0.08, 0.25]} />
      </group>
    ))}
    {/* his old car under the window */}
    <Car kind="sedan" color="#6e2a26" position={[2.2, -0.02, 6.2]} yaw={-Math.PI / 2 + 0.05} dust={0.25} seed={7} />
    {police > 0 ? (
      <>
        <Car kind="sedan" color="#1f2124" position={POLICE_CAR.p} yaw={POLICE_CAR.yaw} seed={11} />
        <PoliceBar at={[POLICE_CAR.p[0], 1.48, POLICE_CAR.p[2]]} yaw={POLICE_CAR.yaw + Math.PI / 2} f={f} on={police} />
      </>
    ) : null}
  </group>
);

export type DinerProps = {
  f: number;
  police?: number;            // 0..1 the police car outside with its lights on (s10)
  monitorYaw?: number;        // 0 = screen to the staff, 180 = to the customer side
  cctv?: boolean;             // live picture on the monitor
  neon?: number;
};
/** the whole diner (static set + moving parts) */
export const DinerSet: React.FC<DinerProps> = ({ f, police = 0, monitorYaw = 0, cctv = true, neon = 1 }) => {
  const parts = useMemo(() => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]), []);
  const M = mats();
  return (
    <group>
      {parts.map(([k, g]) => (
        <mesh key={k} geometry={g} material={M[k] ?? M.paper} castShadow={!["glass", "floor", "ceil", "wall", "menu", "kitchen"].includes(k)} receiveShadow={k !== "glass"} frustumCulled={false} />
      ))}
      <Pendants />
      <NeonSign k={neon} />
      <Jukebox />
      <Register />
      <WallCam led={Math.floor(f / 15) % 2 === 0} />
      <CctvMonitor yaw={monitorYaw} frame={f} live={cctv} />
      <Outside police={police} f={f} />
    </group>
  );
};

/** the diner's lights. The toon key (LookRig) points from `hero` toward the nearest pendant (or `keyFrom`). */
export const DinerLights: React.FC<{ hero: V3; keyFrom?: V3; f: number; police?: number; neon?: number; keyI?: number; shadow?: number }> = ({ hero, keyFrom, f, police = 0, neon = 1, keyI = 0.6, shadow = 5 }) => {
  const near = DINER.pendants.reduce((a, x) => (Math.abs(x - hero[0]) < Math.abs(a - hero[0]) ? x : a), DINER.pendants[0]);
  const L = keyFrom ?? [near, DINER.pendY, 0.02];
  const dir: V3 = [L[0] - hero[0], L[1] + 0.4 - hero[1], L[2] - hero[2] + 0.6];
  return (
    <>
      <LookRig look="night" background={false} sunWorld={dir} target={hero} shadowSize={shadow} keyColor="#ffd8a8" keyI={keyI}
        sky="#6a6a80" ground="#3a2a20" fillI={0.45} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.12} />
      {DINER.pendants.map((x) => (Math.abs(x - near) < 0.01
        ? <ShadowPoint key={x} position={[x, DINER.pendY - 0.06, 0.02]} color="#ffcf98" intensity={3.6} distance={6} decay={1.5} />
        : <pointLight key={x} position={[x, DINER.pendY - 0.06, 0.02]} color="#ffcf98" intensity={3.0} distance={6} decay={1.5} />))}
      <pointLight position={[DINER.neon.x, DINER.neon.y - 0.2, Z0 + 0.5]} color="#ff3040" intensity={1.6 * neon} distance={3.2} decay={1.6} />
      <pointLight position={[(DINER.pass.x0 + DINER.pass.x1) / 2, 1.8, Z0 - 0.5]} color="#ffd890" intensity={2.4} distance={4} decay={1.5} />
      <pointLight position={[X0 + 0.8, 1.1, 1.4]} color="#ff9a5a" intensity={0.8} distance={2.6} decay={1.6} />
      <pointLight position={[0, 2.6, 2.6]} color="#b0b8d0" intensity={0.6} distance={6} decay={1.2} />
      {/* red / blue spill: a smooth cross-fade (period 10 frames) so the room pulses instead of strobing */}
      {police > 0 ? <pointLight position={[POLICE_CAR.p[0] + 0.6, 1.9, Z1 + 0.6]} color="#ff2a3a" intensity={10 * police * (0.5 + 0.5 * Math.sin((f / 10) * Math.PI * 2))} distance={10} decay={1.3} /> : null}
      {police > 0 ? <pointLight position={[POLICE_CAR.p[0] - 0.6, 1.9, Z1 + 0.6]} color="#3060ff" intensity={10 * police * (0.5 - 0.5 * Math.sin((f / 10) * Math.PI * 2))} distance={10} decay={1.3} /> : null}
    </>
  );
};

// ---------------------------------------------------------------- small props (any layer)
const P = {
  plate: () => memo("ten:d:pp", () => std("#f4f2ea", 0.22)),
  toast: () => memo("ten:d:toast", () => std("#d8a050", 0.85)),
  crust: () => memo("ten:d:crust", () => std("#8a4a22", 0.85)),
  mug: () => memo("ten:d:mug", () => std("#f2efe6", 0.3)),
  coffee: () => memo("ten:d:coffee", () => std("#2a160a", 0.15)),
  check: () => memo("ten:d:check", () => std("#f6f1dc", 0.85, 0, { map: checkTex(), side: THREE.DoubleSide })),
  pad: () => memo("ten:d:pad", () => std("#f6f1dc", 0.85)),
  pencil: () => memo("ten:d:pencil", () => std("#e8b830", 0.5)),
  pin: () => memo("ten:d:pin", () => std("#d82a2a", 0.3)),
  apron: () => memo("ten:d:apron", () => std("#f6f3ea", 0.85, 0, { side: THREE.DoubleSide })),
  tag: () => memo("ten:d:tag", () => std("#f8f6f0", 0.4, 0, { map: tagTex() })),
};
/** a guest check: pale green lines (no readable writing, a scribbled total) */
const checkTex = () => canvasTex("check", 128, 256, (g) => {
  g.fillStyle = "#f6f1dc"; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "#9cc2a8"; g.lineWidth = 2;
  for (let y = 40; y < 256; y += 18) { g.beginPath(); g.moveTo(6, y); g.lineTo(122, y); g.stroke(); }
  g.fillStyle = "#3f7a5a"; g.fillRect(0, 0, 128, 24);
  g.strokeStyle = "#2a3a8a"; g.lineWidth = 2.5; g.beginPath();
  for (let x = 14; x < 80; x += 3) { const yy = 62 + Math.sin(x * 0.5) * 4; x === 14 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
  g.stroke(); g.beginPath(); g.moveTo(80, 220); g.lineTo(112, 214); g.stroke();
});
/** the waitress's name tag: a blank white badge with a red stripe (no name) */
const tagTex = () => canvasTex("tag", 128, 48, (g) => { g.fillStyle = "#f8f6f0"; g.fillRect(0, 0, 128, 48); g.fillStyle = "#c8343a"; g.fillRect(0, 0, 128, 12); });

const lay = (layer?: number) => (layer === undefined ? {} : { layers: layer });
/** a plate with one slice of dry toast (bites: 0..1 eaten) */
export const ToastPlate: React.FC<{ p: V3; yaw?: number; bites?: number; layer?: number }> = ({ p, yaw = 0, bites = 0, layer }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <mesh geometry={G.cyl()} material={P.plate()} position={[0, 0.008, 0]} scale={[0.24, 0.016, 0.24]} castShadow receiveShadow {...lay(layer)} />
    <group position={[0, 0.024, 0]} rotation={[0, 0.3, 0]} scale={[1 - 0.4 * bites, 1, 1]}>
      <mesh geometry={G.box()} material={P.crust()} position={[0, 0.006, 0]} scale={[0.115, 0.014, 0.115]} castShadow {...lay(layer)} />
      <mesh geometry={G.box()} material={P.toast()} position={[0, 0.0135, 0]} scale={[0.1, 0.002, 0.1]} {...lay(layer)} />
    </group>
  </group>
);
/** the diner mug of black coffee */
export const Mug: React.FC<{ p: V3; layer?: number }> = ({ p, layer }) => (
  <group position={p}>
    <mesh geometry={G.cyl()} material={P.mug()} position={[0, 0.05, 0]} scale={[0.085, 0.1, 0.085]} castShadow receiveShadow {...lay(layer)} />
    <mesh geometry={G.cyl()} material={P.coffee()} position={[0, 0.093, 0]} scale={[0.072, 0.004, 0.072]} {...lay(layer)} />
    <mesh geometry={memo("ten:d:handle", () => new THREE.TorusGeometry(0.026, 0.008, 8, 16, Math.PI))} material={P.mug()} position={[0.045, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow {...lay(layer)} />
  </group>
);
/** the guest check lying on the counter */
export const Check: React.FC<{ p: V3; yaw?: number; layer?: number }> = ({ p, yaw = 0, layer }) => (
  <mesh geometry={G.box()} material={P.check()} position={[p[0], p[1] + 0.0015, p[2]]} rotation={[0, yaw, 0]} scale={[0.08, 0.002, 0.16]} receiveShadow {...lay(layer)} />
);
/** a red push pin (s11a) */
export const PushPin: React.FC<{ p: V3; layer?: number }> = ({ p, layer }) => (
  <group position={p} rotation={[Math.PI / 2, 0, 0]}>
    <mesh geometry={G.cyl()} material={P.pin()} position={[0, 0.012, 0]} scale={[0.016, 0.012, 0.016]} castShadow {...lay(layer)} />
    <mesh geometry={G.cyl()} material={P.pin()} position={[0, 0.026, 0]} scale={[0.009, 0.018, 0.009]} castShadow {...lay(layer)} />
    <mesh geometry={G.sph()} material={P.pin()} position={[0, 0.036, 0]} scale={0.02} castShadow {...lay(layer)} />
  </group>
);
/** the waitress's order pad (held in a hand: pass the hand-bone matrix) */
export const OrderPad: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => (
  <group matrixAutoUpdate={false} matrix={m}>
    <mesh geometry={G.box()} material={P.pad()} position={[0, -0.08, 0.035]} rotation={[0.2, 0, 0]} scale={[0.08, 0.11, 0.012]} castShadow layers={NOINK} />
  </group>
);
/** the waitress's apron (waist to above the knee) + her blank name tag, following her pelvis / spine bones */
export const ApronAndTag: React.FC<{ pelvis: THREE.Matrix4; spine: THREE.Matrix4; layer?: number }> = ({ pelvis, spine, layer = NOINK }) => {
  const apron = memo("ten:d:gapron", () => {
    const g = new THREE.PlaneGeometry(0.34, 0.46, 8, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.17; p.setZ(i, 0.05 * Math.cos(x * 1.2) - 0.02 * x * x); }
    g.computeVertexNormals();
    return g;
  });
  return (
    <>
      <group matrixAutoUpdate={false} matrix={pelvis}>
        <mesh geometry={apron} material={P.apron()} position={[0, -0.2, 0.135]} castShadow layers={layer} />
        <mesh geometry={G.box()} material={P.apron()} position={[0, 0.02, 0.0]} scale={[0.33, 0.04, 0.27]} layers={layer} />
      </group>
      <group matrixAutoUpdate={false} matrix={spine}>
        <mesh geometry={G.box()} material={P.tag()} position={[0.075, 0.25, 0.14]} rotation={[-0.15, 0, 0]} scale={[0.07, 0.024, 0.004]} layers={layer} />
      </group>
    </>
  );
};
void cyl; void rbox; void D2R;
