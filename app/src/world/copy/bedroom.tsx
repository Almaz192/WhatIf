// What If 20 "Copy Yourself" (agent H): the hero's bedroom on a sunny morning; the office copier (copier.tsx) stands in the middle of it. Metres, y up, floor 0; the room is open to +z (the camera's side).
//   room  x BD.x0 .. x1, z BD.z0 .. z1, ceiling BD.h; turquoise wallpaper with paper planes and lemons      bed  BD.bed: head on the back wall in the left corner, mattress top BD.bed.top
//   desk  at the right wall under the window (BD.desk), its chair side is -x: who works there faces +x      back wall: shelf, posters, wardrobe      left wall: posters, a dresser
// <Bedroom f target size .../> room + light. gobo = where the sun patch (a window with a cross) is centred, null = no patch.   <Duvet bodies top/> cloth over whoever lies in the bed   bedPoint / onBed: see below
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import type { Bone } from "../../cast/rig";
import { memo } from "../util";
import { rng } from "../usb/kitB";
import { Parts, PartsB, V3, add, box, canvasTex, cyl, rbox, std } from "../death/kitB";
import { wallWithHoles } from "../ten/motelKit";
import { mtx } from "../vault/props";
import { Blob } from "../vault/extras";

type R2 = [number, number];
const TAU = Math.PI * 2, HP = Math.PI / 2, T = 0.14;
export const BD = { x0: -2.6, x1: 2.6, z0: -2.3, z1: 3.4, h: 2.75, bed: { x0: -2.5, x1: -1.32, z0: -2.2, z1: -0.2, top: 0.52 }, desk: { x: [1.96, 2.56] as R2, z: [-0.95, 0.65] as R2, top: 0.75 }, win: { z: [-0.8, 0.5] as R2, y: [0.98, 2.2] as R2 } };
/** the morning sun: from the window side, high, a little from the front */
export const SUN: V3 = [0.62, 0.66, 0.6];
const M = <X extends THREE.Material>(k: string, f: () => X): X => memo(`w20bd:${k}`, f);

// ================================================================ painted textures
const speck = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, s = 3) => { const r = rng(n + 7); for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,250,235,${a * r()})` : `rgba(20,24,40,${a * r()})`; g.fillRect(r() * w, r() * h, s, s); } };
/** turquoise paper, one tile = 0.9 m: paper planes with dashed trails, and lemons */
const wallT = () => canvasTex("w20bdWall", 1024, 1024, (g) => {
  g.fillStyle = "#69b9b6"; g.fillRect(0, 0, 1024, 1024); g.fillStyle = "rgba(255,255,255,.035)"; for (let x = 0; x < 1024; x += 64) g.fillRect(x, 0, 32, 1024); speck(g, 1024, 1024, 5000, 0.07);
  const plane = (x: number, y: number, a: number, s: number) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.strokeStyle = "rgba(236,246,232,.42)"; g.lineWidth = 5; g.setLineDash([14, 13]); g.beginPath(); g.moveTo(-62, 6); g.bezierCurveTo(-120, 34, -150, -34, -206, 4); g.stroke(); g.setLineDash([]); g.fillStyle = "#dcebdc"; g.beginPath(); g.moveTo(74, -8); g.lineTo(-52, -46); g.lineTo(-26, 0); g.fill(); g.fillStyle = "#b9d6cc"; g.beginPath(); g.moveTo(74, -8); g.lineTo(-26, 0); g.lineTo(-40, 42); g.fill(); g.restore(); };
  const lemon = (x: number, y: number, a: number) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#e6bd4e"; g.beginPath(); g.ellipse(0, 0, 36, 26, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(36, 0, 10, 8, 0, 0, 7); g.fill(); g.fillStyle = "#2f7a68"; g.beginPath(); g.ellipse(-46, -12, 22, 9, 0.6, 0, 7); g.fill(); g.restore(); };
  plane(300, 210, -0.35, 1); plane(820, 700, -0.2, 1.05); lemon(760, 200, 0.4); lemon(230, 720, -0.5); lemon(520, 470, 1.9); g.fillStyle = "rgba(220,235,220,.4)"; for (const [x, y] of [[90, 440], [940, 420], [560, 930], [500, 60], [60, 950]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
});
const floorT = () => canvasTex("w20bdFloor", 1024, 1024, (g) => { const r = rng(14), w = 1024 / 7; for (let i = 0; i < 7; i++) { let y = -r() * 300; while (y < 1024) { const h = 300 + r() * 260, c = 128 + r() * 30; g.fillStyle = `rgb(${c},${c * 0.69},${c * 0.44})`; g.fillRect(i * w, y, w, h); g.strokeStyle = "rgba(60,30,14,.15)"; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const x = i * w + 14 + k * 22 + r() * 8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 9, y + h * 0.3, x - 9, y + h * 0.7, x + 4, y + h); g.stroke(); } g.fillStyle = "rgba(40,20,8,.5)"; g.fillRect(i * w, y, w, 3); y += h; } g.fillStyle = "rgba(40,20,8,.42)"; g.fillRect(i * w, 0, 3, 1024); } });
const rugT = () => canvasTex("w20bdRug", 1024, 640, (g) => { g.fillStyle = "#e9dcbd"; g.fillRect(0, 0, 1024, 640); const c = ["#c9533c", "#2f5f7d", "#dba23c", "#2f5f7d"]; for (let k = 0; k < 9; k++) { g.strokeStyle = c[k % 4]; g.lineWidth = 27; g.beginPath(); for (let x = -40; x <= 1080; x += 64) g.lineTo(x, 44 + k * 69 + (((x + 40) / 64) % 2 ? 26 : -8)); g.stroke(); } speck(g, 1024, 640, 14000, 0.1); });
const duvetT = () => canvasTex("w20bdDuvet", 1024, 1024, (g) => {
  g.fillStyle = "#33507f"; g.fillRect(0, 0, 1024, 1024); const cloud = (x: number, y: number, s: number) => { g.fillStyle = "#e8e2d0"; for (const [a, b, q] of [[-42, 8, 30], [0, -10, 42], [44, 8, 28], [0, 16, 34]]) { g.beginPath(); g.arc(x + a * s, y + b * s, q * s, 0, 7); g.fill(); } };
  const st = (x: number, y: number, R: number) => { g.fillStyle = "#e9b548"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.2, q = i % 2 ? R * 0.45 : R; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); };
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) (i + j) % 2 ? st(100 + i * 205, 84 + j * 190, 34) : cloud(100 + i * 205, 90 + j * 190, 1); speck(g, 1024, 1024, 12000, 0.08); g.fillStyle = "#e8e2d0"; g.fillRect(0, 962, 1024, 62); g.fillStyle = "#c9533c"; g.fillRect(0, 944, 1024, 18);
});
const pillowT = () => canvasTex("w20bdPillow", 256, 256, (g) => { g.fillStyle = "#e6dfcc"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#c98a72"; for (let x = 10; x < 256; x += 42) g.fillRect(x, 0, 9, 256); speck(g, 256, 256, 1200, 0.08, 2); });
const POST: ((g: CanvasRenderingContext2D) => void)[] = [
  // a dinosaur on a skateboard
  (g) => { g.fillStyle = "#e9b04a"; g.fillRect(0, 0, 300, 420); g.fillStyle = "#f7e2ae"; g.beginPath(); g.arc(150, 176, 118, 0, 7); g.fill(); g.fillStyle = "#3f7d4f"; g.beginPath(); g.moveTo(60, 300); g.quadraticCurveTo(24, 262, 34, 214); g.quadraticCurveTo(66, 262, 104, 236); g.quadraticCurveTo(120, 166, 138, 120); g.quadraticCurveTo(150, 74, 206, 84); g.quadraticCurveTo(252, 92, 246, 126); g.lineTo(190, 146); g.quadraticCurveTo(196, 214, 176, 256); g.lineTo(196, 312); g.lineTo(162, 312); g.lineTo(140, 272); g.lineTo(116, 312); g.lineTo(82, 312); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(188, 106, 10, 0, 7); g.fill(); g.fillStyle = "#221a16"; g.beginPath(); g.arc(190, 106, 5, 0, 7); g.fill(); g.fillRect(180, 176, 34, 10); g.fillStyle = "#c9533c"; g.beginPath(); g.roundRect(34, 316, 214, 18, 9); g.fill(); g.fillStyle = "#26303c"; for (const x of [80, 204]) { g.beginPath(); g.arc(x, 348, 16, 0, 7); g.fill(); } },
  // an octopus with headphones
  (g) => { g.fillStyle = "#28406b"; g.fillRect(0, 0, 300, 420); g.fillStyle = "#3f6296"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(30 + ((i * 97) % 250), 40 + ((i * 61) % 360), 8 + (i % 3) * 6, 0, 7); g.fill(); } g.strokeStyle = "#e0735a"; g.lineWidth = 27; g.lineCap = "round"; for (let i = 0; i < 6; i++) { const x = 84 + i * 26; g.beginPath(); g.moveTo(x, 232); g.bezierCurveTo(x + (i - 2.5) * 16, 300, x + (i - 2.5) * 44, 300, x + (i - 2.5) * 34, 366 - (i % 2) * 34); g.stroke(); } g.fillStyle = "#e0735a"; g.beginPath(); g.ellipse(150, 166, 82, 94, 0, 0, 7); g.fill(); g.strokeStyle = "#f2cf73"; g.lineWidth = 17; g.beginPath(); g.arc(150, 152, 96, Math.PI, 0); g.stroke(); g.fillStyle = "#f2cf73"; for (const x of [54, 246]) { g.beginPath(); g.roundRect(x - 18, 138, 36, 62, 14); g.fill(); } g.fillStyle = "#fff"; for (const x of [122, 178]) { g.beginPath(); g.arc(x, 174, 17, 0, 7); g.fill(); } g.fillStyle = "#1c1420"; for (const x of [125, 175]) { g.beginPath(); g.arc(x, 177, 8, 0, 7); g.fill(); } },
  // a whale that carries a city
  (g) => { g.fillStyle = "#d9654a"; g.fillRect(0, 0, 300, 420); g.fillStyle = "#f3d78f"; g.beginPath(); g.arc(216, 92, 46, 0, 7); g.fill(); g.fillStyle = "#2b3550"; for (const [x, h] of [[84, 70], [112, 104], [142, 82], [170, 124], [200, 62]]) g.fillRect(x, 232 - h, 24, h); g.fillStyle = "#f3d78f"; for (const [x, y] of [[92, 180], [120, 150], [150, 170], [178, 130], [178, 162], [120, 190]]) g.fillRect(x, y, 8, 11); g.fillStyle = "#2f7f93"; g.beginPath(); g.moveTo(22, 280); g.quadraticCurveTo(44, 214, 156, 222); g.quadraticCurveTo(232, 226, 252, 262); g.quadraticCurveTo(272, 226, 292, 214); g.quadraticCurveTo(290, 330, 214, 344); g.quadraticCurveTo(60, 372, 22, 280); g.fill(); g.fillStyle = "#f3ead2"; g.beginPath(); g.moveTo(28, 300); g.quadraticCurveTo(120, 318, 206, 304); g.quadraticCurveTo(160, 358, 74, 340); g.fill(); g.fillStyle = "#17202c"; g.beginPath(); g.arc(74, 274, 7, 0, 7); g.fill(); },
];
const posterT = (k: number) => canvasTex(`w20bdPoster${k}`, 300, 420, (g) => { POST[k](g); speck(g, 300, 420, 1400, 0.07, 2); });
const viewT = () => canvasTex("w20bdView", 512, 512, (g) => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, "#8fc8ee"); q.addColorStop(0.7, "#ffeec6"); g.fillStyle = q; g.fillRect(0, 0, 512, 512); const r = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? "#7fb35e" : "#94c46c"; g.beginPath(); g.arc(r() * 512, 400 + r() * 110, 40 + r() * 34, 0, 7); g.fill(); } });

// ================================================================ the fixed parts
const ball = (P: Parts, k: string, c: V3, r: number | V3, seg = 24) => { const g = new THREE.SphereGeometry(1, seg, Math.ceil(seg / 1.5)); typeof r === "number" ? g.scale(r, r, r) : g.scale(...r); g.translate(...c); add(P, k, g); };
const books = (P: Parts, a: number, b: number, y: number, z: R2, seed: number, hi = 0.25) => { const r = rng(seed); let q = a; while (q < b - 0.04) { const w = 0.03 + r() * 0.034, h = hi * (0.7 + 0.3 * r()); if (q + w > b) break; box(P, `book${Math.floor(r() * 5)}`, [q, q + w], [y - 0.004, y + h], z); q += w + 0.005; } };
const leaves = (P: Parts, c: V3, n: number, len: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(len, 12, 8); g.scale(0.26, 1, 0.08); g.translate(0, len * 0.95, 0); g.rotateZ(0.25 + r() * 0.75); g.rotateY((i / n) * TAU + r()); g.translate(...c); add(P, i % 3 ? "leaf" : "leaf2", g); } };
const build = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, h } = BD;
  box(P, "floor", [x0, x1], [-0.1, 0], [z0, z1], 1.5); box(P, "ceil", [x0 - T, x1 + T], [h, h + 0.1], [z0 - T, z1]);
  box(P, "paper", [x0 - T, x1 + T], [0, h], [z0 - T, z0], 0.9); box(P, "paper", [x0 - T, x0], [0, h], [z0, z1], 0.9);
  box(P, "trim", [x0, x1], [-0.01, 0.12], [z0 - 0.01, z0 + 0.022]); box(P, "trim", [x0 - 0.01, x0 + 0.022], [-0.01, 0.119], [z0 + 0.024, z1]); box(P, "trim", [x0, x1], [h - 0.075, h + 0.02], [z0 - 0.01, z0 + 0.035]); box(P, "trim", [x0 - 0.01, x0 + 0.035], [h - 0.0745, h + 0.02], [z0 + 0.037, z1]);
  // a shelf over the space between the bed and the wardrobe: books, a robot, a cup, a globe
  rbox(P, "woodL", [-0.12, 1.3, z0 + 0.125], [1.7, 0.036, 0.25], 0.008); for (const x of [-0.8, 0.56]) box(P, "metal", [x - 0.012, x + 0.012], [1.2, 1.284], [z0 - 0.01, z0 + 0.18]);
  books(P, -0.93, -0.42, 1.318, [z0 + 0.03, z0 + 0.2], 61); { const x = -0.2, y = 1.317, z = z0 + 0.13; rbox(P, "robot", [x, y + 0.12, z], [0.13, 0.13, 0.09], 0.016); rbox(P, "robot", [x, y + 0.245, z], [0.1, 0.085, 0.085], 0.016); for (const s of [-1, 1]) { box(P, "greyD", [x + s * 0.035 - 0.018, x + s * 0.035 + 0.018], [y - 0.002, y + 0.07], [z - 0.025, z + 0.03]); box(P, "greyD", [x + s * 0.08 - 0.014, x + s * 0.08 + 0.014], [y + 0.06, y + 0.17], [z - 0.014, z + 0.014]); ball(P, "yellow", [x + s * 0.023, y + 0.252, z + 0.044], 0.013, 12); } cyl(P, "greyD", [x, y + 0.28, z], 0.004, 0.004, 0.05, 8); ball(P, "coral", [x, y + 0.335, z], 0.012, 12); }
  cyl(P, "yellow", [0.1, 1.316, z0 + 0.13], 0.04, 0.036, 0.03, 24); cyl(P, "yellow", [0.1, 1.34, z0 + 0.13], 0.01, 0.01, 0.05, 12); cyl(P, "yellow", [0.1, 1.385, z0 + 0.13], 0.026, 0.056, 0.09, 24);
  cyl(P, "woodD", [0.46, 1.316, z0 + 0.13], 0.055, 0.045, 0.02, 24); cyl(P, "metal", [0.46, 1.33, z0 + 0.13], 0.007, 0.007, 0.06, 8); ball(P, "book1", [0.46, 1.48, z0 + 0.13], 0.1, 28); for (const [a, b, s] of [[0.4, 0.3, 0.05], [-0.5, -0.1, 0.042], [0.1, -0.5, 0.036]]) ball(P, "leaf2", [0.46 + 0.062 * Math.sin(a), 1.48 + 0.07 * Math.sin(b), z0 + 0.13 + 0.05], s, 14);
  // the wardrobe in the right corner, a football and a box on it
  rbox(P, "wood", [2.02, 1.0, z0 + 0.3], [1.0, 1.98, 0.56], 0.02); for (const s of [-1, 1]) { rbox(P, "woodL", [2.02 + s * 0.243, 1.03, z0 + 0.587], [0.47, 1.82, 0.026], 0.008); rbox(P, "wood", [2.02 + s * 0.243, 1.48, z0 + 0.601], [0.35, 0.78, 0.012], 0.006); rbox(P, "wood", [2.02 + s * 0.243, 0.54, z0 + 0.601], [0.35, 0.72, 0.012], 0.006); ball(P, "brass", [2.02 + s * 0.045, 1.0, z0 + 0.62], 0.021, 14); }
  rbox(P, "book2", [1.82, 2.12, z0 + 0.3], [0.44, 0.26, 0.36], 0.012, 0.1); ball(P, "coral", [2.28, 2.1, z0 + 0.32], 0.115, 26);
  // a chair with yesterday's jeans, a floor plant
  cyl(P, "pot", [1.2, 0, z0 + 0.28], 0.13, 0.17, 0.3, 28); leaves(P, [1.2, 0.27, z0 + 0.28], 19, 0.32, 8);
  // the left wall: a dresser with a lamp and a radio
  rbox(P, "woodL", [x0 + 0.24, 0.43, 0.95], [0.46, 0.8, 1.15], 0.018); for (const y of [0.2, 0.45, 0.7]) for (const z of [0.67, 1.23]) { rbox(P, "wood", [x0 + 0.476, y, z], [0.022, 0.215, 0.53], 0.007); ball(P, "brass", [x0 + 0.496, y, z], 0.017, 12); }
  cyl(P, "pot", [x0 + 0.22, 0.828, 0.62], 0.06, 0.075, 0.11, 22); leaves(P, [x0 + 0.22, 0.92, 0.62], 11, 0.13, 5); rbox(P, "coral", [x0 + 0.24, 0.92, 1.12], [0.13, 0.19, 0.32], 0.025, 0.1); cyl(P, "greyD", [x0 + 0.3, 0.92, 1.06], 0.055, 0.055, 0.012, 22, [0, 0, -HP]);
  return P;
};
const bedParts = (): Parts => {
  const P: Parts = {}, B = BD.bed, cx = (B.x0 + B.x1) / 2, w = B.x1 - B.x0;
  rbox(P, "wood", [cx, 0.24, (B.z0 + B.z1) / 2], [w + 0.03, 0.2, B.z1 - B.z0 + 0.03], 0.02); for (const x of [B.x0 + 0.06, B.x1 - 0.06]) for (const z of [B.z0 + 0.06, B.z1 - 0.06]) cyl(P, "woodD", [x, 0, z], 0.028, 0.034, 0.16, 12);
  rbox(P, "white", [cx, B.top - 0.09, (B.z0 + B.z1) / 2], [w - 0.02, 0.18, B.z1 - B.z0 - 0.01], 0.05); rbox(P, "wood", [cx, 0.62, B.z0 - 0.045], [w + 0.07, 1.1, 0.055], 0.025); rbox(P, "woodD", [cx, 1.17, B.z0 - 0.045], [w + 0.1, 0.065, 0.075], 0.022);
  return P;
};
const deskParts = (): Parts => {
  const P: Parts = {}, { x: [a, b], z: [c, d], top } = BD.desk; rbox(P, "woodL", [(a + b) / 2, top - 0.02, (c + d) / 2], [b - a, 0.04, d - c], 0.01); rbox(P, "wood", [(a + b) / 2 + 0.03, 0.37, d - 0.22], [0.5, 0.68, 0.38], 0.012); for (const y of [0.18, 0.4, 0.6]) { rbox(P, "woodL", [a + 0.05, y, d - 0.22], [0.02, 0.18, 0.33], 0.006); ball(P, "brass", [a + 0.034, y, d - 0.22], 0.014, 12); } for (const x of [a + 0.05, b - 0.05]) box(P, "wood", [x - 0.022, x + 0.022], [0, top - 0.03], [c + 0.03, c + 0.074]);
  return P;
};
const rightParts = (): Parts => {
  const P: Parts = {}, { x1, z0, z1, h, win: { z: [wa, wb], y: [ya, yb] } } = BD; wallWithHoles(P, "paper", "x", [x1, x1 + T], [z0, z1], h, [{ a: [wa, wb], y: [ya, yb] }], 0.9);
  box(P, "trim", [x1 - 0.022, x1 + 0.01], [-0.01, 0.12], [z0 + 0.6, z1]); box(P, "trim", [x1 - 0.035, x1 + 0.01], [h - 0.075, h + 0.02], [z0 + 0.037, z1]);
  box(P, "trim", [x1 - 0.12, x1 + T + 0.01], [ya - 0.045, ya + 0.004], [wa - 0.1, wb + 0.1]); box(P, "trim", [x1 - 0.03, x1 + T], [yb - 0.004, yb + 0.085], [wa - 0.09, wb + 0.09]); for (const [q, s] of [[wa, -1], [wb, 1]]) box(P, "trim", [x1 - 0.025, x1 + T], [ya, yb], [Math.min(q - s * 0.004, q + s * 0.08), Math.max(q - s * 0.004, q + s * 0.08)]);
  box(P, "trim", [x1 + 0.05, x1 + 0.09], [ya, yb], [(wa + wb) / 2 - 0.025, (wa + wb) / 2 + 0.025]); box(P, "trim", [x1 + 0.052, x1 + 0.088], [1.6, 1.645], [wa, wb]);
  cyl(P, "metal", [x1 - 0.09, yb + 0.14, wa - 0.36], 0.013, 0.013, wb - wa + 0.72, 10, [HP, 0, 0]); for (const [a, b] of [[wa - 0.33, wa - 0.02], [wb + 0.02, wb + 0.33]]) for (let i = 0; i < 5; i++) cyl(P, "curtain", [x1 - 0.09 + 0.014 * (i % 2), 0.84, a + ((i + 0.5) * (b - a)) / 5], 0.042, 0.034, yb - 0.72, 12);
  return P;
};
const mats = (): Record<string, THREE.Material> => memo("w20bd:mats", () => ({
  floor: new THREE.MeshStandardMaterial({ map: floorT(), roughness: 0.6, color: "#d8cabb" }), paper: new THREE.MeshStandardMaterial({ map: wallT(), roughness: 0.96 }), ceil: std("#e6e0d2", 0.95, 0, { emissive: new THREE.Color("#a89880"), emissiveIntensity: 0.75 }), trim: std("#ece5d3", 0.6), metal: std("#4a4340", 0.4, 0.5), brass: std("#d2a548", 0.35, 0.6), greyD: std("#4c535c", 0.6),
  wood: std("#a86f40", 0.55), woodD: std("#6b452c", 0.6), woodL: std("#c59059", 0.55), white: std("#e9e3d3", 0.9), pot: std("#cf6d47", 0.8), leaf: std("#4a8f4f", 0.75, 0, { side: THREE.DoubleSide }), leaf2: std("#6cb05c", 0.75, 0, { side: THREE.DoubleSide }), curtain: std("#e3a744", 0.95), robot: std("#9fb4bd", 0.4, 0.2), yellow: std("#e7b440", 0.45), coral: std("#d0573f", 0.6),
  book0: std("#c1553e", 0.8), book1: std("#2f6690", 0.8), book2: std("#e0ac48", 0.8), book3: std("#efe5cf", 0.8), book4: std("#6b5590", 0.8),
}));
export const bdMats = mats;
const Picture: React.FC<{ p: V3; yaw?: number; w?: number; k: number; roll?: number }> = ({ p, yaw = 0, w = 0.5, k, roll = 0 }) => (<group position={p} rotation={[0, yaw, roll]}><mesh castShadow layers={NOINK} material={M("frame", () => std("#33272a", 0.6))}><boxGeometry args={[w + 0.045, w * 1.4 + 0.045, 0.024]} /></mesh><mesh position={[0, 0, 0.0165]} receiveShadow layers={NOINK} material={M(`pic${k}`, () => new THREE.MeshStandardMaterial({ map: posterT(k), roughness: 0.85 }))}><planeGeometry args={[w, w * 1.4]} /></mesh></group>);

// ================================================================ light
/** a window with a cross somewhere between the sun and the room: it throws the bright patch (only its shadow is seen) */
const Gobo: React.FC<{ at: V3; w?: number; h?: number; sun?: V3; bars?: boolean }> = ({ at, w = 2.1, h = 2.2, sun = SUN, bars = false }) => {
  const d = new THREE.Vector3(...sun).normalize(), x = new THREE.Vector3(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x), m = new THREE.Matrix4().makeBasis(x, y, d).setPosition(new THREE.Vector3(...at).addScaledVector(d, 5)), mt = M("gobo", () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })), O = 4;
  return (<group matrixAutoUpdate={false} matrix={m}>{([[0, h / 2 + O / 2, w + 2 * O, O], [0, -h / 2 - O / 2, w + 2 * O, O], [-w / 2 - O / 2, 0, O, h], [w / 2 + O / 2, 0, O, h], [0, h * 0.2, w, 0.05], [0, 0, 0.05, h]] as [number, number, number, number][]).slice(0, bars ? 6 : 4).map(([a, b, c, e], i) => <mesh key={i} position={[a, b, i > 3 ? 0.02 : 0]} castShadow layers={NOINK} material={mt} frustumCulled={false}><planeGeometry args={[c, e]} /></mesh>)}</group>);
};
export type BedroomProps = { target?: V3; size?: number; gobo?: V3 | null; gw?: number; gh?: number; sun?: V3; bars?: boolean; keyI?: number; fill?: number; right?: boolean; bed?: boolean; bedShift?: V3; desk?: boolean; rug?: boolean; children?: React.ReactNode };
export const Bedroom: React.FC<BedroomProps> = ({ target = [0, 1, 0], size = 2.6, gobo = [0, 1.2, 0.3], gw, gh, sun = SUN, bars, keyI = 2.5, fill = 0.85, right = true, bed = true, bedShift = [0, 0, 0], desk = true, rug = true, children }) => {
  const mt = mats(), X1 = BD.x1;
  return (<>
    <LookRig look="interior" background sunWorld={sun} target={target} shadowSize={size} keyColor="#ffe3bb" keyI={keyI} sky="#b9d6ea" ground="#8a6a50" fillI={fill} bg="#bfe0ee" envI={0.3} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.26} rotation={60} />
    <PartsB id="w20bd:room" build={build} mats={mt} noCast={["paper", "ceil", "floor", "trim"]} />
    {right ? <><PartsB id="w20bd:right" build={rightParts} mats={mt} noShadow={[]} noCast={["paper", "trim", "curtain", "metal"]} /><mesh position={[X1 + 1.1, 1.5, -0.1]} rotation={[0, -HP, 0]} layers={NOINK} material={M("view", () => new THREE.MeshBasicMaterial({ map: viewT(), color: new THREE.Color(3.1, 2.9, 2.5), fog: false }))}><planeGeometry args={[4.4, 3.4]} /></mesh></> : null}
    {desk ? <PartsB id="w20bd:desk" build={deskParts} mats={mt} /> : null}
    {bed ? <group position={bedShift}><PartsB id="w20bd:bed" build={bedParts} mats={mt} /><Blob p={[(BD.bed.x0 + BD.bed.x1) / 2, 0.004, -1.2]} sx={1.7} sz={2.5} o={0.6} /></group> : null}
    {rug ? <mesh position={[0.05, 0.006, 1.35]} rotation={[-HP, 0, 0]} layers={NOINK} receiveShadow material={M("rug", () => new THREE.MeshStandardMaterial({ map: rugT(), roughness: 1, color: "#d9d2c6", polygonOffset: true, polygonOffsetFactor: -1 }))}><planeGeometry args={[2.9, 1.8]} /></mesh> : null}
    <Picture p={[-0.52, 1.82, BD.z0 + 0.016]} w={0.44} k={1} /><Picture p={[0.92, 1.72, BD.z0 + 0.016]} w={0.5} k={0} roll={-0.02} /><Picture p={[-1.92, 1.72, BD.z0 + 0.016]} w={0.44} k={2} roll={0.02} />
    <Picture p={[BD.x0 + 0.016, 1.62, -0.75]} yaw={HP} w={0.5} k={0} roll={0.02} /><Picture p={[BD.x0 + 0.016, 1.66, 0.95]} yaw={HP} w={0.46} k={1} />
    {/* a wall socket where the cord ends */}
    <mesh position={[1.32, 0.31, BD.z0 + 0.012]} layers={NOINK} material={mt.trim}><boxGeometry args={[0.09, 0.13, 0.024]} /></mesh>
    {gobo ? <Gobo at={gobo} w={gw} h={gh} sun={sun} bars={bars} /> : null}
    {children}
  </>);
};
export const Pillow: React.FC<{ matrix: THREE.Matrix4; dent?: number }> = ({ matrix, dent = 0 }) => <mesh matrixAutoUpdate={false} matrix={matrix} castShadow receiveShadow layers={NOINK} material={M("pillow", () => new THREE.MeshStandardMaterial({ map: pillowT(), roughness: 0.95 }))} geometry={memo(`w20bd:pillowG${Math.round(dent * 10)}`, () => { const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55, d = Math.exp(-(x * x + z * z) * 5); p.setXYZ(i, sq(x) * 0.36, y * 0.085 * (1 - 0.55 * dent * d * (y > 0 ? 1 : 0)), sq(z) * 0.23); } g.computeVertexNormals(); return g; })} />;

// ================================================================ the duvet: after world/sleep/houseDuvet.tsx (cloth over the mattress, lifted by the body under it), our own cloth
export type Lying = Pick<YouProps, "pose" | "t" | "look" | "reachL" | "reachR" | "position" | "rotationY" | "scale" | "breathe"> & { spec?: YouProps["spec"] };
const NU = 52, NV = 54, RC = 0.05, TH = 0.03, HANG = 0.3, CLR = 0.03, SOFT = 0.13;
const edge = (e: number, top: number): R2 => { const R = RC + TH, q = HP * R; if (e <= 0) return [e, 0]; if (e < q) { const a = e / R; return [R * Math.sin(a), R * (1 - Math.cos(a))]; } const down = e - q, mx = top + TH - R - 0.012; return down < mx ? [R, R + down] : [R + down - mx, R + mx]; };
const SAMPLES: [Bone, V3, number][] = [];
{ const s = (b: Bone, p: V3, r: number) => SAMPLES.push([b, p, r]); for (const x of [-0.09, 0, 0.09]) { s("pelvis", [x, -0.03, 0], 0.12); for (const y of [0.06, 0.17, 0.27]) s("spine", [x, y, 0], 0.115); } for (const q of ["L", "R"]) { for (let i = 0; i <= 5; i++) { s(`hip${q}` as Bone, [0, -0.074 * i, 0], 0.088); s(`kn${q}` as Bone, [0, -0.072 * i, 0], 0.074); } for (const z of [-0.05, 0.02, 0.09, 0.15]) s(`ft${q}` as Bone, [0, -0.02, z], 0.068); for (let i = 0; i <= 3; i++) { s(`sh${q}` as Bone, [0, -0.08 * i, 0], 0.075); s(`el${q}` as Bone, [0, -0.075 * i, 0], 0.062); } } }
/** top = z of its upper edge; air = how high the whole cloth still flies over the bed (m), head end first */
export const Duvet: React.FC<{ bodies: Lying[]; top: number; air?: number; f?: number }> = ({ bodies, top, air = 0, f = 0 }) => {
  const bed = BD.bed, g0 = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1, NU - 1, NV - 1), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 1 - uv.getY(i)); return g; }, []);
  const mat = M("duvet", () => new THREE.MeshStandardMaterial({ map: duvetT(), roughness: 0.95, side: THREE.DoubleSide })), v3 = new THREE.Vector3(), pos = g0.attributes.position as THREE.BufferAttribute, uv = g0.attributes.uv as THREE.BufferAttribute;
  const B = bodies.flatMap((b) => { const m = youMats(b), k = b.scale ?? 1; return SAMPLES.map(([bn, l, r]) => { v3.set(...l).applyMatrix4(m[bn]); return { x: v3.x, y: v3.y, z: v3.z, r: r * k }; }).filter((q) => q.z > top - 0.02); });
  const Wf = bed.x1 - bed.x0 - 2 * RC, q = HP * (RC + TH), Lx = Wf + 2 * HANG + 2 * q, zE = bed.z1 - RC, Lz = zE - top + HANG + q, mid = (bed.x0 + bed.x1) / 2;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), a = (u - 0.5) * Lx, half = Wf / 2; let x = mid + a, dx = 0; if (Math.abs(a) > half) { const [o, d] = edge(Math.abs(a) - half, bed.top); x = mid + Math.sign(a) * (half + o); dx = d; }
    const ez = top + v * Lz - zE, [oz, dz] = edge(ez, bed.top), z = ez <= 0 ? top + v * Lz : zE + oz; let y = Math.max(0.012, bed.top + TH - Math.max(dx, dz) - Math.min(dx, dz) * 0.15), hb = -1;
    for (const b of B) { const R = b.r + CLR, t = Math.hypot(x - b.x, z - b.z) / (R + SOFT); if (t < 1) { const kk = 1 - t * t; hb = Math.max(hb, b.y + R * kk * kk * (1 + 0.6 * (1 - kk))); } }
    if (hb > 0) { const k = 0.05, h = Math.max(k - Math.abs(y - hb), 0) / k; y = Math.max(y, hb) + (h * h * k) / 4; } if (v < 0.06) y += 0.016 * Math.sin((v / 0.06) * Math.PI);
    y += 0.006 * Math.sin(x * 17 + z * 9) * Math.sin(z * 13 - x * 5); if (air > 0) y += air * (1 - v) ** 0.8 * (0.8 + 0.35 * Math.sin(v * 9 - f * 0.7 + x));
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true; g0.computeVertexNormals(); const n = g0.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); if (!(l > 1e-4)) n.setXYZ(i, 0, 1, 0); } g0.computeBoundingSphere();
  return <mesh geometry={g0} material={mat} castShadow receiveShadow layers={NOINK} frustumCulled={false} />;
};
void mtx;
