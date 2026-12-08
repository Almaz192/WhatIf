// What If 03 "Last Human" (agent C): the ROOFTOP CELL SITE of shot 3b at noon. A gravel roof with a concrete parapet, a
// stair housing and an air-con unit; a square lattice mast (9 m) on a steel frame with a triangular head frame carrying
// three sectors of two panel antennas + their radio units, a microwave dish and a lightning rod; a cable tray down into
// the outdoor battery cabinet: its door hangs open on the right, inside are three shelves of black batteries (red / black
// terminals, links), a dark rectifier shelf (no mains: its LEDs are off) and the battery monitor with ONE status LED
// (green -> blinks -> amber -> off) and a 4-step charge bar. Far city blocks all round, a few birds, the blue noon sky.
// Real metres; NOINK. Layout: roof y = 0, mast foot at TOWER.mast, cabinet foot at TOWER.cab (door on its +z face).
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { useTex } from "../textures";
import { Parts, V3, D2R, addBox, addCyl, mergeParts, stdMat, glowMat, haloTex, uvScale, cvTex, cableGeo, mesh, mat4, rng, memo, grimeTex, clamp01, worldUV } from "./plantKit";

/** blue noon sky with clouds (Poly Haven, CC0, copied from Generations) */
export const NOON_HDRI = "last/hdri/evening_road_01_puresky_1k.hdr";
export const TOWER = {
  mast: [-0.2, 0, -1.6] as V3,     // lattice mast foot (centre)
  mastH: 9.2,
  cab: [1.25, 0, 0.45] as V3,      // battery cabinet foot (centre); door on the +z face, hinge on its +x edge
  cabW: 0.8, cabH: 1.62, cabD: 0.7, plinth: 0.2,
  /** the battery monitor status LED (world), for cameras / focus */
  led: [0, 0, 0] as V3,
  sunWorld: [0.35, 1, 0.55] as V3, // noon: high sun, a little from the camera side
};
const CAB = TOWER.cab;
// LED position: on the monitor faceplate, upper left of the open cabinet (filled in below once the layout is known)
const MON_Y = TOWER.plinth + 1.17, MON_Z = TOWER.cabD / 2 - 0.05;
TOWER.led = [CAB[0] - 0.24, MON_Y + 0.02, CAB[2] + MON_Z + 0.012];

// ---------------------------------------------------------------- textures
/** city facade: a tileable bay of 4 storeys x 3 windows (wall + framed glass + sills), 1 repeat = 9 m x 12 m */
const facadeTex = (wall: string, glass: string, seed: number) => cvTex(`facade:${wall}:${glass}:${seed}`, 256, 340, (g) => {
  g.fillStyle = wall; g.fillRect(0, 0, 256, 340);
  const r = rng(seed);
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.04})`; g.fillRect(r() * 256, r() * 340, 2 + r() * 30, 1 + r() * 6); }
  for (let fl = 0; fl < 4; fl++) for (let k = 0; k < 3; k++) {
    const x = 18 + k * 82, y = 18 + fl * 85, w = 56, h = 52;
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x - 3, y - 3, w + 6, h + 9);
    const gr = g.createLinearGradient(x, y, x + w, y + h);
    const lit = 0.75 + r() * 0.35;
    gr.addColorStop(0, glass); gr.addColorStop(1, `rgba(20,30,40,${lit.toFixed(2)})`);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x, y, w, 3);
    g.fillStyle = "rgba(220,220,210,0.9)"; g.fillRect(x + w / 2 - 1.5, y, 3, h);
    g.fillStyle = "rgba(235,230,220,0.85)"; g.fillRect(x - 4, y + h + 2, w + 8, 5);
    if (r() < 0.3) { g.fillStyle = `rgba(${200 + r() * 40},${190 + r() * 30},${170},0.8)`; g.fillRect(x + 3, y + 3, w / 2 - 6, h - 6); }  // a curtain
  }
}, { wrap: true });
/** the battery front label strip: no text, just a white band with two printed bars and a polarity mark */
const battTex = () => cvTex("batt-front", 128, 160, (g) => {
  g.fillStyle = "#26282b"; g.fillRect(0, 0, 128, 160);
  g.fillStyle = "#33363a"; g.fillRect(0, 0, 128, 26);
  g.fillStyle = "#d9d6cc"; g.fillRect(10, 64, 108, 30);
  g.fillStyle = "#26282b"; g.fillRect(18, 72, 60, 5); g.fillRect(18, 82, 40, 5);
  g.fillStyle = "#c22a22"; g.fillRect(92, 70, 18, 18);
  g.fillStyle = "#3a3d41"; for (let i = 0; i < 6; i++) g.fillRect(14 + i * 18, 118, 10, 30);
}, { mip: true });
/** rectifier module front: grey with vent slots (dark: no mains) */
const rectTex = () => cvTex("rect-front", 128, 256, (g) => {
  g.fillStyle = "#b9bcbc"; g.fillRect(0, 0, 128, 256);
  g.fillStyle = "#3b3e40"; for (let i = 0; i < 14; i++) g.fillRect(18, 20 + i * 11, 92, 5);
  g.fillStyle = "#555a5c"; g.fillRect(20, 196, 14, 14); g.fillRect(44, 196, 14, 14);   // two unlit LEDs
  g.fillStyle = "#8d9192"; g.fillRect(30, 226, 68, 16);                               // handle
}, { mip: true });

// ---------------------------------------------------------------- geometry
const mastGeo = () => memo("tower-mast", () => {
  const P: Parts = {}, H = TOWER.mastH, b0 = 0.62, b1 = 0.34;
  const half = (y: number) => b0 + (b1 - b0) * (y / H);
  const C: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of C) addCyl(P, "steel", [sx * b0, 0, sz * b0], [sx * b1, H, sz * b1], 0.042, 8);
  for (let y = 0; y < H - 0.01; y += 1.15) {
    const y1 = Math.min(H, y + 1.15), h0 = half(y), h1 = half(y1);
    for (let i = 0; i < 4; i++) {
      const [ax, az] = C[i], [bx, bz] = C[(i + 1) % 4];
      addCyl(P, "steel", [ax * h1, y1, az * h1], [bx * h1, y1, bz * h1], 0.022, 6);
      addCyl(P, "steel", [ax * h0, y, az * h0], [bx * h1, y1, bz * h1], 0.016, 5);
      addCyl(P, "steel", [bx * h0, y, bz * h0], [ax * h1, y1, az * h1], 0.016, 5);
    }
  }
  // base frame (two H beams on concrete blocks)
  for (const s of [-1, 1]) { addBox(P, "beam", [0, 0.2, s * 0.62], [2.4, 0.2, 0.16]); addBox(P, "beam", [s * 0.62, 0.36, 0], [0.16, 0.12, 2.0]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(P, "block", [sx * 1.0, 0.05, sz * 0.62], [0.42, 0.1, 0.42]);
  // cable ladder up the +x face
  for (const s of [-1, 1]) addCyl(P, "steel", [b0 + 0.06, 0.4, s * 0.12], [b1 + 0.06, H - 0.6, s * 0.12], 0.012, 5);
  for (let y = 0.5; y < H - 0.6; y += 0.4) { const h = half(y) + 0.06; addCyl(P, "steel", [h, y, -0.12], [h, y, 0.12], 0.008, 4); }
  for (let k = 0; k < 4; k++) addCyl(P, "cable", [b0 + 0.08, 0.45, -0.07 + k * 0.045], [b1 + 0.08, H - 0.7, -0.07 + k * 0.045], 0.014, 6);
  // head frame: a triangle of pipes around the top, three mast pipes (one per sector)
  const Ht = H - 0.9, R = 1.45;
  const tri: V3[] = [0, 1, 2].map((i) => { const a = (90 + i * 120) * D2R; return [Math.cos(a) * R, Ht, Math.sin(a) * R]; });
  for (let i = 0; i < 3; i++) {
    const a = tri[i], b = tri[(i + 1) % 3];
    addCyl(P, "galv", a, b, 0.045, 8);
    addCyl(P, "galv", [a[0], a[1] + 1.0, a[2]], [b[0], b[1] + 1.0, b[2]], 0.035, 8);
    addCyl(P, "galv", [a[0] * 0.25, Ht, a[2] * 0.25], a, 0.035, 6);
    addCyl(P, "galv", [a[0], Ht - 0.4, a[2]], [a[0], Ht + 1.5, a[2]], 0.045, 8);
  }
  addCyl(P, "galv", [0, H, 0], [0, H + 1.6, 0], 0.012, 5);       // lightning rod
  addCyl(P, "galv", [0, H - 0.02, 0], [0, H + 0.04, 0], 0.09, 8);
  return mergeParts(P);
});
/** sectors: panel antennas (white radomes) + radio units, at the mid-point of each head-frame side, facing out */
const antennaGeo = () => memo("tower-ant", () => {
  const P: Parts = {}, H = TOWER.mastH, Ht = H - 0.9, R = 1.45;
  for (let i = 0; i < 3; i++) {
    const a0 = (90 + i * 120) * D2R, a1 = (90 + (i + 1) * 120) * D2R;
    const mx = (Math.cos(a0) + Math.cos(a1)) * R / 2, mz = (Math.sin(a0) + Math.sin(a1)) * R / 2;
    const out = Math.atan2(mx, mz);                       // yaw facing away from the mast
    for (const s of [-1, 1]) {
      const tx = mx + Math.cos(out) * s * 0.32, tz = mz - Math.sin(out) * s * 0.32;
      const ox = Math.sin(out) * 0.14, oz = Math.cos(out) * 0.14;
      addBox(P, "radome", [tx + ox, Ht + 0.55, tz + oz], [0.3, 1.45, 0.11], [0.06, out, 0]);
      addBox(P, "cap", [tx + ox, Ht + 1.29, tz + oz], [0.31, 0.04, 0.12], [0.06, out, 0]);
      addBox(P, "cap", [tx + ox, Ht - 0.19, tz + oz], [0.31, 0.04, 0.12], [0.06, out, 0]);
      for (const y of [Ht + 0.05, Ht + 1.05]) addBox(P, "galv", [tx + ox * 0.4, y, tz + oz * 0.4], [0.06, 0.05, 0.18], [0, out, 0]);
      // radio unit behind
      addBox(P, "rru", [tx - ox * 0.6, Ht + 0.35, tz - oz * 0.6], [0.3, 0.42, 0.13], [0, out, 0]);
      for (let k = 0; k < 6; k++) addBox(P, "rru", [tx - ox * 0.6 - Math.sin(out) * 0.075, Ht + 0.18 + k * 0.065, tz - oz * 0.6 - Math.cos(out) * 0.075], [0.28, 0.012, 0.03], [0, out, 0]);
      addCyl(P, "cable", [tx - ox * 0.6, Ht + 0.12, tz - oz * 0.6], [tx * 0.3, Ht - 0.3, tz * 0.3], 0.012, 5);
    }
  }
  // microwave dish on the mast (+x +z quarter)
  const d = 0.45, yy = 6.2;
  addCyl(P, "galv", [0.45, yy, 0.45], [0.85, yy, 0.85], 0.03, 6);
  addCyl(P, "radome", [0.85, yy, 0.85], [1.03, yy, 1.03], 0.36, 24, 0.33);
  addCyl(P, "cap", [1.03, yy, 1.03], [1.05, yy, 1.05], 0.37, 24);
  void d;
  return mergeParts(P);
});
/** the roof: parapet, coping, stair housing, air-con unit with fan grilles, a vent pipe, the cable tray to the mast */
const roofGeo = () => memo("tower-roof", () => {
  const P: Parts = {};
  const X0 = -7.5, X1 = 7.5, Z0 = -7, Z1 = 10, h = 1.0, t = 0.25;
  addBox(P, "parapet", [(X0 + X1) / 2, h / 2, Z0], [X1 - X0, h, t]);
  addBox(P, "parapet", [X0, h / 2, (Z0 + Z1) / 2], [t, h, Z1 - Z0]);
  addBox(P, "parapet", [X1, h / 2, (Z0 + Z1) / 2], [t, h, Z1 - Z0]);
  addBox(P, "coping", [(X0 + X1) / 2, h + 0.03, Z0], [X1 - X0 + 0.1, 0.06, t + 0.1]);
  addBox(P, "coping", [X0, h + 0.03, (Z0 + Z1) / 2], [t + 0.1, 0.06, Z1 - Z0]);
  addBox(P, "coping", [X1, h + 0.03, (Z0 + Z1) / 2], [t + 0.1, 0.06, Z1 - Z0]);
  // stair housing with a steel door
  addBox(P, "render", [-4.6, 1.5, -4.4], [3.0, 3.0, 3.2]);
  addBox(P, "coping", [-4.6, 3.05, -4.4], [3.2, 0.1, 3.4]);
  addBox(P, "door", [-3.09, 1.05, -4.0], [0.04, 2.1, 0.95]);
  // air-con unit
  addBox(P, "hvac", [4.6, 0.6, -3.6], [2.0, 1.1, 1.1]);
  addBox(P, "beam", [4.6, 0.03, -3.6], [2.2, 0.06, 1.2]);
  addCyl(P, "dark", [4.1, 1.15, -3.6], [4.1, 1.18, -3.6], 0.36, 24);
  addCyl(P, "dark", [5.1, 1.15, -3.6], [5.1, 1.18, -3.6], 0.36, 24);
  // vent pipes
  addCyl(P, "galv", [-2.8, 0, 2.6], [-2.8, 0.9, 2.6], 0.08, 12);
  addCyl(P, "galv", [-2.8, 0.9, 2.6], [-2.8, 1.02, 2.6], 0.12, 12);
  // cable tray from the cabinet to the mast (on little stands)
  const a: V3 = [CAB[0] - 0.1, 0.42, CAB[2] - 0.38], b: V3 = [TOWER.mast[0] + 0.75, 0.42, TOWER.mast[2] + 0.1];
  addBox(P, "galv", [(a[0] + b[0]) / 2, 0.42, (a[2] + b[2]) / 2], [Math.hypot(b[0] - a[0], b[2] - a[2]), 0.02, 0.22], [0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0]);
  for (const u of [0.15, 0.5, 0.85]) { const x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u; addCyl(P, "galv", [x, 0, z], [x, 0.41, z], 0.02, 6); }
  for (let k = 0; k < 4; k++) addCyl(P, "cable", [a[0], 0.45, a[2] - 0.07 + k * 0.045], [b[0], 0.45, b[2] - 0.07 + k * 0.045], 0.014, 6);
  return mergeParts(P);
});
/** the cabinet in its local space (origin = foot centre, door face at +z); door built separately */
const cabinetGeo = () => memo("tower-cab", () => {
  const P: Parts = {}, W = TOWER.cabW, H = TOWER.cabH, D = TOWER.cabD, y0 = TOWER.plinth, t = 0.03;
  addBox(P, "plinth", [0, y0 / 2, 0], [W + 0.06, y0, D + 0.06]);
  addBox(P, "shell", [0, y0 + H / 2, -D / 2 + t / 2], [W, H, t]);
  for (const s of [-1, 1]) addBox(P, "shell", [s * (W / 2 - t / 2), y0 + H / 2, 0], [t, H, D]);
  addBox(P, "shell", [0, y0 + t / 2, 0], [W, t, D]);
  addBox(P, "shell", [0, y0 + H - t / 2, 0], [W, t, D]);
  addBox(P, "shell", [0, y0 + H + 0.03, 0.02], [W + 0.08, 0.05, D + 0.1]);      // rain cap
  // inside: dark liner, battery shelves, rectifier shelf, the monitor faceplate, cable ducts
  addBox(P, "liner", [0, y0 + H / 2, -D / 2 + t + 0.005], [W - 2 * t, H - 2 * t, 0.01]);
  for (const s of [-1, 1]) addBox(P, "liner", [s * (W / 2 - t - 0.005), y0 + H / 2, 0], [0.01, H - 2 * t, D - 2 * t]);
  addBox(P, "liner", [0, y0 + H - t - 0.005, 0], [W - 2 * t, 0.01, D - 2 * t]);
  const shelfY = [y0 + 0.06, y0 + 0.37, y0 + 0.68];
  for (const y of shelfY) addBox(P, "rail", [0, y, 0.0], [W - 2 * t, 0.02, D - 0.1]);
  addBox(P, "rail", [0, y0 + 1.03, 0.0], [W - 2 * t, 0.02, D - 0.1]);
  for (const s of [-1, 1]) addBox(P, "rail", [s * (W / 2 - t - 0.02), y0 + H / 2, D / 2 - 0.08], [0.03, H - 0.1, 0.03]);   // 19" posts
  addBox(P, "duct", [-W / 2 + t + 0.03, y0 + H / 2, -D / 2 + 0.08], [0.05, H - 0.1, 0.08]);
  // monitor faceplate (black) and the rectifier shelf frame
  addBox(P, "face", [0, MON_Y, MON_Z - 0.02], [W - 2 * t - 0.06, 0.12, 0.04]);
  addBox(P, "rail", [0, y0 + 1.27, 0], [W - 2 * t, 0.02, D - 0.1]);
  // batteries: 3 shelves x 4 blocks, front terminals + links
  for (let si = 0; si < 3; si++) {
    const y = shelfY[si] + 0.01;
    for (let k = 0; k < 4; k++) {
      const x = -0.255 + k * 0.17, zf = 0.245;
      addBox(P, "batt", [x, y + 0.12, zf - 0.18], [0.158, 0.24, 0.36]);
      addBox(P, "lid", [x, y + 0.25, zf - 0.18], [0.162, 0.02, 0.364]);
      addCyl(P, "termR", [x + 0.045, y + 0.215, zf], [x + 0.045, y + 0.215, zf + 0.02], 0.011, 8);
      addCyl(P, "termB", [x - 0.045, y + 0.215, zf], [x - 0.045, y + 0.215, zf + 0.02], 0.011, 8);
      if (k < 3) addCyl(P, k % 2 ? "linkB" : "linkR", [x + 0.045, y + 0.215, zf + 0.022], [x + 0.17 - 0.045, y + 0.215, zf + 0.022], 0.006, 6);
    }
    // string cable up the side
    addCyl(P, "linkR", [0.255 + 0.045, shelfY[si] + 0.235, 0.27], [0.33, shelfY[si] + 0.33, 0.24], 0.008, 6);
  }
  // rectifier modules (4) on the top shelf
  for (let k = 0; k < 4; k++) addBox(P, "rect", [-0.24 + k * 0.16, y0 + 1.42, 0.0], [0.145, 0.27, D - 0.16]);
  // the cables from the top down to the tray
  for (let k = 0; k < 3; k++) addCyl(P, "cable", [-0.2 + k * 0.08, y0 + H + 0.02, -0.2], [-0.2 + k * 0.08, 0.45, -D / 2 - 0.06], 0.014, 6);
  return mergeParts(P);
});
const doorGeo = () => memo("tower-door", () => {
  const P: Parts = {}, W = TOWER.cabW, H = TOWER.cabH;
  // door in hinge space: hinge line at x = 0, the leaf extends to -x, outer face +z
  addBox(P, "shell", [-W / 2, H / 2, 0.015], [W - 0.01, H - 0.02, 0.03]);
  addBox(P, "gasket", [-W / 2, H / 2, -0.004], [W - 0.06, H - 0.06, 0.008]);
  addBox(P, "liner", [-W / 2, H / 2, -0.009], [W - 0.12, H - 0.12, 0.004]);
  addBox(P, "pocket", [-W / 2, H * 0.62, -0.02], [0.32, 0.4, 0.02]);
  addBox(P, "dark", [-W + 0.07, H * 0.55, 0.05], [0.03, 0.16, 0.04]);   // handle (outside)
  for (const y of [0.25, H - 0.25]) addCyl(P, "dark", [0, y - 0.06, 0.02], [0, y + 0.06, 0.02], 0.014, 8);
  return mergeParts(P);
});
/** far city blocks around the roof (merged boxes, facade uv scaled per block); 3 facade palettes */
const cityGeo = () => memo("tower-city", () => {
  const P: Parts = {}, r = rng(19);
  const blocks: { k: string; c: V3; s: V3 }[] = [];
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, d = 26 + r() * 150;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 10;
    if (Math.abs(x) < 16 && z > -16 && z < 22) continue;
    const w = 12 + r() * 22, dd = 12 + r() * 18, top = -14 + r() * r() * 70 + (d > 100 ? 15 : 0);
    const h = top + 25;
    blocks.push({ k: `f${i % 3}`, c: [x, top - h / 2, z], s: [w, h, dd] });
  }
  for (const b of blocks) {
    const g = new THREE.BoxGeometry(...b.s);
    uvScale(g, 1, 1);
    // per face uv: width / 9 m bays, height / 12 m
    const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
      const W = ny > 0.5 ? 0 : nx > 0.5 ? b.s[2] : b.s[0];
      uv.setXY(i, uv.getX(i) * W / 9, ny > 0.5 ? 0.02 : uv.getY(i) * b.s[1] / 12);
    }
    g.translate(...b.c);
    (P[b.k] ??= []).push(g);
    addBox(P, "roofs", [b.c[0], b.c[1] + b.s[1] / 2 + 0.3, b.c[2]], [b.s[0] + 0.4, 0.6, b.s[2] + 0.4]);
  }
  return mergeParts(P);
});

// ---------------------------------------------------------------- the LED
/** status of the battery monitor at frame f: the LED colour (green / amber), on 0..1, and the charge bar (0..4) */
export type LedState = { col: string; on: number; bars: number };

const LedLights: React.FC<{ s: LedState }> = ({ s }) => {
  const mats = useMemo(() => ({
    led: new THREE.MeshBasicMaterial({ color: "#000000" }),
    halo: glowMat("#ffffff", 1, haloTex()),
    bar: [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: "#000000" })),
    off: stdMat({ color: "#1f2a22", rough: 0.3, key: "ledOff" }),
  }), []);
  const lit = new THREE.Color(s.col);
  mats.led.color.copy(new THREE.Color("#18201a")).lerp(lit.clone().multiplyScalar(6), s.on);
  mats.halo.color.copy(lit).multiplyScalar(1.6 * s.on);
  mats.halo.opacity = 1;
  mats.bar.forEach((m, i) => m.color.copy(new THREE.Color("#121512")).lerp(new THREE.Color(s.col).multiplyScalar(3.2), clamp01(s.bars - i) * Math.min(1, s.on * 3 + (s.bars > 0 ? 0.6 : 0))));
  const L = TOWER.led;
  const ledGeo = memo("tower-led", () => new THREE.SphereGeometry(0.0065, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2));
  const barGeo = memo("tower-bar", () => new THREE.BoxGeometry(0.022, 0.009, 0.004));
  const haloGeo = memo("tower-halo", () => new THREE.PlaneGeometry(0.09, 0.09));
  return (
    <>
      <mesh geometry={ledGeo} material={mats.led} position={L} layers={NOINK} />
      {s.on > 0.01 ? <mesh geometry={haloGeo} material={mats.halo} position={[L[0], L[1], L[2] + 0.006]} layers={NOINK} renderOrder={5} /> : null}
      {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={barGeo} material={mats.bar[i]} position={[L[0] + 0.05 + i * 0.028, L[1], L[2] - 0.004]} layers={NOINK} />)}
    </>
  );
};

/** a few birds crossing high behind the mast (simple flapping V shapes) */
const Birds: React.FC<{ f: number }> = ({ f }) => {
  const live = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 0.12, -0.1, -0.5, 0.0, 0.1, 0, 0, 0, 0.5, 0.0, 0.1, 0.5, 0.12, -0.1], 3));
    g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: "#2b2b30", side: THREE.DoubleSide });
    return { g, m, groups: [0, 1, 2].map(() => new THREE.Group()) };
  }, []);
  const t = f / 30;
  return (
    <>
      {live.groups.map((b, i) => {
        const flap = Math.sin(t * 8 + i * 2.1) * 0.6;
        b.position.set(-24 + ((t * 3.2 + i * 4) % 60), 26 + i * 2.2 + Math.sin(t + i) * 0.6, -36 - i * 5);
        b.rotation.set(0, Math.PI / 2, 0); b.scale.set(0.9, 0.9 + flap, 0.9);
        return <primitive key={i} object={b} dispose={null}><mesh geometry={live.g} material={live.m} layers={NOINK} /></primitive>;
      })}
    </>
  );
};

/** the rooftop cell site at frame f; `door` opening angle (deg, 0 = shut), `led` the monitor state */
export const RoofSite: React.FC<{ f: number; led: LedState; door?: number; target?: V3; shadowSize?: number }> = ({ f, led, door = 112, target = [0.6, 1.5, -0.4], shadowSize = 8 }) => {
  const tex = useTex(["pebbles.diff", "pebbles.nor", "granular.diff", "granular.nor", "concrete.diff"]);
  const objs = useMemo(() => {
    if (!tex) return null;
    const out: THREE.Object3D[] = [];
    // gravel roof (grey pebbles) and a membrane strip under the mast
    const roof = new THREE.PlaneGeometry(15, 17); roof.rotateX(-Math.PI / 2); roof.translate(0, 0, 1.5); uvScale(roof, 15 / 0.9, 17 / 0.9);
    out.push(mesh(roof, stdMat({ map: tex["pebbles.diff"], normalMap: tex["pebbles.nor"], normalScale: 1.2, color: "#b8b4ac", rough: 0.95, key: "gravel" }), [false, true]));
    const pad = new THREE.PlaneGeometry(3.2, 3.0); pad.rotateX(-Math.PI / 2); pad.translate(TOWER.mast[0], 0.008, TOWER.mast[2]); uvScale(pad, 2, 2);
    out.push(mesh(pad, stdMat({ map: tex["granular.diff"], color: "#9a9690", rough: 0.9, key: "pad" }), [false, true]));
    // mast + antennas
    const mg = mastGeo(), m = new THREE.Group();
    const galv = stdMat({ color: "#a7abab", rough: 0.42, metal: 0.75, map: grimeTex(), key: "galv" });
    m.add(mesh(mg.steel, galv), mesh(mg.galv, galv), mesh(mg.beam, stdMat({ color: "#6d7172", rough: 0.55, metal: 0.6, key: "beam" })),
      mesh(mg.block, stdMat({ map: tex["granular.diff"], color: "#b0aca4", rough: 0.9, key: "block" })), mesh(mg.cable, stdMat({ color: "#141414", rough: 0.6, key: "cable" })));
    const ag = antennaGeo();
    m.add(mesh(ag.radome, stdMat({ color: "#e6e6e0", rough: 0.55, key: "radome" })), mesh(ag.cap, stdMat({ color: "#9fa3a3", rough: 0.5, metal: 0.3, key: "cap" })),
      mesh(ag.galv, galv), mesh(ag.rru, stdMat({ color: "#8d9294", rough: 0.5, metal: 0.4, key: "rru" })), mesh(ag.cable, stdMat({ color: "#141414", rough: 0.6, key: "cable" })));
    m.position.set(...TOWER.mast);
    out.push(m);
    // roof furniture
    const rg = roofGeo();
    out.push(mesh(worldUV(rg.parapet, 2.5), stdMat({ map: tex["concrete.diff"], color: "#c9c3b8", rough: 0.9, key: "parapet" })), mesh(rg.coping, stdMat({ color: "#9ea2a2", rough: 0.4, metal: 0.6, key: "coping" })),
      mesh(worldUV(rg.render, 2.0), stdMat({ map: tex["granular.diff"], color: "#d8cdbb", rough: 0.92, key: "render" })), mesh(rg.door, stdMat({ color: "#5f6b6e", rough: 0.5, metal: 0.4, key: "sdoor" })),
      mesh(rg.hvac, stdMat({ color: "#d2d2cc", rough: 0.6, metal: 0.2, map: grimeTex(), key: "hvac" })), mesh(rg.beam, stdMat({ color: "#6d7172", rough: 0.55, metal: 0.6, key: "beam" })),
      mesh(rg.dark, stdMat({ color: "#262829", rough: 0.6, key: "dark" })), mesh(rg.galv, galv), mesh(rg.cable, stdMat({ color: "#141414", rough: 0.6, key: "cable" })));
    // cabinet
    const cg = cabinetGeo(), cab = new THREE.Group();
    const shell = stdMat({ color: "#cfd3cf", rough: 0.55, metal: 0.15, map: grimeTex(), key: "cabShell" });
    cab.add(mesh(cg.plinth, stdMat({ color: "#5b5f60", rough: 0.6, metal: 0.5, key: "plinth" })), mesh(cg.shell, shell),
      mesh(cg.liner, stdMat({ color: "#7d8484", rough: 0.75, key: "liner" })), mesh(cg.rail, stdMat({ color: "#9aa0a2", rough: 0.4, metal: 0.7, key: "rail" })),
      mesh(cg.duct, stdMat({ color: "#5c6264", rough: 0.7, key: "duct" })), mesh(cg.face, stdMat({ color: "#141618", rough: 0.4, key: "face" })),
      mesh(cg.batt, stdMat({ map: battTex(), color: "#ffffff", rough: 0.55, key: "batt" })), mesh(cg.lid, stdMat({ color: "#34373b", rough: 0.5, key: "lid" })),
      mesh(cg.termR, stdMat({ color: "#c8231b", rough: 0.4, key: "termR" })), mesh(cg.termB, stdMat({ color: "#1a1a1a", rough: 0.4, key: "termB" })),
      mesh(cg.linkR, stdMat({ color: "#b3261e", rough: 0.5, key: "linkR" })), mesh(cg.linkB, stdMat({ color: "#202020", rough: 0.5, key: "linkB" })),
      mesh(cg.rect, stdMat({ map: rectTex(), rough: 0.5, metal: 0.2, key: "rect" })), mesh(cg.cable, stdMat({ color: "#141414", rough: 0.6, key: "cable" })));
    cab.position.set(...CAB);
    out.push(cab);
    // far city
    const cy = cityGeo();
    const pal: [string, string, string][] = [["f0", "#cdbfa8", "#5d7488"], ["f1", "#b7a08a", "#4a6070"], ["f2", "#d8d4cb", "#6a8296"]];
    for (const [k, wall, glass] of pal) if (cy[k]) out.push(mesh(cy[k], stdMat({ map: facadeTex(wall, glass, k.charCodeAt(1)), rough: 0.8, key: `facade${k}` }), [false, false]));
    if (cy.roofs) out.push(mesh(cy.roofs, stdMat({ color: "#8f8a82", rough: 0.9, key: "croof" }), [false, false]));
    return out;
  }, [tex]);
  // the door (hinge on the cabinet's +x front edge), swung out by `door` degrees
  const doorObj = useMemo(() => {
    const dg = doorGeo(), d = new THREE.Group();
    d.add(mesh(dg.shell, stdMat({ color: "#cfd3cf", rough: 0.55, metal: 0.15, map: grimeTex(), key: "cabShell" })), mesh(dg.gasket, stdMat({ color: "#1c1c1c", rough: 0.8, key: "gasket" })),
      mesh(dg.liner, stdMat({ color: "#b8bcb8", rough: 0.7, key: "doorIn" })), mesh(dg.pocket, stdMat({ color: "#9aa0a0", rough: 0.6, key: "pocket" })), mesh(dg.dark, stdMat({ color: "#262829", rough: 0.6, key: "dark" })));
    return d;
  }, []);
  doorObj.position.set(CAB[0] + TOWER.cabW / 2, CAB[1] + TOWER.plinth, CAB[2] + TOWER.cabD / 2 + 0.005);
  doorObj.rotation.set(0, door * D2R, 0);
  return (
    <>
      <HDRI path={NOON_HDRI} background intensity={0.9} rotation={200} />
      <LookRig look="day" sunWorld={TOWER.sunWorld} target={target} shadowSize={shadowSize} keyI={3.0} keyColor="#fff4e4" fillI={0.75} sky="#bcd8ff" ground="#9a958c" background={false} envI={0.9} fog={["#c3d6ea", 60, 420]} />
      {objs?.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      <primitive object={doorObj} dispose={null} />
      <LedLights s={led} />
      <Birds f={f} />
    </>
  );
};
void mat4; void cableGeo;
