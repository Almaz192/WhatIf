// What If 17 "Un-rob a Bank" (home shots): the hero's flat at night. Metres, y up, floor y = 0; the couch faces +z, the camera looks -z or (his own view) +z.
//   back wall z = HR.z0 with a big window (the city at night), a poster, a wall shelf; a console behind the couch with the warm table lamp and a plant
//   coffee table HR.table with everything on it from ONE layout (TABLE): the bag, the bundles, the pizza box, a can, the phone
//   opposite wall z = HR.z1: a television on a low console (seen only when we look with his eyes)
// <HomeRoom key.../> = room + light. Pure functions of the frame, everything built once per page (memo).
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { rng, V3 } from "../usb/kitB";
import { Parts, PartsB, box, canvasTex, cyl, glow, plane, rbox, std } from "../death/kitB";
import { mtx } from "../vault/props";
import { SANS, useTownFonts } from "../ten/townKit";
import { Couch, Tv } from "../midnight/loot";
import { Blob } from "../vault/extras";

export const HR = { x0: -2.5, x1: 2.4, z0: -2.2, z1: 3.9, h: 2.75, win: { x: [-0.02, 1.5] as [number, number], y: [0.86, 2.36] as [number, number] }, table: { x: [-0.84, 0.84] as [number, number], z: [0.66, 1.25] as [number, number], y: 0.42 }, lamp: [-0.7, 1.2, -0.87] as V3, seat: [-0.12, 0, 0.21] as V3 };
const TAU = Math.PI * 2, W = 0.12;
const M = <T extends THREE.Material>(k: string, f: () => T): T => memo(`v17home:${k}`, f);

// ---------------------------------------------------------------- painted pictures
const floorT = () => canvasTex("v17oak", 1024, 1024, (g) => { const r = rng(4), w = 1024 / 8; for (let i = 0; i < 8; i++) { let y = -r() * 300; while (y < 1024) { const h = 280 + r() * 260, c = 118 + r() * 34; g.fillStyle = `rgb(${c},${c * 0.7},${c * 0.46})`; g.fillRect(i * w, y, w, h); g.strokeStyle = "rgba(50,28,16,.17)"; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const x = i * w + 12 + k * 20 + r() * 8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 9, y + h * 0.3, x - 9, y + h * 0.7, x + 4, y + h); g.stroke(); } g.fillStyle = "rgba(30,16,8,.5)"; g.fillRect(i * w, y, w, 3); y += h; } g.fillStyle = "rgba(30,16,8,.45)"; g.fillRect(i * w, 0, 3, 1024); } });
const rugT = () => canvasTex("v17rug", 1024, 640, (g) => { g.fillStyle = "#27385c"; g.fillRect(0, 0, 1024, 640); g.strokeStyle = "#e8d9b4"; g.lineWidth = 16; g.strokeRect(34, 34, 956, 572); g.lineWidth = 5; g.strokeRect(62, 62, 900, 516); const c = ["#d99a3a", "#b9523c", "#e8d9b4"]; for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) { const x = 122 + i * 98, y = 120 + k * 100, s = 36; g.fillStyle = c[(i + k) % 3]; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.fill(); g.fillStyle = "#27385c"; g.beginPath(); g.moveTo(x, y - 15); g.lineTo(x + 15, y); g.lineTo(x, y + 15); g.lineTo(x - 15, y); g.fill(); } const r = rng(2); for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.09)"; g.fillRect(r() * 1024, r() * 640, 3, 2); } });
/** the poster: a goldfish astronaut on the moon (our own picture, no letters) */
const posterT = () => canvasTex("v17poster", 600, 800, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 800); q.addColorStop(0, "#1d2f63"); q.addColorStop(1, "#7a3f7e"); g.fillStyle = q; g.fillRect(0, 0, 600, 800);
  const r = rng(9); for (let i = 0; i < 46; i++) { g.fillStyle = "#ffeec2"; g.beginPath(); g.arc(r() * 600, r() * 520, 2 + r() * 4, 0, 7); g.fill(); }
  g.fillStyle = "#f3d48a"; g.beginPath(); g.ellipse(300, 860, 460, 250, 0, 0, 7); g.fill(); g.fillStyle = "#d9b264"; for (const [x, y, a] of [[130, 700, 44], [420, 730, 60], [280, 770, 28]]) { g.beginPath(); g.ellipse(x, y, a, a * 0.42, 0, 0, 7); g.fill(); }
  g.fillStyle = "#ff8a3c"; g.beginPath(); g.ellipse(285, 380, 128, 88, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(385, 380); g.lineTo(486, 296); g.lineTo(464, 384); g.lineTo(486, 470); g.fill(); g.fillStyle = "#ffb25e"; g.beginPath(); g.moveTo(250, 300); g.quadraticCurveTo(300, 226, 354, 304); g.fill(); g.beginPath(); g.ellipse(300, 412, 46, 24, 0.4, 0, 7); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(214, 356, 30, 0, 7); g.fill(); g.fillStyle = "#1c1426"; g.beginPath(); g.arc(208, 358, 14, 0, 7); g.fill(); g.strokeStyle = "#1c1426"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.arc(186, 404, 24, 0.1, 1.5); g.stroke();
  g.strokeStyle = "rgba(226,240,255,.95)"; g.lineWidth = 16; g.beginPath(); g.arc(262, 384, 186, 0, 7); g.stroke(); g.fillStyle = "rgba(200,226,255,.13)"; g.fill(); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 13; g.beginPath(); g.arc(262, 384, 150, 3.5, 4.4); g.stroke(); g.fillStyle = "#e8edf6"; g.fillRect(172, 548, 184, 40); g.fillStyle = "#d8483a"; g.fillRect(250, 556, 28, 24);
});
/** the city at night: k = 0 far (sky, moon, haze, towers), 1 near (transparent above the roofs) */
const cityT = (k: number) => canvasTex(`v17city${k}`, 2048, 1400, (g) => {
  const r = rng(70 + k * 9); g.clearRect(0, 0, 2048, 1400);
  if (!k) {
    const q = g.createLinearGradient(0, 0, 0, 1400); q.addColorStop(0, "#0b1742"); q.addColorStop(0.55, "#24408e"); q.addColorStop(0.8, "#6a5aa8"); q.addColorStop(1, "#c98a8a"); g.fillStyle = q; g.fillRect(0, 0, 2048, 1400);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * r()})`; g.beginPath(); g.arc(r() * 2048, r() * 560, 1.4 + r() * 2.2, 0, 7); g.fill(); }
    const m = g.createRadialGradient(1130, 300, 40, 1130, 300, 260); m.addColorStop(0, "rgba(255,246,214,.55)"); m.addColorStop(1, "rgba(255,246,214,0)"); g.fillStyle = m; g.fillRect(800, 0, 700, 620); g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(1130, 300, 62, 0, 7); g.fill(); g.fillStyle = "rgba(214,196,150,.6)"; for (const [x, y, a] of [[1108, 284, 13], [1150, 318, 17], [1136, 268, 8]]) { g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); }
  }
  let x = -40; while (x < 2048) {
    const w = k ? 190 + r() * 130 : 110 + r() * 90, top = k ? 640 + r() * 330 : 470 + r() * 330, c = k ? ["#141f45", "#1a2450", "#10193a"][Math.floor(r() * 3)] : ["#2c4488", "#33509a", "#283c7c"][Math.floor(r() * 3)];
    g.fillStyle = c; g.fillRect(x, top, w, 1400 - top); if (r() > 0.5) g.fillRect(x + w * 0.3, top - 44, w * 0.32, 46); if (k && r() > 0.6) { g.fillRect(x + w * 0.62, top - 90, 7, 92); g.fillStyle = "#ff5a4a"; g.beginPath(); g.arc(x + w * 0.62 + 3, top - 92, 9, 0, 7); g.fill(); }
    const sx = k ? 42 : 28, sy = k ? 58 : 40, ww = k ? 23 : 14, hh = k ? 32 : 20; for (let y = top + 28; y < 1380; y += sy) for (let u = x + 16; u < x + w - ww - 8; u += sx) { const v = r(); if (v < 0.46) { g.fillStyle = v < 0.3 ? "#ffd27a" : v < 0.4 ? "#ffecc0" : "#8fd0ff"; g.fillRect(u, y, ww, hh); } else { g.fillStyle = k ? "rgba(90,120,200,.20)" : "rgba(130,160,230,.18)"; g.fillRect(u, y, ww, hh); } }
    x += w + (k ? 14 : 4);
  }
});
const pizzaT = () => canvasTex("v17pizza", 512, 512, (g) => { g.fillStyle = "#f2e4c8"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#c8402f"; g.lineWidth = 20; g.strokeRect(24, 24, 464, 464); g.fillStyle = "#c8402f"; g.font = `900 128px ${SANS}`; g.textAlign = "center"; g.fillText("PIZZA", 256, 150); g.fillStyle = "#e6a23c"; g.beginPath(); g.moveTo(256, 470); g.lineTo(120, 214); g.quadraticCurveTo(256, 160, 392, 214); g.fill(); g.fillStyle = "#f6cf6a"; g.beginPath(); g.moveTo(256, 446); g.lineTo(146, 232); g.quadraticCurveTo(256, 192, 366, 232); g.fill(); g.fillStyle = "#c8402f"; for (const [x, y] of [[212, 260], [300, 250], [258, 330]]) { g.beginPath(); g.arc(x, y, 27, 0, 7); g.fill(); } });
const shadeT = () => canvasTex("v17shade", 64, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, "#ffc672"); q.addColorStop(0.45, "#ffe3ab"); q.addColorStop(0.7, "#ffd892"); q.addColorStop(1, "#f0a14c"); g.fillStyle = q; g.fillRect(0, 0, 64, 256); g.fillStyle = "rgba(150,80,20,.10)"; for (let i = 0; i < 64; i += 8) g.fillRect(i, 0, 2, 256); });
const poolT = () => canvasTex("v17pool", 256, 256, (g) => { const q = g.createRadialGradient(128, 140, 4, 128, 128, 126); q.addColorStop(0, "rgba(255,196,110,.85)"); q.addColorStop(0.4, "rgba(255,170,80,.34)"); q.addColorStop(1, "rgba(255,150,60,0)"); g.clearRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });

// ---------------------------------------------------------------- the fixed parts
const leaves = (P: Parts, c: V3, n: number, len: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(len, 12, 8); g.scale(0.24, 1, 0.07); g.translate(0, len * 0.95, 0); g.rotateZ(0.25 + r() * 0.75); g.rotateY((i / n) * TAU + r()); g.translate(...c); (P[i % 3 ? "leaf" : "leaf2"] ??= []).push(g.toNonIndexed()); } };
const build = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, h, win: w, table: t } = HR, [wa, wb] = w.x, [ya, yb] = w.y;
  box(P, "floor", [x0, x1], [-0.1, 0], [z0, z1], 1.6); box(P, "ceil", [x0, x1], [h, h + 0.1], [z0, z1]);
  box(P, "wallS", [x0 - W, x0], [0, h], [z0 - W, z1 + W]); box(P, "wallS", [x1, x1 + W], [0, h], [z0 - W, z1 + W]); box(P, "wallF", [x0, x1], [0, h], [z1, z1 + W]);
  box(P, "wall", [x0, wa], [0, h], [z0 - W, z0]); box(P, "wall", [wb, x1], [0, h], [z0 - W, z0]); box(P, "wall", [wa, wb], [0, ya], [z0 - W, z0]); box(P, "wall", [wa, wb], [yb, h], [z0 - W, z0]);
  for (const [a, b, c, d] of [[x0, x1, z0 - 0.01, z0 + 0.024], [x0, x1, z1 - 0.024, z1 + 0.01]]) box(P, "trim", [a, b], [0, 0.12], [c, d]);
  box(P, "trim", [x0 - 0.01, x0 + 0.024], [0.001, 0.119], [z0 + 0.03, z1 - 0.03]); box(P, "trim", [x1 - 0.024, x1 + 0.01], [0.001, 0.119], [z0 + 0.03, z1 - 0.03]);
  // window: frame, a sill, a cross, curtains on a rod
  box(P, "trim", [wa - 0.12, wb + 0.12], [ya - 0.05, ya + 0.006], [z0 - W - 0.02, z0 + 0.13]); box(P, "trim", [wa - 0.09, wb + 0.09], [yb - 0.006, yb + 0.085], [z0 - W - 0.02, z0 + 0.035]);
  for (const s of [-1, 1]) { const x = s < 0 ? wa : wb; box(P, "trim", [Math.min(x - s * 0.006, x + s * 0.085), Math.max(x - s * 0.006, x + s * 0.085)], [ya, yb], [z0 - W - 0.018, z0 + 0.03]); }
  const wm = (wa + wb) / 2; box(P, "trim", [wm - 0.022, wm + 0.022], [ya, yb], [z0 - 0.085, z0 - 0.045]); box(P, "trim", [wa, wb], [1.8, 1.836], [z0 - 0.08, z0 - 0.05]);
  cyl(P, "brass", [wa - 0.42, yb + 0.16, z0 + 0.1], 0.015, 0.015, wb - wa + 0.84, 12, [0, 0, -Math.PI / 2]);
  for (const [a, b] of [[wa - 0.36, wa - 0.03], [wb + 0.03, wb + 0.36]]) for (let i = 0; i < 6; i++) cyl(P, "curtain", [a + ((i + 0.5) * (b - a)) / 6, 0.06, z0 + 0.1 + 0.018 * (i % 2)], 0.046, 0.036, yb + 0.11, 12);
  // on the sill: a cactus and a little toy bank (a pig) that has seen better days
  cyl(P, "pot", [1.24, ya + 0.004, z0 + 0.04], 0.045, 0.058, 0.09, 20); { const g = new THREE.SphereGeometry(0.05, 14, 12); g.scale(0.85, 1.7, 0.85); g.translate(1.24, ya + 0.165, z0 + 0.04); (P.leaf ??= []).push(g.toNonIndexed()); }
  // the console behind the couch: a table lamp, a plant, books, a frame
  rbox(P, "wood", [0.02, 0.775, -0.87], [2.1, 0.05, 0.31], 0.012); for (const x of [-0.98, 1.02]) box(P, "woodD", [x - 0.025, x + 0.025], [0, 0.76], [-1.0, -0.74]); rbox(P, "wood", [0.02, 0.3, -0.87], [1.94, 0.03, 0.27], 0.01);
  const [lx, , lz] = HR.lamp; cyl(P, "brass", [lx, 0.798, lz], 0.085, 0.08, 0.022, 28); { const g = new THREE.SphereGeometry(0.088, 24, 18); g.scale(1, 1.18, 1); g.translate(lx, 0.915, lz); (P.ceramic ??= []).push(g.toNonIndexed()); } cyl(P, "brass", [lx, 1.0, lz], 0.014, 0.014, 0.12, 12);
  cyl(P, "pot", [0.86, 0.799, -0.88], 0.075, 0.1, 0.16, 24); cyl(P, "soil", [0.86, 0.94, -0.88], 0.09, 0.09, 0.012, 20); leaves(P, [0.86, 0.94, -0.88], 15, 0.16, 3);
  { let z = -0.35; for (const [k, hh, ww] of [["book0", 0.25, 0.045], ["book1", 0.22, 0.035], ["book2", 0.26, 0.05], ["book3", 0.21, 0.04], ["book4", 0.24, 0.036]] as [string, number, number][]) { box(P, k, [z, z + ww], [0.797, 0.8 + hh], [-0.96, -0.78]); z += ww + 0.004; } }
  // a tall bookcase in the left corner, a floor plant in the right one
  box(P, "woodD", [-2.42, -1.42], [0.0, 0.05], [z0 + 0.03, z0 + 0.36]); for (const x of [-2.42, -1.46]) box(P, "woodD", [x, x + 0.04], [0.05, 2.02], [z0 + 0.03, z0 + 0.36]); box(P, "woodD", [-2.4, -1.44], [0.05, 2.0], [z0 + 0.03, z0 + 0.05]);
  { const r = rng(17); for (let s = 0; s < 6; s++) { const y = 0.06 + s * 0.38; box(P, "wood", [-2.385, -1.455], [y, y + 0.03], [z0 + 0.045, z0 + 0.355]); if (s < 5) { let x = -2.34; while (x < -1.56) { const ww = 0.035 + r() * 0.04, hh = 0.19 + r() * 0.11; if (r() > 0.16) box(P, `book${Math.floor(r() * 5)}`, [x, x + ww], [y + 0.026, y + hh + 0.03], [z0 + 0.08, z0 + 0.3]); x += ww + 0.005; } } } }
  cyl(P, "pot", [1.95, 0, -1.55], 0.15, 0.2, 0.34, 28); leaves(P, [1.95, 0.3, -1.55], 19, 0.42, 8);
  // the rug, the coffee table with a lower shelf
  rbox(P, "wood", [(t.x[0] + t.x[1]) / 2, t.y - 0.025, (t.z[0] + t.z[1]) / 2], [t.x[1] - t.x[0], 0.05, t.z[1] - t.z[0]], 0.018); for (const x of [t.x[0] + 0.09, t.x[1] - 0.09]) for (const z of [t.z[0] + 0.08, t.z[1] - 0.08]) cyl(P, "woodD", [x, 0, z], 0.02, 0.03, t.y - 0.03, 12); rbox(P, "woodD", [0, 0.14, 0.955], [1.5, 0.026, 0.44], 0.01); rbox(P, "book1", [-0.4, 0.17, 0.94], [0.24, 0.034, 0.3], 0.006, 0.2); rbox(P, "book2", [-0.4, 0.202, 0.95], [0.21, 0.028, 0.27], 0.006, -0.1);
  // the opposite wall: a low console with the television, his sneakers under it
  rbox(P, "wood", [0.1, 0.3, z1 - 0.3], [1.9, 0.34, 0.42], 0.02); for (const x of [-0.7, 0.9]) box(P, "woodD", [x - 0.03, x + 0.03], [0, 0.15], [z1 - 0.44, z1 - 0.16]); for (const x of [-0.52, 0.1, 0.72]) rbox(P, "woodL", [x, 0.3, z1 - 0.515], [0.58, 0.28, 0.02], 0.008);
  cyl(P, "pot", [-1.6, 0, z1 - 0.45], 0.14, 0.18, 0.3, 24); leaves(P, [-1.6, 0.27, z1 - 0.45], 17, 0.36, 12);
  return P;
};
const mats = (): Record<string, THREE.Material> => memo("v17home:mats", () => ({
  floor: new THREE.MeshStandardMaterial({ map: floorT(), roughness: 0.5 }), wall: std("#4f7286", 0.95), wallS: std("#486a7e", 0.95), wallF: std("#486a7e", 0.95), ceil: std("#b9bfc6", 0.95), trim: std("#e9e2d2", 0.6), brass: std("#c99a48", 0.35, 0.7), curtain: std("#c9763a", 0.95),
  wood: std("#a8703f", 0.55), woodD: std("#6b452c", 0.6), woodL: std("#c08a56", 0.55), ceramic: std("#2f8a83", 0.25), pot: std("#d0714a", 0.8), soil: std("#3a271c", 1), leaf: std("#4f9a55", 0.75, 0, { side: THREE.DoubleSide }), leaf2: std("#6fb45e", 0.75, 0, { side: THREE.DoubleSide }),
  book0: std("#c1553e", 0.8), book1: std("#2f7690", 0.8), book2: std("#e6b34c", 0.8), book3: std("#efe5cf", 0.8), book4: std("#6b5590", 0.8),
}));

const Lamp: React.FC = () => { const [x, , z] = HR.lamp; return (<group position={[x, 1.1, z]}>
  <mesh position={[0, 0.135, 0]} layers={NOINK} geometry={memo("v17home:shadeG", () => new THREE.CylinderGeometry(0.12, 0.185, 0.27, 40, 1, true))} material={M("shade", () => new THREE.MeshBasicMaterial({ map: shadeT(), color: new THREE.Color(2.5, 2.3, 2.05), side: THREE.DoubleSide }))} />
  <mesh position={[0, 0.14, 0]} layers={NOINK} material={M("bulb", () => glow("#fff0cc", 5))}><sphereGeometry args={[0.035, 16, 12]} /></mesh>
  <mesh position={[0, 0.0, HR.z0 - z + 0.012]} layers={NOINK} material={M("pool", () => new THREE.MeshBasicMaterial({ map: poolT(), transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))}><planeGeometry args={[2.3, 2.5]} /></mesh>
</group>); };
const Picture: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; k: string; e?: number }> = ({ p, w, h, tex, k, e = 0.32 }) => (<group position={p}><mesh material={M("frame", () => std("#2d2622", 0.6))} layers={NOINK} castShadow><boxGeometry args={[w + 0.05, h + 0.05, 0.03]} /></mesh><mesh position={[0, 0, 0.021]} material={M(`pic${k}`, () => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: e }))} layers={NOINK}><planeGeometry args={[w, h]} /></mesh></group>);
const City: React.FC = () => (<>
  <mesh position={[0.8, 1.55, -9]} layers={NOINK} material={M("city0", () => new THREE.MeshBasicMaterial({ map: cityT(0), color: new THREE.Color(1.15, 1.15, 1.2), fog: false }))}><planeGeometry args={[11, 7.5]} /></mesh>
  <mesh position={[0.9, 0.3, -5.6]} layers={NOINK} material={M("city1", () => new THREE.MeshBasicMaterial({ map: cityT(1), color: new THREE.Color(1.55, 1.5, 1.45), alphaTest: 0.5, fog: false }))}><planeGeometry args={[7.4, 5.06]} /></mesh>
  <mesh position={[(HR.win.x[0] + HR.win.x[1]) / 2, (HR.win.y[0] + HR.win.y[1]) / 2, HR.z0 - 0.066]} layers={NOINK} renderOrder={5} material={M("glass", () => new THREE.MeshPhysicalMaterial({ color: "#9fc0ff", roughness: 0.06, transparent: true, opacity: 0.09, depthWrite: false }))}><planeGeometry args={[HR.win.x[1] - HR.win.x[0], HR.win.y[1] - HR.win.y[0]]} /></mesh>
</>);

/** the light: "lamp" = the warm key from the camera's left; "phone" = the screen lights the face from below (cold); "pov" = looking with his eyes */
export type HomeLight = "lamp" | "phone" | "pov";
const KEYS: Record<HomeLight, { sun: V3; c: string; i: number; sky: string; ground: string; fill: number }> = {
  lamp: { sun: [-0.62, 0.78, 0.6], c: "#ffd7a2", i: 1.5, sky: "#7f95d8", ground: "#5a4640", fill: 0.72 },
  phone: { sun: [-0.1, -0.8, 0.75], c: "#c3d9ff", i: 0.5, sky: "#6f88d0", ground: "#4c4248", fill: 0.6 },
  pov: { sun: [-0.5, 0.85, -0.42], c: "#ffd9a8", i: 1.7, sky: "#8398d6", ground: "#5a4640", fill: 0.72 },
};
export const HomeRoom: React.FC<{ light?: HomeLight; target?: V3; size?: number; couch?: boolean; seated?: boolean }> = ({ seated = true, light = "lamp", target = [0, 0.75, 0.5], size = 1.9, couch = true }) => {
  const font = useTownFonts(), k = KEYS[light], t = HR.table; if (!font) return null;
  return (<>
    <LookRig look="interior" background sunWorld={k.sun} target={target} shadowSize={size} shadows={light !== "phone"} keyColor={k.c} keyI={k.i} sky={k.sky} ground={k.ground} fillI={k.fill} bg="#0f1838" envI={0.2} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.16} rotation={40} />
    <PartsB id="v17home" build={build} mats={mats()} noCast={["wall", "wallS", "wallF", "ceil", "floor", "trim", "curtain", ]} />
    <mesh position={[0, 0.006, 0.95]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} receiveShadow material={M("rug", () => new THREE.MeshStandardMaterial({ map: rugT(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }))}><planeGeometry args={[2.7, 1.75]} /></mesh>
    <Blob p={[0, 0.0085, 0.96]} sx={2.0} sz={0.95} o={0.6} />
    <City /><Lamp />
    <Picture p={[-0.62, 1.74, HR.z0 + 0.02]} w={0.6} h={0.8} tex={posterT()} k="fish" />
    {couch ? <Couch matrix={mtx([0, 0, 0])} color="#2c7183" pillow="#e6b34c" /> : null}
    <Blob p={[0, 0.004, 0.05]} sx={2.6} sz={1.5} o={0.7} />{seated ? <Blob p={[HR.seat[0], 0.518, 0.2]} sx={0.62} sz={0.62} o={0.8} /> : null}
    <Tv matrix={mtx([0.1, 0.92, HR.z1 - 0.26], [0, Math.PI, 0])} on={0} legs />
    {/* on the table: the pizza box and a can (the money and the phone: homeProps.tsx) */}
    <group position={[-0.62, t.y, 1.04]} rotation={[0, 0.16, 0]}><mesh position={[0, 0.0235, 0]} castShadow receiveShadow layers={NOINK} material={M("pbox", () => std("#e6d3ae", 0.9))}><boxGeometry args={[0.35, 0.043, 0.35]} /></mesh><mesh position={[0, 0.0498, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow layers={NOINK} material={M("pbt", () => new THREE.MeshStandardMaterial({ map: pizzaT(), roughness: 0.9 }))}><planeGeometry args={[0.345, 0.345]} /></mesh></group>
    <group position={[-0.52, t.y, 0.75]}><mesh position={[0, 0.06, 0]} castShadow layers={NOINK} material={M("can", () => std("#d8483a", 0.3, 0.35))}><cylinderGeometry args={[0.033, 0.033, 0.116, 28]} /></mesh><mesh position={[0, 0.06, 0]} layers={NOINK} material={M("canB", () => std("#fff3d8", 0.4))}><cylinderGeometry args={[0.0336, 0.0336, 0.03, 28]} /></mesh><mesh position={[0, 0.119, 0]} layers={NOINK} material={M("canT", () => std("#cfd6dc", 0.25, 0.7))}><cylinderGeometry args={[0.027, 0.031, 0.008, 28]} /></mesh></group>
    <pointLight position={[HR.lamp[0], 1.25, HR.lamp[2] + 0.02]} color="#ffbe73" intensity={2.6} distance={4.5} decay={1.7} />
    <pointLight position={[0.8, 1.7, HR.z0 + 0.55]} color="#6f9bff" intensity={2.6} distance={4.2} decay={1.6} />
    <pointLight position={[1.5, 1.6, 1.4]} color="#7ea2ff" intensity={1.1} distance={4.5} decay={1.5} />
    {light === "pov" ? <pointLight position={[-0.6, 1.5, 2.6]} color="#ffc98a" intensity={2.2} distance={4.5} decay={1.5} /> : null}
  </>);
};
