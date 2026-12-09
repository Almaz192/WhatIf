// What If 05 "No Sleep" (agent E): the old couple's bedroom, built for s12 / s13 (the wife falls asleep holding his hand,
// then her empty side of the bed and him alone at the window). Warm and lived-in: faded rose-beige striped wallpaper, a
// double bed (full size) with a patchwork quilt (a cloth grid redrawn every frame so it always lies OVER her body), a
// wooden headboard, two plump pillows, a nightstand with a glowing bedside lamp and framed photos, a wooden chair at
// the bed with her cardigan over its back, a dresser with a gallery of family photos, an armchair at the window, a
// braided rug, curtains - and the window shows the night street (`OldView`: a painted night dome + a few real things).
// Layout numbers are in OLD (metres, y up, floor y = 0, the bed's head on the back wall z = Z0, the window in the left
// wall x = X0). Static geometry is built once (memo) and merged per material; only the quilt moves (her breathing).
// Render-safe: materials in useMemo, geometry in memo, everything the picture depends on is written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo } from "../util";
import { usePBR } from "../../engine/assets";
import { youMats } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import type { Bone } from "../../cast/rig";

export type V3 = [number, number, number];

export const OLD = {
  X0: -2.3, X1: 2.3, Z0: -2.4, Z1: 2.4, H: 2.55, T: 0.12,
  /** the full-size bed: the mattress footprint and its top; her side is +x (the chair side), his is -x */
  bed: { x0: -0.69, x1: 0.69, z0: -2.36, z1: -0.28, top: 0.55 },
  /** the window opening in the left wall */
  win: { z0: -1.6, z1: -0.2, y0: 0.9, y1: 2.1 },
  /** the pillows (centre of the footprint, half sizes): hers on +x, his on -x */
  pillowW: { x: 0.31, z: -1.97, hw: 0.285, hd: 0.2, hh: 0.075 },
  pillowH: { x: -0.31, z: -1.97, hw: 0.285, hd: 0.2, hh: 0.075 },
  /** her nightstand (bedside lamp) and the lamp's bulb */
  stand: { x0: 0.76, x1: 1.2, z0: -2.38, z1: -1.96, h: 0.58 },
  lamp: [0.98, 1.0, -2.17] as V3,
  /** the wooden chair beside the bed (seat centre, faces the bed: -x), seat height */
  chair: { x: 1.08, z: -1.38, seat: 0.45, w: 0.46, d: 0.46, yaw: Math.PI / 4 },
  /** the armchair at the window (seat centre, faces the window) */
  arm: { x: -1.7, z: -0.9, seat: 0.46, yaw: (10 * Math.PI) / 180 },
};
export const BED_FOOT_Z = OLD.bed.z1;

// ---------------------------------------------------------------- canvas textures (no text, no brands)
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  return memo(`oldTex:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}
const grain = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number) => {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd(i) < 0.5 ? "0,0,0" : "255,255,255"},${a * rnd(i * 5)})`; g.fillRect(rnd(i * 3) * w, rnd(i * 7) * h, 2, 2); }
};
/** faded rose-beige wallpaper: soft vertical stripes with tiny sprigs (tileable, 0.5 m per tile) */
const wallpaperTex = () => canvasTex("wallpaper", 512, 512, (g) => {
  g.fillStyle = "#e6d3bb"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 128) {
    g.fillStyle = "#dcc4aa"; g.fillRect(x + 6, 0, 22, 512);
    g.fillStyle = "#d3b69c"; g.fillRect(x + 6, 0, 3, 512); g.fillRect(x + 25, 0, 3, 512);
    for (let y = 32; y < 512; y += 128) {
      const cx = x + 64 + 32 * ((y / 128) % 2 ? 1 : -1), cy = y + 32;
      g.fillStyle = "#c98f84"; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, 5, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = "#e9c46a"; g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#a3a37c"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy + 9); g.quadraticCurveTo(cx + 6, cy + 24, cx + 2, cy + 38); g.stroke();
    }
  }
  grain(g, 512, 512, 5000, 0.06);
}, true);
/** the patchwork quilt: a grid of muted squares with stitched seams (the cloth maps u across, v along the bed) */
const quiltTex = () => canvasTex("quilt", 1024, 1024, (g) => {
  const cols = ["#b8503f", "#e2c78a", "#6f8f86", "#f1e6cf", "#8c5a7a", "#d99a5b", "#7d9a5f", "#c9b6a0"];
  const N = 9, s = 1024 / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = Math.floor(rnd(i * 13 + j * 7 + 3) * cols.length);
    g.fillStyle = cols[k]; g.fillRect(i * s, j * s, s, s);
    if ((i + j) % 2 === 0) { g.fillStyle = cols[(k + 3) % cols.length]; g.beginPath(); g.moveTo(i * s + s / 2, j * s + 12); g.lineTo(i * s + s - 12, j * s + s / 2); g.lineTo(i * s + s / 2, j * s + s - 12); g.lineTo(i * s + 12, j * s + s / 2); g.fill(); }
    g.strokeStyle = "rgba(60,40,30,0.35)"; g.lineWidth = 3; g.setLineDash([9, 7]); g.strokeRect(i * s + 5, j * s + 5, s - 10, s - 10); g.setLineDash([]);
  }
  grain(g, 1024, 1024, 20000, 0.07);
});
const rugTex = () => canvasTex("rug", 512, 512, (g) => {
  g.fillStyle = "#7d3b32"; g.fillRect(0, 0, 512, 512);
  const rings = ["#e2c78a", "#4f6f68", "#c98f6a", "#2f3f4a", "#e2c78a"];
  rings.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 232 - i * 44, 0, Math.PI * 2); g.stroke(); });
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.1 * rnd(i)})`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 2, 2); }
});
/** framed pictures: tiny hand-painted family photos (sepia and colour), a landscape. No text. */
type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const person = (g: CanvasRenderingContext2D, x: number, y: number, s: number, skin: string, hair: string, cloth: string, dress = false) => {
  g.fillStyle = cloth; g.beginPath();
  if (dress) { g.moveTo(x - 0.9 * s, y + 3.4 * s); g.lineTo(x - 0.45 * s, y + 0.9 * s); g.lineTo(x + 0.45 * s, y + 0.9 * s); g.lineTo(x + 0.9 * s, y + 3.4 * s); }
  else { g.moveTo(x - 0.8 * s, y + 3.4 * s); g.lineTo(x - 0.7 * s, y + 1.0 * s); g.lineTo(x + 0.7 * s, y + 1.0 * s); g.lineTo(x + 0.8 * s, y + 3.4 * s); }
  g.fill();
  g.fillStyle = skin; g.beginPath(); g.ellipse(x, y + 0.2 * s, 0.5 * s, 0.62 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = hair; g.beginPath(); g.ellipse(x, y - 0.12 * s, 0.56 * s, 0.4 * s, 0, Math.PI, 0); g.fill();
};
const PHOTOS: Record<string, Painter> = {
  wedding: (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#d8c4a0"); bg.addColorStop(1, "#a98d68"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    person(g, w * 0.38, h * 0.22, w * 0.15, "#e3c4a0", "#3a2a20", "#2b2a2e"); person(g, w * 0.64, h * 0.24, w * 0.14, "#e3c4a0", "#5a3a2a", "#f1ebdc", true);
    g.fillStyle = "#f1ebdc"; g.beginPath(); g.arc(w * 0.64, h * 0.28, w * 0.12, Math.PI * 1.05, Math.PI * 1.95); g.fill(); grain(g, w, h, 1500, 0.1);
  },
  family: (g, w, h) => {
    g.fillStyle = "#8fb0a0"; g.fillRect(0, 0, w, h); g.fillStyle = "#6d8f58"; g.fillRect(0, h * 0.72, w, h * 0.28);
    person(g, w * 0.3, h * 0.2, w * 0.13, "#e8c4a0", "#4a3a30", "#a8503f"); person(g, w * 0.7, h * 0.22, w * 0.12, "#e8c4a0", "#7a4a30", "#4f6f9a", true);
    person(g, w * 0.5, h * 0.42, w * 0.085, "#e8c4a0", "#7a4a30", "#e2c78a", true); grain(g, w, h, 1200, 0.08);
  },
  baby: (g, w, h) => {
    g.fillStyle = "#e9d9bd"; g.fillRect(0, 0, w, h); g.fillStyle = "#f4efe3"; g.beginPath(); g.ellipse(w * 0.5, h * 0.62, w * 0.34, h * 0.24, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e8c4a0"; g.beginPath(); g.arc(w * 0.5, h * 0.4, w * 0.17, 0, Math.PI * 2); g.fill(); g.fillStyle = "#c9a37a"; g.beginPath(); g.arc(w * 0.5, h * 0.31, w * 0.1, Math.PI, 0); g.fill(); grain(g, w, h, 1000, 0.08);
  },
  night: (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#d98a6a"); bg.addColorStop(0.6, "#e9b46a"); bg.addColorStop(1, "#f2d8a0"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = "#f7efdc"; g.beginPath(); g.arc(w * 0.62, h * 0.38, w * 0.1, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#5e80a6"; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.62); g.lineTo(w * 0.3, h * 0.45); g.lineTo(w * 0.55, h * 0.7); g.lineTo(w * 0.8, h * 0.5); g.lineTo(w, h * 0.66); g.lineTo(w, h); g.fill();
    g.fillStyle = "#2f6f73"; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.82); g.lineTo(w * 0.4, h * 0.72); g.lineTo(w, h * 0.86); g.lineTo(w, h); g.fill();
  },
  girl: (g, w, h) => {
    g.fillStyle = "#d9b8a0"; g.fillRect(0, 0, w, h);
    person(g, w * 0.5, h * 0.28, w * 0.2, "#e8c4a0", "#7a4a30", "#dd7a8a", true);
    g.fillStyle = "#f4efe3"; g.beginPath(); g.ellipse(w * 0.76, h * 0.7, w * 0.07, h * 0.13, 0.2, 0, Math.PI * 2); g.fill(); grain(g, w, h, 1000, 0.08);
  },
};
const photoTex = (k: keyof typeof PHOTOS) => canvasTex(`photo:${k}`, 256, 320, (g) => PHOTOS[k](g, 256, 320));
const dotTex = () => canvasTex("glow", 128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,0.45)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});

// ---------------------------------------------------------------- geometry helpers (merged per material key)
type Parts = Record<string, THREE.BufferGeometry[]>;
const add = (P: Parts, k: string, g: THREE.BufferGeometry, tile = 0) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
  if (tile > 0) {   // world-scaled UVs (one texture tile = `tile` metres) from the face the vertex belongs to
    const p = n.attributes.position as THREE.BufferAttribute, nm = n.attributes.normal as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(nm.getX(i)), ay = Math.abs(nm.getY(i)), az = Math.abs(nm.getZ(i));
      const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
      uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
    }
    n.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  } else if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  (P[k] ??= []).push(n);
};
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number], tile = 0) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g, tile);
};
const rbox = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number], r: number) => {
  const g = new RoundedBoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0], 3, r);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(c[0], c[1] + h / 2, c[2]); add(P, k, g); };
/** a soft superellipsoid blob (pillow, cushion, folded cloth) with seeded lumps */
const puff = (P: Parts, k: string, c: V3, s: V3, n: number, lump = 0, seed = 0, rot: V3 = [0, 0, 0]) => {
  const g = new THREE.SphereGeometry(1, 40, 24);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const q = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n);
    x *= q; y *= q; z *= q;
    const l = 1 + lump * (Math.sin(x * 7 + seed) * Math.sin(z * 6 + seed * 2) + 0.5 * Math.sin(y * 9 + seed * 3));
    p.setXYZ(i, x * s[0] * l, y * s[1] * l, z * s[2] * l);
  }
  g.computeVertexNormals();
  if (rot[0] || rot[1] || rot[2]) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  g.translate(c[0], c[1], c[2]);
  add(P, k, g);
};
/** a hanging curtain: pleats along z, from y0 to y1, at x */
const curtain = (P: Parts, k: string, x: number, z0: number, z1: number, y0: number, y1: number, amp = 0.03) => {
  const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0, 30, 6);
  g.rotateY(Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const zz = p.getZ(i), yy = p.getY(i);
    p.setXYZ(i, x + amp * Math.sin(zz * 36) * (0.8 + 0.2 * (yy / (y1 - y0) + 0.5)), (y0 + y1) / 2 + yy, (z0 + z1) / 2 + zz);
  }
  g.computeVertexNormals();
  add(P, k, g);
};
/** a chair with a back, facing -x when rot = 0 (back at +x): seat centre (x, z) */
function chair(P: Parts, c: { x: number; z: number; seat: number; w: number; d: number }, wood: string, pad: string) {
  const { x, z, seat, w, d } = c, hx = d / 2, hz = w / 2;
  rbox(P, pad, [x - hx, x + hx], [seat - 0.05, seat], [z - hz, z + hz], 0.02);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(P, wood, [x + sx * (hx - 0.03), 0, z + sz * (hz - 0.03)], 0.026, 0.02, seat - 0.05, 10);
  box(P, wood, [x - hx, x + hx], [seat - 0.09, seat - 0.05], [z - hz, z + hz]);
  for (const sz of [-1, 1]) cyl(P, wood, [x + hx - 0.03, seat, z + sz * (hz - 0.03)], 0.024, 0.022, 0.5, 10);
  box(P, wood, [x + hx - 0.055, x + hx - 0.005], [seat + 0.42, seat + 0.5], [z - hz, z + hz]);
  for (let i = 0; i < 4; i++) { const zz = z - hz + 0.06 + i * ((w - 0.12) / 3); box(P, wood, [x + hx - 0.045, x + hx - 0.015], [seat + 0.1, seat + 0.42], [zz - 0.015, zz + 0.015]); }
}
/** a cushioned armchair facing -x: seat centre (x, z) */
function armchair(P: Parts, c: { x: number; z: number; seat: number }, cloth: string, wood: string) {
  const { x, z, seat } = c;
  rbox(P, cloth, [x - 0.4, x + 0.4], [0.16, seat - 0.1], [z - 0.3, z + 0.3], 0.04);                 // base
  puff(P, cloth, [x, seat - 0.04, z], [0.4, 0.09, 0.3], 2.8, 0.02, 3);                                // seat cushion
  rbox(P, cloth, [x + 0.3, x + 0.46], [0.2, seat + 0.5], [z - 0.38, z + 0.38], 0.06);                  // back
  rbox(P, cloth, [x - 0.4, x + 0.4], [0.2, seat + 0.2], [z - 0.38, z - 0.24], 0.05);                  // arms
  rbox(P, cloth, [x - 0.4, x + 0.4], [0.2, seat + 0.2], [z + 0.24, z + 0.38], 0.05);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(P, wood, [x + sx * 0.36, 0, z + sz * 0.3], 0.03, 0.022, 0.17, 10);
}

/** build parts around the origin (a piece facing -x), then turn them by yaw and move them to (x, z) */
function placed(P: Parts, x: number, z: number, yaw: number, fn: (Q: Parts) => void) {
  const Q: Parts = {}; fn(Q);
  for (const [k, gs] of Object.entries(Q)) for (const g of gs) { g.rotateY(yaw); g.translate(x, 0, z); (P[k] ??= []).push(g); }
}

function build() {
  const P: Parts = {};
  const { X0, X1, Z0, Z1, H, T, win, bed, stand } = OLD;
  const Tw = 1.0;                                                                  // wallpaper tile size (m)
  // ---- shell: the left wall has the window hole
  box(P, "wall", [X0 - T, X0], [0, H], [Z0, win.z0], Tw);
  box(P, "wall", [X0 - T, X0], [0, H], [win.z1, Z1], Tw);
  box(P, "wall", [X0 - T, X0], [0, win.y0], [win.z0, win.z1], Tw);
  box(P, "wall", [X0 - T, X0], [win.y1, H], [win.z0, win.z1], Tw);
  box(P, "wall", [X0 - T, X1 + T], [0, H], [Z0 - T, Z0], Tw);
  box(P, "wall", [X1, X1 + T], [0, H], [Z0, Z1], Tw);
  box(P, "wall", [X0 - T, X1 + T], [0, H], [Z1, Z1 + T], Tw);
  box(P, "ceil", [X0 - T, X1 + T], [H, H + 0.1], [Z0 - T, Z1 + T]);
  box(P, "trim", [X0, X1], [0, 0.11], [Z0, Z0 + 0.02]);
  box(P, "trim", [X0, X0 + 0.02], [0, 0.11], [Z0, win.z0]); box(P, "trim", [X0, X0 + 0.02], [0, 0.11], [win.z1, Z1]);
  box(P, "trim", [X1 - 0.02, X1], [0, 0.11], [Z0, Z1]);
  box(P, "trim", [X0, X1], [H - 0.08, H], [Z0, Z0 + 0.02]);
  // ---- window: frame + a cross bar, the sill, the trim, a curtain rod and open curtains
  const wx: [number, number] = [X0 - T * 0.62, X0 - T * 0.38], b = 0.05;
  box(P, "frame", wx, [win.y0, win.y0 + b], [win.z0, win.z1]);
  box(P, "frame", wx, [win.y1 - b, win.y1], [win.z0, win.z1]);
  box(P, "frame", wx, [win.y0, win.y1], [win.z0, win.z0 + b]);
  box(P, "frame", wx, [win.y0, win.y1], [win.z1 - b, win.z1]);
  const zm = (win.z0 + win.z1) / 2, ym = (win.y0 + win.y1) / 2;
  box(P, "frame", wx, [win.y0, win.y1], [zm - 0.022, zm + 0.022]);
  box(P, "frame", wx, [ym - 0.022, ym + 0.022], [win.z0, win.z1]);
  box(P, "frame", [X0 - 0.005, X0 + 0.2], [win.y0 - 0.04, win.y0], [win.z0 - 0.07, win.z1 + 0.07]);                      // sill
  box(P, "frame", [X0 - 0.002, X0 + 0.014], [win.y1, win.y1 + 0.06], [win.z0 - 0.06, win.z1 + 0.06]);                    // head trim
  box(P, "frame", [X0 - 0.002, X0 + 0.014], [win.y0 - 0.1, win.y1], [win.z0 - 0.06, win.z0]);
  box(P, "frame", [X0 - 0.002, X0 + 0.014], [win.y0 - 0.1, win.y1], [win.z1, win.z1 + 0.06]);
  { const g = new THREE.CylinderGeometry(0.014, 0.014, win.z1 - win.z0 + 1.0, 10); g.rotateX(Math.PI / 2); g.translate(X0 + 0.12, 2.3, zm); add(P, "metal", g); }
  curtain(P, "curtain", X0 + 0.12, win.z0 - 0.5, win.z0 - 0.04, win.y0 - 0.2, 2.27);
  curtain(P, "curtain", X0 + 0.12, win.z1 + 0.04, win.z1 + 0.5, win.y0 - 0.2, 2.27);
  // ---- the bed: base on legs, mattress with a sheet, a tall wooden headboard, a footboard, two pillows (+ pillowcases)
  rbox(P, "wood", [bed.x0 - 0.03, bed.x1 + 0.03], [0.14, 0.32], [bed.z0 - 0.0, bed.z1 + 0.03], 0.02);
  for (const x of [bed.x0 + 0.04, bed.x1 - 0.04]) for (const z of [bed.z0 + 0.06, bed.z1 - 0.04]) cyl(P, "woodD", [x, 0, z], 0.034, 0.028, 0.15, 10);
  rbox(P, "sheet", [bed.x0 + 0.005, bed.x1 - 0.005], [0.3, bed.top], [bed.z0 + 0.03, bed.z1 - 0.005], 0.04);
  rbox(P, "wood", [bed.x0 - 0.06, bed.x1 + 0.06], [0.12, 1.2], [Z0, Z0 + 0.05], 0.025);
  rbox(P, "woodD", [bed.x0 - 0.07, bed.x1 + 0.07], [1.12, 1.2], [Z0, Z0 + 0.08], 0.03);
  for (const x of [bed.x0 - 0.05, bed.x1 + 0.05]) rbox(P, "woodD", [x - 0.04, x + 0.04], [0.1, 1.24], [Z0, Z0 + 0.09], 0.02);
  for (const [pl, seed] of [[OLD.pillowW, 2], [OLD.pillowH, 5]] as const) puff(P, "pillow", [pl.x, bed.top + pl.hh, pl.z], [pl.hw, pl.hh, pl.hd], 3.4, 0.02, seed);
  // ---- her nightstand: a drawer, a knob, the lamp base, two framed photos, a glass of water, her reading glasses' case
  rbox(P, "woodL", [stand.x0, stand.x1], [0.08, stand.h], [stand.z0, stand.z1], 0.014);
  for (const x of [stand.x0 + 0.03, stand.x1 - 0.03]) for (const z of [stand.z0 + 0.03, stand.z1 - 0.03]) cyl(P, "woodD", [x, 0, z], 0.02, 0.016, 0.09, 8);
  box(P, "woodD", [stand.x0 + 0.04, stand.x1 - 0.04], [0.33, 0.337], [stand.z1 - 0.002, stand.z1 + 0.004]);
  { const g = new THREE.SphereGeometry(0.016, 12, 8); g.translate((stand.x0 + stand.x1) / 2, 0.28, stand.z1 + 0.012); add(P, "metal", g); }
  { const g = new THREE.SphereGeometry(0.016, 12, 8); g.translate((stand.x0 + stand.x1) / 2, 0.42, stand.z1 + 0.012); add(P, "metal", g); }
  const [lx, , lz] = OLD.lamp;
  cyl(P, "lampBase", [lx, stand.h, lz], 0.07, 0.04, 0.22, 20);
  cyl(P, "lampBase", [lx, stand.h + 0.22, lz], 0.016, 0.016, 0.1, 10);
  cyl(P, "mug", [stand.x1 - 0.1, stand.h, stand.z1 - 0.1], 0.036, 0.04, 0.1, 16);
  // ---- the wooden chair at the bed (her cardigan is hung over its back: `Cardigan`)
  placed(P, OLD.chair.x, OLD.chair.z, OLD.chair.yaw, (Q) => chair(Q, { ...OLD.chair, x: 0, z: 0 }, "woodC", "padRed"));
  // ---- dresser on the right wall with a mirror-less gallery of photos above it, a runner, a clock-less tray
  rbox(P, "woodL", [X1 - 0.5, X1 - 0.02], [0.1, 0.92], [-0.55, 0.65], 0.015);
  for (let i = 0; i < 3; i++) { box(P, "woodD", [X1 - 0.505, X1 - 0.495], [0.18 + i * 0.25, 0.4 + i * 0.25], [-0.5, 0.6]); }
  for (let i = 0; i < 3; i++) for (const z of [0.0, 0.3]) { const g = new THREE.SphereGeometry(0.014, 10, 8); g.translate(X1 - 0.5, 0.3 + i * 0.25, z + 0.05); add(P, "metal", g); }
  for (const z of [-0.5, 0.58]) for (const y of [0.1]) box(P, "woodD", [X1 - 0.48, X1 - 0.44], [0, y], [z, z + 0.05]);
  box(P, "runner", [X1 - 0.46, X1 - 0.06], [0.92, 0.925], [-0.4, 0.5]);
  cyl(P, "vase", [X1 - 0.2, 0.925, 0.28], 0.05, 0.035, 0.16, 14);
  for (let i = 0; i < 5; i++) { const a = i * 1.1; const g = new THREE.SphereGeometry(0.036, 8, 6); g.translate(X1 - 0.2 + Math.cos(a) * 0.05, 1.14 + (i % 2) * 0.04, 0.28 + Math.sin(a) * 0.05); add(P, i % 2 ? "bloom1" : "bloom0", g); }
  // ---- tall wardrobe in the back right corner
  rbox(P, "woodL", [X1 - 0.56, X1 - 0.02], [0.08, 2.1], [Z0 + 0.02, Z0 + 1.02], 0.02);
  for (const z of [Z0 + 0.46, Z0 + 0.56]) { const g = new THREE.SphereGeometry(0.016, 10, 8); g.translate(X1 - 0.57, 1.0, z); add(P, "metal", g); }
  // ---- an armchair at the window + a small round table with a book and a (dark) reading lamp
  placed(P, OLD.arm.x, OLD.arm.z, OLD.arm.yaw, (Q) => armchair(Q, { ...OLD.arm, x: 0, z: 0 }, "armC", "woodD"));
  cyl(P, "woodD", [-1.72, 0, -2.0], 0.2, 0.2, 0.03, 24); cyl(P, "woodD", [-1.72, 0.03, -2.0], 0.025, 0.025, 0.5, 10); cyl(P, "woodL", [-1.72, 0.53, -2.0], 0.26, 0.26, 0.03, 28);
  box(P, "book0", [-1.85, -1.64], [0.56, 0.585], [-2.04, -1.9]); box(P, "book1", [-1.84, -1.65], [0.585, 0.6], [-2.03, -1.91]);
  cyl(P, "lampBase", [-1.66, 0.56, -2.1], 0.05, 0.032, 0.17, 16); cyl(P, "shadeOff", [-1.66, 0.7, -2.1], 0.1, 0.07, 0.13, 20);
  // ---- floor things: a braided oval rug, slippers under the bed's her side
  { const g = new THREE.CircleGeometry(1, 56); g.rotateX(-Math.PI / 2); g.scale(1.15, 1, 0.85); g.translate(0.0, 0.006, -0.05); add(P, "rug", g); }
  puff(P, "slipper", [0.52, 0.04, -0.12], [0.07, 0.04, 0.14], 2.4, 0.03, 4, [0, 0.3, 0]);
  puff(P, "slipper", [0.7, 0.04, -0.1], [0.07, 0.04, 0.14], 2.4, 0.03, 6, [0, 0.45, 0]);
  { const g = new THREE.SphereGeometry(0.22, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.4, 1); g.rotateX(Math.PI); g.translate(0.0, H, 0.2); add(P, "ceilLamp", g); }
  // ---- the floor
  { const g = new THREE.PlaneGeometry(X1 - X0 + 0.02, Z1 - Z0 + 0.02); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); add(P, "floor", g); }
  return P;
}
const mergeAll = (gs: THREE.BufferGeometry[]) => (gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!);
const std = (c: string, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

/** framed pictures: [photo, centre, size (w, h), wall] on the back wall / right wall (planes in front of the wall) */
type Frame = { tex: keyof typeof PHOTOS; c: V3; s: [number, number]; ry: number };
const FRAMES: Frame[] = [
  // the gallery over the dresser (right wall, facing -x)
  { tex: "wedding", c: [OLD.X1 - 0.012, 1.55, -0.2], s: [0.26, 0.33], ry: -Math.PI / 2 },
  { tex: "family", c: [OLD.X1 - 0.012, 1.62, 0.2], s: [0.3, 0.24], ry: -Math.PI / 2 },
  { tex: "girl", c: [OLD.X1 - 0.012, 1.3, 0.05], s: [0.2, 0.25], ry: -Math.PI / 2 },
  { tex: "baby", c: [OLD.X1 - 0.012, 1.3, 0.38], s: [0.18, 0.22], ry: -Math.PI / 2 },
  { tex: "night", c: [OLD.X1 - 0.012, 1.34, -0.28], s: [0.22, 0.17], ry: -Math.PI / 2 },
  // over the bed
  { tex: "night", c: [0.0, 1.62, OLD.Z0 + 0.012], s: [0.62, 0.44], ry: 0 },
  // on her nightstand (facing the room, a little turned to the bed)
  { tex: "wedding", c: [OLD.stand.x0 + 0.1, OLD.stand.h + 0.09, OLD.stand.z1 - 0.1], s: [0.1, 0.13], ry: 0.5 },
  { tex: "family", c: [OLD.stand.x0 + 0.24, OLD.stand.h + 0.07, OLD.stand.z1 - 0.07], s: [0.12, 0.1], ry: 0.2 },
];

/** the room (static). `lamp` 0..1: the bedside lamp's glow + light (the shade, the bulb light, a warm pool). */
export const OldRoom: React.FC<{ lamp?: number; moon?: number; reading?: number; wallShadow?: boolean }> = ({ lamp = 1, moon = 1, reading = 0, wallShadow = false }) => {
  const parts = useMemo(() => {
    const P = memo("oldParts", build);
    return Object.fromEntries(Object.entries(P).map(([k, gs]) => [k, memo(`oldMerged:${k}`, () => mergeAll(gs))])) as Record<string, THREE.BufferGeometry>;
  }, []);
  const floorM = usePBR({ albedo: "last/home/tex/laminate_floor_02/color.jpg", normal: "last/home/tex/laminate_floor_02/normal_gl.jpg", arm: "last/home/tex/laminate_floor_02/arm.jpg", repeat: [2.2, 3], color: "#b88a5e", metalness: 0, normalScale: 0.6 });
  const M = useMemo<Record<string, THREE.Material>>(() => ({
    wall: new THREE.MeshStandardMaterial({ map: wallpaperTex(), roughness: 0.95 }),
    ceil: std("#e9e1d0", 0.95), trim: std("#efe8d8", 0.55), frame: std("#efe9da", 0.45), metal: std("#8a7a58", 0.4, 0.7),
    curtain: new THREE.MeshStandardMaterial({ color: "#5f7f78", roughness: 0.95, side: THREE.DoubleSide }),
    wood: std("#6a4a38", 0.55), woodC: std("#8c6a4e", 0.6), woodD: std("#4a3226", 0.6), woodL: std("#a47c58", 0.7),
    sheet: std("#e8e3d6", 0.92), pillow: std("#f1ead9", 0.95),
    lampBase: std("#7a5a3a", 0.45), mug: std("#d8d2c4", 0.4),
    padRed: std("#8c4a3c", 0.9), armC: std("#a0a078", 0.95), shadeOff: std("#d8c9a8", 0.9),
    book0: std("#a6503a", 0.8), book1: std("#5e80a6", 0.8), runner: std("#e8dcc2", 0.95), vase: std("#4f6f68", 0.5),
    bloom0: std("#d9a9b0", 0.9), bloom1: std("#e9c46a", 0.9), slipper: std("#b3544b", 0.95), ceilLamp: std("#efe6d2", 0.6),
    rug: new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 }),
  }), []);
  const frameMats = useMemo(() => FRAMES.map((f) => new THREE.MeshStandardMaterial({ map: photoTex(f.tex), roughness: 0.85 })), []);
  const frameWood = useMemo(() => std("#4a3022", 0.6), []);
  const shade = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcf8a"), toneMapped: true }), []);
  shade.color.setRGB(1.5 * lamp + 0.28 * (1 - lamp), 1.12 * lamp + 0.22 * (1 - lamp), 0.62 * lamp + 0.16 * (1 - lamp));
  const matOf = (k: string): THREE.Material | null => (k === "floor" ? floorM : M[k] ?? null);
  // the ceiling and walls must not shadow the key light (unless the key comes from outside: wallShadow = light only through the window)
  const NOCAST = ["floor", "rug", "trim", "sheet", "slipper", ...(wallShadow ? [] : ["wall", "ceil", "ceilLamp", "frame"])];
  const so = M.shadeOff as THREE.MeshStandardMaterial;
  so.emissive.set("#ffb866"); so.emissiveIntensity = 1.1 * reading;
  const [lx, ly, lz] = OLD.lamp;
  return (
    <>
      {Object.entries(parts).map(([k, g]) => {
        const m = matOf(k);
        if (!m) return null;
        return <mesh key={k} geometry={g} material={m} castShadow={!NOCAST.includes(k)} receiveShadow frustumCulled={false} />;
      })}
      {FRAMES.map((f, i) => (
        <group key={`fr${i}`} position={f.c} rotation={[0, f.ry, 0]}>
          <mesh geometry={memo(`oldFrameBack${i}`, () => new THREE.BoxGeometry(f.s[0] + 0.05, f.s[1] + 0.05, 0.02))} material={frameWood} position={[0, 0, 0.0]} castShadow receiveShadow />
          <mesh geometry={memo(`oldFramePic${i}`, () => new THREE.PlaneGeometry(f.s[0], f.s[1]))} material={frameMats[i]} position={[0, 0, 0.016]} receiveShadow />
        </group>
      ))}
      {/* the bedside lamp's shade (glows) and its light: a warm pool on her pillow, the quilt and the chair */}
      <mesh geometry={memo("oldShade", () => new THREE.CylinderGeometry(0.1, 0.15, 0.2, 24, 1, true))} material={shade} position={[lx, OLD.stand.h + 0.33, lz]} />
      <mesh geometry={memo("oldShadeTop", () => new THREE.CircleGeometry(0.1, 24))} material={shade} position={[lx, OLD.stand.h + 0.43, lz]} rotation={[-Math.PI / 2, 0, 0]} />
      {lamp > 0 && <Glow position={[lx, OLD.stand.h + 0.33, lz]} size={0.9} color="#ffb867" opacity={0.5 * lamp} />}
      <pointLight position={[lx, ly - 0.08, lz + 0.18]} color="#ffbf78" intensity={5.2 * lamp} distance={5.5} decay={2} />
      {reading > 0 && <pointLight position={[-1.62, 0.92, -2.0]} color="#ffc27a" intensity={3.2 * reading} distance={4.5} decay={2} />}
      {/* the night outside: cool moonlight and the warm streetlight through the window, both with a source */}
      <pointLight position={[OLD.X0 - 0.4, 1.9, -0.9]} color="#9db8ff" intensity={2.4 * moon} distance={5.5} decay={2} />
      <pointLight position={[OLD.X0 + 0.3, 1.5, -1.5]} color="#ffb870" intensity={1.0 * moon} distance={3.2} decay={2} />
    </>
  );
};

/** a soft additive glow sprite (a lamp's halo): faces the camera */
export const Glow: React.FC<{ position: V3; size: number; color: string; opacity: number }> = ({ position, size, color, opacity }) => {
  const m = useMemo(() => new THREE.SpriteMaterial({ map: dotTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), [color]);
  m.opacity = opacity;
  return <sprite material={m} position={position} scale={[size, size, 1]} renderOrder={8} />;
};

// ---------------------------------------------------------------- her cardigan over the chair back
export const Cardigan: React.FC = () => {
  const geo = useMemo(() => {
    const P: Parts = {};
    const { seat, w, d } = OLD.chair, x = 0, z = 0, bx = x + d / 2 - 0.03, top = seat + 0.5;
    // the shoulders hang over the top rail, the body falls down the back (outside) and the front (inside)
    puff(P, "card", [bx, top + 0.005, z], [0.05, 0.05, 0.25], 2.4, 0.04, 2);
    rbox(P, "card", [bx + 0.012, bx + 0.05], [seat + 0.05, top], [z - 0.21, z + 0.21], 0.02);           // back panel (outside the rail)
    rbox(P, "card", [bx - 0.085, bx - 0.05], [seat + 0.2, top], [z - 0.2, z - 0.02], 0.02);           // front panel (left)
    rbox(P, "card", [bx - 0.085, bx - 0.05], [seat + 0.2, top], [z + 0.02, z + 0.2], 0.02);           // front panel (right)
    // the sleeves hang down both sides of the chair back and one lies on the seat's edge (capsules between two points)
    const tube = (p0: V3, p1: V3, rad: number) => {
      const A = new THREE.Vector3(...p0), B = new THREE.Vector3(...p1), len = A.distanceTo(B);
      const g = new THREE.CapsuleGeometry(rad, Math.max(0.01, len - 2 * rad), 6, 14);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
      const m = A.clone().add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
      add(P, "card", g);
    };
    tube([bx - 0.03, top - 0.03, z - 0.23], [bx - 0.1, seat + 0.1, z - 0.27], 0.036);
    tube([bx - 0.03, top - 0.03, z + 0.23], [bx - 0.12, seat + 0.14, z + 0.3], 0.036);
    tube([bx - 0.12, seat + 0.14, z + 0.3], [bx - 0.34, seat + 0.07, z + 0.27], 0.034);
    void w;
    const g = mergeAll(P.card);
    g.rotateY(OLD.chair.yaw); g.translate(OLD.chair.x, 0, OLD.chair.z);
    return g;
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c096b0", roughness: 0.98, emissive: "#5a3550", emissiveIntensity: 0.4 }), []);
  return <mesh geometry={geo} material={m} castShadow receiveShadow frustumCulled={false} />;
};

// ---------------------------------------------------------------- the quilt: a cloth grid redrawn every frame over her body
const NU = 44, NV = 84;
const RC = 0.05, TH = 0.035, HALF = (OLD.bed.x1 - OLD.bed.x0) / 2, XM = (OLD.bed.x1 + OLD.bed.x0) / 2;
export const QUILT_LZ = 2.2;                                    // from the top edge to past the foot end
const LXQ = 2 * (HALF - RC) + 2 * 0.42;                         // across: the top + ~0.42 m hanging over both sides
const CLR = 0.02, SOFT = 0.12;
/** arc length e past the start of the edge round -> [outward, below the top surface] */
function edge(e: number): [number, number] {
  const R = RC + TH, q = (Math.PI / 2) * R;
  if (e <= 0) return [e, 0];
  if (e < q) { const a = e / R; return [R * Math.sin(a), R * (1 - Math.cos(a))]; }
  const down = e - q, maxDown = OLD.bed.top + TH - R - 0.012;
  if (down < maxDown) return [R, R + down];
  return [R + down - maxDown, R + maxDown];
}
type Placed = Pick<YouProps, "pose" | "t" | "look" | "reachL" | "reachR" | "position" | "rotationY" | "scale" | "breathe">;
type Ball = { x: number; y: number; z: number; r: number };
const SAMPLES: [Bone, V3, number][] = [];
{
  const S = (b: Bone, p: V3, r: number) => SAMPLES.push([b, p, r]);
  for (const x of [-0.07, 0.07]) { S("pelvis", [x, -0.03, 0.0], 0.165); S("spine", [x, 0.06, 0.0], 0.15); S("spine", [x, 0.16, 0.0], 0.14); }
  S("pelvis", [0.09, -0.08, -0.02], 0.13); S("pelvis", [-0.09, -0.08, -0.02], 0.13); S("pelvis", [0, -0.12, -0.02], 0.15);
  for (const s of ["L", "R"] as const) {
    for (let i = 0; i <= 5; i++) S(`hip${s}` as Bone, [0, -0.37 * (i / 5), 0], 0.11);
    for (let i = 0; i <= 5; i++) S(`kn${s}` as Bone, [0, -0.36 * (i / 5), 0], 0.078);
    for (const z of [-0.05, 0.02, 0.09, 0.15]) S(`ft${s}` as Bone, [0, -0.02, z], 0.07);
  }
}
const _v = new THREE.Vector3();
function balls(p: Placed | null): Ball[] {
  if (!p) return [];
  const M = youMats(p), out: Ball[] = [];
  for (const [b, l, r] of SAMPLES) { _v.set(...l).applyMatrix4(M[b]); out.push({ x: _v.x, y: _v.y, z: _v.z, r: r * (p.scale ?? 1) }); }
  return out;
}
const smax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + (h * h * k) / 4; };

/** the quilt over `body` (null = a made bed with nobody in it); `top` = z of its head edge (a turned-down band is drawn) */
export const Quilt: React.FC<{ body: Placed | null; top: number }> = ({ body, top }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, NU - 1, NV - 1);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 1 - uv.getY(i));
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: quiltTex(), roughness: 0.97, side: THREE.DoubleSide }), []);
  const B = balls(body);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const zEdge0 = OLD.bed.z1 - RC;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const sx = (u - 0.5) * LXQ, sz = v * QUILT_LZ;
    const ex = Math.abs(sx) - (HALF - RC), [ox, dyx] = edge(ex);
    const x = XM + Math.sign(sx || 1) * (ex <= 0 ? Math.abs(sx) : HALF - RC + ox);
    const ez = top + sz - zEdge0, [oz, dyz] = edge(ez);
    const z = ez <= 0 ? top + sz : zEdge0 + oz;
    let y = Math.max(0.012, OLD.bed.top + TH - dyx - dyz);
    let hb = -1;
    for (const b of B) {
      const R = b.r + CLR, d = Math.hypot(x - b.x, z - b.z), t = d / (R + SOFT);
      if (t < 1) { const k = 1 - t * t; hb = Math.max(hb, b.y + R * k * k * (1 + 0.6 * (1 - k))); }
    }
    if (hb > 0) y = smax(y, hb, 0.04);
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return <mesh geometry={geo} material={mat} castShadow receiveShadow frustumCulled={false} />;
};

/** the quilt's height over the flat part of the bed at world (x, z), lifted over `body` like the cloth grid does (hands rest on it) */
export function quiltTopAt(x: number, z: number, body: Placed | null): number {
  let y = OLD.bed.top + TH, hb = -1;
  for (const b of balls(body)) {
    const R = b.r + CLR, d = Math.hypot(x - b.x, z - b.z), t = d / (R + SOFT);
    if (t < 1) { const k = 1 - t * t; hb = Math.max(hb, b.y + R * k * k * (1 + 0.6 * (1 - k))); }
  }
  if (hb > 0) y = smax(y, hb, 0.04);
  return y;
}
