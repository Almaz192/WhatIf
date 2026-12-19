// What If 11 "Bank Vault": the vault, one room for the whole video. Re-dressed from What If 09 (world/usb/vaultD.tsx: the round door frame, plates, bolts,
// deposit boxes; copied, that file belongs to a finished video), seen from the INSIDE. Metres, y up.
//   room x -3.2..3.2, z -7..4, height 4.2 | the round door in the wall z = 4 | the yellow line z = LINE | the black pouch z = POUCH | gold z ~ -4.9 | cash x ~ 2.4
// Pure functions of the frame; geometry is built once (memo).
import React, { useContext } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HDRI } from "../../engine/assets";
import { StageCtx } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { billMaterials } from "../ten/money";
import { Parts, add, box, canvasTex, cyl, mergeAll, rbox, std } from "../ten/motelKit";
import { memo, useCamRange } from "../util";
import { Backdrop, Inst, V3, rng, setInst, setInstColor } from "../usb/kitB";

export const ROOM = { x: 3.2, z0: -7, z1: 4, h: 4.2 };
export const LINE = 2.2;                           // the middle of the yellow line
export const POUCH: V3 = [0.12, 0, 1.3];
export const GOLD: V3 = [-0.6, 0.14, -4.95];       // the middle of the pyramid's base
export const GOLD_TOP = 0.14 + 8 * 0.062;
export const CASH = { x0: 1.85, x1: 2.95, z0: -3.5, z1: -0.7, y: 0.46 };
export const BAR = { l: 0.3, w: 0.108, h: 0.06 };
const TAU = Math.PI * 2, C: V3 = [0, 1.55, 0], R = 1.2;

const turned = (pts: [number, number][], seg = 96) => pts.slice(1).map((b, i) => {
  const a = pts[i], g = new THREE.LatheGeometry([new THREE.Vector2(Math.max(1e-4, a[0]), a[1]), new THREE.Vector2(Math.max(1e-4, b[0]), b[1])], seg);
  g.rotateX(Math.PI / 2); return g;
});

// ================================================================ textures + materials
const brushed = () => canvasTex("v11Brushed", 512, 512, (g) => {
  const r = rng(41); g.fillStyle = "#e6e9ee"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(60,70,90,${0.03 + 0.05 * r()})` : `rgba(255,255,255,${0.04 + 0.08 * r()})`; g.fillRect(r() * 512 - 100, r() * 512, 120 + r() * 300, 1 + r() * 3); }
}, [0.6, 0.6]);
/** sharper at grazing angles, so thin lines do not sparkle while the camera flies */
const soft = (t: THREE.Texture) => { t.anisotropy = 16; return t; };
const tiles = () => canvasTex("v11Tiles", 1024, 1024, (g) => {
  const r = rng(9);
  g.fillStyle = "#3b4357"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const v = r() * 10, dk = (x + y) % 2 ? 0 : 14;
    g.fillStyle = `rgb(${112 + v - dk},${122 + v - dk},${146 + v - dk})`; g.beginPath(); g.roundRect(x * 512 + 7, y * 512 + 7, 498, 498, 12); g.fill();
    for (let k = 0; k < 14; k++) { const X0 = x * 512 + 40 + r() * 400, Y0 = y * 512 + 40 + r() * 400, a = r() * 6.3, l = 14 + r() * 74; g.strokeStyle = `rgba(${r() < 0.6 ? "190,202,230" : "64,72,98"},${0.1 + 0.1 * r()})`; g.lineWidth = 3 + r() * 2.5; g.beginPath(); g.moveTo(X0, Y0); g.quadraticCurveTo(X0 + Math.cos(a) * l * 0.5 + 6, Y0 + Math.sin(a) * l * 0.5 - 6, X0 + Math.cos(a) * l, Y0 + Math.sin(a) * l); g.stroke(); }
    g.strokeStyle = "rgba(190,202,230,.22)"; g.lineWidth = 8; g.beginPath(); g.moveTo(x * 512 + 16, y * 512 + 496); g.lineTo(x * 512 + 16, y * 512 + 16); g.lineTo(x * 512 + 496, y * 512 + 16); g.stroke();
    for (const [bx, by] of [[34, 34], [478, 34], [34, 478], [478, 478]]) { g.fillStyle = "#515b76"; g.beginPath(); g.arc(x * 512 + bx, y * 512 + by, 9, 0, 7); g.fill(); g.fillStyle = "#a9b5d2"; g.beginPath(); g.arc(x * 512 + bx - 1.5, y * 512 + by - 1.5, 5.5, 0, 7); g.fill(); }
    for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,70,96" : "196,206,230"},${0.03 + 0.04 * r()})`; g.beginPath(); g.ellipse(x * 512 + 60 + r() * 390, y * 512 + 60 + r() * 390, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
  }
}, [1 / 1.8, 1 / 1.8]);
const boxFront = () => canvasTex("v11Box", 384, 256, (g) => {
  g.fillStyle = "#b9c3d6"; g.fillRect(0, 0, 384, 256);
  g.strokeStyle = "#6b7892"; g.lineWidth = 12; g.beginPath(); g.roundRect(20, 20, 344, 216, 16); g.stroke();
  g.strokeStyle = "#e6ecf6"; g.lineWidth = 5; g.beginPath(); g.roundRect(30, 30, 324, 196, 12); g.stroke();
  g.fillStyle = "#e9c772"; g.beginPath(); g.roundRect(132, 52, 120, 48, 8); g.fill(); g.strokeStyle = "#6d4b1e"; g.lineWidth = 5; g.stroke();
  for (const x of [112, 272]) { g.fillStyle = "#6d4b1e"; g.beginPath(); g.arc(x, 165, 30, 0, 7); g.fill(); g.fillStyle = "#e8c67e"; g.beginPath(); g.arc(x, 165, 22, 0, 7); g.fill(); g.fillStyle = "#2a1a0a"; g.beginPath(); g.arc(x, 159, 8, 0, 7); g.fill(); g.fillRect(x - 4, 160, 8, 20); }
});
/** the stamp on top of a gold bar (no real mint) */
const stampTex = () => canvasTex("v11Stamp", 512, 180, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 180);
  g.strokeStyle = "#b07a1c"; g.lineWidth = 7; g.beginPath(); g.roundRect(26, 22, 460, 136, 20); g.stroke();
  g.fillStyle = "#a8701a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 62px Arial, sans-serif"; g.fillText("FINE GOLD", 256, 66); g.font = "900 46px Arial, sans-serif"; g.fillText("27 LB", 256, 122);
});
/** the number pressed into the long side of a bar */
const serialTex = () => canvasTex("v11Serial", 512, 96, (g) => { g.clearRect(0, 0, 512, 96); g.fillStyle = "rgba(146,88,10,.95)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 62px Arial, sans-serif"; g.fillText("No 7204816", 270, 52); g.beginPath(); g.arc(44, 48, 27, 0, 7); g.lineWidth = 8; g.strokeStyle = g.fillStyle; g.stroke(); g.beginPath(); g.moveTo(44, 32); g.lineTo(58, 60); g.lineTo(30, 60); g.closePath(); g.fill(); });
const serialGeo = () => memo("v11:serialGeo", () => { const gs = [0, Math.PI].map((ry) => { const g = new THREE.PlaneGeometry(0.17, 0.032); g.rotateX(-Math.atan(0.011 / (BAR.h - 0.012))); g.translate(0, BAR.h / 2, BAR.w / 2 - 0.0055 + 0.0022); g.rotateY(ry); return g; }); return mergeAll(gs); });
const serialMat = () => memo("v11:serialM", () => std("#ffffff", 0.45, 0.3, { map: serialTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const stampGeo = () => memo("v11:stampGeo", () => { const g = new THREE.PlaneGeometry(0.215, 0.066); g.rotateX(-Math.PI / 2); g.translate(0, BAR.h + 0.0025, 0); return g; });
/** the painted line: a worn band of floor paint, thin dark dirt along its edges */
const lineTex = () => canvasTex("v11Line", 2048, 96, (g) => {
  const r = rng(17); g.clearRect(0, 0, 2048, 96); g.fillStyle = "#ffc814"; g.fillRect(0, 9, 2048, 78);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 260; i++) { const e = r() < 0.5, x = r() * 2048; g.globalAlpha = 0.5 + 0.5 * r(); g.beginPath(); g.ellipse(x, e ? 9 : 87, 5 + r() * 22, 1.5 + r() * 4.5, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.25 + 0.5 * r(); g.lineWidth = 1.5 + r() * 3; const x = r() * 2048, y = 14 + r() * 68; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + r() * 70, y + (r() - 0.5) * 26); g.stroke(); }
  g.globalCompositeOperation = "source-atop"; g.globalAlpha = 1;
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,80,10" : "255,240,150"},${0.06 + 0.1 * r()})`; g.beginPath(); g.ellipse(r() * 2048, r() * 96, 30 + r() * 90, 6 + r() * 14, r(), 0, 7); g.fill(); }
});
/** the worn white walkway: two thin lines and chevrons that point to the door */
const walkTex = () => canvasTex("v11Walk", 512, 1024, (g) => {
  const r = rng(23); g.clearRect(0, 0, 512, 1024); g.fillStyle = "rgba(222,231,250,.62)"; g.fillRect(22, 0, 14, 1024); g.fillRect(476, 0, 14, 1024);
  for (const y of [250, 560, 870]) { g.beginPath(); g.moveTo(256, y + 70); g.lineTo(346, y); g.lineTo(346, y - 44); g.lineTo(256, y + 26); g.lineTo(166, y - 44); g.lineTo(166, y); g.closePath(); g.fill(); }
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 520; i++) { g.globalAlpha = 0.3 + 0.6 * r(); g.beginPath(); g.ellipse(r() * 512, r() * 1024, 2 + r() * 9, 1 + r() * 4, r() * 3, 0, 7); g.fill(); }
});
const glowTex = () => canvasTex("v11Glow", 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 8, 128, 128, 126); q.addColorStop(0, "rgba(255,196,60,.85)"); q.addColorStop(0.5, "rgba(255,176,40,.3)"); q.addColorStop(1, "rgba(255,170,30,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
const decal = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => std("#ffffff", 0.7, 0, { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
const M = () => memo("v11:mats", () => {
  const ds = { side: THREE.DoubleSide } as const, gl = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  return {
    panel: std("#7288ba", 0.6, 0.2, { map: brushed() }), panel2: std("#647aab", 0.64, 0.2, { map: brushed() }), gap: std("#252d44", 0.9), plate: std("#8d9fca", 0.5, 0.3, { map: brushed() }),
    steel: std("#cdd6e6", 0.32, 0.65, { map: brushed(), ...ds }), steelD: std("#8391ae", 0.4, 0.6, { map: brushed(), ...ds }), dark: std("#333d5c", 0.5, 0.5, ds),
    brass: std("#e8ac3e", 0.32, 0.7, { emissive: new THREE.Color("#6a3e08"), emissiveIntensity: 0.4, ...ds }), tunnel: std("#b9c4da", 0.4, 0.5, { map: brushed(), ...ds }),
    floor: std("#ffffff", 0.52, 0.05, { map: soft(tiles()) }), line: decal(lineTex(), { emissive: new THREE.Color("#ffb400"), emissiveMap: lineTex(), emissiveIntensity: 0.3 }), walk: decal(walkTex()), ledR: gl("#ff3a20", 2.4), white: std("#e4e9f4", 0.45, 0.1),
    ceil: std("#4a5674", 0.85), beam: std("#5d6b8e", 0.6, 0.3), tube: gl("#f2f6ff", 2.3), wall: std("#3c4868", 0.8), rack: std("#3f4c70", 0.5, 0.4), wood: std("#a87545", 0.85), table: std("#54628a", 0.5, 0.4),
    boxF: std("#ffffff", 0.42, 0.35, { map: boxFront() }), rivet: std("#b7c3da", 0.32, 0.6), frame: std("#1b2031", 0.5, 0.3), glass: std("#0a0d16", 0.2, 0.1), lobby: gl("#dfeaff", 1.15), lobbyF: gl("#b9c8e6", 0.95),
  } as Record<string, THREE.Material>;
});
export const goldMat = () => memo("v11:gold", () => std("#ffd540", 0.27, 0.55, { emissive: new THREE.Color("#c27f00"), emissiveIntensity: 0.62 }));
const silverMat = () => memo("v11:silver", () => std("#d3dbe8", 0.28, 0.75, { emissive: new THREE.Color("#4a5468"), emissiveIntensity: 0.35 }));
const stampMat = () => memo("v11:stamp", () => std("#ffe066", 0.32, 0.45, { map: stampTex(), emissive: new THREE.Color("#b87a00"), emissiveIntensity: 0.4 }));
/** a cast bar: a bevelled trapezoid, long side along x, its bottom centre at the origin */
export const barGeo = () => memo("v11:barGeo", () => {
  const { l, w, h } = BAR, b = 0.008, lv: [number, number, number][] = [[0, 0.004, 0], [b, 0, b], [h - b, 0.011, 0], [h, 0.018, 0]], ring: V3[][] = [];
  for (const [y, ins] of lv) { const x = l / 2 - ins, z = w / 2 - ins; ring.push([[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]]); }
  const P: number[] = [], q = (a: V3, c: V3, d: V3, e: V3) => P.push(...a, ...c, ...d, ...a, ...d, ...e);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; q(ring[i][k], ring[i][n], ring[i + 1][n], ring[i + 1][k]); }
  q(ring[3][0], ring[3][1], ring[3][2], ring[3][3]); q(ring[0][3], ring[0][2], ring[0][1], ring[0][0]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
});
/** one gold bar (with the stamp): the hero's bars */
export const GoldBar: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh geometry={barGeo()} material={goldMat()} castShadow receiveShadow layers={NOINK} />
    <mesh geometry={stampGeo()} material={stampMat()} receiveShadow layers={NOINK} />
    <mesh geometry={serialGeo()} material={serialMat()} layers={NOINK} renderOrder={1} />
  </group>
);

// ================================================================ the door wall: its own space, the front looks to +z at z = 0 (placed turned round at z = ROOM.z1)
const buildDoorWall = (): Parts => {
  const P: Parts = {}, X = ROOM.x;
  const hole = (sh: THREE.Shape, r: number) => { const h = new THREE.Path(); h.absarc(0, C[1], r, 0, TAU, true); sh.holes.push(h); return sh; };
  const rect = (x0: number, x1: number, y0: number, y1: number) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
  const slab = new THREE.ExtrudeGeometry(hole(rect(-X - 0.2, X + 0.2, 0, ROOM.h + 0.1), 1.34), { depth: 0.4, bevelEnabled: false, curveSegments: 72 }); slab.translate(0, 0, -0.46); add(P, "gap", slab);
  const plate = new THREE.ExtrudeGeometry(hole(rect(-1.74, 1.74, 0.03, 3.28), 1.5), { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 72 }); plate.translate(0, 0, -0.02); add(P, "plate", plate);
  let k = 0;
  const pan = (x0: number, x1: number, y0: number, y1: number) => rbox(P, k++ % 3 === 1 ? "panel2" : "panel", [(x0 + x1) / 2, (y0 + y1) / 2, 0], [x1 - x0 - 0.045, y1 - y0 - 0.045, 0.13], 0.03);
  for (const s of [-1, 1]) for (const [a, b] of [[1.8, 2.5], [2.5, 3.2]]) for (const [y0, y1] of [[0.03, 1.05], [1.05, 2.2], [2.2, 3.3], [3.3, 4.18]]) pan(s > 0 ? a : -b, s > 0 ? b : -a, y0, y1);
  for (const [a, b] of [[-1.8, -1.2], [1.2, 1.8]]) pan(a, b, 3.32, 4.18);
  const at = (mk: string, pts: [number, number][]) => { for (const g of turned(pts)) { g.translate(0, C[1], 0); add(P, mk, g); } };
  at("steel", [[1.66, 0.08], [1.66, 0.2], [1.62, 0.25], [1.46, 0.25], [1.43, 0.21]]);
  at("steelD", [[1.43, 0.21], [1.43, 0.08], [1.36, 0.06], [1.36, -0.08], [1.28, -0.1], [1.28, -0.24]]);
  at("tunnel", [[1.28, -0.24], [R, -0.26], [R, -0.64]]);
  for (const [r, t, z] of [[1.405, 0.022, 0.1], [R + 0.012, 0.028, -0.25]]) { const g = new THREE.TorusGeometry(r, t, 10, 96); g.translate(0, C[1], z); add(P, "brass", g); }
  // the door leaf outside, swung wide open: only its rim and bolts are seen through the opening
  const leaf: THREE.BufferGeometry[] = [...turned([[0, 0.16], [1.3, 0.16], [1.38, 0.1], [1.38, -0.3], [1.2, -0.44], [0, -0.44]])];
  for (const g of leaf) { g.translate(-1.5, 0, 0); g.rotateY(-1.95); g.translate(1.5, C[1], -0.95); add(P, "steelD", g); }
  // the lobby behind the opening: a bright wall, a floor, two dark columns
  box(P, "lobby", [-4, 4], [0.36, 4], [-4.6, -4.5]); box(P, "lobbyF", [-4, 4], [0.2, 0.34], [-4.5, -0.66]);
  box(P, "lobbyF", [-4, 4], [2.62, 2.74], [-4.49, -4.4]); for (const x of [-1.5, -0.5, 0.5, 1.5]) box(P, "lobbyF", [x - 0.05, x + 0.05], [0.34, 4], [-4.49, -4.42]);
  return P;
};
// ================================================================ the room: floor, ceiling, racks, pallets, the cash table
const buildRoom = (): Parts => {
  const P: Parts = {}, X = ROOM.x, { z0, z1, h } = ROOM;
  box(P, "wall", [-X - 0.2, -X], [0, h], [z0 - 0.1, z1]); box(P, "wall", [X, X + 0.2], [0, h], [z0 - 0.1, z1]); box(P, "wall", [-X, X], [0, h], [z0 - 0.2, z0]);
  box(P, "ceil", [-X, X], [h, h + 0.1], [z0, z1]);
  for (let z = z0 + 0.5; z < z1; z += 1.75) box(P, "beam", [-X, X], [h - 0.2, h - 0.002], [z, z + 0.2]);
  for (const x of [-1.5, 1.5]) for (let z = z0 + 0.95; z < z1 - 0.9; z += 1.75) { box(P, "beam", [x - 0.2, x + 0.2], [h - 0.1, h - 0.03], [z, z + 1.0]); box(P, "tube", [x - 0.15, x + 0.15], [h - 0.13, h - 0.105], [z + 0.05, z + 0.95]); }
  for (const s of [-1, 1]) box(P, "steel", s < 0 ? [-X + 0.002, -X + 0.06] : [X - 0.06, X - 0.002], [0.002, 0.16], [z0, z1 - 0.1]);   // skirting
  // under the ceiling: two pipes with clamps, a duct with a grille, sprinklers, two security cameras
  for (const [x, rr, y] of [[-2.72, 0.075, 3.86], [-2.48, 0.045, 3.9], [2.66, 0.06, 3.88]]) { const g = new THREE.CylinderGeometry(rr, rr, z1 - z0 - 0.04, 18); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); add(P, rr > 0.05 ? "steel" : "brass", g); }
  for (let z = z0 + 1.1; z < z1 - 0.4; z += 1.75) { box(P, "dark", [-2.83, -2.4], [3.75, 4.05], [z, z + 0.07]); box(P, "dark", [2.56, 2.76], [3.78, 4.05], [z, z + 0.07]); }
  box(P, "plate", [-0.42, 0.42], [h - 0.34, h - 0.15], [z0 + 0.6, z1 - 1.2]); for (let z = z0 + 1.25; z < z1 - 1.6; z += 1.75) { box(P, "dark", [-0.3, 0.3], [h - 0.352, h - 0.335], [z, z + 0.62]); for (let i = 0; i < 5; i++) box(P, "steel", [-0.28, 0.28], [h - 0.366, h - 0.348], [z + 0.05 + i * 0.115, z + 0.1 + i * 0.115]); }
  for (const [x, z] of [[0.95, -3.1], [-0.95, -1.35], [0.95, 0.4], [-0.95, 2.1]]) { cyl(P, "brass", [x, h - 0.4, z], 0.02, 0.02, 0.3); cyl(P, "brass", [x, h - 0.42, z], 0.06, 0.06, 0.02); }
  for (const [x, y, z, ry] of [[2.05, 3.5, z0 + 0.55, -0.5], [-2.0, 3.6, z1 - 0.65, 2.6]]) { const T = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, ry, 0, "YXZ")), new THREE.Vector3(1, 1, 1));
    for (const [k, w, hh, d, p] of [["white", 0.2, 0.17, 0.4, [0, 0, 0.1]], ["dark", 0.24, 0.03, 0.46, [0, 0.105, 0.13]], ["glass", 0.14, 0.12, 0.04, [0, -0.005, 0.305]], ["ledR", 0.026, 0.026, 0.02, [0.075, 0.06, 0.304]], ["dark", 0.07, 0.07, 0.5, [0, 0.16, -0.25]]] as [string, number, number, number, V3][]) { const g = new THREE.BoxGeometry(w, hh, d); g.translate(...p); g.applyMatrix4(T); add(P, k, g); } }
  // the back rack: three shelves (gold on them)
  for (const y of [0.32, 1.06, 1.8, 2.54]) box(P, "rack", [-2.9, 2.9], [y - 0.05, y], [z0 + 0.02, z0 + 0.52]);
  for (const x of [-2.9, -1.45, 0, 1.45, 2.9]) box(P, "rack", [x - 0.04, x + 0.04], [0, 2.62], [z0 + 0.5, z0 + 0.56]);
  // pallets
  const pallet = (x: number, z: number, w: number, d: number) => { for (const k of [-1, 0, 1]) box(P, "wood", [x + (k * (w - 0.1)) / 2 - 0.05, x + (k * (w - 0.1)) / 2 + 0.05], [0.002, 0.1], [z - d / 2, z + d / 2]); for (let i = 0; i < 6; i++) { const q = z - d / 2 + (i + 0.5) * (d / 6); box(P, "wood", [x - w / 2, x + w / 2], [0.1, 0.138], [q - d / 14, q + d / 14]); } };
  pallet(GOLD[0], GOLD[2], 2.1, 1.1); pallet(-2.35, -2.5, 1.0, 1.3); pallet(-2.35, -0.6, 1.0, 1.0);
  // the cash table
  box(P, "table", [CASH.x0 - 0.06, CASH.x1 + 0.06], [CASH.y - 0.05, CASH.y], [CASH.z0 - 0.06, CASH.z1 + 0.06]);
  for (const x of [CASH.x0, CASH.x1]) for (const z of [CASH.z0, (CASH.z0 + CASH.z1) / 2, CASH.z1]) box(P, "rack", [x - 0.035, x + 0.035], [0.002, CASH.y - 0.05], [z - 0.035, z + 0.035]);
  return P;
};
const Merged: React.FC<{ id: string; make: () => Parts; noCast?: string[] }> = ({ id, make, noCast = [] }) => {
  const list = memo(`v11:merged:${id}`, () => Object.entries(make()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry])), m = M();
  return <>{list.map(([k, g]) => <mesh key={k} geometry={g} material={m[k]} layers={NOINK} castShadow={!["ceil", "beam", "gap", "tube", "lobby", "lobbyF", "wall", ...noCast].includes(k)} receiveShadow frustumCulled={false} />)}</>;
};

// ================================================================ the things in it (instanced)
type I = { p: V3; r: V3; c?: number };
/** deposit boxes on the side walls and over the back rack */
const boxes = () => memo("v11:boxes", () => {
  const a: I[] = [], W = 0.49, H = 0.325, X = ROOM.x;
  for (let y = 0; y < 12; y++) {
    for (let z = 0; z < 22; z++) for (const s of [-1, 1]) a.push({ p: [s * (X - 0.02), 0.2 + H * (y + 0.5), ROOM.z0 + 0.12 + W * (z + 0.5)], r: [0, (-s * Math.PI) / 2, 0] });
    if (y >= 7 || true) for (let x = 0; x < 13; x++) a.push({ p: [-3.18 + W * (x + 0.5), 0.2 + H * (y + 0.5), ROOM.z0 + 0.02], r: [0, 0, 0] });
  }
  return a;
});
const Boxes: React.FC = () => { const a = boxes(), tint = ["#ffffff", "#e8eefb", "#d4dcee", "#f6ecd8"]; return (
  <Inst geo={memo("v11:boxGeo", () => new RoundedBoxGeometry(0.465, 0.3, 0.05, 2, 0.012))} mat={M().boxF} count={a.length} receive fill={(im) => { const r = rng(5); a.forEach((d, i) => { setInst(im, i, d.p, d.r); setInstColor(im, i, tint[Math.floor(r() * 4)]); }); }} />); };
/** the pyramid + the bars on the rack; `taken` hides that many bars of the top layer */
const goldBars = () => memo("v11:goldBars", () => {
  const a: I[] = [], r = rng(27), py = BAR.l + 0.012, pz = BAR.w + 0.006;
  for (let L = 0; L < 8; L++) { const nx = 6 - Math.floor(L / 2), nz = 9 - L; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) a.push({ p: [GOLD[0] + (i - (nx - 1) / 2) * py, GOLD[1] + L * 0.062, GOLD[2] + (k - (nz - 1) / 2) * pz], r: [0, (r() - 0.5) * 0.04, 0] }); }
  for (const y of [0.32, 1.06, 1.8]) for (let c = 0; c < 16; c++) { const x = -2.68 + c * 0.357, n = 3 + Math.floor(r() * 4); if (Math.abs(((x + 2.9) % 1.45) - 0) < 0.14) continue; for (let L = 0; L < n; L++) for (let k = 0; k < 3; k++) a.push({ p: [x, y + 0.002 + L * 0.062, ROOM.z0 + 0.17 + k * 0.118], r: [0, (r() - 0.5) * 0.05, 0] }); }
  return a;
});
const silverBars = () => memo("v11:silverBars", () => {
  const a: I[] = [], r = rng(31);
  for (const [z, nz, nl] of [[-2.5, 9, 7], [-0.6, 7, 5]]) for (let L = 0; L < nl; L++) for (let i = 0; i < 3; i++) for (let k = 0; k < nz - L; k++) a.push({ p: [-2.35 + (i - 1) * 0.312, 0.14 + L * 0.062, z + (k - (nz - L - 1) / 2) * 0.114], r: [0, (r() - 0.5) * 0.04, 0] });
  return a;
});
export const GoldPile: React.FC<{ taken?: number }> = ({ taken = 0 }) => { const a = goldBars(), top = 206; void top; return (
  <>{([[barGeo(), goldMat()], [stampGeo(), stampMat()], [serialGeo(), serialMat()]] as [THREE.BufferGeometry, THREE.Material][]).map(([g, mt], q) => <Inst key={q} geo={g} mat={mt} count={a.length} cast={!q} receive fill={(im) => { const first = a.findIndex((b) => Math.abs(b.p[1] - (GOLD[1] + 7 * 0.062)) < 1e-6); a.forEach((b, i) => setInst(im, i, b.p, q === 1 ? [0, b.r[1] + Math.PI, 0] : b.r, i >= first && i < first + taken ? 0 : 1)); }} />)}</>); };
const Silver: React.FC = () => { const a = silverBars(); return <Inst geo={barGeo()} mat={silverMat()} count={a.length} cast receive fill={(im) => a.forEach((b, i) => setInst(im, i, b.p, b.r))} />; };
export const BUN = { w: 0.25, h: 0.034, d: 0.107 };      // a cartoon-fat banded bundle
export const bunGeo = () => memo("v11:bunGeo", () => { const g = new THREE.BoxGeometry(BUN.w, BUN.h, BUN.d); g.translate(0, BUN.h / 2, 0); return g; });
export const bunBand = () => memo("v11:bunBand", () => { const g = new THREE.BoxGeometry(0.05, BUN.h + 0.003, BUN.d + 0.003); g.translate(0, BUN.h / 2, 0); return g; });
const cashPile = () => memo("v11:cash", () => {
  const a: I[] = [], r = rng(40), nx = 4, nz = 24, px = 0.268, pz = 0.1145;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const u = k / (nz - 1), top = 12 + i * 4.2 + 5 * Math.sin(u * 9.5 + i) + 7 * Math.exp(-(((u - 0.45) / 0.22) ** 2)), n = Math.max(5, Math.round(top + (r() - 0.5) * 2.4));
    for (let L = 0; L < n; L++) a.push({ p: [CASH.x0 + 0.14 + i * px + (r() - 0.5) * 0.012, CASH.y + 0.001 + L * (BUN.h + 0.0008), CASH.z0 + 0.06 + k * pz + (r() - 0.5) * 0.006], r: [0, (r() - 0.5) * 0.09, 0] });
  }
  return a;
});
/** greener paper for the bundles (the shared bill materials stay untouched) */
export const cashMats = () => memo("v11:cashMats", () => { const B = billMaterials(), t = (m: THREE.Material, c: string) => { const n = (m as THREE.MeshStandardMaterial).clone(); n.color.set(c); return n; }; const e = t(B.stack[0], "#a9dc96"), a = t(B.stack[2], "#b4e6a2"), b = t(B.stack[3], "#b4e6a2"), bd = t(B.band[0], "#ffffff"); return { stack: [e, e, a, b, e, e] as THREE.Material[], band: [bd, bd, bd, bd, bd, bd] as THREE.Material[], bill: t(B.hundred, "#b4e6a2"), billBack: t(B.hundredBack, "#b4e6a2") }; });
const Cash: React.FC = () => { const a = cashPile(), B = cashMats(); return (<>
  <Inst geo={bunGeo()} mat={B.stack} count={a.length} cast receive fill={(im) => a.forEach((b, i) => setInst(im, i, b.p, b.r))} />
  <Inst geo={bunBand()} mat={B.band} count={a.length} fill={(im) => a.forEach((b, i) => setInst(im, i, b.p, b.r))} />
</>); };

// ================================================================ the clock: a red seven-segment display, "1:00" .. "0:00"
const SEG: Record<string, string> = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
const drawClock = (g: CanvasRenderingContext2D, s: number) => {
  g.fillStyle = "#08090f"; g.fillRect(0, 0, 768, 288);
  const txt = `${Math.floor(s / 60)}${String(s % 60).padStart(2, "0")}`, W = 150, H = 210, t = 30, y = 39;
  const seg = (x: number, k: string, on: boolean) => {
    const c = on ? "#ffffff" : "#1c1418", h = (a: number, b: number) => { g.beginPath(); g.moveTo(a + 4, b); g.lineTo(a + 4 + t / 2, b - t / 2); g.lineTo(a + W - t - 4 - t / 2 + t, b - t / 2); g.lineTo(a + W - 4, b); g.lineTo(a + W - 4 - t / 2, b + t / 2); g.lineTo(a + 4 + t / 2, b + t / 2); g.closePath(); g.fill(); };
    const v = (a: number, b: number) => { const L = H / 2; g.beginPath(); g.moveTo(a, b + 5); g.lineTo(a + t / 2, b + 5 + t / 2); g.lineTo(a + t / 2, b + L - 5 - t / 2); g.lineTo(a, b + L - 5); g.lineTo(a - t / 2, b + L - 5 - t / 2); g.lineTo(a - t / 2, b + 5 + t / 2); g.closePath(); g.fill(); };
    g.fillStyle = c; if (k === "a") h(x, y); if (k === "g") h(x, y + H / 2); if (k === "d") h(x, y + H); if (k === "f") v(x, y); if (k === "b") v(x + W, y); if (k === "e") v(x, y + H / 2); if (k === "c") v(x + W, y + H / 2);
  };
  [60, 330, 555].forEach((x, i) => { for (const k of "abcdefg") seg(x, k, SEG[txt[i]].includes(k)); });
  g.fillStyle = "#ffffff"; for (const q of [95, 190]) { g.beginPath(); g.arc(268, q, 19, 0, 7); g.fill(); }
};
const clockMat = (s: number) => memo(`v11:clock:${s}`, () => new THREE.MeshBasicMaterial({ map: canvasTex(`v11clock${s}`, 768, 288, (g) => drawClock(g, s)), color: new THREE.Color(s === 0 ? "#ff2412" : "#ff3a22").multiplyScalar(2.1) }));
const Clock: React.FC<{ s: number; position: V3; rotY: number; w: number }> = ({ s, position, rotY, w }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0, 0]} scale={[w + 0.16, w * 0.375 + 0.16, 0.16]} geometry={memo("v11:unitBox", () => new THREE.BoxGeometry(1, 1, 1))} material={M().frame} layers={NOINK} castShadow />
    <mesh position={[0, 0, 0.086]} scale={[w, w * 0.375, 1]} geometry={memo("v11:unitPlane", () => new THREE.PlaneGeometry(1, 1))} material={clockMat(s)} layers={NOINK} />
  </group>
);

// ================================================================ light
const Lights: React.FC<{ f: number; alarm: number; gold?: number }> = ({ f, alarm, gold = 1 }) => {
  const a = alarm * (0.6 + 0.4 * Math.sin((f / 30) * TAU * 1.1));
  return (<>
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.5} rotation={40} />
    <hemisphereLight args={["#dfe8ff", "#6a6480", 1.15 - 0.35 * alarm]} />
    <directionalLight position={[-2.6, 9, 3.4]} target-position={[0, 0, -1.2]} intensity={1.75 - 0.5 * alarm} color="#fff4e4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02}
      shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6.5} shadow-camera-bottom={-6.5} shadow-camera-near={5} shadow-camera-far={14} />
    <pointLight position={[-0.6, 1.9, -4.6]} color="#ffdc94" intensity={9 * gold} distance={6} decay={1.5} />
    <pointLight position={[0, 1.7, 3.1]} color="#cfe0ff" intensity={7} distance={5} decay={1.4} />
    <pointLight position={[0, 3.2, 0.4]} color="#ff2a1c" intensity={11 * a} distance={9} decay={1.2} />
  </>);
};

/** the whole place. clock = the seconds shown; alarm 0..1 = the red pulse of the last seconds; taken = bars gone from the top of the pyramid */
export const VaultSet: React.FC<{ f: number; clock: number; alarm?: number; taken?: number; near?: number; gold?: number; lineK?: number }> = ({ f, clock, alarm = 0, taken = 0, near = 0.05, gold = 1, lineK = 0 }) => {
  useContext(StageCtx); useCamRange(near, 60);
  (M().line as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + 1.3 * lineK;
  return (<>
    <Backdrop color="#27304a" />
    <Lights f={f} alarm={alarm} gold={gold} />
    <group position={[0, 0, ROOM.z1]} rotation={[0, Math.PI, 0]}><Merged id="door" make={buildDoorWall} /></group>
    <Merged id="room" make={buildRoom} noCast={["white", "ledR", "brass", "plate", "dark", "glass", "steel"]} />
    {([["line", LINE, 6.26, 0.3], ["walk", -1.0, 2.1, 5.6]] as [string, number, number, number][]).map(([k, z, w, d]) => <mesh key={k} rotation={[-Math.PI / 2, 0, Math.PI]} position={[0, 0.0016, z]} scale={[w, d, 1]} material={M()[k]} layers={NOINK} receiveShadow geometry={memo("v11:unitPlane", () => new THREE.PlaneGeometry(1, 1))} />)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GOLD[0], 0.0024, GOLD[2] + 1.0]} scale={[3.4, 2.4, 1]} layers={NOINK} geometry={memo("v11:unitPlane", () => new THREE.PlaneGeometry(1, 1))} material={memo("v11:glowM", () => new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (ROOM.z0 + ROOM.z1) / 2]} layers={NOINK} receiveShadow material={M().floor}
      geometry={memo("v11:floorGeo", () => { const g = new THREE.PlaneGeometry(6.4, 11), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.4 + 0.1, uv.getY(i) * 11); return g; })} />
    <Boxes /><GoldPile taken={taken} /><Silver /><Cash />
    <Inst geo={memo("v11:hex", () => { const g = new THREE.CylinderGeometry(0.036, 0.04, 0.035, 6); g.rotateX(Math.PI / 2); return g; })} mat={M().brass} count={24} fill={(im) => { for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; setInst(im, i, [Math.cos(a) * 1.54, C[1] + Math.sin(a) * 1.54, ROOM.z1 - 0.262]); } }} />
    <Clock s={clock} position={[0, 2.58, ROOM.z1 - 0.34]} rotY={Math.PI} w={1.3} />
    {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 3.5, ROOM.z1 - 0.34]} material={M().steel} layers={NOINK} geometry={memo("v11:rod", () => new THREE.CylinderGeometry(0.022, 0.022, 1.26, 12))} />)}
    <Clock s={clock} position={[0, 3.08, ROOM.z0 + 0.62]} rotY={0} w={1.8} />
  </>);
};
void cyl;
