// What If 15 "Stop Time" (agent B): the front of the house he hides in (shot 22): stands before the north shop fronts of the rainy street, its ground-floor window has a real little room behind it.
// Origin: the pavement under the middle of the window, the wall's outer face in z = 0, the street toward +z.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { Parts, PartsB, box, canvasTex, cyl, glow, rbox, std } from "../death/kitB";
import { Toon, mtx } from "../vault/props";
import { rng, V3 } from "../usb/kitB";
export const WIN = { x: 0.72, y0: 0.95, y1: 2.35, d: 1.05 };
const wallT = () => canvasTex("v15hideWall", 512, 512, (g) => { g.fillStyle = "#87959a"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) { g.fillStyle = "rgba(20,34,48,.30)"; g.fillRect(0, y * 32 + 28, 512, 4); g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(0, y * 32, 512, 4); } }, [1, 0.5]);
const paperT = () => canvasTex("v15hidePaper", 256, 256, (g) => { g.fillStyle = "#e8b873"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#d9a25c"; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 28, 256); }, [1.4, 1.4]);
/** calm wet paving in front of the house (the town's own speckled concrete shimmers this close to the camera) */
const paveT = () => canvasTex("v15hidePave", 1024, 512, (g) => { g.fillStyle = "#7f858c"; g.fillRect(0, 0, 1024, 512); const r = rng(8); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "20,28,40"},${0.03 + 0.05 * r()})`; g.fillRect(i * 205, j * 256, 205, 256); } for (let i = 0; i < 9; i++) { const x = r() * 1024, y = r() * 512, R = 60 + r() * 110, q = g.createRadialGradient(x, y, 8, x, y, R); q.addColorStop(0, "rgba(44,54,68,.34)"); q.addColorStop(1, "rgba(44,54,68,0)"); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); } g.fillStyle = "rgba(40,48,58,.7)"; for (let i = 0; i <= 5; i++) g.fillRect(i * 205 - 3, 0, 6, 512); g.fillRect(0, 253, 1024, 6); });
const build = (): Parts => {
  const P: Parts = {}, { x, y0, y1, d } = WIN;
  box(P, "wall", [-3.4, -x], [0.35, 6], [-0.12, 0]); box(P, "wall", [x, 3.4], [0.35, 6], [-0.12, 0]); box(P, "wall", [-x, x], [0.35, y0], [-0.12, 0]); box(P, "wall", [-x, x], [y1, 6], [-0.12, 0]); box(P, "stone", [-3.45, 3.45], [0, 0.36], [-0.14, 0.05]);
  for (const s of [-1, 1]) box(P, "wall", s > 0 ? [3.3, 3.42] : [-3.42, -3.3], [0, 6], [-d - 0.1, -0.02]); box(P, "trim", [-3.55, 3.55], [5.95, 6.25], [-d, 0.22]);
  // the frame around the window, a deep sill, a flower box
  for (const s of [-1, 1]) box(P, "trim", s > 0 ? [x - 0.02, x + 0.13] : [-x - 0.13, -x + 0.02], [y0 - 0.02, y1 + 0.02], [-0.1, 0.045]); box(P, "trim", [-x - 0.2, x + 0.2], [y1 - 0.02, y1 + 0.17], [-0.1, 0.07]); rbox(P, "trim", [0, y0 - 0.03, 0.04], [2 * x + 0.42, 0.08, 0.28], 0.015);
  // a front door at the left, upper windows with drawn curtains
  box(P, "trim", [-2.75, -1.55], [0.3, 2.55], [-0.06, 0.05]); box(P, "door", [-2.62, -1.68], [0.3, 2.42], [-0.04, 0.07]); cyl(P, "brass", [-1.8, 1.3, 0.09], 0.035, 0.035, 0.05, 16, [Math.PI / 2, 0, 0]); rbox(P, "stone", [-2.15, 0.15, 0.35], [1.4, 0.3, 0.6], 0.03);
  for (const cx of [-2.15, 0, 2.15]) { box(P, "trim", [cx - 0.62, cx + 0.62], [3.3, 5.0], [-0.06, 0.04]); box(P, "pane", [cx - 0.5, cx + 0.5], [3.42, 4.88], [-0.03, 0.05]); box(P, "trim", [cx - 0.025, cx + 0.025], [3.4, 4.9], [-0.02, 0.065]); }
  // the room behind the window
  box(P, "paper", [-1.6, 1.6], [0, 2.8], [-d - 0.1, -d]); box(P, "dark", [-1.6, 1.6], [2.7, 2.8], [-d, -0.12]); box(P, "dark", [-1.6, 1.6], [0, 0.03], [-d, -0.12]); for (const s of [-1, 1]) box(P, "paper", s > 0 ? [1.5, 1.6] : [-1.6, -1.5], [0, 2.8], [-d, -0.12]);
  box(P, "wood", [0.3, 0.62], [1.62, 1.98], [-d - 0.01, -d + 0.03]); box(P, "pic", [0.34, 0.58], [1.66, 1.94], [-d, -d + 0.04]);
  return P;
};
/** open: how far the curtain at his side is pulled aside, 0 closed .. 1 */
export const HideHouse: React.FC<{ at: V3; open: number; children?: React.ReactNode }> = ({ at, open, children }) => {
  const m = memo("v15hideM", () => ({ wall: new THREE.MeshStandardMaterial({ map: wallT(), roughness: 0.9 }), stone: std("#8d8f92", 0.9), trim: std("#f2efe6", 0.7), door: std("#8f3a35", 0.5), brass: std("#e0b040", 0.3, 0.6), pane: std("#46586c", 0.2, 0.3), paper: new THREE.MeshStandardMaterial({ map: paperT(), roughness: 0.95, emissive: new THREE.Color("#a86c2c"), emissiveIntensity: 0.35 }), dark: std("#6b4a30", 0.9), wood: std("#7a4a2c", 0.6), pic: std("#7fb7a0", 0.8) })) as Record<string, THREE.Material>, { x, y0, y1 } = WIN;
  const cloth = memo("v15hideCloth", () => { const g = new THREE.PlaneGeometry(1, y1 - y0 + 0.16, 60, 6), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, 0.028 * Math.sin((p.getX(i) + 0.5) * 44)); g.computeVertexNormals(); return g; }), cm = memo("v15hideClothM", () => std("#c9503f", 0.9, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#5a1a10"), emissiveIntensity: 0.4 }));
  const w0 = 0.42, w1 = 1.02 - 0.42 * open;
  return (<>
    <group position={at}><PartsB id="v15hide" build={build} mats={m} />
      <mesh position={[0, 0.014, 1.32]} rotation={[-Math.PI / 2, 0, 0]} material={memo("v15hidePaveM", () => new THREE.MeshStandardMaterial({ map: paveT(), roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))} receiveShadow layers={NOINK}><planeGeometry args={[6.8, 2.6]} /></mesh>
      <mesh geometry={cloth} material={cm} position={[-x + w0 / 2 - 0.03, (y0 + y1) / 2, -0.2]} scale={[w0, 1, 1]} layers={NOINK} castShadow receiveShadow /><mesh geometry={cloth} material={cm} position={[x - w1 / 2 + 0.03, (y0 + y1) / 2, -0.2]} scale={[w1, 1, 1]} layers={NOINK} castShadow receiveShadow />
      <mesh position={[0, y1 - 0.05, -0.2]} rotation={[0, 0, Math.PI / 2]} material={m.brass} layers={NOINK}><cylinderGeometry args={[0.018, 0.018, 1.7, 12]} /></mesh>
      <mesh position={[-1.05, 1.9, -0.75]} material={memo("v15hideLamp", () => glow("#ffe2a4", 1.6))} layers={NOINK}><cylinderGeometry args={[0.11, 0.17, 0.22, 24]} /></mesh>
      <mesh position={[0, (y0 + y1) / 2, -0.055]} layers={NOINK} renderOrder={5} material={memo("v15hideGlass", () => new THREE.MeshBasicMaterial({ color: "#dbe7f2", transparent: true, opacity: 0.04, depthWrite: false }))}><planeGeometry args={[2 * x, y1 - y0]} /></mesh>
      <pointLight position={[-0.5, 2.1, -0.55]} color="#ffcf8c" intensity={2.6} distance={2.6} decay={1.7} />
    </group>{children}</>);
};
/** a turned-up collar: a wide ring that stands around the neck (origin = the base of the neck) */
export const Collar: React.FC<{ matrix: THREE.Matrix4; k: number; color: string }> = ({ matrix, k, color }) => { const h = 0.035 + 0.1 * k, geo = memo(`v15collar${Math.round(k * 12)}`, () => { const r = (y: number) => 0.088 + 0.028 * (y / 0.135), pts = [[r(0), 0], [r(h) + 0.006, h], [r(h) - 0.004, h + 0.008], [r(h) - 0.014, h], [r(0) - 0.014, 0]].map(([a, b]) => new THREE.Vector2(a, b)); const g = new THREE.LatheGeometry(pts, 40); g.computeVertexNormals(); return g; }); return <Toon geo={geo} color={color} matrix={matrix.clone().multiply(mtx([0, 0, 0]))} hull={0.8} seed={77} />; };
