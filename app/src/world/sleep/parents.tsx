// What If 05 "No Sleep" (agent A): his PARENTS' suburban house at 3 AM - the LIVING ROOM of the hook (s1) and the ending
// (s15). Metres, y up, floor y = 0, ceiling LR.H. The couch faces -z (toward the TV on the front wall z = LR.Z0); the
// BACK wall behind the couch (z = LR.Z1) holds a tall double-hung sash WINDOW on the left (seen from the TV) through
// which the burglar climbs in; its lower sash slides up (`win` 0..1). A wall clock above the couch reads 3:00, a table
// lamp at the couch's right end is on (warm), the TV light comes from the front (its colour drifts slowly - never a
// per-frame flicker), moonlight comes through the window. Outside the window: a front yard, a hedge, a picket fence,
// the house across the street with a lit porch lamp, trees and the moon (a painted backdrop 7 m out + 3D yard).
// Dusty mustard striped wallpaper over a cream wainscot, honey planks, a forest-green couch, a rust rug - nothing like
// the girlfriend's teal flat (video 02) or his bedroom. Static geometry is built once (memo) and merged per material.
// Exports: <LivingRoom win>, <LivingLight f target>, <CerealBowl>, <Spoon>, LR (layout), tvGlow(f).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo } from "../util";
import { LookRig } from "../../engine/rig";

type V3 = [number, number, number];
export const LR = {
  X0: -2.6, X1: 2.6, Z0: -2.3, Z1: 2.7, H: 2.6, WT: 0.16,
  /** the sash window in the back wall: opening x [x0, x1], y [y0, y1]; the sashes meet at `mid` */
  win: { x0: -2.25, x1: -1.15, y0: 0.62, y1: 2.24, mid: 1.43, lift: 0.74 },
  /** outside ground level (the house sits on a low foundation) */
  yard: -0.42,
  couch: { x: 0, z: 1.38, w: 2.1, seatTop: 0.46, front: 0.92 },
  tv: { x: 0, z: -2.02, w: 1.18, h: 0.68, y: 1.02 },
  clock: [0.4, 1.78, 2.68] as V3,
  lamp: [1.42, 0.58, 1.72] as V3,          // table lamp bulb (side table at the couch's right end, seen from the TV)
  table: { x: -0.05, z: 0.28, y: 0.4 },    // coffee table top
  hero: [-0.12, 0, 1.36] as V3,            // where he sits (person origin on the floor under his pelvis), facing -z
};

// ---------------------------------------------------------------- textures (no text, no brands)
function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  return memo(`sleepLR:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
    return t;
  });
}
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** wallpaper: wide soft stripes and a sparse leaf motif, low contrast (big enough never to shimmer) */
const wallpaper = () => canvasTex("paper", 512, 512, (g) => {
  g.fillStyle = "#c9a967"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(255,240,200,0.16)"; g.fillRect(i * 128 + 8, 0, 52, 512); }
  g.fillStyle = "rgba(120,80,40,0.14)";
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 128 + 98, y = j * 128 + (i % 2) * 64 + 40;
    g.beginPath(); g.ellipse(x, y, 11, 24, 0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x + 14, y + 18, 9, 18, -0.6, 0, Math.PI * 2); g.fill();
  }
}, [4, 1.6]);
const planks = () => canvasTex("planks", 1024, 1024, (g) => {
  const W = 1024 / 6;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const off = (i % 2) * 128, y = j * 256 + off - 128;
    const c = 132 + rnd(i * 9 + j) * 30;
    g.fillStyle = `rgb(${c * 1.05},${c * 0.74},${c * 0.47})`; g.fillRect(i * W, y, W, 256);
    g.strokeStyle = "rgba(60,35,20,0.16)"; g.lineWidth = 2;
    for (let k = 0; k < 8; k++) { g.beginPath(); const x = i * W + 12 + k * 19 + rnd(k + i) * 6; g.moveTo(x, y); g.bezierCurveTo(x + 6, y + 80, x - 6, y + 170, x + 3, y + 256); g.stroke(); }
    g.fillStyle = "rgba(40,22,12,0.5)"; g.fillRect(i * W, y, 3, 256); g.fillRect(i * W, y, W, 3);
  }
}, [3, 3]);
const rugTex = () => canvasTex("rug", 512, 512, (g) => {
  g.fillStyle = "#9c4a33"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#e3c28a"; g.lineWidth = 16; g.strokeRect(28, 28, 456, 456);
  g.strokeStyle = "#3f5a45"; g.lineWidth = 10; g.strokeRect(64, 64, 384, 384);
  g.fillStyle = "#e3c28a";
  for (const [x, y] of [[256, 256], [150, 150], [362, 150], [150, 362], [362, 362]]) { g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 34, y); g.lineTo(x, y + 34); g.lineTo(x - 34, y); g.fill(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${0.05 * rnd(i)})`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 2, 2); }
});
const artTex = (v: number) => canvasTex(`art${v}`, 256, 320, (g) => {
  if (v === 0) {   // a lake at sunset
    const s = g.createLinearGradient(0, 0, 0, 200); s.addColorStop(0, "#e9a25a"); s.addColorStop(1, "#f3d79a"); g.fillStyle = s; g.fillRect(0, 0, 256, 200);
    g.fillStyle = "#e2704f"; g.beginPath(); g.arc(128, 170, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#4b6a5a"; g.beginPath(); g.moveTo(0, 200); g.lineTo(70, 120); g.lineTo(140, 200); g.fill(); g.beginPath(); g.moveTo(110, 200); g.lineTo(200, 100); g.lineTo(256, 200); g.fill();
    g.fillStyle = "#5e80a6"; g.fillRect(0, 200, 256, 120);
  } else {         // a family snapshot: three simple figures on a lawn
    g.fillStyle = "#cfe0e8"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#7aa060"; g.fillRect(0, 200, 256, 120);
    for (const [x, h, c] of [[70, 150, "#5e80a6"], [128, 120, "#e2704f"], [186, 140, "#b8664a"]] as [number, number, string][]) {
      g.fillStyle = c; g.fillRect(x - 18, 250 - h + 30, 36, h - 30); g.fillStyle = "#f1c6a2"; g.beginPath(); g.arc(x, 250 - h + 12, 18, 0, Math.PI * 2); g.fill();
    }
  }
});
/** the view out of the window: night sky + moon, the house across the street (porch lamp on), trees, a streetlamp glow */
const viewTex = () => canvasTex("view", 1024, 768, (g) => {
  const s = g.createLinearGradient(0, 0, 0, 520); s.addColorStop(0, "#0b1230"); s.addColorStop(0.7, "#1d2a55"); s.addColorStop(1, "#33406a");
  g.fillStyle = s; g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(230,235,255,${0.35 + 0.5 * rnd(i)})`; g.fillRect(rnd(i * 5) * 1024, rnd(i * 9) * 300, 2, 2); }
  const mg = g.createRadialGradient(760, 130, 10, 760, 130, 120); mg.addColorStop(0, "rgba(220,230,255,0.5)"); mg.addColorStop(1, "rgba(220,230,255,0)");
  g.fillStyle = mg; g.fillRect(600, 0, 330, 280);
  g.fillStyle = "#eef1ff"; g.beginPath(); g.arc(760, 130, 38, 0, Math.PI * 2); g.fill();
  // far trees
  g.fillStyle = "#142036";
  for (let i = 0; i < 12; i++) { const x = i * 95 + rnd(i) * 40, r = 60 + rnd(i + 4) * 40; g.beginPath(); g.arc(x, 430 - r * 0.4, r, 0, Math.PI * 2); g.fill(); }
  // the house across the street: clapboard, gable, porch lamp, dark windows
  g.fillStyle = "#3a4a66"; g.fillRect(250, 330, 470, 230);
  g.fillStyle = "#26324a"; g.beginPath(); g.moveTo(220, 335); g.lineTo(485, 200); g.lineTo(750, 335); g.fill();
  g.strokeStyle = "rgba(20,26,40,0.5)"; g.lineWidth = 2; for (let y = 345; y < 560; y += 14) { g.beginPath(); g.moveTo(250, y); g.lineTo(720, y); g.stroke(); }
  for (const x of [300, 590]) { g.fillStyle = "#1a2238"; g.fillRect(x, 380, 80, 90); g.fillStyle = "#3d4d6e"; g.fillRect(x - 8, 380, 6, 90); g.fillRect(x + 82, 380, 6, 90); }
  g.fillStyle = "#1a2238"; g.fillRect(455, 430, 62, 130);
  const pg = g.createRadialGradient(540, 425, 2, 540, 425, 90); pg.addColorStop(0, "rgba(255,210,130,0.9)"); pg.addColorStop(0.25, "rgba(255,190,110,0.35)"); pg.addColorStop(1, "rgba(255,190,110,0)");
  g.fillStyle = pg; g.fillRect(440, 330, 200, 200);
  g.fillStyle = "#ffe1a8"; g.fillRect(534, 414, 12, 16);
  // lawn, the street, the curb, a parked car silhouette
  g.fillStyle = "#1e2c2a"; g.fillRect(0, 560, 1024, 60);
  g.fillStyle = "#242830"; g.fillRect(0, 620, 1024, 80);
  g.fillStyle = "#3a404c"; g.fillRect(0, 616, 1024, 6); g.fillRect(0, 698, 1024, 6);
  g.fillStyle = "#2c3446"; g.beginPath(); g.roundRect(90, 580, 220, 60, 14); g.fill(); g.beginPath(); g.roundRect(130, 555, 130, 40, 12); g.fill();
  // a streetlamp at the right with its warm pool
  g.fillStyle = "#1a1d24"; g.fillRect(900, 300, 8, 400);
  const lg = g.createRadialGradient(895, 305, 2, 895, 305, 150); lg.addColorStop(0, "rgba(255,214,150,0.95)"); lg.addColorStop(0.2, "rgba(255,200,130,0.35)"); lg.addColorStop(1, "rgba(255,200,130,0)");
  g.fillStyle = lg; g.fillRect(740, 150, 320, 330);
  const fl = g.createRadialGradient(900, 680, 4, 900, 680, 150); fl.addColorStop(0, "rgba(255,200,130,0.4)"); fl.addColorStop(1, "rgba(255,200,130,0)");
  g.fillStyle = fl; g.fillRect(740, 600, 320, 168);
  // near yard: our lawn
  g.fillStyle = "#16221e"; g.fillRect(0, 704, 1024, 64);
});

// ---------------------------------------------------------------- geometry helpers (merged per material)
type Parts = Record<string, THREE.BufferGeometry[]>;
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(a)) n.deleteAttribute(a);
  if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  (P[k] ??= []).push(n);
};
const box = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const rbox = (P: Parts, k: string, c: V3, s: V3, r: number, ry = 0) => { const g = new RoundedBoxGeometry(s[0], s[1], s[2], 3, r); g.rotateY(ry); g.translate(...c); add(P, k, g); };
const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(c[0], c[1] + h / 2, c[2]); add(P, k, g); };
/** a wall plane (inner face) with a UV map in metres (wallpaper) */
const wallPlane = (P: Parts, k: string, w: number, h: number, at: V3, ry: number, uv0: [number, number] = [0, 0]) => {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv0[0] + uv.getX(i) * w) / 2.0, (uv0[1] + uv.getY(i) * h) / 2.0);
  g.rotateY(ry); g.translate(...at); add(P, k, g);
};

function build() {
  const P: Parts = {};
  const { X0, X1, Z0, Z1, H, WT, win, couch } = LR;
  const PAPER0 = 0.98;                                       // wallpaper above the wainscot
  // ---- shell: floor, ceiling, walls (outer boxes) + wallpaper planes 6 mm in front of them
  box(P, "floorBase", [X0, X1], [-0.06, -0.004], [Z0, Z1]);
  const fl = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0); fl.rotateX(-Math.PI / 2); fl.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); add(P, "floor", fl);
  box(P, "ceil", [X0 - WT, X1 + WT], [H, H + 0.1], [Z0 - WT, Z1 + WT]);
  box(P, "wallS", [X0 - WT, X0], [0, H], [Z0, Z1]);                      // left (-x) wall: the hall doorway cut below
  box(P, "wallS", [X1, X1 + WT], [0, H], [Z0, Z1]);
  box(P, "wallS", [X0 - WT, X1 + WT], [0, H], [Z0 - WT, Z0]);
  // back wall with the window opening
  box(P, "wallS", [X0 - WT, win.x0], [0, H], [Z1, Z1 + WT]);
  box(P, "wallS", [win.x1, X1 + WT], [0, H], [Z1, Z1 + WT]);
  box(P, "wallS", [win.x0, win.x1], [0, win.y0], [Z1, Z1 + WT]);
  box(P, "wallS", [win.x0, win.x1], [win.y1, H], [Z1, Z1 + WT]);
  // wallpaper (upper) and wainscot (lower) planes, 6 mm off the walls
  const e = 0.006;
  wallPlane(P, "paper", X1 - X0, H - PAPER0, [(X0 + X1) / 2, (H + PAPER0) / 2, Z0 + e], 0);
  const D0 = -1.44, D1 = -0.31, DH = 2.19;                  // the hall doorway in the left wall (with its casing)
  wallPlane(P, "paper", D0 - Z0, H - PAPER0, [X0 + e, (H + PAPER0) / 2, (Z0 + D0) / 2], Math.PI / 2, [Z0, 0]);
  wallPlane(P, "paper", Z1 - D1, H - PAPER0, [X0 + e, (H + PAPER0) / 2, (D1 + Z1) / 2], Math.PI / 2, [D1, 0]);
  wallPlane(P, "paper", D1 - D0, H - DH, [X0 + e, (H + DH) / 2, (D0 + D1) / 2], Math.PI / 2, [D0, DH - PAPER0]);
  wallPlane(P, "paper", Z1 - Z0, H - PAPER0, [X1 - e, (H + PAPER0) / 2, (Z0 + Z1) / 2], -Math.PI / 2);
  for (const [a, b] of [[X0, win.x0], [win.x1, X1]] as [number, number][]) wallPlane(P, "paper", b - a, H - PAPER0, [(a + b) / 2, (H + PAPER0) / 2, Z1 - e], Math.PI, [a, 0]);
  wallPlane(P, "paper", win.x1 - win.x0, H - win.y1, [(win.x0 + win.x1) / 2, (H + win.y1) / 2, Z1 - e], Math.PI, [win.x0, win.y1 - PAPER0]);
  // wainscot: panelled cream lower walls, a chair rail, a skirting board (each 6-20 mm proud of the one behind)
  const wain = (k: string, x: [number, number], z: [number, number]) => box(P, k, x, [0, PAPER0], z);
  wain("wain", [X0 + 0.004, X1 - 0.004], [Z0 + 0.004, Z0 + 0.016]);
  wain("wain", [X0 + 0.004, X0 + 0.016], [Z0 + 0.016, D0]);
  wain("wain", [X0 + 0.004, X0 + 0.016], [D1, Z1 - 0.016]);
  wain("wain", [X1 - 0.016, X1 - 0.004], [Z0 + 0.016, Z1 - 0.016]);
  wain("wain", [X0 + 0.016, win.x0], [Z1 - 0.016, Z1 - 0.004]);
  wain("wain", [win.x1, X1 - 0.016], [Z1 - 0.016, Z1 - 0.004]);
  box(P, "wain", [win.x0, win.x1], [0, win.y0 - 0.05], [Z1 - 0.016, Z1 - 0.004]);
  const rail = (x: [number, number], z: [number, number]) => box(P, "trim", x, [PAPER0 - 0.02, PAPER0 + 0.035], z);
  rail([X0 + 0.004, X1 - 0.004], [Z0 + 0.004, Z0 + 0.04]);
  rail([X0 + 0.004, X0 + 0.04], [Z0 + 0.04, D0]);
  rail([X0 + 0.004, X0 + 0.04], [D1, Z1 - 0.04]);
  rail([X1 - 0.04, X1 - 0.004], [Z0 + 0.04, Z1 - 0.04]);
  rail([X0 + 0.04, win.x0 - 0.08], [Z1 - 0.04, Z1 - 0.004]);
  rail([win.x1 + 0.08, X1 - 0.04], [Z1 - 0.04, Z1 - 0.004]);
  const skirt = (x: [number, number], z: [number, number]) => box(P, "trim", x, [0, 0.12], z);
  skirt([X0 + 0.004, X1 - 0.004], [Z0 + 0.004, Z0 + 0.03]);
  skirt([X0 + 0.004, X0 + 0.03], [Z0 + 0.03, D0]);
  skirt([X0 + 0.004, X0 + 0.03], [D1, Z1 - 0.03]);
  skirt([X1 - 0.03, X1 - 0.004], [Z0 + 0.03, Z1 - 0.03]);
  skirt([X0 + 0.03, X1 - 0.03], [Z1 - 0.03, Z1 - 0.004]);
  // wainscot panel mouldings (raised frames) on the back wall
  for (const [a, b] of [[-1.0, -0.15], [0.05, 0.9], [1.1, 1.95]] as [number, number][]) {
    box(P, "trim", [a, b], [0.22, 0.25], [Z1 - 0.03, Z1 - 0.016]); box(P, "trim", [a, b], [0.78, 0.81], [Z1 - 0.03, Z1 - 0.016]);
    box(P, "trim", [a, a + 0.03], [0.25, 0.78], [Z1 - 0.03, Z1 - 0.016]); box(P, "trim", [b - 0.03, b], [0.25, 0.78], [Z1 - 0.03, Z1 - 0.016]);
  }
  // crown moulding
  box(P, "trim", [X0, X1], [H - 0.08, H], [Z0, Z0 + 0.05]); box(P, "trim", [X0, X1], [H - 0.08, H], [Z1 - 0.05, Z1]);
  box(P, "trim", [X0, X0 + 0.05], [H - 0.08, H], [Z0 + 0.05, Z1 - 0.05]); box(P, "trim", [X1 - 0.05, X1], [H - 0.08, H], [Z0 + 0.05, Z1 - 0.05]);
  // ---- the window: casing (inside), stool, apron; the sash tracks; outside sill
  const cw = 0.085, cz: [number, number] = [Z1 - 0.035, Z1 - 0.008];
  box(P, "trim", [win.x0 - cw, win.x0], [win.y0 - 0.06, win.y1 + cw], cz);
  box(P, "trim", [win.x1, win.x1 + cw], [win.y0 - 0.06, win.y1 + cw], cz);
  box(P, "trim", [win.x0 - cw, win.x1 + cw], [win.y1, win.y1 + cw], cz);
  box(P, "trim", [win.x0 - cw - 0.03, win.x1 + cw + 0.03], [win.y0 - 0.035, win.y0], [Z1 - 0.09, Z1 + 0.02]);     // stool
  box(P, "trim", [win.x0 - cw, win.x1 + cw], [win.y0 - 0.16, win.y0 - 0.035], cz);                                // apron
  box(P, "jamb", [win.x0, win.x0 + 0.02], [win.y0, win.y1], [Z1, Z1 + WT]);
  box(P, "jamb", [win.x1 - 0.02, win.x1], [win.y0, win.y1], [Z1, Z1 + WT]);
  box(P, "jamb", [win.x0, win.x1], [win.y1 - 0.02, win.y1], [Z1, Z1 + WT]);
  box(P, "sill", [win.x0 - 0.06, win.x1 + 0.06], [win.y0 - 0.06, win.y0], [Z1 + 0.02, Z1 + WT + 0.07]);
  // ---- the outside: siding of the outer wall face, a foundation band, the yard
  box(P, "siding", [win.x0 - 2.2, win.x1 + 3.6], [LR.yard, win.y0 - 0.06], [Z1 + WT, Z1 + WT + 0.02]);
  box(P, "siding", [win.x0 - 2.2, win.x0], [win.y0 - 0.06, H + 0.3], [Z1 + WT, Z1 + WT + 0.02]);
  box(P, "siding", [win.x1, win.x1 + 3.6], [win.y0 - 0.06, H + 0.3], [Z1 + WT, Z1 + WT + 0.02]);
  box(P, "siding", [win.x0, win.x1], [win.y1, H + 0.3], [Z1 + WT, Z1 + WT + 0.02]);
  for (const s of [-1, 1]) box(P, "shutter", s < 0 ? [win.x0 - 0.42, win.x0 - 0.06] : [win.x1 + 0.06, win.x1 + 0.42], [win.y0, win.y1], [Z1 + WT + 0.02, Z1 + WT + 0.045]);
  const yard = new THREE.PlaneGeometry(14, 9); yard.rotateX(-Math.PI / 2); yard.translate(-1.5, LR.yard, Z1 + WT + 4.5); add(P, "lawn", yard);
  for (let i = 0; i < 7; i++) add(P, "hedge", new THREE.IcosahedronGeometry(0.42 + rnd(i) * 0.15, 1).scale(1.3, 0.85, 1).translate(win.x0 - 2.6 + i * 0.65 + (i > 2 ? 1.6 : 0), LR.yard + 0.3, Z1 + WT + 0.55));
  for (let i = 0; i < 16; i++) box(P, "picket", [-6.5 + i * 0.6, -6.42 + i * 0.6], [LR.yard, LR.yard + 0.95], [Z1 + 4.2, Z1 + 4.24]);
  box(P, "picket", [-6.6, 3.0], [LR.yard + 0.62, LR.yard + 0.7], [Z1 + 4.16, Z1 + 4.2]);
  // a young maple in the yard (trunk + crown)
  cyl(P, "bark", [-3.6, LR.yard, Z1 + 2.6], 0.12, 0.08, 2.4, 10);
  for (let i = 0; i < 5; i++) add(P, "crown", new THREE.IcosahedronGeometry(0.75 - i * 0.08, 1).translate(-3.6 + Math.sin(i * 2.1) * 0.4, LR.yard + 2.5 + i * 0.25, Z1 + 2.6 + Math.cos(i * 2.1) * 0.3));
  // ---- hall doorway on the left wall (dark hall, the stairs up)
  // (the left wall box is solid; the doorway is a dark recess drawn in front of it)
  box(P, "hallDark", [X0 + 0.004, X0 + 0.012], [0, 2.1], [-1.35, -0.4]);
  box(P, "trim", [X0 + 0.004, X0 + 0.04], [2.1, DH], [D0, D1]);
  box(P, "trim", [X0 + 0.004, X0 + 0.04], [0, 2.1], [D0, -1.35]);
  box(P, "trim", [X0 + 0.004, X0 + 0.04], [0, 2.1], [-0.4, D1]);
  // ---- the couch (forest green), cushions, a mustard throw over the left arm
  const cx = couch.x, cz0 = couch.z;
  rbox(P, "couch", [cx, 0.24, cz0], [couch.w, 0.3, 0.9], 0.07);
  rbox(P, "couch", [cx, 0.62, cz0 + 0.36], [couch.w, 0.72, 0.2], 0.08);
  rbox(P, "couch", [cx - couch.w / 2 - 0.09, 0.42, cz0], [0.2, 0.55, 0.9], 0.08);
  rbox(P, "couch", [cx + couch.w / 2 + 0.09, 0.42, cz0], [0.2, 0.55, 0.9], 0.08);
  rbox(P, "seat", [cx - couch.w / 4, couch.seatTop - 0.06, cz0 - 0.06], [couch.w / 2 - 0.02, 0.12, 0.74], 0.05);
  rbox(P, "seat", [cx + couch.w / 4, couch.seatTop - 0.06, cz0 - 0.06], [couch.w / 2 - 0.02, 0.12, 0.74], 0.05);
  rbox(P, "seat", [cx - couch.w / 4, 0.74, cz0 + 0.22], [couch.w / 2 - 0.04, 0.46, 0.14], 0.06);
  rbox(P, "seat", [cx + couch.w / 4, 0.74, cz0 + 0.22], [couch.w / 2 - 0.04, 0.46, 0.14], 0.06);
  rbox(P, "pillowA", [cx + 0.78, 0.66, cz0 + 0.08], [0.38, 0.36, 0.13], 0.06, -0.25);
  rbox(P, "throw", [cx - couch.w / 2 - 0.09, 0.5, cz0 + 0.05], [0.24, 0.42, 0.6], 0.04);
  for (const x of [cx - 1.08, cx + 1.08]) for (const z of [cz0 - 0.38, cz0 + 0.38]) cyl(P, "woodD", [x, 0, z], 0.03, 0.024, 0.1, 8);
  // ---- rug, coffee table, its things
  const rug = new THREE.PlaneGeometry(2.7, 2.0); rug.rotateX(-Math.PI / 2); rug.translate(0, 0.005, 0.25); add(P, "rug", rug);
  const T = LR.table;
  rbox(P, "wood", [T.x, T.y - 0.025, T.z], [1.15, 0.05, 0.6], 0.015);
  box(P, "wood", [T.x - 0.52, T.x + 0.52], [0.08, 0.1], [T.z - 0.24, T.z + 0.24]);
  for (const x of [-0.52, 0.52]) for (const z of [-0.24, 0.24]) box(P, "woodD", [T.x + x - 0.025, T.x + x + 0.025], [0, T.y - 0.05], [T.z + z - 0.025, T.z + z + 0.025]);
  rbox(P, "cereal", [T.x + 0.34, T.y + 0.15, T.z + 0.06], [0.2, 0.3, 0.07], 0.006, 0.35);            // cereal box (yellow, no text)
  rbox(P, "cerealBand", [T.x + 0.34 + 0.0125, T.y + 0.17, T.z + 0.06 - 0.033], [0.12, 0.12, 0.01], 0.004, 0.35);
  rbox(P, "milk", [T.x + 0.5, T.y + 0.11, T.z - 0.14], [0.09, 0.22, 0.09], 0.01);
  rbox(P, "milkBand", [T.x + 0.5, T.y + 0.1, T.z - 0.14], [0.094, 0.06, 0.094], 0.008);
  rbox(P, "remote", [T.x - 0.3, T.y + 0.012, T.z - 0.05], [0.05, 0.022, 0.18], 0.008, 0.4);
  // ---- side table + lamp (couch's right end, seen from the TV: +x), floor lamp (off) at the left end
  const L = LR.lamp;
  box(P, "woodD", [L[0] - 0.24, L[0] + 0.24], [0, 0.55], [L[2] - 0.24, L[2] + 0.24]);
  cyl(P, "lampBase", [L[0], 0.55, L[2]], 0.08, 0.06, 0.2);
  cyl(P, "shade", [L[0], 0.74, L[2]], 0.17, 0.12, 0.22, 24);
  cyl(P, "metal", [-2.3, 0, 0.35], 0.15, 0.15, 0.03); cyl(P, "metal", [-2.3, 0, 0.35], 0.014, 0.014, 1.5, 8);
  cyl(P, "shadeOff", [-2.3, 1.38, 0.35], 0.21, 0.15, 0.28, 24);
  // ---- the TV wall: media console, the TV (screen is a separate glowing mesh), a game console, a plant, shelves
  const tv = LR.tv;
  box(P, "woodD", [-1.0, 1.0], [0, 0.5], [Z0 + 0.02, Z0 + 0.46]);
  box(P, "wood", [-0.98, 0.98], [0.06, 0.44], [Z0 + 0.45, Z0 + 0.47]);
  rbox(P, "tvBody", [tv.x, tv.y, Z0 + 0.25], [tv.w + 0.05, tv.h + 0.05, 0.06], 0.012);
  box(P, "tvBody", [tv.x - 0.2, tv.x + 0.2], [0.5, 0.53], [Z0 + 0.15, Z0 + 0.35]);
  box(P, "tvBody", [tv.x - 0.03, tv.x + 0.03], [0.53, tv.y - tv.h / 2], [Z0 + 0.22, Z0 + 0.26]);
  rbox(P, "console", [0.62, 0.55, Z0 + 0.25], [0.28, 0.06, 0.2], 0.01);
  cyl(P, "pot", [1.75, 0, Z0 + 0.35], 0.14, 0.18, 0.32);
  for (let i = 0; i < 6; i++) add(P, "leaves", new THREE.IcosahedronGeometry(0.2 - i * 0.018, 1).translate(1.75 + Math.sin(i * 2.4) * 0.12, 0.5 + i * 0.15, Z0 + 0.35 + Math.cos(i * 2.4) * 0.1));
  // ---- bookshelf on the right (+x) wall, books, a framed lake picture above the couch, family photo by the window
  box(P, "woodD", [X1 - 0.34, X1 - 0.01], [0, 1.9], [-0.9, 0.3]);
  for (let s = 0; s < 4; s++) {
    box(P, "wood", [X1 - 0.33, X1 - 0.02], [0.05 + s * 0.46, 0.08 + s * 0.46], [-0.88, 0.28]);
    let z = -0.85;
    for (let b = 0; z < 0.22; b++) { const w = 0.03 + rnd(s * 17 + b) * 0.04, h = 0.22 + rnd(s * 31 + b) * 0.13; box(P, `book${(s + b) % 4}`, [X1 - 0.3, X1 - 0.06], [0.08 + s * 0.46, 0.08 + s * 0.46 + h], [z, z + w]); z += w + 0.004; }
  }
  // floor
  const std = (c: string, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const glow = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: true });
  const M: Record<string, THREE.Material> = {
    floorBase: std("#3a2a20", 0.9), floor: new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.55 }),
    ceil: std("#efe6d6", 0.95), wallS: std("#bfa67a", 0.95), paper: new THREE.MeshStandardMaterial({ map: wallpaper(), roughness: 0.92 }),
    wain: std("#e9dcc2", 0.75), trim: std("#f3ead8", 0.6), jamb: std("#f3ead8", 0.6), sill: std("#e8dfcf", 0.7),
    siding: std("#6f8aa0", 0.85), shutter: std("#2f4a3a", 0.8), lawn: std("#1f3324", 1), hedge: std("#22402a", 0.95), picket: std("#e9e4d8", 0.8),
    bark: std("#4a3628", 0.95), crown: std("#2b4a30", 0.95), hallDark: std("#1a1620", 1),
    couch: std("#3f5a45", 0.95), seat: std("#4a6a51", 0.95), pillowA: std("#d9a441", 0.95), throw: std("#d9a441", 0.95),
    wood: std("#9a6a44", 0.6), woodD: std("#6a4630", 0.6), rug: new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 }),
    cereal: std("#e9c13d", 0.7), cerealBand: std("#c8432e", 0.7), milk: std("#f4f1ea", 0.6), milkBand: std("#4f7fb4", 0.6), remote: std("#22201e", 0.5),
    lampBase: std("#c9a24a", 0.4, 0.5), shade: glow("#ffd59a", 1.5), shadeOff: std("#e7dcc6", 0.9), metal: std("#2e2a26", 0.4, 0.7),
    tvBody: std("#18181b", 0.4), console: std("#e8e6e0", 0.4), pot: std("#b5643f", 0.8), leaves: std("#3e6a34", 0.9),
    book0: std("#a6503a", 0.8), book1: std("#2f6f73", 0.8), book2: std("#e2b443", 0.8), book3: std("#f2ead8", 0.8),
  };
  const objs: THREE.Object3D[] = [];
  for (const [k, gs] of Object.entries(P)) {
    const g = gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!;
    const m = new THREE.Mesh(g, M[k] ?? std("#ff00ff"));
    const lamp = M[k] instanceof THREE.MeshBasicMaterial;
    // the key (TV) light comes from far beyond the TV wall: the room shell must not cast (only furniture and props do)
    m.castShadow = !lamp && !["floor", "floorBase", "rug", "ceil", "paper", "wain", "lawn", "siding", "wallS", "trim", "jamb", "sill", "hallDark", "shutter", "hedge", "picket", "bark", "crown"].includes(k); m.receiveShadow = !lamp;
    m.frustumCulled = false;
    objs.push(m);
  }
  // the backdrop (the street across), pictures, the clock face
  const view = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshBasicMaterial({ map: viewTex(), color: new THREE.Color(0.95, 0.95, 1.05) }));
  view.position.set(-1.0, 3.2, Z1 + 9.0); view.rotation.y = Math.PI; objs.push(view);
  for (const [v, p, w, h] of [[0, [-0.55, 1.75, Z1 - 0.02], 0.7, 0.52], [1, [1.75, 1.6, Z1 - 0.02], 0.36, 0.44]] as [number, V3, number, number][]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), std("#4a3426", 0.5)); fr.position.set(p[0], p[1], p[2] - 0.015); fr.rotation.y = Math.PI; objs.push(fr);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.07, h - 0.07), new THREE.MeshStandardMaterial({ map: artTex(v), roughness: 0.7 }));
    art.position.set(p[0], p[1], p[2] - 0.032); art.rotation.y = Math.PI; objs.push(art);
  }
  return objs;
}

// ---------------------------------------------------------------- the moving / changing parts
const clockFaceTex = () => canvasTex("clockFace", 256, 256, (g) => {
  g.fillStyle = "#f6efdf"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2b1e18";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.save(); g.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.rotate(a); g.fillRect(-3, -(i % 3 ? 8 : 14), 6, i % 3 ? 16 : 28); g.restore(); }
});
/** a round wall clock (faces -z, i.e. into the room from the back wall); h, m = the time shown */
export const WallClock: React.FC<{ position: V3; h?: number; m?: number; r?: number; rotY?: number }> = ({ position, h = 3, m = 0, r = 0.17, rotY = Math.PI }) => {
  const mats = useMemo(() => ({ rim: new THREE.MeshStandardMaterial({ color: "#7a3d2a", roughness: 0.5 }), face: new THREE.MeshStandardMaterial({ map: clockFaceTex(), roughness: 0.6 }), hand: new THREE.MeshStandardMaterial({ color: "#1e1612", roughness: 0.5 }) }), []);
  const rim = memo(`lrClockRim${r}`, () => new THREE.CylinderGeometry(r + 0.025, r + 0.025, 0.045, 40).rotateX(Math.PI / 2));
  const face = memo(`lrClockFace${r}`, () => new THREE.CircleGeometry(r, 40));
  const hand = memo("lrClockHand", () => new THREE.BoxGeometry(1, 1, 1));
  const ah = ((h % 12) + m / 60) / 12 * Math.PI * 2, am = (m / 60) * Math.PI * 2;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={rim} material={mats.rim} castShadow />
      <mesh geometry={face} material={mats.face} position={[0, 0, 0.0235]} />
      <group position={[0, 0, 0.03]} rotation={[0, 0, -ah]}><mesh geometry={hand} material={mats.hand} position={[0, r * 0.27, 0]} scale={[0.016, r * 0.55, 0.006]} /></group>
      <group position={[0, 0, 0.036]} rotation={[0, 0, -am]}><mesh geometry={hand} material={mats.hand} position={[0, r * 0.38, 0]} scale={[0.011, r * 0.78, 0.006]} /></group>
    </group>
  );
};

/** the TV glow: a slow drift between a few screen colours (one change takes >= 30 frames) and a gentle level */
export function tvGlow(f: number): { color: string; level: number } {
  const P = ["#9fc4ff", "#c4e2ff", "#b4c2ff", "#a6e4ff", "#dbe6ff", "#9fc4ff"];   // cool blue-whites only (3 AM TV)
  const u = (f / 44) % (P.length - 1), i = Math.floor(u), k = u - i, s = k * k * (3 - 2 * k);
  const c = new THREE.Color(P[i]).lerp(new THREE.Color(P[i + 1]), s);
  return { color: "#" + c.getHexString(), level: 0.92 + 0.08 * Math.sin(f / 23) };
}

/** the window's lower sash and the upper one (6-over-6 muntins, faint glass), `open` 0..1 slides the lower sash up */
const Sashes: React.FC<{ open: number }> = ({ open }) => {
  const { win, Z1, WT } = LR;
  const mats = useMemo(() => ({
    frame: new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ color: "#a8b8d8", roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.16, depthWrite: false }),
  }), []);
  const g = memo("lrSash", () => {
    const P: Parts = {};
    const w = win.x1 - win.x0 - 0.04, h = win.mid - win.y0 + 0.02, b = 0.045, t = 0.045;
    box(P, "f", [-w / 2, w / 2], [0, b], [-t / 2, t / 2]); box(P, "f", [-w / 2, w / 2], [h - b, h], [-t / 2, t / 2]);
    box(P, "f", [-w / 2, -w / 2 + b], [b, h - b], [-t / 2, t / 2]); box(P, "f", [w / 2 - b, w / 2], [b, h - b], [-t / 2, t / 2]);
    box(P, "f", [-w / 2 + b, w / 2 - b], [h / 2 - 0.011, h / 2 + 0.011], [-0.012, 0.012]);
    for (const x of [-(w - 2 * b) / 6, (w - 2 * b) / 6]) box(P, "f", [x - 0.011, x + 0.011], [b, h - b], [-0.012, 0.012]);
    const glass = new THREE.PlaneGeometry(w - 2 * b, h - 2 * b); glass.translate(0, h / 2, 0.0);
    return { frame: mergeGeometries(P.f, false)!, glass };
  });
  const cx = (win.x0 + win.x1) / 2;
  const lowY = win.y0 + open * win.lift;
  return (
    <>
      {/* upper sash: outer track */}
      <group position={[cx, win.mid - 0.02, Z1 + WT * 0.6]}>
        <mesh geometry={g.frame} material={mats.frame} castShadow receiveShadow />
        <mesh geometry={g.glass} material={mats.glass} />
      </group>
      {/* lower sash: inner track */}
      <group position={[cx, lowY, Z1 + WT * 0.28]}>
        <mesh geometry={g.frame} material={mats.frame} castShadow receiveShadow />
        <mesh geometry={g.glass} material={mats.glass} />
      </group>
    </>
  );
};

/** the TV screen (a glowing plane in the TV body), coloured by tvGlow */
const TvScreen: React.FC<{ f: number }> = ({ f }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#9fc4ff" }), []);
  const g = memo("lrTvScreen", () => new THREE.PlaneGeometry(LR.tv.w, LR.tv.h));
  const t = tvGlow(f);
  mat.color.set(t.color).multiplyScalar(1.3 * t.level);
  return <mesh geometry={g} material={mat} position={[LR.tv.x, LR.tv.y, LR.Z0 + 0.284]} />;
};

export const LivingRoom: React.FC<{ f: number; win?: number; clock?: [number, number] }> = ({ f, win = 0, clock = [3, 0] }) => {
  const objs = useMemo(() => build(), []);
  return (
    <>
      {objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      <Sashes open={win} />
      <TvScreen f={f} />
      <WallClock position={LR.clock} h={clock[0]} m={clock[1]} />
    </>
  );
};

/** the light of the room at 3 AM: the TV (the key the cast reads: from the front, its colour drifts), the warm table
 *  lamp, moonlight through the window, the porch / street glow outside, a dim night fill */
export const LivingLight: React.FC<{ f: number; target?: V3; tv?: number }> = ({ f, target = [LR.hero[0], 0.9, LR.hero[2]], tv = 1 }) => {
  const t = tvGlow(f);
  return (
    <>
      <LookRig look="night" background={false} keyColor={t.color} keyI={1.15 * t.level * tv} sunWorld={[0.05, 0.42, -1]} target={target} shadowSize={4}
        sky="#2a3458" ground="#1a1410" fillI={0.55} fog={["#141a2c", 30, 80]} />
      <pointLight position={[LR.tv.x, LR.tv.y, LR.Z0 + 0.8]} color={t.color} intensity={5.5 * t.level * tv} distance={7} decay={1.6} />
      <pointLight position={[LR.lamp[0], LR.lamp[1] + 0.2, LR.lamp[2]]} color="#ffc27a" intensity={2.6} distance={4.2} decay={2} />
      <pointLight position={[(LR.win.x0 + LR.win.x1) / 2, 1.6, LR.Z1 + 0.6]} color="#8fa6ff" intensity={1.6} distance={3.5} decay={2} />
      <pointLight position={[-1.0, 2.0, LR.Z1 + 5]} color="#ffcf92" intensity={6} distance={9} decay={2} />
    </>
  );
};

// ---------------------------------------------------------------- props: the cereal bowl and the spoon
/** a cereal bowl (rim radius 0.08) with milk and cereal loops; origin = bottom centre */
export const CerealBowl: React.FC<{ position?: V3; rotation?: V3; matrix?: THREE.Matrix4; full?: number }> = ({ position, rotation, matrix, full = 0.8 }) => {
  const mats = useMemo(() => ({ bowl: new THREE.MeshStandardMaterial({ color: "#e2704f", roughness: 0.4 }), inner: new THREE.MeshStandardMaterial({ color: "#f6efe2", roughness: 0.4 }), milk: new THREE.MeshStandardMaterial({ color: "#f8f4ea", roughness: 0.3 }), loops: new THREE.MeshStandardMaterial({ color: "#d99a3a", roughness: 0.8 }) }), []);
  const bowl = memo("lrBowl", () => {
    const pts = [[0.0, 0.0], [0.045, 0.0], [0.05, 0.004], [0.072, 0.03], [0.082, 0.062], [0.084, 0.068]].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(pts, 32);
  });
  const inner = memo("lrBowlIn", () => {
    const pts = [[0.078, 0.066], [0.068, 0.034], [0.046, 0.01], [0.0, 0.008]].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(pts, 32);
  });
  const milk = memo("lrMilk", () => new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2));
  const loop = memo("lrLoop", () => new THREE.TorusGeometry(0.0085, 0.0042, 6, 12));
  const my = 0.012 + 0.045 * full, mr = 0.048 + 0.028 * full;
  const kids = (
    <>
      <mesh geometry={bowl} material={mats.bowl} castShadow receiveShadow />
      <mesh geometry={inner} material={mats.inner} />
      <mesh geometry={milk} material={mats.milk} position={[0, my, 0]} scale={[mr, 1, mr]} />
      {Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, r = 0.012 + (i % 5) * 0.011; return <mesh key={i} geometry={loop} material={mats.loops} position={[Math.cos(a) * r * (mr / 0.07), my + 0.003, Math.sin(a) * r * (mr / 0.07)]} rotation={[Math.PI / 2 + 0.3 * Math.sin(i), 0.4 * Math.cos(i * 1.3), 0]} />; })}
    </>
  );
  return matrix ? <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group> : <group position={position} rotation={rotation}>{kids}</group>;
};
/** a spoon: origin at the grip (where the fingers hold it), the bowl of the spoon along +y */
export const Spoon: React.FC<{ matrix?: THREE.Matrix4; position?: V3; rotation?: V3 }> = ({ matrix, position, rotation }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9dde2", roughness: 0.25, metalness: 0.85 }), []);
  const handle = memo("lrSpoonH", () => new THREE.BoxGeometry(0.012, 0.13, 0.004).translate(0, 0.03, 0));
  const head = memo("lrSpoonB", () => new THREE.SphereGeometry(1, 14, 10).scale(0.018, 0.026, 0.006).translate(0, 0.115, 0.002));
  const kids = (<><mesh geometry={handle} material={mat} castShadow /><mesh geometry={head} material={mat} castShadow /></>);
  return matrix ? <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group> : <group position={position} rotation={rotation}>{kids}</group>;
};
