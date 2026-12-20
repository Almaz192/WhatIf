// What If 12 "Million by Midnight": the things of the story, part 2: the paperwork, the televisions, the couches, the stranger's hat. Pure functions of the frame.
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { canvasTex, std } from "../ten/motelKit";
import { SANS, useTownFonts } from "../ten/townKit";
import { mtx } from "../vault/props";
import { V3, rng, ss } from "../usb/kitB";
import { Parts, PartsB, rbox, cyl } from "../death/kitB";
import { YouSpec, youMats } from "../../cast/You";
import { Act, placed } from "../death/actB";
import { G1, M1 } from "./kit";
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- the paperwork
const edgeTex = () => canvasTex("v12edge", 256, 256, (g) => { g.fillStyle = "#f4efe0"; g.fillRect(0, 0, 256, 256); const r = rng(12); for (let y = 0; y < 256; y += 5) { g.fillStyle = `rgba(90,74,52,${0.16 + 0.3 * r()})`; g.fillRect(0, y, 256, 1.6); } });
const pageTex = () => canvasTex("v12page", 512, 680, (g) => {
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 512, 680); g.fillStyle = "#23366e"; g.font = `900 64px ${SANS}`; g.textAlign = "center"; g.fillText("CONTRACT", 256, 92);
  const r = rng(5); g.fillStyle = "rgba(50,56,76,.62)"; for (let i = 0; i < 17; i++) g.fillRect(48, 136 + i * 26, 300 + r() * 112, 9);
  g.strokeStyle = "#c8312a"; g.lineWidth = 7; g.strokeRect(300, 586, 160, 56);
});
export const PG = { w: 0.31, d: 0.4 };
/** a stack of paper: origin = the middle of its base, pages face up, the long side along z; h metres high */
export const PaperStack: React.FC<{ matrix: THREE.Matrix4; h: number }> = ({ matrix, h }) => {
  const font = useTownFonts(); if (!font || h < 0.01) return null;
  const n = Math.max(1, Math.round(h / 0.052)), r = rng(9), t = h / n;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      {Array.from({ length: n }, (_, i) => {
        const dx = (r() - 0.5) * 0.02, dz = (r() - 0.5) * 0.02, ry = (r() - 0.5) * 0.12, top = i === n - 1;
        return (
          <group key={i} position={[dx, i * t + t / 2, dz]} rotation={[0, ry, 0]}>
            <mesh geometry={G1("ream", () => new THREE.BoxGeometry(PG.w, 0.05, PG.d))} scale={[1, (t * 0.97) / 0.05, 1]} material={M1("reamM", () => new THREE.MeshStandardMaterial({ map: edgeTex(), roughness: 0.95 }))} layers={NOINK} castShadow receiveShadow />
            {top ? <mesh position={[0, t / 2 + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M1("pageM", () => new THREE.MeshStandardMaterial({ map: pageTex(), roughness: 0.95 }))} layers={NOINK} receiveShadow><planeGeometry args={[PG.w, PG.d]} /></mesh> : null}
            {i % 3 === 1 ? <mesh position={[PG.w * 0.36, 0, PG.d / 2 + 0.006]} material={M1(`tab${i % 2}`, () => std(i % 2 ? "#e2483c" : "#2f7fd0", 0.7))} layers={NOINK}><boxGeometry args={[0.035, 0.012, 0.016]} /></mesh> : null}
          </group>);
      })}
    </group>);
};
const flyG = () => G1("flyP", () => { const g = new THREE.PlaneGeometry(PG.w, PG.d, 2, 6), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.2; p.setZ(i, 0.03 * y * y); } g.computeVertexNormals(); return g; });
/** sheets that burst from `at` (t seconds), flutter and land on the ground y0; nothing crosses the cone of radius `keepR` round `keep` seen from `eye` */
export const PaperBurst: React.FC<{ t: number; at: V3; n?: number; seed?: number; y0?: number; v?: number; dir?: V3; clear?: (p: V3) => V3 }> = ({ t, at, n = 46, seed = 7, y0 = 0.01, v = 1, dir = [0, 0, 0], clear }) => {
  const font = useTownFonts(); if (!font || t <= 0) return null;
  const r = rng(seed), m = M1("flyM", () => new THREE.MeshStandardMaterial({ map: pageTex(), roughness: 0.95, side: THREE.DoubleSide }));
  return <>{Array.from({ length: n }, (_, i) => {
    const a = r() * TAU, sp = (0.7 + r() * 2.3) * v, vy = (1.4 + r() * 3.4) * v, k = 2.3, ph = r() * TAU, w = 3 + r() * 4, yw = r() * TAU, j1 = r() - 0.5, j2 = r() - 0.5, j3 = r() - 0.5;
    const dr = (1 - Math.exp(-k * t)) / k, y = at[1] + j1 * 0.3 + vy * dr - 0.85 * Math.max(0, t - dr), gy = y0 + i * 0.0012, land = ss(0.35, 0, y - gy);
    let p: V3 = [at[0] + (Math.cos(a) * sp + dir[0]) * dr + 0.06 * Math.sin(w * t + ph), Math.max(gy, y), at[2] + (Math.sin(a) * sp + dir[2]) * dr]; if (clear && land < 0.5) p = clear(p);
    return <mesh key={i} geometry={flyG()} material={m} layers={NOINK} castShadow position={p} rotation={[-Math.PI / 2 + (1 - land) * (Math.sin(w * t + ph) * 0.9 + t * 4 * j2), (1 - land) * Math.cos(w * t + ph) * 0.6, yw + t * j3 * 2]} />;
  })}</>;
};

// ---------------------------------------------------------------- televisions
const PICS = 8;
const tvPic = (i: number) => canvasTex(`v12tv${i}`, 512, 300, (g) => {
  const r = rng(40 + i), sky = (a: string, b: string) => { const q = g.createLinearGradient(0, 0, 0, 300); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 512, 300); };
  const blob = (x: number, y: number, q: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  if (i === 0) { sky("#ff6f5c", "#ffd07a"); blob(256, 190, 62, "#fff2b8"); g.fillStyle = "#33265e"; g.beginPath(); g.moveTo(0, 300); g.lineTo(0, 210); g.lineTo(120, 130); g.lineTo(230, 230); g.lineTo(360, 150); g.lineTo(512, 240); g.lineTo(512, 300); g.fill(); }
  else if (i === 1) { sky("#0c5aa8", "#1fb6c9"); for (let k = 0; k < 6; k++) { const x = 60 + k * 78, y = 70 + r() * 160; blob(x, y, 24, ["#ff8a3a", "#ffe14a", "#ff5a8a"][k % 3]); g.beginPath(); g.moveTo(x - 18, y); g.lineTo(x - 48, y - 20); g.lineTo(x - 48, y + 20); g.fill(); blob(x + 10, y - 6, 4, "#111"); } }
  else if (i === 2) { sky("#2f9c4a", "#57c25c"); g.fillStyle = "rgba(255,255,255,.12)"; for (let x = 0; x < 512; x += 96) g.fillRect(x, 0, 48, 300); g.strokeStyle = "#fff"; g.lineWidth = 7; g.strokeRect(28, 28, 456, 244); g.beginPath(); g.moveTo(256, 28); g.lineTo(256, 272); g.stroke(); g.beginPath(); g.arc(256, 150, 48, 0, 7); g.stroke(); blob(310, 190, 11, "#fff"); }
  else if (i === 3) { sky("#120a36", "#3a1a6a"); for (let k = 0; k < 60; k++) blob(r() * 512, r() * 300, 1 + r() * 2, "#fff"); blob(310, 150, 78, "#ff9a4a"); g.strokeStyle = "#ffe0a0"; g.lineWidth = 12; g.beginPath(); g.ellipse(310, 150, 132, 30, -0.3, 0, 7); g.stroke(); }
  else if (i === 4) { sky("#4ab8ff", "#c8f0ff"); for (const [x, y, c] of [[130, 120, "#ff5a5a"], [270, 90, "#ffc83a"], [400, 150, "#8a5aff"]] as [number, number, string][]) { blob(x, y, 48, c); g.fillStyle = "#7a4a2a"; g.fillRect(x - 12, y + 62, 24, 18); g.strokeStyle = "#7a4a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 30, y + 36); g.lineTo(x - 11, y + 62); g.moveTo(x + 30, y + 36); g.lineTo(x + 11, y + 62); g.stroke(); } }
  else if (i === 5) { sky("#ffe3ea", "#ffc2d4"); blob(256, 160, 92, "#ff8fb4"); blob(220, 140, 14, "#2a1a24"); blob(292, 140, 14, "#2a1a24"); g.strokeStyle = "#2a1a24"; g.lineWidth = 8; g.beginPath(); g.arc(256, 168, 34, 0.2, 2.9); g.stroke(); }
  else if (i === 6) { sky("#0b1e4a", "#274a9c"); for (let k = 0; k < 11; k++) { const h = 70 + r() * 150; g.fillStyle = "#101a36"; g.fillRect(k * 48, 300 - h, 42, h); g.fillStyle = "#ffd98a"; for (let y = 300 - h + 12; y < 290; y += 22) for (let x = 8; x < 36; x += 14) if (r() > 0.4) g.fillRect(k * 48 + x, y, 7, 10); } blob(420, 60, 26, "#fff6d8"); }
  else { sky("#f4d19a", "#d88a4a"); g.fillStyle = "#b5602a"; g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(140, 150, 300, 230); g.quadraticCurveTo(420, 280, 512, 190); g.lineTo(512, 300); g.fill(); g.fillStyle = "#2f7a44"; g.fillRect(150, 110, 26, 130); g.fillRect(116, 150, 22, 44); g.fillRect(116, 180, 40, 16); g.fillRect(190, 130, 20, 50); g.fillRect(172, 166, 34, 14); }
  g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(190, 0); g.lineTo(60, 300); g.lineTo(0, 300); g.fill();
});
export const TV = { w: 1.22, h: 0.74, d: 0.06 };
/** a flat television: origin = centre, the picture toward +z */
export const Tv: React.FC<{ matrix: THREE.Matrix4; i?: number; on?: number; legs?: boolean }> = ({ matrix, i = 0, on = 1, legs = false }) => {
  const p = ((Math.floor(i) % PICS) + PICS) % PICS, q = Math.round(on * 5), c = 0.18 * q + 0.1;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={G1("tvB", () => new RoundedBoxGeometry(TV.w, TV.h, TV.d, 3, 0.02))} material={M1("tvB", () => std("#1b1f2b", 0.35, 0.4))} layers={NOINK} castShadow receiveShadow />
      <mesh position={[0, 0.01, TV.d / 2 + 0.009]} geometry={G1("tvF", () => new THREE.PlaneGeometry(TV.w - 0.07, TV.h - 0.09))} material={M1(`tvM${p}:${q}`, () => new THREE.MeshBasicMaterial({ map: tvPic(p), color: new THREE.Color(c, c, c) }))} layers={NOINK} />
      <mesh position={[0, -TV.h / 2 + 0.02, TV.d / 2 + 0.003]} layers={NOINK} material={M1("tvLed", () => new THREE.MeshBasicMaterial({ color: "#6dffb0" }))}><boxGeometry args={[0.04, 0.007, 0.004]} /></mesh>
      {legs ? [-0.36, 0.36].map((x) => <mesh key={x} position={[x, -TV.h / 2 - 0.035, 0.02]} layers={NOINK} material={M1("tvL", () => std("#2c3242", 0.4, 0.5))} castShadow><boxGeometry args={[0.04, 0.08, 0.26]} /></mesh>) : null}
    </group>);
};

// ---------------------------------------------------------------- couches
const fabricTex = () => canvasTex("v12fabric", 128, 128, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); const r = rng(3); for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { g.fillStyle = `rgba(0,0,0,${0.05 + 0.15 * r()})`; g.fillRect(x + ((y / 4) % 2) * 2, y, 2, 2); } }, [3, 3]);
const couchParts = (): Parts => {
  const Q: Parts = {};
  rbox(Q, "dark", [0, 0.25, 0], [1.96, 0.26, 0.88], 0.05);
  for (const x of [-0.61, 0, 0.61]) { rbox(Q, "cush", [x, 0.43, 0.07], [0.6, 0.17, 0.68], 0.06); rbox(Q, "cush", [x, 0.76, -0.26], [0.59, 0.46, 0.18], 0.07); }
  rbox(Q, "body", [0, 0.64, -0.38], [1.96, 0.66, 0.16], 0.07);
  for (const s of [-1, 1]) rbox(Q, "body", [s * 0.98, 0.47, 0.0], [0.2, 0.46, 0.9], 0.08);
  for (const x of [-0.82, 0.82]) for (const z of [-0.34, 0.34]) cyl(Q, "leg", [x, 0, z], 0.025, 0.035, 0.13, 10);
  rbox(Q, "pil", [-0.72, 0.66, 0.02], [0.4, 0.38, 0.13], 0.06); rbox(Q, "pil", [0.74, 0.66, 0.02], [0.4, 0.38, 0.13], 0.06);
  return Q;
};
/** a three-seat couch: origin on the floor, its front toward +z */
export const Couch: React.FC<{ matrix: THREE.Matrix4; color?: string; pillow?: string }> = ({ matrix, color = "#2f8a9c", pillow = "#f3ead2" }) => {
  const f = (c: string, k = 1) => M1(`fab${c}:${k}`, () => new THREE.MeshStandardMaterial({ map: fabricTex(), color: new THREE.Color(c).multiplyScalar(k), roughness: 0.95 }));
  return <group matrixAutoUpdate={false} matrix={matrix}><PartsB id="v12couch" build={couchParts} mats={{ dark: f(color, 0.62), cush: f(color, 1.08), body: f(color, 0.86), leg: M1("woodL", () => std("#6b4226", 0.6)), pil: f(pillow) }} /></group>;
};

// ---------------------------------------------------------------- the stranger's hat: sits on the head bone
const brimG = () => G1("brim", () => { const q = new THREE.CylinderGeometry(0.29, 0.275, 0.018, 48, 1); q.scale(1, 1, 1.06); const p = q.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.29; p.setY(i, p.getY(i) + 0.035 * x * x); } q.computeVertexNormals(); return q; });
const crownG = () => G1("crown", () => {
  const pts = ([[0.184, 0], [0.178, 0.02], [0.163, 0.15], [0.145, 0.172], [0.1, 0.178], [0.001, 0.17]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)), q = new THREE.LatheGeometry(pts, 44), p = q.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); if (y > 0.14) p.setY(i, y - 0.035 * Math.max(0, 1 - Math.abs(x) / 0.07)); }
  q.computeVertexNormals(); return q;
});
export const Hat: React.FC<{ s: YouSpec; a: Act; color?: string; band?: string }> = ({ s, a, color = "#3f3968", band = "#a3263a" }) => {
  const m = youMats(placed(s, a)).head;
  return (
    <group matrixAutoUpdate={false} matrix={m.clone().multiply(mtx([0, 0.3, 0.0], [-0.06, 0, 0]))}>
      <mesh geometry={brimG()} material={M1(`hat${color}`, () => std(color, 0.85))} layers={NOINK} castShadow />
      <mesh geometry={crownG()} material={M1(`hatD${color}`, () => std(color, 0.85, 0, { side: THREE.DoubleSide }))} layers={NOINK} castShadow />
      <mesh geometry={G1("hband", () => new THREE.CylinderGeometry(0.1815, 0.1865, 0.042, 44, 1, true))} material={M1(`hatB${band}`, () => std(band, 0.7))} position={[0, 0.03, 0]} layers={NOINK} />
    </group>);
};
