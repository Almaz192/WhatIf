// READY (agent A) - What If 15 "Stop Time": a white delivery truck: a rounded cab with a sloped windscreen, a tall box, plain blue stripe; no words, a blank plate.
// Metres, y = 0 under the wheels, nose toward +z at yaw 0, L 6.3 (nose z = +3.1, tail z = -3.2), W 2.2, H 2.95.   <Truck position yaw wheel={angle} lights={0..1} brake />
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { box, cyl, Parts, rbox, std } from "../ten/motelKit";
import { PartsB } from "../death/kitB";
import { memo } from "../util";
type V3 = [number, number, number];
export const TRUCK = { L: 6.3, W: 2.2, H: 2.95, nose: 3.1, tail: -3.2 };
const cab = (w: number, inset = 0) => {   // side profile (z, y), extruded across the width with soft edges
  const s = new THREE.Shape(), q: [number, number][] = [[1.05, 0.5], [3.05, 0.5], [3.08, 0.95], [2.98, 1.3], [2.62, 1.42], [2.08, 2.3], [1.9, 2.38], [1.05, 2.38]];
  q.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 0.12 - inset * 2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4, steps: 1 }); g.translate(0, 0, -(w - 0.12 - inset * 2) / 2); g.rotateY(-Math.PI / 2); return g;
};
const poly = (P: Parts, k: string, z: [number, number][], x: number, side: number) => { const s = new THREE.Shape(); z.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.translate(0, 0, -0.006); g.rotateY(-Math.PI / 2); g.translate(side * x, 0, 0); (P[k] ??= []).push(g.toNonIndexed()); };
const build = (): Parts => {
  const P: Parts = {}, c = cab(2.06); (P.white ??= []).push(c.index ? c.toNonIndexed() : c);
  rbox(P, "white", [0, 1.72, -1.12], [2.2, 2.42, 4.16], 0.06);                                            // the box
  for (const s of [-1, 1]) { box(P, "blue", s > 0 ? [1.085, 1.112] : [-1.112, -1.085], [1.28, 1.52], [-3.14, 0.9]); box(P, "grey", s > 0 ? [1.085, 1.108] : [-1.108, -1.085], [0.52, 0.62], [-3.17, 0.93]); }
  box(P, "blue", [-0.98, 0.98], [2.52, 2.7], [0.93, 0.975]);
  box(P, "black", [-0.95, 0.95], [0.34, 0.56], [-3.0, 2.9]);                                               // the frame
  rbox(P, "grey", [0, 0.52, 3.08], [2.12, 0.24, 0.2], 0.06);                                              // bumper
  // windscreen on the slope (2.62, 1.42) -> (2.08, 2.3)
  { const a = Math.atan2(0.54, 0.88), g = new THREE.BoxGeometry(1.8, 0.86, 0.02); g.rotateX(-a); g.translate(0, 1.875, 2.35 + 0.052); (P.glass ??= []).push(g.toNonIndexed()); const w = new THREE.BoxGeometry(0.05, 0.6, 0.02); w.rotateZ(0.9); w.rotateX(-a); w.translate(-0.3, 1.66, 2.35 + 0.19); (P.black ??= []).push(w.toNonIndexed()); }
  for (const s of [-1, 1]) {
    poly(P, "glass", [[1.35, 1.42], [2.42, 1.42], [1.98, 2.2], [1.35, 2.2]], 1.033, s);
    box(P, "black", s > 0 ? [1.03, 1.05] : [-1.05, -1.03], [1.2, 1.25], [1.42, 1.62]);
    rbox(P, "black", [s * 1.24, 1.62, 2.42], [0.16, 0.42, 0.09], 0.03); box(P, "black", s > 0 ? [1.0, 1.24] : [-1.24, -1.0], [1.46, 1.5], [2.38, 2.42]);
    rbox(P, "rim", [s * 0.76, 0.93, 3.1], [0.42, 0.26, 0.08], 0.05); rbox(P, "lamp", [s * 0.76, 0.93, 3.125], [0.34, 0.19, 0.07], 0.04); rbox(P, "amber", [s * 0.98, 0.7, 3.08], [0.12, 0.09, 0.1], 0.02);
    rbox(P, "red", [s * 0.92, 0.72, -3.19], [0.18, 0.2, 0.05], 0.02);
  }
  for (const y of [0.82, 0.92, 1.02]) rbox(P, "black", [0, y, 3.115], [0.86, 0.045, 0.05], 0.015);
  rbox(P, "plate", [0, 0.53, 3.19], [0.42, 0.13, 0.02], 0.008);
  box(P, "grey", [-0.02, 0.02], [0.6, 2.8], [-3.225, -3.19]);
  return P;
};
const wheel = (): Parts => { const P: Parts = {}; const t = new THREE.CylinderGeometry(0.43, 0.43, 0.27, 36); t.rotateZ(Math.PI / 2); (P.tyre ??= []).push(t.toNonIndexed()); const r = new THREE.CylinderGeometry(0.25, 0.25, 0.29, 28); r.rotateZ(Math.PI / 2); (P.hub ??= []).push(r.toNonIndexed()); for (let i = 0; i < 6; i++) { const b = new THREE.BoxGeometry(0.3, 0.07, 0.07); b.translate(0, 0.16 * Math.cos((i * Math.PI) / 3), 0.16 * Math.sin((i * Math.PI) / 3)); (P.black ??= []).push(b.toNonIndexed()); } return P; };
void cyl;
const mats = (lights: number) => memo(`stop:truck${lights}`, () => ({
  white: std("#f3f5f7", 0.45, 0.02), blue: std("#2f78c4", 0.5, 0), grey: std("#8b929b", 0.5, 0.2), black: std("#1a1c20", 0.7, 0), glass: std("#26333f", 0.12, 0.3), rim: std("#5c636c", 0.4, 0.3), amber: std("#f29a2e", 0.4, 0), red: std("#b3221c", 0.4, 0), plate: std("#dfe3e6", 0.6, 0), tyre: std("#1d1e20", 0.9, 0), hub: std("#c3c9cf", 0.35, 0.4),
  lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3cf").multiplyScalar(0.95 + 2.6 * lights) }),
}) as Record<string, THREE.Material>);
export const Truck: React.FC<{ position: V3; yaw?: number; wheel?: number; lights?: number; dip?: number }> = ({ position, yaw = 0, wheel: w = 0, lights = 1, dip = 0 }) => {
  const M = mats(Math.round(lights * 4) / 4);
  return (<group position={position} rotation={[0, yaw, 0]}><group rotation={[dip, 0, 0]}><PartsB id="stop:truckBody" build={build} mats={M} /></group>
    {([[0.985, 2.02], [-0.985, 2.02], [0.985, -2.05], [-0.985, -2.05]] as [number, number][]).map(([x, z], i) => <group key={i} position={[x, 0.43, z]} rotation={[w, 0, 0]}><PartsB id="stop:truckWheel" build={wheel} mats={M} /></group>)}</group>);
}; void NOINK;
