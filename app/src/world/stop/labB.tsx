// What If 15 "Stop Time" (agent B): the dark laboratory of shot 21 (plan of world/usb/officeB.tsx: a dark room lit by its screens) and the shop window with televisions of shot 20.
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { V3 } from "../usb/kitB";
import { Parts, PartsB, box, canvasTex, cyl, glow, rbox, std } from "../death/kitB";
import { TownLight } from "../ten/town";
import { labScreen, newsPic, Rec } from "./recB";

// ---------------------------------------------------------------- the laboratory
export const LAB = { screen: [0, 2.36, -1.9] as V3, w: 2.36, h: 1.6225 };
const waveT = (k: number) => canvasTex(`v15wave${k}`, 512, 320, (g) => { g.fillStyle = "#08131f"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#17344a"; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 54); g.lineTo(512, i * 54); g.stroke(); } for (let j = 0; j < 3; j++) { g.strokeStyle = ["#5ee3c1", "#ffd23c", "#6fb7ff"][(j + k) % 3]; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= 512; x += 6) { const y = 66 + j * 94 + 26 * Math.sin(x * (0.03 + 0.013 * j) + k * 2) * Math.sin(x * 0.011 + j); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } });
const labParts = (): Parts => {
  const P: Parts = {}, [sx, sy, sz] = LAB.screen;
  box(P, "floor", [-4, 4], [-0.1, 0], [-2.4, 5]); box(P, "wall", [-4, 4], [0, 4], [-2.3, -2.15]); for (const s of [-1, 1]) box(P, "wall", s > 0 ? [2.6, 2.75] : [-2.75, -2.6], [0, 4], [-2.2, 5]);
  for (let i = -5; i <= 5; i++) box(P, "rib", [i * 0.5 - 0.02, i * 0.5 + 0.02], [0, 4], [-2.16, -2.1]);
  rbox(P, "case", [sx, sy, sz - 0.1], [LAB.w + 0.14, LAB.h + 0.14, 0.12], 0.03); for (const x of [-0.7, 0.7]) box(P, "case", [x - 0.05, x + 0.05], [sy + LAB.h / 2, 4], [sz - 0.16, sz - 0.08]);
  // the desk under the screen: keyboards, a mug, papers, two small monitors at the sides
  rbox(P, "desk", [0, 0.94, -1.15], [3.6, 0.06, 0.8], 0.02); box(P, "deskD", [-1.75, 1.75], [0, 0.92], [-1.0, -0.96]); for (const x of [-0.42, 0.5]) { rbox(P, "case", [x, 0.985, -0.95], [0.5, 0.03, 0.17], 0.01); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) box(P, "key", [x - 0.225 + i * 0.05, x - 0.187 + i * 0.05], [1.0, 1.009], [-1.015 + j * 0.05, -0.977 + j * 0.05]); }
  cyl(P, "mug", [0.98, 0.97, -0.95], 0.04, 0.04, 0.1, 20); rbox(P, "paper", [-0.95, 0.975, -0.98], [0.21, 0.012, 0.29], 0.003);
  // racks with lights along the sides
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z = -1.6 + k * 1.0; rbox(P, "rack", [s * 2.25, 1.05, z], [0.62, 2.1, 0.8], 0.03); for (let j = 0; j < 9; j++) { box(P, "case", s > 0 ? [1.925, 1.945] : [-1.945, -1.925], [0.2 + j * 0.21, 0.36 + j * 0.21], [z - 0.34, z + 0.34]); for (let q = 0; q < 4; q++) box(P, ["ledG", "ledB", "ledG", "ledY"][(j * 3 + q * 5 + k) % 4], s > 0 ? [1.915, 1.93] : [-1.93, -1.915], [0.265 + j * 0.21, 0.295 + j * 0.21], [z - 0.28 + q * 0.09, z - 0.25 + q * 0.09]); } }
  return P;
};
export const Lab: React.FC<{ rec: Rec; n: 211 | 212; flash: number }> = ({ rec, n, flash }) => {
  const m = memo("v15labM", () => ({ floor: std("#2a3446", 0.35, 0.2), wall: std("#26344a", 0.9), rib: std("#314260", 0.8), case: std("#131a26", 0.5, 0.3), desk: std("#5d6d86", 0.5), deskD: std("#34425a", 0.7), key: std("#7f8ea6", 0.6), mug: std("#e8743b", 0.4), paper: std("#f2f0e6", 0.9), rack: std("#1c2636", 0.6, 0.3), ledG: glow("#5effa2", 1.6), ledB: glow("#5ab8ff", 1.6), ledY: glow("#ffd05a", 1.6) })) as Record<string, THREE.Material>, t = labScreen(rec, n), k = 1 + 0.35 * flash;
  return (<>
    <LookRig look="bank" sunWorld={[0.1, 0.75, 0.9]} target={[0, 1.2, 0]} shadowSize={3} keyColor="#a9c4ea" keyI={0.85} sky="#8fb0dc" ground="#2a3550" fillI={0.85} bg="#0c121c" envI={0.25} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.18} rotation={40} />
    <PartsB id="v15lab" build={labParts} mats={m} noCast={["floor", "wall"]} />
    <mesh position={LAB.screen} material={memo(`v15labM${n}${rec.real}${Math.round(k * 10)}`, () => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false }))} layers={NOINK}><planeGeometry args={[LAB.w, LAB.h]} /></mesh>
    {[-1, 1].map((s, i) => <group key={s} position={[s * 1.42, 1.22, -1.28]} rotation={[0, -s * 0.45, 0]}><mesh material={m.case} layers={NOINK} castShadow><boxGeometry args={[0.62, 0.4, 0.04]} /></mesh><mesh position={[0, 0, 0.026]} material={memo(`v15waveM${i}`, () => new THREE.MeshBasicMaterial({ map: waveT(i) }))} layers={NOINK}><planeGeometry args={[0.57, 0.35]} /></mesh><mesh position={[0, -0.23, -0.01]} material={m.case} layers={NOINK}><boxGeometry args={[0.08, 0.1, 0.03]} /></mesh></group>)}
    <pointLight position={[0, 2.0, -0.95]} color="#bfe0ff" intensity={7 * k} distance={6} decay={1.6} /><pointLight position={[0, 1.9, 1.7]} color="#9fc0ee" intensity={2.2} distance={4} decay={1.6} />
  </>);
};

// ---------------------------------------------------------------- the shop window with the televisions: the glass in z = 0, the pavement in front (z > 0), the street behind the camera
const shopParts = (): Parts => {
  const P: Parts = {};
  box(P, "pave", [-7, 7], [-0.12, 0], [-0.1, 6]); for (let i = -7; i < 7; i++) box(P, "joint", [i - 0.012, i + 0.012], [-0.01, 0.003], [0.02, 6]); for (const z of [1.3, 2.6]) box(P, "joint", [-7, 7], [-0.01, 0.004], [z - 0.012, z + 0.012]);
  box(P, "wood", [-2.5, 2.5], [0, 0.5], [-0.12, 0.05]); for (let i = 0; i < 5; i++) rbox(P, "woodL", [-2 + i, 0.26, 0.055], [0.82, 0.3, 0.03], 0.01); rbox(P, "sill", [0, 0.52, 0.02], [5.1, 0.06, 0.24], 0.015);
  for (const x of [-2.42, 2.42]) box(P, "wood", [x - 0.09, x + 0.09], [0.5, 3.0], [-0.1, 0.06]); box(P, "wood", [-2.6, 2.6], [2.95, 3.6], [-0.12, 0.12]); box(P, "woodL", [-2.45, 2.45], [3.08, 3.45], [0.11, 0.14]);
  for (const s of [-1, 1]) { box(P, "brick", s > 0 ? [2.6, 7] : [-7, -2.6], [0, 6], [-0.2, 0.0]); } box(P, "brick", [-2.6, 2.6], [3.6, 6], [-0.2, 0.0]);
  // inside: a stepped stand, a deep blue back wall, spots
  box(P, "back", [-2.5, 2.5], [0, 3.1], [-1.3, -1.2]); box(P, "step", [-2.4, 2.4], [0.4, 0.62], [-1.2, -0.15]); for (const y of [1.36, 2.12]) box(P, "step", [-2.4, 2.4], [y - 0.02, y + 0.02], [-1.0, -0.4]); for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) box(P, "step", [x - 0.02, x + 0.02], [0.6, 2.95], [-1.0, -0.62]);
  for (const x of [-1.8, -0.6, 0.6, 1.8]) cyl(P, "spot", [x, 2.9, -0.3], 0.05, 0.07, 0.08, 16);
  return P;
};
const SETS: [number, number, number][] = [[-1.8, 0.99, 3], [-0.6, 0.99, 1], [0.6, 0.99, 5], [1.8, 0.99, 2], [-1.8, 1.74, 0], [-0.6, 1.74, 5], [0.6, 1.74, 4], [1.8, 1.74, 0], [-1.8, 2.5, 2], [-0.6, 2.5, 3], [0.6, 2.5, 0], [1.8, 2.5, 1]];
export const TvShop: React.FC<{ rec: Rec; f: number }> = ({ rec, f }) => {
  const m = memo("v15shopM", () => ({ pave: std("#c9c2b4", 0.95), joint: std("#a59d8e", 1), wood: std("#2f5f8a", 0.55), woodL: std("#3c74a6", 0.55), sill: std("#e9dfc8", 0.7), brick: std("#c9795a", 0.95), back: std("#2a3554", 0.9), step: std("#46557c", 0.7), spot: glow("#fff3d2", 1.8), body: std("#171b26", 0.4, 0.3) })) as Record<string, THREE.Material>;
  return (<>
    <TownLight target={[0, 1.2, 0.4]} shadowSize={4} />
    <PartsB id="v15shop" build={shopParts} mats={m} noCast={["pave", "back"]} />
    {SETS.map(([x, y, p], i) => { const talk = Math.floor(f / 4 + i * 1.7) % 2 === 0; return <group key={i} position={[x, y, -0.42]}><mesh material={m.body} layers={NOINK} castShadow><boxGeometry args={[1.12, 0.68, 0.06]} /></mesh><mesh position={[0, 0.005, 0.037]} material={memo(`v15newsM${p}${talk}${rec.real}`, () => new THREE.MeshBasicMaterial({ map: newsPic(rec, p, talk), toneMapped: false }))} layers={NOINK}><planeGeometry args={[1.05, 0.615]} /></mesh></group>; })}
    <mesh position={[0, 1.75, -0.03]} layers={NOINK} renderOrder={5} material={memo("v15glass", () => new THREE.MeshBasicMaterial({ color: "#dff1fb", transparent: true, opacity: 0.07, depthWrite: false }))}><planeGeometry args={[4.7, 2.42]} /></mesh>
    {[-1.1, 0.2, 1.5].map((x, i) => <mesh key={x} position={[x, 1.75, -0.02 + 0.006 * i]} rotation={[0, 0, -0.42]} layers={NOINK} renderOrder={6} material={memo("v15shine", () => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.09, depthWrite: false }))}><planeGeometry args={[0.16 + 0.1 * (i % 2), 2.1]} /></mesh>)}
  </>);
};
