// What If 18 "Talk to Animals" (agent N): the dentist's room and its little scene: the mailman has been in this chair all day.
// READY
//   <DentistRoom f clock? day? spin? target? size? fillI? bag? tray? door? />   everything with its light (do not add LookRig). day 0..1 = morning .. evening (sky, sun, key light); clock = hours on the wall clock
//        (17 = five o'clock; default 9 + 8 * day); spin 0..1 = the smear of the long hand while it races; clockRun(f, a, b) gives {clock, day, spin} for the race 9:00 -> 5:00 between two frames:
//        <DentistRoom f={f} {...clockRun(f, 20, 60)} />. Default = evening, five o'clock. target / size = the shadow box; door 0..1 = the glass door (1 = open, against the left wall)
//   <MailmanInChair f glance? wave? blink? cap? />   f = frames from the start of the shot: looks at the lamp, frame 10-19 his eyes slide to the camera (they follow the real camera), from 20 he wiggles his fingers.
//        glance 0..1, wave 0..1 and blink 0..1 override that. A second shot of the same moment: glance={1} wave={1}
//   <Dentist18 f glance? />   the same f and glance as the mailman's: her mirror follows his mouth.     <MailBag matrix/>, <MailCap matrix/>, <Letter matrix kind 0..2/>, <DentalMirror matrix/>: loose props
//   DENT = points in metres (floor y = 0, the back wall at z = -1.75, the corridor at +z): DOORWAY, HERO_AT and DOG_AT (both look to -z), FACE (focus), clock, window, lamp, bagHook, chair, dentist, door
//   DENT_CAM.door = plan 1 through the door over the hero's shoulder and the dog's head, DENT_CAM.face = plan 2 close with the clock: move(from, to, c.a, c.b, c.la, c.lb, c.fov), dof focus DENT.FACE; look "bank"
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { StageCtx, useStage } from "../../engine/context";
import { canvasTexture } from "../../engine/texcache";
import { DIM } from "../../cast/rig";
import { FACE_R } from "../../cast/face";
import { printScreen, youMats, YouSpec } from "../../cast/You";
import { geo, INK, lumpy, makeHull, makeToon, mixHex, rbox as tbox, sblob, setHull, setToon, taper, tubePath } from "../../cast/toon";
import { arcPts, blob, clip as bclip, dab, fill, halftone, movePts, outline, Pt, roundPoly, stroke, wobble } from "../../cast/brush";
import { memo } from "../util";
import { add, box, canvasTex, clamp01, cyl, lerp, Parts, PartsB, rbox, ss, std, V3 } from "../death/kitB";
import { placed } from "../death/actB";
import { pinchPose } from "../usb/handC";
import { FH, handM, withHands } from "../vault/extras";
import { mtx, Toon } from "../vault/props";
import { DENTIST, MAILMAN } from "../../videos/animals/cast";
import { Act, HAND, handPose, liveOn, Man, PoseDef, toW, tt } from "../../videos/saytrue/act";

type R2 = [number, number];
const TAU = Math.PI * 2, HP = Math.PI / 2, D = Math.PI / 180;

// ================================================================ the layout (world metres)
export const DENT = {
  x: [-1.7, 1.7] as R2, z: [-1.75, 1.05] as R2, h: 2.7,
  /** the opening to the corridor: x -0.45..0.45, the wall is 0.12 thick (z 1.05..1.17); the corridor runs to z = 3.6 */
  door: { x: [-0.45, 0.45] as R2, h: 2.1, z: [1.05, 1.17] as R2 },
  DOORWAY: [0, 0, 1.11] as V3, corridorZ: 3.6,
  /** where the hero and the dog stand for plan 1 (both look to -z: rotationY about 180) */
  HERO_AT: [-0.46, 0, 1.46] as V3, DOG_AT: [0.14, 0, 0.92] as V3,
  /** under the mailman's hips; the feet point to rotationY = yaw */
  chair: { at: [0, 0, -0.55] as V3, yaw: -25, seat: 0.56, recline: 40 },
  clock: { at: [0.0, 1.84, -1.75] as V3, r: 0.17 },
  window: { x: [-1.2, -0.38] as R2, y: [1.3, 2.25] as R2 },
  lamp: [0.36, 1.98, -1.22] as V3, bagHook: [-0.62, 1.62, -1.22] as V3, dentist: [0.68, 0, -1.04] as V3,
  /** the middle of the mailman's face and his mouth (still pose) */
  FACE: [0.16, 1.2, -0.8] as V3,
};
/** cameras: a -> b = a slow push over the whole plan */
export const DENT_CAM = {
  door: { a: [0.06, 1.5, 2.95] as V3, b: [0.07, 1.48, 2.7] as V3, la: [0.1, 1.27, -0.9] as V3, lb: [0.11, 1.27, -0.9] as V3, fov: 48 },
  face: { a: [0.07, 1.33, 0.55] as V3, b: [0.08, 1.32, 0.43] as V3, la: [0.165, 1.3, -0.85] as V3, lb: [0.165, 1.3, -0.85] as V3, fov: 50 },
};
/** 9:00 -> 5:00 between the frames a and b: clock (hours), day 0..1 (the light) and spin 0..1 (the smear of the long hand). Spread it: <DentistRoom {...clockRun(f, 10, 60)} /> */
export const clockRun = (f: number, a: number, b: number) => { const t = clamp01((f - a) / (b - a)), e = t * t * (3 - 2 * t); return { clock: 9 + 8 * e, day: e, spin: clamp01(6 * t * (1 - t)) }; };

// ================================================================ builders
const at = (P: Parts, m: THREE.Matrix4, f: (Q: Parts) => void) => { const Q: Parts = {}; f(Q); for (const [k, gs] of Object.entries(Q)) for (const g of gs) { g.applyMatrix4(m); add(P, k, g); } };
const lathe = (P: Parts, k: string, c: V3, prof: R2[], seg = 32) => { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.translate(...c); add(P, k, g); };
const tube = (P: Parts, k: string, pts: V3[], r: number, seg = 24) => add(P, k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10, false));
const M = <T extends THREE.Material>(k: string, f: () => T): T => memo(`v18dent:${k}`, f);
const G = <T extends THREE.BufferGeometry>(k: string, f: () => T): T => memo(`v18dentG:${k}`, f);
const frond = (P: Parts, k: string, root: V3, a: number, L: number, w: number, lean: number) => {
  const N = 6, pos: number[] = [], pt = (i: number, e: number): V3 => { const t = i / N, r = lean * t * t * L, q = e * w * 0.5 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.18 + 0.82 * t))), 0.7); return [root[0] + Math.cos(a) * r - Math.sin(a) * q, root[1] + L * t * (1 - 0.25 * lean * t), root[2] + Math.sin(a) * r + Math.cos(a) * q]; };
  for (let i = 0; i < N; i++) { const p = pt(i, -1), q = pt(i, 1), r = pt(i + 1, 1), o = pt(i + 1, -1); pos.push(...p, ...q, ...r, ...p, ...r, ...o); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); add(P, k, g);
};

// ================================================================ drawn surfaces
const tilesTex = () => canvasTex("v18dentTiles", 512, 512, (g) => {
  g.fillStyle = "#6fa899"; g.fillRect(0, 0, 512, 512); const c = ["#a9d6c8", "#a2d0c2", "#afdacd", "#a5d3c4"];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = c[(i * 3 + j * 5 + (i * j) % 3) % 4]; g.beginPath(); g.roundRect(i * 128 + 4, j * 128 + 4, 120, 120, 9); g.fill(); g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(i * 128 + 14, j * 128 + 13, 100, 5); }
});
const floorTex = () => canvasTex("v18dentFloor", 512, 512, (g) => { g.fillStyle = "#b9ab92"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#6f8f86"; g.fillRect(0, 0, 256, 256); g.fillRect(256, 256, 256, 256); g.strokeStyle = "rgba(60,60,50,.35)"; g.lineWidth = 4; for (const p of [2, 256, 510]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); } });
/** a happy tooth: the outline of a molar round (0, 0), about 200 wide */
const tooth = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
  const P = wobble(roundPoly([[-92, -88], [-40, -104], [0, -84], [40, -104], [92, -88], [98, -10], [74, 60], [58, 122], [26, 116], [12, 52], [-12, 52], [-26, 116], [-58, 122], [-74, 60], [-98, -10]].map(([a, b]) => [x + a * k, y + b * k] as Pt), [34 * k, 30 * k, 18 * k, 30 * k, 34 * k, 30 * k, 22 * k, 16 * k, 14 * k, 12 * k, 12 * k, 14 * k, 16 * k, 22 * k, 30 * k], 2), 1.6 * k, 4);
  fill(g, movePts(P, 9 * k, 9 * k), "#e6dcc4"); fill(g, P, "#fffaf0"); outline(g, P, { w: 9 * k, seed: 3, color: INK });
};
const posterTex = () => canvasTex("v18dentPoster", 512, 704, (g) => {
  g.fillStyle = "#ef8a5d"; g.fillRect(0, 0, 512, 704); g.fillStyle = "#f6c65b"; g.beginPath(); g.arc(256, 330, 205, 0, TAU); g.fill();
  tooth(g, 256, 340, 1.45);
  for (const s of [-1, 1]) { dab(g, 256 + s * 52, 300, 15, 21, INK, 3 + s); dab(g, 262 + s * 52 - 4, 292, 5, 6, "#fffaf0", 5); dab(g, 256 + s * 92, 348, 22, 13, "#f3a08a", 7 + s); }
  const S = roundPoly([[196, 346], [316, 346], [300, 392], [256, 412], [212, 392]], [8, 8, 24, 30, 24], 2); fill(g, S, "#7a2b2b"); bclip(g, S, () => dab(g, 256, 410, 34, 20, "#e0705e", 2)); outline(g, S, { w: 8, seed: 5, color: INK });
  // sparkles and a toothbrush under him
  for (const [x, y, r] of [[92, 120, 30], [420, 150, 38], [440, 520, 24]] as V3[]) { g.fillStyle = "#fffaf0"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i % 2 ? r * 0.28 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); }
  g.save(); g.translate(250, 610); g.rotate(-0.08); g.fillStyle = "#2f8a83"; g.beginPath(); g.roundRect(-190, -15, 380, 30, 14); g.fill(); g.fillStyle = "#fffaf0"; g.fillRect(96, -48, 84, 36); g.strokeStyle = INK; g.lineWidth = 7; g.strokeRect(96, -48, 84, 36); g.beginPath(); g.roundRect(-190, -15, 380, 30, 14); g.stroke(); g.restore();
});
const dialTex = () => canvasTex("v18dentDial", 512, 512, (g) => {
  g.fillStyle = "#fdf6e6"; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.fillStyle = INK;
  for (let i = 0; i < 12; i++) { g.save(); g.rotate((i / 12) * TAU); if (i % 3) g.fillRect(-6, -226, 12, 34); g.restore(); }
  g.font = "900 92px Montserrat, 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; for (const [t, x, y] of [["12", 0, -174], ["3", 184, 6], ["6", 0, 182], ["9", -184, 6]] as [string, number, number][]) g.fillText(t, x, y);
});
const skyTex = () => canvasTex("v18dentSky", 64, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, "#c4c4d4"); q.addColorStop(1, "#ffffff"); g.fillStyle = q; g.fillRect(0, 0, 64, 256); });
const sunTex = () => canvasTex("v18dentSun", 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 4, 128, 128, 126); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.28, "rgba(255,250,235,1)"); q.addColorStop(0.36, "rgba(255,214,140,.55)"); q.addColorStop(1, "rgba(255,170,90,0)"); g.clearRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });

// ================================================================ the room
const T = 0.12, WAIN = 1.16;
const shell = (): Parts => {
  const P: Parts = {}, [x0, x1] = DENT.x, [z0, z1] = DENT.z, h = DENT.h, w = DENT.window, d = DENT.door, zc = DENT.corridorZ;
  // back wall round the window
  { const q = new THREE.Shape([[x0 - T, 0], [x1 + T, 0], [x1 + T, h], [x0 - T, h]].map(([a, b]) => new THREE.Vector2(a, b))); q.holes.push(new THREE.Path([[w.x[0], w.y[0]], [w.x[0], w.y[1]], [w.x[1], w.y[1]], [w.x[1], w.y[0]]].map(([a, b]) => new THREE.Vector2(a, b)))); const g = new THREE.ExtrudeGeometry(q, { depth: T - 0.002, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1 }); g.translate(0, 0, z0 - T + 0.001); add(P, "wall", g); }
  box(P, "wall", [x0 - T, x0], [0, h], [z0, z1 + 0.02]); box(P, "wall", [x1, x1 + T], [0, h], [z0, z1 + 0.02]);
  box(P, "wallC", [x0 - T, d.x[0]], [0, h], [z1, z1 + T]); box(P, "wallC", [d.x[1], x1 + T], [0, h], [z1, z1 + T]); box(P, "wallC", d.x, [d.h, h], [z1, z1 + T]);
  // the tiles up to the rail, on three walls
  box(P, "tiles", [x0 + 0.004, x1 - 0.004], [0.004, WAIN], [z0 - 0.01, z0 + 0.012], 0.6); for (const s of [x0, x1]) box(P, "tiles", [s - 0.012, s + 0.012], [0.004, WAIN], [z0 + 0.02, z1 - 0.004], 0.6);
  box(P, "rail", [x0 + 0.004, x1 - 0.004], [WAIN - 0.012, WAIN + 0.035], [z0 - 0.01, z0 + 0.026]); for (const s of [x0, x1]) box(P, "rail", [s - 0.026, s + 0.026], [WAIN - 0.012, WAIN + 0.035], [z0 + 0.03, z1 - 0.004]);
  box(P, "skirt", [x0 + 0.004, x1 - 0.004], [-0.01, 0.1], [z0 - 0.01, z0 + 0.03]);
  box(P, "floor", [x0 - T, x1 + T], [-0.08, 0], [z0 - T, z1 + T / 2], 0.9); box(P, "floorC", [x0 - T, x1 + T], [-0.08, 0], [z1 + T / 2, zc], 0.9); box(P, "ceil", [x0 - T, x1 + T], [h, h + 0.08], [z0 - T, zc]);
  // the corridor
  for (const s of [-1, 1]) box(P, "wallC", s < 0 ? [x0 - T, x0] : [x1, x1 + T], [0, h], [z1 + T, zc]); box(P, "wallC", [x0 - T, x1 + T], [0, h], [zc, zc + T]);
  // window: reveal frame, sill, one cross bar; door casing on both sides
  const fr = 0.05; for (const [a, b] of [[w.x[0] - fr, w.x[0] + 0.012], [w.x[1] - 0.012, w.x[1] + fr]] as R2[]) box(P, "white", [a, b], [w.y[0] - 0.02, w.y[1] + fr], [z0 - 0.07, z0 + 0.03]); box(P, "white", [w.x[0] - fr + 0.004, w.x[1] + fr - 0.004], [w.y[1] - 0.012, w.y[1] + fr - 0.004], [z0 - 0.066, z0 + 0.026]);
  box(P, "white", [w.x[0] - 0.09, w.x[1] + 0.09], [w.y[0] - 0.045, w.y[0] + 0.006], [z0 - 0.1, z0 + 0.13]); box(P, "white", [(w.x[0] + w.x[1]) / 2 - 0.02, (w.x[0] + w.x[1]) / 2 + 0.02], [w.y[0], w.y[1]], [z0 - 0.09, z0 - 0.05]);
  for (const s of [-1, 1]) box(P, "wood", s < 0 ? [d.x[0] - 0.075, d.x[0] + 0.012] : [d.x[1] - 0.012, d.x[1] + 0.075], [0, d.h + 0.07], [z1 - 0.025, z1 + T + 0.025]); box(P, "wood", [d.x[0] + 0.01, d.x[1] - 0.01], [d.h - 0.012, d.h + 0.066], [z1 - 0.021, z1 + T + 0.021]);
  // the blind: the box on top and the slats, a third of the way down, with two cords
  rbox(P, "blind", [(w.x[0] + w.x[1]) / 2, w.y[1] - 0.035, z0 - 0.02], [w.x[1] - w.x[0] - 0.05, 0.05, 0.05], 0.012);
  for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(w.x[1] - w.x[0] - 0.06, 0.006, 0.042); g.rotateX(0.75); g.translate((w.x[0] + w.x[1]) / 2, w.y[1] - 0.095 - i * 0.047, z0 - 0.02); add(P, "blind", g); }
  rbox(P, "blind", [(w.x[0] + w.x[1]) / 2, w.y[1] - 0.284, z0 - 0.02], [w.x[1] - w.x[0] - 0.05, 0.026, 0.045], 0.01);
  return P;
};
const outside = (): Parts => { const P: Parts = {}, z = DENT.z[0]; box(P, "houseA", [-3.4, -1.75], [-0.5, 1.72], [z - 3.6, z - 2.6]); box(P, "houseB", [-1.55, -0.2], [-0.5, 1.5], [z - 4.2, z - 3.0]); const roof = (x: number, y: number, w: number, zz: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.1, 0); s.lineTo(w / 2 + 0.1, 0); s.lineTo(0, 0.42); const g = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1 }); g.translate(x, y, zz); add(P, "roof", g); }; roof(-2.575, 1.71, 1.65, z - 3.55); roof(-0.875, 1.49, 1.35, z - 4.1);
  for (const [x, y] of [[-2.1, 1.35], [-1.95, 1.0]] as R2[]) box(P, "lit", [x - 0.1, x + 0.1], [y - 0.12, y + 0.12], [z - 2.62, z - 2.58]); for (const x of [-1.1, -0.65]) box(P, "lit", [x - 0.09, x + 0.09], [1.12, 1.36], [z - 3.02, z - 2.98]); return P; };
const doorLeaf = (): Parts => {      // hinge at x = 0, the leaf runs to +x 0.86; glass above, a panel below
  const P: Parts = {}, w = 0.862, h = DENT.door.h - 0.03; for (const [a, b] of [[0, 0.11], [w - 0.11, w]] as R2[]) box(P, "door", [a, b], [0.012, h], [-0.022, 0.022]); for (const [a, b] of [[0.012, 0.2], [0.84, 0.96], [h - 0.12, h]] as R2[]) box(P, "door", [0.1, w - 0.1], [a + 0.002, b - 0.002], [-0.019, 0.019]);
  box(P, "door", [0.1, w - 0.1], [0.19, 0.85], [-0.01, 0.01]); box(P, "glass", [0.1, w - 0.1], [0.95, h - 0.11], [-0.005, 0.005]);
  for (const s of [-1, 1]) { cyl(P, "brass", [w - 0.055, 1.02, s < 0 ? -0.07 : 0.015], 0.011, 0.011, 0.055, 12, [HP, 0, 0]); rbox(P, "brass", [w - 0.1, 1.02, s * 0.068], [0.12, 0.024, 0.02], 0.009); } return P;
};
const chairLocal = () => mtx(DENT.chair.at, [0, DENT.chair.yaw * D, 0]);
/** chair space: under the hips, feet to +z */
const chairParts = (): Parts => {
  const P: Parts = {}, sy = DENT.chair.seat, r = DENT.chair.recline * D;
  cyl(P, "shell", [0, 0, -0.02], 0.27, 0.25, 0.045, 40); cyl(P, "steel", [0, 0.04, -0.02], 0.075, 0.07, 0.31, 28); rbox(P, "shell", [0, sy - 0.2, 0.02], [0.36, 0.1, 0.5], 0.04);
  // the seat, a leg rest that slopes down, the back
  rbox(P, "pad", [0, sy - 0.075, 0.1], [0.54, 0.15, 0.6], 0.06); at(P, mtx([0, sy - 0.05, 0.37], [48 * D, 0, 0]), (Q) => { rbox(Q, "pad", [0, -0.06, 0.29], [0.44, 0.1, 0.62], 0.045); rbox(Q, "shell", [0, -0.125, 0.27], [0.36, 0.06, 0.54], 0.025); rbox(Q, "shell", [0, -0.01, 0.615], [0.42, 0.1, 0.035], 0.014); });
  at(P, mtx([0, sy + 0.02, -0.13], [-r, 0, 0]), (Q) => { rbox(Q, "pad", [0, 0.3, -0.055], [0.52, 0.68, 0.11], 0.05); rbox(Q, "shell", [0, 0.29, -0.125], [0.44, 0.6, 0.07], 0.03); for (const s of [-1, 1]) cyl(Q, "steel", [s * 0.05, 0.56, -0.05], 0.011, 0.011, 0.2, 12); rbox(Q, "pad", [0, 0.8, -0.02], [0.3, 0.2, 0.09], 0.042); });
  for (const s of [-1, 1]) { rbox(P, "pad", [s * 0.335, sy + 0.17, -0.02], [0.085, 0.05, 0.42], 0.022); tube(P, "steel", [[s * 0.23, sy - 0.12, -0.06], [s * 0.33, sy - 0.1, -0.06], [s * 0.338, sy + 0.02, -0.06], [s * 0.338, sy + 0.15, -0.06]], 0.014); }
  return P;
};
const TRAY: V3 = [0.56, 0.83, -0.16];
const trayParts = (): Parts => {
  const P: Parts = {}, [x, y, z] = TRAY; cyl(P, "shell", [x + 0.06, 0, z], 0.17, 0.15, 0.03, 32); cyl(P, "steel", [x + 0.06, 0.025, z], 0.016, 0.016, y - 0.03, 14); rbox(P, "steel", [x, y - 0.004, z], [0.38, 0.022, 0.27], 0.01); rbox(P, "cloth", [x, y + 0.011, z], [0.33, 0.012, 0.22], 0.004);
  // a jar of cotton, a paper cup, a spare mirror, loose rolls
  const t = y + 0.015; lathe(P, "jar", [x - 0.09, t, z - 0.03], [[0.001, 0], [0.042, 0], [0.045, 0.012], [0.045, 0.082], [0.041, 0.082], [0.001, 0.078]]); for (let i = 0; i < 26; i++) { const q = i * 2.4, e = 0.031 * Math.sqrt((i % 9) / 9), g = new THREE.IcosahedronGeometry(0.0125, 2); g.translate(x - 0.09 + e * Math.cos(q), t + 0.016 + Math.floor(i / 9) * 0.03 + (i > 17 ? 0.012 - e * 0.35 : 0), z - 0.03 + e * Math.sin(q)); add(P, "cotton", g); }
  lathe(P, "cup", [x + 0.11, t, z - 0.04], [[0.001, 0], [0.025, 0], [0.035, 0.085], [0.0375, 0.088], [0.033, 0.088], [0.024, 0.01], [0.001, 0.01]]);
  for (let i = 0; i < 3; i++) { const g = new THREE.CapsuleGeometry(0.0115, 0.04, 6, 14); g.rotateZ(HP); g.rotateY(0.3 + i * 0.25); g.translate(x + 0.005 + i * 0.012, t + 0.0125, z + 0.022 + i * 0.028); add(P, "cotton", g); }
  { const g = new THREE.CylinderGeometry(0.0045, 0.0045, 0.13, 10); g.rotateX(HP); g.rotateY(0.5); g.translate(x - 0.1, t + 0.006, z + 0.06); add(P, "steel", g); } return P;
};
const lampParts = (): Parts => {     // lamp space: the light looks along -y; the arm comes from above
  const P: Parts = {}; lathe(P, "shell", [0, 0, 0], [[0.142, -0.012], [0.147, 0], [0.135, 0.045], [0.08, 0.085], [0.03, 0.1], [0.001, 0.1]], 44); const g = new THREE.TorusGeometry(0.142, 0.011, 10, 48); g.rotateX(HP); g.translate(0, -0.006, 0); add(P, "brass", g); cyl(P, "brass", [0, 0.09, 0], 0.03, 0.022, 0.05, 20);
  const d = new THREE.CylinderGeometry(0.128, 0.128, 0.01, 40); d.translate(0, 0.002, 0); add(P, "bulb", d); tube(P, "steel", [[-0.146, 0.01, 0], [-0.185, 0.01, 0], [-0.2, -0.03, 0], [-0.2, -0.08, 0]], 0.0085); return P;
};
const LAMP_R: V3 = [0.62, 0.12, 0];
const lampArm = (): Parts => { const P: Parts = {}, [x, y, z] = DENT.lamp, up = new THREE.Vector3(0, 0.13, 0).applyEuler(new THREE.Euler(-LAMP_R[0], LAMP_R[1], 0, "YXZ")); cyl(P, "shell", [x + 0.12, DENT.h - 0.05, z - 0.12], 0.09, 0.09, 0.055, 28); tube(P, "steel", [[x + 0.12, DENT.h - 0.04, z - 0.12], [x + 0.12, y + 0.42, z - 0.12], [x + 0.08, y + 0.28, z - 0.13], [x + up.x, y + up.y, z + up.z]], 0.014, 40); return P; };
const standParts = (): Parts => { const P: Parts = {}, [x, y, z] = DENT.bagHook; cyl(P, "wood", [x, 0, z - 0.1], 0.17, 0.15, 0.03, 32); cyl(P, "wood", [x, 0.025, z - 0.1], 0.02, 0.017, y + 0.12, 16); lathe(P, "wood", [x, y + 0.14, z - 0.1], [[0.001, 0], [0.024, 0], [0.032, 0.025], [0.02, 0.05], [0.001, 0.056]]); for (const a of [0, 1, 2]) { const q = a * (TAU / 3); tube(P, "brass", [[x + 0.01 * Math.sin(q), y + 0.03, z - 0.1 + 0.01 * Math.cos(q)], [x + 0.05 * Math.sin(q), y + 0.0, z - 0.1 + 0.05 * Math.cos(q)], [x + 0.1 * Math.sin(q), y + 0.045, z - 0.1 + 0.1 * Math.cos(q)]], 0.0075); } return P; };
const sillPlant = (): Parts => { const P: Parts = {}, c: V3 = [-0.53, DENT.window.y[0] + 0.004, DENT.z[0] + 0.045]; lathe(P, "pot", c, [[0.001, 0], [0.042, 0], [0.054, 0.085], [0.06, 0.087], [0.06, 0.105], [0.05, 0.105], [0.046, 0.09], [0.001, 0.09]]); for (let i = 0; i < 11; i++) frond(P, i % 3 ? "leaf" : "leaf2", [c[0] + 0.02 * Math.cos(i * 2.4), c[1] + 0.085, c[2] + 0.015 * Math.sin(i * 2.4)], 0.2 + (i * 0.28), 0.15 + 0.07 * ((i * 7) % 5) / 4, 0.042, 0.35 + 0.1 * (i % 4)); return P; };
const mats = () => memo("v18dent:mats", () => ({
  wall: std("#a8cfc0", 0.9), wallC: std("#c9b491", 0.92), tiles: std("#ffffff", 0.35, 0, { map: tilesTex() }), rail: std("#4f8f80", 0.5), skirt: std("#4f8f80", 0.6), floor: std("#d2cdc4", 0.55, 0, { map: floorTex() }), floorC: std("#8d7355", 0.75), ceil: std("#dfe3d8", 0.95), white: std("#ece8dc", 0.55), wood: std("#7a5234", 0.6), blind: std("#e9e0c8", 0.6, 0, { side: THREE.DoubleSide }),
  door: std("#5c9b8b", 0.5), glass: std("#cfe6e2", 0.08, 0, { transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }), brass: std("#d9a945", 0.3, 0.35, { emissive: new THREE.Color("#7a4c08"), emissiveIntensity: 0.35 }), steel: std("#c3c9c9", 0.3, 0.25), shell: std("#efe9da", 0.4), pad: std("#d49a3c", 0.55), cloth: std("#8fc6d6", 0.9), jar: std("#d8ecec", 0.1, 0, { transparent: true, opacity: 0.45, depthWrite: false }), cotton: std("#fffdf6", 1, 0, { emissive: new THREE.Color("#fff8ee"), emissiveIntensity: 0.3 }), cup: std("#e8744f", 0.7, 0, { side: THREE.DoubleSide }), bulb: new THREE.MeshStandardMaterial({ color: "#fff6df", emissive: new THREE.Color("#fff0c8"), emissiveIntensity: 3.6 }), pot: std("#d2683c", 0.7), leaf: std("#4f8a4a", 0.7, 0, { side: THREE.DoubleSide }), leaf2: std("#78a955", 0.7, 0, { side: THREE.DoubleSide }),
  houseA: std("#c98d6c", 0.9), houseB: std("#d9bd8d", 0.9), roof: std("#7c4a3c", 0.9),
} as Record<string, THREE.Material>));

const Clock18: React.FC<{ h: number; spin: number }> = ({ h, spin }) => {
  const r = DENT.clock.r, hr = -(h / 12) * TAU, mn = -(h % 1) * TAU, ink = M("hand", () => std(INK, 0.6)), red = M("handR", () => std("#c8402c", 0.6)), q = Math.round(spin * 10);
  return (<group position={DENT.clock.at}>
    <mesh layers={NOINK} castShadow receiveShadow position={[0, 0, 0.018]} rotation={[HP, 0, 0]} material={M("rim", () => std("#d8683f", 0.4))} geometry={G("rim", () => new THREE.CylinderGeometry(r * 1.14, r * 1.18, 0.056, 56))} />
    <mesh layers={NOINK} receiveShadow position={[0, 0, 0.0505]} material={M("dial", () => std("#ffffff", 0.7, 0, { map: dialTex(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, emissive: new THREE.Color("#fff3dc"), emissiveIntensity: 0.18 }))} geometry={G("dial", () => new THREE.CircleGeometry(r, 56))} />
    {q > 0 ? <mesh layers={NOINK} position={[0, 0, 0.056]} rotation={[0, 0, mn]} renderOrder={2} material={M(`fan${q}`, () => new THREE.MeshBasicMaterial({ color: "#5a3a2c", transparent: true, opacity: 0.035 * q, depthWrite: false }))} geometry={G("fan", () => new THREE.CircleGeometry(r * 0.84, 40, HP, 1.5))} /> : null}
    <group rotation={[0, 0, hr]}><mesh layers={NOINK} castShadow position={[0, r * 0.22, 0.062]} material={ink} geometry={G("hh", () => new THREE.BoxGeometry(0.019, r * 0.62, 0.006))} /></group>
    <group rotation={[0, 0, mn]}><mesh layers={NOINK} castShadow position={[0, r * 0.36, 0.072]} material={ink} geometry={G("mh", () => new THREE.BoxGeometry(0.012, r * 0.94, 0.006))} /></group>
    <mesh layers={NOINK} position={[0, 0, 0.074]} rotation={[HP, 0, 0]} material={red} geometry={G("pin", () => new THREE.CylinderGeometry(0.016, 0.016, 0.016, 20))} />
  </group>);
};

export type DentistRoomProps = { f: number; target?: V3; size?: number; clock?: number; day?: number; spin?: number; fillI?: number; bag?: boolean; tray?: boolean; door?: number };
export const DentistRoom: React.FC<DentistRoomProps> = ({ f, target = [0.1, 1.0, -0.7], size = 2.6, clock, day = 1, spin = 0, fillI, bag = true, tray = true, door = 1 }) => {
  const m = mats(), d = clamp01(day), h = clock ?? 9 + 8 * d, ev = ss(0.45, 1, d), sky = useMemo(() => new THREE.MeshBasicMaterial({ map: skyTex() }), []), sun = useMemo(() => new THREE.MeshBasicMaterial({ map: sunTex(), transparent: true, depthWrite: false }), []), lit = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5b6a78", roughness: 0.3 }), []);
  const mix3 = (a: string, b: string, c: string) => (d < 0.5 ? mixHex(a, b, d * 2) : mixHex(b, c, d * 2 - 1));
  sky.color.set(mix3("#b9dcf2", "#7fc0ee", "#ff9d52")).multiplyScalar(lerp(1.15, 1.35, ev)); sun.color.set(mixHex("#fff6dc", "#ffd08a", ev)).multiplyScalar(lerp(1.2, 2.6, ev)); lit.emissive.set("#ffc163"); lit.emissiveIntensity = 2.2 * ss(0.7, 0.95, d);
  const w = DENT.window, z0 = DENT.z[0], all = Object.keys(m), wallKeys = ["wall", "wallC", "ceil", "glass", "tiles", "houseA", "houseB", "roof"], u = d;
  return (<>
    <LookRig background keyColor={mix3("#e6f1ff", "#fff6e6", "#ffbd80")} keyI={lerp(2.0, 2.5, ev)} sunWorld={[lerp(0.75, -0.95, u), lerp(0.75, 0.62, u) + 0.35 * Math.sin(Math.PI * u), 0.95]} fillI={fillI ?? 0.7} sky={mix3("#dfeeff", "#eef4f2", "#ffdcc0")} ground="#7d766a" bg="#cfe0da" fog={undefined} target={target} shadowSize={size} />
    <pointLight position={[DENT.lamp[0] - 0.05, DENT.lamp[1] - 0.12, DENT.lamp[2] + 0.12]} color="#fff0cc" intensity={1.5} distance={3.2} decay={1.8} />
    <pointLight position={[(w.x[0] + w.x[1]) / 2, 1.75, z0 + 0.35]} color="#ff9a4a" intensity={1.8 * ev} distance={2.8} decay={1.6} />
    <pointLight position={[0, 2.35, 2.3]} color="#ffdcae" intensity={0.9} distance={3.4} decay={1.5} />
    <PartsB id="v18dentShell" build={shell} mats={m} noCast={wallKeys} />
    <PartsB id="v18dentOut" build={outside} mats={{ ...m, lit }} noCast={all.concat("lit")} />
    <mesh layers={NOINK} position={[-1.3, 2.2, z0 - 6]} material={sky} geometry={G("sky", () => new THREE.PlaneGeometry(14, 8))} />
    <mesh layers={NOINK} position={[lerp(-2.0, -1.55, u), lerp(3.4, 2.3, u) + 0.9 * Math.sin(Math.PI * u), z0 - 5.4]} material={sun} geometry={G("sun", () => new THREE.PlaneGeometry(1.5, 1.5))} />
    <mesh layers={NOINK} receiveShadow position={[0.86, 1.8, z0 + 0.012]} material={M("poster", () => std("#ffffff", 0.85, 0, { map: posterTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))} geometry={G("poster", () => new THREE.PlaneGeometry(0.5, 0.6875))} />
    <PartsB id="v18dentPosterF" mats={m} build={() => { const P: Parts = {}, a: R2 = [0.61, 1.11], b: R2 = [1.456, 2.144]; for (const x of a) box(P, "wood", [x - 0.014, x + 0.014], [b[0] - 0.014, b[1] + 0.014], [z0 - 0.01, z0 + 0.024]); for (const y of b) box(P, "wood", [a[0] + 0.01, a[1] - 0.01], [y - 0.013, y + 0.013], [z0 - 0.01, z0 + 0.021]); return P; }} />
    <Clock18 h={h} spin={spin} />
    <PartsB id="v18dentPlant" build={sillPlant} mats={m} />
    <PartsB id="v18dentStand" build={standParts} mats={m} />
    {bag ? <MailBag matrix={mtx(DENT.bagHook.map((v, i) => v + [0, 0.012, 0.016][i]) as V3, [0, 0.12, 0.012 * Math.sin(f / 19)])} /> : null}
    <group matrixAutoUpdate={false} matrix={chairLocal()}><PartsB id="v18dentChair" build={chairParts} mats={m} /></group>
    {tray ? <PartsB id="v18dentTray" build={trayParts} mats={m} noCast={["jar"]} /> : null}
    <PartsB id="v18dentArm" build={lampArm} mats={m} />
    <group position={DENT.lamp} rotation={new THREE.Euler(-LAMP_R[0], LAMP_R[1], 0, "YXZ")}><PartsB id="v18dentLamp" build={lampParts} mats={m} noCast={["bulb"]} noShadow={["bulb"]} /></group>
    <group position={[DENT.door.x[0] + 0.018, 0, DENT.door.z[0] + 0.03]} rotation={[0, 1.66 * clamp01(door), 0]}><PartsB id="v18dentLeaf" build={doorLeaf} mats={m} noCast={["glass"]} /></group>
  </>);
};

// ================================================================ the mail
const envTex = (i: number) => canvasTex(`v18env${i}`, 320, 208, (g) => {
  g.clearRect(0, 0, 320, 208); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  if (i === 0) { g.beginPath(); g.moveTo(14, 14); g.lineTo(160, 118); g.lineTo(306, 14); g.stroke(); return; }        // the back: a flap
  if (i === 2) for (let k = 0; k < 16; k++) for (const y of [0, 190]) { g.fillStyle = k % 2 ? "#c8402c" : "#3f6fae"; g.beginPath(); g.moveTo(k * 20 + 6, y); g.lineTo(k * 20 + 20, y); g.lineTo(k * 20 + 14, y + 18); g.lineTo(k * 20, y + 18); g.fill(); }
  g.fillStyle = i === 2 ? "#e8a33a" : "#c8402c"; g.fillRect(246, 28, 48, 56); g.strokeStyle = "rgba(43,30,24,.75)"; g.lineWidth = 8; for (const [y, w] of [[104, 120], [130, 150], [156, 96]] as R2[]) { g.beginPath(); g.moveTo(44, y); g.lineTo(44 + w, y); g.stroke(); }
});
/** a letter 0.2 x 0.13 m, its face toward +z; kind 0 = the flap side, 1 = address and stamp, 2 = airmail */
export const Letter: React.FC<{ matrix: THREE.Matrix4; kind?: 0 | 1 | 2; color?: string; seed?: number }> = ({ matrix, kind = 0, color = "#fbf3df", seed = 3 }) => (<>
  <Toon geo={tbox(0.2, 0.13, 0.008, 0.003)} color={color} matrix={matrix} hull={0.62} seed={seed} tint={0.2} gain={1} />
  <group matrixAutoUpdate={false} matrix={matrix}><mesh layers={NOINK} position={[0, 0, 0.0048]} renderOrder={3} geometry={G("env", () => new THREE.PlaneGeometry(0.196, 0.127))} material={M(`env${kind}`, () => new THREE.MeshBasicMaterial({ map: envTex(kind), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))} /></group>
</>);
// (three drops the caps of an extrusion without a bevel here: every ExtrudeGeometry in this file has a 1 mm one)
const BAG_L: [number, number, number, number, 0 | 1 | 2, string][] = [[-0.115, 0.075, -0.034, 0.22, 1, "#f6e7c8"], [0.02, 0.1, -0.05, -0.1, 0, "#fbf3df"], [0.12, 0.066, -0.018, -0.34, 2, "#fffaf0"], [-0.055, 0.05, -0.002, -0.16, 0, "#fffaf0"], [0.075, 0.056, 0.014, 0.14, 1, "#f3d9b0"], [-0.1, 0.022, 0.03, 0.3, 2, "#fbf3df"], [0.03, 0.022, 0.046, -0.24, 0, "#f6e7c8"]];
/** the mailman's stuffed leather bag; origin = the hook, the strap goes down 0.36 m to a body 0.38 wide, 0.27 high; its front looks along +z */
export const MailBag: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => {
  const on = (p: V3, r: V3 = [0, 0, 0]) => matrix.clone().multiply(mtx(p, r)), y = -0.37, L = "#a0622f", Dk = "#7d4822";
  return (<>
    <Toon geo={tubePath("v18strap", [[-0.182, y - 0.06, 0], [-0.17, y + 0.07, 0], [-0.07, -0.09, 0], [0, 0, 0], [0.07, -0.09, 0], [0.17, y + 0.07, 0], [0.182, y - 0.06, 0]], 0.0115, 48)} color={Dk} matrix={on([0, 0, 0])} hull={0.8} seed={11} />
    <Toon geo={tbox(0.38, 0.2, 0.02, 0.009, 0.05, 6)} color={Dk} matrix={on([0, y - 0.05, -0.066], [-0.1, 0, 0])} hull={0.9} seed={12} />
    {BAG_L.map(([x, up, z, r, k, c], i) => <Letter key={i} matrix={on([x, y + up - 0.012, z], [-0.05, 0, r])} kind={k} color={c} seed={20 + i} />)}
    <Toon geo={sblob(0.195, 0.14, 0.082, 3.6, 0.06, 7, 36)} color={L} matrix={on([0, y - 0.15, 0.006])} seed={13} />
    <Toon geo={tbox(0.375, 0.034, 0.03, 0.013, 0.05, 5)} color={Dk} matrix={on([0, y - 0.045, 0.072])} hull={0.8} seed={14} />
    <Letter matrix={on([0, y - 0.155, 0.1005], [0, 0, 0])} kind={0} seed={15} />
  </>);
};
/** his uniform cap; origin = the middle of the brim, the visor toward +z; the badge is a plain envelope */
export const MailCap: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => {
  const on = (p: V3, r: V3 = [0, 0, 0], s: number | V3 = 1) => matrix.clone().multiply(mtx(p, r, s)), C = "#587aa6", N = "#2f4262";
  return (<>
    <Toon geo={tbox(0.25, 0.018, 0.13, 0.008, 0.05, 35)} color={N} matrix={on([0, 0.012, 0.18], [0.2, 0, 0])} seed={31} />
    <Toon geo={sblob(0.158, 0.05, 0.16, 2.4, 0.03, 32, 32)} color={N} matrix={on([0, 0.032, 0])} seed={32} />
    <Toon geo={sblob(0.184, 0.058, 0.186, 2.5, 0.06, 33, 32)} color={C} matrix={on([0, 0.098, -0.006], [-0.14, 0, 0])} seed={33} />
    <Letter matrix={on([0, 0.083, 0.182], [-0.12, 0, 0], 0.42)} kind={0} seed={34} />
  </>);
};

// ================================================================ the mailman's face: the same head once more, one cheek swollen, eyes that can look anywhere
const HR = DIM.headR, U = (FACE_R / HR[0]) * 42, PX = HR[0] / 42;     // the canvas of cast/face.ts: half-size in "sheet px", metres per px
const swollen = () => geo("v18:mailHead", () => {
  const src = geo<THREE.BufferGeometry>("you:headRetro", () => new THREE.SphereGeometry(1, 72, 54).scale(...HR) as THREE.BufferGeometry), g = src.clone(), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = x / HR[0], b = y / HR[1], c = z / HR[2], q = Math.exp(-((a + 0.74) ** 2) / 0.12 - ((b + 0.4) ** 2) / 0.075) * ss(-0.35, 0.35, c); p.setXYZ(i, x - 0.082 * q, y - 0.008 * q, z + 0.036 * q); }
  g.deleteAttribute("normal"); g.computeVertexNormals(); return lumpy(g, 0, 1, 0);
});
type Look = { x: number; y: number; blink: number; open: number };
const drawMail = (g: CanvasRenderingContext2D, skin: string, L: Look) => {
  let n = 3; const sd = () => (n += 1.37) * 7.1, ln = (p: Pt[], w: number, t: [number, number] = [0.25, 0.3], c = INK) => stroke(g, p, { w, seed: sd(), taper: t, color: c, wob: 0.4, smooth: true, tip: 0.14, jit: 0.2 });
  halftone(g, blob(-29, 15, 13, 11, { seed: sd(), wob: 0.08, n: 40 }), { step: 2.7, rMax: 1.25, t0: -4, t1: 1, color: "#e2604a" }); halftone(g, blob(28, 12, 7.5, 6, { seed: sd(), wob: 0.08, n: 40 }), { step: 2.7, rMax: 0.85, t0: -4, t1: 1, color: "#e2704f" });
  for (const s of [-1, 1]) for (const [x, y] of [[22, 7], [27, 10], [32, 6]]) dab(g, s * x + 1, y, 0.9, 0.8, "#a0603e", sd());
  // eyes: big whites, a pupil that travels, sad lids
  for (const s of [-1, 1]) {
    const k = s < 0 ? 1 : 0.94, x = s < 0 ? -16.5 : 17.5, y = -2.5, W = blob(x, y, 12.6 * k, 12.6 * k, { nTop: 1.8, nBot: 2.3, wob: 0.05, seed: sd(), n: 60 });
    if (L.blink > 0.75) { ln(arcPts(x, y - 1, 11 * k, 8 * k, Math.PI * 0.14, Math.PI * 0.86, 16), 3.4); continue; }
    fill(g, W, "#fffaf0"); bclip(g, W, () => { dab(g, x + L.x * k, y + L.y * k, 5.6 * k, 6.5 * k, INK, sd()); dab(g, x + L.x * k - 1.8, y + L.y * k - 2.4, 1.5, 1.7, "#fffaf0", sd()); });
    const top = L.blink > 0.25 ? 1 : -7.6, inn = -s, lid: Pt[] = [[x - inn * 15, y + top + 3.4], [x, y + top - 0.6], [x + inn * 15, y + top - 3.4]];          // the outer corner hangs
    bclip(g, W, () => fill(g, [[lid[0][0], y - 30], ...lid, [lid[2][0], y - 30]] as Pt[], mixHex(skin, "#c98a68", 0.28)));
    outline(g, W, { w: 1.9, seed: sd(), heavy: Math.PI * 0.7, k: 0.5, color: INK }); bclip(g, W, () => ln(lid, 2.2, [0.05, 0.05]));
    ln(arcPts(x, y + 11.5 * k, 9 * k, 8 * k, Math.PI * 0.2, Math.PI * 0.8, 14), 1.7, [0.35, 0.45], "#8a5238");                                                // a tired bag
    ln([[x - inn * 13, y - 11.5], [x - inn * 3, y - 16.2], [x + inn * 9, y - 20]], 4.4, inn > 0 ? [0.55, 0.15] : [0.15, 0.55]);                                   // the brow: up in the middle
  }
  // the mouth, wide open
  const x = 1.5, y = 33.5, w = 41, h = 31 * L.open, Q = wobble(roundPoly([[x - w * 0.46, y - h * 0.4], [x - w * 0.12, y - h * 0.5], [x + w * 0.44, y - h * 0.44], [x + w * 0.46, y + h * 0.22], [x + w * 0.2, y + h * 0.5], [x - w * 0.24, y + h * 0.5], [x - w * 0.47, y + h * 0.24]], [8, 10, 8, 9, 9, 9, 9], 1.5), 0.7, 5);
  fill(g, Q, "#6b2020"); bclip(g, Q, () => { dab(g, x, y + 2, w * 0.24, h * 0.24, "#451212", 9); dab(g, x + 1, y + h * 0.5, w * 0.34, h * 0.24, "#e0705e", 3); });
  outline(g, Q, { w: 3.8, seed: 8, heavy: Math.PI * 0.7, k: 0.5, color: INK });
};
const MailFace: React.FC<{ s: YouSpec; m: THREE.Matrix4; chest: THREE.Vector3; look: Look }> = ({ s, m, chest, look }) => {
  const st = useContext(StageCtx), { gl } = useThree(), K = s.height ?? 1, mt = useMemo(() => { const h = makeToon({ head: true }); h.polygonOffset = true; h.polygonOffsetFactor = -1; h.polygonOffsetUnits = -4; return { h, hull: makeHull() }; }, []);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920, pxS = H / 1920, u = mt.h.uniforms, M4 = m.clone().multiply(mtx([0, DIM.headC, 0])), c = new THREE.Vector3().setFromMatrixPosition(M4);
  const px = st ? ((2 * FACE_R * K) / Math.max(0.05, c.distanceTo(new THREE.Vector3(...st.cam.pos)))) * 960 / Math.tan((st.cam.fov * D) / 2) : 400, res = px > 520 ? 2048 : 1024, q = (v: number, k: number) => Math.round(v * k) / k;
  const L: Look = { x: q(look.x, 4), y: q(look.y, 4), blink: look.blink < 0.25 ? 0 : look.blink < 0.75 ? 0.5 : 1, open: q(look.open, 20) };
  const tex = canvasTexture(`v18mail|${L.x}|${L.y}|${L.blink}|${L.open}|${s.skin}`, res, res, res / (2 * U), st?.f ?? 0, (g) => { g.translate(U, U); drawMail(g, s.skin, L); }); if (!tex.premultiplyAlpha) { tex.premultiplyAlpha = true; tex.needsUpdate = true; }
  setToon(mt.h, { color: s.skin, gain: 1, tint: 0.25, rMax: 0.74, seed: 0.3, screen: printScreen(st, W, H, chest, 3.6), off: { w: 0.021 * K, min: 2.4, max: 12, push: 0.045 * K } });
  (u.uRad.value as THREE.Vector3).set(...HR); (u.uHair.value as THREE.Color).set(mixHex(s.hair, s.skin, 0.35)); (u.uHairShade.value as THREE.Color).set(s.hairDots); u.uHairOn.value = 1; u.uLineW.value = 0.0084 * K; (u.uLinePx.value as THREE.Vector2).set(1.2 * pxS, 4.5 * pxS); u.uFaceA.value = u.uFaceB.value = tex; u.uFaceMix.value = 0; u.uFaceR.value = FACE_R; u.uFaceOn.value = 1; u.uFaceT0.value = 0.05; u.uFaceRMax.value = 0.74;
  setHull(mt.hull, { res: [W, H], width: 0.0168 * K, pxMin: 1.5, pxMax: 9, pxScale: pxS, seed: 2.9, ink: untone(INK) });
  return <group matrixAutoUpdate={false} matrix={M4}><mesh geometry={swollen()} material={mt.h} castShadow receiveShadow layers={NOINK} frustumCulled={false} /><mesh geometry={swollen()} material={mt.hull} layers={NOINK} renderOrder={2} frustumCulled={false} /></group>;
};

// ================================================================ the mailman in the chair
const KM = MAILMAN.height ?? 1;
/** the still pose (person space of DENT.chair.at, rotationY = yaw) */
const RECLINE: PoseDef = { root: [0, (DENT.chair.seat + 0.135) / KM - DIM.pelvisY, 0], pelvis: [-40, 0, 0], spine: [2, 0, 0], neck: [14, 0, 0], head: [10, 0, 0], hipL: [-47, 0, 7], knL: 42, ftL: -4, hipR: [-47, 0, -7], knR: 45, ftR: -4 };
/** his Act at the frame f (needed by <Dentist18>, and to hang something on him) */
export const mailmanAct = (f: number, turn = 0): Act => ({ pose: liveOn({ ...RECLINE, hipL: [-47 + 1.6 * Math.sin(f / 7), 0, 7], ftL: -4 + 7 * Math.sin(f / 5), ftR: -4 + 6 * Math.sin(f / 5 + 2) }, f, 0.5), t: tt(f), position: DENT.chair.at, rotationY: DENT.chair.yaw, look: [8 + 7 * turn, 0, 2], expr: "scream", blink: 0 });
const headM = (f: number, turn: number) => youMats(placed(MAILMAN, mailmanAct(f, turn))).head;
const inHead = (m: THREE.Matrix4, p: V3): V3 => new THREE.Vector3(p[0], DIM.headC + p[1], p[2]).applyMatrix4(m).toArray() as V3;
/** when does he look at us: 0 at the lamp, 1 at the camera */
const glanceAt = (f: number) => ss(10, 19, f);
/** the middle of his open mouth in the world */
export const mouthW = (f: number, glance = glanceAt(f)): V3 => inHead(headM(f, glance), [0.004, -0.13, 0.168]);
const WAVE = (f: number, k: number) => { const b = (i: number) => (0.5 - 0.5 * Math.cos((f - i * 2.1) / 2.6)) * k, q = (sp: number, i: number): V3 => [sp, 6 + 52 * b(i), 8 + 40 * b(i)]; return handPose({ index: q(9, 0), middle: q(2, 1), ring: q(-5, 2), pinky: q(-13, 3), thumb: [0.075, 0.02, 0.075] }); };
/** f = the frames of his own little scene. glance 0..1 = his eyes on the camera (default: from frame 10 to 19), wave 0..1 = the fingers (default: after the glance), blink 0..1, cap = the cap on his knees */
export const MailmanInChair: React.FC<{ f: number; glance?: number; wave?: number; blink?: number; cap?: boolean; seed?: number }> = ({ f, glance = glanceAt(f), wave = ss(20, 28, f), blink, cap = true, seed = 18 }) => {
  const st = useStage(), g = clamp01(glance), a = mailmanAct(f, g), P = (p: V3) => toW(a, p, KM), dir = (p: V3): V3 => toW({ position: [0, 0, 0], rotationY: a.rotationY }, p), m = headM(f, g);
  const sp = youMats(placed(MAILMAN, a)).spine, bl = blink ?? (Math.abs(((f + 24) % 74) - 38) < 1.6 ? 1 : 0), lift = 0.03 * wave;
  const hands: FH[] = [
    { side: -1, wrist: P([-0.33, 0.93 + lift, 0.09]), dir: dir([-0.12, 1, 0.05 + 0.1 * Math.sin(f / 9)]), palm: dir([0.45, 0, 1]), pose: WAVE(f, wave), pole: [-0.7, -0.9, -0.1], s: 1.16 },
    { side: 1, wrist: P([0.32, 0.765, 0.075]), dir: dir([0, -0.22, 1]), palm: dir([0, -1, -0.2]), pose: handPose({ index: [6, 34, 44], middle: [1, 36, 46], ring: [-5, 38, 48], pinky: [-11, 40, 50], thumb: [0.082, 0.03, 0.062] }), pole: [0.9, -0.1, -0.7], s: 1.14 }];
  // where the camera is, seen from his head: the pupils go there
  const c = new THREE.Vector3(...st.cam.pos).applyMatrix4(m.clone().invert()).sub(new THREE.Vector3(0, DIM.headC, 0)), yaw = Math.atan2(c.x, c.z), pit = Math.atan2(c.y, Math.hypot(c.x, c.z)), cl = (x: number, r: number) => Math.max(-r, Math.min(r, x));
  const look: Look = { x: lerp(-5.2, cl(yaw * 15, 7.4), g), y: lerp(-5, cl(-pit * 13, 5) + 1, g), blink: bl, open: 1 + 0.05 * Math.sin(f / 4) * wave };
  /** a roll lying on the face plane: c = its middle, deg = where its free end points (0 = his left, 90 = up), out = how far that end stands off the face */
  const roll = (key: string, c: R2, deg: number, out: number, L = 0.056, R = 0.0135) => { const e = deg * D, Y = new THREE.Vector3(Math.cos(e), Math.sin(e), out).normalize(), Z = new THREE.Vector3(0, 0, 1).addScaledVector(Y, -Y.z).normalize(), X = new THREE.Vector3().crossVectors(Y, Z), mm = m.clone().multiply(new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(c[0], DIM.headC + c[1], 0.174));
    return <React.Fragment key={key}><Toon geo={taper(R, R * 1.04, L, 0.09, 7, 0.45)} color="#fffdf6" matrix={mm.clone().multiply(mtx([0, L / 2, 0]))} hull={0.75} tint={0.1} gain={1.03} seed={41} shadows={false} /><Toon geo={sblob(0.0055, 0.0022, 0.0055, 2, 0, 9, 14)} color="#b9c6cc" matrix={mm.clone().multiply(mtx([0, L / 2 + R * 0.45, 0]))} hull={0} seed={42} shadows={false} /></React.Fragment>; };
  return (<>
    <Man s={MAILMAN} a={a} hands={hands} seed={seed} shadow={false} />
    <MailFace s={MAILMAN} m={m} chest={new THREE.Vector3().setFromMatrixPosition(m)} look={look} />
    {/* cotton: three rolls out of the swollen corner, two out of the other */}
    {roll("a", [-0.066, -0.106], 170, 0.3)}{roll("b", [-0.071, -0.1355], 180, 0.3)}{roll("c", [-0.062, -0.165], 189, 0.3)}{roll("d", [0.072, -0.12], 6, 0.3)}{roll("e", [0.068, -0.15], -6, 0.3)}
    {/* the uniform shirt and tie, over the plain front of the jacket */}
    <Toon geo={tbox(0.124, 0.41, 0.022, 0.009, 0.03, 4)} color="#e8eef6" matrix={sp.clone().multiply(mtx([0, 0.105, 0.1175], [-0.055, 0, 0]))} hull={0.7} seed={43} tint={0.25} gain={1} />
    <Toon geo={tbox(0.044, 0.032, 0.022, 0.009, 0.05, 4)} color="#2f4262" matrix={sp.clone().multiply(mtx([0, 0.296, 0.126]))} hull={0.6} seed={44} />
    <Toon geo={tbox(0.046, 0.25, 0.014, 0.006, 0.05, 5)} color="#2f4262" matrix={sp.clone().multiply(mtx([0, 0.155, 0.1335], [-0.04, 0, 0]))} hull={0.6} seed={45} />
    {cap ? <MailCap matrix={mtx(P([0.0, 0.748, 0.31]), [0.06, a.rotationY * D, 0.05], 0.9)} /> : null}
  </>);
};

// ================================================================ the dentist
const PEN = pinchPose({ thumb: [0.108, 0.05, 0.037], index: [0.121, 0.046, 0.024], middle: [0.116, 0.053, 0.012], ring: [-2, 58, 70], pinky: [-7, 62, 74] });
/** a hand that holds a rod like a pen: the rod's end is at `T`, it goes from there toward `out`; len = from the end to the fingers;
 *  up = about from his elbow to his wrist (keep the forearm in the plane of the rod: <HandC> mirrors a left hand together with its forearm) */
const penHand = (T: V3, out: V3, side: 1 | -1, len: number, up: V3, s = 1.05): { h: FH; m: THREE.Matrix4 } => {
  const p = new THREE.Vector3(...out).normalize().negate(), u = new THREE.Vector3(...up), q = u.addScaledVector(p, -p.dot(u)).normalize(), X = p.clone().multiplyScalar(0.46).addScaledVector(q, 0.888), Y = p.clone().multiplyScalar(0.888).addScaledVector(q, -0.46), t = new THREE.Vector3(0.46, 0.888, 0);
  const h: FH = { side, wrist: T, dir: X.toArray() as V3, palm: Y.toArray() as V3, pose: PEN, pole: [side * 0.8, -0.8, 0.1], s }, R = handM(h).setPosition(0, 0, 0), g = new THREE.Vector3(0.116, 0.051, -0.026 * side).addScaledVector(t, len / s).applyMatrix4(R);
  h.wrist = [T[0] - g.x, T[1] - g.y, T[2] - g.z]; const ax = t.clone().applyMatrix4(R).normalize().negate(), x = new THREE.Vector3(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), z = x.clone().cross(ax); return { h, m: new THREE.Matrix4().makeBasis(x, ax, z).setPosition(...T) };
};
/** the little round mirror: origin = the end inside the mouth, the handle along +y */
export const DentalMirror: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (<>
  <Toon geo={tubePath("v18mir", [[0, 0.012, 0], [0, 0.12, 0], [0, 0.235, 0]], 0.0052, 12)} color="#c9d2d6" matrix={matrix} hull={0.45} seed={51} />
  <Toon geo={sblob(0.021, 0.021, 0.006, 2, 0, 52, 24)} color="#dff3fb" matrix={matrix.clone().multiply(mtx([0, 0, 0], [0, 0.5, 0]))} hull={0.6} seed={52} tint={0.05} gain={1.1} />
</>);
/** the front of the mask (its own space): a rounded block with room for the nose at the top */
const maskZ = (x: number, y: number) => { const n = 2.8, q = Math.max(0, 1 - Math.pow(Math.abs(x) / 0.138, n) - Math.pow(Math.abs(y) / 0.088, n)); return 0.07 * Math.pow(q, 1 / n) + Math.min(1, q * 5) * (0.012 * Math.max(0, 1 - Math.abs(x) / 0.1) + 0.05 * Math.exp(-((x / 0.05) ** 2) - ((y - 0.034) / 0.042) ** 2)); };
const maskGeo = () => geo("v18:mask", () => { const g = new THREE.SphereGeometry(1, 72, 48), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 2.8, k = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n), X = x * k * 0.138, Y = y * k * 0.088; p.setXYZ(i, X, Y, z > 0.02 ? maskZ(X, Y) : z * k * 0.07); } g.computeVertexNormals(); return lumpy(g, 0.0015, 12, 5); });
const pleat = (y: number): V3[] => [-0.1, -0.075, -0.05, -0.025, 0, 0.025, 0.05, 0.075, 0.1].map((x) => [x, y - 0.004 * (1 - Math.abs(x) * 9), maskZ(x, y) + 0.001]);
export const DOC: YouSpec = { ...DENTIST, glasses: undefined };
/** f = the same frames as the mailman's. She leans over him, a mask on her face; the mirror follows his mouth */
export const dentistAct = (f: number, glance?: number): { a: Act; hands: FH[]; mirror: THREE.Matrix4 } => {
  const mo = mouthW(f, glance), wig = 0.006 * Math.sin(f / 5), T: V3 = [mo[0] + 0.012 + wig, mo[1] + 0.004 + 0.004 * Math.sin(f / 3.7), mo[2] + 0.004], pen = penHand(T, [0.86, 0.12, 0.42], 1, 0.165, [-0.13, 0.11, 0.122]);
  const a: Act = { pose: liveOn({ hipL: [-12, 0, 5], hipR: [-12, 0, -5], knL: 8, knR: 8, pelvis: [5, 0, 0], spine: [11, -16, 0], neck: [6, 8, 0], head: [0, 8, 0], ground: true }, f + 40, 0.5), t: tt(f), position: DENT.dentist, rotationY: -58, look: [12, -14, 3], expr: "neutral", blink: Math.abs(((f + 50) % 83) - 41) < 1.5 ? 1 : 0 };
  return { a, mirror: pen.m, hands: [pen.h, { side: -1, wrist: [0.4, 1.06, -1.2], dir: [-0.8, 0.25, 0.1], palm: [0.1, -0.6, 0.8], pose: HAND.relaxed, pole: [-0.6, -0.8, -0.4], s: 1.05 }] };
};
export const Dentist18: React.FC<{ f: number; glance?: number; seed?: number }> = ({ f, glance, seed = 22 }) => {
  const { a, hands, mirror } = dentistAct(f, glance), m = youMats(placed(DOC, withHands(DOC, a, hands))).head, on = (p: V3, r: V3 = [0, 0, 0]) => m.clone().multiply(mtx([p[0], DIM.headC + p[1], p[2]], r));
  return (<>
    <Man s={DOC} a={a} hands={hands} seed={seed} />
    <Toon geo={maskGeo()} color="#8fd0dd" matrix={on([0.002, -0.108, 0.13], [0.06, 0, 0])} seed={61} tint={0.2} />
    {[-0.044, -0.014].map((y, i) => <Toon key={i} geo={tubePath(`v18pleat${i}`, pleat(y), 0.0032, 32)} color="#4f93a3" matrix={on([0.002, -0.108, 0.13], [0.06, 0, 0])} hull={0} seed={62} shadows={false} />)}
    {[-1, 1].flatMap((s) => [0, 1].map((i) => <Toon key={`${s}${i}`} geo={tubePath(`v18loop${s}${i}`, [[s * 0.128, i ? -0.158 : -0.07, 0.13], [s * 0.163, i ? -0.125 : -0.056, 0.07], [s * 0.176, i ? -0.09 : -0.035, 0.0]], 0.0042, 16)} color="#fffdf6" matrix={on([0, 0, 0])} hull={0.35} seed={63} shadows={false} />))}
    <DentalMirror matrix={mirror} />
  </>);
};
