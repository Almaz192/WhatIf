// What If 04 "Ten Million" (agent C): MOM'S KITCHEN, a small-town American house, late morning (s6 "not even your mom").
// Metres, y up, floor y = 0, ceiling 2.6. The camera looks -z at the BACK WALL (inside face z = -2.0):
//   x [-1.12, -0.34] the FRIDGE (cream, freezer on top, steel handles): a kid's crayon drawing ("MOM", a house, a sun),
//                    a photo of the boy, round magnets; a cabinet above it
//   x [-0.28, 1.9]   the counter run: sage-green lower cabinets, a butcher-block top (0.92), a steel sink under the
//                    WINDOW (x [0.12, 1.17], y [1.05, 2.1]) with a red gingham cafe curtain and a valance, herbs and a
//                    geranium on the sill, a fruit bowl, a red kettle; upper cabinets right of the window, a wall clock
//   outside          the backyard through the window: lawn, a white picket fence, the neighbour's clapboard house, a
//                    maple, blue sky (a painted plane 1.2 m behind the glass, slightly self-lit)
// Butter-yellow walls, a warm pendant lamp over where mom stands (x ~ -0.08, z ~ -0.85). Built once per page (memo), NOINK.
// <MomKitchen/> = the set, <MomLight target/> = the matching light rig (warm key from the camera's left, lamp, window).
// Nothing here shares a plane with anything else: every face that touches another is offset >= 5 mm or faces away.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { memo, rng } from "../util";
import { box, cyl, quad, wallHoles, windowIn, mergeParts, Parts, PartsMesh, useTownMats, cvTex, addGeo, SANS, V3 } from "./townKit";

export const KITCHEN = {
  zb: -2.0, ceil: 2.6, x0: -2.6, x1: 1.9, zf: 2.6,
  win: [0.12, 1.17, 1.05, 2.1] as [number, number, number, number],
  counterY: 0.92, counterD: 0.62,
  fridge: { x0: -1.12, x1: -0.34, d: 0.7, h: 1.8 },
  mom: [-0.08, 0, -0.85] as V3,
  lamp: [0.1, 2.0, -0.95] as V3,
};
const K = KITCHEN;

// ---------------------------------------------------------------- canvas pictures
/** the backyard through the window (sunny late morning) */
const yardTex = () => cvTex("ten:mom:yard", 1024, 768, (g) => {
  const W = 1024, H = 768, r = rng(41);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, "#6fa3dc"); sky.addColorStop(1, "#cfe2f2");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(255,255,255,0.8)"; const cx = r() * W, cy = 60 + r() * 140; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(cx + k * 34 - 70, cy + (k % 2) * 10, 52, 30, 0, 0, 7); g.fill(); } }
  // the neighbour's house: pale blue clapboard, white trim, a dark pitched roof
  const hx = 380, hy = 250, hw = 560, hh = 300;
  g.fillStyle = "#8fb1c8"; g.fillRect(hx, hy, hw, hh);
  g.strokeStyle = "rgba(60,80,100,0.35)"; g.lineWidth = 3; for (let y = hy + 18; y < hy + hh; y += 18) { g.beginPath(); g.moveTo(hx, y); g.lineTo(hx + hw, y); g.stroke(); }
  g.fillStyle = "#4b4a52"; g.beginPath(); g.moveTo(hx - 40, hy + 6); g.lineTo(hx + hw / 2, hy - 150); g.lineTo(hx + hw + 40, hy + 6); g.closePath(); g.fill();
  for (const wx of [hx + 70, hx + 250, hx + 420]) { g.fillStyle = "#f4f1e8"; g.fillRect(wx - 8, hy + 60, 96, 126); g.fillStyle = "#3a4a58"; g.fillRect(wx, hy + 68, 80, 110); g.fillStyle = "#f4f1e8"; g.fillRect(wx + 37, hy + 68, 6, 110); g.fillRect(wx, hy + 120, 80, 6); }
  // a big maple at the left, a smaller tree at the right
  const crown = (cx: number, cy: number, R: number, cols: string[]) => { for (let k = 0; k < 40; k++) { const a = r() * 7, d = r() * R; g.fillStyle = cols[k % cols.length]; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, R * (0.28 + r() * 0.2), 0, 7); g.fill(); } };
  g.fillStyle = "#5a4232"; g.fillRect(150, 300, 34, 300);
  crown(168, 250, 190, ["#3f6b2e", "#4f7f36", "#5f9040", "#355a28"]);
  g.fillStyle = "#5a4232"; g.fillRect(960, 360, 18, 200);
  crown(968, 330, 110, ["#4f7f36", "#6a9a48", "#3f6b2e"]);
  // the lawn and the picket fence
  const lawn = g.createLinearGradient(0, H * 0.68, 0, H); lawn.addColorStop(0, "#6f9a48"); lawn.addColorStop(1, "#4f7a32");
  g.fillStyle = lawn; g.fillRect(0, H * 0.66, W, H * 0.34);
  g.fillStyle = "#f6f3ea";
  g.fillRect(0, 560, W, 12); g.fillRect(0, 610, W, 12);
  for (let x = 6; x < W; x += 42) { g.beginPath(); g.moveTo(x, 650); g.lineTo(x, 540); g.lineTo(x + 13, 522); g.lineTo(x + 26, 540); g.lineTo(x + 26, 650); g.closePath(); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 650, W, 16);
});
/** a red gingham cafe curtain (soft: wide checks, no fine lines) */
const ginghamTex = () => cvTex("ten:mom:gingham", 256, 256, (g) => {
  g.fillStyle = "#fbf4ea"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(196,48,44,0.45)"; for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 32, 256); g.fillRect(0, i * 64, 256, 32); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = "rgba(170,30,30,0.5)"; g.fillRect(i * 64, j * 64, 32, 32); }
}, { wrap: true });
/** the kid's crayon drawing on the fridge: a house, a sun, two stick people, "MOM" */
const drawingTex = () => cvTex("ten:mom:drawing", 384, 512, (g) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 384, 512);
  g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = "#f2b01e"; g.beginPath(); g.arc(300, 80, 40, 0, 7); g.stroke();
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.moveTo(300 + Math.cos(a) * 54, 80 + Math.sin(a) * 54); g.lineTo(300 + Math.cos(a) * 74, 80 + Math.sin(a) * 74); g.stroke(); }
  g.strokeStyle = "#c4302c"; g.beginPath(); g.moveTo(40, 230); g.lineTo(130, 150); g.lineTo(220, 230); g.stroke();
  g.strokeStyle = "#2f6fb0"; g.strokeRect(60, 230, 140, 120); g.strokeRect(110, 290, 40, 60);
  g.strokeStyle = "#3a3a3a";
  for (const [x, s] of [[260, 1], [320, 0.75]] as [number, number][]) {
    const y = 250; g.beginPath(); g.arc(x, y, 22 * s, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(x, y + 22 * s); g.lineTo(x, y + 100 * s); g.moveTo(x - 34 * s, y + 55 * s); g.lineTo(x + 34 * s, y + 55 * s);
    g.moveTo(x, y + 100 * s); g.lineTo(x - 24 * s, y + 150 * s); g.moveTo(x, y + 100 * s); g.lineTo(x + 24 * s, y + 150 * s); g.stroke();
  }
  g.strokeStyle = "#3f8a3a"; g.beginPath(); g.moveTo(10, 420); for (let x = 10; x < 380; x += 20) g.lineTo(x, 420 + (x % 40 ? -14 : 0)); g.stroke();
  g.fillStyle = "#d43a8a"; g.font = `900 92px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("MOM", 150, 470);
});
/** a printed photo: the boy (ten years ago) in a red cap, a blue sky */
const photoTex = () => cvTex("ten:mom:photo", 300, 380, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 300, 380);
  const sk = g.createLinearGradient(0, 20, 0, 300); sk.addColorStop(0, "#7fb2e0"); sk.addColorStop(1, "#d8eaf4");
  g.fillStyle = sk; g.fillRect(20, 20, 260, 280);
  g.fillStyle = "#6f9a48"; g.fillRect(20, 240, 260, 60);
  g.fillStyle = "#3d5a8a"; g.beginPath(); g.ellipse(150, 290, 80, 70, 0, Math.PI, 0); g.fill();
  g.fillStyle = "#f0c4a0"; g.beginPath(); g.arc(150, 170, 58, 0, 7); g.fill();
  g.fillStyle = "#b5221c"; g.beginPath(); g.arc(150, 150, 60, Math.PI, 0); g.fill(); g.fillRect(150, 140, 86, 16);
  g.fillStyle = "#2a2020"; g.beginPath(); g.arc(128, 175, 6, 0, 7); g.arc(172, 175, 6, 0, 7); g.fill();
  g.strokeStyle = "#7a3a2a"; g.lineWidth = 5; g.beginPath(); g.arc(150, 192, 22, 0.2, Math.PI - 0.2); g.stroke();
});
/** the wall clock face */
const clockTex = () => cvTex("ten:mom:clock", 256, 256, (g) => {
  g.fillStyle = "#fbf7ee"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.fillStyle = "#2a2a2a"; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.arc(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, k % 3 ? 5 : 9, 0, 7); g.fill(); }
  g.strokeStyle = "#2a2a2a"; g.lineCap = "round"; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 - 30); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 10, 128 - 90); g.stroke();
});

// ---------------------------------------------------------------- geometry
const kitchenParts = () => memo("ten:mom:parts", () => {
  const P: Parts = {}, zb = K.zb, H = K.ceil, cy = K.counterY, cd = K.counterD, [w0, w1, wy0, wy1] = K.win, F = K.fridge;
  // shell: floor, back wall with the window hole, side walls, ceiling, a front wall behind the camera
  box(P, "momFloor", [K.x0, K.x1], [-0.05, 0], [zb - 0.15, K.zf], 0.9);
  wallHoles(P, "momWall", [K.x0, K.x1], [0, H], zb, 0.15, [K.win], 1.2);
  box(P, "momWall", [K.x0 - 0.15, K.x0], [0, H], [zb - 0.15, K.zf], 1.2);
  box(P, "momWall", [K.x1, K.x1 + 0.15], [0, H], [zb - 0.15, K.zf], 1.2);
  box(P, "momWall", [K.x0 - 0.15, K.x1 + 0.15], [0, H], [K.zf, K.zf + 0.15], 1.2);
  box(P, "momCeil", [K.x0 - 0.15, K.x1 + 0.15], [H, H + 0.1], [zb - 0.15, K.zf + 0.15], 2);
  box(P, "momTrim", [K.x0, K.x1], [0, 0.1], [zb, zb + 0.015]);                                 // skirting
  // the window: white frame, a muntin cross, the sill (into the room)
  windowIn(P, K.win, zb, { frame: "momTrim", glass: "glassClear", inset: 0.08, bar: 0.06, sill: "momTrim", mullions: 1, transom: (wy0 + wy1) / 2 + 0.05 });
  // lower cabinets + doors + knobs, the top, the backsplash
  const cx0 = F.x1 + 0.06, cx1 = K.x1;
  box(P, "momCab", [cx0, cx1], [0.1, cy - 0.04], [zb, zb + cd - 0.04], 1);
  box(P, "momKick", [cx0, cx1], [0, 0.1], [zb, zb + cd - 0.1]);
  for (let x = cx0 + 0.04; x < cx1 - 0.3; x += 0.5) {
    const xe = Math.min(x + 0.46, cx1 - 0.03);
    box(P, "momCabDoor", [x, xe], [0.14, cy - 0.08], [zb + cd - 0.04, zb + cd - 0.02], 1);
    box(P, "brass", [xe - 0.07, xe - 0.04], [cy - 0.22, cy - 0.17], [zb + cd - 0.02, zb + cd + 0.005]);
  }
  box(P, "momTop", [cx0 - 0.02, cx1], [cy - 0.04, cy], [zb, zb + cd], 0.8);
  box(P, "momSplash", [cx0, cx1], [cy, wy0 - 0.12], [zb, zb + 0.012], 0.6);
  // the sink (a steel rim + a dark basin) and the tap
  const sx0 = w0 + 0.18, sx1 = w1 - 0.18;
  box(P, "steel", [sx0, sx1], [cy, cy + 0.012], [zb + 0.1, zb + 0.5]);
  box(P, "momBasin", [sx0 + 0.04, sx1 - 0.04], [cy + 0.012, cy + 0.014], [zb + 0.14, zb + 0.46]);
  const tx = (sx0 + sx1) / 2;
  cyl(P, "steel", [tx, zb + 0.06], [cy, cy + 0.3], 0.022, 0.018, 14);
  box(P, "steel", [tx - 0.015, tx + 0.015], [cy + 0.28, cy + 0.31], [zb + 0.06, zb + 0.24]);
  // upper cabinets right of the window, a clock above the window
  box(P, "momCab", [w1 + 0.3, K.x1], [1.48, 2.3], [zb, zb + 0.34], 1);
  for (let x = w1 + 0.33; x < K.x1 - 0.1; x += 0.45) box(P, "momCabDoor", [x, Math.min(x + 0.42, K.x1 - 0.03)], [1.51, 2.27], [zb + 0.34, zb + 0.355], 1);
  // the fridge: body, freezer split, handles, a cabinet above
  box(P, "fridge", [F.x0, F.x1], [0.02, F.h], [zb + 0.02, zb + F.d], 1);
  box(P, "momKick", [F.x0 + 0.03, F.x1 - 0.03], [0.0, 0.02], [zb + 0.05, zb + F.d - 0.05]);
  box(P, "fridgeGap", [F.x0 + 0.01, F.x1 - 0.01], [1.2, 1.212], [zb + F.d, zb + F.d + 0.004]);
  for (const [y0, y1] of [[0.75, 1.12], [1.3, 1.62]] as [number, number][]) {
    box(P, "steel", [F.x0 + 0.06, F.x0 + 0.085], [y0, y1], [zb + F.d + 0.035, zb + F.d + 0.055]);
    for (const y of [y0 + 0.02, y1 - 0.02]) box(P, "steel", [F.x0 + 0.06, F.x0 + 0.085], [y - 0.015, y + 0.015], [zb + F.d, zb + F.d + 0.035]);
  }
  box(P, "momCab", [F.x0 - 0.02, F.x1 + 0.02], [1.98, 2.42], [zb, zb + 0.36], 1);
  box(P, "momCabDoor", [F.x0, F.x1], [2.0, 2.4], [zb + 0.36, zb + 0.375], 1);
  // round magnets on the fridge door
  const r = rng(7), mz = zb + F.d;
  const magCols = ["magR", "magY", "magB", "magG"];
  for (let k = 0; k < 7; k++) {
    const x = F.x0 + 0.1 + r() * (F.x1 - F.x0 - 0.2), y = 0.55 + r() * 0.5;
    const g = new THREE.CylinderGeometry(0.018, 0.018, 0.01, 14); g.rotateX(Math.PI / 2); g.translate(x, y, mz + 0.006); addGeo(P, magCols[k % 4], g);
  }
  // the pictures on the fridge (5 mm proud of the door) + their magnets
  quad(P, "picDrawing", [F.x1 - 0.24, 1.43, mz + 0.004], 0.27, 0.36);
  quad(P, "picPhoto", [F.x1 - 0.2, 0.9, mz + 0.004], 0.17, 0.215, 0.0);
  for (const [x, y, c] of [[F.x1 - 0.24, 1.6, "magR"], [F.x1 - 0.2, 1.0, "magY"]] as [number, number, string][]) {
    const g = new THREE.CylinderGeometry(0.02, 0.02, 0.012, 14); g.rotateX(Math.PI / 2); g.translate(x, y, mz + 0.012); addGeo(P, c, g);
  }
  // the wall clock (left of the window, above the backsplash)
  const ck = new THREE.CylinderGeometry(0.13, 0.13, 0.04, 32); ck.rotateX(Math.PI / 2); ck.translate(w1 + 0.15, 2.3, zb + 0.02); addGeo(P, "momTrim", ck);
  quad(P, "picClock", [w1 + 0.15, 2.3, zb + 0.042], 0.27, 0.27);
  // the counter things: a red kettle, a fruit bowl, a bread box
  cyl(P, "kettle", [1.5, zb + 0.3], [cy, cy + 0.2], 0.1, 0.08, 20);
  cyl(P, "kettleDark", [1.5, zb + 0.3], [cy + 0.2, cy + 0.235], 0.04, 0.03, 12);
  cyl(P, "bowl", [-0.02, zb + 0.4], [cy, cy + 0.08], 0.06, 0.14, 24);
  for (const [dx, dz, c] of [[0, 0, "orange"], [0.07, 0.04, "orange"], [-0.06, 0.05, "apple"], [0.02, -0.06, "apple"]] as [number, number, string][]) {
    const s = new THREE.SphereGeometry(0.045, 14, 10); s.translate(-0.02 + dx, cy + 0.1, zb + 0.4 + dz); addGeo(P, c, s);
  }
  box(P, "momTop", [1.66, 1.88], [cy, cy + 0.22], [zb + 0.04, zb + 0.34], 0.6);
  // pots on the sill (terracotta) with herbs and a geranium
  for (const [x, kind] of [[w0 + 0.14, "leaf"], [w0 + 0.42, "leaf2"], [w1 - 0.16, "leaf"]] as [number, string][]) {
    cyl(P, "terracotta", [x, zb + 0.06], [wy0, wy0 + 0.12], 0.05, 0.065, 16);
    const rr = rng(Math.round(x * 100) + 99);
    for (let k = 0; k < 9; k++) { const s = new THREE.IcosahedronGeometry(0.04 + rr() * 0.025, 1); s.translate(x + (rr() - 0.5) * 0.12, wy0 + 0.17 + rr() * 0.1, zb + 0.06 + (rr() - 0.5) * 0.08); addGeo(P, kind, s); }
  }
  for (let k = 0; k < 4; k++) { const s = new THREE.IcosahedronGeometry(0.022, 1); s.translate(w0 + 0.42 + (k - 1.5) * 0.03, wy0 + 0.29 + (k % 2) * 0.02, zb + 0.07); addGeo(P, "flower", s); }
  // the pendant lamp: cord + a dome shade + the bulb
  const [lx, ly, lz] = K.lamp;
  box(P, "kettleDark", [lx - 0.004, lx + 0.004], [ly + 0.12, H], [lz - 0.004, lz + 0.004]);
  const shade = new THREE.CylinderGeometry(0.05, 0.2, 0.16, 28, 1, true); shade.translate(lx, ly + 0.06, lz); addGeo(P, "shade", shade);
  const bulb = new THREE.SphereGeometry(0.05, 14, 10); bulb.translate(lx, ly, lz); addGeo(P, "lampGlow", bulb);
  // a framed family photo on the right wall (seen at the frame edge, if at all)
  return mergeParts(P);
});

const kitchenMats = () => memo("ten:mom:mats", () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const gingham = ginghamTex();
  const M: Record<string, THREE.Material> = {
    momWall: std({ color: "#f3dca4", roughness: 0.9 }),
    momCeil: std({ color: "#f8f2e6", roughness: 0.95 }),
    momFloor: std({ color: "#b07a4a", roughness: 0.55 }),
    momTrim: std({ color: "#fbf8f0", roughness: 0.5 }),
    momCab: std({ color: "#8fae8a", roughness: 0.6 }),
    momCabDoor: std({ color: "#9cba95", roughness: 0.55 }),
    momKick: std({ color: "#5c6e58", roughness: 0.8 }),
    momTop: std({ color: "#c8925a", roughness: 0.5 }),
    momSplash: std({ color: "#f6efe2", roughness: 0.3 }),
    momBasin: std({ color: "#5d6266", roughness: 0.3, metalness: 0.6 }),
    brass: std({ color: "#c49a4a", roughness: 0.35, metalness: 0.8 }),
    fridge: std({ color: "#f2ecdc", roughness: 0.35, metalness: 0.05 }),
    fridgeGap: std({ color: "#3a3a3a", roughness: 0.8 }),
    magR: std({ color: "#d23a32", roughness: 0.4 }), magY: std({ color: "#f2c230", roughness: 0.4 }),
    magB: std({ color: "#2f6fb0", roughness: 0.4 }), magG: std({ color: "#3f9a4a", roughness: 0.4 }),
    picDrawing: std({ map: drawingTex(), roughness: 0.8 }),
    picPhoto: std({ map: photoTex(), roughness: 0.35 }),
    picClock: std({ map: clockTex(), roughness: 0.4 }),
    kettle: std({ color: "#c8322a", roughness: 0.25, metalness: 0.2 }),
    kettleDark: std({ color: "#222222", roughness: 0.5 }),
    bowl: std({ color: "#f4efe4", roughness: 0.3 }),
    orange: std({ color: "#f08a24", roughness: 0.6 }),
    apple: std({ color: "#b8282a", roughness: 0.45 }),
    terracotta: std({ color: "#b8603a", roughness: 0.85 }),
    leaf: std({ color: "#4f7f36", roughness: 0.8 }),
    leaf2: std({ color: "#3f6b2e", roughness: 0.8 }),
    flower: std({ color: "#e0445a", roughness: 0.6 }),
    shade: std({ color: "#e9dcc0", roughness: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 0.15 }),
    curtain: std({ map: gingham, roughness: 0.9, side: THREE.DoubleSide, transparent: false }),
  };
  return M;
});

/** the cafe curtain on a rod across the lower half of the window and a short valance at the top (gentle folds) */
const curtainGeo = () => memo("ten:mom:curtain", () => {
  const [w0, w1, wy0, wy1] = K.win, z = K.zb + 0.035;
  const make = (x0: number, x1: number, y0: number, y1: number, amp: number) => {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 24, 2);
    const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, amp * Math.sin(((x - (x0 - x1) / 2) / 0.09) * Math.PI)); uv.setXY(i, ((x + (x1 - x0) / 2) / 0.3), (p.getY(i) + (y1 - y0) / 2) / 0.3); }
    g.computeVertexNormals(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z + amp);
    return g;
  };
  return [make(w0 + 0.03, (w0 + w1) / 2 - 0.08, wy0 + 0.02, wy0 + 0.46, 0.012), make((w0 + w1) / 2 + 0.08, w1 - 0.03, wy0 + 0.02, wy0 + 0.46, 0.012), make(w0 - 0.04, w1 + 0.04, wy1 - 0.22, wy1 + 0.02, 0.014)];
});

/** the kitchen (static) + the backyard view */
export const MomKitchen: React.FC = () => {
  const M = useTownMats();
  if (!M) return null;
  const parts = kitchenParts(), km = kitchenMats(), cg = curtainGeo();
  const [w0, w1, wy0, wy1] = K.win;
  const yard = yardTex();
  return (
    <>
      {/* no casting: the key comes from outside the room (the shell would shadow it); mom casts her own */}
      <PartsMesh parts={parts} mats={M} extra={km} shadows={false} />
      {cg.map((g, i) => <mesh key={i} geometry={g} material={km.curtain} layers={NOINK} receiveShadow />)}
      {/* the rod */}
      <mesh position={[(w0 + w1) / 2, wy0 + 0.48, K.zb + 0.05]} rotation={[0, 0, Math.PI / 2]} layers={NOINK}>
        <cylinderGeometry args={[0.008, 0.008, w1 - w0 + 0.1, 10]} />
        <meshStandardMaterial color="#c49a4a" roughness={0.35} metalness={0.8} />
      </mesh>
      {/* the yard, 1.2 m behind the glass */}
      <mesh position={[(w0 + w1) / 2 - 0.2, (wy0 + wy1) / 2 + 0.25, K.zb - 1.35]} layers={NOINK}>
        <planeGeometry args={[3.6, 2.7]} />
        <meshBasicMaterial map={yard} toneMapped={false} color="#f4f0e8" />
      </mesh>
    </>
  );
};

/** the kitchen's light: a warm key from the camera's left-front (as if from a second window), the pendant lamp, cool
 *  daylight from the window behind her (a rim), the room HDRI for reflections */
export const MomLight: React.FC<{ target: V3 }> = ({ target }) => (
  <>
    <LookRig look="interior" background={false} sunWorld={[-0.55, 0.55, 0.75]} target={target} shadowSize={3} keyColor="#ffe0b4" keyI={2.4}
      sky="#fff0dc" ground="#9a7a5c" fillI={1.0} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.45} />
    <pointLight position={[K.lamp[0], K.lamp[1] - 0.08, K.lamp[2]]} color="#ffc98a" intensity={2.2} distance={4.5} decay={1.4} />
    <pointLight position={[(K.win[0] + K.win[1]) / 2, 1.6, K.zb + 0.35]} color="#dfeaff" intensity={1.4} distance={3} decay={1.6} />
    <pointLight position={[0.9, 2.2, 1.2]} color="#ffe6c4" intensity={1.0} distance={5} decay={1.3} />
  </>
);
