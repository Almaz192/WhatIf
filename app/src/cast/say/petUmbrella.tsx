// READY (agent A) - What If 16: a tiny umbrella for a pet. Dome 0.75 m, eight panels (two colours in turn) with a scalloped edge, ribs, stretchers, a hook handle.
//   <PetUmbrella matrix={m} color="#e2503c" color2="#fdf3e0" open={1} />     origin = the grip in the paws, +y up the shaft. Top of the dome +0.46, edge about +0.24, hook down to -0.08
//   open 0 (folded round the shaft) .. 1. Drying on the floor: matrix = umbOnFloor([x, floorY, z], yaw): it rests on its edge and its hook
import React from "react";
import * as THREE from "three";
import { geo, taper, tubePath, sblob, mixHex, smoothNormals, lumpy } from "../toon";
import { bake, Part, Print, T, V3, Rx } from "./cat";

export const UMB = { r: 0.375, top: 0.44, edge: 0.245, hook: 0.077 };
const TAU = Math.PI * 2, N = 8;
/** a point of the cloth: a = angle, u = 0 top .. 1 edge, o = open */
const cloth = (a: number, u: number, o: number) => {
  const s = Math.abs(Math.sin(a * (N / 2))), sag = s * s;                                     // 0 on a rib, 1 in the middle of a panel
  const R = (UMB.r * Math.sin(u * 1.28)) / Math.sin(1.28), y = UMB.top - ((UMB.top - UMB.edge) * (1 - Math.cos(u * 1.28))) / (1 - Math.cos(1.28));
  const r0 = (R * (1 - 0.085 * sag * u * u) - 0.006 * sag * Math.sin(u * Math.PI)), y0 = y + 0.026 * sag * u ** 3 - 0.004 * sag * Math.sin(u * Math.PI);
  const r1 = 0.011 + (0.03 - 0.02 * sag) * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.86), y1 = UMB.top - 0.4 * u;
  return new THREE.Vector3(Math.cos(a) * (r1 + (r0 - r1) * o), y1 + (y0 - y1) * o, Math.sin(a) * (r1 + (r0 - r1) * o));
};
const norm = (a: number, u: number, o: number) => { const e = 2e-3, uu = Math.max(0.02, u); return cloth(a, Math.min(1, uu + e), o).sub(cloth(a, uu - e, o)).cross(cloth(a + e, uu, o).sub(cloth(a - e, uu, o))).normalize().negate(); };
const sheet = (a0: number, a1: number, na: number, o: number, off: number, up: boolean, u1 = 1) => {
  const M = 9, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= na; i++) { const a = a0 + ((a1 - a0) * i) / na, u = 0.004 + (u1 - 0.004) * (j / M), p = cloth(a, u, o).addScaledVector(norm(a, u, o), off); pos.push(p.x, p.y, p.z); }
  for (let j = 0; j < M; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; up ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  return { pos, idx, M, na };
};
const build = (pos: number[], idx: number[]) => {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeVertexNormals(); return g;
};
const TH = 0.006;
const canopy = (o: number) => {                                                              // one closed shell: gives the outline
  const na = 64, A = sheet(0, TAU, na, o, 0, true), B = sheet(0, TAU, na, o, -TH, false), k = A.pos.length / 3, e = A.M * (na + 1), idx = [...A.idx, ...B.idx.map((i) => i + k)];
  for (let i = 0; i < na; i++) idx.push(e + i, e + i + 1, k + e + i, e + i + 1, k + e + i + 1, k + e + i);
  return lumpy(build([...A.pos, ...B.pos], idx), 0, 1, 1);
};
const panel = (i: number, o: number, inside: boolean) => { const w = TAU / N, s = sheet(i * w, (i + 1) * w, 8, o, inside ? -TH - 0.004 : 0.004, !inside, 0.985); return smoothNormals(build(s.pos, s.idx)); };
const parts = (o: number): Part[] => {
  const P: Part[] = [{ bone: "u", role: "a", g: canopy(o), hull: 1 }], id = `say:umb:${o.toFixed(3)}`, tip = (i: number, u: number, d = 0): V3 => { const a = (i * TAU) / N, p = cloth(a, u, o).addScaledVector(norm(a, u, o), -TH - 0.007 - d); return [p.x, p.y, p.z]; };
  for (let i = 1; i < N; i += 2) P.push({ bone: "u", role: "b", g: panel(i, o, false), hull: 0 }, { bone: "u", role: "b", g: panel(i, o, true), hull: 0 });
  const run = UMB.top - 0.1 - 0.12 * o;                                                      // the runner slides up the shaft as it opens
  for (let i = 0; i < N; i++) {
    P.push({ bone: "u", role: "metal", g: tubePath(`${id}:rib${i}`, [tip(i, 0.03), tip(i, 0.35), tip(i, 0.68), tip(i, 0.97)], 0.0034, 12), hull: 0, fine: true });
    const a = (i * TAU) / N, q = tip(i, 0.5, 0.003); P.push({ bone: "u", role: "metal", g: tubePath(`${id}:str${i}`, [[Math.cos(a) * 0.012, run, Math.sin(a) * 0.012], [(q[0] + Math.cos(a) * 0.012) / 2, (q[1] + run) / 2, (q[2] + Math.sin(a) * 0.012) / 2], q], 0.0026, 6), hull: 0, fine: true });
    const e = cloth(a, 1, o); P.push({ bone: "u", role: "wood", g: sblob(0.008, 0.008, 0.008, 2, 0, 9, 10), m: T(e.x * 1.004, e.y - 0.003, e.z * 1.004), hull: 0.25, fine: true });
  }
  P.push({ bone: "u", role: "metal", g: taper(0.0065, 0.0065, UMB.top + 0.005, 0, 3, 0.5), m: T(0, UMB.top - 0.004, 0), hull: 0.5 }, { bone: "u", role: "metal", g: taper(0.014, 0.014, 0.022, 0, 4, 0.4), m: T(0, run + 0.011, 0), hull: 0.25 });
  P.push({ bone: "u", role: "wood", g: taper(0.006, 0.015, 0.032, 0, 5, 0.6), m: T(0, UMB.top + 0.036, 0), hull: 0.5 });
  P.push({ bone: "u", role: "wood", g: handle(), hull: 0.25 });
  return P;
};
const handle = () => geo("say:umb:handle", () => {
  const pts: THREE.Vector3[] = [new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0, -0.04, 0)];
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI * 1.05; pts.push(new THREE.Vector3(0, -0.04 - Math.sin(a) * 0.026, -0.026 + Math.cos(a) * 0.026)); }
  const c = new THREE.CatmullRomCurve3(pts), M = 30, seg = 10, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= M + 2; i++) { const u = Math.min(1, Math.max(0, (i - 1) / M)), p = c.getPointAt(u), t = c.getTangentAt(u), x = new THREE.Vector3(1, 0, 0), y = t.clone().cross(x).normalize(), r = i === 0 || i === M + 2 ? 1e-4 : 0.0108; for (let j = 0; j < seg; j++) { const a = (j / seg) * TAU; pos.push(p.x + x.x * Math.cos(a) * r, p.y + y.y * Math.sin(a) * r, p.z + y.z * Math.sin(a) * r); if (j === 0) pos[pos.length - 3] = p.x + Math.cos(a) * r; } }
  for (let i = 0; i < M + 2; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); idx.push(a, b, a + seg, b, b + seg, a + seg); }
  return lumpy(build(pos, idx), 0, 1, 1);
});
export const umbModel = (open = 1) => { const o = Math.round(Math.min(1, Math.max(0, open)) * 24) / 24; return bake(`umb:${o}`, () => parts(o)); };
const I = { u: new THREE.Matrix4() };
export const umbColors = (color: string, color2: string) => ({ a: color, b: color2, metal: "#8d949e", wood: "#a4683c" });
export const PetUmbrella: React.FC<{ matrix: THREE.Matrix4; color?: string; color2?: string; open?: number; far?: boolean; shadows?: boolean }> = ({ matrix, color = "#e2503c", color2, open = 1, far, shadows = true }) => (
  <Print model={umbModel(open)} bones={I} root={matrix} colors={umbColors(color, color2 ?? mixHex(color, "#fff6e4", 0.72))} line={0.0095} mid={[0, 0.3, 0]} far={far} shadows={shadows} />
);
/** an open umbrella drying on a floor point: lies on its edge and the end of the hook. yaw = where the dome faces */
export const umbOnFloor = (p: V3, yaw = 0) => new THREE.Matrix4().makeTranslation(...p).multiply(new THREE.Matrix4().makeRotationY((yaw * Math.PI) / 180)).multiply(T(0, FLOOR.y, 0)).multiply(Rx(FLOOR.deg));
/** tilt found so that the edge and the hook share one height */
const FLOOR = (() => {
  const h = 0.066, low = (d: number) => { const m = Rx(d); let e = 9; for (let i = 0; i < 64; i++) e = Math.min(e, cloth((i / 64) * TAU, 1, 1).applyMatrix4(m).y); const k = Math.min(new THREE.Vector3(0, -h - 0.011, -0.026).applyMatrix4(m).y, new THREE.Vector3(0, -0.04, -0.063).applyMatrix4(m).y, new THREE.Vector3(0, -0.055, -0.058).applyMatrix4(m).y); return [e, k]; };
  let a = 0, b = 90; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, [e, k] = low(m); if (e > k) a = m; else b = m; }
  const [e, k] = low((a + b) / 2); return { deg: (a + b) / 2, y: -Math.min(e, k) + 0.011 };
})();
