// What If 20 "Copy Yourself" (agent T): the hero's kitchen. Metres, y up, floor y = 0; back wall z = -3 (sink, window), front wall z = +3 (the door to the street, the switch), fridge at the right wall.
//   KT = every coordinate; KT.seat[n] = { p, yaw } of the copy n (person origin on the floor, the chair turns with him), KT.fridgeDoor = the plane for <FridgeDoorArt/> (x right, y up, +z out of the door)
//   <Kitchen f target size mode="day" | "dark" | "lit" .../> = room + light. day: the morning sun through the window over the sink; dark: the moon and a street lamp, one hard strip of moonlight on the fridge door; lit: the lamp over the table
//   door 0..1 = the street door is open, sw = the switch is on (default: mode "lit"), seats = which chairs stand there, skip = parts left out when the camera stands in them: back counter front left right ceil table chairs fruit lamp hutch street garden
// Pure functions of the frame, everything built once per page (memo).
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI, usePBR } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { mixHex } from "../../cast/toon";
import { memo } from "../util";
import { rng, V3 } from "../usb/kitB";
import { add, box, canvasTex, cyl, glow, Parts, PartsB, plane, rbox, std } from "../death/kitB";
import { wallWithHoles } from "../ten/motelKit";
import { mtx } from "../vault/props";
import { Blob } from "../vault/extras";
import { glowTex } from "../unrob/bank";

const TAU = Math.PI * 2, S = Math.sin, C = Math.cos;
export type KitchenMode = "day" | "dark" | "lit";
type Seat = { p: V3; yaw: number };
export const KT = {
  x0: -2.6, x1: 2.6, z0: -3, z1: 3, h: 2.7,
  table: { c: [0, 0, -0.75] as V3, w: 0.95, l: 2.1, y: 0.75 },
  /** 4 at the head (far end), 1 and 3 on the left (x < 0), 2, 5 and 6 on the right; all half turned to the near end */
  seat: { 1: { p: [-0.74, 0, -0.3], yaw: 46 }, 3: { p: [-0.74, 0, -1.2], yaw: 46 }, 4: { p: [0, 0, -2.07], yaw: 0 }, 2: { p: [0.7, 0, -0.02], yaw: -46 }, 5: { p: [0.82, 0, -0.84], yaw: -46 }, 6: { p: [0.68, 0, -1.46], yaw: -46 } } as Record<1 | 2 | 3 | 4 | 5 | 6, Seat>,
  /** the empty chair at the near end */
  empty: { p: [0, 0, 0.72], yaw: 180 } as Seat,
  hero: { p: [0, 0, 1.35], yaw: 180 } as Seat, heroFridge: { p: [1.25, 0, 1.6], yaw: 90 } as Seat, heroSink: { p: [0, 0, -2.13], yaw: 180 } as Seat,
  fridge: { x: 1.99, z: [1.53, 2.27] as [number, number], h: 1.86 },
  fridgeDoor: new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(1.984, 1.45, 1.9),
  door: { x: [-1.3, -0.4] as [number, number], h: 2.06 },
  switch: [-0.2, 1.2, 2.986] as V3,
  lamp: [0, 1.93, -0.75] as V3,
  win: { x: [-0.74, 0.74] as [number, number], y: [1.14, 2.2] as [number, number] },
  sink: { x: [-0.36, 0.36] as [number, number], z: [-2.86, -2.46] as [number, number], y: 0.91, bottom: 0.72 },
  counter: { y: 0.91, front: -2.38 }, stove: { x: [1.16, 1.76] as [number, number] },
};
const W = 0.12, { x0, x1, z0, z1, h } = KT;
const ball = (P: Parts, k: string, c: V3, r: number, sc: V3 = [1, 1, 1], seg = 20) => { const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)); g.scale(...sc); g.translate(...c); add(P, k, g); };
const lathe = (P: Parts, k: string, c: V3, pts: [number, number][], seg = 32) => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg); g.translate(...c); add(P, k, g); };
const tube = (P: Parts, k: string, pts: V3[], r: number, seg = 40) => add(P, k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10));

// ================================================================ painted things
const woodT = (k: string, a: string, b: string, seed: number) => canvasTex(`k20wood${k}`, 1024, 1024, (g) => { const r = rng(seed); g.fillStyle = a; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 190; i++) { const y = r() * 1024; g.strokeStyle = mixHex(a, b, 0.2 + r() * 0.6); g.globalAlpha = 0.22 + r() * 0.3; g.lineWidth = 2 + r() * 9; g.beginPath(); g.moveTo(-10, y); g.bezierCurveTo(300, y + (r() - 0.5) * 60, 700, y + (r() - 0.5) * 60, 1034, y + (r() - 0.5) * 24); g.stroke(); } g.globalAlpha = 1; });
/** four hand-painted tiles (one repeat = 0.3 m) */
const tileT = () => canvasTex("k20tile", 512, 512, (g) => {
  g.fillStyle = "#b9ab8c"; g.fillRect(0, 0, 512, 512); const cs = ["#eadfc4", "#e4d8ba", "#ede3cb", "#e7dcc0"];
  for (let i = 0; i < 4; i++) { const x = (i % 2) * 256, y = Math.floor(i / 2) * 256; g.fillStyle = cs[i]; g.beginPath(); g.roundRect(x + 6, y + 6, 244, 244, 12); g.fill(); g.save(); g.translate(x + 128, y + 128); if (i === 0 || i === 3) { g.fillStyle = "#3d7480"; for (let a = 0; a < 4; a++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -46, 17, 36, 0, 0, 7); g.fill(); } g.fillStyle = "#cf9a37"; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.strokeStyle = "#3d7480"; g.lineWidth = 8; for (let a = 0; a < 4; a++) { g.rotate(Math.PI / 2); g.beginPath(); g.arc(-122, -122, 44, 0, Math.PI / 2); g.stroke(); } } g.restore(); }
});
const ginghamT = () => canvasTex("k20ging", 256, 256, (g) => { g.fillStyle = "#f0e2bd"; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(200,138,34,.55)"; for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 32, 256); g.fillRect(0, i * 64, 256, 32); } });
const towelT = () => canvasTex("k20towel", 256, 512, (g) => { g.fillStyle = "#efe6d2"; g.fillRect(0, 0, 256, 512); g.fillStyle = "#c4503c"; for (const y of [60, 88, 404, 432]) g.fillRect(0, y, 256, 14); });
/** the garden behind the sink window: a morning, or the night with the moon */
const gardenT = (night: boolean) => canvasTex(`k20garden${night ? 1 : 0}`, 1024, 768, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 768); if (night) { q.addColorStop(0, "#0c1740"); q.addColorStop(0.7, "#2a4684"); } else { q.addColorStop(0, "#8fc4e6"); q.addColorStop(0.7, "#fbeec6"); } q.addColorStop(1, night ? "#1a2c56" : "#cfe0a0"); g.fillStyle = q; g.fillRect(0, 0, 1024, 768); const r = rng(5);
  if (night) { g.fillStyle = "#dfe8ff"; for (let i = 0; i < 46; i++) { const s = 1.5 + r() * 2.5; g.globalAlpha = 0.4 + r() * 0.6; g.beginPath(); g.arc(r() * 1024, r() * 380, s, 0, 7); g.fill(); } g.globalAlpha = 1; }
  const blob = (x: number, y: number, R: number, c: string, n = 26) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = r() * 7, d = Math.sqrt(r()) * R; g.beginPath(); g.arc(x + C(a) * d, y + S(a) * d * 0.8, R * (0.24 + r() * 0.2), 0, 7); g.fill(); } };
  const col = night ? ["#14264a", "#0f1d3c", "#0a1630", "#16294e"] : ["#8fb06a", "#6d9a50", "#4d7f41", "#a9c47a"];
  for (let i = 0; i < 9; i++) blob(i * 130, 520 + r() * 40, 90, col[0]);
  g.fillStyle = night ? "#1b2440" : "#8a5a38"; g.fillRect(176, 380, 40, 300); blob(196, 300, 150, col[1], 50); blob(150, 260, 90, col[3], 20);
  g.fillStyle = night ? "#26365e" : "#f3ead4"; for (let i = 0; i < 16; i++) { const x = i * 66 + 8; g.beginPath(); g.moveTo(x, 768); g.lineTo(x, 560); g.lineTo(x + 22, 532); g.lineTo(x + 44, 560); g.lineTo(x + 44, 768); g.fill(); } g.fillRect(0, 610, 1024, 22);
  for (let i = 0; i < 6; i++) blob(620 + i * 80, 690, 60, col[2], 16); if (!night) for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? "#e8b93c" : "#f6f0ff"; g.beginPath(); g.arc(600 + r() * 420, 640 + r() * 90, 9, 0, 7); g.fill(); }
});
/** the other side of the street at night */
const streetT = () => canvasTex("k20street", 1400, 800, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 800); q.addColorStop(0, "#0b1538"); q.addColorStop(0.6, "#35508f"); q.addColorStop(1, "#1d2c54"); g.fillStyle = q; g.fillRect(0, 0, 1400, 800); const r = rng(9); g.fillStyle = "#e6edff"; for (let i = 0; i < 50; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.beginPath(); g.arc(r() * 1400, r() * 300, 1.5 + r() * 2, 0, 7); g.fill(); } g.globalAlpha = 1;
  const house = (x: number, w: number, y: number, c: string, rc: string, lit: number[]) => { g.fillStyle = c; g.fillRect(x, y, w, 640 - y); g.fillStyle = rc; g.beginPath(); g.moveTo(x - 24, y); g.lineTo(x + w / 2, y - 130); g.lineTo(x + w + 24, y); g.fill(); g.fillRect(x + w * 0.72, y - 130, 30, 80); for (let i = 0; i < 4; i++) { const X = x + w * (i % 2 ? 0.62 : 0.14), Y = y + 30 + Math.floor(i / 2) * 130; g.fillStyle = lit.includes(i) ? "#ffcf78" : "#14224a"; g.fillRect(X, Y, w * 0.24, 78); g.strokeStyle = "#dfe2ea"; g.lineWidth = 7; g.strokeRect(X, Y, w * 0.24, 78); g.beginPath(); g.moveTo(X + w * 0.12, Y); g.lineTo(X + w * 0.12, Y + 78); g.stroke(); } };
  house(40, 330, 360, "#40507e", "#202c54", [1]); house(480, 380, 330, "#53517c", "#2a2850", [0, 3]); house(960, 360, 370, "#3b5580", "#1d2f52", [2]);
  g.fillStyle = "#0e1b38"; for (let i = 0; i < 46; i++) { g.beginPath(); g.arc(i * 32, 640 + r() * 14, 34 + r() * 16, 0, 7); g.fill(); } g.fillStyle = "#2b3558"; g.fillRect(0, 670, 1400, 130); g.fillStyle = "#58648c"; g.fillRect(0, 664, 1400, 12);
});
const poster = (k: string, w: number, h2: number, d: (g: CanvasRenderingContext2D) => void) => canvasTex(`k20p${k}`, w, h2, d);
const lemonT = () => poster("lemon", 480, 640, (g) => { g.fillStyle = "#2f6a72"; g.fillRect(0, 0, 480, 640); for (const [x, y, a] of [[170, 220, -0.4], [310, 300, 0.5], [210, 420, 0.1]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#edc043"; g.beginPath(); g.ellipse(0, 0, 88, 64, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(88, 0, 20, 14, 0, 0, 7); g.fill(); g.fillStyle = "#7fa84e"; g.beginPath(); g.ellipse(-104, -30, 52, 20, 0.6, 0, 7); g.fill(); g.restore(); } g.strokeStyle = "#f3e6c4"; g.lineWidth = 14; g.strokeRect(24, 24, 432, 592); });
const boatT = () => poster("boat", 640, 480, (g) => { g.fillStyle = "#f2d79c"; g.fillRect(0, 0, 640, 480); g.fillStyle = "#e79a4c"; g.beginPath(); g.arc(470, 150, 58, 0, 7); g.fill(); g.fillStyle = "#3f7f8c"; g.fillRect(0, 300, 640, 180); g.fillStyle = "#fdf6e4"; g.beginPath(); g.moveTo(270, 70); g.lineTo(270, 290); g.lineTo(130, 290); g.fill(); g.beginPath(); g.moveTo(290, 110); g.lineTo(290, 290); g.lineTo(400, 290); g.fill(); g.fillStyle = "#8a4632"; g.beginPath(); g.moveTo(120, 304); g.lineTo(420, 304); g.lineTo(370, 366); g.lineTo(170, 366); g.fill(); });
const calT = () => poster("cal", 400, 560, (g) => { g.fillStyle = "#f7f0de"; g.fillRect(0, 0, 400, 560); g.fillStyle = "#7fb1c4"; g.fillRect(0, 0, 400, 220); g.fillStyle = "#f0c14a"; g.beginPath(); g.arc(300, 70, 34, 0, 7); g.fill(); g.fillStyle = "#6f9a5a"; g.beginPath(); g.moveTo(0, 220); g.lineTo(130, 90); g.lineTo(240, 220); g.fill(); g.fillStyle = "#4f7d4c"; g.beginPath(); g.moveTo(140, 220); g.lineTo(280, 120); g.lineTo(400, 220); g.fill(); g.fillStyle = "#4a4038"; for (let i = 0; i < 30; i++) { const x = 40 + (i % 7) * 48, y = 260 + Math.floor(i / 7) * 56; g.globalAlpha = i === 16 ? 1 : 0.55; g.fillRect(x, y, 22, 16); } g.globalAlpha = 1; g.strokeStyle = "#c4402e"; g.lineWidth = 8; g.beginPath(); g.arc(40 + 2 * 48 + 11, 260 + 2 * 56 + 8, 27, 0, 7); g.stroke(); });
const clockT = (hh: number, mm: number) => canvasTex(`k20clock${hh}:${mm}`, 512, 512, (g) => { g.fillStyle = "#f8f0da"; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.strokeStyle = "#2a211c"; g.lineCap = "round"; for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 12 : 22; g.beginPath(); g.moveTo(0, -210); g.lineTo(0, i % 3 ? -186 : -170); g.stroke(); g.rotate(TAU / 12); } const hand = (a: number, l: number, w: number) => { g.save(); g.rotate(a); g.lineWidth = w; g.beginPath(); g.moveTo(0, 24); g.lineTo(0, -l); g.stroke(); g.restore(); }; hand(((hh % 12) + mm / 60) * (TAU / 12), 108, 26); hand((mm / 60) * TAU, 168, 18); g.fillStyle = "#c4402e"; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); });

// ================================================================ materials
const mats = () => memo("k20:mats", () => {
  const top = woodT("top", "#a9713f", "#6e4122", 3), honey = woodT("honey", "#8f5a34", "#5c351d", 7), rep = (t: THREE.Texture, r: [number, number]) => { const c = t.clone(); c.repeat.set(...r); c.needsUpdate = true; return c; };
  const tile = tileT();
  return {
    cab: std("#2f5964", 0.62), cabD: std("#24464f", 0.7), kick: std("#1c2a30", 0.9), top: std("#d6c2b4", 0.6, 0, { map: top }), hutch: std("#ffffff", 0.62, 0, { map: honey }), dark: std("#3c2417", 0.6), chair: std("#7a4526", 0.55), chair2: std("#d2b98a", 0.6), cushion: std("#3b7278", 0.95),
    brass: std("#c89a48", 0.32, 0.7), steel: std("#a9b3b8", 0.28, 0.75), sinkW: std("#dcd8cc", 0.25), enamel: std("#d9d4c4", 0.35), black: std("#1d1e22", 0.5), glassD: std("#10151c", 0.12, 0.4), white: std("#e3dcca", 0.5), wains: std("#b7a888", 0.75), trim: std("#cfc2a4", 0.7), ceil: std("#a79f8c", 0.95), doorC: std("#3f6c5e", 0.6), hood: std("#2f5964", 0.6),
    tile: std("#ffffff", 0.35, 0, { map: rep(tile, [1, 1]) }), shade: std("#2c6350", 0.4, 0.1, { side: THREE.DoubleSide }), cord: std("#241c18", 0.9), kettle: std("#c4503c", 0.3, 0.15), red: std("#c4402e", 0.45), yellow: std("#e2a92f", 0.5), orange: std("#dd7e2c", 0.6), green: std("#6c9442", 0.6), leaf: std("#4d7c43", 0.8, 0, { side: THREE.DoubleSide }), clay: std("#a85a3a", 0.9), soil: std("#3a2a20", 1), basket: std("#a8783f", 0.9), jarA: std("#d9b36a", 0.5), jarB: std("#8a4a34", 0.5), jarC: std("#e9dfc8", 0.5), blue: std("#3f7890", 0.45), coatA: std("#31506e", 0.95), coatB: std("#8a6a34", 0.95), scarf: std("#b8452f", 1), rubber: std("#26313a", 0.8), mat: std("#6e5138", 1), step: std("#5f6478", 0.95), hedge: std("#1d3a34", 1), post: std("#20242e", 0.5, 0.5),
    fridge: std("#d8d4c4", 0.38), fridgeS: std("#bfbaa8", 0.5), gasket: std("#4b4a48", 0.9),
  } as Record<string, THREE.Material>;
});

// ================================================================ the room, in groups that can be left out
const wallsB = (): Parts => { const P: Parts = {}; box(P, "floor", [x0, x1], [-0.1, 0], [z0, z1], 1.6); return P; };
/** beadboard with a rail: the lower metre of a wall; axis z = the wall stands at z = at, looking toward `s` */
const wains = (P: Parts, axis: "x" | "z", at: number, s: 1 | -1, a: number, b: number, H = 0.98) => {
  const put = (k: string, u: [number, number], y: [number, number], d: [number, number]) => { const q: [number, number] = s > 0 ? [at + d[0], at + d[1]] : [at - d[1], at - d[0]]; if (axis === "z") box(P, k, u, y, q, 0.5); else box(P, k, q, y, u, 0.5); };
  put("wains", [a, b], [0, H], [-0.02, 0.012]); put("trim", [a, b], [H - 0.012, H + 0.038], [-0.02, 0.034]); put("trim", [a, b], [-0.02, 0.11], [-0.02, 0.026]);
  const n = Math.round((b - a) / 0.16); for (let i = 1; i < n; i++) { const u = a + ((b - a) * i) / n; put("cabG", [u - 0.0045, u + 0.0045], [0.11, H - 0.012], [0, 0.0165]); }
};
const front = (P: Parts, k: string, x: [number, number], y: [number, number], z: number, knob: "l" | "r" | "bar") => {
  rbox(P, k, [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z], [x[1] - x[0] - 0.012, y[1] - y[0] - 0.012, 0.024], 0.006); const m = 0.055, w = x[1] - x[0], q = y[1] - y[0];
  if (q > 0.3) rbox(P, "cabD", [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z + 0.0045], [w - 2 * m, q - 2 * m, 0.024], 0.005);
  if (knob === "bar") rbox(P, "brass", [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z + 0.03], [Math.min(0.16, w * 0.5), 0.016, 0.016], 0.007); else ball(P, "brass", [knob === "l" ? x[0] + 0.045 : x[1] - 0.045, q > 0.3 ? (y[0] > 1.2 ? y[0] + 0.07 : y[1] - 0.07) : (y[0] + y[1]) / 2, z + 0.034], 0.0165, [1, 1, 1], 14);
};
const back = (): Parts => {
  const P: Parts = {}, { win, stove } = KT, [wa, wb] = win.x, [ya, yb] = win.y;
  wallWithHoles(P, "wall", "z", [z0 - W, z0], [x0 - W, x1 + W], h, [{ a: win.x, y: win.y }], 1.4);
  // tiles behind the worktop (one repeat 0.3 m)
  box(P, "tile", [x0, wa - 0.07], [0.9, 1.5], [z0 - 0.01, z0 + 0.012], 0.3); box(P, "tile", [wb + 0.07, x1], [0.9, 1.5], [z0 - 0.01, z0 + 0.012], 0.3); box(P, "tile", [wa - 0.07, wb + 0.07], [0.9, ya - 0.05], [z0 - 0.01, z0 + 0.012], 0.3);
  // the window: a frame, one mullion, one bar, a sill with pots
  for (const x of [wa, wb]) box(P, "trim", [x - 0.06, x + 0.06], [ya - 0.05, yb + 0.07], [z0 - 0.05, z0 + 0.03]); box(P, "trim", [wa - 0.06, wb + 0.06], [yb - 0.05, yb + 0.07], [z0 - 0.05, z0 + 0.034]); box(P, "trim", [wa - 0.09, wb + 0.09], [ya - 0.05, ya + 0.004], [z0 - 0.05, z0 + 0.13]);
  box(P, "trim", [-0.022, 0.022], [ya - 0.02, yb], [z0 - 0.075, z0 - 0.035]); box(P, "trim", [wa, wb], [ya + 0.52, ya + 0.556], [z0 - 0.078, z0 - 0.038]);
  // a pot of basil and a cactus on the sill
  for (const [x, k] of [[-0.52, 0], [0.54, 1]] as [number, number][]) { lathe(P, k ? "blue" : "clay", [x, ya, z0 + 0.045], [[0, 0], [0.042, 0], [0.056, 0.085], [0.06, 0.085], [0.06, 0.1], [0.05, 0.1], [0, 0.092]], 24); const r = rng(3 + k); if (k) { ball(P, "green", [x, ya + 0.16, z0 + 0.045], 0.042, [1, 1.5, 1], 18); ball(P, "green", [x + 0.045, ya + 0.17, z0 + 0.045], 0.018, [1, 1.5, 1], 12); ball(P, "red", [x, ya + 0.225, z0 + 0.045], 0.013); } else for (let i = 0; i < 34; i++) { const a = r() * 7, d = r() * 0.075; ball(P, "leaf", [x + C(a) * d, ya + 0.125 + r() * 0.13, z0 + 0.05 + S(a) * d * 0.7], 0.026, [1, 0.35, 0.8], 8); } }
  // the hood
  { const gx = (stove.x[0] + stove.x[1]) / 2, g = new THREE.CylinderGeometry(0.17, 0.42, 0.3, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 0.62); g.translate(gx, 1.86, z0 + 0.2); add(P, "hood", g); box(P, "hood", [gx - 0.13, gx + 0.13], [1.98, h + 0.02], [z0 - 0.01, z0 + 0.3]); box(P, "trim", [gx - 0.31, gx + 0.31], [1.675, 1.715], [z0, z0 + 0.42]); }
  // the wall cupboards on the left, a small one in the right corner, a shelf with jars and mugs under the left one
  box(P, "cab", [x0, -1.0], [1.56, 2.36], [z0, z0 + 0.32]); box(P, "trim", [x0, -0.98], [2.34, 2.39], [z0, z0 + 0.35]); ([[-2.56, -2.06], [-2.04, -1.54], [-1.52, -1.02]] as [number, number][]).forEach((d, i) => front(P, "cab", d, [1.57, 2.33], z0 + 0.33, i % 2 ? "l" : "r"));
  box(P, "cab", [1.94, x1], [1.56, 2.36], [z0, z0 + 0.32]); box(P, "trim", [1.92, x1], [2.34, 2.39], [z0, z0 + 0.35]); front(P, "cab", [1.96, 2.56], [1.57, 2.33], z0 + 0.33, "l");
  return P;
};
/** everything that stands along the back wall: cabinets, worktop, sink, cooker, small things */
const counterB = (): Parts => {
  const P: Parts = {}, { sink, stove } = KT, cf = KT.counter.front;
  // base cabinets
  box(P, "kick", [x0, x1], [0, 0.1], [z0, cf - 0.07]); box(P, "cab", [x0, stove.x[0]], [0.09, 0.87], [z0, cf - 0.03]); box(P, "cab", [stove.x[1], x1], [0.09, 0.87], [z0, cf - 0.03]);
  const doors: [number, number][] = [[-2.56, -2.0], [-1.98, -1.42], [-1.4, -0.92], [-0.9, -0.46], [-0.44, 0], [0, 0.44], [0.46, 1.14], [1.78, 2.56]];
  doors.forEach((d, i) => { if (i === 6 || i === 2) { front(P, "cab", d, [0.62, 0.86], cf - 0.018, "bar"); front(P, "cab", d, [0.36, 0.61], cf - 0.018, "bar"); front(P, "cab", d, [0.1, 0.35], cf - 0.018, "bar"); } else front(P, "cab", d, [0.1, 0.86], cf - 0.018, i % 2 ? "l" : "r"); });
  // the worktop round the sink
  const top = (x: [number, number], z: [number, number]) => box(P, "top", x, [0.868, KT.counter.y], z, 1.1); top([x0, sink.x[0]], [z0, cf]); top([sink.x[1], stove.x[0]], [z0, cf]); top([stove.x[1], x1], [z0, cf]); top([sink.x[0] - 0.001, sink.x[1] + 0.001], [z0, sink.z[0]]); top([sink.x[0] - 0.001, sink.x[1] + 0.001], [sink.z[1], cf]);
  // the basin
  const [sa, sb] = sink.x, [ta, tb] = sink.z; box(P, "sinkW", [sa, sb], [sink.bottom - 0.02, sink.bottom], [ta, tb]); for (const x of [sa, sb]) box(P, "sinkW", [x - 0.014, x + 0.014], [sink.bottom - 0.02, 0.922], [ta - 0.014, tb + 0.014]); for (const z of [ta, tb]) box(P, "sinkW", [sa - 0.013, sb + 0.013], [sink.bottom - 0.02, 0.921], [z - 0.014, z + 0.014]);
  // the tap
  cyl(P, "steel", [0, 0.905, -2.925], 0.03, 0.026, 0.03, 24); tube(P, "steel", [[0, 0.92, -2.925], [0, 1.1, -2.925], [0, 1.185, -2.89], [0, 1.2, -2.82], [0, 1.165, -2.765], [0, 1.12, -2.757]], 0.0135); for (const s of [-1, 1]) { cyl(P, "steel", [s * 0.095, 0.905, -2.925], 0.02, 0.018, 0.04, 18); rbox(P, "steel", [s * 0.095, 0.952, -2.925], [0.07, 0.013, 0.015], 0.006); }
  // the cooker, the kettle, the hood
  const [ga, gb] = stove.x, gx = (ga + gb) / 2; rbox(P, "enamel", [gx, 0.455, (z0 + cf) / 2], [gb - ga - 0.008, 0.91, cf - z0 - 0.004], 0.012); rbox(P, "black", [gx, 0.916, (z0 + cf) / 2 - 0.01], [gb - ga - 0.05, 0.02, 0.5], 0.008); rbox(P, "glassD", [gx, 0.42, cf + 0.004], [0.44, 0.3, 0.02], 0.02); rbox(P, "steel", [gx, 0.63, cf + 0.03], [0.46, 0.022, 0.022], 0.01);
  for (let i = 0; i < 5; i++) { cyl(P, "black", [ga + 0.08 + i * 0.11, 0.785, cf - 0.002], 0.023, 0.02, 0.028, 18, [Math.PI / 2, 0, 0]); } for (const [x, z] of [[-0.14, -2.54], [0.14, -2.54], [-0.14, -2.82], [0.14, -2.82]]) { const t = new THREE.TorusGeometry(0.075, 0.009, 8, 30); t.rotateX(Math.PI / 2); t.translate(gx + x, 0.93, z); add(P, "steel", t); }
  lathe(P, "kettle", [gx - 0.14, 0.94, -2.6], [[0, 0], [0.095, 0], [0.108, 0.02], [0.104, 0.07], [0.078, 0.125], [0.045, 0.148], [0, 0.152]]); ball(P, "black", [gx - 0.14, 1.104, -2.6], 0.017); tube(P, "kettle", [[gx - 0.06, 1.0, -2.57], [gx - 0.01, 1.03, -2.55], [gx + 0.02, 1.075, -2.54]], 0.014, 16); tube(P, "black", [[gx - 0.22, 1.05, -2.62], [gx - 0.215, 1.15, -2.615], [gx - 0.14, 1.19, -2.6], [gx - 0.065, 1.15, -2.585], [gx - 0.06, 1.05, -2.58]], 0.0095, 30);
  // on the worktop: jars, a bread box, a board, a block of spoons, a drying rack
  ([["jarA", -2.42, 0.06, 0.2], ["jarB", -2.27, 0.052, 0.17], ["jarC", -2.14, 0.046, 0.14]] as [string, number, number, number][]).forEach(([k, x, r, q]) => { cyl(P, k, [x, 0.909, -2.82], r, r, q, 26); cyl(P, "top", [x, 0.909 + q, -2.82], r * 0.94, r * 0.94, 0.022, 26); });
  rbox(P, "yellow", [-1.62, 1.01, -2.76], [0.4, 0.2, 0.25], 0.06); rbox(P, "top", [-1.62, 1.0, -2.63], [0.12, 0.018, 0.02], 0.008);
  { const g = new THREE.BoxGeometry(0.22, 0.34, 0.02); g.rotateX(-0.17); g.translate(-1.14, 1.08, -2.93); add(P, "hutch", g); } cyl(P, "blue", [1.03, 0.909, -2.82], 0.052, 0.06, 0.15, 24); for (let i = 0; i < 5; i++) { const a = i * 1.3, q = new THREE.CylinderGeometry(0.0065, 0.0065, 0.24, 8); q.translate(0, 0.17, 0); q.rotateZ(0.16 * C(a)); q.rotateX(0.16 * S(a)); q.translate(1.03, 0.93, -2.82); add(P, i % 2 ? "top" : "steel", q); ball(P, i % 2 ? "top" : "steel", [1.03 - 0.047 * C(a), 1.215, -2.82 + 0.047 * S(a)], 0.024, [1, 1.35, 0.45], 14); }
  // soap and a sponge at the sink
  lathe(P, "green", [-0.5, 0.909, -2.86], [[0, 0], [0.03, 0], [0.032, 0.09], [0.018, 0.115], [0.012, 0.14], [0, 0.14]], 20); rbox(P, "yellow", [-0.47, 0.928, -2.7], [0.1, 0.034, 0.065], 0.01);
  return P;
};
const frontWall = (): Parts => {
  const P: Parts = {}, [a, b] = KT.door.x, H = KT.door.h;
  wallWithHoles(P, "wall", "z", [z1, z1 + W], [x0 - W, x1 + W], h, [{ a: KT.door.x, y: [0, H] }], 1.4); wains(P, "z", z1, -1, x0, a - 0.05); wains(P, "z", z1, -1, b + 0.05, x1);
  for (const x of [a, b]) box(P, "trim", x === a ? [x - 0.075, x + 0.02] : [x - 0.02, x + 0.075], [0, H + 0.08], [z1 - 0.036, z1 + W + 0.01]); box(P, "trim", [a - 0.09, b + 0.09], [H - 0.004, H + 0.1], [z1 - 0.042, z1 + W + 0.012]);
  // hooks with a jacket, a raincoat and a scarf; a boot tray under them
  rbox(P, "hutch", [0.62, 1.72, z1 - 0.016], [0.92, 0.1, 0.03], 0.008); for (let i = 0; i < 4; i++) tube(P, "brass", [[0.28 + i * 0.225, 1.72, z1 - 0.025], [0.28 + i * 0.225, 1.7, z1 - 0.075], [0.28 + i * 0.225, 1.735, z1 - 0.09]], 0.008, 12);
  const coat = (k: string, x: number, w: number, len: number, seed: number) => { const g = new THREE.CylinderGeometry(0.075, w, len, 40, 14); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / len, an = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.09 * v * S(an * 6 + seed); p.setXYZ(i, p.getX(i) * q, p.getY(i), p.getZ(i) * q * 0.46); } g.computeVertexNormals(); g.translate(x, 1.725 - len / 2, z1 - 0.1); add(P, k, g); for (const s of [-1, 1]) { const q = new THREE.CapsuleGeometry(0.05, len * 0.62, 6, 14); q.scale(1, 1, 0.8); q.rotateZ(s * 0.13); q.translate(x + s * (w * 0.82), 1.6 - len * 0.38, z1 - 0.115); add(P, k, q); } };
  coat("coatA", 0.3, 0.17, 0.78, 1); coat("coatB", 0.75, 0.18, 0.92, 4); tube(P, "scarf", [[0.93, 1.3, z1 - 0.07], [0.945, 1.6, z1 - 0.075], [0.955, 1.745, z1 - 0.085], [0.965, 1.6, z1 - 0.1], [0.985, 1.12, z1 - 0.09]], 0.034, 40);
  for (const x of [0.36, 0.5]) { rbox(P, "rubber", [x, 0.055, z1 - 0.2], [0.095, 0.085, 0.27], 0.035); cyl(P, "rubber", [x, 0.06, z1 - 0.12], 0.05, 0.056, 0.26, 20); }
  rbox(P, "mat", [(a + b) / 2, 0.009, z1 - 0.36], [0.82, 0.018, 0.5], 0.008);
  return P;
};
const sideL = (): Parts => {
  const P: Parts = {}; box(P, "wall", [x0 - W, x0], [0, h], [z0 - W, z1 + W], 1.4); wains(P, "x", x0, 1, -2.36, z1);
  // a low sideboard with a radio, a plant and cook books
  rbox(P, "hutch", [x0 + 0.21, 0.41, 0.2], [0.4, 0.8, 1.3], 0.012); rbox(P, "top", [x0 + 0.215, 0.825, 0.2], [0.44, 0.032, 1.36], 0.01); for (const z of [-0.23, 0.2, 0.63]) { rbox(P, "dark", [x0 + 0.414, 0.42, z], [0.016, 0.66, 0.4], 0.006); ball(P, "brass", [x0 + 0.432, 0.5, z + 0.14], 0.015); }
  rbox(P, "jarB", [x0 + 0.2, 0.95, 0.62], [0.15, 0.21, 0.34], 0.03); cyl(P, "jarC", [x0 + 0.274, 0.96, 0.7], 0.058, 0.058, 0.01, 24, [0, 0, -Math.PI / 2]); cyl(P, "brass", [x0 + 0.274, 0.96, 0.54], 0.024, 0.024, 0.016, 18, [0, 0, -Math.PI / 2]);
  (["red", "blue", "yellow", "jarC", "green"] as const).forEach((k, i) => box(P, k, [x0 + 0.1, x0 + 0.28], [0.84, 1.05 + 0.025 * ((i * 2) % 3)], [0.02 + i * 0.045, 0.061 + i * 0.045]));
  lathe(P, "clay", [x0 + 0.2, 0.84, -0.26], [[0, 0], [0.075, 0], [0.1, 0.15], [0.108, 0.15], [0.108, 0.175], [0.092, 0.175], [0, 0.16]], 30); const r = rng(12); for (let i = 0; i < 17; i++) { const a = i * 2.4, l = 0.24 + r() * 0.24, g = new THREE.PlaneGeometry(0.07, l, 2, 8); g.translate(0, l / 2, 0); const p = g.attributes.position as THREE.BufferAttribute; for (let j = 0; j < p.count; j++) { const v = p.getY(j) / l; p.setX(j, p.getX(j) * S(Math.PI * (0.12 + 0.86 * v))); p.setZ(j, 0.3 * l * v * v * 2 + Math.abs(p.getX(j)) * 0.4); } g.computeVertexNormals(); g.rotateX(0.18 + r() * 0.35); g.rotateY(a); g.translate(x0 + 0.215, 1.0, -0.26); add(P, "leaf", g); }
  return P;
};
const sideR = (): Parts => { const P: Parts = {}; box(P, "wall", [x1, x1 + W], [0, h], [z0 - W, z1 + W], 1.4); wains(P, "x", x1, -1, -2.36, z1); return P; };
const hutchB = (): Parts => {
  const P: Parts = {}, X = x1 - 0.02, za = -1.55, zb = 0.35, zc = (za + zb) / 2; rbox(P, "hutch", [X - 0.22, 0.44, zc], [0.42, 0.88, zb - za], 0.012); rbox(P, "top", [X - 0.225, 0.895, zc], [0.47, 0.034, zb - za + 0.06], 0.01);
  for (let i = 0; i < 4; i++) { const z = za + 0.24 + i * 0.473; rbox(P, "dark", [X - 0.434, 0.34, z], [0.016, 0.46, 0.4], 0.006); rbox(P, "dark", [X - 0.434, 0.73, z], [0.016, 0.2, 0.4], 0.006); ball(P, "brass", [X - 0.452, 0.73, z], 0.016); ball(P, "brass", [X - 0.452, 0.42, z + (i % 2 ? -0.15 : 0.15)], 0.015); }
  box(P, "hutch", [X - 0.02, X], [0.9, 2.06], [za, zb]); for (const z of [za, zb]) box(P, "hutch", [X - 0.24, X], [0.9, 2.06], [z - 0.014, z + 0.014]); for (const y of [1.28, 1.66]) box(P, "hutch", [X - 0.22, X], [y - 0.012, y + 0.012], [za, zb]); rbox(P, "hutch", [X - 0.13, 2.075, zc], [0.3, 0.05, zb - za + 0.08], 0.012);
  // plates on edge, mugs, a bowl
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const y = [1.292, 1.672][r], z = za + 0.2 + i * 0.3, R = r ? 0.125 : 0.14; if ((i + r) % 3 === 2) { for (let j = 0; j < 2; j++) { cyl(P, ["red", "blue", "yellow"][(i + j) % 3], [X - 0.13, y, z - 0.055 + j * 0.11], 0.036, 0.04, 0.09, 22); } continue; } const g = new THREE.LatheGeometry([[0, 0.004], [R * 0.6, 0.004], [R, 0.022], [R, 0.028], [R * 0.6, 0.012], [0, 0.012]].map(([a, b]) => new THREE.Vector2(a, b)), 40); g.rotateZ(Math.PI / 2 - 0.16); g.translate(X - 0.075, y + R * 0.985, z); add(P, i % 2 ? "white" : "blue", g); }
  lathe(P, "blue", [X - 0.24, 0.912, za + 0.35], [[0, 0], [0.06, 0], [0.13, 0.08], [0.14, 0.11], [0.13, 0.11], [0.055, 0.015], [0, 0.012]], 36); for (const [dx, dz, k] of [[0.03, 0.03, "green"], [-0.04, 0.02, "red"], [0, -0.05, "green"]] as [number, number, string][]) ball(P, k, [X - 0.24 + dx, 1.0, za + 0.35 + dz], 0.046);
  return P;
};
const fridgeB = (): Parts => {
  const P: Parts = {}, F = KT.fridge, zc = (F.z[0] + F.z[1]) / 2, w = F.z[1] - F.z[0]; rbox(P, "fridgeS", [(F.x + 0.055 + x1 - 0.03) / 2, F.h / 2 + 0.02, zc], [x1 - 0.03 - F.x - 0.055, F.h - 0.04, w - 0.012], 0.02); box(P, "gasket", [F.x + 0.04, F.x + 0.08], [0.09, F.h - 0.02], [F.z[0] + 0.02, F.z[1] - 0.02]);
  rbox(P, "fridge", [F.x + 0.026, 1.28, zc], [0.052, 1.14, w], 0.022); rbox(P, "fridge", [F.x + 0.026, 0.39, zc], [0.052, 0.62, w], 0.022); box(P, "kick", [F.x + 0.05, x1 - 0.05], [0, 0.08], [F.z[0] + 0.02, F.z[1] - 0.02]);
  for (const [y, l] of [[1.02, 0.42], [0.56, 0.18]]) { cyl(P, "steel", [F.x - 0.045, y - l / 2, F.z[0] + 0.06], 0.012, 0.012, l, 14); for (const s of [-1, 1]) cyl(P, "steel", [F.x + 0.01, y + s * (l / 2 - 0.025), F.z[0] + 0.06], 0.009, 0.009, 0.055, 10, [0, 0, Math.PI / 2]); }
  // plain magnets away from the list; a basket and a cereal box on top
  ([["red", 0.52, 2.0], ["blue", 0.47, 2.12], ["yellow", 0.57, 2.09]] as [string, number, number][]).forEach(([k, y, z]) => cyl(P, k, [F.x + 0.004, y, z], 0.026, 0.022, 0.016, 20, [0, 0, Math.PI / 2]));
  lathe(P, "basket", [2.28, F.h, zc - 0.12], [[0, 0], [0.13, 0], [0.17, 0.13], [0.18, 0.13], [0.18, 0.145], [0.16, 0.145], [0, 0.03]], 30); box(P, "yellow", [2.2, 2.4], [F.h - 0.002, F.h + 0.27], [zc + 0.12, zc + 0.19]); box(P, "blue", [2.22, 2.42], [F.h - 0.002, F.h + 0.23], [zc + 0.2, zc + 0.26]);
  return P;
};
const tableB = (): Parts => {
  const P: Parts = {}, { c, w, l, y } = KT.table; rbox(P, "top", [c[0], y - 0.02, c[2]], [w, 0.04, l], 0.014, 0, 1.1); box(P, "hutch", [-w / 2 + 0.09, w / 2 - 0.09], [y - 0.1, y - 0.03], [c[2] - l / 2 + 0.1, c[2] + l / 2 - 0.1], 0.8);
  for (const s of [-1, 1]) { const z = c[2] + s * 0.66; rbox(P, "hutch", [0, 0.36, z], [0.13, 0.66, 0.1], 0.02); rbox(P, "hutch", [0, 0.045, z], [0.56, 0.075, 0.11], 0.025); } rbox(P, "hutch", [0, 0.24, c[2]], [0.05, 0.09, 1.32], 0.012); return P;
};
const fruitB = (): Parts => { const P: Parts = {}, z = -0.62, y = KT.table.y; lathe(P, "basket", [0, y + 0.001, z], [[0, 0], [0.085, 0], [0.098, 0.012], [0.135, 0.07], [0.145, 0.07], [0.147, 0.084], [0.13, 0.084], [0.09, 0.02], [0, 0.016]], 36); ([["red", -0.055, 0.075, 0.035, 0.045], ["green", 0.05, 0.078, 0.045, 0.045], ["orange", 0.058, 0.076, -0.048, 0.044], ["red", -0.05, 0.075, -0.05, 0.044], ["orange", 0.004, 0.122, 0.0, 0.045]] as [string, number, number, number, number][]).forEach(([k, a, b, c, r]) => ball(P, k, [a, y + b, z + c], r, [1, 0.93, 1], 22)); tube(P, "yellow", [[-0.115, y + 0.1, z + 0.05], [-0.06, y + 0.145, z + 0.075], [0.02, y + 0.15, z + 0.09], [0.09, y + 0.115, z + 0.085]], 0.0175, 20); return P; };
/** seat 0.45 m, the person sits at its origin and faces +z (the same proportions as in What If 19) */
const chairB = (alt: boolean) => (): Parts => {
  const P: Parts = {}, k = alt ? "chair2" : "chair"; for (const s of [-1, 1]) { cyl(P, k, [s * 0.17, 0.002, 0.15], 0.016, 0.02, 0.43, 12); cyl(P, k, [s * 0.17, 0.002, -0.19], 0.016, 0.02, 0.435, 12); cyl(P, k, [s * 0.17, 0.44, -0.19], 0.02, 0.015, 0.47, 12, [-0.12, 0, 0]); cyl(P, k, [s * 0.17, 0.2, -0.19], 0.011, 0.011, 0.34, 8, [Math.PI / 2, 0, 0]); }
  cyl(P, k, [-0.17, 0.24, 0.15], 0.011, 0.011, 0.34, 8, [0, 0, -Math.PI / 2]); if (alt) { rbox(P, k, [0, 0.855, -0.24], [0.37, 0.09, 0.022], 0.01); for (let i = 0; i < 4; i++) cyl(P, k, [-0.1 + i * 0.066, 0.44, -0.19], 0.009, 0.009, 0.4, 8, [-0.12, 0, 0]); } else for (const [y, q] of [[0.6, 0.05], [0.72, 0.05], [0.85, 0.08]]) rbox(P, k, [0, y, -0.19 - (y - 0.44) * 0.12], [0.335, q, 0.018], 0.008);
  rbox(P, k, [0, 0.424, -0.02], [0.4, 0.036, 0.39], 0.014); rbox(P, "cushion", [0, 0.443, -0.015], [0.35, 0.02, 0.34], 0.01); return P;
};
export const KChair: React.FC<{ p: V3; yaw: number; alt?: boolean }> = ({ p, yaw, alt = false }) => <group position={p} rotation={[0, (yaw * Math.PI) / 180, 0]}><PartsB id={`k20chair${alt ? 1 : 0}`} build={chairB(alt)} mats={mats()} /></group>;

// ================================================================ single things
const Card: React.FC<{ k: string; tex: THREE.Texture; p: V3; r?: V3; w: number; h: number; frame?: string }> = ({ k, tex, p, r = [0, 0, 0], w, h: H, frame = "dark" }) => (<group position={p} rotation={r}><mesh material={mats()[frame]} castShadow receiveShadow layers={NOINK} geometry={memo(`k20:cf${k}`, () => new THREE.BoxGeometry(w + 0.04, H + 0.04, 0.02))} /><mesh position={[0, 0, 0.0145]} material={memo(`k20:cm${k}`, () => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }))} receiveShadow layers={NOINK} geometry={memo(`k20:cg${k}`, () => new THREE.PlaneGeometry(w, H))} /></group>);
const Clock: React.FC<{ hh: number; mm: number }> = ({ hh, mm }) => (<group position={[0.955, 1.9, z0 + 0.002]}><mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.018]} material={mats().red} layers={NOINK} castShadow geometry={memo("k20:clkB", () => new THREE.CylinderGeometry(0.135, 0.135, 0.036, 48))} /><mesh position={[0, 0, 0.041]} material={memo(`k20:clkM${hh}:${mm}`, () => new THREE.MeshStandardMaterial({ map: clockT(hh, mm), roughness: 0.5 }))} layers={NOINK} geometry={memo("k20:clkF", () => new THREE.CircleGeometry(0.117, 48))} /></group>);
const curtG = (s: 1 | -1) => memo(`k20:curt${s}`, () => { const g = new THREE.PlaneGeometry(0.36, 0.98, 48, 14), p = g.attributes.position as THREE.BufferAttribute, u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 0.36 + 0.5, v = 0.5 - p.getY(i) / 0.98, tie = Math.exp(-(((v - 0.7) / 0.16) ** 2)), wd = 0.36 * (1 - 0.5 * tie) * (0.86 + 0.14 * v); p.setXYZ(i, s * (0.18 - a * wd), -v * 0.98, 0.022 * S(a * TAU * 4.5) * (1 - 0.5 * tie) + 0.01); u.setXY(i, a * 2.4, v * 4); } g.computeVertexNormals(); return g; });
const Curtains: React.FC = () => { const [wa, wb] = KT.win.x, y = KT.win.y[1] + 0.1, m = memo("k20:curtM", () => new THREE.MeshStandardMaterial({ map: ginghamT(), roughness: 1, side: THREE.DoubleSide })); return (<>
  <mesh position={[0, y + 0.012, z0 + 0.09]} rotation={[0, 0, Math.PI / 2]} material={mats().brass} layers={NOINK} geometry={memo("k20:rod", () => new THREE.CylinderGeometry(0.011, 0.011, wb - wa + 0.34, 12))} />{[wa - 0.17, wb + 0.17].map((x) => <mesh key={x} position={[x, y + 0.012, z0 + 0.09]} material={mats().brass} layers={NOINK} geometry={memo("k20:rodE", () => new THREE.SphereGeometry(0.024, 16, 12))} />)}
  {([-1, 1] as const).map((s) => <mesh key={s} position={[s < 0 ? wa + 0.08 : wb - 0.08, y, z0 + 0.085]} geometry={curtG(s)} material={m} castShadow receiveShadow layers={NOINK} />)}</>); };
const Towel: React.FC = () => <mesh position={[KT.stove.x[0] + 0.2, 0.505, KT.counter.front + 0.047]} castShadow receiveShadow layers={NOINK} material={memo("k20:towelM", () => new THREE.MeshStandardMaterial({ map: towelT(), roughness: 1, side: THREE.DoubleSide }))} geometry={memo("k20:towelG", () => { const g = new THREE.PlaneGeometry(0.2, 0.28, 20, 6), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, 0.006 * S((p.getX(i) / 0.2) * TAU * 2.5) * (0.5 - p.getY(i) / 0.28)); g.computeVertexNormals(); return g; })} />;
/** the street door: hinge at the left jamb seen from outside, opens inwards; the upper half has four panes */
const StreetDoor: React.FC<{ open: number }> = ({ open }) => { const [a, b] = KT.door.x, w = b - a - 0.05, H = KT.door.h - 0.02; return (<group position={[a + 0.025, 0.012, z1 + 0.03]} rotation={[0, open * 1.65, 0]}>
  <PartsB id="k20door" build={() => { const P: Parts = {}; const T: [number, number] = [-0.022, 0.022]; box(P, "doorC", [0, w], [0, 0.98], T); box(P, "doorC", [0, 0.13], [0.97, H], T); box(P, "doorC", [w - 0.13, w], [0.97, H], T); box(P, "doorC", [0.12, w - 0.12], [H - 0.16, H], T); box(P, "doorC", [w / 2 - 0.018, w / 2 + 0.018], [0.97, H - 0.15], [-0.018, 0.018]); box(P, "doorC", [0.12, w - 0.12], [1.42, 1.456], [-0.0175, 0.0175]); for (const s of [-1, 1]) { rbox(P, "cabD", [w / 2, 0.5, s * 0.022], [w - 0.26, 0.68, 0.014], 0.006); cyl(P, "brass", [w - 0.065, 0.98, s * 0.02], 0.024, 0.024, 0.012, 20, [s * Math.PI / 2, 0, 0]); ball(P, "brass", [w - 0.065, 0.98, s * 0.066], 0.029); } return P; }} mats={{ ...mats(), cabD: memo("k20:doorP", () => std("#345b4f", 0.65)) }} />
  <mesh position={[w / 2, 1.43, 0]} layers={NOINK} renderOrder={5} material={memo("k20:glass", () => new THREE.MeshPhysicalMaterial({ color: "#a9c4f0", roughness: 0.1, transparent: true, opacity: 0.12, depthWrite: false }))} geometry={memo("k20:dglass", () => new THREE.BoxGeometry(w - 0.24, H - 1.1, 0.006))} />
</group>); };
const Switch: React.FC<{ on: boolean }> = ({ on }) => (<group position={KT.switch}><mesh material={mats().white} castShadow receiveShadow layers={NOINK} geometry={memo("k20:swP", () => new RoundedPlate())} /><mesh position={[0, 0, -0.011]} rotation={[on ? 0.2 : -0.2, 0, 0]} material={mats().jarC} castShadow layers={NOINK} geometry={memo("k20:swR", () => new THREE.BoxGeometry(0.036, 0.066, 0.016))} /></group>);
class RoundedPlate extends THREE.BoxGeometry { constructor() { super(0.088, 0.125, 0.012); } }
/** the lamp over the table: an enamel shade on a cord, `on` 0..1 */
const Lamp: React.FC<{ on: number; swing?: number }> = ({ on, swing = 0 }) => { const [x, y, z] = KT.lamp; return (<group position={[x, h, z]} rotation={[0, 0, swing]}>
  <PartsB id="k20lamp" build={() => { const P: Parts = {}, d = y - h; cyl(P, "cord", [0, d + 0.2, 0], 0.006, 0.006, -d - 0.18, 8); cyl(P, "brass", [0, -0.03, 0], 0.05, 0.05, 0.04, 24); cyl(P, "brass", [0, d + 0.165, 0], 0.03, 0.022, 0.05, 18); lathe(P, "shade", [0, d, 0], [[0.215, 0], [0.205, 0.035], [0.15, 0.1], [0.075, 0.15], [0.028, 0.172], [0, 0.175]], 48); return P; }} mats={mats()} />
  <mesh position={[0, y - h + 0.055, 0]} layers={NOINK} material={memo(`k20:bulb${on > 0.5 ? 1 : 0}`, () => (on > 0.5 ? glow("#ffdf9f", 4.2) : std("#8d94a6", 0.25)))} geometry={memo("k20:bulbG", () => new THREE.SphereGeometry(0.044, 24, 18))} />
  {on > 0.5 ? <mesh position={[0, y - h - 0.002, 0]} layers={NOINK} material={memo("k20:shIn", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a8").multiplyScalar(1.5), side: THREE.BackSide }))} geometry={memo("k20:shInG", () => new THREE.LatheGeometry(([[0.207, 0.002], [0.197, 0.034], [0.144, 0.096], [0.07, 0.144], [0, 0.166]] as [number, number][]).map(([a, b]) => new THREE.Vector2(a, b)), 48))} /> : null}
</group>); };
/** everything behind the front door: a step, a path, hedges, a street lamp, the houses opposite */
const Street: React.FC<{ night: boolean }> = ({ night }) => (<>
  <mesh position={[-1.6, 1.9, 13.5]} rotation={[0, Math.PI, 0]} layers={NOINK} material={memo(`k20:stM${night ? 1 : 0}`, () => new THREE.MeshBasicMaterial({ map: night ? streetT() : gardenT(false), color: new THREE.Color(night ? 0.95 : 1.1, night ? 0.95 : 1.1, night ? 1.05 : 1.05), fog: false }))} geometry={memo("k20:stG", () => new THREE.PlaneGeometry(17, 9.7))} />
  <PartsB id="k20street" build={() => { const P: Parts = {}; box(P, "step", [-9, 6], [-0.3, -0.13], [z1 + 0.05, 13], 2); box(P, "trim", [-1.5, -0.2], [-0.2, -0.02], [z1 + 0.06, z1 + 0.55]); const r = rng(4); for (const [a, b] of [[-5, -1.75], [-0.1, 4]]) for (let i = 0; i < 70; i++) ball(P, "hedge", [a + r() * (b - a), 0.1 + r() * 0.75, 5.1 + r() * 0.5], 0.16 + r() * 0.1, [1, 0.9, 1], 9); cyl(P, "post", [-1.98, -0.15, 7.2], 0.05, 0.035, 2.75, 14); cyl(P, "post", [-1.98, 2.76, 7.2], 0.15, 0.03, 0.12, 20); return P; }} mats={mats()} noCast={["step"]} />
  <mesh position={[-1.98, 2.66, 7.2]} layers={NOINK} material={memo(`k20:slB${night ? 1 : 0}`, () => glow("#ffc56a", night ? 4.5 : 0.6))} geometry={memo("k20:slG", () => new THREE.SphereGeometry(0.105, 20, 14))} />
  {night ? <><sprite position={[-1.98, 2.66, 7.1]} scale={[2.3, 2.3, 1]} layers={NOINK} material={memo("k20:slH", () => new THREE.SpriteMaterial({ map: glowTex(), color: "#ffb45a", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }))} /><pointLight position={[-1.9, 2.4, 6.2]} color="#ffb45e" intensity={9} distance={7} decay={1.3} /></> : null}
</>);
const Garden: React.FC<{ night: boolean }> = ({ night }) => (<>
  <mesh position={[0, 1.75, z0 - 2.6]} layers={NOINK} material={memo(`k20:gdM${night ? 1 : 0}`, () => new THREE.MeshBasicMaterial({ map: gardenT(night), color: new THREE.Color(night ? 0.95 : 1.6, night ? 1.0 : 1.55, night ? 1.2 : 1.4), fog: false }))} geometry={memo("k20:gdG", () => new THREE.PlaneGeometry(6.4, 4.4))} />
  {night ? <><mesh position={[0.52, 2.12, z0 - 2.5]} layers={NOINK} material={memo("k20:moonM", () => glow("#f2f4ff", 3.2))} geometry={memo("k20:moonG", () => new THREE.CircleGeometry(0.15, 40))} /><sprite position={[0.52, 2.12, z0 - 2.45]} scale={[1.5, 1.5, 1]} layers={NOINK} material={memo("k20:moonH", () => new THREE.SpriteMaterial({ map: glowTex(), color: "#9db8ff", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }))} /></> : null}
</>);
const patch = (k: string, c: string, o: number, draw: (g: CanvasRenderingContext2D) => void) => memo(`k20:patch${k}`, () => new THREE.MeshBasicMaterial({ map: canvasTex(`k20patch${k}`, 512, 512, draw), color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
/** blocks the moon everywhere but in one strip: it stands far outside the room, across the light */
const MOON: V3 = [-0.8, 0.45, -1.35];
const Gobo: React.FC = () => { const m = memo("k20:goboM", () => { const z = new THREE.Vector3(...MOON).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(new THREE.Vector3(1.99, 1.42, 1.9).addScaledVector(z, 14)); }); return <mesh matrixAutoUpdate={false} matrix={m} castShadow layers={NOINK} frustumCulled={false} material={memo("k20:goboMat", () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }))} geometry={memo("k20:goboG", () => { const s = new THREE.Shape(); s.moveTo(-16, -16); s.lineTo(16, -16); s.lineTo(16, 16); s.lineTo(-16, 16); s.lineTo(-16, -16); const q = new THREE.Path(); q.moveTo(-0.118, -0.6); q.lineTo(-0.118, 0.44); q.lineTo(0.118, 0.52); q.lineTo(0.118, -0.52); q.lineTo(-0.118, -0.6); s.holes.push(q); return new THREE.ShapeGeometry(s); })} />; };

// ================================================================ the room with its light
export type KitchenProps = { f: number; target?: V3; size?: number; mode?: KitchenMode; door?: number; sw?: boolean; seats?: number[]; empty?: boolean; skip?: string[]; keyDir?: V3; keyI?: number; fill?: number; swing?: number; amb?: number };
const RIG: Record<KitchenMode, { dir: V3; c: string; i: number; sky: string; ground: string; fill: number; bg: string; env: number }> = {
  day: { dir: [-0.42, 0.72, -0.8], c: "#ffe3b4", i: 2.3, sky: "#c4d6f0", ground: "#8a6a4c", fill: 0.6, bg: "#b9d3e2", env: 0.26 },
  dark: { dir: MOON, c: "#a9c2ff", i: 3.4, sky: "#4a66b4", ground: "#1c2038", fill: 0.3, bg: "#0b1330", env: 0.05 },
  lit: { dir: [0.28, 1, 0.5], c: "#ffd9a0", i: 1.05, sky: "#8a8cc4", ground: "#5a4438", fill: 0.42, bg: "#0b1330", env: 0.12 },
};
export const Kitchen: React.FC<KitchenProps> = ({ f, target = [0, 0.9, -0.6], size = 2.6, mode = "lit", door = 0, sw, seats = [1, 2, 3, 4, 5, 6], empty = true, skip = [], keyDir, keyI, fill, swing = 0, amb = 1 }) => {
  const floor = usePBR({ albedo: "last/home/tex/laminate_floor_02/color.jpg", normal: "last/home/tex/laminate_floor_02/normal_gl.jpg", arm: "last/home/tex/laminate_floor_02/arm.jpg", repeat: [1, 1], roughnessValue: 0.7, metalness: 0, color: "#6b5546" });
  const wall = usePBR({ albedo: "last/home/tex/painted_plaster_wall/color.jpg", normal: "last/home/tex/painted_plaster_wall/normal_gl.jpg", repeat: [1, 1], roughnessValue: 0.95, normalScale: 0.6, color: "#93b8c4" });
  if (!floor || !wall) return null;
  void f; const R = RIG[mode], night = mode !== "day", lit = mode === "lit", has = (k: string) => !skip.includes(k), M: Record<string, THREE.Material> = { ...mats(), floor, wall, cabG: memo("k20:groove", () => std("#8f8268", 0.9)) }, nc = ["wall", "ceil", "floor", "wains", "trim", "cabG", "tile"];
  return (<>
    <LookRig look="interior" background sunWorld={keyDir ?? R.dir} target={target} shadowSize={size} keyColor={R.c} keyI={keyI ?? R.i} sky={R.sky} ground={R.ground} fillI={(fill ?? R.fill) * amb} bg={R.bg} envI={R.env} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={R.env} />
    <PartsB id="k20floor" build={wallsB} mats={M} noCast={nc} />
    {has("ceil") ? <PartsB id="k20ceil" build={() => { const P: Parts = {}; box(P, "ceil", [x0 - W, x1 + W], [h, h + 0.1], [z0 - W, z1 + W], 2); return P; }} mats={M} noCast={nc} /> : null}
    {has("back") ? <><PartsB id="k20back" build={back} mats={M} noCast={nc} /><Curtains /><Clock hh={night ? 9 : 10} mm={night ? 40 : 10} /></> : null}
    {has("counter") ? <><PartsB id="k20counter" build={counterB} mats={M} noCast={nc} /><Towel /></> : null}
    {has("garden") && has("back") ? <Garden night={night} /> : null}
    {has("front") ? <><PartsB id="k20front" build={frontWall} mats={M} noCast={nc} /><StreetDoor open={door} /><Switch on={sw ?? lit} /><Card k="cal" tex={calT()} p={[1.42, 1.62, z1 - 0.012]} r={[0, Math.PI, 0]} w={0.3} h={0.42} frame="trim" /><Card k="lemonF" tex={lemonT()} p={[-1.9, 1.62, z1 - 0.012]} r={[0, Math.PI, 0]} w={0.42} h={0.56} /></> : null}
    {has("street") && has("front") ? <Street night={night} /> : null}
    {has("left") ? <><PartsB id="k20left" build={sideL} mats={M} noCast={nc} /><Card k="boat" tex={boatT()} p={[x0 + 0.012, 1.72, 0.2]} r={[0, Math.PI / 2, 0]} w={0.72} h={0.54} /><Card k="lemonL" tex={lemonT()} p={[x0 + 0.012, 1.66, -1.35]} r={[0, Math.PI / 2, 0]} w={0.42} h={0.56} /></> : null}
    {has("right") ? <PartsB id="k20right" build={sideR} mats={M} noCast={nc} /> : null}
    {has("hutch") && has("right") ? <PartsB id="k20hutch" build={hutchB} mats={M} /> : null}
    {has("fridge") ? <><PartsB id="k20fridge" build={fridgeB} mats={M} /><Blob p={[2.25, 0.004, 1.9]} sx={1.0} sz={1.05} o={0.7} /></> : null}
    {has("table") ? <><PartsB id="k20table" build={tableB} mats={M} /><Blob p={[0, 0.0035, -0.75]} sx={1.5} sz={2.7} o={0.6} />{has("fruit") ? <><PartsB id="k20fruit" build={fruitB} mats={M} /><Blob p={[0, KT.table.y + 0.002, -0.62]} sx={0.42} sz={0.42} o={0.5} /></> : null}</> : null}
    {has("chairs") ? <>{([1, 2, 3, 4, 5, 6] as const).filter((n) => seats.includes(n)).map((n) => <KChair key={n} {...KT.seat[n]} alt={n % 2 === 0} />)}{empty ? <KChair {...KT.empty} /> : null}</> : null}
    {has("lamp") ? <Lamp on={lit ? 1 : 0} swing={swing} /> : null}
    {mode === "day" ? <>
      <pointLight position={[0, 1.7, z0 + 0.5]} color="#fff0cc" intensity={2.6} distance={4.5} decay={1.4} /><pointLight position={[-1.4, 2.1, 1.0]} color="#ffe2b8" intensity={2.2} distance={5} decay={1.3} /><pointLight position={[1.4, 2.1, 1.2]} color="#cfe0ff" intensity={1.8} distance={5} decay={1.3} />
    </> : null}
    {mode === "dark" ? <>
      <Gobo />
      <pointLight position={[0, 1.75, z0 + 0.55]} color="#6f97ff" intensity={2.3 * amb} distance={3.6} decay={1.4} /><pointLight position={[-0.85, 1.5, z1 - 0.5]} color="#ffae5c" intensity={(0.35 + 1.5 * door) * amb} distance={3.4} decay={1.5} /><pointLight position={[1.0, 1.9, 1.3]} color="#6688ee" intensity={0.55 * amb} distance={3} decay={1.5} />
      {/* the street lamp through the door, the moon through the window: soft shapes on the floor and on the table */}
      <mesh position={[-0.72, 0.0065, 1.75]} rotation={[-Math.PI / 2, 0, 0.12]} scale={[1.0, 2.3, 1]} layers={NOINK} renderOrder={2} material={patch("door", "#ffb060", 0.3, (g) => { g.filter = "blur(9px)"; g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(130, 500); g.lineTo(382, 500); g.lineTo(440, 30); g.lineTo(72, 30); g.fill(); })} geometry={memo("k20:p1", () => new THREE.PlaneGeometry(1, 1))} visible={door > 0.5} />
      <mesh position={[0.1, KT.table.y + 0.0025, -1.1]} rotation={[-Math.PI / 2, 0, -0.25]} scale={[0.62, 1.05, 1]} layers={NOINK} renderOrder={2} material={patch("moon", "#7f9fff", 0.3, (g) => { g.filter = "blur(6px)"; g.fillStyle = "#ffffff"; for (const [x, y] of [[70, 40], [270, 40], [70, 270], [270, 270]]) g.fillRect(x, y, 175, 200); })} geometry={memo("k20:p2", () => new THREE.PlaneGeometry(1, 1))} />
    </> : null}
    {lit ? <>
      <pointLight position={[KT.lamp[0], KT.lamp[1] - 0.03, KT.lamp[2]]} color="#ffc477" intensity={5.6} distance={5.2} decay={1.6} /><pointLight position={[0, 1.7, z0 + 0.5]} color="#6f97ff" intensity={0.9} distance={2.6} decay={1.5} /><pointLight position={[0.5, 2.0, 2.0]} color="#ffb878" intensity={1.5} distance={3.8} decay={1.4} /><pointLight position={[-1.9, 1.8, 0.6]} color="#7a83d8" intensity={0.8} distance={3} decay={1.5} />
    </> : null}
  </>);
};
void plane; void mtx;
