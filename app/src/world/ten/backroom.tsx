// What If 04 "Ten Million" (v4 ending): the bank's BACK ROOM (s10 flashback). The gas station's deposit bag is on a
// steel table; a bank worker feeds its bills into a CASH-COUNTING MACHINE; next to it a MONITOR lists the serial numbers
// of every bill from the truck (a truck pictogram in its header). When the machine reads his ten it stops, kicks that
// one bill out of the top slot, its lamp turns red, and that row on the monitor turns red.
// Metres, y up, floor y = 0. Room x [-3, 3] x z [-3, 2.6], ceiling 2.7. The table is free-standing in the middle
// (x [-0.95, 0.95], z [-0.4, 0.4], top BR.top); the worker stands on its -z side facing +z; the machine and the monitor
// face her (their fronts toward -z). Back wall (z = -3): a round vault door, shelves of cash cassettes, a wall clock.
// Left wall (x = -3): a rack of cash trolleys and grey bank bags, a pinboard of blank sheets.
// Render-safety: geometry / textures / materials once per page (memo); animation state passed in and applied in render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, mergeAll, std, glow, canvasTex } from "./motelKit";
import { tenBillMaterials, billMaterials, BILL } from "./money";

const H = 2.7;
export const BR = {
  X0: -3, X1: 3, Z0: -3, Z1: 2.6, H,
  table: { x0: -0.95, x1: 0.95, z0: -0.4, z1: 0.4 }, top: 0.9,
  machine: [-0.28, 0.9, -0.02] as V3,        // machine base centre (front faces -z)
  monitor: [0.5, 0.9, 0.06] as V3,           // monitor foot centre
  monitorYaw: -0.55,                         // rad: the screen turned toward the worker / the room's +x side
  worker: [-0.12, 0, -0.78] as V3,           // the worker's feet (faces +z)
  bag: [0.18, 0.9, -0.12] as V3,             // the gas station's deposit bag on the table
};
const { X0, X1, Z0, Z1 } = BR;

// ---------------------------------------------------------------- textures
const blockTex = () => canvasTex("brBlock", 512, 512, (g) => {
  const r = rng(3);
  g.fillStyle = "#c9d2c6"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 4; i++) {
    const x = i * 128 + (row % 2) * 64, y = row * 64, v = r() * 10 - 5;
    g.fillStyle = `rgb(${201 + v},${210 + v},${198 + v})`; g.fillRect(x + 3, y + 3, 122, 58);
  }
  g.strokeStyle = "rgba(90,100,90,0.45)"; g.lineWidth = 3;
  for (let row = 0; row <= 8; row++) { g.beginPath(); g.moveTo(0, row * 64); g.lineTo(512, row * 64); g.stroke(); }
  for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(60,70,60,${0.06 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}, [1 / 1.6, 1 / 1.6]);
const floorTex = () => canvasTex("brFloor", 512, 512, (g) => {
  const r = rng(6);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 128 + r() * 16; g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(x * 128, y * 128, 128, 128); }
  g.strokeStyle = "rgba(40,44,50,0.4)"; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(255,255,255,${0.05 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
}, [1 / 1.6, 1 / 1.6]);
const clockTex = () => canvasTex("brClock", 256, 256, (g) => {
  g.fillStyle = "#f6f4ee"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.strokeStyle = "#222"; g.lineWidth = 8; g.stroke();
  g.fillStyle = "#222"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
  g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 44, 128 - 30); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 20, 128 - 82); g.stroke();
});
const pinTex = () => canvasTex("brPin", 512, 384, (g) => {
  g.fillStyle = "#a8865a"; g.fillRect(0, 0, 512, 384);
  const r = rng(14);
  for (let i = 0; i < 9; i++) {
    const x = 20 + (i % 3) * 165 + r() * 20, y = 20 + Math.floor(i / 3) * 120 + r() * 10;
    g.save(); g.translate(x + 60, y + 50); g.rotate((r() - 0.5) * 0.12);
    g.fillStyle = "#f8f6ee"; g.fillRect(-60, -50, 120, 100);
    g.strokeStyle = "rgba(60,60,80,0.5)"; g.lineWidth = 2;
    for (let l = -34; l < 40; l += 12) { g.beginPath(); g.moveTo(-48, l); g.lineTo(48 - r() * 30, l); g.stroke(); }
    g.fillStyle = ["#c8343a", "#2f8a83", "#dda13a"][i % 3]; g.beginPath(); g.arc(0, -42, 5, 0, 7); g.fill();
    g.restore();
  }
});

// ---------------------------------------------------------------- the static room
function build(): Parts {
  const P: Parts = {};
  box(P, "floor", [X0, X1], [-0.05, 0], [Z0, Z1], 1);
  box(P, "ceil", [X0, X1], [H, H + 0.05], [Z0, Z1], 1);
  box(P, "block", [X0, X1], [0, H], [Z0 - 0.15, Z0], 1);
  box(P, "block", [X0 - 0.15, X0], [0, H], [Z0, Z1], 1);
  box(P, "block", [X1, X1 + 0.15], [0, H], [Z0, Z1], 1);
  box(P, "block", [X0, X1], [0, H], [Z1, Z1 + 0.15], 1);
  box(P, "skirt", [X0, X1], [0, 0.1], [Z0, Z0 + 0.012]); box(P, "skirt", [X0, X0 + 0.012], [0, 0.1], [Z0, Z1]); box(P, "skirt", [X1 - 0.012, X1], [0, 0.1], [Z0, Z1]);
  // the steel table (top, legs, a lower shelf with coin bags)
  const t = BR.table, top = BR.top;
  box(P, "steelTop", [t.x0, t.x1], [top - 0.035, top], [t.z0, t.z1]);
  for (const x of [t.x0 + 0.05, t.x1 - 0.05]) for (const z of [t.z0 + 0.05, t.z1 - 0.05]) box(P, "steel", [x - 0.025, x + 0.025], [0, top - 0.035], [z - 0.025, z + 0.025]);
  box(P, "steel", [t.x0 + 0.03, t.x1 - 0.03], [0.22, 0.24], [t.z0 + 0.03, t.z1 - 0.03]);
  for (const x of [-0.6, -0.3, 0.4]) rbox(P, "sack", [x, 0.33, 0.05], [0.24, 0.18, 0.22], 0.06);
  // back wall: the round vault door (steel disc, hinge, spokes wheel), cassette shelves
  cyl(P, "vault", [-1.7, 1.15, Z0], 0.82, 0.82, 0.14, 48, [Math.PI / 2, 0, 0]);
  cyl(P, "vaultRim", [-1.7, 1.15, Z0], 0.92, 0.92, 0.06, 48, [Math.PI / 2, 0, 0]);
  cyl(P, "chrome", [-1.7, 1.15, Z0 + 0.14], 0.1, 0.1, 0.08, 20, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; box(P, "chrome", [-0.3, 0.3], [-0.018, 0.018], [0, 0.03]); const g = P.chrome.pop()!; g.rotateZ(a); g.translate(-1.7, 1.15, Z0 + 0.2); P.chrome.push(g); }
  for (const z of [Z0 + 0.02]) box(P, "chrome", [-0.95, -0.85], [0.85, 1.45], [z, z + 0.16]);
  box(P, "shelfPost", [0.2, 0.24], [0, 2.1], [Z0, Z0 + 0.45]); box(P, "shelfPost", [2.6, 2.64], [0, 2.1], [Z0, Z0 + 0.45]);
  for (const y of [0.4, 0.9, 1.4, 1.9]) {
    box(P, "steel", [0.2, 2.64], [y - 0.02, y], [Z0, Z0 + 0.45]);
    for (let i = 0; i < 6; i++) rbox(P, "cassette", [0.42 + i * 0.37, y + 0.13, Z0 + 0.22], [0.3, 0.26, 0.38], 0.02);
  }
  // left wall: a trolley rack with bank bags, the pinboard
  box(P, "steel", [X0, X0 + 0.5], [0.55, 0.58], [-1.8, 0.6]);
  box(P, "steel", [X0, X0 + 0.5], [1.25, 1.28], [-1.8, 0.6]);
  for (const z of [-1.8, 0.6]) box(P, "shelfPost", [X0 + 0.46, X0 + 0.5], [0, 1.4], [z - 0.02, z + 0.02]);
  for (let i = 0; i < 5; i++) rbox(P, "sack", [X0 + 0.26, 0.72, -1.6 + i * 0.46], [0.36, 0.28, 0.36], 0.08);
  for (let i = 0; i < 4; i++) rbox(P, "cassette", [X0 + 0.26, 1.42, -1.5 + i * 0.55], [0.36, 0.26, 0.42], 0.02);
  box(P, "board", [X0 + 0.01, X0 + 0.03], [1.55, 2.3], [-1.2, 0.0]);
  // right wall: a door with a small wire-glass window, a light switch
  box(P, "door", [X1 - 0.03, X1 - 0.01], [0, 2.1], [-1.4, -0.45]);
  box(P, "doorWin", [X1 - 0.035, X1 - 0.03], [1.4, 1.8], [-1.15, -0.75]);
  box(P, "chrome", [X1 - 0.09, X1 - 0.03], [1.0, 1.04], [-1.3, -1.12]);
  // ceiling fixtures (housings; the tubes glow separately)
  for (const [x, z] of [[-1.4, -0.4], [1.4, -0.4], [0, 1.4], [0, -1.9]]) box(P, "fixture", [x - 0.65, x + 0.65], [H - 0.08, H], [z - 0.16, z + 0.16]);
  return P;
}
const mats = () => memo("ten:br:mats", () => ({
  floor: new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.45 }),
  block: new THREE.MeshStandardMaterial({ map: blockTex(), roughness: 0.9 }),
  board: new THREE.MeshStandardMaterial({ map: pinTex(), roughness: 0.9 }),
  ceil: std("#dfe2de", 0.95), skirt: std("#3a4440", 0.6), steelTop: std("#c4c8cc", 0.3, 0.8), steel: std("#9aa0a6", 0.35, 0.8),
  sack: std("#a08c62", 0.95), vault: std("#a6abb0", 0.28, 0.9), vaultRim: std("#6e7378", 0.35, 0.9), chrome: std("#dfe3e6", 0.18, 1),
  shelfPost: std("#5c6268", 0.5, 0.6), cassette: std("#4c5258", 0.5, 0.3), door: std("#7a8a80", 0.6), doorWin: std("#202a30", 0.1, 0.3),
  fixture: std("#e8e8e4", 0.6),
} as Record<string, THREE.Material>));

// ---------------------------------------------------------------- the counting machine
const G = {
  box: () => memo("ten:br:gbox", () => new THREE.BoxGeometry(1, 1, 1)),
  billPlane: () => memo("ten:br:billPlane", () => { const g = new THREE.PlaneGeometry(BILL.w, BILL.h); g.rotateX(-Math.PI / 2); return g; }),
};
const MM = {
  body: () => memo("ten:br:mBody", () => std("#d8d6cc", 0.45)),
  dark: () => memo("ten:br:mDark", () => std("#2a2c30", 0.4, 0.2)),
  ledG: () => memo("ten:br:ledG", () => glow("#5dff7a", 3)),
  ledR: () => memo("ten:br:ledR", () => glow("#ff2a2a", 6)),
  ledOff: () => memo("ten:br:ledOff", () => std("#3a1a1a", 0.4)),
  edge: () => memo("ten:br:edge", () => std("#c3c8b2", 0.9)),
  blur: () => memo("ten:br:blur", () => new THREE.MeshStandardMaterial({ map: tenBillMaterials().front.map, roughness: 0.85, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })),
  blur1: () => memo("ten:br:blur1", () => new THREE.MeshStandardMaterial({ map: billMaterials().one.map, roughness: 0.85, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })),
};
type BxP = { p: V3; s: V3; m: THREE.Material; r?: V3; cast?: boolean };
const Bx: React.FC<BxP> = ({ p, s, m, r, cast = true }) => <mesh geometry={G.box()} material={m} position={p} scale={s} rotation={r} castShadow={cast} receiveShadow layers={NOINK} />;
/** a loose stack of mixed small bills: paper edges, a ten (or a one) on top; origin at the bottom centre */
export const SmallStack: React.FC<{ p: V3; yaw?: number; h?: number; one?: boolean; band?: boolean }> = ({ p, yaw = 0, h = 0.012, one = false, band = false }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Bx p={[0, h / 2, 0]} s={[BILL.w - 0.002, h, BILL.h - 0.002]} m={MM.edge()} />
    <mesh geometry={G.billPlane()} material={one ? billMaterials().one : tenBillMaterials().front} position={[0, h + 0.0012, 0]} receiveShadow layers={NOINK} />
    {band ? <Bx p={[0.02, h / 2, 0]} s={[0.012, h + 0.003, BILL.h + 0.002]} m={memo("ten:br:rubber", () => std("#b8542e", 0.6))} /> : null}
  </group>
);
/** the machine's count display: digits (numbers only) */
const countMat = (n: number, frame: number, stopped: boolean) => {
  const tex = canvasTexture(`ten:br:count:${n}:${stopped}`, 192, 64, 1, frame, (g) => {
    g.fillStyle = stopped ? "#2a0806" : "#06140a"; g.fillRect(0, 0, 192, 64);
    g.fillStyle = stopped ? "#ff6a5a" : "#7dffa0"; g.font = "bold 44px 'Courier New', monospace"; g.textAlign = "right"; g.textBaseline = "middle";
    g.fillText(String(n).padStart(4, "0"), 180, 34);
  });
  const m = memo(`ten:br:countMat:${n}:${stopped}`, () => new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.3, 1.3, 1.3) }));
  return m;
};
export const MACHINE = { w: 0.32, h: 0.21, d: 0.3 };
/** the counting machine. run: 0..1 progress of the batch (hopper empties, stacker fills); riffle: the fan of bills is
 *  moving (frame f drives it); stop: the machine has stopped on the flagged bill (red lamp, the bill sticks up out of
 *  the top slot); count: the number on the display */
export const CountingMachine: React.FC<{ f: number; run: number; riffle: boolean; stop: number; count: number }> = ({ f, run, riffle, stop, count }) => {
  const { w, h, d } = MACHINE, p = BR.machine;
  const hop = 0.034 * (1 - run) + 0.004, stk = 0.004 + 0.03 * run;
  const shake = riffle ? 0.0015 * Math.sin(f * 0.9) : 0;
  const fan = riffle ? Array.from({ length: 5 }, (_, i) => ((f * 0.21 + i / 5) % 1)) : [];
  const pop = Math.min(1, stop * 1.25);
  return (
    <group position={p} rotation={[0, Math.PI, 0]}>
      {/* body, a slanted front panel, feet */}
      <mesh geometry={memo("ten:br:mBodyG", () => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2 + 0.012, 0); return g; })} material={MM.body()} castShadow receiveShadow layers={NOINK} />
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} p={[sx * (w / 2 - 0.03), 0.006, sz * (d / 2 - 0.03)]} s={[0.03, 0.012, 0.03]} m={MM.dark()} />))}
      <Bx p={[0, h - 0.02, d / 2 - 0.035]} s={[w - 0.02, 0.06, 0.07]} m={MM.dark()} r={[0.5, 0, 0]} />
      {/* the hopper on top at the back: two side guides, the bills leaning back */}
      {[-1, 1].map((s) => <Bx key={s} p={[s * (BILL.w / 2 + 0.012), h + 0.06, -d / 2 + 0.07]} s={[0.008, 0.1, 0.1]} m={MM.dark()} r={[-0.35, 0, 0]} />)}
      <Bx p={[0, h + 0.04, -d / 2 + 0.02]} s={[BILL.w + 0.03, 0.1, 0.012]} m={MM.dark()} r={[-0.35, 0, 0]} />
      <group position={[0, h + 0.012 + shake, -d / 2 + 0.09]} rotation={[-0.35 - Math.PI / 2 + 0.15, 0, 0]}>
        <group rotation={[Math.PI / 2, 0, 0]}><SmallStack p={[0, 0, 0]} h={hop} /></group>
      </group>
      {/* the stacker pocket at the front bottom: an opening with the counted bills */}
      <Bx p={[0, 0.06, d / 2 + 0.005]} s={[BILL.w + 0.04, 0.09, 0.012]} m={MM.dark()} />
      <group position={[0, 0.026, d / 2 - 0.02]}><SmallStack p={[0, 0, 0]} h={stk} /></group>
      {/* the riffle: bills flicking down into the stacker (semi-transparent = motion blur), smooth phase, no strobing */}
      {fan.map((u, i) => (
        <group key={i} position={[0, 0.1, d / 2 - 0.03]} rotation={[-0.2 - u * 1.3, 0, 0]}>
          <mesh geometry={G.billPlane()} material={i % 2 ? MM.blur1() : MM.blur()} position={[0, 0, BILL.h / 2]} layers={NOINK} />
        </group>
      ))}
      {/* the reject: the flagged ten pops up out of the top slot, tilted toward the front */}
      <Bx p={[0, h + 0.014, d / 2 - 0.09]} s={[BILL.w + 0.02, 0.006, 0.014]} m={MM.dark()} />
      {stop > 0 ? (
        <group position={[0, h + 0.012, d / 2 - 0.09]} rotation={[-0.35, 0, 0]}>
          <group position={[0, BILL.h * 0.5 * pop + 0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh geometry={G.billPlane()} material={tenBillMaterials().front} castShadow layers={NOINK} rotation={[0, 0, 0]} />
            <mesh geometry={G.billPlane()} material={tenBillMaterials().back} layers={NOINK} />
          </group>
        </group>
      ) : null}
      {/* display + lamp on the slanted panel */}
      <group position={[0, h + 0.002, d / 2 - 0.02]} rotation={[0.5 - Math.PI / 2 + Math.PI / 2, 0, 0]}>
        <mesh position={[-0.05, 0.0, 0.037]} material={countMat(count, f, stop > 0)}><planeGeometry args={[0.11, 0.036]} /></mesh>
        <mesh position={[0.09, 0.0, 0.037]} material={stop > 0 ? MM.ledR() : riffle ? MM.ledG() : MM.ledOff()}><circleGeometry args={[0.009, 16]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the serial-number monitor
export const SERIAL_ROWS = 160;
const serial = (i: number) => {
  const r = rng(i * 31 + 7), L = "ABCDEFGHJKLMNPQRSTUVWXY";
  const a = L[Math.floor(r() * L.length)] + L[Math.floor(r() * L.length)];
  let n = ""; for (let k = 0; k < 8; k++) n += Math.floor(r() * 10);
  return `${a} ${n} ${L[Math.floor(r() * L.length)]}`;
};
export const FLAG_SERIAL = "MK 40318826 B";
const LIST_W = 512, ROW_H = 48;
const listTex = () => canvasTex("brList", LIST_W, ROW_H * SERIAL_ROWS, (g) => {
  for (let i = 0; i < SERIAL_ROWS; i++) {
    g.fillStyle = i % 2 ? "#eef2f6" : "#ffffff"; g.fillRect(0, i * ROW_H, LIST_W, ROW_H);
    g.fillStyle = "#9aa6b2"; g.font = "28px 'Courier New', monospace"; g.textBaseline = "middle"; g.textAlign = "left";
    g.fillText(String(i + 1).padStart(4, "0"), 16, i * ROW_H + ROW_H / 2);
    g.fillStyle = "#1e2a38"; g.font = "bold 30px 'Courier New', monospace";
    g.fillText(serial(i), 120, i * ROW_H + ROW_H / 2);
    g.fillStyle = "#3a7a4a"; g.beginPath(); g.arc(LIST_W - 30, i * ROW_H + ROW_H / 2, 7, 0, 7); g.fill();
  }
}, [1, 1], true);
const headTex = () => canvasTex("brHead", 512, 96, (g) => {
  g.fillStyle = "#1d3b63"; g.fillRect(0, 0, 512, 96);
  // a truck pictogram (box body + cab + wheels), white
  g.fillStyle = "#ffffff"; g.fillRect(24, 26, 70, 40); g.beginPath(); g.moveTo(96, 38); g.lineTo(120, 38); g.lineTo(132, 52); g.lineTo(132, 66); g.lineTo(96, 66); g.closePath(); g.fill();
  g.fillStyle = "#1d3b63"; g.fillRect(102, 42, 14, 10);
  for (const x of [44, 112]) { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, 70, 10, 0, 7); g.fill(); g.fillStyle = "#1d3b63"; g.beginPath(); g.arc(x, 70, 4, 0, 7); g.fill(); }
  g.fillStyle = "#ffffff"; g.font = "bold 34px 'Courier New', monospace"; g.textBaseline = "middle"; g.textAlign = "right";
  g.fillText("100 000", 490, 48);
});
const alertTex = () => canvasTex("brAlert", 512, ROW_H, (g) => {
  g.fillStyle = "#d42a24"; g.fillRect(0, 0, 512, ROW_H);
  g.fillStyle = "#ffffff"; g.font = "bold 30px 'Courier New', monospace"; g.textBaseline = "middle"; g.textAlign = "left";
  g.fillText(FLAG_SERIAL, 120, ROW_H / 2);
  // a warning triangle (icon, no words)
  g.beginPath(); g.moveTo(40, 8); g.lineTo(64, 42); g.lineTo(16, 42); g.closePath(); g.fill();
  g.fillStyle = "#d42a24"; g.fillRect(37, 18, 6, 14); g.fillRect(37, 35, 6, 5);
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(LIST_W - 30, ROW_H / 2, 9, 0, 7); g.fill();
});
export const SCREEN = { w: 0.5, h: 0.32, rows: 9 };
/** the monitor: header (truck pictogram + the count of listed bills), the scrolling list, the red alert row.
 *  scroll: rows scrolled (float); alert 0..1 */
export const SerialMonitor: React.FC<{ scroll: number; alert: number }> = ({ scroll, alert }) => {
  const p = BR.monitor, { w, h, rows } = SCREEN, headH = h * 0.16, listH = h - headH;
  const list = memo("ten:br:listMat", () => {
    const t = listTex().clone(); t.needsUpdate = true; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, rows / SERIAL_ROWS);
    return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.05, 1.05, 1.05) });
  });
  (list.map as THREE.Texture).offset.set(0, 1 - (rows + scroll) / SERIAL_ROWS);
  const head = memo("ten:br:headMat", () => new THREE.MeshBasicMaterial({ map: headTex(), color: new THREE.Color(1.05, 1.05, 1.05) }));
  const al = memo("ten:br:alertMat", () => new THREE.MeshBasicMaterial({ map: alertTex(), color: new THREE.Color(1.15, 1.15, 1.15), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const yScreen = 0.17 + h / 2;
  const rowH = listH / rows, mid = Math.floor(rows / 2);
  return (
    <group position={p} rotation={[0, Math.PI + BR.monitorYaw, 0]}>
      <Bx p={[0, 0.008, 0]} s={[0.22, 0.016, 0.16]} m={MM.dark()} />
      <Bx p={[0, 0.09, -0.03]} s={[0.05, 0.16, 0.03]} m={MM.dark()} />
      <Bx p={[0, yScreen, -0.02]} s={[w + 0.03, h + 0.03, 0.035]} m={MM.dark()} />
      <mesh position={[0, yScreen + listH / 2, 0.0]} material={head} layers={NOINK}><planeGeometry args={[w, headH]} /></mesh>
      <mesh position={[0, yScreen - headH / 2, 0.0]} material={list} layers={NOINK}><planeGeometry args={[w, listH]} /></mesh>
      {alert > 0 ? (
        <mesh position={[0, yScreen + h / 2 - headH - rowH * (mid + 0.5), 0.004]} scale={[1, 0.6 + 0.4 * Math.min(1, alert), 1]} material={al} layers={NOINK}>
          <planeGeometry args={[w, rowH]} />
        </mesh>
      ) : null}
    </group>
  );
};
/** the world point at the screen's centre (for cameras / focus) */
export const monitorCentre = (): V3 => {
  const p = BR.monitor, a = Math.PI + BR.monitorYaw;
  return [p[0] + Math.sin(a) * 0.0, p[1] + 0.17 + SCREEN.h / 2, p[2]];
};

/** the gas station's deposit bag: a flat tan zip bag lying open, banded small stacks inside / beside it */
export const DepositBag: React.FC<{ left?: number }> = ({ left = 3 }) => {
  const p = BR.bag;
  const mat = memo("ten:br:bag", () => std("#b89a6a", 0.9));
  return (
    <group position={p} rotation={[0, 0.25, 0]}>
      <mesh geometry={memo("ten:br:bagG", () => { const g = new THREE.BoxGeometry(0.3, 0.02, 0.22); g.translate(0, 0.01, 0); return g; })} material={mat} castShadow receiveShadow layers={NOINK} />
      <Bx p={[0, 0.025, -0.135]} s={[0.3, 0.006, 0.07]} m={mat} r={[-0.45, 0, 0]} />
      <Bx p={[0, 0.022, -0.108]} s={[0.28, 0.006, 0.012]} m={MM.dark()} cast={false} />
      {Array.from({ length: left }, (_, i) => <SmallStack key={i} p={[0, 0.021 + i * 0.013, 0.01]} yaw={(i - 1) * 0.08} h={0.011} one={i === 1} band />)}
    </group>
  );
};

/** the room + its fixed props */
export const BackRoom: React.FC = () => {
  const parts = useMemo(() => Object.entries(build()).map(([k, gs]) => [k, mergeAll(gs)] as [string, THREE.BufferGeometry]), []);
  const M = mats();
  const tube = memo("ten:br:tube", () => glow("#f2f8ff", 2.6));
  return (
    <group>
      {parts.map(([k, g]) => <mesh key={k} geometry={g} material={M[k] ?? M.ceil} castShadow={!["floor", "ceil", "block"].includes(k)} receiveShadow frustumCulled={false} />)}
      {[[-1.4, -0.4], [1.4, -0.4], [0, 1.4], [0, -1.9]].map(([x, z], i) => <Bx key={i} p={[x, H - 0.085, z]} s={[1.2, 0.012, 0.22]} m={tube} cast={false} />)}
      <mesh position={[1.2, 2.15, Z0 + 0.02]} material={memo("ten:br:clock", () => new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.5 }))}><circleGeometry args={[0.16, 40]} /></mesh>
      <Bx p={[1.2, 2.15, Z0 + 0.008]} s={[0.36, 0.36, 0.012]} m={MM.dark()} cast={false} />
    </group>
  );
};
export const BackRoomLights: React.FC<{ hero: V3; keyI?: number }> = ({ hero, keyI = 1.4 }) => (
  <>
    <LookRig look="bank" sunWorld={[0.35, 1, 0.55]} target={hero} shadowSize={3.5} keyColor="#f2f6ff" keyI={keyI} sky="#dfe8ee" ground="#6a7076" fillI={0.75} bg="#c9d2c6" />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.18} />
    {[[-1.4, -0.4], [1.4, -0.4], [0, 1.4], [0, -1.9]].map(([x, z], i) => <pointLight key={i} position={[x, H - 0.25, z]} color="#eef4ff" intensity={4} distance={6} decay={1.5} />)}
  </>
);
void cyl;
