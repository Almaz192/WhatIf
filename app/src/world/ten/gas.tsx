// What If 04 "Ten Million" (v4 ending, 2026-12-07): the small roadside GAS STATION at night - s3 (he pays with one
// ten-dollar bill from the bags at the night cashier window) and s10 (a detective watches the security footage with the
// cashier). Metres, y up, ground y = 0 (asphalt), concrete pad / shop floor top at y = PAD (2 cm, never coplanar).
//   shop       x [-5, 4.5] x z [-7, -2.0]; the front wall (z -2.15 .. -2.0) has a big shop window on the left (aisles,
//              the OPEN neon), the night CASHIER WINDOW (GAS.win) with a steel deal TRAY through the wall under the glass,
//              and a glass door on the right (locked at night: you pay at the window). Inside: the counter along the
//              front wall, the TILL (drawer slides out toward the cashier), a small CCTV MONITOR on the counter, the
//              security CAMERA on a ceiling bracket right above the till, aimed out through the window at the
//              customer's face (red LED), shelves of snacks, a glowing drinks fridge, ceiling light panels.
//   canopy     x [-7.5, 7.5] x z [-0.6, 7.5], underside 4.6 m, a white fascia with a red stripe and lit "GAS" letters;
//              light panels underneath; one pump island (z 3.2) with two pumps; his old car at the near pump
//   around     the lot (asphalt), a price pylon (numbers only), lamp posts, the two-lane road (z 14 .. 21), dark fields,
//              trees on all sides and a night sky dome with a faint far tree line + haze (the world never ends)
// The security camera can render a live picture into the monitor (<GasCctv>): it sees layer 0 (the set) and FOOT only,
// never NOINK - the present-day cast is not in it, while a "recorded" hero / bill put on FOOT shows only on the monitor.
// Render-safety: geometry / textures / materials once per page (memo); uniforms, poses, visibility during render; the
// render-target pass runs in useFrame before the engine's composer.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { UNTONE_GLSL } from "../../engine/tone";
import { memo, rng } from "../util";
import { Car } from "../last/cars";
import { Parts, V3, box, rbox, cyl, plane, mergeAll, std, glow, canvasTex, neonText } from "./motelKit";
import { BackTrees, TreeI, Sp } from "./backdropTrees";
import { FOOT } from "./diner";

export { FOOT };
const D2R = Math.PI / 180;
export const PAD = 0.02;
export const GAS = {
  shop: { x0: -5, x1: 4.5, z0: -7, z1: -2.0, wall: 0.15, h: 3.3 },
  win: { x0: 0.4, x1: 2.0, y0: 1.12, y1: 2.3 },                 // the cashier window (glass at z = glassZ)
  glassZ: -2.075,
  tray: { x0: 0.92, x1: 1.48, y: 0.96, z0: -2.46, z1: -1.72 }, // the steel deal tray (its floor at y)
  shopWin: { x0: -4.5, x1: -0.2, y0: 0.9, y1: 2.45 },
  door: { x0: 2.55, x1: 3.55, y1: 2.35 },
  counter: { x0: -1.4, x1: 3.3, z0: -2.48, z1: -2.15, top: 0.95 },
  till: [2.05, 0.95, -2.33] as V3,                              // the till on the counter (body centre x, top of counter, z)
  monitor: [-0.55, 0.95, -2.32] as V3,                          // the little CCTV monitor on the counter (screen faces -z)
  cam: [1.95, 2.62, -2.52] as V3,                              // the security camera lens (ceiling bracket above the till)
  customer: [1.18, PAD, -1.5] as V3,                           // where he stands at the window (faces -z)
  cashier: [0.74, PAD, -2.64] as V3,                            // where the cashier stands (faces +z)
  canopy: { x0: -7.5, x1: 7.5, z0: -0.6, z1: 7.5, y0: 4.6, y1: 5.45 },
  island: { x0: -6.0, x1: 3.3, z0: 2.85, z1: 3.55 },
  pumps: [-3.3, 0.7],                                          // pump x on the island
  car: { p: [-0.9, 0, 1.25] as V3, yaw: Math.PI / 2 },        // his old car (nose to +x, driver door to the shop side -z)
  road: { z0: 14, z1: 21 },
};
/** where the camera looks (the customer's face at the window) */
export const CAM_AIM: V3 = [GAS.customer[0], 1.6, GAS.customer[2]];
const S = GAS.shop;

// ---------------------------------------------------------------- textures
const concreteTex = () => canvasTex("gasConcrete", 1024, 1024, (g) => {
  g.fillStyle = "#a9a59c"; g.fillRect(0, 0, 1024, 1024);
  const r = rng(12);
  for (let k = 0; k < 60; k++) {          // big soft stains (oil, tyre marks)
    const x = r() * 1024, y = r() * 1024, rad = 30 + r() * 110;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(40,36,30,${0.06 + r() * 0.12})`); gr.addColorStop(1, "rgba(40,36,30,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "30,28,24" : "230,226,214"},${0.05 * r()})`; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  g.strokeStyle = "rgba(40,38,34,0.55)"; g.lineWidth = 3;                 // slab joints every 4 m (texture = 8 m)
  for (const p of [0, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(1024, p); g.stroke(); }
}, [1 / 8, 1 / 8]);
const tileTex = () => canvasTex("gasTile", 512, 512, (g) => {
  const r = rng(4);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 206 + r() * 14; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.fillRect(x * 128, y * 128, 128, 128); }
  g.strokeStyle = "rgba(120,114,100,0.6)"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(80,70,60,${0.05 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}, [1 / 2.4, 1 / 2.4]);
/** the shop's outer wall: cream stucco above, a brick-red tiled band below (v = height in m, 3.3 m) */
const facadeTex = () => canvasTex("gasFacade", 256, 1024, (g) => {
  const y = (m: number) => 1024 - (m / 3.3) * 1024, r = rng(8);
  g.fillStyle = "#e6dcc2"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#9a4434"; g.fillRect(0, y(0.9), 256, 1024 - y(0.9));
  g.strokeStyle = "rgba(60,20,14,0.5)"; g.lineWidth = 2;
  for (let m = 0.15; m < 0.9; m += 0.15) { g.beginPath(); g.moveTo(0, y(m)); g.lineTo(256, y(m)); g.stroke(); }
  g.fillStyle = "#d7cfb8"; g.fillRect(0, y(0.96), 256, y(0.9) - y(0.96));
  for (let k = 0; k < 6000; k++) { g.fillStyle = `rgba(70,60,40,${0.06 * r()})`; g.fillRect(r() * 256, r() * 1024, 2, 2); }
}, [1 / 1.2, 1 / 3.3]);
const wallInTex = () => canvasTex("gasWallIn", 256, 1024, (g) => {
  const y = (m: number) => 1024 - (m / 3.3) * 1024, r = rng(18);
  g.fillStyle = "#ece6d6"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#3f7f86"; g.fillRect(0, y(0.12), 256, 1024 - y(0.12));
  for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(70,60,40,${0.04 * r()})`; g.fillRect(r() * 256, r() * 1024, 2, 2); }
}, [1 / 1.2, 1 / 3.3]);
/** the drinks fridge doors: rows of bottles and cans in bright colours behind glass (no labels) */
const fridgeTex = () => canvasTex("gasFridge", 512, 512, (g) => {
  g.fillStyle = "#dfe8ea"; g.fillRect(0, 0, 512, 512);
  const r = rng(21), cols = ["#c8343a", "#2f8a83", "#e0a030", "#3a5ab0", "#58a04a", "#e06a30", "#8a3a8a", "#f0e0b0"];
  for (let row = 0; row < 5; row++) {
    const y0 = 20 + row * 98;
    g.fillStyle = "#b8c4c8"; g.fillRect(0, y0 + 84, 512, 6);
    let x = 8;
    while (x < 500) {
      const w = 22 + r() * 14, h = 50 + r() * 30, c = cols[Math.floor(r() * cols.length)];
      g.fillStyle = c; g.beginPath(); g.roundRect(x, y0 + 84 - h, w, h, 6); g.fill();
      g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x + 4, y0 + 84 - h + 8, 4, h - 16);
      x += w + 6;
    }
  }
}, [1, 1]);
/** shelf products: a strip of boxes / bags (no brands) */
const goodsTex = () => canvasTex("gasGoods", 1024, 256, (g) => {
  g.fillStyle = "#3a3430"; g.fillRect(0, 0, 1024, 256);
  const r = rng(33), cols = ["#e2704f", "#dda13a", "#2f8a83", "#c8343a", "#5e80a6", "#8e8a3c", "#f3ead8", "#a8432e", "#6a4a8a"];
  for (const y0 of [0, 128]) {
    let x = 4;
    while (x < 1020) {
      const w = 26 + r() * 40, h = 70 + r() * 50, c = cols[Math.floor(r() * cols.length)];
      g.fillStyle = c; g.fillRect(x, y0 + 124 - h, w, h);
      g.fillStyle = "rgba(255,255,255,0.28)"; g.fillRect(x + 4, y0 + 124 - h + 10, w - 8, 10);
      g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x + w - 5, y0 + 124 - h, 5, h);
      x += w + 3;
    }
  }
}, [1, 1]);
/** the pump's price / litre window: green digits on black (numbers only) */
const pumpDigits = (v: number) => canvasTex(`gasPump:${v.toFixed(2)}`, 256, 128, (g) => {
  g.fillStyle = "#0b0f0c"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#8dff9a"; g.font = "bold 58px 'Courier New', monospace"; g.textAlign = "right"; g.textBaseline = "middle";
  g.shadowColor = "#4dff6a"; g.shadowBlur = 10;
  g.fillText(v.toFixed(2), 236, 64);
}, [1, 1]);
/** the price pylon panel: big digits on white (no brand) */
const pylonTex = () => canvasTex("gasPylon", 512, 1024, (g) => {
  g.fillStyle = "#c8343a"; g.fillRect(0, 0, 512, 300);
  g.fillStyle = "#ffffff"; g.font = "900 190px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("GAS", 256, 160);
  g.fillStyle = "#f6f3ea"; g.fillRect(0, 300, 512, 724);
  g.fillStyle = "#1a1a1a"; g.font = "bold 150px 'Courier New', monospace";
  g.fillText("3.49", 256, 470); g.fillText("3.79", 256, 680); g.fillText("3.99", 256, 890);
  g.fillStyle = "#c8343a"; g.fillRect(0, 300, 512, 14);
}, [1, 1]);
/** the night sky: deep blue at the top to a hazy glow at the horizon; a soft far tree line; a few far lights */
const skyTex = () => canvasTex("gasSky", 4096, 1024, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, "#03060f"); sky.addColorStop(0.5, "#0b1426"); sky.addColorStop(0.78, "#1a2438"); sky.addColorStop(1, "#1f2638");
  g.fillStyle = sky; g.fillRect(0, 0, 4096, 1024);
  const r = rng(91);
  g.fillStyle = "#070a10"; g.beginPath(); g.moveTo(0, 1024);
  for (let x = 0; x <= 4096; x += 12) g.lineTo(x, 780 + Math.sin(x * 0.004) * 18 + (r() - 0.5) * 22 - (Math.sin(x * 0.0011 + 2) > 0.7 ? 30 : 0));
  g.lineTo(4096, 1024); g.closePath(); g.fill();
  for (let i = 0; i < 30; i++) {
    const x = r() * 4096, y = 800 + r() * 50, rad = 5 + r() * 5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() < 0.6 ? "rgba(255,200,130,0.85)" : "rgba(210,225,255,0.75)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}, [1, 1]);
/** road markings: a dashed yellow centre line, white edges (texture along x: 12 m) */
const roadTex = () => canvasTex("gasRoad", 1024, 256, (g) => {
  g.fillStyle = "rgba(0,0,0,0)"; g.clearRect(0, 0, 1024, 256);
  g.fillStyle = "#d8b840"; for (let x = 0; x < 1024; x += 256) g.fillRect(x, 124, 150, 8);
  g.fillStyle = "#e8e6de"; g.fillRect(0, 10, 1024, 7); g.fillRect(0, 239, 1024, 7);
}, [1, 1]);

// ---------------------------------------------------------------- the static set
function build(): Parts {
  const P: Parts = {};
  const { x0, x1, z0, z1, wall: t, h } = S, w = GAS.win, sw = GAS.shopWin, dr = GAS.door, tr = GAS.tray;
  // floors: the concrete pad (canopy + apron), the shop floor
  box(P, "pad", [-9.5, 9.5], [-0.05, PAD], [-1.99, 9.0], 1);
  box(P, "tile", [x0, x1], [-0.05, PAD], [z0, z1], 1);
  box(P, "curb", [-9.5, 9.5], [-0.05, 0.12], [9.0, 9.25], 1);
  // walls: front (window / tray / door holes), sides, back
  const fz: [number, number] = [z1 - t, z1];
  box(P, "facade", [x0, sw.x0], [0, h], fz);
  box(P, "facade", [sw.x0, sw.x1], [0, sw.y0], fz); box(P, "facade", [sw.x0, sw.x1], [sw.y1, h], fz);
  box(P, "facade", [sw.x1, w.x0], [0, h], fz);
  box(P, "facade", [w.x0, w.x1], [0, tr.y - 0.012], fz);
  box(P, "facade", [w.x0, tr.x0], [tr.y - 0.012, w.y0], fz); box(P, "facade", [tr.x1, w.x1], [tr.y - 0.012, w.y0], fz);
  box(P, "facade", [w.x0, w.x1], [w.y1, h], fz);
  box(P, "facade", [w.x1, dr.x0], [0, h], fz);
  box(P, "facade", [dr.x0, dr.x1], [dr.y1, h], fz);
  box(P, "facade", [dr.x1, x1], [0, h], fz);
  box(P, "facade", [x0 - t, x0], [0, h], [z0, z1]); box(P, "facade", [x1, x1 + t], [0, h], [z0, z1]);
  box(P, "facade", [x0 - t, x1 + t], [0, h], [z0 - t, z0]);
  // inner skins (a teal skirting, cream) 1 cm inside the shell
  box(P, "wallIn", [x0 + 0.01, x1 - 0.01], [0, h], [z0, z0 + 0.01]);
  box(P, "wallIn", [x0, x0 + 0.01], [0, h], [z0, z1 - t]); box(P, "wallIn", [x1 - 0.01, x1], [0, h], [z0, z1 - t]);
  // roof + parapet + a dark top band
  box(P, "roof", [x0 - t, x1 + t], [h, h + 0.25], [z0 - t, z1]);
  box(P, "trim", [x0 - t - 0.02, x1 + t + 0.02], [h + 0.25, h + 0.55], [z1 - 0.02, z1 + 0.06]);
  box(P, "ceil", [x0, x1], [h - 0.02, h], [z0, z1 - t]);
  // window frames (dark aluminium) + glass
  const frame = (a: [number, number], y: [number, number], z = z1 - t / 2) => {
    // the frame stands 1.5 cm proud of the jamb faces (never coplanar with the facade -> no z-fighting)
    const e = 0.015;
    box(P, "alu", [a[0] - 0.05, a[1] + 0.05], [y[1] - e, y[1] + 0.05], [z - 0.05, z + 0.05]);
    box(P, "alu", [a[0] - 0.05, a[1] + 0.05], [y[0] - 0.05, y[0] + e], [z - 0.05, z + 0.05]);
    box(P, "alu", [a[0] - 0.05, a[0] + e], [y[0] + e, y[1] - e], [z - 0.05, z + 0.05]); box(P, "alu", [a[1] - e, a[1] + 0.05], [y[0] + e, y[1] - e], [z - 0.05, z + 0.05]);
  };
  frame([sw.x0, sw.x1], [sw.y0, sw.y1]);
  box(P, "alu", [(sw.x0 + sw.x1) / 2 - 0.025, (sw.x0 + sw.x1) / 2 + 0.025], [sw.y0, sw.y1], [z1 - 0.1, z1 - 0.05]);
  frame([w.x0, w.x1], [w.y0, w.y1]);
  frame([dr.x0, dr.x1], [0.02, dr.y1]);
  box(P, "alu", [dr.x0 + 0.06, dr.x1 - 0.06], [1.0, 1.04], [z1 - 0.1, z1 - 0.05]);
  box(P, "chrome", [dr.x1 - 0.14, dr.x1 - 0.1], [0.85, 1.3], [z1 - 0.02, z1 + 0.04]);
  plane(P, "glass", [(sw.x0 + sw.x1) / 2, (sw.y0 + sw.y1) / 2, z1 - t / 2], sw.x1 - sw.x0, sw.y1 - sw.y0);
  plane(P, "glass", [(w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, GAS.glassZ], w.x1 - w.x0, w.y1 - w.y0);
  plane(P, "glass", [(dr.x0 + dr.x1) / 2, (0.02 + dr.y1) / 2, z1 - t / 2], dr.x1 - dr.x0, dr.y1 - 0.02);

  // the deal tray: a steel trough through the wall under the glass (floor, two sides, lips)
  box(P, "steel", [tr.x0, tr.x1], [tr.y - 0.012, tr.y], [tr.z0, tr.z1]);
  box(P, "steel", [tr.x0 - 0.012, tr.x0], [tr.y - 0.012, tr.y + 0.05], [tr.z0, tr.z1]); box(P, "steel", [tr.x1, tr.x1 + 0.012], [tr.y - 0.012, tr.y + 0.05], [tr.z0, tr.z1]);
  box(P, "steel", [tr.x0 - 0.012, tr.x1 + 0.012], [tr.y - 0.012, tr.y + 0.035], [tr.z1 - 0.012, tr.z1]);
  box(P, "steel", [tr.x0 - 0.012, tr.x1 + 0.012], [tr.y - 0.012, tr.y + 0.035], [tr.z0, tr.z0 + 0.012]);
  // the glass bottom rail over the tray (the bill slides under it)
  box(P, "alu", [w.x0, w.x1], [w.y0 - 0.02, w.y0], [GAS.glassZ - 0.02, GAS.glassZ + 0.02]);
  // outside ledge under the window
  box(P, "sill", [w.x0 - 0.1, tr.x0 - 0.012], [tr.y - 0.06, tr.y - 0.012], [z1, z1 + 0.22]); box(P, "sill", [tr.x1 + 0.012, w.x1 + 0.1], [tr.y - 0.06, tr.y - 0.012], [z1, z1 + 0.22]);
  // the counter inside along the front wall
  const c = GAS.counter;
  box(P, "counterBody", [c.x0, c.x1], [PAD, c.top - 0.04], [c.z0 + 0.04, c.z1]);
  box(P, "counterTop", [c.x0 - 0.03, c.x1], [c.top - 0.04, c.top], [c.z0, c.z1]);
  box(P, "counterTop", [c.x0 - 0.03, c.x0 + 0.6], [c.top - 0.04, c.top], [c.z0 - 0.9, c.z0]);
  box(P, "counterBody", [c.x0, c.x0 + 0.56], [PAD, c.top - 0.04], [c.z0 - 0.9, c.z0]);
  // the cigarette-style shelf behind the cashier: plain boxes (no brands) on a back rack
  box(P, "rack", [0.0, 3.0], [1.0, 2.4], [-4.05, -3.9]);
  for (const y of [1.25, 1.6, 1.95, 2.3]) box(P, "shelfSteel", [0.0, 3.0], [y - 0.02, y], [-3.9, -3.65]);
  for (const y of [1.25, 1.6, 1.95]) plane(P, "goods", [1.5, y + 0.15, -3.66], 3.0, 0.28, [0, 0, 0]);
  // aisle gondolas (two rows) with goods on both sides
  for (const gz of [-4.9, -6.1]) {
    box(P, "shelfBody", [-4.2, -0.8], [PAD, 1.5], [gz - 0.08, gz + 0.08]);
    box(P, "shelfBody", [-4.2, -0.8], [PAD, 0.12], [gz - 0.4, gz + 0.4]);
    for (const y of [0.45, 0.85, 1.25]) {
      box(P, "shelfSteel", [-4.2, -0.8], [y - 0.02, y], [gz - 0.4, gz + 0.4]);
      plane(P, "goods", [-2.5, y + 0.16, gz + 0.405], 3.4, 0.3);
      plane(P, "goods", [-2.5, y + 0.16, gz - 0.405], 3.4, 0.3, [0, Math.PI, 0]);
    }
  }
  // the drinks fridge on the back wall (its glowing doors are separate)
  box(P, "fridgeBody", [-4.6, -1.2], [PAD, 2.3], [z0 + 0.01, z0 + 0.75]);
  // the canopy: slab, fascia, posts, light panels
  const cp = GAS.canopy;
  box(P, "canopy", [cp.x0, cp.x1], [cp.y0, cp.y1], [cp.z0, cp.z1]);
  box(P, "stripe", [cp.x0 - 0.02, cp.x1 + 0.02], [cp.y0 + 0.12, cp.y0 + 0.3], [cp.z1, cp.z1 + 0.02]);
  box(P, "stripe", [cp.x0 - 0.02, cp.x0], [cp.y0 + 0.12, cp.y0 + 0.3], [cp.z0, cp.z1]); box(P, "stripe", [cp.x1, cp.x1 + 0.02], [cp.y0 + 0.12, cp.y0 + 0.3], [cp.z0, cp.z1]);
  for (const x of [-5.6, 2.9]) { box(P, "post", [x - 0.2, x + 0.2], [PAD, cp.y0], [3.0, 3.4]); }
  // the pump island (raised kerb)
  const il = GAS.island;
  rbox(P, "islandK", [(il.x0 + il.x1) / 2, PAD + 0.08, (il.z0 + il.z1) / 2], [il.x1 - il.x0, 0.16, il.z1 - il.z0], 0.04);
  for (const x of [il.x0 + 0.3, il.x1 - 0.3]) { cyl(P, "bollard", [x, PAD + 0.16, il.z1 - 0.2], 0.08, 0.08, 0.9, 16); }
  // the price pylon (left front), lamp posts
  cyl(P, "post", [-9.0, 0, 11.0], 0.15, 0.15, 3.0, 12);
  box(P, "pylonBox", [-9.75, -8.25], [3.0, 6.1], [10.9, 11.1]);
  for (const [x, z] of [[9, 10], [-13, -4], [13, -6]] as [number, number][]) { cyl(P, "post", [x, 0, z], 0.09, 0.07, 6.4, 10); box(P, "post", [x - 0.05, x + 0.05], [6.3, 6.4], [z, z + 1.0]); }
  // the road: asphalt is the ground; kerb strips
  box(P, "curb", [-200, 200], [-0.05, 0.1], [GAS.road.z0 - 0.3, GAS.road.z0]);
  box(P, "curb", [-200, 200], [-0.05, 0.1], [GAS.road.z1, GAS.road.z1 + 0.3]);
  // a dumpster and a low fence at the shop side, an air pump stand
  rbox(P, "dumpster", [6.2, 0.65, -4.5], [1.8, 1.3, 1.1], 0.04);
  box(P, "dumpLid", [5.28, 7.12], [1.3, 1.36], [-5.06, -3.94]);
  for (let x = -8; x <= 8.01; x += 2) box(P, "fence", [x - 0.05, x + 0.05], [0, 1.2], [-9.2, -9.1]);
  box(P, "fence", [-8, 8], [1.0, 1.08], [-9.2, -9.1]); box(P, "fence", [-8, 8], [0.4, 0.46], [-9.2, -9.1]);
  rbox(P, "airPump", [7.6, 0.75, 1.5], [0.4, 1.5, 0.3], 0.04);
  return P;
}

// ---------------------------------------------------------------- materials (once per page)
const mats = () => memo("ten:g:mats", () => {
  const M: Record<string, THREE.Material> = {
    pad: new THREE.MeshStandardMaterial({ map: concreteTex(), roughness: 0.9 }),
    tile: new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.35 }),
    facade: new THREE.MeshStandardMaterial({ map: facadeTex(), roughness: 0.9 }),
    wallIn: new THREE.MeshStandardMaterial({ map: wallInTex(), roughness: 0.85 }),
    goods: new THREE.MeshStandardMaterial({ map: goodsTex(), roughness: 0.7 }),
    curb: std("#8e8a82", 0.95), roof: std("#3a3a3c", 0.9), trim: std("#c8343a", 0.5), ceil: std("#e4e0d6", 0.95),
    alu: std("#4a4e54", 0.4, 0.6), chrome: std("#d8dce0", 0.2, 1), steel: std("#b8bcc0", 0.32, 0.85),
    glass: std("#1c2a34", 0.04, 0.2, { transparent: true, opacity: 0.16, depthWrite: false }),
    sill: std("#cfc8b8", 0.8), counterBody: std("#3f7f86", 0.55), counterTop: std("#e8e2d2", 0.4), rack: std("#5a4a3a", 0.7),
    shelfSteel: std("#d6d6d2", 0.45, 0.4), shelfBody: std("#e6e4dc", 0.6), fridgeBody: std("#e8ece8", 0.5),
    canopy: std("#f2f1ec", 0.6), stripe: std("#c8343a", 0.45), post: std("#d8d8d2", 0.55), islandK: std("#c9c2b0", 0.85),
    bollard: std("#e0b030", 0.5), pylonBox: std("#2a2a2c", 0.6), dumpster: std("#2f5a44", 0.6), dumpLid: std("#1f2a22", 0.6),
    fence: std("#6a5a48", 0.85), airPump: std("#c8343a", 0.5),
  };
  return M;
});
const G = {
  box: () => memo("ten:g:gbox", () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: () => memo("ten:g:gcyl", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 24)),
  sph: () => memo("ten:g:gsph", () => new THREE.SphereGeometry(0.5, 18, 12)),
};
const X = {
  white: () => memo("ten:g:white", () => std("#ecebe4", 0.4)),
  dark: () => memo("ten:g:dark", () => std("#26282c", 0.45, 0.3)),
  cream: () => memo("ten:g:cream", () => std("#e6dcc4", 0.5)),
  key: () => memo("ten:g:key", () => std("#d8d2c0", 0.5)),
  red: () => memo("ten:g:red", () => std("#c8343a", 0.45)),
  led: () => memo("ten:g:led", () => glow("#ff2a2a", 7)),
  smoke: () => memo("ten:g:smoke", () => std("#0d0f12", 0.08, 0.3)),
  panel: () => memo("ten:g:panel", () => glow("#f4f8ff", 2.6)),
  panelIn: () => memo("ten:g:panelIn", () => glow("#fff6e4", 2.2)),
  rubber: () => memo("ten:g:rubber", () => std("#141414", 0.6)),
  pumpBody: () => memo("ten:g:pumpBody", () => std("#eeeeea", 0.45)),
  nozzle: () => memo("ten:g:nozzle", () => std("#2a2a2a", 0.35, 0.5)),
  cash: () => memo("ten:g:cash", () => std("#b8c4a8", 0.85)),
  coins: () => memo("ten:g:coins", () => std("#b89a5a", 0.3, 0.9)),
};
type BxP = { p: V3; s: V3; m: THREE.Material; r?: V3; cast?: boolean; layer?: number };
const Bx: React.FC<BxP> = ({ p, s, m, r, cast = true, layer }) => <mesh geometry={G.box()} material={m} position={p} scale={s} rotation={r} castShadow={cast} receiveShadow layers={layer} />;

// ---------------------------------------------------------------- moving / lit parts
/** the till on the counter: cream body, a sloped key block, a customer display, the cash drawer (slides toward -z) */
export const Till: React.FC<{ drawer?: number; layer?: number }> = ({ drawer = 0, layer }) => {
  const t = GAS.till, d = 0.26 * drawer;
  return (
    <group position={t}>
      <Bx p={[0, 0.06, 0]} s={[0.44, 0.12, 0.42]} m={X.cream()} layer={layer} />
      {/* the drawer: a dark tray with coin cups + bill slots (tens, fives, ones) under the body */}
      <group position={[0, 0.03, -0.02 - d]}>
        <Bx p={[0, 0, 0]} s={[0.4, 0.05, 0.38]} m={X.dark()} layer={layer} />
        {[-0.12, -0.04, 0.04, 0.12].map((x, i) => <Bx key={i} p={[x, 0.024, 0.06]} s={[0.07, 0.012, 0.16]} m={X.cash()} cast={false} layer={layer} />)}
        {[-0.12, -0.04, 0.04, 0.12].map((x, i) => <Bx key={`c${i}`} p={[x, 0.024, -0.12]} s={[0.06, 0.01, 0.06]} m={X.coins()} cast={false} layer={layer} />)}
      </group>
      <Bx p={[0, 0.17, 0.02]} s={[0.38, 0.1, 0.3]} m={X.cream()} r={[0.35, 0, 0]} layer={layer} />
      {Array.from({ length: 12 }, (_, i) => <Bx key={i} p={[-0.12 + (i % 4) * 0.08, 0.235 - Math.floor(i / 4) * 0.028, -0.06 + Math.floor(i / 4) * 0.075]} s={[0.05, 0.02, 0.05]} m={X.key()} r={[0.35, 0, 0]} cast={false} layer={layer} />)}
      <Bx p={[0.12, 0.32, 0.12]} s={[0.03, 0.2, 0.03]} m={X.dark()} layer={layer} />
      <Bx p={[0.12, 0.43, 0.12]} s={[0.2, 0.07, 0.05]} m={X.dark()} layer={layer} />
      <Bx p={[0.12, 0.43, 0.147]} s={[0.16, 0.045, 0.004]} m={memo("ten:g:disp", () => glow("#7dffa0", 1.1))} cast={false} layer={layer} />
    </group>
  );
};
/** the security camera on its ceiling bracket above the till, aimed at the customer's face (steady red LED) */
export const SecCam: React.FC<{ scale?: number }> = ({ scale = 1.3 }) => {
  const c = GAS.cam, dx = CAM_AIM[0] - c[0], dy = CAM_AIM[1] - c[1], dz = CAM_AIM[2] - c[2];
  const pan = Math.atan2(dx, dz), tilt = Math.atan2(dy, Math.hypot(dx, dz));
  return (
    <group>
      <Bx p={[c[0], S.h - 0.03, c[2] - 0.02]} s={[0.14, 0.03, 0.14]} m={X.white()} />
      <Bx p={[c[0], (S.h + c[1]) / 2 + 0.04, c[2] - 0.02]} s={[0.03, S.h - c[1] - 0.08, 0.03]} m={X.white()} />
      <group position={c} rotation={[0, pan, 0]} scale={scale}>
        <group rotation={[-tilt, 0, 0]}>
          <Bx p={[0, 0, -0.04]} s={[0.085, 0.075, 0.2]} m={X.white()} />
          <Bx p={[0, 0.045, -0.02]} s={[0.1, 0.012, 0.26]} m={X.white()} />
          <mesh geometry={G.cyl()} material={X.dark()} position={[0, -0.004, 0.07]} rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.03, 0.05]} />
          <mesh geometry={G.cyl()} material={X.smoke()} position={[0, -0.004, 0.086]} rotation={[Math.PI / 2, 0, 0]} scale={[0.038, 0.004, 0.038]} />
          <mesh geometry={G.sph()} material={X.led()} position={[0.03, 0.022, 0.061]} scale={0.013} />
        </group>
      </group>
    </group>
  );
};
/** the security camera's view (lens just in front of the body) */
export const camView = () => {
  const c = GAS.cam, d = new THREE.Vector3(CAM_AIM[0] - c[0], CAM_AIM[1] - c[1], CAM_AIM[2] - c[2]).normalize();
  return { pos: [c[0] + d.x * 0.14, c[1] + d.y * 0.14, c[2] + d.z * 0.14] as V3, look: [CAM_AIM[0], CAM_AIM[1] - 0.12, CAM_AIM[2]] as V3, fov: 34 };
};

/** security-footage look: soft grey-green, vignette, faint grain / scan lines (faded when finer than a few pixels),
 *  a red REC dot, a time bar; freeze = two white pause bars + steady picture; zoom = a digital blow-up toward uZc with
 *  visible blocks; print = a paper print of a frame (no overlays, more contrast, paper white border is geometry) */
const CCTV_FRAG = /* glsl */ `
uniform sampler2D uT;
uniform float uFrame, uOn, uFreeze, uZoom, uPrint;
uniform vec2 uZc, uRes;
varying vec2 vUv;
${UNTONE_GLSL}
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 c = vUv - 0.5; c *= 1.0 + 0.06 * dot(c, c) * (1.0 - uPrint);
  vec2 q = c + 0.5;
  float Z = 1.0 + 1.1 * uZoom;
  vec2 zc = mix(vec2(0.5), uZc, clamp(uZoom * 1.6, 0.0, 1.0));
  q = zc + (q - 0.5) / Z;
  // nearest-neighbour blow-up on a FIXED source grid (a grid that changed with the zoom would shimmer)
  if (uFreeze > 0.5 && uPrint < 0.5) { vec2 cells = uRes / 1.25; q = (floor(q * cells) + 0.5) / cells; }
  q = clamp(q, 0.002, 0.998);
  vec3 col = texture2D(uT, q).rgb;
  col = col / (1.0 + col);
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  vec3 g = mix(vec3(l), col, mix(0.3, 0.12, uPrint)) * mix(vec3(0.9, 1.0, 0.93), vec3(1.0, 0.98, 0.95), uPrint) * mix(1.3, 1.45, uPrint);
  g = mix(g, smoothstep(0.02, 0.85, g), 0.5 * uPrint);
  float fw = fwidth(vUv.y * 140.0);
  float fine = 1.0 - smoothstep(0.15, 0.35, fw);
  float fr = mix(floor(uFrame), 7.0, uFreeze);
  float n = h21(floor(vUv * vec2(180.0, 135.0)) + fr * 1.7);
  g += (n - 0.5) * mix(0.06, 0.05, uPrint) * fine;
  g *= 1.0 - 0.08 * fine * (0.5 + 0.5 * sin(vUv.y * 140.0 * 6.2832 + fr * 0.5)) * (1.0 - uPrint);
  g *= 1.0 - mix(1.3, 0.5, uPrint) * dot(c, c);
  float ov = 1.0 - uPrint;
  float dotm = 1.0 - smoothstep(0.016, 0.024, length((vUv - vec2(0.08, 0.9)) * vec2(1.33, 1.0)));
  g = mix(g, vec3(1.0, 0.1, 0.08), dotm * ov * (1.0 - uFreeze));
  float bar = step(0.06, vUv.x) * step(vUv.x, 0.4) * step(0.085, vUv.y) * step(vUv.y, 0.1);
  g = mix(g, vec3(0.85), bar * 0.6 * ov);
  float p1 = step(0.84, vUv.x) * step(vUv.x, 0.865) * step(0.8, vUv.y) * step(vUv.y, 0.92);
  float p2 = step(0.885, vUv.x) * step(vUv.x, 0.91) * step(0.8, vUv.y) * step(vUv.y, 0.92);
  g = mix(g, vec3(1.0), (p1 + p2) * uFreeze * ov);
  gl_FragColor = vec4(untoneNeutral(g * uOn), 1.0);
}`;
const CCTV_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
/** a footage screen kit: a render target, the footage shader, a camera that sees layer 0 + FOOT (or FOOT only) */
export function useFootage(w: number, h: number, fov: number, footOnly = false) {
  const kit = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.NoColorSpace });
    const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: rt.texture }, uFrame: { value: 0 }, uOn: { value: 1 }, uFreeze: { value: 0 }, uZoom: { value: 0 }, uPrint: { value: 0 },
      uZc: { value: new THREE.Vector2(0.5, 0.5) }, uRes: { value: new THREE.Vector2(w, h) } }, vertexShader: CCTV_VERT, fragmentShader: CCTV_FRAG, toneMapped: false });
    const cam = new THREE.PerspectiveCamera(fov, w / h, 0.05, 60);
    if (footOnly) cam.layers.set(FOOT); else { cam.layers.set(0); cam.layers.enable(FOOT); }
    return { rt, mat, cam };
  }, [w, h, fov, footOnly]);
  useEffect(() => () => { kit.rt.dispose(); kit.mat.dispose(); }, [kit]);
  return kit;
}
/** renders the kit's camera into its target every frame (before the composer) */
export const FootagePass: React.FC<{ kit: ReturnType<typeof useFootage>; live?: boolean }> = ({ kit, live = true }) => {
  const { gl, scene } = useThree();
  useFrame(() => {
    if (!live) return;
    const prev = gl.getRenderTarget(), bg = scene.background;
    gl.setRenderTarget(kit.rt); gl.render(scene, kit.cam); gl.setRenderTarget(prev); scene.background = bg;
  }, 0.3);
  return null;
};

export const MONITOR = { w: 0.3, h: 0.225 };
/** the small CCTV monitor on the counter (screen to the staff side, -z; yaw turns it): the security camera's picture.
 *  freeze 0..1, zoom 0..1 (blow-up toward the customer's face) */
export const GasCctv: React.FC<{ frame: number; live?: boolean; freeze?: number; zoom?: number; yaw?: number }> = ({ frame, live = true, freeze = 0, zoom = 0, yaw = 0 }) => {
  const v = camView();
  const kit = useFootage(480, 360, v.fov);
  kit.cam.position.set(...v.pos); kit.cam.up.set(0, 1, 0); kit.cam.lookAt(...v.look); kit.cam.updateMatrixWorld(); kit.cam.updateProjectionMatrix();
  const face = new THREE.Vector3(CAM_AIM[0] - 0.02, 1.5, CAM_AIM[2] - 0.1).project(kit.cam);   // his face (head centre 1.51 m, front of the head)
  const u = kit.mat.uniforms;
  u.uFrame.value = frame; u.uOn.value = live ? 1 : 0.05; u.uFreeze.value = freeze; u.uZoom.value = zoom;
  (u.uZc.value as THREE.Vector2).set(face.x * 0.5 + 0.5, face.y * 0.5 + 0.5);
  const m = GAS.monitor;
  return (
    <group position={m} rotation={[0, Math.PI + yaw * D2R, 0]}>
      <FootagePass kit={kit} live={live} />
      <Bx p={[0, 0.02, 0]} s={[0.2, 0.04, 0.18]} m={X.dark()} />
      <Bx p={[0, 0.08, 0]} s={[0.05, 0.08, 0.05]} m={X.dark()} />
      <Bx p={[0, 0.26, -0.05]} s={[MONITOR.w + 0.06, MONITOR.h + 0.06, 0.22]} m={X.cream()} />
      <mesh position={[0, 0.26, 0.062]} material={kit.mat} layers={NOINK}><planeGeometry args={[MONITOR.w, MONITOR.h]} /></mesh>
      <Bx p={[0.13, 0.125, 0.062]} s={[0.012, 0.012, 0.004]} m={memo("ten:g:pwr", () => glow("#7dffa0", 2))} cast={false} />
    </group>
  );
};
/** the screen centre of the CCTV monitor in world space (for cameras and focus) */
export const monitorScreen = (yaw = 0): V3 => {
  const m = GAS.monitor, a = Math.PI + yaw * D2R;
  return [m[0] + Math.sin(a) * 0.062, m[1] + 0.26, m[2] + Math.cos(a) * 0.062];
};

/** one fuel pump: a white cabinet, a red top band, the price window (numbers), a nozzle holster on each side */
const Pump: React.FC<{ x: number; f: number; value?: number; nozzleOut?: boolean }> = ({ x, value = 0, nozzleOut = false }) => {
  const z = (GAS.island.z0 + GAS.island.z1) / 2, y0 = PAD + 0.16;
  const digits = memo(`ten:g:pd:${value.toFixed(2)}`, () => new THREE.MeshBasicMaterial({ map: pumpDigits(value), toneMapped: true, color: new THREE.Color(1.4, 1.4, 1.4) }));
  return (
    <group position={[x, y0, z]}>
      <Bx p={[0, 0.06, 0]} s={[0.9, 0.12, 0.5]} m={X.dark()} />
      <Bx p={[0, 0.85, 0]} s={[0.8, 1.5, 0.42]} m={X.pumpBody()} />
      <Bx p={[0, 1.7, 0]} s={[0.84, 0.22, 0.46]} m={X.red()} />
      {[1, -1].map((s) => (
        <group key={s}>
          <Bx p={[0, 1.22, s * 0.214]} s={[0.5, 0.24, 0.006]} m={X.dark()} cast={false} />
          <mesh position={[0, 1.22, s * 0.228]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={digits}><planeGeometry args={[0.42, 0.18]} /></mesh>
          <Bx p={[0.3, 0.75, s * 0.24]} s={[0.12, 0.3, 0.06]} m={X.dark()} />
          {s < 0 || !nozzleOut ? <Bx p={[0.3, 0.8, s * 0.29]} s={[0.05, 0.22, 0.05]} m={X.nozzle()} r={[s * 0.3, 0, 0]} /> : null}
        </group>
      ))}
    </group>
  );
};
/** the hose from the near pump to his car's filler (rear, the far side), a soft sag */
const hoseGeo = () => memo("ten:g:hose", () => {
  const z = (GAS.island.z0 + GAS.island.z1) / 2, x = GAS.pumps[0], car = GAS.car.p;
  const a = new THREE.Vector3(x + 0.3, PAD + 0.16 + 0.95, z - 0.24), b = new THREE.Vector3(car[0] - 1.65, 0.86, car[2] + 0.92);
  const mid = a.clone().lerp(b, 0.5); mid.y = 0.35;
  const curve = new THREE.CatmullRomCurve3([a, new THREE.Vector3(a.x + 0.05, 0.7, a.z - 0.25), mid, new THREE.Vector3(b.x + 0.1, 0.6, b.z + 0.25), b]);
  return new THREE.TubeGeometry(curve, 48, 0.018, 10, false);
});
/** the drinks fridge doors (glowing shelves behind glass) */
const Fridge: React.FC = () => (
  <group position={[-2.9, 1.17, S.z0 + 0.77]}>
    <mesh material={memo("ten:g:fridge", () => new THREE.MeshBasicMaterial({ map: fridgeTex(), color: new THREE.Color(1.35, 1.35, 1.35), toneMapped: true }))}><planeGeometry args={[3.3, 2.1]} /></mesh>
    {[-1.1, 0, 1.1].map((x) => <Bx key={x} p={[x - 0.55, 0, 0.015]} s={[0.04, 2.1, 0.03]} m={X.dark()} cast={false} />)}
    <Bx p={[1.1 + 0.55, 0, 0.015]} s={[0.04, 2.1, 0.03]} m={X.dark()} cast={false} />
  </group>
);
/** the canopy's lit "GAS" letters on the front fascia (z1) and the right end (x1) */
const CanopySign: React.FC = () => {
  const cp = GAS.canopy, y = (cp.y0 + cp.y1) / 2 + 0.08;
  const mat = memo("ten:g:gasSign", () => new THREE.MeshBasicMaterial({ map: neonText("gasSign", "GAS", "#ff2a3a", 1024, 256, "900 210px 'Arial Black', Arial, sans-serif"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color(1.6, 1.6, 1.6) }));
  return (
    <>
      <mesh position={[0, y, cp.z1 + 0.03]} material={mat}><planeGeometry args={[3.0, 0.75]} /></mesh>
      <mesh position={[cp.x1 + 0.03, y, (cp.z0 + cp.z1) / 2]} rotation={[0, Math.PI / 2, 0]} material={mat}><planeGeometry args={[3.0, 0.75]} /></mesh>
      <mesh position={[cp.x0 - 0.03, y, (cp.z0 + cp.z1) / 2]} rotation={[0, -Math.PI / 2, 0]} material={mat}><planeGeometry args={[3.0, 0.75]} /></mesh>
    </>
  );
};
/** the light panels under the canopy, the shop ceiling panels, lamp heads (all glowing geometry = the light sources) */
const LightPanels: React.FC = () => {
  const cp = GAS.canopy;
  const under: V3[] = [];
  for (const x of [-5.5, -2.0, 1.5, 5.0]) for (const z of [1.2, 4.9]) under.push([x, cp.y0 - 0.02, z]);
  const inside: V3[] = [[-2.6, S.h - 0.04, -3.4], [-2.6, S.h - 0.04, -5.6], [1.4, S.h - 0.04, -3.3], [1.4, S.h - 0.04, -5.6]];
  return (
    <>
      {under.map((p, i) => <Bx key={i} p={p} s={[1.2, 0.04, 0.6]} m={X.panel()} cast={false} />)}
      {inside.map((p, i) => <Bx key={`i${i}`} p={p} s={[1.2, 0.03, 0.6]} m={X.panelIn()} cast={false} />)}
      {[[9, 10], [-13, -4], [13, -6]].map(([x, z], i) => <Bx key={`l${i}`} p={[x, 6.32, z + 0.9]} s={[0.4, 0.08, 0.25]} m={memo("ten:g:lotLamp", () => glow("#ffd8a0", 4))} cast={false} />)}
    </>
  );
};
/** the price pylon panel (lit from inside) */
const Pylon: React.FC = () => (
  <mesh position={[-9.0, 4.55, 11.12]} material={memo("ten:g:pylon", () => new THREE.MeshBasicMaterial({ map: pylonTex(), color: new THREE.Color(1.15, 1.15, 1.15), toneMapped: true }))}>
    <planeGeometry args={[1.45, 2.9]} />
  </mesh>
);
/** the OPEN neon hanging in the shop window (reads from outside) */
const OpenSign: React.FC = () => {
  const mat = memo("ten:g:open", () => new THREE.MeshBasicMaterial({ map: neonText("gasOpen", "OPEN", "#ff3a6a", 1024, 256, "bold 180px 'Arial Rounded MT Bold', Arial, sans-serif"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: new THREE.Color(1.5, 1.5, 1.5) }));
  const sw = GAS.shopWin;
  return (
    <group position={[sw.x0 + 0.9, 1.95, S.z1 - 0.12]}>
      <Bx p={[0, 0, -0.02]} s={[1.0, 0.32, 0.015]} m={memo("ten:g:openBack", () => std("#151518", 0.6))} cast={false} />
      <mesh material={mat} position={[0, 0, -0.01]}><planeGeometry args={[0.96, 0.24]} /></mesh>
    </group>
  );
};

/** the land around: asphalt lot + roads + verge to the horizon, trees on all sides, the sky dome */
const SKY_R = 260;
const treesAround = (): TreeI[] => memo("ten:g:trees", () => {
  const r = rng(77), out: TreeI[] = [];
  const add = (x: number, z: number, far: boolean) => (z > 11 && z < 25) || (Math.abs(x) < 15 && z > -11 && z < 25) ? 0 : out.push({ x, y: 0, z, s: 0.75 + r() * 0.6, sy: 0.9 + r() * 0.35, yaw: r() * 6.28, sp: (Math.floor(r() * 4) as Sp), far, tint: r(), seed: Math.floor(r() * 1e6) });
  // behind the shop (beyond the fence), at the sides, across the road (a dark wood with gaps)
  for (let i = 0; i < 46; i++) add(-40 + r() * 80, -13 - r() * 30, r() > 0.5);
  for (let i = 0; i < 40; i++) { const s = r() < 0.5 ? -1 : 1; add(s * (16 + r() * 40), -10 + r() * 40, r() > 0.4); }
  for (let i = 0; i < 70; i++) add(-90 + r() * 180, 30 + r() * 60, r() > 0.3);
  for (let i = 0; i < 40; i++) add(-120 + r() * 240, -60 - r() * 50, true);
  return out;
});
const Surroundings: React.FC = () => {
  const asphalt = usePBR({ albedo: "ten/asphalt_04/color.jpg", normal: "ten/asphalt_04/normal_gl.jpg", arm: "ten/asphalt_04/arm.jpg", repeat: [1, 1], color: "#8a8884", metalness: 0 });
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(600, 600, 1, 1); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, p.getZ(i) / 5);
    return g;
  }, []);
  const verge = memo("ten:g:verge", () => std("#141a12", 1));
  const skyMat = memo("ten:g:skyMat", () => new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  const skyGeo = memo("ten:g:skyGeo", () => new THREE.CylinderGeometry(SKY_R, SKY_R, 160, 64, 1, true).translate(0, 60, 0));
  const roadLines = memo("ten:g:roadLines", () => new THREE.MeshStandardMaterial({ map: roadTex(), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  if (asphalt) asphalt.map?.repeat.set(1, 1);
  return (
    <group>
      {asphalt ? <mesh geometry={ground} material={asphalt} receiveShadow layers={0} /> : null}
      {/* dark fields beyond the lot (a raised verge, 3 cm above the asphalt) */}
      <mesh position={[0, 0.03, 84.15]} rotation={[-Math.PI / 2, 0, 0]} material={verge}><planeGeometry args={[600, 125.7]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 157, 0.03, 0.85]} rotation={[-Math.PI / 2, 0, 0]} material={verge}><planeGeometry args={[286, 25.7]} /></mesh>)}
      <mesh position={[0, 0.03, -12 - 80]} rotation={[-Math.PI / 2, 0, 0]} material={verge}><planeGeometry args={[600, 160]} /></mesh>
      <mesh position={[0, 0.012, (GAS.road.z0 + GAS.road.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={roadLines}><planeGeometry args={[240, GAS.road.z1 - GAS.road.z0]} /></mesh>
      <mesh geometry={skyGeo} material={skyMat} renderOrder={-1} frustumCulled={false} />
      <BackTrees trees={treesAround()} id="gas" />
    </group>
  );
};

export type GasProps = {
  f: number;
  drawer?: number;            // 0..1 the till drawer open
  cctv?: boolean;             // live picture on the counter monitor
  freeze?: number; zoom?: number; monitorYaw?: number;
  pump?: number;              // the near pump's display value
  car?: boolean; carDoor?: number;
};
/** the whole gas station (static set + moving parts + surroundings) */
export const GasSet: React.FC<GasProps> = ({ f, drawer = 0, cctv = true, freeze = 0, zoom = 0, monitorYaw = 0, pump = 10, car = true, carDoor = 0 }) => {
  const parts = useMemo(() => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]), []);
  const M = mats();
  return (
    <group>
      {parts.map(([k, g]) => (
        <mesh key={k} geometry={g} material={M[k] ?? M.curb} castShadow={!["glass", "pad", "tile", "ceil", "goods"].includes(k)} receiveShadow={k !== "glass"} frustumCulled={false} />
      ))}
      <LightPanels />
      <CanopySign />
      <Pylon />
      <OpenSign />
      <Fridge />
      <Till drawer={drawer} />
      <SecCam />
      <GasCctv frame={f} live={cctv} freeze={freeze} zoom={zoom} yaw={monitorYaw} />
      {GAS.pumps.map((x, i) => <Pump key={i} x={x} f={f} value={i === 0 ? pump : 0} nozzleOut={i === 0 && car} />)}
      {car ? (
        <>
          <Car kind="sedan" color="#6e2a26" position={GAS.car.p} yaw={GAS.car.yaw} door={carDoor} dust={0.35} seed={7} />
          <mesh geometry={hoseGeo()} material={X.rubber()} castShadow layers={NOINK} />
          <Bx p={[GAS.car.p[0] - 1.62, 0.86, GAS.car.p[2] + 0.98]} s={[0.06, 0.08, 0.2]} m={X.nozzle()} r={[0.5, 0, 0]} layer={NOINK} />
        </>
      ) : null}
      <Car kind="hatch" color="#4a6a82" position={[-12, 0, 6.5]} yaw={0.1} dust={0.2} seed={21} />
      <Surroundings />
    </group>
  );
};

/** the station's lights. The toon key (LookRig) comes from overhead (the canopy panels) or from `keyFrom` */
export const GasLights: React.FC<{ hero: V3; keyFrom?: V3; inside?: boolean; keyI?: number; shadow?: number; flash?: boolean }> = ({ hero, keyFrom, inside = false, keyI = 0.8, shadow = 7 }) => {
  const L = keyFrom ?? [hero[0] + 0.6, GAS.canopy.y0, hero[2] + 2.0];
  const dir: V3 = [L[0] - hero[0], L[1] - hero[1], L[2] - hero[2]];
  return (
    <>
      <LookRig look="night" sunWorld={dir} target={hero} shadowSize={shadow} keyColor={inside ? "#fff2dc" : "#eef4ff"} keyI={keyI}
        sky="#46506e" ground="#2a2622" fillI={0.5} bg="#0b1220" fog={["#141c30", 30, 230]} />
      <HDRI path="last/hdri/evening_road_01_puresky_1k.hdr" intensity={0.08} />
      {/* under the canopy */}
      {[[-3.8, 1.4], [3.3, 1.4], [-3.8, 5.0], [3.3, 5.0]].map(([x, z], i) => <pointLight key={i} position={[x, GAS.canopy.y0 - 0.25, z]} color="#eef4ff" intensity={14} distance={12} decay={1.6} />)}
      {/* inside the shop */}
      {[[-2.6, -3.6], [1.4, -3.3], [-2.6, -5.8], [1.4, -5.8]].map(([x, z], i) => <pointLight key={`i${i}`} position={[x, S.h - 0.3, z]} color="#fff0d8" intensity={5} distance={7} decay={1.5} />)}
      {/* the fridge glow, the window spill onto the customer */}
      <pointLight position={[-2.9, 1.2, S.z0 + 1.3]} color="#dff0ff" intensity={2.2} distance={4} decay={1.5} />
      <pointLight position={[1.2, 1.9, -2.6]} color="#fff0d8" intensity={2.6} distance={3.2} decay={1.6} />
      {/* lot lamps, the GAS sign spill */}
      {[[9, 10.9], [-13, -3.1], [13, -5.1]].map(([x, z], i) => <pointLight key={`l${i}`} position={[x, 6.1, z]} color="#ffd8a0" intensity={18} distance={16} decay={1.6} />)}
      <pointLight position={[0, 5.0, GAS.canopy.z1 + 0.8]} color="#ff3a4a" intensity={2.5} distance={6} decay={1.6} />
    </>
  );
};
void cyl; void plane;
