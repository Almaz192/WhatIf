// What If 14 (agent A): the hero's sneakers at ten: canvas high-tops with a real tongue, eyestays, crossed red laces and a bow, a striped sock and rolled-up jeans.
// They replace the printed person's shins and shoes (Sneakers + NoShins), so the bow is never hidden by a trouser leg. FOOT BONE frame: sole bottom at y -0.08, toe toward +z.
import React from "react";
import * as THREE from "three";
import { youMats, YouSpec } from "../../cast/You";
import { geo, ring, sblob, smoothNormals, taper, tubePath } from "../../cast/toon";
import { Act, placed } from "../death/actB";
import { Toon, mtx } from "../vault/props";
import { V3, lerp, lerp3 } from "../usb/kitB";

const G = -0.08, ZC = 0.052, HL = 0.133;
const halfW = (z: number) => { const u = (z - ZC + HL) / (2 * HL), w = 0.042 + 0.012 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 0.012 * Math.exp(-(((u - 0.7) / 0.18) ** 2)); return w * Math.sqrt(Math.max(0, 1 - Math.abs(2 * u - 1) ** 7)); };
const soleG = () => geo("rew:shoe:sole", () => { const s = new THREE.Shape(), n = 48, p: THREE.Vector2[] = []; for (let i = 0; i <= n; i++) { const z = ZC - HL + (i / n) * 2 * HL; p.push(new THREE.Vector2(halfW(z), z)); } for (let i = n - 1; i > 0; i--) { const z = ZC - HL + (i / n) * 2 * HL; p.push(new THREE.Vector2(-halfW(z), z)); } s.setFromPoints(p); const g = new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3 }); g.rotateX(Math.PI / 2); g.translate(0, G + 0.031, 0); g.computeVertexNormals(); return smoothNormals(g); });
/** height of the canvas above the ground along the shoe */
const topH = (z: number) => { const k: [number, number][] = [[-0.09, 0.128], [-0.02, 0.13], [0.03, 0.128], [0.06, 0.112], [0.125, 0.07], [0.165, 0.055], [0.19, 0.05]]; if (z <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (z < k[i][0]) { const t = (z - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return lerp(k[i - 1][1], k[i][1], t * t * (3 - 2 * t) * 0.5 + t * 0.5); } return 0.05; };
const shell = (key: string, z0: number, z1: number, k: number, hk: number) => geo(`rew:shoe:${key}`, () => {
  const g = new THREE.SphereGeometry(1, 56, 36), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.sign(z) * Math.abs(z) ** 0.9, zz = lerp(z0, z1, (q + 1) / 2), h = (topH(zz) - 0.03) * hk, sx = Math.sign(x) * Math.abs(x) ** 0.8, r = Math.sqrt(Math.max(0, 1 - z * z)); p.setXYZ(i, sx * halfW(THREE.MathUtils.clamp(zz, ZC - HL * 0.93, ZC + HL * 0.93)) * 0.95 * k * (y > 0 ? 1 - 0.28 * y ** 2 : 1), G + 0.03 + (y > 0 ? Math.min(1, y / Math.max(0.3, r) * (0.3 + 0.7 * r)) ** 0.75 * h * (0.35 + 0.65 * Math.min(1, r * 1.6)) : y * 0.004), zz); }
  g.computeVertexNormals(); return smoothNormals(g);
});
/** the lacing: q 0 (at the toe) .. 1 (at the top); the surface point of the tongue, x across */
export const laceP = (q: number, x: number, up = 0): V3 => { const z = lerp(0.124, 0.05, q), h = lerp(0.082, 0.136, q); return [x, G + h + up * 0.8 - 6 * x * x, z + up * 0.55]; };
const slab = (key: string, x0: number, x1: number, q0: number, q1: number, up: number, th: number) => geo(`rew:shoe:slab:${key}`, () => {
  const g = new THREE.BoxGeometry(1, 1, 1, 8, 1, 10), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const a = p.getX(i) * 2, u = p.getZ(i) + 0.5, rnd = 1 - 0.18 * Math.abs(2 * u - 1) ** 6, c = laceP(lerp(q0, q1, u), lerp(x0, x1, (a * rnd + 1) / 2), up + (p.getY(i) > 0 ? th : 0)); p.setXYZ(i, ...c); } if (g.index) { const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } } g.computeVertexNormals(); return smoothNormals(g);
});

// ---------------------------------------------------------------- the bow
export const LACE = "#e8392a";
export const KNOT: V3 = laceP(0.97, 0, 0.016);
/** one side of the bow: A = the far point of the loop (= KNOT: no loop), w = its half width, E = the end of the lace, drape 0 = a tight line .. 1 = lies over the shoe */
export type Half = { A: V3; w: number; E: V3; drape: number };
export const BOW = { A: [0.088, KNOT[1] + 0.012, KNOT[2] + 0.016] as V3, w: 0.026, E: [0.058, KNOT[1] - 0.056, KNOT[2] + 0.052] as V3, loose: [0.105, G + 0.007, 0.115] as V3 };
export const half = (s: 1 | -1, o: Partial<Half> = {}): Half => ({ A: [s * BOW.A[0], BOW.A[1], BOW.A[2]], w: BOW.w, E: [s * BOW.E[0], BOW.E[1], BOW.E[2]], drape: 1, ...o });
export const looseHalf = (s: 1 | -1): Half => ({ A: KNOT, w: 0, E: [s * BOW.loose[0], BOW.loose[1], BOW.loose[2]], drape: 1 });
export const mixHalf = (a: Half, b: Half, t: number): Half => ({ A: lerp3(a.A, b.A, t), w: lerp(a.w, b.w, t), E: lerp3(a.E, b.E, t), drape: lerp(a.drape, b.drape, t) });
const V = (a: V3) => new THREE.Vector3(...a), RL = 0.0062;
const tube = (pts: THREE.Vector3[], n: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), n, RL, 9, false);
const loopGeo = (h: Half) => { const k = V(KNOT), d = V(h.A).sub(k), L = d.length(); if (L < 0.008) return null; const u = d.clone().divideScalar(L), n = new THREE.Vector3(0, 1, 0.45); n.addScaledVector(u, -n.dot(u)).normalize(); const at = (q: number, w: number) => k.clone().addScaledVector(d, q).addScaledVector(n, w * h.w); return tube([k.clone(), at(0.28, 0.75), at(0.68, 1), at(0.94, 0.62), at(1, 0), at(0.92, -0.6), at(0.62, -0.85), at(0.25, -0.5), k.clone()], 46); };
const tailGeo = (s: number, h: Half) => { const k = V(KNOT), e = V(h.E); if (k.distanceTo(e) < 0.008) return null; const low = e.y < G + 0.045, d1 = new THREE.Vector3(s * 0.034, KNOT[1] - 0.006, KNOT[2] + 0.03), d2 = low ? new THREE.Vector3(s * 0.07, G + 0.052, 0.098) : k.clone().lerp(e, 0.72).add(new THREE.Vector3(s * 0.006, 0.008, 0.006)), m = (q: number, d: THREE.Vector3) => k.clone().lerp(e, q).lerp(d, h.drape); return tube([k, m(0.33, d1), m(0.68, d2), e], 28); };
export const Laces: React.FC<{ ft: THREE.Matrix4; L?: Half; R?: Half; knot?: number }> = ({ ft, L = half(1), R = half(-1), knot = 1 }) => {
  const T = (g: THREE.BufferGeometry | null, k: string, hull = 0.5) => (g ? <Toon key={k} geo={g} color={LACE} matrix={ft} hull={hull} gain={1.05} tint={0.15} seed={31} /> : null), X = 0.029;
  const cross: React.ReactNode[] = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const a = 0.06 + i * 0.28, b = a + 0.28, up = s > 0 ? 0.013 : 0.018; cross.push(T(tubePath(`rew:cx2${i}${s}`, [laceP(a, -s * X, 0.009), laceP(lerp(a, b, 0.25), -s * X * 0.55, up), laceP(lerp(a, b, 0.75), s * X * 0.55, up), laceP(b, s * X, 0.009)], 0.0052, 16), `c${i}${s}`, 0.42)); }
  cross.push(T(tubePath("rew:cx2b", [laceP(0.04, -X, 0.009), laceP(0.04, 0, 0.013), laceP(0.04, X, 0.009)], 0.0052, 12), "c0", 0.42));
  cross.push(T(tubePath("rew:cx2t", [laceP(0.9, -X, 0.009), laceP(0.95, -X * 0.4, 0.015), KNOT, laceP(0.95, X * 0.4, 0.015), laceP(0.9, X, 0.009)], 0.0055, 16), "ct", 0.42));
  return (<>{cross}{T(loopGeo(L), "lL")}{T(loopGeo(R), "lR")}{T(tailGeo(1, L), "tL")}{T(tailGeo(-1, R), "tR")}
    <Toon geo={sblob(0.0155, 0.0125, 0.0125, 2.4, 0.05, 71, 16)} color={LACE} matrix={ft.clone().multiply(mtx(KNOT, [0.5, 0, 0], 0.62 + 0.38 * knot))} hull={0.6} gain={1.05} tint={0.15} seed={32} />
    {([[L, 1], [R, -1]] as [Half, number][]).map(([h, s]) => (V(h.E).distanceTo(V(KNOT)) > 0.012 ? <Toon key={`e${s}`} geo={sblob(0.0085, 0.0085, 0.0085, 2.4, 0, 72, 12)} color="#fff3dc" matrix={ft.clone().multiply(mtx(h.E))} hull={0.4} gain={1} tint={0.2} seed={33} /> : null))}</>);
};

// ---------------------------------------------------------------- the shoe, the sock and the rolled-up jeans
const CUT_Y = 0.235;             // where the trouser leg ends below the knee (the shin is 0.36 long)
export const Shin: React.FC<{ s: YouSpec; kn: THREE.Matrix4; ft: THREE.Matrix4; side: 1 | -1; L?: Half; R?: Half; knot?: number }> = ({ s, kn, ft, side, L, R, knot }) => {
  const T = (g: THREE.BufferGeometry, c: string, m: THREE.Matrix4, hull = 1, seed = 3) => <Toon geo={g} color={c} matrix={m} hull={hull} gain={1} tint={0.25} seed={seed + side} />;
  const on = (m: THREE.Matrix4, p: V3, r: V3 = [0, 0, 0]) => m.clone().multiply(mtx(p, r));
  return (<>
    {T(taper(0.069, 0.066, CUT_Y - 0.03, 0.04, 32 + side, 0.6, 2.5), s.jeans, kn, 1, 4)}{T(ring(0.064, 0.064, 0.05, 0.014, 0.04, 3, 2.5), "#a9c3dc", on(kn, [0, -CUT_Y, 0]), 1, 5)}
    {T(taper(0.04, 0.036, 0.36, 0.02, 40, 0.5), "#fdf7ea", kn, 0.8, 6)}{T(ring(0.0385, 0.0385, 0.016, 0.004, 0, 6), "#e2704f", on(kn, [0, -0.285, 0]), 0.3, 7)}
    {T(soleG(), s.sole, ft, 0.9, 8)}{T(shell("upper", -0.083, 0.178, 1, 1), s.shoe, ft, 1, 9)}{T(shell("toe", 0.108, 0.181, 1.035, 0.92), "#ffffff", ft, 0.55, 10)}
    {T(slab("tongue", -0.027, 0.027, 0.02, 1.16, 0.0, 0.007), "#fff3dc", ft, 0.6, 11)}{[-1, 1].map((k) => <React.Fragment key={k}>{T(slab(`stay${k}`, k > 0 ? 0.019 : -0.04, k > 0 ? 0.04 : -0.019, 0, 1.0, 0.0, 0.0105), s.accent, ft, 0.5, 12 + k)}</React.Fragment>)}
    {T(ring(0.041, 0.046, 0.022, 0.009, 0, 4, 2.4), s.accent, on(ft, [0, G + 0.13, -0.004]), 0.6, 15)}
    <Laces ft={ft} L={L} R={R} knot={knot} />
  </>);
};
/** hides the printed shins and shoes of the person inside (children = one <P>); mount it anew on every frame: key = the act's time */
export const NoShins: React.FC<{ handed: boolean; children: React.ReactNode }> = ({ handed, children }) => (
  <group ref={(g: THREE.Group | null) => { const you = handed ? g?.children[0]?.children[0] : g?.children[0]; if (you) for (const i of [11, 12, 14, 15]) if (you.children[i]) you.children[i].visible = false; }}>{children}</group>
);
export const Sneakers: React.FC<{ s: YouSpec; a: Act; right?: { L: Half; R: Half; knot: number } }> = ({ s, a, right }) => { const m = youMats(placed(s, a)); return <><Shin s={s} kn={m.knL} ft={m.ftL} side={1} /><Shin s={s} kn={m.knR} ft={m.ftR} side={-1} {...right} /></>; };
