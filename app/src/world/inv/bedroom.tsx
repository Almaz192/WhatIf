// What If 02 "Invisible" draft 2 (agent W): HIS small bedroom on the morning of the one day (layout: bedroomLayout.ts).
// A single bed with its head on the back wall and its long side under the window in the left wall; the low morning sun
// (the shot's LookRig key, sunWorld = SUN) streams in through the window only (walls and ceiling cast shadows): a sharp
// patch with the window bars on the pillow / bed / back wall, a faint shaft with dust motes, and a tree branch outside
// that sways, so the dappled shadow moves. An alarm clock on the sill reads 7:00 (own seven-segment face, the colon
// blinks). A nightstand with a lamp (off) and a phone, made-up posters (no brands, no text): a basketball, a rocket,
// a mountain sunrise; a rug, a basketball on the floor, a desk with a chair. Sage walls, honey wood, a mustard rug,
// navy bedding (the duvet itself is bedroomDuvet.tsx) - nothing like the girlfriend's cream / teal flat.
// Static geometry is built once (memo) and merged per material; the animated bits (clock, branch, motes) are tiny.
// Render-safe: materials in useMemo, everything else written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { memo } from "../util";
import { usePBR } from "../../engine/assets";
import { BR, SUN, V3 } from "./bedroomLayout";

// ---------------------------------------------------------------- canvas textures (no text, no brands)
function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  return memo(`brTex:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
    return t;
  });
}
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const grain = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number) => {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd(i) < 0.5 ? "0,0,0" : "255,255,255"},${a * rnd(i * 5)})`; g.fillRect(rnd(i * 3) * w, rnd(i * 7) * h, 2, 2); }
};
/** the view out of the window, a sky dome (equirect, its centre u = 0.5 faces out of the window = world -x): a clear
 *  morning sky, the sun glow high on the left, houses and trees across the street around the horizon (eye level) */
const SKY_U_SUN = 0.62, SKY_V_SUN = 0.31;
const skyTex = () => canvasTex("skyDome", 2048, 1024, (g) => {
  const W = 2048, H = 1024, hz = H / 2;
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, "#5f98d6"); sky.addColorStop(0.5, "#a9cdee"); sky.addColorStop(0.9, "#e9eef0"); sky.addColorStop(1, "#fbeccb");
  g.fillStyle = sky; g.fillRect(0, 0, W, hz);
  const sx = W * SKY_U_SUN, sy = H * SKY_V_SUN;
  const sun = g.createRadialGradient(sx, sy, 0, sx, sy, W * 0.22);
  sun.addColorStop(0, "rgba(255,253,240,1)"); sun.addColorStop(0.12, "rgba(255,246,220,0.85)"); sun.addColorStop(1, "rgba(255,240,210,0)");
  g.fillStyle = sun; g.fillRect(0, 0, W, hz);
  for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(rnd(i) * W, 230 + rnd(i + 3) * 170, 90 + rnd(i + 5) * 80, 14 + rnd(i + 9) * 9, 0, 0, Math.PI * 2); g.fill(); }
  // ground below the horizon (the street, lawns)
  const gr = g.createLinearGradient(0, hz, 0, H); gr.addColorStop(0, "#9aa58a"); gr.addColorStop(0.3, "#7f8f6c"); gr.addColorStop(1, "#5d6b50");
  g.fillStyle = gr; g.fillRect(0, hz, W, H - hz);
  // far tree line, then houses across the street (gable roofs), then near trees
  g.fillStyle = "#93b096";
  for (let x = -20; x < W + 40; x += 30) { g.beginPath(); g.arc(x, hz - 30 - rnd(x) * 26, 26 + rnd(x + 1) * 16, 0, Math.PI * 2); g.fill(); }
  const cols = ["#e3d2bd", "#cfbccb", "#c2d1da", "#e6d5ae", "#d2c3ae"], roofs = ["#8f5c4a", "#6e6a7e", "#7d5a48", "#5f6f7d", "#8a6048"];
  for (let i = 0; i < 30; i++) {
    const w = 52 + rnd(i + 2) * 22, x = i * 70 - 20 + rnd(i) * 12, top = hz - 26 + rnd(i + 4) * 14;
    g.fillStyle = cols[i % 5]; g.fillRect(x, top, w, hz + 30 - top);
    g.fillStyle = roofs[i % 5]; g.beginPath(); g.moveTo(x - 4, top + 1); g.lineTo(x + w / 2, top - 22 - rnd(i) * 8); g.lineTo(x + w + 4, top + 1); g.fill();
    g.fillStyle = "#eef4f8"; for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) g.fillRect(x + 8 + c * (w - 26), top + 8 + r * 18, 10, 11);
    g.fillStyle = "#6b4a3a"; g.fillRect(x + w / 2 - 5, hz + 15, 10, 15);
  }
  g.fillStyle = "#b9b4a8"; g.fillRect(0, hz + 30, W, 14);
  g.fillStyle = "#6f8a5e";
  for (let x = 0; x < W; x += 210) { const cx = x + rnd(x) * 90; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx + (k - 2) * 12, hz - 6 - k % 2 * 16 - rnd(x + k) * 10, 22, 0, Math.PI * 2); g.fill(); } }
});
const posterBall = () => canvasTex("pBall", 384, 540, (g) => {
  g.fillStyle = "#22305a"; g.fillRect(0, 0, 384, 540);
  g.strokeStyle = "#f2ead8"; g.lineWidth = 6;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(192, 230, 150 + i * 26, Math.PI * 0.95, Math.PI * 1.55); g.stroke(); }
  g.fillStyle = "#e2703a"; g.beginPath(); g.arc(200, 240, 112, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#2b1a14"; g.lineWidth = 7;
  g.beginPath(); g.arc(200, 240, 112, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(88, 240); g.lineTo(312, 240); g.stroke();
  g.beginPath(); g.moveTo(200, 128); g.lineTo(200, 352); g.stroke();
  g.beginPath(); g.arc(70, 240, 112, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(330, 240, 112, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
  g.fillStyle = "#e2b443"; for (let i = 0; i < 9; i++) { const x = 30 + rnd(i) * 320, y = 30 + rnd(i + 4) * 90; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 12, a = (k / 10) * Math.PI * 2; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } g.fill(); }
  g.fillStyle = "#d0643f"; g.fillRect(0, 420, 384, 120);
  g.fillStyle = "#e2b443"; g.fillRect(0, 420, 384, 14);
  g.strokeStyle = "#f2ead8"; g.lineWidth = 8; g.strokeRect(150, 456, 84, 50); g.beginPath(); g.moveTo(150, 506); g.lineTo(234, 456); g.stroke();
  grain(g, 384, 540, 3000, 0.08);
});
const posterRocket = () => canvasTex("pRocket", 360, 500, (g) => {
  g.fillStyle = "#f2ead8"; g.fillRect(0, 0, 360, 500);
  g.fillStyle = "#2f6f73"; g.beginPath(); g.arc(250, 150, 80, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#e2b443"; g.lineWidth = 12; g.beginPath(); g.ellipse(250, 150, 125, 26, -0.3, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#22305a"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(rnd(i) * 360, rnd(i + 9) * 500, 2 + rnd(i + 3) * 3, 0, Math.PI * 2); g.fill(); }
  g.save(); g.translate(130, 300); g.rotate(-0.5);
  g.fillStyle = "#e2b443"; g.beginPath(); g.moveTo(-22, 80); g.lineTo(0, 160); g.lineTo(22, 80); g.fill();
  g.fillStyle = "#d0643f"; g.beginPath(); g.moveTo(0, -110); g.bezierCurveTo(40, -70, 40, 40, 30, 80); g.lineTo(-30, 80); g.bezierCurveTo(-40, 40, -40, -70, 0, -110); g.fill();
  g.fillStyle = "#22305a"; g.beginPath(); g.moveTo(-30, 30); g.lineTo(-60, 95); g.lineTo(-28, 80); g.fill(); g.beginPath(); g.moveTo(30, 30); g.lineTo(60, 95); g.lineTo(28, 80); g.fill();
  g.fillStyle = "#f2ead8"; g.beginPath(); g.arc(0, -30, 16, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#22305a"; g.lineWidth = 6; g.stroke();
  g.restore();
  grain(g, 360, 500, 2500, 0.07);
});
const posterPeaks = () => canvasTex("pPeaks", 560, 400, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 400); sky.addColorStop(0, "#d98a7a"); sky.addColorStop(0.6, "#e9b46a"); sky.addColorStop(1, "#f2d8a0");
  g.fillStyle = sky; g.fillRect(0, 0, 560, 400);
  g.fillStyle = "#f7efdc"; g.beginPath(); g.arc(330, 200, 70, 0, Math.PI * 2); g.fill();
  const layer = (c: string, y: number, k: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 400); for (let x = 0; x <= 560; x += 40) g.lineTo(x, y - Math.abs(Math.sin(x * 0.011 * k + k)) * 110 - rnd(x + k) * 20); g.lineTo(560, 400); g.fill(); };
  layer("#5e80a6", 300, 1.3); layer("#2f6f73", 340, 2.1); layer("#22305a", 380, 3.2);
  g.strokeStyle = "#22305a"; g.lineWidth = 4; for (let i = 0; i < 4; i++) { const x = 120 + i * 38, y = 90 + (i % 2) * 18; g.beginPath(); g.moveTo(x - 12, y - 6); g.quadraticCurveTo(x - 5, y - 9, x, y); g.quadraticCurveTo(x + 5, y - 9, x + 12, y - 6); g.stroke(); }
  grain(g, 560, 400, 2500, 0.07);
});
const rugTex = () => canvasTex("rug", 512, 512, (g) => {
  g.fillStyle = "#d9a63a"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#2f6f73"; g.lineWidth = 26; g.beginPath(); g.ellipse(256, 256, 214, 214, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "#f2ead8"; g.lineWidth = 10; g.beginPath(); g.ellipse(256, 256, 170, 170, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#d0643f"; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.arc(256 + Math.cos(a) * 110, 256 + Math.sin(a) * 110, 16, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.05 * rnd(i)})`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 2, 2); }
});
const ballTex = () => canvasTex("ball", 512, 256, (g) => {
  g.fillStyle = "#d8662e"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(80,30,10,${0.15 * rnd(i)})`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 256, 2, 2); }
  g.strokeStyle = "#1e120c"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
  for (const x of [128, 384]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (const x of [0, 256, 512]) { g.beginPath(); g.ellipse(x, 128, 70, 128, 0, 0, Math.PI * 2); g.stroke(); }
});
/** the clock face: a seven-segment 7:00 in warm red LEDs on dark glass (unlit segments faintly visible) */
const SEG: Record<string, string> = { "7": "abc", "0": "abcdef" };
const clockTex = (colon: boolean) => canvasTex(`clock${colon ? 1 : 0}`, 256, 112, (g) => {
  g.fillStyle = "#14110f"; g.fillRect(0, 0, 256, 112);
  const digit = (x: number, ch: string) => {
    const w = 44, h = 78, t = 10, y = 17;
    const seg: Record<string, [number, number, number, number]> = {
      a: [x + t * 0.6, y, w - t * 1.2, t], d: [x + t * 0.6, y + h - t, w - t * 1.2, t], g: [x + t * 0.6, y + h / 2 - t / 2, w - t * 1.2, t],
      f: [x, y + t * 0.6, t, h / 2 - t * 0.9], b: [x + w - t, y + t * 0.6, t, h / 2 - t * 0.9],
      e: [x, y + h / 2 + t * 0.3, t, h / 2 - t * 0.9], c: [x + w - t, y + h / 2 + t * 0.3, t, h / 2 - t * 0.9],
    };
    for (const [k, r] of Object.entries(seg)) {
      const on = SEG[ch].includes(k);
      g.fillStyle = on ? "#ff5a32" : "rgba(255,90,50,0.08)";
      g.save(); g.translate(r[0] + r[2] / 2, r[1] + r[3] / 2); g.transform(1, 0, -0.12, 1, 0, 0);
      g.fillRect(-r[2] / 2, -r[3] / 2, r[2], r[3]); g.restore();
    }
  };
  digit(34, "7");
  g.fillStyle = colon ? "#ff5a32" : "rgba(255,90,50,0.08)";
  g.beginPath(); g.arc(103, 42, 6, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(99, 72, 6, 0, Math.PI * 2); g.fill();
  digit(118, "0"); digit(176, "0");
});
const dotTex = () => canvasTex("mote", 64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.5)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});

// ---------------------------------------------------------------- geometry helpers (merged per material key)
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
const rbox = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number], r: number) => {
  const g = new RoundedBoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0], 3, r);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const cyl = (P: Parts, k: string, c: V3, r0: number, r1: number, h: number, seg = 20) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(c[0], c[1] + h / 2, c[2]); add(P, k, g); };
/** a soft superellipsoid blob (pillow, crumpled shirt) with seeded lumps */
const puff = (P: Parts, k: string, c: V3, s: V3, n: number, lump = 0, seed = 0) => {
  const g = new THREE.SphereGeometry(1, 40, 24);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const q = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n);
    x *= q; y *= q; z *= q;
    const l = 1 + lump * (Math.sin(x * 7 + seed) * Math.sin(z * 6 + seed * 2) + 0.5 * Math.sin(y * 9 + seed * 3));
    p.setXYZ(i, c[0] + x * s[0] * l, c[1] + y * s[1] * l, c[2] + z * s[2] * l);
  }
  g.computeVertexNormals();
  add(P, k, g);
};
/** a hanging curtain: pleats along z, from y0 to y1, at x */
const curtain = (P: Parts, k: string, x: number, z0: number, z1: number, y0: number, y1: number) => {
  const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0, 28, 6);
  g.rotateY(Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const zz = p.getZ(i), yy = p.getY(i);
    p.setXYZ(i, x + 0.028 * Math.sin(zz * 34) * (0.8 + 0.2 * (yy / (y1 - y0) + 0.5)), (y0 + y1) / 2 + yy, (z0 + z1) / 2 + zz);
  }
  g.computeVertexNormals();
  add(P, k, g);
};

function build() {
  const P: Parts = {};
  const { X0, X1, Z0, Z1, H, WALL: T, win, bed, stand, pillow } = BR;
  // ---- shell: the left wall has the window hole; every wall + the ceiling casts shadow (the sun only comes in
  // through the window)
  box(P, "wallL", [X0 - T, X0], [0, H], [Z0, win.z0]);
  box(P, "wallL", [X0 - T, X0], [0, H], [win.z1, Z1]);
  box(P, "wallL", [X0 - T, X0], [0, win.y0], [win.z0, win.z1]);
  box(P, "wallL", [X0 - T, X0], [win.y1, H], [win.z0, win.z1]);
  box(P, "wallB", [X0 - T, X1 + T], [0, H], [Z0 - T, Z0]);
  box(P, "wallL", [X1, X1 + T], [0, H], [Z0, Z1]);
  box(P, "wallL", [X0 - T, X1 + T], [0, H], [Z1, Z1 + T]);
  box(P, "ceil", [X0 - T, X1 + T], [H, H + 0.1], [Z0 - T, Z1 + T]);
  box(P, "trim", [X0, X1], [0, 0.09], [Z0, Z0 + 0.018]);
  box(P, "trim", [X0, X0 + 0.018], [0, 0.09], [Z0, Z1]);
  // ---- window: frame + bars in the middle of the wall thickness, the sill, the trim, curtains on a rod
  const wx: [number, number] = [X0 - T * 0.62, X0 - T * 0.38], b = 0.045;
  box(P, "frame", wx, [win.y0, win.y0 + b], [win.z0, win.z1]);
  box(P, "frame", wx, [win.y1 - b, win.y1], [win.z0, win.z1]);
  box(P, "frame", wx, [win.y0, win.y1], [win.z0, win.z0 + b]);
  box(P, "frame", wx, [win.y0, win.y1], [win.z1 - b, win.z1]);
  const zm = (win.z0 + win.z1) / 2;
  box(P, "frame", wx, [win.y0, win.y1], [zm - 0.025, zm + 0.025]);
  box(P, "frame", wx, [1.78, 1.82], [win.z0, win.z1]);
  box(P, "frame", [X0 - 0.005, X0 + BR.sillD], [win.y0 - 0.04, win.y0], [win.z0 - 0.07, win.z1 + 0.07]);
  box(P, "frame", [X0 - 0.002, X0 + 0.014], [win.y1, win.y1 + 0.06], [win.z0 - 0.06, win.z1 + 0.06]);
  box(P, "frame", [X0 - 0.002, X0 + 0.014], [win.y0 - 0.1, win.y1], [win.z0 - 0.06, win.z0]);
  box(P, "frame", [X0 - 0.002, X0 + 0.014], [win.y0 - 0.1, win.y1], [win.z1, win.z1 + 0.06]);
  { const g = new THREE.CylinderGeometry(0.012, 0.012, win.z1 - win.z0 + 0.9, 10); g.rotateX(Math.PI / 2); g.translate(X0 + 0.11, 2.35, zm); add(P, "metal", g); }
  curtain(P, "curtain", X0 + 0.11, win.z0 - 0.42, win.z0 - 0.02, win.y0 - 0.05, 2.33);
  curtain(P, "curtain", X0 + 0.11, win.z1 + 0.02, win.z1 + 0.42, win.y0 - 0.05, 2.33);
  // ---- the bed: base on legs, mattress with a fitted sheet, headboard, pillow
  rbox(P, "wood", [bed.x0 - 0.015, bed.x1 + 0.015], [0.12, 0.3], [bed.z0, bed.z1 + 0.015], 0.02);
  for (const x of [bed.x0 + 0.05, bed.x1 - 0.05]) for (const z of [bed.z0 + 0.05, bed.z1 - 0.04]) cyl(P, "woodD", [x, 0, z], 0.028, 0.024, 0.13, 10);
  rbox(P, "sheet", [bed.x0 + 0.005, bed.x1 - 0.005], [0.29, bed.top], [bed.z0 + 0.025, bed.z1 - 0.005], 0.04);
  rbox(P, "wood", [bed.x0 - 0.035, bed.x1 + 0.035], [0.12, 1.02], [Z0, Z0 + 0.045], 0.022);
  rbox(P, "woodD", [bed.x0 - 0.04, bed.x1 + 0.04], [0.98, 1.05], [Z0, Z0 + 0.06], 0.02);
  puff(P, "pillow", [pillow.x, bed.top + pillow.hh, pillow.z], [pillow.hw, pillow.hh, pillow.hd], 3.4, 0.015, 2);
  // ---- nightstand (drawer, knob), a lamp (off), a phone face down, a mug
  rbox(P, "woodL", [stand.x0, stand.x1], [0.06, stand.h], [stand.z0, stand.z1], 0.012);
  for (const x of [stand.x0 + 0.03, stand.x1 - 0.03]) for (const z of [stand.z0 + 0.03, stand.z1 - 0.03]) cyl(P, "woodD", [x, 0, z], 0.015, 0.012, 0.07, 8);
  box(P, "woodD", [stand.x0 + 0.03, stand.x1 - 0.03], [0.4, 0.405], [stand.z1, stand.z1 + 0.004]);
  { const g = new THREE.SphereGeometry(0.016, 12, 8); g.translate((stand.x0 + stand.x1) / 2, 0.47, stand.z1 + 0.01); add(P, "metal", g); }
  const lx = stand.x0 + 0.14, lz = stand.z0 + 0.13;
  cyl(P, "lampBase", [lx, stand.h, lz], 0.06, 0.035, 0.2, 18);
  cyl(P, "shade", [lx, stand.h + 0.19, lz], 0.12, 0.08, 0.15, 22);
  rbox(P, "phone", [stand.x1 - 0.17, stand.x1 - 0.09], [stand.h, stand.h + 0.01], [stand.z1 - 0.2, stand.z1 - 0.05], 0.006);
  cyl(P, "mug", [stand.x1 - 0.1, stand.h, stand.z0 + 0.1], 0.038, 0.042, 0.095, 16);
  // ---- desk on the right wall, chair with a hoodie on it, a backpack
  rbox(P, "woodL", [X1 - 0.62, X1 - 0.02], [0.72, 0.75], [-1.75, -0.55], 0.01);
  box(P, "woodL", [X1 - 0.6, X1 - 0.57], [0, 0.72], [-1.73, -0.57]);
  box(P, "woodL", [X1 - 0.07, X1 - 0.04], [0, 0.72], [-1.73, -0.57]);
  rbox(P, "laptop", [X1 - 0.5, X1 - 0.18], [0.75, 0.77], [-1.4, -1.0], 0.008);
  rbox(P, "chair", [X1 - 1.0, X1 - 0.62], [0.44, 0.48], [-1.35, -0.97], 0.02);
  rbox(P, "chair", [X1 - 1.02, X1 - 0.98], [0.48, 0.95], [-1.35, -0.97], 0.02);
  for (const x of [X1 - 0.97, X1 - 0.65]) for (const z of [-1.32, -1.0]) cyl(P, "metal", [x, 0, z], 0.012, 0.012, 0.44, 8);
  puff(P, "backpack", [X1 - 0.9, 0.62, -1.16], [0.1, 0.17, 0.15], 2.6, 0.03, 5);
  // ---- shelf over the desk with books, a trophy
  box(P, "woodL", [X1 - 0.25, X1], [1.42, 1.45], [-1.7, -0.6]);
  let z = -1.66;
  for (let i = 0; z < -1.05; i++) { const w = 0.03 + rnd(i) * 0.035, h = 0.18 + rnd(i + 3) * 0.08; box(P, `book${i % 3}`, [X1 - 0.22, X1 - 0.04], [1.45, 1.45 + h], [z, z + w]); z += w + 0.004; }
  cyl(P, "trophy", [X1 - 0.12, 1.45, -0.8], 0.04, 0.035, 0.05, 12);
  cyl(P, "trophy", [X1 - 0.12, 1.5, -0.8], 0.012, 0.012, 0.08, 8);
  { const g = new THREE.SphereGeometry(0.05, 14, 10); g.translate(X1 - 0.12, 1.62, -0.8); add(P, "trophy", g); }
  // ---- floor things: rug, the basketball, a crumpled tee, the ceiling lamp (off)
  { const g = new THREE.CircleGeometry(1, 48); g.rotateX(-Math.PI / 2); g.scale(0.62, 1, 0.82); g.translate(-0.28, 0.004, -0.95); add(P, "rug", g); }
  { const g = new THREE.SphereGeometry(0.12, 32, 20); g.rotateZ(0.5); g.rotateY(0.8); g.translate(0.38, 0.12, -0.35); add(P, "ball", g); }
  puff(P, "tee", [0.05, 0.03, 0.25], [0.2, 0.035, 0.16], 2.2, 0.25, 7);
  { const g = new THREE.SphereGeometry(0.2, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.35, 1); g.rotateX(Math.PI); g.translate(0.05, H, 0.0); add(P, "ceilLamp", g); }
  // ---- posters (paper on the back wall) are separate meshes (own maps), see Bedroom
  // ---- floor
  { const g = new THREE.PlaneGeometry(X1 - X0 + 0.02, Z1 - Z0 + 0.02); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); add(P, "floor", g); }
  return P;
}
const mergeAll = (gs: THREE.BufferGeometry[]) => (gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!);

const std = (c: string, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
/** posters: [texture, centre, size] on the back wall */
const POSTERS: [() => THREE.Texture, V3, [number, number]][] = [
  [posterBall, [-1.27, 1.64, BR.Z0 + 0.004], [0.44, 0.62]],
  [posterRocket, [-0.44, 1.46, BR.Z0 + 0.004], [0.36, 0.5]],
  [posterPeaks, [0.62, 1.58, BR.Z0 + 0.004], [0.66, 0.47]],
];

/** the bedroom (static). `f` drives the branch sway, the dust motes and the clock colon. */
export const Bedroom: React.FC<{ f: number }> = ({ f }) => {
  const parts = useMemo(() => {
    const P = memo("brParts", build);
    return Object.fromEntries(Object.entries(P).map(([k, gs]) => [k, memo(`brMerged:${k}`, () => mergeAll(gs))])) as Record<string, THREE.BufferGeometry>;
  }, []);
  const floorM = usePBR({ albedo: "last/home/tex/laminate_floor_02/color.jpg", normal: "last/home/tex/laminate_floor_02/normal_gl.jpg", arm: "last/home/tex/laminate_floor_02/arm.jpg", repeat: [2.2, 3], color: "#f0d9bc", metalness: 0, normalScale: 0.6 });
  const wallM = usePBR({ albedo: "last/home/tex/painted_plaster_wall/color.jpg", normal: "last/home/tex/painted_plaster_wall/normal_gl.jpg", repeat: [2, 1.5], color: "#d3dfd2", roughnessValue: 0.95, metalness: 0, normalScale: 0.5 });
  const wallBM = usePBR({ albedo: "last/home/tex/painted_plaster_wall/color.jpg", normal: "last/home/tex/painted_plaster_wall/normal_gl.jpg", repeat: [3, 1.5], color: "#b9d0c8", roughnessValue: 0.95, metalness: 0, normalScale: 0.5 });
  const M = useMemo<Record<string, THREE.Material>>(() => ({
    ceil: std("#f2efe6", 0.95), trim: std("#f4f1e8", 0.55), frame: std("#f6f3ec", 0.45), metal: std("#3a3632", 0.4, 0.7),
    curtain: new THREE.MeshStandardMaterial({ color: "#d9a63a", roughness: 0.95, side: THREE.DoubleSide }),
    wood: std("#b9824f", 0.55), woodD: std("#7a4e2e", 0.6), woodL: std("#d2ab7c", 0.6),
    sheet: std("#dfe8ee", 0.92), pillow: std("#f3ead6", 0.95),
    lampBase: std("#2f8a83", 0.45), shade: std("#efe7d6", 0.9), phone: std("#1e2026", 0.35, 0.3), mug: std("#d0643f", 0.4),
    laptop: std("#9aa1aa", 0.35, 0.6), chair: std("#2f3b5a", 0.7), backpack: std("#2f6f73", 0.9),
    book0: std("#a6503a", 0.8), book1: std("#e2b443", 0.8), book2: std("#5e80a6", 0.8), trophy: std("#d9b24a", 0.3, 0.8),
    rug: new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 }), ball: new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.75 }),
    tee: std("#5e80a6", 0.95), ceilLamp: std("#f4f0e6", 0.6),
  }), []);
  const sky = useMemo(() => new THREE.MeshBasicMaterial({ map: skyTex(), color: new THREE.Color(1.15, 1.13, 1.08), fog: false, side: THREE.BackSide, depthWrite: false }), []);
  const posterMats = useMemo(() => POSTERS.map(([t]) => new THREE.MeshStandardMaterial({ map: t(), roughness: 0.85 })), []);
  const matOf = (k: string): THREE.Material | null => (k === "floor" ? floorM : k === "wallL" ? wallM : k === "wallB" ? wallBM : M[k] ?? null);
  const NOCAST = ["floor", "rug", "trim", "sheet"];
  return (
    <>
      {Object.entries(parts).map(([k, g]) => {
        const m = matOf(k);
        if (!m) return null;
        return <mesh key={k} geometry={g} material={m} castShadow={!NOCAST.includes(k)} receiveShadow frustumCulled={false} />;
      })}
      {POSTERS.map(([, p, s], i) => (
        <mesh key={`p${i}`} geometry={memo(`brPoster${i}`, () => new THREE.PlaneGeometry(s[0], s[1]))} material={posterMats[i]} position={p} receiveShadow />
      ))}
      <mesh geometry={memo("brSkyDome", () => new THREE.SphereGeometry(30, 48, 24))} material={sky} position={[0, 1.3, -1]} rotation={[0, Math.PI, 0]} />
      <Branch f={f} />
      <SillClock f={f} />
      <SunShaft />
      <Motes f={f} />
      {/* bounce light off the sunlit bed / floor (warm) and the cool skylight from the window: both have their source */}
      <pointLight position={[-0.7, 0.75, -1.5]} color="#ffd9a8" intensity={3.2} distance={4.5} decay={2} />
      <pointLight position={[BR.X0 + 0.5, 1.7, -1.1]} color="#d6e6ff" intensity={3.6} distance={5} decay={2} />
      <pointLight position={[0.3, 1.9, 0.6]} color="#fff1dc" intensity={2.4} distance={6} decay={2} />
    </>
  );
};

// ---------------------------------------------------------------- the alarm clock on the sill
export const SillClock: React.FC<{ f: number }> = ({ f }) => {
  const { pos, rotY, w, h, d } = BR.clock;
  const mats = useMemo(() => ({ body: std("#e2b443", 0.45), foot: std("#2b2420", 0.5) }), []);
  const face = useMemo(() => [false, true].map((c) => new THREE.MeshBasicMaterial({ map: clockTex(c), color: new THREE.Color(1.5, 1.5, 1.5), toneMapped: true })), []);
  const colon = Math.floor(f / 15) % 2 === 0;
  return (
    <group position={pos} rotation={[0, (rotY * Math.PI) / 180, 0]}>
      <mesh geometry={memo("brClockBody", () => new RoundedBoxGeometry(w, h, d, 3, 0.022))} material={mats.body} position={[0, 0.012 + h / 2, 0]} castShadow receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={memo("brClockFoot", () => new THREE.CylinderGeometry(0.009, 0.012, 0.014, 10))} material={mats.foot} position={[s * w * 0.32, 0.007, 0]} castShadow />)}
      <mesh geometry={memo("brClockFace", () => new THREE.PlaneGeometry(w * 0.8, h * 0.62))} material={face[colon ? 1 : 0]} position={[0, 0.012 + h / 2, d / 2 + 0.0015]} />
    </group>
  );
};

// ---------------------------------------------------------------- outside: a tree branch that sways (moving dappled shadow)
const LEAVES: [V3, number][] = [
  [[0.0, -0.1, 0.0], 0.2], [[0.05, -0.32, -0.28], 0.17], [[-0.05, -0.2, -0.55], 0.19], [[0.08, -0.48, -0.7], 0.15],
  [[-0.06, 0.05, -0.3], 0.16], [[0.1, -0.62, -0.42], 0.14], [[-0.02, -0.38, -0.95], 0.16], [[0.04, 0.12, 0.25], 0.18],
];
const Branch: React.FC<{ f: number }> = ({ f }) => {
  const mats = useMemo(() => ({ leaf: std("#4f7a3c", 0.85), bark: std("#5a4434", 0.9) }), []);
  const geo = memo("brLeaves", () => {
    const gs = LEAVES.map(([c, r], i) => { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1, 0.75, 1.15); g.rotateY(i); g.translate(...c); return g; });
    return mergeGeometries(gs.map((g) => g.toNonIndexed()), false)!;
  });
  const twig = memo("brTwig", () => { const g = new THREE.CylinderGeometry(0.018, 0.03, 1.4, 8); g.rotateX(Math.PI / 2 + 0.35); g.translate(0, -0.25, -0.45); return g; });
  const t = f / 30;
  const sway = 0.05 * Math.sin(t * 1.7) + 0.025 * Math.sin(t * 3.1 + 1.2);
  return (
    <group position={[BR.X0 - 0.8, 2.98, 0.3]} rotation={[sway, 0, 0.04 * Math.sin(t * 1.3 + 0.5)]}>
      <mesh geometry={geo} material={mats.leaf} castShadow />
      <mesh geometry={twig} material={mats.bark} castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- the light shaft + dust motes in it
const RAY = new THREE.Vector3(...SUN).normalize().negate();
const SHAFT_LEN = 2.6;
const shaftGeo = () => memo("brShaft", () => {
  const { win, X0 } = BR;
  const c: V3[] = [[X0, win.y0, win.z0], [X0, win.y0, win.z1], [X0, win.y1, win.z1], [X0, win.y1, win.z0]];
  const pos: number[] = [], uv: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a = new THREE.Vector3(...c[i]), b = new THREE.Vector3(...c[(i + 1) % 4]);
    const a2 = a.clone().addScaledVector(RAY, SHAFT_LEN), b2 = b.clone().addScaledVector(RAY, SHAFT_LEN);
    for (const [p, u, v] of [[a, 0, 0], [b, 1, 0], [b2, 1, 1], [a, 0, 0], [b2, 1, 1], [a2, 0, 1]] as [THREE.Vector3, number, number][]) { pos.push(p.x, p.y, p.z); uv.push(u, v); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
});
const SunShaft: React.FC = () => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color("#ffe6b8") }, uK: { value: 0.05 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 uC; uniform float uK; varying vec2 vUv; void main(){ float e = sin(3.14159 * vUv.x); float a = uK * e * e * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.08, vUv.y); gl_FragColor = vec4(uC * a, 1.0); }",
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }), []);
  return <mesh geometry={shaftGeo()} material={m} frustumCulled={false} renderOrder={5} />;
};
const N_MOTES = 90;
const Motes: React.FC<{ f: number }> = ({ f }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N_MOTES * 3), 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(N_MOTES * 3), 3));
    return g;
  }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({ map: dotTex(), size: 0.011, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, color: "#fff2d6" }), []);
  const { win, X0 } = BR, t = f / 30;
  const p = geo.attributes.position as THREE.BufferAttribute, c = geo.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < N_MOTES; i++) {
    const s = 0.15 + rnd(i * 3 + 1) * 1.45;
    const o = new THREE.Vector3(X0, win.y0 + 0.05 + rnd(i * 3 + 2) * (win.y1 - win.y0 - 0.1), win.z0 + 0.05 + rnd(i * 3 + 3) * (win.z1 - win.z0 - 0.1)).addScaledVector(RAY, s);
    o.x += 0.03 * Math.sin(t * 0.7 + i); o.y += 0.05 * Math.sin(t * 0.45 + i * 1.7) - 0.012 * t; o.z += 0.03 * Math.cos(t * 0.6 + i * 0.9);
    p.setXYZ(i, o.x, o.y, o.z);
    const k = (0.45 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 2.1))) * (1 - s / 1.8);
    c.setXYZ(i, k, k, k);
  }
  p.needsUpdate = true; c.needsUpdate = true;
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={6} />;
};
