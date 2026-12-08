// What If 04 "Ten Million" (agent C): the CAR SHOWROOM on the main street (shot 6) and its star, a generic red coupe.
// The front (townLayout SHOWROOM) is a glass curtain wall between slim dark mullions, a white fascia with "MOTORS" in red
// (world text, no brand), a glass door at the east end. Inside: a pale polished floor, white walls with a red band,
// recessed ceiling lights, a low round turntable with the coupe, a silver sedan at the back, a desk and a plant.
// The coupe is our own design: a low wedge with a fastback cabin, side intakes, thin lamp bars, dark multi-spoke rims,
// NO badges, NO text. Built like world/last/cars.tsx (side profiles extruded across the width, wheel arches cut in).
// Exports: showroomParts (static geometry, used by town.tsx), showroomMats, <ShowroomLights>, <Supercar>.
import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { SHOWROOM, TOWN, V3 } from "./townLayout";
import { addGeo, box, cyl, mergeParts, P2, Parts, quad, signTex, SANS } from "./townKit";

const FZ = TOWN.fzN;
// ---------------------------------------------------------------- the building (world coordinates)
export const showroomParts = () => memo("ten:showroom:parts", () => {
  const P: Parts = {}, S = SHOWROOM, zf = FZ, [gy0, gy1] = S.glassY;
  const zb = zf - S.depth;
  // the curtain wall: kick plate, head, mullions, glass
  box(P, "metal", [S.x0, S.x1], [0, gy0], [zf - 0.12, zf + 0.02]);
  box(P, "metal", [S.x0, S.x1], [gy1, gy1 + 0.12], [zf - 0.12, zf + 0.02]);
  const nM = 8;
  for (let i = 0; i <= nM; i++) { const x = S.x0 + ((S.x1 - S.x0) * i) / nM; box(P, "metal", [x - 0.05, x + 0.05], [gy0, gy1], [zf - 0.14, zf + 0.04]); }
  box(P, "glassShow", [S.x0, S.x1], [gy0, gy1], [zf - 0.07, zf - 0.06]);
  // a glass door in the last bay: a dark frame inside the pane and a long steel pull
  const dx0 = S.x1 - (S.x1 - S.x0) / nM + 0.25, dx1 = S.x1 - 0.25;
  box(P, "metal", [dx0, dx0 + 0.05], [gy0, 2.6], [zf - 0.05, zf - 0.02]); box(P, "metal", [dx1 - 0.05, dx1], [gy0, 2.6], [zf - 0.05, zf - 0.02]);
  box(P, "metal", [dx0, dx1], [2.55, 2.62], [zf - 0.05, zf - 0.02]);
  box(P, "steel", [dx0 + 0.15, dx0 + 0.18], [0.9, 1.9], [zf - 0.02, zf + 0.04]);
  // the fascia: white panel band, a thin red reveal, "MOTORS"
  box(P, "white", [S.x0 - 0.1, S.x1 + 0.1], [gy1 + 0.12, S.H], [zf - 0.3, zf + 0.18], 2);
  box(P, "trimRed", [S.x0 - 0.12, S.x1 + 0.12], [gy1 + 0.12, gy1 + 0.22], [zf - 0.3, zf + 0.2]);
  quad(P, "sign:MOTORS", [(S.x0 + S.x1) / 2, (gy1 + 0.22 + S.H) / 2 + 0.02, zf + 0.195], 7.6, 1.05);
  box(P, "white", [S.x0 - 0.1, S.x1 + 0.1], [S.H, S.H + 0.1], [zf - 0.35, zf + 0.22], 2);
  // the room: floor, back wall + red band, side walls, ceiling with recessed light discs
  box(P, "showFloor", [S.x0, S.x1], [-0.06, 0], [zb, zf - 0.08], 1.5);
  box(P, "white", [S.x0, S.x1], [0, S.ceil + 0.2], [zb - 0.2, zb], 2);
  box(P, "trimRed", [S.x0 + 0.1, S.x1 - 0.1], [2.1, 2.4], [zb, zb + 0.02]);
  // side walls INSIDE the lot: their outer faces used to sit in the same plane as the neighbours' side walls (pharmacy at
  // x = 3, bakery at x = 19) and the two fought (brick / white flicker behind him, owner 2026-12-07)
  box(P, "white", [S.x0, S.x0 + 0.2], [0, S.H], [zb, zf - 0.1], 2);
  box(P, "white", [S.x1 - 0.2, S.x1], [0, S.H], [zb, zf - 0.1], 2);
  box(P, "ceilShow", [S.x0, S.x1], [S.ceil, S.ceil + 0.12], [zb, zf - 0.12], 2);
  box(P, "white", [S.x0, S.x1], [S.ceil + 0.12, S.H], [zb, zf - 0.3], 2);
  box(P, "roof", [S.x0, S.x1], [S.H - 0.05, S.H], [zb, zf - 0.3], 4);
  for (let x = S.x0 + 1.5; x < S.x1 - 1; x += 2.6) for (let z = zf - 1.6; z > zb + 1; z -= 2.6) {
    const d = new THREE.CylinderGeometry(0.16, 0.16, 0.02, 20); d.translate(x, S.ceil - 0.005, z); addGeo(P, "lampGlow", d);
  }
  // the turntable
  const D = S.dais;
  cyl(P, "dais", D.c, [0, D.h], D.r, D.r - 0.03, 64);
  cyl(P, "metal", D.c, [0, 0.03], D.r + 0.04, D.r + 0.04, 64);
  // a desk at the back right, a tall plant
  box(P, "white", [15.2, 17.6], [0, 0.95], [zb + 1.3, zb + 2.0], 2);
  box(P, "metal", [15.15, 17.65], [0.95, 0.99], [zb + 1.25, zb + 2.05]);
  cyl(P, "metal", [4.3, zf - 1.4], [0, 0.5], 0.28, 0.22, 20);
  const s = new THREE.SphereGeometry(0.55, 14, 10); s.scale(1, 1.5, 1); s.translate(4.3, 1.25, zf - 1.4); addGeo(P, "hedge", s);
  return mergeParts(P);
});

export const showroomMats = () => memo("ten:showroom:mats", () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const sign = signTex("MOTORS", 1520, 210, { bg: "#f1ede4", fg: "#b5221c", font: SANS, weight: 800, spacing: 0.22, size: 0.66 });
  return {
    glassShow: std({ color: "#c4d4da", roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 0.4 }),
    showFloor: std({ color: "#d4d6d8", roughness: 0.14, metalness: 0.05, envMapIntensity: 1.0 }),
    ceilShow: std({ color: "#f3f2ee", roughness: 0.95 }),
    dais: std({ color: "#e9e9e6", roughness: 0.25, metalness: 0.2 }),
    "sign:MOTORS": std({ map: sign, roughness: 0.5 }),
  } as Record<string, THREE.Material>;
});

/** the room light: a warm-white point over the car and one at the back (no shadows; the sun makes them outside) */
export const ShowroomLights: React.FC = () => (
  <>
    <pointLight position={[SHOWROOM.car[0] - 0.5, SHOWROOM.ceil - 0.4, SHOWROOM.car[2] + 1.2]} intensity={14} distance={10} decay={1.5} color="#fff2e0" />
    <pointLight position={[14.5, SHOWROOM.ceil - 0.4, -17.5]} intensity={6} distance={9} decay={1.5} color="#fff2e0" />
  </>
);

// ---------------------------------------------------------------- the coupe
type Lamp = { x: number; y: number; w: number; h: number };
const C = {
  L: 4.52, W: 1.98, R: 0.34, rimR: 0.245, tyreW: 0.27, axles: [-1.36, 1.34] as P2, arch: 0.41, bottom: 0.17, bs: 0.04, bt: 0.06,
  body: [[-2.22, 0.2], [-2.28, 0.42], [-2.26, 0.74], [-2.14, 0.82], [-1.5, 0.86], [1.3, 0.74], [1.95, 0.6], [2.24, 0.46], [2.27, 0.3], [2.2, 0.17]] as P2[],
  cabin: [[-1.8, 0.84], [-0.86, 1.13], [0.08, 1.16], [0.56, 1.09], [1.5, 0.74]] as P2[], cabinW: 0.8,
  side: [[-1.25, 0.9], [-0.76, 1.08], [0.08, 1.11], [0.52, 1.05], [1.18, 0.82], [-1.25, 0.86]] as P2[],
  screen: [[1.5, 0.75], [0.56, 1.09]] as [P2, P2], rear: [[-0.86, 1.13], [-1.8, 0.85]] as [P2, P2],
};
const shapeOf = (pts: P2[]) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); return s; };
function extrudeX(shape: THREE.Shape, w: number, xc = 0, bs = 0, bt = 0) {
  const depth = Math.max(0.002, w - 2 * bt);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bt > 0, bevelSize: bs, bevelThickness: bt, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2); g.translate(xc, 0, 0);
  return g;
}
function sidePane(pts: P2[], x: number, s: 1 | -1) {
  const g = new THREE.ShapeGeometry(shapeOf(s > 0 ? pts.map(([z, y]) => [-z, y] as P2) : pts));
  g.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(s * x, 0, 0);
  return g;
}
function slopeQuad(a: P2, b: P2, hw: number, off: number, inset = 0.04) {
  const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy), uz = dz / L, uy = dy / L, nz = uy, ny = -uz;
  const A: P2 = [a[0] + uz * inset + nz * off, a[1] + uy * inset + ny * off], B: P2 = [b[0] - uz * inset + nz * off, b[1] - uy * inset + ny * off];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-hw, A[1], A[0], hw, A[1], A[0], hw, B[1], B[0], -hw, A[1], A[0], hw, B[1], B[0], -hw, B[1], B[0]], 3));
  g.computeVertexNormals();
  return g;
}
const coupeGeo = () => memo("ten:coupe:geo", () => {
  const P: Parts = {}, hw = C.W / 2;
  const add = (k: string, g: THREE.BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(o.attributes)) if (a !== "position" && a !== "normal") o.deleteAttribute(a); (P[k] ??= []).push(o); };
  const bx = (k: string, x: P2, y: P2, z: P2) => { const g = new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]); g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2); add(k, g); };
  // body with the arches cut in
  const sh = new THREE.Shape(), o = C.body;
  sh.moveTo(o[0][0], o[0][1]);
  for (let i = 1; i < o.length; i++) sh.lineTo(o[i][0], o[i][1]);
  for (const ax of [C.axles[1], C.axles[0]]) { sh.lineTo(ax + C.arch, C.bottom); sh.absarc(ax, C.bottom, C.arch, 0, Math.PI, false); }
  add("paint", extrudeX(sh, C.W, 0, C.bs, C.bt));
  const cw = C.W * C.cabinW;
  add("paint", extrudeX(shapeOf(C.cabin), cw, 0, C.bs, C.bt * 0.8));
  // wheel wells
  for (const ax of C.axles) { const s = new THREE.Shape(); s.moveTo(ax + C.arch - 0.05, C.bottom); s.absarc(ax, C.bottom, C.arch - 0.05, 0, Math.PI, false); add("dark", extrudeX(s, C.W - 0.5, 0)); }
  // glass: side windows, windscreen, rear screen
  for (const s of [1, -1] as const) add("glass", sidePane(C.side, cw / 2 + 0.006, s));
  add("glass", slopeQuad(C.screen[0], C.screen[1], cw / 2 * 0.92, C.bs + 0.006));
  add("glass", slopeQuad(C.rear[0], C.rear[1], cw / 2 * 0.88, C.bs + 0.006));
  // side intakes (dark), sills, splitter, diffuser, lamp bars, mirrors
  for (const s of [1, -1]) {
    const xa: P2 = s > 0 ? [hw - 0.02, hw + 0.012] : [-hw - 0.012, -hw + 0.02];
    bx("dark", xa, [0.34, 0.6], [-0.85, -0.25]);
    bx("dark", s > 0 ? [hw - 0.04, hw + 0.01] : [-hw - 0.01, -hw + 0.04], [0.15, 0.24], [C.axles[0] + C.arch, C.axles[1] - C.arch]);
    bx("paint", s > 0 ? [cw / 2 - 0.02, cw / 2 + 0.16] : [-cw / 2 - 0.16, -cw / 2 + 0.02], [0.86, 0.94], [0.72, 0.86]);
  }
  bx("dark", [-hw + 0.08, hw - 0.08], [0.13, 0.19], [2.0, 2.3]);
  bx("dark", [-hw + 0.12, hw - 0.12], [0.16, 0.32], [-2.32, -2.15]);
  for (const s of [1, -1]) bx("lamp", s > 0 ? [0.42, 0.86] : [-0.86, -0.42], [0.56, 0.6], [2.0, 2.04 + 0.12]);
  bx("tail", [-hw + 0.12, hw - 0.12], [0.7, 0.75], [-2.3, -2.2]);
  bx("dark", [-0.5, 0.5], [0.4, 0.52], [2.18, 2.3]);      // grille mouth
  bx("paint", [-hw + 0.1, hw - 0.1], [0.82, 0.86], [-2.24, -2.08]);   // spoiler lip
  const merged: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) merged[k] = mergeGeometries(gs, false)!;
  // wheel: tyre (lathe) + a dark rim face with spokes
  const R = C.R, tw = C.tyreW / 2, ri = C.rimR;
  const prof: P2[] = [[ri, -tw * 0.9], [R - 0.04, -tw], [R, -tw * 0.5], [R, tw * 0.5], [R - 0.04, tw], [ri, tw * 0.9]];
  const tyre = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40); tyre.rotateZ(Math.PI / 2);
  const rimP: THREE.BufferGeometry[] = [];
  const face = new THREE.CylinderGeometry(ri, ri, 0.03, 32); face.rotateZ(Math.PI / 2); face.translate(tw - 0.03, 0, 0); rimP.push(face.toNonIndexed());
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, sp = new THREE.BoxGeometry(0.03, ri * 0.85, 0.035);
    sp.translate(0, ri * 0.48, 0); sp.rotateX(a); sp.translate(tw - 0.005, 0, 0); rimP.push(sp.toNonIndexed());
  }
  const hub = new THREE.CylinderGeometry(0.05, 0.06, 0.04, 16); hub.rotateZ(Math.PI / 2); hub.translate(tw, 0, 0); rimP.push(hub.toNonIndexed());
  for (const g of rimP) for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a);
  const disc = new THREE.CylinderGeometry(ri * 0.98, ri * 0.98, 0.02, 32); disc.rotateZ(Math.PI / 2); disc.translate(tw - 0.06, 0, 0);
  return { body: merged, tyre, rim: mergeGeometries(rimP, false)!, disc };
});
const coupeMats = (color: string) => memo(`ten:coupe:mats:${color}`, () => ({
  paint: new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3 }),
  glass: new THREE.MeshStandardMaterial({ color: "#12171b", roughness: 0.05, metalness: 0.3, envMapIntensity: 1.6, side: THREE.DoubleSide }),
  dark: new THREE.MeshStandardMaterial({ color: "#151617", roughness: 0.7 }),
  lamp: new THREE.MeshStandardMaterial({ color: "#e8ecef", roughness: 0.15, metalness: 0.3, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.5 }),
  tail: new THREE.MeshStandardMaterial({ color: "#8a1010", roughness: 0.2, emissive: new THREE.Color("#ff2a20"), emissiveIntensity: 0.4 }),
  tyre: new THREE.MeshStandardMaterial({ color: "#1a1a1b", roughness: 0.9, side: THREE.DoubleSide }),
  rim: new THREE.MeshStandardMaterial({ color: "#2a2c2f", roughness: 0.3, metalness: 0.85 }),
  disc: new THREE.MeshStandardMaterial({ color: "#8a1a16", roughness: 0.5, metalness: 0.4 }),
}) as Record<string, THREE.Material>);
/** the red coupe (nose toward +z at yaw 0, standing on y = 0 at `position`) */
export const Supercar: React.FC<{ position?: V3; yaw?: number; color?: string }> = ({ position = [0, 0, 0], yaw = 0, color = "#c4151b" }) => {
  const G = coupeGeo(), M = coupeMats(color), hw = C.W / 2 - C.tyreW / 2 - 0.03;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {Object.entries(G.body).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow={k !== "glass"} receiveShadow layers={NOINK} frustumCulled={false} />)}
      {[[1, C.axles[1]], [-1, C.axles[1]], [1, C.axles[0]], [-1, C.axles[0]]].map(([s, z], i) => (
        <group key={i} position={[s * hw, C.R, z]} rotation={[0, s < 0 ? Math.PI : 0, 0]}>
          <mesh geometry={G.tyre} material={M.tyre} castShadow receiveShadow layers={NOINK} />
          <mesh geometry={G.rim} material={M.rim} castShadow receiveShadow layers={NOINK} />
          <mesh geometry={G.disc} material={M.disc} layers={NOINK} />
        </group>
      ))}
    </group>
  );
};
export type { Lamp };
