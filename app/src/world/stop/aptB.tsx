// What If 15 "Stop Time" (agent B): the hero's ground-floor flat on a rainy day. A re-dressed copy of the idea of world/inv/apartment.tsx (door in the back wall, window on the
// right), built anew so that the door opens on a short corridor and the corridor opens straight onto the wet street: not one step. Metres, y up, floor y = 0.
//   room      x [-3.2, 2.3], z [-3.2, 3.2], ceiling 2.7; the front door in the back wall at APT.door, hinged on its right edge (seen from inside), swinging into the room
//   window    in the right wall, z APT.win.z, sill 0.5 m: low enough to climb over; two casements, `win` 0..1 swings them out
//   corridor  behind the door, z [-5.6, -3.3]; the street entrance in its end wall (APT.ent), open
//   outside   wet pavement on two sides of the corner, the road, houses, black cars, rain
import React, { useMemo } from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { Inst, rng, setInst, V3 } from "../usb/kitB";
import { Parts, PartsB, box, canvasTex, cyl, glow, plane, rbox, std } from "../death/kitB";
import { SANS, useTownFonts } from "../ten/townKit";
import { Car } from "../last/cars";
import { mtx } from "../vault/props";
import { Couch } from "../midnight/loot";

export const APT = { x0: -3.2, x1: 2.3, z0: -3.2, z1: 3.2, h: 2.7, door: { x: 0.2, w: 0.95, h: 2.1 }, win: { z: [-1.9, 0.3] as [number, number], y: [0.5, 2.3] as [number, number] }, hall: { x0: -1.2, x1: 1.75, z: -5.6 }, ent: { x: [0.4, 1.5] as [number, number], h: 2.3 } };
const W = 0.12, TAU = Math.PI * 2;

// ---------------------------------------------------------------- textures (painted, nothing readable but 1A)
const floorT = () => canvasTex("v15oak", 1024, 1024, (g) => { const r = rng(4), w = 1024 / 7; for (let i = 0; i < 7; i++) { let y = -r() * 300; while (y < 1024) { const h = 260 + r() * 260, c = 132 + r() * 34; g.fillStyle = `rgb(${c},${c * 0.74},${c * 0.5})`; g.fillRect(i * w, y, w, h); g.strokeStyle = "rgba(60,36,20,.16)"; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const x = i * w + 12 + k * 22 + r() * 8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 7, y + h * 0.3, x - 7, y + h * 0.7, x + 3, y + h); g.stroke(); } g.fillStyle = "rgba(48,28,16,.6)"; g.fillRect(i * w, y, w, 4); y += h; } g.fillStyle = "rgba(48,28,16,.6)"; g.fillRect(i * w, 0, 4, 1024); } }, [0.62, 0.62]);
const tileT = () => canvasTex("v15hallTile", 512, 512, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = (i + (i >> 1)) % 2 ? "#d9d2c0" : "#7d8f93"; g.fillRect((i % 2) * 256, (i >> 1) * 256, 256, 256); } const r = rng(8); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,40,50"},.06)`; g.fillRect(r() * 512, r() * 512, 3 + r() * 24, 3); } g.strokeStyle = "rgba(60,60,64,.7)"; g.lineWidth = 5; for (const x of [0, 256]) for (const y of [0, 256]) g.strokeRect(x, y, 256, 256); }, [1.5, 1.5]);
const rugT = () => canvasTex("v15rug", 512, 512, (g) => { g.fillStyle = "#e9dfc8"; g.fillRect(0, 0, 512, 512); const c = ["#4d7f8f", "#e0a94a", "#8d5a78"]; for (let i = 0; i < 7; i++) { g.strokeStyle = c[i % 3]; g.lineWidth = 22; g.beginPath(); for (let x = -20; x <= 540; x += 40) { const y = 44 + i * 72 + (((x / 40) | 0) % 2 ? 18 : -18); x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } const r = rng(2); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(30,20,10,${0.07 * r()})`; g.fillRect(r() * 512, r() * 512, 3, 3); } });
const posterT = (k: number) => canvasTex(`v15poster${k}`, 300, 400, (g) => { const P = [["#f3ead4", "#e0694a", "#2f6f8f", "#e8b84a"], ["#27466b", "#f0c25a", "#e07a5a", "#f3ead4"], ["#e8d9b8", "#4d8a6a", "#c85a4a", "#2b3a5a"]][k]; g.fillStyle = P[0]; g.fillRect(0, 0, 300, 400); if (k === 0) { g.fillStyle = P[1]; g.beginPath(); g.arc(150, 150, 78, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? P[2] : P[3]; g.beginPath(); g.moveTo(0, 260 + i * 36); g.quadraticCurveTo(80, 216 + i * 36, 150, 256 + i * 36); g.quadraticCurveTo(230, 300 + i * 36, 300, 250 + i * 36); g.lineTo(300, 400); g.lineTo(0, 400); g.fill(); } } else if (k === 1) { g.fillStyle = P[1]; g.beginPath(); g.arc(200, 100, 44, 0, 7); g.fill(); g.fillStyle = P[2]; g.beginPath(); g.moveTo(20, 330); g.lineTo(120, 150); g.lineTo(200, 330); g.fill(); g.fillStyle = P[3]; g.beginPath(); g.moveTo(120, 330); g.lineTo(200, 210); g.lineTo(280, 330); g.fill(); } else { g.fillStyle = P[1]; g.fillRect(120, 170, 60, 170); for (const [x, y] of [[90, 130], [210, 130], [150, 80], [110, 190], [190, 190]]) { g.beginPath(); g.ellipse(x, y, 52, 30, (x - 150) / 90, 0, 7); g.fill(); } g.fillStyle = P[2]; g.fillRect(90, 300, 120, 60); } g.strokeStyle = "#fdf7ea"; g.lineWidth = 16; g.strokeRect(8, 8, 284, 384); });
const FACADE = [["#a8604a", "#d8c7a6"], ["#8b9a9c", "#e6e0d2"], ["#c2a071", "#f0e6d0"], ["#6f7f93", "#dcdcd6"], ["#b27d62", "#e9dcc4"]];
/** a row of old town houses under a grey sky: walls, windows with sills and frames, shop fronts below (no letters) */
const housesT = (k: number) => canvasTex(`v15houses${k}`, 2048, 1024, (g) => {
  const r = rng(31 + k), sky = g.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, "#a9b6c2"); sky.addColorStop(1, "#cfd8de"); g.fillStyle = sky; g.fillRect(0, 0, 2048, 1024); let x = -30, i = k;
  while (x < 2048) { const w = 330 + r() * 130, top = 90 + r() * 150, [wall, trim] = FACADE[i++ % 5]; g.fillStyle = wall; g.fillRect(x, top, w, 1024 - top); g.fillStyle = "rgba(20,26,40,.13)"; for (let y = top + 8; y < 700; y += 14) g.fillRect(x, y, w, 2); g.fillStyle = trim; g.fillRect(x - 6, top - 16, w + 12, 28); g.fillRect(x, 690, w, 22); const n = 3, dx = w / n;
    for (let y = top + 60; y < 600; y += 160) for (let j = 0; j < n; j++) { const wx = x + dx * (j + 0.5) - 32; g.fillStyle = trim; g.fillRect(wx - 9, y - 9, 82, 124); g.fillStyle = r() < 0.24 ? "#f4cd86" : "#46566a"; g.fillRect(wx, y, 64, 104); g.fillStyle = "rgba(210,226,240,.35)"; g.beginPath(); g.moveTo(wx, y); g.lineTo(wx + 40, y); g.lineTo(wx, y + 60); g.fill(); g.fillStyle = trim; g.fillRect(wx + 29, y, 6, 104); g.fillRect(wx, y + 48, 64, 6); g.fillRect(wx - 14, y + 112, 92, 12); }
    g.fillStyle = "#39434e"; g.fillRect(x + 16, 722, w - 32, 302); g.fillStyle = r() < 0.5 ? "#f2c983" : "#7e96a6"; g.fillRect(x + 30, 770, w * 0.55, 190); g.fillStyle = "#59422f"; g.fillRect(x + w * 0.68, 752, w * 0.22, 272); const aw = ["#a8443a", "#2f6f6a", "#c79a3a", "#4a5f8f"][i % 4]; for (let q = 0; q < 8; q++) { g.fillStyle = q % 2 ? "#efe7d6" : aw; g.beginPath(); const a = x + 12 + (q * (w - 24)) / 8; g.moveTo(a, 716); g.lineTo(a + (w - 24) / 8 + 1, 716); g.lineTo(a + (w - 24) / 8 + 1, 768); g.lineTo(a, 768); g.fill(); } g.fillStyle = "rgba(20,22,34,.5)"; g.fillRect(x + w - 5, top, 5, 1024); x += w; }
});
const wetT = () => canvasTex("v15wet", 1024, 1024, (g) => { g.fillStyle = "#59626e"; g.fillRect(0, 0, 1024, 1024); const r = rng(77); for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v > 0.5 ? "rgba(190,206,220,.09)" : "rgba(16,20,30,.13)"; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 5, 2 + r() * 4); } for (let i = 0; i < 15; i++) { const x = 90 + r() * 840, y = 90 + r() * 840, a = 40 + r() * 80, b = 22 + r() * 40; const q = g.createRadialGradient(0, 0, 4, 0, 0, 1); void q; g.fillStyle = "rgba(186,204,220,.62)"; g.beginPath(); g.ellipse(x, y, a, b, r() * 3, 0, 7); g.fill(); g.fillStyle = "rgba(226,236,244,.5)"; g.beginPath(); g.ellipse(x - a * 0.2, y - b * 0.2, a * 0.5, b * 0.34, 0.2, 0, 7); g.fill(); } }, [3, 3]);
const slabT = () => canvasTex("v15slab", 512, 512, (g) => { g.fillStyle = "#98a0a5"; g.fillRect(0, 0, 512, 512); const r = rng(14); for (let i = 0; i < 3500; i++) { g.fillStyle = r() > 0.5 ? "rgba(230,238,244,.12)" : "rgba(40,48,60,.12)"; g.fillRect(r() * 512, r() * 512, 3 + r() * 6, 3); } g.fillStyle = "rgba(210,224,236,.5)"; g.beginPath(); g.ellipse(300, 210, 120, 50, 0.3, 0, 7); g.fill(); g.strokeStyle = "rgba(52,58,70,.8)"; g.lineWidth = 7; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke(); }, [1, 1]);
const plateT = () => canvasTex("v15plate1A", 256, 192, (g) => { g.fillStyle = "#26334d"; g.fillRect(0, 0, 256, 192); g.strokeStyle = "#f0d48a"; g.lineWidth = 12; g.strokeRect(14, 14, 228, 164); g.fillStyle = "#fff6dc"; g.font = `900 134px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1A", 128, 102); });
const matT = () => canvasTex("v15mat", 256, 160, (g) => { g.fillStyle = "#7a5a3a"; g.fillRect(0, 0, 256, 160); const r = rng(5); for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? "rgba(30,18,8,.25)" : "rgba(230,190,130,.2)"; g.fillRect(r() * 256, r() * 160, 2, 6); } g.strokeStyle = "#2f2418"; g.lineWidth = 9; g.strokeRect(13, 13, 230, 134); });

// ---------------------------------------------------------------- the fixed parts
const build = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, h, door: d, win, hall, ent } = APT, dl = d.x - d.w / 2, dr = d.x + d.w / 2;
  // room shell
  box(P, "floor", [x0, x1], [-0.1, 0], [z0, z1]);
  box(P, "wall", [x0 - W, x0], [0, h], [z0 - W, z1 + W]); box(P, "wall", [x0, x1], [0, h], [z1, z1 + W]);
  box(P, "wallB", [x0, dl], [0, h], [z0 - W, z0]); box(P, "wallB", [dr, x1], [0, h], [z0 - W, z0]); box(P, "wallB", [dl, dr], [d.h, h], [z0 - W, z0]);
  box(P, "wallR", [x1, x1 + 0.2], [0, h], [z0 - W, win.z[0]]); box(P, "wallR", [x1, x1 + 0.2], [0, h], [win.z[1], z1 + W]); box(P, "wallR", [x1, x1 + 0.2], [0, win.y[0]], win.z); box(P, "wallR", [x1, x1 + 0.2], [win.y[1], h], win.z);
  box(P, "ceil", [x0, x1], [h, h + 0.1], [z0, z1]);
  // skirting, picture rail
  for (const [a, b] of [[x0, dl - 0.08], [dr + 0.08, x1]] as [number, number][]) { box(P, "trim", [a, b], [0, 0.12], [z0 - 0.01, z0 + 0.022]); box(P, "trim", [a, b], [2.28, 2.33], [z0 - 0.01, z0 + 0.02]); }
  box(P, "trim", [x0 - 0.01, x0 + 0.022], [0, 0.12], [z0 + 0.02, z1]); box(P, "trim", [x1 - 0.022, x1 + 0.01], [0, 0.12], [z0 + 0.02, z1]);
  // door frame
  for (const s of [-1, 1]) { const x = d.x + s * (d.w / 2 + 0.045); box(P, "trim", [x - 0.05, x + 0.05], [0, d.h + 0.09], [z0 - W - 0.02, z0 + 0.03]); }
  box(P, "trim", [dl - 0.092, dr + 0.092], [d.h, d.h + 0.095], [z0 - W - 0.024, z0 + 0.034]);
  // window frame, a deep sill, curtains and their rod
  const [wa, wb] = win.z, [ya, yb] = win.y;
  box(P, "trim", [x1 - 0.17, x1 + 0.24], [ya - 0.045, ya + 0.004], [wa - 0.1, wb + 0.1]);
  box(P, "trim", [x1 - 0.03, x1 + 0.22], [yb - 0.004, yb + 0.08], [wa - 0.08, wb + 0.08]);
  for (const z of [wa, wb]) { const q = z === wa ? -1 : 1; box(P, "trim", [x1 - 0.026, x1 + 0.216], [ya, yb], [Math.min(z - q * 0.004, z + q * 0.08), Math.max(z - q * 0.004, z + q * 0.08)]); }
  cyl(P, "metal", [x1 - 0.13, 2.47, wa - 0.45], 0.014, 0.014, wb - wa + 0.9, 10, [Math.PI / 2, 0, 0]);
  for (const [a, b] of [[wa - 0.42, wa - 0.08], [wb + 0.08, wb + 0.42]] as [number, number][]) for (let i = 0; i < 5; i++) { const z = a + ((i + 0.5) * (b - a)) / 5; cyl(P, "curtain", [x1 - 0.13 - 0.016 * (i % 2), 0.12, z], 0.05, 0.04, 2.36, 10); }
  // the rug and the coffee table with his empty cup and a remote
  plane(P, "rug", [-0.7, 0.006, 1.75], 2.5, 1.7, [-Math.PI / 2, 0, 0]);
  rbox(P, "wood", [-0.75, 0.38, 1.95], [1.05, 0.05, 0.52], 0.02); for (const x of [-1.2, -0.3]) for (const z of [1.75, 2.15]) cyl(P, "woodD", [x, 0, z], 0.018, 0.026, 0.37, 10);
  cyl(P, "mug", [-0.98, 0.405, 1.9], 0.034, 0.042, 0.095, 24); rbox(P, "book2", [-0.55, 0.42, 1.98], [0.25, 0.034, 0.18], 0.006, 0.3); rbox(P, "book1", [-0.54, 0.452, 1.97], [0.22, 0.03, 0.16], 0.006, -0.1);
  // left wall: a bookshelf with a plant; a floor lamp between the sofa and the shelf
  box(P, "woodD", [x0 - 0.01, x0 + 0.34], [0, 1.95], [-0.6, -0.56]); box(P, "woodD", [x0 - 0.01, x0 + 0.34], [0, 1.95], [0.86, 0.9]); box(P, "woodD", [x0 - 0.01, x0 + 0.02], [0.02, 1.93], [-0.58, 0.88]);
  { const r = rng(17); for (let s = 0; s < 5; s++) { const y = 0.06 + s * 0.46; box(P, "wood", [x0, x0 + 0.335], [y - 0.03, y], [-0.575, 0.875]); if (s < 4) { let z = -0.52; while (z < 0.72) { const w = 0.035 + r() * 0.04, hh = 0.22 + r() * 0.15; if (r() > 0.12) box(P, `book${Math.floor(r() * 5)}`, [x0 + 0.05, x0 + 0.28], [y - 0.004, y + hh], [z, z + w]); z += w + 0.005; } } } }
  cyl(P, "pot", [x0 + 0.17, 1.899, 0.1], 0.06, 0.085, 0.13, 20); for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(0.1, 10, 7); g.scale(0.5, 1.15, 0.24); g.rotateZ(0.5 + (i % 3) * 0.2); g.rotateY((i / 7) * TAU); g.translate(x0 + 0.17 + 0.07 * Math.cos((i / 7) * TAU), 2.12 + 0.03 * (i % 2), 0.1 - 0.07 * Math.sin((i / 7) * TAU)); (P.leaf ??= []).push(g.toNonIndexed()); }
  cyl(P, "metal", [-2.35, 0, -1.35], 0.15, 0.15, 0.025, 28); cyl(P, "metal", [-2.35, 0.02, -1.35], 0.013, 0.013, 1.5, 10); cyl(P, "shade", [-2.35, 1.42, -1.35], 0.2, 0.13, 0.27, 28);
  // by the door: a shelf with keys, hooks with a jacket and an umbrella, a mat inside
  rbox(P, "wood", [-0.95, 1.52, z0 + 0.03], [0.9, 0.09, 0.05], 0.012); for (const x of [-1.25, -0.95, -0.65]) cyl(P, "metal", [x, 1.5, z0 + 0.05], 0.011, 0.011, 0.07, 8, [Math.PI / 2, 0, 0]);
  rbox(P, "jacket", [-1.25, 1.12, z0 + 0.13], [0.4, 0.74, 0.14], 0.066); rbox(P, "jacket", [-1.48, 1.08, z0 + 0.12], [0.12, 0.6, 0.11], 0.05); rbox(P, "jacket", [-1.02, 1.08, z0 + 0.12], [0.12, 0.6, 0.11], 0.05); cyl(P, "scarf", [-0.65, 0.78, z0 + 0.1], 0.05, 0.035, 0.72, 12);
  box(P, "woodD", [-1.55, -0.55], [0.3, 0.34], [z0 - 0.01, z0 + 0.3]); for (const x of [-1.5, -0.6]) box(P, "woodD", [x - 0.02, x + 0.02], [0, 0.31], [z0 + 0.01, z0 + 0.28]); for (const x of [-1.3, -0.98]) for (const k of [0, 1]) rbox(P, k ? "sole" : "shoe", [x, k ? 0.352 : 0.395, z0 + 0.15], [0.1, k ? 0.03 : 0.085, 0.26], k ? 0.012 : 0.035); for (const x of [-1.17, -0.85]) for (const k of [0, 1]) rbox(P, k ? "sole" : "shoe", [x, k ? 0.352 : 0.395, z0 + 0.15], [0.1, k ? 0.03 : 0.085, 0.26], k ? 0.012 : 0.035);
  // right of the door: a low chest with a table lamp
  rbox(P, "wood", [1.55, 0.4, z0 + 0.24], [0.95, 0.76, 0.42], 0.02); for (const y of [0.22, 0.56]) { rbox(P, "woodL", [1.55, y, z0 + 0.455], [0.86, 0.29, 0.02], 0.008); cyl(P, "metal", [1.55, y, z0 + 0.46], 0.016, 0.02, 0.03, 12, [Math.PI / 2, 0, 0]); }
  cyl(P, "pot", [1.8, 0.779, z0 + 0.22], 0.075, 0.05, 0.22, 24); cyl(P, "shade", [1.8, 1.0, z0 + 0.22], 0.15, 0.1, 0.2, 28); rbox(P, "book3", [1.4, 0.8, z0 + 0.24], [0.2, 0.04, 0.26], 0.006, 0.2);
  // corridor: tiled floor, two-tone walls, mail boxes, a lamp; the entrance at its end, everything on one level
  box(P, "hallFloor", [hall.x0, hall.x1], [-0.1, 0.0], [hall.z - 0.2, z0 - W]); box(P, "hallFloor", [dl, dr], [-0.1, 0.0008], [z0 - W - 0.02, z0 + 0.001]);
  for (const [a, b] of [[hall.x0 - 0.1, hall.x0], [hall.x1, hall.x1 + 0.1]] as [number, number][]) { box(P, "hall", [a, b], [1.2, h], [hall.z - 0.2, z0 - W]); box(P, "hallLow", [a, b], [0, 1.2], [hall.z - 0.2, z0 - W]); }
  for (const [a, b] of [[hall.x0, dl - 0.02], [dr + 0.02, hall.x1]] as [number, number][]) { box(P, "hall", [a, b], [1.2, h], [z0 - W - 0.02, z0 - W + 0.01]); box(P, "hallLow", [a, b], [0, 1.2], [z0 - W - 0.02, z0 - W + 0.01]); }
  box(P, "hall", [dl - 0.03, dr + 0.03], [d.h + 0.05, h], [z0 - W - 0.018, z0 - W + 0.01]);
  const [ea, eb] = ent.x; for (const [a, b] of [[hall.x0, ea], [eb, hall.x1]] as [number, number][]) { box(P, "hall", [a, b], [1.2, h], [hall.z - 0.2, hall.z]); box(P, "hallLow", [a, b], [0, 1.2], [hall.z - 0.2, hall.z]); } box(P, "hall", [ea, eb], [ent.h, h], [hall.z - 0.2, hall.z]);
  box(P, "rail", [hall.x0, ea - 0.07], [1.17, 1.23], [hall.z - 0.01, hall.z + 0.02]); box(P, "rail", [hall.x0 - 0.01, hall.x0 + 0.02], [1.17, 1.23], [hall.z, z0 - W - 0.02]); box(P, "rail", [hall.x1 - 0.02, hall.x1 + 0.01], [1.17, 1.23], [hall.z, z0 - W - 0.02]);
  for (const s of [-1, 1]) { const x = s < 0 ? ea : eb; box(P, "entTrim", [Math.min(x, x + s * 0.08) - 0.004, Math.max(x, x + s * 0.08) + 0.004], [0, ent.h + 0.08], [hall.z - 0.23, hall.z + 0.03]); } box(P, "entTrim", [ea - 0.09, eb + 0.09], [ent.h - 0.004, ent.h + 0.09], [hall.z - 0.234, hall.z + 0.034]);
  box(P, "hallCeil", [hall.x0, hall.x1], [h, h + 0.1], [hall.z - 0.2, z0 - W]); cyl(P, "bulb", [0.2, h - 0.12, -4.5], 0.17, 0.12, 0.1, 24);
  // the street door stands open against the corridor's right wall
  box(P, "entDoor", [hall.x1 - 0.12, hall.x1 - 0.07], [0.02, ent.h - 0.02], [hall.z + 0.12, hall.z + 1.16]); box(P, "entGlass", [hall.x1 - 0.13, hall.x1 - 0.06], [1.0, 2.05], [hall.z + 0.3, hall.z + 0.98]);
  // mail boxes on the end wall, left of the entrance
  for (let i = 0; i < 6; i++) { const x = -0.78 + (i % 3) * 0.33, y = 1.42 + Math.floor(i / 3) * 0.36; rbox(P, "mail", [x, y + 0.03, hall.z + 0.05], [0.31, 0.335, 0.11], 0.012); box(P, "mailSlot", [x - 0.1, x + 0.1], [y + 0.11, y + 0.13], [hall.z + 0.1, hall.z + 0.112]); cyl(P, "metal", [x + 0.1, y - 0.04, hall.z + 0.1], 0.012, 0.012, 0.014, 10, [Math.PI / 2, 0, 0]); }
  // his mat outside the door, a corridor plant
  plane(P, "mat", [d.x, 0.007, z0 - W - 0.42], 0.86, 0.52, [-Math.PI / 2, 0, 0]);
  cyl(P, "pot", [-0.9, 0, -3.72], 0.13, 0.17, 0.3, 24); for (let i = 0; i < 11; i++) { const g = new THREE.SphereGeometry(0.24, 10, 7); g.scale(0.28, 1.25, 0.1); g.translate(0, 0.24, 0); g.rotateZ(0.25 + (i % 3) * 0.22); g.rotateY((i / 11) * TAU * 2.6); g.translate(-0.9, 0.36, -3.72); (P.leaf ??= []).push(g.toNonIndexed()); }
  return P;
};
/** outside: the wet corner: pavements on both sides, the road, two rows of houses */
const buildOut = (): Parts => {
  const P: Parts = {}, xe = APT.x1 + 0.2, ze = APT.hall.z - 0.2;
  box(P, "road", [-26, 24], [-0.5, -0.14], [-34, 20], 6);
  box(P, "slab", [-26, xe + 2.6], [-0.4, -0.005], [ze - 2.7, ze], 1.5); box(P, "slab", [xe, xe + 2.6], [-0.4, -0.005], [ze, 20], 1.5);
  box(P, "curb", [-26, xe + 2.78], [-0.4, 0.0], [ze - 2.88, ze - 2.7], 1.5); box(P, "curb", [xe + 2.6, xe + 2.78], [-0.4, 0.0], [ze - 2.7, 20], 1.5);
  box(P, "slab", [-26, 24], [-0.4, -0.01], [-20.4, -17], 1.5); box(P, "slab", [13.4, 16], [-0.4, -0.012], [-17, 20], 1.5);
  box(P, "wallO", [-9, APT.hall.x0 - 0.1], [0, 5], [ze - 0.05, ze + 0.1]); box(P, "wallO", [APT.hall.x1 + 0.1, xe], [0, 5], [ze - 0.05, ze + 0.1]); box(P, "wallO", [xe - 0.05, xe + 0.004], [0, 5], [ze, APT.z0 - W]);
  for (const [x, z] of [[-3.4, ze - 2.35], [xe + 2.25, -3.4], [xe + 2.25, 4.6]] as [number, number][]) { cyl(P, "lamp", [x, 0, z], 0.14, 0.1, 0.5, 16); cyl(P, "lamp", [x, 0.5, z], 0.055, 0.045, 3.2, 12); cyl(P, "lampG", [x, 3.7, z], 0.14, 0.2, 0.42, 16); cyl(P, "lamp", [x, 4.1, z], 0.23, 0.02, 0.2, 16); }
  return P;
};
const M = <T extends THREE.Material>(k: string, f: () => T): T => memo(`v15apt:${k}`, f);
const mats = (): Record<string, THREE.Material> => memo("v15apt:mats", () => ({
  floor: new THREE.MeshStandardMaterial({ map: floorT(), roughness: 0.55 }), wall: std("#a9bdb4", 0.95), wallB: std("#b6c8be", 0.95), wallR: std("#a3b8b0", 0.95), ceil: std("#ece9df", 0.95), trim: std("#f6f1e4", 0.6), metal: std("#3a3632", 0.4, 0.6),
  curtain: std("#e3b04f", 0.95), rug: new THREE.MeshStandardMaterial({ map: rugT(), roughness: 1 }), wood: std("#a9744a", 0.6), woodD: std("#6f4a34", 0.6), woodL: std("#bd8757", 0.55), mug: std("#fbf4e2", 0.35), pot: std("#c66f4c", 0.8), leaf: std("#4c8a4a", 0.8, 0, { side: THREE.DoubleSide }),
  shade: glow("#ffd89a", 1.25), bulb: glow("#fff2d6", 1.7), book0: std("#b5503c", 0.8), book1: std("#2f6f86", 0.8), book2: std("#e0b04a", 0.8), book3: std("#efe5cf", 0.8), book4: std("#5d4a78", 0.8), jacket: std("#3f5f86", 0.95), scarf: std("#d9a33f", 0.95), shoe: std("#5a4638", 0.8), sole: std("#efe5cf", 0.8),
  hall: std("#e8dcbf", 0.92), hallLow: std("#7f9a96", 0.8), rail: std("#5f4634", 0.6), hallFloor: new THREE.MeshStandardMaterial({ map: tileT(), roughness: 0.35 }), hallCeil: std("#efe9da", 0.95), entTrim: std("#5f4634", 0.6), entDoor: std("#7d4a35", 0.55), entGlass: std("#c9dbe6", 0.15, 0.1), mail: std("#9aa7ad", 0.4, 0.45), mailSlot: std("#2b3036", 0.6), mat: new THREE.MeshStandardMaterial({ map: matT(), roughness: 1 }),
}));
const outMats = (): Record<string, THREE.Material> => memo("v15apt:out", () => ({ road: new THREE.MeshStandardMaterial({ map: wetT(), roughness: 0.3, metalness: 0.1 }), slab: new THREE.MeshStandardMaterial({ map: slabT(), roughness: 0.38 }), curb: std("#aab1b4", 0.6), wallO: std("#a87a62", 0.9), lamp: std("#2c3236", 0.5, 0.4), lampG: glow("#ffe3a8", 1.1) }));

/** the front door leaf. open 0..1, `shake` moves it in its frame by a few mm; "1A" on the outside */
const Leaf: React.FC<{ open: number; shake: number }> = ({ open, shake }) => {
  const { w, h, x } = APT.door, paint = M("leaf", () => std("#c9503f", 0.5)), pan = M("leafP", () => std("#b34436", 0.5)), br = M("brass", () => std("#d8ab4a", 0.3, 0.75));
  return (
    <group position={[x + w / 2 - 0.006, 0, APT.z0 - 0.05 + 0.02 * shake]} rotation={[0, open * 1.62 + 0.012 * shake, 0]}>
      <mesh position={[-w / 2 + 0.006, h / 2 + 0.004, 0]} material={paint} castShadow receiveShadow layers={NOINK}><boxGeometry args={[w - 0.02, h - 0.02, 0.046]} /></mesh>
      {[1, -1].map((s) => [0.29, 0.72].map((k) => <mesh key={s + ":" + k} position={[-w / 2 + 0.006, h * k, s * 0.027]} material={pan} layers={NOINK} receiveShadow><boxGeometry args={[w * 0.68, h * (k < 0.5 ? 0.32 : 0.36), 0.014]} /></mesh>))}
      {[1, -1].map((s) => <React.Fragment key={s}><mesh position={[-w + 0.09, 1.0, s * 0.03]} material={br} layers={NOINK}><boxGeometry args={[0.05, 0.17, 0.016]} /></mesh><mesh position={[-w + 0.09, 1.01, s * 0.075]} material={br} layers={NOINK} castShadow><sphereGeometry args={[0.031, 18, 14]} /></mesh></React.Fragment>)}
      <mesh position={[-w + 0.09, 1.22, 0.034]} rotation={[Math.PI / 2, 0, 0]} material={br} layers={NOINK}><cylinderGeometry args={[0.022, 0.022, 0.03, 18]} /></mesh>
      <mesh position={[-w / 2 + 0.006, 1.64, -0.049]} rotation={[0, Math.PI, 0]} material={M("plate", () => new THREE.MeshStandardMaterial({ map: plateT(), roughness: 0.4 }))} layers={NOINK}><planeGeometry args={[0.27, 0.2]} /></mesh>
      <mesh position={[-w / 2 + 0.006, 1.64, -0.039]} material={br} layers={NOINK}><boxGeometry args={[0.285, 0.215, 0.007]} /></mesh>
    </group>);
};
/** the two casements of the window; win 0 = shut, 1 = swung out */
const Casements: React.FC<{ win: number }> = ({ win }) => {
  const [za, zb] = APT.win.z, [ya, yb] = APT.win.y, L = (zb - za) / 2, H = yb - ya, fr = M("cas", () => std("#f6f1e4", 0.6)), gl = M("casG", () => new THREE.MeshPhysicalMaterial({ color: "#dcebf5", roughness: 0.05, transparent: true, opacity: 0.13, depthWrite: false }));
  return <>{[0, 1].map((i) => { const s = i ? -1 : 1; return (
    <group key={i} position={[APT.x1 + 0.12, ya, i ? zb - 0.004 : za + 0.004]} rotation={[0, s * win * 1.9, 0]}>
      {[0.03, L - 0.034].map((z) => <mesh key={z} position={[0, H / 2, s * z]} material={fr} layers={NOINK} castShadow><boxGeometry args={[0.045, H - 0.012, 0.055]} /></mesh>)}
      {[0.035, H * 0.62, H - 0.035].map((y) => <mesh key={y} position={[0, y, (s * L) / 2]} material={fr} layers={NOINK}><boxGeometry args={[0.04, y > H * 0.6 && y < H * 0.7 ? 0.035 : 0.055, L - 0.07]} /></mesh>)}
      <mesh position={[0, H / 2, (s * L) / 2]} rotation={[0, Math.PI / 2, 0]} material={gl} layers={NOINK} renderOrder={5}><planeGeometry args={[L - 0.09, H - 0.08]} /></mesh>
    </group>); })}</>;
};

// ---------------------------------------------------------------- rain that can stand still
const N = 900;
/** falling drops in fixed boxes [centre, half size]; w = WORLD frame, still 0..1 = the drops hang as round beads */
export const RainB: React.FC<{ w: number; still?: number; boxes: [V3, V3][]; n?: number; size?: number }> = ({ w, still = 0, boxes, n = N, size = 1 }) => {
  const g = memo("v15dropG", () => new THREE.SphereGeometry(0.011, 10, 8)), m = memo("v15dropM", () => new THREE.MeshBasicMaterial({ color: "#eaf4fb", transparent: true, opacity: 0.85 })), t = w / 30;
  return <Inst geo={g} mat={m} count={n} fill={(im) => { const r = rng(60); for (let i = 0; i < n; i++) { const [c, h] = boxes[i % boxes.length], a = r(), b = r(), d = r(), v = 7.6 + 2 * r(), y = (((b * 2 * h[1] - v * t) % (2 * h[1])) + 2 * h[1]) % (2 * h[1]), k = (0.7 + 0.7 * r()) * size; setInst(im, i, [c[0] + (a * 2 - 1) * h[0], c[1] - h[1] + y, c[2] + (d * 2 - 1) * h[2]], [0, 0, 0], [k * (0.42 + 0.68 * still), k * (9 - 7.8 * still), k * (0.42 + 0.68 * still)]); } }} />;
};
export const RAIN_BOXES: [V3, V3][] = [[[4.2, 1.6, -0.8], [1.5, 2.2, 3]], [[1.0, 1.6, -7.6], [2.2, 2.2, 1.6]], [[7.5, 2.4, -1], [2, 3, 5]], [[1.5, 2.4, -11], [4, 3, 2]]];

/** everything: `door` 0..1, `shake` -1..1 (a knock), `win` 0..1, `w` world frame, `still` 0..1, `out` the street */
export const Apt: React.FC<{ door?: number; shake?: number; win?: number; w: number; still?: number; target: V3; size?: number; feet?: number; sofa?: boolean; key2?: V3; keyI?: number }> = ({ door = 0, shake = 0, win = 0, w, still = 0, target, size = 5, feet = 0, sofa = true, key2 = [0.72, 0.62, 0.3], keyI = 2.0 }) => {
  const font = useTownFonts(), hm = useMemo(() => ({ a: new THREE.MeshBasicMaterial(), b: new THREE.MeshBasicMaterial() }), []);
  if (!font) return null;
  hm.a.map = housesT(0); hm.b.map = housesT(3); hm.a.color.setScalar(0.92); hm.b.color.setScalar(0.92);
  return (<>
    <LookRig look="bank" background sunWorld={key2} target={target} shadowSize={size} keyColor="#e9f0f6" keyI={keyI} sky="#d3dfe8" ground="#8b8176" fillI={1.35} bg="#c4d0d8" fog={["#c4d0d8", 16, 60]} envI={0.3} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.25} rotation={40} />
    <PartsB id="v15apt" build={build} mats={mats()} noCast={["wall", "wallB", "wallR", "ceil", "hall", "hallLow", "hallCeil", "floor", "hallFloor", "rug", "mat", "shade", "bulb", "trim", "entTrim", "entDoor", "entGlass"]} noShadow={["shade", "bulb"]} />
    <PartsB id="v15aptOut" build={buildOut} mats={outMats()} noCast={["road", "slab", "curb", "wallO", "lampG"]} noShadow={["lampG"]} />
    {sofa ? <Couch matrix={mtx([-0.48, 0, 0.55])} color="#4d7f96" pillow="#f0c25a" /> : null}
    <Leaf open={door} shake={shake} /><Casements win={win} />
    {[[0, [-2.0, 1.62, APT.z0 + 0.03], 0], [1, [1.35, 1.72, APT.z0 + 0.03], 0], [2, [APT.x0 + 0.03, 1.6, 1.9], 1]].map(([k, p, r]) => <group key={k as number} position={p as V3} rotation={[0, r ? Math.PI / 2 : 0, 0]}><mesh material={M("frame", () => std("#3d2f28", 0.6))} layers={NOINK} castShadow><boxGeometry args={[0.52, 0.68, 0.03]} /></mesh><mesh position={[0, 0, 0.022]} material={M(`post${k}`, () => new THREE.MeshStandardMaterial({ map: posterT(k as number), roughness: 0.8 }))} layers={NOINK}><planeGeometry args={[0.46, 0.62]} /></mesh></group>)}
    {/* the light from the corridor under the door, and the shadow of two feet in it */}
    {door < 0.02 ? <><mesh position={[APT.door.x, 0.0045, APT.z0 + 0.13]} rotation={[-Math.PI / 2, 0, 0]} material={M("slit", () => new THREE.MeshBasicMaterial({ map: slitT(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))} layers={NOINK}><planeGeometry args={[0.93, 0.34]} /></mesh>{feet > 0 ? [-0.12, 0.12].map((x) => <mesh key={x} position={[APT.door.x + x, 0.0065, APT.z0 + 0.13]} rotation={[-Math.PI / 2, 0, 0]} material={M("slitF", () => new THREE.MeshBasicMaterial({ color: "#5d4632", transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))} layers={NOINK}><planeGeometry args={[0.1, 0.32]} /></mesh>) : null}</> : null}
    <mesh position={[-1, 5.6, -20.4]} material={hm.a} layers={NOINK}><planeGeometry args={[46, 12]} /></mesh>
    <mesh position={[16, 5.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={hm.b} layers={NOINK}><planeGeometry args={[46, 12]} /></mesh>
    <Car kind="sedan" color="#2b2f37" position={[4.35, -0.14, -10.0]} yaw={-Math.PI / 2} seed={4} /><Car kind="van" color="#2b2f37" position={[-3.4, -0.14, -10.0]} yaw={-Math.PI / 2} seed={5} /><Car kind="sedan" color="#2b2f37" position={[6.3, -0.14, 1.9]} yaw={0} seed={6} />
    <RainB w={w} still={still} boxes={RAIN_BOXES} />
    <pointLight position={[-2.35, 1.5, -1.35]} color="#ffcf92" intensity={3.2} distance={5} decay={2} /><pointLight position={[1.8, 1.15, -2.9]} color="#ffcf92" intensity={1.6} distance={3.2} decay={2} />
    <pointLight position={[0.2, 2.35, -4.5]} color="#fff0d0" intensity={3.4} distance={5} decay={2} />
    <pointLight position={[1.9, 1.7, -0.8]} color="#dcebf8" intensity={3} distance={5} decay={2} />
  </>);
};
const slitT = () => canvasTex("v15slit", 64, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, "rgba(255,238,196,.95)"); q.addColorStop(1, "rgba(255,228,170,0)"); g.clearRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
