// What If 04 "Ten Million" (agent C): the town BANK (shot 5). A limestone front on the north row of the main street
// (townLayout BANK): pilasters, two tall windows with transoms, a recessed glass double door under a pediment, "BANK" in
// bronze letters on the frieze (world text, no brand). Inside: a marble-floored lobby, the teller counter (wood front,
// marble top) parallel to the windows, a round steel vault door on the back wall, pendant globes, a wall clock.
// The teller's station is live: a cash stack she counts bill by bill onto a second pile (bills fly from hand to pile),
// and a monitor turned 45 deg toward the street whose screen pops a red warning icon (the deposit is "reported").
// Exports: bankParts (static geometry, used by town.tsx), <BankLive> (lights + station), tellerAt(f) (her acting),
// TELLER (her spec), cashStackParts / <BillStack> (a stand-in banded stack until world/ten/money.tsx is READY).
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { canvasTexture } from "../../engine/texcache";
import type { YouSpec } from "../../cast/You";
import { YOU } from "../../cast/You";
import type { IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { memo } from "../util";
import { BANK, TOWN, V3 } from "./townLayout";
import { box, cyl, mergeParts, Parts, quad, wallHoles, windowIn, signTex, SERIF, SANS, ss, mix, mix3, D2R } from "./townKit";

const FZ = TOWN.fzN;
// ---------------------------------------------------------------- static geometry (world coordinates)
export const bankParts = () => memo("ten:bank:parts", () => {
  const P: Parts = {}, B = BANK, zf = FZ, d = 0.45;
  const [wl0, wl1] = B.winL, [wr0, wr1] = B.winR, [wy0, wy1] = B.winY, [d0, d1] = B.door;
  // the front slab with the window and door holes
  wallHoles(P, "stone", [B.x0, B.x1], [0, B.H], zf, d, [[wl0, wl1, wy0, wy1], [wr0, wr1, wy0, wy1], [d0, d1, 0.0, B.doorH]], 2.2);
  // pilasters, base course, frieze, cornice, parapet cap
  for (const [a, b] of [[B.x0 - 0.05, B.x0 + 0.55], [-13.75, -13.15], [-10.85, -10.25], [B.x1 - 0.55, B.x1 + 0.05]] as [number, number][]) {
    box(P, "stone", [a, b], [0, 5.75], [zf - 0.05, zf + 0.12], 2.2);
    box(P, "stone", [a - 0.06, b + 0.06], [0, 0.55], [zf - 0.05, zf + 0.18], 2.2);         // plinth
    box(P, "stone", [a - 0.05, b + 0.05], [5.6, 5.85], [zf - 0.05, zf + 0.17], 2.2);       // capital
  }
  box(P, "stone", [B.x0 - 0.1, B.x1 + 0.1], [0, 0.35], [zf - 0.05, zf + 0.08], 2.2);          // base course
  box(P, "stone", [B.x0 - 0.1, B.x1 + 0.1], [5.85, 7.15], [zf - 0.05, zf + 0.1], 2.2);        // frieze band
  box(P, "stone", [B.x0 - 0.25, B.x1 + 0.25], [7.15, 7.5], [zf - 0.05, zf + 0.38], 2.2);      // cornice
  box(P, "stone", [B.x0 - 0.1, B.x1 + 0.1], [7.5, B.H], [zf - 0.2, zf + 0.12], 2.2);           // parapet
  box(P, "stone", [B.x0 - 0.15, B.x1 + 0.15], [B.H, B.H + 0.08], [zf - 0.25, zf + 0.17], 2.2);
  // "BANK" on the frieze (bronze letters on stone), 1.5 cm proud of the band
  quad(P, "sign:BANK", [B.cx, 6.5, zf + 0.115], 6.2, 1.12);
  // windows: bronze frames, transom bar, one mullion; stone sills and keystoned lintels
  for (const [a, b] of [B.winL, B.winR]) {
    windowIn(P, [a, b, wy0, wy1], zf, { frame: "bronze", glass: "glassClear", inset: 0.2, bar: 0.07, sill: "stone", mullions: 0, transom: 4.35, frameDepth: 0.06 });
    box(P, "stone", [a - 0.18, b + 0.18], [wy1, wy1 + 0.22], [zf - 0.03, zf + 0.06], 2.2);
    box(P, "stone", [(a + b) / 2 - 0.16, (a + b) / 2 + 0.16], [wy1 - 0.04, wy1 + 0.3], [zf - 0.03, zf + 0.09], 2.2);
  }
  // the door: recessed double glass door, bronze frames, a pediment above, a stone step
  const dz = zf - 0.42;
  box(P, "bronze", [d0, d1], [B.doorH - 0.08, B.doorH], [dz - 0.05, dz + 0.05]);
  for (const x of [d0, (d0 + d1) / 2 - 0.03, d1 - 0.06]) box(P, "bronze", [x, x + 0.06], [0, B.doorH], [dz - 0.05, dz + 0.05]);
  box(P, "bronze", [d0, d1], [2.55, 2.62], [dz - 0.04, dz + 0.04]);
  for (const [a, b] of [[d0 + 0.06, (d0 + d1) / 2 - 0.03], [(d0 + d1) / 2 + 0.03, d1 - 0.06]] as [number, number][]) {
    box(P, "glassClear", [a, b], [0.12, B.doorH - 0.08], [dz - 0.004, dz + 0.004]);
    box(P, "bronze", [a, b], [0, 0.14], [dz - 0.03, dz + 0.03]);
  }
  quad(P, "gold:BANK", [(d0 + d1) / 2, 2.97, dz + 0.012], 1.62, 0.56);
  quad(P, "gold:BANK", [(d0 + d1) / 2, 2.97, dz - 0.012], 1.62, 0.56, Math.PI);
  for (const x of [(d0 + d1) / 2 - 0.12, (d0 + d1) / 2 + 0.09]) box(P, "steel", [x, x + 0.03], [0.95, 1.35], [dz + 0.05, dz + 0.08]);
  box(P, "stone", [d0 - 0.5, d1 + 0.5], [B.doorH + 0.1, B.doorH + 0.32], [zf - 0.03, zf + 0.22], 2.2);
  for (let i = 0; i < 6; i++) { const w = 1.65 - i * 0.27; box(P, "stone", [B.cx - w, B.cx + w], [B.doorH + 0.32 + i * 0.07, B.doorH + 0.39 + i * 0.07], [zf - 0.03, zf + 0.16], 2.2); }
  box(P, "stone", [d0 - 0.4, d1 + 0.4], [0, 0.12], [zf - 0.0, zf + 0.42], 2.2);
  // the body behind (roof level) and the lobby shell
  const zb = zf - B.depth, xi0 = B.x0 + 0.3, xi1 = B.x1 - 0.3;
  box(P, "stone", [B.x0, B.x1], [B.ceil + 0.15, B.H - 0.3], [zb, zf - d - 0.02], 2.2);
  box(P, "roof", [B.x0, B.x1], [B.H - 0.3, B.H - 0.2], [zb, zf - 0.2], 4);
  box(P, "stone", [B.x0, xi0], [0, B.ceil + 0.2], [zb, zf - d], 2.2);
  box(P, "stone", [xi1, B.x1], [0, B.ceil + 0.2], [zb, zf - d], 2.2);
  box(P, "marble", [xi0, xi1], [-0.06, 0.0], [zb + 0.3, zf - 0.2], 1.2);
  box(P, "wallIn", [xi0, xi1], [0, B.ceil], [zb, zb + 0.3], 3);                                  // back wall
  box(P, "wallIn", [xi0, xi0 + 0.02], [0, B.ceil], [zb + 0.3, zf - d], 3);                        // side wall faces
  box(P, "wallIn", [xi1 - 0.02, xi1], [0, B.ceil], [zb + 0.3, zf - d], 3);
  box(P, "ceilIn", [xi0, xi1], [B.ceil, B.ceil + 0.15], [zb + 0.3, zf - d], 3);
  box(P, "wood", [xi0 + 0.02, xi1 - 0.02], [0, 0.18], [zb + 0.3, zb + 0.33], 2);                  // skirting
  // the teller counter: wood front panels, marble top, a low brass rail
  const cz = B.counterZ, ch = B.counterH, cd = B.counterD;
  box(P, "wood", [-17.6, -6.2], [0, ch - 0.05], [cz - cd, cz], 2);
  for (let x = -17.2; x < -6.4; x += 1.15) box(P, "woodDark", [x, x + 0.9], [0.18, ch - 0.22], [cz, cz + 0.012], 2);
  box(P, "marble", [-17.7, -6.1], [ch - 0.05, ch], [cz - cd - 0.03, cz + 0.05], 1.2);
  box(P, "bronze", [-17.7, -6.1], [ch - 0.09, ch - 0.05], [cz + 0.05, cz + 0.07]);
  // the round vault door on the back wall, behind the teller
  const vx = -9.4, vy = 1.75, vz = zb + 0.3;
  const ring = new THREE.CylinderGeometry(1.32, 1.32, 0.18, 48); ring.rotateX(Math.PI / 2); ring.translate(vx, vy, vz + 0.09);
  const door = new THREE.CylinderGeometry(1.12, 1.12, 0.26, 48); door.rotateX(Math.PI / 2); door.translate(vx, vy, vz + 0.17);
  const hub = new THREE.CylinderGeometry(0.2, 0.2, 0.16, 24); hub.rotateX(Math.PI / 2); hub.translate(vx, vy, vz + 0.36);
  (P.steelDark ??= []).push(...[ring].map((g) => g.toNonIndexed()));
  (P.steel ??= []).push(door.toNonIndexed(), hub.toNonIndexed());
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI + 0.3, s = new THREE.CylinderGeometry(0.035, 0.035, 1.2, 10);
    s.rotateZ(a); s.translate(vx, vy, vz + 0.4); (P.steel ??= []).push(s.toNonIndexed());
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, b = new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10);
    b.rotateX(Math.PI / 2); b.translate(vx + Math.cos(a) * 1.0, vy + Math.sin(a) * 1.0, vz + 0.32); (P.steel ??= []).push(b.toNonIndexed());
  }
  // pendant globes (lit) on rods, a wall clock face, two potted bay trees in the lobby
  for (const [x, z] of [[-15.5, -11.2], [-8.5, -11.2], [-15.5, -16.2], [-8.5, -16.2], [-12, -13.7]] as [number, number][]) {
    cyl(P, "bronze", [x, z], [B.ceil - 1.1, B.ceil], 0.012);
    const gl = new THREE.SphereGeometry(0.24, 20, 14); gl.translate(x, B.ceil - 1.3, z); (P.lampGlow ??= []).push(gl.toNonIndexed());
  }
  quad(P, "clock", [-13.6, 4.2, zb + 0.32], 0.8, 0.8);
  for (const x of [-17.9, -6.0]) {
    cyl(P, "woodDark", [x, -10.0], [0, 0.55], 0.26, 0.2, 18);
    const s = new THREE.SphereGeometry(0.48, 14, 10); s.translate(x, 1.35, -10.0); (P.hedge ??= []).push(s.toNonIndexed());
    cyl(P, "wood", [x, -10.0], [0.5, 0.95], 0.03);
  }
  // fix the hand-pushed geometries (they lack metre UVs: add zero UVs) via mergeParts' attribute set
  for (const k of ["steelDark", "steel", "lampGlow", "hedge"]) for (const g of P[k] ?? []) if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return mergeParts(P);
});

/** extra materials the bank needs (beyond townMats) */
export const bankMats = () => memo("ten:bank:mats", () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const sign = signTex("BANK", 1240, 224, { bg: "#d9cfb9", fg: "#6a4a26", font: SERIF, weight: 400, spacing: 0.32, size: 0.78, shadow: "rgba(60,40,20,0.35)" });
  const clock = cvTex2();
  return {
    bronze: std({ color: "#7a5a32", roughness: 0.35, metalness: 0.8 }),
    marble: std({ color: "#e8e2d6", roughness: 0.22, metalness: 0.0, envMapIntensity: 0.8 }),
    wallIn: std({ color: "#e4d8bf", roughness: 0.9 }),
    ceilIn: std({ color: "#efe8d8", roughness: 0.95 }),
    woodDark: std({ color: "#4e3420", roughness: 0.65 }),
    steelDark: std({ color: "#6c7074", roughness: 0.35, metalness: 0.85 }),
    "sign:BANK": std({ map: sign, roughness: 0.55, metalness: 0.15 }),
    clock: std({ map: clock, roughness: 0.4 }),
    "gold:BANK": std({ map: goldTex(), transparent: true, alphaTest: 0.35, roughness: 0.3, metalness: 0.9, color: "#ffd98a", depthWrite: false }),
  } as Record<string, THREE.Material>;
});
/** gold-leaf "BANK" painted on the door transom glass (transparent canvas) */
const goldTex = () => memo("ten:bank:gold", () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 354;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 1024, 354);
  g.font = `400 250px ${SERIF}, serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const chars = [..."BANK"], w = chars.map((ch) => g.measureText(ch).width), sp = 40, tot = w.reduce((a, b) => a + b, 0) + sp * 3;
  let x = (1024 - tot) / 2;
  chars.forEach((ch, i) => {
    g.lineWidth = 14; g.strokeStyle = "#3a2410"; g.strokeText(ch, x + w[i] / 2, 190);
    g.fillStyle = "#e8b850"; g.fillText(ch, x + w[i] / 2, 190);
    x += w[i] + sp;
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});
const cvTex2 = () => memo("ten:bank:clock", () => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e4d8bf"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#3a2a1a"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.fillStyle = "#f4eedf"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  g.strokeStyle = "#2a2220"; g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.lineWidth = i % 3 ? 4 : 8; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50 * Math.cos(-0.9), 128 + 50 * Math.sin(-0.9)); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 80 * Math.cos(-2.6), 128 + 80 * Math.sin(-2.6)); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});

// ---------------------------------------------------------------- money stand-in (until world/ten/money.tsx is READY)
/** a generic bill face (no portrait, no seal): pale green paper, a dark green border, an oval, the value in the corners */
export const billTex = (value = 100) => memo(`ten:bill:${value}`, () => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 218;
  const g = c.getContext("2d")!;
  g.fillStyle = value === 100 ? "#cfd8bf" : "#d6dcc6"; g.fillRect(0, 0, 512, 218);
  g.strokeStyle = "#4b6a4a"; g.lineWidth = 10; g.strokeRect(10, 10, 492, 198);
  g.lineWidth = 2; g.strokeRect(22, 22, 468, 174);
  g.fillStyle = "#9db08e"; g.beginPath(); g.ellipse(256, 109, 62, 74, 0, 0, 7); g.fill();
  g.strokeStyle = "#4b6a4a"; g.lineWidth = 5; g.stroke();
  g.fillStyle = "#3f5e40"; g.font = `800 46px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  for (const [x, y] of [[62, 54], [450, 54], [62, 166], [450, 166]]) g.fillText(String(value), x, y);
  g.font = `800 64px ${SANS}, sans-serif`; g.fillText(String(value), 256, 112);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});
export const BILL = { w: 0.156, l: 0.066 };   // a bill lying flat: w along x, l along z
const billGeo = () => memo("ten:bill:geo", () => new THREE.PlaneGeometry(BILL.w, BILL.l).rotateX(-Math.PI / 2));
const stackMats = (value: number) => memo(`ten:stack:mats:${value}`, () => {
  const edge = new THREE.MeshStandardMaterial({ color: "#c7cfb4", roughness: 0.9 });
  const face = new THREE.MeshStandardMaterial({ map: billTex(value), roughness: 0.8 });
  const band = new THREE.MeshStandardMaterial({ color: "#d9b44a", roughness: 0.7 });
  // box faces: +x, -x, +y, -y, +z, -z
  return { box: [edge, edge, face, edge, edge, edge], band, face };
});
/** a banded stack of bills lying flat (centre of its base at the origin; `h` = thickness in m) */
export const BillStack: React.FC<{ position?: V3; yaw?: number; h?: number; value?: number; band?: boolean; matrix?: THREE.Matrix4 }> = ({ position = [0, 0, 0], yaw = 0, h = 0.012, value = 100, band = true, matrix }) => {
  const M = stackMats(value);
  const g = useMemo(() => new THREE.BoxGeometry(BILL.w, 1, BILL.l), []);
  const inner = (
    <>
      <mesh geometry={g} material={M.box} position={[0, h / 2, 0]} scale={[1, h, 1]} layers={NOINK} castShadow receiveShadow />
      {band ? <mesh geometry={g} material={M.band} position={[0, h / 2, 0]} scale={[0.22, h + 0.003, 1.03]} layers={NOINK} castShadow={false} receiveShadow /> : null}
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{inner}</group>;
  return <group position={position} rotation={[0, yaw, 0]}>{inner}</group>;
};
/** one loose bill (flat, origin at its centre) */
export const Bill: React.FC<{ matrix: THREE.Matrix4; value?: number }> = ({ matrix, value = 100 }) => (
  <mesh geometry={billGeo()} material={stackMats(value).face} matrixAutoUpdate={false} matrix={matrix} layers={NOINK} castShadow receiveShadow />
);

// ---------------------------------------------------------------- the teller
/** the teller: dark bun, glasses, a navy blazer over a cream blouse */
export const TELLER: YouSpec = {
  ...YOU, skin: "#c98c5d", hair: "#2a1a14", hairDots: "#170d08", hairStyle: "bun", lashes: true, glasses: "#3a2a22",
  top: "jacket", hoodie: "#34506e", top2: "#f3efe6", jeans: "#2f3440", shoe: "#2b1e18", sole: "#1e1612", accent: "#7a5a32", build: 0.94, height: 0.97,
};
/** her counting: a bill leaves the stack every PERIOD frames; `ev.glance` = she looks at the monitor, `ev.icon` = the
 *  warning pops on the screen */
export type TellerEv = { start: number; glance: number; icon: number };
const PERIOD = 9;
/** the station in teller space (her feet at the origin, facing +z; +x = her left) */
export const STATION = {
  stackA: [0.12, BANK.counterH, 0.42] as V3,     // the thick stack she counts from (under her left hand)
  stackB: [-0.2, BANK.counterH, 0.44] as V3,     // the counted pile (right)
  monitor: [-0.62, BANK.counterH, 0.36] as V3, monitorYaw: 40 * D2R,
};
/** her pose / face / gaze at frame f; also the flying bill (teller space) and the pile sizes */
export function tellerAt(f: number, ev: TellerEv) {
  const t = Math.max(0, f - ev.start), k = Math.floor(t / PERIOD), u = (t % PERIOD) / PERIOD;
  const glance = ss(ev.glance, ev.glance + 7, f);
  const counting = 1 - ss(ev.glance + 2, ev.glance + 10, f) * 0.85;
  // right hand: top of stack A -> drop on pile B (arc), back
  const pickA: V3 = [STATION.stackA[0] - 0.02, BANK.counterH + 0.09, STATION.stackA[2] - 0.05];
  const dropB: V3 = [STATION.stackB[0] + 0.02, BANK.counterH + 0.1, STATION.stackB[2] - 0.05];
  const go = u < 0.55 ? ss(0, 0.55, u) : 1 - ss(0.6, 1, u);
  const lift = Math.sin(Math.PI * go) * 0.05;
  const wr = mix3(pickA, dropB, go * counting + (1 - counting) * 0.3);
  wr[1] += lift * counting;
  const reachR: IK = { hand: wr, pole: [-0.7, 0.6, -0.4], rot: [-70, 30, -10] };
  const reachL: IK = { hand: [STATION.stackA[0] + 0.06, BANK.counterH + 0.1, STATION.stackA[2] - 0.08], pole: [0.7, 0.6, -0.4], rot: [-80, -20, 10] };
  const counted = Math.min(k, 40);
  const flying = counting > 0.5 && u > 0.08 && u < 0.6;
  const fly: V3 = mix3([STATION.stackA[0], BANK.counterH + 0.065, STATION.stackA[2]], [STATION.stackB[0], BANK.counterH + 0.03, STATION.stackB[2]], ss(0.08, 0.6, u));
  fly[1] += Math.sin(Math.PI * ss(0.08, 0.6, u)) * 0.06;
  const expr: ExprName | [ExprName, ExprName, number] = f < ev.icon - 1 ? "neutral" : "curious";
  return {
    pose: "stand" as const, t: f / 30, expr,
    look: [mix(-4, -38, glance), mix(-28, -18, glance), 0] as [number, number, number],
    reachL, reachR, counted, flying, fly, flyRot: (ss(0.08, 0.6, u) - 0.5) * 0.6,
  };
}

// ---------------------------------------------------------------- the monitor
const MON = { w: 0.5, h: 0.31, d: 0.03 };
/** the screen: a plain teller app (header bar, sidebar, rows) and, when `icon` > 0, a red warning badge that pops */
function drawScreen(g: CanvasRenderingContext2D, W: number, H: number, icon: number) {
  g.fillStyle = "#e9eef2"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#28466a"; g.fillRect(0, 0, W, 54);
  g.fillStyle = "#dfe7ee"; g.fillRect(0, 54, 150, H - 54);
  for (let i = 0; i < 6; i++) { g.fillStyle = i === 1 ? "#9fb6cc" : "#c3d0db"; g.fillRect(16, 78 + i * 46, 118, 26); }
  for (let r = 0; r < 8; r++) {
    g.fillStyle = r % 2 ? "#ffffff" : "#f3f6f8"; g.fillRect(170, 78 + r * 46, W - 190, 40);
    g.fillStyle = "#9aa9b6"; g.fillRect(186, 92 + r * 46, 120 + ((r * 37) % 90), 12); g.fillRect(W - 170, 92 + r * 46, 130, 12);
  }
  g.fillStyle = "#ffffff"; g.globalAlpha = 0.9; g.fillRect(24, 18, 120, 18); g.globalAlpha = 1;
  if (icon > 0) {
    const s = icon, cx = W / 2 + 70, cy = H / 2 + 10, R = 120 * s;
    g.fillStyle = "rgba(20,30,40,0.25)"; g.fillRect(150, 54, W - 150, H - 54);
    g.fillStyle = "#d63a2f"; g.beginPath(); g.roundRect(cx - R, cy - R, 2 * R, 2 * R, 28 * s); g.fill();
    // a white warning triangle with an exclamation bar + dot (an icon, no words)
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(cx, cy - R * 0.68); g.lineTo(cx + R * 0.72, cy + R * 0.56); g.lineTo(cx - R * 0.72, cy + R * 0.56); g.closePath(); g.fill();
    g.fillStyle = "#d63a2f"; g.beginPath(); g.roundRect(cx - R * 0.07, cy - R * 0.3, R * 0.14, R * 0.5, R * 0.05); g.fill();
    g.beginPath(); g.arc(cx, cy + R * 0.36, R * 0.085, 0, 7); g.fill();
  }
}
/** the teller's monitor on its stand (teller space at `at`, turned `yaw`), screen state from `icon` (0..1.15 pop) */
export const Monitor: React.FC<{ matrix: THREE.Matrix4; icon: number; frame: number }> = ({ matrix, icon, frame }) => {
  const G = useMemo(() => ({ body: new THREE.BoxGeometry(MON.w + 0.03, MON.h + 0.03, MON.d), scr: new THREE.PlaneGeometry(MON.w, MON.h), neck: new THREE.BoxGeometry(0.04, 0.16, 0.03), foot: new THREE.BoxGeometry(0.2, 0.015, 0.14) }), []);
  const M = useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#1d2024", roughness: 0.5 }), scr: new THREE.MeshBasicMaterial({ color: 0xffffff }) }), []);
  const q = Math.round(icon * 12) / 12;
  const tex = canvasTexture(`ten:monitor:${q.toFixed(3)}`, 800, 496, 1, frame, (g) => drawScreen(g, 800, 496, q));
  if (M.scr.map !== tex) { M.scr.map = tex; M.scr.needsUpdate = true; }
  M.scr.color.setScalar(1.05);
  const y0 = 0.17 + MON.h / 2;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={G.foot} material={M.body} position={[0, 0.0075, -0.02]} layers={NOINK} castShadow receiveShadow />
      <mesh geometry={G.neck} material={M.body} position={[0, 0.09, -0.04]} layers={NOINK} castShadow />
      <mesh geometry={G.body} material={M.body} position={[0, y0, -0.02]} layers={NOINK} castShadow receiveShadow />
      <mesh geometry={G.scr} material={M.scr} position={[0, y0, -0.02 + MON.d / 2 + 0.002]} layers={NOINK} />
    </group>
  );
};
/** the monitor's world matrix for a teller standing at `tellerPos` facing +z */
export const monitorMatrix = (tellerPos: V3) => new THREE.Matrix4().compose(
  new THREE.Vector3(tellerPos[0] + STATION.monitor[0], tellerPos[1] + STATION.monitor[1], tellerPos[2] + STATION.monitor[2]),
  new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), STATION.monitorYaw), new THREE.Vector3(1, 1, 1));
/** the icon pop: 0 before, overshoot to 1.15, settle at 1 */
export const iconPop = (f: number, at0: number) => { const at = at0 - 3; return (f < at ? 0 : Math.min(1.15, ss(at, at + 4, f) * 1.15) - 0.15 * ss(at + 4, at + 8, f)); };

/** the bank's inside light: two warm points under the globes (no shadows: the sun through the windows makes them) */
export const BankLights: React.FC = () => (
  <>
    <pointLight position={[-8.5, BANK.ceil - 1.5, -11.6]} intensity={9} distance={9} decay={1.6} color="#ffe2b8" />
    <pointLight position={[-15.5, BANK.ceil - 1.5, -11.6]} intensity={7} distance={9} decay={1.6} color="#ffe2b8" />
  </>
);
