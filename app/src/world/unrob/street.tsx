// What If 17: the bank from the outside, at night. The same metres as bank.tsx: the side street runs along the wall x = -3.25 (THE window), the front street lies before z = +4.75.
// Stone facade, the BANK sign, "OPENS 9 AM" on the door, street lamps, houses with lit windows, a moon. Pure functions of the frame.
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { Parts, add, box, canvasTex, cyl, mergeAll, rbox, std, wallWithHoles } from "../ten/motelKit";
import { memo, useCamRange } from "../util";
import { Inst, V3, rng, setInst } from "../usb/kitB";
import { Sign } from "../midnight/kit";
import { NIGHT_SKY } from "../midnight/places";
import { Sky } from "../last/sky";
import { Car } from "../last/cars";
import { ENT, ext, FloorGlow, HALL, Halo, Mt, WIN } from "./bank";
const TAU = Math.PI * 2, X = -HALL.x - 0.25, Z = HALL.z + 0.25;     // the outer faces of the inner walls
const G = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => memo(`w17s:${k}`, make);
export const LAMP_A: V3 = [-5.35, 0, -0.35];                         // the lamp of the side street
const LAMPS: V3[] = [LAMP_A, [-5.35, 0, -8.6], [-5.35, 0, 8.2], [-2.6, 0, 7.3], [3.4, 0, 7.3], [9.5, 0, 7.3]];

const ashlar = () => canvasTex("w17Ashlar", 1024, 1024, (g) => {     // 2 x 2 m of cut stone, rows of 0.4 m
  const r = rng(19); g.fillStyle = "#6e675c"; g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 5; j++) for (let i = -1; i < 3; i++) { const x = i * 409.6 + (j % 2 ? 204.8 : 0), y = j * 204.8, v = r() * 22; for (const dx of [0, 1024]) { g.fillStyle = `rgb(${186 + v},${176 + v},${158 + v * 0.8})`; g.beginPath(); g.roundRect(x + dx - 0 + 5, y + 5, 399, 194, 9); g.fill(); g.strokeStyle = "rgba(255,250,238,.35)"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + dx + 12, y + 190); g.lineTo(x + dx + 12, y + 12); g.lineTo(x + dx + 396, y + 12); g.stroke(); } }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "80,72,60" : "255,250,240"},${0.04 + 0.06 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 4 + r() * 26, 3 + r() * 12, r() * 3, 0, 7); g.fill(); }
}, [0.5, 0.5]);
const paving = () => { const t = canvasTex("w17Paving", 512, 512, (g) => { const r = rng(7); g.fillStyle = "#4c4e58"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { const v = r() * 16; g.fillStyle = `rgb(${134 + v},${134 + v},${142 + v})`; g.fillRect((i % 2) * 256 + 4, Math.floor(i / 2) * 256 + 4, 248, 248); } for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "50,52,64" : "220,222,232"},${0.05 + 0.06 * r()})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 18, 2 + r() * 8, r() * 3, 0, 7); g.fill(); } }, [0.8, 0.8]); t.anisotropy = 16; return t; };
const asphalt = () => { const t = canvasTex("w17Asphalt", 512, 512, (g) => { const r = rng(17); g.fillStyle = "#4a4d5c"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const v = 50 + r() * 70; g.fillStyle = `rgba(${v},${v + 2},${v + 14},.5)`; g.fillRect(r() * 512, r() * 512, 2 + r() * 4, 2 + r() * 4); } }, [0.4, 0.4]); t.anisotropy = 16; return t; };
const M = () => memo("w17s:mats", () => ({
  ashlar: std("#e2d6c0", 0.85, 0, { map: ashlar() }), trim: std("#e8ddc8", 0.75), base: std("#7c7568", 0.9), walk: std("#b9bccb", 0.75, 0.02, { map: paving() }), curb: std("#9a9ca8", 0.85), road: std("#8f94a8", 0.55, 0.08, { map: asphalt() }), iron: std("#232733", 0.45, 0.5), line: std("#d9dbe4", 0.8),
} as Record<string, THREE.Material>));
/** geometry of the facades and the ground; holes for THE window and the entrance */
const build = (): Parts => {
  const P: Parts = {}, H = 6.4, t = 0.12;
  wallWithHoles(P, "side|ashlar", "x", [X - t, X - 0.004], [-9.5, Z + t], H, [{ a: [WIN.z0 - 0.02, WIN.z1 + 0.02], y: [WIN.y0 - 0.01, WIN.y1 + 0.02] }]);
  wallWithHoles(P, "front|ashlar", "z", [Z + 0.004, Z + t - 0.004], [X - t + 0.006, 3.6], H, [{ a: [-ENT.x - 0.08, ENT.x + 0.08], y: [0, 2.62] }, { a: [-2.55, -1.6], y: [0.95, 3.1] }, { a: [1.6, 2.55], y: [0.95, 3.1] }]);
  box(P, "side|base", [X - t - 0.07, X - t + 0.02], [0.002, 0.62], [-9.5, Z + t + 0.07]); box(P, "side|trim", [X - t - 0.1, X - t + 0.02], [0.6, 0.69], [-9.5, Z + t + 0.1]);
  for (const [a, b] of [[X - t - 0.07, -ENT.x - 0.1], [ENT.x + 0.1, 3.6]]) { box(P, "front|base", [a, b], [0.003, 0.618], [Z + t - 0.02, Z + t + 0.068]); box(P, "front|trim", [a, b], [0.602, 0.688], [Z + t - 0.02, Z + t + 0.098]); }
  // stone surrounds of THE window, a barred cellar grate, a drain pipe
  const { z0, z1, y0, y1 } = WIN, xo = X - t; for (const [a, b] of [[z0 - 0.24, z0 - 0.015], [z1 + 0.015, z1 + 0.24]]) box(P, "side|trim", [xo - 0.055, xo + 0.03], [y0 - 0.02, y1 + 0.02], [a, b]);
  box(P, "side|trim", [xo - 0.075, xo + 0.03], [y1 + 0.015, y1 + 0.3], [z0 - 0.3, z1 + 0.3]); box(P, "side|trim", [xo - 0.13, xo + 0.03], [y1 + 0.29, y1 + 0.36], [z0 - 0.36, z1 + 0.36]); box(P, "side|trim", [xo - 0.12, xo + 0.05], [y0 - 0.13, y0 - 0.05], [z0 - 0.3, z1 + 0.3]);
  cyl(P, "side|iron", [xo - 0.09, 0.05, 1.85], 0.055, 0.055, 6, 18); for (const y of [0.9, 2.7, 4.5]) box(P, "side|iron", [xo - 0.16, xo + 0.02], [y, y + 0.05], [1.78, 1.92]);
  for (const zz of [-5.6, 3.4]) { box(P, "side|trim", [xo - 0.05, xo + 0.03], [0.95, 2.75], [zz - 0.7, zz + 0.7]); box(P, "side|iron", [xo - 0.062, xo - 0.03], [1.08, 2.62], [zz - 0.56, zz + 0.56]); }
  box(P, "side|trim", [xo - 0.16, xo + 0.03], [3.72, 3.92], [-9.5, Z + t + 0.16]); box(P, "side|trim", [xo - 0.24, xo + 0.03], [3.91, 4.0], [-9.5, Z + t + 0.24]); box(P, "front|trim", [xo - 0.156, 3.6], [3.724, 3.916], [Z + t - 0.03, Z + t + 0.156]); box(P, "front|trim", [xo - 0.236, 3.6], [3.914, 3.996], [Z + t - 0.03, Z + t + 0.236]);
  // the portico: four half columns, a step
  for (const x of [-2.85, -1.27, 1.27, 2.85]) { cyl(P, "front|trim", [x, 0.3, Z + 0.3], 0.19, 0.165, 3.25, 36); box(P, "front|trim", [x - 0.25, x + 0.25], [0.004, 0.31], [Z + 0.05, Z + 0.55]); box(P, "front|trim", [x - 0.24, x + 0.24], [3.53, 3.73], [Z + 0.06, Z + 0.54]); }
  box(P, "front|trim", [-3.2, 3.2], [3.735, 3.93], [Z + 0.1, Z + 0.62]); { const s = new THREE.Shape(); s.moveTo(-3.35, 0); s.lineTo(3.35, 0); s.lineTo(0, 1.35); s.closePath(); const g = ext(s, 0.5); g.translate(0, 3.985, Z + 0.1); add(P, "front|trim", g); }
  // the ground: sidewalks round the corner, a kerb, two roads
  box(P, "g|walk", [-6.2, X - 0.002], [-0.2, 0], [-22, 8.2]); box(P, "g|walk", [X - 0.004, 22], [-0.2, -0.0005], [Z - 0.0, 8.196]); box(P, "g|curb", [-6.36, -6.19], [-0.22, 0.012], [-22, 8.36]); box(P, "g|curb", [-6.2, 22], [-0.22, 0.0115], [8.19, 8.356]);
  box(P, "g|road", [-40, -6.35], [-0.3, -0.12], [-30, 40]); box(P, "g|road", [-6.36, 30], [-0.3, -0.1205], [8.35, 40]); for (let i = 0; i < 9; i++) box(P, "g|line", [-9.65, -9.5], [-0.119, -0.114], [-20 + i * 3.2, -18.4 + i * 3.2]);
  return P;
};
const lampGeo = () => G("lamp", () => { const P: Parts = {}; cyl(P, "a", [0, 0, 0], 0.13, 0.1, 0.5, 24); cyl(P, "a", [0, 0.48, 0], 0.055, 0.04, 2.9, 20); cyl(P, "a", [0, 3.36, 0], 0.16, 0.12, 0.05, 24); cyl(P, "a", [0, 3.85, 0], 0.24, 0.02, 0.17, 24); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; cyl(P, "a", [Math.cos(a) * 0.14, 3.4, Math.sin(a) * 0.14], 0.009, 0.009, 0.46, 8); } return mergeAll(P.a); });
export const Lamps: React.FC<{ k?: number }> = ({ k = 1 }) => (<>
  <Inst geo={lampGeo()} mat={M().iron} count={LAMPS.length} cast receive fill={(im) => LAMPS.forEach((p, i) => setInst(im, i, p))} />
  <Inst geo={G("bulb", () => { const g = new THREE.SphereGeometry(0.11, 20, 14); g.scale(1, 1.45, 1); return g; })} mat={Mt("bulb", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffdf9c").multiplyScalar(4) }))} count={LAMPS.length} fill={(im) => LAMPS.forEach((p, i) => setInst(im, i, [p[0], 3.62, p[2]]))} />
  {LAMPS.map((p, i) => <React.Fragment key={i}><Halo p={[p[0], 3.62, p[2]]} s={3.1} c="#ffc777" k={0.6 * k} /><FloorGlow p={[p[0], 0.0135 + i * 0.0006, p[2]]} sx={6.4} sz={6.4} c="#ffb35a" k={0.4 * k} /></React.Fragment>)}
</>);

// ---------------------------------------------------------------- the houses across the street
const houseTex = (k: number, lit: boolean) => canvasTex(`w17House${k}${lit}`, 512, 768, (g) => {
  const r = rng(100 + k * 7), wall = ["#7b4a44", "#8a7a66", "#5d6a80", "#94624a", "#6d7a6a"][k], n = 4, m = 5; g.fillStyle = lit ? "#000" : wall; g.fillRect(0, 0, 512, 768);
  if (!lit) { for (let y = 0; y < 768; y += 14) for (let x = (y / 14) % 2 ? -14 : 0; x < 512; x += 30) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,230,210"},${0.05 + 0.07 * r()})`; g.fillRect(x + 1, y + 1, 28, 12); } g.fillStyle = "rgba(240,226,200,.65)"; g.fillRect(0, 12, 512, 22); }
  const q = rng(200 + k * 11); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = 34 + i * 118, y = 66 + j * 140, on = q() < 0.42, c = ["#ffcf7a", "#ffdc9a", "#ffb866", "#bcd6ff"][Math.floor(q() * 4)], cur = q() < 0.5; if (lit && !on) continue;
    if (!lit) { g.fillStyle = "#d9cdb6"; g.fillRect(x - 8, y - 10, 86, 108); g.fillStyle = "#b9ad97"; g.fillRect(x - 12, y + 96, 94, 9); } g.fillStyle = on ? c : "#26304c"; g.fillRect(x, y, 70, 88); if (on && cur) { g.fillStyle = "rgba(170,70,50,.55)"; g.fillRect(x, y, 17, 88); g.fillRect(x + 53, y, 17, 88); } g.fillStyle = lit ? "#000" : "#e8dcc6"; g.fillRect(x + 33, y, 5, 88); g.fillRect(x, y + 41, 70, 5); }
});
const houseM = (k: number) => Mt(`house${k}`, () => std("#a9b2d0", 0.9, 0, { map: houseTex(k, false), emissiveMap: houseTex(k, true), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.7 }));
type House = [number, number, number, number, number, number];         // x, z, yaw, w, h, kind
const HOUSES: House[] = (() => { const r = rng(44), a: House[] = []; let z = -24, i = 0; while (z < 6) { const w = 5 + r() * 2.2; a.push([-15.5 - r() * 0.5, z + w / 2, Math.PI / 2, w, 8 + r() * 4, i++ % 5]); z += w + 0.05; } let x = -13; while (x < 17) { const w = 5 + r() * 2.2; a.push([x + w / 2, 19 + r() * 0.5, Math.PI, w, 8 + r() * 4, i++ % 5]); x += w + 0.05; } return a; })();
export const Houses: React.FC = () => (<>{HOUSES.map(([x, z, yaw, w, h, k], i) => <group key={i} position={[x, -0.12, z]} rotation={[0, yaw, 0]}><mesh position={[0, h / 2, -2]} scale={[w, h, 4]} material={houseM(k)} geometry={G("house", () => { const g = new THREE.BoxGeometry(1, 1, 1); return g; })} layers={NOINK} /><mesh position={[0, h + 0.13, -1.94]} scale={[w + 0.02, 0.26, 4.4]} material={M().base} geometry={G("house", () => new THREE.BoxGeometry(1, 1, 1))} layers={NOINK} /></group>)}</>);

/** the night outside: moonlight on the side street or on the front, lamp light, sky. `inside` = seen from the hall through the glass (no facade, no key light of its own) */
export const StreetLight: React.FC<{ target: V3; size?: number; keyDir?: V3; keyI?: number; fillI?: number; lamp?: number }> = ({ target, size = 5, keyDir = [-0.75, 0.9, 0.55], keyI = 1.7, fillI = 1.15, lamp = 1 }) => (<>
  <LookRig look="night" background={false} sunWorld={keyDir} target={target} shadowSize={size} keyColor="#c3d0ff" keyI={keyI} sky="#7486d0" ground="#54486a" fillI={fillI} fog={["#22305f", 20, 85]} envI={0.3} />
  <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.22} rotation={40} />
  <pointLight position={[LAMP_A[0] + 0.1, 3.3, LAMP_A[2]]} color="#ffbf70" intensity={17 * lamp} distance={11} decay={1.45} />
  <pointLight position={[-2.6, 3.3, 7.3]} color="#ffbf70" intensity={12 * lamp} distance={10} decay={1.5} /><pointLight position={[3.4, 3.3, 7.3]} color="#ffbf70" intensity={12 * lamp} distance={10} decay={1.5} />
</>);
export const Street: React.FC<{ skip?: string[]; cars?: boolean; sign?: boolean; near?: number }> = ({ skip = [], cars = true, sign = true, near = 0.05 }) => {
  useCamRange(near, 160); const has = (k: string) => !skip.includes(k);
  const list = memo("w17s:merged", () => Object.entries(build()).map(([k, gs]) => [...k.split("|"), mergeAll(gs)] as unknown as [string, string, THREE.BufferGeometry])), m = M();
  return (<>
    <Sky state={NIGHT_SKY} />
    {list.filter(([g]) => has(g)).map(([g, k, geo]) => <mesh key={g + k} geometry={geo} material={m[k]} castShadow={g !== "g" && k !== "ashlar"} receiveShadow layers={NOINK} frustumCulled={false} />)}
    <Lamps /><Houses />
    {cars ? <><Car kind="hatch" color="#a8423c" position={[-7.45, -0.12, -5.2]} yaw={0} seed={3} /><Car kind="sedan" color="#4f6f8f" position={[-7.45, -0.12, 4.4]} yaw={Math.PI} seed={5} /></> : null}
    {has("front") && sign ? <><Sign p={[0, 4.5, Z + 0.63]} w={2.5} h={0.72} text="BANK" o={{ bg: "#1d3a34", fg: "#ffd46a", border: "#e0a53a", glow: 1.5, size: 0.7 }} d={0.06} /><Sign p={[-0.47, 1.62, Z - 0.075]} w={0.6} h={0.42} text="OPENS" o={{ bg: "#f6efdf", fg: "#b3262a", border: "#b3262a", sub: "9 AM", size: 0.34, subSize: 0.36, glow: 0.35 }} d={0.012} /></> : null}
  </>);
};
void rbox; void useCamRange;
