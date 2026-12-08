// What If 02 "Invisible", segment 4 (Area 51, agent D): the underground sets.
//   <LiftShaft>  a cargo lift going down a concrete shaft: steel deck with hazard-striped rails, a caged lamp, the shaft
//                walls (lamps and painted level bands every 4.5 m, guide rails) slide up past it; at the bottom a
//                white corridor opening rises into view behind the platform. `drop(f)` gives the descent in metres.
//   <LabSet>     (draft 2) the aliens' LAB: blue light from a ceiling ring, the TEST RIG in the middle (a hexagonal
//                pedestal, a glass containment tube with a glowing green crystal specimen floating in it, a probe arm
//                from the ceiling that zaps it through the open top ring, a scanner hoop running up and down the tube),
//                lab counters with sample jars and instruments, a rack of spare blasters, consoles and big wall screens
//                of alien readouts (glyphs, scans, waveforms: no real text); its thick wall with the heavy ROUND DOOR
//                that rolls aside on a floor track, and the long white corridor behind it (ceiling light panels, side
//                doors, pipes, a hazard band at the door, a red alarm beacon). Every material carries this mount's
//                thermal uniform (area51.tsx thermalPatch), so the room can turn into the aliens' heat view in one shot.
// Layout (metres): room x [-4.6, 4.6], z [-4.2, 4.2], 3.0 high; the door wall z [4.2, 4.7] with the round opening
// centred (0, DOOR.cy); the corridor x [-1.5, 1.5], z [4.7, 44], 2.7 high. The test rig stands at TABLE.
import React, { useMemo } from "react";
import * as THREE from "three";
import * as BGU from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import type { RigProps } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { useTex } from "../textures";
import { memo, mesh, rng, noInk } from "../util";
import { ThermalU, newThermal, stdMat, glowMat, panelTex, stripeTex, haloTex, uvScale, addBox, addCyl, mergeParts } from "./area51";

export type V3 = [number, number, number];
export const LAB_HDRI = "inv/area51/hdri/small_empty_room_1_1k.hdr";

export const ROOM = { x: 4.6, z: 4.2, h: 3.0, wall: 0.5 };
export const DOOR = { cy: 1.22, r: 1.22, R: 1.36, th: 0.4, roll: 2.9, z: ROOM.z - 0.22 };   // opening tangent to the floor; the disc rolls in a floor slot
export const CORR = { w: 1.5, h: 2.7, z0: ROOM.z + ROOM.wall, z1: 44 };
/** the test rig's floor centre */
export const TABLE: V3 = [0, 0, -0.55];
/** the test rig: pedestal top, glass tube (radius, bottom, top), specimen centre, probe tip, the floor hazard ring */
export const RIG = { ped: 0.82, r: 0.24, y0: 0.88, y1: 1.5, spec: 1.17, tip: 1.86, ring: [0.8, 0.93] as [number, number] };
/** where the aliens stand round the rig: radius from TABLE */
export const RIG_STAND = 1.22;

/** door roll 0 (closed) .. 1 (open): the disc's centre and spin */
export function doorState(open: number) {
  const d = DOOR.roll * open;
  return { pos: [-d, DOOR.cy, DOOR.z] as V3, spin: d / DOOR.R };
}

// ---------------------------------------------------------------- canvas maps (alien readouts: glyphs, scans, waves)
const cv = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, wrap = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
/** one alien glyph: a few strokes, rings and dots in a cell (not any real script) */
function glyph(g: CanvasRenderingContext2D, x: number, y: number, s: number, r: () => number) {
  g.beginPath();
  const k = Math.floor(r() * 5);
  if (k === 0) { g.arc(x, y, s * 0.35, 0, Math.PI * 2); g.moveTo(x, y - s * 0.5); g.lineTo(x, y + s * 0.5); }
  else if (k === 1) { g.moveTo(x - s * 0.4, y + s * 0.4); g.lineTo(x, y - s * 0.45); g.lineTo(x + s * 0.4, y + s * 0.4); g.moveTo(x - s * 0.2, y + s * 0.05); g.lineTo(x + s * 0.2, y + s * 0.05); }
  else if (k === 2) { g.arc(x, y - s * 0.15, s * 0.22, Math.PI, 0); g.moveTo(x - s * 0.35, y + s * 0.4); g.lineTo(x + s * 0.35, y + s * 0.4); g.moveTo(x, y + s * 0.07); g.lineTo(x, y + s * 0.4); }
  else if (k === 3) { g.moveTo(x - s * 0.4, y - s * 0.4); g.lineTo(x + s * 0.4, y - s * 0.4); g.lineTo(x - s * 0.3, y + s * 0.4); g.moveTo(x + s * 0.23, y + s * 0.2); g.arc(x + s * 0.15, y + s * 0.2, s * 0.08, 0, Math.PI * 2); }
  else { g.moveTo(x - s * 0.35, y); g.lineTo(x + s * 0.35, y); g.moveTo(x - s * 0.2, y - s * 0.35); g.lineTo(x - s * 0.2, y + s * 0.35); g.moveTo(x + s * 0.2, y - s * 0.35); g.lineTo(x + s * 0.2, y + s * 0.35); }
  g.stroke();
}
/** a column of glyph lines (scrolls up through map.offset.y) */
export const glyphTex = (seed: number) => memo(`a51-glyphs:${seed}`, () => cv(256, 512, (g) => {
  g.fillStyle = "#04121a"; g.fillRect(0, 0, 256, 512);
  const r = rng(seed); g.lineWidth = 3; g.lineCap = "round";
  for (let row = 0; row < 24; row++) {
    const n = 2 + Math.floor(r() * 6), y = 12 + row * 21.3;
    g.strokeStyle = r() < 0.15 ? "#ff7ae6" : r() < 0.3 ? "#b8ff6a" : "#62e6ff";
    for (let i = 0; i < n; i++) glyph(g, 18 + i * 26, y, 16, r);
    g.fillStyle = "rgba(98,230,255,0.35)"; g.fillRect(18 + n * 26, y - 2, 20 + r() * 60, 4);
  }
}));
/** the specimen scan: rings, the crystal outline, cross hairs, side meters */
export const scanTex = () => memo("a51-scan", () => cv(512, 320, (g) => {
  g.fillStyle = "#04121a"; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "rgba(98,230,255,0.5)"; g.lineWidth = 2;
  for (const rr of [40, 80, 120]) { g.beginPath(); g.arc(256, 160, rr, 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.moveTo(256, 20); g.lineTo(256, 300); g.moveTo(116, 160); g.lineTo(396, 160); g.stroke();
  g.strokeStyle = "#b8ff6a"; g.lineWidth = 4; g.beginPath();
  for (const [x, y] of [[256, 70], [300, 150], [272, 250], [232, 250], [212, 150], [256, 70]]) g.lineTo(x, y);
  g.stroke(); g.beginPath(); g.moveTo(256, 70); g.lineTo(256, 250); g.moveTo(212, 150); g.lineTo(300, 150); g.stroke();
  const r = rng(5);
  for (let i = 0; i < 10; i++) { const h = 20 + r() * 110; g.fillStyle = i % 3 ? "#62e6ff" : "#ff7ae6"; g.fillRect(24 + (i % 5) * 16, 290 - h, 11, h); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(184,255,106,0.8)"; g.fillRect(420 + (i % 3) * 26, 40 + Math.floor(i / 3) * 140, 18, 18 + r() * 90); }
}, false));
/** waveforms on a grid (scroll sideways through map.offset.x) */
export const waveTex = (seed: number) => memo(`a51-wave:${seed}`, () => cv(512, 256, (g) => {
  g.fillStyle = "#04121a"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "rgba(98,230,255,0.25)"; g.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  const r = rng(seed);
  for (let k = 0; k < 3; k++) {
    g.strokeStyle = ["#62e6ff", "#b8ff6a", "#ff7ae6"][k]; g.lineWidth = 3; g.beginPath();
    const ph = r() * 6, a = 14 + r() * 26, fr = (2 * Math.PI * (2 + Math.floor(r() * 4))) / 512, y0 = 50 + k * 75;
    for (let x = 0; x <= 512; x += 4) { const y = y0 + a * Math.sin(x * fr + ph) + 8 * Math.sin(x * fr * 5 + ph * 2); if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
}));
/** a counter screen: a small glyph block and a radar plot */
export const smallTex = (seed: number) => memo(`a51-small:${seed}`, () => cv(256, 160, (g) => {
  g.fillStyle = "#04121a"; g.fillRect(0, 0, 256, 160);
  const r = rng(seed); g.lineWidth = 2.5; g.lineCap = "round";
  for (let row = 0; row < 6; row++) { g.strokeStyle = row % 3 ? "#62e6ff" : "#b8ff6a"; for (let i = 0; i < 4; i++) glyph(g, 16 + i * 20, 18 + row * 24, 13, r); }
  g.strokeStyle = "rgba(98,230,255,0.6)"; g.beginPath(); g.arc(190, 80, 52, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(190, 80, 26, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#ff7ae6"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(160 + r() * 60, 50 + r() * 60, 4, 0, Math.PI * 2); g.fill(); }
}, false));

// ---------------------------------------------------------------- geometry
/** the round door: a thick steel disc (axis z), a raised rim, 12 locking bolts, a hub with a three-spoke wheel */
const doorGeo = () => memo("a51-door", () => {
  const P: Record<string, THREE.BufferGeometry[]> = {};
  const disc = new THREE.CylinderGeometry(DOOR.R, DOOR.R, DOOR.th, 72, 1); disc.rotateX(Math.PI / 2);
  (P.steel ??= []).push(disc);
  const rim = new THREE.TorusGeometry(DOOR.R - 0.09, 0.07, 10, 72); rim.translate(0, 0, -DOOR.th / 2 - 0.01);
  (P.steel2 ??= []).push(rim);
  for (const rr of [0.62, 0.95]) { const g = new THREE.TorusGeometry(rr, 0.025, 8, 64); g.translate(0, 0, -DOOR.th / 2); (P.dark ??= []).push(g); }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    addCyl(P, "bolt", [c * (DOOR.R - 0.05), s * (DOOR.R - 0.05), -0.08], [c * (DOOR.R + 0.07), s * (DOOR.R + 0.07), -0.08], 0.055, 12);
    addBox(P, "steel2", [c * 1.12, s * 1.12, -DOOR.th / 2 - 0.03], [0.16, 0.1, 0.06], [0, 0, a]);
  }
  addCyl(P, "steel2", [0, 0, -DOOR.th / 2], [0, 0, -DOOR.th / 2 - 0.16], 0.26, 32);
  const wheel = new THREE.TorusGeometry(0.46, 0.035, 10, 48); wheel.translate(0, 0, -DOOR.th / 2 - 0.24); (P.dark ??= []).push(wheel);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; addCyl(P, "dark", [0, 0, -DOOR.th / 2 - 0.2], [Math.cos(a) * 0.46, Math.sin(a) * 0.46, -DOOR.th / 2 - 0.24], 0.025, 8); }
  addCyl(P, "dark", [0, 0, -DOOR.th / 2 - 0.15], [0, 0, -DOOR.th / 2 - 0.27], 0.09, 16);
  // the corridor face: a rim, two grooves and the bolt heads (so the shut door reads from the corridor)
  const rim2 = new THREE.TorusGeometry(DOOR.R - 0.09, 0.06, 10, 72); rim2.translate(0, 0, DOOR.th / 2 + 0.01); (P.steel2 ??= []).push(rim2);
  for (const rr of [0.55, 0.9]) { const g = new THREE.TorusGeometry(rr, 0.022, 8, 64); g.translate(0, 0, DOOR.th / 2); (P.dark ??= []).push(g); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; addCyl(P, "bolt", [Math.cos(a) * 1.1, Math.sin(a) * 1.1, DOOR.th / 2], [Math.cos(a) * 1.1, Math.sin(a) * 1.1, DOOR.th / 2 + 0.04], 0.045, 10); }
  return mergeParts(P);
});
/** the room shell: floor, ceiling, walls (the door wall with its round tunnel), baseboard, light coves */
const roomGeo = () => memo("a51-room", () => {
  const { x: X, z: Z, h: H, wall: T } = ROOM;
  const floor = new THREE.PlaneGeometry(2 * X, 2 * Z); floor.rotateX(-Math.PI / 2); uvScale(floor, (2 * X) / 2.4, (2 * Z) / 2.4);
  const ceil = new THREE.PlaneGeometry(2 * X, 2 * Z); ceil.rotateX(Math.PI / 2); ceil.translate(0, H, 0);
  const walls: THREE.BufferGeometry[] = [];
  const back = new THREE.PlaneGeometry(2 * X, H); back.translate(0, H / 2, -Z); walls.push(uvScale(back, (2 * X) / 1.25, H / 1.5));
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(2 * Z, H); g.rotateY(-s * Math.PI / 2); g.translate(s * X, H / 2, 0); walls.push(uvScale(g, (2 * Z) / 1.25, H / 1.5)); }
  // the door wall: a rectangle with a round hole, extruded through the wall thickness
  const sh = new THREE.Shape(); sh.moveTo(-X, 0); sh.lineTo(X, 0); sh.lineTo(X, H); sh.lineTo(-X, H); sh.lineTo(-X, 0);
  const hole = new THREE.Path(); hole.absarc(0, DOOR.cy, DOOR.r, 0, Math.PI * 2, true); sh.holes.push(hole);
  const dw = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 64 });
  dw.translate(0, 0, Z);
  const duv = dw.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < duv.count; i++) duv.setXY(i, duv.getX(i) / 1.25, duv.getY(i) / 1.5);
  const P: Record<string, THREE.BufferGeometry[]> = {};
  // baseboard + ceiling cove (glowing strip just below the ceiling on all walls)
  addBox(P, "base", [0, 0.06, -Z + 0.02], [2 * X, 0.12, 0.04]);
  for (const s of [-1, 1]) addBox(P, "base", [s * (X - 0.02), 0.06, 0], [0.04, 0.12, 2 * Z]);
  for (const s of [-1, 1]) addBox(P, "base", [s * (X / 2 + 0.7), 0.06, Z - 0.02], [X - 1.4, 0.12, 0.04]);
  addBox(P, "cove", [0, H - 0.12, -Z + 0.05], [2 * X - 0.2, 0.05, 0.06]);
  for (const s of [-1, 1]) addBox(P, "cove", [s * (X - 0.05), H - 0.12, 0], [0.06, 0.05, 2 * Z - 0.2]);
  // door frame: a heavy steel ring around the opening (room side) and the floor track to the right (-x)
  const ring = new THREE.TorusGeometry(DOOR.r + 0.1, 0.12, 12, 72); ring.translate(0, DOOR.cy, Z - 0.02);
  (P.frame ??= []).push(ring);
  addBox(P, "slot", [-DOOR.roll / 2 - 0.3, 0.003, DOOR.z], [DOOR.roll + 3.0, 0.006, DOOR.th + 0.06]);     // the floor slot the disc rolls in
  for (const s of [-1, 1]) addBox(P, "frame", [-DOOR.roll / 2 - 0.3, 0.008, DOOR.z + s * (DOOR.th / 2 + 0.07)], [DOOR.roll + 3.0, 0.016, 0.08]);
  addBox(P, "frame", [-DOOR.roll / 2 - 0.3, 2.9, Z - 0.1], [DOOR.roll + 2.0, 0.12, 0.2]);           // top guide rail
  // ceiling: the big light ring over the room (round the probe arm)
  const lr = new THREE.TorusGeometry(2.3, 0.07, 8, 96); lr.rotateX(Math.PI / 2); lr.translate(TABLE[0], H - 0.06, TABLE[2]); (P.ringLight ??= []).push(lr);
  return Object.assign(mergeParts(P), { floor, ceil, walls: mergeGeo(walls), doorWall: dw });
});
const mergeGeo = (gs: THREE.BufferGeometry[]) => BGU.mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;

/** the lab furniture: the test rig (pedestal, tube base, open top ring and rods, the probe arm from the ceiling),
 *  counters along the side walls with instruments, the blaster rack board, the consoles and screen frames on the
 *  back wall */
const labGeo = () => memo("a51-labfurn", () => {
  const P: Record<string, THREE.BufferGeometry[]> = {};
  const [tx, , tz] = TABLE;
  // the pedestal: a hexagonal steel column on a plinth, with a lip and dark side panels
  addCyl(P, "metal", [tx, 0, tz], [tx, 0.12, tz], 0.62, 6);
  addCyl(P, "steel", [tx, 0.12, tz], [tx, RIG.ped - 0.06, tz], 0.46, 6, 0.42);
  addCyl(P, "metal", [tx, RIG.ped - 0.06, tz], [tx, RIG.ped, tz], 0.5, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; addBox(P, "dark", [tx + Math.sin(a) * 0.405, 0.45, tz + Math.cos(a) * 0.405], [0.2, 0.46, 0.02], [0, a, 0]); }
  // tube base and the open top ring (a thick washer: the probe zaps down through it), three rods between them
  addCyl(P, "steel", [tx, RIG.ped, tz], [tx, RIG.y0, tz], 0.31, 32);
  const washer = new THREE.LatheGeometry([[0.11, 0], [0.31, 0], [0.31, 0.07], [0.11, 0.07], [0.11, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  washer.translate(tx, RIG.y1, tz); (P.steel ??= []).push(washer);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.3; addCyl(P, "metal", [tx + Math.sin(a) * 0.285, RIG.y0, tz + Math.cos(a) * 0.285], [tx + Math.sin(a) * 0.285, RIG.y1, tz + Math.cos(a) * 0.285], 0.02, 8); }
  // the probe arm from the ceiling: a column, a knuckle, a cone emitter pointing down at the tube, three fins
  addCyl(P, "metal", [tx, ROOM.h, tz], [tx, 2.28, tz], 0.07, 16);
  addCyl(P, "dark", [tx, 2.32, tz], [tx, 2.12, tz], 0.14, 16);
  addCyl(P, "steel", [tx, 2.12, tz], [tx, RIG.tip + 0.01, tz], 0.12, 20, 0.03);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; addCyl(P, "dark", [tx + Math.sin(a) * 0.1, 2.16, tz + Math.cos(a) * 0.1], [tx + Math.sin(a) * 0.19, 1.98, tz + Math.cos(a) * 0.19], 0.012, 6); }
  // counters along the side walls with instrument bodies on top
  for (const s of [-1, 1]) {
    const x = s * (ROOM.x - 0.38);
    addBox(P, "console", [x, 0.46, -1.0], [0.72, 0.92, 3.0]);
    addBox(P, "dark", [x, 0.935, -1.0], [0.74, 0.03, 3.02]);
    addBox(P, "metal", [x - s * 0.05, 1.12, -2.05], [0.4, 0.34, 0.5]);                       // an analyser box
    addCyl(P, "metal", [x + s * 0.05, 0.95, -0.2], [x + s * 0.05, 1.32, -0.2], 0.04, 10);   // a scope arm
    addBox(P, "dark", [x - s * 0.04, 1.33, -0.2], [0.2, 0.1, 0.12]);
    addBox(P, "metal", [x + s * 0.06, 1.4, -1.0], [0.08, 0.92, 0.08]);                       // the counter screen's post
  }
  // the blaster rack by the door (+x wall): a board with pegs
  addBox(P, "dark", [ROOM.x - 0.04, 1.25, 2.6], [0.05, 1.0, 1.5]);
  for (let i = 0; i < 4; i++) addBox(P, "metal", [ROOM.x - 0.1, 1.42 - (i % 2) * 0.45, 2.15 + Math.floor(i / 2) * 0.9], [0.08, 0.035, 0.035]);
  // consoles along the back wall: desk bodies with tilted screen panels; big screen frames above them
  for (const cx of [-2.6, 0, 2.6]) {
    addBox(P, "console", [cx, 0.45, -ROOM.z + 0.45], [2.0, 0.9, 0.8]);
    addBox(P, "console", [cx, 1.25, -ROOM.z + 0.18], [2.0, 0.8, 0.28], [-0.25, 0, 0]);
    addBox(P, "dark", [cx, 0.92, -ROOM.z + 0.55], [1.9, 0.04, 0.55]);
    addBox(P, "dark", [cx, 2.22, -ROOM.z + 0.03], [1.9, 0.9, 0.05]);
  }
  return mergeParts(P);
});
/** the screens: [x, y, z, rotY, rotX, w, h, kind:seed] */
const SCREENS: [number, number, number, number, number, number, number, string][] = [
  [-2.6, 1.27, -ROOM.z + 0.335, 0, -0.25, 1.6, 0.6, "wave:1"], [0, 1.27, -ROOM.z + 0.335, 0, -0.25, 1.6, 0.6, "glyph:2"], [2.6, 1.27, -ROOM.z + 0.335, 0, -0.25, 1.6, 0.6, "wave:3"],
  [-2.6, 2.22, -ROOM.z + 0.06, 0, 0, 1.76, 0.78, "glyph:4"], [0, 2.22, -ROOM.z + 0.06, 0, 0, 1.76, 0.78, "scan"], [2.6, 2.22, -ROOM.z + 0.06, 0, 0, 1.76, 0.78, "wave:5"],
  [-(ROOM.x - 0.4), 1.72, -1.0, Math.PI / 2, 0, 1.1, 0.58, "small:6"], [ROOM.x - 0.4, 1.72, -1.0, -Math.PI / 2, 0, 1.1, 0.58, "small:7"],
];
/** sample jars on the counters: [side, z, liquid colour] */
const JARS: [number, number, string][] = [[-1, -1.6, "#7dff8a"], [-1, -1.35, "#62e6ff"], [-1, -0.75, "#ff7ae6"], [1, -1.62, "#62e6ff"], [1, -0.62, "#b8ff6a"], [1, -0.4, "#7dff8a"]];

/** the specimen: a cluster of long green crystals (one geometry, centred on the cluster) */
const crystalGeo = () => memo("a51-crystal", () => {
  const gs: THREE.BufferGeometry[] = [], r = rng(17);
  const spikes: [number, number, number, number][] = [[0, 0, 0.2, 1], [0.6, 0.5, 0.14, 0.72], [-0.7, 0.4, 0.13, 0.66], [0.3, -0.7, 0.12, 0.6], [-0.4, -0.6, 0.11, 0.56], [1.6, 0.9, 0.09, 0.5]];
  for (const [ax, az, w, L] of spikes) {
    const g = new THREE.OctahedronGeometry(1, 0); g.scale(w * 0.42, L * 0.18, w * 0.42);
    g.rotateY(r() * 3); g.rotateX(ax * 0.5); g.rotateZ(az * 0.5); g.translate(ax * 0.03, -0.02 + L * 0.02, az * 0.03);
    const h = g.toNonIndexed(); h.deleteAttribute("uv"); h.computeVertexNormals(); gs.push(h);
  }
  return BGU.mergeGeometries(gs, false)!;
});
/** the probe's zap: four jagged arc variants (thin cylinder segments), local: from the tip (0,0,0) down to y = -len */
const arcGeos = () => memo("a51-arcs", () => [0, 1, 2, 3].map((seed) => {
  const r = rng(91 + seed), len = RIG.tip - (RIG.spec + 0.17), n = 7, gs: THREE.BufferGeometry[] = [];
  const pts = Array.from({ length: n + 1 }, (_, i) => { const e = i === 0 || i === n ? 0 : 0.045; return new THREE.Vector3((r() - 0.5) * 2 * e, -(i / n) * len, (r() - 0.5) * 2 * e); });
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), L = d.length();
    const g = new THREE.CylinderGeometry(0.007, 0.007, L, 5, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
    gs.push(g.toNonIndexed());
  }
  return BGU.mergeGeometries(gs, false)!;
}));

/** the corridor: floor, walls, ceiling, light panels, side doors, pipes, the hazard band at the door */
const corrGeo = () => memo("a51-corr", () => {
  const { w: W, h: H, z0, z1 } = CORR, L = z1 - z0, zc = (z0 + z1) / 2;
  const floor = new THREE.PlaneGeometry(2 * W, L); floor.rotateX(-Math.PI / 2); floor.translate(0, 0.002, zc); uvScale(floor, (2 * W) / 2.4, L / 2.4);
  const ceil = new THREE.PlaneGeometry(2 * W, L); ceil.rotateX(Math.PI / 2); ceil.translate(0, H, zc);
  const ws: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(L, H); g.rotateY(-s * Math.PI / 2); g.translate(s * W, H / 2, zc); ws.push(uvScale(g, L / 1.2, H / 2.7)); }
  const end = new THREE.PlaneGeometry(2 * W, H); end.rotateY(Math.PI); end.translate(0, H / 2, z1); ws.push(uvScale(end, 2.5, 1));
  const P: Record<string, THREE.BufferGeometry[]> = {};
  for (let z = z0 + 2.2; z < z1 - 1; z += 3.2) addBox(P, "panel", [0, H - 0.01, z], [0.9, 0.02, 1.5]);
  for (const s of [-1, 1]) {
    addBox(P, "base", [s * (W - 0.02), 0.06, zc], [0.04, 0.12, L]);
    addCyl(P, "pipe", [s * (W - 0.12), H - 0.22, z0 + 0.4], [s * (W - 0.12), H - 0.22, z1], 0.05, 10);
    addCyl(P, "pipe2", [s * (W - 0.12), H - 0.36, z0 + 0.4], [s * (W - 0.12), H - 0.36, z1], 0.03, 8);
    for (const z of [12.5, 23, 34]) { addBox(P, "sdoor", [s * (W - 0.03), 1.05, z + (s > 0 ? 1.6 : 0)], [0.06, 2.1, 1.0]); addBox(P, "frame", [s * (W - 0.04), 1.08, z + (s > 0 ? 1.6 : 0)], [0.05, 2.2, 1.12]); }
  }
  addBox(P, "ext", [W - 0.1, 0.45, 9.0], [0.14, 0.5, 0.14]);
  addBox(P, "hazard", [0, 0.004, z0 + 0.35], [2 * W, 0.004, 0.5]);
  // the corridor face of the door wall around the opening (a flat collar, the beacon above it)
  addBox(P, "frame", [0, DOOR.cy + DOOR.r + 0.25, z0 + 0.02], [1.2, 0.12, 0.06]);
  return Object.assign(mergeParts(P), { floor, ceil, walls: BGU.mergeGeometries(ws.map((g) => (g.index ? g.toNonIndexed() : g)), false)! });
});

// ---------------------------------------------------------------- materials of one mount
function labMats(u: ThermalU, tex: Record<string, THREE.Texture>) {
  const panel = panelTex();
  return {
    floor: stdMat({ map: tex["concrete.diff"], color: "#8e98a2", rough: 0.42, env: 0.8, key: "lfloor" }, u),
    wall: stdMat({ map: panel, color: "#d2dbe4", rough: 0.6, key: "lwall" }, u),
    ceil: stdMat({ color: "#3a4048", rough: 0.85, key: "lceil" }, u),
    base: stdMat({ color: "#59626c", rough: 0.6, key: "lbase" }, u),
    cove: stdMat({ color: "#1b2a3a", emissive: "#7fc4ff", emissiveI: 3.4, key: "lcove", heat: 0.05 }, u),
    ringLight: stdMat({ color: "#1b2a3a", emissive: "#a8d8ff", emissiveI: 5.0, key: "lring", heat: 0.08 }, u),
    frame: stdMat({ color: "#7e858c", rough: 0.35, metal: 0.85, env: 1.2, key: "lframe" }, u),
    dark: stdMat({ color: "#24272b", rough: 0.6, metal: 0.3, key: "ldark" }, u),
    slot: stdMat({ color: "#08090a", rough: 0.9, key: "lslot" }, u),
    steel: stdMat({ color: "#a3aab0", rough: 0.32, metal: 0.9, env: 1.3, key: "lsteel" }, u),
    steel2: stdMat({ color: "#868e95", rough: 0.4, metal: 0.85, env: 1.2, key: "lsteel2" }, u),
    bolt: stdMat({ color: "#c2c7cb", rough: 0.25, metal: 0.95, env: 1.4, key: "lbolt" }, u),
    metal: stdMat({ color: "#7c848b", rough: 0.35, metal: 0.8, key: "lmetal" }, u),
    console: stdMat({ color: "#b4bcc4", rough: 0.5, key: "lconsole" }, u),
    panel: stdMat({ color: "#e8f2ff", emissive: "#eef6ff", emissiveI: 4.2, key: "lpanel", heat: 0.02 }, u),
    pipe: stdMat({ color: "#b9c0c6", rough: 0.35, metal: 0.7, key: "lpipe" }, u),
    pipe2: stdMat({ color: "#4f7fa6", rough: 0.4, metal: 0.5, key: "lpipe2" }, u),
    sdoor: stdMat({ color: "#aab3bb", rough: 0.45, metal: 0.4, key: "lsdoor" }, u),
    ext: stdMat({ color: "#c4261d", rough: 0.4, key: "lext" }, u),
    hazard: stdMat({ map: stripeTex("#e8b92a", "#1d1d1d", 8), rough: 0.6, key: "lhaz" }, u),
    cwall: stdMat({ map: panel, color: "#f2f5f7", rough: 0.55, key: "lcwall" }, u),
    cfloor: stdMat({ map: tex["concrete.diff"], color: "#d4d8dc", rough: 0.32, env: 0.9, key: "lcfloor" }, u),
    glass: stdMat({ color: "#bfe8ff", rough: 0.04, metal: 0.1, env: 1.6, transparent: true, opacity: 0.2, side: THREE.DoubleSide, key: "lglass" }, u),
    crystal: stdMat({ color: "#2a6a2e", emissive: "#8dff6a", emissiveI: 1.6, rough: 0.2, metal: 0.1, key: "lcrystal", heat: 0.35 }, u),
    gun: stdMat({ color: "#3d5a60", rough: 0.5, metal: 0.4, key: "lgun" }, u),
  };
}

export type LabSetProps = {
  f: number;
  door: number;               // 0 closed .. 1 open
  thermal?: number;           // 0..1 heat view of the room
  beacon?: number;            // 0..1 the red alarm beacon over the door (corridor side)
  zap?: number;               // 0..1 the probe's test zap into the specimen (an arc and a flare)
  rig?: Partial<RigProps>;    // key light / fill overrides for the shot
  corridor?: boolean;         // draw the corridor (default true)
  room?: boolean;             // draw the room (default true)
};
/** the lab + door + corridor in one mount, with its own thermal uniform */
export const LabSet: React.FC<LabSetProps> = ({ f, door, thermal = 0, beacon = 0, zap = 0, rig, corridor = true, room = true }) => {
  const tex = useTex(["concrete.diff"]);
  const u = useMemo(newThermal, []);
  u.uThermal.value = thermal; u.uThermalCold.value = 0.3;
  const M = useMemo(() => { if (!tex) return null; const m = labMats(u, tex); m.glass.depthWrite = false; return m; }, [tex, u]);
  const objs = useMemo(() => {
    if (!M) return null;
    const out: THREE.Object3D[] = [];
    const R = roomGeo(), F = labGeo(), C = corrGeo();
    if (room) {
      out.push(mesh(R.floor, M.floor, [false, true]), mesh(R.ceil, M.ceil, [false, false]), mesh(R.walls, M.wall, [false, true]), mesh(R.doorWall, M.wall, [true, true]));
      out.push(mesh(R.base, M.base), mesh(R.cove, M.cove, [false, false]), mesh(R.frame, M.frame), mesh(R.slot, M.slot, [false, true]), mesh(R.ringLight, M.ringLight, [false, false]));
      for (const k of ["metal", "steel", "dark", "console"] as const) out.push(mesh(F[k], M[k]));
      // the floor hazard ring round the rig
      const hz = new THREE.RingGeometry(RIG.ring[0], RIG.ring[1], 48, 1); hz.rotateX(-Math.PI / 2); hz.translate(TABLE[0], 0.004, TABLE[2]);
      out.push(mesh(hz, M.hazard, [false, true]));
      // the glass tube (drawn after the crystal)
      const tube = new THREE.CylinderGeometry(RIG.r, RIG.r, RIG.y1 - RIG.y0, 40, 1, true); tube.translate(TABLE[0], (RIG.y0 + RIG.y1) / 2, TABLE[2]);
      const tm = mesh(tube, M.glass, [false, false]); tm.renderOrder = 3; out.push(tm);
      // readout screens (emissive maps; glyph and wave maps scroll in render)
      SCREENS.forEach(([x, y, z, ry, rx, w, h, kind]) => {
        const [k, sd] = kind.split(":"), seed = Number(sd ?? 0);
        const map = k === "glyph" ? glyphTex(seed).clone() : k === "wave" ? waveTex(seed).clone() : k === "small" ? smallTex(seed) : scanTex();
        map.needsUpdate = true;
        if (k === "glyph") map.repeat.set(1, 0.42);
        if (k === "wave") map.repeat.set(0.6, 1);
        const sm = mesh(new THREE.PlaneGeometry(w, h), stdMat({ map, emissiveMap: map, emissive: "#ffffff", emissiveI: 2.0, color: "#111111", key: "lscreen", heat: 0.12 }, u), [false, false]);
        sm.position.set(x, y, z); sm.rotation.set(rx, ry, 0, "YXZ"); sm.userData.kind = k; out.push(sm);
      });
      // jars of glowing liquid on the counters
      JARS.forEach(([s, z, c]) => {
        const x = s * (ROOM.x - 0.38) - s * 0.2;
        const jar = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 16), stdMat({ color: "#112233", emissive: c, emissiveI: 1.4, rough: 0.2, key: "ljar", heat: 0.1 }, u)); jar.position.set(x, 1.05, z); out.push(jar);
        const cap = mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16), M.metal); cap.position.set(x, 1.165, z); out.push(cap);
      });
      // the rack's spare blasters (their cells glow)
      for (let i = 0; i < 4; i++) {
        const g = new THREE.Group(), y = 1.42 - (i % 2) * 0.45 + 0.075, z = 2.15 + Math.floor(i / 2) * 0.9;
        g.add(mesh(new THREE.BoxGeometry(0.08, 0.11, 0.4), M.gun));
        const nose = mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.16, 10).rotateX(Math.PI / 2), M.metal); nose.position.set(0, 0.01, -0.27); g.add(nose);
        const cell = mesh(new THREE.SphereGeometry(0.028, 10, 8), glowMat("#ff4fd8", 2.2), [false, false]); cell.position.set(-0.045, 0.02, 0.05); g.add(cell);
        g.position.set(ROOM.x - 0.12, y, z); out.push(noInk(g));
      }
    }
    if (corridor) {
      out.push(mesh(C.floor, M.cfloor, [false, true]), mesh(C.ceil, M.ceil, [false, false]), mesh(C.walls, M.cwall, [false, true]));
      out.push(mesh(C.panel, M.panel, [false, false]), mesh(C.base, M.base), mesh(C.pipe, M.pipe), mesh(C.pipe2, M.pipe2), mesh(C.sdoor, M.sdoor), mesh(C.frame, M.frame), mesh(C.ext, M.ext), mesh(C.hazard, M.hazard, [false, true]));
      if (!room) out.push(mesh(roomGeo().doorWall, M.wall, [true, true]), mesh(roomGeo().frame, M.frame));
    }
    return out;
  }, [M, room, corridor, u]);

  // ---------------- the round door, the specimen, the probe zap, the scanner hoop, the beacon, the blinkers
  const live = useMemo(() => {
    if (!M || !objs) return null;
    const dg = doorGeo(), g = new THREE.Group();
    g.add(mesh(dg.steel, M.steel), mesh(dg.steel2, M.steel2), mesh(dg.dark, M.dark), mesh(dg.bolt, M.bolt));
    const crystal = mesh(crystalGeo(), M.crystal, [false, false]);
    const coreM = new THREE.SpriteMaterial({ map: haloTex(), color: "#b8ff8a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
    const core = noInk(new THREE.Sprite(coreM)); core.scale.set(0.5, 0.5, 1); core.renderOrder = 5;
    const tipM = glowMat("#d8ffe0", 1), tip = noInk(mesh(new THREE.SphereGeometry(0.03, 12, 8), tipM, [false, false])); tip.position.set(TABLE[0], RIG.tip, TABLE[2]);
    const arcM = glowMat("#d8ffc8", 1), arcs = arcGeos().map((ag) => { const a = noInk(mesh(ag, arcM, [false, false])); a.position.set(TABLE[0], RIG.tip, TABLE[2]); a.renderOrder = 6; return a; });
    const hoopM = stdMat({ color: "#2b3036", rough: 0.4, metal: 0.7, key: "lhoop" }, u), hoop = mesh(new THREE.TorusGeometry(RIG.r + 0.06, 0.02, 8, 48).rotateX(Math.PI / 2), hoopM, [false, false]);
    const laserM = glowMat("#ff3a5a", 1, null, THREE.DoubleSide), laser = noInk(mesh(new THREE.RingGeometry(0.02, RIG.r + 0.045, 40).rotateX(-Math.PI / 2), laserM, [false, false])); laser.renderOrder = 4;
    const beaconHead = noInk(mesh(new THREE.SphereGeometry(0.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glowMat("#ff3a1a", 6), [false, false]));
    beaconHead.position.set(0, DOOR.cy + DOOR.r + 0.33, CORR.z0 + 0.06);
    const beaconHaloM = glowMat("#ff3a1a", 1, haloTex()), beaconHalo = noInk(mesh(new THREE.PlaneGeometry(1.4, 1.4), beaconHaloM, [false, false]));
    beaconHalo.position.set(0, DOOR.cy + DOOR.r + 0.36, CORR.z0 + 0.12); beaconHalo.renderOrder = 5;
    const blinks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), glowMat("#ffffff", 5), 18); blinks.frustumCulled = false; blinks.layers.set(NOINK);
    // the blue room light spilling out through the open round door onto the corridor floor (a soft pool) and a faint
    // haze in the opening (both additive; their source is the room's blue light)
    const poolM = glowMat("#6fa8ff", 1, haloTex()), pool = noInk(mesh(new THREE.PlaneGeometry(2.6, 6.5).rotateX(-Math.PI / 2), poolM, [false, false]));
    pool.position.set(0, 0.012, ROOM.z + ROOM.wall + 2.2); pool.renderOrder = 4;
    const hazeM = glowMat("#7fb6ff", 1, haloTex(), THREE.DoubleSide), haze = noInk(mesh(new THREE.PlaneGeometry(2.8, 2.8), hazeM, [false, false]));
    haze.position.set(0, DOOR.cy, ROOM.z + 0.05); haze.renderOrder = 4;
    const screens = objs.filter((o) => o.userData.kind === "glyph" || o.userData.kind === "wave") as THREE.Mesh[];
    return { door: noInk(g), crystal, core, coreM, tip, tipM, arcs, arcM, hoop, laser, laserM, beaconHead, beaconHalo, beaconHaloM, blinks, pool, poolM, haze, hazeM, screens };
  }, [M, objs, u]);
  if (!M || !objs || !live) return <LabLights rig={rig} f={f} thermal={thermal} beacon={beacon} zap={zap} />;
  const ds = doorState(door);
  live.door.position.set(...ds.pos); live.door.rotation.set(0, 0, ds.spin);
  const t = f / 30, [tx, , tz] = TABLE;
  // the specimen floats and turns slowly; it pulses and flares with each zap
  const sy = RIG.spec + 0.02 * Math.sin(t * 1.7);
  live.crystal.position.set(tx, sy, tz); live.crystal.rotation.set(0.08 * Math.sin(t * 0.9), t * 0.5, 0.06 * Math.cos(t * 0.7));
  live.core.position.set(tx, sy, tz);
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
  live.coreM.color.set("#b8ff8a").multiplyScalar((0.22 + 0.1 * pulse + 1.2 * zap) * (1 - 0.7 * thermal));
  (M.crystal as THREE.MeshStandardMaterial).emissiveIntensity = 1.3 + 0.5 * pulse + 3 * zap;
  live.tipM.color.set("#d8ffe0").multiplyScalar(1.5 + 7 * zap);
  const ai = Math.floor(f / 2) % 4;
  live.arcs.forEach((a, i) => { a.visible = zap > 0.05 && i === ai; });
  live.arcM.color.set("#d8ffc8").multiplyScalar(4 * zap);
  // the scanner hoop runs up and down the tube with its red laser sheet
  const hy = RIG.y0 + 0.06 + (RIG.y1 - RIG.y0 - 0.12) * (0.5 + 0.5 * Math.sin(t * 1.3));
  live.hoop.position.set(tx, hy, tz); live.laser.position.set(tx, hy, tz);
  live.laserM.color.set("#ff3a5a").multiplyScalar(0.55 * (1 - thermal));
  // readouts scroll
  for (const s of live.screens) { const m = (s.material as THREE.MeshStandardMaterial).map!; if (s.userData.kind === "glyph") m.offset.set(0, -t * 0.08); else m.offset.set(t * 0.12, 0); }
  // console blinkers
  const m4 = new THREE.Matrix4();
  let b = 0;
  for (const cx of [-2.6, 0, 2.6]) for (let j = 0; j < 6; j++) {
    const on = ((Math.floor(f / (6 + j * 3)) + j + cx) % 3) > 0.5 ? 1 : 0.0001;
    m4.compose(new THREE.Vector3(cx - 0.8 + j * 0.3, 0.955, -ROOM.z + 0.75), new THREE.Quaternion(), new THREE.Vector3(on, on, on));
    live.blinks.setMatrixAt(b++, m4);
  }
  live.blinks.instanceMatrix.needsUpdate = true;
  // the alarm beacon: a rotating red lamp (head always there; it lights with `beacon`)
  const bk = beacon * (0.5 + 0.5 * Math.sin(f * 0.6));
  (live.beaconHead.material as THREE.MeshBasicMaterial).color.set("#ff3a1a").multiplyScalar(0.6 + 6 * beacon);
  live.beaconHaloM.color.set("#ff3a1a").multiplyScalar(0.9 * bk); live.beaconHalo.visible = bk > 0.01;
  const spill = Math.min(1, door * 1.4) * (1 - thermal);
  live.poolM.color.set("#6fa8ff").multiplyScalar(0.55 * spill); live.hazeM.color.set("#7fb6ff").multiplyScalar(0.16 * spill);
  live.pool.visible = live.haze.visible = spill > 0.01;
  return (
    <>
      <LabLights rig={rig} f={f} thermal={thermal} beacon={beacon} zap={zap} />
      {objs.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      {room || corridor ? <primitive object={live.door} dispose={null} /> : null}
      {room ? <>
        <primitive object={live.crystal} dispose={null} /><primitive object={live.core} dispose={null} /><primitive object={live.tip} dispose={null} />
        {live.arcs.map((a, i) => <primitive key={`arc${i}`} object={a} dispose={null} />)}
        <primitive object={live.hoop} dispose={null} /><primitive object={live.laser} dispose={null} /><primitive object={live.blinks} dispose={null} />
      </> : null}
      {corridor ? <><primitive object={live.beaconHead} dispose={null} /><primitive object={live.beaconHalo} dispose={null} /></> : null}
      {corridor ? <primitive object={live.pool} dispose={null} /> : null}
      {corridor && room ? <primitive object={live.haze} dispose={null} /> : null}
    </>
  );
};

/** the lab lights: toon key (directional, from the room's light ring), hemisphere fill, the env HDRI, the specimen's
 *  green glow (a point light at the crystal that flares with the zaps), blue fill in the room, a blue spill out through
 *  the door, the corridor ceiling lamps and the red alarm beacon */
const LabLights: React.FC<{ rig?: Partial<RigProps>; f: number; thermal: number; beacon: number; zap: number }> = ({ rig, f, thermal, beacon, zap }) => {
  const L = useMemo(() => {
    const spec = new THREE.PointLight("#8dff6a", 6, 6, 1.4); spec.position.set(TABLE[0], RIG.spec, TABLE[2]);
    const blueA = new THREE.PointLight("#7fb2ff", 7, 9, 1.5); blueA.position.set(-2.4, 2.5, -1.5);
    const blueB = new THREE.PointLight("#7fb2ff", 7, 9, 1.5); blueB.position.set(2.4, 2.5, -1.2);
    const blueC = new THREE.PointLight("#8fc0ff", 6, 9, 1.5); blueC.position.set(0, 2.3, 2.6);
    const spill = new THREE.SpotLight("#86b6ff", 26, 16, 0.5, 0.7, 1.4); spill.position.set(0, 2.2, 1.0); spill.target.position.set(0, 0.6, 9);
    const corr = [7.5, 13.9, 20.3, 26.7].map((z) => { const p = new THREE.PointLight("#eef4ff", 4.5, 7, 1.6); p.position.set(0, 2.45, z); return p; });
    const beaconL = new THREE.PointLight("#ff3a1a", 0, 8, 1.4); beaconL.position.set(0, DOOR.cy + DOOR.r + 0.2, CORR.z0 + 0.35);
    return { spec, blueA, blueB, blueC, spill, corr, beaconL };
  }, []);
  const k = 1 - 0.85 * thermal;                     // the heat view does not need the real lights (the palette takes over)
  const t = f / 30;
  L.spec.intensity = (4 + 1.5 * Math.sin(t * 4.2) + 22 * zap) * k;
  L.blueA.intensity = 7 * k; L.blueB.intensity = 7 * k; L.blueC.intensity = 6 * k; L.spill.intensity = 26 * k;
  L.beaconL.intensity = 9 * beacon * (0.5 + 0.5 * Math.sin(f * 0.6));
  L.beaconL.position.x = 0.25 * Math.sin(f * 0.6);
  return (
    <>
      <HDRI path={LAB_HDRI} intensity={0.35} rotation={30} />
      <LookRig look="night" keyColor="#cfe0ff" keyI={2.2} az={150} el={42} sky="#7f9ccc" ground="#20252e" fillI={0.55} bg="#0b0f16" fog={["#101622", 30, 90]} envI={0.35} shadowSize={8} {...rig} />
      <primitive object={L.spec} dispose={null} />
      <primitive object={L.blueA} dispose={null} /><primitive object={L.blueB} dispose={null} /><primitive object={L.blueC} dispose={null} />
      <primitive object={L.spill} dispose={null} /><primitive object={L.spill.target} dispose={null} />
      {L.corr.map((p, i) => <primitive key={i} object={p} dispose={null} />)}
      <primitive object={L.beaconL} dispose={null} />
    </>
  );
};

// ---------------------------------------------------------------- the lift shaft
export const SHAFT = { half: 2.3, total: 30, levels: 3.0 };
/** descent (m) at frame f of the lift shot: accelerates, cruises, eases to a stop at `stop` */
export function lift(f: number, f0: number, stop: number) {
  const T = stop - f0, a = Math.min(1, Math.max(0, (f - f0) / T));
  // smooth start + smooth stop over the whole span (smootherstep) -> SHAFT.total metres
  const s = a * a * a * (a * (6 * a - 15) + 10);
  return s * SHAFT.total;
}
const shaftGeo = () => memo("a51-shaft", () => {
  const { half: Hf, total: Tot, levels: Lv } = SHAFT, top = 8, bot = -Tot - 6, Hh = top - bot;
  const ws: THREE.BufferGeometry[] = [];
  // back wall (z = -Hf) with the corridor opening at the bottom (x [-1.5, 1.5], y [-Tot, -Tot + 2.7])
  const sh = new THREE.Shape(); sh.moveTo(-Hf, bot); sh.lineTo(Hf, bot); sh.lineTo(Hf, top); sh.lineTo(-Hf, top); sh.lineTo(-Hf, bot);
  const hole = new THREE.Path(); hole.moveTo(-1.5, -Tot); hole.lineTo(-1.5, -Tot + 2.7); hole.lineTo(1.5, -Tot + 2.7); hole.lineTo(1.5, -Tot); hole.lineTo(-1.5, -Tot); sh.holes.push(hole);
  const back = new THREE.ShapeGeometry(sh, 4); back.translate(0, 0, -Hf);
  const bu = back.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < bu.count; i++) bu.setXY(i, bu.getX(i) / 3, bu.getY(i) / 3);
  ws.push(back);
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(2 * Hf, Hh); g.rotateY(-s * Math.PI / 2); g.translate(s * Hf, (top + bot) / 2, 0); ws.push(uvScale(g, (2 * Hf) / 3, Hh / 3)); }
  const P: Record<string, THREE.BufferGeometry[]> = {};
  for (let y = 0; y > -Tot - 1; y -= Lv) {
    addBox(P, "band", [0, y + 0.25, -Hf + 0.01], [2 * Hf, 0.18, 0.02]);
    for (const s of [-1, 1]) addBox(P, "band", [s * (Hf - 0.01), y + 0.25, 0], [0.02, 0.18, 2 * Hf]);
    for (const x of [-1.3, 1.3]) addBox(P, "cage", [x, y + 2.3, -Hf + 0.1], [0.24, 0.3, 0.2]);
  }
  for (const x of [-Hf + 0.12, Hf - 0.12]) addBox(P, "rail", [x, (top + bot) / 2, -Hf + 0.12], [0.12, Hh, 0.12]);
  for (const x of [-0.25, 0.25]) addCyl(P, "cable", [x, top, -Hf + 0.5], [x, bot, -Hf + 0.5], 0.018, 6);
  // the corridor stub behind the opening at the bottom (white, lit)
  const C: Record<string, THREE.BufferGeometry[]> = {};
  addBox(C, "cfloor", [0, -Tot - 0.05, -Hf - 7], [3, 0.1, 14]);
  for (const s of [-1, 1]) addBox(C, "cwall", [s * 1.55, -Tot + 1.35, -Hf - 7], [0.1, 2.7, 14]);
  addBox(C, "ceil", [0, -Tot + 2.75, -Hf - 7], [3.2, 0.1, 14]);
  for (let z = -Hf - 1.5; z > -Hf - 14; z -= 3.2) addBox(C, "panel", [0, -Tot + 2.69, z], [0.9, 0.02, 1.5]);
  addBox(C, "dark", [0, -Tot + 1.3, -Hf - 13.9], [3, 2.6, 0.1]);
  return Object.assign(mergeParts(P), { walls: BGU.mergeGeometries(ws.map((g) => (g.index ? g.toNonIndexed() : g)), false)!, corr: mergeParts(C) });
});
/** the caged pendant bulb on the lift deck (deck space) */
const LAMP: V3 = [-0.55, 2.48, -1.72];
const deckGeo = () => memo("a51-deck", () => {
  const P: Record<string, THREE.BufferGeometry[]> = {}, h = 1.85;
  addBox(P, "deck", [0, -0.06, 0], [2 * h, 0.12, 2 * h]);
  for (const s of [-1, 1]) {
    addBox(P, "railY", [s * h, 1.05, 0], [0.06, 0.08, 2 * h]);
    addBox(P, "railY", [s * h, 0.55, 0], [0.04, 0.05, 2 * h]);
    for (const z of [-h, -h / 2, 0, h / 2, h]) addBox(P, "post", [s * h, 0.53, z], [0.06, 1.06, 0.06]);
  }
  addBox(P, "railY", [0, 1.05, -h], [2 * h, 0.08, 0.06]);
  addBox(P, "railY", [0, 0.55, -h], [2 * h, 0.05, 0.04]);
  for (const s of [-1, 1]) addBox(P, "post", [s * h, 1.6, -h], [0.1, 3.2, 0.1]);
  addBox(P, "post", [0, 3.2, -h], [2 * h, 0.14, 0.14]);
  // the cabin lamps: a front gantry with a strip lamp under its beam (lights him from the front) and a caged pendant
  // bulb hanging from the back beam (in shot, beside his head)
  for (const s of [-1, 1]) addBox(P, "post", [s * h, 1.6, h], [0.1, 3.2, 0.1]);
  addBox(P, "post", [0, 3.2, h], [2 * h, 0.14, 0.14]);
  addBox(P, "dark", [0, 3.1, h], [2.6, 0.07, 0.16]);
  addCyl(P, "cable", [LAMP[0], 3.13, LAMP[2]], [LAMP[0], LAMP[1] + 0.16, LAMP[2]], 0.008, 6);
  addCyl(P, "dark", [LAMP[0], LAMP[1] + 0.16, LAMP[2]], [LAMP[0], LAMP[1] + 0.07, LAMP[2]], 0.03, 16, 0.11);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = LAMP[0] + Math.cos(a) * 0.085, z = LAMP[2] + Math.sin(a) * 0.085; addCyl(P, "cable", [x, LAMP[1] + 0.08, z], [x, LAMP[1] - 0.1, z], 0.006, 4); }
  const cageRing = new THREE.TorusGeometry(0.085, 0.007, 4, 18); cageRing.rotateX(Math.PI / 2); cageRing.translate(LAMP[0], LAMP[1] - 0.1, LAMP[2]); (P.cable ??= []).push(cageRing);
  addBox(P, "crate", [1.1, 0.35, -1.1], [0.9, 0.7, 0.8], [0, 0.2, 0]);
  addBox(P, "crate", [1.25, 0.95, -1.15], [0.6, 0.5, 0.55], [0, -0.15, 0]);
  return mergeParts(P);
});
/** the lift going down: the deck stays at y = 0 (the camera rides with it), the shaft moves up by `drop` */
export const LiftShaft: React.FC<{ f: number; drop: number; rig?: Partial<RigProps> }> = ({ f, drop, rig }) => {
  const tex = useTex(["concrete.diff", "concrete.nor", "granular.diff"]);
  const M = useMemo(() => {
    if (!tex) return null;
    return {
      wall: stdMat({ map: tex["concrete.diff"], normalMap: tex["concrete.nor"], color: "#b6ad9f", rough: 0.9, key: "swall" }),
      band: stdMat({ map: stripeTex("#e8b92a", "#1d1d1d", 10), rough: 0.6, key: "sband" }),
      cage: stdMat({ color: "#2a2826", emissive: "#ffb066", emissiveI: 3.2, key: "scage" }),
      rail: stdMat({ color: "#5a5f63", rough: 0.4, metal: 0.8, key: "srail" }),
      cable: stdMat({ color: "#222222", rough: 0.5, metal: 0.6, key: "scable" }),
      deck: stdMat({ color: "#6d7276", rough: 0.55, metal: 0.7, map: tex["granular.diff"], key: "sdeck" }),
      railY: stdMat({ map: stripeTex("#e8b92a", "#1d1d1d", 6), rough: 0.5, key: "srailY" }),
      post: stdMat({ color: "#d9a92a", rough: 0.5, metal: 0.2, key: "spost" }),
      crate: stdMat({ color: "#7a6a4a", rough: 0.85, key: "scrate" }),
      cfloor: stdMat({ color: "#d8dde1", rough: 0.35, key: "scfloor" }),
      cwall: stdMat({ map: panelTex(), color: "#f2f5f7", rough: 0.55, key: "scwall" }),
      ceil: stdMat({ color: "#3a4048", rough: 0.85, key: "sceil" }),
      panel: stdMat({ color: "#e8f2ff", emissive: "#eef6ff", emissiveI: 4.2, key: "spanel" }),
      dark: stdMat({ color: "#2a2e33", rough: 0.6, key: "sdark" }),
    };
  }, [tex]);
  const objs = useMemo(() => {
    if (!M) return null;
    const S = shaftGeo(), D = deckGeo(), g = new THREE.Group();
    g.add(mesh(S.walls, M.wall, [false, true]), mesh(S.band, M.band, [false, true]), mesh(S.cage, M.cage, [false, false]), mesh(S.rail, M.rail), mesh(S.cable, M.cable, [false, false]));
    for (const [k, geo] of Object.entries(S.corr)) g.add(mesh(geo, (M as Record<string, THREE.Material>)[k], [false, true]));
    const deck = new THREE.Group();
    for (const [k, geo] of Object.entries(D)) deck.add(mesh(geo, (M as Record<string, THREE.Material>)[k]));
    const bulb = mesh(new THREE.SphereGeometry(0.05, 14, 10), glowMat("#ffd9a0", 9), [false, false]); bulb.position.set(LAMP[0], LAMP[1], LAMP[2]); deck.add(bulb);
    const strip = mesh(new THREE.BoxGeometry(2.4, 0.03, 0.08), glowMat("#fff1d6", 5), [false, false]); strip.position.set(0, 3.06, 1.85); deck.add(strip);
    return { shaft: noInk(g), deck: noInk(deck) };
  }, [M]);
  // lamps on the shaft walls: a few point lights that ride with the shaft (only the ones near the deck)
  const lamps = useMemo(() => [0, 1, 2, 3].map(() => new THREE.PointLight("#ffb066", 0, 6, 1.6)), []);
  const deckLamp = useMemo(() => { const l = new THREE.PointLight("#ffd49a", 12, 8, 1.3); l.position.set(LAMP[0], LAMP[1] - 0.05, LAMP[2] + 0.1); return l; }, []);
  const stripLamp = useMemo(() => { const l = new THREE.PointLight("#fff1d6", 11, 9, 1.3); l.position.set(0, 2.9, 1.7); return l; }, []);
  const corrGlow = useMemo(() => { const l = new THREE.PointLight("#e6f0ff", 0, 12, 1.4); return l; }, []);
  const levels = SHAFT.levels;
  const nearest = Math.floor((-drop) / levels) * levels;      // shaft-space level y just below the deck... (y <= -drop)
  lamps.forEach((l, i) => {
    const ly = nearest + (i - 1) * levels + 2.3;              // shaft-space lamp height
    const wy = ly + drop;                                      // world height after the shaft moved up
    l.position.set(i % 2 ? 1.3 : -1.3, wy, -SHAFT.half + 0.35);
    l.intensity = 11 * Math.max(0, 1 - Math.abs(wy - 1.5) / 6);
  });
  const corrY = -SHAFT.total + drop;                           // corridor floor in world space
  corrGlow.position.set(0, corrY + 2.2, -SHAFT.half - 2.5);
  corrGlow.intensity = 9 * Math.max(0, Math.min(1, 1 - (corrY + 0.5) / 6));
  if (objs) objs.shaft.position.set(0, drop, 0);
  const sway = Math.sin(f * 0.21) * 0.004;
  if (objs) objs.deck.rotation.set(sway * 0.3, 0, sway);
  return (
    <>
      <LookRig look="night" keyColor="#ffe0b4" keyI={2.5} az={155} el={48} sky="#8c7c6a" ground="#2a2520" fillI={0.95} bg="#0d0c0b" fog={["#15120f", 12, 40]} envI={0.5} shadowSize={5} {...rig} />
      {objs ? <primitive object={objs.shaft} dispose={null} /> : null}
      {objs ? <primitive object={objs.deck} dispose={null} /> : null}
      {lamps.map((l, i) => <primitive key={i} object={l} dispose={null} />)}
      <primitive object={deckLamp} dispose={null} />
      <primitive object={stripLamp} dispose={null} />
      <primitive object={corrGlow} dispose={null} />
    </>
  );
};
