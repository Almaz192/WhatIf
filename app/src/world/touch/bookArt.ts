// What If 19 "Read by Touch": everything drawn on the books: covers, spines, page edges, the atlases of flying pages (4 x 3 cells per book), the atlas of flying signs, the five big pages of the black notebook
// (paper / ink / order of drawing / red pencil). Canvas only, built once per browser page; own drawings, invented names, correct Italian.
import * as THREE from "three";
import { canvasTex } from "../ten/motelKit";
import { rng } from "../usb/kitB";
import { Pt, stroke } from "../../cast/brush";
import type { BookKind, PageTex } from "./books";
type G2 = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
export const PRINT = "'Patrick Hand'", PEN = "'Segoe Script', 'Patrick Hand'", FAT = "'Luckiest Guy'", SERIF = "Georgia, serif";
type TxtO = { font?: string; c?: string; a?: CanvasTextAlign; rot?: number; w?: number; bold?: boolean; it?: boolean; max?: number };
export const txt = (g: G2, s: string, x: number, y: number, size: number, o: TxtO = {}) => {
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.font = `${o.it ? "italic " : ""}${o.bold ? "bold " : ""}${size}px ${o.font ?? PRINT}`; g.textAlign = o.a ?? "center"; g.textBaseline = "middle"; g.fillStyle = o.c ?? "#22304f";
  const m = g.measureText(s).width; if (o.max && m > o.max) g.scale(o.max / m, 1); if (o.w) { g.strokeStyle = g.fillStyle; g.lineWidth = o.w; g.lineJoin = "round"; g.strokeText(s, 0, 0); } g.fillText(s, 0, 0); g.restore();
};
let sd = 1;
/** a pen line through points (brush.ts: uneven, tapering) */
export const ln = (g: G2, pts: Pt[], w: number, c: string, smooth = false) => stroke(g, pts, { w, color: c, seed: (sd = (sd % 997) + 1), smooth, taper: [0.07, 0.07], tip: 0.55 });
export const arc = (g: G2, x: number, y: number, rx: number, ry: number, a0: number, a1: number, w: number, c: string) => ln(g, Array.from({ length: 33 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 32; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as Pt; }), w, c, true);
export const circ = (g: G2, x: number, y: number, r: number, w: number, c: string, ry = r) => arc(g, x, y, r, ry, -1.7, -1.7 + TAU * 1.02, w, c);
export const disc = (g: G2, x: number, y: number, rx: number, ry: number, c: string, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
export const poly = (g: G2, pts: Pt[], c: string) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
export const heart = (g: G2, x: number, y: number, s: number, c: string, rot = 0, line = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.moveTo(0, 0.5); g.bezierCurveTo(-0.75, 0, -0.55, -0.62, -0.2, -0.55); g.bezierCurveTo(-0.05, -0.52, 0, -0.38, 0, -0.28); g.bezierCurveTo(0, -0.38, 0.05, -0.52, 0.2, -0.55); g.bezierCurveTo(0.55, -0.62, 0.75, 0, 0, 0.5); g.closePath(); if (line) { g.strokeStyle = c; g.lineWidth = line / s; g.lineJoin = "round"; g.stroke(); } else { g.fillStyle = c; g.fill(); } g.restore(); };
/** paper: a warm base, soft blotches, darker rim */
const paper = (g: G2, w: number, h: number, c: string, age = 0.3, seed = 3) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); const q = rng(seed);
  for (let i = 0; i < 26; i++) { const x = q() * w, y = q() * h, r = (0.1 + q() * 0.3) * w, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${q() > 0.5 ? "120,76,30" : "255,250,235"},${0.09 * age})`); k.addColorStop(1, "rgba(120,76,30,0)"); g.fillStyle = k; g.fillRect(0, 0, w, h); }
  for (let i = 0; i < 260 * age; i++) { g.fillStyle = `rgba(96,60,26,${0.05 + 0.1 * q()})`; g.fillRect(q() * w, q() * h, 1 + q() * 3, 1 + q() * 2); }
  const e = 0.2 * w; for (const [x0, y0, x1, y1] of [[0, 0, e, 0], [w, 0, w - e, 0], [0, 0, 0, e], [0, h, 0, h - e]]) { const k = g.createLinearGradient(x0, y0, x1, y1); k.addColorStop(0, `rgba(120,70,24,${0.34 * age})`); k.addColorStop(1, "rgba(120,70,24,0)"); g.fillStyle = k; g.fillRect(0, 0, w, h); }
};

// ================================================================ a karate man out of thick limbs; joints in units of ~half a body, y up
type Fig = { neck: Pt; head: Pt; arms: [Pt, Pt][]; legs: [Pt, Pt][] };
const FIGS: Fig[] = [
  { neck: [-0.24, 0.6], head: [-0.27, 0.88], arms: [[[0.12, 0.42], [0.34, 0.72]], [[-0.62, 0.42], [-0.84, 0.74]]], legs: [[[0.52, 0.14], [1.12, 0.34]], [[0.3, -0.3], [-0.24, -0.46]]] },   // flying side kick
  { neck: [0.06, 0.62], head: [0.1, 0.9], arms: [[[0.46, 0.52], [0.94, 0.54]], [[-0.32, 0.3], [-0.04, 0.16]]], legs: [[[0.5, -0.24], [0.52, -0.82]], [[-0.36, -0.4], [-0.86, -0.82]]] },   // lunge punch
  { neck: [0, 0.62], head: [0, 0.9], arms: [[[0.34, 0.72], [0.1, 1.16]], [[-0.36, 0.34], [-0.12, 0.12]]], legs: [[[0.42, -0.34], [0.46, -0.84]], [[-0.36, -0.38], [-0.62, -0.84]]] },   // high block
  { neck: [-0.34, 0.52], head: [-0.46, 0.78], arms: [[[-0.02, 0.4], [0.22, 0.56]], [[-0.66, 0.24], [-0.5, 0.0]]], legs: [[[0.46, 0.3], [0.98, 0.72]], [[-0.02, -0.42], [-0.06, -0.86]]] },   // high kick
  { neck: [0, 0.64], head: [0, 0.92], arms: [[[0.42, 0.78], [0.72, 1.06]], [[-0.42, 0.78], [-0.72, 1.06]]], legs: [[[0.34, 0.12], [0.2, -0.34]], [[-0.04, -0.42], [-0.04, -0.86]]] },   // the crane
  { neck: [0, 0.6], head: [0, 0.88], arms: [[[0.4, 0.34], [0.5, 0.7]], [[-0.4, 0.34], [-0.5, 0.7]]], legs: [[[0.56, -0.24], [0.6, -0.8]], [[-0.56, -0.24], [-0.6, -0.8]]] },   // horse stance
];
const limb = (g: G2, a: Pt, b: Pt, w0: number, w1: number) => { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), n: Pt = [-Math.sin(an), Math.cos(an)]; g.beginPath(); g.moveTo(a[0] + n[0] * w0, a[1] + n[1] * w0); g.lineTo(b[0] + n[0] * w1, b[1] + n[1] * w1); g.arc(b[0], b[1], w1, an + Math.PI / 2, an - Math.PI / 2, true); g.lineTo(a[0] - n[0] * w0, a[1] - n[1] * w0); g.arc(a[0], a[1], w0, an - Math.PI / 2, an + Math.PI / 2, true); g.fill(); };
export const fighter = (g: G2, k: number, x: number, y: number, s: number, c: string, belt: string, flip = false) => {
  const F = FIGS[k % FIGS.length], mid = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, -s); g.fillStyle = c;
  for (const [i, [kn, ft]] of F.legs.entries()) { const hip: Pt = [i ? -0.07 : 0.07, -0.02]; limb(g, hip, kn, 0.145, 0.125); limb(g, kn, mid(kn, ft, 0.8), 0.125, 0.15); limb(g, mid(kn, ft, 0.7), ft, 0.06, 0.055); const d: Pt = [ft[0] - kn[0], ft[1] - kn[1]], l = Math.hypot(...d); limb(g, ft, [ft[0] + (Math.abs(d[1]) > 0.3 * l ? 0.13 * (i ? -1 : 1) : 0.02), ft[1] + (Math.abs(d[1]) > 0.3 * l ? -0.02 : 0.14)], 0.055, 0.04); }
  limb(g, [0, 0], mid([0, 0], F.neck, 0.86), 0.2, 0.23);
  for (const [i, [el, ha]] of F.arms.entries()) { const sh: Pt = [F.neck[0] + (i ? -0.17 : 0.17), F.neck[1] - 0.07]; limb(g, sh, el, 0.1, 0.09); limb(g, el, mid(el, ha, 0.72), 0.09, 0.115); limb(g, mid(el, ha, 0.6), ha, 0.05, 0.05); g.beginPath(); g.arc(ha[0], ha[1], 0.072, 0, TAU); g.fill(); }
  limb(g, F.neck, F.head, 0.07, 0.07); g.beginPath(); g.ellipse(F.head[0], F.head[1], 0.125, 0.15, 0, 0, TAU); g.fill();
  const t: Pt = [-F.neck[1], F.neck[0]], L = Math.hypot(...t); t[0] /= L; t[1] /= L; g.strokeStyle = belt; g.lineCap = "round"; g.lineWidth = 0.075; g.beginPath(); g.moveTo(t[0] * 0.2 + F.neck[0] * 0.12, t[1] * 0.2 + F.neck[1] * 0.12); g.lineTo(-t[0] * 0.2 + F.neck[0] * 0.12, -t[1] * 0.2 + F.neck[1] * 0.12); g.stroke(); g.lineWidth = 0.055; g.beginPath(); g.moveTo(0.02, 0.07); g.quadraticCurveTo(-0.16, -0.06, -0.3, 0.02); g.moveTo(0.02, 0.07); g.quadraticCurveTo(-0.1, -0.16, -0.26, -0.18); g.stroke();
  g.lineWidth = 0.05; g.beginPath(); g.moveTo(F.head[0] - 0.125, F.head[1] + 0.05); g.lineTo(F.head[0] + 0.125, F.head[1] + 0.05); g.moveTo(F.head[0] - 0.12, F.head[1] + 0.05); g.quadraticCurveTo(F.head[0] - 0.24, F.head[1] + 0.12, F.head[0] - 0.36, F.head[1] + 0.02); g.stroke();
  g.restore();
};

// ================================================================ little Italian pictures: k in a box of size s round (x, y)
export const picture = (g: G2, k: number, x: number, y: number, s: number, ink = "#2b1e18") => {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); const L = (p: Pt[], w = 3.4, sm = false) => ln(g, p, w, ink, sm);
  switch (k % 12) {
    case 0: poly(g, [[-44, 14], [30, -30], [46, 6], [46, 30], [-44, 34]], "#f4c53c"); poly(g, [[-44, 14], [30, -30], [46, 6]], "#ffe07a"); for (const [a, b, r] of [[-18, 24, 6], [12, 20, 8], [33, 14, 5], [8, -6, 5]]) disc(g, a, b, r, r * 0.8, "#d79a1e"); L([[-44, 14], [30, -30], [46, 6], [46, 30], [-44, 34], [-44, 14], [46, 6]]); break;   // cheese
    case 1: disc(g, 0, 4, 38, 27, "#ffd93b", -0.35); poly(g, [[32, -18], [46, -20], [36, -2]], "#ffd93b"); poly(g, [[-26, -10], [-14, -38], [10, -34], [-4, -16]], "#4f9a4a"); arc(g, 0, 4, 38, 27, -0.35, TAU - 0.3, 3.4, ink); L([[-26, -10], [-14, -38], [10, -34], [-4, -16], [-26, -10]]); break;   // lemon
    case 2: for (const X of [-28, 30]) { disc(g, X, 26, 14, 14, "#2b2522"); disc(g, X, 26, 6, 6, "#e9e2d2"); } g.fillStyle = "#58b8a8"; g.beginPath(); g.moveTo(-46, 22); g.quadraticCurveTo(-46, -8, -14, -8); g.lineTo(-6, 14); g.lineTo(14, 14); g.lineTo(18, -30); g.lineTo(28, -30); g.lineTo(38, 14); g.lineTo(18, 24); g.lineTo(-12, 26); g.closePath(); g.fill(); poly(g, [[-42, -10], [-10, -12], [-10, -18], [-40, -18]], "#8a4a2e"); L([[-46, 22], [-44, 2], [-32, -7], [-14, -8], [-6, 14], [14, 14], [18, -30], [28, -30], [38, 14]], 3.2); L([[10, -32], [32, -36]], 4); disc(g, 27, -24, 4, 5, "#ffe9a0"); break;   // scooter
    case 3: poly(g, [[-36, -26], [36, -30], [2, 42]], "#f2c14a"); g.lineCap = "round"; g.lineWidth = 12; g.strokeStyle = "#c98237"; g.beginPath(); g.moveTo(-38, -28); g.quadraticCurveTo(0, -44, 38, -31); g.stroke(); for (const [a, b] of [[-14, -12], [14, -14], [1, 12]]) disc(g, a, b, 8, 7.5, "#c8392b"); L([[-36, -24], [2, 42], [37, -28]]); break;   // pizza
    case 4: poly(g, [[-30, -10], [26, -10], [18, 30], [-22, 30]], "#f7f1e2"); disc(g, -2, -10, 28, 7, "#5a341f"); arc(g, 28, 6, 13, 11, -1.4, 1.5, 4, ink); L([[-30, -10], [-22, 30], [18, 30], [26, -10]]); arc(g, -2, -10, 28, 7, 0, TAU, 3, ink); L([[-38, 38], [34, 38]], 4); for (const X of [-12, 6]) L([[X, -22], [X + 6, -30], [X - 2, -38], [X + 4, -46]], 2.6, true); break;   // coffee
    case 5: poly(g, [[-18, 4], [18, 4], [0, 46]], "#d79a52"); disc(g, -10, -6, 15, 14, "#ff9fb4"); disc(g, 11, -6, 15, 14, "#bfe3a0"); disc(g, 0, -24, 15, 14, "#fff2c9"); L([[-18, 6], [0, 46], [18, 6]]); circ(g, 0, -24, 15, 3, ink, 14); arc(g, -10, -6, 15, 14, 1, 4.6, 3, ink); arc(g, 11, -6, 15, 14, -1.4, 2.2, 3, ink); break;   // ice cream
    case 6: poly(g, [[-42, 14], [42, 14], [28, 34], [-28, 34]], "#c8482f"); poly(g, [[2, -40], [2, 8], [36, 8]], "#f6efdc"); poly(g, [[-3, -30], [-3, 8], [-30, 8]], "#e3c98f"); L([[0, -42], [0, 14]], 4); L([[-42, 14], [42, 14], [28, 34], [-28, 34], [-42, 14]]); L([[2, -40], [36, 8], [2, 8]]); L([[-48, 42], [-24, 38], [0, 42], [24, 38], [48, 42]], 3.4, true); break;   // boat
    case 7: disc(g, 0, 8, 36, 30, "#d8402c"); poly(g, [[0, -16], [-22, -24], [-8, -26], [0, -42], [8, -26], [24, -24]], "#4f9a4a"); circ(g, 0, 8, 36, 3.4, ink, 30); arc(g, -8, 4, 16, 14, 2.6, 4.2, 3, "#ffb09a"); break;   // tomato
    case 8: disc(g, 0, 18, 26, 26, "#6b6a72"); disc(g, 0, -14, 22, 19, "#6b6a72"); poly(g, [[-21, -18], [-20, -42], [-4, -30]], "#6b6a72"); poly(g, [[21, -18], [20, -42], [4, -30]], "#6b6a72"); disc(g, -8, -16, 4, 5, "#ffe27a"); disc(g, 8, -16, 4, 5, "#ffe27a"); disc(g, -8, -16, 1.6, 4.5, "#111"); disc(g, 8, -16, 1.6, 4.5, "#111"); L([[24, 34], [44, 24], [42, 2]], 7, true); for (const q of [-1, 1]) L([[q * 6, -7], [q * 30, -10]], 1.8); break;   // cat
    case 9: disc(g, 0, 0, 24, 24, "#ffc93a"); circ(g, 0, 0, 24, 3.4, ink); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; L([[Math.cos(a) * 31, Math.sin(a) * 31], [Math.cos(a) * 44, Math.sin(a) * 44]], 4); } break;   // sun
    case 10: circ(g, -26, 0, 15, 8, "#b98a2e"); L([[-10, 0], [44, 0]], 9); ln(g, [[-10, 0], [44, 0]], 6, "#d9a93f"); L([[30, 0], [30, 16]], 6); L([[41, 0], [41, 18]], 6); break;   // key
    default: g.fillStyle = "#c8392b"; g.beginPath(); g.arc(0, 0, 40, Math.PI, 0); g.closePath(); g.fill(); poly(g, [[-13, 0], [0, -40], [13, 0]], "#f6efdc"); arc(g, 0, 0, 40, 40, Math.PI, TAU, 3.4, ink); L([[-40, 0], [40, 0]]); L([[0, 0], [0, 34], [8, 42], [16, 34]], 4.4, true);   // umbrella
  }
  g.restore();
};

// ================================================================ the atlas of flying pages: 4 x 3 cells of 384 x 512
export const ATLAS = { cols: 4, rows: 3 };
const CW = 384, CH = 512;
const ruled = (g: G2, c: string, y0 = 84, d = 42) => { for (let y = y0; y < CH - 20; y += d) { g.fillStyle = c; g.fillRect(16, y, CW - 32, 2); } };
/** lines of "small print": word-like dashes */
const lines = (g: G2, x: number, y: number, w: number, n: number, d: number, c: string, q: () => number, hh = 6) => { g.fillStyle = c; for (let i = 0; i < n; i++) { let X = x; const e = x + w * (i === n - 1 ? 0.6 : 0.92 + 0.08 * q()); while (X < e - 10) { const l = Math.min(e - X, 14 + q() * 38); g.fillRect(X, y + i * d, l, hh); X += l + 8; } } };
const frac = (g: G2, a: string, b: string, x: number, y: number, s: number, c: string, w: number) => { txt(g, a, x, y - s * 0.55, s, { c, max: w }); ln(g, [[x - w / 2, y], [x + w / 2, y]], 5, c); txt(g, b, x, y + s * 0.62, s, { c, max: w }); };
const CELL: Record<BookKind, (g: G2, i: number, q: () => number) => void> = {
  math: (g, i, q) => {
    paper(g, CW, CH, "#fbf5e4", 0.16, 20 + i); g.fillStyle = "rgba(70,140,190,.26)"; for (let x = 24; x < CW; x += 24) g.fillRect(x, 0, 1.5, CH); for (let y = 24; y < CH; y += 24) g.fillRect(0, y, CW, 1.5); g.fillStyle = "rgba(214,60,50,.6)"; g.fillRect(46, 0, 3, CH);
    const B = "#1d2f6b", R = "#c8372c", T = "#0f6f78", x = 214;
    if (i === 0) { ln(g, [[96, 300], [96, 110], [330, 300], [96, 300]], 8, T); ln(g, [[96, 272], [124, 272], [124, 300]], 5, T); txt(g, "a", 72, 206, 56, { c: R }); txt(g, "b", 210, 332, 56, { c: R }); txt(g, "c", 236, 180, 56, { c: R }); txt(g, "a² + b² = c²", x, 432, 74, { c: B, max: 316 }); }
    if (i === 1) { txt(g, "x =", 98, 180, 74, { c: B }); frac(g, "−b ± √(b²−4ac)", "2a", 252, 180, 62, B, 220); txt(g, "x² + 5x + 6 = 0", x, 350, 62, { c: T, max: 310 }); txt(g, "x = −2,  x = −3", x, 436, 60, { c: R, max: 310 }); }
    if (i === 2) { ln(g, [[70, 330], [360, 330]], 6, B); ln(g, [[210, 60], [210, 400]], 6, B); ln(g, Array.from({ length: 21 }, (_, j) => { const u = (j - 10) / 10; return [210 + u * 118, 330 - u * u * 250] as Pt; }), 9, R, true); txt(g, "y = x²", x, 456, 74, { c: B }); }
    if (i === 3) { circ(g, x, 190, 120, 8, T); ln(g, [[x, 190], [x + 118, 190]], 6, R); disc(g, x, 190, 8, 8, R); txt(g, "r", x + 60, 158, 58, { c: R }); txt(g, "S = πr²", x, 410, 100, { c: B, max: 300 }); }
    if (i === 4) ["2x + 7 = 15", "2x = 8", "x = 4", "3(x − 2) = 12", "x − 2 = 4", "x = 6"].forEach((s, j) => txt(g, s, 70, 70 + j * 76, 62, { c: j % 3 === 2 ? R : B, a: "left", max: 296 }));
    if (i === 5) { txt(g, "∫", 92, 170, 190, { c: B, font: SERIF }); txt(g, "x² dx =", 236, 170, 76, { c: B, max: 220 }); frac(g, "x³", "3", 150, 370, 84, R, 110); txt(g, "+ C", 288, 370, 84, { c: B }); }
    if (i === 6) { ln(g, [[62, 190], [366, 190]], 5, B); ln(g, Array.from({ length: 41 }, (_, j) => [66 + j * 7.3, 190 - Math.sin((j / 40) * TAU * 1.5) * 96] as Pt), 9, R, true); txt(g, "sin²x + cos²x = 1", x, 380, 62, { c: B, max: 312 }); txt(g, "sin 30° = ½", x, 460, 60, { c: T, max: 300 }); }
    if (i === 7) { frac(g, "3", "4", 104, 150, 92, B, 70); txt(g, "+", 170, 150, 90, { c: B }); frac(g, "1", "8", 236, 150, 92, B, 70); txt(g, "=", 300, 150, 80, { c: B }); frac(g, "7", "8", 344, 150, 92, R, 64); txt(g, "0.875", x, 340, 100, { c: T }); txt(g, "87.5 %", x, 440, 84, { c: B }); }
    if (i === 8) { const c: Pt[] = [[96, 180], [226, 180], [226, 310], [96, 310]], d = 62; ln(g, [...c, c[0]], 7, T); ln(g, [[96, 180], [96 + d, 180 - d], [226 + d, 180 - d], [226, 180]], 7, T); ln(g, [[226 + d, 180 - d], [226 + d, 310 - d], [226, 310]], 7, T); txt(g, "a", 160, 346, 60, { c: R }); txt(g, "V = a³", x, 440, 98, { c: B, max: 300 }); }
    if (i === 9) { ln(g, [[92, 70], [72, 80], [74, 126], [58, 142], [74, 158], [72, 204], [92, 214]], 7, B, true); txt(g, "x + y = 10", 108, 104, 64, { c: B, a: "left", max: 250 }); txt(g, "x − y = 4", 108, 184, 64, { c: B, a: "left", max: 250 }); txt(g, "x = 7", x, 314, 88, { c: R }); txt(g, "y = 3", x, 424, 88, { c: R }); }
    if (i === 10) ["7 × 8 = 56", "9 × 6 = 54", "12² = 144", "15 × 4 = 60", "2¹⁰ = 1024"].forEach((s, j) => txt(g, s, x, 76 + j * 92, 78, { c: j % 2 ? T : B, max: 306 }));
    if (i === 11) { txt(g, "√144 = 12", x, 110, 86, { c: B, max: 306 }); txt(g, "π ≈ 3.14159", x, 240, 78, { c: R, max: 306 }); txt(g, "1 + 2 + … + 100", x, 360, 60, { c: T, max: 306 }); txt(g, "= 5050", x, 440, 84, { c: T }); }
    void q;
  },
  karate: (g, i, q) => {
    paper(g, CW, CH, "#f5e8cc", 0.28, 40 + i); const two = i % 4 === 3; g.fillStyle = "#c22a20"; g.fillRect(0, 0, CW, 14); g.fillRect(0, CH - 14, CW, 14);
    if (two) { for (const [j, y] of [[0, 150], [1, 370]]) { fighter(g, i + j + 1, 214, y, 98, "#1c1513", "#c22a20", j === 1); disc(g, 54, y - 70, 30, 30, "#c22a20"); txt(g, String(j + 1), 54, y - 66, 46, { c: "#fff4dc", font: FAT }); } }
    else { disc(g, 196, 210, 146, 146, i % 2 ? "#d9402f" : "#efc9a0"); fighter(g, i, 186, 226, 150, "#1c1513", i % 2 ? "#f7e6c4" : "#c22a20", i % 3 === 1); disc(g, 52, 62, 36, 36, "#1c1513"); txt(g, String(i + 1), 52, 67, 52, { c: "#fff4dc", font: FAT });
      arc(g, 196, 210, 168, 168, -0.9, 0.2, 9, "#1c1513"); poly(g, [[346, 262], [384, 232], [338, 226]], "#1c1513"); lines(g, 36, 420, CW - 72, 3, 24, "rgba(40,24,18,.72)", q, 9); }
  },
  diary: (g, i, q) => {
    paper(g, CW, CH, i % 3 === 1 ? "#ffd0e0" : "#ffe3ec", 0.1, 60 + i); ruled(g, "rgba(214,84,140,.34)"); const V = "#7a2a86", P = "#d6286e", x = CW / 2, W = 330;
    const T: string[][] = [["Dear Diary,", "today he said HI", "to me!!!"], ["TOP", "SECRET", "do NOT read"], ["I love", "my hamster", "so much"], ["He looked", "at me", "TWICE"], ["my brother", "is SO", "weird"], ["BFF", "4ever", "me + Zoe"], ["worst day", "EVER", "I cried"], ["my dress", "", ""], ["Dear Diary,", "I ate all", "his candy"], ["mom", "must never", "find out"], ["I think", "he likes", "Zoe..."], ["best day", "EVER!!!", ""]];
    if (i === 7) { txt(g, "my dream dress", x, 60, 54, { font: PEN, c: V, max: W }); poly(g, [[160, 130], [224, 130], [214, 230], [318, 440], [66, 440], [170, 230]], "#ff8fbd"); ln(g, [[160, 130], [170, 230], [66, 440], [318, 440], [214, 230], [224, 130], [192, 152], [160, 130]], 6, P); for (let j = 0; j < 7; j++) heart(g, 110 + j * 28, 380 - (j % 3) * 52, 26, "#fff0f6"); return; }
    T[i].forEach((s, j) => txt(g, s, x, 82 + j * 100, i === 1 ? 96 : 72, { font: i === 1 ? FAT : PEN, c: i === 1 || j === 1 ? P : V, max: W, bold: i !== 1, rot: -0.03 }));
    for (let j = 0; j < 5; j++) heart(g, 60 + j * 66 + q() * 18, 410 + (j % 2) * 44, 44 + q() * 34, j % 2 ? "#ff5c9a" : P, (q() - 0.5) * 0.7, j === 2 ? 6 : 0);
  },
  dict: (g, i, q) => {
    paper(g, CW, CH, "#fbf6e6", 0.18, 80 + i); const W = [["formaggio", "cheese"], ["limone", "lemon"], ["motorino", "scooter"], ["pizza", "pizza"], ["caffè", "coffee"], ["gelato", "ice cream"], ["barca", "boat"], ["pomodoro", "tomato"], ["gatto", "cat"], ["sole", "sun"], ["chiave", "key"], ["ombrello", "umbrella"]][i], c = i % 2 ? "#c22f2a" : "#23743e";
    g.fillStyle = c; g.fillRect(0, 0, CW, 20); picture(g, i, CW / 2, 156, 236); txt(g, W[0], CW / 2, 318, 82, { font: SERIF, bold: true, c, max: 340 }); txt(g, W[1], CW / 2, 384, 54, { font: SERIF, it: true, c: "#2b2320", max: 320 }); lines(g, 30, 430, CW - 60, 3, 22, "rgba(50,38,32,.6)", q, 8);
  },
  note: (g, i, q) => {
    paper(g, CW, CH, "#efdfb8", 0.75, 100 + i); const K = "#1d1613", R = "#b3261f";
    const T: Record<number, string[]> = { 0: ["Martedì.", "Piove", "ancora."], 2: ["La chiave", "è sotto", "il vaso"], 5: ["Domani", "compro i", "limoni."], 9: ["tre volte,", "poi", "aspettare"] };
    if (T[i]) { T[i].forEach((s, j) => txt(g, s, CW / 2, 92 + j * 104, 80, { font: PEN, bold: true, c: K, max: 330, rot: -0.03 })); ln(g, [[60, 420], [150, 408], [250, 424], [330, 410]], 7, K, true); }
    else if (i === 1 || i === 7) portrait(g, i === 1 ? 3 : 0, CW / 2, 230, 250); else if (i === 3) facade(g, 0, 42, 90, 300, 330); else if (i === 4) { barrel(g, CW / 2, 250, 1.3); } else if (i === 6) { ln(g, [[50, 440], [110, 330], [210, 350], [250, 210], [330, 120]], 7, K, true); for (const [a, b] of [[50, 440], [210, 350]]) circ(g, a, b, 17, 6, K); ln(g, [[302, 88], [358, 148]], 13, R); ln(g, [[358, 88], [302, 148]], 13, R); } else if (i === 8) { circ(g, CW / 2, 220, 130, 9, K); ln(g, [[192, 220], [192, 122]], 9, K); ln(g, [[192, 220], [262, 262]], 9, K); for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; ln(g, [[192 + Math.cos(a) * 108, 220 + Math.sin(a) * 108], [192 + Math.cos(a) * 122, 220 + Math.sin(a) * 122]], 6, K); } txt(g, "alle otto", CW / 2, 430, 74, { font: PEN, c: K, bold: true, max: 320 }); } else if (i === 10) { picture(g, 10, CW / 2, 200, 300, K); txt(g, "la chiave", CW / 2, 410, 74, { font: PEN, c: K, bold: true, max: 320 }); } else portrait(g, 1, CW / 2, 230, 250);
    void q;
  },
};
export const pageAtlas = (kind: BookKind) => { const t = canvasTex(`w19atlas:${kind}`, CW * ATLAS.cols, CH * ATLAS.rows, (g) => { for (let i = 0; i < 12; i++) { g.save(); g.translate((i % ATLAS.cols) * CW, Math.floor(i / ATLAS.cols) * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); CELL[kind](g, i, rng(500 + i)); g.restore(); } }); t.anisotropy = 16; return t; };

/** the signs that fly to the temples: 4 x 4 cells, white with alpha (dict: in colour) */
const SIGNS: Record<BookKind, string[]> = {
  math: ["π", "√", "x²", "+", "÷", "∑", "7", "=", "a²", "3", "∫", "½", "×", "9", "y", "%"], karate: ["1", "2", "3", "!", "", "", "", "", "", "", "", "", "KI", "HA", "4", "5"],
  diary: ["♥", "♥", "LOL", "♥", "!!!", "OMG", "♥", "?", "♥", "xoxo", "♥", "BFF", "♥", "???", "♥", "I ♥"], dict: ["ciao", "", "", "", "sì", "", "", "", "è", "", "", "", "più", "il", "la", "à"], note: ["S", "R", "G", "V", "N", "$", "?", "!", "Il", "8", "a", "e", "o", "r", "C", "T"],
};
export const signAtlas = (kind: BookKind) => canvasTex(`w19sign:${kind}`, 1024, 1024, (g) => { g.clearRect(0, 0, 1024, 1024); for (let i = 0; i < 16; i++) { const x = (i % 4) * 256 + 128, y = Math.floor(i / 4) * 256 + 128, s = SIGNS[kind][i]; if (s === "♥") heart(g, x, y + 8, 190, "#fff"); else if (s) txt(g, s, x, y + 6, s.length > 2 ? 110 : 190, { font: kind === "dict" ? SERIF : kind === "note" ? PEN : kind === "math" ? "Georgia, serif" : FAT, c: "#fff", max: 220, bold: true }); else if (kind === "karate") fighter(g, i, x, y + 14, 92, "#fff", "#fff"); else picture(g, i, x, y, 200, "#fff6e0"); } });

// ================================================================ covers, spines, page edges
const vign = (g: G2, w: number, h: number, a = 0.22) => { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(w * 0.052, 0, w * 0.011, h); const k = g.createLinearGradient(0, 0, w * 0.12, 0); k.addColorStop(0, `rgba(0,0,0,${a})`); k.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = k; g.fillRect(0, 0, w * 0.12, h); };
/** worn corners and edges, fine cloth or leather grain */
const wear = (g: G2, w: number, h: number, c: string, n: number, seed: number) => { const q = rng(seed); g.fillStyle = c; for (let i = 0; i < n; i++) { const e = Math.floor(q() * 4), t = q(), d = q() * q() * 0.02 * w, x = e < 2 ? t * w : e === 2 ? d : w - d, y = e < 2 ? (e ? h - d : d) : t * h; g.globalAlpha = 0.12 + 0.4 * q(); g.beginPath(); g.ellipse(x, y, 1 + q() * 9, 1 + q() * 3, e < 2 ? 0 : 1.57, 0, TAU); g.fill(); } g.globalAlpha = 1; };
export const COVER: Record<BookKind, { w: number; h: number; base: string; draw: (g: G2, w: number, h: number) => void; spine: (g: G2, w: number, h: number) => void }> = {
  math: { w: 768, h: 1006, base: "#17707c", draw: (g, w, h) => {
    const k = g.createLinearGradient(0, 0, w, h); k.addColorStop(0, "#1d8f86"); k.addColorStop(1, "#165a86"); g.fillStyle = k; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.13)"; g.lineWidth = 2; for (let x = 78; x < w; x += 46) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 20; y < h; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    txt(g, "MATH", w * 0.53, 158, 262, { font: FAT, c: "#fff3d2", max: 620 });
    poly(g, [[170, 712], [170, 372], [610, 712]], "#ffc93f"); poly(g, [[206, 676], [206, 452], [496, 676]], "#1b7c86"); ln(g, [[170, 712], [170, 372], [610, 712], [170, 712]], 11, "#0f3550"); ln(g, [[170, 660], [222, 660], [222, 712]], 8, "#0f3550");
    txt(g, "a", 118, 556, 96, { font: SERIF, it: true, bold: true, c: "#fff3d2" }); txt(g, "b", 384, 764, 96, { font: SERIF, it: true, bold: true, c: "#fff3d2" }); txt(g, "c", 440, 500, 96, { font: SERIF, it: true, bold: true, c: "#fff3d2" }); txt(g, "√x", 640, 400, 118, { font: SERIF, it: true, bold: true, c: "#ffc93f" }); txt(g, "π", 668, 566, 130, { font: SERIF, it: true, bold: true, c: "#8be0cf" });
    txt(g, "a² + b² = c²", w * 0.53, 892, 124, { font: SERIF, bold: true, c: "#fff3d2", max: 610 }); vign(g, w, h);
  }, spine: (g, w, h) => { g.fillStyle = "#145a6e"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffc93f"; g.fillRect(60, 0, 16, h); g.fillRect(w - 76, 0, 16, h); txt(g, "MATH", w / 2, h * 0.53, h * 0.72, { font: FAT, c: "#fff3d2" }); } },
  karate: { w: 704, h: 1002, base: "#1a1414", draw: (g, w, h) => {
    g.fillStyle = "#c3281e"; g.fillRect(0, 0, w, h); disc(g, w * 0.55, h * 0.36, 236, 236, "#f6e3bd"); fighter(g, 0, w * 0.5, h * 0.4, 268, "#181112", "#c3281e"); g.fillStyle = "#181112"; g.fillRect(0, h * 0.655, w, h * 0.345); const q = rng(4); for (let i = 0; i < 90; i++) { const x = q() * w; g.fillRect(x, h * 0.655 - q() * 16, 6 + q() * 22, 20); }
    txt(g, "KARATE", w * 0.535, h * 0.8, 230, { font: FAT, c: "#f6e3bd", max: 590 }); g.fillStyle = "#c3281e"; g.fillRect(w * 0.12, h * 0.92, w * 0.83, 14); vign(g, w, h, 0.3);
  }, spine: (g, w, h) => { g.fillStyle = "#181112"; g.fillRect(0, 0, w, h); g.fillStyle = "#c3281e"; g.fillRect(0, 0, 150, h); g.fillRect(w - 110, 0, 110, h); txt(g, "KARATE", w / 2, h * 0.54, h * 0.74, { font: FAT, c: "#f6e3bd" }); } },
  diary: { w: 768, h: 973, base: "#f07fa9", draw: (g, w, h) => {
    g.fillStyle = "#f283ad"; g.fillRect(0, 0, w, h); for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) heart(g, 70 + i * 100 + (j % 2) * 50, 40 + j * 114, 34, "rgba(255,214,230,.55)", 0.12);
    txt(g, "MY DIARY", w * 0.5, 158, 168, { font: FAT, c: "#fff6fa", max: 600 }); g.strokeStyle = "#fff6fa"; g.lineWidth = 8; g.setLineDash([26, 18]); g.strokeRect(64, 40, w - 108, h - 80); g.setLineDash([]);
    g.save(); g.translate(w * 0.5, 812); g.rotate(-0.04); g.fillStyle = "#7d2468"; g.beginPath(); g.roundRect(-268, -66, 536, 132, 26); g.fill(); txt(g, "KEEP OUT", 0, 6, 122, { font: FAT, c: "#ffe07a", max: 470 }); g.restore(); vign(g, w, h, 0.14);
  }, spine: (g, w, h) => { g.fillStyle = "#d95f90"; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) heart(g, 60 + i * 108, h / 2, h * 0.5, "#fff0f6"); } },
  dict: { w: 720, h: 995, base: "#f7f0de", draw: (g, w, h) => {
    g.fillStyle = "#f8f1de"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f7a43"; g.fillRect(0, 0, w, h * 0.29); g.fillStyle = "#c4302b"; g.fillRect(0, h * 0.71, w, h * 0.29); g.fillStyle = "#d9b25a"; g.fillRect(0, h * 0.29, w, 9); g.fillRect(0, h * 0.71 - 9, w, 9);
    txt(g, "ITALIAN", w * 0.53, h * 0.15, 190, { font: FAT, c: "#fff6e0", max: 590 }); txt(g, "DICTIONARY", w * 0.53, h * 0.86, 150, { font: FAT, c: "#fff6e0", max: 600 }); picture(g, 2, w * 0.53, h * 0.52, 330); picture(g, 1, w * 0.2, h * 0.38, 130); picture(g, 0, w * 0.85, h * 0.38, 130); vign(g, w, h);
  }, spine: (g, w, h) => { g.fillStyle = "#f8f1de"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f7a43"; g.fillRect(0, 0, w * 0.2, h); g.fillStyle = "#c4302b"; g.fillRect(w * 0.8, 0, w * 0.2, h); txt(g, "ITALIAN", w / 2, h * 0.32, h * 0.32, { font: FAT, c: "#1f7a43", max: w * 0.54 }); txt(g, "DICTIONARY", w / 2, h * 0.7, h * 0.32, { font: FAT, c: "#c4302b", max: w * 0.54 }); } },
  note: { w: 640, h: 988, base: "#211c1b", draw: (g, w, h) => {
    g.fillStyle = "#231d1c"; g.fillRect(0, 0, w, h); const q = rng(9); for (let i = 0; i < 5200; i++) { g.fillStyle = q() > 0.5 ? "rgba(120,100,88,.13)" : "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(q() * w, q() * h, 2 + q() * 6, 1 + q() * 3, q() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 26; i++) { const x = q() * w, y = q() * h, a = q() * 3.1, l = 20 + q() * 130; g.strokeStyle = `rgba(150,126,108,${0.1 + 0.22 * q()})`; g.lineWidth = 1 + q() * 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 9, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (const [x, y, r] of [[0, 0, 74], [w, 0, 96], [w, h, 110], [0, h, 70], [w, h * 0.45, 46]]) { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, "rgba(148,112,84,.75)"); k.addColorStop(1, "rgba(148,112,84,0)"); g.fillStyle = k; g.fillRect(0, 0, w, h); } g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 5; g.strokeRect(26, 26, w - 52, h - 52); vign(g, w, h, 0.35);
  }, spine: (g, w, h) => { g.fillStyle = "#1d1817"; g.fillRect(0, 0, w, h); } },
};
const WEAR: Record<BookKind, [string, number]> = { math: ["#d6e6da", 220], karate: ["#e9c8a4", 200], diary: ["#ffd9e6", 90], dict: ["#e6d6b0", 220], note: ["#8d7460", 520] };
export const coverTex = (k: BookKind) => { const c = COVER[k], t = canvasTex(`w19cov:${k}`, c.w, c.h, (g) => { c.draw(g, c.w, c.h); wear(g, c.w, c.h, WEAR[k][0], WEAR[k][1], 7); }); t.anisotropy = 16; return t; };
export const backTex = (k: BookKind) => canvasTex(`w19back:${k}`, 256, 340, (g) => { g.fillStyle = COVER[k].base; g.fillRect(0, 0, 256, 340); wear(g, 256, 340, WEAR[k][0], WEAR[k][1] / 3, 8); });
export const spineTex = (k: BookKind, asp: number) => canvasTex(`w19spine:${k}`, 1024, Math.max(64, Math.round(1024 / asp)), (g) => COVER[k].spine(g, 1024, Math.max(64, Math.round(1024 / asp))));
/** the cut edge of the pages: fine uneven lines along the book */
export const edgeTex = (k: BookKind) => canvasTex(`w19edge:${k}`, 256, 256, (g) => { const q = rng(12), n = k === "dict" ? 64 : k === "math" ? 46 : 30, c = k === "diary" ? "#ffe9f0" : k === "note" ? "#e2cf9f" : "#f3e8cd"; g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { const y = (i + q() * 0.7) * (256 / n); g.fillStyle = `rgba(112,78,44,${0.16 + 0.34 * q()})`; g.fillRect(0, y, 256, (256 / n) * (0.22 + 0.25 * q())); } for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(255,252,240,.35)"; g.fillRect(q() * 256, q() * 256, 30 + q() * 90, 2); } });

// ================================================================ the big pages: portraits, banks, the barrel, the plan
const INK = "#1f1714", REDP = "#c1241c";
/** 0 Gino (flat cap, moustache) 1 Sal (bald, glasses) 2 Rocco (wide jaw, stubble) 3 Vito (hat) 4 Nino (young, curls) 5 Il Capo (silver hair, dark coat, burgundy shirt: the man himself). Centre of the head at (x, y), s = total height */
export function portrait(g: G2, k: number, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s / 200, s / 200); const L = (p: Pt[], w = 3.6, sm = true, c = INK) => ln(g, p, w, c, sm);
  const skin = ["#e0b48c", "#eac4a0", "#cf9a70", "#dcae86", "#e8bd96", "#d9a47c"][k], coat = ["#7d6a42", "#4f6f7a", "#8a4a34", "#4c4658", "#5f7f52", "#2c2f3a"][k], hair = ["#3a2a22", "#5a4a40", "#1f1815", "#2a2220", "#33211a", "#b9b4ae"][k], jw = [40, 40, 50, 38, 38, 42][k], tw = [44, 43, 46, 41, 42, 43][k];
  g.translate(3, 3); poly(g, [[-74, 100], [-66, 72], [-26, 58], [26, 58], [66, 72], [74, 100]], coat); poly(g, [[-18, 56], [18, 56], [6, 98], [-6, 98]], k === 5 ? "#7a1f24" : "#efe6d0"); poly(g, [[-16, 40], [16, 40], [16, 64], [0, 72], [-16, 64]], skin);
  for (const q of [-1, 1]) disc(g, q * (tw + 5), 2, 10, 15, skin); poly(g, [[-tw, -44], [tw, -44], [tw, 12], [jw, 38], [20, 54], [-20, 54], [-jw, 38], [-tw, 12]], skin); g.translate(-3, -3);
  if (k === 1) { poly(g, [[-46, -8], [-46, -26], [-36, -20], [-38, 2]], hair); poly(g, [[46, -8], [46, -26], [36, -20], [38, 2]], hair); L([[-42, -30], [-30, -56], [0, -64], [30, -56], [42, -30]]); } else if (k === 4) { for (const [a, b, r] of [[-38, -40, 17], [-22, -56, 18], [0, -62, 19], [22, -56, 18], [38, -40, 17], [-10, -44, 14], [12, -44, 14]]) disc(g, a, b, r, r, hair); }
  else if (k === 0 || k === 3) poly(g, [[-46, -6], [-46, -40], [46, -40], [46, -6], [38, -22], [-38, -22]], hair); else { poly(g, [[-tw - 3, -2], [-tw - 4, -44], [-30, -66], [6, -72], [34, -64], [tw + 4, -42], [tw + 3, -2], [tw - 6, -24], [26, -34], [14, -26], [0, -36], [-14, -26], [-28, -36], [-tw + 6, -22]], hair); L([[-tw - 3, -4], [-tw - 4, -44], [-30, -66], [6, -72], [34, -64], [tw + 4, -42], [tw + 3, -4]], 3.4, false); }
  if (k === 0) { poly(g, [[-52, -36], [-46, -62], [0, -74], [48, -62], [54, -38], [20, -44], [-20, -42]], "#8e7a4c"); poly(g, [[-52, -36], [-20, -42], [22, -44], [54, -38], [20, -28], [-22, -28]], "#6d5c37"); L([[-52, -36], [-46, -62], [0, -74], [48, -62], [54, -38], [20, -28], [-22, -28], [-52, -36]], 3.4, false); }
  if (k === 3) { poly(g, [[-38, -44], [-32, -86], [-6, -78], [8, -80], [32, -86], [38, -44]], "#3b3540"); g.fillStyle = "#a3312a"; g.fillRect(-38, -54, 76, 13); poly(g, [[-70, -36], [-36, -46], [36, -46], [70, -36], [34, -30], [-34, -30]], "#3b3540"); L([[-70, -36], [-36, -46], [-32, -86], [-6, -78], [8, -80], [32, -86], [36, -46], [70, -36], [34, -30], [-34, -30], [-70, -36]], 3.4, false); }
  L([[-tw, -20], [-tw, 12], [-jw, 38], [-20, 54], [20, 54], [jw, 38], [tw, 12], [tw, -20]], 4, false); for (const q of [-1, 1]) arc(g, q * (tw + 5), 2, 10, 15, q > 0 ? -1.4 : 1.7, q > 0 ? 1.5 : 4.6, 3.2, INK);
  for (const q of [-1, 1]) { disc(g, q * 18, -4, 7.5, 6, "#fffaf0"); disc(g, q * 18 + 1, -3.4, 3.8, 4.4, INK); L([[q * 18 - 9, -8], [q * 18, -11], [q * 18 + 9, -8]], 3.2); L(k === 5 ? [[q * 9, -19], [q * 29, -23]] : k === 2 ? [[q * 7, -16], [q * 30, -22]] : [[q * 9, -20], [q * 19, -24], [q * 30, -19]], k === 2 ? 7 : 5, false, k === 5 ? "#77726c" : hair); }
  L([[2, -4], [11, 19], [-4, 22]], 3.8, false); if (k === 5) { L([[-20, 24], [-25, 36]], 2.6); L([[20, 24], [25, 36]], 2.6); L([[-24, 6], [-13, 8]], 2.2); L([[24, 6], [13, 8]], 2.2); L([[-14, 37], [2, 37], [16, 33]], 4); L([[-26, 58], [-8, 92]], 3.4, false); L([[26, 58], [8, 92]], 3.4, false); }
  else if (k === 0) { poly(g, [[-26, 34], [-14, 25], [0, 27], [14, 25], [26, 34], [10, 34], [-10, 34]], hair); L([[-9, 42], [9, 42]], 3.6); } else if (k === 1) { for (const q of [-1, 1]) circ(g, q * 18, -3, 14, 4.4, INK); L([[-4, -4], [4, -4]], 4); L([[-12, 38], [0, 42], [13, 37]], 3.8); } else if (k === 2) { const q = rng(5); for (let i = 0; i < 90; i++) { const a = q() * Math.PI, r = 0.72 + q() * 0.3; disc(g, Math.cos(a) * 44 * r, 18 + Math.sin(a) * 34 * r, 1.3, 1.3, "rgba(30,20,16,.6)"); } L([[-15, 38], [15, 38]], 5, false); } else if (k === 3) L([[-10, 38], [4, 39], [15, 33]], 3.8); else { L([[-14, 34], [0, 41], [15, 33]], 3.8); disc(g, -26, 18, 6, 4, "rgba(214,90,70,.35)"); disc(g, 28, 18, 6, 4, "rgba(214,90,70,.35)"); }
  L([[-74, 100], [-66, 72], [-26, 58]], 4, false); L([[74, 100], [66, 72], [26, 58]], 4, false); g.restore();
}
/** four bank fronts in a box (x, y top left, w, h) */
export function facade(g: G2, k: number, x: number, y: number, w: number, h: number) {
  const X = (u: number) => x + u * w, Y = (v: number) => y + v * h, L = (p: Pt[], t = 5) => ln(g, p.map(([a, b]) => [X(a), Y(b)] as Pt), t, INK), R = (a: number, b: number, c: number, d: number, col: string) => { g.fillStyle = col; g.fillRect(X(a) + 4, Y(b) + 4, (c - a) * w, (d - b) * h); }, bx = (a: number, b: number, c: number, d: number, t = 5) => L([[a, b], [c, b], [c, d], [a, d], [a, b]], t);
  if (k === 0) { poly(g, [[X(0.02), Y(0.27)], [X(0.5), Y(0.02)], [X(0.98), Y(0.27)]], "#d9c08a"); R(0.06, 0.27, 0.94, 0.9, "#e7d3a2"); L([[0.02, 0.27], [0.5, 0.02], [0.98, 0.27], [0.02, 0.27]], 6); bx(0.06, 0.27, 0.94, 0.38); for (const a of [0.1, 0.28, 0.64, 0.82]) { R(a, 0.38, a + 0.08, 0.88, "#f6ead0"); L([[a, 0.38], [a, 0.88]]); L([[a + 0.08, 0.38], [a + 0.08, 0.88]]); } R(0.42, 0.52, 0.58, 0.88, "#5b4230"); bx(0.42, 0.52, 0.58, 0.88); L([[0, 0.89], [1, 0.89]], 6); L([[-0.03, 0.96], [1.03, 0.96]], 6); }
  if (k === 1) { g.fillStyle = "#8fa69a"; g.beginPath(); g.ellipse(X(0.5), Y(0.3), w * 0.25, h * 0.25, 0, Math.PI, 0); g.fill(); arc(g, X(0.5), Y(0.3), w * 0.25, h * 0.25, Math.PI, TAU, 6, INK); L([[0.5, 0.05], [0.5, -0.04]], 5); R(0.03, 0.3, 0.97, 0.94, "#dcc79a"); bx(0.03, 0.3, 0.97, 0.94, 6); L([[0.03, 0.42], [0.97, 0.42]]); for (const a of [0.12, 0.72]) { R(a, 0.52, a + 0.16, 0.8, "#54606a"); bx(a, 0.52, a + 0.16, 0.8); L([[a + 0.08, 0.52], [a + 0.08, 0.8]], 3); } g.fillStyle = "#5b4230"; g.beginPath(); g.ellipse(X(0.5), Y(0.68), w * 0.12, h * 0.13, 0, Math.PI, 0); g.fill(); g.fillRect(X(0.38), Y(0.68), w * 0.24, h * 0.26); arc(g, X(0.5), Y(0.68), w * 0.12, h * 0.13, Math.PI, TAU, 5, INK); L([[0.38, 0.68], [0.38, 0.94]]); L([[0.62, 0.68], [0.62, 0.94]]); L([[0.5, 0.56], [0.5, 0.94]], 3); }
  if (k === 2) { R(0.2, 0.02, 0.8, 0.94, "#d4b689"); bx(0.2, 0.02, 0.8, 0.94, 6); R(0.36, -0.05, 0.64, 0.02, "#d4b689"); bx(0.36, -0.05, 0.64, 0.02); for (const b of [0.09, 0.24, 0.39, 0.54]) for (const a of [0.28, 0.46, 0.64]) { R(a, b, a + 0.09, b + 0.1, "#54606a"); bx(a, b, a + 0.09, b + 0.1, 3.4); } R(0.4, 0.72, 0.6, 0.94, "#5b4230"); bx(0.4, 0.72, 0.6, 0.94); L([[0.14, 0.69], [0.86, 0.69]], 6); L([[0.08, 0.95], [0.92, 0.95]], 6); }
  if (k === 3) { R(0.03, 0.2, 0.97, 0.94, "#c98d6a"); bx(0.03, 0.2, 0.97, 0.94, 6); poly(g, [[X(-0.02), Y(0.2)], [X(0.14), Y(0.04)], [X(0.86), Y(0.04)], [X(1.02), Y(0.2)]], "#7c4a38"); L([[-0.02, 0.2], [0.14, 0.04], [0.86, 0.04], [1.02, 0.2], [-0.02, 0.2]], 6); for (let i = 0; i < 6; i++) poly(g, [[X(0.1 + i * 0.134), Y(0.46)], [X(0.234 + i * 0.134), Y(0.46)], [X(0.234 + i * 0.134), Y(0.57)], [X(0.1 + i * 0.134), Y(0.57)]], i % 2 ? "#f3e6cb" : "#7f9a76"); bx(0.1, 0.46, 0.9, 0.57, 4); for (const a of [0.12, 0.66]) { R(a, 0.62, a + 0.22, 0.86, "#54606a"); bx(a, 0.62, a + 0.22, 0.86, 4.4); } R(0.41, 0.6, 0.59, 0.94, "#5b4230"); bx(0.41, 0.6, 0.59, 0.94); for (const a of [0.16, 0.42, 0.68]) { R(a, 0.27, a + 0.16, 0.41, "#54606a"); bx(a, 0.27, a + 0.16, 0.41, 4); } }
}
/** a wine barrel lying on trestles, the round front to us; s = 1 -> ~250 px wide */
export function barrel(g: G2, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s); const L = (p: Pt[], w = 5, c = INK, sm = false) => ln(g, p, w, c, sm);
  poly(g, [[-104, 96], [104, 96], [104, 112], [-104, 112]], "#9a6a3c"); for (const q of [-1, 1]) { poly(g, [[q * 66, 78], [q * 88, 78], [q * 112, 150], [q * 88, 150]], "#8a5a32"); L([[q * 66, 78], [q * 88, 150], [q * 112, 150], [q * 88, 78]]); }
  disc(g, 3, 3, 104, 100, "#a8703c"); disc(g, 3, 3, 84, 80, "#c48a4e"); for (const a of [-54, -27, 0, 27, 54]) L([[a, -Math.sqrt(1 - (a / 84) ** 2) * 80], [a, Math.sqrt(1 - (a / 84) ** 2) * 80]], 3.4); circ(g, 0, 0, 104, 7, INK, 100); circ(g, 0, 0, 84, 5, INK, 80); L([[-104, 104], [104, 104]], 6);
  for (let i = 0; i < 9; i++) L([[-92 + i * 4, 40 + i * 5], [-76 + i * 4, 28 + i * 6]], 2.4); g.fillStyle = "#d8b04a"; g.fillRect(-9, 44, 18, 26); g.fillRect(-20, 38, 40, 9); L([[-9, 47], [-9, 70], [9, 70], [9, 47]], 4); L([[-20, 38], [20, 38], [20, 47], [-20, 47], [-20, 38]], 4); g.restore();
}
export const BIGPAGE = { w: 1024, h: 1434 };
type Reg = [x: number, y: number, w: number, h: number, a: number, b: number, vert?: boolean];
type Big = { ink: (g: G2) => void; order: Reg[]; red?: (S: (pts: Pt[], w: number, a: number, b: number) => void, T: (s: string, x: number, y: number, size: number, a: number, b: number, rot?: number) => void) => void };
const LINES = ["Martedì. Piove ancora.", "Il pane è finito, il gatto no.", "Nessuno chiede mai", "della vecchia cantina.", "La chiave è sotto il vaso blu.", "Bussare tre volte e aspettare.", "Il cuoco canta, ma stona.", "Domani compro i limoni."];
const NAMES = ["Gino", "Sal", "Rocco", "Vito", "Nino", "Il Capo"], BANKS = ["del Porto", "Vecchia", "del Sole", "San Lino"];
const cell6 = (i: number): Pt => [276 + (i % 2) * 472, 258 + Math.floor(i / 2) * 452], cell4 = (i: number): Pt => [92 + (i % 2) * 456, 240 + Math.floor(i / 2) * 590];
// the plan: metres of the restaurant -> page px (x -3.4..3.4, z -4.4..3.2; the kitchen on top)
const PX = (x: number) => 512 + x * 128, PZ = (z: number) => 214 + (z + 4.4) * 134;
export const BIG: Record<PageTex, Big> = {
  italian: { ink: (g) => { LINES.forEach((s, i) => { txt(g, s, 84, 190 + i * 146, 76, { font: PEN, bold: true, c: INK, a: "left", max: i === 0 ? 720 : 868, rot: -0.012 }); }); ln(g, [[92, 238], [420, 226], [742, 236]], 6, INK, true); disc(g, 890, 170, 17, 15, INK); disc(g, 922, 196, 7, 6, INK); disc(g, 868, 205, 5, 5, INK); }, order: LINES.map((_, i) => [60, 112 + i * 146, 930, 146, i / 8, (i + 1) / 8] as Reg) },
  names: { ink: (g) => { NAMES.forEach((s, i) => { const [x, y] = cell6(i); portrait(g, i, x, y, 312); txt(g, s, x, y + 214, i === 5 ? 96 : 88, { font: PEN, bold: true, c: INK, max: 380, rot: -0.03 }); }); const [x, y] = cell6(5); ln(g, [[x - 176, y + 268], [x, y + 258], [x + 184, y + 270]], 9, INK, true); }, order: NAMES.map((_, i) => { const [x, y] = cell6(i); return [x - 236, y - 180, 472, 452, i / 6, (i + 1) / 6, true] as Reg; }) },
  banks: { ink: (g) => { txt(g, "Le banche", 512, 124, 124, { font: PEN, bold: true, c: INK, max: 700 }); BANKS.forEach((s, i) => { const [x, y] = cell4(i); facade(g, i, x, y, 384, 400); txt(g, s, x + 192, y + 462, 78, { font: PEN, bold: true, c: INK, max: 390, rot: -0.02 }); }); }, order: [],
    red: (S) => BANKS.forEach((_, i) => { const [x, y] = cell4(i), t = (i + 0.12) / 4, d = 0.085; S([[x - 6, y + 4], [x + 190, y + 196], [x + 392, y + 408]], 32, t, t + d); S([[x + 392, y - 4], [x + 200, y + 200], [x - 12, y + 410]], 32, t + d, t + 2 * d); }) },
  money: { ink: (g) => { barrel(g, 480, 900, 3.05); txt(g, "la botte grande", 512, 136, 100, { font: PEN, bold: true, c: INK, max: 820, rot: -0.02 }); }, order: [[0, 60, 1024, 150, 0, 0.16], [0, 540, 1024, 894, 0.12, 0.6, true]],
    red: (S, T) => { S([[846, 330], [800, 440], [706, 560], [610, 690]], 28, 0.62, 0.74); S([[724, 658], [606, 696], [618, 566]], 28, 0.74, 0.8); T("$", 300, 390, 360, 0.8, 0.98); } },
  tony: { ink: (g) => {
    const W = 15, L = (p: Pt[], w = 7) => ln(g, p.map(([a, b]) => [PX(a), PZ(b)] as Pt), w, INK); g.fillStyle = "rgba(176,120,64,.26)"; g.fillRect(PX(-3.4), PZ(-4.4), PX(3.4) - PX(-3.4), PZ(-2.85) - PZ(-4.4)); L([[1.1, 3.2], [-3.4, 3.2], [-3.4, -4.4], [3.4, -4.4], [3.4, 3.2], [2.0, 3.2]], W); L([[-3.4, -2.85], [-2.3, -2.85]], 5); g.fillStyle = "#b98a58"; g.fillRect(PX(-2.3), PZ(-2.95), PX(1.6) - PX(-2.3), 34); L([[-2.3, -2.95], [1.6, -2.95], [1.6, -2.7], [-2.3, -2.7], [-2.3, -2.95]], 6);
    circ(g, PX(-0.9), PZ(-3.88), 62, 8, INK, 54); disc(g, PX(-0.9), PZ(-3.8), 24, 16, "#d9672c"); txt(g, "Cucina", PX(1.55), PZ(-3.62), 84, { font: PEN, bold: true, c: INK, max: 300 }); ln(g, [[PX(2.0), PZ(3.2)], [PX(2.42), PZ(4.02)]], 8, INK); arc(g, PX(2.0), PZ(3.2), 122, 122, 1.1, Math.PI, 4, INK); txt(g, "Porta", PX(0.35), PZ(3.68), 78, { font: PEN, bold: true, c: INK, max: 250 });
    const tab = (x: number, z: number, r = 62) => { disc(g, PX(x) + 4, PZ(z) + 4, r, r, "#e9cf9d"); circ(g, PX(x), PZ(z), r, 7, INK); for (const q of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(PX(x) - 26, PZ(z) + q * (r + 34) - 20, 52, 40); } }; tab(-0.5, 0.25, 74); tab(1.95, -0.6); tab(-2.45, -1.2); tab(-2.45, 1.75);
    disc(g, PX(2.65), PZ(-2.3), 52, 44, "#b98a58"); circ(g, PX(2.65), PZ(-2.3), 52, 6, INK, 44); L([[2.3, -2.4], [3.0, -2.4]], 4); L([[2.3, -2.2], [3.0, -2.2]], 4);
  }, order: [[0, 150, 1024, 1284, 0, 0.55, true]], red: (S, T) => { const x = PX(-0.5), y = PZ(0.25); S([[x - 66, y - 66], [x + 70, y + 70]], 34, 0.6, 0.7); S([[x + 68, y - 68], [x - 70, y + 68]], 34, 0.7, 0.8); T("Tony", x + 262, y + 132, 170, 0.82, 0.96, -0.05); S([[x + 86, y + 226], [x + 250, y + 210], [x + 430, y + 220]], 16, 0.95, 1); } },
};
const bw = BIGPAGE.w, bh = BIGPAGE.h, raw = (key: string, w: number, h: number, d: (g: G2) => void) => { const t = canvasTex(key, w, h, d, [1, 1], false); t.anisotropy = 16; return t; };
const sheet = (g: G2) => { paper(g, bw, bh, "#efdfba", 0.85, 31); for (let y = 238; y < bh - 60; y += 146) { g.fillStyle = "rgba(120,84,44,.13)"; g.fillRect(40, y, bw - 80, 3); } const k = g.createLinearGradient(0, 0, 90, 0); k.addColorStop(0, "rgba(70,40,14,.45)"); k.addColorStop(1, "rgba(70,40,14,0)"); g.fillStyle = k; g.fillRect(0, 0, 90, bh); };
export const bigPage = (t: PageTex): { paper: THREE.Texture; ink: THREE.Texture; order: THREE.Texture; red: THREE.Texture } => {
  const srgb = (k: string, d: (g: G2) => void) => { const q = canvasTex(k, bw, bh, d); q.anisotropy = 16; return q; };
  return {
    paper: srgb("w19bp:paper", sheet), ink: srgb(`w19bp:${t}`, (g) => { sheet(g); BIG[t].ink(g); }),
    order: raw(`w19bo:${t}`, 512, 717, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 512, 717); for (const [x, y, w, h, a, b, v] of BIG[t].order) { const k = v ? g.createLinearGradient(0, y / 2, 0, (y + h) / 2) : g.createLinearGradient(x / 2, 0, (x + w) / 2, 0), c = (u: number) => { const q = Math.round(Math.min(1, u) * 250); return `rgb(${q},${q},${q})`; }; k.addColorStop(0, c(a + 0.004)); k.addColorStop(1, c(b)); g.fillStyle = k; g.fillRect(x / 2, y / 2, w / 2, h / 2); } }),
    // red pencil: R = when (0..1), G = how much; the grain darkens both alike, so R / G stays the time
    red: raw(`w19br:${t}`, bw, bh, (g) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, bw, bh); const q = rng(77), col = (u: number) => `rgb(${Math.round(Math.min(1, u) * 250)},255,0)`;
      BIG[t].red?.((pts, w, a, b) => { const P: Pt[] = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 40; j++) { const u = j / 40; P.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]); } P.push(pts[pts.length - 1]); g.lineCap = "round"; for (let i = 0; i < P.length - 1; i++) { const u = i / (P.length - 1), n = Math.sin(i * 0.37) * 3; g.strokeStyle = col(a + (b - a) * u); g.lineWidth = w * (0.82 + 0.2 * Math.sin(i * 0.21 + a * 9)); g.beginPath(); g.moveTo(P[i][0] + n, P[i][1] - n); g.lineTo(P[i + 1][0] + n, P[i + 1][1] - n); g.stroke(); } },
        (s, x, y, size, a, b, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `bold ${size}px ${s === "$" ? PRINT : PEN}`; g.textAlign = "center"; g.textBaseline = "middle"; const m = g.measureText(s).width, k = g.createLinearGradient(-m / 2, 0, m / 2, 0); k.addColorStop(0, col(a)); k.addColorStop(1, col(b)); g.fillStyle = k; g.strokeStyle = k; g.lineJoin = "round"; g.lineWidth = size * (s === "$" ? 0.075 : 0.05); g.strokeText(s, 0, 0); g.fillText(s, 0, 0); g.restore(); });
      for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(0,0,0,${0.1 + 0.3 * q()})`; g.fillRect(q() * bw, q() * bh, 2 + q() * 5, 1.5 + q() * 2.5); }
    }),
  };
};
