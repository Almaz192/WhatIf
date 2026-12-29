// What If 19 "Read by Touch": things on people and on the table. Pure functions of the frame; s = the spec, a = the act (WITH the hands: withHands(s, a, hands) when the person has real hands, else the cloth follows the pose without them, which is fine too).
//  <Lace s a ground/>      the untied lace of the LEFT shoe: two loose tails lie on the floor (y = ground, default 0); they hang and swing when the foot is up
//  <ChefKit s a hat/>      tall white hat, red neckerchief, apron with tomato sauce; hat 0..1 = how hard the hat trembles
//  <Coat s a sway/>        the skirts, lapels and collar of MAN's long coat, down to the middle of the shin. The cloth is wrapped round the legs of THIS frame, so no leg comes through; sway 0..1 = how much the hem swings (1 = walking).
//                          Hanging hands: shoulders at least 12 degrees out (shL [..,..,12]), else the wrist touches the cloth. Sitting deep in a chair is not for this coat (a table in front hides it).
//  <Pizza p yaw gone plate/>   p = the bottom of the plate, the pizza is 0.31 m wide, `gone` slices are missing; <Plate p/> a used empty plate (stack them every PLATE_H = 0.012 m)
//  <Slice matrix sag bite pull/>   one slice: the crust at the origin, the tip along +z, +y = the topping; sag 0..1 the tip hangs and the cheese drips; bite 0..1 eaten from the tip; pull = a point (slice space) the cheese stretches to
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { YouSpec, youMats } from "../../cast/You";
import { facets, geo, lathe, lumpy, mixHex, noise3, ring, tubePath } from "../../cast/toon";
import { Act, placed } from "../death/actB";
import { canvasTex, std } from "../ten/motelKit";
import { memo } from "../util";
import { V3, clamp01, lerp, rng, ss } from "../usb/kitB";
import { mtx, Toon } from "../vault/props";
type Body = { s: YouSpec; a: Act };
type G2 = CanvasRenderingContext2D;
const TAU = Math.PI * 2, D2R = Math.PI / 180, V = THREE.Vector3;
const bones = (p: Body) => youMats(placed(p.s, p.a));
const rootM = (p: Body) => new THREE.Matrix4().compose(new V(...p.a.position), new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), p.a.rotationY * D2R), new V().setScalar(p.s.height ?? 1));
/** a closed thin shell over a grid of points (nu + 1) x (nv + 1): outer, inner (th inside along the normal), walls */
const shell = (nu: number, nv: number, at: (i: number, j: number) => V3, th: number) => {
  const W = nu + 1, n = W * (nv + 1), P = new Float32Array(n * 6), idx: number[] = [], pt = new V(), du = new V(), dv = new V(), N = new V(), A: V3[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) A.push(at(i, j));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * W + i, l = A[j * W + Math.max(0, i - 1)], r = A[j * W + Math.min(nu, i + 1)], u = A[Math.max(0, j - 1) * W + i], d = A[Math.min(nv, j + 1) * W + i]; pt.set(...A[k]); du.set(r[0] - l[0], r[1] - l[1], r[2] - l[2]); dv.set(d[0] - u[0], d[1] - u[1], d[2] - u[2]); N.crossVectors(dv, du); if (N.lengthSq() < 1e-16) N.set(0, 0, 1); N.normalize(); P.set([pt.x, pt.y, pt.z], k * 3); P.set([pt.x - N.x * th, pt.y - N.y * th, pt.z - N.z * th], (n + k) * 3); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d, n + a, n + b, n + c, n + b, n + d, n + c); }
  const wall = (a: number, b: number) => idx.push(a, b, n + a, b, n + b, n + a); for (let i = 0; i < nu; i++) { wall(i, i + 1); wall(nv * W + i + 1, nv * W + i); } for (let j = 0; j < nv; j++) { wall((j + 1) * W, j * W); wall(j * W + nu, (j + 1) * W + nu); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute("hullN", (g.attributes.normal as THREE.BufferAttribute).clone()); g.boundingSphere = new THREE.Sphere(new V(), 50); return g;
};
/** a tube through world points, ready for <Toon> */
const tube = (pts: THREE.Vector3[], r: number, seg = 60, end = 1) => { const c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), g = new THREE.TubeGeometry(c, seg, r, 8), p = g.attributes.position as THREE.BufferAttribute; if (end !== 1) for (let i = 0; i <= seg; i++) { const m = c.getPointAt(i / seg), k = lerp(1, end, i / seg); for (let j = 0; j <= 8; j++) { const q = i * 9 + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k); } } g.setAttribute("hullN", (g.attributes.normal as THREE.BufferAttribute).clone()); g.boundingSphere = new THREE.Sphere(new V(), 50); return g; };
const ID = new THREE.Matrix4();

// ================================================================ the untied lace
const LACE = "#fff1cf";
export const Lace: React.FC<Body & { ground?: number }> = ({ s, a, ground = 0 }) => {
  const m = bones({ s, a }).ftL, k = s.height ?? 1, inv = m.clone().invert(), rot = new THREE.Matrix3().setFromMatrix4(m), R = 0.0052 * k, t = a.t;
  const sole = new V(0, -0.08, 0.05).applyMatrix4(m).y - ground, up = ss(0.015, 0.09, sole), yaw = Math.atan2(rot.elements[6], rot.elements[8]);
  const tail = (q: 1 | -1, len: number) => {
    const pts: THREE.Vector3[] = [[q * 0.012, 0.033, 0.06], [q * 0.036, 0.037, 0.072], [q * 0.061, 0.021, 0.086], [q * 0.0715, -0.006, 0.094]].map((v) => new V(...(v as V3)).applyMatrix4(m)), seg = 0.0125 * k, n = Math.round((len * k) / seg); let p = pts[pts.length - 1].clone(); const d = new V(0, -1, 0);
    for (let i = 0; i < n; i++) {
      const u = i / n, onF = p.y <= ground + R * 1.15, sw = up * (0.16 * Math.sin(t * 4.1 + q) + 0.05 * Math.sin(t * 7.3)) * (0.3 + u), want = new V();
      if (onF) { const an = yaw + q * (1.05 + 0.95 * Math.sin(u * 6.2 + (q > 0 ? 0.3 : 1.5))) + (q > 0 ? 0.1 : -0.25); want.set(Math.sin(an), 0, Math.cos(an)); } else { want.set(sw + q * 0.05 * Math.cos(yaw), -1, sw * 0.6 - q * 0.05 * Math.sin(yaw)); const h = p.y - ground - R; if (h < 0.022 * k) { const an = yaw + q * 1.3; want.x += Math.sin(an) * (1 - h / (0.022 * k)) * 1.1; want.z += Math.cos(an) * (1 - h / (0.022 * k)) * 1.1; } }
      d.lerp(want.normalize(), onF ? 0.5 : 0.62).normalize(); p = p.clone().addScaledVector(d, seg); if (p.y < ground + R) p.y = ground + R;
      const f = p.clone().applyMatrix4(inv); if (Math.abs(f.x) < 0.071 && f.y > -0.092 && f.y < 0.03 && f.z > -0.09 && f.z < 0.2) { f.x = q * 0.072; const w = f.applyMatrix4(m); p.x = w.x; p.z = w.z; } pts.push(p.clone());
    } return pts;
  };
  const T = [tail(1, 0.27), tail(-1, 0.235)], on = (p: V3, r: V3 = [0, 0, 0]) => m.clone().multiply(mtx(p, r));
  return (<>{T.map((p, i) => { const e = p[p.length - 1], b = p[p.length - 3], q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), e.clone().sub(b).normalize()); return <React.Fragment key={i}><Toon geo={tube(p, R, 90)} color={LACE} matrix={ID} hull={0.42} seed={5 + i} /><Toon geo={geo("w19:aglet", () => lumpy(new THREE.CapsuleGeometry(0.0058, 0.02, 4, 10), 0, 1, 0))} color="#c9732e" matrix={new THREE.Matrix4().compose(e, q, new V(k, k, k))} hull={0.4} seed={9} /></React.Fragment>; })}
    {[0.052, 0.078, 0.104].map((z, i) => <Toon key={z} geo={tubePath(`w19:rungb${i}`, [[-0.047, 0.012, z - 0.011], [-0.034, 0.0215, z - 0.008], [-0.024, [0.024, 0.0295, 0.0375][i], z - 0.005], [0.022, [0.0245, 0.031, 0.039][i], z + 0.004], [0.034, 0.022, z + 0.007], [0.047, 0.012, z + 0.011]], 0.0046)} color={LACE} matrix={on([0, 0, 0])} hull={0.36} seed={12 + i} />)}</>);
};

// ================================================================ cloth round a body: at every height the outline is the hull of the body, the legs of this frame and the cut of the cloth
type Drape = { p: Body; y0: number; y1: number; ph: (v: number) => [number, number]; nu: number; nv: number; /** half axes of the cut at v = 0..1 */ cut: (v: number) => [number, number]; add?: (ang: number, v: number) => number; /** the top edge dives into the body: no seam */ sink?: number; edge?: (u: number, v: number) => number; torso?: number };
const drape = (o: Drape) => {
  const M = bones(o.p), I = rootM(o.p).invert(), bw = o.p.s.build ?? 1, at = (b: keyof typeof M, v: V3) => new V(...v).applyMatrix4(M[b]).applyMatrix4(I), c = at("pelvis", [0, 0, 0]), ch = at("spine", [0, 0.2, 0]), sph: [THREE.Vector3, number][] = [];
  for (const q of ["L", "R"] as const) { const H = at(`hip${q}`, [0, 0, 0]), K = at(`kn${q}`, [0, 0, 0]), F = at(`ft${q}`, [0, 0, 0]), T = at(`ft${q}`, [0, -0.02, 0.14]), Z = at(`ft${q}`, [0, -0.02, -0.03]); for (let i = 0; i <= 8; i++) sph.push([H.clone().lerp(K, i / 8), lerp(0.1, 0.086, i / 8)]); for (let i = 1; i <= 8; i++) sph.push([K.clone().lerp(F, i / 8), 0.087]); sph.push([T, 0.075], [T.clone().lerp(F, 0.5), 0.075], [Z, 0.07]); }
  const NA = 120, H: Float32Array[] = [], ys: number[] = [], C: [number, number][] = [], kk = 0.011;
  for (let j = 0; j <= o.nv; j++) {
    const v = j / o.nv, y = c.y + lerp(o.y0, o.y1, v), h = new Float32Array(NA), [ax, az] = o.cut(v), up = clamp01((y - c.y) / (ch.y - c.y)), cx = lerp(c.x, ch.x, up), cz = lerp(c.z, ch.z, up), tor = y > c.y - 0.16 ? 1 : 0; ys.push(y); C.push([cx, cz]);
    for (let i = 0; i < NA; i++) {
      const an = (i / NA) * TAU, nx = Math.sin(an), nz = Math.cos(an), e = (A: number, B: number, q: number) => Math.pow(Math.pow(Math.abs(A * nx), q) + Math.pow(Math.abs(B * nz), q), 1 / q), base = e(ax, az, 1.8); let sum = Math.exp(0), m0 = base;
      const T = tor ? e(0.183 * bw + (o.torso ?? 0.016), 0.183 * 0.66 * bw + (o.torso ?? 0.016), 1.5) - 3 * Math.max(0, c.y - 0.1 - y) : -1, L: number[] = [T]; for (const [q, r] of sph) { const dy = y - q.y; if (Math.abs(dy) > 0.13) continue; L.push((q.x - cx) * nx + (q.z - cz) * nz + r - (dy * dy) / 0.34); } for (const x of L) m0 = Math.max(m0, x); sum = Math.exp((base - m0) / kk); for (const x of L) sum += Math.exp((x - m0) / kk); h[i] = m0 + kk * Math.log(sum);
    }
    if (j) { const dy = ys[j - 1] - y; for (let i = 0; i < NA; i++) { const an = (i / NA) * TAU, d = (C[j - 1][0] - cx) * Math.sin(an) + (C[j - 1][1] - cz) * Math.cos(an), x = H[j - 1][i] + d - 0.42 * dy; if (x > h[i]) h[i] = x; } } H.push(h);
  }
  const samp = (h: Float32Array, an: number) => { const x = ((((an / TAU) % 1) + 1) % 1) * NA, i = Math.floor(x), f = x - i; return lerp(h[i % NA], h[(i + 1) % NA], f); };
  /** a point of the cloth: u, v = 0..1, off = metres outside it */
  const P = (u: number, v: number, off = 0): V3 => {
    const J = Math.min(o.nv - 1e-6, Math.max(0, v * o.nv)), j = Math.floor(J), f = J - j, [a0, a1] = o.ph(v), an = lerp(a0, a1, u), S = (x: number) => lerp(samp(H[j], x), samp(H[j + 1], x), f), d = 0.05, h = S(an), dh = (S(an + d) - S(an - d)) / (2 * d), e = off + (o.add?.(an, v) ?? 0) + (o.edge?.(u, v) ?? 0) * (o.sink ? ss(0, 0.1, v) : 1) - (o.sink ?? 0) * (1 - ss(0, 0.13, v)), nx = Math.sin(an), nz = Math.cos(an);
    return [lerp(C[j][0], C[j + 1][0], f) + (h + e) * nx + dh * nz, lerp(ys[j], ys[j + 1], f), lerp(C[j][1], C[j + 1][1], f) + (h + e) * nz - dh * nx];
  };
  return { geo: shell(o.nu, o.nv, (i, j) => P(i / o.nu, j / o.nv), 0.007), P };
};
/** an uneven blot on a surface P(u, v) */
const blot = (P: (u: number, v: number, off: number) => V3, u: number, v: number, ru: number, rv: number, seed: number, off = 0.0035) => { const q = rng(seed), w = Array.from({ length: 6 }, () => q()), rad = (t: number) => 0.82 + 0.1 * Math.sin(2 * t + w[0] * 6) + 0.07 * Math.sin(3 * t + w[1] * 6) + 0.045 * Math.sin(5 * t + w[2] * 6); return shell(40, 5, (i, j) => { const t = -(i / 40) * TAU, r = Math.max(0.03, j / 5) * rad(t); return P(u + Math.cos(t) * r * ru, v + Math.sin(t) * r * rv, off + 0.0015 * (1 - (j / 5) ** 4)); }, 0.0012); };

// ================================================================ the chef
const TOR: [number, number][] = [[0.172, -0.136], [0.176, -0.08], [0.172, 0], [0.172, 0.1], [0.174, 0.19], [0.166, 0.25], [0.142, 0.29], [0.105, 0.322]];
const rT = (y: number) => { for (let i = 1; i < TOR.length; i++) if (y <= TOR[i][1]) { const [a, b] = TOR[i - 1], [c, d] = TOR[i]; return lerp(a, c, clamp01((y - b) / (d - b))); } return 0.1; };
const frontZ = (x: number, y: number, bw: number) => { const r = rT(y) * bw, u = Math.min(0.98, Math.abs(x) / r); return r * 0.66 * Math.pow(1 - u ** 3, 1 / 3); };
const puffGeo = () => geo("w19:toque", () => { const g = new THREE.SphereGeometry(1, 96, 40), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(x, z), rr = Math.hypot(x, z), pl = 1 + 0.075 * Math.pow(Math.abs(Math.cos(an * 5.5)), 0.7) * Math.min(1, rr * 1.5) - 0.045, low = y < 0 ? 1 - 0.3 * (-y) ** 1.4 : 1; p.setXYZ(i, x * 0.236 * pl * low + 0.018 * Math.max(0, y), (y > 0 ? y * 0.1 * (1 - 0.18 * Math.pow(Math.abs(Math.cos(an * 5.5)), 2) * (1 - rr) - 0.22 * (1 - rr)) : y * 0.105) + 0.014 * x, z * 0.236 * pl * low); } g.computeVertexNormals(); return lumpy(g, 0.005, 7, 3); });
export const ChefKit: React.FC<Body & { hat?: number }> = ({ s, a, hat = 0 }) => {
  const p = { s, a }, m = bones(p), bw = s.build ?? 1, t = a.t, WHITE = "#fdfbf4", LINEN = "#e9dcbc", RED = "#c5361f", on = (b: keyof typeof m, q: V3, r: V3 = [0, 0, 0], k: number | V3 = 1) => m[b].clone().multiply(mtx(q, r, k));
  const sh = hat * (0.055 * Math.sin(t * TAU * 5.2) + 0.03 * Math.sin(t * TAU * 8.1 + 1)), base = on("head", [0, 0.287, -0.006], [-0.07, 0, 0.035 + sh * 0.6]), top = base.clone().multiply(mtx([0, 0.215, 0], [sh * 0.5, 0, sh * 1.3 - 0.03]));
  const bibP = (u: number, v: number, off = 0): V3 => { const y = lerp(0.215, -0.13, v), x = (u - 0.5) * lerp(0.2, 0.27, ss(0, 0.8, v)) * bw; return [x, y, frontZ(x, y, bw) + 0.019 + off]; };
  const bib = geo(`w19:bib${bw}`, () => shell(20, 14, (i, j) => bibP(i / 20, j / 14), 0.006)), skirt = drape({ p, y0: 0.02, y1: -0.43, ph: (v) => [-1.12 + 0.06 * v, 1.12 - 0.06 * v], nu: 44, nv: 16, cut: (v) => [lerp(0.2, 0.225, v) * bw, lerp(0.15, 0.175, v) * bw], add: (an, v) => 0.006 + 0.012 * ss(0, 0.5, v) + 0.0045 * v * (1 + Math.sin(an * 8 + 1)) + 0.004 * v * Math.sin(an * 3 + t * 1.7), torso: 0.018 }), R = rootM(p);
  return (<>
    <Toon geo={ring(0.177, 0.185, 0.05, 0.012, 0.03, 31)} color={WHITE} matrix={base.clone().multiply(mtx([0, 0.02, 0]))} hull={0.8} seed={31} />
    <Toon geo={lathe("w19:hatBody2", [[0.12, 0.0], [0.176, 0.004], [0.177, 0.07], [0.172, 0.15], [0.176, 0.2], [0.19, 0.23], [0.05, 0.24]], 1, 1.045, 44, 0.01, 6)} color={WHITE} matrix={base} hull={0.8} seed={32} />
    <Toon geo={puffGeo()} color={WHITE} matrix={top.clone().multiply(mtx([0, 0.075, 0]))} seed={33} />
    <Toon geo={ring(0.088, 0.08, 0.05, 0.02, 0.1, 34, 2.4)} color={RED} matrix={on("spine", [0, 0.337, 0.006], [0.14, 0, 0])} hull={0.6} seed={34} />
    <Toon geo={facets("w19:kn", [[-0.022, 0.024, 0], [0.022, 0.024, 0], [0.018, -0.022, 0], [-0.018, -0.022, 0], [0, 0, 0.026], [0, 0, -0.012]])} color={RED} matrix={on("spine", [0, 0.312, 0.092])} hull={0.5} seed={35} />{[-1, 1].map((q) => <Toon key={q} geo={facets(`w19:kt${q}`, [[0, 0, 0.006], [q * 0.036, -0.066, 0.016], [q * 0.006, -0.082, 0.02], [0, 0, -0.008], [q * 0.036, -0.066, 0.004], [q * 0.006, -0.082, 0.006]])} color={RED} matrix={on("spine", [q * 0.006, 0.3, 0.1])} hull={0.5} seed={36} />)}
    <Toon geo={ring(0.2 * bw, 0.2 * 0.68 * bw, 0.022, 0.009, 0.03, 37, 3)} color="#d8c698" matrix={on("pelvis", [0, 0.004, 0.004])} hull={0.6} seed={44} /><Toon geo={skirt.geo} color={LINEN} matrix={R} hull={0.8} seed={37} /><Toon geo={bib} color={LINEN} matrix={m.spine} hull={0.8} seed={38} />
    {[-1, 1].map((q) => <Toon key={q} geo={tubePath(`w19:strap${q}${bw}`, [[q * 0.086 * bw, 0.2, frontZ(0.086 * bw, 0.2, bw) + 0.018], [q * 0.088 * bw, 0.285, frontZ(0.088 * bw, 0.27, bw) + 0.012], [q * 0.088, 0.352, 0.045], [q * 0.07, 0.37, -0.03], [q * 0.03, 0.352, -0.09]], 0.0075)} color={LINEN} matrix={m.spine} hull={0.5} seed={39} />)}
    <Toon geo={geo(`w19:sauce1${bw}`, () => blot(bibP, 0.66, 0.42, 0.22, 0.17, 3))} color="#cf3a1c" matrix={m.spine} hull={0} seed={40} shadows={false} /><Toon geo={geo(`w19:sauce2${bw}`, () => blot(bibP, 0.34, 0.6, 0.07, 0.055, 8))} color="#cf3a1c" matrix={m.spine} hull={0} seed={41} shadows={false} /><Toon geo={geo(`w19:sauce4${bw}`, () => blot(bibP, 0.72, 0.7, 0.045, 0.06, 5))} color="#cf3a1c" matrix={m.spine} hull={0} seed={43} shadows={false} />
    <Toon geo={blot(skirt.P, 0.42, 0.45, 0.075, 0.12, 12)} color="#cf3a1c" matrix={R} hull={0} seed={42} shadows={false} />
  </>);
};

// ================================================================ the long coat
export const Coat: React.FC<Body & { sway?: number }> = ({ s, a, sway = 0 }) => {
  const p = { s, a }, m = bones(p), bw = s.build ?? 1, t = a.t, C = s.hoodie, C2 = mixHex(C, "#7d86a4", 0.2), w = t * TAU, wave = Math.sin(w * 1.0 + 0.6), over = 0.13;
  const d = drape({ p, y0: 0.13, y1: -0.6, nu: 96, nv: 26, cut: (v) => [lerp(0.196, 0.232, v) * bw, lerp(0.138, 0.196, v) * bw],
    // the two fronts: closed (one over the other) down to the thigh, then they part a little
    ph: (v) => { const g = lerp(-over, 0.1 + 0.1 * sway, ss(0.34, 1, v)); return [g, TAU + over * (1 - ss(0.34, 1, v)) - 0.6 * Math.max(0, g)]; }, edge: (u) => 0.013 * (1 - ss(0, 0.06, u)),
    add: (an, v) => { const back = Math.max(0, -Math.cos(an)), vv = v * v; return 0.007 * vv * (1 + Math.sin(an * 7 + 0.7 + 0.5 * Math.sin(w * 0.5))) + sway * vv * (back * (0.045 + 0.03 * wave) + 0.012 * (1 + Math.sin(an * 3 + w)) + 0.028 * Math.max(0, Math.sin(an) * Math.sin(w * 0.5)) + 0.028 * Math.max(0, -Math.sin(an) * Math.sin(w * 0.5))) + 0.003 * vv * (1 + Math.sin(an * 2 + t * 1.3)); }, torso: 0.012, sink: 0.024 });
  const R = rootM(p), z = (x: number, y: number) => frontZ(x, y, bw), btn = (v: number) => { const q = d.P(0.028, v, 0.003), n = d.P(0.028, v, 0.03); return R.clone().multiply(new THREE.Matrix4().compose(new V(...q), new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), new V(n[0] - q[0], n[1] - q[1], n[2] - q[2]).normalize()), new V(1, 1, 1))); };
  return (<><Toon geo={d.geo} color={C} matrix={R} seed={51} />
    {[-1, 1].map((q) => <Toon key={q} geo={geo(`w19:lapel${q}${bw}`, () => { const Q = (u: number, v: number): V3 => { const y = lerp(0.318, 0.055, v), x0 = lerp(0.052, 0.006, v), wd = v < 0.3 ? lerp(0.062, 0.098, v / 0.3) : lerp(0.088, 0.012, (v - 0.3) / 0.7), x = q * (x0 + wd * (q > 0 ? u : 1 - u)) * bw; return [x, y, z(x, y) + 0.02 + 0.004 * Math.sin(u * Math.PI)]; }; return shell(8, 18, (i, j) => Q(i / 8, j / 18), 0.009); })} color={C2} matrix={m.spine} hull={0.7} seed={52} />)}
    <Toon geo={geo("w19:collar", () => shell(30, 4, (i, j) => { const an = Math.PI + lerp(-2.15, 2.15, i / 30), v = j / 4, r = lerp(0.092, 0.112, v), b = 0.5 + 0.5 * Math.cos(an - Math.PI); return [Math.sin(an) * r, lerp(0.366 + 0.034 * b, 0.318, v), Math.cos(an) * r * 0.92 + 0.004]; }, 0.011))} color={C2} matrix={m.spine} hull={0.7} seed={53} />
    {[0.13, 0.28, 0.43].map((v, i) => <Toon key={i} geo={geo("w19:btn", () => lumpy(new THREE.CylinderGeometry(0.0125, 0.0135, 0.007, 20), 0, 1, 0))} color="#8a6a3c" matrix={btn(v)} hull={0.4} seed={54 + i} />)}</>);
};

// ================================================================ pizza
export const PLATE_H = 0.012;
const plateGeo = () => memo("w19:plate", () => { const g = new THREE.LatheGeometry(([[0.0001, 0.004], [0.108, 0.004], [0.122, 0.0075], [0.172, 0.0195], [0.176, 0.0205], [0.1775, 0.019], [0.174, 0.0165], [0.124, 0.003], [0.112, 0.0004], [0.0001, 0.0004]] as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 72); const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.36 + 0.5, p.getZ(i) / 0.36 + 0.5); g.computeVertexNormals(); return g; });
const plateTex = (used: boolean) => canvasTex(`w19plate${used}`, 512, 512, (g) => { g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, 512, 512); for (const [r, w, c] of [[232, 9, "#b8352a"], [217, 4, "#2f7a4a"]] as [number, number, string][]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); } if (!used) return; const q = rng(4); for (let i = 0; i < 46; i++) { const a = q() * TAU, r = 30 + q() * 125; g.fillStyle = q() < 0.45 ? "rgba(196,64,34,.5)" : "rgba(186,124,58,.7)"; g.beginPath(); g.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2 + q() * 8, 1.5 + q() * 4, q() * 3, 0, TAU); g.fill(); } g.strokeStyle = "rgba(200,70,40,.4)"; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.arc(270, 262, 92, 0.4, 1.9); g.stroke(); });
const Dish: React.FC<{ p: V3; used: boolean }> = ({ p, used }) => <mesh geometry={plateGeo()} material={memo(`w19:plM${used}`, () => std("#ffffff", 0.28, 0, { map: plateTex(used), side: THREE.DoubleSide }))} position={p} castShadow receiveShadow layers={NOINK} />;
export const Plate: React.FC<{ p: V3 }> = ({ p }) => <Dish p={p} used />;
const PR = 0.155, NS = 8;
type Bl = [x: number, z: number, r: number, s: number];
/** the mozzarella, the same spots in the picture and in the relief (metres from the middle) */
const CHEESE = () => memo("w19:chz", () => { const q = rng(19), L: Bl[] = []; for (let k = 0; k < 400 && L.length < 26; k++) { const a = q() * TAU, r = Math.sqrt(q()) * PR * 0.74, b: Bl = [Math.cos(a) * r, Math.sin(a) * r, 0.013 + q() * 0.013, q() * 99]; if (L.every((c) => Math.hypot(c[0] - b[0], c[1] - b[1]) > (c[2] + b[2]) * 0.92)) L.push(b); } return L; });
const lob = (b: Bl, a: number) => b[2] * (1 + 0.16 * Math.sin(3 * a + b[3]) + 0.1 * Math.sin(5 * a + b[3] * 2));
const pizzaTex = () => canvasTex("w19pizza", 1024, 1024, (g: G2) => {
  const q = rng(8), S = 1024 / (2 * PR * 1.02), X = (x: number) => 512 + x * S, dot = (x: number, y: number, r: number, c: string, e = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * e, q() * 3, 0, TAU); g.fill(); }, rough = (R: number, am: number, sd: number) => { g.beginPath(); for (let i = 0; i <= 160; i++) { const a = (i / 160) * TAU, r = R * (1 + am * (Math.sin(a * 7 + sd) + 0.7 * Math.sin(a * 13 + sd * 2) + 0.5 * Math.sin(a * 23 + sd * 3))); g[i ? "lineTo" : "moveTo"](512 + Math.cos(a) * r, 512 + Math.sin(a) * r); } g.closePath(); };
  g.fillStyle = "#d99446"; g.fillRect(0, 0, 1024, 1024); const k = g.createRadialGradient(512, 512, PR * S * 0.78, 512, 512, PR * S); k.addColorStop(0, "#e8b468"); k.addColorStop(0.45, "#dc9443"); k.addColorStop(1, "#b0652a"); g.fillStyle = k; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { const a = q() * TAU, r = PR * S * (0.84 + 0.17 * q()); g.globalAlpha = 0.1 + 0.28 * q(); dot(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 5 + q() * 20, q() < 0.5 ? "#f0c884" : "#8a4a1e", 0.6); } g.globalAlpha = 1; for (let i = 0; i < 24; i++) { const a = q() * TAU, r = PR * S * (0.88 + 0.08 * q()); g.globalAlpha = 0.6; dot(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 5 + q() * 11, "#4a2411", 0.6); } g.globalAlpha = 1;
  rough(PR * S * 0.835, 0.006, 1); g.fillStyle = "#e08a34"; g.fill(); rough(PR * S * 0.815, 0.008, 2); g.fillStyle = "#c52f16"; g.fill(); for (let i = 0; i < 380; i++) { const a = q() * TAU, r = Math.sqrt(q()) * PR * S * 0.78; g.globalAlpha = 0.16 + 0.3 * q(); dot(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 5 + q() * 26, ["#e2491f", "#a81f10", "#ee7a30", "#d63a18"][Math.floor(q() * 4)], 0.7); } g.globalAlpha = 1;
  for (const b of CHEESE()) for (const [f, c] of [[1.16, "rgba(244,170,86,.75)"], [1, "#fbe9bd"], [0.72, "#fff8e3"]] as [number, string][]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = lob(b, a) * f * S; g[i ? "lineTo" : "moveTo"](X(b[0]) + Math.cos(a) * r, X(b[1]) + Math.sin(a) * r); } g.fill(); }
  for (const b of CHEESE()) for (let i = 0; i < 3; i++) { g.globalAlpha = 0.55; dot(X(b[0]) + (q() - 0.5) * b[2] * S, X(b[1]) + (q() - 0.5) * b[2] * S, 3 + q() * 8, "#d8913c", 0.6); } g.globalAlpha = 1;
});
const relief = (x: number, z: number) => { const r = Math.hypot(x, z) / PR; let y = 0.0072 + 0.0016 * noise3(x * 60, 1, z * 60); const c = clamp01((r - 0.8) / 0.2), a = Math.atan2(z, x); if (r > 0.8) y = lerp(y, 0.007 + (0.0165 + 0.004 * Math.sin(a * 6 + 1) + 0.003 * Math.sin(a * 11)) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.14 + c * 0.86))), 0.6), ss(0, 0.2, c)); else for (const b of CHEESE()) { const d = Math.hypot(x - b[0], z - b[1]), q = d / lob(b, Math.atan2(z - b[1], x - b[0])); if (q < 1) y += 0.0032 * Math.pow(1 - q * q, 0.6); } return y; };
type Bend = (x: number, y: number, z: number) => V3;
/** one of eight slices: top with relief, cut sides, bottom; `f` moves every point (pizza space -> anywhere); bite 0..1 */
const wedge = (k: number, f?: Bend, bite = 0) => { const nr = 34, na = 20, a0 = (k / NS) * TAU + 0.012, a1 = ((k + 1) / NS) * TAU - 0.012, pos: number[] = [], uv: number[] = [], idx: number[] = [], grp: [number, number, number][] = [], r0 = (i: number) => (bite > 0 ? PR * (0.75 * bite + 0.035 * Math.abs(Math.sin((i / na) * Math.PI * 2.5))) : 0.0004);
  const put = (r: number, a: number, top: boolean): number => { const x = Math.cos(a) * r, z = Math.sin(a) * r, y = top ? relief(x, z) : Math.max(0, 0.006 * ss(0.94, 1, r / PR)), q = f ? f(x, y, z) : [x, y, z]; pos.push(q[0], q[1], q[2]); uv.push(x / (2 * PR * 1.02) + 0.5, 0.5 - z / (2 * PR * 1.02)); return pos.length / 3 - 1; }, R = (i: number, j: number) => lerp(r0(i), PR, j / nr), A = (i: number) => lerp(a0, a1, i / na);
  const grid = (top: boolean) => { const b = pos.length / 3, s = idx.length; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) put(R(i, j), A(i), top); for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const p = b + j * (na + 1) + i, q = p + na + 1; if (top) idx.push(p, p + 1, q, p + 1, q + 1, q); else idx.push(p, q, p + 1, p + 1, q, q + 1); } grp.push([s, idx.length - s, top ? 0 : 1]); };
  grid(true); grid(false); const s = idx.length, side = (n: number, at: (t: number) => [number, number], flip: boolean) => { let l = -1, m = -1; for (let j = 0; j <= n; j++) { const [r, a] = at(j / n), t = put(r, a, true), b = put(r, a, false); if (j) { if (flip) idx.push(l, t, m, t, b, m); else idx.push(l, m, t, t, m, b); } l = t; m = b; } };
  side(nr, (t) => [lerp(r0(0), PR, t), a0], true); side(nr, (t) => [lerp(r0(na), PR, t), a1], false); if (bite > 0) side(na, (t) => [r0(t * na), lerp(a0, a1, t)], false); grp.push([s, idx.length - s, 2]); const s2 = idx.length; side(na, (t) => [PR, lerp(a0, a1, t)], true); grp.push([s2, idx.length - s2, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); for (const [x, y, z] of grp) g.addGroup(x, y, z); g.computeVertexNormals(); return g; };
const pizzaMats = () => memo("w19:pzM", () => [std("#ffffff", 0.5, 0, { map: pizzaTex(), side: THREE.DoubleSide }), std("#b87333", 0.85, 0, { side: THREE.DoubleSide }), std("#f2cf8c", 0.85, 0, { side: THREE.DoubleSide })]);
const leafGeo = () => memo("w19:leaf", () => { const g = new THREE.PlaneGeometry(1, 1, 10, 14); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getZ(i) + 0.5, w = 0.42 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.8))), 0.75); p.setXYZ(i, u * w * 0.75, 0.1 * Math.sin(v * 3) + 0.22 * Math.abs(u) * w - 0.05 * (1 - Math.abs(u)), v - 0.5); } g.computeVertexNormals(); return g; });
const LEAF = [[0.45, 0.42, 0.03], [0.6, 0.6, 0.034], [0.36, 0.5, 0.026], [0.62, 0.35, 0.03], [0.5, 0.62, 0.032], [0.4, 0.4, 0.034], [0.62, 0.55, 0.028], [0.48, 0.45, 0.03]];
const leafAt = (k: number): { x: number; z: number; s: number; y: number } => { const [r, u, s] = LEAF[k], a = ((k + u) / NS) * TAU, x = Math.cos(a) * r * PR, z = Math.sin(a) * r * PR; return { x, z, s, y: relief(x, z) + 0.0035 }; };
const leafM = () => memo("w19:leafM", () => std("#2f8a3a", 0.45, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#0e3a14"), emissiveIntensity: 0.4 }));
export const Pizza: React.FC<{ p: V3; yaw?: number; gone?: number; plate?: boolean }> = ({ p, yaw = 0, gone = 0, plate = true }) => (<group position={p} rotation={[0, yaw, 0]}>{plate ? <Dish p={[0, 0, 0]} used={gone > 0} /> : null}<group position={[0, plate ? 0.0125 : 0, 0]}>{Array.from({ length: Math.max(0, NS - Math.round(gone)) }, (_, k) => { const L = leafAt(k); return <React.Fragment key={k}><mesh geometry={memo(`w19:wedge${k}`, () => wedge(k))} material={pizzaMats()} castShadow receiveShadow layers={NOINK} /><mesh geometry={leafGeo()} material={leafM()} position={[L.x, L.y, L.z]} rotation={[0.1, k * 2.1, 0.08]} scale={L.s} castShadow receiveShadow layers={NOINK} /></React.Fragment>; })}</group></group>);
const cheeseM = () => memo("w19:chM", () => std("#fbe6b0", 0.38, 0, { emissive: new THREE.Color("#8a5a1c"), emissiveIntensity: 0.18 }));
export const Slice: React.FC<{ matrix: THREE.Matrix4; sag?: number; bite?: number; pull?: V3 }> = ({ matrix, sag = 0, bite = 0, pull }) => {
  const q = Math.round(clamp01(sag) * 24) / 24, b = Math.round(clamp01(bite) * 12) / 12, mid = TAU / NS / 2, cs = Math.cos(mid), sn = Math.sin(mid);
  // pizza space -> along the slice (l = from the crust to the tip, w = across), then a bend that grows to the tip
  const bend: Bend = (x, y, z) => { const l = PR - (x * cs + z * sn), w = x * sn - z * cs, n = 12; let Y = 0, Z = 0, an = 0; for (let i = 0; i < n; i++) { an = q * 1.15 * Math.pow(clamp01((l * (i + 0.5)) / n / PR), 1.25); Y -= (Math.sin(an) * l) / n; Z += (Math.cos(an) * l) / n; } an = q * 1.15 * Math.pow(clamp01(l / PR), 1.25); const c = 0.9 * q * w * w * 6; return [w, Y + Math.cos(an) * y + c, Z + Math.sin(an) * y]; };
  const g = memo(`w19:slice${q}:${b}`, () => wedge(0, bend, b)), L = leafAt(0), lf = bend(L.x, L.y + 0.002, L.z), tip = (u: number, w: number): THREE.Vector3 => { const r = PR * (1 - u); return new V(...bend(r * cs + w * sn, 0.004, r * sn - w * cs)); }, end = Math.min(0.97, 1 - 0.75 * b);
  const S: [number, number, number][] = [[end, 0, 0.085], [end - 0.07, 0.009, 0.05], [end - 0.12, -0.014, 0.066], [end - 0.24, 0.026, 0.034]];
  return (<group matrixAutoUpdate={false} matrix={matrix}><mesh geometry={g} material={pizzaMats()} castShadow receiveShadow layers={NOINK} />{b < 0.5 ? <mesh geometry={leafGeo()} material={leafM()} position={lf} rotation={[q * 0.7, 0.6, 0]} scale={L.s} castShadow layers={NOINK} /> : null}
    {q > 0.04 || pull ? S.map(([u, w, len], i) => { const A = tip(u, w); let pts: THREE.Vector3[]; if (pull) { const E = new V(...pull).add(new V(w * 0.5, 0, 0)), d = A.distanceTo(E), h = 0.12 * d + 0.012 * i; pts = Array.from({ length: 9 }, (_, j) => { const t = j / 8; return A.clone().lerp(E, t).add(new V(0, -h * 4 * t * (1 - t), 0)); }); } else pts = Array.from({ length: 7 }, (_, j) => A.clone().add(new V(0.003 * Math.sin(j + i * 2), -(len * q * j) / 6, 0.002 * Math.cos(j * 1.3 + i)))); return <mesh key={i} geometry={tube(pts, i ? 0.0021 : 0.003, 30, pull ? 0.8 : 0.45)} material={cheeseM()} castShadow layers={NOINK} />; }) : null}
    {!pull && q > 0.04 ? S.map(([u, w, len], i) => { const A = tip(u, w); return <mesh key={`d${i}`} geometry={memo("w19:drop", () => { const g = new THREE.SphereGeometry(0.0036, 12, 10); g.scale(1, 1.5, 1); return g; })} material={cheeseM()} position={[A.x + 0.003 * Math.sin(6 + i * 2), A.y - len * q, A.z + 0.002 * Math.cos(7.8 + i)]} castShadow layers={NOINK} />; }) : null}
  </group>);
};
