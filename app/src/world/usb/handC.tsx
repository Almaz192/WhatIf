// READY
// What If 09 "Bitcoin USB" (agent C): <HandC>, a real cartoon hand: palm, thumb and four fingers with three bent segments each,
// tapering tips, nails. ONE continuous skin: the bones are a smooth-union distance field meshed every frame (surface nets), so there
// are no seams at the joints; a thin ink line is printed only where two fingers touch. Same print look as <You> (toon fill + plate + hull).
//
// HAND SPACE (metres, scale 1 = a 0.17 m hand): origin = the wrist, +x = toward the fingers, +y = out of the PALM, +z = the THUMB side
// (right hand; side = 1 mirrors z for a left hand). A pose is a list of joint angles (HandPose); get one from
//   handPose({ index: [mcp, pip], ... })   degrees, relaxed presets HAND.relaxed / HAND.open / HAND.fist
//   pinchPose({ tips })                    IK: puts the fingertip centres of thumb / index / middle on given hand-space points
//   mixPose(a, b, t)                       blends the angles
// gripStick(o): the pinch used in the hook: where a flat box (the USB stick) sits in the hand + the pose that really touches it.
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { StageCtx } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { printScreen } from "../../cast/You";
import { INK, makeHull, makeToon, mixHex, setHull, setToon, ToonMat } from "../../cast/toon";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the skeleton
type FingerDef = { base: V3; len: V3; r: [number, number, number, number]; dip: number };
/** index, middle, ring, little finger: the knuckle (MCP), segment lengths, radii at the 4 joints; dip = last joint / middle joint */
const FING: FingerDef[] = [
  { base: [0.079, 0.0, 0.0275], len: [0.034, 0.0235, 0.0195], r: [0.0108, 0.0098, 0.0088, 0.0074], dip: 0.6 },
  { base: [0.083, -0.0015, 0.0092], len: [0.037, 0.026, 0.0205], r: [0.011, 0.01, 0.009, 0.0075], dip: 0.6 },
  { base: [0.079, -0.001, -0.0092], len: [0.034, 0.0245, 0.0195], r: [0.0106, 0.0096, 0.0087, 0.0072], dip: 0.6 },
  { base: [0.07, 0.0015, -0.0262], len: [0.029, 0.02, 0.018], r: [0.0095, 0.0085, 0.0077, 0.0065], dip: 0.6 },
];
const THUMB: FingerDef = { base: [0.022, 0.009, 0.02], len: [0.047, 0.034, 0.027], r: [0.0155, 0.0122, 0.0108, 0.0085], dip: 0.7 };
export const TIP_R = { thumb: THUMB.r[3], index: FING[0].r[3], middle: FING[1].r[3] };
/** per finger: the plane of bending (unit e1 = straight, e2 = the way it curls) and the three angles in it */
type Chain = { e1: V3; e2: V3; a: [number, number, number] };
export type HandPose = { f: Chain[]; t: Chain };

const V = (a: V3) => new THREE.Vector3(...a);
const A3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
/** fingers: spread s (deg, + = toward the thumb), MCP and PIP flexion (deg, toward the palm) */
const fingerChain = (d: FingerDef, s: number, m: number, p: number): Chain => {
  const a = s * D2R; return { e1: [Math.cos(a), 0, Math.sin(a)], e2: [0, 1, 0], a: [m * D2R, (m + p) * D2R, (m + p + p * d.dip) * D2R] };
};
const reach = (d: FingerDef, q: number): [number, number] => {
  const b = q * (1 + d.dip);
  return [d.len[0] + d.len[1] * Math.cos(q) + d.len[2] * Math.cos(b), d.len[1] * Math.sin(q) + d.len[2] * Math.sin(b)];
};
/** the middle-joint angle whose base -> tip distance is D, and the angle of that chord */
const solveChain = (d: FingerDef, D: number): { q: number; off: number } => {
  let lo = 0.06, hi = 2.0;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2, [x, y] = reach(d, m); if (Math.hypot(x, y) > D) lo = m; else hi = m; }
  const [x, y] = reach(d, lo); return { q: lo, off: Math.atan2(y, x) };
};
const ikFinger = (d: FingerDef, T: V3): Chain => {
  const dx = T[0] - d.base[0], dy = T[1] - d.base[1], dz = T[2] - d.base[2], s = clamp(Math.atan2(dz, Math.max(dx, 0.01)), -0.6, 0.6);
  const x = dx * Math.cos(s) + dz * Math.sin(s), { q, off } = solveChain(d, Math.hypot(x, dy)), m = Math.atan2(dy, x) - off;
  return { e1: [Math.cos(s), 0, Math.sin(s)], e2: [0, 1, 0], a: [m, m + q, m + q + q * d.dip] };
};
/** the thumb bends in the plane of base, tip and pole; its knuckles bulge toward the pole */
const ikThumb = (T: V3, pole: V3): Chain => {
  const d = THUMB, c = V(T).sub(V(d.base)), D = c.length(), n = c.clone().normalize(), p = V(pole), up = p.sub(n.clone().multiplyScalar(p.dot(n))).normalize();
  const { q, off } = solveChain(d, D);
  // e2 = away from the pole: the chain starts toward the pole (angle -off) and curls back
  return { e1: A3(n), e2: A3(up.negate()), a: [-off, -off + q, -off + q + q * d.dip] };
};
const lerpV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mixChain = (a: Chain, b: Chain, t: number): Chain => ({ e1: norm(lerpV(a.e1, b.e1, t)), e2: norm(lerpV(a.e2, b.e2, t)), a: lerpV(a.a, b.a, t) });
export const mixPose = (a: HandPose, b: HandPose, t: number): HandPose => (t <= 0 ? a : t >= 1 ? b : { f: a.f.map((c, i) => mixChain(c, b.f[i], t)), t: mixChain(a.t, b.t, t) });

export type Flex = { index?: V3; middle?: V3; ring?: V3; pinky?: V3; thumb?: V3 };   // fingers: [spread, MCP, PIP] deg; thumb: its tip (hand space)
const POLE: V3 = [0.1, -0.35, 1];
export const handPose = (o: Flex): HandPose => {
  const F = [o.index ?? [4, 18, 26], o.middle ?? [1, 22, 30], o.ring ?? [-3, 27, 34], o.pinky ?? [-8, 30, 36]] as V3[];
  return { f: F.map((q, i) => fingerChain(FING[i], q[0], q[1], q[2])), t: ikThumb(o.thumb ?? [0.094, 0.034, 0.05], POLE) };
};
export const HAND = {
  relaxed: handPose({}),
  open: handPose({ index: [8, 12, 16], middle: [2, 14, 18], ring: [-4, 20, 24], pinky: [-11, 24, 28], thumb: [0.082, 0.045, 0.066] }),
  /** resting flat on a knee */
  rest: handPose({ index: [7, 8, 20], middle: [1, 8, 22], ring: [-5, 10, 24], pinky: [-12, 10, 26], thumb: [0.082, 0.018, 0.068] }),
};
/** thumb / index / middle tips on targets; ring and little finger curl loosely */
export const pinchPose = (o: { thumb: V3; index: V3; middle: V3; ring?: V3; pinky?: V3; pole?: V3 }): HandPose => ({
  f: [ikFinger(FING[0], o.index), ikFinger(FING[1], o.middle), fingerChain(FING[2], ...(o.ring ?? [-2, 42, 52] as V3)), fingerChain(FING[3], ...(o.pinky ?? [-7, 46, 56] as V3))],
  t: ikThumb(o.thumb, o.pole ?? POLE),
});

// ---------------------------------------------------------------- the pinch on a flat stick
/** `roll` 0 = held by its long edges (how you pick a flat thing off the ground), 1 = by its flat faces (the front toward the thumb);
 *  `lean` = angle (deg) of the stick's long axis: 90 = straight across the fingers, 0 = along them; `open` 0 = pinched .. 1 = fingers wide.
 *  size = [length, width, thickness] of the stick in HAND units; along = where along the stick it is held (stick x, hand units). */
/** the pinch point (hand space) and the tilt of the thumb -> finger axis, for roll 0 and roll 1 */
export const GRIP = { tau0: 45, tau1: 41, c0: [0.115, 0.0645, 0.016] as V3, c1: [0.1135, 0.062, 0.016] as V3 };
export type Grip = { roll: number; lean: number; open: number; size: V3; along?: number; ring?: V3; pinky?: V3 };
export const gripStick = (o: Grip): { stick: THREE.Matrix4; pose: HandPose } => {
  const phi = (o.roll * Math.PI) / 2, al = o.lean * D2R, tau = (GRIP.tau0 + (GRIP.tau1 - GRIP.tau0) * o.roll) * D2R;
  const g = new THREE.Vector3(-Math.sin(tau), Math.cos(tau), 0), e = new THREE.Vector3(Math.cos(tau), Math.sin(tau), 0), v = new THREE.Vector3(0, 0, 1);
  const P = v.clone().multiplyScalar(Math.sin(al)).addScaledVector(e, Math.cos(al)), n0 = e.clone().multiplyScalar(-Math.sin(al)).addScaledVector(v, Math.cos(al));
  const n = n0.clone().multiplyScalar(Math.cos(phi)).addScaledVector(g, Math.sin(phi));
  const zA = n.clone().negate(), yA = new THREE.Vector3().crossVectors(zA, P);
  const Gc = new THREE.Vector3(...lerpV(GRIP.c0, GRIP.c1, o.roll));
  const stick = new THREE.Matrix4().makeBasis(P, yA, zA).setPosition(Gc.clone().addScaledVector(P, -(o.along ?? 0)));
  const r = 0.0035, half = (o.size[1] / 2 - r) * Math.abs(Math.cos(phi)) + (o.size[2] / 2 - r) * Math.abs(Math.sin(phi)) + r;
  const lift = -0.003 * Math.cos(phi), op = o.open;                                    // on the ground the tips stay above the pavement
  const tip = (s: number, rad: number, dv: number) => Gc.clone().addScaledVector(g, s * (half + rad * 0.94)).addScaledVector(v, dv).addScaledVector(e, lift);
  const th = tip(1, TIP_R.thumb, 0.001).add(new THREE.Vector3(-0.012, 0.012, 0.014).multiplyScalar(op));
  const ix = tip(-1, TIP_R.index, 0.0092).add(new THREE.Vector3(0.012, -0.02, 0.006).multiplyScalar(op));
  const md = tip(-1, TIP_R.middle, -0.0088).add(new THREE.Vector3(0.012, -0.02, 0.0).multiplyScalar(op));
  return { stick, pose: pinchPose({ thumb: A3(th), index: A3(ix), middle: A3(md), ring: o.ring ?? [-2, 34 - 12 * op, 50 - 18 * op], pinky: o.pinky ?? [-7 - 4 * op, 38 - 12 * op, 54 - 18 * op] }) };
};

// ---------------------------------------------------------------- the distance field
type Cone = { ax: number; ay: number; az: number; bx: number; by: number; bz: number; l2: number; rr: number; a2: number; il2: number; r1: number; r2: number };
const cone = (a: V3, b: V3, r1: number, r2: number): Cone => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = Math.max(1e-9, bx * bx + by * by + bz * bz), rr = r1 - r2;
  return { ax: a[0], ay: a[1], az: a[2], bx, by, bz, l2, rr, a2: l2 - rr * rr, il2: 1 / l2, r1, r2 };
};
/** exact distance to a round cone (a capsule with two radii) */
const dCone = (c: Cone, x: number, y: number, z: number) => {
  const px = x - c.ax, py = y - c.ay, pz = z - c.az, Y = px * c.bx + py * c.by + pz * c.bz, Z = Y - c.l2;
  const qx = px * c.l2 - c.bx * Y, qy = py * c.l2 - c.by * Y, qz = pz * c.l2 - c.bz * Y, x2 = qx * qx + qy * qy + qz * qz;
  const y2 = Y * Y * c.l2, z2 = Z * Z * c.l2, k = Math.sign(c.rr) * c.rr * c.rr * x2;
  if (Math.sign(Z) * c.a2 * z2 > k) return Math.sqrt(x2 + z2) * c.il2 - c.r2;
  if (Math.sign(Y) * c.a2 * y2 < k) return Math.sqrt(x2 + y2) * c.il2 - c.r1;
  return (Math.sqrt(x2 * c.a2 * c.il2) + Y * c.rr) * c.il2 - c.r1;
};
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
type Nail = { c: V3; side: V3; dir: V3; up: V3; hw: number; hl: number };
type Field = { ball: [number, number, number, number][]; palm: Cone[]; prox: Cone[]; mid: Cone[]; dist: Cone[]; nail: Nail[] };
const chainPts = (d: FingerDef, c: Chain): V3[] => {
  const P: V3[] = [d.base];
  for (let i = 0; i < 3; i++) { const q = P[i], k = Math.cos(c.a[i]) * d.len[i], s = Math.sin(c.a[i]) * d.len[i]; P.push([q[0] + c.e1[0] * k + c.e2[0] * s, q[1] + c.e1[1] * k + c.e2[1] * s, q[2] + c.e1[2] * k + c.e2[2] * s]); }
  return P;
};
const buildField = (p: HandPose, fore: V3): Field => {
  const F: Field = { ball: [], palm: [], prox: [], mid: [], dist: [], nail: [] };
  // the palm: four metacarpals melted together, the wrist, the heel of the hand and the ball of the thumb
  FING.forEach((d, i) => F.palm.push(cone([0.012, 0, 0.011 - i * 0.0075], d.base, 0.0145, d.r[0] + 0.0022)));
  const w = norm(fore);
  F.palm.push(cone([0.012, 0.0005, 0.005], [w[0] * 0.075, w[1] * 0.075, w[2] * 0.075], 0.0185, 0.0265), cone([0.012, 0.0005, -0.007], [w[0] * 0.07, w[1] * 0.07, w[2] * 0.07 - 0.004], 0.0175, 0.024));
  F.palm.push(cone([0.02, 0.005, -0.016], [0.056, 0.005, -0.019], 0.0135, 0.012));
  [...FING, THUMB].forEach((d, i) => {
    const c = i < 4 ? p.f[i] : p.t, P = chainPts(d, c);
    F.prox.push(cone(P[0], P[1], d.r[0], d.r[1])); F.mid.push(cone(P[1], P[2], d.r[1], d.r[2])); F.dist.push(cone(P[2], P[3], d.r[2], d.r[3]));
    const bc: V3 = lerpV(P[0], P[3], 0.5); F.ball.push([...bc, Math.max(...P.map((q) => Math.hypot(q[0] - bc[0], q[1] - bc[1], q[2] - bc[2]))) + d.r[0]]);
    // the nail lies on the back of the last segment: for the fingers the back is -e2 turned by the angle, the same for the thumb
    const a = c.a[2], dir = norm([c.e1[0] * Math.cos(a) + c.e2[0] * Math.sin(a), c.e1[1] * Math.cos(a) + c.e2[1] * Math.sin(a), c.e1[2] * Math.cos(a) + c.e2[2] * Math.sin(a)]);
    const up = norm([c.e1[0] * Math.sin(a) - c.e2[0] * Math.cos(a), c.e1[1] * Math.sin(a) - c.e2[1] * Math.cos(a), c.e1[2] * Math.sin(a) - c.e2[2] * Math.cos(a)]);
    const side: V3 = [dir[1] * up[2] - dir[2] * up[1], dir[2] * up[0] - dir[0] * up[2], dir[0] * up[1] - dir[1] * up[0]], T = P[3], r = d.r[3];
    F.nail.push({ c: [T[0] - dir[0] * r * 0.15, T[1] - dir[1] * r * 0.15, T[2] - dir[2] * r * 0.15], side, dir, up, hw: r * 0.74, hl: r * 0.98 });
  });
  return F;
};
const PX = new Float64Array(5), HD = new Float64Array(5);
let PALM = 0;
const dist = (F: Field, x: number, y: number, z: number) => {
  let pl = dCone(F.palm[0], x, y, z);
  for (let i = 1; i < F.palm.length; i++) pl = smin(pl, dCone(F.palm[i], x, y, z), 0.011);
  PALM = pl;
  let best = pl;
  for (let i = 0; i < 5; i++) {
    const S = F.ball[i], far = Math.hypot(x - S[0], y - S[1], z - S[2]) - S[3];
    if (far > 0.02 && far > best) { PX[i] = far; HD[i] = far; continue; }
    const a = dCone(F.prox[i], x, y, z), b = smin(dCone(F.mid[i], x, y, z), dCone(F.dist[i], x, y, z), 0.0035);
    PX[i] = a; HD[i] = b;
    const q = Math.min(smin(pl, a, i === 4 ? 0.02 : 0.009), smin(a, b, 0.0035));
    if (q < best) best = q;
  }
  return best;
};
/** after dist(): how far the nearest surface that is NOT joined to this one is (0 = two fingers touch here), and the owner finger */
const crease = (): [number, number, number] => {
  let own = -1, m = PALM;                                       // -1 palm, 0-4 prox, 5-9 mid + dist
  for (let i = 0; i < 5; i++) { if (PX[i] < m) { m = PX[i]; own = i; } if (HD[i] < m) { m = HD[i]; own = i + 5; } }
  let c = 1; const web = (1 - ss(0.0015, 0.006, PALM - m)) * 0.02;
  for (let i = 0; i < 5; i++) {
    if (own === -1) { c = Math.min(c, HD[i] - m); continue; }
    const k = own % 5;
    if (i === k) { if (own >= 5) c = Math.min(c, PALM - m + (PX[i] - m < 0.002 ? 0.01 : 0)); continue; }
    c = Math.min(c, PX[i] - m + (own < 5 ? web : 0), HD[i] - m);
  }
  // signed by the parity of the finger: between two neighbours the value runs straight through 0, so the ink line is crisp
  return [Math.max(0, c), own === -1 ? -1 : own % 5, own === -1 || own % 5 === 4 || own % 2 === (own >= 5 ? 1 : 0) ? 1 : -1];
};

// ---------------------------------------------------------------- surface nets (only the blocks near the surface are evaluated)
const meshField = (F: Field, h: number, side: 1 | -1, out: THREE.BufferGeometry) => {
  const all = [...F.palm, ...F.prox, ...F.mid, ...F.dist], lo = [1, 1, 1], hi = [-1, -1, -1];
  for (const c of all) [[c.ax, c.ay, c.az, c.r1], [c.ax + c.bx, c.ay + c.by, c.az + c.bz, c.r2]].forEach(([x, y, z, r]) => [x, y, z].forEach((q, i) => { lo[i] = Math.min(lo[i], q - r); hi[i] = Math.max(hi[i], q + r); }));
  const B = 4, pad = 3 * h, nb = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i] + 2 * pad) / (h * B))), n = nb.map((q) => q * B + 1), o = lo.map((q) => q - pad);
  const N = n[0] * n[1] * n[2], val = new Float32Array(N).fill(NaN), vid = new Int32Array(N).fill(-1), sx = 1, sy = n[0], sz = n[0] * n[1];
  const pos: number[] = [], nor: number[] = [], cr: number[] = [], nl: number[] = [], idx: number[] = [], cells: number[] = [];
  const lim = Math.sqrt(3) * h * B * 0.5 + 0.0035;
  for (let bk = 0; bk < nb[2]; bk++) for (let bj = 0; bj < nb[1]; bj++) for (let bi = 0; bi < nb[0]; bi++) {
    if (Math.abs(dist(F, o[0] + (bi + 0.5) * B * h, o[1] + (bj + 0.5) * B * h, o[2] + (bk + 0.5) * B * h)) > lim) continue;
    for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) {
      const I = bi * B + i, J = bj * B + j, K = bk * B + k, q = I + J * sy + K * sz;
      if (val[q] !== val[q]) val[q] = dist(F, o[0] + I * h, o[1] + J * h, o[2] + K * h);
      if (i < B && j < B && k < B) cells.push(I, J, K);
    }
  }
  const CO = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = h * 0.4;
  for (let c = 0; c < cells.length; c += 3) {
    const I = cells[c], J = cells[c + 1], K = cells[c + 2], q = I + J * sy + K * sz;
    let m = 0; for (let b = 0; b < 8; b++) if (val[q + CO[b]] < 0) m |= 1 << b;
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, cnt = 0;
    for (const [a, b] of ED) {
      if (((m >> a) & 1) === ((m >> b) & 1)) continue;
      const va = val[q + CO[a]], vb = val[q + CO[b]], t = va / (va - vb);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; cnt++;
    }
    let px = o[0] + (I + x / cnt) * h, py = o[1] + (J + y / cnt) * h, pz = o[2] + (K + z / cnt) * h, gx = 0, gy = 1, gz = 0;
    // tetrahedral gradient: 4 samples give the normal and the distance for one step onto the surface
    const d1 = dist(F, px + e, py - e, pz - e), d2 = dist(F, px - e, py - e, pz + e), d3 = dist(F, px - e, py + e, pz - e), d4 = dist(F, px + e, py + e, pz + e);
    gx = d1 - d2 - d3 + d4; gy = -d1 - d2 + d3 + d4; gz = -d1 + d2 - d3 + d4;
    const l = Math.hypot(gx, gy, gz) || 1, d = clamp((d1 + d2 + d3 + d4) / 4, -h * 0.5, h * 0.5); gx /= l; gy /= l; gz /= l;
    px -= gx * d; py -= gy * d; pz -= gz * d;
    dist(F, px, py, pz);
    const [cv, own, sg] = crease(), nn = own >= 0 ? F.nail[own] : null;
    vid[q] = pos.length / 3; pos.push(px, py, pz * side); nor.push(gx, gy, gz * side); cr.push(cv, cv * sg);
    if (nn) { const ax = px - nn.c[0], ay = py - nn.c[1], az = pz - nn.c[2]; nl.push((ax * nn.side[0] + ay * nn.side[1] + az * nn.side[2]) / nn.hw, (ax * nn.dir[0] + ay * nn.dir[1] + az * nn.dir[2]) / nn.hl, (ax * nn.up[0] + ay * nn.up[1] + az * nn.up[2]) / nn.hw); } else nl.push(9, 9, -1);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip === side < 0) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let c = 0; c < cells.length; c += 3) {
    const I = cells[c], J = cells[c + 1], K = cells[c + 2], q = I + J * sy + K * sz, v0 = val[q] < 0;
    if (J > 0 && K > 0 && v0 !== val[q + sx] < 0) quad(vid[q], vid[q - sy], vid[q - sy - sz], vid[q - sz], v0);
    if (I > 0 && K > 0 && v0 !== val[q + sy] < 0) quad(vid[q], vid[q - sz], vid[q - sx - sz], vid[q - sx], v0);
    if (I > 0 && J > 0 && v0 !== val[q + sz] < 0) quad(vid[q], vid[q - sx], vid[q - sx - sy], vid[q - sy], v0);
  }
  const set = (k: string, a: number[], s: number) => out.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s));
  set("position", pos, 3); set("normal", nor, 3); set("hullN", nor, 3); set("aCr", cr, 2); set("aNl", nl, 3);
  out.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  out.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.06, 0, 0), 0.25);
  return out;
};

// ---------------------------------------------------------------- the skin: the toon print + the ink between touching fingers + the nails
const skinMat = (): ToonMat => {
  const m = makeToon();
  Object.assign(m.uniforms, { uNail: { value: new THREE.Color() }, uCrW: { value: 0.0011 }, uCrPx: { value: new THREE.Vector2(1.5, 5) } });
  m.vertexShader = m.vertexShader.replace("varying vec3 vObjN;", "varying vec3 vObjN;\nattribute vec2 aCr;\nattribute vec3 aNl;\nvarying vec2 vCr;\nvarying vec3 vNl;").replace("vObjN = normal;", "vObjN = normal;\n  vCr = aCr; vNl = aNl;");
  m.fragmentShader = m.fragmentShader.replace("varying vec3 vObjN;", "varying vec3 vObjN;\nvarying vec2 vCr;\nvarying vec3 vNl;\nuniform vec3 uNail;\nuniform float uCrW;\nuniform vec2 uCrPx;")
    .replace("float t0 = uT0, rMax = uRMax, inkness = 0.0;", `float t0 = uT0, rMax = uRMax, inkness = 0.0;
  {
    float mpp = max(length(fwidth(vObjP)) * 0.7071, 1e-7);
    float nq = pow(abs(vNl.x) + 1e-4, 2.5) + pow(abs(vNl.y) + 1e-4, 2.5), nw = max(fwidth(nq), 1e-4);
    float up = smoothstep(0.1, 0.3, vNl.z);
    float nailM = (1.0 - smoothstep(-nw, nw, nq - 1.0)) * up;
    base = mix(base, uNail, nailM);
    float npx = clamp(0.0006 / mpp, 1.0, 3.2);
    float nl = (1.0 - smoothstep(npx * 0.5 - 0.6, npx * 0.5 + 0.6, abs(nq - 1.0) / nw)) * up * 0.8;
    float cpx = clamp(uCrW / mpp, uCrPx.x, uCrPx.y);
    float cl = 1.0 - smoothstep(cpx * 0.5 - 0.6, cpx * 0.5 + 0.6, abs(vCr.y) / mpp);
    cl *= 1.0 - smoothstep(0.0022, 0.0034, vCr.x);
    float tw = max(0.0005, mpp);
    cl = max(cl, 1.0 - smoothstep(0.0011 - tw * 0.5, 0.0011 + tw * 0.5, vCr.x));   // a narrow gap between two fingers fills with ink
    inkness = max(nl, cl);
    base = mix(base, INK_LIN, inkness);
  }`);
  return m;
};

export type HandCProps = {
  matrix: THREE.Matrix4;       // hand space -> world (rotation, position, uniform scale)
  pose: HandPose; skin: string; side?: 1 | -1;   // -1 = his right hand (default), 1 = his left
  fore?: V3;                   // where the forearm goes from the wrist, hand space (default straight back): the wrist bends smoothly into the sleeve
  res?: number;                // mesh cell (m, hand units; default 0.0015)
  gain?: number; tint?: number; line?: number;
};
export const _mesh = (p: HandPose, fore: V3, h = 0.0015) => meshField(buildField(p, fore), h, 1, new THREE.BufferGeometry());
export const HandC: React.FC<HandCProps> = ({ matrix, pose, skin, side = -1, fore = [-1, 0, 0], res = 0.0015, gain = 1, tint = 0.4, line = 1 }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const m = useMemo(() => ({ skin: skinMat(), plate: makeToon({ plate: true }), hull: makeHull() }), []);
  const key = JSON.stringify([pose, fore, res, side], (_, x) => (typeof x === "number" ? Math.round(x * 400) / 400 : x));
  const geo = useMemo(() => meshField(buildField(pose, fore), res, side === 1 ? -1 : 1, new THREE.BufferGeometry()), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3().setFromMatrixPosition(matrix), 3.8);
  const off = { w: 0.003, min: 1.6, max: 7, push: 0.002 };
  for (const t of [m.skin, m.plate]) setToon(t, { color: skin, gain, tint, screen, off, seed: 2, wob: 0.03 });
  (m.skin.uniforms.uNail.value as THREE.Color).set(mixHex(skin, "#ffe9dc", 0.6));
  m.skin.uniforms.uCrW.value = 0.0034 * line; (m.skin.uniforms.uCrPx.value as THREE.Vector2).set(2.6 * pxScale, 10 * pxScale);
  setHull(m.hull, { res: [W, H], width: 0.0034 * line, pxMin: 2.6, pxMax: 9, pxScale, seed: 1.3, ink: untone(INK), wob: 0.2 });
  m.hull.uniforms.uWobF.value = 45;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={geo} material={m.skin} layers={NOINK} castShadow receiveShadow frustumCulled={false} />
      <mesh geometry={geo} material={m.plate} layers={NOINK} renderOrder={1} frustumCulled={false} />
      <mesh geometry={geo} material={m.hull} layers={NOINK} renderOrder={2} frustumCulled={false} />
    </group>
  );
};

/** hides <You>'s own blob hand(s) where a <HandC> takes over: wrap the person, give the world-free bone matrices' indexes.
 *  <You> draws its 16 bones in a fixed order: pelvis, spine, neck, head, shL, elL, haL, shR, elR, haR, legs. */
export const HideHands: React.FC<{ left?: boolean; right?: boolean; children: React.ReactNode }> = ({ left, right, children }) => (
  <group ref={(g: THREE.Group | null) => { const you = g?.children[0]; if (!you) return; if (you.children[6]) you.children[6].visible = !left; if (you.children[9]) you.children[9].visible = !right;
    // the bare forearm inside the long sleeve goes too (its round end would poke through the wrist)
    ([[5, left], [8, right]] as [number, boolean | undefined][]).forEach(([i, off]) => { const c = you.children[i]?.children; if (c?.length === 3) c[2].visible = !off; }); }}>{children}</group>
);
