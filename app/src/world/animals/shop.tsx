// What If 18 "Talk to Animals" (agent B): the little BOOK SHOP where the cat lives. Metres, y up, floor y = 0, room x -2.25..2.25, z -2.5..2.5, ceiling 3.0.
// READY
// <BookShop f target size door bell sun .../>   the whole place with its light (one per shot; do not add another LookRig / HDRI)
//   f        the frame: only the dust drifts with it            target, size   centre and half-size (m) of the sharp shadow box: put it on the action (CU 2, room 3.2..3.4)
//   door     0..1, the street door opens INTO the room (hinge on its -x side, 88 deg at 1; the finale = 0.45)            bell   -1..1, the swing of the brass bell on the door: bellSwing(f, hitFrame, k = 1)
//   sun      "window" (default: the low sun comes in over the cat and lights the hero's face) | "door" (the finale: the sun stands behind the door, a strip of light lies on the floor)
//   sunI     strength of the sun (3.4)      beams 0..1   the visible slanted light and dust      glass, rug, cushion   false removes them
// <Leash at={LEASH} yaw color/>  the dropped leash          <PawPrints from to n size bend o/>   dusty prints on the floor to the gap of the door (defaults = the finale)
// Points: CAT (top of her cushion), BOWL (on the sill in front of her, toward the hero), HERO_AT (rotationY 176 = he faces her; sill top 0.95), DOG (on the rug behind him), DOOR, GAP, LEASH; sizes in SHOP
// Cameras that work (pos | look | fov):   1 past the cat to the hero, dog and door: 0.12,1.86,-4.2 | -0.12,0.98,0 | 45 (from OUTSIDE through the clear pane)    2 the cat, the evening square behind: 0.02,1.42,-1.62 | 0.3,1.27,-2.66 | 40
//   3 the empty floor, sun="door" door={0.45}: 0.05,0.92,-1.95 | -0.42,0.24,1.0 | 58    4 from the street: 0.5,1.45,-8.3 | 0.12,1.75,-2.6 | 44    5 to the door: 1.5,1.7,-2.0 | -1.0,1.0,1.4 | 66    6 to the window: -0.9,1.75,2.0 | 0.35,1.15,-2.0 | 62
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI, usePBR } from "../../engine/assets";
import { useStage } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { Inst, rng, setInst, V3 } from "../usb/kitB";
import { Parts, PartsB, add, box, canvasTex, clamp01, cyl, glow, lerp, plane, rbox, std } from "../death/kitB";
import { SERIF, useTownFonts } from "../ten/townKit";
import { BackTrees, TreeI } from "../ten/backdropTrees";
import { mtx } from "../vault/props";
import { Blob } from "../vault/extras";

type R2 = [number, number];
const TAU = Math.PI * 2, HP = Math.PI / 2, G = -0.15;          // G = the ground outside

export const SHOP = {
  x0: -2.25, x1: 2.25, z0: -2.5, z1: 2.5, h: 3.0, ground: G,
  /** the bay window (wall z = -2.5): the opening, the glass, the clear middle pane, the sill board */
  win: { x: [-1.15, 1.15] as R2, y: [0.95, 2.5] as R2, glass: -2.95, pane: { x: [-0.66, 0.66] as R2, y: [0.99, 2.05] as R2 } }, sill: { y: 0.95, z: [-3.0, -2.2] as R2 },
  /** the street door (wall z = 2.5): hinge at x = -1.225, the free edge at x = -0.275 */
  door: { x: [-1.225, -0.275] as R2, h: 2.1, z: 2.5 },
  rug: { at: [-0.5, 0.006, 0.02] as V3, w: 1.36, d: 0.94 },
  lamp: { green: [0.5, 1.13, 1.62] as V3, floor: [-1.93, 1.58, 2.12] as V3, pendant: [0.62, 2.2, 0.45] as V3 },
};
/** where things stand (world metres) */
export const CAT: V3 = [0.3, 1.035, -2.66], BOWL: V3 = [0.3, 0.95, -2.34], HERO_AT: V3 = [0.2, 0, -1.72], DOG: V3 = [-0.55, 0.008, 0.0], DOOR: V3 = [-0.75, 0, 2.5], LEASH: V3 = [-0.35, 0, 0.35];
/** the middle of the gap of the half-open door: the paw prints end here */
export const GAP: V3 = [-0.38, 0, 2.38];
const S = SHOP;
const M = <T extends THREE.Material>(k: string, f: () => T): T => memo(`v18shop:${k}`, f);

// ================================================================ builders
const at = (P: Parts, m: THREE.Matrix4, f: (Q: Parts) => void) => { const Q: Parts = {}; f(Q); for (const [k, gs] of Object.entries(Q)) for (const g of gs) { g.applyMatrix4(m); add(P, k, g); } };
const lathe = (P: Parts, k: string, c: V3, prof: R2[], seg = 32) => { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.translate(...c); add(P, k, g); };
const ball = (P: Parts, k: string, c: V3, r: number | V3, seg = 24) => { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), s = typeof r === "number" ? [r, r, r] : r; g.scale(s[0], s[1], s[2]); g.translate(...c); add(P, k, g); };
const leafy = (P: Parts, c: V3, n: number, len: number, seed: number, k = "leaf") => { const r = rng(seed); for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(len * (0.75 + 0.4 * r()), 12, 8); g.scale(0.27, 1, 0.07); g.translate(0, len * 0.9, 0); g.rotateZ(0.2 + r() * 0.95); g.rotateY((i / n) * TAU * 2.6 + r()); g.translate(...c); add(P, i % 3 ? k : `${k}2`, g); } };

// ---------------------------------------------------------------- books: every book is a real box, all of them one mesh with one atlas of spines (16 x 2 cells; the last cell = the pages)
const NC = 16, NR = 2, PAGES = 31;
const bookT = () => canvasTex("v18books", 2048, 1024, (g) => {
  const r = rng(181), C = ["#7d2f2a", "#23465c", "#2f5a44", "#b98a3a", "#5a3148", "#8f4a2a", "#d8c39a", "#3a3a52", "#a8553a", "#486b6e", "#6d6a3a", "#c7a261", "#3d2a24", "#8a2f3c", "#2c5f73", "#e0d2b0"], w = 128, h = 512;
  for (let i = 0; i < NC * NR; i++) {
    const x = (i % NC) * w, y = Math.floor(i / NC) * h; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (i === PAGES) { g.fillStyle = "#e6d6b2"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(120,86,46,.16)"; for (let k = 4; k < w; k += 9) g.fillRect(x + k, y, 3, h); g.restore(); continue; }
    const c = C[(i * 7 + (i >> 4) * 3) % 16], light = ["#d8c39a", "#e0d2b0", "#c7a261"].includes(c), ink = light ? "#6a3a26" : ["#e3c47e", "#ecdcb4", "#d9a95a"][i % 3];
    g.fillStyle = c; g.fillRect(x, y, w, h); const q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, "rgba(0,0,0,.34)"); q.addColorStop(0.24, "rgba(255,240,210,.10)"); q.addColorStop(0.7, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(0,0,0,.36)"); g.fillStyle = q; g.fillRect(x, y, w, h);
    g.fillStyle = ink; const k = i % 5;
    if (k === 0) { g.fillRect(x, y + 52, w, 12); g.fillRect(x, y + 76, w, 5); g.fillRect(x, y + 400, w, 12); g.fillRect(x + 38, y + 130, 18, 210); g.fillRect(x + 72, y + 160, 12, 150); }
    else if (k === 1) { g.fillRect(x + 20, y + 84, 88, 120); g.fillStyle = c; g.fillRect(x + 34, y + 104, 60, 10); g.fillRect(x + 34, y + 130, 60, 10); g.fillRect(x + 44, y + 156, 40, 10); g.fillStyle = ink; g.fillRect(x, y + 420, w, 8); }
    else if (k === 2) { for (const yy of [40, 150, 260, 370, 470]) g.fillRect(x, y + yy, w, 9); g.fillRect(x + 34, y + 186, 60, 12); g.fillRect(x + 44, y + 212, 40, 10); }
    else if (k === 3) { g.beginPath(); g.arc(x + 64, y + 96, 26, 0, 7); g.fill(); g.fillRect(x + 54, y + 160, 20, 230); }
    else { g.fillRect(x + 30, y + 60, 16, 260); g.fillRect(x + 62, y + 60, 26, 320); g.fillRect(x, y + 440, w, 14); }
    for (let n = 0; n < 40; n++) { g.fillStyle = r() > 0.5 ? "rgba(255,240,210,.05)" : "rgba(20,8,0,.07)"; g.fillRect(x + r() * w, y + r() * h, 3 + r() * 20, 3 + r() * 6); }
    g.restore();
  }
});
type Buf = { p: number[]; n: number[]; u: number[] };
/** a book as five faces. o = its lower left front corner, U = across the spine, V = up along the spine, W = into the shelf (unit vectors), t x h x d; `cell` = its spine */
const book = (B: Buf, o: THREE.Vector3, U: THREE.Vector3, V: THREE.Vector3, W: THREE.Vector3, t: number, h: number, d: number, cell: number, back = false) => {
  const uv = (c: number, a: number, b: number): R2 => [((c % NC) + 0.04 + 0.92 * a) / NC, 1 - (Math.floor(c / NC) + 0.985 - 0.97 * b) / NR], pt = (a: number, b: number, c: number) => o.clone().addScaledVector(U, a * t).addScaledVector(V, b * h).addScaledVector(W, c * d);
  const face = (q: THREE.Vector3[], uvs: R2[], n: THREE.Vector3) => { for (const i of [0, 1, 2, 0, 2, 3]) { B.p.push(q[i].x, q[i].y, q[i].z); B.n.push(n.x, n.y, n.z); B.u.push(...uvs[i]); } };
  const pl: R2[] = [uv(cell, 0.4, 0.02), uv(cell, 0.6, 0.02), uv(cell, 0.6, 0.05), uv(cell, 0.4, 0.05)], pg: R2[] = [uv(PAGES, 0, 0.1), uv(PAGES, 1, 0.1), uv(PAGES, 1, 0.9), uv(PAGES, 0, 0.9)], neg = (v: THREE.Vector3) => v.clone().negate();
  face([pt(0, 0, 0), pt(1, 0, 0), pt(1, 1, 0), pt(0, 1, 0)], [uv(cell, 0, 0), uv(cell, 1, 0), uv(cell, 1, 1), uv(cell, 0, 1)], neg(W));
  face([pt(0, 0, 1), pt(0, 0, 0), pt(0, 1, 0), pt(0, 1, 1)], pl, neg(U)); face([pt(1, 0, 0), pt(1, 0, 1), pt(1, 1, 1), pt(1, 1, 0)], pl, U);
  face([pt(0, 1, 0), pt(1, 1, 0), pt(1, 1, 1), pt(0, 1, 1)], pg, V); if (back) face([pt(1, 0, 1), pt(0, 0, 1), pt(0, 1, 1), pt(1, 1, 1)], [uv(PAGES, 0, 0.1), uv(PAGES, 1, 0.1), uv(PAGES, 1, 0.9), uv(PAGES, 0, 0.9)], W); face([pt(0, 0, 1), pt(1, 0, 1), pt(1, 0, 0), pt(0, 0, 0)], pg, neg(V));
};
const bufGeo = (B: Buf) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(B.u, 2)); return g; };
const vx = new THREE.Vector3(1, 0, 0), vy = new THREE.Vector3(0, 1, 0), vz = new THREE.Vector3(0, 0, -1);
/** a run of books from x0 to x1 standing on y (local shelf space: the wall is z = 0, the spines look to +z at about zf) */
const run = (B: Buf, r: () => number, x0: number, x1: number, y: number, hMax: number, zf: number) => {
  let x = x0, k0 = -1; while (x < x1 - 0.028) {
    const roll = r();
    if (roll < 0.045 && x1 - x > 0.3) {                                    // a lying stack
      const L = 0.19 + 0.05 * r(), n = 2 + Math.floor(r() * 3); let yy = y; for (let i = 0; i < n && yy + 0.05 < y + hMax; i++) { const t = 0.03 + 0.022 * r(), l = L * (0.88 + 0.12 * r()); book(B, new THREE.Vector3(x + 0.004 + l, yy, zf - 0.006 * (i % 3)), vy, vx.clone().negate(), vz, t, l, 0.16, Math.floor(r() * 31)); yy += t + 0.001; } x += L + 0.02; k0 = -1; continue;
    }
    const t = 0.026 + 0.034 * r() * r() + 0.008, h = Math.min(hMax - 0.02, hMax * (0.66 + 0.3 * r())); if (x + t > x1) break;
    if (roll > 0.955 && x1 - x > 0.2) { const a = 0.2 + 0.1 * r(), U = new THREE.Vector3(Math.cos(a), Math.sin(a), 0), V = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), hh = h * 0.92; book(B, new THREE.Vector3(x + Math.sin(a) * hh + 0.003, y, zf - 0.03), U, V, vz, t, hh, 0.15, Math.floor(r() * 31)); x += Math.sin(a) * hh + Math.cos(a) * t + 0.012; k0 = -1; continue; }   // a leaning one
    let k = Math.floor(r() * 4); if (k === k0) k = (k + 1) % 4; k0 = k; book(B, new THREE.Vector3(x, y, zf - 0.009 * k), vx, vy, vz, t, h, 0.15, Math.floor(r() * 31)); x += t + (r() < 0.05 ? 0.05 * r() : 0.0006);
  }
};
const ROWS = [0.1, 0.5, 0.84, 1.16, 1.48, 1.8, 2.12, 2.44];
type Cub = { row: number; x: R2; put: (Q: Parts, x: number, y: number, z: number) => void };
/** a bookcase from floor to ceiling in local space (x 0..w, the wall behind z = 0, the front at z = d), moved by m */
const unit = (P: Parts, B: Buf, m: THREE.Matrix4, w: number, d: number, seed: number, cubs: Cub[] = []) => {
  const H = S.h, r = rng(seed), b: Buf = { p: [], n: [], u: [] };
  at(P, m, (Q) => {
    box(Q, "woodB", [0.01, w - 0.01], [0.02, H - 0.05], [-0.03, 0.014]); for (const x of [0, w - 0.036]) box(Q, "wood", [x, x + 0.036], [0, 2.776], [-0.02, d]);
    box(Q, "wood", [0.02, w - 0.02], [0, ROWS[0] - 0.004], [0, d - 0.03]); for (const y of ROWS) box(Q, "wood", [0.02, w - 0.02], [y - 0.026, y], [0.004, d - 0.008]);
    box(Q, "wood", [0, w], [2.804, H + 0.02], [-0.02, d + 0.012]); box(Q, "woodL", [0.0, w], [2.775, 2.805], [0.0, d + 0.03]);
    ROWS.forEach((y, i) => { const top = (ROWS[i + 1] ?? 2.79) - 0.03 - y; let x = 0.044; const mine = cubs.filter((c) => c.row === i).sort((a, c) => a.x[0] - c.x[0]); for (const c of mine) { run(b, r, x, c.x[0], y + 0.001, top, d - 0.03); c.put(Q, (c.x[0] + c.x[1]) / 2, y, d * 0.55); x = c.x[1]; } run(b, r, x, w - 0.044, y + 0.001, top, d - 0.03); });
  });
  const g = bufGeo(b); g.applyMatrix4(m); const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array; for (let i = 0; i < p.length; i++) { B.p.push(p[i]); B.n.push(n[i]); } for (let i = 0; i < u.length; i++) B.u.push(u[i]);
};

// ================================================================ painted textures
type Cx = CanvasRenderingContext2D;
const grain = (key: string, base: [number, number, number], dark: string) => canvasTex(key, 512, 512, (g) => { g.fillStyle = `rgb(${base.join()})`; g.fillRect(0, 0, 512, 512); const r = rng(8); for (let i = 0; i < 90; i++) { g.strokeStyle = dark; g.globalAlpha = 0.05 + 0.13 * r(); g.lineWidth = 1.5 + 5 * r(); const y = r() * 512, a = 8 * r(); g.beginPath(); g.moveTo(-10, y); g.bezierCurveTo(150, y + a, 330, y - a, 522, y); g.stroke(); } g.globalAlpha = 1; }, [1.4, 1.4]);
/** old wide boards along z, walked on: 1 tile = 1.6 m */
const boardsT = () => canvasTex("v18boards", 1024, 1024, (g) => {
  const r = rng(29), n = 9, w = 1024 / n; for (let i = 0; i < n; i++) { let y = -r() * 500; while (y < 1024) { const h = 430 + r() * 420, c = 96 + r() * 28, k = 0.68 + 0.06 * r(); g.fillStyle = `rgb(${c + 14},${c * k + 6},${c * 0.5 + 4})`; g.fillRect(i * w, y, w, h); g.save(); g.beginPath(); g.rect(i * w, y, w, h); g.clip();
    for (let q = 0; q < 9; q++) { const x = i * w + 6 + q * 13 + r() * 6; g.strokeStyle = r() > 0.35 ? "rgba(34,16,6,.22)" : "rgba(226,170,104,.13)"; g.lineWidth = 1.5 + 2.5 * r(); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 10, y + h * 0.3, x - 10, y + h * 0.7, x + 3, y + h); g.stroke(); }
    if (r() > 0.5) { const kx = i * w + w * (0.3 + 0.4 * r()), ky = y + h * r(); g.fillStyle = "rgba(38,18,8,.5)"; g.beginPath(); g.ellipse(kx, ky, 7, 13, 0, 0, 7); g.fill(); } g.fillStyle = "rgba(24,12,6,.75)"; for (const nx of [18, w - 18]) { g.beginPath(); g.arc(i * w + nx, y + 16, 3.4, 0, 7); g.fill(); } g.restore();
    g.fillStyle = "rgba(20,9,4,.8)"; g.fillRect(i * w, y, w, 5); y += h; } g.fillStyle = "rgba(20,9,4,.85)"; g.fillRect(i * w, 0, 6, 1024); g.fillStyle = "rgba(240,190,120,.10)"; g.fillRect(i * w + 6, 0, 4, 1024); }
}, [1 / 1.6, 1 / 1.6]);
const rugT = () => canvasTex("v18rug", 1024, 708, (g) => {                 // an old red and blue rug with a cream vine border
  g.fillStyle = "#7f2f2b"; g.fillRect(0, 0, 1024, 708); g.fillStyle = "#1f3f52"; g.fillRect(40, 40, 944, 628); g.fillStyle = "#d9bf8c"; g.fillRect(118, 118, 788, 472); g.fillStyle = "#8c3530"; g.fillRect(130, 130, 764, 448);
  for (let i = 0; i < 17; i++) for (const y of [79, 629]) { const x = 80 + i * 54; g.fillStyle = i % 2 ? "#d9bf8c" : "#c0623c"; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 19, y); g.lineTo(x, y + 22); g.lineTo(x - 19, y); g.fill(); } for (let i = 0; i < 9; i++) for (const x of [79, 945]) { const y = 138 + i * 54; g.fillStyle = i % 2 ? "#d9bf8c" : "#c0623c"; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 19, y); g.lineTo(x, y + 22); g.lineTo(x - 19, y); g.fill(); }
  const dia = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.lineTo(x - a, y); g.fill(); }; for (const x of [262, 512, 762]) { dia(x, 354, 116, 196, "#1f3f52"); dia(x, 354, 88, 152, "#d9bf8c"); dia(x, 354, 74, 130, "#8c3530"); dia(x, 354, 34, 62, "#d9bf8c"); }
  const r = rng(12); for (let i = 0; i < 15000; i++) { g.fillStyle = r() > 0.5 ? `rgba(30,14,8,${0.16 * r()})` : `rgba(255,226,180,${0.1 * r()})`; g.fillRect(r() * 1024, r() * 708, 4, 2); }
});
const cordT = () => canvasTex("v18cord", 512, 512, (g) => { g.fillStyle = "#b8742f"; g.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 32) { const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, "rgba(74,32,10,.46)"); q.addColorStop(0.3, "rgba(255,196,120,.14)"); q.addColorStop(0.62, "rgba(255,196,120,.22)"); q.addColorStop(1, "rgba(74,32,10,.46)"); g.fillStyle = q; g.fillRect(x, 0, 32, 512); } });   // corduroy: 16 ribs
const globeT = () => canvasTex("v18globe", 512, 256, (g) => { g.fillStyle = "#4f8a96"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#d9bd7c"; const b = (p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); g.fill(); }; b([40, 50, 90, 24, 140, 52, 120, 90, 96, 116, 60, 100, 40, 50]); b([110, 130, 160, 130, 150, 170, 140, 214, 124, 220, 112, 170, 110, 130]); b([236, 60, 290, 30, 400, 40, 470, 60, 440, 96, 400, 134, 370, 100, 300, 96, 236, 60]); b([240, 104, 290, 96, 304, 130, 290, 190, 270, 200, 262, 150, 240, 104]); b([404, 170, 450, 150, 462, 180, 440, 206, 404, 170]); g.strokeStyle = "rgba(255,246,220,.35)"; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 43); g.lineTo(512, i * 43); g.stroke(); } });
const artT = (k: number) => canvasTex(`v18art${k}`, 400, 512, (g) => {
  const bg = (a: string, b: string) => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 400, 512); };
  if (k === 0) { bg("#e9c98e", "#c9774a"); g.fillStyle = "#28485a"; g.fillRect(0, 330, 400, 182); g.fillStyle = "#f6e6bc"; g.beginPath(); g.arc(270, 210, 48, 0, 7); g.fill(); g.fillStyle = "rgba(246,230,188,.5)"; for (let i = 0; i < 9; i++) g.fillRect(236 - i * 5 + ((i * 31) % 20), 346 + i * 16, 66 + i * 6, 5); g.fillStyle = "#5a2f22"; g.beginPath(); g.moveTo(60, 352); g.lineTo(196, 352); g.lineTo(172, 384); g.lineTo(84, 384); g.fill(); g.fillStyle = "#efe2c2"; g.beginPath(); g.moveTo(130, 160); g.lineTo(130, 344); g.lineTo(56, 344); g.fill(); g.fillStyle = "#c9553a"; g.beginPath(); g.moveTo(138, 190); g.lineTo(138, 344); g.lineTo(196, 344); g.fill(); }        // a boat in the evening
  else { bg("#42605a", "#6d8a72"); g.fillStyle = "#c9995a"; g.fillRect(0, 392, 400, 120); g.fillStyle = "#e6dcc0"; g.beginPath(); g.ellipse(200, 350, 58, 78, 0, 0, 7); g.fill(); g.fillRect(176, 262, 48, 34); g.strokeStyle = "#24402f"; g.lineWidth = 7; for (const [x, y, c] of [[200, 120, "#d9593a"], [126, 170, "#ecc05c"], [276, 160, "#f2e4c4"], [160, 84, "#f2e4c4"], [252, 84, "#d9593a"]] as [number, number, string][]) { g.beginPath(); g.moveTo(200, 270); g.lineTo(x, y); g.stroke(); g.fillStyle = c; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + 20 * Math.cos(i * 1.047), y + 20 * Math.sin(i * 1.047), 16, 0, 7); g.fill(); } g.fillStyle = "#5a3222"; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } }                     // flowers in a jug
});
const signT = () => canvasTex("v18sign", 2048, 320, (g) => { g.fillStyle = "#173f48"; g.fillRect(0, 0, 2048, 320); g.strokeStyle = "#d9a95a"; g.lineWidth = 10; g.strokeRect(26, 26, 1996, 268); g.lineWidth = 4; g.strokeRect(46, 46, 1956, 228); g.fillStyle = "#ffe9bd"; g.font = `400 250px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; const w = "BOOKS"; for (let i = 0; i < 5; i++) g.fillText(w[i], 1024 + (i - 2) * 178, 172); g.fillStyle = "#d9a95a"; for (const s of [-1, 1]) { const x = 1024 + s * 620; g.beginPath(); g.moveTo(x, 122); g.quadraticCurveTo(x - 60, 92, x - 128, 116); g.lineTo(x - 128, 214); g.quadraticCurveTo(x - 60, 192, x, 220); g.quadraticCurveTo(x + 60, 192, x + 128, 214); g.lineTo(x + 128, 116); g.quadraticCurveTo(x + 60, 92, x, 122); g.fill(); g.strokeStyle = "#173f48"; g.lineWidth = 8; g.beginPath(); g.moveTo(x, 122); g.lineTo(x, 220); g.stroke(); } });   // an open book on both sides
/** evening houses, unlit. k 0 = across the street (in their own shade, windows lit), 1 = the lane behind the door (in full sun), 2 = far roofs in the haze */
const housesT = (k: number) => canvasTex(`v18houses${k}`, 2048, 1024, (g) => {
  const r = rng(50 + k * 7), C = k === 1 ? ["#f0b878", "#f6d6a0", "#e29a68", "#f3c78c", "#e8b08a"] : k === 2 ? ["#d59a86", "#dca78a", "#c98d84"] : ["#9a6660", "#a87c64", "#7f5d66", "#b08a6c", "#8d6a5c"], R = k === 1 ? "#b8694a" : k === 2 ? "#c08078" : "#5e3f4a"; g.clearRect(0, 0, 2048, 1024);
  let x = -30, n = 0; while (x < 2048) {
    const w = (k === 2 ? 150 : 270) + r() * 120, top = (k === 2 ? 470 : 250) + r() * 170, c = C[n % C.length]; g.fillStyle = R; g.beginPath(); if (n % 3 === 1) { g.moveTo(x - 10, top); g.lineTo(x + w * 0.5, top - 150); g.lineTo(x + w + 10, top); } else { g.moveTo(x - 12, top); g.lineTo(x + 34, top - 92); g.lineTo(x + w - 34, top - 92); g.lineTo(x + w + 12, top); } g.fill(); g.fillRect(x + w * 0.7, top - 150, 40, 100);
    g.fillStyle = c; g.fillRect(x, top - 1, w - 4, 1024 - top); const q = g.createLinearGradient(0, top, 0, 1024); q.addColorStop(0, k === 1 ? "rgba(255,236,190,.35)" : "rgba(255,190,130,.22)"); q.addColorStop(1, "rgba(60,20,30,.18)"); g.fillStyle = q; g.fillRect(x, top - 1, w - 4, 1024 - top);
    if (k !== 2) for (let row = 0; top + 60 + row * 190 < 860; row++) { const m = Math.floor((w - 40) / 104), gap = (w - m * 62) / (m + 1); for (let i = 0; i < m; i++) { const wx = x + gap + i * (62 + gap), wy = top + 46 + row * 190, lit = k === 0 && r() < 0.55; g.fillStyle = k === 1 ? "#fff0cf" : "#cfa98a"; g.fillRect(wx - 9, wy - 9, 80, 122); g.fillStyle = lit ? "#ffd27a" : k === 1 ? "#8fa6a8" : "#4c4658"; g.fillRect(wx, wy, 62, 104); g.fillStyle = k === 1 ? "#fff0cf" : "#cfa98a"; g.fillRect(wx + 28, wy, 6, 104); g.fillRect(wx, wy + 44, 62, 6); } }
    x += w; n++;
  }
});
const skyT = (k: number) => canvasTex(`v18sky${k}`, 512, 512, (g) => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, "#7fa3c4"); q.addColorStop(0.3, "#d8b9a4"); q.addColorStop(0.45, k ? "#ffd9a0" : "#ffc684"); q.addColorStop(0.52, k ? "#ffe9bf" : "#ffb566"); q.addColorStop(1, "#c98a66"); g.fillStyle = q; g.fillRect(0, 0, 512, 512); });
const pavT = () => canvasTex("v18pav", 512, 512, (g) => { g.fillStyle = "#7d6558"; g.fillRect(0, 0, 512, 512); const r = rng(7); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { const c = 150 + r() * 34; g.fillStyle = `rgb(${c + 12},${c - 12},${c - 34})`; g.beginPath(); g.roundRect(x * 128 + (y % 2) * 64 + 4, y * 128 + 4, 120, 120, 8); g.fill(); } });
const pawT = () => canvasTex("v18paw", 256, 256, (g) => {                  // one dusty paw print, the toes toward the top; soft crumbs of dust around it
  g.clearRect(0, 0, 256, 256); const r = rng(6), h = g.createRadialGradient(128, 134, 30, 128, 134, 122); h.addColorStop(0, "rgba(238,218,178,.30)"); h.addColorStop(1, "rgba(238,218,178,0)"); g.fillStyle = h; g.fillRect(0, 0, 256, 256);
  const TOES = [[58, 112, 20, 28, -0.45], [100, 66, 21, 31, -0.14], [156, 66, 21, 31, 0.14], [198, 112, 20, 28, 0.45]], pad = () => { g.beginPath(); g.moveTo(128, 122); g.bezierCurveTo(170, 122, 196, 168, 188, 200); g.bezierCurveTo(182, 224, 150, 214, 128, 212); g.bezierCurveTo(106, 214, 74, 224, 68, 200); g.bezierCurveTo(60, 168, 86, 122, 128, 122); };
  g.strokeStyle = g.fillStyle = "rgba(58,28,12,.8)"; g.lineWidth = 17; g.lineJoin = "round"; pad(); g.fill(); g.stroke(); for (const [x, y, a, b, t] of TOES) { g.beginPath(); g.ellipse(x, y, a + 8, b + 8, t, 0, 7); g.fill(); }      // a dark rim: the print also reads inside the strip of sun
  g.fillStyle = "rgba(255,241,210,1)"; g.beginPath(); g.moveTo(128, 122); g.bezierCurveTo(170, 122, 196, 168, 188, 200); g.bezierCurveTo(182, 224, 150, 214, 128, 212); g.bezierCurveTo(106, 214, 74, 224, 68, 200); g.bezierCurveTo(60, 168, 86, 122, 128, 122); g.fill();
  for (const [x, y, a, b, t] of TOES) { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-atop"; for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(120,80,46,${0.4 * r()})`; g.beginPath(); g.arc(30 + r() * 196, 30 + r() * 196, 1.5 + 4 * r(), 0, 7); g.fill(); } g.globalCompositeOperation = "source-over"; for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(246,230,196,${0.25 + 0.4 * r()})`; g.beginPath(); g.arc(24 + r() * 208, 24 + r() * 208, 1.5 + 2.5 * r(), 0, 7); g.fill(); }
});
const beamT = () => canvasTex("v18beam", 256, 64, (g) => { for (let y = 0; y < 64; y++) { const e = Math.sin((Math.PI * (y + 0.5)) / 64) ** 1.4, q = g.createLinearGradient(0, 0, 256, 0); q.addColorStop(0, `rgba(255,214,150,${e})`); q.addColorStop(0.55, `rgba(255,190,110,${e * 0.42})`); q.addColorStop(1, "rgba(255,180,100,0)"); g.fillStyle = q; g.fillRect(0, y, 256, 1); } });
const shadeT = (k: string, a: string, b: string) => canvasTex(`v18shade${k}`, 64, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, a); q.addColorStop(0.55, b); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(0, 0, 64, 256); });

// ================================================================ the fixed parts
const globe = (Q: Parts, x: number, y: number, z: number) => { cyl(Q, "woodD", [x, y - 0.002, z], 0.065, 0.055, 0.022, 28); cyl(Q, "brass", [x, y + 0.018, z], 0.009, 0.009, 0.035, 10); const g = new THREE.SphereGeometry(0.088, 32, 22); g.rotateZ(-0.4); g.translate(x, y + 0.15, z); add(Q, "globe", g); const t = new THREE.TorusGeometry(0.098, 0.0055, 8, 48); t.translate(x, y + 0.15, z); add(Q, "brass", t); };
const vase = (k: string, h: number) => (Q: Parts, x: number, y: number, z: number) => lathe(Q, k, [x, y - 0.002, z], [[0.001, 0], [0.04, 0], [0.062, h * 0.4], [0.03, h * 0.8], [0.036, h], [0.026, h], [0.02, h * 0.8], [0.001, h * 0.78]]);
const trail = (seed: number) => (Q: Parts, x: number, y: number, z: number) => { cyl(Q, "pot", [x, y - 0.002, z], 0.045, 0.058, 0.09, 22); cyl(Q, "soil", [x, y + 0.07, z], 0.05, 0.05, 0.012, 18); leafy(Q, [x, y + 0.075, z], 13, 0.075, seed); };
const build = (): Parts => {
  const P: Parts = {}, B: Buf = { p: [], n: [], u: [] }, { x0, x1, z0, z1, h } = S, D = 0.28;
  box(P, "floor", [x0 - 0.05, x1 + 0.05], [-0.1, 0], [z0 - 0.05, z1 + 0.17]); box(P, "ceil", [x0 - 0.18, x1 + 0.18], [h, h + 0.12], [z0 - 0.1, z1 + 0.1]); for (const z of [-1.45, 0, 1.45]) box(P, "woodB", [x0 - 0.02, x1 + 0.02], [h - 0.1, h + 0.02], [z - 0.07, z + 0.07]);
  box(P, "wall", [x0 - 0.18, x0], [-0.02, h + 0.02], [z0 - 0.18, z1 + 0.18]); box(P, "wall", [x1, x1 + 0.18], [-0.02, h + 0.02], [z0 - 0.18, z1 + 0.18]);
  // the window wall and the door wall with their openings
  for (const [a, b, c, d] of [[x0, -1.2, 0, h], [1.2, x1, 0, h], [-1.2, 1.2, 0, 0.92], [-1.2, 1.2, 2.53, h]]) box(P, "wall", [a, b], [c, d], [z0 - 0.18, z0]);
  for (const [a, b, c, d] of [[x0, -1.27, 0, h], [-0.23, x1, 0, h], [-1.27, -0.23, 2.56, h]]) box(P, "wall", [a, b], [c, d], [z1, z1 + 0.18]);
  // bookcases: the whole right wall, two thirds of the left one, both sides of the window, the wall right of the door
  const L = mtx([x0, 0, 0.5], [0, HP, 0]), Rr = mtx([x1, 0, -2.5], [0, -HP, 0]);
  for (let i = 0; i < 3; i++) unit(P, B, L.clone().multiply(mtx([i * 1.0, 0, 0])), 1.0, D, 11 + i, i === 0 ? [{ row: 3, x: [0.1, 0.36], put: globe }] : i === 1 ? [{ row: 4, x: [0.6, 0.8], put: vase("vaseB", 0.2) }] : []);
  for (let i = 0; i < 5; i++) unit(P, B, Rr.clone().multiply(mtx([i * 1.0, 0, 0])), 1.0, D, 31 + i, i === 2 ? [{ row: 4, x: [0.3, 0.5], put: vase("vaseR", 0.22) }] : i === 3 ? [{ row: 3, x: [0.62, 0.84], put: trail(9) }] : []);
  unit(P, B, mtx([-1.95, 0, z0]), 0.7, D - 0.02, 51); unit(P, B, mtx([1.25, 0, z0]), 0.7, D - 0.02, 52, [{ row: 4, x: [0.08, 0.28], put: trail(4) }]);
  unit(P, B, mtx([0.92, 0, z1], [0, Math.PI, 0]), 1.0, D, 61, [{ row: 4, x: [0.42, 0.68], put: globe }, { row: 5, x: [0.06, 0.24], put: vase("vaseR", 0.2) }]); unit(P, B, mtx([1.93, 0, z1], [0, Math.PI, 0]), 1.0, D, 62, [{ row: 3, x: [0.5, 0.7], put: trail(14) }]);
  // over the window: one long shelf with books, and a row of warm bulbs under it
  box(P, "wood", [-1.27, 1.27], [2.62, 2.65], [z0 - 0.02, z0 + 0.22]); for (const x of [-0.8, 0, 0.8]) box(P, "wood", [x - 0.015, x + 0.015], [2.545, 2.63], [z0 - 0.01, z0 + 0.18]); { const b: Buf = { p: [], n: [], u: [] }; run(b, rng(70), -1.2, 1.2, 2.651, 0.27, 0.2); const g = bufGeo(b); g.translate(0, 0, z0); add(P, "books", g); }
  // over the door the same
  box(P, "wood", [-1.35, -0.12], [2.66, 2.69], [z1 - 0.22, z1 + 0.02]); { const b: Buf = { p: [], n: [], u: [] }; run(b, rng(71), 0.02, 1.2, 0, 0.26, 0.19); const g = bufGeo(b); g.applyMatrix4(mtx([-0.13, 2.691, z1], [0, Math.PI, 0])); add(P, "books", g); }
  // the bay: sill board on a panelled chest, solid sides, posts, one wide clear pane, a row of small amber lights above
  rbox(P, "sill", [0, 0.925, -2.6], [2.5, 0.05, 0.8], 0.012); box(P, "wood", [-1.24, 1.24], [0, 0.91], [z0 - 0.02, z0 + 0.22]); for (let i = 0; i < 4; i++) { const x = -0.9 + i * 0.6; rbox(P, "woodL", [x, 0.5, z0 + 0.222], [0.5, 0.68, 0.02], 0.008); rbox(P, "wood", [x, 0.5, z0 + 0.23], [0.38, 0.56, 0.02], 0.008); } box(P, "woodD", [-1.24, 1.24], [-0.01, 0.09], [z0 + 0.2, z0 + 0.245]);
  for (const s of [-1, 1]) { box(P, "bay", s < 0 ? [-1.24, -1.15] : [1.15, 1.24], [0.94, 2.56], [-2.99, z0 + 0.03]); box(P, "bay", [s * 0.69 - 0.025, s * 0.69 + 0.025], [0.96, 2.52], [-2.985, -2.925]); }
  box(P, "bay", [-1.17, 1.17], [0.94, 0.985], [-2.988, -2.92]); box(P, "bay", [-1.17, 1.17], [2.05, 2.1], [-2.982, -2.922]); box(P, "bay", [-1.2, 1.2], [2.5, 2.6], [-3.04, z0 + 0.03]); for (let i = 0; i < 7; i++) { const x = -0.92 + i * 0.307; if (Math.abs(Math.abs(x) - 0.69) > 0.09) box(P, "bay", [x - 0.012, x + 0.012], [2.09, 2.51], [-2.97, -2.935]); }
  box(P, "wood", [-1.3, 1.3], [2.488, 2.585], [z0 - 0.0, z0 + 0.05]); for (const s of [-1, 1]) box(P, "wood", s < 0 ? [-1.3, -1.225] : [1.225, 1.3], [0.93, 2.52], [z0 - 0.01, z0 + 0.045]);
  // on the sill: books, a geranium, a mug nobody has washed
  { let y = 0.951; const q: Buf = { p: [], n: [], u: [] }; [[0.25, 0.045, 0.1, 5], [0.23, 0.036, -0.12, 9], [0.24, 0.05, 0.22, 2], [0.2, 0.034, -0.05, 13], [0.19, 0.04, 0.3, 20]].forEach(([l, t, a, c]) => { const m = mtx([-1.02, y, -2.74], [0, a, 0]), g: Buf = { p: [], n: [], u: [] }; book(g, new THREE.Vector3(l / 2, 0, 0.085), vy, vx.clone().negate(), vz, t, l, 0.17, c, true); const ge = bufGeo(g); ge.applyMatrix4(m); q.p.push(...ge.attributes.position.array); q.n.push(...ge.attributes.normal.array); q.u.push(...ge.attributes.uv.array); y += t + 0.001; }); add(P, "books", bufGeo(q)); }
  cyl(P, "pot", [0.93, 0.948, -2.6], 0.075, 0.1, 0.16, 28); cyl(P, "pot", [0.93, 1.085, -2.6], 0.108, 0.108, 0.03, 28); cyl(P, "soil", [0.93, 1.1, -2.6], 0.094, 0.09, 0.025, 24); leafy(P, [0.93, 1.1, -2.6], 26, 0.12, 5); { const r = rng(3); for (let i = 0; i < 5; i++) { const a = i * 1.4, x = 0.93 + 0.1 * Math.cos(a), z = -2.6 + 0.1 * Math.sin(a), y = 1.32 + 0.05 * r(); cyl(P, "leaf", [x, 1.12, z], 0.004, 0.004, y - 1.12, 6); for (let k = 0; k < 7; k++) ball(P, "petal", [x + 0.026 * Math.cos(k), y + 0.016 * Math.sin(k * 2.1), z + 0.026 * Math.sin(k)], 0.02, 10); } }
  cyl(P, "vaseB", [-0.85, 0.948, -2.42], 0.034, 0.04, 0.09, 26); { const t = new THREE.TorusGeometry(0.026, 0.007, 8, 22); t.translate(-0.89, 0.995, -2.42); add(P, "vaseB", t); } cyl(P, "soil", [-0.85, 1.03, -2.42], 0.035, 0.034, 0.015, 20);
  // the corner left of the door: wainscot, an armchair, a floor lamp, two pictures
  box(P, "wainscot", [x0 - 0.01, x0 + 0.022], [0, 0.95], [0.52, z1 + 0.01]); box(P, "woodD", [x0 - 0.01, x0 + 0.045], [0.94, 0.985], [0.505, z1 + 0.01]); box(P, "wainscot", [x0 + 0.02, -1.36], [0, 0.948], [z1 - 0.022, z1 + 0.01]); box(P, "woodD", [x0 + 0.03, -1.34], [0.942, 0.987], [z1 - 0.045, z1 + 0.01]);
  at(P, mtx([-1.72, 0, 1.28], [0, 1.95, 0]), (Q) => {
    rbox(Q, "velvet", [0, 0.27, 0.02], [0.74, 0.24, 0.7], 0.06); rbox(Q, "velvetL", [0, 0.44, 0.07], [0.5, 0.15, 0.58], 0.065); at(Q, mtx([0, 0.4, -0.28], [-0.16, 0, 0]), (O) => { rbox(O, "velvet", [0, 0.3, 0], [0.72, 0.72, 0.17], 0.08); rbox(O, "velvetL", [0, 0.27, 0.085], [0.5, 0.52, 0.06], 0.03); }); for (const s of [-1, 1]) { rbox(Q, "velvet", [s * 0.315, 0.45, 0.04], [0.15, 0.32, 0.66], 0.07); for (const z of [-0.24, 0.3]) cyl(Q, "woodD", [s * 0.29, 0, z], 0.016, 0.026, 0.16, 12); }
    at(Q, mtx([0.02, 0.62, -0.08], [-0.42, 0.15, 0.1]), (O) => rbox(O, "pillow", [0, 0.04, 0], [0.36, 0.34, 0.12], 0.058));
  });
  { const [a, b, c] = S.lamp.floor; cyl(P, "brass", [a, 0, c], 0.14, 0.13, 0.025, 36); cyl(P, "brass", [a, 0.02, c], 0.012, 0.012, b - 0.05, 12); }
  // the reading table with the green lamp, a pile of books and an open one
  rbox(P, "woodL", [0.72, 0.725, 1.6], [0.86, 0.04, 0.5], 0.012); box(P, "wood", [0.35, 1.09], [0.62, 0.71], [1.4, 1.8]); for (const x of [0.36, 1.08]) for (const z of [1.41, 1.79]) cyl(P, "wood", [x, 0, z], 0.018, 0.028, 0.7, 14);
  { const [a, , c] = S.lamp.green; cyl(P, "brass", [a, 0.744, c], 0.085, 0.075, 0.022, 32); cyl(P, "brass", [a, 0.76, c], 0.011, 0.011, 0.36, 12); rbox(P, "brass", [a, 1.13, c], [0.24, 0.014, 0.014], 0.005); }
  { const q: Buf = { p: [], n: [], u: [] }; let y = 0.746; [[0.24, 0.05, 7], [0.22, 0.04, 14], [0.2, 0.045, 1]].forEach(([l, t, c], i) => { const V = new THREE.Vector3(1, 0, 0.08 * (i - 1)).normalize(), W = new THREE.Vector3(-V.z, 0, V.x); book(q, new THREE.Vector3(0.84, y, 1.44 + 0.01 * i), vy, V, W, t, l, 0.16, c, true); y += t + 0.001; }); add(P, "books", bufGeo(q)); } for (const s of [-1, 1]) at(P, mtx([0.71 + s * 0.071, 0.757, 1.66], [0, 0, s * 0.09]), (Q) => rbox(Q, "paper", [0, 0, 0], [0.145, 0.018, 0.2], 0.006));
  // the ladder leans on the shelves
  at(P, mtx([1.5, 0.0, 1.62], [0.235, 0, 0]), (Q) => { for (const s of [-1, 1]) rbox(Q, "woodL", [s * 0.2, 1.27, 0], [0.036, 2.5, 0.06], 0.01); for (let i = 0; i < 8; i++) rbox(Q, "woodL", [0, 0.28 + i * 0.29, 0], [0.4, 0.028, 0.05], 0.008); });
  // pictures in the reading corner
  for (const [c, ry, k] of [[[x0, 1.62, 1.16], HP, 0], [[-1.8, 1.66, z1], Math.PI, 1]] as [V3, number, number][]) at(P, mtx(c, [0, ry, 0]), (Q) => { const w = 0.52, hh = 0.66, b = 0.05; box(Q, "brass", [-w / 2, w / 2], [hh / 2 - b, hh / 2], [-0.004, 0.035]); box(Q, "brass", [-w / 2, w / 2], [-hh / 2, -hh / 2 + b], [-0.004, 0.035]); for (const s of [-1, 1]) box(Q, "brass", s < 0 ? [-w / 2, -w / 2 + b] : [w / 2 - b, w / 2], [-hh / 2 + b, hh / 2 - b], [-0.004, 0.035]); plane(Q, `art${k}`, [0, 0, 0.014], w - 0.06, hh - 0.06); });
  // the door frame, a transom light above it, a brass threshold
  for (const s of [-1, 1]) box(P, "trimD", s < 0 ? [-1.31, -1.232] : [-0.268, -0.19], [0, 2.6], [z1 - 0.035, z1 + 0.2]); box(P, "trimD", [-1.33, -0.17], [2.53, 2.62], [z1 - 0.045, z1 + 0.21]); box(P, "trimD", [-1.25, -0.25], [2.108, 2.17], [z1 - 0.025, z1 + 0.19]); box(P, "brass", [-1.24, -0.26], [-0.02, 0.006], [z1 - 0.01, z1 + 0.2]);
  // the pendant's rod
  { const [a, b, c] = S.lamp.pendant; cyl(P, "brass", [a, b + 0.1, c], 0.006, 0.006, h - b - 0.09, 8); cyl(P, "brass", [a, h - 0.03, c], 0.05, 0.05, 0.035, 24); }
  add(P, "books", bufGeo(B)); return P;
};
const facade = (): Parts => {                                               // the front on the street: brick, a dark teal shopfront, the bay's roof, a sign with two lamps
  const P: Parts = {}, zf = -2.8;
  for (const [a, b, c, d] of [[-6, -1.22, G, 7], [1.22, 6, G, 7], [-1.22, 1.22, 2.56, 7]]) box(P, "brick", [a, b], [c, d], [zf, -2.62]);
  box(P, "front", [-1.78, -1.2], [G, 2.74], [zf - 0.05, zf + 0.05]); box(P, "front", [1.2, 1.78], [G, 2.74], [zf - 0.05, zf + 0.05]); for (const s of [-1, 1]) { const o = (a: number, b: number): R2 => (s > 0 ? [a, b] : [-b, -a]); box(P, "front", o(1.52, 1.76), [G, 2.75], [zf - 0.12, zf]); box(P, "frontL", o(1.565, 1.715), [0.2, 2.5], [zf - 0.135, zf - 0.1]); box(P, "front", o(1.49, 1.79), [G - 0.02, 0.1], [zf - 0.15, zf]); box(P, "frontL", o(1.275, 1.47), [1.0, 2.45], [zf - 0.065, zf]); box(P, "frontL", o(1.275, 1.47), [0.12, 0.85], [zf - 0.065, zf]); }
  box(P, "front", [-1.235, 1.235], [G - 0.02, 0.9], [-2.97, -2.7]); for (let i = 0; i < 3; i++) box(P, "frontL", [-1.12 + i * 0.77, -0.42 + i * 0.77], [0.08, 0.76], [-2.985, -2.9]); box(P, "front", [-1.25, 1.25], [G - 0.03, 0.02], [-2.995, -2.7]);
  { const sh = new THREE.Shape([new THREE.Vector2(-3.1, 2.59), new THREE.Vector2(-2.7, 2.59), new THREE.Vector2(-2.7, 2.78)]), g = new THREE.ExtrudeGeometry(sh, { depth: 2.54, bevelEnabled: false }); g.rotateY(-HP); g.translate(1.27, 0, 0); add(P, "copper", g); }
  box(P, "front", [-1.82, 1.82], [2.72, 3.34], [zf - 0.16, zf + 0.02]); box(P, "frontL", [-1.92, 1.92], [3.32, 3.42], [zf - 0.27, zf + 0.03]); plane(P, "sign", [0, 3.035, zf - 0.166], 3.44, 0.5375, [0, Math.PI, 0]);
  for (const x of [-1.0, 1.0]) { cyl(P, "brass", [x, 3.6, zf - 0.4], 0.012, 0.012, 0.42, 10, [HP, 0, 0]); cyl(P, "brass", [x, 3.46, zf - 0.4], 0.09, 0.02, 0.12, 24); cyl(P, "bulb", [x, 3.445, zf - 0.4], 0.05, 0.055, 0.03, 18); }
  for (const x of [-1.9, 0, 1.9]) { box(P, "frontL", [x - 0.52, x + 0.52], [4.2, 5.9], [zf - 0.05, zf + 0.02]); box(P, "winUp", [x - 0.43, x + 0.43], [4.32, 5.8], [zf - 0.056, zf]); box(P, "frontL", [x - 0.02, x + 0.02], [4.3, 5.82], [zf - 0.075, zf]); box(P, "frontL", [x - 0.45, x + 0.45], [5.06, 5.1], [zf - 0.07, zf]); box(P, "frontL", [x - 0.6, x + 0.6], [4.1, 4.21], [zf - 0.16, zf]); }
  for (const x of [-1.64, 1.64]) { rbox(P, "front", [x, G + 0.2, zf - 0.42], [0.36, 0.42, 0.36], 0.02); box(P, "soil", [x - 0.15, x + 0.15], [G + 0.39, G + 0.42], [zf - 0.57, zf - 0.27]); const r = rng(x > 0 ? 4 : 8); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 0.17 * Math.sqrt(r()), y = r(); ball(P, i % 3 ? "leaf" : "leaf2", [x + d * Math.cos(a), G + 0.46 + 0.42 * y * (1 - 2 * d), zf - 0.42 + d * Math.sin(a)], 0.075 + 0.03 * r(), 10); } }
  box(P, "pave", [-8, 8], [G - 0.1, G], [-5.4, -2.65]); box(P, "curb", [-8, 8], [G - 0.12, G - 0.014], [-5.56, -5.38]); box(P, "road", [-14, 14], [G - 0.3, G - 0.13], [-10.6, -5.5]); box(P, "pave", [-24, 24], [G - 0.12, G - 0.01], [-25.5, -10.55]);
  // behind the street door: a step and the lane
  box(P, "curb", [-1.5, 0.0], [G - 0.02, -0.035], [2.64, 3.05]); box(P, "lane", [-8, 8], [G - 0.1, G], [2.7, 11]);
  return P;
};
const leaf = (): Parts => {                                                 // the door itself: hinge at the origin, the leaf runs to +x, its inner face looks to -z
  const P: Parts = {}, w = 0.95, z: R2 = [-0.022, 0.022]; box(P, "door", [0, 0.115], [0.012, 2.095], z); box(P, "door", [w - 0.115, w], [0.012, 2.095], z); box(P, "door", [0.1, w - 0.1], [0.012, 0.24], [-0.0215, 0.0215]); box(P, "door", [0.1, w - 0.1], [0.82, 0.97], [-0.0215, 0.0215]); box(P, "door", [0.1, w - 0.1], [1.96, 2.095], [-0.0215, 0.0215]); box(P, "doorP", [0.106, w - 0.106], [0.23, 0.83], [-0.012, 0.012]); rbox(P, "door", [w / 2, 0.53, 0], [0.6, 0.44, 0.036], 0.01);
  box(P, "door", [w / 2 - 0.014, w / 2 + 0.014], [0.96, 1.97], [-0.017, 0.017]); box(P, "door", [0.1, w - 0.1], [1.45, 1.478], [-0.0165, 0.0165]); rbox(P, "brass", [w / 2, 0.125, -0.0235], [w - 0.12, 0.15, 0.006], 0.002);
  for (const s of [-1, 1]) { rbox(P, "brass", [w - 0.058, 1.0, s * 0.026], [0.05, 0.19, 0.012], 0.005); cyl(P, "brass", [w - 0.058, 1.03, s * 0.026], 0.011, 0.011, 0.045, 12, [s * HP, 0, 0]); ball(P, "brass", [w - 0.058, 1.03, s * 0.08], [0.031, 0.031, 0.024]); } rbox(P, "brass", [w / 2, 0.895, -0.025], [0.26, 0.055, 0.008], 0.003);
  // the bell's spring: screwed to the top rail, a curl of flat brass that reaches into the room
  rbox(P, "brass", [0.7, 2.03, -0.026], [0.05, 0.09, 0.012], 0.004); const c = new THREE.CatmullRomCurve3([[0.7, 2.05, -0.03], [0.7, 2.075, -0.06], [0.7, 2.05, -0.1], [0.7, 2.005, -0.095], [0.7, 1.99, -0.13], [0.7, 2.0, -0.165]].map((p) => new THREE.Vector3(...p))), t = new THREE.TubeGeometry(c, 50, 0.0055, 8); t.translate(-0.7, 0, 0); t.scale(2.4, 1, 1); t.translate(0.7, 0, 0); add(P, "brass", t); return P;
};
const bellG = (): Parts => { const P: Parts = {}; lathe(P, "brass", [0, 0, 0], [[0.001, -0.012], [0.018, -0.014], [0.03, -0.03], [0.036, -0.062], [0.046, -0.086], [0.05, -0.094], [0.045, -0.094], [0.032, -0.062], [0.024, -0.034], [0.001, -0.026]], 36); cyl(P, "brass", [0, -0.014, 0], 0.006, 0.006, 0.018, 10); ball(P, "brassD", [0, -0.098, 0], 0.0125, 16); cyl(P, "brassD", [0, -0.092, 0], 0.003, 0.003, 0.06, 6); return P; };
const bay = (): Parts => { const P: Parts = {}; for (const [a, b] of [[-1.15, -0.71], [-0.67, 0.67], [0.71, 1.15]]) plane(P, "glass", [(a + b) / 2, 1.52, -2.95], b - a, 1.07); plane(P, "amber", [0, 2.3, -2.952], 2.3, 0.4); return P; };

const mats = (): Record<string, THREE.Material> => memo("v18shop:mats", () => ({
  floor: new THREE.MeshStandardMaterial({ map: boardsT(), roughness: 0.55 }), ceil: std("#c9b28c", 0.95), wall: std("#53705c", 0.95, 0, { shadowSide: THREE.DoubleSide }), wainscot: std("#3f5a4a", 0.8), books: new THREE.MeshStandardMaterial({ map: bookT(), roughness: 0.75 }),
  wood: new THREE.MeshStandardMaterial({ map: grain("v18wood", [142, 88, 48], "#3a1a08"), roughness: 0.55 }), woodL: new THREE.MeshStandardMaterial({ map: grain("v18woodL", [176, 116, 66], "#5a2c10"), roughness: 0.5 }), woodD: std("#5a3520", 0.6), woodB: std("#4a2c1a", 0.8), sill: new THREE.MeshStandardMaterial({ map: grain("v18woodS", [186, 124, 70], "#5a2c10"), roughness: 0.42 }),
  bay: std("#e2d2b0", 0.6), trimD: std("#d8c6a0", 0.65, 0, { shadowSide: THREE.DoubleSide }), brass: std("#d7a045", 0.28, 0.75, { envMapIntensity: 2.2 }), brassD: std("#8a5f22", 0.4, 0.6), globe: new THREE.MeshStandardMaterial({ map: globeT(), roughness: 0.4 }), vaseB: std("#3f7f90", 0.25), vaseR: std("#c0593a", 0.3), pot: std("#bf6a45", 0.8), soil: std("#33211a", 1), leaf: std("#4f8a4a", 0.75, 0, { side: THREE.DoubleSide }), leaf2: std("#74a854", 0.75, 0, { side: THREE.DoubleSide }), petal: std("#e2503c", 0.7),
  velvet: std("#a8432f", 0.95), velvetL: std("#be563c", 0.95), pillow: std("#e0b04c", 0.95), paper: std("#efe3c6", 0.9), art0: new THREE.MeshStandardMaterial({ map: artT(0), roughness: 0.8 }), art1: new THREE.MeshStandardMaterial({ map: artT(1), roughness: 0.8 }),
  door: std("#2f7f86", 0.55), doorP: std("#256a72", 0.6), glass: new THREE.MeshPhysicalMaterial({ color: "#ffe6c4", roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }), amber: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb14a").multiplyScalar(1.15), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
}));
const fmats = (brick: THREE.Material): Record<string, THREE.Material> => ({ ...mats(), ...memo("v18shop:fm", () => ({ front: std("#1f525c", 0.6), frontL: std("#2f6a74", 0.6), copper: std("#6f9a86", 0.6), sign: new THREE.MeshBasicMaterial({ map: signT(), color: new THREE.Color(1.05, 1.02, 0.96) }), bulb: glow("#ffe2a8", 3.6), winUp: std("#3a3f4a", 0.2, 0.2, { emissive: new THREE.Color("#ffb860"), emissiveIntensity: 0.35 }), pave: new THREE.MeshStandardMaterial({ map: pavT(), roughness: 0.9 }), curb: std("#a8968a", 0.9), road: std("#5d5458", 0.95), lane: new THREE.MeshBasicMaterial({ map: pavT(), color: new THREE.Color(1.5, 1.25, 0.95) }) } as Record<string, THREE.Material>)), brick });

// ================================================================ moving and loose things
/** the damped swing of the bell after a push at frame `hit`: <BookShop bell={bellSwing(f, 512)} /> */
export const bellSwing = (f: number, hit: number, k = 1) => { const t = (f - hit) / 30; return t <= 0 ? 0 : k * Math.sin(t * 21) * Math.exp(-t * 2.1) * Math.min(1, t * 12); };
const Door: React.FC<{ open: number; bell: number }> = ({ open, bell }) => (<group position={[S.door.x[0], 0, S.door.z + 0.02]} rotation={[0, clamp01(open) * 88 * (Math.PI / 180), 0]}>
  <PartsB id="v18leaf" build={leaf} mats={mats()} />
  <mesh position={[0.475, 1.465, 0]} material={mats().glass} layers={NOINK} renderOrder={6}><planeGeometry args={[0.74, 1.0]} /></mesh>
  <group position={[0.7, 1.992, -0.165]} rotation={[0.75 * bell, 0, 0.35 * bell]} scale={1.15}><PartsB id="v18bell" build={bellG} mats={mats()} /></group>
</group>);

const printsGeo = (from: V3, to: V3, n: number, size: number, bend: number) => {
  const g: THREE.BufferGeometry[] = [], a = Math.atan2(to[0] - from[0], to[2] - from[2]), L = Math.hypot(to[0] - from[0], to[2] - from[2]), pos: number[] = [], uv: number[] = [], nor: number[] = []; void g;
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0, s = i % 2 ? 1 : -1, bow = (v: number) => bend * Math.sin(Math.PI * Math.pow(Math.max(0, v), 0.7)), off = bow(u), da = (bow(Math.min(1, u + 0.02)) - bow(Math.max(0, u - 0.02))) / (0.04 * L), yaw = a + Math.atan(da) + s * 0.1, cx = lerp(from[0], to[0], u) + Math.cos(a) * (off + s * size * 0.62), cz = lerp(from[2], to[2], u) - Math.sin(a) * (off + s * size * 0.62), c = Math.cos(yaw), q = Math.sin(yaw), y = 0.0085 + from[1];
    const pt = (x: number, z: number) => [cx + x * c + z * q, y, cz - x * q + z * c], h = size / 2, A = pt(h, -h * 1.28), B = pt(-h, -h * 1.28), C = pt(-h, h * 1.28), D = pt(h, h * 1.28);   // z+ = the way it walks
    pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1); for (let k = 0; k < 6; k++) nor.push(0, 1, 0);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); return o;
};
/** dusty paw prints from `from` to `to` (floor points), left and right in turn. size = one print (m), bend = how far the trail curves to the side (m), o = opacity */
export const PawPrints: React.FC<{ from?: V3; to?: V3; n?: number; size?: number; bend?: number; o?: number }> = ({ from = [-0.66, 0, 0.56], to = GAP, n = 9, size = 0.165, bend = -0.17, o = 0.9 }) => {
  const g = memo(`v18prints:${from}:${to}:${n}:${size}:${bend}`, () => printsGeo(from, to, n, size, bend)), q = Math.round(o * 20);
  return q < 1 ? null : <mesh geometry={g} renderOrder={3} receiveShadow layers={NOINK} material={M(`paw${q}`, () => new THREE.MeshStandardMaterial({ map: pawT(), transparent: true, opacity: q / 20, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))} />;
};
const leashGeo = () => { const P: Parts = {}, R = 0.0155;
  // from the clip near the rug, two lazy bends, then the hand loop; where the strap crosses itself it climbs over
  const pts: V3[] = [[-0.3, 0, -0.42], [-0.12, 0, -0.33], [0.03, 0, -0.14], [-0.08, 0, 0.03], [-0.3, 0, 0.06], [-0.4, 0, 0.2], [-0.24, 0, 0.34], [-0.02, 0, 0.36], [0.16, 0, 0.45], [0.2, 0, 0.6], [0.06, 0, 0.68], [-0.06, 0, 0.58], [-0.03, 0.012, 0.44], [0.03, 0.022, 0.365], [0.05, 0.01, 0.3]];
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1] + R * 0.7, p[2])), false, "centripetal"), g = new THREE.TubeGeometry(c, 260, R, 10), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const q = c.getPointAt(Math.floor(i / 11) / 260); p.setY(i, q.y + (p.getY(i) - q.y) * 0.5); } g.computeVertexNormals(); add(P, "strap", g);
  ball(P, "strap", [0.05, 0.017, 0.3], [0.013, 0.008, 0.013], 12); rbox(P, "brass", [-0.33, 0.012, -0.43], [0.06, 0.017, 0.022], 0.007, 0.35); const t = new THREE.TorusGeometry(0.02, 0.0055, 10, 28); t.rotateX(HP); t.translate(-0.375, 0.009, -0.447); add(P, "brass", t); return P; };
/** the dropped leash; `at` = LEASH moves the whole thing, yaw in degrees */
export const Leash: React.FC<{ at?: V3; yaw?: number; color?: string }> = ({ at: p = LEASH, yaw = 0, color = "#e0452f" }) => <group position={[p[0], p[1] + 0.0065, p[2]]} rotation={[0, yaw * Math.PI / 180, 0]}><PartsB id="v18leash" build={leashGeo} mats={{ brass: mats().brass, strap: M(`strap${color}`, () => std(color, 0.7)) }} /></group>;

const Lamps: React.FC = () => { const g = S.lamp.green, f = S.lamp.floor, p = S.lamp.pendant; return (<>
  {/* the green banker's lamp: a half pipe of glass that glows from inside */}
  <mesh position={[g[0], g[1] - 0.012, g[2]]} rotation={[0, 0, HP]} layers={NOINK} castShadow={false} geometry={memo("v18shop:greenG", () => new THREE.CylinderGeometry(0.075, 0.075, 0.3, 32, 1, true, 0, Math.PI))} material={M("green", () => new THREE.MeshBasicMaterial({ map: shadeT("g", "#0f6a42", "#3fd08a"), color: new THREE.Color(1.7, 1.9, 1.6), side: THREE.DoubleSide }))} />
  <mesh position={[g[0], g[1] - 0.022, g[2]]} rotation={[0, 0, HP]} layers={NOINK} material={M("tube", () => glow("#fff0c4", 4))}><capsuleGeometry args={[0.02, 0.17, 6, 14]} /></mesh>
  <mesh position={f} layers={NOINK} geometry={memo("v18shop:floorG", () => new THREE.CylinderGeometry(0.13, 0.21, 0.27, 40, 1, true))} material={M("shade", () => new THREE.MeshBasicMaterial({ map: shadeT("f", "#f2a24e", "#ffdfa0"), color: new THREE.Color(2.1, 1.9, 1.6), side: THREE.DoubleSide }))} /><mesh position={[f[0], f[1] - 0.02, f[2]]} layers={NOINK} material={M("bulbF", () => glow("#fff0cc", 4))}><sphereGeometry args={[0.04, 16, 12]} /></mesh>
  <mesh position={[p[0], p[1] + 0.06, p[2]]} layers={NOINK} castShadow={false} geometry={memo("v18shop:pendG", () => new THREE.LatheGeometry(([[0.02, 0.07], [0.06, 0.06], [0.12, 0.0], [0.16, -0.08]] as R2[]).map(([a, b]) => new THREE.Vector2(a, b)), 40))} material={M("pend", () => std("#c98a3a", 0.35, 0.6, { side: THREE.DoubleSide, emissive: new THREE.Color("#ff9a3a"), emissiveIntensity: 0.25 }))} /><mesh position={[p[0], p[1], p[2]]} layers={NOINK} material={M("bulbP", () => glow("#ffeec0", 4.2))}><sphereGeometry args={[0.045, 18, 14]} /></mesh>
  {/* a string of small warm bulbs over the window, inside */}
  <Inst geo={memo("v18shop:fairyG", () => new THREE.SphereGeometry(0.017, 12, 10))} mat={M("fairy", () => glow("#ffd48a", 3.4))} count={17} fill={(im) => { for (let i = 0; i < 17; i++) { const x = -1.12 + i * 0.14, u = ((i % 4) + 0.0) / 4; setInst(im, i, [x, 2.47 - 0.05 * Math.sin(Math.PI * u), S.z0 + 0.085], [0, 0, 0], 1); } }} />
  <mesh layers={NOINK} material={M("wire", () => std("#4a2c1a", 0.8))} geometry={memo("v18shop:wireG", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => new THREE.Vector3(-1.12 + i * 0.14, 2.488 - 0.05 * Math.sin((Math.PI * (i % 4)) / 4), S.z0 + 0.085))), 90, 0.0045, 6))} />
</>); };
const Cushion: React.FC = () => { const g = memo("v18shop:cushG", () => { const q = new THREE.SphereGeometry(1, 56, 30), p = q.attributes.position as THREE.BufferAttribute, uv = q.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sq = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.62), X = 0.33 * sq(x), Z = 0.215 * sq(z), rr = Math.hypot(X / 0.3, Z / 0.2), dip = y > 0 ? 0.02 * Math.max(0, 1 - rr * rr) : 0; p.setXYZ(i, X, 0.052 * sq(y) - dip, Z); uv.setXY(i, X * 2.3, Z * 2.3); } q.computeVertexNormals(); return q; });
  return <group position={[CAT[0], 1.0, CAT[2] - 0.01]}><mesh geometry={g} castShadow receiveShadow layers={NOINK} material={M("cord", () => new THREE.MeshStandardMaterial({ map: cordT(), roughness: 1 }))} /></group>; };

const SUN: Record<"window" | "door", V3> = { window: [0.14, 0.33, -0.93], door: [-0.1, 0.42, 0.9] };
/** the low sun made visible: soft slanted sheets from the window (or from the gap of the door) and slow specks of dust inside them */
const Beams: React.FC<{ f: number; from: "window" | "door"; k: number; open: number }> = ({ f, from, k, open }) => {
  const d = new THREE.Vector3(...SUN[from]).normalize().negate(), W = from === "window", n = W ? 7 : 3, geo = memo(`v18beam:${from}:${W ? 0 : Math.round(open * 50)}`, () => {
    const B: Buf = { p: [], n: [], u: [] }, th = clamp01(open) * 88 * (Math.PI / 180), xa = W ? -0.6 : S.door.x[0] + 0.95 * Math.cos(th) + 0.03, xb = W ? 0.6 : S.door.x[1] - 0.03, L = W ? 3.7 : 3.4;
    for (let i = 0; i < n; i++) { const x = lerp(xa, xb, n > 1 ? i / (n - 1) : 0.5), y0 = W ? 1.06 : 0.1, y1 = W ? 2.03 : 2.04, z = W ? -2.9 : 2.44, a = new THREE.Vector3(x, y0, z), b = new THREE.Vector3(x, y1, z), c = b.clone().addScaledVector(d, L), e = a.clone().addScaledVector(d, L); for (const [q, u, v] of [[a, 0, 0], [e, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [b, 0, 1]] as [THREE.Vector3, number, number][]) { B.p.push(q.x, q.y, q.z); B.n.push(1, 0, 0); B.u.push(u, v); } } return bufGeo(B); });
  const c0 = useStage().cam0.pos, q = Math.round(k * (W && c0[2] < -2.4 ? 0.2 : 1) * 20); if (q < 1) return null;   // seen from the street the sheets would lie over the faces: only a hint of them
  return (<><mesh geometry={geo} layers={NOINK} renderOrder={20} material={M(`beam${from}${q}`, () => new THREE.MeshBasicMaterial({ map: beamT(), transparent: true, opacity: (W ? 0.045 : 0.11) * (q / 20), depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))} />
    <Inst geo={memo("v18shop:moteG", () => new THREE.OctahedronGeometry(1, 1))} mat={M("mote", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffdf9e").multiplyScalar(1.6), transparent: true, opacity: 0.55, depthWrite: false }))} count={70} fill={(im) => { const r = rng(W ? 5 : 9), t = f / 30; for (let i = 0; i < 70; i++) { const u = r(), v = r(), w = r(), s = 0.0013 + 0.0015 * r(), ph = r() * TAU, l = 0.25 + 2.9 * u, x = (W ? lerp(-0.6, 0.6, v) : lerp(-0.85, -0.3, v)) + d.x * l + 0.05 * Math.sin(t * 0.35 + ph), y = (W ? lerp(1.05, 2.0, w) : lerp(0.5, 2.0, w)) + d.y * l + 0.04 * Math.sin(t * 0.27 + ph * 2), z = (W ? -2.85 : 2.4) + d.z * l + 0.05 * Math.sin(t * 0.31 + ph * 3); setInst(im, i, [x, y, z], [0, ph, 0], y > 0.05 ? s : 0.00001); } }} /></>);
};
const TREES: TreeI[] = ([[6.7, -18, 0.42, 0, 3], [-3.4, -19, 0.4, 0, 6], [11.5, -19, 0.46, 3, 9], [-9.5, -18, 0.44, 0, 12]] as [number, number, number, 0 | 3, number][]).map(([x, z, s, sp, seed]) => ({ x, y: G, z, s, sy: 0.95, yaw: seed, sp, far: true, tint: 0.95, seed }));
const Outside: React.FC<{ brick: THREE.Material }> = ({ brick }) => { const card = (k: string, t: THREE.Texture, p: V3, w: number, h: number, c: [number, number, number], ry = 0) => <mesh position={p} rotation={[0, ry, 0]} layers={NOINK} material={M(k, () => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(...c), alphaTest: 0.5, fog: false }))}><planeGeometry args={[w, h]} /></mesh>; return (<>
  <mesh layers={NOINK} renderOrder={-10} frustumCulled={false} material={M("sky", () => new THREE.MeshBasicMaterial({ map: skyT(0), color: new THREE.Color(1.25, 1.15, 1.05), side: THREE.BackSide, depthWrite: false, fog: false }))}><sphereGeometry args={[90, 40, 24]} /></mesh>
  <PartsB id="v18facade" build={facade} mats={fmats(brick)} noCast={["pave", "road", "curb", "lane", "sign", "bulb"]} noShadow={["lane", "sign", "bulb"]} />
  {card("far", housesT(2), [2, 4.6, -44], 44, 15, [1.25, 1.12, 1])}{[-17, -1, 15].map((x) => <React.Fragment key={x}>{card("near", housesT(0), [x, 3.75, x === -1 ? -25.1 : -25], 16.08, 8, [1.05, 1, 1])}</React.Fragment>)}
  {[1.2, -6.5].map((x) => <group key={x} position={[x, G, -10.9]}><mesh layers={NOINK} position={[0, 1.4, 0]} material={M("post", () => std("#26383a", 0.6))}><cylinderGeometry args={[0.035, 0.055, 2.8, 14]} /></mesh><mesh layers={NOINK} position={[0, 2.78, 0]} material={M("post", () => std("#26383a", 0.6))}><cylinderGeometry args={[0.13, 0.05, 0.08, 20]} /></mesh><mesh layers={NOINK} position={[0, 2.97, 0]} material={M("lampG", () => glow("#ffdc9a", 3.2))}><sphereGeometry args={[0.17, 24, 18]} /></mesh><mesh layers={NOINK} position={[0, 3.15, 0]} material={M("post", () => std("#26383a", 0.6))}><cylinderGeometry args={[0.02, 0.11, 0.09, 20]} /></mesh></group>)}{card("lane", housesT(1), [-1.4, 3.6, 10], 17, 9, [1.75, 1.5, 1.2], Math.PI)}
  <BackTrees trees={TREES} id="v18shop" />
</>); };

// ================================================================ the shop
export type BookShopProps = { f?: number; target?: V3; size?: number; door?: number; bell?: number; sun?: "window" | "door"; sunI?: number; beams?: number; glass?: boolean; rug?: boolean; cushion?: boolean };
export const BookShop: React.FC<BookShopProps> = ({ f = 0, target = [0, 1, -0.6], size = 3.4, door = 0, bell = 0, sun = "window", sunI = 3.4, beams = 1, glass = true, rug = true, cushion = true }) => {
  const font = useTownFonts(), brick = usePBR({ albedo: "world/tex/red_brick_03/diff.jpg", normal: "world/tex/red_brick_03/nor.jpg", repeat: [0.8, 0.8], roughnessValue: 0.95, color: "#d8a890" }); if (!font || !brick) return null;
  const m = mats(), L = S.lamp, o = clamp01(door);
  return (<>
    <LookRig look="interior" background sunWorld={SUN[sun]} target={target} shadowSize={size} keyColor="#ffc78c" keyI={sunI} sky="#d9d0dc" ground="#6a5046" fillI={0.62} bg="#e9b98a" envI={0.25} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.25} rotation={40} />
    <PartsB id="v18shop" build={build} mats={m} />
    {glass ? <PartsB id="v18bay" build={bay} mats={m} noCast={["glass", "amber"]} noShadow={["glass", "amber"]} /> : null}
    <mesh position={[-0.75, 2.35, S.z1 + 0.1]} layers={NOINK} material={m.glass} renderOrder={6}><planeGeometry args={[0.98, 0.37]} /></mesh>
    {cushion ? <Cushion /> : null}<Door open={o} bell={bell} /><Lamps /><Outside brick={brick} />
    {rug ? <mesh position={S.rug.at} rotation={[-HP, 0, 0]} receiveShadow layers={NOINK} material={M("rug", () => new THREE.MeshStandardMaterial({ map: rugT(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))}><planeGeometry args={[S.rug.w, S.rug.d]} /></mesh> : null}
    <Blob p={[-1.72, 0.004, 1.28]} sx={1.15} sz={1.1} o={0.6} /><Blob p={[0.72, 0.004, 1.6]} sx={1.1} sz={0.75} o={0.5} />
    <Beams f={f} from={sun} k={sun === "door" ? beams * Math.min(1, o * 3) : beams} open={o} />
    <pointLight position={[L.floor[0] + 0.05, L.floor[1] + 0.02, L.floor[2] - 0.1]} color="#ffb765" intensity={3.2} distance={4.6} decay={1.7} />
    <pointLight position={[L.green[0], L.green[1] - 0.12, L.green[2] - 0.05]} color="#ffd890" intensity={1.5} distance={2.6} decay={1.7} />
    <pointLight position={[L.pendant[0], L.pendant[1] - 0.1, L.pendant[2]]} color="#ffc27a" intensity={3.6} distance={5.5} decay={1.6} />
    <pointLight position={[0, 2.12, -1.4]} color="#ffd0a0" intensity={3.2} distance={3.6} decay={1.6} />
    <pointLight position={[-0.7, 1.5, S.z1 - 0.35]} color="#ffc27a" intensity={0.6 + 2.2 * o} distance={3.4} decay={1.6} />
  </>);
};
