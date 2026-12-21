// What If 14, agent B: the living room (shots 5-7, 9): a copy of the What If 05 living room kit, re-dressed (cream walls, wood dado, a plum
// sofa facing the camera, a lottery TV on a low stand at the left), a window that can turn from evening to day, the lottery ticket and the money rain.
// Metres, y up; back wall z = -2.8, the sofa at z = -1.6 facing +z.
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { Parts, V3, box, rbox, cyl, wallWithHoles, std, canvasTex, StaticParts, planksTex, paperTex } from "../sleep/nightsKit";
import { DollarBill } from "../ten/money";
import { memo, rng } from "../util";
import { clamp01, lerp } from "../usb/kitB";
import { Pic } from "./b-util";

const R = { x0: -2.3, x1: 2.3, z0: -2.8, H: 2.9, win: { a: [0.5, 1.75] as [number, number], y: [1.15, 2.45] as [number, number] } };
export const SOFA = { z: -1.62, seat: 0.46 };

function parts(): Parts {
  const P: Parts = {}, S = R, [w0, w1] = S.win.a, [y0, y1] = S.win.y;
  box(P, "floor", [S.x0 - 0.15, S.x1 + 0.15], [-0.06, 0], [S.z0 - 0.15, 2.6], 1);
  box(P, "ceil", [S.x0 - 0.15, S.x1 + 0.15], [S.H, S.H + 0.05], [S.z0 - 0.15, 2.6], 1);
  wallWithHoles(P, "wall", "z", [S.z0 - 0.15, S.z0], [S.x0, S.x1], S.H, [{ a: S.win.a, y: S.win.y }], 1);
  box(P, "wall", [S.x0 - 0.15, S.x0], [0, S.H], [S.z0 - 0.15, 2.6], 1);
  box(P, "wall", [S.x1, S.x1 + 0.15], [0, S.H], [S.z0 - 0.15, 2.6], 1);
  box(P, "dado", [S.x0, S.x1], [0, 0.75], [S.z0, S.z0 + 0.018]);
  box(P, "trim", [S.x0, S.x1], [0.75, 0.81], [S.z0, S.z0 + 0.028]);
  box(P, "trim", [S.x0, S.x0 + 0.02], [0, 0.1], [S.z0 + 0.03, 2.6]); box(P, "trim", [S.x1 - 0.02, S.x1], [0, 0.1], [S.z0 + 0.03, 2.6]);
  // the window frame + mullions + sill
  const t = 0.06, zf: [number, number] = [S.z0 - 0.12, S.z0 + 0.04];
  box(P, "trim", [w0 - t, w1 + t], [y0 - t, y0 + 0.006], zf); box(P, "trim", [w0 - t, w1 + t], [y1 - 0.006, y1 + t], zf);      // 6 mm inside the hole: never flush with the reveal
  box(P, "trim", [w0 - t + 0.004, w0 + 0.006], [y0 + 0.003, y1 - 0.003], zf); box(P, "trim", [w1 - 0.006, w1 + t - 0.004], [y0 + 0.003, y1 - 0.003], zf);
  const mx = (w0 + w1) / 2; box(P, "trim", [mx - 0.02, mx + 0.02], [y0 + 0.005, y1 - 0.005], [S.z0 - 0.08, S.z0 - 0.05]); box(P, "trim", [w0 + 0.005, w1 - 0.005], [(y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02], [S.z0 - 0.075, S.z0 - 0.045]);
  box(P, "trim", [w0 - 0.1, w1 + 0.1], [y0 - 0.12, y0 - 0.065], [S.z0 - 0.1, S.z0 + 0.14]);
  // curtains and a rod
  for (const x of [w0 - 0.24, w1 + 0.24]) for (let i = 0; i < 3; i++) rbox(P, "curtain", [x - 0.09 + i * 0.09, 1.55, S.z0 + 0.075], [0.1, 1.8, 0.07], 0.035);
  box(P, "metal", [w0 - 0.45, w1 + 0.45], [2.47, 2.5], [S.z0 + 0.06, S.z0 + 0.09]);
  // the sofa (facing +z)
  const z = SOFA.z;
  rbox(P, "sofaD", [0, 0.23, z - 0.02], [2.16, 0.28, 0.86], 0.05);
  for (const x of [-0.62, 0, 0.62]) rbox(P, "sofa", [x, 0.41, z + 0.06], [0.62, 0.15, 0.68], 0.06);
  rbox(P, "sofa", [0, 0.72, z - 0.37], [2.16, 0.6, 0.2], 0.09);
  for (const s of [-1, 1]) rbox(P, "sofa", [s * 1.04, 0.54, z], [0.18, 0.46, 0.86], 0.07);
  for (const x of [-0.95, 0.95]) cyl(P, "wood", [x, 0, z + 0.3], 0.03, 0.022, 0.1, 8);
  rbox(P, "cushY", [-0.78, 0.66, z - 0.2], [0.34, 0.34, 0.14], 0.07, 0.2);
  rbox(P, "cushT", [0.8, 0.66, z - 0.2], [0.34, 0.34, 0.14], 0.07, -0.25);
  // rug
  rbox(P, "rug", [0, 0.012, -0.55], [2.9, 0.02, 1.9], 0.006);
  // floor lamp on the left, side table on the right with a plant
  cyl(P, "metal", [-1.55, 0, -2.25], 0.13, 0.13, 0.03, 20); cyl(P, "metal", [-1.55, 0.03, -2.25], 0.014, 0.014, 1.5, 8);
  cyl(P, "wood", [1.5, 0.48, -1.95], 0.24, 0.24, 0.04, 28); cyl(P, "wood", [1.5, 0, -1.95], 0.03, 0.02, 0.48, 10);
  cyl(P, "pot", [1.5, 0.52, -1.95], 0.09, 0.12, 0.17, 20);
  const r = rng(9);
  for (let i = 0; i < 26; i++) { const a = r() * 6.3, q = r() * 0.16; rbox(P, i % 3 ? "leaf" : "leafD", [1.5 + Math.cos(a) * q, 0.77 + r() * 0.3, -1.95 + Math.sin(a) * q * 0.7], [0.07, 0.13, 0.03], 0.02, a); }
  // a bookshelf on the left of the back wall
  box(P, "woodD", [-2.25, -1.7], [0, 1.95], [S.z0, S.z0 + 0.26]);
  for (let k = 0; k < 4; k++) { box(P, "wood", [-2.22, -1.73], [0.12 + k * 0.45, 0.16 + k * 0.45], [S.z0 + 0.2, S.z0 + 0.29]); for (let i = 0; i < 6; i++) rbox(P, `b${1 + ((i + k) % 4)}`, [-2.17 + i * 0.075, 0.33 + k * 0.45, S.z0 + 0.275], [0.055, 0.3 - 0.04 * ((i * 3 + k) % 3), 0.05], 0.008); }
  // two pictures over the sofa
  for (const x of [-1.05, -0.35]) box(P, "frameD", [x - 0.27, x + 0.27], [1.62, 2.28], [S.z0, S.z0 + 0.035]);
  return P;
}
const artA = () => canvasTex("rb:artA", 256, 320, (g) => { g.fillStyle = "#f4ead6"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#e2704f"; g.beginPath(); g.arc(128, 120, 62, 0, 7); g.fill(); g.fillStyle = "#4a7a86"; g.beginPath(); g.moveTo(10, 300); g.lineTo(120, 160); g.lineTo(246, 300); g.fill(); g.fillStyle = "#e0b23e"; g.fillRect(30, 260, 196, 26); });
const artB = () => canvasTex("rb:artB", 256, 320, (g) => { g.fillStyle = "#3a4f74"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#f0c15a"; g.beginPath(); g.arc(186, 80, 40, 0, 7); g.fill(); g.fillStyle = "#e8d8b0"; for (let i = 0; i < 4; i++) g.fillRect(30 + i * 52, 180 - 20 * (i % 2), 40, 130); });
const mats = () => memo("rb:living:m", () => ({
  floor: new THREE.MeshStandardMaterial({ map: planksTex("rb", [168, 108, 66], 11), roughness: 0.55 }),
  wall: new THREE.MeshStandardMaterial({ map: paperTex("rbw", "#f0d8a4", "#f7e6bd", 7), roughness: 0.9 }),
  dado: std("#a86a44", 0.7), ceil: std("#f6ead0", 0.95), trim: std("#fbf5e6", 0.55), curtain: std("#d0563e", 0.9), metal: std("#4a3a2c", 0.4, 0.6),
  sofa: std("#744a7c", 0.9), sofaD: std("#5a3664", 0.9), cushY: std("#e8b23a", 0.9), cushT: std("#3f8f92", 0.9), wood: std("#8a5a34", 0.6), woodD: std("#5c3a22", 0.65),
  rug: new THREE.MeshStandardMaterial({ map: canvasTex("rb:rug", 512, 384, (g) => { g.fillStyle = "#cdb487"; g.fillRect(0, 0, 512, 384); g.strokeStyle = "#a6503a"; g.lineWidth = 20; g.strokeRect(14, 14, 484, 356); g.strokeStyle = "#3a6a72"; g.lineWidth = 8; g.strokeRect(46, 46, 420, 292); for (let i = 0; i < 5; i++) { const x = 100 + i * 78; g.fillStyle = "#a6503a"; g.beginPath(); g.moveTo(x, 160); g.lineTo(x + 26, 192); g.lineTo(x, 224); g.lineTo(x - 26, 192); g.fill(); } }), roughness: 1 }),
  pot: std("#d9835a", 0.8), leaf: std("#3f8a46", 0.8), leafD: std("#2f6a3a", 0.8), frameD: std("#3a2a1e", 0.6),
  b1: std("#c8503c", 0.7), b2: std("#2f6f8a", 0.7), b3: std("#e0a63a", 0.7), b4: std("#8a5a9a", 0.7),
} as Record<string, THREE.Material>));

/** evening -> day, 0..1: the sky beyond the window */
const skyTex = (k: number) => canvasTex(`rb:sky${k}`, 256, 320, (g) => {
  const u = k / 12, mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], u))).join(",")})`;
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, mix([46, 44, 98], [96, 170, 240])); gr.addColorStop(0.6, mix([170, 80, 110], [170, 214, 250])); gr.addColorStop(1, mix([250, 150, 80], [232, 246, 255]));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  g.fillStyle = mix([255, 190, 90], [255, 236, 140]); g.beginPath(); g.arc(lerp(190, 80, u), lerp(215, 80, u), 26, 0, 7); g.fill();
  if (u > 0.5) { g.fillStyle = "rgba(255,255,255,0.9)"; for (const [x, y] of [[150, 90], [178, 82], [200, 94]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); } }
  g.fillStyle = mix([40, 30, 56], [86, 130, 80]); g.beginPath(); g.moveTo(0, 320); g.lineTo(0, 258); g.lineTo(40, 225); g.lineTo(80, 258); g.lineTo(80, 270); for (let x = 80; x <= 256; x += 22) g.arc(x + 11, 268, 16, Math.PI, 0); g.lineTo(256, 320); g.fill();
});

export const LivingSet: React.FC<{ day?: number; key_?: [number, number, number] }> = ({ day = 0, key_ = [0.45, 0.55, 0.8] }) => {
  const M = mats(), k = Math.round(clamp01(day) * 12);
  const skyM = memo(`rb:skyM${k}`, () => new THREE.MeshBasicMaterial({ map: skyTex(k), toneMapped: false }));
  return (
    <group>
      <StaticParts id="rb:living" build={parts} mats={M} noCast={["floor", "ceil", "wall", "dado", "trim", "rug"]} />
      <mesh position={[(R.win.a[0] + R.win.a[1]) / 2, (R.win.y[0] + R.win.y[1]) / 2, R.z0 - 0.135]} material={skyM} layers={NOINK}><planeGeometry args={[1.32, 1.36]} /></mesh>
      <mesh position={[-1.05, 1.95, R.z0 + 0.04]} material={memo("rb:artAm", () => new THREE.MeshStandardMaterial({ map: artA(), roughness: 0.8 }))}><planeGeometry args={[0.48, 0.6]} /></mesh>
      <mesh position={[-0.35, 1.95, R.z0 + 0.04]} material={memo("rb:artBm", () => new THREE.MeshStandardMaterial({ map: artB(), roughness: 0.8 }))}><planeGeometry args={[0.48, 0.6]} /></mesh>
      <mesh position={[-1.55, 1.62, -2.25]} material={memo("rb:shade", () => std("#f8dfa8", 0.9, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 0.9 }))}><cylinderGeometry args={[0.14, 0.23, 0.3, 24, 1, true]} /></mesh>
      <LookRig look="interior" background={false} sunWorld={key_} target={[0, 1.1, -0.9]} shadowSize={4} keyColor="#ffe2bc" keyI={1.9} sky="#fff0dc" ground="#8a6a50" fillI={1.0} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.42} />
      <pointLight position={[-1.45, 1.55, -2.0]} color="#ffbf78" intensity={3.6} distance={5} decay={1.4} />
      <pointLight position={[1.15, 2.0, -2.5]} color={day > 0.5 ? "#cfe6ff" : "#ff9a70"} intensity={2.4} distance={4.5} decay={1.4} />
      <pointLight position={[0.9, 1.9, 0.9]} color="#fff2dc" intensity={2.0} distance={5} decay={1.3} />
    </group>
  );
};

// ---------------------------------------------------------------- the lottery TV (its local origin = screen centre, faces +z)
export const NUMBERS = [7, 19, 23, 31, 42, 8];
const BALL_C = ["#e0453a", "#f2b01e", "#3f9a4a", "#2f6fb0", "#8a4ab0", "#e2704f"];
const ballTex = (i: number) => canvasTex(`rb:ball${i}`, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(100, 90, 20, 128, 128, 124); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.25, BALL_C[i]); gr.addColorStop(1, BALL_C[i]);
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill();
  g.fillStyle = "#fffdf6"; g.beginPath(); g.arc(128, 132, 80, 0, 7); g.fill();
  g.fillStyle = "#141018"; g.font = "900 112px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(NUMBERS[i]), 128, 138);
});
const screenTex = () => canvasTex("rb:lotto", 512, 384, (g) => {
  const gr = g.createRadialGradient(256, 190, 30, 256, 192, 320); gr.addColorStop(0, "#5a2a8a"); gr.addColorStop(1, "#1a0c34");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "rgba(255,214,90,0.8)"; g.lineWidth = 10; g.strokeRect(12, 12, 488, 360);
  g.fillStyle = "#ffd65a"; for (let i = 0; i < 9; i++) { const x = 50 + i * 52; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 7 : 16; g.lineTo(x + Math.sin(a) * r, 46 - Math.cos(a) * r); } g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.14)"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(106 + (i % 3) * 150, 148 + Math.floor(i / 3) * 140, 62, 0, 7); g.fill(); }
});
const SW = 0.74, SH = 0.555;
/** ball i has rolled in at `t` (0 = not there): u = frames since it was drawn (scene time) */
export const LottoTv: React.FC<{ u: (i: number) => number; on?: boolean }> = ({ u }) => {
  const frame = memo("rb:tvFrame", () => std("#2a2428", 0.45, 0.2)), wood = memo("rb:tvWood", () => std("#8a5a34", 0.6));
  return (
    <group>
      <mesh material={frame} position={[0, 0, -0.04]} castShadow><boxGeometry args={[SW + 0.07, SH + 0.07, 0.06]} /></mesh>
      <Pic id="lottoScreen" tex={screenTex} w={SW} h={SH} position={[0, 0, -0.004]} k={1.05} />
      {NUMBERS.map((_, i) => {
        const a = u(i); if (a <= 0) return null;
        const col = i % 3, row = Math.floor(i / 3), x = -0.22 + col * 0.22, y = 0.06 - row * 0.205, k = clamp01(a / 9), e = 1 - (1 - k) ** 2;
        const px = lerp(0.27, x, e), py = y + (k < 1 ? Math.abs(Math.sin(k * 7)) * 0.03 * (1 - k) : 0);
        return <Pic key={i} id={`ball${i}`} tex={() => ballTex(i)} w={0.2} h={0.2} alpha position={[px, py, 0.004 + i * 0.001]} rotation={[0, 0, (px - x) / 0.09]} />;
      })}
      {/* stand */}
      <mesh material={frame} position={[0, -SH / 2 - 0.07, -0.05]}><boxGeometry args={[0.07, 0.08, 0.04]} /></mesh>
      <mesh material={wood} position={[0, -SH / 2 - 0.135, -0.06]} castShadow receiveShadow><boxGeometry args={[0.7, 0.05, 0.24]} /></mesh>
      {[-0.3, 0.3].map((x) => <mesh key={x} material={wood} position={[x, -SH / 2 - 0.43, -0.06]} castShadow><boxGeometry args={[0.04, 0.55, 0.2]} /></mesh>)}
    </group>
  );
};

// ---------------------------------------------------------------- the ticket: 0.15 x 0.2, six circles that get filled
export const TICKET = { w: 0.17, h: 0.22 };
const ticketTex = () => canvasTex("rb:ticket", 340, 440, (g) => {
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 340, 440);
  g.fillStyle = "#e2704f"; g.fillRect(0, 0, 340, 62); g.fillStyle = "#ffd65a"; for (let i = 0; i < 5; i++) { const x = 46 + i * 62; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 9 : 20; g.lineTo(x + Math.sin(a) * r, 31 - Math.cos(a) * r); } g.fill(); }
  g.strokeStyle = "#7a6a8a"; g.lineWidth = 6;
  for (let i = 0; i < 6; i++) { const x = 66 + (i % 3) * 104, y = 150 + Math.floor(i / 3) * 112; g.beginPath(); g.arc(x, y, 44, 0, 7); g.stroke(); }
  g.fillStyle = "rgba(60,50,60,0.5)"; for (let i = 0; i < 3; i++) g.fillRect(36, 330 + i * 24, 268 - i * 40, 7);
  g.fillStyle = "#2a2430"; for (let x = 36; x < 300; x += 12) g.fillRect(x, 408, 4 + (x % 3) * 2, 22);
});
const inkTex = (i: number) => canvasTex(`rb:tn${i}`, 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128); g.fillStyle = "#1a3a9a"; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.font = "900 70px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(NUMBERS[i]), 64, 69);
});
export const Ticket: React.FC<{ matrix: THREE.Matrix4; filled: number }> = ({ matrix, filled }) => (
  <group matrixAutoUpdate={false} matrix={matrix}>
    <mesh position={[0, 0, -0.002]} material={memo("rb:tkBack", () => std("#f4ecd8", 0.8))} castShadow layers={NOINK}><boxGeometry args={[TICKET.w, TICKET.h, 0.0025]} /></mesh>
    <Pic id="ticket" tex={ticketTex} w={TICKET.w} h={TICKET.h} position={[0, 0, 0.001]} k={0.98} />
    {NUMBERS.map((_, i) => i >= filled ? null : <Pic key={i} id={`tn${i}`} tex={() => inkTex(i)} w={0.047} h={0.047} alpha position={[-0.052 + (i % 3) * 0.052, 0.035 - Math.floor(i / 3) * 0.056, 0.003]} />)}
  </group>
);

// ---------------------------------------------------------------- money
type B = { x: number; z: number; y: number; v: number; ph: number; s: number; r: V3 };
const rainData = () => memo("rb:rain", () => {
  const r = rng(23), out: B[] = [];
  for (let i = 0; i < 150; i++) {
    const front = i < 26;
    const x = front ? (r() < 0.5 ? -1 : 1) * (0.62 + r() * 0.55) : (r() - 0.5) * 3.6;
    const z = front ? -0.5 + r() * 0.75 : -2.55 + r() * 1.55;
    out.push({ x, z, y: r() * 2.9, v: 0.55 + r() * 0.55, ph: r() * 6.28, s: 1.45 + r() * 0.45, r: [r() * 6, r() * 6, r() * 6] });
  }
  return out;
});
/** bills falling; t = scene seconds (freeze or slow it by passing a slower t) */
export const MoneyRain: React.FC<{ t: number; n?: number; floor?: boolean; back?: number }> = ({ t, n = 150, floor = true, back }) => {
  const d = rainData();
  return (
    <group>
      {d.slice(0, n).map((b, i) => {
        const y = 2.75 - ((b.y + b.v * t) % 2.75);
        return <DollarBill key={i} seed={1 + (i % 4)} denom={100} crumple={0.3} scale={b.s} shadows={false}
          position={[b.x + Math.sin(b.ph + t * 2) * 0.09, y + 0.03, back !== undefined && i >= 26 ? Math.min(b.z, back - (b.ph % 0.5)) : b.z]} rotation={[0.9 + Math.sin(b.ph + t * 3) * 0.7, b.r[1] + t * 0.8, Math.sin(b.r[2] + t * 2.2) * 0.8]} />;
      })}
      {floor ? Array.from({ length: 40 }, (_, i) => { const r = rng(100 + i); return <DollarBill key={`f${i}`} seed={1 + (i % 4)} denom={100} crumple={0.2} scale={1.5} position={[(r() - 0.5) * 2.8, 0.028 + 0.002 * (i % 4), -1.0 + r() * 1.3]} rotation={[0, r() * 6.28, 0]} />; }) : null}
    </group>
  );
};
