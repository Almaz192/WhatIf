// READY  <JewelShop f target size keyDir? keyI? fillI? street? /> with its own light; shot look "golden". The world frame of street.tsx. Points (metres):
//   FISH 0.42,1.0,-12.47 = the counter top under the middle of the bowl (diameter 0.3, free 0.2 around) | BUST.p -0.3,1.06,-12.68 (foot), BUST.chest = the print, height 0.42; it looks at +z
//   HERO_AT 0.42,0,-11.72 yaw 180 (customer; bend the spine ~22) | CLERK_AT -1.3,0,-13.5 | COP_AT 2.6,0,-10.6 | COUNTER x -2.4..2.0, z -12.95..-12.25, top 1.0
//   Cameras: counter [.55,1.5,-9.75]->[0,1.25,-13] fov 58, bust [-.1,1.42,-11.75]->BUST.chest fov 40, bowl with the bust [.95,1.3,-11.75]->[.12,1.16,-12.75] fov 44: with keyDir={KEY_FRONT};
//   over the bowl to the hero, BOOKS behind him [.1,1.25,-14.3]->[.3,1.35,-9] fov 50, the whole shop [-2.9,1.7,-14.2]->[1.6,1.15,-9.8] fov 62: with the default KEY_BACK.
// What If 18 "Talk to Animals" (agent S): INSIDE THE JEWELRY STORE after the theft. The SAME world frame as street.tsx: the shop is x -4..4, z -15..-9.35, floor y 0, ceiling 3.2; the window and
// the door look out on the evening street (police tape, BOOKS across the road). The customer stands on the +z side of the counter and looks at -z.
//   <JewelShop f target size keyDir? keyI? street? />   everything with the light. keyDir = the direction TO the main lamp (default: from behind the counter, it lights the face of the customer;
//                                                      KEY_FRONT for shots that look at the counter from the customer's side); street={false} leaves the outside out when no window is in view
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { Sky } from "../last/sky";
import { addGeo, box, cyl, P2, Parts, quad, SANS, SERIF, useTownMats, V3 } from "../ten/townKit";
import { canvasTex, std } from "../ten/motelKit";
import { Halo } from "../unrob/bank";
import { memo, rng } from "../util";
import { bustGeo, BUST_H, neckGeo, neckLine, mats18, Set18, SKY18, Street18 } from "./street";
const TAU = Math.PI * 2;

// ================================================================ the points
export const COUNTER = { x0: -2.4, x1: 2.0, z0: -12.95, z1: -12.25, top: 1.0 };
/** the middle of the bottom of the round bowl (diameter 0.3) on the counter */
export const FISH: V3 = [0.42, 1.0, -12.47];
/** the empty velvet bust: `p` = the middle of its foot, `chest` = the print of the necklace, h = its height; it looks at +z */
export const BUST = { p: [-0.3, 1.06, -12.68] as V3, chest: [-0.3, 1.06 + BUST_H * 0.42, -12.61] as V3, h: BUST_H };
/** the customer (yaw 180 = looks at the counter); bend him towards FISH. clerk = behind the counter, cop = by the door */
export const HERO_AT = { p: [0.42, 0, -11.72] as V3, yaw: 180 };
export const CLERK_AT = { p: [-1.3, 0, -13.5] as V3, yaw: 0 }, COP_AT = { p: [2.6, 0, -10.6] as V3, yaw: -140 };
export const KEY_BACK: V3 = [-0.42, 0.72, -0.62], KEY_FRONT: V3 = [-0.5, 0.75, 0.6];

// ================================================================ textures
/** black velvet with the print of the necklace that lay there: a pale dusty edge round the dark, clean shapes of the stones and the big drop */
const printTex = () => canvasTex("a18print", 2048, 1024, (g) => {
  const W = 2048, H = 1024, r = rng(4), VEL = "#1d1822"; g.fillStyle = VEL; g.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "150,140,165"},${0.05 * r()})`; g.fillRect(r() * W, r() * H, 3, 7); }
  const at = (s: number): [number, number] => { const [a, t] = neckLine(s); return [(a / TAU + 0.5) * W, (1 - t) * H]; }, N = 23, [x, y] = at(0), P = Array.from({ length: N }, (_, i) => { const s = (i / (N - 1)) * 2 - 1; return [...at(s), 1 - 0.42 * Math.abs(s)]; });
  const drop = (k: number) => { g.save(); g.translate(x, y + 96); g.scale(k, k); g.beginPath(); g.moveTo(0, -72); g.bezierCurveTo(40, -34, 58, -4, 47, 30); g.bezierCurveTo(33, 66, -33, 66, -47, 30); g.bezierCurveTo(-58, -4, -40, -34, 0, -72); g.fill(); g.restore(); };
  const all = (grow: number) => { for (const [a, b, k] of P) { g.beginPath(); g.ellipse(a, b, 17 * k + grow, 21 * k + grow, 0, 0, 7); g.fill(); } };
  g.filter = "blur(18px)"; g.fillStyle = "rgba(150,140,156,.3)"; all(24); drop(1.5); g.filter = "blur(3px)"; g.fillStyle = "#8f8594"; all(5); drop(1.12); g.filter = "blur(4px)"; g.fillStyle = "rgba(52,44,58,.42)"; all(-7); drop(0.62);
  g.filter = "none"; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(29,24,34,${0.32 * r()})`; const a = r() * 6.28, k = P[Math.floor(r() * N)], d = r() * 34; g.fillRect(k[0] + Math.cos(a) * d, k[1] + Math.sin(a) * d, 4, 9); } for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(29,24,34,${0.3 * r()})`; g.fillRect(x - 60 + r() * 120, y + 20 + r() * 150, 4, 9); }
});
const parquet = () => canvasTex("a18parquet", 1024, 1024, (g) => { const r = rng(15); g.fillStyle = "#3c2214"; g.fillRect(0, 0, 1024, 1024); const w = 128, L = 512; for (let j = -4; j < 12; j++) for (let i = -4; i < 6; i++) { const v = r() * 34, c = `rgb(${128 + v},${78 + v * 0.75},${44 + v * 0.5})`, x = (i * 2 * w * 2) % 2048, y = j * w; g.fillStyle = c; const X = ((x + (j % 4) * w) % 1024 + 1024) % 1024; for (const d of [0, -1024]) g.fillRect(X + d + 2, y + 2, L - 4, w - 4); } for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? "50,24,10" : "220,160,100"},.1)`; g.lineWidth = 1 + r() * 2; const x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 + r() * 160, y + r() * 4); g.stroke(); } });
const damask = () => canvasTex("a18damask", 512, 512, (g) => { g.fillStyle = "#1f5a45"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#2a6b52"; for (const [x, y] of [[128, 128], [384, 384]]) for (const d of [0, 1]) { g.save(); g.translate(x, y); if (d) g.scale(-1, 1); g.beginPath(); g.moveTo(0, -96); g.bezierCurveTo(54, -58, 62, -8, 18, 22); g.bezierCurveTo(56, 26, 48, 74, 0, 96); g.fill(); g.restore(); } g.fillStyle = "#3a7d60"; for (const [x, y] of [[128, 128], [384, 384], [384, 128], [128, 384]]) { g.beginPath(); g.ellipse(x, y, 11, 18, 0, 0, 7); g.fill(); } });
const cardTex = () => canvasTex("a18card", 1024, 512, (g) => { g.fillStyle = "#fbf3e0"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "#b98a34"; g.lineWidth = 18; g.strokeRect(26, 26, 972, 460); g.fillStyle = "#1c1420"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 158px ${SANS}`; g.fillText("DIAMOND", 512, 176, 900); g.fillText("NECKLACE", 512, 344, 900); });
const tentTex = () => canvasTex("a18tent", 256, 256, (g) => { g.fillStyle = "#ffd21c"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#17130c"; g.font = `900 200px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1", 128, 138); });
const posterTex = () => canvasTex("a18poster", 512, 700, (g) => { const l = g.createLinearGradient(0, 0, 0, 700); l.addColorStop(0, "#5a1a2a"); l.addColorStop(1, "#8a3340"); g.fillStyle = l; g.fillRect(0, 0, 512, 700); g.strokeStyle = "#f0c468"; g.lineWidth = 34; g.beginPath(); g.arc(256, 420, 128, 0, 7); g.stroke(); g.fillStyle = "#dff3f8"; g.beginPath(); g.moveTo(186, 200); g.lineTo(326, 200); g.lineTo(366, 246); g.lineTo(256, 340); g.lineTo(146, 246); g.fill(); g.fillStyle = "#9fd4e4"; g.beginPath(); g.moveTo(146, 246); g.lineTo(366, 246); g.lineTo(256, 340); g.fill(); g.fillStyle = "#f6dc9a"; g.font = `400 76px ${SERIF}`; g.textAlign = "center"; g.fillText("FOREVER", 256, 640); });
const M = () => memo("a18j:mats", () => ({
  jWall: std("#ffffff", 0.85, 0, { map: damask() }), jWain: std("#174536", 0.5), jCeil: std("#d6cab6", 0.9), jFloor: std("#d8c4b4", 0.5, 0, { map: parquet() }), rug: std("#6a1c2e", 1), rugE: std("#c99a4a", 0.95), wine: std("#6e1a2e", 1), cream: std("#efe0c4", 0.95), niche: std("#cdb491", 0.9, 0, { emissive: new THREE.Color("#7a5a34"), emissiveIntensity: 0.35 }),
  gold: std("#e8b44a", 0.22, 0.8, { emissive: new THREE.Color("#8a560c"), emissiveIntensity: 0.4 }), stone: std("#dff4ff", 0.06, 0, { emissive: new THREE.Color("#a8dcf4"), emissiveIntensity: 0.8, flatShading: true }), red: std("#d4203c", 0.1, 0, { emissive: new THREE.Color("#8a0c20"), emissiveIntensity: 0.7, flatShading: true }),
  spot: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe0a4").multiplyScalar(3.4) }), strip: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd692").multiplyScalar(2.2) }), poster: std("#ffffff", 0.7, 0, { map: posterTex(), emissiveMap: posterTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.18 }), mirror: std("#8fb0a4", 0.08, 0.7),
}) as Record<string, THREE.Material>);

// ================================================================ the room
const Z0 = -15, Z1 = -9.35, H = 3.2;
const ringAt = (P: Parts, x: number, y: number, z: number, k: number, s = 1) => { const t = new THREE.TorusGeometry(0.0165 * s, 0.0042 * s, 8, 20); t.translate(x, y + 0.012 * s, z); addGeo(P, "gold", t); const g = new THREE.OctahedronGeometry(0.0105 * s); g.translate(x, y + 0.036 * s, z); addGeo(P, k % 3 === 1 ? "red" : "stone", g); };
const room = (): Parts => {
  const P: Parts = {};
  box(P, "jFloor", [-4, 4], [-0.1, 0], [Z0, Z1 + 0.0], 2.2); box(P, "rugE", [-1.95, 1.95], [-0.01, 0.012], [-12.12, -9.9]); box(P, "rug", [-1.83, 1.83], [-0.01, 0.018], [-12.0, -10.02]);
  // walls: damask above a green wainscot with a brass rail; the front wall itself belongs to the street
  for (const s of [-1, 1]) { const a = (p: number, q: number): P2 => (s < 0 ? [-q, -p] : [p, q]); box(P, "jWall", a(3.95, 4.1), [0, H], [Z0, Z1], 0.8); box(P, "jWain", a(3.9, 3.97), [0, 1.0], [Z0 + 0.02, Z1 - 0.004]); box(P, "brass", a(3.875, 3.96), [0.99, 1.035], [Z0 + 0.02, Z1 - 0.006]); box(P, "jWain", a(3.86, 3.96), [H - 0.2, H - 0.05], [Z0 + 0.02, Z1 - 0.006]);
    for (let i = 0; i < 4; i++) { const z = Z0 + 0.35 + i * 1.32; box(P, "brass", a(3.888, 3.93), [0.2, 0.222], [z, z + 1.05]); box(P, "brass", a(3.888, 3.93), [0.8, 0.822], [z, z + 1.05]); } }
  box(P, "jWall", [-4, 4], [0, H], [Z0 - 0.15, Z0], 0.8); box(P, "jCeil", [-4.05, 4.05], [H - 0.06, H + 0.05], [Z0 - 0.05, Z1 + 0.0]);
  for (const x of [-2.7, 0, 2.7]) box(P, "jWain", [x - 0.09, x + 0.09], [H - 0.17, H - 0.05], [Z0 + 0.03, Z1 - 0.02]);
  // the wall of light behind the counter: cabinets, three warm niches with shelves
  box(P, "jWain", [-3.7, 3.7], [0, 0.92], [Z0 - 0.02, Z0 + 0.42]); box(P, "brass", [-3.73, 3.73], [0.915, 0.95], [Z0 - 0.02, Z0 + 0.45]); for (let i = 0; i < 7; i++) { const x = -3.16 + i * 1.055; box(P, "jGreen2", [x - 0.46, x + 0.46], [0.12, 0.82], [Z0 + 0.4, Z0 + 0.445]); const g = new THREE.SphereGeometry(0.026, 14, 10); g.translate(x + 0.34, 0.5, Z0 + 0.462); addGeo(P, "brass", g); }
  for (const c of [-2.45, 0, 2.45]) { box(P, "niche", [c - 1.02, c + 1.02], [1.12, 2.72], [Z0 - 0.02, Z0 + 0.03]); for (const x of [c - 1.09, c + 1.02]) box(P, "brass", [x, x + 0.07], [1.05, 2.79], [Z0 - 0.02, Z0 + 0.36]); for (const y of [1.05, 2.72]) box(P, "brass", [c - 1.06, c + 1.06], [y, y + 0.07], [Z0 - 0.02, Z0 + 0.355]); for (const y of [1.66, 2.2]) box(P, "jWain", [c - 1.03, c + 1.03], [y, y + 0.035], [Z0 + 0.01, Z0 + 0.32]); for (const y of [1.66, 2.2, 2.715]) box(P, "strip", [c - 0.95, c + 0.95], [y - 0.025, y + 0.004], [Z0 + 0.26, Z0 + 0.29]); }
  // boxes, watches and trays on the shelves
  const r = rng(27); for (const c of [-2.45, 0, 2.45]) for (const [k, y] of [[0, 1.12], [1, 1.695], [2, 2.235]] as P2[]) for (let i = 0; i < 5; i++) { const x = c - 0.78 + i * 0.39, z = Z0 + 0.17; if ((i + k) % 2 === 0) continue; const q = Math.floor(r() * 3); if (q === 0) { box(P, "wine", [x - 0.075, x + 0.075], [y, y + 0.06], [z - 0.05, z + 0.07]); box(P, "wine", [x - 0.075, x + 0.075], [y + 0.055, y + 0.17], [z - 0.07, z - 0.045]); box(P, "cream", [x - 0.06, x + 0.06], [y + 0.055, y + 0.066], [z - 0.04, z + 0.06]); ringAt(P, x, y + 0.062, z + 0.01, i + k, 2.1); } else if (q === 1) { cyl(P, "cream", [x, z], [y, y + 0.17], 0.052, 0.012, 20); ringAt(P, x, y + 0.13, z + 0.03, i, 1.6); } else { box(P, "wine", [x - 0.11, x + 0.11], [y, y + 0.03], [z - 0.08, z + 0.09]); for (let j = 0; j < 3; j++) ringAt(P, x - 0.065 + j * 0.065, y + 0.026, z + 0.02, j, 1.4); } }
  // the counter: green panels, brass edges, a lit glass case
  const C = COUNTER; box(P, "jGreen2", [C.x0, C.x1], [0.08, 0.5], [C.z0, C.z1]); box(P, "jWain", [C.x0 + 0.05, C.x1 - 0.05], [0, 0.09], [C.z0 + 0.05, C.z1 - 0.05]); for (let i = 0; i < 4; i++) { const a = C.x0 + 0.06 + i * 1.09, b = a + 1.0; for (const y of [0.15, 0.42]) box(P, "brass", [a, b], [y, y + 0.022], [C.z1 - 0.02, C.z1 + 0.012]); for (const x of [a, b - 0.022]) box(P, "brass", [x, x + 0.022], [0.17, 0.43], [C.z1 - 0.02, C.z1 + 0.011]); }
  for (const z of [C.z0, C.z1 - 0.035]) for (const [y, h] of [[0.495, 0.035], [0.965, 0.035]]) box(P, "brass", [C.x0 - 0.012, C.x1 + 0.012], [y, y + h - (y > 0.9 ? 0.002 : 0)], [z - 0.01, z + 0.045]);
  for (const x of [C.x0, C.x1 - 0.035]) { for (const [y, h] of [[0.494, 0.037], [0.966, 0.033]]) box(P, "brass", [x - 0.011, x + 0.046], [y, y + h - (y > 0.9 ? 0.002 : 0)], [C.z0, C.z1]); for (const z of [C.z0, C.z1 - 0.035]) box(P, "brass", [x - 0.004, x + 0.039], [0.5, 0.97], [z - 0.003, z + 0.038]); }
  box(P, "wine", [C.x0 + 0.03, C.x1 - 0.03], [0.49, 0.53], [C.z0 + 0.03, C.z1 - 0.03]); box(P, "strip", [C.x0 + 0.06, C.x1 - 0.06], [0.945, 0.966], [C.z1 - 0.06, C.z1 - 0.045]);
  for (let i = 0; i < 9; i++) { const x = C.x0 + 0.36 + i * 0.46; if (i % 3 === 1) continue; const g = new THREE.BoxGeometry(0.36, 0.035, 0.3); g.rotateX(0.28); g.translate(x, 0.6, C.z1 - 0.3); addGeo(P, "cream", g); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { const zz = -0.1 + b * 0.1; ringAt(P, x - 0.14 + a * 0.07, 0.6 + 0.016 - zz * 0.285, C.z1 - 0.3 + zz * 0.96, a + b, 1.25); } }
  // a velvet mat, a turned foot under the bust
  box(P, "wine", [-0.72, 0.14], [0.985, 1.005], [-12.9, -12.33]); cyl(P, "brass", [BUST.p[0], BUST.p[2]], [1.0, 1.022], 0.15, 0.15, 36); cyl(P, "wine", [BUST.p[0], BUST.p[2]], [1.02, 1.062], 0.135, 0.12, 36);
  // lamps: globes over the counter, sconces, spots in the ceiling
  for (const x of PEND) { cyl(P, "brass", [x, PZ], [2.6, H - 0.05], 0.014, 0.014, 10); cyl(P, "brass", [x, PZ], [2.53, 2.63], 0.075, 0.03, 18); const g = new THREE.SphereGeometry(0.115, 24, 16); g.translate(x, 2.45, PZ); addGeo(P, "spot", g); }
  for (const [s, z] of SCON) { box(P, "brass", s < 0 ? [-3.96, -3.9] : [3.9, 3.96], [1.72, 2.0], [z - 0.05, z + 0.05]); cyl(P, "brass", [s * 3.82, z], [1.84, 1.88], 0.05, 0.05, 16); box(P, "brass", s < 0 ? [-3.92, -3.82] : [3.82, 3.92], [1.85, 1.87], [z - 0.012, z + 0.012]); const g = new THREE.SphereGeometry(0.075, 20, 14); g.scale(1, 1.3, 1); g.translate(s * 3.82, 1.97, z); addGeo(P, "spot", g); }
  // a mirror on the west wall, a poster on the east wall, a little stool
  { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 48); g.rotateZ(Math.PI / 2); g.scale(1, 1.35, 1); g.translate(-3.93, 1.85, -12.1); addGeo(P, "brass", g); const m = new THREE.CylinderGeometry(0.43, 0.43, 0.02, 48); m.rotateZ(Math.PI / 2); m.scale(1, 1.38, 1); m.translate(-3.905, 1.85, -12.1); addGeo(P, "mirror", m); }
  box(P, "brass", [3.89, 3.96], [1.35, 2.62], [-12.75, -11.8]); quad(P, "poster", [3.884, 1.985, -12.275], 0.85, 1.17, -Math.PI / 2);
  { const x = -2.9, z = -11.1; cyl(P, "wine", [x, z], [0.42, 0.52], 0.24, 0.22, 28); cyl(P, "brass", [x, z], [0.4, 0.425], 0.245, 0.245, 28); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, g = new THREE.CylinderGeometry(0.014, 0.014, 0.42, 10); g.rotateX(0.14); g.translate(0, 0.205, 0.17); g.rotateY(a); g.translate(x, 0, z); addGeo(P, "brass", g); } }
  return P;
};
const PEND = [-1.95, -0.65, 0.65, 1.95], PZ = -13.15, SCON: P2[] = [[-1, -13.6], [-1, -10.6], [1, -13.6], [1, -10.9]];
/** the glass bell lies on its side next to the bust, its brass foot plate beside it */
const bellGeo = () => memo("a18j:bell", () => { const p: THREE.Vector2[] = [[0.135, 0], [0.138, 0.01], [0.135, 0.3], [0.125, 0.36], [0.1, 0.405], [0.06, 0.43], [0.001, 0.438]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(p, 48); });
export const Bell: React.FC = () => (<group position={[-1.16, 1.0 + 0.143, -12.6]} rotation={[0, 0.5, 0]}><group rotation={[0, 0, Math.PI / 2 + 0.012]} position={[0.2, 0, 0]}>
  <mesh geometry={bellGeo()} material={memo("a18j:bellM", () => new THREE.MeshStandardMaterial({ color: "#d8eef2", roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.2 }))} layers={NOINK} renderOrder={6} />
  <mesh geometry={memo("a18j:rim", () => { const g = new THREE.TorusGeometry(0.137, 0.006, 10, 56); g.rotateX(Math.PI / 2); return g; })} material={M().gold} layers={NOINK} castShadow />
  <mesh geometry={memo("a18j:knob", () => { const g = new THREE.SphereGeometry(0.024, 18, 12); g.translate(0, 0.458, 0); return g; })} material={M().gold} layers={NOINK} castShadow /></group></group>);
/** the empty bust with the print, its card and the police marker */
export const EmptyBust: React.FC = () => (<>
  <mesh position={BUST.p} geometry={bustGeo()} material={memo("a18j:printM", () => std("#ffffff", 0.95, 0, { map: printTex(), emissiveMap: printTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.12 }))} castShadow receiveShadow layers={NOINK} />
  <group position={[-0.3, 1.005, -12.4]} rotation={[-0.32, 0, 0]}><mesh position={[0, 0.062, -0.006]} geometry={memo("a18j:cardB", () => new THREE.BoxGeometry(0.262, 0.136, 0.009))} material={M().gold} castShadow layers={NOINK} /><mesh position={[0, 0.062, 0.0035]} geometry={memo("a18j:cardF", () => new THREE.PlaneGeometry(0.246, 0.122))} material={memo("a18j:cardM", () => std("#ffffff", 0.8, 0, { map: cardTex(), emissiveMap: cardTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 }))} layers={NOINK} /></group>
  <group position={[-0.64, 1.005, -12.4]} rotation={[0, 0.25, 0]}>{[1, -1].map((s) => <mesh key={s} position={[0, 0.056, s * 0.026]} rotation={[-s * 0.42, s < 0 ? Math.PI : 0, 0]} geometry={memo("a18j:tent", () => new THREE.PlaneGeometry(0.1, 0.12))} material={memo("a18j:tentM", () => std("#ffffff", 0.6, 0, { map: tentTex(), side: THREE.DoubleSide, emissiveMap: tentTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.3 }))} castShadow layers={NOINK} />)}</group>
</>);
const SHELF: [number, number, number][] = (() => { const o: [number, number, number][] = []; for (const c of [-2.45, 0, 2.45]) [1.12, 1.695, 2.235].forEach((y, k) => { for (let i = 0; i < 5; i++) if ((i + k) % 2 === 0) o.push([c - 0.78 + i * 0.39, y, (i + k) % 3]); }); return o; })();
const Busts: React.FC = () => { const L = [...SHELF.map(([x, y, k]) => [x, y, Z0 + 0.17, k, 0.86]), ...[1, 4, 7].map((i, k) => [COUNTER.x0 + 0.36 + i * 0.46, 0.53, COUNTER.z1 - 0.33, k, 0.84])] as number[][]; const g = [neckGeo(), neckGeo(21, 0.012, 0.022), neckGeo(33, 0.007, 0.02)], m = [M().gold, memo("a18j:pearl", () => std("#fbf3e6", 0.25, 0.1, { emissive: new THREE.Color("#5a4a38"), emissiveIntensity: 0.4 })), M().red];
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, l: number[][], id: string) => memo(`a18j:in:${id}`, () => { const o = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, , s], i) => o.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)))); o.instanceMatrix.needsUpdate = true; o.frustumCulled = false; o.layers.set(NOINK); o.castShadow = true; o.receiveShadow = true; return o; });
  return (<><primitive object={mk(bustGeo(), memo("a18j:bustG", () => std("#efe0c8", 0.95)), L, "b")} dispose={null} />{[0, 1, 2].map((k) => <primitive key={k} object={mk(g[k], m[k], L.filter((q) => q[3] === k), `n${k}`)} dispose={null} />)}</>); };
const Glass: React.FC = () => { const C = COUNTER, m = memo("a18j:glass", () => new THREE.MeshStandardMaterial({ color: "#9fbcb4", roughness: 0.05, transparent: true, opacity: 0.06, depthWrite: false, envMapIntensity: 0.3 })), cx = (C.x0 + C.x1) / 2, w = C.x1 - C.x0 - 0.05, B = (p: V3, s: V3, k: string) => <mesh key={k} position={p} scale={s} material={m} geometry={memo("a18j:cube", () => new THREE.BoxGeometry(1, 1, 1))} layers={NOINK} renderOrder={5} />;
  return <>{[B([cx, 0.745, C.z1 - 0.012], [w, 0.44, 0.008], "f"), B([cx, 0.745, C.z0 + 0.012], [w, 0.44, 0.008], "b"), B([cx, 0.99, (C.z0 + C.z1) / 2], [w, 0.016, C.z1 - C.z0 - 0.06], "t")]}</>; };

export type JewelProps = { f: number; target?: V3; size?: number; keyDir?: V3; keyI?: number; fillI?: number; street?: boolean };
export const JewelShop: React.FC<JewelProps> = ({ f, target = [0, 1.1, -12.2], size = 3.4, keyDir = KEY_BACK, keyI = 2.5, fillI = 0.62, street = true }) => {
  const T = useTownMats(); if (!T) return null; const all = { ...T, ...mats18(), ...M() };
  return (<>
    <LookRig look="interior" background={false} sunWorld={keyDir} target={target} shadowSize={size} keyColor="#ffe2b8" keyI={keyI} sky="#d6ccc0" ground="#6a4430" fillI={fillI} fog={["#f2c48c", 30, 380]} envI={0.35} />
    <HDRI path="world/hdri/kloofendal_overcast_puresky_2k.hdr" intensity={0.35} rotation={30} />
    {street ? <><Sky state={SKY18} /><Street18 f={f} skip={["light", "room", "north", "back", "trees", "cars", "people", "birds", "police", "halos"]} /></> : null}
    <Set18 id="jewelRoom" build={room} M={all} shadows={false} /><Busts /><Glass /><EmptyBust /><Bell />
    {PEND.map((x) => <Halo key={x} p={[x, 2.45, PZ]} s={0.85} c="#ffcf86" k={0.45} />)}{SCON.map(([s, z], i) => <Halo key={i} p={[s * 3.76, 1.97, z]} s={0.7} c="#ffcf86" k={0.45} />)}
    <pointLight position={[-0.3, 2.3, -12.2]} color="#ffe0b4" intensity={5.5} distance={7} decay={1.5} /><pointLight position={[0, 2.2, -14.2]} color="#ffd6a0" intensity={4} distance={6} decay={1.5} />
    <pointLight position={[-3.3, 1.9, -11.6]} color="#ffc476" intensity={3} distance={5} decay={1.5} /><pointLight position={[3.3, 1.9, -11.8]} color="#ffc476" intensity={3} distance={5} decay={1.5} />
    {street ? <pointLight position={[0.5, 4.2, 3.2]} color="#ffd09a" intensity={85} distance={15.5} decay={1.35} /> : null}
  </>);
};
