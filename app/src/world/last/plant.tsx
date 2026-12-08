// What If 03 "Last Human" (agent C): the POWER PLANT of shot 4 at dusk.
//   CONTROL ROOM: raised floor, ceiling tiles with light panels, a long operator desk with six trend screens and empty
//   swivel chairs (left where they were), a cold mug; the end wall is the PANEL BOARD: a mimic board (the grid as
//   coloured lines, generators, transformers and breaker lamps), a block of round gauges with a big speed dial, a
//   bench of switches, an annunciator band of alarm tiles and two red beacons on top; emergency lamps on the walls. A
//   glass wall looks down into
//   the TURBINE HALL: one turbine-generator set along the hall (generator in blue, the low / mid / high pressure
//   turbines in grey-green), its near end an exposed coupling flange that spins (blurred) and winds down; columns,
//   cladding, roof trusses, a yellow gantry crane, rows of high-bay lamps, emergency lamps on the columns; tall windows
//   in the far wall show the dusk outside: two COOLING TOWERS with steam plumes, a power line, the sunset sky.
// Every light has a source: the light panels and high-bay lamps (die at the shutdown), the emergency lamps (come on),
// the alarm tiles / beacons (battery), the dusk sky. Real metres; NOINK. Control room floor y = 0, hall deck y = -2.5.
// Render-safe: geometry + canvas maps once per page; lights and emissive materials per mount, written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { useTex } from "../textures";
import { SUNSET_HDRI } from "../lights";
import { panelTex, ribNormal } from "../inv/area51";
import {
  Parts, V3, D2R, addBox, addCyl, mergeParts, stdMat, glowMat, haloTex, uvScale, cvTex, mesh, rng, memo, grimeTex, clamp01,
  Dial, SpinDisc, EmergencyLamp, chairsGroup, latheGeo, puffTex, worldUV,
} from "./plantKit";

export const ROOM = { x0: -5, x1: 5, z0: -3.5, z1: 3.5, h: 3.0, board: -4.7, sill: 0.12, glassTop: 2.75 };
export const HALL = { x: 16, z0: -47, z1: -3.5, deck: -5, roof: 15 };
/** the turbine set starts this far into the hall (its near end, the coupling, at z = TZ - 7.05) */
const TZ = -5;
/** the turbine axis (x = 0, along z) and the exposed coupling flange facing the control room */
export const SHAFT_Y = HALL.deck + 2.15;
export const COUPLING: V3 = [0, SHAFT_Y, -11.995];   // the flange face
export const COUPLING_R = 0.82;

// ---------------------------------------------------------------- panel board layout (on the x = board plane, facing +x)
/** gauges: [z, y, diameter, style]; index 0 is the big turbine speed dial */
export const GAUGES: [number, number, number, number][] = (() => {
  const g: [number, number, number, number][] = [[1.65, 1.68, 0.5, 0]];
  const zs = [0.45, 0.85, 2.45, 2.85], ys = [2.1, 1.72, 1.34];
  for (const y of ys) for (const z of zs) g.push([z, y, 0.3, (Math.round(z * 10) + Math.round(y * 10)) % 2]);
  for (const z of [1.25, 2.05]) g.push([z, 2.18, 0.24, 1]);
  for (const z of [1.25, 2.05]) g.push([z, 1.2, 0.24, 0]);
  return g;
})();
/** annunciator tiles: 2 rows x 20 across the board top */
export const TILES = (() => { const t: [number, number][] = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 20; i++) t.push([-3.0 + 0.15 + i * 0.3, 2.66 - r * 0.17]); return t; })();
/** mimic board: z in [-3.05, 0.05], y in [1.02, 2.42]; breaker lamps at board-uv points */
/** cooling towers (base centres), far outside the hall windows */
const TOWERS_AT: [number, number, number][] = [[-95, -5, -660], [70, -5, -780]];
const MIMIC = { z0: -3.05, z1: 0.05, y0: 1.02, y1: 2.42 };
const BREAKER_UV: [number, number][] = [
  [0.12, 0.78], [0.3, 0.78], [0.48, 0.78], [0.66, 0.78], [0.84, 0.78],
  [0.12, 0.52], [0.3, 0.52], [0.48, 0.52], [0.66, 0.52], [0.84, 0.52],
  [0.21, 0.26], [0.39, 0.26], [0.57, 0.26], [0.75, 0.26],
];
export const BREAKERS = BREAKER_UV.length;

export type PlantState = {
  hall: [number, number, number];   // high-bay lamp rows (near, middle, far) 0..1
  room: number;                     // control-room light panels 0..1
  screens: number;                  // operator screens 0..1
  alarmMode: number;                // 0 = trend screens normal, 1 = red alarm screens
  emergency: [number, number];      // emergency lamps (hall, room) 0..1
  tiles: number[];                  // annunciator tiles 0..1 (red when lit)
  beacon: number;                   // red beacons 0..1
  needles: number[];                // per gauge 0..1
  breakers: number[];               // per breaker: 1 = closed (red lamp) .. 0 = tripped (green lamp)
  omega: number; angle: number;     // the coupling (rad / frame, rad)
};

// ---------------------------------------------------------------- textures
const floorTex = () => cvTex("cr-floor", 512, 512, (g) => {
  const r = rng(3);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const v = 150 + r() * 12;
    g.fillStyle = `rgb(${v - 4},${v + 2},${v})`; g.fillRect(i * 128, j * 128, 128, 128);
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(80,80,80,${0.03 + r() * 0.04})`; g.fillRect(i * 128 + r() * 128, j * 128 + r() * 128, 1 + r() * 3, 1 + r() * 3); }
  }
  g.strokeStyle = "#7d827f"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
}, { wrap: true });
const ceilTex = () => cvTex("cr-ceil", 256, 256, (g) => {
  g.fillStyle = "#e6e4de"; g.fillRect(0, 0, 256, 256);
  const r = rng(8);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,115,105,${0.08 + r() * 0.1})`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
  g.strokeStyle = "#a9a69e"; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256);
}, { wrap: true });
/** the mimic: the grid drawn in painted lines on a pale green board (no text), breaker sockets where the lamps sit */
const mimicTex = () => cvTex("mimic", 1024, 464, (g) => {
  const W = 1024, H = 464;
  g.fillStyle = "#a8b6a4"; g.fillRect(0, 0, W, H);
  const r = rng(12);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(60,70,60,${0.02 + r() * 0.03})`; g.fillRect(r() * W, r() * H, 2 + r() * 20, 1 + r() * 3); }
  g.strokeStyle = "#7f8c7c"; g.lineWidth = 3; for (let x = 0; x <= W; x += W / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  const P = (u: number, v: number): [number, number] => [u * W, (1 - v) * H];
  const line = (pts: [number, number][], col: string, w: number) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "square"; g.beginPath(); pts.forEach(([u, v], i) => { const [x, y] = P(u, v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  // busbars
  line([[0.05, 0.9], [0.95, 0.9]], "#b3261e", 12);
  line([[0.05, 0.4], [0.95, 0.4]], "#1f4f9a", 10);
  // feeders between buses with breakers at 0.78 / 0.52
  for (const u of [0.12, 0.3, 0.48, 0.66, 0.84]) { line([[u, 0.9], [u, 0.4]], "#b3261e", 7); }
  for (const u of [0.21, 0.39, 0.57, 0.75]) line([[u, 0.4], [u, 0.08]], "#1f4f9a", 6);
  // transformers (two circles) and generators (circle + a sine) at the bottom
  const circ = (u: number, v: number, rr: number, col: string) => { const [x, y] = P(u, v); g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); };
  for (const u of [0.12, 0.48, 0.84]) { circ(u, 0.66, 20, "#b3261e"); circ(u, 0.6, 20, "#1f4f9a"); }
  for (const u of [0.21, 0.57]) {
    circ(u, 0.12, 30, "#2b2b2b");
    const [x, y] = P(u, 0.12); g.strokeStyle = "#2b2b2b"; g.lineWidth = 5; g.beginPath();
    for (let k = 0; k <= 20; k++) { const t = k / 20; const xx = x - 18 + 36 * t, yy = y - 9 * Math.sin(t * Math.PI * 2); k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
  }
  for (const u of [0.39, 0.75]) { const [x, y] = P(u, 0.1); g.fillStyle = "#2b2b2b"; g.beginPath(); g.moveTo(x - 22, y - 16); g.lineTo(x + 22, y - 16); g.lineTo(x, y + 18); g.closePath(); g.fill(); }
  // breaker sockets
  for (const [u, v] of BREAKER_UV) { const [x, y] = P(u, v); g.fillStyle = "#1a1c1a"; g.fillRect(x - 17, y - 17, 34, 34); g.fillStyle = "#e8e4d8"; g.fillRect(x - 12, y - 12, 24, 24); }
}, { mip: true });
/** trend screen: dark glass, grid, 2-3 slow curves; `alarm` = red curves falling + a red frame; no text */
const screenTex = (seed: number, alarm: boolean) => cvTex(`crscr:${seed}:${alarm}`, 320, 200, (g) => {
  g.fillStyle = alarm ? "#1a0808" : "#071521"; g.fillRect(0, 0, 320, 200);
  const r = rng(seed);
  g.strokeStyle = alarm ? "rgba(220,80,70,0.25)" : "rgba(90,170,220,0.25)"; g.lineWidth = 1;
  for (let x = 0; x < 320; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 200); g.stroke(); }
  for (let y = 0; y < 200; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(320, y); g.stroke(); }
  for (let k = 0; k < 3; k++) {
    g.strokeStyle = alarm ? ["#ff5040", "#ffb040", "#ff7a6a"][k] : ["#5cd0ff", "#7ff0b0", "#ffd36a"][k];
    g.lineWidth = 3; g.beginPath();
    const base = 50 + r() * 100, ph = r() * 6;
    for (let x = 0; x <= 320; x += 4) {
      const drop = alarm ? Math.max(0, (x - 180 - k * 20) / 140) * 120 : 0;
      const y = base + 8 * Math.sin(x * 0.03 + ph) + 4 * Math.sin(x * 0.11 + ph * 2) + drop;
      x ? g.lineTo(x, Math.min(196, y)) : g.moveTo(x, y);
    }
    g.stroke();
  }
  if (alarm) { g.strokeStyle = "#ff3a2a"; g.lineWidth = 10; g.strokeRect(5, 5, 310, 190); }
  g.fillStyle = alarm ? "#ff4a3a" : "#5cd0ff"; for (let i = 0; i < 5; i++) g.fillRect(12 + i * 22, 10, 14, 8);
}, { mip: true });
/** a soft vertical gradient (window glow / steam) */
const steamCol = new THREE.Color("#f3c7c0");

// ---------------------------------------------------------------- geometry: control room
const roomGeo = () => memo("plant-room", () => {
  const P: Parts = {}, R = ROOM, t = 0.12;
  // walls (glass wall: sill + header + mullions; end wall behind the board; back wall; side wall with a door)
  addBox(P, "wall", [0, R.sill / 2, R.z0 - t / 2], [R.x1 - R.x0, R.sill, t]);
  addBox(P, "wall", [0, (R.glassTop + R.h) / 2 + 0.05, R.z0 - t / 2], [R.x1 - R.x0, R.h - R.glassTop + 0.1, t]);
  addBox(P, "trim", [0, R.sill + 0.02, R.z0 + 0.06], [R.x1 - R.x0, 0.04, 0.22]);
  addBox(P, "trim", [0, 0.45, R.z0 + 0.22], [R.x1 - R.x0 - 0.4, 0.04, 0.04]);
  for (let i = 0; i < 7; i++) addBox(P, "trim", [R.x0 + 0.5 + i * 1.5, 0.23, R.z0 + 0.22], [0.04, 0.44, 0.04]);
  for (let i = 0; i <= 6; i++) addBox(P, "trim", [R.x0 + i * (R.x1 - R.x0) / 6, (R.sill + R.glassTop) / 2, R.z0], [0.08, R.glassTop - R.sill, 0.1]);
  addBox(P, "trim", [0, R.glassTop, R.z0], [R.x1 - R.x0, 0.08, 0.12]);
  addBox(P, "wall", [R.x0 - t / 2, R.h / 2, 0], [t, R.h, R.z1 - R.z0]);
  addBox(P, "wall", [0, R.h / 2, R.z1 + t / 2], [R.x1 - R.x0, R.h, t]);
  addBox(P, "wall", [R.x1 + t / 2, R.h / 2, 0], [t, R.h, R.z1 - R.z0]);
  addBox(P, "door", [R.x1 - 0.01, 1.05, 1.9], [0.03, 2.1, 0.95]);
  addBox(P, "skirt", [0, 0.05, R.z1 - 0.01], [R.x1 - R.x0, 0.1, 0.02]);
  // the panel board: a deep steel cabinet along the end wall
  const bz0 = -3.25, bz1 = 3.25, bx = R.board;
  addBox(P, "board", [(R.x0 + bx) / 2, 1.45, (bz0 + bz1) / 2], [bx - R.x0, 2.9, bz1 - bz0]);
  addBox(P, "boardDark", [bx + 0.002, 2.6, 0], [0.004, 0.42, 6.1]);                    // annunciator frame (dark)
  // bench section in front of the board: sloped desk with switches and lamps
  addBox(P, "board", [bx + 0.28, 0.42, 0], [0.56, 0.84, 6.4]);
  addBox(P, "board", [bx + 0.3, 0.9, 0], [0.62, 0.06, 6.4], [0, 0, -0.32]);
  for (let i = 0; i < 26; i++) {
    const z = -3.0 + i * 0.24;
    addBox(P, "switch", [bx + 0.34, 0.97, z], [0.07, 0.03, 0.025], [0, 0.4 * ((i % 3) - 1), -0.32]);
    addCyl(P, "switch", [bx + 0.32, 0.94, z], [bx + 0.33, 0.965, z], 0.022, 10);
  }
  // operator console along the glass (operators face the hall, -z): desk, a raised screen bridge, six monitors
  const dz = -2.75;
  addBox(P, "desk", [0, 0.37, dz], [7.2, 0.74, 0.6]);
  addBox(P, "deskTop", [0, 0.76, dz + 0.05], [7.4, 0.04, 0.85]);
  addBox(P, "desk", [0, 0.92, dz - 0.32], [7.2, 0.3, 0.16]);
  for (let i = 0; i < 6; i++) {
    const x = -3.0 + i * 1.2;
    addBox(P, "monitor", [x, 1.2, dz - 0.3], [0.58, 0.36, 0.05], [-0.18, 0, 0]);
    addBox(P, "kbd", [x, 0.79, dz + 0.22], [0.44, 0.015, 0.16]);
  }
  addBox(P, "phone", [3.35, 0.81, dz + 0.15], [0.22, 0.06, 0.18]);
  // the shift supervisor's desk facing the board (x = -2.7, z 0..2.4), two monitors toward the chairs (+x)
  addBox(P, "desk", [-2.75, 0.37, 1.2], [0.6, 0.74, 2.4]);
  addBox(P, "deskTop", [-2.7, 0.76, 1.2], [0.8, 0.04, 2.5]);
  for (const z of [0.6, 1.8]) { addBox(P, "monitor", [-2.92, 1.06, z], [0.05, 0.36, 0.56], [0, 0, 0.18]); addBox(P, "monitor", [-2.98, 0.86, z], [0.08, 0.2, 0.06]); addBox(P, "kbd", [-2.55, 0.79, z], [0.16, 0.015, 0.44]); }
  addBox(P, "binder", [-2.5, 0.8, 2.25], [0.24, 0.05, 0.32], [0, 0.4, 0]);
  // the cold mug
  addCyl(P, "mug", [-1.55, 0.78, dz + 0.25], [-1.55, 0.88, dz + 0.25], 0.04, 16);
  // ceiling grid + light panels frames
  addBox(P, "ceil", [0, R.h + 0.02, 0], [R.x1 - R.x0, 0.04, R.z1 - R.z0]);
  return mergeParts(P);
});
const PANELS: V3[] = [[-2.6, 0, -2.1], [-2.6, 0, 0], [-2.6, 0, 2.1], [0.6, 0, -2.1], [0.6, 0, 0], [0.6, 0, 2.1], [3.4, 0, -1], [3.4, 0, 1.4]];

// ---------------------------------------------------------------- geometry: the hall
const hallGeo = () => memo("plant-hall", () => {
  const P: Parts = {}, H = HALL, y0 = H.deck;
  // walls + roof (the deck is a textured plane in PlantSet)
  for (const s of [-1, 1]) addBox(P, "clad", [s * (H.x + 0.1), (y0 + H.roof) / 2, (H.z0 + H.z1) / 2], [0.2, H.roof - y0, H.z1 - H.z0]);
  addBox(P, "roof", [0, H.roof + 0.15, (H.z0 + H.z1) / 2], [2 * H.x + 0.4, 0.3, H.z1 - H.z0]);
  // near wall above / beside the control room (seen in the glass only at grazing angles)
  addBox(P, "clad", [0, (3.2 + H.roof) / 2, H.z1 - 0.15], [2 * H.x, H.roof - 3.2, 0.2]);
  for (const s of [-1, 1]) addBox(P, "clad", [s * (H.x + 5) / 2, (y0 + 3.2) / 2, H.z1 - 0.15], [H.x - 5, 3.2 - y0, 0.2]);
  addBox(P, "clad", [0, (y0 + 0) / 2, H.z1 - 0.15], [10, -y0, 0.2]);
  // far wall with three tall window openings (x [-13,-5], [-4,4], [5,13]; y [0.5, 13])
  const wz = H.z0, wy0 = y0 + 3.0, wy1 = 13.0;
  addBox(P, "clad", [0, (y0 + wy0) / 2, wz], [2 * H.x, wy0 - y0, 0.4]);
  addBox(P, "clad", [0, (wy1 + H.roof) / 2, wz], [2 * H.x, H.roof - wy1, 0.4]);
  for (const [a, b] of [[-H.x, -13], [-5, -4], [4, 5], [13, H.x]]) addBox(P, "clad", [(a + b) / 2, (wy0 + wy1) / 2, wz], [b - a, wy1 - wy0, 0.4]);
  for (const [a, b] of [[-13, -5], [-4, 4], [5, 13]]) {
    for (let x = a; x <= b + 1e-6; x += (b - a) / 6) addBox(P, "mullion", [x, (wy0 + wy1) / 2, wz + 0.05], [0.1, wy1 - wy0, 0.16]);
    for (let y = wy0; y <= wy1 + 1e-6; y += (wy1 - wy0) / 7) addBox(P, "mullion", [(a + b) / 2, y, wz + 0.05], [b - a, 0.1, 0.16]);
  }
  // columns + crane rails + roof trusses
  for (let z = H.z1 - 4; z > H.z0; z -= 6) {
    for (const s of [-1, 1]) {
      addBox(P, "steel", [s * (H.x - 0.35), (y0 + H.roof) / 2, z], [0.5, H.roof - y0, 0.5]);
      addBox(P, "steel", [s * (H.x - 0.9), 11.2, z], [0.7, 0.5, 0.5]);
    }
    addBox(P, "steel", [0, H.roof - 0.3, z], [2 * H.x, 0.35, 0.3]);
    addBox(P, "steel", [0, H.roof - 2.2, z], [2 * H.x, 0.25, 0.25]);
    for (let x = -H.x + 2; x < H.x; x += 4) addCyl(P, "steel", [x, H.roof - 2.2, z], [x + 2, H.roof - 0.3, z], 0.08, 5);
  }
  for (const s of [-1, 1]) addBox(P, "rail", [s * (H.x - 0.9), 11.6, (H.z0 + H.z1) / 2], [0.4, 0.3, H.z1 - H.z0]);
  // the gantry crane (two box girders across x, end trucks, a trolley, a hook block)
  const cz = -29;
  for (const s of [-1, 1]) addBox(P, "crane", [0, 12.5, cz + s * 0.9], [2 * H.x - 1.6, 1.3, 0.55]);
  for (const s of [-1, 1]) addBox(P, "crane", [s * (H.x - 1.2), 12.0, cz], [0.9, 0.8, 3.2]);
  addBox(P, "crane", [3.5, 13.4, cz], [2.4, 0.9, 2.6]);
  addCyl(P, "wire", [3.3, 13.0, cz], [3.3, 8.5, cz], 0.025, 5);
  addCyl(P, "wire", [3.7, 13.0, cz], [3.7, 8.5, cz], 0.025, 5);
  addBox(P, "dark", [3.5, 8.2, cz], [0.7, 0.6, 0.35]);
  // high-bay lamp housings (3 rows x 6 along z)
  for (const x of [-8, 0, 8]) for (let i = 0; i < 6; i++) { const z = -9 - i * 6.4; addCyl(P, "dark", [x, H.roof - 2.2, z], [x, H.roof - 1.0, z], 0.03, 5); addCyl(P, "lampHouse", [x, H.roof - 2.6, z], [x, H.roof - 2.2, z], 0.42, 18, 0.18); }
  // walkway lines on the deck (painted yellow)
  for (const s of [-1, 1]) addBox(P, "paint", [s * 4.6, y0 + 0.005, (H.z0 + H.z1) / 2], [0.12, 0.01, H.z1 - H.z0 - 2]);
  return mergeParts(P);
});
/** the turbine-generator set along z at x = 0 (near end = the coupling at z = -7) */
const turbineGeo = () => memo("plant-turbine", () => {
  const P: Parts = {}, y0 = HALL.deck, A = SHAFT_Y;
  const cylZ = (k: string, z0: number, z1: number, r: number, r2?: number, seg = 40) => addCyl(P, k, [0, A, z0], [0, A, z1], r, seg, r2);
  // near: shaft stub + bearing pedestal behind the coupling
  cylZ("shaft", -7.05, -7.9, 0.32, undefined, 24);
  cylZ("shaft", -7.0, -7.15, COUPLING_R, undefined, 48);
  addBox(P, "pedestal", [0, (y0 + A + 0.5) / 2, -8.3], [2.0, A + 0.5 - y0, 0.9]);
  addBox(P, "base", [0, y0 + 0.25, -20], [5.6, 0.5, 28]);
  // generator (blue): drum + end bells + cooler box on top + feet
  cylZ("gen", -8.75, -16.9, 2.05, undefined, 48);
  cylZ("gen", -8.75, -9.15, 1.85, 2.05, 48);
  cylZ("gen", -16.5, -16.95, 2.05, 1.85, 48);
  for (let z = -9.6; z > -16.6; z -= 1.15) cylZ("genRing", z, z - 0.12, 2.1, undefined, 48);
  addBox(P, "gen", [0, A + 2.2, -12.8], [2.2, 0.9, 6.0]);
  for (const s of [-1, 1]) addBox(P, "base", [s * 1.6, (y0 + A - 1.2) / 2, -12.8], [0.6, A - 1.2 - y0, 7.6]);
  addBox(P, "pedestal", [0, (y0 + A + 0.6) / 2, -17.4], [2.2, A + 0.6 - y0, 0.9]);
  // low-pressure turbine: a big box with a rounded hood, ribs
  addBox(P, "turb", [0, (y0 + A + 0.4) / 2 + 0.25, -21.9], [6.2, A + 0.4 - y0, 8.2]);
  { const g = new THREE.CylinderGeometry(3.1, 3.1, 8.2, 40, 1, false, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.translate(0, A + 0.4, -21.9); (P.turb ??= []).push(g); }
  for (let z = -18.3; z > -25.8; z -= 1.5) { const g = new THREE.TorusGeometry(3.15, 0.07, 6, 40, Math.PI); g.translate(0, A + 0.4, z); (P.turbRib ??= []).push(g); }
  addBox(P, "pedestal", [0, (y0 + A + 0.6) / 2, -26.5], [2.2, A + 0.6 - y0, 0.9]);
  // intermediate- and high-pressure turbines
  cylZ("turb", -27.0, -31.2, 1.75, 1.95, 40);
  addBox(P, "pedestal", [0, (y0 + A + 0.5) / 2, -31.7], [2.0, A + 0.5 - y0, 0.8]);
  cylZ("turb", -32.2, -35.4, 1.25, 1.5, 40);
  addBox(P, "pedestal", [0, (y0 + A + 0.4) / 2, -35.9], [1.8, A + 0.4 - y0, 0.8]);
  // crossover pipes (IP -> LP top) and main steam valves
  for (const s of [-1, 1]) {
    addCyl(P, "pipe", [s * 1.0, A + 1.6, -28.6], [s * 1.0, A + 4.0, -28.6], 0.55, 20);
    addCyl(P, "pipe", [s * 1.0, A + 4.0, -28.6], [s * 1.0, A + 4.0, -21.8], 0.55, 20);
    addCyl(P, "pipe", [s * 1.0, A + 4.0, -21.8], [s * 1.0, A + 2.8, -21.8], 0.55, 20);
    addCyl(P, "valve", [s * 3.6, y0, -33.5], [s * 3.6, y0 + 4.2, -33.5], 0.75, 24);
    addCyl(P, "pipe", [s * 3.6, y0 + 3.4, -33.5], [s * 1.2, A + 0.8, -33.5], 0.32, 16);
  }
  // handrails around the deck edge of the set (yellow)
  for (const s of [-1, 1]) {
    addCyl(P, "rail", [s * 3.6, y0 + 1.05, -6.6], [s * 3.6, y0 + 1.05, -30], 0.03, 6);
    addCyl(P, "rail", [s * 3.6, y0 + 0.55, -6.6], [s * 3.6, y0 + 0.55, -30], 0.025, 6);
    for (let z = -6.6; z > -30.1; z -= 1.95) addCyl(P, "rail", [s * 3.6, y0, z], [s * 3.6, y0 + 1.08, z], 0.03, 6);
  }
  return mergeParts(P);
});
/** outside: two cooling towers (hyperboloid shells), the ground, a lattice pylon line */
const outsideGeo = () => memo("plant-outside", () => {
  const P: Parts = {};
  const prof: [number, number][] = [[46, 0], [44, 8], [38, 30], [31.5, 62], [28.5, 92], [29, 104], [30.5, 118], [30.0, 118.5], [28.3, 104], [27.6, 92], [30.5, 62], [37, 30], [43, 8], [45, 0]];
  const towers: [number, number, number][] = TOWERS_AT;
  for (const [x, y, z] of towers) { const g = latheGeo(prof, 64); g.translate(x, y, z); (P.tower ??= []).push(uvScale(g, 10, 4)); }
  const ground = new THREE.PlaneGeometry(2400, 2400); ground.rotateX(-Math.PI / 2); ground.translate(0, -2.6, -1240); uvScale(ground, 300, 300); (P.ground ??= []).push(ground);
  // pylons (simple tapered lattice silhouettes) + sagging lines
  for (let i = 0; i < 4; i++) {
    const x = -220 + i * 150, z = -250 - i * 25, h = 42;
    for (const s of [-1, 1]) { addCyl(P, "pylon", [x + s * 5, -2.5, z], [x + s * 1.2, h, z], 0.5, 4); addCyl(P, "pylon", [x, -2.5, z + s * 5], [x, h, z + s * 1.2], 0.5, 4); }
    for (const yy of [26, 34]) addBox(P, "pylon", [x, yy, z], [16 - (yy - 26) * 0.6, 0.8, 0.8]);
  }
  return mergeParts(P);
});

// ---------------------------------------------------------------- the set
export const PlantSet: React.FC<{ f: number; s: PlantState; target?: V3 }> = ({ f, s, target = [0, 0, -10] }) => {
  const tex = useTex(["concrete.diff", "concrete.nor", "granular.diff", "granular.nor", "soil.diff"]);
  const statics = useMemo(() => {
    if (!tex) return null;
    const out: THREE.Object3D[] = [];
    const rg = roomGeo();
    const floor = new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0); floor.rotateX(-Math.PI / 2); uvScale(floor, (ROOM.x1 - ROOM.x0) / 2.4, (ROOM.z1 - ROOM.z0) / 2.4);
    out.push(mesh(floor, stdMat({ map: floorTex(), rough: 0.6, key: "crFloor" }), [false, true]));
    out.push(mesh(worldUV(rg.wall, 1.2), stdMat({ map: panelTex(), color: "#d9d6cc", rough: 0.8, key: "crWall" })), mesh(rg.trim, stdMat({ color: "#5e6468", rough: 0.4, metal: 0.6, key: "crTrim" })),
      mesh(rg.door, stdMat({ color: "#7a8a92", rough: 0.5, metal: 0.3, key: "crDoor" })), mesh(rg.skirt, stdMat({ color: "#3a3d40", rough: 0.6, key: "crSkirt" })),
      mesh(rg.board, stdMat({ color: "#b9c2b6", rough: 0.55, metal: 0.2, map: grimeTex(), key: "crBoard" })), mesh(rg.boardDark, stdMat({ color: "#2a2d2c", rough: 0.5, key: "crBoardDark" })),
      mesh(rg.switch, stdMat({ color: "#1b1b1b", rough: 0.45, key: "crSwitch" })), mesh(rg.desk, stdMat({ color: "#9aa3a6", rough: 0.6, metal: 0.3, key: "crDesk" })),
      mesh(rg.deskTop, stdMat({ color: "#3c4146", rough: 0.55, key: "crDeskTop" })), mesh(rg.monitor, stdMat({ color: "#1d2024", rough: 0.4, key: "crMon" })),
      mesh(rg.kbd, stdMat({ color: "#2b2e31", rough: 0.6, key: "crKbd" })), mesh(rg.phone, stdMat({ color: "#2d2f31", rough: 0.5, key: "crPhone" })),
      mesh(rg.mug, stdMat({ color: "#e9e4d8", rough: 0.35, key: "crMug" })), mesh(rg.binder, stdMat({ color: "#2f5d86", rough: 0.6, key: "crBinder" })));
    const ceil = new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0); ceil.rotateX(Math.PI / 2); ceil.translate(0, ROOM.h, 0); uvScale(ceil, (ROOM.x1 - ROOM.x0) / 0.6, (ROOM.z1 - ROOM.z0) / 0.6);
    out.push(mesh(ceil, stdMat({ map: ceilTex(), rough: 0.9, key: "crCeil" }), [false, true]));
    // mimic board face
    const mg = new THREE.PlaneGeometry(MIMIC.z1 - MIMIC.z0, MIMIC.y1 - MIMIC.y0); mg.rotateY(Math.PI / 2); mg.translate(ROOM.board + 0.004, (MIMIC.y0 + MIMIC.y1) / 2, (MIMIC.z0 + MIMIC.z1) / 2);
    out.push(mesh(mg, stdMat({ map: mimicTex(), rough: 0.6, key: "mimic" }), [false, true]));
    // chairs, as they were left
    out.push(chairsGroup([
      { p: [-2.35, 0, -1.75], yaw: Math.PI + 0.4 }, { p: [-0.95, 0, -1.55], yaw: Math.PI - 0.55 },
      { p: [0.55, 0, -1.9], yaw: Math.PI + 0.12 }, { p: [2.15, 0, -1.35], yaw: Math.PI - 0.95 },
      { p: [-1.95, 0, 0.55], yaw: -Math.PI / 2 + 0.5 }, { p: [-1.75, 0, 1.95], yaw: -Math.PI / 2 - 0.25 },
    ]));
    // hall
    const hg = hallGeo();
    const deck = new THREE.PlaneGeometry(2 * HALL.x, HALL.z1 - HALL.z0); deck.rotateX(-Math.PI / 2); deck.translate(0, HALL.deck, (HALL.z0 + HALL.z1) / 2);
    uvScale(deck, (2 * HALL.x) / 3, (HALL.z1 - HALL.z0) / 3);
    out.push(mesh(deck, stdMat({ map: tex["concrete.diff"], normalMap: tex["concrete.nor"], color: "#b9b3a8", rough: 0.8, key: "deck" }), [false, true]), mesh(worldUV(hg.clad, 1.0), stdMat({ color: "#8f9a9c", rough: 0.6, metal: 0.3, normalMap: ribNormal(), normalScale: 0.6, key: "clad" })),
      mesh(hg.roof, stdMat({ color: "#2b2f32", rough: 0.8, key: "hroof" })), mesh(hg.mullion, stdMat({ color: "#3e4447", rough: 0.5, metal: 0.5, key: "mullion" })),
      mesh(hg.steel, stdMat({ color: "#55636b", rough: 0.55, metal: 0.4, key: "hsteel" })), mesh(hg.rail, stdMat({ color: "#3d4246", rough: 0.5, metal: 0.6, key: "hrail" })),
      mesh(hg.crane, stdMat({ color: "#d6a427", rough: 0.55, metal: 0.2, map: grimeTex(), key: "crane" })), mesh(hg.wire, stdMat({ color: "#3a3a3a", rough: 0.5, metal: 0.6, key: "wire" })),
      mesh(hg.dark, stdMat({ color: "#2a2b2c", rough: 0.6, key: "hdark" })), mesh(hg.lampHouse, stdMat({ color: "#6f7579", rough: 0.4, metal: 0.6, key: "lampHouse" })),
      mesh(hg.paint, stdMat({ color: "#d9b22e", rough: 0.6, key: "deckPaint" })));
    const tg = turbineGeo();
    const turbine = new THREE.Group(); turbine.position.z = TZ;
    turbine.add(mesh(tg.shaft, stdMat({ color: "#8c9396", rough: 0.3, metal: 0.85, key: "shaft" })), mesh(tg.pedestal, stdMat({ color: "#6e7f77", rough: 0.6, metal: 0.2, map: grimeTex(), key: "pedestal" })),
      mesh(tg.base, stdMat({ color: "#5d6363", rough: 0.7, metal: 0.3, key: "tbase" })), mesh(tg.gen, stdMat({ color: "#2f5d86", rough: 0.5, metal: 0.25, map: grimeTex(), key: "gen" })),
      mesh(tg.genRing, stdMat({ color: "#28506f", rough: 0.45, metal: 0.4, key: "genRing" })), mesh(tg.turb, stdMat({ color: "#7d9184", rough: 0.55, metal: 0.25, map: grimeTex(), key: "turb" })),
      mesh(tg.turbRib, stdMat({ color: "#6b7f72", rough: 0.5, metal: 0.3, key: "turbRib" })), mesh(tg.pipe, stdMat({ color: "#c9c6bd", rough: 0.7, key: "lagging" })),
      mesh(tg.valve, stdMat({ color: "#7d9184", rough: 0.55, metal: 0.25, key: "turb2" })), mesh(tg.rail, stdMat({ color: "#e0b528", rough: 0.5, key: "hrailY" })));
    out.push(turbine);
    const og = outsideGeo();
    out.push(mesh(og.tower, stdMat({ map: tex["granular.diff"], normalMap: tex["granular.nor"], color: "#b5aea6", rough: 0.95, key: "ctower" }), [false, false]),
      mesh(og.ground, stdMat({ map: tex["soil.diff"], color: "#6d6a5c", rough: 1, key: "oground" }), [false, false]),
      mesh(og.pylon, stdMat({ color: "#3a3d40", rough: 0.7, metal: 0.4, key: "pylon" }), [false, false]));
    // window glass (far wall) and the control-room glass
    const fg = new THREE.PlaneGeometry(2 * HALL.x, 15.2); fg.translate(0, 5.5, HALL.z0 + 0.1);
    const hg2 = stdMat({ color: "#9fb4c4", rough: 0.05, metal: 0.0, transparent: true, opacity: 0.12, key: "hglass" }); hg2.depthWrite = false;
    out.push(mesh(fg, hg2, [false, false]));
    const cg = new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.glassTop - ROOM.sill); cg.translate(0, (ROOM.glassTop + ROOM.sill) / 2, ROOM.z0 + 0.01);
    const cgm = stdMat({ color: "#cfe0ea", rough: 0.03, metal: 0.0, transparent: true, opacity: 0.07, env: 1.5, key: "crGlass" }); cgm.depthWrite = false;
    const crGlass = mesh(cg, cgm, [false, false]);
    crGlass.renderOrder = 3;
    out.push(crGlass);
    return out;
  }, [tex]);

  // ---------------- per-mount live parts (emissive, lights)
  const live = useMemo(() => {
    const tileGeo = new THREE.BoxGeometry(0.02, 0.13, 0.27);
    const tiles = new THREE.InstancedMesh(tileGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), TILES.length);
    TILES.forEach(([z, y], i) => tiles.setMatrixAt(i, new THREE.Matrix4().makeTranslation(ROOM.board + 0.012, y, z)));
    tiles.setColorAt(0, new THREE.Color()); tiles.frustumCulled = false; tiles.layers.set(NOINK);
    const brGeo = new THREE.BoxGeometry(0.02, 0.06, 0.06);
    const breakers = new THREE.InstancedMesh(brGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), BREAKERS);
    BREAKER_UV.forEach(([u, v], i) => breakers.setMatrixAt(i, new THREE.Matrix4().makeTranslation(ROOM.board + 0.012, MIMIC.y0 + v * (MIMIC.y1 - MIMIC.y0), MIMIC.z0 + u * (MIMIC.z1 - MIMIC.z0))));
    breakers.setColorAt(0, new THREE.Color()); breakers.frustumCulled = false; breakers.layers.set(NOINK);
    const panelGeo = new THREE.PlaneGeometry(1.2, 0.6); panelGeo.rotateX(Math.PI / 2);
    const panels = new THREE.InstancedMesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), PANELS.length);
    PANELS.forEach((p, i) => panels.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p[0], ROOM.h - 0.005, p[2])));
    panels.frustumCulled = false; panels.layers.set(NOINK);
    const lampGeo = new THREE.CircleGeometry(0.4, 18); lampGeo.rotateX(Math.PI / 2);
    const hallLamps = [0, 1, 2].map((row) => {
      const m = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 6);
      for (let i = 0; i < 6; i++) m.setMatrixAt(i, new THREE.Matrix4().makeTranslation([-8, 0, 8][row], HALL.roof - 2.61, -9 - i * 6.4));
      m.frustumCulled = false; m.layers.set(NOINK);
      return m;
    });
    const scrGeo = new THREE.PlaneGeometry(0.52, 0.32); scrGeo.rotateX(-0.18);
    const scrGeo2 = new THREE.PlaneGeometry(0.52, 0.32); scrGeo2.rotateY(Math.PI / 2); scrGeo2.rotateZ(0.18);
    const screens2 = [0, 1].map((i) => {
      const m = new THREE.Mesh(scrGeo2, new THREE.MeshBasicMaterial({ map: screenTex(i + 1, false), color: 0xffffff }));
      m.position.set(-2.92 + 0.028, 1.06, [0.6, 1.8][i]); m.layers.set(NOINK);
      return m;
    });
    const screens = [0, 1, 2, 3, 4, 5].map((i) => {
      const m = new THREE.Mesh(scrGeo, new THREE.MeshBasicMaterial({ map: screenTex(i % 3, false), color: 0xffffff }));
      m.position.set(-3.0 + i * 1.2, 1.2, -2.75 - 0.3 + 0.03); m.layers.set(NOINK);
      return m;
    });
    const beaconGeo = new THREE.SphereGeometry(0.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const beacons = [-1.6, 1.6].map((z) => { const m = new THREE.Mesh(beaconGeo, beaconMat); m.position.set(ROOM.board + 0.14, 2.9, z); m.layers.set(NOINK); return m; });
    const bHalo = glowMat("#ff2a1a", 1, haloTex());
    const beaconHalos = [-1.6, 1.6].map((z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), bHalo); m.rotation.y = Math.PI / 2; m.position.set(ROOM.board + 0.2, 2.94, z); m.layers.set(NOINK); m.renderOrder = 5; return m; });
    const lampHalo = glowMat("#ffe9c8", 1, haloTex());
    const hallHalos = [0, 1, 2].map((row) => {
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), lampHalo.clone()); m.position.set([-8, 0, 8][row], HALL.roof - 2.7, -9 - i * 6.4); m.layers.set(NOINK); m.renderOrder = 5; g.add(m); }
      return g;
    });
    // lights: control room (3 ceiling points), alarm red, emergency (2 hall, 1 room), window dusk fill
    const pt = (c: string, d: number) => { const l = new THREE.PointLight(c, 0, d, 2); l.castShadow = false; return l; };
    const roomL = [pt("#f2f5ff", 9), pt("#f2f5ff", 9), pt("#f2f5ff", 9)];
    roomL[0].position.set(-2.4, 2.35, -1.6); roomL[1].position.set(-2.4, 2.35, 1.4); roomL[2].position.set(1.4, 2.35, -0.6);
    const alarmL = pt("#ff2a1a", 6); alarmL.position.set(ROOM.board + 0.5, 2.7, 0);
    const emL = [pt("#ffe2b0", 14), pt("#ffe2b0", 14), pt("#ffe2b0", 7), pt("#ffe2b0", 12), pt("#ffe2b0", 12)];
    emL[3].position.set(-10, HALL.deck + 2.0, HALL.z0 + 1.4); emL[4].position.set(5.5, HALL.deck + 2.0, HALL.z0 + 1.4);
    emL[0].position.set(-HALL.x + 1.4, HALL.deck + 3.4, -13.5); emL[1].position.set(HALL.x - 1.4, HALL.deck + 3.4, -19.5); emL[2].position.set(0.5, 2.6, ROOM.z1 - 0.5);
    const hallL = [pt("#ffe6c4", 30), pt("#ffe6c4", 30), pt("#ffe6c4", 30)];
    hallL[0].position.set(-6, 11, -12); hallL[1].position.set(0, 11, -20); hallL[2].position.set(6, 11, -30);
    screens.push(...screens2);
    return { tiles, breakers, panels, hallLamps, screens, beacons, beaconMat, beaconHalos, bHalo, hallHalos, roomL, alarmL, emL, hallL };
  }, []);

  // ---------------- write the frame's state
  const red = new THREE.Color("#ff1a0a"), amber = new THREE.Color("#ff9a12"), off = new THREE.Color("#4a3a34");
  TILES.forEach((_, i) => { const v = s.tiles[i] ?? 0; live.tiles.setColorAt(i, off.clone().lerp((i % 7 === 3 ? amber : red).clone().multiplyScalar(1.55), v)); });
  live.tiles.instanceColor!.needsUpdate = true;
  const brOn = new THREE.Color("#ff3020").multiplyScalar(4), brOff = new THREE.Color("#2cff6a").multiplyScalar(3.2);
  for (let i = 0; i < BREAKERS; i++) live.breakers.setColorAt(i, brOff.clone().lerp(brOn, s.breakers[i] ?? 1));
  live.breakers.instanceColor!.needsUpdate = true;
  (live.panels.material as THREE.MeshBasicMaterial).color.set("#3a3c3e").lerp(new THREE.Color("#f4f7ff").multiplyScalar(4.2), s.room);
  live.hallLamps.forEach((m, r) => (m.material as THREE.MeshBasicMaterial).color.set("#2a2a2a").lerp(new THREE.Color("#fff0da").multiplyScalar(6), s.hall[r]));
  live.hallHalos.forEach((g, r) => g.children.forEach((c) => { ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * s.hall[r]; c.visible = s.hall[r] > 0.01; }));
  live.screens.forEach((m, i) => { const mm = m.material as THREE.MeshBasicMaterial; mm.map = screenTex(i % 3, s.alarmMode > 0.5); mm.color.setScalar(0.04 + 1.5 * s.screens); });
  live.beaconMat.color.set("#3a1010").lerp(new THREE.Color("#ff2a1a").multiplyScalar(6), s.beacon);
  live.bHalo.opacity = s.beacon; live.beaconHalos.forEach((h) => { h.visible = s.beacon > 0.02; });
  live.roomL.forEach((l) => { l.intensity = 3.2 * s.room; });
  live.alarmL.intensity = 2.2 * s.beacon;
  live.emL[0].intensity = 22 * s.emergency[0]; live.emL[1].intensity = 22 * s.emergency[0]; live.emL[2].intensity = 3.0 * s.emergency[1];
  live.emL[3].intensity = 9 * s.emergency[0]; live.emL[4].intensity = 9 * s.emergency[0];
  live.hallL.forEach((l, i) => { l.intensity = 240 * s.hall[i]; });
  const hallMean = (s.hall[0] + s.hall[1] + s.hall[2]) / 3;

  // steam plumes (sprites) over the two towers, drifting with the wind
  const steam = useMemo(() => {
    const mat = new THREE.SpriteMaterial({ map: puffTex(), color: steamCol, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
    const r = rng(77);
    const sprites = Array.from({ length: 26 }, (_, i) => { const sp = new THREE.Sprite(mat); sp.layers.set(NOINK); sp.userData = { tw: i % 2, ph: r(), sz: 0.7 + r() * 0.6 }; return sp; });
    return { mat, sprites };
  }, []);
  const towers: V3[] = TOWERS_AT;
  steam.sprites.forEach((sp) => {
    const { tw, ph, sz } = sp.userData as { tw: number; ph: number; sz: number };
    const u = (ph + f / 600) % 1, T = towers[tw];
    sp.position.set(T[0] + 18 * u + 6 * Math.sin(ph * 20), T[1] + 112 + 70 * u, T[2] + 10 * Math.sin(ph * 9));
    const k = (34 + 60 * u) * sz; sp.scale.set(k, k, 1);
  });
  steam.mat.opacity = 0.5;

  const em = s.emergency;
  return (
    <>
      <HDRI path={SUNSET_HDRI} background intensity={0.22 + 0.25 * hallMean} rotation={150} />
      <LookRig look="sunset" sunWorld={[0.15, 1, 0.25]} target={target} shadowSize={14} keyI={0.15 + 1.2 * hallMean} keyColor="#ffe9cf" fillI={0.12 + 0.45 * hallMean + 0.25 * s.room}
        sky="#c9b8c0" ground="#6a625c" background={false} envI={0.3} fog={["#b48a8c", 120, 900]} />
      {statics?.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      <primitive object={live.tiles} dispose={null} />
      <primitive object={live.breakers} dispose={null} />
      <primitive object={live.panels} dispose={null} />
      {live.hallLamps.map((m, i) => <primitive key={`hl${i}`} object={m} dispose={null} />)}
      {live.hallHalos.map((m, i) => <primitive key={`hh${i}`} object={m} dispose={null} />)}
      {live.screens.map((m, i) => <primitive key={`sc${i}`} object={m} dispose={null} />)}
      {live.beacons.map((m, i) => <primitive key={`bc${i}`} object={m} dispose={null} />)}
      {live.beaconHalos.map((m, i) => <primitive key={`bh${i}`} object={m} dispose={null} />)}
      {[...live.roomL, live.alarmL, ...live.emL, ...live.hallL].map((l, i) => <primitive key={`l${i}`} object={l} dispose={null} />)}
      {GAUGES.map(([z, y, d, st], i) => <Dial key={`g${i}`} pos={[ROOM.board + 0.02, y, z]} rot={[0, Math.PI / 2, 0]} d={d} v={s.needles[i] ?? 0.5} style={st} red={i === 0} glow={0.05 * s.room} />)}
      <SpinDisc pos={[COUPLING[0], COUPLING[1], COUPLING[2]]} r={COUPLING_R * 0.98} angle={s.angle} omega={s.omega} />
      <EmergencyLamp pos={[-HALL.x + 0.6, HALL.deck + 3.6, -13.5]} rotY={Math.PI / 2} on={em[0]} halo={0.9} />
      <EmergencyLamp pos={[HALL.x - 0.6, HALL.deck + 3.6, -19.5]} rotY={-Math.PI / 2} on={em[0]} halo={0.9} />
      <EmergencyLamp pos={[-HALL.x + 0.6, HALL.deck + 3.6, -31.5]} rotY={Math.PI / 2} on={em[0]} halo={0.9} />
      {/* on the far wall under the windows, either side of the turbine train (seen from the control room) */}
      <EmergencyLamp pos={[-10, HALL.deck + 2.4, HALL.z0 + 0.205]} rotY={0} on={em[0]} halo={1} haloSize={6} />
      <EmergencyLamp pos={[5.5, HALL.deck + 2.4, HALL.z0 + 0.205]} rotY={0} on={em[0]} halo={1} haloSize={6} />
      <EmergencyLamp pos={[0.5, 2.62, ROOM.z1 - 0.01]} rotY={Math.PI} on={em[1]} />
      <EmergencyLamp pos={[ROOM.x1 - 0.01, 2.62, -1.2]} rotY={-Math.PI / 2} on={em[1]} />
      {steam.sprites.map((sp, i) => <primitive key={`st${i}`} object={sp} dispose={null} />)}
    </>
  );
};
void clamp01;
