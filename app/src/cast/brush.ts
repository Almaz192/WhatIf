// Brush kit for the 3D cast's painted parts (faces): a TypeScript port of the Generations "Ink & colour" brush
// (<ROOT>\Generations\characters\brush.js), so the 3D faces are drawn with the very same hand: lines swell and taper,
// closed shapes are one overshooting stroke, nothing is a perfect ellipse. Pure Canvas2D, deterministic (seeded).
export type Pt = [number, number];
export const TAU = Math.PI * 2;

/** seeded PRNG in [0,1) (mulberry32) */
export function rng(seed: number) {
  let a = (Math.floor(seed * 1000) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** smooth periodic noise f(t) in about [-1,1] over t in [0,1] */
export function noise1(seed: number, oct = [1, 2, 3, 5], amp = [1, 0.55, 0.35, 0.2]) {
  const r = rng(seed), ph = oct.map(() => r() * TAU), norm = amp.reduce((a, b) => a + b, 0);
  return (t: number) => oct.reduce((s, k, i) => s + amp[i] * Math.cos(TAU * k * t + ph[i]), 0) / norm;
}

const hx = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (a: number[]) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
/** sRGB mix of two hex colours (like the 2D style) */
export const mix = (a: string, b: string, t: number) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v * (1 - t) + B[i] * t)); };
export const rgba = (c: string, al: number) => { const [r, g, b] = hx(c); return `rgba(${r},${g},${b},${al})`; };

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpP = (p: Pt, q: Pt, t: number): Pt => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
export const centroid = (pts: Pt[]): Pt => { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1]; } return [x / pts.length, y / pts.length]; };

/** Catmull-Rom through the points, resampled about every `step` units */
export function smooth(pts: Pt[], closed = false, step = 1.5): Pt[] {
  const n = pts.length, out: Pt[] = [];
  if (n < 3) return resample(pts, closed, step);
  const P = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const m = Math.max(2, Math.ceil(dist(p1, p2) / step));
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
/** straight-segment resample about every `step` units */
export function resample(pts: Pt[], closed = false, step = 1.5): Pt[] {
  const out: Pt[] = [], n = pts.length, segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[(i + 1) % n], m = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let j = 0; j < m; j++) out.push(lerpP(a, b, j / m));
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function normals(P: Pt[], closed: boolean): Pt[] {
  const n = P.length;
  return P.map((_, i) => {
    const a = closed ? P[(i - 1 + n) % n] : P[Math.max(0, i - 1)], b = closed ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l] as Pt;
  });
}
/** displace points along their normal by amp * smooth noise */
export function wobble(pts: Pt[], amp: number, seed: number, closed = true, oct = [2, 3, 5, 7]): Pt[] {
  const nz = noise1(seed, oct), N = normals(pts, closed), n = pts.length;
  return pts.map((p, i) => { const d = amp * nz(i / n); return [p[0] + N[i][0] * d, p[1] + N[i][1] * d] as Pt; });
}
export type BlobOpt = { nTop?: number; nBot?: number; egg?: number; asym?: number; rot?: number; wob?: number; seed?: number; n?: number };
/** superellipse blob with separate crown / jaw exponents, egg taper, tilt and hand wobble */
export function blob(cx: number, cy: number, a: number, b: number, o: BlobOpt = {}): Pt[] {
  const { nTop = 2, nBot = 2, egg = 0, asym = 0, rot = 0, wob = 0.012, seed = 1, n = 140 } = o, pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? nTop : nBot);
    let X = Math.sign(c) * Math.abs(c) ** e; const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + egg * Y) * (1 + asym * Math.sign(X));
    const x = a * X, y = b * Y;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return wob ? wobble(pts, (wob * (a + b)) / 2, seed, true) : pts;
}
export const movePts = (pts: Pt[], dx: number, dy: number): Pt[] => pts.map(([x, y]) => [x + dx, y + dy]);

export function trace(g: CanvasRenderingContext2D, pts: Pt[], close = true) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
}
export function fill(g: CanvasRenderingContext2D, pts: Pt[], color: string) { trace(g, pts); g.fillStyle = color; g.fill(); }
export function clip(g: CanvasRenderingContext2D, pts: Pt[], fn: () => void) { g.save(); trace(g, pts); g.clip(); fn(); g.restore(); }

const ease = (x: number) => Math.sin((Math.PI / 2) * Math.max(0, Math.min(1, x)));
export type StrokeOpt = { w?: number; taper?: [number, number]; tip?: number; jit?: number; seed?: number; press?: ((s: number, p: Pt) => number) | null; color?: string; smooth?: boolean; wob?: number };
/** variable-width brush stroke along a polyline (see brush.js) */
export function stroke(g: CanvasRenderingContext2D, pts: Pt[], o: StrokeOpt = {}) {
  const { w = 4, taper = [0.15, 0.25], tip = 0.12, jit = 0.16, seed = 1, press = null, color = "#1b1a2e", smooth: sm = true, wob = 0 } = o;
  if (pts.length < 2) return;
  let P = sm ? smooth(pts, false, 1.2) : resample(pts, false, 1.2);
  if (wob) P = wobble(P, wob, seed + 0.5, false, [1, 2, 3]);
  const n = P.length, N = normals(P, false), nz = noise1(seed, [1, 2, 4, 7]);
  const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i]));
  const L = cum[n - 1] || 1;
  const W = P.map((p, i) => {
    const s = cum[i] / L;
    let k = 1;
    if (taper[0] > 0 && s < taper[0]) k = tip + (1 - tip) * ease(s / taper[0]);
    if (taper[1] > 0 && s > 1 - taper[1]) k = Math.min(k, tip + (1 - tip) * ease((1 - s) / taper[1]));
    return Math.max(0.2, w * k * (1 + jit * nz(s)) * (press ? press(s, p) : 1));
  });
  g.beginPath();
  for (let i = 0; i < n; i++) { const h = W[i] / 2, x = P[i][0] + N[i][0] * h, y = P[i][1] + N[i][1] * h; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  for (let i = n - 1; i >= 0; i--) { const h = W[i] / 2; g.lineTo(P[i][0] - N[i][0] * h, P[i][1] - N[i][1] * h); }
  g.closePath(); g.fillStyle = color; g.fill();
  for (const i of [0, n - 1]) { g.beginPath(); g.arc(P[i][0], P[i][1], W[i] / 2, 0, TAU); g.fill(); }
}
export type OutlineOpt = { w?: number; seed?: number; over?: number; heavy?: number; k?: number; start?: number | null; color?: string; jit?: number; drift?: number };
/** closed contour drawn as one hand stroke that overshoots its start and lifts off; heavier toward `heavy` */
export function outline(g: CanvasRenderingContext2D, pts: Pt[], o: OutlineOpt = {}) {
  const { w = 5, seed = 1, over = 0.06, heavy = 1.15, k = 0.55, start = null, color = "#1b1a2e", jit = 0.18, drift = 0.35 } = o;
  const P = resample(pts, true, 1.2), n = P.length, [cx, cy] = centroid(P), r = rng(seed);
  const pressFor = (_s: number, p: Pt) => 1 + k * Math.cos(Math.atan2(p[1] - cy, p[0] - cx) - heavy);
  const outward = (p: Pt, d: number): Pt => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + (dx / l) * d, p[1] + (dy / l) * d]; };
  const s0 = Math.floor((start ?? r()) * n), ov = Math.max(2, Math.floor(over * n)), Q: Pt[] = [];
  for (let i = 0; i <= n + ov; i++) Q.push(P[(s0 + i) % n]);
  const m = Q.length;
  const Qd = Q.map((p, i) => (i > m - 1 - ov ? outward(p, drift * w * ((i - (m - 1 - ov)) / ov)) : p));
  stroke(g, Qd, { w, taper: [0.06, 0.1], tip: 0.1, jit, seed, press: pressFor, color, smooth: false });
}
/** small filled hand-made blob (eyes, pupils, nostrils): never a perfect ellipse */
export function dab(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, seed = 1, rot = 0, wob = 0.08) {
  fill(g, blob(x, y, rx, ry, { wob, seed, rot, nTop: 2.1, nBot: 1.9, n: 48 }), color);
}

// ---------------- retro-modern additions (same maths as the frozen <ROOT>\Generations\saved\retro-modern\brush.js) --------
/** polygon with rounded corners, returned as points (corner radius r, or per-corner array) */
export function roundPoly(pts: Pt[], r: number | number[], step = 1.5): Pt[] {
  const n = pts.length, out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p = pts[i], p1 = pts[(i + 1) % n], R = Array.isArray(r) ? r[i] : r;
    const d0 = dist(p, p0), d1 = dist(p, p1), rr = Math.min(R, d0 / 2, d1 / 2);
    const a = lerpP(p, p0, rr / d0), b = lerpP(p, p1, rr / d1), m = Math.max(3, Math.ceil(rr / step));
    for (let j = 0; j <= m; j++) { const t = j / m, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]); }
  }
  return resample(out, true, step);
}
/** points on an elliptical arc (canvas angles: 0 = right, +PI/2 = down) */
export function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 40, rot = 0): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + (a1 - a0) * (i / n), x = rx * Math.cos(t), y = ry * Math.sin(t);
    out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return out;
}
/** halftone dots inside pts; dot radius grows along `ang` from 0 at t0 to rMax at t1 (t over the shape's extent) */
export function halftone(g: CanvasRenderingContext2D, pts: Pt[], o: { ang?: number; step?: number; rMax?: number; t0?: number; t1?: number; color?: string; grid?: number } = {}) {
  const { ang = 0, step = 6, rMax = 2.4, t0 = 0.35, t1 = 1, color = "#00000055", grid = Math.PI / 4 } = o;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const ux = Math.cos(ang), uy = Math.sin(ang), proj = pts.map((p) => p[0] * ux + p[1] * uy);
  const pmin = Math.min(...proj), pmax = Math.max(...proj);
  clip(g, pts, () => {
    g.fillStyle = color;
    const cg = Math.cos(grid), sg = Math.sin(grid), R = Math.hypot(x1 - x0, y1 - y0);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (let u = -R; u <= R; u += step) for (let v = -R; v <= R; v += step) {
      const x = mx + u * cg - v * sg, y = my + u * sg + v * cg;
      if (x < x0 - step || x > x1 + step || y < y0 - step || y > y1 + step) continue;
      const t = ((x * ux + y * uy) - pmin) / (pmax - pmin || 1), k = (t - t0) / (t1 - t0);
      if (k <= 0) continue;
      const rr = rMax * Math.min(1, k);
      if (rr > 0.25) { g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
    }
  });
}
