// What If 04 "Ten Million" (agent A): a generic armored cash truck - a short-nose cab and a steel cargo box with small
// armored slit windows, a mustard band, "ARMORED" stencilled on the box sides (the only text), rear double doors that
// swing open on vertical hinges, a dark interior with steel shelving, dual rear wheels that roll. No logos, no brand.
// Truck space: metres, origin on the ground under the middle of the truck, +z = forward (the cab), +y up, +x = left.
//   <ArmoredTruck position yaw doors roll pitch lift rollZ />  doors 0..1 (or [left, right]) swing the rear leaves open
//   up to ~150 deg; roll = distance driven (m) spins the wheels; pitch / lift / rollZ rock the body (a pothole bump).
// Render-safety: geometry and materials are built once per page (memo); everything else is set during render. NOINK.
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";

type V3 = [number, number, number];
type P2 = [number, number];
export const TRUCK = { L: 6.3, W: 2.36, H: 2.92, rearZ: -3.12, floorY: 1.0, doorTop: 2.78, doorW: 1.12, R: 0.47, axles: [-1.75, 2.3] as P2 };

// ---------------------------------------------------------------- geometry
type Parts = Record<string, THREE.BufferGeometry[]>;
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(n.attributes)) if (a !== "position" && a !== "normal" && a !== "uv") n.deleteAttribute(a);
  if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  (P[k] ??= []).push(n);
};
const box = (P: Parts, k: string, x: P2, y: P2, z: P2, r = 0) => {
  const sx = Math.max(1e-3, x[1] - x[0]), sy = Math.max(1e-3, y[1] - y[0]), sz = Math.max(1e-3, z[1] - z[0]);
  const g = r > 0 ? new RoundedBoxGeometry(sx, sy, sz, 2, Math.min(r, sx / 2.1, sy / 2.1, sz / 2.1)) : new THREE.BoxGeometry(sx, sy, sz);
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const merge = (P: Parts) => Object.fromEntries(Object.entries(P).map(([k, gs]) => [k, mergeGeometries(gs, false)!])) as Record<string, THREE.BufferGeometry>;
/** a (z, y) profile extruded across x, centred, width w */
const extrudeX = (pts: P2[], w: number, bevel = 0.04) => {
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const d = w - 2 * bevel;
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  g.translate(0, 0, -d / 2);
  g.rotateY(-Math.PI / 2);
  return g;
};
/** a flat quad given 4 corners (counter-clockwise seen from the front) */
const quad = (a: V3, b: V3, c: V3, d: V3) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  g.computeVertexNormals();
  return g;
};

const T = TRUCK, HW = T.W / 2, BOX_Z: P2 = [T.rearZ, 1.25], WT = 0.07;
const CAB: P2[] = [[1.18, 0.98], [3.12, 0.98], [3.15, 1.22], [3.02, 1.42], [2.42, 1.5], [2.0, 2.42], [1.9, 2.5], [1.18, 2.5]];
const CAB_W = 2.2;

function bodyGeo() {
  return memo("ten:truck:body", () => {
    const P: Parts = {};
    // chassis + frame rails, fuel tank, steps
    box(P, "dark", [-0.9, 0.9], [0.5, 0.98], [-3.0, 3.0]);
    box(P, "dark", [HW - 0.5, HW - 0.12], [0.55, 0.85], [-0.5, 0.6], 0.05);        // fuel tank, left
    box(P, "trim", [-HW + 0.12, -HW + 0.55], [0.55, 0.85], [-0.6, 0.5], 0.05);      // battery box, right
    // cargo box: walls with thickness, the rear left open for the doors (the interior shows when they open)
    box(P, "paint", [HW - WT, HW], [T.floorY - 0.06, T.H], [BOX_Z[0], BOX_Z[1]], 0.02);
    box(P, "paint", [-HW, -HW + WT], [T.floorY - 0.06, T.H], [BOX_Z[0], BOX_Z[1]], 0.02);
    box(P, "paint", [-HW, HW], [T.H - WT, T.H], [BOX_Z[0], BOX_Z[1]], 0.02);
    box(P, "paint", [-HW, HW], [T.floorY - 0.1, T.floorY], [BOX_Z[0], BOX_Z[1]]);
    box(P, "paint", [-HW, HW], [T.floorY - 0.06, T.H], [BOX_Z[1] - WT, BOX_Z[1]], 0.02);
    // rear frame around the door opening (posts + header + sill)
    box(P, "paint", [HW - 0.12, HW + 0.01], [T.floorY - 0.1, T.H + 0.01], [BOX_Z[0] - 0.01, BOX_Z[0] + 0.12]);
    box(P, "paint", [-HW - 0.01, -HW + 0.12], [T.floorY - 0.1, T.H + 0.01], [BOX_Z[0] - 0.01, BOX_Z[0] + 0.12]);
    box(P, "paint", [-HW, HW], [T.doorTop + 0.02, T.H + 0.01], [BOX_Z[0] - 0.01, BOX_Z[0] + 0.12]);
    box(P, "steel", [-HW + 0.12, HW - 0.12], [T.floorY - 0.04, T.floorY + 0.02], [BOX_Z[0] - 0.02, BOX_Z[0] + 0.25]);   // steel sill plate
    // interior: dark lining + steel shelves on both sides
    box(P, "inside", [HW - WT - 0.01, HW - WT], [T.floorY, T.H - WT], [BOX_Z[0] + 0.12, BOX_Z[1] - WT]);
    box(P, "inside", [-HW + WT, -HW + WT + 0.01], [T.floorY, T.H - WT], [BOX_Z[0] + 0.12, BOX_Z[1] - WT]);
    box(P, "inside", [-HW + WT, HW - WT], [T.H - WT - 0.01, T.H - WT], [BOX_Z[0] + 0.12, BOX_Z[1] - WT]);
    box(P, "inside", [-HW + WT, HW - WT], [T.floorY, T.H - WT], [BOX_Z[1] - WT - 0.01, BOX_Z[1] - WT]);
    box(P, "floor", [-HW + WT, HW - WT], [T.floorY, T.floorY + 0.012], [BOX_Z[0] + 0.12, BOX_Z[1] - WT]);
    for (const s of [1, -1]) for (const y of [1.55, 2.15]) box(P, "steel", s > 0 ? [HW - 0.52, HW - WT - 0.01] : [-HW + WT + 0.01, -HW + 0.52], [y, y + 0.03], [BOX_Z[0] + 0.4, BOX_Z[1] - 0.2]);
    // cab
    add(P, "paint", extrudeX(CAB, CAB_W));
    box(P, "dark", [-0.62, 0.62], [0.72, 1.14], [3.1, 3.2], 0.02);                      // grille
    for (let i = 0; i < 6; i++) box(P, "trim", [-0.6, 0.6], [0.76 + i * 0.065, 0.785 + i * 0.065], [3.19, 3.215]);
    for (const s of [1, -1]) {
      box(P, "lamp", s > 0 ? [0.72, 1.0] : [-1.0, -0.72], [0.88, 1.06], [3.1, 3.19], 0.02);
      box(P, "amber", s > 0 ? [0.78, 0.98] : [-0.98, -0.78], [0.74, 0.8], [3.1, 3.18]);
      // side window of the cab door + the door seams + a mirror
      add(P, "glass", s > 0
        ? quad([CAB_W / 2 + 0.006, 1.6, 2.15], [CAB_W / 2 + 0.006, 1.6, 1.35], [CAB_W / 2 + 0.006, 2.3, 1.35], [CAB_W / 2 + 0.006, 2.3, 1.95])
        : quad([-CAB_W / 2 - 0.006, 1.6, 1.35], [-CAB_W / 2 - 0.006, 1.6, 2.15], [-CAB_W / 2 - 0.006, 2.3, 1.95], [-CAB_W / 2 - 0.006, 2.3, 1.35]));
      box(P, "dark", s > 0 ? [CAB_W / 2 - 0.005, CAB_W / 2 + 0.008] : [-CAB_W / 2 - 0.008, -CAB_W / 2 + 0.005], [1.02, 2.45], [2.22, 2.24]);
      box(P, "dark", s > 0 ? [CAB_W / 2 - 0.005, CAB_W / 2 + 0.008] : [-CAB_W / 2 - 0.008, -CAB_W / 2 + 0.005], [1.02, 2.45], [1.28, 1.3]);
      box(P, "trim", s > 0 ? [CAB_W / 2 + 0.05, CAB_W / 2 + 0.26] : [-CAB_W / 2 - 0.26, -CAB_W / 2 - 0.05], [1.85, 2.15], [2.25, 2.31], 0.02);
      // cargo box side: armored slit windows, the band, seams, ARMORED plate, tail lights, amber markers
      const xo = s > 0 ? HW : -HW;
      for (const z of [-2.2, 0.2]) box(P, "glass", s > 0 ? [xo - 0.02, xo + 0.012] : [xo - 0.012, xo + 0.02], [2.1, 2.26], [z - 0.22, z + 0.22]);
      for (const z of [-2.2, 0.2]) box(P, "steel", s > 0 ? [xo - 0.01, xo + 0.02] : [xo - 0.02, xo + 0.01], [2.06, 2.3], [z - 0.26, z + 0.26]);
      box(P, "band", s > 0 ? [xo - 0.01, xo + 0.014] : [xo - 0.014, xo + 0.01], [1.48, 1.6], [BOX_Z[0] + 0.12, BOX_Z[1] - 0.02]);
      for (const z of [-1.6, -0.1]) box(P, "seam", s > 0 ? [xo - 0.01, xo + 0.012] : [xo - 0.012, xo + 0.01], [T.floorY, T.H - 0.04], [z - 0.008, z + 0.008]);
      box(P, "tail", s > 0 ? [HW - 0.3, HW - 0.06] : [-HW + 0.06, -HW + 0.3], [1.1, 1.36], [BOX_Z[0] - 0.03, BOX_Z[0] + 0.02]);
      box(P, "amber", s > 0 ? [HW - 0.22, HW - 0.08] : [-HW + 0.08, -HW + 0.22], [T.H + 0.0, T.H + 0.05], [BOX_Z[0] + 0.05, BOX_Z[0] + 0.15]);
      box(P, "amber", s > 0 ? [HW - 0.22, HW - 0.08] : [-HW + 0.08, -HW + 0.22], [T.H + 0.0, T.H + 0.05], [BOX_Z[1] - 0.15, BOX_Z[1] - 0.05]);
      // wheel arches (dark mud flaps behind the wheels)
      box(P, "dark", s > 0 ? [HW - 0.32, HW - 0.3] : [-HW + 0.3, -HW + 0.32], [0.25, 0.75], [T.axles[0] - 0.7, T.axles[0] - 0.62]);
    }
    // windscreen
    const ws = new THREE.BufferGeometry();
    const a: P2 = [2.42, 1.5], b: P2 = [2.0, 2.42], hw = CAB_W / 2 - 0.1, o = 0.045;
    const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy), nz = dy / L, ny = -dz / L;
    const A: P2 = [a[0] + nz * o - (dz / L) * 0.05, a[1] + ny * o - (dy / L) * 0.05], B: P2 = [b[0] + nz * o + (dz / L) * 0.05, b[1] + ny * o + (dy / L) * 0.05];
    ws.setAttribute("position", new THREE.Float32BufferAttribute([-hw, A[1], A[0], hw, A[1], A[0], hw, B[1], B[0], -hw, A[1], A[0], hw, B[1], B[0], -hw, B[1], B[0]], 3));
    ws.computeVertexNormals();
    if (ws.attributes.normal.getY(0) < 0) { ws.setAttribute("position", new THREE.Float32BufferAttribute([-hw, A[1], A[0], hw, B[1], B[0], hw, A[1], A[0], -hw, A[1], A[0], -hw, B[1], B[0], hw, B[1], B[0]], 3)); ws.computeVertexNormals(); }
    add(P, "glass", ws);
    // bumpers + rear step
    box(P, "trim", [-1.2, 1.2], [0.48, 0.72], [3.05, 3.3], 0.04);
    box(P, "trim", [-1.15, 1.15], [0.55, 0.72], [BOX_Z[0] - 0.28, BOX_Z[0] + 0.05], 0.03);
    box(P, "steel", [-0.7, 0.7], [0.7, 0.73], [BOX_Z[0] - 0.26, BOX_Z[0] - 0.02]);
    box(P, "plate", [-0.26, 0.26], [0.75, 0.9], [BOX_Z[0] - 0.04, BOX_Z[0] - 0.01]);     // blank plate
    // roof: a low equipment box (no beacon)
    box(P, "trim", [-0.4, 0.4], [T.H, T.H + 0.08], [0.3, 0.9], 0.02);
    return merge(P);
  });
}
/** one rear door leaf, hinge at the origin, the leaf extending toward +x (left leaf mirrored by the caller) */
function leafGeo() {
  return memo("ten:truck:leaf", () => {
    const P: Parts = {}, w = T.doorW, y0 = T.floorY + 0.02, y1 = T.doorTop;
    box(P, "paint", [0.01, w], [y0, y1], [-0.06, 0], 0.015);
    box(P, "inside", [0.06, w - 0.05], [y0 + 0.05, y1 - 0.05], [0.0, 0.012]);
    box(P, "glass", [w * 0.35, w * 0.65], [2.2, 2.36], [-0.075, -0.05]);
    box(P, "steel", [w * 0.31, w * 0.69], [2.16, 2.4], [-0.068, -0.058]);
    box(P, "steel", [w - 0.2, w - 0.15], [1.4, 1.95], [-0.11, -0.06], 0.01);              // the long lock bar
    for (const y of [1.35, 2.0]) box(P, "steel", [w - 0.22, w - 0.13], [y, y + 0.03], [-0.1, -0.06]);
    for (const y of [1.3, 2.5]) box(P, "dark", [0.0, 0.1], [y, y + 0.12], [-0.09, -0.04], 0.01);   // hinges
    return merge(P);
  });
}
/** a tyre + steel rim, axis along x, the outer face toward +x */
function wheelGeo() {
  return memo("ten:truck:wheel", () => {
    const P: Parts = {}, R = T.R, w = 0.28, rr = 0.29;
    const prof: P2[] = [[rr, -w * 0.45], [R - 0.06, -w / 2], [R - 0.015, -w * 0.42], [R, -w * 0.2], [R, w * 0.2], [R - 0.015, w * 0.42], [R - 0.06, w / 2], [rr, w * 0.45]];
    const tyre = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 36);
    tyre.rotateZ(Math.PI / 2);
    add(P, "tyre", tyre);
    const face = new THREE.CylinderGeometry(rr, rr, 0.02, 24); face.rotateZ(Math.PI / 2); face.translate(w * 0.38, 0, 0); add(P, "rim", face);
    const hub = new THREE.CylinderGeometry(0.1, 0.12, 0.08, 16); hub.rotateZ(Math.PI / 2); hub.translate(w * 0.42, 0, 0); add(P, "trim", hub);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, n = new THREE.CylinderGeometry(0.018, 0.018, 0.05, 8);
      n.rotateZ(Math.PI / 2); n.translate(w * 0.42, Math.sin(a) * 0.14, Math.cos(a) * 0.14); add(P, "steel", n);
      const h = new THREE.BoxGeometry(0.012, 0.05, 0.07); h.rotateX(a); h.translate(w * 0.385 + 0.006, Math.sin(a + 0.4) * 0.22, Math.cos(a + 0.4) * 0.22); add(P, "dark", h);
    }
    return merge(P);
  });
}

// ---------------------------------------------------------------- materials
const armoredTex = () => memo("ten:truck:armoredTex", () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#59636d"; g.fillRect(0, 0, 1024, 160);
  g.fillStyle = "#1d2228"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 118px 'Arial Black', Impact, sans-serif";
  g.fillText("ARMORED", 512, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});
const truckMats = (color: string) => memo(`ten:truck:mats:${color}`, () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  return {
    paint: std({ color, roughness: 0.45, metalness: 0.25, envMapIntensity: 0.9 }),
    dark: std({ color: "#16181b", roughness: 0.85 }),
    trim: std({ color: "#25282c", roughness: 0.7 }),
    steel: std({ color: "#9a9ea2", roughness: 0.35, metalness: 0.85 }),
    glass: std({ color: "#161b21", roughness: 0.06, metalness: 0.2, envMapIntensity: 1.5, side: THREE.DoubleSide }),
    lamp: std({ color: "#dfe2df", roughness: 0.15, metalness: 0.3 }),
    amber: std({ color: "#c8801e", roughness: 0.3, emissive: new THREE.Color("#ff9a1c"), emissiveIntensity: 0.6 }),
    tail: std({ color: "#7a1612", roughness: 0.25, emissive: new THREE.Color("#ff2a1c"), emissiveIntensity: 0.25 }),
    band: std({ color: "#c99a34", roughness: 0.5, metalness: 0.2 }),
    seam: std({ color: "#3a4148", roughness: 0.6 }),
    plate: std({ color: "#d6d6cf", roughness: 0.55 }),
    inside: std({ color: "#2a2c2e", roughness: 0.9, side: THREE.DoubleSide }),
    floor: std({ color: "#5d6064", roughness: 0.55, metalness: 0.6 }),
    tyre: std({ color: "#1a1a1b", roughness: 0.92, side: THREE.DoubleSide }),
    rim: std({ color: "#b8b9b4", roughness: 0.4, metalness: 0.75 }),
    word: std({ map: armoredTex(), roughness: 0.5, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  } as Record<string, THREE.Material>;
});
const NO_CAST = new Set(["glass", "inside", "lamp", "amber", "tail", "plate", "word", "floor"]);

export type ArmoredTruckProps = {
  position?: V3; yaw?: number;                 // yaw in radians (0 = driving toward +z)
  doors?: number | [number, number];           // rear leaves 0..1 ([left (+x), right (-x)])
  roll?: number;                               // metres driven (wheel spin)
  pitch?: number; lift?: number; rollZ?: number; // body motion (rad, m, rad)
  color?: string; shadows?: boolean;
};
export const ArmoredTruck: React.FC<ArmoredTruckProps> = ({ position = [0, 0, 0], yaw = 0, doors = 0, roll = 0, pitch = 0, lift = 0, rollZ = 0, color = "#5a646e", shadows = true }) => {
  const B = bodyGeo(), Lf = leafGeo(), Wh = wheelGeo(), M = truckMats(color);
  const [dl, dr] = typeof doors === "number" ? [doors, doors] : doors;
  const meshes = (parts: Record<string, THREE.BufferGeometry>, tag: string) =>
    Object.entries(parts).map(([k, g]) => <mesh key={tag + k} geometry={g} material={M[k]} castShadow={shadows && !NO_CAST.has(k)} receiveShadow layers={NOINK} frustumCulled={false} />);
  const spin = roll / T.R;
  const wheels: { p: V3; flip: boolean }[] = [];
  for (const s of [1, -1]) {
    wheels.push({ p: [s * (HW - 0.2), T.R, T.axles[1]], flip: s < 0 });
    wheels.push({ p: [s * (HW - 0.2), T.R, T.axles[0]], flip: s < 0 });
    wheels.push({ p: [s * (HW - 0.5), T.R, T.axles[0]], flip: s < 0 });
  }
  // the door swing: an easy open with a little overshoot is the caller's job; here 0..1 -> 0..150 deg
  const ang = (d: number) => Math.min(1, Math.max(0, d)) * 150 * (Math.PI / 180);
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group position={[0, lift, 0]} rotation={[pitch, 0, rollZ]}>
        {meshes(B, "b")}
        {/* ARMORED on both box sides (a plate 1.2 cm proud of the panel) */}
        {[1, -1].map((s) => (
          <mesh key={`w${s}`} position={[s * (HW + 0.012), 1.86, -0.95]} rotation={[0, s * Math.PI / 2, 0]} material={M.word} layers={NOINK}>
            <planeGeometry args={[2.2, 0.34]} />
          </mesh>
        ))}
        {/* rear doors: left leaf hinged at +x, right leaf at -x, both swing outward (toward -z) */}
        <group position={[HW - 0.01, 0, T.rearZ - 0.012]} rotation={[0, -ang(dl), 0]}><group scale={[-1, 1, 1]}>{meshes(Lf, "l")}</group></group>
        <group position={[-HW + 0.01, 0, T.rearZ - 0.012]} rotation={[0, ang(dr), 0]}>{meshes(Lf, "r")}</group>
      </group>
      {wheels.map((w, i) => (
        <group key={i} position={w.p} rotation={[spin, w.flip ? Math.PI : 0, 0]}>
          {meshes(Wh, `wh${i}`)}
        </group>
      ))}
    </group>
  );
};
