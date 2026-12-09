// What If 05 "No Sleep" (agent B): the four night rooms of the montage (s3), built fresh in the look of the diner (butter /
// teal / burgundy, a little worn, a warm practical light + a cool moon through a window):
//   Garage   (a home gym: concrete floor, a roll-up door with a moonlit window row, a bare bulb, a workbench, shelves)
//   Bedroom  (a teen's room: teal diamond wallpaper, a bed along the back wall, a window with curtains, a nightstand lamp)
//   Living   (a living room: sage wallpaper, a reading corner on the left - armchair, floor lamp, window - and the TV corner
//            on the right - a sofa facing the TV across a coffee table)
//   Kitchen  (a farmhouse kitchen: an island with a cooktop in front of the back counters, a window, cabinets)
// Metres, y up, floor y = 0, ceiling 2.7; the front (+z) is open for the camera. Every light has a visible source.
// Render-safe: geometry / textures are built once per page (memo), the clocks / lamps are props.
import React from "react";
import * as THREE from "three";
import { memo } from "../util";
import { Parts, V3, box, rbox, cyl, plane, wallWithHoles, std, glow, canvasTex, StaticParts, NightView, WallClock, NightLights, Lamp, planksTex, concreteTex, paperTex, blockTex } from "./nightsKit";

type Shell = { x0: number; x1: number; z0: number; z1: number; H: number; floor: string; wall: string; ceil: string; trim: string; hole?: { a: [number, number]; y: [number, number] }[] };
function shell(P: Parts, S: Shell) {
  const { x0, x1, z0, z1, H } = S;
  box(P, S.floor, [x0 - 0.15, x1 + 0.15], [-0.06, 0], [z0 - 0.15, z1], 1);
  box(P, S.ceil, [x0 - 0.15, x1 + 0.15], [H, H + 0.05], [z0 - 0.15, z1], 1);
  wallWithHoles(P, S.wall, "z", [z0 - 0.15, z0], [x0, x1], H, S.hole ?? [], 1);
  box(P, S.wall, [x0 - 0.15, x0], [0, H], [z0 - 0.15, z1], 1);
  box(P, S.wall, [x1, x1 + 0.15], [0, H], [z0 - 0.15, z1], 1);
  box(P, S.trim, [x0, x1], [0, 0.1], [z0, z0 + 0.02]); box(P, S.trim, [x0, x0 + 0.02], [0, 0.1], [z0, z1]); box(P, S.trim, [x1 - 0.02, x1], [0, 0.1], [z0, z1]);
}
/** build into a sub-set and place it (position + yaw about y) */
const place = (P: Parts, pos: V3, rotY: number, fn: (Q: Parts) => void) => {
  const Q: Parts = {};
  fn(Q);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(1, 1, 1));
  for (const [k, gs] of Object.entries(Q)) for (const g of gs) { g.applyMatrix4(m); (P[k] ??= []).push(g); }
};
/** a window in the back wall: frame, two mullions, glass, sill; the hole is cut by shell() */
const windowP = (P: Parts, z0: number, a: [number, number], y: [number, number], key = "frame") => {
  const t = 0.05, zf: [number, number] = [z0 - 0.14, z0 + 0.03];
  box(P, key, a, [y[0], y[0] + t], zf); box(P, key, a, [y[1] - t, y[1]], zf);
  box(P, key, [a[0], a[0] + t], y, zf); box(P, key, [a[1] - t, a[1]], y, zf);
  const mx = (a[0] + a[1]) / 2;
  box(P, key, [mx - 0.02, mx + 0.02], y, [z0 - 0.1, z0 - 0.06]);
  box(P, key, a, [(y[0] + y[1]) / 2 - 0.02, (y[0] + y[1]) / 2 + 0.02], [z0 - 0.1, z0 - 0.06]);
  plane(P, "glass", [mx, (y[0] + y[1]) / 2, z0 - 0.08], a[1] - a[0] - 0.08, y[1] - y[0] - 0.08);
  box(P, key, [a[0] - 0.07, a[1] + 0.07], [y[0] - 0.03, y[0]], [z0 - 0.14, z0 + 0.1]);
};
const curtainP = (P: Parts, key: string, x: number, z0: number, y0: number, y1: number, w = 0.3) => {
  rbox(P, key, [x, (y0 + y1) / 2, z0 + 0.06], [w, y1 - y0, 0.07], 0.03);
  box(P, "trim", [x - w / 2 - 0.03, x + w / 2 + 0.03], [y1, y1 + 0.03], [z0 + 0.02, z0 + 0.1]);
};

// ---------------------------------------------------------------- shared material table (keys per room)
const mats = () => memo("sl:nights:mats", () => {
  const M: Record<string, THREE.Material> = {
    // garage
    floorG: new THREE.MeshStandardMaterial({ map: concreteTex("g", 112), roughness: 0.8 }),
    wallG: new THREE.MeshStandardMaterial({ map: blockTex("g", [128, 152, 168]), roughness: 0.9 }),
    ceilG: std("#6a7078", 0.95), doorG: std("#d8d2c0", 0.55), doorLine: std("#9a9484", 0.7), doorPane: new THREE.MeshBasicMaterial({ map: canvasTex("sl:pane", 64, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#2c3f72"); gr.addColorStop(1, "#4a5f96"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, [1, 1]) }),
    metal: std("#8a8e96", 0.4, 0.7), rubber: std("#1e2024", 0.9), crate: std("#a07a48", 0.8), shelf: std("#7a5a3a", 0.7), peg: std("#b8a888", 0.9), mat: std("#2f8a8a", 0.8),
    bulb: glow("#fff0c0", 5), cord: std("#1a1a1a", 0.8), paint: std("#e8b83a", 0.5), paintB: std("#3a6ab8", 0.5), tire: std("#18191c", 0.9),
    // bedroom
    floorB: new THREE.MeshStandardMaterial({ map: planksTex("b", [176, 124, 78], 4), roughness: 0.6 }),
    wallB: new THREE.MeshStandardMaterial({ map: paperTex("b", "#4f8f93", "#78b2b0"), roughness: 0.9 }),
    ceilB: std("#e8e0cc", 0.95), trim: std("#f1ead8", 0.6), bedWood: std("#8a5a36", 0.6), mattress: std("#f1ead8", 0.9), duvet: std("#c8643c", 0.85), duvetB: std("#e8b84a", 0.85),
    pillow: std("#f6efdc", 0.9), pillowB: std("#4a7a8a", 0.9), curtainB: std("#e0a83a", 0.9), frame: std("#f1ead8", 0.55), frameD: std("#2a2018", 0.6),
    glass: std("#20283a", 0.05, 0.2, { transparent: true, opacity: 0.16, depthWrite: false }), lampBase: std("#8a5a36", 0.5), shadeOn: new THREE.MeshStandardMaterial({ color: "#f6dca8", roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 1.1 }),
    rug: new THREE.MeshStandardMaterial({ map: canvasTex("sl:rugB", 256, 256, (g) => { g.fillStyle = "#c8a06a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#a6503a"; g.lineWidth = 14; g.strokeRect(10, 10, 236, 236); g.strokeStyle = "#2f6f73"; g.lineWidth = 6; g.strokeRect(34, 34, 188, 188); }, [1, 1]), roughness: 1 }),
    poster: new THREE.MeshStandardMaterial({ map: canvasTex("sl:poster", 256, 320, (g) => { g.fillStyle = "#27385a"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#e8b84a"; g.beginPath(); g.arc(128, 110, 52, 0, Math.PI * 2); g.fill(); g.fillStyle = "#d8643c"; g.fillRect(40, 200, 176, 70); g.fillStyle = "#f0e6cf"; g.beginPath(); g.moveTo(60, 300); g.lineTo(196, 300); g.lineTo(128, 190); g.fill(); }, [1, 1]), roughness: 0.8 }),
    book1: std("#c8433a", 0.7), book2: std("#2f6f8a", 0.7), book3: std("#e0a63a", 0.7), book4: std("#4a7a52", 0.7), wood: std("#8a5a36", 0.6), woodD: std("#5a3a22", 0.6),
    // living room
    floorL: new THREE.MeshStandardMaterial({ map: planksTex("l", [122, 84, 54], 9), roughness: 0.55 }),
    wallL: new THREE.MeshStandardMaterial({ map: paperTex("l", "#8fa886", "#a8c09c", 5), roughness: 0.9 }),
    ceilL: std("#ece4d0", 0.95), sofa: std("#c8832e", 0.85), sofaD: std("#a4651e", 0.85), arm: std("#3a8a86", 0.85), armD: std("#2c6e6a", 0.85), table: std("#7a5232", 0.55),
    lampPole: std("#2a2a2e", 0.4, 0.6), shadeL: new THREE.MeshStandardMaterial({ color: "#f6dca8", roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 1.3 }),
    curtainL: std("#c8643c", 0.9), rugL: new THREE.MeshStandardMaterial({ map: canvasTex("sl:rugL", 256, 256, (g) => { g.fillStyle = "#b8a07a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#7a3a2c"; g.lineWidth = 16; g.strokeRect(12, 12, 232, 232); g.fillStyle = "#3a6a6a"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 52 + i * 50, y = 52 + j * 50; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.fill(); } }, [1, 1]), roughness: 1 }),
    // kitchen
    floorK: new THREE.MeshStandardMaterial({ map: canvasTex("sl:ktile", 256, 256, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#e8e0cc" : "#5a8a7a"; g.fillRect(i * 64, j * 64, 64, 64); } g.strokeStyle = "rgba(60,50,40,0.35)"; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } }, [1 / 0.8, 1 / 0.8]), roughness: 0.4 }),
    wallK: new THREE.MeshStandardMaterial({ map: canvasTex("sl:kwall", 256, 1024, (g) => { const y = (m: number) => 1024 - (m / 2.7) * 1024; g.fillStyle = "#f1e2b0"; g.fillRect(0, 0, 256, 1024); g.fillStyle = "#6a9a82"; g.fillRect(0, y(0.95), 256, 1024 - y(0.95)); g.fillStyle = "#f2e6c8"; g.fillRect(0, y(1.02), 256, y(0.95) - y(1.02)); g.strokeStyle = "rgba(60,80,60,0.25)"; g.lineWidth = 2; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(k * 32, y(0.95)); g.lineTo(k * 32, 1024); g.stroke(); } }, [1 / 1.0, 1 / 2.7]), roughness: 0.8 }),
    ceilK: std("#efe6cf", 0.95), cab: std("#6f9a86", 0.6), cabD: std("#4f7a68", 0.6), cabTop: std("#e8dcc0", 0.35), steel: std("#c3c7cb", 0.3, 0.9), black: std("#17181a", 0.35), chop: std("#c8985a", 0.7),
    block: std("#c89a62", 0.6), towel: new THREE.MeshStandardMaterial({ map: canvasTex("sl:towel", 64, 64, (g) => { g.fillStyle = "#f4ead6"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#e2704f"; for (let y = 6; y < 64; y += 16) g.fillRect(0, y, 64, 5); }, [1, 1]), roughness: 0.9 }), burner: std("#202226", 0.4, 0.6), fridge: std("#e8ece8", 0.3, 0.3), paper: std("#f4f0e2", 0.8),
  };
  return M;
});

// ================================================================ the garage (B3a): a home gym at night
const GARAGE = { x0: -2.4, x1: 2.4, z0: -3.2, z1: 0.9, H: 2.7, door: { x0: -1.25, x1: 1.25, h: 2.15 }, clock: [-0.62, 2.42, -3.2 + 0.03] as V3, bulb: [0.3, 2.3, -1.5] as V3 };
export const GARAGE_INFO = GARAGE;
function garageParts(): Parts {
  const P: Parts = {}, S = GARAGE, d = S.door;
  shell(P, { ...S, floor: "floorG", wall: "wallG", ceil: "ceilG", trim: "trim", hole: [{ a: [d.x0, d.x1], y: [0, d.h] }] });
  // the roll-up door: 5 panels (one slab + grooves in front), a row of 4 windows in the top panel, a handle
  box(P, "doorG", [d.x0, d.x1], [0, d.h], [S.z0 - 0.09, S.z0 - 0.05]);
  for (let i = 1; i < 5; i++) box(P, "doorLine", [d.x0, d.x1], [i * 0.43 - 0.012, i * 0.43 + 0.012], [S.z0 - 0.05, S.z0 - 0.043]);
  for (let i = 0; i < 4; i++) { const x = d.x0 + 0.12 + i * 0.6; box(P, "frame", [x - 0.02, x + 0.46], [1.74, 1.76], [S.z0 - 0.05, S.z0 - 0.04]); box(P, "frame", [x - 0.02, x + 0.46], [2.08, 2.1], [S.z0 - 0.05, S.z0 - 0.04]); plane(P, "doorPane", [x + 0.22, 1.92, S.z0 - 0.04], 0.44, 0.32); }
  box(P, "metal", [d.x0 - 0.06, d.x0], [0, d.h + 0.04], [S.z0 - 0.12, S.z0 + 0.02]); box(P, "metal", [d.x1, d.x1 + 0.06], [0, d.h + 0.04], [S.z0 - 0.12, S.z0 + 0.02]); box(P, "metal", [d.x0 - 0.06, d.x1 + 0.06], [d.h, d.h + 0.05], [S.z0 - 0.12, S.z0 + 0.02]);
  // workbench on the right wall: top, legs, a pegboard with tools, a vice, a lamp-less shelf
  box(P, "shelf", [1.6, 2.4], [0.9, 0.95], [-3.1, -2.4]); for (const [x, z] of [[1.62, -2.42], [2.38, -2.42], [1.62, -3.08], [2.38, -3.08]]) box(P, "metal", [x - 0.03, x + 0.03], [0, 0.9], [z - 0.03, z + 0.03]);
  box(P, "peg", [1.5, 2.35], [1.2, 2.0], [S.z0, S.z0 + 0.015]);
  for (let i = 0; i < 7; i++) rbox(P, i % 2 ? "metal" : "wood", [1.6 + i * 0.11, 1.6 + (i % 3) * 0.06, S.z0 + 0.05], [0.03, 0.22 + (i % 3) * 0.05, 0.03], 0.008);
  // shelving on the left wall with paint cans and boxes
  box(P, "shelf", [-2.4, -1.5], [1.0, 1.04], [-3.15, -2.65]); box(P, "shelf", [-2.4, -1.5], [1.5, 1.54], [-3.15, -2.65]);
  for (let i = 0; i < 4; i++) cyl(P, i % 2 ? "paint" : "paintB", [-2.28 + i * 0.2, 1.04, -2.9], 0.07, 0.07, 0.16, 14);
  for (let i = 0; i < 3; i++) rbox(P, "crate", [-2.2 + i * 0.28, 1.68, -2.9], [0.24, 0.24, 0.3], 0.01);
  // tyres stacked in the right corner, a yoga mat rolled up, a box
  for (let i = 0; i < 3; i++) cyl(P, "tire", [2.05, i * 0.17, -1.5], 0.34, 0.34, 0.16, 20);
  // the floor mat under the lifter
  rbox(P, "mat", [0.0, 0.01, -1.1], [1.5, 0.02, 0.8], 0.008);
  return P;
}
export const Garage: React.FC<{ clockH?: number; clockM?: number; bulb?: number }> = ({ clockH = 1, clockM = 0, bulb = 1 }) => {
  const S = GARAGE, M = mats();
  return (
    <group>
      <StaticParts id="garage" build={garageParts} mats={M} />
      <WallClock p={S.clock} h={clockH} m={clockM} r={0.2} rim="#2b2622" />
      {/* the hanging bare bulb */}
      <mesh position={[S.bulb[0], 2.5, S.bulb[2]]} material={M.cord}><boxGeometry args={[0.012, 0.4, 0.012]} /></mesh>
      <mesh position={[S.bulb[0], 2.28, S.bulb[2]]} material={M.bulb}><sphereGeometry args={[0.055, 14, 10]} /></mesh>
      <NightLights target={[0, 1.2, -1.1]} sun={[S.bulb[0], S.bulb[1], S.bulb[2] + 0.4]} keyColor="#ffd9a8" keyI={0.7}
        lamps={[{ p: [S.bulb[0], S.bulb[1] - 0.1, S.bulb[2]], color: "#ffcf98", i: 6.5 * bulb, d: 7, shadow: true }, { p: [0, 1.9, -2.7], color: "#7a98e8", i: 1.5, d: 5 }, { p: [-0.9, 1.2, 1.2], color: "#ffcf98", i: 0.9, d: 5 }]} fill={0.5} env={0.13} />
      <NightView p={[0, 3.0, -9]} w={16} h={10} seed={3} moonX={0.62} />
    </group>
  );
};

// ================================================================ the bedroom (B3b): a teen's room at night
const BEDR = { x0: -2.0, x1: 2.0, z0: -3.0, z1: 0.9, H: 2.7, win: { a: [-1.75, -0.45] as [number, number], y: [1.1, 2.2] as [number, number] }, clock: [0.28, 2.1, -3.0 + 0.03] as V3, bed: { x0: -2.0, x1: 0.15, z0: -2.7, z1: -1.7, top: 0.5 }, lamp: [0.75, 0.62, -2.6] as V3 };
export const BEDR_INFO = BEDR;
function bedroomParts(): Parts {
  const P: Parts = {}, S = BEDR, b = S.bed;
  shell(P, { ...S, floor: "floorB", wall: "wallB", ceil: "ceilB", trim: "trim", hole: [{ a: S.win.a, y: S.win.y }] });
  windowP(P, S.z0, S.win.a, S.win.y, "frame");
  curtainP(P, "curtainB", S.win.a[0] - 0.14, S.z0, 0.9, 2.35, 0.22); curtainP(P, "curtainB", S.win.a[1] + 0.14, S.z0, 0.9, 2.35, 0.22);
  // the bed: frame, headboard on the left, mattress, a plaid-ish duvet in two colours, two pillows
  box(P, "bedWood", [b.x0, b.x1], [0.12, 0.3], [b.z0, b.z1], 0.6);
  for (const x of [b.x0 + 0.05, b.x1 - 0.05]) for (const z of [b.z0 + 0.05, b.z1 - 0.05]) box(P, "woodD", [x - 0.03, x + 0.03], [0, 0.12], [z - 0.03, z + 0.03]);
  rbox(P, "bedWood", [b.x0 + 0.03, 0.8, (b.z0 + b.z1) / 2], [0.06, 0.95, b.z1 - b.z0 + 0.04], 0.02);
  rbox(P, "mattress", [(b.x0 + b.x1) / 2, 0.4, (b.z0 + b.z1) / 2], [b.x1 - b.x0 - 0.04, 0.2, b.z1 - b.z0 - 0.04], 0.04);
  rbox(P, "duvet", [(b.x0 + b.x1) / 2 + 0.28, b.top - 0.005, (b.z0 + b.z1) / 2], [b.x1 - b.x0 - 0.5, 0.075, b.z1 - b.z0 + 0.02], 0.03);
  rbox(P, "duvetB", [b.x1 - 0.3, b.top - 0.002, (b.z0 + b.z1) / 2], [0.12, 0.082, b.z1 - b.z0 + 0.025], 0.03);
  for (const z of [b.z0 + 0.28, b.z1 - 0.28]) rbox(P, "pillow", [b.x0 + 0.38, b.top + 0.055, z], [0.34, 0.13, 0.5], 0.06);
  rbox(P, "pillowB", [b.x0 + 0.46, b.top + 0.07, (b.z0 + b.z1) / 2], [0.3, 0.12, 0.34], 0.06, 0.5);
  // nightstand + lamp (the shade is lit: <BedLamp>)
  rbox(P, "wood", [S.lamp[0], 0.28, S.lamp[2]], [0.46, 0.56, 0.4], 0.012);
  box(P, "woodD", [S.lamp[0] - 0.2, S.lamp[0] + 0.2], [0.3, 0.315], [S.lamp[2] + 0.2, S.lamp[2] + 0.212]);
  cyl(P, "lampBase", [S.lamp[0], S.lamp[1] - 0.06, S.lamp[2]], 0.07, 0.05, 0.05, 18); cyl(P, "lampBase", [S.lamp[0], S.lamp[1] - 0.02, S.lamp[2]], 0.012, 0.012, 0.22, 8);
  // a poster over the bed's headboard side, a shelf with a few books on the right wall's side (back wall, right of the clock)
  box(P, "frameD", [-1.0, -0.1], [2.25, 2.55], [S.z0, S.z0 + 0.02]);
  box(P, "shelf", [0.9, 1.75], [1.45, 1.49], [S.z0, S.z0 + 0.2]);
  for (let i = 0; i < 5; i++) rbox(P, `book${1 + (i % 4)}`, [1.0 + i * 0.075, 1.6, S.z0 + 0.1], [0.05, 0.22, 0.14], 0.006);
  // rug in front of the bed
  rbox(P, "rug", [-0.7, 0.012, -0.7], [1.9, 0.02, 1.3], 0.006);
  return P;
}
export const Bedroom: React.FC<{ clockH?: number; clockM?: number; lamp?: number; clock?: boolean }> = ({ clockH = 2, clockM = 0, lamp = 1, clock = true }) => {
  const S = BEDR, M = mats();
  return (
    <group>
      <StaticParts id="bedroom" build={bedroomParts} mats={M} />
      <mesh position={[-0.55, 2.4, S.z0 + 0.028]} material={M.poster}><planeGeometry args={[0.84, 0.26]} /></mesh>
      {clock ? <WallClock p={S.clock} h={clockH} m={clockM} r={0.2} rim="#f1ead8" /> : null}
      <mesh position={[S.lamp[0], S.lamp[1] + 0.18, S.lamp[2]]} material={M.shadeOn}><cylinderGeometry args={[0.1, 0.16, 0.2, 24, 1, true]} /></mesh>
      <NightLights target={[-0.6, 1.2, -1.2]} sun={[S.lamp[0], 1.4, S.lamp[2] + 0.2]} keyColor="#ffd3a0" keyI={0.65}
        lamps={[{ p: [S.lamp[0], S.lamp[1] + 0.2, S.lamp[2] + 0.1], color: "#ffbf78", i: 4.2 * lamp, d: 6, shadow: true }, { p: [-1.1, 1.9, -2.6], color: "#6f8ce8", i: 2.0, d: 5 }, { p: [-0.5, 2.3, 0.2], color: "#ffd9b0", i: 1.4, d: 6 }, { p: [-0.1, 1.5, 0.9], color: "#ffcfa0", i: 1.6, d: 4, decay: 1.2 }]} fill={0.55} env={0.14} />
      <NightView p={[-1.1, 2.1, -6.5]} w={16} h={10} seed={2} moonX={0.55} />
    </group>
  );
};

// ================================================================ the living room (B3c): reading corner + TV corner
const LIV = { x0: -2.8, x1: 2.8, z0: -3.2, z1: 0.9, H: 2.7, win: { a: [-0.1, 1.1] as [number, number], y: [1.0, 2.2] as [number, number] }, clock: [-0.75, 2.3, -3.2 + 0.03] as V3,
  chair: [-1.2, 0, -1.55] as V3, lamp: [-1.95, 0, -2.3] as V3, tower: [-0.3, 0, -1.4] as V3,
  tv: [1.15, 0, -1.7] as V3, tvYaw: 0.7, sofa: [2.35, 0, -1.4] as V3, sofaYaw: -Math.PI / 2 + 0.12, table: [1.65, 0, -0.55] as V3 };
export const LIV_INFO = LIV;
function armchairP(Q: Parts) {
  rbox(Q, "armD", [0, 0.24, 0], [0.8, 0.28, 0.82], 0.05);
  rbox(Q, "arm", [0, 0.42, 0.04], [0.5, 0.14, 0.62], 0.05);
  rbox(Q, "arm", [0, 0.72, -0.34], [0.8, 0.62, 0.16], 0.07);
  for (const s of [-1, 1]) rbox(Q, "arm", [s * 0.37, 0.52, 0.02], [0.12, 0.42, 0.74], 0.05);
  for (const x of [-0.34, 0.34]) for (const z of [-0.34, 0.34]) cyl(Q, "wood", [x, 0, z], 0.035, 0.025, 0.12, 8);
}
function sofaP(Q: Parts) {
  rbox(Q, "sofaD", [0, 0.25, 0], [1.9, 0.3, 0.88], 0.05);
  for (const x of [-0.6, 0, 0.6]) rbox(Q, "sofa", [x, 0.43, 0.06], [0.6, 0.15, 0.66], 0.05);
  rbox(Q, "sofa", [0, 0.72, -0.36], [1.9, 0.6, 0.16], 0.07);
  for (const s of [-1, 1]) rbox(Q, "sofa", [s * 0.92, 0.55, 0.0], [0.14, 0.46, 0.84], 0.05);
  for (const x of [-0.8, 0.8]) cyl(Q, "wood", [x, 0, 0.3], 0.03, 0.02, 0.1, 8);
}
function livingParts(): Parts {
  const P: Parts = {}, S = LIV;
  shell(P, { ...S, floor: "floorL", wall: "wallL", ceil: "ceilL", trim: "trim", hole: [{ a: S.win.a, y: S.win.y }] });
  windowP(P, S.z0, S.win.a, S.win.y, "frame");
  curtainP(P, "curtainL", S.win.a[0] - 0.2, S.z0, 0.8, 2.35, 0.36); curtainP(P, "curtainL", S.win.a[1] + 0.2, S.z0, 0.8, 2.35, 0.36);
  place(P, S.chair, 0.12, armchairP);
  place(P, S.sofa, S.sofaYaw, sofaP);
  // floor lamp (pole + base; the lit shade is a separate mesh), side table by the sofa, the coffee table
  cyl(P, "lampPole", [S.lamp[0], 0, S.lamp[2]], 0.12, 0.12, 0.03, 20); cyl(P, "lampPole", [S.lamp[0], 0.03, S.lamp[2]], 0.012, 0.012, 1.4, 8);
  place(P, S.table, 0.2, (Q) => { rbox(Q, "table", [0, 0.38, 0], [0.8, 0.05, 0.5], 0.015); for (const x of [-0.34, 0.34]) for (const z of [-0.2, 0.2]) cyl(Q, "woodD", [x, 0, z], 0.025, 0.02, 0.36, 8); });
  // a bookcase on the back wall, left of the window: shelves with spines
  const bx = [-2.7, -1.75] as [number, number];
  box(P, "woodD", bx, [0, 1.9], [S.z0, S.z0 + 0.28]);
  for (let r = 0; r < 4; r++) { box(P, "wood", [bx[0] + 0.03, bx[1] - 0.03], [0.1 + r * 0.45, 0.14 + r * 0.45], [S.z0 + 0.02, S.z0 + 0.26]); for (let i = 0; i < 9; i++) rbox(P, `book${1 + ((i + r) % 4)}`, [bx[0] + 0.12 + i * 0.09, 0.14 + r * 0.45 + 0.16, S.z0 + 0.14], [0.06, 0.28 - 0.04 * ((i * 3 + r) % 3), 0.18], 0.006); }
  // rugs under the two corners
  rbox(P, "rugL", [-1.4, 0.012, -1.1], [2.2, 0.02, 1.6], 0.006);
  rbox(P, "rugL", [1.5, 0.012, -1.2], [2.6, 0.02, 1.7], 0.006);
  return P;
}
export const Living: React.FC<{ clockH?: number; clockM?: number; tv?: number; tvColor?: string }> = ({ clockH = 3, clockM = 0, tv = 0, tvColor = "#9db8ff" }) => {
  const S = LIV, M = mats();
  return (
    <group>
      <StaticParts id="living" build={livingParts} mats={M} />
      <WallClock p={S.clock} h={clockH} m={clockM} r={0.2} rim="#7a5232" />
      <mesh position={[S.lamp[0], 1.5, S.lamp[2]]} material={M.shadeL}><cylinderGeometry args={[0.13, 0.22, 0.3, 24, 1, true]} /></mesh>
      <NightLights target={[-1.4, 1.1, -1.3]} sun={[S.lamp[0] + 0.3, 1.5, S.lamp[2] + 0.5]} keyColor="#ffd3a0" keyI={0.6}
        lamps={[{ p: [S.lamp[0] + 0.05, 1.45, S.lamp[2] + 0.12], color: "#ffbf78", i: 4.6, d: 6.5, shadow: true }, { p: [0.5, 1.8, -2.9], color: "#6f8ce8", i: 2.2, d: 6 }, { p: [0.5, 2.4, 0.3], color: "#ffd9b0", i: 0.5, d: 6 },
          ...(tv > 0 ? [{ p: [S.tv[0] + 0.3, 1.0, S.tv[2] + 0.5] as V3, color: tvColor, i: 3.2 * tv, d: 5, decay: 1.4 }] : [])]} fill={0.5} env={0.12} />
      <NightView p={[0.5, 2.1, -6.5]} w={16} h={10} seed={4} moonX={0.35} />
    </group>
  );
};

// ================================================================ the kitchen (B3d): cooking at 4 AM
const KIT = { x0: -2.6, x1: 2.6, z0: -3.2, z1: 0.9, H: 2.7, win: { a: [0.7, 1.9] as [number, number], y: [1.1, 2.2] as [number, number] }, clock: [-1.0, 2.2, -3.2 + 0.03] as V3,
  island: { x0: -1.1, x1: 1.5, z0: -1.55, z1: -0.55, top: 0.92 }, burner: [-0.1, 0.95, -1.25] as V3, lamp: [0.25, 2.35, -1.5] as V3 };
export const KIT_INFO = KIT;
function kitchenParts(): Parts {
  const P: Parts = {}, S = KIT, is = S.island;
  shell(P, { ...S, floor: "floorK", wall: "wallK", ceil: "ceilK", trim: "trim", hole: [{ a: S.win.a, y: S.win.y }] });
  windowP(P, S.z0, S.win.a, S.win.y, "frame");
  curtainP(P, "curtainB", S.win.a[0] - 0.16, S.z0, 1.0, 2.3, 0.26); curtainP(P, "curtainB", S.win.a[1] + 0.16, S.z0, 1.0, 2.3, 0.26);
  // the back counters: base cabinets (sage), a worktop, a sink under the window, upper cabinets left, a fridge at the right
  box(P, "cab", [S.x0, 2.0], [0.1, 0.88], [S.z0, S.z0 + 0.6]); box(P, "black", [S.x0, 2.0], [0, 0.1], [S.z0, S.z0 + 0.55]);
  box(P, "cabTop", [S.x0, 2.0], [0.88, 0.92], [S.z0, S.z0 + 0.64]);
  for (let x = S.x0 + 0.5; x < 2.0; x += 0.5) box(P, "cabD", [x - 0.006, x + 0.006], [0.14, 0.86], [S.z0 + 0.6, S.z0 + 0.612]);
  box(P, "steel", [1.0, 1.6], [0.9, 0.925], [S.z0 + 0.12, S.z0 + 0.52]);
  box(P, "cab", [S.x0, -0.1], [1.45, 2.3], [S.z0, S.z0 + 0.34]);
  for (let x = S.x0 + 0.5; x < -0.1; x += 0.5) box(P, "cabD", [x - 0.006, x + 0.006], [1.48, 2.28], [S.z0 + 0.34, S.z0 + 0.352]);
  rbox(P, "fridge", [2.25, 0.95, S.z0 + 0.4], [0.7, 1.9, 0.75], 0.04);
  box(P, "steel", [2.0, 2.01], [1.1, 1.7], [S.z0 + 0.78, S.z0 + 0.8]);
  // the island: carcase (burgundy-sage), a butcher-block top, stools on the camera side are left out so it never hides the hero
  box(P, "cabD", [is.x0, is.x1], [0.06, is.top - 0.05], [is.z0, is.z1]); box(P, "black", [is.x0 + 0.03, is.x1 - 0.03], [0, 0.06], [is.z0 + 0.05, is.z1 - 0.05]);
  box(P, "block", [is.x0 - 0.04, is.x1 + 0.04], [is.top - 0.05, is.top], [is.z0 - 0.05, is.z1 + 0.05], 0.6);
  // draft 2: the island's front (camera side) gets shaker doors with brass knobs and a coral tea towel, so a close camera
  // sees a lit, detailed cabinet face instead of a flat dark slab
  for (let x = is.x0 + 0.04; x < is.x1 - 0.1; x += 0.52) {
    const x1 = Math.min(x + 0.48, is.x1 - 0.04);
    box(P, "cab", [x, x1], [0.1, is.top - 0.09], [is.z1, is.z1 + 0.012]);
    box(P, "cabD", [x + 0.06, x1 - 0.06], [0.18, is.top - 0.17], [is.z1 + 0.012, is.z1 + 0.018]);
    cyl(P, "paint", [x1 - 0.06, is.top - 0.16, is.z1 + 0.012], 0.014, 0.014, 0.03, 10, [Math.PI / 2, 0, 0]);
  }
  rbox(P, "towel", [0.95, is.top - 0.2, is.z1 + 0.04], [0.26, 0.36, 0.015], 0.006);
  rbox(P, "steel", [0.95, is.top - 0.03, is.z1 + 0.04], [0.34, 0.02, 0.03], 0.008);
  // the cooktop set into the island: a steel plate, four burners with grates
  const b = S.burner;
  box(P, "steel", [b[0] - 0.42, b[0] + 0.42], [is.top, is.top + 0.012], [b[2] - 0.28, b[2] + 0.28]);
  for (const [dx, dz] of [[-0.2, -0.1], [0.2, -0.1], [-0.2, 0.14], [0.2, 0.14]]) { cyl(P, "burner", [b[0] + dx, is.top + 0.012, b[2] + dz], 0.09, 0.08, 0.016, 18); }
  // pendant lamp over the island (cord + lit shade drawn separately), a fruit bowl, a cutting board on the back counter
  rbox(P, "chop", [0.3, 0.94, S.z0 + 0.3], [0.5, 0.03, 0.3], 0.01);
  cyl(P, "steel", [-1.2, 0.92, S.z0 + 0.25], 0.07, 0.07, 0.22, 14); cyl(P, "paint", [-1.45, 0.92, S.z0 + 0.25], 0.05, 0.05, 0.16, 12);
  return P;
}
export const Kitchen: React.FC<{ clockH?: number; clockM?: number; glowK?: number; front?: number }> = ({ clockH = 3, clockM = 50, glowK = 0, front = 0 }) => {
  const S = KIT, M = mats();
  return (
    <group>
      <StaticParts id="kitchen" build={kitchenParts} mats={M} />
      <WallClock p={S.clock} h={clockH} m={clockM} r={0.2} rim="#4f7a68" />
      <mesh position={[S.lamp[0], 2.5, S.lamp[2]]} material={M.cord}><boxGeometry args={[0.012, 0.4, 0.012]} /></mesh>
      <mesh position={[S.lamp[0], 2.22, S.lamp[2]]} material={M.shadeL}><cylinderGeometry args={[0.1, 0.3, 0.26, 28, 1, true]} /></mesh>
      <NightLights target={[0, 1.2, -1.7]} sun={[S.lamp[0], 2.1, S.lamp[2] + 0.3]} keyColor="#ffd3a0" keyI={0.7}
        lamps={[{ p: [S.lamp[0], 2.1, S.lamp[2] + 0.1], color: "#ffcf98", i: 6.5, d: 7, shadow: true }, { p: [1.3, 1.9, -2.9], color: "#6f8ce8", i: 1.8, d: 5 }, { p: [0.4, 2.4, 0.4], color: "#ffd9b0", i: 0.5, d: 6 }, { p: [0.3, 0.7, 0.9], color: "#ffc890", i: 1.6 * front, d: 3.5, decay: 1.4 },
          ...(glowK > 0 ? [{ p: [S.burner[0], 1.35, S.burner[2] + 0.1] as V3, color: "#ff9a3a", i: 4.5 * glowK, d: 3.2, decay: 1.6 }] : [])]} fill={0.5} env={0.12} />
      <NightView p={[1.3, 2.1, -6.5]} w={16} h={10} seed={5} moonX={0.3} />
    </group>
  );
};
void cyl;
