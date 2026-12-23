// What If 16 "Everything You Said Came True" (agent 1): THE STREET IN FRONT OF HOME16 on the rainy day. It is the outside of world/say/home.tsx (our blue house, the fence, the porch, the wet street) with
// what a view of the whole street needs on top: more houses and trees to the horizon, puddles, a second belt of rain. Metres, y up; the road lies at ROAD.y, x 11.05..17.4, along z.
//   <Yard w target size>       w = the frame of the rain, target = the middle of the shadow map
//   <RedCar dy nose>           his car at the kerb (car space, see CAR16): nose +z; dy = how deep the springs give (m), nose = degrees nose down; children stand on the car (in its car space)
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { mtx } from "../vault/props";
import { memo } from "../util";
import { Parts, PartsB, box, canvasTex, cyl, plane, std } from "../death/kitB";
import { rng, V3 } from "../usb/kitB";
import { BackTrees, TreeI, Sp } from "../ten/backdropTrees";
import { Car } from "../last/cars";
import { Rain } from "../luck/rainA";
import { CarCabin, HomeWindowOutside } from "./home";

export const ROAD = { y: -0.45, x: [11.05, 17.4] as [number, number], walk: -0.33, lawn: -0.35 };
export const CAR_AT: V3 = [12.2, ROAD.y, 0.4];
const COLS = [["#c98f6a", "#f4ead6", "#3f5f66"], ["#9fb39a", "#f7f2e2", "#8a3f34"], ["#d8c08a", "#fbf6e8", "#40647a"], ["#a9b9c6", "#f4f0e6", "#a5512f"]];
const frontT = (k: number) => canvasTex(`v16yardF${k}`, 768, 512, (g) => {
  const [wall, trim, door] = COLS[k], r = rng(70 + k); g.fillStyle = wall; g.fillRect(0, 0, 768, 512); for (let y = 0; y < 512; y += 18) { g.fillStyle = "rgba(20,24,40,.1)"; g.fillRect(0, y, 768, 3); }
  const win = (x: number, y: number) => { g.fillStyle = trim; g.fillRect(x - 10, y - 10, 124, 134); g.fillStyle = r() < 0.6 ? "#f8d28c" : "#566a7e"; g.fillRect(x, y, 104, 112); g.fillStyle = trim; g.fillRect(x + 48, y, 8, 112); g.fillRect(x, y + 50, 104, 7); };
  for (const x of [80, 332, 584]) win(x, 60); win(80, 310); win(584, 310); g.fillStyle = trim; g.fillRect(320, 288, 128, 224); g.fillStyle = door; g.fillRect(334, 302, 100, 210); g.fillStyle = "#f4d489"; g.fillRect(354, 322, 60, 54); g.fillStyle = trim; g.fillRect(0, 240, 768, 14); g.fillRect(0, 0, 18, 512); g.fillRect(750, 0, 18, 512);
});
/** [x, z, turn, colour]: the fronts look at the street; both sides, far down to the haze */
const ROW: [number, number, number, number][] = [[2.2, -28, 90, 0], [2.0, -39, 90, 2], [2.4, -50, 90, 1], [2.0, -62, 90, 3], [2.2, 17, 90, 1], [23.6, -26, -90, 2], [23.2, -37, -90, 1], [23.6, -48.5, -90, 3], [23.2, -61, -90, 0]];
const rows = (): Parts => {
  const P: Parts = {};
  ROW.forEach(([x, z, a, k]) => { const Q: Parts = {}, y0 = -0.45, h = 5.2; box(Q, `w${k}`, [-4, 4], [y0, h], [-7, 0]); plane(Q, `f${k}`, [0, (y0 + h) / 2 + 0.02, 0.06], 8, h - y0);
    const g = new THREE.BufferGeometry(), t = h + 2.8, o = 4.5, z0 = 0.5, z1 = -7.4; g.setAttribute("position", new THREE.Float32BufferAttribute([-o, h - 0.1, z0, 0, t, z0, 0, t, z1, -o, h - 0.1, z0, 0, t, z1, -o, h - 0.1, z1, 0, t, z0, o, h - 0.1, z0, o, h - 0.1, z1, 0, t, z0, o, h - 0.1, z1, 0, t, z1], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(24).fill(0), 2)); g.computeVertexNormals(); (Q.roof ??= []).push(g);
    const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute([-4, h - 0.02, 0.03, 4, h - 0.02, 0.03, 0, t - 0.25, 0.03], 3)); e.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(6).fill(0), 2)); e.computeVertexNormals(); (Q[`w${k}`] ??= []).push(e);
    box(Q, "brick", [1.8, 2.5], [5.6, 8.4], [-3.5, -2.8]); box(Q, "trim", [-1.6, 1.6], [2.2, 2.36], [0.1, 1.5]); for (const s of [-1.45, 1.45]) box(Q, "trim", [s - 0.07, s + 0.07], [y0, 2.22], [1.3, 1.44]);
    const m = mtx([x, 0, z], [0, (a * Math.PI) / 180, 0]); for (const [key, gs] of Object.entries(Q)) for (const q of gs) { q.applyMatrix4(m); (P[key] ??= []).push(q); } });
  // the pavement goes on past the edge of the home set; puddles are separate
  box(P, "road", [11.05, 17.4], [-0.8, -0.452], [-110, -39.9]); box(P, "walk", [8.98, 11.06], [-0.8, -0.34], [-110, -39.9]); box(P, "walk", [17.39, 19.3], [-0.8, -0.34], [-110, -39.9]); box(P, "lawn", [-30, 9], [-0.8, -0.37], [-110, -33.9]); box(P, "lawn", [19.28, 60], [-0.8, -0.37], [-110, -39.9]);
  for (const [x, z] of [[17.9, -9], [9.6, -21], [17.9, -33]] as [number, number][]) { cyl(P, "iron", [x, -0.35, z], 0.05, 0.04, 4.1, 10); cyl(P, "glow", [x, 3.75, z], 0.13, 0.19, 0.38, 12); cyl(P, "iron", [x, 4.13, z], 0.23, 0.02, 0.2, 12); }
  return P;
};
const mats = () => memo("v16yard:m", () => {
  const M: Record<string, THREE.Material> = { roof: std("#596069", 0.75, 0, { side: THREE.DoubleSide }), brick: std("#9c6450", 0.9), trim: std("#eceae0", 0.7), road: std("#59626c", 0.65), walk: std("#8a9399", 0.7), lawn: std("#5f7d48", 1), iron: std("#2c3236", 0.6, 0.3), glow: std("#ffe7b4", 0.6, 0, { emissive: new THREE.Color("#ffd890"), emissiveIntensity: 0.9 }) };
  COLS.forEach((c, k) => { M[`w${k}`] = std(c[0], 0.9, 0, { side: THREE.DoubleSide }); M[`f${k}`] = new THREE.MeshStandardMaterial({ map: frontT(k), roughness: 0.85 }); }); return M;
});
const trees = (): TreeI[] => memo("v16yard:trees", () => { const r = rng(61), T: TreeI[] = []; ([[7.2, -23, 0.62, 0], [20.6, -20.5, 0.6, 3], [7.4, -33.5, 0.66, 3], [20.8, -31.6, 0.64, 0], [7.2, -45, 0.7, 0], [20.6, -43, 0.68, 3], [7.4, -56, 0.72, 3], [20.8, -55, 0.7, 0]] as [number, number, number, Sp][]).forEach(([x, z, s, sp]) => T.push({ x, y: -0.35, z, s, sy: 1, yaw: r() * 6.28, sp, far: false, tint: r(), seed: Math.floor(r() * 9999) + 1 })); return T; });
/** still water on the road: the pale sky lies in it; rings of the drops run over it */
const PUD: [number, number, number, number][] = [[14.6, 4.6, 0.95, 0.5], [13.6, 7.8, 0.8, 0.42], [15.8, 1.0, 1.1, 0.6], [15.2, -4.5, 1.2, 0.8], [12.6, -11, 1.2, 0.9], [15.6, -16, 1.3, 1.2]];
const Puddles: React.FC<{ w: number }> = ({ w }) => { const t = w / 30, m = memo("v16yard:pud", () => new THREE.MeshStandardMaterial({ color: "#a9bccb", roughness: 0.6, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), rm = memo("v16yard:ring", () => new THREE.MeshBasicMaterial({ color: "#f2f8fc", transparent: true, opacity: 0.55, depthWrite: false })), rg = memo("v16yard:ringG", () => new THREE.RingGeometry(0.86, 1, 24));
  const pg = (i: number) => memo(`v16yard:pg${i}`, () => { const [, , a, b] = PUD[i], s = new THREE.Shape(), r = rng(300 + i), k = [r(), r(), r()]; for (let j = 0; j <= 40; j++) { const q = (j / 40) * Math.PI * 2, d = 1 + 0.16 * Math.sin(2 * q + 6 * k[0]) + 0.1 * Math.sin(3 * q + 6 * k[1]) + 0.05 * Math.sin(5 * q + 6 * k[2]), x = a * d * Math.cos(q), y = b * d * Math.sin(q); j ? s.lineTo(x, y) : s.moveTo(x, y); } return new THREE.ShapeGeometry(s); });
  return (<>{PUD.map(([x, z, a, b], i) => <group key={i} position={[x, ROAD.y + 0.008, z]} rotation={[-Math.PI / 2, 0, 0]}><mesh geometry={pg(i)} material={m} layers={NOINK} receiveShadow />
    {[0, 1, 2, 3].map((j) => { const q = t * (1.1 + 0.13 * j) + j * 0.37 + i * 0.61, n = Math.floor(q), u = q - n, h = (e: number) => { const v = Math.sin(n * 12.9 + j * 78.2 + i * 31.7 + e * 37.7) * 43758.5; return v - Math.floor(v); }, s = 0.02 + 0.13 * u; return u < 0.75 ? <mesh key={j} geometry={rg} material={rm} position={[(h(1) - 0.5) * a * 1.1, (h(2) - 0.5) * b * 1.1, 0.006]} scale={[s, s, 1]} layers={NOINK} renderOrder={3} /> : null; })}</group>)}</>);
};
export const Yard: React.FC<{ w: number; target: V3; rain?: number; cars?: boolean }> = ({ w, target, rain = 1, cars = true }) => (<>
  <HomeWindowOutside w={w} face={[target[0], target[1], target[2]]} />
  <PartsB id="v16yard" build={rows} mats={mats()} noCast={["road", "walk", "lawn", "roof", "brick", "w0", "w1", "w2", "w3", "f0", "f1", "f2", "f3"]} />
  <BackTrees trees={trees()} id="v16yard" /><Puddles w={w} />
  {cars ? <><Car kind="hatch" color="#d6a83c" position={[16.3, ROAD.y, -13]} yaw={Math.PI} seed={3} lod={1} shadows={false} /><Car kind="sedan" color="#5f8f86" position={[12.2, ROAD.y, -19]} yaw={0} seed={4} lod={1} shadows={false} /></> : null}
  <Rain f={w} amount={0.55 * rain} area={memo("v16yard:r", () => ({ center: [13.8, 2.9, 1.5] as V3, size: [3.6, 3.6, 8] as V3 }))} count={1900} wind={[0.05, 0.05]} color="#e6eef4" seed={44} occlude />
</>);
/** the window of the driver's door, which the car on the wall has open */
const Pane: React.FC = () => <mesh geometry={memo("v16yard:pane", () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0.79, 0.965, 1.04, 0.79, 0.965, -0.07, 0.676, 1.478, -0.09, 0.79, 0.965, 1.04, 0.676, 1.478, -0.09, 0.676, 1.478, 0.27], 3)); g.computeVertexNormals(); return g; })} material={memo("v16yard:paneM", () => std("#a9c0cb", 0.25, 0, { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }))} layers={NOINK} />;
export const RedCar: React.FC<{ dy?: number; nose?: number; children?: React.ReactNode }> = ({ dy = 0, nose = 0, children }) => (
  <group position={[CAR_AT[0], CAR_AT[1], CAR_AT[2]]}><group position={[0, dy, 0]} rotation={[(nose * Math.PI) / 180, 0, 0]}><CarCabin /><Pane />{children}</group></group>);
