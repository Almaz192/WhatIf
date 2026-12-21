// What If 12 "Million by Midnight": the ride row of the all-night hall (every slot a different ride) and the fun extras of the hall
// (a giant teddy, a jukebox, an arcade cabinet, a toy rocket ride). Slot 4 stays the plain city bike of places.tsx (the hero rides it).
// Ride space = bike space: origin on the stage under the ride, +y up, +z forward. Pure functions of the frame.
import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { usePBR } from "../../engine/assets";
import { canvasTex, std } from "../ten/motelKit";
import { FUN, SANS, useTownFonts } from "../ten/townKit";
import { V3, rng } from "../usb/kitB";
import { G1, M1 } from "./kit";
const TAU = Math.PI * 2;

// ================================================================ the row
export const RIDE_X = (i: number) => -4.4 + i * 1.1;
export const RIDE_Y = 0.16, RIDE_Z = -2.5, RIDE_YAW = 0.5;
export type RideKind = "scooter" | "chopper" | "cargo" | "penny" | "bike" | "tandem" | "bmx" | "kid" | "flower";
/** what stands in each slot; slot 4 = the hero's city bike (drawn by places.tsx) */
export const RIDES: RideKind[] = ["scooter", "chopper", "cargo", "penny", "bike", "tandem", "bmx", "kid", "flower"];

// ---------------------------------------------------------------- geometry helpers (bike space, merged per material key)
type GB = Record<string, THREE.BufferGeometry[]>;
const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
const put = (P: GB, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(g); };
const strip = (g: THREE.BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "normal") o.deleteAttribute(k); return o; };
const rod = (P: GB, k: string, a: V3, b: V3, r: number, seg = 10, r2 = r) => {
  const A = v(a), d = v(b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r2, r, L, seg, 1, false);
  g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); put(P, k, g);
};
const tube = (P: GB, k: string, pts: V3[], r: number, seg = 24, rs = 8) => put(P, k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v)), seg, r, rs, false));
const ball = (P: GB, k: string, c: V3, s: V3, seg = 16) => { const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))); g.scale(s[0], s[1], s[2]); g.translate(c[0], c[1], c[2]); put(P, k, g); };
const rb = (P: GB, k: string, c: V3, s: V3, r: number, rot: V3 = [0, 0, 0]) => { const g = new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(r, Math.min(...s) / 2 - 1e-4)); g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); g.translate(c[0], c[1], c[2]); put(P, k, g); };
/** a disc / drum along x */
const drum = (P: GB, k: string, c: V3, r: number, w: number, seg = 20) => { const g = new THREE.CylinderGeometry(r, r, w, seg); g.rotateZ(Math.PI / 2); g.translate(c[0], c[1], c[2]); put(P, k, g); };
/** a ring in the wheel plane (yz) at x = c.x */
const ring = (P: GB, k: string, c: V3, R: number, t: number, sx = 1, seg = 48, a0 = 0, arc = TAU) => { const g = new THREE.TorusGeometry(R, t, 8, seg, arc); g.rotateZ(a0); g.rotateY(Math.PI / 2); g.scale(sx, 1, 1); g.translate(c[0], c[1], c[2]); put(P, k, g); };
/** a fender over a wheel: angle 0 = behind, PI/2 = on top, PI = in front */
const fender = (P: GB, k: string, c: V3, R: number, a0: number, a1: number, t = 0.026, sx = 0.75) => ring(P, k, c, R, t, sx, 28, a0, a1 - a0);
type WheelO = { t?: number; n?: number; mag?: number; disc?: boolean; tyre?: string; rim?: string; spoke?: string; hub?: number; white?: boolean };
/** a wheel at c (axle along x), touching y = c.y - R */
const wheel = (P: GB, c: V3, R: number, o: WheelO = {}) => {
  const t = o.t ?? 0.02, tyre = o.tyre ?? "tyre", rim = o.rim ?? "chrome", spoke = o.spoke ?? rim, hub = o.hub ?? 0.045, [x, y, z] = c;
  ring(P, tyre, c, R - t, t, 1, 56);
  if (o.white) for (const s of [-1, 1]) ring(P, "cream", [x + s * t * 0.55, y, z], R - t * 1.25, t * 0.42, 1, 48);
  if (o.disc) { drum(P, rim, c, R - t * 1.6, t * 1.7, 28); drum(P, "chrome", c, (R - t) * 0.45, t * 2.4, 18); return; }
  ring(P, rim, c, R - 2 * t - 0.004, 0.008, 1.6, 48);
  drum(P, "chrome", c, 0.02, hub * 2, 12);
  if (o.mag) { for (let i = 0; i < o.mag; i++) { const a = (i / o.mag) * TAU, g = new THREE.BoxGeometry(0.02, R - 2 * t - 0.01, 0.05); g.translate(0, (R - 2 * t) / 2 + 0.005, 0); g.rotateX(a); g.translate(x, y, z); put(P, spoke, g); } drum(P, spoke, c, 0.05, 0.04, 16); return; }
  const N = o.n ?? 28;
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU, s = i % 2 ? 1 : -1, a0 = a + s * 0.3; rod(P, spoke, [x + s * hub * 0.7, y + 0.02 * Math.cos(a0), z + 0.02 * Math.sin(a0)], [x + s * 0.004, y + (R - 2 * t - 0.006) * Math.cos(a), z + (R - 2 * t - 0.006) * Math.sin(a)], 0.0014, 3); }
};
/** cranks + chainring at the bottom bracket bb; the drive side is -x */
const cranks = (P: GB, bb: V3, crank = 0.16, ring0 = 0.095, pedals = true, k = "chrome") => {
  const [x, y, z] = bb;
  ring(P, k, [x - 0.055, y, z], ring0, 0.006, 1, 40); drum(P, k, [x - 0.055, y, z], ring0 - 0.008, 0.004, 32); drum(P, k, bb, 0.012, 0.16, 8);
  const a = 1.2; const dy = Math.cos(a) * crank, dz = Math.sin(a) * crank;
  rod(P, k, [x - 0.075, y, z], [x - 0.075, y - dy, z - dz], 0.011, 8); rod(P, k, [x + 0.075, y, z], [x + 0.075, y + dy, z + dz], 0.011, 8);
  if (pedals) { rb(P, "black", [x - 0.125, y - dy, z - dz], [0.09, 0.022, 0.065], 0.006); rb(P, "black", [x + 0.125, y + dy, z + dz], [0.09, 0.022, 0.065], 0.006); }
};
const chain = (P: GB, bb: V3, axle: V3, r0 = 0.1, r1 = 0.04) => { for (const s of [1, -1]) rod(P, "black", [bb[0] - 0.055, bb[1] + s * r0, bb[2]], [axle[0] - 0.055, axle[1] + s * r1, axle[2]], 0.005, 5); };
const grips = (P: GB, a: V3, b: V3, k = "black", r = 0.018) => rod(P, k, a, b, r, 10);
const saddle = (P: GB, c: V3, k = "leather", s = 1) => { ball(P, k, [c[0], c[1] - 0.025 * s, c[2] - 0.01 * s], [0.085 * s, 0.035 * s, 0.15 * s]); ball(P, k, [c[0], c[1] - 0.03 * s, c[2] + 0.1 * s], [0.04 * s, 0.028 * s, 0.1 * s]); };

// ---------------------------------------------------------------- the rides (each: parts + its own colours)
type Ride = { parts: GB; paint: string; paint2: string; tag: [number, number] };     // tag: [dx along x, height] of its SOLD badge
const scooter = (): Ride => { const P: GB = {};
  rb(P, "paint", [0, 0.085, -0.02], [0.13, 0.035, 0.56], 0.012); rb(P, "black", [0, 0.1035, -0.02], [0.112, 0.006, 0.46], 0.002);
  wheel(P, [0, 0.09, -0.36], 0.09, { t: 0.022, disc: true, rim: "paint2" }); wheel(P, [0, 0.09, 0.4], 0.09, { t: 0.022, disc: true, rim: "paint2" });
  for (const s of [-1, 1]) { rb(P, "chrome", [s * 0.036, 0.09, -0.3], [0.008, 0.05, 0.16], 0.003); rb(P, "chrome", [s * 0.036, 0.15, 0.37], [0.008, 0.16, 0.05], 0.003, [-0.25, 0, 0]); }
  fender(P, "paint", [0, 0.09, -0.36], 0.11, 0.45, 2.2, 0.018, 1.6);
  rod(P, "paint", [0, 0.09, 0.22], [0, 0.2, 0.33], 0.024);                                       // the neck
  drum(P, "chrome", [0, 0.09, 0.4], 0.012, 0.1, 8);
  rod(P, "chrome", [0, 0.17, 0.35], [0, 0.9, 0.26], 0.017); rod(P, "paint", [0, 0.5, 0.305], [0, 0.56, 0.297], 0.023);   // column, clamp
  rod(P, "chrome", [-0.26, 0.9, 0.26], [0.26, 0.9, 0.26], 0.013); grips(P, [-0.27, 0.9, 0.26], [-0.15, 0.9, 0.26], "paint2", 0.021); grips(P, [0.15, 0.9, 0.26], [0.27, 0.9, 0.26], "paint2", 0.021);
  rod(P, "chrome", [0.06, 0.07, -0.1], [0.13, 0.004, -0.16], 0.007, 6);                         // kickstand
  return { parts: P, paint: "#ff4f3a", paint2: "#ffd23a", tag: [0.2, 0.46] }; };
const chopper = (): Ride => { const P: GB = {}, R = [0, 0.33, -0.8] as V3, F = [0, 0.3, 1.02] as V3, bb = [0, 0.27, -0.08] as V3, S = [0, 0.72, -0.3] as V3, C = [0, 0.67, 0.5] as V3, H = [0, 0.83, 0.3] as V3;
  wheel(P, R, 0.33, { t: 0.04, n: 36, white: true }); wheel(P, F, 0.3, { t: 0.026, n: 36, white: true });
  rod(P, "paint", C, H, 0.026);                                                                      // head tube
  tube(P, "paint", [[0, 0.79, 0.36], [0, 0.72, 0.1], [0, 0.7, -0.15], S], 0.02, 20);              // top tube
  tube(P, "paint", [[0, 0.68, 0.47], [0, 0.42, 0.22], [0, 0.29, 0.02], bb], 0.024, 20);           // down tube
  tube(P, "paint", [[0, 0.75, 0.4], [0, 0.6, 0.18], [0, 0.56, -0.2], [0, 0.42, -0.6], R], 0.016, 24);   // the cantilever swoop
  rod(P, "paint", bb, S, 0.02); drum(P, "paint", bb, 0.026, 0.08, 12);
  for (const s of [1, -1]) { rod(P, "paint", [s * 0.025, bb[1], bb[2] - 0.02], [s * 0.075, R[1], R[2]], 0.011); rod(P, "paint", [s * 0.02, S[1] - 0.02, S[2]], [s * 0.075, R[1] + 0.01, R[2] + 0.01], 0.01); }
  for (const s of [1, -1]) { rod(P, "chrome", [s * 0.045, C[1] + 0.01, C[2] + 0.01], [s * 0.06, F[1], F[2]], 0.014); rod(P, "chrome", [s * 0.065, C[1] + 0.04, C[2] + 0.06], [s * 0.065, F[1] + 0.09, F[2] - 0.02], 0.008); }   // springer fork
  rb(P, "chrome", [0, C[1], C[2] + 0.01], [0.14, 0.035, 0.07], 0.01);
  rod(P, "chrome", H, [0, 0.9, 0.27], 0.016);
  for (const s of [1, -1]) { tube(P, "chrome", [[0, 0.9, 0.27], [s * 0.1, 0.92, 0.27], [s * 0.17, 1.05, 0.25], [s * 0.2, 1.24, 0.2], [s * 0.26, 1.28, 0.12], [s * 0.3, 1.27, 0.06]], 0.012, 24, 6); grips(P, [s * 0.27, 1.275, 0.09], [s * 0.37, 1.265, 0.0], "cream", 0.02); }
  rb(P, "seat", [0, 0.83, -0.46], [0.17, 0.075, 0.56], 0.035, [0.08, 0, 0]); rod(P, "chrome", S, [0, 0.8, -0.32], 0.014);
  tube(P, "chrome", [[-0.065, 0.82, -0.66], [-0.075, 1.08, -0.75], [-0.04, 1.3, -0.8], [0, 1.33, -0.81], [0.04, 1.3, -0.8], [0.075, 1.08, -0.75], [0.065, 0.82, -0.66]], 0.012, 30, 6);   // sissy bar
  for (const s of [1, -1]) rod(P, "chrome", [s * 0.065, 0.83, -0.66], [s * 0.08, R[1], R[2]], 0.008);
  fender(P, "chrome", R, 0.38, 0.05, 1.9, 0.03, 1.5); fender(P, "chrome", F, 0.34, 1.2, 2.6, 0.022, 1.4);
  cranks(P, bb, 0.15, 0.1); chain(P, bb, R);
  return { parts: P, paint: "#14a3c9", paint2: "#ffffff", tag: [0.38, 0.62] }; };
const cargo = (): Ride => { const P: GB = {}, R = [0, 0.3, -0.72] as V3, bb = [0, 0.27, -0.12] as V3, S = [0, 0.72, -0.3] as V3;
  for (const s of [1, -1]) { wheel(P, [s * 0.37, 0.24, 0.58], 0.24, { t: 0.022, n: 20 }); rod(P, "chrome", [s * 0.3, 0.24, 0.58], [s * 0.4, 0.24, 0.58], 0.012); fender(P, "paint", [s * 0.37, 0.24, 0.58], 0.275, 0.25, 2.9, 0.02, 1.4); rod(P, "paint", [s * 0.37, 0.53, 0.58], [s * 0.29, 0.5, 0.58], 0.01); }
  wheel(P, R, 0.3, { t: 0.022, n: 28 });
  rod(P, "paint", [0, 0.31, 0.32], [0, 0.31, 0.88], 0.026); rod(P, "paint", [-0.3, 0.31, 0.58], [0.3, 0.31, 0.58], 0.022);         // the box carrier
  tube(P, "paint", [[0, 0.33, 0.35], [0, 0.3, 0.12], bb], 0.026, 12); rod(P, "paint", [0, 0.5, 0.29], bb, 0.02);
  rod(P, "paint", bb, S, 0.02); drum(P, "paint", bb, 0.026, 0.08, 12);
  for (const s of [1, -1]) { rod(P, "paint", [s * 0.025, bb[1], bb[2] - 0.02], [s * 0.066, R[1], R[2]], 0.01); rod(P, "paint", [s * 0.02, S[1] - 0.02, S[2]], [s * 0.066, R[1] + 0.01, R[2] + 0.01], 0.009); }
  rod(P, "chrome", S, [0, 0.8, -0.33], 0.0135); saddle(P, [0, 0.83, -0.34], "leather", 1.15);
  rod(P, "chrome", [0, 0.55, 0.285], [0, 0.98, 0.16], 0.016);                                       // the bar on the back of the box
  for (const s of [1, -1]) { tube(P, "chrome", [[0, 0.98, 0.16], [s * 0.12, 0.99, 0.16], [s * 0.22, 1.0, 0.07], [s * 0.26, 1.0, 0.0]], 0.012, 14, 6); grips(P, [s * 0.255, 1.0, 0.03], [s * 0.27, 1.0, -0.09]); }
  fender(P, "paint", R, 0.33, 0.1, 2.1, 0.024, 1.3); cranks(P, bb); chain(P, bb, R);
  ball(P, "ballA", [-0.12, 0.47, 0.5], [0.13, 0.13, 0.13], 20); ball(P, "ballB", [0.12, 0.45, 0.68], [0.11, 0.11, 0.11], 20); ball(P, "ballC", [0.1, 0.44, 0.44], [0.1, 0.1, 0.1], 20);
  return { parts: P, paint: "#f2b81e", paint2: "#2f6fd0", tag: [0.42, 0.62] }; };
const CARGO_BOX = { c: [0, 0.33, 0.58] as V3, w: 0.58, d: 0.58, h: 0.38, t: 0.025 };
const penny = (): Ride => { const P: GB = {}, A = [0, 0.72, 0.38] as V3, R = [0, 0.2, -0.86] as V3, H = [0, 1.5, 0.3] as V3;
  wheel(P, A, 0.72, { t: 0.024, n: 44, rim: "paint", spoke: "chrome", hub: 0.08 }); wheel(P, R, 0.2, { t: 0.02, n: 18, rim: "paint", hub: 0.04 });
  drum(P, "gold", A, 0.05, 0.13, 20); drum(P, "gold", R, 0.03, 0.07, 14);
  for (const s of [1, -1]) rod(P, "paint", [s * 0.065, A[1], A[2]], [s * 0.05, H[1] - 0.02, H[2] - 0.02], 0.017);
  rb(P, "paint", [0, H[1], H[2] - 0.02], [0.14, 0.05, 0.06], 0.015);
  tube(P, "paint", [[0, 1.51, 0.26], [0, 1.47, 0.05], [0, 1.26, -0.4], [0, 0.86, -0.72], [0, 0.56, -0.82], [0, 0.47, -0.835]], 0.024, 30, 10);   // the backbone, ends above the little wheel
  rb(P, "paint", [0, 0.465, -0.835], [0.12, 0.035, 0.05], 0.012); for (const s of [1, -1]) rod(P, "paint", [s * 0.045, 0.47, -0.835], [s * 0.045, R[1], R[2]], 0.011);
  drum(P, "chrome", A, 0.015, 0.2, 10);
  rod(P, "paint", H, [0, 1.58, 0.29], 0.016);
  tube(P, "chrome", [[-0.33, 1.5, 0.3], [-0.17, 1.57, 0.29], [0, 1.585, 0.29], [0.17, 1.57, 0.29], [0.33, 1.5, 0.3]], 0.012, 24, 6);
  for (const s of [1, -1]) ball(P, "wood", [s * 0.37, 1.48, 0.3], [0.05, 0.03, 0.03]);
  rb(P, "chrome", [0, 1.48, 0.02], [0.05, 0.04, 0.08], 0.01); saddle(P, [0, 1.555, 0.02], "leather", 1);
  for (const s of [1, -1]) { rod(P, "chrome", [s * 0.09, A[1], A[2]], [s * 0.1, A[1] - 0.12, A[2] + 0.06], 0.012, 8); rb(P, "black", [s * 0.145, A[1] - 0.12, A[2] + 0.06], [0.08, 0.022, 0.06], 0.006); }
  rod(P, "chrome", [0, 0.55, -0.8], [0.09, 0.55, -0.82], 0.01, 8); rb(P, "black", [0.11, 0.55, -0.82], [0.04, 0.02, 0.05], 0.005);   // the mounting step
  for (const s of [1, -1]) { rb(P, "stand", [s * 0.085, 0.013, A[2]], [0.03, 0.022, 0.62], 0.006); for (const dz of [-0.17, 0.17]) rod(P, "stand", [s * 0.08, 0.02, A[2] + dz * 1.15], [s * 0.042, 0.13, A[2] + dz * 0.93], 0.009, 8); }
  rod(P, "stand", [-0.085, 0.013, A[2] - 0.29], [0.085, 0.013, A[2] - 0.29], 0.01, 8); rod(P, "stand", [-0.085, 0.013, A[2] + 0.29], [0.085, 0.013, A[2] + 0.29], 0.01, 8);
  return { parts: P, paint: "#d42f2a", paint2: "#ffffff", tag: [0.45, 0.7] }; };
const tandem = (): Ride => { const P: GB = {}, R = [0, 0.3, -0.9] as V3, F = [0, 0.3, 0.88] as V3, b1 = [0, 0.265, 0.18] as V3, b2 = [0, 0.265, -0.52] as V3, S1 = [0, 0.72, 0.05] as V3, S2 = [0, 0.72, -0.66] as V3, Hb = [0, 0.62, 0.6] as V3, Ht = [0, 0.75, 0.56] as V3;
  wheel(P, R, 0.3, { t: 0.02, n: 36 }); wheel(P, F, 0.3, { t: 0.02, n: 36 });
  rod(P, "paint", Hb, Ht, 0.022); rod(P, "paint", Ht, S1, 0.017); rod(P, "paint", S1, S2, 0.017); rod(P, "paint", Hb, b1, 0.021); rod(P, "paint", b1, b2, 0.021); rod(P, "paint", Hb, b2, 0.016);
  rod(P, "paint", b1, S1, 0.018); rod(P, "paint", b2, S2, 0.018); drum(P, "paint", b1, 0.025, 0.08, 12); drum(P, "paint", b2, 0.025, 0.08, 12);
  for (const s of [1, -1]) { rod(P, "paint", [s * 0.025, b2[1], b2[2] - 0.02], [s * 0.066, R[1], R[2]], 0.01); rod(P, "paint", [s * 0.02, S2[1] - 0.02, S2[2]], [s * 0.066, R[1] + 0.01, R[2] + 0.01], 0.009); }
  for (const s of [1, -1]) tube(P, "paint", [[s * 0.03, Hb[1] - 0.03, Hb[2] + 0.01], [s * 0.05, 0.5, 0.66], [s * 0.052, 0.36, 0.86], [s * 0.052, F[1], F[2]]], 0.011, 12, 6);
  rod(P, "chrome", Ht, [0, 0.86, 0.53], 0.013); rod(P, "chrome", [0, 0.86, 0.53], [0, 0.87, 0.6], 0.012);
  for (const s of [1, -1]) { tube(P, "chrome", [[0, 0.87, 0.6], [s * 0.1, 0.88, 0.6], [s * 0.2, 0.89, 0.55], [s * 0.25, 0.89, 0.49]], 0.011, 14, 6); grips(P, [s * 0.245, 0.89, 0.52], [s * 0.26, 0.89, 0.4]); }
  rod(P, "chrome", S1, [0, 0.8, 0.02], 0.0135); rod(P, "chrome", S2, [0, 0.8, -0.69], 0.0135); saddle(P, [0, 0.83, 0.01], "leather"); saddle(P, [0, 0.83, -0.7], "leather2");
  rod(P, "chrome", [0, 0.79, 0.015], [0, 0.82, -0.13], 0.011); for (const s of [1, -1]) { tube(P, "chrome", [[0, 0.82, -0.13], [s * 0.1, 0.83, -0.13], [s * 0.18, 0.84, -0.2]], 0.01, 10, 6); grips(P, [s * 0.17, 0.84, -0.18], [s * 0.2, 0.84, -0.29]); }   // the stoker's bar
  fender(P, "cream", R, 0.33, 0.1, 2.0); fender(P, "cream", F, 0.33, 1.3, 2.9);
  cranks(P, b1, 0.16, 0.09); cranks(P, b2, 0.16, 0.1); chain(P, b2, R);
  for (const s of [1, -1]) rod(P, "black", [0.055, b1[1] + s * 0.09, b1[2]], [0.055, b2[1] + s * 0.09, b2[2]], 0.005, 5);
  ring(P, "chrome", [0.055, b1[1], b1[2]], 0.09, 0.006, 1, 36); ring(P, "chrome", [0.055, b2[1], b2[2]], 0.09, 0.006, 1, 36);
  return { parts: P, paint: "#23ad5e", paint2: "#ffffff", tag: [0.5, 0.62] }; };
const bmx = (): Ride => { const P: GB = {}, R = [0, 0.255, -0.4] as V3, F = [0, 0.255, 0.53] as V3, bb = [0, 0.29, -0.02] as V3, S = [0, 0.6, -0.2] as V3, Hb = [0, 0.56, 0.41] as V3, Ht = [0, 0.7, 0.37] as V3;
  wheel(P, R, 0.255, { t: 0.034, mag: 5, spoke: "paint2" }); wheel(P, F, 0.255, { t: 0.034, mag: 5, spoke: "paint2" });
  for (const c of [R, F]) for (const s of [1, -1]) { const N = 22; for (let i = 0; i < N; i++) { const a = (i / N) * TAU; rb(P, "tyre", [c[0] + s * 0.02, c[1] + 0.243 * Math.cos(a), c[2] + 0.243 * Math.sin(a)], [0.018, 0.022, 0.026], 0.005, [a, 0, 0]); } }   // knobs
  rod(P, "paint", Hb, Ht, 0.025); rod(P, "paint", [0, 0.69, 0.37], S, 0.022); rod(P, "paint", Hb, bb, 0.026); rod(P, "paint", bb, [0, 0.64, -0.21], 0.022); drum(P, "paint", bb, 0.028, 0.08, 12);
  rb(P, "paint", [0, 0.66, 0.31], [0.03, 0.1, 0.07], 0.01, [0.6, 0, 0]);
  for (const s of [1, -1]) { rod(P, "paint", [s * 0.025, bb[1], bb[2] - 0.02], [s * 0.07, R[1], R[2]], 0.012); rod(P, "paint", [s * 0.02, S[1] - 0.01, S[2]], [s * 0.07, R[1] + 0.01, R[2] + 0.01], 0.011); rod(P, "chrome", [s * 0.03, Hb[1] - 0.02, Hb[2]], [s * 0.055, F[1], F[2]], 0.014); }
  rod(P, "chrome", S, [0, 0.69, -0.23], 0.0135); rb(P, "black", [0, 0.72, -0.25], [0.1, 0.045, 0.24], 0.02, [-0.12, 0, 0]);
  rb(P, "chrome", [0, 0.79, 0.36], [0.07, 0.05, 0.08], 0.012); rod(P, "chrome", Ht, [0, 0.79, 0.36], 0.018);
  for (const s of [1, -1]) { tube(P, "chrome", [[s * 0.03, 0.79, 0.36], [s * 0.13, 0.8, 0.355], [s * 0.18, 0.92, 0.33], [s * 0.21, 1.03, 0.3], [s * 0.24, 1.04, 0.29]], 0.012, 16, 6); grips(P, [s * 0.22, 1.04, 0.3], [s * 0.34, 1.04, 0.28]); }
  rod(P, "chrome", [-0.165, 0.92, 0.335], [0.165, 0.92, 0.335], 0.01);                           // the crossbar
  for (const c of [R, F]) for (const s of [1, -1]) drum(P, "chrome", [c[0] + s * 0.12, c[1], c[2]], 0.022, 0.13, 14);   // pegs
  cranks(P, bb, 0.17, 0.085); chain(P, bb, R, 0.085, 0.035);
  return { parts: P, paint: "#ff7a14", paint2: "#2f6fe0", tag: [0.42, 0.56] }; };
const BMX_PLATE = { c: [0, 0.875, 0.43] as V3, w: 0.21, h: 0.17 };
const kid = (): Ride => { const P: GB = {}, R = [0, 0.2, -0.3] as V3, F = [0, 0.2, 0.37] as V3, bb = [0, 0.2, -0.02] as V3, S = [0, 0.46, -0.12] as V3, Hb = [0, 0.42, 0.26] as V3, Ht = [0, 0.52, 0.23] as V3;
  wheel(P, R, 0.2, { t: 0.025, n: 20 }); wheel(P, F, 0.2, { t: 0.025, n: 20 });
  rod(P, "paint", Hb, Ht, 0.02); tube(P, "paint", [Hb, [0, 0.3, 0.12], [0, 0.22, 0.03], bb], 0.02, 14); rod(P, "paint", bb, S, 0.018); rod(P, "paint", [0, 0.5, 0.22], [0, 0.42, -0.1], 0.016); drum(P, "paint", bb, 0.022, 0.07, 12);
  for (const s of [1, -1]) { rod(P, "paint", [s * 0.02, bb[1], bb[2] - 0.02], [s * 0.055, R[1], R[2]], 0.009); rod(P, "paint", [s * 0.018, S[1] - 0.02, S[2]], [s * 0.055, R[1] + 0.01, R[2] + 0.01], 0.008); rod(P, "paint", [s * 0.025, Hb[1] - 0.02, Hb[2]], [s * 0.045, F[1], F[2]], 0.011); }
  rod(P, "chrome", S, [0, 0.56, -0.15], 0.012); rb(P, "seat", [0, 0.585, -0.17], [0.13, 0.05, 0.22], 0.022);
  rod(P, "chrome", Ht, [0, 0.6, 0.21], 0.013);
  for (const s of [1, -1]) { tube(P, "chrome", [[0, 0.6, 0.21], [s * 0.08, 0.61, 0.21], [s * 0.15, 0.72, 0.17], [s * 0.2, 0.78, 0.09], [s * 0.21, 0.78, 0.04]], 0.01, 14, 6); grips(P, [s * 0.205, 0.78, 0.08], [s * 0.215, 0.78, -0.02], "paint2", 0.017);
    for (let k = 0; k < 4; k++) rb(P, ["sA", "sB", "sC", "sD"][k], [s * (0.215 + (k % 2) * 0.008), 0.7 - (k % 2) * 0.01, -0.035 - 0.008 * k], [0.008, 0.14, 0.016], 0.003, [0.12 * (k - 1.5), 0, s * 0.08]); }   // streamers
  fender(P, "paint2", R, 0.235, 0.2, 2.0, 0.02, 1.2); fender(P, "paint2", F, 0.235, 1.3, 2.8, 0.02, 1.2);
  cranks(P, bb, 0.09, 0.07); chain(P, bb, R, 0.07, 0.035);
  for (const s of [1, -1]) { wheel(P, [s * 0.22, 0.08, -0.33], 0.08, { t: 0.02, disc: true, rim: "paint2" }); rod(P, "chrome", [s * 0.05, 0.2, -0.3], [s * 0.2, 0.08, -0.33], 0.01, 8); rod(P, "chrome", [s * 0.05, 0.26, -0.24], [s * 0.19, 0.09, -0.31], 0.007, 6); }
  rod(P, "cream", [-0.06, 0.2, -0.32], [-0.09, 1.32, -0.44], 0.006, 6);                         // the safety flag pole
  return { parts: P, paint: "#ff5fa8", paint2: "#ffffff", tag: [0.22, 0.48] }; };
const flower = (): Ride => { const P: GB = {}, R = [0, 0.34, -0.52] as V3, F = [0, 0.34, 0.62] as V3, bb = [0, 0.28, -0.02] as V3, S = [0, 0.76, -0.17] as V3, Hb = [0, 0.66, 0.47] as V3, Ht = [0, 0.82, 0.42] as V3;
  wheel(P, R, 0.34, { t: 0.024, n: 32, white: true }); wheel(P, F, 0.34, { t: 0.024, n: 32, white: true });
  rod(P, "paint", Hb, Ht, 0.023); tube(P, "paint", [[0, 0.7, 0.46], [0, 0.42, 0.3], [0, 0.3, 0.12], bb], 0.022, 18); rod(P, "paint", bb, S, 0.019); drum(P, "paint", bb, 0.026, 0.08, 12);
  for (const s of [1, -1]) { tube(P, "paint", [[0, 0.64, 0.46], [s * 0.025, 0.55, 0.15], [s * 0.05, 0.46, -0.2], [s * 0.066, R[1], R[2]]], 0.012, 20, 6); rod(P, "paint", [s * 0.025, bb[1], bb[2] - 0.02], [s * 0.066, R[1], R[2]], 0.01); rod(P, "paint", [s * 0.03, Hb[1] - 0.02, Hb[2]], [s * 0.052, F[1], F[2]], 0.012); }
  rod(P, "chrome", S, [0, 0.86, -0.2], 0.0135); saddle(P, [0, 0.9, -0.21], "leather", 1.15); for (const s of [1, -1]) ring(P, "chrome", [s * 0.05, 0.84, -0.3], 0.022, 0.004, 1, 12);
  rod(P, "chrome", Ht, [0, 0.93, 0.4], 0.013);
  for (const s of [1, -1]) { tube(P, "chrome", [[0, 0.93, 0.4], [s * 0.12, 0.94, 0.38], [s * 0.22, 0.96, 0.25], [s * 0.27, 0.96, 0.16]], 0.011, 16, 6); grips(P, [s * 0.262, 0.96, 0.19], [s * 0.28, 0.96, 0.07], "leather"); }
  drum(P, "chrome", [0.14, 0.97, 0.37], 0.03, 0.02, 16);                                          // the bell
  fender(P, "cream", R, 0.38, 0.0, 2.2, 0.028, 1.3); fender(P, "cream", F, 0.38, 1.0, 2.9, 0.028, 1.3);
  rb(P, "cream", [-0.06, 0.37, -0.25], [0.012, 0.11, 0.5], 0.005);                                // chainguard
  for (const s of [1, -1]) { rod(P, "chrome", [s * 0.07, R[1], R[2]], [s * 0.09, 0.76, R[2] - 0.02], 0.006); rod(P, "chrome", [s * 0.09, 0.765, -0.72], [s * 0.09, 0.765, -0.32], 0.007); }
  for (let i = 0; i < 4; i++) rod(P, "chrome", [-0.09, 0.765, -0.68 + i * 0.11], [0.09, 0.765, -0.68 + i * 0.11], 0.005);
  for (const s of [1, -1]) rod(P, "chrome", [s * 0.05, F[1], F[2]], [s * 0.13, 0.86, 0.72], 0.006); rod(P, "chrome", [0, 0.93, 0.42], [0, 0.98, 0.58], 0.01);   // basket struts
  for (const [c, k, sz, tx, tz] of flowerHeads()) daisy(P, k, c, sz, tx, tz);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2, g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.032, 0.008, 0.1); g.translate(0, 0, 0.09); g.rotateX(-0.55); g.rotateY(a); g.translate(0, 0.985, 0.77); put(P, "leaf", g); }
  ball(P, "leaf", [0, 0.975, 0.77], [0.17, 0.035, 0.17], 16);
  return { parts: P, paint: "#7fd6c4", paint2: "#ffffff", tag: [0.5, 0.62] }; };
const BASKET = { c: [0, 0.96, 0.77] as V3, r0: 0.17, r1: 0.205, h: 0.2 };
/** flower heads above the basket: [centre, petal colour, radius, tilt about x, tilt about z] (they lean outward, the front ones toward the camera) */
const flowerHeads = (): [V3, string, number, number, number][] => { const r = rng(17), L: [V3, string, number, number, number][] = [], K = ["fRed", "fPink", "fWhite", "fViolet", "fOrange", "fRed", "fWhite"];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.5, d = i === 6 ? 0 : 0.12 + r() * 0.03, x = i === 6 ? 0 : Math.cos(a) * d, z = i === 6 ? 0 : Math.sin(a) * d * 0.9; L.push([[x, 1.075 + r() * 0.04 + (i === 6 ? 0.06 : 0), 0.77 + z], K[i], 0.07 + r() * 0.015, z * 3.2 + 0.25, -x * 3.2]); }
  return L; };
/** a daisy-like flower: six petals round a yellow heart, facing up (tilted by tx, tz) */
const daisy = (P: GB, k: string, c: V3, s: number, tx: number, tz: number) => {
  const fin = (g: THREE.BufferGeometry) => { g.rotateX(tx); g.rotateZ(tz); g.translate(c[0], c[1], c[2]); return g; };
  for (let j = 0; j < 6; j++) { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(s * 0.3, s * 0.09, s * 0.52); g.translate(0, 0, s * 0.5); g.rotateY((j / 6) * TAU); put(P, k, fin(g)); }
  const h = new THREE.SphereGeometry(1, 14, 10); h.scale(s * 0.34, s * 0.2, s * 0.34); h.translate(0, s * 0.05, 0); put(P, "fYel", fin(h));
};

const BUILD: Partial<Record<RideKind, () => Ride>> = { scooter, chopper, cargo, penny, tandem, bmx, kid, flower };
const rideOf = (k: RideKind) => G1(`ride:${k}`, () => { const r = BUILD[k]!(); const g = new THREE.BufferGeometry(); g.userData = { ride: { ...r, parts: Object.fromEntries(Object.entries(r.parts).map(([q, gs]) => [q, [mergeGeometries(gs.map(strip), false)!]])) } }; return g; }).userData.ride as Ride;

// ---------------------------------------------------------------- materials
const PAL: Record<string, [string, number, number]> = {
  chrome: ["#c6cbd1", 0.24, 0.95], gold: ["#e8b23c", 0.28, 0.9], tyre: ["#242323", 0.92, 0], black: ["#1d1d1f", 0.7, 0], cream: ["#efe6cf", 0.5, 0.05],
  leather: ["#6a4128", 0.6, 0], leather2: ["#2e2a2a", 0.65, 0], seat: ["#d42a3c", 0.35, 0.45], wood: ["#8a5a32", 0.6, 0], stand: ["#3a3f4c", 0.45, 0.6],
  ballA: ["#e83b3b", 0.45, 0], ballB: ["#2f86e0", 0.45, 0], ballC: ["#ffd23a", 0.45, 0], sA: ["#ff4a4a", 0.6, 0], sB: ["#ffd23a", 0.6, 0], sC: ["#3ac46a", 0.6, 0], sD: ["#3a8aff", 0.6, 0],
  fRed: ["#e8333c", 0.75, 0], fPink: ["#ff7fb8", 0.75, 0], fWhite: ["#fff4f0", 0.75, 0], fViolet: ["#9a5ad8", 0.75, 0], fOrange: ["#ff9a2a", 0.75, 0], fYel: ["#ffcf2a", 0.7, 0], leaf: ["#3f9a3a", 0.75, 0],
};
const matOf = (k: string, ride: Ride) => k === "paint" ? M1(`rd:p:${ride.paint}`, () => std(ride.paint, 0.36, 0.3)) : k === "paint2" ? M1(`rd:p2:${ride.paint2}`, () => std(ride.paint2, 0.45, 0.1))
  : M1(`rd:${k}`, () => { const [c, r, m] = PAL[k] ?? ["#ff00ff", 0.5, 0]; return std(c, r, m, k === "gold" ? { emissive: new THREE.Color("#5a3600"), emissiveIntensity: 0.3 } : {}); });
const plankTex = () => canvasTex("rd:planks", 512, 512, (g) => {
  const r = rng(8); for (let i = 0; i < 6; i++) { const y = i * 85.3; g.fillStyle = ["#c48a52", "#b57a45", "#cf9861"][i % 3]; g.fillRect(0, y, 512, 85.3); g.strokeStyle = "rgba(90,50,20,.35)"; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(0, y + 8 + r() * 70); g.bezierCurveTo(170, y + r() * 85, 340, y + r() * 85, 512, y + 8 + r() * 70); g.stroke(); } g.fillStyle = "rgba(60,30,10,.55)"; g.fillRect(0, y, 512, 4); }
  g.fillStyle = "#2f6fd0"; g.fillRect(0, 300, 512, 70); g.fillStyle = "#ffffff"; g.fillRect(0, 300, 512, 8); g.fillRect(0, 362, 512, 8);
  g.fillStyle = "#ffffff"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 40 : 95; g.lineTo(256 + Math.cos(a) * d, 165 + Math.sin(a) * d); } g.closePath(); g.fill(); g.strokeStyle = "#e8333c"; g.lineWidth = 10; g.stroke();
});
const wickerTex = () => canvasTex("rd:wicker", 512, 256, (g) => {
  g.fillStyle = "#7a4c22"; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 512; x += 32) { const o = (y / 16) % 2 ? 16 : 0; const q = g.createLinearGradient(x + o, y, x + o + 30, y + 14); q.addColorStop(0, "#c8924e"); q.addColorStop(0.5, "#e8b878"); q.addColorStop(1, "#a8723a"); g.fillStyle = q; g.beginPath(); g.ellipse(x + o + 15, y + 8, 15, 6.5, 0, 0, TAU); g.fill(); }
  g.fillStyle = "rgba(60,30,10,.35)"; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 3, 256);
}, [3, 1]);
const plateTex = () => canvasTex("rd:plate7", 256, 210, (g) => { g.fillStyle = "#ffd23a"; g.beginPath(); g.roundRect(4, 4, 248, 202, 34); g.fill(); g.lineWidth = 10; g.strokeStyle = "#1d1d1f"; g.stroke(); g.fillStyle = "#1d1d1f"; g.font = `900 170px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("7", 128, 116); });
const flagG = () => G1("rd:flag", () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.26, -0.07); s.lineTo(0, -0.17); s.lineTo(0, 0); return new THREE.ShapeGeometry(s); });

const Parts: React.FC<{ ride: Ride }> = ({ ride }) => <>{Object.entries(ride.parts).map(([k, [g]]) => <mesh key={k} geometry={g} material={matOf(k, ride)} castShadow receiveShadow layers={NOINK} />)}</>;
/** the ride in slot i (not slot 4: that one is the hero's city bike) */
export const Ride: React.FC<{ i: number }> = ({ i }) => {
  const kind = RIDES[i % RIDES.length]; if (kind === "bike") return null;
  const ride = rideOf(kind), B = CARGO_BOX;
  return (
    <group position={[RIDE_X(i), RIDE_Y, RIDE_Z]} rotation={[0, RIDE_YAW, 0]}>
      <Parts ride={ride} />
      {kind === "cargo" ? <group position={B.c}>
        <mesh position={[0, 0.0145, 0]} material={M1("rd:plankM", () => new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.7 }))} castShadow receiveShadow layers={NOINK}><boxGeometry args={[B.w - 0.006, B.t, B.d - 0.006]} /></mesh>
        {([[0, B.d / 2 - B.t / 2, B.w, 0], [0, -B.d / 2 + B.t / 2, B.w, Math.PI], [B.w / 2 - B.t / 2, 0, B.d - 2 * B.t - 0.004, Math.PI / 2], [-B.w / 2 + B.t / 2, 0, B.d - 2 * B.t - 0.004, -Math.PI / 2]] as [number, number, number, number][]).map(([x, z, w, ry], k) =>
          <mesh key={k} position={[x, B.h / 2, z]} rotation={[0, ry, 0]} material={M1("rd:plankM", () => new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.7 }))} castShadow receiveShadow layers={NOINK}><boxGeometry args={[w, B.h, B.t]} /></mesh>)}
        {([[0, B.d / 2 - B.t / 2, B.w + 0.03, 0], [0, -B.d / 2 + B.t / 2, B.w + 0.03, 0], [B.w / 2 - B.t / 2, 0, B.d - 0.03, Math.PI / 2], [-B.w / 2 + B.t / 2, 0, B.d - 0.03, Math.PI / 2]] as [number, number, number, number][]).map(([x, z, w, ry], k) =>
          <mesh key={`r${k}`} position={[x, B.h + 0.008 + (k > 1 ? 0.003 : 0), z]} rotation={[0, ry, 0]} material={matOf("paint", ride)} castShadow layers={NOINK}><boxGeometry args={[w, 0.022, B.t + 0.014]} /></mesh>)}
      </group> : null}
      {kind === "bmx" ? <group position={BMX_PLATE.c} rotation={[-0.1, 0, 0]}>
        <mesh material={M1("rd:plateB", () => std("#1d1d1f", 0.6))} layers={NOINK} castShadow><boxGeometry args={[BMX_PLATE.w, BMX_PLATE.h, 0.008]} /></mesh>
        <mesh position={[0, 0, 0.0065]} material={M1("rd:plateF", () => new THREE.MeshStandardMaterial({ map: plateTex(), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 }))} layers={NOINK}><planeGeometry args={[BMX_PLATE.w - 0.006, BMX_PLATE.h - 0.006]} /></mesh>
      </group> : null}
      {kind === "kid" ? <mesh geometry={flagG()} position={[-0.09, 1.31, -0.44]} rotation={[0, -(Math.PI / 2 - 0.3), 0.05]} material={M1("rd:flagM", () => std("#ff6a14", 0.7, 0, { side: THREE.DoubleSide }))} layers={NOINK} castShadow /> : null}
      {kind === "flower" ? <group position={BASKET.c}>
        <mesh position={[0, -BASKET.h / 2, 0]} material={M1("rd:wickerM", () => new THREE.MeshStandardMaterial({ map: wickerTex(), roughness: 0.85, side: THREE.DoubleSide }))} castShadow receiveShadow layers={NOINK}><cylinderGeometry args={[BASKET.r1, BASKET.r0, BASKET.h, 32, 1, true]} /></mesh>
        <mesh position={[0, -BASKET.h + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M1("rd:wickerB", () => std("#8a5a2a", 0.9))} layers={NOINK}><circleGeometry args={[BASKET.r0 + 0.002, 32]} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={M1("rd:wickerR", () => std("#c8924e", 0.8))} castShadow layers={NOINK}><torusGeometry args={[BASKET.r1, 0.014, 8, 40]} /></mesh>
      </group> : null}
    </group>);
};
const rotY = (p: V3, yaw: number): V3 => [p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), p[1], -p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw)];
/** the world point for a SOLD badge on ride i: in front of the ride's nose (clear of it), facing the +z camera side */
export const RIDE_TAG = (i: number): V3 => {
  const kind = RIDES[i % RIDES.length], x = RIDE_X(i);
  if (kind === "bike") return [x + 0.32, 0.62, -1.62];
  const ride = rideOf(kind), [dx, h] = ride.tag, tx = x + dx;
  const zMax = G1(`rideZ:${kind}`, () => { let m = -9; const p = new THREE.Vector3(); for (const [g] of Object.values(ride.parts)) { const a = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < a.count; k++) { p.fromBufferAttribute(a, k); const w = rotY([p.x, p.y, p.z], RIDE_YAW); if (w[1] + RIDE_Y > h - 0.28 && w[1] + RIDE_Y < h + 0.28 && Math.abs(w[0] - dx) < 0.4) m = Math.max(m, w[2]); } } const g = new THREE.BufferGeometry(); g.userData.z = m; return g; }).userData.z as number;
  return [tx, h, Math.min(-1.42, RIDE_Z + zMax + 0.06)];
};

// ================================================================ the extras of the hall
export type ExtraKind = "teddy" | "jukebox" | "arcade" | "rocket";
/** where each extra stands: [position on the floor, yaw] */
export const EXTRAS: [ExtraKind, V3, number][] = [["teddy", [-2.35, 0, -0.62], 0.4], ["jukebox", [-3.75, 0, -5.0], 0.35], ["arcade", [3.75, 0, -5.05], -0.35], ["rocket", [2.45, 0, -0.6], -0.3]];
const TAG_L: Record<ExtraKind, V3> = { teddy: [0.05, 0.62, 0.78], jukebox: [0.0, 0.55, 0.44], arcade: [0.0, 0.5, 0.52], rocket: [0.0, 0.55, 0.66] };
/** SOLD badge points of the extras (same order as EXTRAS) */
export const EXTRAS_TAG: V3[] = EXTRAS.map(([k, p, yaw]) => { const q = rotY(TAG_L[k], yaw); return [p[0] + q[0], q[1], p[2] + q[2]]; });

// ---------------------------------------------------------------- a giant plush teddy, sitting; fur = Poly Haven curly_teddy_natural (CC0)
const FUR = "midnight/curly_teddy_natural_";
const teddyParts = (): GB => { const P: GB = {};
  ball(P, "fur", [0, 0.5, 0], [0.43, 0.49, 0.37], 28); ball(P, "pale", [0, 0.46, 0.17], [0.29, 0.33, 0.22], 24);
  ball(P, "fur", [0, 1.1, 0.03], [0.34, 0.31, 0.3], 28); ball(P, "pale", [0, 1.02, 0.25], [0.15, 0.11, 0.11], 20);
  for (const s of [-1, 1]) { ball(P, "fur", [s * 0.25, 1.36, -0.02], [0.115, 0.115, 0.065], 18); ball(P, "pad", [s * 0.25, 1.355, 0.025], [0.07, 0.07, 0.03], 14);
    ball(P, "eye", [s * 0.12, 1.15, 0.29], [0.038, 0.042, 0.025], 14);
    const arm = new THREE.CapsuleGeometry(0.11, 0.34, 8, 16); arm.rotateX(-0.7); arm.rotateZ(s * 0.35); arm.translate(s * 0.38, 0.62, 0.15); put(P, "fur", arm);
    const leg = new THREE.CapsuleGeometry(0.14, 0.3, 8, 16); leg.rotateX(Math.PI / 2 - 0.1); leg.rotateY(s * 0.25); leg.translate(s * 0.24, 0.15, 0.38); put(P, "fur", leg);
    ball(P, "pad", [s * 0.278, 0.165, 0.645], [0.075, 0.08, 0.035], 18); }
  ball(P, "nose", [0, 1.07, 0.355], [0.055, 0.038, 0.035], 14);
  rod(P, "nose", [0, 1.035, 0.362], [0, 0.995, 0.362], 0.006, 6);
  for (const s of [-1, 1]) ball(P, "bow", [s * 0.1, 0.86, 0.255], [0.1, 0.065, 0.04], 16); ball(P, "bow", [0, 0.86, 0.275], [0.035, 0.04, 0.03], 12);
  return P; };
export const Teddy: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const fur = usePBR({ albedo: FUR + "diff_1k.jpg", normal: FUR + "nor_gl_1k.jpg", arm: FUR + "arm_1k.jpg", repeat: [3, 2], color: "#d89a58", roughnessValue: 1, metalness: 0, normalScale: 1.2 });
  const pale = usePBR({ albedo: FUR + "diff_1k.jpg", normal: FUR + "nor_gl_1k.jpg", arm: FUR + "arm_1k.jpg", repeat: [2, 2], color: "#fff0d8", roughnessValue: 1, metalness: 0, normalScale: 1.2 });
  const parts = G1("rd:teddy", () => { const g = new THREE.BufferGeometry(); g.userData.p = Object.fromEntries(Object.entries(teddyParts()).map(([k, gs]) => [k, mergeGeometries(gs.map((q) => { const o = q.index ? q.toNonIndexed() : q; for (const a of Object.keys(o.attributes)) if (a !== "position" && a !== "normal" && a !== "uv") o.deleteAttribute(a); return o; }), false)!])); return g; }).userData.p as Record<string, THREE.BufferGeometry>;
  if (!fur || !pale) return null;
  const mats: Record<string, THREE.Material> = { fur, pale, pad: M1("td:pad", () => std("#9a5a3c", 0.9)), eye: M1("td:eye", () => std("#1a120e", 0.25, 0.1)), nose: M1("td:nose", () => std("#2a1812", 0.4)), bow: M1("td:bow", () => std("#d8243c", 0.55)) };
  return <group position={p} rotation={[0, yaw, 0]}>{Object.entries(parts).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow receiveShadow layers={NOINK} />)}</group>;
};

// ---------------------------------------------------------------- a jukebox: wood, chrome, neon arches, records in the window
const recordsTex = () => canvasTex("rd:records", 512, 256, (g) => {
  const b = g.createLinearGradient(0, 0, 0, 256); b.addColorStop(0, "#3a1050"); b.addColorStop(1, "#ff8a3a"); g.fillStyle = b; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 7; i++) { const x = 60 + i * 66, y = 180 - Math.abs(i - 3) * 14; g.fillStyle = "#121216"; g.beginPath(); g.arc(x, y, 50, 0, TAU); g.fill(); g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 2; for (const q of [20, 30, 40]) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.stroke(); } g.fillStyle = ["#ff4a4a", "#ffd23a", "#3ac4ff", "#ff7ad0"][i % 4]; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); }
  g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(140, 0); g.lineTo(40, 256); g.lineTo(0, 256); g.fill();
});
const grilleTex = () => canvasTex("rd:grille", 256, 256, (g) => { g.fillStyle = "#2a0e1a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#e8c070"; g.lineWidth = 7; for (let k = -256; k < 512; k += 36) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); } g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(128, 128, 34, 0, TAU); g.fill(); g.fillStyle = "#d8243c"; g.beginPath(); g.arc(128, 128, 20, 0, TAU); g.fill(); });
const jukeParts = (): GB => { const P: GB = {}, W = 0.9, D = 0.58;
  rb(P, "wood", [0, 0.48, 0], [W, 0.95, D], 0.04); rb(P, "black", [0, 0.035, 0], [W + 0.04, 0.06, D + 0.04], 0.015);
  const arch = new THREE.CylinderGeometry(W / 2, W / 2, D, 40, 1, false, -Math.PI / 2, Math.PI); arch.rotateX(-Math.PI / 2); arch.translate(0, 0.94, 0); put(P, "wood", arch);
    const n1 = new THREE.TorusGeometry(0.4, 0.028, 10, 40, Math.PI); n1.translate(0, 0.94, D / 2 + 0.012); put(P, "neonA", n1);
  const n2 = new THREE.TorusGeometry(0.33, 0.016, 8, 40, Math.PI); n2.translate(0, 0.94, D / 2 + 0.008); put(P, "chrome", n2);
  for (const s of [-1, 1]) { const c = new THREE.CylinderGeometry(0.034, 0.034, 0.82, 16); c.translate(s * 0.385, 0.5, D / 2 + 0.006); put(P, "neonB", c); rod(P, "chrome", [s * 0.385, 0.08, D / 2 + 0.006], [s * 0.385, 0.1, D / 2 + 0.006], 0.04, 16); rod(P, "chrome", [s * 0.385, 0.9, D / 2 + 0.006], [s * 0.385, 0.93, D / 2 + 0.006], 0.04, 16); }
  rod(P, "chrome", [-0.44, 0.945, D / 2 + 0.01], [0.44, 0.945, D / 2 + 0.01], 0.014);
  rb(P, "chrome", [0, 0.84, D / 2 + 0.02], [0.5, 0.08, 0.06], 0.015, [-0.5, 0, 0]);
  for (let i = 0; i < 8; i++) rb(P, i % 2 ? "neonB" : "cream", [-0.19 + i * 0.054, 0.865, D / 2 + 0.042], [0.036, 0.012, 0.026], 0.004, [-0.5, 0, 0]);
  return P; };
export const Jukebox: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const parts = G1("rd:juke", () => { const g = new THREE.BufferGeometry(); g.userData.p = Object.fromEntries(Object.entries(jukeParts()).map(([k, gs]) => [k, mergeGeometries(gs.map(strip), false)!])); return g; }).userData.p as Record<string, THREE.BufferGeometry>;
  const mats: Record<string, THREE.Material> = { wood: M1("jb:wood", () => std("#8a2a22", 0.42, 0.15)), black: M1("jb:base", () => std("#1d1d1f", 0.6)), chrome: matOf("chrome", {} as Ride), cream: matOf("cream", {} as Ride),
    neonA: M1("jb:neonA", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff6ab8").multiplyScalar(1.7) })), neonB: M1("jb:neonB", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb43a").multiplyScalar(1.6) })) };
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {Object.entries(parts).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={!k.startsWith("neon")} receiveShadow layers={NOINK} />)}
      <mesh position={[0, 0.955, 0.295]} material={M1("jb:rec", () => new THREE.MeshBasicMaterial({ map: recordsTex(), color: new THREE.Color(1.1, 1.1, 1.1), polygonOffset: true, polygonOffsetFactor: -1 }))} layers={NOINK}><circleGeometry args={[0.3, 32, 0, Math.PI]} /></mesh>
      <mesh position={[0, 0.44, 0.296]} material={M1("jb:grille", () => new THREE.MeshStandardMaterial({ map: grilleTex(), roughness: 0.5, metalness: 0.3, emissiveMap: grilleTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -1 }))} layers={NOINK}><planeGeometry args={[0.6, 0.62]} /></mesh>
      <pointLight position={[0, 0.9, 0.75]} color="#ff8ac0" intensity={1.6} distance={2.6} decay={1.6} />
    </group>);
};

// ---------------------------------------------------------------- an arcade cabinet (our own game on the screen)
const sideArt = () => canvasTex("rd:arcSide", 512, 1024, (g) => {
  g.fillStyle = "#2a1460"; g.fillRect(0, 0, 512, 1024);
  for (const [c, o] of [["#ff3a6a", 0], ["#ff9a2a", 90], ["#ffe23a", 180]] as [string, number][]) { g.fillStyle = c; g.beginPath(); g.moveTo(-50, 640 + o); g.lineTo(600, 160 + o); g.lineTo(600, 230 + o); g.lineTo(-50, 710 + o); g.fill(); }
  g.fillStyle = "#fff"; for (const [x, y, s] of [[120, 200, 36], [380, 760, 46], [300, 120, 22], [90, 900, 26]] as [number, number, number][]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? s * 0.42 : s; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); }
});
const kickTex = () => canvasTex("rd:kick", 512, 222, (g) => { g.fillStyle = "#2a1460"; g.fillRect(0, 0, 512, 222); for (const [c, y] of [["#ff3a6a", 40], ["#ff9a2a", 95], ["#ffe23a", 150]] as [string, number][]) { g.fillStyle = c; g.fillRect(0, y, 512, 34); } g.fillStyle = "#fff6d0"; g.font = `900 64px ${FUN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 10; g.strokeStyle = "#2a1460"; g.strokeText("INSERT COIN", 256, 112); g.fillText("INSERT COIN", 256, 112); });
const SCREENS = 4;
const gameTex = (k: number) => canvasTex(`rd:game${k}`, 300, 360, (g) => {
  g.fillStyle = "#05061a"; g.fillRect(0, 0, 300, 360); const r = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * r()})`; g.fillRect(r() * 300, r() * 360, 2, 2); }
  const inv = (x: number, y: number, c: string) => { g.fillStyle = c; const m = ["0110", "1111", "1011", "1001"]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (m[j][i] === "1") { g.fillRect(x + i * 6, y + j * 6, 6, 6); g.fillRect(x + (7 - i) * 6, y + j * 6, 6, 6); } };
  const dx = [0, 12, 24, 12][k];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) inv(30 + dx + i * 50, 60 + j * 40, ["#ff3a6a", "#ffd23a", "#3ae0ff", "#7aff5a"][j]);
  const sx = [130, 160, 190, 150][k]; g.fillStyle = "#7aff5a"; g.fillRect(sx, 320, 40, 10); g.fillRect(sx + 14, 308, 12, 12);
  g.fillStyle = "#fff"; g.fillRect(sx + 18, 250 - k * 20, 4, 18);
  g.fillStyle = "#ffffff"; g.font = `900 22px ${SANS}`; g.textAlign = "left"; g.fillText("1UP  004200", 14, 30);
});
const marqueeTex = () => canvasTex("rd:marquee", 512, 180, (g) => {
  const b = g.createLinearGradient(0, 0, 512, 0); b.addColorStop(0, "#ff3a6a"); b.addColorStop(0.5, "#ffb43a"); b.addColorStop(1, "#ff3a6a"); g.fillStyle = b; g.fillRect(0, 0, 512, 180);
  g.font = `900 104px ${FUN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 14; g.strokeStyle = "#2a1460"; g.strokeText("BLAST!", 256, 96); g.fillStyle = "#fff6d0"; g.fillText("BLAST!", 256, 96);
});
const ARC = { side: [[-0.415, 0], [0.215, 0], [0.215, 0.8], [0.44, 0.86], [0.44, 0.99], [0.16, 1.08], [0.06, 1.55], [0.19, 1.58], [0.19, 1.85], [-0.415, 1.85]] as [number, number][], W: 0.62 };
const arcParts = (): GB => { const P: GB = {}, W = ARC.W;
  rb(P, "body", [0, 0.42, -0.1], [W, 0.84, 0.6], 0.01); rb(P, "body", [0, 1.34, -0.24], [W, 1.0, 0.32], 0.01);
  rb(P, "body", [0, 0.92, 0.28], [W, 0.1, 0.3], 0.012, [0.22, 0, 0]);
  rb(P, "body", [0, 1.3, -0.02], [W, 0.52, 0.2], 0.01, [-0.24, 0, 0]);
  rb(P, "body", [0, 1.71, -0.07], [W, 0.28, 0.48], 0.012); rb(P, "body", [0, 1.0, 0.07], [W, 0.16, 0.16], 0.01);
  rb(P, "chrome", [0, 0.5, 0.2], [0.24, 0.3, 0.012], 0.006); for (const s of [-1, 1]) rb(P, "coin", [s * 0.055, 0.56, 0.21], [0.03, 0.07, 0.008], 0.003);
  const top = (x: number, z: number): V3 => [x, 0.92 + 0.05 * Math.cos(0.22) - z * Math.sin(0.22) + 0.0, 0.28 + z * Math.cos(0.22) + 0.05 * Math.sin(0.22)];
  rod(P, "black", top(-0.14, -0.02), [top(-0.14, -0.02)[0], top(-0.14, -0.02)[1] + 0.09, top(-0.14, -0.02)[2]], 0.008, 8); ball(P, "btnR", [top(-0.14, -0.02)[0], top(-0.14, -0.02)[1] + 0.1, top(-0.14, -0.02)[2]], [0.028, 0.028, 0.028], 14);
  ([[0.03, 0.02, "btnY"], [0.1, -0.01, "btnB"], [0.17, 0.02, "btnR"], [0.06, -0.08, "btnB"], [0.13, -0.09, "btnY"]] as [number, number, string][]).forEach(([x, z, k]) => { const c = top(x, z); const g = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 14); g.rotateX(0.22); g.translate(c[0], c[1] + 0.004, c[2]); put(P, k, g); });
  return P; };
export const Arcade: React.FC<{ p: V3; yaw?: number; f?: number }> = ({ p, yaw = 0, f = 0 }) => {
  const font = useTownFonts();
  const parts = G1("rd:arc", () => { const g = new THREE.BufferGeometry(); g.userData.p = Object.fromEntries(Object.entries(arcParts()).map(([k, gs]) => [k, mergeGeometries(gs.map(strip), false)!])); return g; }).userData.p as Record<string, THREE.BufferGeometry>;
  const side = G1("rd:arcSideG", () => { const s = new THREE.Shape(ARC.side.map(([z, y]) => new THREE.Vector2(z, y))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.021, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }); /* three r175: no bevel = no caps */ const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 0.415) / 0.86, uv.getY(i) / 1.85); g.rotateY(-Math.PI / 2); return g; });
  if (!font) return null;
  const k = ((Math.floor(f / 7) % SCREENS) + SCREENS) % SCREENS;
  const mats: Record<string, THREE.Material> = { body: M1("ac:body", () => std("#1c1a2e", 0.55, 0.1)), chrome: matOf("chrome", {} as Ride), coin: M1("ac:coin", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3a2a").multiplyScalar(1.8) })),
    black: matOf("black", {} as Ride), btnR: M1("ac:r", () => std("#ff2a3a", 0.35)), btnY: M1("ac:y", () => std("#ffd23a", 0.35)), btnB: M1("ac:b", () => std("#2a8aff", 0.35)) };
  const sideM = [M1("ac:sideArt2", () => new THREE.MeshStandardMaterial({ map: sideArt(), roughness: 0.5, emissiveMap: sideArt(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.12 })), M1("ac:mold", () => std("#ffd23a", 0.4, 0.2))];
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {Object.entries(parts).map(([q, g]) => <mesh key={q} geometry={g} material={mats[q]} castShadow receiveShadow layers={NOINK} />)}
      {[-1, 1].map((s) => <mesh key={s} geometry={side} material={sideM} position={[s > 0 ? ARC.W / 2 + 0.028 : -ARC.W / 2 - 0.004, 0, 0]} castShadow receiveShadow layers={NOINK} />)}
      <group position={[0, 1.3, -0.02]} rotation={[-0.24, 0, 0]}>
        <mesh position={[0, 0.0, 0.104]} material={M1(`ac:game${k}`, () => new THREE.MeshBasicMaterial({ map: gameTex(k), color: new THREE.Color(1.15, 1.15, 1.15), polygonOffset: true, polygonOffsetFactor: -1 }))} layers={NOINK}><planeGeometry args={[0.5, 0.42]} /></mesh>
      </group>
      <mesh position={[0, 0.16, 0.2055]} material={M1("ac:kick", () => new THREE.MeshStandardMaterial({ map: kickTex(), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 }))} layers={NOINK}><planeGeometry args={[0.6, 0.26]} /></mesh>
      <mesh position={[0, 1.71, 0.174]} material={M1("ac:marq", () => new THREE.MeshBasicMaterial({ map: marqueeTex(), color: new THREE.Color(1.2, 1.2, 1.2), polygonOffset: true, polygonOffsetFactor: -1 }))} layers={NOINK}><planeGeometry args={[0.58, 0.24]} /></mesh>
      <pointLight position={[0, 1.4, 0.7]} color="#8ab8ff" intensity={1.4} distance={2.4} decay={1.6} />
    </group>);
};

// ---------------------------------------------------------------- a toy rocket ride (coin-op, for kids)
const bandTex = () => canvasTex("rd:rocketBand", 64, 512, (g) => { g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 64, 512); g.fillStyle = "#e0302e"; for (const [a, b] of [[0, 70], [190, 230], [330, 350], [440, 512]] as [number, number][]) g.fillRect(0, 512 - b, 64, b - a); });
const rocketProfile = (): THREE.Vector2[] => ([[0.001, 0.0], [0.2, 0.02], [0.26, 0.12], [0.3, 0.35], [0.31, 0.6], [0.3, 0.85], [0.26, 1.08], [0.19, 1.3], [0.1, 1.48], [0.03, 1.6], [0.001, 1.63]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y));
const rocketParts = (): GB => { const P: GB = {};
  const base = new THREE.CylinderGeometry(0.56, 0.6, 0.14, 40); base.translate(0, 0.07, 0); put(P, "base", base);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; ball(P, i % 2 ? "bulbA" : "bulbB", [Math.cos(a) * 0.585, 0.075, Math.sin(a) * 0.585], [0.022, 0.022, 0.022], 10); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.28, -0.02); s.lineTo(0.3, 0.12); s.lineTo(0.0, 0.52); s.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); g.translate(0.2, 0.16, -0.0175); g.rotateY(-a); put(P, "fin", g); }
  rb(P, "coinbox", [0, 0.36, 0.58], [0.22, 0.3, 0.14], 0.02); rb(P, "chrome", [0, 0.42, 0.655], [0.08, 0.06, 0.012], 0.004); rb(P, "coin", [0, 0.42, 0.662], [0.012, 0.04, 0.004], 0.002);
  return P; };
export const Rocket: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => {
  const parts = G1("rd:rkt", () => { const g = new THREE.BufferGeometry(); g.userData.p = Object.fromEntries(Object.entries(rocketParts()).map(([k, gs]) => [k, mergeGeometries(gs.map(strip), false)!])); return g; }).userData.p as Record<string, THREE.BufferGeometry>;
  const body = G1("rd:rktBody", () => { const g = new THREE.LatheGeometry(rocketProfile(), 40); g.translate(0, 0.14, 0); return g; });
  const mats: Record<string, THREE.Material> = { base: M1("rk:base", () => std("#2f6fd0", 0.45, 0.2)), bulbA: M1("rk:bA", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe08a").multiplyScalar(1.8) })), bulbB: M1("rk:bB", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff6a6a").multiplyScalar(1.6) })),
    fin: M1("rk:fin", () => std("#e0302e", 0.35, 0.15)), chrome: matOf("chrome", {} as Ride), coinbox: M1("rk:cb", () => std("#ffd23a", 0.4, 0.2)), coin: matOf("black", {} as Ride) };
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {Object.entries(parts).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow={!k.startsWith("bulb")} receiveShadow layers={NOINK} />)}
      <mesh geometry={body} material={M1("rk:body", () => new THREE.MeshStandardMaterial({ map: bandTex(), roughness: 0.38, metalness: 0.15 }))} castShadow receiveShadow layers={NOINK} />
      <mesh position={[0, 1.14, 0.3]} material={M1("rk:win", () => std("#3ac4ff", 0.15, 0.3, { emissive: new THREE.Color("#2a8ad8"), emissiveIntensity: 0.6 }))} layers={NOINK} scale={[1, 1, 0.35]}><sphereGeometry args={[0.085, 20, 14]} /></mesh>
      <mesh position={[0, 1.14, 0.3]} rotation={[0, 0, 0]} material={matOf("chrome", {} as Ride)} layers={NOINK} castShadow><torusGeometry args={[0.092, 0.016, 8, 28]} /></mesh>
    </group>);
};

/** all the extras of the hall; `f` runs the arcade screen */
export const HallExtras: React.FC<{ f?: number }> = ({ f = 0 }) => (<>
  {EXTRAS.map(([k, p, yaw]) => k === "teddy" ? <Teddy key={k} p={p} yaw={yaw} /> : k === "jukebox" ? <Jukebox key={k} p={p} yaw={yaw} /> : k === "arcade" ? <Arcade key={k} p={p} yaw={yaw} f={f} /> : <Rocket key={k} p={p} yaw={yaw} />)}
</>);
