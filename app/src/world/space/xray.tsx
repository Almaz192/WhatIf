// READY (agent A, 2026-12-11): stable API below; the drawing may still be tuned (never the signatures).
// What If 06 - the X-ray / cutaway of a person's chest, in the toon style: a dark "screen" card on the chest with ink-
// outlined flat shapes: windpipe, two lungs with their airways, the heart between them, red arteries / blue veins, white
// flow chevrons and bright red oxygen dots. Everything is drawn into one canvas per frame (smooth functions of time, no
// noise: no flicker) and shown on a card that rides on the chest (spine space), facing out of the chest.
//   <XRayChest placed={youProps} reveal flow o2 blue beat breath t size? local? />
//     placed  the SAME props you give <You> (pose, t, position, rotationY, look, reach...), so the card follows the body
//     reveal  0..1 the card wipes in from the top (a bright scan line on its edge); 0 = hidden
//     flow    -1..1 the chevrons in the windpipe / airways: +1 = air flowing IN (down), -1 = OUT (up), 0 = none
//     o2      0..1 how strongly red oxygen dots stream OUT: from the blood vessels into the lungs, up the windpipe, out
//     blue    0..1 the vessels' blood turns from bright red to dull blue (oxygen gone)
//     beat    0..1 the heart squeeze (animate it: e.g. beatAt(t, bpm)); 0 = relaxed
//     breath  0..1 lung inflation (1 = full)
//     t       seconds (animation phase of chevrons / dots)
//   beatAt(t, bpm)  a heart-beat curve 0..1 (quick squeeze, slow release)
//   o2Glints(mouth, dir, t, amount)  Particles (fxA.tsx, kind "spark") for the dots leaving the mouth into space
//   XRAY_LOCAL / XRAY_SIZE  where the card sits on the chest (spine space, m) and its size (w, h in m)
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { canvasTexture } from "../../engine/texcache";
import { youPoint } from "../../cast/You";
import type { Particle } from "./fxA";

type V3 = [number, number, number];
type Placed = Parameters<typeof youPoint>[0];
export const XRAY_LOCAL: V3 = [0, 0.168, 0.128];
export const XRAY_SIZE: [number, number] = [0.285, 0.33];
const CW = 512, CH = 640;
const INK = "#1c1a22";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const frac = (x: number) => x - Math.floor(x);
const mix = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};
export const beatAt = (t: number, bpm = 80) => { const u = frac((t * bpm) / 60); return u < 0.15 ? Math.sin((u / 0.15) * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.15) / 0.45) ** 2; };

type P2 = [number, number];
/** a point along a polyline at fraction u (by length) */
const along = (pts: P2[], u: number): P2 => {
  let L = 0; const seg: number[] = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let s = clamp01(u) * L;
  for (let i = 0; i < seg.length; i++) { if (s <= seg[i]) { const k = s / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } s -= seg[i]; }
  return pts[pts.length - 1];
};
const TRACHEA: P2[] = [[256, -20], [256, 205]];
const BRONCH = { R: [[256, 205], [214, 238], [188, 268]] as P2[], L: [[256, 205], [298, 238], [324, 268]] as P2[] };
/** oxygen dot routes: from a vessel spot in a lung -> its bronchus -> up the windpipe -> out of the top */
const ROUTES: P2[][] = [
  [[150, 430], [170, 360], [188, 268], [214, 238], [256, 205], [256, -30]],
  [[120, 340], [160, 300], [188, 268], [214, 238], [256, 205], [256, -30]],
  [[200, 480], [205, 380], [195, 290], [214, 238], [256, 205], [256, -30]],
  [[370, 420], [345, 340], [324, 268], [298, 238], [256, 205], [256, -30]],
  [[395, 330], [355, 295], [324, 268], [298, 238], [256, 205], [256, -30]],
  [[330, 480], [318, 380], [316, 290], [298, 238], [256, 205], [256, -30]],
];

export type XRayState = { reveal?: number; flow?: number; o2?: number; blue?: number; beat?: number; breath?: number; t?: number };
function drawXRay(g: CanvasRenderingContext2D, s: Required<XRayState>) {
  const { reveal, flow, o2, blue, beat, breath, t } = s;
  g.clearRect(0, 0, CW, CH);
  g.save();
  const clipH = reveal * (CH + 40);
  g.beginPath(); g.rect(0, 0, CW, clipH); g.clip();
  // the screen
  const r = 46;
  const rr = (x: number, y: number, w: number, h: number, q: number) => { g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath(); };
  rr(8, 8, CW - 16, CH - 16, r); g.fillStyle = "#13243b"; g.fill();
  const grd = g.createRadialGradient(256, 330, 40, 256, 330, 330); grd.addColorStop(0, "rgba(90,170,230,0.28)"); grd.addColorStop(1, "rgba(90,170,230,0)");
  g.fillStyle = grd; g.fill();
  // ribs (faint)
  g.strokeStyle = "rgba(170,210,240,0.16)"; g.lineWidth = 9; g.lineCap = "round";
  for (let i = 0; i < 5; i++) { const y = 210 + i * 62; g.beginPath(); g.moveTo(60, y + 30); g.quadraticCurveTo(140, y - 18, 238, y + 6); g.stroke(); g.beginPath(); g.moveTo(452, y + 30); g.quadraticCurveTo(372, y - 18, 274, y + 6); g.stroke(); }
  // lungs
  const inf = 0.94 + 0.06 * breath;
  const lung = (side: 1 | -1) => {
    g.save(); g.translate(256, 300); g.scale(side * inf, inf); g.translate(-256, -300);
    g.beginPath();
    g.moveTo(205, 212);
    g.bezierCurveTo(150, 205, 92, 290, 88, 400);
    g.bezierCurveTo(84, 480, 96, 540, 130, 548);
    g.bezierCurveTo(170, 556, 215, 545, 236, 528);
    if (side < 0) { g.bezierCurveTo(240, 500, 200, 470, 214, 420); g.bezierCurveTo(222, 380, 236, 330, 236, 280); }
    else g.bezierCurveTo(240, 440, 238, 330, 236, 280);
    g.bezierCurveTo(236, 240, 224, 214, 205, 212);
    g.closePath();
    g.fillStyle = mix("#f3a3a6", "#c9a3c8", 0.35 * blue); g.fill();
    g.lineWidth = 8; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
    // lighter inner lobe
    g.beginPath(); g.ellipse(160, 380, 38, 110, 0.08, 0, Math.PI * 2); g.fillStyle = "rgba(255,225,225,0.35)"; g.fill();
    // airway tree
    g.strokeStyle = "#b8576a"; g.lineWidth = 6;
    const tree: P2[][] = [[[188, 268], [170, 330], [150, 400], [140, 470]], [[170, 330], [120, 360]], [[155, 390], [200, 440]], [[188, 268], [205, 330], [210, 400]], [[150, 400], [112, 430]]];
    for (const b of tree) { g.beginPath(); g.moveTo(...b[0]); for (const q of b.slice(1)) g.lineTo(...q); g.stroke(); }
    g.restore();
  };
  lung(1); lung(-1);
  // vessels (arteries red -> blue as the oxygen goes)
  const red = mix("#e8323a", "#5a6fc8", blue), dark = mix("#b31d2a", "#3b4c9c", blue);
  const vessel = (pts: P2[], w: number, c: string) => {
    g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i += 2) g.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); g.lineWidth = w + 7; g.strokeStyle = INK; g.stroke();
    g.lineWidth = w; g.strokeStyle = c; g.stroke();
  };
  vessel([[286, 470], [230, 420], [150, 430], [120, 440], [104, 470]], 9, red);
  vessel([[286, 470], [250, 380], [130, 340], [112, 320], [110, 300]], 8, dark);
  vessel([[300, 460], [350, 420], [380, 430], [400, 440], [412, 470]], 9, red);
  vessel([[300, 460], [300, 370], [390, 330], [404, 318], [404, 296]], 8, dark);
  vessel([[280, 500], [220, 520], [170, 512], [150, 505], [140, 500]], 7, red);
  // heart (beats)
  const hs = 1 - 0.12 * beat;
  g.save(); g.translate(292, 478); g.scale(hs, hs); g.rotate(-0.35);
  g.beginPath(); g.moveTo(0, 52); g.bezierCurveTo(-70, 10, -62, -48, -20, -46); g.bezierCurveTo(-6, -46, 0, -36, 0, -28); g.bezierCurveTo(0, -36, 6, -46, 20, -46); g.bezierCurveTo(62, -48, 70, 10, 0, 52); g.closePath();
  g.fillStyle = mix("#d8343c", "#8a4a8c", 0.5 * blue); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(-22, -22, 12, 7, -0.6, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.45)"; g.fill();
  g.restore();
  // windpipe
  g.lineCap = "round";
  const pipe = (pts: P2[], w: number) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.lineWidth = w + 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = "#f6c3c3"; g.stroke(); };
  pipe(TRACHEA, 30); pipe(BRONCH.R, 20); pipe(BRONCH.L, 20);
  g.strokeStyle = "rgba(160,80,95,0.6)"; g.lineWidth = 4;
  for (let y = 10; y < 195; y += 22) { g.beginPath(); g.moveTo(244, y); g.lineTo(268, y); g.stroke(); }
  // flow chevrons (in = down, out = up)
  if (Math.abs(flow) > 0.02) {
    const dir = flow > 0 ? 1 : -1, a = Math.min(1, Math.abs(flow));
    const chev = (x: number, y: number, ang: number, k: number) => {
      g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = a * k;
      g.beginPath(); g.moveTo(-15, -9); g.lineTo(0, 8); g.lineTo(15, -9);
      g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#ffffff"; g.stroke();
      g.restore();
    };
    for (let i = 0; i < 4; i++) {
      const u = frac(i / 4 + dir * t * 0.6);
      const y = 20 + u * 170;
      const fade = Math.sin(u * Math.PI);
      chev(256, y, dir > 0 ? 0 : Math.PI, fade);
    }
    for (const side of [-1, 1]) for (let i = 0; i < 2; i++) {
      const u = frac(i / 2 + dir * t * 0.6);
      const p = along(side < 0 ? BRONCH.R : BRONCH.L, u);
      const ang = Math.atan2(side < 0 ? 30 : 30, side < 0 ? -66 : 66) - Math.PI / 2;
      chev(p[0], p[1], dir > 0 ? ang : ang + Math.PI, Math.sin(u * Math.PI));
    }
  }
  // oxygen dots leaving
  if (o2 > 0.01) {
    for (let r2 = 0; r2 < ROUTES.length; r2++) for (let j = 0; j < 3; j++) {
      const u = frac(t * 0.42 + r2 * 0.173 + j / 3);
      const a = clamp01(o2 * 1.6 - (r2 * 0.12 + j * 0.2)) * Math.min(1, u * 8);
      if (a <= 0.01) continue;
      const p = along(ROUTES[r2], u);
      g.globalAlpha = a;
      g.beginPath(); g.arc(p[0], p[1], 13, 0, Math.PI * 2); g.fillStyle = "#ff2e3a"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      g.beginPath(); g.arc(p[0] - 4, p[1] - 4, 4, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill();
      g.globalAlpha = 1;
    }
  }
  // frame
  rr(8, 8, CW - 16, CH - 16, r); g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  rr(20, 20, CW - 40, CH - 40, r - 12); g.lineWidth = 3; g.strokeStyle = "rgba(140,215,255,0.7)"; g.stroke();
  g.restore();
  // scan line on the wipe edge
  if (reveal > 0 && reveal < 1) {
    const y = clipH;
    const sg = g.createLinearGradient(0, y - 26, 0, y + 4); sg.addColorStop(0, "rgba(150,230,255,0)"); sg.addColorStop(1, "rgba(200,245,255,0.95)");
    g.fillStyle = sg; g.fillRect(14, y - 26, CW - 28, 30);
  }
}

const q = (x: number, n = 40) => Math.round(x * n) / n;
export const XRayChest: React.FC<{ placed: Placed; local?: V3; size?: [number, number] } & XRayState> = ({ placed, local = XRAY_LOCAL, size = XRAY_SIZE, reveal = 1, flow = 0, o2 = 0, blue = 0, beat = 0, breath = 0.5, t = 0 }) => {
  const st = useContext(StageCtx);
  const f = st?.f ?? 0;
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(() => () => { mat.dispose(); geo.dispose(); }, [mat, geo]);
  if (reveal <= 0) return null;
  const S: Required<XRayState> = { reveal: q(clamp01(reveal)), flow: q(flow), o2: q(o2), blue: q(blue), beat: q(beat), breath: q(breath), t: Math.round(t * 30) / 30 };
  mat.map = canvasTexture(`xray:${S.reveal}:${S.flow}:${S.o2}:${S.blue}:${S.beat}:${S.breath}:${S.t}`, CW, CH, 1, f, (g) => drawXRay(g, S));
  mat.needsUpdate = true;
  // card frame from three body points (follows the chest exactly)
  const o = youPoint(placed, "spine", local);
  const ex = youPoint(placed, "spine", [local[0] + 0.05, local[1], local[2]]).sub(o).normalize();
  const ey = youPoint(placed, "spine", [local[0], local[1] + 0.05, local[2]]).sub(o).normalize();
  const ez = new THREE.Vector3().crossVectors(ex, ey).normalize();
  ey.crossVectors(ez, ex).normalize();
  const m = new THREE.Matrix4().makeBasis(ex, ey, ez).scale(new THREE.Vector3(size[0], size[1], 1)).setPosition(o);
  return <mesh geometry={geo} material={mat} matrixAutoUpdate={false} matrix={m} renderOrder={4} frustumCulled={false} />;
};

const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** a steady stream of small red glints leaving the mouth (oxygen going out into space); `amount` 0..1 */
export function o2Glints(mouth: THREE.Vector3, dir: THREE.Vector3, t: number, amount: number, n = 48): Particle[] {
  if (amount <= 0.01) return [];
  const d = dir.clone().normalize();
  const a = new THREE.Vector3(0, 1, 0).cross(d); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize();
  const b = new THREE.Vector3().crossVectors(d, a);
  const out: Particle[] = [];
  for (let i = 0; i < n; i++) {
    const h1 = hash(i, 31), h2 = hash(i, 32), h3 = hash(i, 33);
    const life = 1.6 + 0.8 * h1;
    const age = frac(t / life + h2) * life;
    const on = clamp01((amount * n - i) / 4);   // a glint joins the stream softly as `amount` grows
    const dist = 0.05 + age * (0.28 + 0.2 * h3);
    const ang = h1 * 6.283, cone = 0.06 + 0.22 * h2;
    const p = mouth.clone().addScaledVector(d, dist).addScaledVector(a, Math.cos(ang) * cone * dist).addScaledVector(b, Math.sin(ang) * cone * dist);
    const al = on * Math.min(1, age / 0.25) * Math.max(0, 1 - age / life) * (0.55 + 0.45 * Math.sin(age * 2.5 + i) ** 2);
    out.push({ p: [p.x, p.y, p.z], s: 0.024 + 0.014 * h3, a: al * 2.6, c: [1.0, 0.35 + 0.4 * (age / life), 0.35 + 0.4 * (age / life)], rot: h2 * 3 });
  }
  return out;
}
