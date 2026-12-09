// What If 05 "No Sleep" (agent B): the 24-hour diner at four in the morning - a re-dress of world/ten/diner.tsx (video 04):
// butter-yellow walls over a burgundy wainscot, a sea-green / cream checker floor, mustard stools and booths, a cyan
// "OPEN 24 HRS" neon in a pink tube frame, a wall clock at 4:00, framed prints instead of the wall of first dollars, no
// CCTV / police, other cars outside, a pie stand and a coffee pot on the counter. Same plan and numbers as the original
// (metres, y up, floor y = 0, ceiling 3.0, interior x [-4.2, 3.4] x z [-2.3, 3.6]; counter along x, customers on the
// +z side on stools at z 0.74, staff behind at z < 0; booths along the windows at z ~ 3.1; the entry door in the front
// wall at x [2.45, 3.25]). Render-safe: geometry / textures once per page (memo); uniforms and poses set during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { Car } from "../last/cars";
import { Parts, V3, box, rbox, cyl, plane, mergeAll, wallWithHoles, std, glow, canvasTex, neonText } from "../ten/motelKit";
import { ShadowPoint } from "../ten/motel";
import { WallClock } from "./nightsKit";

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
  art: { x0: -3.55, x1: -2.15, y0: 1.32, y1: 1.98 },   // three framed prints (where video 04 had the wall of first dollars)
  clock: [-0.8, 2.55, -2.3] as V3,                 // the wall clock (4:00), on the back wall above the kitchen pass
  pie: [-2.1, 0.95, -1.95] as V3,                  // the pie stand on the back counter
  register: [-2.75, 1.05, -0.04] as V3,
  win: { y0: 0.95, y1: 2.55 },
  door: { x0: 2.45, x1: 3.25 },
  pendants: [-2.4, -0.9, 0.6, 2.0],
  pendY: 2.3,
};
export const stoolAt = (i: number): V3 => [DINER.stoolX[i], DINER.seat, DINER.stoolZ];
const { X0, X1, Z0, Z1 } = DINER;

// ---------------------------------------------------------------- textures
const checkerTex = () => canvasTex("sl:checker", 512, 512, (g) => {
  const r = rng(31);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const dark = (x + y) % 2 === 1, v = dark ? 120 + r() * 14 : 226 + r() * 10;
    g.fillStyle = dark ? `rgb(${v * 0.3 + 30},${v * 0.34 + 62},${v * 0.3 + 52})` : `rgb(${v},${v - 6},${v - 26})`; g.fillRect(x * 64, y * 64, 64, 64);
  }
  g.strokeStyle = "rgba(90,80,70,0.5)"; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
}, [1 / 2.4, 1 / 2.4]);
/** the counter top: cream laminate with the 50s boomerang flecks */
const laminateTex = () => canvasTex("sl:laminate", 512, 512, (g) => {
  g.fillStyle = "#efe6d0"; g.fillRect(0, 0, 512, 512);
  const r = rng(5), cols = ["#d8a840", "#3f8f8a", "#c8643c", "#8a8a8a"];
  for (let k = 0; k < 60; k++) {
    g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * Math.PI * 2);
    g.strokeStyle = cols[k % 4]; g.lineWidth = 7; g.beginPath(); g.moveTo(-12, 4); g.quadraticCurveTo(0, -8, 12, 4); g.stroke(); g.restore();
  }
}, [1 / 0.8, 1 / 0.8]);
/** wall: cream plaster above, teal wainscot below with a red stripe (the uv v is the height in metres) */
const wallTex = () => canvasTex("sl:dwall", 256, 1024, (g) => {
  const y = (m: number) => 1024 - (m / 3) * 1024;
  g.fillStyle = "#efd79a"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#7c2a38"; g.fillRect(0, y(1.0), 256, 1024 - y(1.0));
  g.fillStyle = "#f2e6c8"; g.fillRect(0, y(1.08), 256, y(1.0) - y(1.08));
  g.fillStyle = "#3f8a82"; g.fillRect(0, y(1.11), 256, y(1.08) - y(1.11));
  const r = rng(77);
}, [1 / 1.0, 1 / 3.0]);
/** the letter menu board: white plastic letters on black felt (prices, the cheapest is the toast) */
const menuTex = () => canvasTex("sl:menu", 1024, 360, (g) => {
  g.fillStyle = "#151515"; g.fillRect(0, 0, 1024, 360);
  for (let y = 0; y < 360; y += 6) { g.fillStyle = "rgba(255,255,255,0.03)"; g.fillRect(0, y, 1024, 2); }
  g.fillStyle = "#f4f0e6"; g.font = "bold 46px 'Courier New', monospace"; g.textBaseline = "middle";
  const rows = [["PANCAKES", "4.50"], ["OMELET", "5.25"], ["MEATLOAF", "7.95"], ["PIE", "3.25"], ["COFFEE", "1.25"]];
  rows.forEach(([a, b], i) => { g.textAlign = "left"; g.fillText(a, 60, 44 + i * 66); g.textAlign = "right"; g.fillText(b, 964, 44 + i * 66); });
});
/** a framed retro print (abstract shapes, no text), drawn into one atlas cell */
const artFrameTex = (i: number) => canvasTex(`sl:art${i}`, 256, 200, (g) => {
  const pal = [["#f0e6cf", "#d8643c", "#2f7f8a", "#e8b84a"], ["#27385a", "#e8b84a", "#d8806a", "#f0e6cf"], ["#e6d2b0", "#4a8a6a", "#c8434a", "#2b3a52"]][i % 3];
  g.fillStyle = pal[0]; g.fillRect(0, 0, 256, 200);
  g.fillStyle = pal[1]; g.beginPath(); g.arc(i % 2 ? 160 : 96, 78, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = pal[2]; g.fillRect(i % 2 ? 24 : 120, 110, 110, 64);
  g.fillStyle = pal[3]; g.beginPath(); g.moveTo(30, 186); g.lineTo(226, 186); g.lineTo(128, 118); g.fill();
});
const nightLotTex = () => canvasTex("sl:lot", 1024, 512, (g) => {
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
  // the door frame (the leaf is <DinerDoor>): two jambs, a top rail, a sill strip
  box(P, "chrome", [dr.x0 - 0.05, dr.x0], [0, w.y1], [Z1 - 0.02, Z1 + 0.12]);
  box(P, "chrome", [dr.x1, dr.x1 + 0.05], [0, w.y1], [Z1 - 0.02, Z1 + 0.12]);
  box(P, "chrome", [dr.x0 - 0.05, dr.x1 + 0.05], [w.y1 - 0.05, w.y1], [Z1 - 0.02, Z1 + 0.12]);
  box(P, "steel", [dr.x0, dr.x1], [0, 0.015], [Z1 - 0.1, Z1 + 0.3]);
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
  const d = DINER.art, cols = 3, rows = 1, fw = (d.x1 - d.x0) / cols, fh = (d.y1 - d.y0) / rows;
  for (let i = 0; i < cols * rows; i++) {
    const cx = d.x0 + fw * (i % cols + 0.5), cy = d.y1 - fh * (Math.floor(i / cols) + 0.5) + (i % 2 ? 0.02 : -0.01);
    box(P, i % 2 ? "frameDark" : "frameGold", [cx - fw * 0.44, cx + fw * 0.44], [cy - fh * 0.4, cy + fh * 0.4], [Z0, Z0 + 0.022]);
    plane(P, `df${i % 3}`, [cx, cy, Z0 + 0.024], fw * 0.8, fh * 0.7);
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
const mats = () => memo("sl:d:mats", () => {
  const M: Record<string, THREE.Material> = {
    floor: new THREE.MeshStandardMaterial({ map: checkerTex(), roughness: 0.32 }),
    top: new THREE.MeshStandardMaterial({ map: laminateTex(), roughness: 0.35 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.85 }),
    menu: new THREE.MeshStandardMaterial({ map: menuTex(), roughness: 0.9 }),
    ceil: std("#e8dfcc", 0.95), chrome: std("#e2e6ea", 0.14, 1), steel: std("#c3c7cb", 0.3, 0.9), panel: std("#7c2a38", 0.45),
    panelBack: std("#d8d2c0", 0.5), kick: std("#2a2a2c", 0.6), vinyl: std("#2e9a8e", 0.42), vinylTop: std("#38aa9c", 0.38),
    red: std("#d89a2a", 0.4), mint: std("#f0c2b2", 0.4), gap: std("#4a4640", 0.9), black: std("#141414", 0.3),
    potGlass: std("#3a2414", 0.08, 0, { transparent: true, opacity: 0.8 }), mugW: std("#f2efe6", 0.3), plate: std("#f3f1ea", 0.25),
    pie: std("#c88a4a", 0.7), kitchen: std("#b8b2a4", 0.6), paper: std("#f4f0e2", 0.8), frameDark: std("#2a2018", 0.5), frameGold: std("#b8903a", 0.3, 0.8),
    glass: std("#20283a", 0.05, 0.2, { transparent: true, opacity: 0.18, depthWrite: false }),
    jukeWood: std("#3a5a6a", 0.45), sugarGlass: std("#e8eef0", 0.1, 0, { transparent: true, opacity: 0.6 }),
  };
  for (let i = 0; i < 3; i++) M[`df${i}`] = new THREE.MeshStandardMaterial({ map: artFrameTex(i), roughness: 0.6 });
  return M;
});
const G = {
  box: () => memo("sl:d:gbox", () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: () => memo("sl:d:gcyl", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 24)),
  sph: () => memo("sl:d:gsph", () => new THREE.SphereGeometry(0.5, 18, 12)),
  bowl: () => memo("sl:d:gbowl", () => new THREE.SphereGeometry(0.2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
};
const X = {
  bulb: () => memo("sl:d:bulb", () => glow("#fff0c8", 5)),
  shade: () => memo("sl:d:shade", () => std("#e8b83a", 0.35, 0.3, { side: THREE.DoubleSide })),
  shadeIn: () => memo("sl:d:shadeIn", () => new THREE.MeshStandardMaterial({ color: "#ffe6c0", roughness: 0.6, side: THREE.BackSide, emissive: new THREE.Color("#ffd8a0"), emissiveIntensity: 1.2 })),
  white: () => memo("sl:d:white", () => std("#ece9e0", 0.4)),
  dark: () => memo("sl:d:dark", () => std("#26282c", 0.45, 0.3)),
  cream: () => memo("sl:d:cream", () => std("#e6dcc4", 0.5)),
  led: () => memo("sl:d:led", () => glow("#ff2a2a", 6)),
  ledOff: () => memo("sl:d:ledOff", () => std("#3a1010", 0.4)),
  smoke: () => memo("sl:d:smoke", () => std("#101216", 0.08, 0.3)),
  key: () => memo("sl:d:key", () => std("#d8d2c0", 0.5)),
  jukeGlow: () => memo("sl:d:juke", () => glow("#ffb050", 2.2)),
  jukeGlow2: () => memo("sl:d:juke2", () => glow("#ff5a8a", 1.6)),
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
      <Bx p={[0, 0.46, 0.127]} s={[0.18, 0.045, 0.004]} m={memo("sl:d:disp", () => glow("#7dffa0", 1.1))} cast={false} />
    </group>
  );
};
/** the entry door: a glass leaf in a chrome frame hinged at the right jamb, swinging INTO the room (open 0..1 = 0..88 deg),
 *  a push bar, and the little brass bell over it that rings (swings) while `ring` runs 0..1 (a damped swing). */
export const DinerDoor: React.FC<{ open: number; ring?: number }> = ({ open, ring = 0 }) => {
  const dr = DINER.door, wd = dr.x1 - dr.x0 - 0.02;
  const chrome = memo("sl:d:doorChrome", () => std("#e2e6ea", 0.14, 1));
  const glassM = memo("sl:d:doorGlass", () => std("#20283a", 0.05, 0.2, { transparent: true, opacity: 0.2, depthWrite: false }));
  const brass = memo("sl:d:brass", () => std("#d8b04a", 0.3, 0.8));
  const sw = ring > 0 ? 0.6 * Math.exp(-3.2 * ring) * Math.sin(ring * 38) : 0;
  const leaf = (<>
    <mesh geometry={G.box()} material={chrome} position={[-wd / 2, 1.0, 0]} scale={[wd, 2.0, 0.05]} visible={false} />
    <mesh geometry={G.box()} material={chrome} position={[-0.03, 1.0, 0]} scale={[0.06, 2.0, 0.05]} />
    <mesh geometry={G.box()} material={chrome} position={[-wd + 0.03, 1.0, 0]} scale={[0.06, 2.0, 0.05]} />
    <mesh geometry={G.box()} material={chrome} position={[-wd / 2, 1.97, 0]} scale={[wd, 0.06, 0.05]} />
    <mesh geometry={G.box()} material={chrome} position={[-wd / 2, 0.1, 0]} scale={[wd, 0.2, 0.05]} />
    <mesh geometry={G.box()} material={glassM} position={[-wd / 2, 1.05, 0]} scale={[wd - 0.1, 1.76, 0.012]} />
    <mesh geometry={G.cyl()} material={chrome} position={[-wd + 0.1, 1.0, -0.07]} rotation={[0, 0, 0]} scale={[0.03, 0.5, 0.03]} />
    <mesh geometry={G.box()} material={chrome} position={[-wd + 0.1, 1.0, -0.035]} scale={[0.02, 0.02, 0.05]} />
  </>);
  return (
    <group position={[dr.x1 - 0.01, 0, Z1 + 0.04]}>
      <group rotation={[0, -open * 1.53, 0]}>{leaf}</group>
      <group position={[-wd / 2, 2.12, -0.12]} rotation={[0, 0, sw]}>
        <mesh geometry={G.box()} material={X.dark()} position={[0, 0.06, 0]} scale={[0.02, 0.12, 0.02]} />
        <mesh geometry={G.bowl()} material={brass} position={[0, -0.04, 0]} scale={[0.34, 0.34, 0.34]} rotation={[Math.PI, 0, 0]} />
      </group>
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
  const letters = memo("sl:d:neonMat", () => new THREE.MeshBasicMaterial({ map: neonText("sl:open", "OPEN 24 HRS", "#35dcff", 1024, 256, "bold 108px 'Arial Black', Arial, sans-serif"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  letters.color.setScalar(1.7 * k);
  const tube = memo("sl:d:tube", () => glow("#ff4fa8", 2.4));
  const t = 0.018;
  return (
    <group position={[n.x, n.y, Z0 + 0.06]}>
      <Bx p={[0, 0, -0.04]} s={[n.w + 0.12, n.h + 0.12, 0.02]} m={memo("sl:d:neonBack", () => std("#151518", 0.6))} />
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
const Outside: React.FC = () => (
  <group>
    <mesh position={[0, 3, 22]} rotation={[0, Math.PI, 0]} material={memo("sl:d:lotSky", () => new THREE.MeshBasicMaterial({ map: nightLotTex(), fog: false }))}><planeGeometry args={[60, 20]} /></mesh>
    <mesh position={[0, -0.02, 10]} rotation={[-Math.PI / 2, 0, 0]} material={memo("sl:d:asphalt", () => std("#18181c", 0.85))} receiveShadow><planeGeometry args={[30, 13]} /></mesh>
    {/* lot lamp posts */}
    {[[-5, 9], [4, 11]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <mesh geometry={G.cyl()} material={X.dark()} position={[0, 2.5, 0]} scale={[0.1, 5, 0.1]} />
        <mesh geometry={G.box()} material={memo("sl:d:lotLamp", () => glow("#ffd8a0", 4))} position={[0, 5, 0]} scale={[0.5, 0.08, 0.25]} />
      </group>
    ))}
    {/* two parked cars in the lot: a teal wagon under the window and a yellow pickup further out */}
    <Car kind="sedan" color="#2f6f8a" position={[-0.9, -0.02, 6.2]} yaw={-Math.PI / 2 + 0.05} dust={0.2} seed={7} />
    <Car kind="sedan" color="#d4a62c" position={[-2.6, -0.02, 8.6]} yaw={Math.PI / 2 - 0.08} dust={0.3} seed={12} />
  </group>
);

export type DinerProps = { f?: number; neon?: number; clock?: number; door?: number; ring?: number; pendants?: boolean };
/** the whole diner (static set + moving parts); the wall clock shows 4:00 (+ `clock` minutes) */
export const DinerSet: React.FC<DinerProps> = ({ neon = 1, clock = 0, door = 0, ring = 0, pendants = true }) => {
  const parts = useMemo(() => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]), []);
  const M = mats();
  return (
    <group>
      {parts.map(([k, g]) => (
        <mesh key={k} geometry={g} material={M[k] ?? M.paper} castShadow={!["glass", "floor", "ceil", "wall", "menu", "kitchen"].includes(k)} receiveShadow={k !== "glass"} frustumCulled={false} />
      ))}
      {pendants ? <Pendants /> : null}
      <NeonSign k={neon} />
      <Jukebox />
      <Register />
      <WallClock p={[DINER.door.x0 - 0.45, 2.78, Z1 - 0.012]} yaw={Math.PI} h={4} m={clock} r={0.21} rim="#7c2a38" />
      <WallClock p={[DINER.clock[0], DINER.clock[1], DINER.clock[2] + 0.07]} h={4} m={clock} r={0.26} rim="#7c2a38" />
      <DinerDoor open={door} ring={ring} />
      <Outside />
    </group>
  );
};

/** the diner's lights. The toon key (LookRig) points from `hero` toward the nearest pendant (or `keyFrom`). */
export const DinerLights: React.FC<{ hero: V3; keyFrom?: V3; neon?: number; keyI?: number; shadow?: number }> = ({ hero, keyFrom, neon = 1, keyI = 0.6, shadow = 5 }) => {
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
      <pointLight position={[DINER.neon.x, DINER.neon.y - 0.2, Z0 + 0.5]} color="#38d8ff" intensity={1.7 * neon} distance={3.2} decay={1.6} />
      <pointLight position={[(DINER.pass.x0 + DINER.pass.x1) / 2, 1.8, Z0 - 0.5]} color="#ffd890" intensity={2.4} distance={4} decay={1.5} />
      <pointLight position={[X0 + 0.8, 1.1, 1.4]} color="#ff9a5a" intensity={0.8} distance={2.6} decay={1.6} />
      <pointLight position={[0, 2.6, 2.6]} color="#b0b8d0" intensity={0.6} distance={6} decay={1.2} />
    </>
  );
};

// ---------------------------------------------------------------- small props (any layer)
const P = {
  plate: () => memo("sl:d:pp", () => std("#f4f2ea", 0.22)),
  toast: () => memo("sl:d:toast", () => std("#d8a050", 0.85)),
  crust: () => memo("sl:d:crust", () => std("#8a4a22", 0.85)),
  mug: () => memo("sl:d:mug", () => std("#f2efe6", 0.3)),
  coffee: () => memo("sl:d:coffee", () => std("#2a160a", 0.15)),
  check: () => memo("sl:d:check", () => std("#f6f1dc", 0.85, 0, { map: checkTex(), side: THREE.DoubleSide })),
  pad: () => memo("sl:d:pad", () => std("#f6f1dc", 0.85)),
  pencil: () => memo("sl:d:pencil", () => std("#e8b830", 0.5)),
  pin: () => memo("sl:d:pin", () => std("#d82a2a", 0.3)),
  apron: () => memo("sl:d:apron", () => std("#f6f3ea", 0.85, 0, { side: THREE.DoubleSide })),
  tag: () => memo("sl:d:tag", () => std("#f8f6f0", 0.4, 0, { map: tagTex() })),
};
/** a guest check: pale green lines (no readable writing, a scribbled total) */
const checkTex = () => canvasTex("sl:check", 128, 256, (g) => {
  g.fillStyle = "#f6f1dc"; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "#9cc2a8"; g.lineWidth = 2;
  for (let y = 40; y < 256; y += 18) { g.beginPath(); g.moveTo(6, y); g.lineTo(122, y); g.stroke(); }
  g.fillStyle = "#3f7a5a"; g.fillRect(0, 0, 128, 24);
  g.strokeStyle = "#2a3a8a"; g.lineWidth = 2.5; g.beginPath();
  for (let x = 14; x < 80; x += 3) { const yy = 62 + Math.sin(x * 0.5) * 4; x === 14 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
  g.stroke(); g.beginPath(); g.moveTo(80, 220); g.lineTo(112, 214); g.stroke();
});
/** the waitress's name tag: a blank white badge with a red stripe (no name) */
const tagTex = () => canvasTex("sl:tag", 128, 48, (g) => { g.fillStyle = "#f8f6f0"; g.fillRect(0, 0, 128, 48); g.fillStyle = "#c8343a"; g.fillRect(0, 0, 128, 12); });

const lay = (layer?: number) => (layer === undefined ? {} : { layers: layer });
/** a plate with one slice of cherry pie (a wedge: crust edge, red filling, a dusting of crumbs) and a fork. `gone` 0..1 = eaten */
export const PiePlate: React.FC<{ p: V3; yaw?: number; gone?: number; layer?: number }> = ({ p, yaw = 0, gone = 0, layer }) => {
  const wedge = memo("sl:d:wedge", () => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.16, -0.05); sh.quadraticCurveTo(0.185, 0, 0.16, 0.05); sh.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); g.translate(-0.07, 0, 0.0); return g;
  });
  const fill = memo("sl:d:cherry", () => std("#a8202c", 0.55));
  const crust = memo("sl:d:piecrust", () => std("#d8a05a", 0.8));
  const fork = memo("sl:d:fork", () => std("#d6dade", 0.25, 0.9));
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh geometry={G.cyl()} material={P.plate()} position={[0, 0.008, 0]} scale={[0.25, 0.016, 0.25]} castShadow receiveShadow {...lay(layer)} />
      <group position={[0, 0.016, 0]} scale={[1 - 0.5 * gone, 1, 1 - 0.3 * gone]}>
        <mesh geometry={wedge} material={crust} castShadow {...lay(layer)} />
        <mesh geometry={G.box()} material={fill} position={[0.015, 0.047, 0]} scale={[0.15, 0.006, 0.07]} {...lay(layer)} />
      </group>
      <mesh geometry={G.box()} material={fork} position={[-0.12, 0.02, 0.07]} rotation={[0, 0.5, 0]} scale={[0.14, 0.006, 0.012]} {...lay(layer)} />
    </group>
  );
};
/** the diner mug of black coffee */
export const Mug: React.FC<{ p: V3; layer?: number }> = ({ p, layer }) => (
  <group position={p}>
    <mesh geometry={G.cyl()} material={P.mug()} position={[0, 0.05, 0]} scale={[0.085, 0.1, 0.085]} castShadow receiveShadow {...lay(layer)} />
    <mesh geometry={G.cyl()} material={P.coffee()} position={[0, 0.093, 0]} scale={[0.072, 0.004, 0.072]} {...lay(layer)} />
    <mesh geometry={memo("sl:d:handle", () => new THREE.TorusGeometry(0.026, 0.008, 8, 16, Math.PI))} material={P.mug()} position={[0.045, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow {...lay(layer)} />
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
  const apron = memo("sl:d:gapron", () => {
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
