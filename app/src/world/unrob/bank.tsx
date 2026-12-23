// What If 17 "Un-rob a Bank": the one bank of the whole video. Metres, y up, the hall floor at y = 0.
//   hall x -3..3, z -4.5..4.5, h 4.4 | the round vault door in the wall z = -4.5 (centre VC, radius VR), the vault room behind it | THE window in the wall x = -3 (WIN)
//   the teller counter along x = +3 | the glass entrance doors in the wall z = +4.5 (ENT), two tall windows beside them
// open 0..1 = the vault door, full 0..1 = money back on the shelves, sash 0..1 = the lower half of the window pushed up, lamps 0..1 = the ceiling lamps (after the police),
// glass: "ok" | number (seconds since it broke). Pure functions of the frame; geometry built once (memo).
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { Parts, add, box, canvasTex, cyl, mergeAll, rbox, std, wallWithHoles } from "../ten/motelKit";
import { memo, useCamRange } from "../util";
import { Backdrop, Inst, V3, clamp01, lerp, rng, setInst } from "../usb/kitB";
import { Dial, Sign } from "../midnight/kit";
import { mtx } from "../vault/props";
import { BUN, bunBand, bunGeo, cashMats } from "../vault/vaultSet";

export const HALL = { x: 3, z: 4.5, h: 4.4 };
export const VC: V3 = [0.4, 1.5, -4.5], VR = 1.2;
export const VAULT = { x0: -1.45, x1: 2.25, z0: -7.9, z1: -5.0, y: 0.3, h: 2.95 };
export const WIN = { z0: -2.45, z1: -1.35, y0: 1.05, y1: 2.55, lift: 0.7, zc: -1.9 };
export const ENT = { x: 0.95, h: 2.55 };
const TAU = Math.PI * 2;
/** the red and the blue sweep of the light bars, smooth (no strobe): 0..1 each */
export const sweepRB = (f: number): [number, number] => { const s = Math.sin((TAU * f) / 26); return [Math.max(0, s) ** 0.8, Math.max(0, -s) ** 0.8]; };
const G = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => memo(`w17g:${k}`, make);
export const Mt = <T extends THREE.Material>(k: string, make: () => T): T => memo(`w17m:${k}`, make);
/** an extruded plate. three r175 leaves out the front and back faces when bevelEnabled is false, so every plate gets a 1 mm bevel */
export const ext = (sh: THREE.Shape, depth: number, seg = 12) => { const g = new THREE.ExtrudeGeometry(sh, { depth: depth - 0.002, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1, curveSegments: seg }); g.translate(0, 0, 0.001); return g; };
const unitPlane = () => G("plane", () => new THREE.PlaneGeometry(1, 1));

// ================================================================ textures
const aniso = (t: THREE.Texture) => { t.anisotropy = 16; return t; };
const brushed = () => canvasTex("w17Brushed", 512, 512, (g) => { const r = rng(41); g.fillStyle = "#e6e9ee"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? `rgba(60,70,90,${0.03 + 0.05 * r()})` : `rgba(255,255,255,${0.04 + 0.08 * r()})`; g.fillRect(r() * 512 - 100, r() * 512, 120 + r() * 300, 1 + r() * 3); } }, [0.6, 0.6]);
/** a checker of cream and green marble, 0.75 m tiles, veins, thin brass inlays */
const marble = () => aniso(canvasTex("w17Marble", 1024, 1024, (g) => {
  const r = rng(12);
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 512, dark = (i + Math.floor(i / 2)) % 2 === 1;
    g.save(); g.beginPath(); g.rect(x, y, 512, 512); g.clip(); g.fillStyle = dark ? "#4d6a6c" : "#d8cfbd"; g.fillRect(x, y, 512, 512);
    for (let k = 0; k < 40; k++) { g.fillStyle = dark ? `rgba(${r() < 0.5 ? "30,52,58" : "130,160,158"},.09)` : `rgba(${r() < 0.5 ? "170,150,120" : "255,250,238"},.14)`; g.beginPath(); g.ellipse(x + r() * 512, y + r() * 512, 40 + r() * 110, 14 + r() * 50, r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 9; k++) { g.strokeStyle = dark ? `rgba(206,226,220,${0.16 + 0.16 * r()})` : `rgba(140,120,96,${0.14 + 0.14 * r()})`; g.lineWidth = 2 + r() * 4; let a = x + r() * 512, b = y + r() * 512, d = r() * 6.3; g.beginPath(); g.moveTo(a, b); for (let q = 0; q < 6; q++) { d += (r() - 0.5) * 1.3; a += Math.cos(d) * 62; b += Math.sin(d) * 62; g.lineTo(a, b); } g.stroke(); }
    g.restore(); g.strokeStyle = "rgba(38,44,48,.75)"; g.lineWidth = 6; g.strokeRect(x, y, 512, 512);
  }
}, [1 / 1.5, 1 / 1.5]));
const plaster = () => canvasTex("w17Plaster", 512, 512, (g) => { const r = rng(5); g.fillStyle = "#f2ead9"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "150,130,100" : "255,255,255"},${0.03 + 0.04 * r()})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 50, 5 + r() * 20, r() * 3, 0, 7); g.fill(); } }, [0.5, 0.5]);
const wood = () => canvasTex("w17Wood", 512, 512, (g) => { const r = rng(8); g.fillStyle = "#c79a72"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? "90,48,24" : "240,200,160"},${0.06 + 0.12 * r()})`; g.lineWidth = 1 + r() * 4; const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 14 * r(), 170, x - 14 * r(), 340, x + 8 * r(), 512); g.stroke(); } }, [1, 1]);
const vaultTiles = () => aniso(canvasTex("w17VTiles", 512, 512, (g) => { const r = rng(9); g.fillStyle = "#5b5346"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { const v = r() * 12; g.fillStyle = `rgb(${168 + v},${152 + v},${126 + v})`; g.beginPath(); g.roundRect((i % 2) * 256 + 5, Math.floor(i / 2) * 256 + 5, 246, 246, 8); g.fill(); } }, [1 / 0.9, 1 / 0.9]));
const radial = (key: string, stops: [number, string][]) => canvasTex(`w17r${key}`, 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 4, 128, 128, 126); for (const [p, c] of stops) q.addColorStop(p, c); g.clearRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
export const glowTex = () => radial("glow", [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.42)"], [1, "rgba(255,255,255,0)"]]);
/** the moonlight that falls through the panes: soft panes with the shadows of the bars */
const paneTex = () => canvasTex("w17Pane", 256, 512, (g) => { g.clearRect(0, 0, 256, 512); g.filter = "blur(7px)"; g.fillStyle = "rgba(255,255,255,.95)"; for (const [x, w] of [[30, 90], [136, 90]]) for (const [y, h] of [[34, 210], [268, 210]]) g.fillRect(x, y, w, h); g.filter = "none"; });
const add2 = (key: string, map: () => THREE.Texture, c: string, k: number) => Mt(`add:${key}`, () => new THREE.MeshBasicMaterial({ map: map(), color: new THREE.Color(c).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
export const FloorGlow: React.FC<{ p: V3; sx: number; sz: number; c: string; k: number; yaw?: number }> = ({ p, sx, sz, c, k, yaw = 0 }) => { const q = Math.round(k * 20) / 20; return q <= 0 ? null : <mesh position={p} rotation={[-Math.PI / 2, 0, yaw]} scale={[sx, sz, 1]} geometry={unitPlane()} material={add2(`fg${c}${q}`, glowTex, c, q)} layers={NOINK} renderOrder={1} />; };
export const Halo: React.FC<{ p: V3; s: number; c: string; k?: number }> = ({ p, s, c, k = 0.7 }) => <sprite position={p} scale={[s, s, 1]} layers={NOINK} material={memo(`w17halo${c}${Math.round(k * 20)}`, () => new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending }))} />;

// ================================================================ materials
const M = () => memo("w17:mats", () => {
  const ds = { side: THREE.DoubleSide } as const;
  return {
    plaster: std("#c9b793", 0.85, 0, { map: plaster() }), wood: std("#8a5634", 0.55, 0, { map: wood() }), woodD: std("#5e3722", 0.5, 0, { map: wood() }), stone: std("#ddd2bd", 0.6, 0, { map: plaster() }), green: std("#3f7468", 0.35, 0.05, { map: plaster() }),
    ceil: std("#a99a7e", 0.9), beam: std("#cdbd9b", 0.8), brass: std("#e8ac3e", 0.3, 0.7, { emissive: new THREE.Color("#6a3e08"), emissiveIntensity: 0.35, ...ds }), steel: std("#cdd6e6", 0.32, 0.65, { map: brushed(), ...ds }), steelD: std("#7f8dab", 0.4, 0.6, { map: brushed(), ...ds }),
    plate: std("#93a3c6", 0.48, 0.35, { map: brushed() }), dark: std("#262c3c", 0.5, 0.4, ds), tunnel: std("#c3c9d6", 0.4, 0.5, { map: brushed(), ...ds }), top: std("#e9e2d2", 0.25, 0.05, { map: plaster() }),
    vwall: std("#b89a6c", 0.7, 0.15, { map: brushed() }), vceil: std("#8f7a58", 0.8), shelf: std("#8d96ac", 0.62, 0.3, { map: brushed() }), led: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd58a").multiplyScalar(3) }), vlamp: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0cc").multiplyScalar(3.2) }),
    leather: std("#7a2f2c", 0.5), paper: std("#f3ead6", 0.9), pot: std("#b9603a", 0.8), red: std("#a3202c", 0.75),
  } as Record<string, THREE.Material>;
});
const NOCAST = new Set(["plaster", "ceil", "beam", "vwall", "vceil", "led", "vlamp"]);
/** merged parts: keys "group|material"; `skip` leaves out whole groups (a wall between the camera and the scene) */
const Merged: React.FC<{ id: string; make: () => Parts; skip?: string[] }> = ({ id, make, skip = [] }) => {
  const list = memo(`w17:merged:${id}`, () => Object.entries(make()).map(([k, gs]) => [...k.split("|"), mergeAll(gs)] as unknown as [string, string, THREE.BufferGeometry])), m = M();
  return <>{list.filter(([g]) => !skip.includes(g)).map(([g, k, geo]) => <mesh key={g + k} geometry={geo} material={m[k]} layers={NOINK} castShadow={!NOCAST.has(k)} receiveShadow frustumCulled={false} />)}</>;
};

// ================================================================ the hall
const buildHall = (): Parts => {
  const P: Parts = {}, { x: X, z: Z, h } = HALL;
  // left wall with THE window
  wallWithHoles(P, "L|plaster", "x", [-X - 0.25, -X], [-Z, Z], h, [{ a: [WIN.z0, WIN.z1], y: [WIN.y0 - 0.03, WIN.y1] }], 1);
  wallWithHoles(P, "R|plaster", "x", [X, X + 0.25], [-Z, Z], h, [], 1);
  // front wall: the entrance and two tall windows
  wallWithHoles(P, "F|plaster", "z", [Z, Z + 0.25], [-X - 0.25, X + 0.25], h, [{ a: [-ENT.x, ENT.x], y: [0, ENT.h] }, { a: [-2.55, -1.6], y: [0.95, 3.1] }, { a: [1.6, 2.55], y: [0.95, 3.1] }], 1);
  // the wainscot, its cap rail, the skirting; crown moulding
  const seg = (wall: string, s: 1 | -1, z0: number, z1: number) => { const x = (a: number, b: number): [number, number] => (s > 0 ? [X - b, X - a] : [-X + a, -X + b]);
    box(P, `${wall}|wood`, x(-0.02, 0.035), [0.1, 0.92], [z0, z1]); box(P, `${wall}|woodD`, x(-0.02, 0.06), [0.004, 0.12], [z0, z1]); box(P, `${wall}|woodD`, x(-0.02, 0.07), [0.9, 0.965], [z0, z1]);
    for (let z = z0 + 0.12; z + 0.66 < z1; z += 0.74) for (const [y0, y1, a, b] of [[0.2, 0.235, 0, 0.62], [0.8, 0.835, 0, 0.62], [0.235, 0.8, 0, 0.035], [0.235, 0.8, 0.585, 0.62]]) box(P, `${wall}|woodD`, x(0.02, 0.05), [y0, y1], [z + a, z + b]); };
  seg("L", -1, -Z + 0.004, Z - 0.004); seg("R", 1, -Z + 0.004, Z - 0.004);
  for (const [a, b] of [[-X + 0.08, -ENT.x - 0.16], [ENT.x + 0.16, X - 0.08]]) { box(P, "F|wood", [a, b], [0.1, 0.88], [Z - 0.035, Z + 0.02]); box(P, "F|woodD", [a, b], [0.86, 0.93], [Z - 0.07, Z + 0.02]); box(P, "F|woodD", [a, b], [0.004, 0.12], [Z - 0.06, Z + 0.02]); }
  for (const [y0, y1, d] of [[4.0, 4.1, 0.08], [4.09, 4.25, 0.16], [4.24, 4.45, 0.26]]) { box(P, "L|beam", [-X - 0.02, -X + d], [y0, y1], [-Z, Z]); box(P, "R|beam", [X - d, X + 0.02], [y0, y1], [-Z, Z]); box(P, "F|beam", [-X + d + 0.004, X - d - 0.004], [y0 + 0.003, y1 - 0.003], [Z - d, Z + 0.02]); box(P, "B|beam", [-X + d + 0.004, X - d - 0.004], [y0 + 0.003, y1 - 0.003], [-Z - 0.02, -Z + d]); }
  // green marble pilasters with brass sconces
  const pil = (wall: string, s: 1 | -1, z: number) => { const xs = (a: number, b: number): [number, number] => (s > 0 ? [X - b, X - a] : [-X + a, -X + b]); box(P, `${wall}|green`, xs(-0.02, 0.14), [0.3, 3.75], [z - 0.17, z + 0.17]); box(P, `${wall}|stone`, xs(-0.02, 0.2), [0.003, 0.32], [z - 0.23, z + 0.23]); box(P, `${wall}|stone`, xs(-0.02, 0.18), [3.73, 3.86], [z - 0.21, z + 0.21]); box(P, `${wall}|stone`, xs(-0.02, 0.23), [3.85, 4.02], [z - 0.26, z + 0.26]);
    const cx = s > 0 ? X - 0.24 : -X + 0.24; box(P, `${wall}|brass`, s > 0 ? [cx, X - 0.13] : [-X + 0.13, cx], [2.29, 2.33], [z - 0.02, z + 0.02]); cyl(P, `${wall}|brass`, [cx, 2.24, z], 0.02, 0.055, 0.1, 18); };
  for (const z of [-3.55, -0.35, 2.55]) pil("L", -1, z); for (const z of [-3.55, 3.55]) pil("R", 1, z);
  // the window: a deep wooden lining, casing and sill on the inside
  const { z0, z1, y0, y1 } = WIN;
  box(P, "W|woodD", [-X - 0.36, -X + 0.02], [y0 - 0.045, y0], [z0 - 0.12, z1 + 0.12]); box(P, "W|woodD", [-X - 0.02, -X + 0.15], [y0 - 0.05, y0 - 0.006], [z0 - 0.15, z1 + 0.15]); box(P, "W|woodD", [-X - 0.02, -X + 0.1], [0.95, y0 - 0.04], [z0 - 0.14, z1 + 0.14]);
  for (const [a, b] of [[z0 - 0.13, z0 + 0.012], [z1 - 0.012, z1 + 0.13]]) box(P, "W|wood", [-X - 0.27, -X + 0.045], [y0 + 0.002, y1 + 0.02], [a, b]);
  box(P, "W|wood", [-X - 0.27, -X + 0.06], [y1 - 0.012, y1 + 0.15], [z0 - 0.17, z1 + 0.17]);
  // ceiling with coffers
  box(P, "C|ceil", [-X, X], [h, h + 0.1], [-Z, Z]); for (const x of [-1.5, 0, 1.5]) box(P, "C|beam", [x - 0.1, x + 0.1], [h - 0.18, h + 0.02], [-Z, Z]); for (const z of [-3, -1.5, 0, 1.5, 3]) box(P, "C|beam", [-X, X], [h - 0.15, h + 0.02], [z - 0.09, z + 0.09]);
  // the back wall round the vault: two columns, a brass-lettered lintel
  const wall = new THREE.Shape(); wall.moveTo(-X - 0.25, 0); wall.lineTo(X + 0.25, 0); wall.lineTo(X + 0.25, h); wall.lineTo(-X - 0.25, h); wall.closePath(); const hole = new THREE.Path(); hole.absarc(VC[0], VC[1], 1.34, 0, TAU, true); wall.holes.push(hole);
  const wg = ext(wall, 0.4, 72); { const uv = wg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i)); } wg.translate(0, 0, -Z - 0.4); add(P, "B|plaster", wg);
  const ps = new THREE.Shape(); ps.moveTo(VC[0] - 1.72, 0.03); ps.lineTo(VC[0] + 1.72, 0.03); ps.lineTo(VC[0] + 1.72, 3.16); ps.lineTo(VC[0] - 1.72, 3.16); ps.closePath(); const ph = new THREE.Path(); ph.absarc(VC[0], VC[1], 1.44, 0, TAU, true); ps.holes.push(ph);
  const pg = new THREE.ExtrudeGeometry(ps, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 72 }); pg.translate(0, 0, -Z - 0.03); add(P, "B|plate", pg);
  const ringAt = (mk: string, pts: [number, number][]) => pts.slice(1).forEach((b, i) => { const a = pts[i], g = new THREE.LatheGeometry([new THREE.Vector2(a[0], a[1]), new THREE.Vector2(b[0], b[1])], 96); g.rotateX(Math.PI / 2); g.translate(VC[0], VC[1], -Z); add(P, mk, g); });
  ringAt("B|steel", [[1.56, 0.03], [1.56, 0.13], [1.52, 0.16], [1.4, 0.16], [1.37, 0.13]]); ringAt("B|steelD", [[1.37, 0.13], [1.37, 0.02], [1.31, 0.0], [1.31, -0.12], [1.25, -0.14], [1.25, -0.26]]); ringAt("B|tunnel", [[1.25, -0.26], [VR, -0.28], [VR, -0.56]]);
  for (const [r, t, z] of [[1.34, 0.018, 0.06], [VR + 0.012, 0.024, -0.27]]) { const g = new THREE.TorusGeometry(r, t, 10, 96); g.translate(VC[0], VC[1], -Z + z); add(P, "B|brass", g); }
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU, g = new THREE.CylinderGeometry(0.03, 0.034, 0.05, 6); g.rotateX(Math.PI / 2); g.translate(VC[0] + Math.cos(a) * 1.48, VC[1] + Math.sin(a) * 1.48, -Z + 0.165); add(P, "B|brass", g); }
  for (const [a, b] of [[-X + 0.08, VC[0] - 1.8], [VC[0] + 1.8, X - 0.08]]) { box(P, "B|wood", [a, b], [0.1, 0.92], [-Z - 0.02, -Z + 0.035]); box(P, "B|woodD", [a, b], [0.9, 0.965], [-Z - 0.02, -Z + 0.07]); box(P, "B|woodD", [a, b], [0.004, 0.12], [-Z - 0.02, -Z + 0.06]); }
  for (const x of [-2.05]) { cyl(P, "B|green", [x, 0.3, -Z + 0.26], 0.17, 0.15, 3.45, 40); cyl(P, "B|stone", [x, 0.003, -Z + 0.26], 0.25, 0.24, 0.16, 40); cyl(P, "B|stone", [x, 0.16, -Z + 0.26], 0.23, 0.18, 0.15, 40); cyl(P, "B|brass", [x, 3.72, -Z + 0.26], 0.16, 0.24, 0.16, 40); box(P, "B|stone", [x - 0.27, x + 0.27], [3.87, 4.02], [-Z - 0.02, -Z + 0.52]); }
  // two steps up to the round door
  rbox(P, "S|stone", [VC[0], 0.062, -Z + 0.3], [2.0, 0.124, 0.62], 0.02); rbox(P, "S|stone", [VC[0], 0.128, -Z + 0.17], [1.7, 0.25, 0.32], 0.02);
  return P;
};
const buildVault = (): Parts => {
  const P: Parts = {}, V = VAULT;
  box(P, "VL|vwall", [V.x0 - 0.1, V.x0], [V.y, V.h], [V.z0, V.z1]); box(P, "VR|vwall", [V.x1, V.x1 + 0.1], [V.y, V.h], [V.z0, V.z1]); box(P, "VB|vwall", [V.x0 - 0.1, V.x1 + 0.1], [V.y, V.h], [V.z0 - 0.1, V.z0]); box(P, "VC|vceil", [V.x0, V.x1], [V.h, V.h + 0.08], [V.z0, V.z1]);
  // the inside of the door wall (seen when the camera looks out of the vault): a plate with the same round hole
  const s = new THREE.Shape(); s.moveTo(V.x0, V.y - 0.3); s.lineTo(V.x1, V.y - 0.3); s.lineTo(V.x1, V.h); s.lineTo(V.x0, V.h); s.closePath(); const h = new THREE.Path(); h.absarc(VC[0], VC[1], VR + 0.014, 0, TAU, true); s.holes.push(h);
  const g = ext(s, 0.08, 72); g.translate(0, 0, V.z1 - 0.03); add(P, "VF|vwall", g);
  { const t = new THREE.TorusGeometry(VR + 0.06, 0.045, 12, 96); t.translate(VC[0], VC[1], V.z1 - 0.035); add(P, "VF|brass", t); for (let i = 0; i < 20; i++) { const a = ((i + 0.5) / 20) * TAU, b = new THREE.SphereGeometry(0.022, 10, 8); b.translate(VC[0] + Math.cos(a) * (VR + 0.17), VC[1] + Math.sin(a) * (VR + 0.17), V.z1 - 0.032); add(P, "VF|steel", b); } }
  // the back shelves and the side shelves, an LED strip under every board
  for (const [i, y] of SHELF_Y.entries()) {
    box(P, "VB|shelf", [V.x0 + 0.04, V.x1 - 0.04], [y - 0.035, y], [V.z0 + 0.02, V.z0 + 0.46]); if (i) box(P, "VB|led", [V.x0 + 0.1, V.x1 - 0.1], [y - 0.047, y - 0.037], [V.z0 + 0.4, V.z0 + 0.425]);
    for (const [w, a, b, c, d] of [["VL", V.x0 + 0.02, V.x0 + 0.34, V.x0 + 0.28, V.x0 + 0.305], ["VR", V.x1 - 0.34, V.x1 - 0.02, V.x1 - 0.305, V.x1 - 0.28]] as [string, number, number, number, number][]) { box(P, `${w}|shelf`, [a, b], [y - 0.035, y], [V.z0 + 0.62, V.z1 - 0.32]); if (i) box(P, `${w}|led`, [c, d], [y - 0.047, y - 0.037], [V.z0 + 0.7, V.z1 - 0.4]); }
  }
  for (const x of [V.x0 + 0.06, VC[0], V.x1 - 0.06]) box(P, "VB|steelD", [x - 0.02, x + 0.02], [V.y, 2.6], [V.z0 + 0.44, V.z0 + 0.475]);
  for (const [w, x] of [["VL", V.x0 + 0.33], ["VR", V.x1 - 0.33]] as [string, number][]) for (const z of [V.z0 + 0.64, -6.15, V.z1 - 0.34]) box(P, `${w}|steelD`, [x - 0.018, x + 0.018], [V.y, 2.6], [z - 0.02, z + 0.02]);
  box(P, "VC|brass", [VC[0] - 0.24, VC[0] + 0.24], [V.h - 0.05, V.h + 0.02], [-7.0, -5.8]); box(P, "VC|vlamp", [VC[0] - 0.19, VC[0] + 0.19], [V.h - 0.075, V.h - 0.045], [-6.95, -5.85]);
  return P;
};
export const SHELF_Y = [0.52, 0.94, 1.36, 1.78, 2.2];

// ================================================================ the furniture of the hall
const buildFurn = (): Parts => {
  const P: Parts = {}, z0 = -0.95, z1 = 2.95;
  // the teller counter: panelled wood, a marble top, brass posts with a rail
  box(P, "K|wood", [1.92, 2.5], [0.1, 1.06], [z0, z1]); box(P, "K|woodD", [1.95, 2.47], [0.003, 0.11], [z0 + 0.03, z1 - 0.03]); rbox(P, "K|top", [2.2, 1.09, (z0 + z1) / 2], [0.76, 0.06, z1 - z0 + 0.14], 0.018);
  for (let z = z0 + 0.1; z + 0.8 < z1; z += 0.93) for (const [y0, y1, a, b] of [[0.2, 0.24, 0, 0.8], [0.88, 0.92, 0, 0.8], [0.24, 0.88, 0, 0.04], [0.24, 0.88, 0.76, 0.8]]) box(P, "K|woodD", [1.895, 1.93], [y0, y1], [z + a, z + b]);
  for (const z of [z0 + 0.12, 0.3, 1.62, z1 - 0.12]) { cyl(P, "K|brass", [2.12, 1.115, z], 0.02, 0.02, 0.9, 16); cyl(P, "K|brass", [2.12, 1.115, z], 0.045, 0.03, 0.05, 20); cyl(P, "K|brass", [2.12, 2.0, z], 0.035, 0.012, 0.07, 16); } box(P, "K|brass", [2.105, 2.135], [1.96, 1.99], [z0 + 0.12, z1 - 0.12]); box(P, "K|brass", [2.108, 2.132], [1.42, 1.44], [z0 + 0.12, z1 - 0.12]);
  // two bankers' lamps on the counter
  for (const z of [-0.45, 2.3]) { cyl(P, "K|brass", [1.98, 1.12, z], 0.085, 0.07, 0.025, 24); cyl(P, "K|brass", [1.98, 1.14, z], 0.012, 0.012, 0.27, 12); }
  // a bench and a palm by the left wall
  for (const z of [0.55, 1.75]) box(P, "N|woodD", [-2.86, -2.42], [0.003, 0.4], [z - 0.035, z + 0.035]); rbox(P, "N|leather", [-2.62, 0.45, 1.15], [0.5, 0.11, 1.5], 0.045); rbox(P, "N|leather", [-2.86, 0.72, 1.15], [0.1, 0.5, 1.5], 0.045);
  cyl(P, "N|pot", [-2.5, 0.003, 3.75], 0.17, 0.25, 0.42, 28); cyl(P, "N|woodD", [-2.5, 0.41, 3.75], 0.215, 0.215, 0.02, 28); cyl(P, "N|woodD", [-2.5, 0.4, 3.75], 0.035, 0.025, 0.8, 12);
  // a writing desk post (brochures)
  cyl(P, "D|brass", [-1.55, 0.003, 3.2], 0.2, 0.18, 0.03, 32); cyl(P, "D|brass", [-1.55, 0.03, 3.2], 0.03, 0.03, 0.95, 16); rbox(P, "D|top", [-1.55, 1.0, 3.2], [0.62, 0.05, 0.42], 0.015); for (const [i, c] of ["paper", "red", "paper"].entries()) box(P, `D|${c}`, [-1.76 + i * 0.15, -1.65 + i * 0.15], [1.026, 1.05 + i * 0.006], [3.1, 3.26]);
  return P;
};
const palmGeo = () => G("palm", () => { const gs: THREE.BufferGeometry[] = [], r = rng(3); for (let i = 0; i < 15; i++) { const g = new THREE.PlaneGeometry(0.17, 0.95, 4, 12), p = g.attributes.position as THREE.BufferAttribute, L = 0.8 + 0.45 * r(); for (let k = 0; k < p.count; k++) { const v = p.getY(k) / 0.95 + 0.5, w = Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.06)) ** 0.7, x = p.getX(k) * w; p.setXYZ(k, x, 0.5 * L * v * (1 - 0.72 * v * v) * 1.5, L * v * 0.8 - Math.abs(x) * 0.5); } g.computeVertexNormals(); g.rotateY(i * 2.4 + r()); g.translate(0, 1.12 + 0.1 * r(), 0); gs.push(g); } return mergeAll(gs.map((g) => g.toNonIndexed())); });
const shadeGeo = () => G("shade", () => { const g = new THREE.CylinderGeometry(0.075, 0.075, 0.3, 28, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); return g; });
/** a green glass lamp that is always on: the small warm spots of the dark hall */
const DeskLamp: React.FC<{ z: number }> = ({ z }) => (<group position={[1.98, 1.4, z]}>
  <mesh geometry={shadeGeo()} rotation={[-Math.PI / 2, 0, 0]} material={Mt("shade", () => std("#1f8a5c", 0.25, 0.1, { side: THREE.DoubleSide, emissive: new THREE.Color("#0e8f55"), emissiveIntensity: 0.9 }))} layers={NOINK} />
  <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={G("tube", () => new THREE.CylinderGeometry(0.018, 0.018, 0.24, 12))} material={Mt("tube", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a0").multiplyScalar(4) }))} layers={NOINK} />
  <pointLight position={[-0.1, -0.02, 0]} color="#ffc878" intensity={1.5} distance={2.6} decay={1.7} />
  <Halo p={[-0.02, 0, 0]} s={0.75} c="#ffcf80" k={0.35} />
</group>);

// ---------------------------------------------------------------- the brass posts and the velvet rope (gone after the fight: it ties the robbers)
const POSTS: V3[] = [[1.05, 0, -0.75], [1.05, 0, 0.75], [1.05, 0, 2.25]];
const Ropes: React.FC<{ rope: boolean }> = ({ rope }) => (<>
  <mesh geometry={G("posts", () => { const P: Parts = {}; for (const p of POSTS) { cyl(P, "a", [p[0], 0.003, p[2]], 0.15, 0.13, 0.035, 32); cyl(P, "a", [p[0], 0.03, p[2]], 0.024, 0.024, 0.88, 18); cyl(P, "a", [p[0], 0.9, p[2]], 0.045, 0.045, 0.05, 24); const s = new THREE.SphereGeometry(0.045, 20, 14); s.translate(p[0], 0.985, p[2]); add(P, "a", s); } return mergeAll(P.a); })} material={M().brass} castShadow receiveShadow layers={NOINK} />
  {rope ? <mesh geometry={G("velvet", () => mergeAll([0, 1].map((i) => { const a = POSTS[i], b = POSTS[i + 1], pts = Array.from({ length: 13 }, (_, k) => { const u = k / 12; return new THREE.Vector3(a[0], 0.91 - 0.27 * 4 * u * (1 - u), lerp(a[2] + 0.05, b[2] - 0.05, u)); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 12).toNonIndexed(); })))} material={M().red} castShadow receiveShadow layers={NOINK} /> : null}
</>);

// ================================================================ the round door leaf (its own space: centre at the origin, the front with the wheel toward +z)
const LEAF_H = 1.42;                                                // hinge distance
const buildLeaf = (): Parts => {
  const P: Parts = {}, tr = (mk: string, pts: [number, number][]) => pts.slice(1).forEach((b, i) => { const a = pts[i], g = new THREE.LatheGeometry([new THREE.Vector2(Math.max(1e-4, a[0]), a[1]), new THREE.Vector2(Math.max(1e-4, b[0]), b[1])], 96); g.rotateX(Math.PI / 2); add(P, mk, g); });
  tr("steel", [[0, 0.1], [0.62, 0.1], [0.66, 0.13], [0.78, 0.13], [0.82, 0.1], [1.14, 0.1], [1.2, 0.05], [1.2, -0.16]]); tr("steelD", [[1.2, -0.16], [1.1, -0.2], [1.1, -0.32], [0.92, -0.36], [0, -0.36]]);
  for (const [r, t, z] of [[1.0, 0.022, 0.1], [0.72, 0.016, 0.135], [0.7, 0.02, -0.36]]) { const g = new THREE.TorusGeometry(r, t, 10, 80); g.translate(0, 0, z); add(P, "brass", g); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, g = new THREE.CylinderGeometry(0.028, 0.032, 0.04, 6); g.rotateX(Math.PI / 2); g.translate(Math.cos(a) * 0.91, Math.sin(a) * 0.91, 0.115); add(P, "brass", g); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU, g = new THREE.CylinderGeometry(0.045, 0.045, 0.2, 20); g.rotateZ(Math.PI / 2); g.translate(1.13, 0, -0.26); g.rotateZ(a); add(P, "steel", g); const c = new THREE.BoxGeometry(0.62, 0.05, 0.05); c.translate(0.62, 0, -0.38); c.rotateZ(a); add(P, "brass", c); }
  { const g = new THREE.CylinderGeometry(0.2, 0.24, 0.1, 40); g.rotateX(Math.PI / 2); g.translate(0, 0, -0.4); add(P, "steel", g); const h = new THREE.CylinderGeometry(0.1, 0.15, 0.12, 32); h.rotateX(Math.PI / 2); h.translate(0, 0, 0.15); add(P, "steelD", h); }
  for (const y of [-0.62, 0.62]) { rbox(P, "steelD", [-1.22, y, 0.02], [0.44, 0.2, 0.12], 0.03); const g = new THREE.CylinderGeometry(0.055, 0.055, 0.32, 20); g.translate(-LEAF_H, y, 0.02); add(P, "brass", g); }
  return P;
};
const wheelGeo = () => G("wheel", () => { const gs: THREE.BufferGeometry[] = []; const t = new THREE.TorusGeometry(0.34, 0.028, 14, 64); gs.push(t); for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(0.018, 0.022, 0.46, 12); g.translate(0, 0.23, 0); g.rotateZ((i / 5) * TAU); gs.push(g); const k = new THREE.SphereGeometry(0.042, 16, 12); k.translate(0, 0.45, 0); k.rotateZ((i / 5) * TAU); gs.push(k); } const h = new THREE.CylinderGeometry(0.07, 0.085, 0.1, 24); h.rotateX(Math.PI / 2); gs.push(h); return mergeAll(gs.map((g) => g.toNonIndexed())); });
/** the matrix of the door leaf at an opening angle (degrees); its hinge is on the right */
export const leafM = (deg: number) => new THREE.Matrix4().makeTranslation(VC[0] + LEAF_H, VC[1], VC[2] + 0.02).multiply(new THREE.Matrix4().makeRotationY((-deg * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(-LEAF_H, 0, 0));
export const WHEEL_Z = 0.26;
const Leaf: React.FC<{ deg: number; spin: number }> = ({ deg, spin }) => {
  const list = memo("w17:leaf", () => Object.entries(buildLeaf()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry])), m = M();
  return (<group matrixAutoUpdate={false} matrix={leafM(deg)}>
    {list.map(([k, g]) => <mesh key={k} geometry={g} material={m[k]} castShadow receiveShadow layers={NOINK} frustumCulled={false} />)}
    <mesh geometry={wheelGeo()} material={m.brass} position={[0, 0, WHEEL_Z]} rotation={[0, 0, spin]} castShadow receiveShadow layers={NOINK} />
  </group>);
};

// ================================================================ THE money on the shelves: neat stacks, filled in the order of the list
export type Slot = { p: V3; yaw: number };
const LV = 6;                                                        // bundles in a stack
/** the stacks of the back shelves (row by row, from the middle outwards), then the side shelves */
export const slots = (): Slot[] => memo("w17:slots", () => {
  const a: Slot[] = [], V = VAULT;
  for (const y of [SHELF_Y[2], SHELF_Y[1], SHELF_Y[3], SHELF_Y[0], SHELF_Y[4]]) for (let i = 0; i < 12; i++) { const k = (i % 2 ? -1 : 1) * Math.ceil(i / 2); for (const q of [0, 1]) a.push({ p: [VC[0] - 0.145 + k * 0.29, y + 0.002, V.z0 + 0.13 + q * 0.135], yaw: 0 }); }
  for (const y of [SHELF_Y[2], SHELF_Y[1], SHELF_Y[3], SHELF_Y[0], SHELF_Y[4]]) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) for (const q of [0, 1]) a.push({ p: [s < 0 ? V.x0 + 0.1 + q * 0.135 : V.x1 - 0.1 - q * 0.135, y + 0.002, V.z0 + 0.82 + i * 0.29], yaw: Math.PI / 2 });
  return a;
});
/** how many bundles lie on the shelves; `skip` = slots left empty (the hand is about to fill them) */
const Money: React.FC<{ full: number; skip?: number[] }> = ({ full, skip = [] }) => {
  const S = slots(), n = S.length * LV, on = Math.round(clamp01(full) * n), B = cashMats();
  const fill = (im: THREE.InstancedMesh) => { let k = 0; S.forEach((s, i) => { for (let L = 0; L < LV; L++, k++) { if (k < on && !skip.includes(i)) setInst(im, k, [s.p[0], s.p[1] + L * (BUN.h + 0.001), s.p[2]], [0, s.yaw, 0]); else setInst(im, k, [0, -9, 0], [0, 0, 0], 0.0001); } }); };
  return on <= 0 ? null : (<><Inst geo={bunGeo()} mat={B.stack} count={n} cast receive fill={fill} /><Inst geo={bunBand()} mat={B.band} count={n} fill={fill} /></>);
};

// ================================================================ THE window
const sashGeo = () => G("sash", () => { const P: Parts = {}, w = WIN.z1 - WIN.z0 - 0.03, h = 0.765, t = 0.02; for (const [z0, z1, y0, y1] of [[-w / 2, w / 2, 0, 0.06], [-w / 2, w / 2, h - 0.05, h], [-w / 2, -w / 2 + 0.05, 0.05, h - 0.045], [w / 2 - 0.05, w / 2, 0.05, h - 0.045], [-0.014, 0.014, 0.05, h - 0.045]]) box(P, "a", [-t, t], [y0, y1], [z0, z1]); return mergeAll(P.a); });
const glassM = () => Mt("glass", () => new THREE.MeshPhysicalMaterial({ color: "#a9c4ee", roughness: 0.06, metalness: 0, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color("#5f7fc4"), emissiveIntensity: 0.12 }));
const Sashes: React.FC<{ sash: number; shake?: number }> = ({ sash, shake = 0 }) => (<>
  {[[-3.17, WIN.y0 + 0.735], [-3.115, WIN.y0 + 0.004 + sash * WIN.lift + shake]].map(([x, y], i) => <group key={i} position={[x, y, WIN.zc]}><mesh geometry={sashGeo()} material={M().wood} castShadow receiveShadow layers={NOINK} /><mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0.385, 0]} scale={[WIN.z1 - WIN.z0 - 0.1, 0.68, 1]} geometry={unitPlane()} material={glassM()} layers={NOINK} renderOrder={3} /></group>)}
</>);

// ================================================================ the entrance: two glass doors in brass frames; they break
const SH = 74;
type Shard = { g: THREE.BufferGeometry; c: V3; v: V3; w: V3; t0: number };
const shards = () => memo("w17:shards", (): Shard[] => { const r = rng(61), out: Shard[] = []; for (const s of [-1, 1]) { const x0 = s < 0 ? -0.86 : 0.08, w = 0.78, y0 = 0.14, h = 2.28, nx = 5, ny = 11, px: number[][] = [], py: number[][] = []; for (let j = 0; j <= ny; j++) { px.push([]); py.push([]); for (let i = 0; i <= nx; i++) { const e = i > 0 && i < nx, d = j > 0 && j < ny; px[j].push(x0 + ((i + (e ? (r() - 0.5) * 0.75 : 0)) / nx) * w); py[j].push(y0 + ((j + (d ? (r() - 0.5) * 0.75 : 0)) / ny) * h); } }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const tri of [[[j, i], [j, i + 1], [j + 1, i]], [[j, i + 1], [j + 1, i + 1], [j + 1, i]]]) { const P = tri.map(([a, b]) => [px[a][b], py[a][b]]), cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3, sh = new THREE.Shape(); sh.moveTo(P[0][0] - cx, P[0][1] - cy); sh.lineTo(P[1][0] - cx, P[1][1] - cy); sh.lineTo(P[2][0] - cx, P[2][1] - cy); sh.closePath(); const g = ext(sh, 0.008); const d = Math.hypot(cx - 0.35, cy - 1.35); out.push({ g, c: [cx, cy, HALL.z + 0.12], v: [(cx - 0.3) * (1.1 + r()) + (r() - 0.5) * 0.7, 1.3 * (r() - 0.25), -(1.3 + 2.6 * r()) * (1.35 - 0.3 * d)], w: [(r() - 0.5) * 16, (r() - 0.5) * 12, (r() - 0.5) * 14], t0: d * 0.045 }); } } void SH; return out; });
const shardM = () => Mt("shard", () => new THREE.MeshPhysicalMaterial({ color: "#d3e6ff", roughness: 0.08, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color("#a9cbff"), emissiveIntensity: 0.55 }));
/** t = seconds since the hit; the pieces fly in and stay on the floor */
const Shards: React.FC<{ t: number }> = ({ t }) => <>{shards().map((s, i) => {
  const u = Math.max(0, t - s.t0), g = 9.8, yf = 0.008 + (i % 9) * 0.0011, disc = s.v[1] * s.v[1] + 2 * g * (s.c[1] - yf), tl = (s.v[1] + Math.sqrt(disc)) / g, q = Math.min(u, tl), slide = u > tl ? 0.12 * (1 - Math.exp(-(u - tl) * 6)) : 0;
  const p: V3 = [THREE.MathUtils.clamp(s.c[0] + s.v[0] * (q + slide), -2.6, 2.6), Math.max(yf, s.c[1] + s.v[1] * q - 0.5 * g * q * q), s.c[2] + s.v[2] * (q + slide)], land = u >= tl;
  return <mesh key={i} geometry={s.g} material={shardM()} position={p} rotation={land ? [-Math.PI / 2, 0, i * 1.7] : [s.w[0] * q, s.w[1] * q, s.w[2] * q]} layers={NOINK} renderOrder={3} castShadow={false} />; })}</>;
const doorCase = () => G("doorC", () => { const P: Parts = {}; for (const s of [-1, 1]) box(P, "a", s < 0 ? [-1.03, -0.94] : [0.94, 1.03], [0.004, 2.6], [HALL.z - 0.05, HALL.z + 0.3]); box(P, "a", [-1.05, 1.05], [2.515, 2.63], [HALL.z - 0.054, HALL.z + 0.304]); return mergeAll(P.a); });
/** one door leaf without its glass; its own space: the hinge at the origin, it reaches to -s along x */
const doorLeaf = (s: 1 | -1) => G(`doorL${s}`, () => { const P: Parts = {}, X = (a: number, b: number): [number, number] => (s > 0 ? [-b, -a] : [a, b]), z: [number, number] = [-0.04, 0.04]; box(P, "a", X(0, 0.075), [0.02, 2.5], z); box(P, "a", X(0.843, 0.918), [0.02, 2.5], z); box(P, "a", X(0.07, 0.848), [0.02, 0.15], [-0.037, 0.037]); box(P, "a", X(0.07, 0.848), [2.41, 2.5], [-0.037, 0.037]); for (const q of [-0.09, 0.09]) { cyl(P, "a", [-s * 0.8, 0.85, q], 0.018, 0.018, 0.6, 14); for (const y of [0.9, 1.4]) box(P, "a", X(0.788, 0.812), [y - 0.012, y + 0.012], q < 0 ? [q, -0.03] : [0.03, q]); } return mergeAll(P.a); });
const winFrame = () => G("winF", () => { const P: Parts = {}; for (const c of [-2.075, 2.075]) { const a = c - 0.475, b = c + 0.475, z: [number, number] = [HALL.z + 0.09, HALL.z + 0.15]; box(P, "a", [a - 0.004, a + 0.06], [0.95, 3.1], z); box(P, "a", [b - 0.06, b + 0.004], [0.95, 3.1], z); for (const y of [0.945, 2.34, 3.045]) box(P, "a", [a + 0.05, b - 0.05], [y, y + 0.06], [z[0] + 0.004, z[1] - 0.004]); box(P, "a", [c - 0.018, c + 0.018], [1.0, 3.05], [z[0] + 0.008, z[1] - 0.008]); } return mergeAll(P.a); });
/** doors 0..1 = both leaves swing into the hall (after the break) */
const Entrance: React.FC<{ broken: number | null; doors: number }> = ({ broken, doors }) => (<>
  <mesh geometry={doorCase()} material={M().brass} castShadow receiveShadow layers={NOINK} />{([1, -1] as const).map((s) => <mesh key={s} geometry={doorLeaf(s)} position={[s * 0.93, 0, HALL.z + 0.12]} rotation={[0, s * doors * 1.68, 0]} material={M().brass} castShadow receiveShadow layers={NOINK} />)}<mesh geometry={winFrame()} material={M().brass} castShadow receiveShadow layers={NOINK} />
  {broken === null ? [-0.47, 0.47].map((x) => <mesh key={x} position={[x, 1.28, HALL.z + 0.12]} scale={[0.77, 2.27, 1]} geometry={unitPlane()} material={glassM()} layers={NOINK} renderOrder={3} />) : <Shards t={broken} />}
  {[-2.075, 2.075].map((x) => <mesh key={x} position={[x, 2.02, HALL.z + 0.12]} scale={[0.84, 2.1, 1]} geometry={unitPlane()} material={glassM()} layers={NOINK} renderOrder={3} />)}
</>);

// ================================================================ pictures, signs, the clock
const posterTex = (k: number) => canvasTex(`w17Poster${k}`, 512, 720, (g) => {
  const bg = ["#f0b84a", "#5fa7a2"][k], F = "Arial, sans-serif"; g.fillStyle = "#f7efdc"; g.fillRect(0, 0, 512, 720); g.fillStyle = bg; g.fillRect(28, 28, 456, 664); g.textAlign = "center"; g.textBaseline = "middle";
  if (k === 0) { g.fillStyle = "#e8889c"; g.beginPath(); g.ellipse(256, 380, 140, 100, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(372, 350, 62, 56, 0, 0, 7); g.fill(); g.fillStyle = "#c9607a"; g.beginPath(); g.ellipse(424, 356, 20, 26, 0, 0, 7); g.fill(); for (const x of [180, 310]) g.fillRect(x, 450, 36, 56); g.fillStyle = "#26252d"; g.beginPath(); g.arc(384, 326, 8, 0, 7); g.fill(); g.fillRect(222, 276, 70, 12); g.fillStyle = "#ffe27a"; g.beginPath(); g.arc(256, 222, 38, 0, 7); g.fill(); g.fillStyle = "#26252d"; g.font = `900 66px ${F}`; g.fillText("SAVE IT", 256, 110); g.font = `900 46px ${F}`; g.fillText("WE KEEP IT", 256, 604); }
  else { g.fillStyle = "#fff6e2"; g.beginPath(); g.moveTo(256, 180); g.lineTo(420, 270); g.lineTo(92, 270); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(118 + i * 80, 288, 38, 170); g.fillRect(92, 470, 328, 34); g.fillStyle = "#23474a"; g.font = `900 58px ${F}`; g.fillText("SAFE", 256, 100); g.font = `900 44px ${F}`; g.fillText("SINCE 1911", 256, 590); }
});
const Frame: React.FC<{ p: V3; ry: number; k: number }> = ({ p, ry, k }) => (<group position={p} rotation={[0, ry, 0]}><mesh geometry={G("pframe", () => new THREE.BoxGeometry(0.72, 0.98, 0.04))} material={M().woodD} castShadow receiveShadow layers={NOINK} /><mesh position={[0, 0, 0.024]} scale={[0.62, 0.875, 1]} geometry={unitPlane()} material={Mt(`poster${k}`, () => std("#ffffff", 0.7, 0, { map: posterTex(k) }))} receiveShadow layers={NOINK} /></group>);
export const Clock3: React.FC<{ t?: number }> = ({ t = 3 }) => (<group position={[-1.18, 3.62, -HALL.z + 0.09]}><mesh rotation={[Math.PI / 2, 0, 0]} geometry={G("clockB", () => new THREE.CylinderGeometry(0.36, 0.38, 0.12, 48))} material={M().brass} castShadow layers={NOINK} /><group position={[0, 0, 0.066]}><Dial r={0.31} t={t} glow={0.75} /></group></group>);

// ================================================================ the ceiling lamps
const LAMPS: V3[] = [[-1.4, 3.25, -1.9], [-1.4, 3.25, 1.5], [1.0, 3.25, -0.2]];
const Pendants: React.FC<{ on: number }> = ({ on }) => (<>
  {LAMPS.map((p, i) => <group key={i} position={p}><mesh geometry={G("pend", () => { const P: Parts = {}; cyl(P, "a", [0, 0.2, 0], 0.012, 0.012, 0.95, 10); cyl(P, "a", [0, 0.13, 0], 0.12, 0.05, 0.09, 28); return mergeAll(P.a); })} material={M().brass} layers={NOINK} />
    <mesh geometry={G("pball", () => { const g = new THREE.SphereGeometry(0.19, 32, 22); g.scale(1, 0.86, 1); return g; })} material={Mt(`ball${on > 0.5}`, () => (on > 0.5 ? new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6bb").multiplyScalar(2.7) }) : std("#cfd6e8", 0.35, 0, { emissive: new THREE.Color("#4a5a8c"), emissiveIntensity: 0.25 })))} layers={NOINK} />
    {on > 0.5 ? <><Halo p={[0, 0, 0]} s={1.5} c="#ffd998" k={0.45} /><pointLight position={[0, -0.35, 0]} color="#ffd9a0" intensity={9} distance={8} decay={1.5} /></> : null}</group>)}
</>);

// ================================================================ light
/** moonlight from THE window side + the warm vault + the little lamps; lamps = 1: the hall is lit, warm; police = the red and blue sweeps from the street */
export const BankLight: React.FC<{ f: number; target: V3; size?: number; vault?: number; lamps?: number; police?: number; keyDir?: V3; keyI?: number; fillI?: number; moonK?: number; keyColor?: string }> = ({ keyColor, f, target, size = 4.5, vault = 0, lamps = 0, police = 0, keyDir, keyI, fillI, moonK = 1 }) => {
  const lit = lamps > 0.5, [rd, bl] = police > 0 ? sweepRB(f) : [0, 0];
  return (<>
    <LookRig look="night" background={false} sunWorld={keyDir ?? (lit ? [0.35, 1, 0.55] : [-0.8, 0.85, 0.5])} target={target} shadowSize={size} keyColor={keyColor ?? (lit ? "#ffe6c0" : "#b9ccff")} keyI={(keyI ?? (lit ? 2.3 : 2.0)) * (lit ? 1 : moonK)} sky={lit ? "#ffe9cc" : "#7488d6"} ground={lit ? "#8a705a" : "#4b4260"} fillI={fillI ?? (lit ? 1.15 : 1.1)} envI={0.35} />
    <Backdrop color="#0d1734" fog={["#1b2852", 18, 70]} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={lit ? 0.42 : 0.24} rotation={40} />
    {vault > 0 ? <><pointLight position={[VC[0], 2.55, -6.3]} color="#ffcf88" intensity={9 * vault} distance={6} decay={1.4} /><pointLight position={[VC[0] - 0.1, 1.75, -4.95]} color="#ffb95c" intensity={13 * vault} distance={7.5} decay={1.45} /></> : null}
    {police > 0 ? <><pointLight position={[1.6, 2.2, 5.6]} color="#ff2a2a" intensity={26 * police * rd} distance={12} decay={1.25} /><pointLight position={[-1.6, 2.2, 5.6]} color="#2a5cff" intensity={34 * police * bl} distance={12} decay={1.25} /></> : null}
  </>);
};

// ================================================================ the whole place
export type BankProps = { open?: number; spin?: number; full?: number; empty?: number[]; sash?: number; sashShake?: number; lamps?: number; broken?: number | null; doors?: number; rope?: boolean; skip?: string[]; furn?: boolean; near?: number; far?: number; vaultLight?: number; clock?: number };
/** skip: "L" "R" "F" "B" walls, "C" ceiling, "W" window lining, "K" counter, "N" bench + palm, "D" desk, "S" steps, "V" the whole vault room, "VB" "VL" "VR" "VF" its walls */
export const Bank: React.FC<BankProps> = ({ open = 0, spin = 0, full = 0, empty, sash = 0, sashShake, lamps = 0, broken = null, doors = broken !== null && broken > 0.95 ? 1 : 0, rope = true, skip = [], near = 0.05, far = 90, vaultLight, clock }) => {
  useCamRange(near, far);
  const has = (k: string) => !skip.includes(k), vk = vaultLight ?? clamp01(open / 40), floor = Mt("floor", () => std("#ffffff", 0.34, 0.05, { map: marble() }));
  return (<>
    <Merged id="hall" make={buildHall} skip={skip} /><Merged id="furn" make={buildFurn} skip={skip} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} receiveShadow material={floor} geometry={G("floor", () => { const g = new THREE.PlaneGeometry(6.5, 9.5), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.5, uv.getY(i) * 9.5); return g; })} />
    {has("V") ? <><Merged id="vault" make={buildVault} skip={skip} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[VC[0], VAULT.y - 0.004, -6.42]} layers={NOINK} receiveShadow material={Mt("vfloor", () => std("#ffffff", 0.4, 0.05, { map: vaultTiles() }))} geometry={G("vfloor", () => { const g = new THREE.PlaneGeometry(3.9, 3.1), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.9, uv.getY(i) * 3.1); return g; })} /><Money full={full} skip={empty} /></> : null}
    {has("B") ? <><Leaf deg={open} spin={spin} /><Sign p={[VC[0], 3.5, -HALL.z + 0.06]} w={1.7} h={0.42} text="VAULT" o={{ bg: "#2a2f3c", fg: "#ffcf62", border: "#e0a53a", glow: 0.55 }} d={0.05} /><Clock3 t={clock} /></> : null}
    {has("W") ? <Sashes sash={sash} shake={sashShake} /> : null}
    {has("F") ? <Entrance broken={broken} doors={doors} /> : broken !== null ? <Shards t={broken} /> : null}
    {has("K") ? <><DeskLamp z={-0.45} /><DeskLamp z={2.3} /></> : null}
    {has("N") ? <mesh position={[-2.5, 0, 3.75]} geometry={palmGeo()} material={Mt("palm", () => std("#3f8a55", 0.7, 0, { side: THREE.DoubleSide }))} castShadow receiveShadow layers={NOINK} /> : null}
    {has("L") ? <Frame p={[-2.965, 2.1, 1.12]} ry={Math.PI / 2} k={0} /> : null}
    {has("R") ? <><Frame p={[2.965, 2.35, 0.2]} ry={-Math.PI / 2} k={1} /><Frame p={[2.965, 2.35, 1.6]} ry={-Math.PI / 2} k={0} /></> : null}
    <Ropes rope={rope} />
    {has("C") ? <Pendants on={lamps} /> : null}
    {/* moonlight through the panes, warm light out of the vault */}
    {lamps < 0.5 ? <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 2]} position={[-1.35, 0.0075, WIN.zc - 0.25]} scale={[1.35, 2.3, 1]} geometry={unitPlane()} material={add2("moon", paneTex, "#7f9cf0", 0.34)} layers={NOINK} renderOrder={1} /> : null}
    <FloorGlow p={[VC[0], 0.0095, -2.5]} sx={3.6} sz={4.4} c="#ffb04a" k={0.42 * vk * (lamps > 0.5 ? 0.6 : 1)} />
    {vk > 0.05 && has("B") ? <Halo p={[VC[0], VC[1], -4.75]} s={3.6} c="#ffb95a" k={0.22 * vk} /> : null}
  </>);
};
export const at3 = mtx;
