// What If 07 "Black Hole" (agent C): the front yard of a suburban house ten years ago, in bright daylight - ONE set for
// the wake-up lawn, the wide yard, the walk to the window and the window two-shot. Nothing is faked: a real house wall with
// a real window opening, a small lit room behind it (bedroom desk, bed, wallpaper), and the lawn in front.
// Metres, y up. The house FACADE is the plane z = 0 facing +z (the lawn and the street are at z > 0, the room at z < 0);
// x runs along the wall. The lawn runs from the wall to the sidewalk at z ~ 7.9, the road is at z 10.6 - 19.4.
//   <Yard room? />      street (world/sleep/street.tsx, house "old" left out), facade, roof, room, driveway + old car, mailbox,
//                       kid's bike, shrubs, the sun rig (key + hemisphere + sky dome). One per shot.
//   <GrassTufts at=[x,z] />   a few clumps of tall blades round a point (the helmet in C1); static, no shimmer
//   YARD                layout constants (window rectangle, sill, glass plane, desk / kid seat, floor level ...)
//   kidSeat(), the kid's chair spot; KID_SPEC = the same person ten years younger (kid 0.5, height 0.82)
// Render-safe: geometry, textures and materials are built once per page (memo), everything else is a pure function of the props.
import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { NightStreet, skyModel } from "../sleep/street";
import { SKY_HDRI } from "../lights";
import { Sky } from "../last/sky";
import { OldCar } from "../ten/arrivalCar";
import { Bike } from "../last/bike";
import { canvasTex, std, box, rbox, cyl, plane, add, worldUV, wallWithHoles, mergeAll, Parts } from "../ten/motelKit";
import { planksTex, paperTex } from "../sleep/nightsKit";
import { YOU, YouSpec } from "../../cast/You";

type V3 = [number, number, number];
const norm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };

// ---------------------------------------------------------------- layout
export const YARD = {
  wallH: 2.7, wallT: 0.22, halfW: 4.2,
  /** the window hole in the facade (x range, y range); the glass sits at z = glassZ */
  win: { x: [-0.9, 0.9] as [number, number], y: [1.0, 2.2] as [number, number] },
  glassZ: -0.1,
  floor: 0.4,                                     // room floor level (foundation height)
  room: { x0: -2.7, x1: 2.5, z0: -4.0, z1: -0.22, H: 2.25 },
  sun: norm([0.78, 0.5, 0.46]) as V3,             // the direction TOWARD the sun (world), from the right and a little in front
  door: { x: 2.35 },
  car: { pos: [-2.25, 0, 5.0] as V3, yaw: Math.PI },
  bike: { pos: [0.15, 0, 4.5] as V3, yaw: -0.5 },
  mailbox: { pos: [-1.5, 0, 6.2] as V3 },
};
/** the kid's desk and chair (my own, world metres): he sits at KID_AT facing -x (profile to a camera in the room looking at the
 *  window), the desk top 0.74 above the floor to his front, a sheet of paper on it */
export const KID_AT: V3 = [0.25, YARD.floor, -0.98];
export const kidSeat = (): V3 => KID_AT;
export const DESK = { x: [-0.62, 0.02] as [number, number], z: [-1.5, -0.5] as [number, number], top: YARD.floor + 0.74, sheet: [-0.05, YARD.floor + 0.745, -1.0] as V3 };
/** the same person ten years younger: the channel hero's coral sweatshirt, a child's face and proportions */
export const KID_SPEC: YouSpec = { ...YOU, kid: 0.5, height: 0.82, build: 0.92 };

// ---------------------------------------------------------------- textures
const sidingTex = () => canvasTex("yard:siding", 256, 256, (g) => {
  const r = rng(5);
  g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 256, 256);
  const bh = 256 / 6;
  for (let i = 0; i < 6; i++) {
    const y = i * bh, gr = g.createLinearGradient(0, y, 0, y + bh);
    gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.78, "#f0f0f0"); gr.addColorStop(0.9, "#d4d4d4"); gr.addColorStop(1, "#b8b8b8");
    g.fillStyle = gr; g.fillRect(0, y, 256, bh);
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.025})`; g.fillRect(r() * 256, r() * 256, 18 + r() * 40, 1); }
}, [1 / 1.0, 1 / 1.0]);
const shingleTex = () => canvasTex("yard:shingle", 256, 256, (g) => {
  const r = rng(9);
  g.fillStyle = "#f0f0f0"; g.fillRect(0, 0, 256, 256);
  const rows = 6, rh = 256 / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * rh, off = (i % 2) * 22;
    for (let x = -off; x < 256; x += 44) { const v = 214 + Math.floor(r() * 30); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 1, y + 1, 42, rh - 2); }
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, y + rh - 3, 256, 3);
  }
}, [1 / 1.1, 1 / 1.1]);
const slabTex = () => canvasTex("yard:slab", 256, 256, (g) => {
  const r = rng(3);
  g.fillStyle = "#cfcdc6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) { const v = 190 + Math.floor(r() * 40); g.fillStyle = `rgba(${v},${v},${v - 4},0.35)`; g.fillRect(r() * 256, r() * 256, 2 + r() * 6, 2 + r() * 6); }
  g.fillStyle = "rgba(70,68,62,0.5)"; g.fillRect(0, 0, 256, 3); g.fillRect(0, 0, 3, 256);
}, [1 / 1.5, 1 / 1.5]);
/** the window glass: nearly clear, with two soft diagonal sky reflections (additive, so the room stays readable) */
const glassTex = () => canvasTex("yard:glass", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const band = (x0: number, w: number, a: number) => {
    g.save(); g.translate(x0, 0); g.transform(1, 0, -0.55, 1, 0, 0);
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, 256); g.restore();
  };
  band(150, 46, 0.5); band(205, 16, 0.4);
}, [1, 1]);

// ---------------------------------------------------------------- the house (static parts merged per material)
const mats = () => memo("yard:mats", () => ({
  siding: new THREE.MeshStandardMaterial({ map: sidingTex(), color: "#e9d49c", roughness: 0.9 }),
  gable: new THREE.MeshStandardMaterial({ map: sidingTex(), color: "#e9d49c", roughness: 0.9, side: THREE.DoubleSide }),
  roof: new THREE.MeshStandardMaterial({ map: shingleTex(), color: "#6a5d56", roughness: 0.95 }),
  trim: std("#fbf6ea", 0.7),
  found: std("#a29f97", 0.95),
  door: std("#2f8a83", 0.6),
  garage: std("#f1ecde", 0.8),
  floor: new THREE.MeshStandardMaterial({ map: planksTex("yard", [196, 140, 86], 4), roughness: 0.6 }),
  paper: new THREE.MeshStandardMaterial({ map: paperTex("yard", "#f2dc9a", "#e0b85c", 6), roughness: 0.95 }),
  ceil: std("#fbf8ee", 0.95),
  rug: std("#2f8a83", 0.95),
  rug2: std("#f3e8d0", 0.95),
  bed: std("#e2704f", 0.7),
  bedw: std("#fbf6ec", 0.8),
  wood: std("#a8743e", 0.55),
  woodD: std("#6a4426", 0.6),
  curtain: std("#f3b9a0", 0.9),
  concrete: new THREE.MeshStandardMaterial({ map: slabTex(), color: "#d8d6d0", roughness: 0.95 }),
  pole: std("#4a4f55", 0.5, 0.2),
  mail: std("#3d6f9c", 0.55, 0.15),
  flag: std("#d6482f", 0.6),
  bush: std("#4f7a3a", 1),
  paperW: std("#fbf8ef", 0.85),
  chair: std("#d8643c", 0.6),
  poster: std("#6aa9c4", 0.9),
  poster2: std("#e2704f", 0.9),
} as Record<string, THREE.Material>));

const slab = (P: Parts, k: string, g: THREE.BufferGeometry, tile = 1) => add(P, k, worldUV(g, tile));
const tilted = (w: number, h: number, d: number, c: V3, rotX: number) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateX(rotX); g.translate(...c);
  return g;
};

function houseParts(): Parts {
  const P: Parts = {};
  const { wallH: H, wallT: T, halfW: HW, win, floor: FL, room: R } = YARD;
  // ---- the facade with the window hole
  wallWithHoles(P, "siding", "z", [-T, 0], [-HW, HW], H, [{ a: win.x, y: win.y }], 1);
  box(P, "found", [-HW - 0.03, HW + 0.03], [0, FL], [-T, 0.035]);                       // foundation strip
  // side walls, back wall (closed hull; only the front room is furnished)
  box(P, "siding", [-HW - 0.2, -HW], [0, H], [-6.8, 0], 1); box(P, "siding", [HW, HW + 0.2], [0, H], [-6.8, 0], 1);
  box(P, "siding", [-HW, HW], [0, H], [-6.8, -6.6], 1);
  // ---- window trim outside: four boards, a sill, and a sash frame round the glass
  const wx = win.x, wy = win.y, tw = 0.1;
  box(P, "trim", [wx[0] - tw, wx[0]], [wy[0] - 0.02, wy[1] + tw], [0, 0.045]);
  box(P, "trim", [wx[1], wx[1] + tw], [wy[0] - 0.02, wy[1] + tw], [0, 0.045]);
  box(P, "trim", [wx[0] - tw, wx[1] + tw], [wy[1], wy[1] + tw], [0, 0.045]);
  box(P, "trim", [wx[0] - tw - 0.08, wx[1] + tw + 0.08], [wy[0] - 0.07, wy[0]], [-0.06, 0.15]);   // the sill
  const gz = YARD.glassZ, sw = 0.05;
  box(P, "trim", [wx[0], wx[1]], [wy[0], wy[0] + sw], [gz - 0.025, gz + 0.025]); box(P, "trim", [wx[0], wx[1]], [wy[1] - sw, wy[1]], [gz - 0.025, gz + 0.025]);
  box(P, "trim", [wx[0], wx[0] + sw], [wy[0], wy[1]], [gz - 0.025, gz + 0.025]); box(P, "trim", [wx[1] - sw, wx[1]], [wy[0], wy[1]], [gz - 0.025, gz + 0.025]);
  box(P, "trim", [wx[0] - tw - 0.06, wx[1] + tw + 0.06], [wy[0] - 0.09, wy[0] - 0.07], [-0.02, 0.1]);   // sill apron
  // ---- front door (teal) with a small window, two steps; a garage door on the left
  const dx = YARD.door.x;
  box(P, "trim", [dx - 0.58, dx + 0.58], [FL, 2.4], [0, 0.04]); box(P, "door", [dx - 0.46, dx + 0.46], [FL + 0.02, 2.3], [0.04, 0.075]);
  box(P, "trim", [dx - 0.32, dx + 0.32], [1.52, 2.1], [0.075, 0.09]);
  box(P, "garage", [dx - 0.28, dx + 0.28], [1.56, 2.06], [0.09, 0.105]);
  cyl(P, "trim", [dx - 0.34, 1.12, 0.075], 0.032, 0.032, 0.05, 12, [Math.PI / 2, 0, 0]);
  box(P, "concrete", [dx - 0.85, dx + 0.85], [0, 0.4], [0.035, 0.7]); box(P, "concrete", [dx - 0.95, dx + 0.95], [0, 0.2], [0.7, 1.3]);
  box(P, "trim", [-3.95, -1.45], [FL + 0.02, 2.3], [0, 0.05]);
  for (let i = 0; i < 4; i++) box(P, "garage", [-3.88, -1.52], [FL + 0.1 + i * 0.47, FL + 0.1 + i * 0.47 + 0.42], [0.05, 0.09]);
  // ---- roof: two slabs (25.9 deg), gable triangles
  const ang = Math.atan(1.65 / 3.4);
  slab(P, "roof", tilted(HW * 2 + 0.9, 0.12, 4.39, [0, 3.39, -1.425], ang), 1);
  slab(P, "roof", tilted(HW * 2 + 0.9, 0.12, 4.39, [0, 3.39, -5.375], -ang), 1);
  box(P, "trim", [-HW - 0.45, HW + 0.45], [4.33, 4.43], [-3.5, -3.3]);
  for (const sx of [-HW - 0.01, HW + 0.01]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([sx, H, 0, sx, H, -6.8, sx, 4.35, -3.4], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0], 3));
    add(P, "gable", worldUV(g, 1));
  }
  // ---- the room behind the window (floor, ceiling, wallpaper, trim)
  box(P, "floor", [R.x0, R.x1], [FL - 0.06, FL], [R.z0, R.z1], 1);
  box(P, "ceil", [R.x0, R.x1], [R.H + FL, R.H + FL + 0.05], [R.z0, R.z1], 1);
  box(P, "paper", [R.x0 - 0.1, R.x0], [FL, R.H + FL], [R.z0 - 0.1, R.z1], 1);
  box(P, "paper", [R.x1, R.x1 + 0.1], [FL, R.H + FL], [R.z0 - 0.1, R.z1], 1);
  box(P, "paper", [R.x0, R.x1], [FL, R.H + FL], [R.z0 - 0.1, R.z0], 1);
  box(P, "trim", [R.x0, R.x1], [FL, FL + 0.1], [R.z0, R.z0 + 0.02]); box(P, "trim", [R.x0, R.x0 + 0.02], [FL, FL + 0.1], [R.z0, R.z1]); box(P, "trim", [R.x1 - 0.02, R.x1], [FL, FL + 0.1], [R.z0, R.z1]);
  // inside face of the facade wall: wallpaper over the siding (offset 1 cm, no coplanar faces)
  wallWithHoles(P, "paper", "z", [-T - 0.01, -T], [R.x0, R.x1], R.H + FL, [{ a: win.x, y: win.y }], 1);
  // inside window casing + sill
  box(P, "trim", [wx[0] - 0.07, wx[0] - 0.005], [wy[0] - 0.03, wy[1] + 0.07], [-T - 0.045, -T]);
  box(P, "trim", [wx[1] + 0.005, wx[1] + 0.07], [wy[0] - 0.03, wy[1] + 0.07], [-T - 0.045, -T]);
  box(P, "trim", [wx[0] - 0.07, wx[1] + 0.07], [wy[1], wy[1] + 0.07], [-T - 0.045, -T]);
  box(P, "trim", [wx[0] - 0.1, wx[1] + 0.1], [wy[0] - 0.035, wy[0]], [-T - 0.12, -T + 0.02]);
  // curtains: two soft panels pulled to the sides
  rbox(P, "curtain", [wx[0] + 0.1, (wy[0] + wy[1]) / 2 + 0.12, -T - 0.12], [0.2, wy[1] - wy[0] + 0.4, 0.07], 0.03);
  rbox(P, "curtain", [wx[1] - 0.1, (wy[0] + wy[1]) / 2 + 0.12, -T - 0.12], [0.2, wy[1] - wy[0] + 0.4, 0.07], 0.03);
  box(P, "woodD", [wx[0] - 0.12, wx[1] + 0.12], [wy[1] + 0.2, wy[1] + 0.225], [-T - 0.17, -T - 0.12]);
  // a bed along the left wall, a rug, a bookshelf + posters on the back wall (the kid's room)
  rbox(P, "wood", [R.x0 + 0.5, FL + 0.18, -2.7], [0.95, 0.36, 2.0], 0.04);
  rbox(P, "bed", [R.x0 + 0.5, FL + 0.4, -2.55], [0.9, 0.12, 1.7], 0.05);
  rbox(P, "bedw", [R.x0 + 0.5, FL + 0.47, -3.55], [0.7, 0.1, 0.35], 0.05);
  box(P, "rug", [-1.0, 1.4], [FL, FL + 0.012], [-3.5, -2.1], 1); box(P, "rug2", [-0.8, 1.2], [FL + 0.003, FL + 0.016], [-3.3, -2.3], 1);
  box(P, "wood", [0.6, 1.9], [FL, FL + 1.5], [R.z0, R.z0 + 0.28]);
  for (let i = 0; i < 4; i++) { box(P, "woodD", [0.64, 1.86], [FL + 0.34 * i + 0.3, FL + 0.34 * i + 0.34], [R.z0 + 0.01, R.z0 + 0.3]); }
  const bk = ["#e2704f", "#2f8a83", "#dda13a", "#5e80a6", "#f8efda", "#a8432e"];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    const h = 0.2 + 0.05 * ((i * 7 + r * 3) % 4), w = 0.1 + 0.02 * ((i + r) % 3);
    rbox(P, `bk${(i + r * 2) % 6}`, [0.78 + i * 0.19, FL + 0.34 * r + 0.34 + h / 2, R.z0 + 0.15], [w, h, 0.2], 0.01);
  }
  plane(P, "poster", [-1.6, FL + 1.55, R.z0 + 0.012], 0.7, 0.9, [0, 0, 0]);
  plane(P, "poster2", [-0.5, FL + 1.65, R.z0 + 0.012], 0.55, 0.7, [0, 0, 0]);
  // ---- the kid's desk, chair and paper
  const D = DESK, topY = D.top, fl = FL;
  box(P, "wood", [D.x[0], D.x[1]], [topY - 0.04, topY], [D.z[0], D.z[1]]);
  for (const x of [D.x[0] + 0.03, D.x[1] - 0.05]) for (const z of [D.z[0] + 0.03, D.z[1] - 0.05]) box(P, "woodD", [x, x + 0.04], [fl, topY - 0.04], [z, z + 0.04]);
  box(P, "woodD", [D.x[0] + 0.03, D.x[0] + 0.05], [fl + 0.3, topY - 0.04], [D.z[0] + 0.03, D.z[1] - 0.03]);
  rbox(P, "paperW", [D.sheet[0], topY + 0.004, D.sheet[2]], [0.26, 0.006, 0.34], 0.002);
  rbox(P, "bk1", [D.x[0] + 0.12, topY + 0.04, D.z[0] + 0.15], [0.2, 0.07, 0.15], 0.01); rbox(P, "bk0", [D.x[0] + 0.12, topY + 0.095, D.z[0] + 0.15], [0.18, 0.04, 0.14], 0.01);
  const kx = KID_AT[0], kz = KID_AT[2];
  rbox(P, "chair", [kx, fl + 0.46, kz], [0.44, 0.04, 0.44], 0.015);
  rbox(P, "chair", [kx + 0.21, fl + 0.74, kz], [0.04, 0.4, 0.44], 0.015);
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(P, "woodD", [kx + dx - 0.02, kx + dx + 0.02], [fl, fl + 0.44], [kz + dz - 0.02, kz + dz + 0.02]);
  // ---- driveway slab (left, to the car), a path to the door, shrubs
  box(P, "concrete", [-4.1, -1.35], [0, 0.04], [0.035, 10.45]);
  box(P, "concrete", [YARD.door.x - 0.5, YARD.door.x + 0.5], [0, 0.03], [1.3, 7.9]);
  return P;
}
const bookMats = () => memo("yard:bookmats", () => Object.fromEntries(["#e2704f", "#2f8a83", "#dda13a", "#5e80a6", "#f8efda", "#a8432e"].map((c, i) => [`bk${i}`, std(c, 0.8)])));
const shrubGeo = () => memo("yard:shrub", () => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 2);
  g.deleteAttribute("uv");
  const r = rng(12), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const k = 0.85 + r() * 0.25; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  g.computeVertexNormals();
  return g;
});

const House: React.FC<{ glass: number; rightShrubs: boolean }> = ({ glass, rightShrubs }) => {
  const M = { ...mats(), ...bookMats() };
  const parts = memo("yard:parts", () => Object.entries(houseParts()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]));
  const noCast = ["floor", "ceil", "paper", "rug", "rug2", "poster", "poster2"];
  return (
    <group>
      {parts.map(([k, g]) => <mesh key={k} geometry={g} material={M[k] ?? M.trim} castShadow={!noCast.includes(k)} receiveShadow layers={NOINK} frustumCulled={false} />)}
      {/* the glass: one clear pane with soft sky reflections (additive: nothing darkens the room) */}
      <mesh position={[(YARD.win.x[0] + YARD.win.x[1]) / 2, (YARD.win.y[0] + YARD.win.y[1]) / 2, YARD.glassZ]} layers={NOINK} renderOrder={5}>
        <planeGeometry args={[YARD.win.x[1] - YARD.win.x[0] - 0.1, YARD.win.y[1] - YARD.win.y[0] - 0.1]} />
        <meshBasicMaterial map={glassTex()} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={glass} toneMapped={false} />
      </mesh>
      {/* shrubs along the foundation */}
      {([[-1.9, 0.42, 0.55], [-2.55, 0.5, 0.6], [1.75, 0.4, 0.5], [3.7, 0.45, 0.55], [-4.35, 0.4, 0.5]] as [number, number, number][]).filter(([x]) => rightShrubs || x < 1).map(([x, r, z], i) => (
        <mesh key={i} geometry={shrubGeo()} material={M.bush} position={[x, r * 0.8, z]} scale={[r * 1.15, r * 0.85, r * 0.9]} castShadow receiveShadow layers={NOINK} />
      ))}
    </group>
  );
};

/** the kid's desk set and the room light (the sun through the window plus a warm lamp, no shadow cost) */
const Room: React.FC<{ lamp: number }> = ({ lamp }) => (
  <group>
    <pointLight position={[0.2, YARD.floor + 2.2, -1.6]} color="#ffe2b0" intensity={9 * lamp} distance={7} decay={1.6} />
    <pointLight position={[0.9, YARD.floor + 1.4, -0.7]} color="#fff1d6" intensity={3 * lamp} distance={4} decay={1.8} />
  </group>
);

// ---------------------------------------------------------------- outdoor props
const Mailbox: React.FC<{ position: V3; rotY?: number }> = ({ position, rotY = 0 }) => {
  const M = mats();
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh material={M.pole} position={[0, 0.5, 0]} castShadow layers={NOINK}><boxGeometry args={[0.08, 1.0, 0.08]} /></mesh>
      <mesh material={M.mail} position={[0, 1.1, 0.04]} castShadow layers={NOINK}><boxGeometry args={[0.2, 0.2, 0.52]} /></mesh>
      <mesh material={M.mail} position={[0, 1.2, 0.04]} rotation={[Math.PI / 2, 0, 0]} castShadow layers={NOINK}><cylinderGeometry args={[0.1, 0.1, 0.52, 14, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
      <mesh material={M.flag} position={[0.13, 1.18, 0.12]} castShadow layers={NOINK}><boxGeometry args={[0.025, 0.14, 0.03]} /></mesh>
    </group>
  );
};

/** the grass tufts: short clumps of curved blades (two triangles each), vertex-coloured dark root -> light tip; static */
const tuftGeo = (n: number, radius: number, seed: number, hole: number) => memo(`yard:tufts:${n}:${radius}:${seed}:${hole}`, () => {
  const r = rng(seed), pos: number[] = [], col: number[] = [];
  const c0 = new THREE.Color("#44702d"), c1 = new THREE.Color("#9ec24e"), tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = hole + Math.sqrt(r()) * (radius - hole), cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    const m = 5 + Math.floor(r() * 4);
    const under = hole > 0 && Math.abs(cx) < 0.52 && cz > -0.1;      // the lying body is here: no blades through the suit
    for (let j = 0; j < m; j++) {
      const ba = r() * Math.PI * 2, h = 0.1 + r() * 0.18, w = 0.012 + r() * 0.01, bend = 0.04 + r() * 0.07, lean = r() * 0.05;
      const dx = Math.cos(ba), dz = Math.sin(ba), px = -dz, pz = dx;
      const bx = cx + (r() - 0.5) * 0.08, bz = cz + (r() - 0.5) * 0.08;
      const P = (t: number, s: number): [number, number, number] => [bx + dx * (lean * t + bend * t * t) + px * s * w * (1 - t), 0.002 + h * t, bz + dz * (lean * t + bend * t * t) + pz * s * w * (1 - t)];
      const q = [P(0, -1), P(0, 1), P(0.55, -1), P(0.55, 1), P(1, 0)];
      const tri = [[0, 1, 2], [1, 3, 2], [2, 3, 4]];
      const tv = [0, 0, 0.55, 0.55, 1];
      const shade = 0.85 + r() * 0.3;
      if (!under) for (const t3 of tri) for (const k of t3) { pos.push(...q[k]); tmp.copy(c0).lerp(c1, tv[k]).multiplyScalar(shade); col.push(tmp.r, tmp.g, tmp.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  for (let i = 0; i < g.attributes.normal.count; i++) { const n = g.attributes.normal as THREE.BufferAttribute; n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3); }
  return g;
});
export const GrassTufts: React.FC<{ at: [number, number]; n?: number; radius?: number; seed?: number; hole?: number }> = ({ at, n = 16, radius = 0.95, seed = 3, hole = 0 }) => {
  const mat = memo("yard:tuftmat", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  return <mesh geometry={tuftGeo(n, radius, seed, hole)} material={mat} position={[at[0], 0, at[1]]} castShadow receiveShadow layers={NOINK} frustumCulled={false} />;
};

// ---------------------------------------------------------------- the rig
const StreetLook: React.FC<{ target: V3; shadow: number; sun: V3 }> = ({ target, shadow, sun }) => {
  const m = skyModel(1);
  return (
    <>
      <LookRig look="day" background={false} sunWorld={sun} target={target} shadowSize={shadow} shadows keyColor="#fff1d8" keyI={3.4}
        sky={m.hemi.sky} ground="#a39e74" fillI={1.7} fog={[m.fog, 90, 900]} envI={0.03 + 0.4 * m.day} />
      <HDRI path={SKY_HDRI} intensity={0.03 + 0.4 * m.day} rotation={30} />
      <Sky state={{ ...m.state, sunDir: sun }} starScale={0} />
    </>
  );
};

export const Yard: React.FC<{ lamp?: number; target?: V3; shadow?: number; car?: boolean; props?: boolean; sun?: V3; glass?: number; rightShrubs?: boolean }> = ({ lamp = 1, target = [0, 1, 2], shadow = 10, car = true, props = true, sun = YARD.sun, glass = 0.2, rightShrubs = true }) => (
  <>
    <StreetLook target={target} shadow={shadow} sun={norm(sun)} />
    <NightStreet sky={1} at="old" rig={false} cars={false} />
    <House glass={glass} rightShrubs={rightShrubs} />
    <Room lamp={lamp} />
    {car ? <OldCar kind="sedan" color="#c9a86e" position={YARD.car.pos} yaw={YARD.car.yaw} dust={0.3} seed={5} /> : null}
    {props ? (
      <>
        <Mailbox position={YARD.mailbox.pos} rotY={0.2} />
        <group position={YARD.bike.pos} rotation={[0, YARD.bike.yaw, 0]} scale={0.82}>
          <Bike state={{ pos: [0, 0, 0], yaw: 0, lean: 0.2, steer: 0.5, wheel: 0, crank: 0.9 }} color="#3e7fb0" />
        </group>
      </>
    ) : null}
  </>
);
