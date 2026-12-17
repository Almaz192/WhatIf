// What If 10 "Faked Death" (agent B): THE BROTHER'S HOUSE at night: a shabby front porch with the door (opens inward), the street with a patrol car, and behind
// the door the room where he has been looking for the truth: a wall board with the hero's photo, a river map, a clipping, sticky notes and red string.
// Frame: the facade is the plane z = 0 (the street at +z, the room at -z), the door's opening is x [-0.075, 0.875] (centre 0.4), the porch slab z [0, 2.4].
//   <BrotherHouse door={0..1} f lit />   everything static + the door leaf (door = how far it has swung inward, 0 closed .. 1 open 95 deg)
//   <Sweep f />                           the smooth red / blue light of the patrol car on the street (one sine, ~1.2 Hz)
export const BH = { doorX: 0.4, board: { x0: -1.4, x1: 2.4, y0: 0.55, y1: 2.45, z: -4.18 } };
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { usePBR } from "../../engine/assets";
import { Sky, SKY } from "../last/sky";
import { PoliceCar } from "../ten/street";
import { BackTrees, TreeI } from "../ten/backdropTrees";
import { memo, rng } from "../util";
import { SANS, useTownFonts } from "../ten/townKit";
import { Parts, V3, PartsB, add, box, cyl, rbox, plane, std, canvasTex, lerp, ss } from "./kitB";
import { wallWithHoles } from "../ten/motelKit";
import { gable } from "./houseB";

/** the hero's photo (drawn): a head and shoulders on a pale card */
export const drawPortrait = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.save(); g.translate(x, y);
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(8, 10, w, h);
  g.fillStyle = "#f4efe3"; g.fillRect(0, 0, w, h);
  const px = w * 0.07, py = h * 0.06, pw = w * 0.86, ph = h * 0.74;
  g.fillStyle = "#9db0c4"; g.fillRect(px, py, pw, ph);
  const cx = px + pw / 2, s = pw / 300;
  g.fillStyle = "#bd8f58"; g.beginPath(); g.ellipse(cx, py + ph + 10 * s, 130 * s, 100 * s, 0, Math.PI, 0); g.fill();          // the camel coat
  g.fillStyle = "#e2704f"; g.beginPath(); g.moveTo(cx - 40 * s, py + ph - 70 * s); g.lineTo(cx + 40 * s, py + ph - 70 * s); g.lineTo(cx + 22 * s, py + ph); g.lineTo(cx - 22 * s, py + ph); g.fill();
  g.fillStyle = "#f1c6a2"; g.fillRect(cx - 22 * s, py + ph - 110 * s, 44 * s, 50 * s);
  g.beginPath(); g.ellipse(cx, py + ph - 150 * s, 66 * s, 78 * s, 0, 0, 7); g.fill();                                          // the face
  g.fillStyle = "#3a2722"; g.beginPath(); g.ellipse(cx, py + ph - 186 * s, 72 * s, 56 * s, 0, Math.PI, 0); g.fill();
  g.beginPath(); g.moveTo(cx - 70 * s, py + ph - 188 * s); g.quadraticCurveTo(cx - 10 * s, py + ph - 172 * s, cx + 30 * s, py + ph - 204 * s); g.lineTo(cx + 70 * s, py + ph - 188 * s); g.lineTo(cx + 40 * s, py + ph - 226 * s); g.lineTo(cx - 50 * s, py + ph - 222 * s); g.fill();
  g.fillStyle = "#ffffff"; for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * 27 * s, py + ph - 158 * s, 13 * s, 0, 7); g.fill(); }
  g.fillStyle = "#1a1218"; for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * 27 * s, py + ph - 156 * s, 6 * s, 0, 7); g.fill(); }
  g.strokeStyle = "#3a2722"; g.lineWidth = 6 * s; g.beginPath(); g.moveTo(cx - 40 * s, py + ph - 182 * s); g.lineTo(cx - 14 * s, py + ph - 176 * s); g.moveTo(cx + 14 * s, py + ph - 176 * s); g.lineTo(cx + 40 * s, py + ph - 182 * s); g.stroke();
  g.strokeStyle = "#9a5a3c"; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(cx - 14 * s, py + ph - 118 * s); g.lineTo(cx + 14 * s, py + ph - 118 * s); g.stroke();
  g.restore();
};
const pin = (g: CanvasRenderingContext2D, x: number, y: number) => { g.fillStyle = "rgba(0,0,0,0.4)"; g.beginPath(); g.arc(x + 3, y + 4, 12, 0, 7); g.fill(); g.fillStyle = "#d8402e"; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = "#ff9a8a"; g.beginPath(); g.arc(x - 3, y - 3, 4, 0, 7); g.fill(); };
const boardTexture = () => canvasTex("deathB:invest", 2048, 1024, (g) => {
  g.fillStyle = "#b08658"; g.fillRect(0, 0, 2048, 1024);
  const r = rng(6);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${50 + r() * 60},${30 + r() * 30},10,0.08)`; g.fillRect(r() * 2048, r() * 1024, 4, 4); }
  g.strokeStyle = "#5a3a1c"; g.lineWidth = 22; g.strokeRect(11, 11, 2026, 1002);
  const P = { hero: [930, 60], map: [80, 110], clip: [1560, 80], code: [480, 600], partner: [820, 735], fianc: [1100, 735], dock: [330, 420] };
  // the river map
  g.save(); g.translate(P.map[0], P.map[1]); g.rotate(-0.03);
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(8, 10, 560, 420); g.fillStyle = "#e9e0c4"; g.fillRect(0, 0, 560, 420);
  g.strokeStyle = "#c9bfa0"; g.lineWidth = 5; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, k * 70); g.lineTo(560, k * 70 + 14); g.stroke(); g.beginPath(); g.moveTo(k * 94, 0); g.lineTo(k * 94 - 20, 420); g.stroke(); }
  g.strokeStyle = "#5b8fc4"; g.lineWidth = 44; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(-20, 330); g.bezierCurveTo(120, 380, 150, 150, 290, 210); g.bezierCurveTo(420, 270, 420, 60, 580, 100); g.stroke();
  g.strokeStyle = "#7fb0e0"; g.lineWidth = 16; g.beginPath(); g.moveTo(-20, 330); g.bezierCurveTo(120, 380, 150, 150, 290, 210); g.bezierCurveTo(420, 270, 420, 60, 580, 100); g.stroke();
  g.fillStyle = "#8a8f98"; g.fillRect(220, 120, 22, 150);                                                                        // a bridge
  g.strokeStyle = "#d8402e"; g.lineWidth = 12; g.beginPath(); g.moveTo(330, 156); g.lineTo(380, 206); g.moveTo(380, 156); g.lineTo(330, 206); g.stroke();   // X at the dock
  g.beginPath(); g.arc(355, 181, 40, 0, 7); g.stroke();
  g.restore();
  // the newspaper clipping
  g.save(); g.translate(P.clip[0], P.clip[1]); g.rotate(0.05);
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(8, 10, 440, 330); g.fillStyle = "#e6e2d6"; g.fillRect(0, 0, 440, 330);
  g.fillStyle = "#14141a"; g.font = `900 62px ${SANS}, serif`; g.textAlign = "left"; g.textBaseline = "top"; g.fillText("CAR IN", 22, 22); g.fillText("THE RIVER", 22, 84);
  g.fillStyle = "#a8a8a0"; g.fillRect(22, 168, 190, 130); g.fillStyle = "#5a5a60"; g.fillRect(40, 230, 150, 50); g.fillRect(70, 200, 90, 40);
  g.fillStyle = "#6a6a70"; for (let k = 0; k < 7; k++) g.fillRect(232, 172 + k * 20, 186 - ((k * 37) % 70), 8);
  g.restore();
  // sticky notes
  const sticky = (x: number, y: number, rot: number, col: string, lines: string[], size: number) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(6, 8, 340, 270); g.fillStyle = col; g.fillRect(0, 0, 340, 270);
    g.fillStyle = "#1c2030"; g.font = `900 ${size}px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((l, i) => g.fillText(l, 170, 135 + (i - (lines.length - 1) / 2) * size * 1.12));
    g.restore();
  };
  sticky(P.code[0], P.code[1], -0.05, "#f2d44a", ["WHO HAD", "THE CODE?"], 54);
  sticky(1560, 470, 0.06, "#f29a4a", ["NO", "BODY"], 80);
  sticky(90, 640, 0.04, "#8ad8a8", ["WHY THAT", "NIGHT?"], 50);
  // the three code holders (small cards)
  const card = (x: number, y: number, name: string, col: string) => {
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x + 6, y + 8, 230, 270); g.fillStyle = "#f4efe3"; g.fillRect(x, y, 230, 270);
    g.fillStyle = "#c9c4b4"; g.fillRect(x + 14, y + 14, 202, 170); g.fillStyle = col; g.beginPath(); g.ellipse(x + 115, y + 184, 80, 54, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#e8b088"; g.beginPath(); g.arc(x + 115, y + 102, 44, 0, 7); g.fill();
    g.fillStyle = "#1a1a1e"; g.font = `900 34px ${SANS}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, x + 115, y + 232);
  };
  card(P.partner[0] + 30, P.partner[1], "PARTNER", "#27395c");
  card(P.fianc[0] + 30, P.fianc[1] - 10, "FIANCÉE", "#1f6b5c");
  card(1650, 700, "BROTHER", "#6f7142");
  // the hero's photo (big) and two small copies
  drawPortrait(g, P.hero[0], P.hero[1], 520, 650);
  g.fillStyle = "#1a1a1e"; g.font = `900 62px ${SANS}, sans-serif`; g.textAlign = "center"; g.fillText("MY BROTHER", P.hero[0] + 260, P.hero[1] + 588);
  drawPortrait(g, 1480, 640, 170, 210); drawPortrait(g, 1800, 470, 160, 200);
  // red string between the pins
  const pts: Record<string, [number, number]> = {
    hero: [P.hero[0] + 260, P.hero[1] + 6], map: [P.map[0] + 280, P.map[1] + 8], clip: [P.clip[0] + 220, P.clip[1] + 8], code: [P.code[0] + 170, P.code[1] + 8],
    dock: [P.map[0] + 355 - 6, P.map[1] + 181], partner: [P.partner[0] + 145, P.partner[1] + 8], fianc: [P.fianc[0] + 145, P.fianc[1] - 2], bro: [1765, 708], small: [1565, 648], no: [1730, 478],
  };
  const link = (a: string, b: string) => { g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 11; g.beginPath(); g.moveTo(pts[a][0] + 4, pts[a][1] + 6); g.lineTo(pts[b][0] + 4, pts[b][1] + 6); g.stroke(); g.strokeStyle = "#c8221a"; g.lineWidth = 8; g.beginPath(); g.moveTo(...pts[a]); g.lineTo(...pts[b]); g.stroke(); };
  link("hero", "map"); link("hero", "clip"); link("hero", "code"); link("map", "dock"); link("dock", "code"); link("code", "partner"); link("code", "fianc"); link("code", "bro"); link("hero", "no"); link("map", "small"); link("small", "partner");
  Object.values(pts).forEach(([x, y]) => pin(g, x, y));
}, [1, 1]);
const doorTex = () => canvasTex("deathB:door", 256, 512, (g) => {
  g.fillStyle = "#3f6a5a"; g.fillRect(0, 0, 256, 512);
  const r = rng(3); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "20,40,32" : "200,190,150"},${0.12 * r()})`; g.fillRect(r() * 256, r() * 512, 3 + r() * 6, 3 + r() * 10); }
  g.strokeStyle = "rgba(10,20,16,0.6)"; g.lineWidth = 6; g.strokeRect(30, 40, 196, 190); g.strokeRect(30, 270, 196, 200);
  g.fillStyle = "#b9a64a"; g.fillRect(196, 258, 26, 10);
  g.fillStyle = "#d8cfa0"; g.fillRect(90, 80, 76, 56); g.fillStyle = "#6a5a3a"; g.font = `900 40px ${SANS}, sans-serif`; g.textAlign = "center"; g.fillText("14", 128, 120);   // the house number on a plate
});
const wallpaper = () => canvasTex("deathB:wp", 256, 256, (g) => {
  g.fillStyle = "#8f7b4e"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(60,40,20,0.18)"; g.fillRect(x, 0, 14, 256); }
  const r = rng(9); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(40,26,12,${0.08 * r()})`; g.fillRect(r() * 256, r() * 256, 4, 4); }
}, [1 / 1.4, 1 / 1.4]);

function buildBrother(): Parts {
  const P: Parts = {};
  const DX = BH.doorX;
  // ---- ground and street
  box(P, "grass", [-60, 60], [-0.4, 0], [0, 7.6], 1);
  box(P, "walk", [-60, 60], [0, 0.04], [7.6, 9.4], 1);
  box(P, "walk", [-0.6, 0.6], [0, 0.04], [3.0, 7.6], 1);                          // the path to the steps
  box(P, "curb", [-60, 60], [-0.02, 0.14], [9.4, 9.65], 1);
  box(P, "road", [-60, 60], [-0.4, -0.02], [9.65, 22], 1);
  for (let x = -50; x < 50; x += 6) box(P, "lane", [x, x + 3], [-0.02, -0.012], [15.7, 15.85]);
  box(P, "walk", [-60, 60], [0, 0.04], [22, 24], 1);
  box(P, "grass", [-60, 60], [-0.4, 0], [24, 80], 1);
  // ---- the house shell: the front wall (siding) with the door and the window holes, the roof, the side walls
  wallWithHoles(P, "siding", "z", [-0.15, 0], [-5, 5], 3.0, [{ a: [DX - 0.475, DX + 0.475], y: [-1, 2.1] }, { a: [-2.8, -1.0], y: [0.9, 1.9] }], 1);
  box(P, "siding", [-5, -4.85], [0, 3.0], [-9, -0.15], 1); box(P, "siding", [4.85, 5], [0, 3.0], [-9, -0.15], 1); box(P, "siding", [-5, 5], [0, 3.0], [-9, -8.85], 1);
  gable(P, "roof", [-5.5, 5.5], [-9.4, 0.7], 3.0, 1.9, "x");
  box(P, "trim", [DX - 0.55, DX + 0.55], [2.1, 2.2], [-0.2, 0.06], 1);
  for (const x of [DX - 0.55, DX + 0.5]) box(P, "trim", [x, x + 0.05], [0, 2.2], [-0.2, 0.06], 1);
  box(P, "trim", [-2.9, -0.9], [0.84, 0.9], [-0.15, 0.1], 1); box(P, "trim", [-2.9, -0.9], [1.9, 1.96], [-0.15, 0.1], 1);
  box(P, "glass", [-2.8, -1.0], [0.9, 1.9], [-0.13, -0.12], 1);
  for (let i = 0; i < 9; i++) box(P, "blind", [-2.78, -1.02], [0.95 + i * 0.1, 0.99 + i * 0.1], [-0.1, -0.08], 1);
  // ---- the porch: slab, steps, two posts, a shed roof, a railing with a gap at the steps, the lamp
  box(P, "deck", [-1.8, 2.6], [0, 0.25], [0, 2.4], 1);
  box(P, "deck", [-0.1, 1.1], [0, 0.17], [2.4, 2.8], 1); box(P, "deck", [-0.1, 1.1], [0, 0.09], [2.8, 3.2], 1);
  for (const x of [-1.75, 2.55]) box(P, "post", [x - 0.06, x + 0.06], [0.25, 2.6], [2.28, 2.4], 1);
  box(P, "post", [-1.82, 2.62], [2.6, 2.7], [-0.05, 2.5], 1);
  for (const [x0, x1] of [[-1.75, -0.1], [1.1, 2.55]] as [number, number][]) {
    box(P, "post", [x0, x1], [1.0, 1.06], [2.3, 2.38], 1); box(P, "post", [x0, x1], [0.3, 0.34], [2.3, 2.38], 1);
    for (let x = x0 + 0.1; x < x1; x += 0.2) box(P, "post", [x - 0.02, x + 0.02], [0.3, 1.0], [2.31, 2.35], 1);
  }
  box(P, "mat", [DX - 0.45, DX + 0.45], [0.25, 0.27], [0.15, 0.7], 1);
  // junk on the porch and in the yard: trash cans, a grill, boxes, a rusty bike frame, a dead plant
  for (const [x, z] of [[-2.6, 1.0], [-3.1, 1.3], [3.3, 0.9]] as [number, number][]) { cyl(P, "can", [x, 0, z], 0.3, 0.34, 0.95, 14); cyl(P, "canLid", [x, 0.95, z], 0.34, 0.34, 0.05, 14); }
  rbox(P, "cardboard", [2.1, 0.45, 0.6], [0.5, 0.4, 0.45], 0.01, 0.3); rbox(P, "cardboard", [1.9, 0.72, 0.64], [0.36, 0.22, 0.34], 0.01, -0.2); rbox(P, "cardboard", [-1.3, 0.4, 0.5], [0.42, 0.3, 0.4], 0.01, 0.1);
  cyl(P, "grill", [2.3, 0.25, 1.7], 0.26, 0.28, 0.55, 14); box(P, "grill", [2.0, 2.6], [0.8, 0.84], [1.42, 1.98], 1);
  cyl(P, "pot", [-1.4, 0.25, 1.9], 0.16, 0.2, 0.3, 12); rbox(P, "dead", [-1.4, 0.7, 1.9], [0.22, 0.5, 0.22], 0.08);
  rbox(P, "chair", [-1.2, 0.5, 1.0], [0.5, 0.05, 0.5], 0.01, 0.4); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] as [number, number][]) box(P, "chair", [-1.2 + dx - 0.02, -1.2 + dx + 0.02], [0.25, 0.5], [1.0 + dz - 0.02, 1.0 + dz + 0.02], 1);
  box(P, "mail", [3.6, 3.9], [1.1, 1.35], [3.0, 3.5], 1); box(P, "post", [3.72, 3.78], [0, 1.1], [3.2, 3.26], 1);
  // the street lamp
  box(P, "post", [6.0, 6.12], [0, 5.2], [8.5, 8.62], 1); box(P, "post", [5.0, 6.12], [5.15, 5.25], [8.5, 8.62], 1); box(P, "lampHead", [4.8, 5.2], [5.08, 5.18], [8.46, 8.66], 1);
  // ---- the room behind the door: floor, walls (wallpaper), ceiling, the board wall, furniture
  box(P, "floor", [-3, 3], [-0.05, 0], [-4.2, -0.15], 1);
  box(P, "ceil", [-3, 3], [2.6, 2.65], [-4.2, -0.15], 1);
  box(P, "wp", [-3.05, -3.0], [0, 2.6], [-4.2, -0.15], 1); box(P, "wp", [3.0, 3.05], [0, 2.6], [-4.2, -0.15], 1);
  box(P, "wp", [-3, 3], [0, 2.6], [-4.26, -4.2], 1);
  box(P, "wp", [-3, DX - 0.475], [0, 2.6], [-0.2, -0.15], 1); box(P, "wp", [DX + 0.475, 3], [0, 2.6], [-0.2, -0.15], 1); box(P, "wp", [DX - 0.475, DX + 0.475], [2.1, 2.6], [-0.2, -0.15], 1);
  box(P, "skirt", [-3, 3], [0, 0.1], [-4.2, -4.17], 1);
  // the table with the lamp, a laptop, cups; a sofa; shelves
  box(P, "tabletop", [-2.2, -0.9], [0.72, 0.76], [-3.4, -2.6], 1);
  for (const [x, z] of [[-2.15, -3.35], [-0.95, -3.35], [-2.15, -2.65], [-0.95, -2.65]] as [number, number][]) box(P, "tableleg", [x - 0.025, x + 0.025], [0, 0.72], [z - 0.025, z + 0.025], 1);
  box(P, "paper", [-2.0, -1.6], [0.76, 0.765], [-3.2, -2.85], 1); box(P, "paper", [-1.5, -1.15], [0.76, 0.768], [-3.3, -2.9], 1);
  cyl(P, "cup", [-1.05, 0.76, -3.0], 0.04, 0.035, 0.1, 12); cyl(P, "cup", [-1.9, 0.76, -3.3], 0.04, 0.035, 0.1, 12);
  cyl(P, "lampBase", [-2.05, 0.76, -3.3], 0.07, 0.05, 0.03, 14); cyl(P, "lampPole", [-2.05, 0.79, -3.3], 0.012, 0.012, 0.3, 8);
  rbox(P, "sofa", [1.9, 0.28, -1.3], [0.9, 0.5, 1.9], 0.08); rbox(P, "sofa", [2.28, 0.62, -1.3], [0.2, 0.5, 1.9], 0.07);
  box(P, "shelfwood", [-2.95, -2.7], [0.3, 0.34], [-2.0, -0.6], 1); box(P, "shelfwood", [-2.95, -2.7], [1.0, 1.04], [-2.0, -0.6], 1); box(P, "shelfwood", [-2.95, -2.7], [1.7, 1.74], [-2.0, -0.6], 1);
  for (let i = 0; i < 12; i++) { const z = -1.95 + i * 0.11; rbox(P, i % 3 ? "book1" : "book2", [-2.82, 0.52 + (i % 4) * 0.01, z], [0.18, 0.34 - (i % 3) * 0.03, 0.07], 0.005); rbox(P, i % 2 ? "book2" : "book3", [-2.82, 1.22, z], [0.18, 0.34 - (i % 4) * 0.03, 0.07], 0.005); }
  return P;
}
const treeList = (): TreeI[] => memo("death:bro:trees", () => {
  const r = rng(21), T: TreeI[] = [];
  const put = (x: number, z: number, s: number, sp: 0 | 1 | 2 | 3, far = false) => T.push({ x, y: 0, z, s, sy: 0.9 + r() * 0.25, yaw: r() * 6.28, sp, far, tint: r(), seed: Math.floor(r() * 9999) + 1 });
  put(-8, 4, 0.9, 0); put(9, 3, 1.0, 0); put(-14, 6, 1, 3); put(15, 6, 1, 0); put(-4.6, 10.4, 0.6, 3);
  for (let i = 0; i < 9; i++) put(-50 + i * 12 + r() * 4, 25 + r() * 2, 0.9 + r() * 0.4, ([0, 3, 0, 1] as const)[i % 4], true);
  for (let i = 0; i < 6; i++) put(-42 + i * 17 + r() * 4, -20 - r() * 6, 1.2 + r() * 0.4, ([0, 1, 2] as const)[i % 3], true);
  return T;
});
function buildFarB(): Parts {
  const P: Parts = {};
  const homes: [number, number, number, number, string][] = [[-30, 31, 9, 7, "far1"], [-12, 32, 8, 6.5, "far2"], [8, 31, 10, 7.5, "far3"], [28, 32, 9, 7, "far1"], [-50, 32, 9, 7, "far2"], [48, 31, 9, 6.5, "far3"]];
  homes.forEach(([x, z, w, d, k], i) => {
    box(P, k, [x - w / 2, x + w / 2], [0, 3.3], [z - d / 2, z + d / 2], 1);
    gable(P, i % 2 ? "roofB" : "roofA", [x - w / 2 - 0.4, x + w / 2 + 0.4], [z - d / 2 - 0.4, z + d / 2 + 0.4], 3.3, 2.0, "x");
    box(P, "farglass", [x - w / 2 + 0.8, x - w / 2 + 2.8], [0.8, 2.4], [z - d / 2 - 0.03, z - d / 2], 1);
    box(P, "dark", [x + w / 2 - 2.8, x + w / 2 - 0.8], [0.8, 2.4], [z - d / 2 - 0.03, z - d / 2], 1);
  });
  for (const [x, w] of [[-13, 9], [13, 9]] as [number, number][]) { box(P, "far2", [x - w / 2, x + w / 2], [0, 3.2], [-8, 1], 1); gable(P, "roofB", [x - w / 2 - 0.4, x + w / 2 + 0.4], [-8.4, 1.4], 3.2, 2.0, "x"); box(P, "dark", [x - 2.5, x - 0.5], [0.9, 2.3], [0.97, 1.0], 1); }
  return P;
}
export type BrotherProps = { door?: number; f: number; room?: number };
export const BrotherHouse: React.FC<BrotherProps> = ({ door = 0, f, room = 1 }) => {
  useTownFonts();
  const siding = usePBR({ albedo: "ten/woodsiding008/color.jpg", normal: "ten/woodsiding008/normal_gl.jpg", roughness: "ten/woodsiding008/roughness.jpg", repeat: [0.5, 0.5], roughnessValue: 1, color: "#a8a898" });
  const asphalt = usePBR({ albedo: "ten/asphalt_04/color.jpg", normal: "ten/asphalt_04/normal_gl.jpg", arm: "ten/asphalt_04/arm.jpg", repeat: [0.3, 0.3], roughnessValue: 0.95, color: "#707078" });
  const grass = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", roughness: "ten/grass004/roughness.jpg", repeat: [0.22, 0.22], roughnessValue: 1, color: "#5f6e4a" });
  const floor = usePBR({ albedo: "last/home/tex/dark_wood/color.jpg", normal: "last/home/tex/dark_wood/normal_gl.jpg", arm: "last/home/tex/dark_wood/arm.jpg", repeat: [0.6, 0.6], roughnessValue: 0.7, color: "#8a6a4a" });
  const M = useMemo(() => memo("death:bro:mats", () => ({
    walk: std("#6a6862", 0.9), curb: std("#8a8880", 0.9), lane: std("#b8b070", 0.8), roof: std("#2e2c30", 0.9), trim: std("#cfcab8", 0.8), deck: std("#5a4a3a", 0.85), post: std("#8a8678", 0.8),
    mat: std("#4a3c30", 1), can: std("#44494c", 0.6, 0.4), canLid: std("#2a2d30", 0.6, 0.4), cardboard: std("#a88a5a", 0.9), grill: std("#2a2a2c", 0.6, 0.5), pot: std("#8a4a30", 0.8), dead: std("#6a5a3a", 1),
    chair: std("#7a6a4a", 0.8), mail: std("#3a4a6a", 0.6), lampHead: std("#2a2c30", 0.5, 0.5),
    glass: new THREE.MeshStandardMaterial({ color: "#2a2a24", roughness: 0.2, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 0.55 }),
    blind: std("#bfae8a", 0.9), wp: new THREE.MeshStandardMaterial({ map: wallpaper(), roughness: 0.95 }), ceil: std("#a8a090", 1), skirt: std("#4a3a2a", 0.8),
    tabletop: std("#6a4a30", 0.7), tableleg: std("#3a2a1c", 0.7), paper: std("#e8e4d4", 0.9), cup: std("#e8e2d0", 0.8), lampBase: std("#2a2a2e", 0.5), lampPole: std("#b8903a", 0.3, 0.9),
    sofa: std("#5a3a38", 1), shelfwood: std("#5a4430", 0.8), book1: std("#7a2a24", 0.8), book2: std("#2a4a6a", 0.8), book3: std("#c8a84a", 0.8),
    far1: std("#7a766a", 0.9), far2: std("#6a7478", 0.9), far3: std("#7a6e5e", 0.9), roofA: std("#3a3236", 0.9), roofB: std("#323a42", 0.9), dark: std("#14161a", 0.9),
    farglass: new THREE.MeshStandardMaterial({ color: "#1c2330", roughness: 0.2, emissive: new THREE.Color("#ffbf70"), emissiveIntensity: 0.7 }),
    board: new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.92, emissiveMap: boardTexture(), emissive: new THREE.Color(0.35, 0.33, 0.3) }),
    door: new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.8 }),
    lampShade: new THREE.MeshStandardMaterial({ color: "#f3dcae", roughness: 0.9, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 1.4 }),
  }) as Record<string, THREE.Material>), []);
  const bgeo = useMemo(() => memo("death:bro:boardG", () => new THREE.PlaneGeometry(BH.board.x1 - BH.board.x0, BH.board.y1 - BH.board.y0)), []);
  if (!siding || !asphalt || !grass || !floor) return null;
  const mats: Record<string, THREE.Material> = { ...M, siding, road: asphalt, grass, floor, default: M.walk };
  const a = door * 95 * (Math.PI / 180), DX = BH.doorX;
  return (
    <group>
      <PartsB id="bro" build={buildBrother} mats={mats} noShadow={["lane", "mat", "glass", "blind"]} />
      <PartsB id="brofar" build={buildFarB} mats={mats} noShadow={["farglass"]} />
      <BackTrees trees={treeList()} id="bro" />
      {/* the door leaf, hinged at its left edge, swinging inward */}
      <group position={[DX - 0.475, 0, -0.07]} rotation={[0, a, 0]}>
        <mesh material={M.door} position={[0.475, 1.05, 0]} castShadow receiveShadow layers={NOINK}><boxGeometry args={[0.95, 2.1, 0.045]} /></mesh>
      </group>
      {/* the board */}
      {room > 0 ? <mesh geometry={bgeo} material={M.board} position={[(BH.board.x0 + BH.board.x1) / 2, (BH.board.y0 + BH.board.y1) / 2, BH.board.z]} layers={NOINK} receiveShadow /> : null}
      {/* the lamp shade on the table and the lamp's light; the room's bulb */}
      <mesh material={M.lampShade} position={[-2.05, 1.13, -3.3]} layers={NOINK}><cylinderGeometry args={[0.1, 0.17, 0.2, 18, 1, true]} /></mesh>
      <pointLight position={[-2.05, 1.12, -3.3]} color="#ffbf78" intensity={3.2} distance={5} decay={1.4} />
      <pointLight position={[0.6, 2.35, -1.6]} color="#ffcf90" intensity={3.0} distance={6.5} decay={1.4} />
      <pointLight position={[0.9, 2.1, -3.7]} color="#ffe2b0" intensity={5.5} distance={4} decay={1.3} /><pointLight position={[0.4, 2.3, -2.4]} color="#fff0d0" intensity={4} distance={5} decay={1.3} />
      {/* the porch bulb and the street lamp */}
      <mesh position={[DX + 0.9, 2.15, 0.12]} layers={NOINK}><sphereGeometry args={[0.06, 12, 8]} /><meshBasicMaterial color="#fff0c8" /></mesh>
      <pointLight position={[DX + 0.9, 2.05, 0.3]} color="#ffd9a0" intensity={2.4} distance={5} decay={1.5} />
      <mesh position={[4.9, 5.0, 8.56]} layers={NOINK}><sphereGeometry args={[0.16, 12, 8]} /><meshBasicMaterial color="#ffe6b0" /></mesh>
      <pointLight position={[4.9, 4.8, 8.56]} color="#ffcf90" intensity={14} distance={16} decay={1.5} />
      <PoliceCar position={[2.0, 0.0, 12.6]} yaw={Math.PI} f={f} lights={false} />
      <Sky state={{ ...SKY.blue, stars: 0.25 }} />
    </group>
  );
};
/** the patrol car's light: red and blue swept by one smooth sine (period 25 frames ~ 1.2 Hz): two coloured point lights on the street + the rooftop lenses */
export const SWEEP = (f: number) => 0.5 + 0.5 * Math.sin((2 * Math.PI * f) / 25);
export const Sweep: React.FC<{ f: number; k?: number; at?: V3 }> = ({ f, k = 1, at = [2.0, 1.9, 12.3] }) => {
  const s = SWEEP(f);
  const lens = useMemo(() => [new THREE.MeshBasicMaterial({ color: "#ff2a2a" }), new THREE.MeshBasicMaterial({ color: "#2a5cff" })], []);
  lens[0].color.setScalar(0.25).lerp(new THREE.Color("#ff3a3a").multiplyScalar(3), s);
  lens[1].color.setScalar(0.25).lerp(new THREE.Color("#3a6cff").multiplyScalar(3), 1 - s);
  return (
    <>
      <pointLight position={[at[0] + 0.4, at[1], at[2]]} color="#ff2a2a" intensity={34 * k * s} distance={20} decay={1.5} />
      <pointLight position={[at[0] - 0.4, at[1], at[2]]} color="#2a5cff" intensity={40 * k * (1 - s)} distance={20} decay={1.5} />
      <mesh position={[at[0] + 0.3, at[1] - 0.18, at[2] - 0.0]} material={lens[0]} layers={NOINK}><boxGeometry args={[0.5, 0.1, 0.2]} /></mesh>
      <mesh position={[at[0] - 0.3, at[1] - 0.18, at[2] - 0.0]} material={lens[1]} layers={NOINK}><boxGeometry args={[0.5, 0.1, 0.2]} /></mesh>
    </>
  );
};
void add; void plane; void lerp; void ss;
