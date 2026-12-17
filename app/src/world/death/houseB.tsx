// What If 10 "Faked Death" (agent B): THE HOUSE FRONT with the gate and the keypad: one set for s2a (sunny morning) and s6a-d (golden evening).
// World frame: y up; the front door at x = -0.9, the facade is the plane z = 0 (the house behind it, z < 0), the street at z ~ 11..24 (+z toward the
// camera side). The court (driveway, steps, lawn, shrubs, a parked sedan) lies between the facade and the gate line z = 5; the gate (a dark sliding
// leaf, closed over x [2.2, 7.8]) sits between two lamp pillars (x = 1.95 and 8.05); outside it, on the street side, stands the KEYPAD post
// (KEYPOST) with its face toward +z.
//   <HouseFront evening gate />         the architecture, ground, street, trees, far neighbours (static; `gate` 0 closed .. 1 open slides the leaf)
//   <HouseRig mode="day"|"eve" target /> sun + sky + hdri (a sky dome with the matching sun)
//   <KeypadPost pressed lamp />          the post with a lit keypad: digits drawn in the world, `pressed` = digits lit now, lamp "red" | "green"
export const STEP = { y: [0.15, 0.3, 0.45] as const };
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { canvasTexture } from "../../engine/texcache";
import { Sky, SKY, SkyState, mixSky, sunAt } from "../last/sky";
import { Car } from "../last/cars";
import { BackTrees, TreeI } from "../ten/backdropTrees";
import { memo, rng } from "../util";
import { SANS, useTownFonts } from "../ten/townKit";
import { ENV_DAY } from "../ten/street";
import { Parts, V3, PartsB, add, box, cyl, rbox, std, canvasTex, ybox, lerp } from "./kitB";

export const DOOR_X = -0.9;
export const KEYPOST: V3 = [4.2, 0, 6.6];            // the post's base, on the street side of the gate leaf; the keypad faces +z (the street)
const GATE_Z = 4.7;                                    // the leaf's z (behind the wall line z = 5)

/** a gable roof (prism) over the box x z, eaves at y0, ridge at y0 + h; ridge along x (along = "x") or z */
export function gable(P: Parts, k: string, x: [number, number], z: [number, number], y0: number, h: number, along: "x" | "z") {
  const g = new THREE.BufferGeometry();
  const [x0, x1] = x, [z0, z1] = z, ym = y0 + h;
  const V: number[][] = along === "x"
    ? [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, ym, (z0 + z1) / 2], [x1, ym, (z0 + z1) / 2]]
    : [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [(x0 + x1) / 2, ym, z0], [(x0 + x1) / 2, ym, z1]];
  const T = along === "x"
    ? [[0, 1, 5], [0, 5, 4], [3, 4, 5], [3, 5, 2], [0, 4, 3], [1, 2, 5]]
    : [[0, 1, 4], [3, 5, 2], [1, 2, 5], [1, 5, 4], [0, 4, 5], [0, 5, 3]];
  const pos: number[] = [];
  for (const t of T) for (const i of t) pos.push(...V[i]);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const uv: number[] = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], pos[i + 1] + pos[i + 2]);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  add(P, k, g);
}

// ---------------------------------------------------------------- textures
const slatTex = () => canvasTex("death:slat", 512, 512, (g) => {
  const r = rng(5);
  for (let i = 0; i < 16; i++) { const v = 96 + r() * 26; g.fillStyle = `rgb(${v + 30},${v - 4},${v - 40})`; g.fillRect(i * 32, 0, 30, 512); g.fillStyle = "rgba(30,15,6,0.5)"; g.fillRect(i * 32 + 30, 0, 2, 512); }
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(40,20,8,${0.05 * r()})`; g.fillRect(r() * 512, r() * 512, 1.5, 18 + 30 * r()); }
}, [1 / 1.6, 1 / 1.6]);
const garageTex = () => canvasTex("death:garage", 512, 512, (g) => {
  g.fillStyle = "#6a7078"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) { g.fillStyle = "#7a8088"; g.fillRect(0, i * 128 + 6, 512, 116); g.fillStyle = "#4a4f56"; g.fillRect(0, i * 128, 512, 6); for (let j = 0; j < 4; j++) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(14 + j * 124, i * 128 + 22, 100, 84); } }
}, [1 / 5.2, 1 / 2.5]);
const gateTex = () => canvasTex("death:gate", 256, 256, (g) => {
  g.fillStyle = "#23262b"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12; i++) { g.fillStyle = "#33373e"; g.fillRect(0, i * 21 + 2, 256, 17); g.fillStyle = "#0f1114"; g.fillRect(0, i * 21 + 19, 256, 4); }
}, [1 / 5.2, 1 / 1.7]);
const pavingTex = () => canvasTex("death:paving", 512, 512, (g) => {
  g.fillStyle = "#b8b4aa"; g.fillRect(0, 0, 512, 512);
  const r = rng(2);
  for (let k = 0; k < 7000; k++) { const v = 150 + r() * 70; g.fillStyle = `rgba(${v},${v - 4},${v - 12},0.35)`; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  g.fillStyle = "rgba(60,58,54,0.55)"; g.fillRect(0, 254, 512, 4); g.fillRect(254, 0, 4, 512);
}, [1 / 3, 1 / 3]);
const courtTex = () => canvasTex("death:court", 512, 512, (g) => {
  g.fillStyle = "#8d8472"; g.fillRect(0, 0, 512, 512);
  const r = rng(4);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 176 + r() * 30; g.fillStyle = `rgb(${v},${v - 8},${v - 24})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(90,80,60,${0.08 * r()})`; g.fillRect(r() * 512, r() * 512, 3, 3); }
}, [1 / 3.2, 1 / 3.2]);
const laneTex = () => canvasTex("death:lane", 64, 64, (g) => { g.fillStyle = "#e8dfa0"; g.fillRect(0, 0, 64, 64); });

// ---------------------------------------------------------------- geometry
function buildHouse(): Parts {
  const P: Parts = {};
  const FZ = 0;
  // ---- ground, drive, street
  box(P, "grass", [-70, 70], [-0.4, 0], [-70, 9.5], 1);
  box(P, "paving", [1.6, 6.8], [0, 0.03], [-0.2, 9.5], 1);                       // the drive
  box(P, "paving", [-70, 70], [0, 0.03], [9.5, 11.3], 1);                         // the sidewalk
  box(P, "curb", [-70, 70], [-0.02, 0.13], [11.3, 11.55], 1);
  box(P, "road", [-70, 70], [-0.4, -0.02], [11.55, 25], 1);
  for (let x = -60; x < 60; x += 6) box(P, "lane", [x, x + 3], [-0.02, -0.012], [17.9, 18.05]);
  box(P, "curb", [-70, 70], [-0.02, 0.13], [25, 25.25], 1);
  box(P, "paving", [-70, 70], [0, 0.03], [25.25, 27], 1);
  box(P, "grass", [-70, 70], [-0.4, 0], [27, 90], 1);
  box(P, "court", [-4.2, 10.2], [0, 0.03], [0, 4.9], 1);                          // the paved court in front of the house
  box(P, "court", [-9.5, -4.2], [0, 0.03], [0, 1.2], 1);
  // ---- the house: ground floor, upper floor, roofs
  box(P, "stucco", [-9.5, -2.4], [0, 3.2], [-9, FZ], 1);                           // living block (left of the porch)
  box(P, "stucco", [0.6, 1.6], [0, 3.2], [-9, FZ], 1);                              // right of the porch
  box(P, "stucco", [-2.4, 0.6], [0, 3.2], [-9, -0.9], 1);                          // behind the porch (the door wall)
  box(P, "dark", [1.6, 6.8], [2.5, 3.2], [-9, FZ], 1);                              // lintel over the garage door
  box(P, "stucco", [6.8, 10.2], [0, 3.2], [-9, FZ], 1);
  box(P, "garage", [1.6, 6.8], [0, 2.5], [-0.32, -0.12], 1);                      // the sectional door, recessed
  box(P, "stucco", [1.6, 6.8], [0, 2.5], [-9, -0.32], 1);
  box(P, "roof", [-9.9, 10.6], [3.2, 3.36], [-9.4, 0.45], 1);                       // the ground roof slab
  // the upper block overhangs the porch (z to 1.2) and carries the dark timber cladding on the left
  box(P, "wood", [-7.6, -1.2], [3.36, 6.3], [-9, 1.2], 1);
  box(P, "stucco", [-1.2, 4.6], [3.36, 6.3], [-9, 1.2], 1);
  box(P, "roof", [-8.2, 5.2], [6.3, 6.5], [-9.4, 1.9], 1);
  box(P, "dark", [-8.2, 5.2], [6.5, 6.62], [-9.4, 1.9], 1);                         // the parapet edge
  box(P, "dark", [-8.2, 5.2], [6.3, 6.34], [1.6, 1.9], 1);
  // door, frames, porch details
  box(P, "porchfloor", [-2.4, 0.6], [0, 0.45], [-0.9, 0], 1);
  box(P, "porchfloor", [-2.1, 0.3], [0, 0.3], [0, 0.4], 1); box(P, "porchfloor", [-2.1, 0.3], [0, 0.15], [0.4, 0.8], 1);
  box(P, "door", [DOOR_X - 0.55, DOOR_X + 0.55], [0.45, 2.55], [-0.94, -0.88], 1);
  box(P, "dark", [DOOR_X - 0.62, DOOR_X + 0.62], [2.55, 2.65], [-0.96, -0.86], 1);
  box(P, "dark", [DOOR_X - 0.62, DOOR_X - 0.55], [0.45, 2.55], [-0.96, -0.86], 1); box(P, "dark", [DOOR_X + 0.55, DOOR_X + 0.62], [0.45, 2.55], [-0.96, -0.86], 1);
  box(P, "metal", [DOOR_X + 0.38, DOOR_X + 0.42], [1.35, 1.95], [-0.865, -0.84], 1);      // the long pull handle
  box(P, "mat", [DOOR_X - 0.6, DOOR_X + 0.6], [0.45, 0.47], [-0.45, 0.05], 1);
  for (const x of [-2.2, 0.4]) box(P, "dark", [x - 0.05, x + 0.05], [0.45, 3.2], [-0.15, -0.05], 1);   // porch posts
  // windows: dark frames + glass panes (glass drawn emissive in the evening)
  const win = (x0: number, x1: number, y0: number, y1: number, z: number, mu = 0) => {
    box(P, "dark", [x0 - 0.06, x1 + 0.06], [y0 - 0.06, y0], [z - 0.06, z + 0.04], 1); box(P, "dark", [x0 - 0.06, x1 + 0.06], [y1, y1 + 0.06], [z - 0.06, z + 0.04], 1);
    box(P, "dark", [x0 - 0.06, x0], [y0, y1], [z - 0.06, z + 0.04], 1); box(P, "dark", [x1, x1 + 0.06], [y0, y1], [z - 0.06, z + 0.04], 1);
    for (let i = 1; i <= mu; i++) { const x = x0 + ((x1 - x0) * i) / (mu + 1); box(P, "dark", [x - 0.03, x + 0.03], [y0, y1], [z - 0.05, z + 0.03], 1); }
    box(P, "glass", [x0, x1], [y0, y1], [z - 0.02, z - 0.015], 1);
    box(P, "sill", [x0 - 0.1, x1 + 0.1], [y0 - 0.1, y0 - 0.06], [z - 0.02, z + 0.16], 1);
  };
  win(-8.7, -3.4, 0.5, 2.85, FZ, 2); win(-3.0, -2.5, 0.5, 2.85, FZ, 0);
  win(4.4, 4.9, 0.0 + 3.7, 5.6, 1.2, 0);                                          // (upper small slit)
  win(-7.0, -1.8, 3.95, 5.5, 1.2, 3);                                              // the upper ribbon window (in the wood)
  win(0.0, 3.8, 4.0, 5.4, 1.2, 1);                                                 // the upper window above the porch (in the stucco)
  win(8.4, 9.8, 0.7, 2.4, FZ, 0);                                                  // a small window at the right end
  // the lanterns by the door
  for (const x of [DOOR_X - 0.9, DOOR_X + 0.9]) { box(P, "dark", [x - 0.05, x + 0.05], [1.9, 2.3], [-0.9, -0.83], 1); box(P, "lamp", [x - 0.04, x + 0.04], [1.97, 2.22], [-0.83, -0.78], 1); }
  // ---- the gate line z = 5: pillars, low wall, hedge, the gate rail and leaf (the leaf is a separate moving mesh)
  for (const x of [1.3, 7.1]) {
    box(P, "pillar", [x - 0.3, x + 0.3], [0, 1.75], [4.7, 5.3], 1);
    box(P, "cap", [x - 0.36, x + 0.36], [1.75, 1.83], [4.64, 5.36], 1);
    box(P, "lamp", [x - 0.14, x + 0.14], [1.83, 2.1], [4.86, 5.14], 1);
    box(P, "cap", [x - 0.2, x + 0.2], [2.1, 2.16], [4.8, 5.2], 1);
  }
  box(P, "wall", [-16, 1.0], [0, 0.6], [4.9, 5.1], 1); box(P, "cap", [-16, 1.0], [0.6, 0.65], [4.85, 5.15], 1);
  box(P, "wall", [7.4, 18], [0, 0.6], [4.9, 5.1], 1); box(P, "cap", [7.4, 18], [0.6, 0.65], [4.85, 5.15], 1);
  box(P, "track", [1.6, 14], [0, 0.04], [GATE_Z - 0.05, GATE_Z + 0.05], 1);
  // ---- the keypad post: a steel post, a plate on top, a small roof lip, a green lamp is on the plate (in the keypad texture)
  const [kx, , kz] = KEYPOST;
  box(P, "steel", [kx - 0.06, kx + 0.06], [0, 1.08], [kz - 0.06, kz + 0.06], 1);
  box(P, "steel", [kx - 0.1, kx + 0.1], [0, 0.04], [kz - 0.1, kz + 0.1], 1);
  // ---- the mailbox, bins, planters, shrubs, a bench
  box(P, "wall", [10.8, 11.4], [0, 1.0], [8.2, 8.5], 1); box(P, "dark", [10.8, 11.4], [1.0, 1.28], [8.15, 8.55], 1);
  for (const [x, z] of [[8.6, -0.5], [9.15, -0.45]]) cyl(P, "bin", [x, 0, z], 0.28, 0.32, 0.95, 14);
  for (const [x, z, r] of [[-5.8, 0.55, 0.5], [-4.6, 0.6, 0.42], [-8.0, 0.55, 0.45], [-3.0, 0.55, 0.36], [2.0, 0.5, 0.4], [6.3, 0.45, 0.35], [9.0, 0.5, 0.38], [-1.6, 1.2, 0.26], [0.7, 1.2, 0.26]] as [number, number, number][]) {
    rbox(P, "shrub", [x, r * 0.78, z], [r * 2.1, r * 1.5, r * 1.8], r * 0.7, 0.3 * x, 1);
    rbox(P, "shrub2", [x + r * 0.5, r * 1.0, z - r * 0.1], [r * 1.2, r * 1.3, r * 1.2], r * 0.5, 0.9, 1);
  }
  for (const x of [-1.5, 0.5]) { cyl(P, "pot", [x, 0.45, 0.3], 0.2, 0.15, 0.4, 14); rbox(P, "shrub", [x, 1.05, 0.3], [0.5, 0.6, 0.5], 0.2, 0, 1); }
  // the hedge in front of the wall (outside, on the street side) with a gap for the gate/keypad
  for (const [x0, x1] of [[-15, 0.4], [7.9, 16]] as [number, number][]) rbox(P, "hedge", [(x0 + x1) / 2, 0.3, 5.7], [x1 - x0, 0.6, 0.8], 0.22, 0, 1);
  return P;
}
/** two-floor neighbours across the street (simple gabled houses, lit windows) and the street furniture; static */
function buildFar(): Parts {
  const P: Parts = {};
  const homes: [number, number, number, number, string][] = [[-34, 34, 9, 7, "far1"], [-14, 36, 8, 6.5, "far2"], [8, 35, 10, 7.5, "far3"], [30, 34, 9, 7, "far1"], [-56, 35, 9, 7, "far2"], [52, 36, 9, 6.5, "far3"]];
  homes.forEach(([x, z, w, d, k], i) => {
    box(P, k, [x - w / 2, x + w / 2], [0, 3.3], [z - d / 2, z + d / 2], 1);
    gable(P, i % 2 ? "roofB" : "roofA", [x - w / 2 - 0.4, x + w / 2 + 0.4], [z - d / 2 - 0.4, z + d / 2 + 0.4], 3.3, 2.0, "x");
    box(P, "door", [x - 0.5, x + 0.5], [0, 2.1], [z - d / 2 - 0.03, z - d / 2], 1);
    box(P, "farglass", [x - w / 2 + 0.8, x - w / 2 + 2.8], [0.8, 2.4], [z - d / 2 - 0.03, z - d / 2], 1);
    box(P, "farglass", [x + w / 2 - 2.8, x + w / 2 - 0.8], [0.8, 2.4], [z - d / 2 - 0.03, z - d / 2], 1);
    box(P, "farglass", [x - 1.0, x + 1.0], [3.7, 5.0], [z - d / 2 - 0.01, z - d / 2 + 0.01], 1);
  });
  // the near neighbours at the sides of the lot (behind the walls)
  for (const [x, w] of [[-26, 12], [26, 12]] as [number, number][]) {
    box(P, "far2", [x - w / 2, x + w / 2], [0, 3.4], [-8, 1], 1);
    gable(P, "roofB", [x - w / 2 - 0.4, x + w / 2 + 0.4], [-8.4, 1.4], 3.4, 2.2, "x");
    box(P, "farglass", [x - 3.5, x - 1.2], [0.9, 2.5], [0.97, 1.0], 1); box(P, "farglass", [x + 1.2, x + 3.5], [0.9, 2.5], [0.97, 1.0], 1);
  }
  return P;
}

const treeList = (): TreeI[] => memo("death:house:trees", () => {
  const r = rng(11);
  const T: TreeI[] = [];
  const put = (x: number, z: number, s: number, sp: 0 | 1 | 2 | 3, far = false) => T.push({ x, y: 0, z, s, sy: 0.9 + r() * 0.25, yaw: r() * 6.28, sp, far, tint: r(), seed: Math.floor(r() * 9999) + 1 });
  put(-8.2, 3.0, 0.95, 0); put(-2.7, 2.7, 0.5, 0); put(-12.5, 2.0, 1.1, 0); put(11.8, 2.6, 1.0, 0); put(14.5, 8.0, 0.9, 3);
  put(-3.5, -11, 1.2, 0); put(2.5, -13, 1.3, 0); put(9.0, -12, 1.2, 0); put(-10.5, -10, 1.1, 3); put(14.0, -9, 1.0, 1); put(-16, -6, 1.2, 1);
  put(20, 3, 1.1, 0); put(-21, 4, 1.0, 3); put(-30, 6, 1.1, 0, true); put(32, 5, 1.2, 0, true); put(-40, -4, 1.3, 1, true); put(42, -3, 1.2, 0, true);
  for (let i = 0; i < 9; i++) put(-50 + i * 12 + r() * 4, 26.4 + r() * 1.2, 0.8 + r() * 0.4, ([0, 3, 0, 1] as const)[i % 4], true);   // street trees across the road
  for (let i = 0; i < 7; i++) put(-45 + i * 15 + r() * 5, -24 - r() * 6, 1.2 + r() * 0.5, ([0, 1, 2] as const)[i % 3], true);
  return T;
});

// ---------------------------------------------------------------- the component
export type HouseProps = { evening?: number; gate?: number; car?: boolean; far?: boolean };
export const HouseFront: React.FC<HouseProps> = ({ evening = 0, gate = 0, car = true, far = true }) => {
  const TEX = "last/home/tex";
  const grass = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", roughness: "ten/grass004/roughness.jpg", repeat: [0.22, 0.22], roughnessValue: 1, color: "#9aa86a" });
  const asphalt = usePBR({ albedo: "ten/asphalt_04/color.jpg", normal: "ten/asphalt_04/normal_gl.jpg", arm: "ten/asphalt_04/arm.jpg", repeat: [0.3, 0.3], roughnessValue: 0.95, color: "#8c8c92" });
  const plaster = usePBR({ albedo: `${TEX}/painted_plaster_wall/color.jpg`, normal: `${TEX}/painted_plaster_wall/normal_gl.jpg`, repeat: [0.4, 0.4], roughnessValue: 0.95, normalScale: 0.5, color: "#f1ebdd" });
  const brick = usePBR({ albedo: "world/tex/red_brick_03/diff.jpg", normal: "world/tex/red_brick_03/nor.jpg", repeat: [0.8, 0.8], roughnessValue: 0.9, color: "#b9a79a" });
  const M = useMemo(() => memo("death:house:mats", () => ({
    paving: new THREE.MeshStandardMaterial({ map: pavingTex(), roughness: 0.92, color: "#aaa396" }),
    court: new THREE.MeshStandardMaterial({ map: courtTex(), roughness: 0.9, color: "#c2b8a6" }),
    curb: std("#a9a69e", 0.9), lane: new THREE.MeshStandardMaterial({ map: laneTex(), roughness: 0.8 }),
    dark: std("#2a2d33", 0.5, 0.3), roof: std("#56595f", 0.8), sill: std("#d8d2c4", 0.6),
    wood: new THREE.MeshStandardMaterial({ map: slatTex(), roughness: 0.75 }),
    garage: new THREE.MeshStandardMaterial({ map: garageTex(), roughness: 0.55, metalness: 0.2 }),
    door: std("#8a5632", 0.55), metal: std("#c9ccd0", 0.25, 0.9), mat: std("#4b4038", 1), porchfloor: std("#b9b3a6", 0.85),
    pillar: std("#6c5a4a", 0.9), cap: std("#d4cfc2", 0.7), wall: std("#e8e2d4", 0.9), track: std("#555a60", 0.5, 0.6),
    steel: std("#9aa0a6", 0.35, 0.8), bin: std("#36413a", 0.7), shrub: std("#3f6a34", 0.95), shrub2: std("#527a3c", 0.95), hedge: std("#2d5230", 0.95), pot: std("#8a5a3c", 0.8),
    far1: std("#d9cdb4", 0.9), far2: std("#b8c2c0", 0.9), far3: std("#cbb497", 0.9), roofA: std("#5a4a44", 0.9), roofB: std("#4a525a", 0.9),
    farglass: new THREE.MeshStandardMaterial({ color: "#1c2330", roughness: 0.2, emissive: new THREE.Color("#ffbf70"), emissiveIntensity: 0 }),
    glass: new THREE.MeshStandardMaterial({ color: "#26303f", roughness: 0.12, metalness: 0.3, emissive: new THREE.Color("#ffc27a"), emissiveIntensity: 0 }),
    lamp: new THREE.MeshStandardMaterial({ color: "#fff2d2", roughness: 0.4, emissive: new THREE.Color("#ffd89a"), emissiveIntensity: 0.4 }),
    gate: new THREE.MeshStandardMaterial({ map: gateTex(), roughness: 0.55, metalness: 0.25 }),
  }) as Record<string, THREE.Material>), []);
  if (!grass || !asphalt || !plaster || !brick) return null;
  const e = evening;
  (M.glass as THREE.MeshStandardMaterial).emissiveIntensity = 0.12 + 1.0 * e; (M.farglass as THREE.MeshStandardMaterial).emissiveIntensity = 0.1 + 0.9 * e;
  (M.lamp as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + 3.2 * e;
  const mats: Record<string, THREE.Material> = { ...M, grass, road: asphalt, stucco: plaster, default: M.curb };
  mats.pillar = brick;
  const gx = gate;                // metres the leaf has slid toward +x
  return (
    <group>
      <PartsB id="house" build={buildHouse} mats={mats} noShadow={["lane", "mat"]} />
      {far ? <PartsB id="far" build={buildFar} mats={mats} noShadow={["farglass"]} /> : null}
      {/* the sliding leaf: dark slats, a frame, it rolls to +x behind the wall */}
      <group position={[gx, 0, GATE_Z]}>
        <mesh material={M.gate} position={[4.2, 0.95, 0]} castShadow receiveShadow layers={NOINK}><boxGeometry args={[5.2, 1.7, 0.08]} /></mesh>
        <mesh material={M.dark} position={[4.2, 1.82, 0]} layers={NOINK}><boxGeometry args={[5.22, 0.06, 0.12]} /></mesh>
        <mesh material={M.dark} position={[1.6, 0.95, 0]} layers={NOINK}><boxGeometry args={[0.08, 1.74, 0.12]} /></mesh>
        <mesh material={M.dark} position={[6.8, 0.95, 0]} layers={NOINK}><boxGeometry args={[0.08, 1.74, 0.12]} /></mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <mesh key={i} material={M.track} position={[1.95 + i * 0.66, 0.95, 0.045]} layers={NOINK}><boxGeometry args={[0.035, 1.66, 0.012]} /></mesh>)}
      </group>
      <BackTrees trees={treeList()} id="house" />
      {car ? <Car kind="sedan" color="#2c3a4e" position={[4.2, 0.03, 2.6]} yaw={Math.PI} seed={4} /> : null}
    </group>
  );
};

/** sun + sky + hdri for the front of the house. "day": a high morning sun from the front left; "eve": a low golden sun from the front right */
export const HOUSE_SUN = { day: [-0.45, 0.8, 0.75] as V3, eve: [0.3, 0.36, -0.9] as V3 };
export const HouseRig: React.FC<{ mode: "day" | "eve"; target: V3; shadow?: number; keyI?: number; sun?: V3 }> = ({ mode, target, shadow = 7, keyI, sun }) => {
  const day = mode === "day";
  // the dome: a clear blue morning, or the evening glow low in the west (behind the house, -z side of the camera for the keypad shots)
  const sky: SkyState = useMemo(() => (day ? { ...SKY.noon, sunDir: sunAt(60, 52), disc: 1 } : { ...mixSky(SKY.noon, SKY.dusk, 0.7), sunDir: sunAt(78, 4), disc: 0, clouds: 0.5 }), [day]);
  return (
    <>
      <Sky state={sky} />
      <LookRig look={day ? "day" : "golden"} background={false} sunWorld={sun ?? (day ? HOUSE_SUN.day : HOUSE_SUN.eve)} target={target} shadowSize={shadow}
        keyColor={day ? "#fff1dc" : "#ffb872"} keyI={keyI ?? (day ? 3.0 : 2.8)} sky={day ? "#bcd6f2" : "#c8a0a8"} ground={day ? "#a79a82" : "#74605a"} fillI={day ? 1.0 : 0.85}
        fog={[day ? "#cfe0ef" : "#d8a58a", 70, 520]} envI={day ? 0.8 : 0.6} />
      <HDRI path={ENV_DAY} intensity={day ? 0.6 : 0.4} rotation={30} />
    </>
  );
};

// ---------------------------------------------------------------- the keypad
const KW = 256, KH = 420;
function drawKeypad(g: CanvasRenderingContext2D, pressed: number[], lamp: "red" | "green", pulse: number) {
  g.fillStyle = "#15181d"; g.fillRect(0, 0, KW, KH);
  g.fillStyle = "#222730"; g.beginPath(); g.roundRect(8, 8, KW - 16, KH - 16, 16); g.fill();
  // the lamp
  const lc = lamp === "green" ? "#38ff7a" : "#ff3a2c";
  const gl = g.createRadialGradient(KW / 2, 56, 4, KW / 2, 56, 64); gl.addColorStop(0, lc); gl.addColorStop(1, "rgba(0,0,0,0)");
  g.globalAlpha = 0.55; g.fillStyle = gl; g.fillRect(KW / 2 - 70, 0, 140, 120); g.globalAlpha = 1;
  g.fillStyle = lc; g.beginPath(); g.arc(KW / 2, 56, 22, 0, 7); g.fill();
  g.strokeStyle = "#0a0c0f"; g.lineWidth = 6; g.stroke();
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  keys.forEach((k, i) => {
    const c = i % 3, r = Math.floor(i / 3), x = 30 + c * 72, y = 112 + r * 74, hot = pressed.includes(Number(k)) && /\d/.test(k);
    if (hot) { g.shadowColor = "#bfe6ff"; g.shadowBlur = 28 * pulse; }
    g.fillStyle = hot ? "#e8f6ff" : "#3a424e"; g.beginPath(); g.roundRect(x, y, 62, 62, 12); g.fill(); g.shadowBlur = 0;
    g.fillStyle = hot ? "#0f2c44" : "#cfe4f6"; g.font = `800 40px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(k, x + 31, y + 33);
  });
}
const kGeo = () => memo("death:keypad:geo", () => ({ plate: new THREE.BoxGeometry(0.15, 0.24, 0.035), face: new THREE.PlaneGeometry(0.135, 0.135 * KH / KW) }));
export const KeypadPost: React.FC<{ pressed?: number[]; lamp?: "red" | "green"; f: number; pulse?: number }> = ({ pressed = [], lamp = "red", f, pulse = 1 }) => {
  const font = useTownFonts();
  const G = kGeo();
  const M = useMemo(() => memo("death:keypad:mats", () => ({
    plate: std("#aeb3b9", 0.35, 0.85), face: new THREE.MeshBasicMaterial({ color: 0xffffff }), post: std("#8e949a", 0.4, 0.8),
  })), []);
  const q = Math.round(pulse * 4) / 4;
  const key = `death:keypad:${pressed.join("")}:${lamp}:${q}`;
  const tex = font ? canvasTexture(key, KW, KH, 1, f, (g) => drawKeypad(g, pressed, lamp, q)) : null;
  if (M.face.map !== tex) { M.face.map = tex; M.face.needsUpdate = true; }
  M.face.color.setScalar(tex ? 1.15 : 0.05);
  const [kx, , kz] = KEYPOST;
  return (
    <group position={[kx, 1.18, kz]} rotation={[0, 0, 0]}>
      <mesh geometry={G.plate} material={M.plate} position={[0, 0, 0]} castShadow layers={NOINK} />
      <mesh geometry={G.face} material={M.face} position={[0, 0.0, 0.0185]} layers={NOINK} />
      <pointLight position={[0, 0, 0.18]} color={lamp === "green" ? "#7dffb0" : "#cfe4ff"} intensity={0.35} distance={1.2} decay={1.6} />
    </group>
  );
};
export { lerp };
