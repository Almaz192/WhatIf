// What If 16 "Everything You Said Came True" (agent 3): HIS BEDROOM on the rainy day. The idea and the bed / window plan of world/inv/bedroom.tsx, re-dressed: dusty-blue star wallpaper, plum
// quilt, mustard curtains and door, other posters, grey daylight and rain in the window, warm lamps and a string of lights inside. Metres, y up, floor y = 0.
//   room     x -1.9..1.9, z -2.35..2.5, ceiling 2.75     window  left wall, z -1.75..-0.25, y 0.95..2.25 (over the bed)     bed  head on the back wall, x -1.86..-0.62, z -2.28..-0.31, top 0.5
//   door     back wall, x 0.30..1.16, hinge on the right (x 1.16), opens INTO the room; behind it a short corridor     desk  right wall, x 1.26..1.88, z -0.55..0.65, top 0.75
//   pendant  hangs at RM.lamp, underside y 1.98; `swing` = angle (rad) toward +x; pendantHit(...) = the smallest swing that clears a head
// <Room f target .../> everything with light.  sag (m) = how deep the mattress is pushed at HEAP; the money sits on bedY(x, z, sag)
// <Stacks list f sag/> bundles, <Bills paths f/> single notes, <Homework f/> the self-writing exercise book, <BookPile/>, <Sheet matrix/> the test paper with the red A+
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI, usePBR } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { Inst, rng } from "../usb/kitB";
import { Parts, PartsB, V3, add, box, canvasTex, cyl, glow, lerp, rbox, ss, std } from "../death/kitB";
import { wallWithHoles } from "../ten/motelKit";
import { mtx } from "../vault/props";
import { STACK, BILL, billMaterials } from "../ten/money";
import { Rain } from "../luck/rainA";
import { mixHex } from "../../cast/toon";

type R2 = [number, number];
const TAU = Math.PI * 2, HP = Math.PI / 2, T = 0.16;
export const RM = {
  x0: -1.9, x1: 1.9, z0: -2.35, z1: 2.5, h: 2.75,
  win: { z: [-1.75, -0.25] as R2, y: [0.95, 2.25] as R2 },
  bed: { x0: -1.86, x1: -0.62, z0: -2.28, z1: -0.31, top: 0.5 },
  door: { x: [0.3, 1.16] as R2, h: 2.08 },
  lamp: [0.61, 0.75] as R2, lampY: 1.98, lampR: 0.17,
  desk: { x: [1.26, 1.88] as R2, z: [-0.55, 0.65] as R2, top: 0.75 },
  stand: { x: [-0.53, -0.15] as R2, z: [-2.33, -1.94] as R2, h: 0.55 },
};
const B = RM.bed;
/** where the money hits the bed */
export const HEAP: [number, number] = [-1.1, -1.02];

// ================================================================ painted textures (no text, no brands)
const speck = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, s = 3) => { const r = rng(n + 7); for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,250,235,${a * r()})` : `rgba(24,20,40,${a * r()})`; g.fillRect(r() * w, r() * h, s, s); } };
const star = (g: CanvasRenderingContext2D, x: number, y: number, R: number, rot = 0, k = 0.45) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * TAU, r = i % 2 ? R * k : R; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } g.closePath(); g.fill(); };
/** dusty blue wallpaper with small hand-cut stars, one tile = 0.8 m */
const paperT = () => canvasTex("v16bPaper", 512, 512, (g) => { g.fillStyle = "#7d9fb2"; g.fillRect(0, 0, 512, 512); speck(g, 512, 512, 2600, 0.07); const r = rng(3); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 3 ? "#a9c3cf" : "#e5c77f"; star(g, 64 + i * 128 + (j % 2) * 40 - 20, 64 + j * 128, (i + j) % 3 ? 11 : 15, r() * 1.2); } });
/** the quilt: plum with cream moons and dots, one tile = 0.42 m */
const quiltT = () => canvasTex("v16bQuilt", 512, 512, (g) => {
  g.fillStyle = "#7a3b5c"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(40,14,34,.38)"; g.lineWidth = 7; for (const k of [0, 256]) { g.strokeRect(k, -20, 256, 560); g.strokeRect(-20, k, 560, 256); }
  const moon = (x: number, y: number, R: number) => { g.fillStyle = "#f2dfb6"; g.beginPath(); g.arc(x, y, R, 0.6, TAU - 0.6); g.quadraticCurveTo(x - R * 0.15, y, x + R * 0.82, y + R * 0.56); g.fill(); };
  moon(128, 128, 46); moon(384, 384, 46); g.fillStyle = "#e9a64a"; star(g, 384, 128, 34, 0.2); star(g, 128, 384, 34, 0.5); g.fillStyle = "#c98aa6"; for (const [x, y] of [[40, 40], [220, 210], [300, 300], [470, 470], [216, 40], [40, 216], [300, 470], [470, 300]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } speck(g, 512, 512, 3000, 0.09); });
const rugT = () => canvasTex("v16bRug", 512, 512, (g) => { g.fillStyle = "#efe1c2"; g.fillRect(0, 0, 512, 512); [["#c9584a", 236, 40], ["#e5b354", 186, 26], ["#3f6f7d", 142, 34], ["#c9584a", 92, 20]].forEach(([c, r, w]) => { g.strokeStyle = c as string; g.lineWidth = w as number; g.beginPath(); g.arc(256, 256, r as number, 0, 7); g.stroke(); }); g.fillStyle = "#3f6f7d"; star(g, 256, 256, 56, 0.3); speck(g, 512, 512, 7000, 0.1); });
const POST: ((g: CanvasRenderingContext2D) => void)[] = [
  (g) => { g.fillStyle = "#2a2f55"; g.fillRect(0, 0, 300, 420); g.fillStyle = "#f3e3bd"; const r = rng(2); for (let i = 0; i < 26; i++) star(g, r() * 300, r() * 420, 3 + r() * 5, r()); g.fillStyle = "#e58a4d"; g.beginPath(); g.arc(150, 200, 78, 0, 7); g.fill(); g.fillStyle = "#c96a3a"; g.beginPath(); g.ellipse(150, 222, 74, 14, -0.18, 0, 7); g.fill(); g.strokeStyle = "#f0c86a"; g.lineWidth = 15; g.beginPath(); g.ellipse(150, 200, 128, 32, -0.28, -0.5, Math.PI + 0.5); g.stroke(); g.fillStyle = "#6fa7a3"; g.beginPath(); g.arc(242, 68, 24, 0, 7); g.fill(); },
  (g) => { g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, 300, 420); g.fillStyle = "#d9694c"; g.beginPath(); g.arc(150, 130, 62, 0, 7); g.fill(); g.fillStyle = "#2f5f78"; g.beginPath(); g.moveTo(40, 230); g.quadraticCurveTo(150, 120, 236, 214); g.quadraticCurveTo(262, 190, 284, 176); g.quadraticCurveTo(286, 220, 262, 244); g.quadraticCurveTo(200, 330, 90, 300); g.quadraticCurveTo(44, 280, 40, 230); g.fill(); g.fillStyle = "#f7efdc"; g.beginPath(); g.moveTo(52, 262); g.quadraticCurveTo(120, 280, 190, 268); g.quadraticCurveTo(140, 318, 84, 296); g.fill(); g.beginPath(); g.arc(88, 226, 7, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { g.strokeStyle = i % 2 ? "#6fa7a3" : "#3f7f92"; g.lineWidth = 14; g.beginPath(); for (let x = -10; x <= 320; x += 10) g.lineTo(x, 340 + i * 26 + 8 * Math.sin(x / 22 + i)); g.stroke(); } },
  (g) => { g.fillStyle = "#c95b48"; g.fillRect(0, 0, 300, 420); g.fillStyle = "#f1cf83"; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; g.beginPath(); g.moveTo(150, 190); g.lineTo(150 + 330 * Math.cos(a), 190 + 330 * Math.sin(a)); g.lineTo(150 + 330 * Math.cos(a + 0.21), 190 + 330 * Math.sin(a + 0.21)); g.fill(); } g.fillStyle = "#2b3350"; g.beginPath(); g.arc(150, 190, 82, 0, 7); g.fill(); g.fillStyle = "#f7efdc"; g.beginPath(); g.moveTo(166, 116); g.lineTo(108, 204); g.lineTo(148, 204); g.lineTo(134, 268); g.lineTo(196, 172); g.lineTo(156, 172); g.fill(); },
  (g) => { g.fillStyle = "#88b5ab"; g.fillRect(0, 0, 300, 420); g.fillStyle = "#f3e3bd"; g.beginPath(); g.arc(210, 96, 42, 0, 7); g.fill(); [["#4f8a7e", 210, 0.021], ["#2f6660", 268, 0.03], ["#23474c", 326, 0.024]].forEach(([c, y, k], i) => { g.fillStyle = c as string; g.beginPath(); g.moveTo(0, 420); for (let x = 0; x <= 300; x += 10) g.lineTo(x, (y as number) - 62 * Math.abs(Math.sin(x * (k as number) + i * 1.3))); g.lineTo(300, 420); g.fill(); }); g.fillStyle = "#d9694c"; g.beginPath(); g.moveTo(96, 382); g.lineTo(130, 326); g.lineTo(164, 382); g.fill(); },
];
const posterT = (k: number) => canvasTex(`v16bPoster${k}`, 300, 420, (g) => { POST[k](g); speck(g, 300, 420, 1400, 0.08, 2); });
/** outside, seen from upstairs: a low grey sky, wet roofs, tree crowns, a few lit windows. u runs with +z */
const viewT = () => canvasTex("v16bView", 2048, 1024, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 640); q.addColorStop(0, "#8c9ba9"); q.addColorStop(0.6, "#b4c0ca"); q.addColorStop(1, "#cdd6dc"); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024); const r = rng(12);
  for (let i = 0; i < 60; i++) { const s = 60 + r() * 120, x = r() * 2048, y = 40 + r() * 380, c = g.createRadialGradient(0, 0, 0, 0, 0, s), d = r() < 0.5; c.addColorStop(0, d ? "rgba(104,120,138,.24)" : "rgba(236,241,244,.26)"); c.addColorStop(1, "rgba(180,190,200,0)"); g.save(); g.translate(x, y); g.scale(2, 0.45); g.fillStyle = c; g.fillRect(-s, -s, 2 * s, 2 * s); g.restore(); }
  for (let x = -20; x < 2100; x += 34) { g.fillStyle = r() < 0.5 ? "#7f9690" : "#8a9f96"; g.beginPath(); g.arc(x, 610 - r() * 34, 34 + r() * 22, 0, 7); g.fill(); }
  const W = ["#b98a72", "#c9bda2", "#8fa3a6", "#a8755f", "#d2c7a8"], R = ["#5b4a4c", "#4c5763", "#6a4a40"]; for (let i = 0, x = -40; x < 2100; i++) { const w = 230 + r() * 80, top = 610 + r() * 46; g.fillStyle = W[i % 5]; g.fillRect(x, top, w, 420); g.fillStyle = R[i % 3]; g.beginPath(); g.moveTo(x - 18, top + 4); g.lineTo(x + w * 0.2, top - 88); g.lineTo(x + w * 0.8, top - 88); g.lineTo(x + w + 18, top + 4); g.fill(); g.fillStyle = "rgba(220,232,240,.28)"; g.fillRect(x + w * 0.2, top - 88, w * 0.6, 7); g.fillStyle = "#7c5a4c"; g.fillRect(x + w * 0.66, top - 124, 26, 50); for (const k of [0.16, 0.6]) { g.fillStyle = "#eef0ea"; g.fillRect(x + w * k - 7, top + 31, 66, 88); g.fillStyle = r() < 0.45 ? "#f4c97c" : "#566a7c"; g.fillRect(x + w * k, top + 38, 52, 74); g.fillStyle = "#eef0ea"; g.fillRect(x + w * k + 23, top + 38, 6, 74); } x += w + 26 + r() * 60; }
  for (let x = -20; x < 2100; x += 150) { const cx = x + r() * 70; for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? "#5b7a62" : "#4c6b58"; g.beginPath(); g.arc(cx + (k - 4) * 17, 800 - (k % 3) * 30 - r() * 14, 38, 0, 7); g.fill(); } } g.fillStyle = "#66737c"; g.fillRect(0, 905, 2048, 119); });
/** drops on the pane (transparent) */
const dropsT = () => canvasTex("v16bDrops", 1024, 896, (g) => { g.clearRect(0, 0, 1024, 896); const r = rng(9); for (let i = 0; i < 520; i++) { const x = r() * 1024, y = r() * 896, s = 2 + 7 * r() ** 2.4; g.fillStyle = "rgba(70,86,104,.42)"; g.beginPath(); g.ellipse(x, y, s, s * 1.18, 0, 0, 7); g.fill(); g.fillStyle = "rgba(240,247,251,.72)"; g.beginPath(); g.ellipse(x - s * 0.18, y + s * 0.32, s * 0.6, s * 0.52, 0, 0, 7); g.fill(); } });

// ================================================================ the fixed parts
const turned = (r: [number, number][], seg = 32) => new THREE.LatheGeometry(r.map(([a, b]) => new THREE.Vector2(a, b)), seg);
const lathe = (P: Parts, k: string, c: V3, r: [number, number][], seg = 32) => { const g = turned(r, seg); g.translate(...c); add(P, k, g); };
const ball = (P: Parts, k: string, c: V3, r: number | V3, seg = 24) => { const g = new THREE.SphereGeometry(1, seg, Math.ceil(seg / 1.5)); typeof r === "number" ? g.scale(r, r, r) : g.scale(...r); g.translate(...c); add(P, k, g); };
const frameAt = (P: Parts, wall: "b" | "f" | "l", a: number, y: number, w: number, h: number, k = "frame") => { const D: R2 = wall === "b" ? [RM.z0 - 0.01, RM.z0 + 0.018] : wall === "f" ? [RM.z1 - 0.018, RM.z1 + 0.01] : [RM.x0 - 0.01, RM.x0 + 0.018]; wall === "l" ? box(P, k, D, [y - h / 2, y + h / 2], [a - w / 2, a + w / 2]) : box(P, k, [a - w / 2, a + w / 2], [y - h / 2, y + h / 2], D); };
/** books standing in a row between a and b (along z when alongZ), backs at `at` */
const books = (P: Parts, alongZ: boolean, a: number, b: number, y: number, at: R2, seed: number, hi = 0.27) => { const r = rng(seed); let q = a; while (q < b - 0.05) { const w = 0.028 + r() * 0.035, h = hi * (0.7 + 0.3 * r()), k = `book${Math.floor(r() * 5)}`; if (q + w > b) break; alongZ ? box(P, k, at, [y - 0.004, y + h], [q, q + w]) : box(P, k, [q, q + w], [y - 0.004, y + h], at); q += w + 0.005; } };
/** the string of lights: sagging spans between hooks. [from, to, sag] */
const SPANS: [V3, V3, number][] = [[[-1.86, 2.42, -0.1], [-1.86, 2.5, -1.2], 0.13], [[-1.86, 2.5, -1.2], [-1.84, 2.48, -2.3], 0.13], [[-1.84, 2.48, -2.3], [-0.75, 2.5, -2.31], 0.2], [[-0.75, 2.5, -2.31], [0.2, 2.42, -2.31], 0.18], [[0.2, 2.42, -2.31], [1.25, 2.44, -2.31], 0.12], [[1.25, 2.44, -2.31], [1.86, 2.5, -2.28], 0.1]];
const spanAt = ([a, b, s]: (typeof SPANS)[number], u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 4 * s * u * (1 - u), lerp(a[2], b[2], u)];
export const BULBS: V3[] = SPANS.flatMap((s) => { const n = Math.round(Math.hypot(s[1][0] - s[0][0], s[1][2] - s[0][2]) / 0.17); return Array.from({ length: n }, (_, i) => { const p = spanAt(s, (i + 0.5) / n); return [p[0], p[1] - 0.026, p[2]] as V3; }); });
export const buildBase = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, h, win, door: d, stand: st } = RM, [wa, wb] = win.z, [ya, yb] = win.y, [da, db] = d.x;
  box(P, "floor", [x0, x1], [-0.1, 0], [z0, z1], 1.6); box(P, "ceil", [x0 - T, x1 + T], [h, h + 0.1], [z0 - T, z1 + T]);
  wallWithHoles(P, "paper", "z", [z0 - T, z0], [x0 - T, x1 + T], h, [{ a: [da, db], y: [0, d.h] }], 0.8);
  wallWithHoles(P, "paper", "x", [x0 - T, x0], [z0, z1], h, [{ a: [wa, wb], y: [ya, yb] }], 0.8);
  // skirting and a picture rail
  for (const [a, b] of [[x0, da - 0.07], [db + 0.07, x1]] as R2[]) box(P, "trim", [a, b], [-0.01, 0.11], [z0 - 0.01, z0 + 0.02]); box(P, "trim", [x0 - 0.01, x0 + 0.02], [-0.01, 0.11], [z0 + 0.02, z1]);
  box(P, "trim", [x0, x1], [h - 0.07, h + 0.02], [z0 - 0.01, z0 + 0.03]); box(P, "trim", [x0 - 0.01, x0 + 0.03], [h - 0.07, h + 0.02], [z0 + 0.03, z1]);
  // door casing, sill
  box(P, "trim", [da - 0.075, da + 0.006], [0, d.h + 0.05], [z0 - T - 0.02, z0 + 0.03]); box(P, "trim", [db - 0.006, db + 0.075], [0, d.h + 0.05], [z0 - T - 0.02, z0 + 0.03]); box(P, "trim", [da - 0.09, db + 0.09], [d.h - 0.006, d.h + 0.085], [z0 - T - 0.024, z0 + 0.036]); box(P, "woodD", [da + 0.002, db - 0.002], [-0.02, 0.006], [z0 - T - 0.01, z0 - 0.055]);
  // corridor behind the door: cream walls, a dark floor, a picture and a lamp
  box(P, "wood", [da - 0.6, db + 0.6], [-0.1, -0.002], [z0 - 1.75, z0 - T]); box(P, "hall", [da - 0.6, db + 0.6], [0, h], [z0 - 1.85, z0 - 1.75]); box(P, "hall", [da - 0.7, da - 0.6], [0, h], [z0 - 1.85, z0 - T]); box(P, "hall", [db + 0.6, db + 0.7], [0, h], [z0 - 1.85, z0 - T]); box(P, "ceil", [da - 0.7, db + 0.7], [h, h + 0.08], [z0 - 1.85, z0 - T]);
  box(P, "frame", [0.5, 0.95], [1.35, 1.95], [z0 - 1.76, z0 - 1.73]); box(P, "book1", [0.545, 0.905], [1.395, 1.905], [z0 - 1.735, z0 - 1.722]); box(P, "trim", [da - 0.6, db + 0.6], [-0.01, 0.12], [z0 - 1.76, z0 - 1.73]);
  // window: reveal, casing, two sashes, a deep sill with a plant and a toy car, curtains on a rod
  box(P, "trim", [x0 - T - 0.01, x0 + 0.17], [ya - 0.04, ya + 0.004], [wa - 0.09, wb + 0.09]); box(P, "trim", [x0 - T - 0.01, x0 + 0.02], [yb - 0.004, yb + 0.08], [wa - 0.09, wb + 0.09]);
  for (const s of [0, 1]) box(P, "trim", [x0 - T - 0.006, x0 + 0.016], [ya, yb], s ? [wb - 0.004, wb + 0.08] : [wa - 0.08, wa + 0.004]);
  const zm = (wa + wb) / 2, X: R2 = [x0 - 0.115, x0 - 0.065]; for (const [a, b] of [[wa - 0.002, wa + 0.05], [zm - 0.035, zm + 0.035], [wb - 0.05, wb + 0.002]] as R2[]) box(P, "sash", X, [ya, yb], [a, b]); for (const [a, b] of [[ya - 0.002, ya + 0.055], [1.8, 1.84], [yb - 0.055, yb + 0.002]] as R2[]) box(P, "sash", [X[0] + 0.004, X[1] - 0.004], [a, b], [wa, wb]);
  cyl(P, "metal", [x0 + 0.1, 2.37, wa - 0.32], 0.013, 0.013, wb - wa + 0.64, 10, [HP, 0, 0]); for (const z of [wa - 0.33, wb + 0.33]) ball(P, "metal", [x0 + 0.1, 2.37, z], 0.026, 14);
  for (const [a, b] of [[wa - 0.3, wa - 0.0], [wb + 0.0, wb + 0.3]] as R2[]) for (let i = 0; i < 5; i++) cyl(P, "curtain", [x0 + 0.1 - 0.014 * (i % 2), 0.62, a + ((i + 0.5) * (b - a)) / 5], 0.042, 0.034, 1.75, 12);
  cyl(P, "pot", [x0 + 0.08, ya + 0.002, wb - 0.17], 0.045, 0.062, 0.1, 22); for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(0.07, 10, 7); g.scale(0.42, 1.15, 0.24); g.translate(0, 0.06, 0); g.rotateZ(0.35 + (i % 3) * 0.2); g.rotateY((i / 7) * TAU); g.translate(x0 + 0.08, ya + 0.09, wb - 0.17); add(P, "leaf", g); }
  // bed: frame on legs, headboard
  rbox(P, "wood", [(B.x0 + B.x1) / 2, 0.21, (B.z0 + B.z1) / 2], [B.x1 - B.x0 + 0.01, 0.2, B.z1 - B.z0 + 0.01], 0.02); for (const x of [B.x0 + 0.06, B.x1 - 0.06]) for (const z of [B.z0 + 0.06, B.z1 - 0.06]) cyl(P, "woodD", [x, 0, z], 0.026, 0.032, 0.13, 12);
  rbox(P, "wood", [(B.x0 + B.x1) / 2, 0.62, z0 + 0.035], [B.x1 - B.x0 + 0.05, 1.0, 0.055], 0.025); rbox(P, "woodD", [(B.x0 + B.x1) / 2, 1.12, z0 + 0.04], [B.x1 - B.x0 + 0.07, 0.06, 0.075], 0.022);
  // nightstand, clock, a mug, his comics
  rbox(P, "woodL", [(st.x[0] + st.x[1]) / 2, st.h / 2 + 0.03, (st.z[0] + st.z[1]) / 2], [st.x[1] - st.x[0], st.h - 0.06, st.z[1] - st.z[0]], 0.012); rbox(P, "wood", [(st.x[0] + st.x[1]) / 2, 0.4, st.z[1] + 0.002], [0.32, 0.2, 0.02], 0.006); ball(P, "brass", [(st.x[0] + st.x[1]) / 2, 0.4, st.z[1] + 0.02], 0.015, 12);
  for (const x of [st.x[0] + 0.03, st.x[1] - 0.03]) for (const z of [st.z[0] + 0.03, st.z[1] - 0.03]) cyl(P, "woodD", [x, 0, z], 0.013, 0.016, 0.07, 8);
  lathe(P, "teal", [-0.36, st.h - 0.002, -2.16], [[0.001, 0], [0.065, 0], [0.07, 0.02], [0.05, 0.06], [0.062, 0.11], [0.028, 0.17], [0.018, 0.2], [0.001, 0.2]], 28); lathe(P, "shade", [-0.36, st.h + 0.17, -2.16], [[0.125, 0], [0.078, 0.17]], 30); lathe(P, "shade", [-0.36, st.h + 0.17, -2.16], [[0.001, 0.165], [0.079, 0.166]], 30);
  rbox(P, "coral", [-0.23, st.h + 0.04, -2.03], [0.12, 0.08, 0.05], 0.014, 0.25); cyl(P, "mug", [-0.46, st.h - 0.002, -2.0], 0.034, 0.038, 0.088, 20);
  // the back wall: posters over the bed and the nightstand; right of the door hooks with a jacket, a cap and his school bag
  frameAt(P, "b", -1.55, 1.68, 0.42, 0.575); frameAt(P, "b", -0.98, 1.74, 0.42, 0.575); frameAt(P, "b", -0.1, 1.62, 0.36, 0.49);
  rbox(P, "woodL", [1.56, 1.74, z0 + 0.02], [0.52, 0.08, 0.045], 0.01); for (const x of [1.38, 1.56, 1.74]) cyl(P, "brass", [x, 1.72, z0 + 0.03], 0.01, 0.012, 0.06, 10, [HP, 0, 0]);
  rbox(P, "denim", [1.4, 1.36, z0 + 0.1], [0.32, 0.68, 0.13], 0.06); rbox(P, "denim", [1.22 + 0.02, 1.33, z0 + 0.1], [0.1, 0.54, 0.1], 0.045); rbox(P, "denimL", [1.4, 1.63, z0 + 0.105], [0.17, 0.1, 0.15], 0.045); rbox(P, "bag", [1.73, 1.38, z0 + 0.13], [0.28, 0.4, 0.19], 0.07); rbox(P, "bagD", [1.73, 1.31, z0 + 0.235], [0.2, 0.2, 0.05], 0.022); for (const x of [1.68, 1.78]) box(P, "bagD", [x - 0.011, x + 0.011], [1.54, 1.72], [z0 + 0.03, z0 + 0.05]);
  // the left wall past the window: a low bookcase with a globe and a record player, two posters
  { const X1 = x0 + 0.3, a = 0.55, b = 2.05; for (const z of [a, b]) box(P, "wood", [x0 - 0.01, X1], [0, 0.96], [z - 0.018, z + 0.018]); box(P, "woodD", [x0 - 0.01, x0 + 0.012], [0.02, 0.94], [a, b]); for (const y of [0.05, 0.36, 0.66, 0.96]) box(P, "wood", [x0, X1 - 0.004], [y - 0.024, y], [a - 0.004, b + 0.004]); [0.05, 0.36, 0.66].forEach((y, i) => books(P, true, a + 0.03, b - 0.25 + i * 0.1, y, [x0 + 0.05, X1 - 0.04], 30 + i, 0.24));
    cyl(P, "brass", [x0 + 0.15, 0.958, 0.86], 0.06, 0.05, 0.02, 24); cyl(P, "brass", [x0 + 0.15, 0.97, 0.86], 0.008, 0.008, 0.07, 10); ball(P, "book1", [x0 + 0.15, 1.13, 0.86], 0.105, 28); rbox(P, "coral", [x0 + 0.16, 1.0, 1.55], [0.27, 0.085, 0.36], 0.018); cyl(P, "ink", [x0 + 0.16, 1.041, 1.52], 0.115, 0.115, 0.012, 36); cyl(P, "book2", [x0 + 0.16, 1.052, 1.52], 0.036, 0.036, 0.004, 20); }
  frameAt(P, "l", 0.62, 1.72, 0.42, 0.575); frameAt(P, "l", 1.55, 1.7, 0.42, 0.575);
  // stars stuck to the ceiling (pale paper, 4 mm thick)
  { const r = rng(41); for (let i = 0; i < 34; i++) { const x = -1.75 + r() * 3.5, z = -2.1 + r() * 4.4, R = 0.035 + r() * 0.045, s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = r() * 0.02 + (k / 10) * TAU + i, q = k % 2 ? R * 0.45 : R; k ? s.lineTo(Math.sin(a) * q, Math.cos(a) * q) : s.moveTo(Math.sin(a) * q, Math.cos(a) * q); } const g = new THREE.ShapeGeometry(s); g.rotateX(HP); g.translate(x, h - 0.006, z); add(P, i % 3 ? "starC" : "starY", g); } }
  // the wire of the string of lights
  for (const s of SPANS) add(P, "wire", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...spanAt(s, i / 8)))), 24, 0.0045, 6));
  // rug, a football, one sneaker
  { const g = new THREE.CircleGeometry(0.82, 56); g.rotateX(-HP); g.translate(0.3, 0.006, 0.35); add(P, "rug", g); }
  return P;
};
/** the right wall and what hangs on it: taken away when the camera stands behind it */
export const buildRight = (): Parts => {
  const P: Parts = {}, { x1, z0, z1, h } = RM; box(P, "paper", [x1, x1 + T], [0, h], [z0, z1], 0.8); box(P, "trim", [x1 - 0.02, x1 + 0.01], [-0.01, 0.11], [z0 + 0.02, z1]); box(P, "trim", [x1 - 0.03, x1 + 0.01], [h - 0.07, h + 0.02], [z0 + 0.03, z1]);
  box(P, "woodL", [x1 - 0.23, x1 + 0.01], [1.5, 1.535], [-0.55, 0.65]); for (const z of [-0.42, 0.52]) box(P, "metal", [x1 - 0.17, x1 + 0.01], [1.42, 1.502], [z - 0.01, z + 0.01]); books(P, true, -0.52, 0.12, 1.535, [x1 - 0.2, x1 - 0.03], 61, 0.25); lathe(P, "brass", [x1 - 0.12, 1.533, 0.4], [[0.045, 0], [0.045, 0.03], [0.014, 0.05], [0.014, 0.09], [0.055, 0.14], [0.06, 0.2], [0.05, 0.2]], 26);
  box(P, "frame", [x1 - 0.022, x1 + 0.01], [0.9, 1.38], [-0.42, 0.42]); box(P, "cork", [x1 - 0.026, x1], [0.93, 1.35], [-0.39, 0.39]); [["mug", -0.24, 1.2], ["coral", 0.02, 1.08], ["book2", 0.22, 1.22], ["teal", -0.12, 1.04]].forEach(([k, z, y], i) => box(P, k as string, [x1 - 0.0315 - i * 0.0006, x1 - 0.024], [(y as number) - 0.06, (y as number) + 0.06], [(z as number) - 0.05, (z as number) + 0.05]));
  return P;
};
export const buildFront = (): Parts => {
  const P: Parts = {}, { x0, x1, z1, h } = RM; box(P, "paper", [x0 - T, x1 + T], [0, h], [z1, z1 + T], 0.8); box(P, "trim", [x0, x1], [-0.01, 0.11], [z1 - 0.02, z1 + 0.01]); box(P, "trim", [x0, x1], [h - 0.07, h + 0.02], [z1 - 0.03, z1 + 0.01]);
  // wardrobe (2.0 m), a box and a folded blanket on top
  rbox(P, "wood", [1.4, 1.0, 2.22], [0.92, 1.96, 0.52], 0.02); for (const s of [0, 1]) { rbox(P, "woodL", [1.4 + (s ? 0.222 : -0.222), 1.03, 1.962], [0.43, 1.8, 0.028], 0.008); ball(P, "brass", [1.4 + (s ? 0.045 : -0.045), 1.0, 1.938], 0.02, 14); } rbox(P, "book2", [1.25, 2.1, 2.24], [0.46, 0.24, 0.34], 0.015, 0.1);
  // dresser with a plant, a radio and a lamp; a poster and a guitar over it
  rbox(P, "woodL", [-0.85, 0.42, 2.25], [1.15, 0.78, 0.44], 0.018); for (const y of [0.2, 0.44, 0.68]) for (const x of [-1.13, -0.57]) { rbox(P, "wood", [x, y, 2.024], [0.52, 0.21, 0.024], 0.007); ball(P, "brass", [x, y, 2.006], 0.017, 12); }
  cyl(P, "pot", [-1.2, 0.808, 2.26], 0.075, 0.1, 0.16, 26); for (let i = 0; i < 12; i++) { const g = new THREE.SphereGeometry(0.17, 10, 7); g.scale(0.28, 1.2, 0.12); g.translate(0, 0.16, 0); g.rotateZ(0.2 + (i % 3) * 0.24); g.rotateY((i / 12) * TAU * 2.6); g.translate(-1.2, 0.95, 2.26); add(P, "leaf", g); } rbox(P, "teal", [-0.72, 0.9, 2.26], [0.32, 0.19, 0.12], 0.025); cyl(P, "mug", [-0.79, 0.9, 2.193], 0.058, 0.058, 0.012, 24, [HP, 0, 0]);
  frameAt(P, "f", -0.72, 1.72, 0.5, 0.685);
  { const c: V3 = [0.12, 1.42, z1 - 0.055], D = (g: THREE.BufferGeometry, k: string) => { g.rotateZ(-0.12); g.translate(...c); add(P, k, g); }; const body = (y: number, r: number, k: string, d: number) => { const g = new THREE.CylinderGeometry(r, r, d, 40); g.rotateX(HP); g.translate(0, y, 0); D(g, k); }; body(-0.14, 0.17, "coral", 0.08); body(0.06, 0.125, "coral", 0.079); body(-0.02, 0.048, "ink", 0.088); const n = new THREE.BoxGeometry(0.045, 0.52, 0.028); n.translate(0, 0.42, -0.034); D(n, "woodD"); const hd = new THREE.BoxGeometry(0.075, 0.13, 0.026); hd.translate(0, 0.74, -0.03); D(hd, "wood"); const br = new THREE.BoxGeometry(0.11, 0.022, 0.02); br.translate(0, -0.18, -0.044); D(br, "woodD"); }
  return P;
};
/** desk, desk lamp, pencil cup, chair (standing aside), waste-paper bin */
export const buildDesk = (): Parts => {
  const P: Parts = {}, { x: [a, b], z: [c, d], top } = RM.desk; rbox(P, "woodL", [(a + b) / 2, top - 0.018, (c + d) / 2], [b - a, 0.036, d - c], 0.01); rbox(P, "wood", [(a + b) / 2 + 0.03, 0.36, c + 0.2], [0.5, 0.7, 0.36], 0.012); for (const y of [0.18, 0.4, 0.6]) { rbox(P, "woodL", [a + 0.05, y, c + 0.2], [0.02, 0.18, 0.32], 0.006); ball(P, "brass", [a + 0.034, y, c + 0.2], 0.014, 12); } for (const x of [a + 0.05, b - 0.05]) box(P, "wood", [x - 0.022, x + 0.022], [0, top - 0.03], [d - 0.07, d - 0.026]);
  const lx = 1.7, lz = -0.4; cyl(P, "metal", [lx, top - 0.002, lz], 0.075, 0.07, 0.022, 28); cyl(P, "brass", [lx, top + 0.015, lz], 0.009, 0.009, 0.36, 10); const sh = turned([[0.095, -0.075], [0.075, 0], [0.03, 0.045], [0.001, 0.047]], 30); sh.rotateX(-0.42); sh.translate(lx - 0.02, top + 0.38, lz + 0.05); add(P, "lampShade", sh); ball(P, "bulb", [lx - 0.02, top + 0.355, lz + 0.065], 0.034, 16);
  cyl(P, "teal", [1.77, top - 0.002, -0.04], 0.04, 0.045, 0.1, 22); [["coral", 0.2, 0.1], ["book2", -0.15, 0.2], ["book1", 0.05, -0.22]].forEach(([k, r, q]) => cyl(P, k as string, [1.77, top + 0.02, -0.04], 0.0055, 0.0055, 0.16, 8, [r as number, 0, q as number]));
  // chair, turned away
  { const x = 1.2, z = 1.02; rbox(P, "teal", [x, 0.45, z], [0.4, 0.05, 0.4], 0.02); rbox(P, "teal", [x, 0.76, z + 0.19], [0.38, 0.3, 0.035], 0.016); for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(P, "woodD", [x + i * 0.17 - 0.015, x + i * 0.17 + 0.015], [0, k > 0 ? 0.68 : 0.44], [z + k * 0.17 + (k > 0 ? 0.002 : 0) - 0.015, z + k * 0.17 + 0.015]); }
  lathe(P, "metal", [1.6, 0, 0.86], [[0.001, 0.004], [0.1, 0.004], [0.13, 0.28], [0.122, 0.28], [0.094, 0.015]], 28); ball(P, "mug", [1.58, 0.27, 0.86], [0.07, 0.06, 0.07], 9);
  return P;
};
const M1 = <X extends THREE.Material>(k: string, f: () => X): X => memo(`v16b:${k}`, f);
const mats = (): Record<string, THREE.Material> => memo("v16b:mats", () => ({
  paper: new THREE.MeshStandardMaterial({ map: paperT(), roughness: 0.95 }), ceil: std("#d9d5cb", 0.95), trim: std("#efe8d8", 0.6), sash: std("#f1ebdc", 0.5), hall: std("#d9c39a", 0.95), metal: std("#4a4340", 0.4, 0.5), brass: std("#d2a548", 0.35, 0.6),
  wood: std("#9c6742", 0.6), woodD: std("#66442f", 0.65), woodL: std("#c08f5f", 0.6), curtain: std("#d99f3c", 0.95), pot: std("#c4633f", 0.8), leaf: std("#4f8a52", 0.8, 0, { side: THREE.DoubleSide }), teal: std("#2f7f7b", 0.5), coral: std("#d8604a", 0.6), mug: std("#f3ead6", 0.5), ink: std("#262433", 0.45),
  shade: glow("#ffd394", 1.2), bulb: glow("#fff0cf", 1.6), lampShade: std("#d8604a", 0.4, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#ff9450"), emissiveIntensity: 0.18 }), frame: std("#3b2f2f", 0.6), cork: std("#b98a58", 0.95), denim: std("#456a92", 0.95), denimL: std("#5f86ad", 0.95), bag: std("#3f7f5f", 0.9), bagD: std("#2f624a", 0.9), wire: std("#39443f", 0.7),
  book0: std("#b5503c", 0.8), book1: std("#2f6f86", 0.8), book2: std("#e0b04a", 0.8), book3: std("#efe5cf", 0.8), book4: std("#5d4a78", 0.8), starC: std("#f3f0d8", 0.9, 0, { emissive: new THREE.Color("#d9e6b0"), emissiveIntensity: 0.22 }), starY: std("#f4dd8f", 0.9, 0, { emissive: new THREE.Color("#e6c25a"), emissiveIntensity: 0.22 }), rug: new THREE.MeshStandardMaterial({ map: rugT(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
}));
const NOCAST = ["paper", "ceil", "floor", "trim", "hall", "rug", "wire", "starC", "starY", "shade", "bulb", "frame", "cork", "sash"], NOSH = ["shade", "bulb", "starC", "starY"];

// ================================================================ door, pendant, posters
const leafParts = (): Parts => { const P: Parts = {}, w = RM.door.x[1] - RM.door.x[0] - 0.012, h = RM.door.h - 0.014; box(P, "door", [-w, 0], [0.012, h], [-0.05, -0.008]); for (const [a, b] of [[0.18, 0.9], [1.1, 1.88]] as R2[]) for (const s of [0, 1]) { box(P, "doorP", [-w + 0.12, -0.12], [a, b], s ? [-0.062, -0.045] : [-0.013, 0.0]); box(P, "door", [-w + 0.17, -0.17], [a + 0.05, b - 0.05], s ? [-0.068, -0.045] : [-0.013, 0.006]); } box(P, "brass", [-w + 0.035, -w + 0.08], [0.92, 1.1], [-0.064, 0.002]); ball(P, "brass", [-w + 0.058, 1.01, 0.048], 0.029, 20); cyl(P, "brass", [-w + 0.058, 1.01, -0.005], 0.011, 0.011, 0.05, 12, [HP, 0, 0]); ball(P, "brass", [-w + 0.058, 1.01, -0.11], 0.029, 20); return P; };
export const DOOR_W = RM.door.x[1] - RM.door.x[0] - 0.012;
/** open 0..1 -> angle */
export const doorAngle = (open: number) => 1.6 * open;
const Leaf: React.FC<{ open: number; shake: number }> = ({ open, shake }) => (<group position={[RM.door.x[1] - 0.006, 0, RM.z0 + 0.004 * shake]} rotation={[0, doorAngle(open), 0]}><PartsB id="v16bLeaf" build={leafParts} mats={memo("v16b:leafM", () => ({ door: std("#d08a3a", 0.5), doorP: std("#b9752d", 0.55), brass: std("#e2bd66", 0.3, 0.6) } as Record<string, THREE.Material>))} /></group>);
const pendParts = (): Parts => { const P: Parts = {}, L = RM.h - RM.lampY, R = RM.lampR; cyl(P, "metal", [0, -0.028, 0], 0.05, 0.05, 0.03, 22); cyl(P, "metal", [0, -L + 0.17, 0], 0.0055, 0.0055, L - 0.18, 8); cyl(P, "metal", [0, -L + 0.15, 0], 0.036, 0.026, 0.06, 18); lathe(P, "enamel", [0, -L, 0], [[R, 0], [R * 0.95, 0.045], [R * 0.72, 0.105], [R * 0.36, 0.15], [0.034, 0.165]], 40); ball(P, "bulb", [0, -L + 0.065, 0], 0.045, 18); return P; };
export const Pendant: React.FC<{ swing: number; warm: number }> = ({ swing, warm }) => (<group position={[RM.lamp[0], RM.h, RM.lamp[1]]} rotation={[0.25 * swing * Math.sin(swing * 9), 0, swing]}><PartsB id="v16bPend" build={pendParts} mats={memo("v16b:pendM", () => ({ metal: std("#4a4340", 0.4, 0.5), enamel: std("#e3ab3f", 0.35, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#ffb050"), emissiveIntensity: 0.2 }), bulb: glow("#fff0cf", 1.7) } as Record<string, THREE.Material>))} noCast={["bulb"]} noShadow={["bulb"]} /><pointLight position={[0, -(RM.h - RM.lampY) - 0.05, 0]} color="#ffcb8c" intensity={2.6 * warm} distance={4.6} decay={1.7} /></group>);
/** the smallest swing (rad, toward +x) at which the shade clears an ellipsoid head (centre c, half sizes r), 0 if it does not touch */
export const pendantHit = (c: V3, r: V3): number => {
  const L = RM.h - RM.lampY, R = RM.lampR, pts: V3[] = []; for (const [q, y] of [[R, 0], [R * 0.95, 0.045], [R * 0.72, 0.105], [R * 0.36, 0.15], [0.03, 0.17]]) for (let i = 0; i < 16; i++) pts.push([Math.cos((i / 16) * TAU) * q, -L + y, Math.sin((i / 16) * TAU) * q]);
  for (let a = 0; a < 1.2; a += 0.01) { const s = Math.sin(a), k = Math.cos(a); if (pts.every((p) => { const x = RM.lamp[0] + p[0] * k - p[1] * s - c[0], y = RM.h + p[0] * s + p[1] * k - c[1], z = RM.lamp[1] + p[2] - c[2]; return (x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2 >= 1; })) return a; }
  return 1.2;
};
const Pic: React.FC<{ k: number; p: V3; ry: number; w: number; h: number }> = ({ k, p, ry, w, h }) => <mesh position={p} rotation={[0, ry, 0]} material={M1(`pic${k}`, () => new THREE.MeshStandardMaterial({ map: posterT(k), roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))} geometry={memo(`v16b:picG${w}`, () => new THREE.PlaneGeometry(w, h))} layers={NOINK} receiveShadow />;

// ================================================================ the bed: a quilt that gives way
/** height of the bed surface; s = depth of the dent in m (a little of it everywhere, most of it at HEAP) */
export const bedY = (x: number, z: number, s = 0) => B.top - s * (0.28 + 0.72 * Math.exp(-(((x - HEAP[0]) / 0.42) ** 2) - ((z - HEAP[1]) / 0.55) ** 2)) + 0.004 * Math.sin(x * 11 + 1) * Math.sin(z * 9);
const Cloth: React.FC<{ id: string; x: R2; z: R2; drape: [number, number, number]; lift: number; sag: number; mat: THREE.Material; tile: number }> = ({ id, x, z, drape: [dl, dr, df], lift, sag, mat, tile }) => {
  const NX = 46, NZ = 46, g = useMemo(() => { const q = new THREE.PlaneGeometry(1, 1, NX, NZ); void id; return q; }, [id]), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, e = 0.05;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const a = lerp(x[0] - dl, x[1] + dr, i / NX), b = lerp(z[0], z[1] + df, j / NZ), ox = Math.max(0, x[0] - a, a - x[1]), oz = Math.max(0, b - z[1]), cx = Math.min(x[1], Math.max(x[0], a)), cz = Math.min(z[1], b);
    const near = Math.min(ox > 0 ? 0 : Math.min(dl ? cx - x[0] : 9, dr ? x[1] - cx : 9), oz > 0 ? 0 : df ? z[1] - cz : 9), round = 0.022 * (1 - ss(0, e, near)), dn = Math.max(ox, oz), w = dn > 0 ? 0.008 * Math.sin((ox > oz ? cz : cx) * 26) * ss(0, 0.2, dn) : 0, sx = a < x[0] ? -1 : 1;
    p.setXYZ(j * (NX + 1) + i, cx + (ox > 0 ? sx * (0.016 + w) : 0), bedY(cx, cz, sag) + lift - round - dn, cz + (oz > 0 ? 0.016 + w : 0)); uv.setXY(j * (NX + 1) + i, a / tile, -b / tile);
  }
  p.needsUpdate = true; uv.needsUpdate = true; g.computeVertexNormals();
  return <mesh geometry={g} material={mat} castShadow receiveShadow frustumCulled={false} layers={NOINK} />;
};
/** soft pillow: a superellipsoid, tilted (deg) about x */
const Pillow: React.FC<{ p: V3; s: V3; tilt: number; color: string; k: number }> = ({ p, s, tilt, color, k }) => <mesh position={p} rotation={[(tilt * Math.PI) / 180, 0, 0]} layers={NOINK} castShadow receiveShadow material={M1(`pil${color}`, () => std(color, 0.95, 0, { side: THREE.DoubleSide }))} geometry={memo(`v16b:pillow${k}`, () => { const g = new THREE.SphereGeometry(1, 40, 26), q = g.attributes.position as THREE.BufferAttribute, n = 3; for (let i = 0; i < q.count; i++) { let x = q.getX(i), y = q.getY(i), z = q.getZ(i); const m = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** 2 + Math.abs(z) ** n, 1 / n); x *= m; z *= m; y *= m * (1 - 0.35 * Math.max(Math.abs(x), Math.abs(z)) ** 4); q.setXYZ(i, x * s[0], y * s[1] * (1 + 0.05 * Math.sin(x * 6 + k) * Math.sin(z * 5)), z * s[2]); } g.computeVertexNormals(); return g; })} />;
export const PILLOWS: { p: V3; s: V3; tilt: number; color: string }[] = [{ p: [-1.24, 0.85, -2.135], s: [0.47, 0.115, 0.27], tilt: 72, color: "#e8b75a" }, { p: [-1.24, 0.615, -1.865], s: [0.45, 0.125, 0.27], tilt: 32, color: "#f1e6d0" }];

// ================================================================ money
export const MK = 1.5;                                   // bigger than life, so that it reads on a phone
export const SW = STACK.w * MK, SH = STACK.h * MK * 1.35, SD = STACK.d * MK;
export type St = { x: number; y: number; z: number; yaw: number; tl: number; spin: V3 };
/** bundles dropped one after another on a height map: they lie flat on each other and never cut through each other. y = above the surface */
export const pile = (key: string, n: number, seed: number, sample: (r: () => number) => [number, number], ok: (x: number, z: number) => boolean, land: (i: number, n: number) => number = () => -999, /** how high the money may stand at (x, z) */ cap: (x: number, z: number) => number = () => 0.2): St[] => memo(`v16b:pile:${key}`, () => {
  const c = 0.01, pad = 0.004, X = -2.2, Z = -2.6, NX = 440, NZ = 500, H = new Float32Array(NX * NZ), r = rng(seed), out: St[] = [];
  for (let t = 0; t < n * 2 && out.length < n; t++) {
    let best: { x: number; z: number; yaw: number; top: number; cells: number[] } | null = null;
    for (let q = 0; q < 48; q++) {           // of 48 places take the lowest: a heap without towers and holes
    const [x, z] = sample(r), yaw = Math.round(r() * 3) * (Math.PI / 2) + 0.2 * (r() - 0.5), co = Math.cos(yaw), si = Math.sin(yaw), R = 0.135, cells: number[] = []; let top = 0;
    if (![[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].every(([a, b]) => ok(x + (a * SW * co) / 2 + (b * SD * si) / 2, z - (a * SW * si) / 2 + (b * SD * co) / 2))) continue;
    for (let i = Math.floor((x - R - X) / c); i <= (x + R - X) / c; i++) for (let k = Math.floor((z - R - Z) / c); k <= (z + R - Z) / c; k++) { if (i < 0 || k < 0 || i >= NX || k >= NZ) continue; const dx = X + i * c - x, dz = Z + k * c - z, u = dx * co - dz * si, v = dx * si + dz * co; if (Math.abs(u) < SW / 2 + pad && Math.abs(v) < SD / 2 + pad) { cells.push(k * NX + i); top = Math.max(top, H[k * NX + i]); } }
    if (top + SH <= cap(x, z) && (!best || top < best.top)) best = { x, z, yaw, top, cells };
    }
    if (!best) continue; const { x, z, yaw, top, cells } = best;
    for (const q of cells) H[q] = top + SH + 0.0015; out.push({ x, y: top, z, yaw, tl: 0, spin: [r() * 9 - 4.5, r() * 5 - 2.5, r() * 9 - 4.5] });
  }
  out.sort((a, b) => a.y - b.y).forEach((s, i) => { s.tl = land(i, out.length); }); return out;
});
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1);
/** bundles at frame f: before `tl` they fall from the ceiling, after it they ride on the quilt (`on` = the height below them) */
export const stackAt = (s: St, f: number, on: (x: number, z: number) => number, out = new THREE.Matrix4()) => { const t = Math.max(0, s.tl - f) / 30, y = on(s.x, s.z) + 0.004 + s.y + 4.6 * t + 4.9 * t * t; _e.set(s.spin[0] * t, s.yaw + s.spin[1] * t, s.spin[2] * t); return out.compose(_p.set(s.x, t > 0.4 ? -50 : y, s.z), _q.setFromEuler(_e), _s1); };
export const Stacks: React.FC<{ list: St[]; f?: number; on: (x: number, z: number) => number }> = ({ list, f = 1e6, on }) => {
  const g = memo("v16b:stG", () => { const q = new THREE.BoxGeometry(SW, SH, SD); q.translate(0, SH / 2, 0); return q; }), b = memo("v16b:bdG", () => { const q = new THREE.BoxGeometry(0.05, SH + 0.004, SD + 0.005); q.translate(0, SH / 2, 0); return q; }), M = billMaterials(), fill = (im: THREE.InstancedMesh) => list.forEach((s, i) => im.setMatrixAt(i, stackAt(s, f, on, _m)));
  return <><Inst key={`a${list.length}`} geo={g} mat={M.stack} count={list.length} fill={fill} cast receive /><Inst key={`b${list.length}`} geo={b} mat={M.band} count={list.length} fill={fill} receive /></>;
};
export type BillPath = (f: number) => { p: V3; r: V3 };
export const Bills: React.FC<{ paths: BillPath[]; f: number }> = ({ paths, f }) => {
  const g = memo("v16b:billG", () => { const q = new THREE.PlaneGeometry(BILL.w * MK, BILL.h * MK, 14, 2); q.rotateX(-HP); const a = q.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) a.setY(i, 0.012 * Math.sin(a.getX(i) * 24) + 0.012); q.computeVertexNormals(); return q; }), M = billMaterials();
  const fill = (im: THREE.InstancedMesh) => paths.forEach((h, i) => { const { p, r } = h(f); im.setMatrixAt(i, _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s1)); });
  return <><Inst key={`a${paths.length}`} geo={g} mat={M.hundred} count={paths.length} fill={fill} cast receive /><Inst key={`b${paths.length}`} geo={g} mat={M.hundredBack} count={paths.length} fill={fill} receive /></>;
};
/** notes lying on the floor after the money came */
export const floorBills = (): BillPath[] => memo("v16b:floorB", () => { const r = rng(77), o: BillPath[] = []; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 0.3 + r() * 1.1, x = Math.min(1.15, -0.1 + Math.cos(a) * d * 0.8), z = -0.45 + Math.sin(a) * d; if (x < B.x1 + 0.2 || (z < -1.85 && x < 0)) continue; const v = { p: [x, 0.009 + 0.0016 * i, z] as V3, r: [0, r() * 6, 0] as V3 }; o.push(() => v); } return o; });

/** loose notes all over the quilt */
export const bedBills = (s: number): BillPath[] => memo(`v16b:bedB${s}`, () => { const r = rng(91); return Array.from({ length: 130 }, (_, i) => { const x = lerp(B.x0 + 0.08, B.x1 - 0.06, r()), z = lerp(-1.62, B.z1 - 0.07, r()), v = { p: [x, bedY(x, z, s) + 0.008 + 0.00012 * i, z] as V3, r: [0.09 * (r() - 0.5), r() * 6, 0.09 * (r() - 0.5)] as V3 }; return () => v; }); });

// ================================================================ homework that does itself
const PW = 0.17, PH = 0.24, LINES = 7;
/** line k of a page: the words' x ranges (0..1 of the page) */
const words = (page: number, k: number): R2[] => { const r = rng(page * 31 + k * 7 + 5), o: R2[] = []; let x = 0.17; while (x < 0.8) { const w = 0.07 + r() * 0.12; o.push([x, Math.min(0.92, x + w)]); x += w + 0.035; } return k % 4 === 3 ? o.slice(0, 3) : o; };
const penAt = (page: number, q: number): [number, number] => { const k = Math.min(LINES - 1, Math.floor(q)), fr = Math.min(1, q - k), w = words(page, k); return [lerp(w[0][0], w[w.length - 1][1], fr), 0.105 + k * 0.078]; };
const ruled = (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(86,128,176,.5)"; g.lineWidth = 2.5; for (let k = 0; k < 12; k++) { const y = (0.125 + k * 0.078) * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = "rgba(208,84,72,.65)"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0.12 * w, 0); g.lineTo(0.12 * w, h); g.stroke(); };
const pageT = (page: number, step: number) => canvasTex(`v16bPage${page}:${step}`, 512, 723, (g) => {
  const w = 512, h = 723, q = step / 3; ruled(g, w, h); g.strokeStyle = "#2c3350"; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round";
  for (let k = 0; k < LINES; k++) { const f = Math.min(1, q - k); if (f <= 0) break; const ws = words(page, k), end = lerp(ws[0][0], ws[ws.length - 1][1], f), y = (0.106 + k * 0.078) * h; for (const [a, b] of ws) { if (a > end) break; g.beginPath(); for (let x = a; x <= Math.min(b, end); x += 0.004) { const t = (x - a) * 128 + k * 2 + page, tall = Math.sin((x - a) * 41 + k) > 0.6 ? 22 : 0; const X = x * w + 6.5 * Math.cos(t), Y = y + 10 * Math.sin(t) - tall * Math.max(0, Math.sin(t)); x === a ? g.moveTo(X, Y) : g.lineTo(X, Y); } g.stroke(); } }
});
/** the red mark, drawn stroke by stroke: step 0..12 (A = two strokes and a bar, the plus, the ring) */
const markT = (step: number) => canvasTex(`v16bMark${step}`, 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); const u = step / 12, S: [number, number][][] = [[[96, 372], [140, 246], [186, 128]], [[186, 128], [226, 250], [270, 376]], [[128, 292], [186, 286], [248, 290]], [[352, 160], [354, 226], [350, 290]], [[290, 226], [354, 224], [418, 222]], Array.from({ length: 31 }, (_, i) => { const a = -2.2 + (i / 30) * (TAU + 0.35); return [256 + 226 * Math.cos(a) * (1 + 0.02 * Math.sin(3 * a)), 252 + 200 * Math.sin(a)] as [number, number]; })], L = [0, 0.13, 0.26, 0.36, 0.45, 0.54, 1];
  g.strokeStyle = "#d8261f"; g.lineCap = "round"; g.lineJoin = "round"; S.forEach((s, i) => { const k = Math.min(1, (u - L[i]) / (L[i + 1] - L[i])); if (k <= 0) return; g.lineWidth = i === 5 ? 17 : 38; const m = (s.length - 1) * k; g.beginPath(); g.moveTo(...s[0]); for (let j = 1; j < s.length; j++) { if (j <= m) g.lineTo(...s[j]); else { const r = m - (j - 1); if (r > 0) g.lineTo(lerp(s[j - 1][0], s[j][0], r), lerp(s[j - 1][1], s[j][1], r)); break; } } g.stroke(); });
});
const pageM = (k: string, t: THREE.Texture, side: THREE.Side = THREE.FrontSide) => M1(`pg:${k}`, () => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side }));
const markM = (n: number) => M1(`mk${n}`, () => new THREE.MeshStandardMaterial({ map: markT(n), roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
/** where the exercise book lies (its spine, world) */
export const BOOK: V3 = [1.5, RM.desk.top + 0.004, 0.05];
/** p1 / p2 = lines written on the first / second right-hand page (0..7), flip 0..1, mark 0..1 the A+ */
export const Homework: React.FC<{ p1: number; p2: number; flip: number; mark: number; f: number }> = ({ p1, p2, flip, mark, f }) => {
  const flat = memo("v16b:pageG", () => { const g = new THREE.PlaneGeometry(PW, PH); g.rotateX(-HP); return g; }), bend = useMemo(() => { const g = new THREE.PlaneGeometry(PW, PH, 18, 1); g.rotateX(-HP); return g; }, []), a = bend.attributes.position as THREE.BufferAttribute, th = Math.PI * flip, cu = 1.15 * Math.sin(th);
  { let x = 0, y = 0; const X = [0], Y = [0]; for (let i = 0; i < 18; i++) { const q = Math.min(Math.PI, Math.max(0, th + cu * (0.5 - i / 17))); x += (Math.cos(q) * PW) / 18; y += (Math.sin(q) * PW) / 18; X.push(x); Y.push(y); } for (let j = 0; j < 2; j++) for (let i = 0; i <= 18; i++) a.setXY(j * 19 + i, X[i], Y[i] + 0.009); a.needsUpdate = true; bend.computeVertexNormals(); }
  const step = (q: number) => Math.round(Math.min(LINES, Math.max(0, q)) * 3), one = flip < 0.5, [u, v] = one ? penAt(1, p1) : penAt(2, p2), busy = one ? p1 < LINES && flip === 0 : p2 > 0.02 && p2 < LINES, off = busy ? 0 : 1;
  const tip: V3 = [(u - 0) * PW + 0.002 * Math.sin(f * 2.6), 0.0085 + (one ? 0.002 : 0) + 0.075 * off * (one || mark > 0 ? 1 : 0.7), (v - 0.5) * PH + (busy ? 0.0035 * Math.sin(f * 3.9) : 0)], rest = ss(0, 0.5, mark), tilt = 0.62 + 0.1 * Math.sin(f * 1.7) * (1 - off);
  return (<group position={BOOK} rotation={[0, -HP, 0]}>
    <PartsB id="v16bBook" build={() => { const P: Parts = {}; for (const s of [-1, 1]) { box(P, "cover", s < 0 ? [-PW - 0.006, 0.002] : [-0.002, PW + 0.006], [-0.003, 0.0015], [-PH / 2 - 0.006, PH / 2 + 0.006]); box(P, "block", s < 0 ? [-PW, -0.0006] : [0.0006, PW], [0.001, 0.0045], [-PH / 2, PH / 2]); } return P; }} mats={memo("v16b:bookM", () => ({ cover: std("#2f7f7b", 0.7), block: std("#ece4d0", 0.9) } as Record<string, THREE.Material>))} />
    <mesh geometry={flat} material={pageM("L", pageT(0, 21))} position={[-PW / 2, 0.0075, 0]} layers={NOINK} receiveShadow />
    <mesh geometry={flat} material={pageM(`2:${step(p2)}`, pageT(2, step(p2)))} position={[PW / 2, 0.0075, 0]} layers={NOINK} receiveShadow />
    <mesh geometry={bend} material={pageM(`1:${step(p1)}`, pageT(1, step(p1)))} layers={NOINK} castShadow receiveShadow frustumCulled={false} /><mesh geometry={bend} material={pageM("1b", pageT(3, 21), THREE.BackSide)} layers={NOINK} receiveShadow frustumCulled={false} />
    {mark > 0 ? <mesh position={[PW * 0.56, 0.0095, PH * 0.27]} rotation={[-HP, 0, 0.16]} scale={1 + 0.22 * Math.sin(Math.PI * Math.min(1, mark * 1.4)) * (1 - mark)} material={markM(Math.max(1, Math.round(mark * 12)))} layers={NOINK} renderOrder={3}><planeGeometry args={[0.112, 0.112]} /></mesh> : null}
    <Pencil matrix={mtx([lerp(tip[0], PW + 0.026, rest), lerp(tip[1], 0.004, rest), lerp(tip[2], 0.06, rest)], [0, lerp(-0.7, 0.05, rest), 0]).multiply(mtx([0, 0, 0], [lerp(tilt, HP - 0.03, rest), 0, 0]))} />
  </group>);
};
/** origin = the point, the body runs along +y */
export const Pencil: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (<group matrixAutoUpdate={false} matrix={matrix}><PartsB id="v16bPencil" build={() => { const P: Parts = {}; cyl(P, "lead", [0, 0, 0], 0.0008, 0.0026, 0.007, 12); cyl(P, "bare", [0, 0.0065, 0], 0.0026, 0.0068, 0.016, 6); cyl(P, "body", [0, 0.022, 0], 0.007, 0.007, 0.13, 6); cyl(P, "band", [0, 0.15, 0], 0.0074, 0.0074, 0.013, 18); cyl(P, "rub", [0, 0.162, 0], 0.0068, 0.0064, 0.014, 18); return P; }} mats={memo("v16b:penM", () => ({ lead: std("#2b2b33", 0.5), bare: std("#e2be8e", 0.8), body: std("#f0a92c", 0.45), band: std("#c7ccd2", 0.3, 0.6), rub: std("#e2776c", 0.8) } as Record<string, THREE.Material>))} /></group>);
/** a pile of finished exercise books standing at p; returns its height through pileH */
const PILE = [["#c9584a", 0.03], ["#2f7f7b", 0.026], ["#e0a93f", 0.044], ["#5d4a78", 0.026], ["#3f6f9a", 0.034], ["#d8604a", 0.026], ["#4f8a52", 0.05], ["#efe1c2", 0.026], ["#7a3b5c", 0.034], ["#2f6f86", 0.028], ["#e0a93f", 0.026], ["#c9584a", 0.034]] as [string, number][];
export const pileH = (n: number) => PILE.slice(0, n).reduce((a, [, h]) => a + h, 0);
export const BookPile: React.FC<{ p: V3; n?: number; yaw?: number }> = ({ p, n = PILE.length, yaw = -HP }) => (<group position={p} rotation={[0, yaw, 0]}><PartsB id={`v16bBookPile${n}`} build={() => { const P: Parts = {}, r = rng(23); let y = 0; for (let i = 0; i < n; i++) { const [, h] = PILE[i], a = (r() - 0.5) * 0.24, x = (r() - 0.5) * 0.022, z = (r() - 0.5) * 0.022, w = 0.175 + 0.02 * r(), d = 0.24 + 0.02 * r(); rbox(P, `c${i}`, [x, y + 0.0035, z], [w, 0.006, d], 0.002, a); rbox(P, "pages", [x, y + h / 2, z], [w - 0.01, h - 0.006, d - 0.01], 0.002, a); rbox(P, `c${i}`, [x, y + h - 0.004, z], [w, 0.006, d], 0.002, a); y += h; } return P; }} mats={memo("v16b:pileM", () => ({ pages: std("#efe7d3", 0.9), ...Object.fromEntries(PILE.map(([c], i) => [`c${i}`, std(c, 0.65)])) } as Record<string, THREE.Material>))} /></group>);
/** the test paper: 0.17 x 0.22 m, centre at the origin, front +z, up +y */
export const SHEET = { w: 0.17, h: 0.22 };
export const Sheet: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => { const g = memo("v16b:shG", () => { const q = new THREE.PlaneGeometry(SHEET.w, SHEET.h, 10, 10), a = q.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) a.setZ(i, -0.35 * a.getX(i) ** 2 * (1 + 2 * (a.getY(i) + 0.11))); q.computeVertexNormals(); return q; }); return (<group matrixAutoUpdate={false} matrix={matrix}><mesh geometry={g} material={pageM("shF", pageT(4, 9))} layers={NOINK} castShadow receiveShadow /><mesh geometry={g} material={pageM("shB", pageT(5, 21), THREE.BackSide)} layers={NOINK} receiveShadow /><mesh geometry={g} position={[0.005, -0.028, 0.0022]} scale={[0.92, 0.72, 0.9]} material={markM(12)} layers={NOINK} renderOrder={3} /></group>); };

// ================================================================ the room
export type RoomProps = { f: number; target: V3; size?: number; door?: number; shake?: number; swing?: number; sag?: number; /** direction toward the key light */ sun?: V3; keyI?: number; keyColor?: string; /** 1 = lamps on, 0 = out */ warm?: number; /** 0..1 the day outside turns colder */ cold?: number; /** walls to take away when the camera is behind them */ cut?: "R"[]; children?: React.ReactNode };
export const Room: React.FC<RoomProps> = ({ f, target, size = 3.4, door = 0, shake = 0, swing = 0, sag = 0, sun = [-0.6, 0.62, 0.5], keyI = 1.9, keyColor = "#e2eaf2", warm = 1, cold = 0, cut = [], children }) => {
  const floor = usePBR({ albedo: "last/home/tex/laminate_floor_02/color.jpg", normal: "last/home/tex/laminate_floor_02/normal_gl.jpg", arm: "last/home/tex/laminate_floor_02/arm.jpg", repeat: [1, 1], color: "#c9a27c", metalness: 0, normalScale: 0.5 });
  if (!floor) return null;
  const m = mats(), all = memo("v16b:all", () => ({ ...m, floor })), [wa, wb] = RM.win.z, [ya, yb] = RM.win.y, zm = (wa + wb) / 2, c = (a: string, b: string) => mixHex(a, b, cold);
  return (<>
    <LookRig look="bank" background sunWorld={sun} target={target} shadowSize={size} keyColor={c(keyColor, "#a9c3e6")} keyI={keyI * (1 - 0.22 * cold)} sky={c("#d3dce6", "#9fb4d2")} ground={c("#a5846a", "#5f6478")} fillI={1.05 - 0.2 * cold} bg="#b9c6d0" fog={["#b9c6d0", 14, 60]} envI={0.3} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.25} rotation={40} />
    <PartsB id="v16bBase" build={buildBase} mats={all} noCast={NOCAST} noShadow={NOSH} /><PartsB id="v16bFront" build={buildFront} mats={all} noCast={NOCAST} /><PartsB id="v16bDesk" build={buildDesk} mats={all} noCast={NOCAST} noShadow={NOSH} />{cut.includes("R") ? null : <PartsB id="v16bRight" build={buildRight} mats={all} noCast={NOCAST} />}
    <Pic k={0} p={[-1.55, 1.68, RM.z0 + 0.024]} ry={0} w={0.36} h={0.504} /><Pic k={1} p={[-0.98, 1.74, RM.z0 + 0.024]} ry={0} w={0.36} h={0.504} /><Pic k={2} p={[-0.1, 1.62, RM.z0 + 0.024]} ry={0} w={0.3} h={0.42} /><Pic k={3} p={[RM.x0 + 0.024, 1.72, 0.62]} ry={HP} w={0.36} h={0.504} /><Pic k={2} p={[RM.x0 + 0.024, 1.7, 1.55]} ry={HP} w={0.36} h={0.504} /><Pic k={0} p={[-0.72, 1.72, RM.z1 - 0.024]} ry={Math.PI} w={0.44} h={0.616} />
    <Leaf open={door} shake={shake} /><Pendant swing={swing} warm={warm} />
    <Inst geo={memo("v16b:blbG", () => { const g = new THREE.SphereGeometry(0.0155, 12, 9); g.scale(1, 1.35, 1); return g; })} mat={M1("blbM", () => glow("#ffd48a", 1.9))} count={BULBS.length} fill={(im) => BULBS.forEach((p, i) => im.setMatrixAt(i, _m.makeTranslation(...p)))} />
    {/* the bed */}
    <Cloth id="sheet" x={[B.x0 + 0.01, B.x1 - 0.01]} z={[B.z0, -1.7]} drape={[0.17, 0.17, 0]} lift={-0.012} sag={sag} mat={M1("sheet", () => std("#e9dfc9", 0.95, 0, { side: THREE.DoubleSide }))} tile={0.5} />
    <Cloth id="quilt" x={[B.x0 + 0.005, B.x1]} z={[-1.78, B.z1]} drape={[0.03, 0.27, 0.27]} lift={0.006} sag={sag} mat={M1("quilt", () => new THREE.MeshStandardMaterial({ map: quiltT(), roughness: 0.95, side: THREE.DoubleSide }))} tile={0.42} />
    {PILLOWS.map((q, i) => <Pillow key={i} k={i} {...q} />)}
    {children}
    {/* outside: roofs and trees in the rain; the wet pane */}
    <mesh position={[-19, -1.6, zm]} rotation={[0, HP, 0]} material={M1("view", () => new THREE.MeshBasicMaterial({ map: viewT(), fog: false }))} layers={NOINK}><planeGeometry args={[52, 26]} /></mesh>
    <Rain f={f} amount={0.72} area={memo("v16b:rain", () => ({ center: [-6.3, 1.4, zm] as V3, size: [4, 3.6, 6] as V3 }))} count={1900} wind={[0.05, 0.05]} color="#e2ebf2" seed={23} occlude />
    <mesh position={[RM.x0 - 0.092, (ya + yb) / 2, zm]} rotation={[0, HP, 0]} material={M1("drops", () => new THREE.MeshBasicMaterial({ map: dropsT(), transparent: true, depthWrite: false }))} layers={NOINK} renderOrder={22}><planeGeometry args={[wb - wa - 0.08, yb - ya - 0.09]} /></mesh>
    <Inst geo={memo("v16b:runG", () => new THREE.SphereGeometry(0.0065, 10, 8))} mat={M1("runM", () => new THREE.MeshBasicMaterial({ color: "#e6eff5", transparent: true, opacity: 0.8, depthWrite: false }))} count={26} fill={(im) => { const r = rng(31), H = yb - ya - 0.1; for (let i = 0; i < 26; i++) { const z = wa + 0.07 + r() * (wb - wa - 0.14), v = 0.12 + r() * 0.3, y = yb - 0.05 - ((((r() * H + (v * f) / 30) % H) + H) % H), k = 0.8 + r() * 0.6; im.setMatrixAt(i, _m.compose(_p.set(RM.x0 - 0.086, y, z + 0.006 * Math.sin(y * 21 + i)), _q.identity(), new THREE.Vector3(0.35, 1.9 * k, k))); } }} />
    {/* warm lamps against the grey light of the window */}
    <pointLight position={[-0.36, RM.stand.h + 0.27, -2.12]} color="#ffbe78" intensity={2.7 * warm} distance={4} decay={1.7} /><pointLight position={[1.66, RM.desk.top + 0.3, -0.3]} color="#ffc684" intensity={1.7 * warm} distance={3.2} decay={1.8} /><pointLight position={[-0.6, 2.2, -2.0]} color="#ffce90" intensity={1.5 * warm} distance={3.6} decay={1.7} /><pointLight position={[RM.x0 + 0.25, 1.75, zm]} color={c("#d6e4f2", "#9dbbe6")} intensity={1.6} distance={5} decay={1.7} /><pointLight position={[0.6, 1.9, RM.z0 - 1.0]} color="#ffdca8" intensity={2.4 * ss(0, 0.3, door)} distance={3.4} decay={1.8} />
  </>);
};
