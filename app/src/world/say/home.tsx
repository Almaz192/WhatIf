// What If 16 "Everything You Said Came True" (agent W): HOME16, the hero's house on a rainy day: one tall living room with the kitchen under a gallery. Metres, y up, floor y = 0.
//   room       x -3.6..3.2, z -3.6..4.0, height 5.4; the front wall z = 4.0 is there only with `front`      window  right wall x = 3.2, z -0.6..1.6, y 0.55..2.9, one wide clear pane in the middle
//   door       back wall, x 2.0..2.95, hinge on the right, opens INTO the room; behind it a porch, the lawn   car     on the back wall over the couch, nose up (WallCarFrame)
//   kitchen    x -3.6..-1.5 under the gallery (underside 2.7); stairs along the left wall, z 0.46..3.6        outside ground y = -0.35: lawn, stone path, picket fence, street, houses, trees, grey sky
// <Home16 f target .../>        everything with light. Nothing here reads `f` except through `w` (rain): a pure, continuous function, negative numbers are fine.
// <WallCarFrame>...</WallCarFrame>   children live in CAR SPACE and stick to the wall: x+ = the driver's side (world -x), y+ = up through the roof (world +z), z+ = the nose (world +y), wheels on y = 0.
//                                Driver's seat, wheel and the open window: CAR16. World point of a car point: carToWorld(p).
// <CarCabin color hazard/>      the car itself (hollow: seats, dashboard, steering wheel; the driver's window is OPEN); the same model hangs on the wall, so one shot may start inside it and pull out.
// <HomeWindowOutside w/>        the same house seen from the street through the wet window (it brings its own light: do not add Home16)
// <Fork matrix/>                0.2 m, handle along +y, tines up, origin in the middle of the handle, the tines curve toward +z
import React from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LookRig } from "../../engine/rig";
import { HDRI, usePBR } from "../../engine/assets";
import { useStage } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { UNTONE_GLSL } from "../../engine/tone";
import { memo } from "../util";
import { Inst, rng, setInst, V3 } from "../usb/kitB";
import { Parts, PartsB, add, box, canvasTex, clamp01, cyl, glow, lerp, plane, rbox, ss, std } from "../death/kitB";
import { BackTrees, TreeI, Sp } from "../ten/backdropTrees";
import { Car } from "../last/cars";
import { Rain } from "../luck/rainA";
import { mtx } from "../vault/props";
import { Couch } from "../midnight/loot";
import { Umbrella } from "../stop/rainStreetA";

type R2 = [number, number];
const TAU = Math.PI * 2, G = -0.35;                      // G = the ground outside

export const HOME = {
  x0: -3.6, x1: 3.2, z0: -3.6, z1: 4.0, h: 5.4, ground: G,
  /** the opening; the glass stands at x = 3.335; `pane` = the wide middle pane without any bar between y 0.6 and 2.34 */
  win: { x: 3.2, glass: 3.335, z: [-0.6, 1.6] as R2, y: [0.55, 2.9] as R2, pane: [-0.02, 1.02] as R2, bar: 2.36 },
  sill: { x: [2.9, 3.3] as R2, y: 0.55, z: [-0.74, 1.74] as R2 },
  door: { x: [2.0, 2.95] as R2, h: 2.1, z: -3.6, hinge: 2.941, porch: [2.45, -0.02, -4.5] as V3, step: [2.45, -0.19, -5.4] as V3 },
  shelf: { x: [1.6, 3.0] as R2, y: 2.45, z: [-3.6, -3.34] as R2 },
  couch: { at: [0.3, 0, -1.9] as V3, seatY: 0.515, seatZ: -1.8, x: [-0.78, 1.38] as R2, z: [-2.36, -1.45] as R2 },
  table: { at: [-2.3, 0, -0.9] as V3, w: 1.3, d: 0.8, top: 0.75, plate: [-2.3, 0.752, -1.02] as V3 },
  lamp: { table: [-2.3, 2.24, -0.9] as V3, floor: [-1.15, 1.52, -2.25] as V3, globe: [1.35, 4.17, -0.7] as V3 },
  coffee: { at: [0.0, 0, -0.85] as V3, r: 0.4, top: 0.44 },
  rug: { at: [1.7, 0.006, 0.5] as V3, w: 2.4, d: 2.6 },
  gallery: { x: -1.46, z: 0.46, under: 2.7, top: 2.912 },
  stairs: { x: [-3.6, -2.76] as R2, z: [0.46, 3.6] as R2 },
  car: { at: [0.35, 2.725, -3.6] as V3, y: [0.55, 4.9] as R2, x: [-0.63, 1.33] as R2, zMax: -2.04 },
  hero: { window: [2.35, 0, 0.5] as V3, phone: [-1.0, 0, 1.0] as V3 },
  mom: [1.9, 0, -1.7] as V3,
  horse: { chestZ: -1.45, backZ: -3.3, x: -2.3 },
};
const H = HOME;

// ================================================================ small builders
const vtx = (P: Parts, k: string, pos: number[], uv?: number[]) => {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv ?? new Array((pos.length / 3) * 2).fill(0), 2)); g.computeVertexNormals(); add(P, k, g);
};
const quad = (P: Parts, k: string, a: V3, b: V3, c: V3, d: V3) => vtx(P, k, [...a, ...b, ...c, ...a, ...c, ...d], [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
/** a square bar from a to b, w across (about horizontal), h the other way */
const bar = (P: Parts, k: string, a: V3, b: V3, w: number, h: number, up: V3 = [0, 1, 0]) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), z = B.clone().sub(A), L = z.length(); z.normalize();
  const x = new THREE.Vector3(...up).cross(z).normalize(), y = z.clone().cross(x), g = new THREE.BoxGeometry(w, h, L);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(A.add(B).multiplyScalar(0.5))); add(P, k, g);
};
const ball = (P: Parts, k: string, c: V3, r: number | V3, seg = 16) => { const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))), s = typeof r === "number" ? [r, r, r] : r; g.scale(s[0], s[1], s[2]); g.translate(...c); add(P, k, g); };
const lathe = (P: Parts, k: string, c: V3, prof: R2[], seg = 28) => { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.translate(...c); add(P, k, g); };
/** build in local space, put it at m */
const at = (P: Parts, m: THREE.Matrix4, f: (Q: Parts) => void) => { const Q: Parts = {}; f(Q); for (const [k, gs] of Object.entries(Q)) for (const g of gs) { g.applyMatrix4(m); add(P, k, g); } };
/** one long arching leaf from `root` (yaw a, length L, width w): it rises by `up` and droops by `drop` */
const frond = (P: Parts, k: string, root: V3, a: number, L: number, w: number, up: number, drop: number) => {
  const N = 7, c = Math.cos(a), s = Math.sin(a), pos: number[] = [], pt = (i: number, e: number): V3 => {
    const t = i / N, r = L * t * (1 - 0.12 * t), y = up * t * (2 - t) - drop * t * t * t, q = e * w * Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * t)), 0.8) * 0.5, v = Math.abs(e) * 0.22 * Math.abs(q);
    const X = root[0] + c * r - s * q, Z = root[2] - s * r - c * q, inn = root[0] < H.x1 && root[2] > H.z0;      // a leaf never goes through a wall of the room: it presses against it
    return [inn ? Math.min(H.x1 - 0.02, Math.max(H.x0 + 0.015, X)) : X, root[1] + y + v, inn ? Math.min(H.z1 - 0.015, Math.max(H.z0 + 0.015, Z)) : Z];
  };
  for (let i = 0; i < N; i++) for (const e of [-1, 0]) { const p = pt(i, e), q = pt(i, e + 1), r = pt(i + 1, e + 1), o = pt(i + 1, e); pos.push(...p, ...q, ...r, ...p, ...r, ...o); }
  vtx(P, k, pos);
};
const bush = (P: Parts, k: string, c: V3, r: V3, seed: number) => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 2); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g); const q = rng(seed), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const m = 0.84 + 0.3 * q(); p.setXYZ(i, p.getX(i) * m, p.getY(i) * m, p.getZ(i) * m); } g.computeVertexNormals(); g.scale(...r); g.translate(...c); add(P, k, g);
};
const potPlant = (P: Parts, c: V3, pot: string, r: number, h: number, n: number, L: number, w: number, up: number, drop: number, seed: number, leaf = "leaf") => {
  lathe(P, pot, c, [[0.001, 0], [r * 0.72, 0], [r * 0.8, h * 0.08], [r, h * 0.9], [r * 1.08, h * 0.92], [r * 1.08, h], [r * 0.92, h], [r * 0.9, h * 0.86], [0.001, h * 0.86]]); const q = rng(seed);
  for (let i = 0; i < n; i++) { const k = 0.65 + 0.5 * q(); frond(P, i % 3 ? leaf : "leaf2", [c[0], c[1] + h * 0.84, c[2]], (i / n) * TAU * 2.618 + q(), L * k, w * (0.8 + 0.4 * q()), up * (0.7 + 0.7 * q()), drop * k); }
};
/** a hanging curtain across z0..z1 at x, gathered at the rod */
const drape = (P: Parts, k: string, x: number, z0: number, z1: number, y0: number, y1: number, folds: number, amp: number) => {
  const g = new THREE.PlaneGeometry(1, 1, folds * 10, 10), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, a = u * folds * TAU; p.setXYZ(i, x + amp * (1 - 0.35 * v) * (Math.sin(a) + 0.22 * Math.sin(2 * a + 3 * v)), y0 + (y1 - y0) * v, z0 + (z1 - z0) * u + 0.008 * Math.sin(a * 0.5 + 2 * v)); }
  g.computeVertexNormals(); add(P, k, g);
};
/** a framed picture on a wall: c = the wall point behind its centre, ry = the way it faces */
const frame = (P: Parts, c: V3, ry: number, w: number, h: number, art: number, wood = "woodD") => at(P, mtx(c, [0, ry, 0]), (Q) => {
  const b = 0.045; box(Q, wood, [-w / 2, w / 2], [h / 2 - b, h / 2], [-0.004, 0.034]); box(Q, wood, [-w / 2, w / 2], [-h / 2, -h / 2 + b], [-0.004, 0.034]);
  for (const s of [-1, 1]) box(Q, wood, s < 0 ? [-w / 2, -w / 2 + b] : [w / 2 - b, w / 2], [-h / 2 + b, h / 2 - b], [-0.004, 0.034]);
  box(Q, "mount", [-w / 2 + 0.01, w / 2 - 0.01], [-h / 2 + 0.01, h / 2 - 0.01], [-0.004, 0.012]); plane(Q, `art${art}`, [0, 0, 0.018], w - 2 * b - 0.05, h - 2 * b - 0.05);
});

// ================================================================ painted textures (nothing to read anywhere)
type Cx = CanvasRenderingContext2D;
const speck = (g: Cx, w: number, h: number, n: number, a: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(20,20,30,${a})`; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4); } };
const paperT = () => canvasTex("v16paper", 512, 512, (g) => {        // dusty blue wallpaper with cream sprigs; one tile = 0.64 m
  g.fillStyle = "#86a2ba"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(i * 128, 0, 64, 512); } speck(g, 512, 512, 1500, 0.025, 3);
  const sprig = (x: number, y: number, s: number) => { g.save(); g.translate(x, y); g.scale(s, 1); g.strokeStyle = "rgba(233,226,204,.62)"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(0, 62); g.quadraticCurveTo(-12, 10, 6, -52); g.stroke(); g.fillStyle = "rgba(233,226,204,.62)"; for (const [a, b, c] of [[-20, 34, -0.7], [18, 14, 0.8], [-18, -8, -0.8], [22, -28, 0.7]]) { g.beginPath(); g.ellipse(a, b, 19, 8, c + (c < 0 ? 1.4 : -1.4) + 1.57, 0, 7); g.fill(); } g.fillStyle = "rgba(226,166,118,.72)"; g.beginPath(); g.arc(7, -60, 11, 0, 7); g.fill(); g.restore(); };
  sprig(128, 128, 1); sprig(384, 384, -1);
});
const oakT = () => canvasTex("v16oak", 1024, 1024, (g) => {           // wide honey boards running along z; one tile = 1.5 m
  const r = rng(23), n = 8, w = 1024 / n; for (let i = 0; i < n; i++) { let y = -r() * 500; while (y < 1024) { const h = 420 + r() * 380, c = 150 + r() * 26; g.fillStyle = `rgb(${c + 14},${c * 0.74},${c * 0.46})`; g.fillRect(i * w, y, w, h); g.strokeStyle = "rgba(88,46,18,.15)"; g.lineWidth = 2.4; for (let k = 0; k < 6; k++) { const x = i * w + 14 + k * 19 + r() * 7; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 9, y + h * 0.3, x - 9, y + h * 0.7, x + 3, y + h); g.stroke(); } g.fillStyle = "rgba(66,34,14,.55)"; g.fillRect(i * w, y, w, 4); y += h; } g.fillStyle = "rgba(66,34,14,.55)"; g.fillRect(i * w, 0, 4, 1024); }
});
const tileT = () => canvasTex("v16tile", 256, 256, (g) => { g.fillStyle = "#cfc6b0"; g.fillRect(0, 0, 256, 256); const r = rng(6); for (let i = 0; i < 4; i++) { const v = 226 + r() * 18; g.fillStyle = `rgb(${v},${v - 5},${v - 20})`; g.beginPath(); g.roundRect((i % 2) * 128 + 5, (i >> 1) * 128 + 5, 118, 118, 10); g.fill(); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect((i % 2) * 128 + 14, (i >> 1) * 128 + 14, 70, 8); } });
const rugT = () => canvasTex("v16rug", 768, 832, (g) => {             // cream wool, a brick border, mustard and teal diamonds
  g.fillStyle = "#e7dcc2"; g.fillRect(0, 0, 768, 832); g.strokeStyle = "#a8503a"; g.lineWidth = 40; g.strokeRect(34, 34, 700, 764); g.strokeStyle = "#d9a441"; g.lineWidth = 11; g.strokeRect(74, 74, 620, 684);
  const dia = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.lineTo(x - a, y); g.fill(); };
  for (const [x, y] of [[214, 236], [554, 236], [214, 596], [554, 596]]) { dia(x, y, 104, 124, "#3f7d80"); dia(x, y, 74, 90, "#e7dcc2"); dia(x, y, 46, 56, "#d9a441"); } dia(384, 416, 122, 146, "#a8503a"); dia(384, 416, 88, 106, "#e7dcc2"); dia(384, 416, 54, 66, "#3f7d80");
  const r = rng(12); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(50,32,18,${0.09 * r()})`; g.fillRect(r() * 768, r() * 832, 3, 3); }
});
const hoofT = () => canvasTex("v16hoof", 256, 256, (g) => {            // a muddy hoof print: a horseshoe with its nail dents, a faint wet halo
  g.clearRect(0, 0, 256, 256); const q = g.createRadialGradient(128, 128, 20, 128, 128, 124); q.addColorStop(0, "rgba(74,48,28,.34)"); q.addColorStop(0.7, "rgba(74,48,28,.2)"); q.addColorStop(1, "rgba(74,48,28,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(66,40,22,.93)"; g.lineWidth = 34; g.lineCap = "round"; g.beginPath(); g.moveTo(84, 202); g.bezierCurveTo(36, 130, 58, 44, 128, 44); g.bezierCurveTo(198, 44, 220, 130, 172, 202); g.stroke(); g.fillStyle = "rgba(58,34,18,.8)"; g.beginPath(); g.moveTo(128, 116); g.lineTo(150, 190); g.lineTo(106, 190); g.fill();
  const r = rng(4); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(66,40,22,${0.4 + 0.5 * r()})`; g.beginPath(); g.arc(20 + r() * 216, 14 + r() * 228, 1.5 + 4 * r(), 0, 7); g.fill(); }
});
const artT = (k: number) => canvasTex(`v16art${k}`, 512, 400, (g) => {
  const bg = (a: string, b: string) => { const q = g.createLinearGradient(0, 0, 0, 400); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 512, 400); }, disc = (x: number, y: number, rr: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); };
  const hill = (y: number, a: number, c: string, s: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 400); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + a * Math.sin(x / 82 + s) + a * 0.4 * Math.sin(x / 31 + s * 2)); g.lineTo(512, 400); g.fill(); };
  if (k === 0) { bg("#f2c48a", "#e9e0c4"); disc(352, 150, 54, "#e4643c"); hill(236, 22, "#6d8f9c", 0.4); hill(282, 18, "#3f6a72", 2); hill(334, 14, "#2c4a50", 4); }                                         // hills at sunset
  else if (k === 1) { bg("#cfdfe2", "#f0e8d2"); hill(210, 70, "#8aa3a8", 1); hill(262, 40, "#5f8068", 3); hill(330, 16, "#d7a54a", 5); for (const x of [90, 132, 402]) { g.fillStyle = "#33503f"; g.beginPath(); g.moveTo(x, 206); g.lineTo(x + 30, 330); g.lineTo(x - 30, 330); g.fill(); } }   // mountains and firs
  else if (k === 2) { bg("#8fb7c4", "#dfe8dc"); g.fillStyle = "#3f7a92"; g.fillRect(0, 250, 512, 150); g.fillStyle = "rgba(240,248,246,.5)"; for (let i = 0; i < 16; i++) g.fillRect((i * 137) % 470, 268 + ((i * 53) % 120), 48, 5); g.fillStyle = "#f7efdc"; g.beginPath(); g.moveTo(262, 60); g.lineTo(262, 240); g.lineTo(364, 240); g.fill(); g.fillStyle = "#d8573a"; g.beginPath(); g.moveTo(248, 90); g.lineTo(248, 240); g.lineTo(176, 240); g.fill(); g.fillStyle = "#6b4028"; g.beginPath(); g.moveTo(164, 254); g.lineTo(376, 254); g.lineTo(340, 298); g.lineTo(200, 298); g.fill(); }   // a sailing boat
  else if (k === 3) { bg("#efe4cc", "#efe4cc"); disc(170, 170, 92, "#d9a441"); g.fillStyle = "#c95c3c"; g.fillRect(230, 90, 130, 220); disc(350, 270, 74, "#3f7d80"); g.strokeStyle = "#2c2a2a"; g.lineWidth = 8; g.beginPath(); g.moveTo(60, 330); g.bezierCurveTo(170, 230, 260, 380, 460, 90); g.stroke(); }   // shapes
  else if (k === 4) { bg("#5b7f8f", "#8fb0b0"); g.fillStyle = "#c79a66"; g.fillRect(0, 300, 512, 100); g.fillStyle = "#e9e0cc"; g.beginPath(); g.ellipse(256, 262, 58, 74, 0, 0, 7); g.fill(); g.fillRect(232, 176, 48, 40); for (const [x, y, c] of [[256, 92, "#e4643c"], [196, 128, "#f0c25a"], [318, 122, "#f3e6d0"], [226, 60, "#f3e6d0"], [296, 62, "#e4643c"]] as [number, number, string][]) { g.strokeStyle = "#35563f"; g.lineWidth = 6; g.beginPath(); g.moveTo(256, 190); g.lineTo(x, y); g.stroke(); for (let i = 0; i < 6; i++) disc(x + 18 * Math.cos(i * 1.047), y + 18 * Math.sin(i * 1.047), 14, c); disc(x, y, 11, "#7a4a2a"); } }   // flowers in a jug
  else if (k === 5) { bg("#e8c9a0", "#f0dfbe"); g.fillStyle = "#7f9a7a"; g.fillRect(0, 290, 512, 110); for (const [x, y, s] of [[180, 232, 1], [318, 240, 0.9]]) { g.fillStyle = "#c9b23c"; g.beginPath(); g.ellipse(x, y + 26 * s, 66 * s, 62 * s, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y - 42 * s, 36 * s, 50 * s, 0, 0, 7); g.fill(); g.strokeStyle = "#5a3a22"; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y - 86 * s); g.lineTo(x + 12, y - 116 * s); g.stroke(); g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.ellipse(x - 24 * s, y + 8 * s, 12 * s, 30 * s, 0.3, 0, 7); g.fill(); } }   // two pears
  else { bg("#dfe6df", "#c9d8d2"); g.strokeStyle = "#5a4636"; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(160, 230, 320, 320, 512, 210); g.stroke(); for (const [x, y, c] of [[170, 226, "#4f7f98"], [330, 236, "#d8743c"]] as [number, number, string][]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 48, 34, -0.3, 0, 7); g.fill(); disc(x + 40, y - 30, 24, c); g.beginPath(); g.moveTo(x - 36, y + 6); g.lineTo(x - 96, y + 34); g.lineTo(x - 30, y + 28); g.fill(); g.fillStyle = "#e0a63c"; g.beginPath(); g.moveTo(x + 62, y - 34); g.lineTo(x + 86, y - 26); g.lineTo(x + 60, y - 20); g.fill(); disc(x + 47, y - 35, 4, "#1f1a18"); } }   // two birds
  speck(g, 512, 400, 900, 0.035, 40 + k);
});
const kidT = () => canvasTex("v16kid", 256, 320, (g) => { g.fillStyle = "#fffdf4"; g.fillRect(0, 0, 256, 320); g.lineWidth = 9; g.lineCap = "round"; g.strokeStyle = "#e8a72a"; g.beginPath(); g.arc(196, 62, 28, 0, 7); g.stroke(); g.strokeStyle = "#c7452f"; g.beginPath(); g.moveTo(34, 160); g.lineTo(94, 100); g.lineTo(154, 160); g.stroke(); g.strokeStyle = "#2f6fa8"; g.strokeRect(50, 162, 88, 82); g.strokeStyle = "#3f8a3a"; g.beginPath(); g.moveTo(10, 270); for (let x = 10; x < 250; x += 20) g.lineTo(x, 270 + (x % 40 ? -12 : 0)); g.stroke(); });
/** a wet slab / wet asphalt: grey with pale mirrored patches of sky */
const wetT = (k: string, base: string, n: number) => canvasTex(`v16wet${k}`, 1024, 1024, (g) => { g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); speck(g, 1024, 1024, 8000, 0.05, 71); const r = rng(8); for (let i = 0; i < n; i++) { const x = 100 + r() * 820, y = 100 + r() * 820, a = 50 + r() * 90, b = 24 + r() * 40, t = r() * 3; g.fillStyle = "rgba(192,206,218,.55)"; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); g.fillStyle = "rgba(226,234,240,.5)"; g.beginPath(); g.ellipse(x - a * 0.15, y - b * 0.15, a * 0.6, b * 0.5, t, 0, 7); g.fill(); } });
const HOUSES = [["#c9b08a", "#f3ecd8", "#6b3f34"], ["#8ea6a4", "#f1eee2", "#3d5a66"], ["#b9705a", "#f0e2cc", "#33433f"], ["#d9cfae", "#ffffff", "#7a3b32"]];
/** the front of a wooden house, 8 x 5.4 m */
const facadeT = (k: number) => canvasTex(`v16facade${k}`, 1024, 691, (g) => {
  const [wall, trim, door] = HOUSES[k], r = rng(90 + k); g.fillStyle = wall; g.fillRect(0, 0, 1024, 691); for (let y = 0; y < 691; y += 23) { g.fillStyle = "rgba(20,24,40,.12)"; g.fillRect(0, y, 1024, 4); } g.fillStyle = trim; g.fillRect(0, 0, 26, 691); g.fillRect(998, 0, 26, 691); g.fillRect(0, 0, 1024, 20); g.fillRect(0, 330, 1024, 16); g.fillStyle = "#8b8a86"; g.fillRect(0, 655, 1024, 36);
  const win = (x: number, y: number, w: number, h: number) => { g.fillStyle = trim; g.fillRect(x - 12, y - 12, w + 24, h + 28); g.fillStyle = r() < 0.45 ? "#f6cd86" : "#4d6074"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(222,234,244,.3)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.7, y); g.lineTo(x, y + h * 0.6); g.fill(); g.fillStyle = trim; g.fillRect(x + w / 2 - 4, y, 8, h); g.fillRect(x, y + h * 0.46, w, 7); };
  win(130, 90, 110, 160); win(456, 90, 110, 160); win(782, 90, 110, 160); win(120, 410, 180, 160); win(730, 410, 180, 160); g.fillStyle = trim; g.fillRect(444, 396, 136, 262); g.fillStyle = door; g.fillRect(458, 410, 108, 246); g.fillStyle = "#e6c985"; g.fillRect(480, 430, 64, 60); g.fillStyle = "#d8ab4a"; g.beginPath(); g.arc(548, 545, 7, 0, 7); g.fill();
});
/** an overcast sky with soft cloud bellies (a dome; it does not move, so the loop closes) */
const skyT = () => canvasTex("v16sky", 2048, 1024, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, "#8d9caa"); q.addColorStop(0.36, "#a9b6c1"); q.addColorStop(0.5, "#cdd6dc"); q.addColorStop(1, "#cdd6dc"); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024); const r = rng(55);
  for (let i = 0; i < 170; i++) { const y = 60 + 410 * Math.pow(r(), 0.7), s = 60 + 170 * (1 - y / 520) + 40 * r(), x = r() * 2048, d = r() < 0.5; for (const o of [-2048, 0, 2048]) { const c = g.createRadialGradient(0, 0, 0, 0, 0, s); c.addColorStop(0, d ? "rgba(112,126,142,.2)" : "rgba(232,238,242,.24)"); c.addColorStop(1, "rgba(180,190,200,0)"); g.save(); g.translate(x + o, y); g.scale(1.9, 0.42); g.fillStyle = c; g.fillRect(-s, -s, 2 * s, 2 * s); g.restore(); } }
});

// ================================================================ the room (fixed parts)
/** wainscot: panels with stiles, a cap rail (top 1.0 m) and a skirting. wall x- / x+ / z-: the wall it stands on */
const wains = (P: Parts, wall: "zb" | "xl" | "xr" | "zf", a: number, b: number, k = "trim", top = 1.0) => {
  const put = (u: R2, y: R2, d: number, key: string) => { const e = -0.012; wall === "zb" ? box(P, key, u, y, [H.z0 + e, H.z0 + d]) : wall === "zf" ? box(P, key, u, y, [H.z1 - d, H.z1 - e]) : wall === "xl" ? box(P, key, [H.x0 + e, H.x0 + d], y, u) : box(P, key, [H.x1 - d, H.x1 - e], y, u); };
  put([a + 0.006, b - 0.006], [0, top - 0.03], 0.012, k + "P"); put([a, b], [top - 0.04, top], 0.045, k); put([a, b], [top - 0.12, top - 0.035], 0.028, k); put([a, b], [0, 0.15], 0.032, k);
  const n = Math.max(1, Math.round((b - a) / 0.52)); for (let i = 0; i <= n; i++) { const c = a + 0.035 + ((b - a - 0.07) * i) / n; put([c - 0.035, c + 0.035], [0.14, top - 0.11], 0.022, k); }
};
const room = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, h } = H, [wa, wb] = H.win.z, [ya, yb] = H.win.y, [da, db] = H.door.x, dh = H.door.h, T = 0.2, S = 0.64, gt = 2.9;
  const pap = (x: R2, y: R2, z: R2) => box(P, "paper", x, y, z, S);
  // shell: floor, back wall (blue paper; under the gallery warm cream), left wall, window wall, ceiling with beams
  box(P, "floor", [x0, x1], [-0.1, 0], [z0, z1 + T], 1.5); box(P, "floor", [da - 0.05, db + 0.05], [-0.1, -0.0005], [z0 - T - 0.02, z0], 1.5);
  box(P, "kwall", [x0 - T, -1.5], [0, 2.8], [z0 - T, z0]); pap([x0 - T, -1.5], [2.8, h], [z0 - T, z0]); pap([-1.5, da], [0, h], [z0 - T, z0]); pap([da, db], [dh, h], [z0 - T, z0]); pap([db, x1 + T], [0, h], [z0 - T, z0]);
  box(P, "kwall", [x0 - T, x0], [0, 2.8], [z0, 0.46]); pap([x0 - T, x0], [2.8, h], [z0, 0.46]); pap([x0 - T, x0], [0, h], [0.46, z1 + T]);
  pap([x1, x1 + T], [0, h], [z0, wa]); pap([x1, x1 + T], [0, h], [wb, z1 + T]); pap([x1, x1 + T], [0, ya - 0.028], [wa, wb]); pap([x1, x1 + T], [yb, h], [wa, wb]);
  box(P, "ceil", [x0 - T, x1 + T], [h, h + 0.1], [z0 - T, z1 + T]); for (const z of [-2.4, -0.7, 1.0, 2.7]) box(P, "beamC", [x0 - 0.02, x1 + 0.02], [5.17, h + 0.03], [z - 0.09, z + 0.09], 0.8);
  box(P, "trim", [-1.46, x1 + 0.01], [5.26, h + 0.02], [z0 - 0.01, z0 + 0.05]); box(P, "trim", [-1.56, -1.44], [0, 2.67], [z0 - 0.01, z0 + 0.04]);
  // wainscot
  wains(P, "zb", -1.44, 1.905); wains(P, "xr", z0 + 0.05, -0.73); wains(P, "xr", 1.73, z1 + T); wains(P, "xr", -0.73, 1.73, "trim", 0.49); wains(P, "zb", x0 + 0.72, -1.56, "cream", 1.2);
  // door casing
  box(P, "trim", [da - 0.1, da + 0.006], [0, dh + 0.05], [z0 - T - 0.02, z0 + 0.05]); box(P, "trim", [db - 0.006, db + 0.1], [0, dh + 0.05], [z0 - T - 0.02, z0 + 0.05]); box(P, "trim", [da - 0.125, db + 0.125], [dh - 0.006, dh + 0.11], [z0 - T - 0.025, z0 + 0.056]);
  box(P, "beam", [da + 0.002, db - 0.002], [-0.02, 0.006], [z0 - T - 0.01, z0 - 0.045]);
  // window: reveal, casing, three lights under one bar, a deep sill on corbels, the outer sill
  box(P, "trim", [x1 - 0.01, x1 + T + 0.01], [ya - 0.03, yb], [wa - 0.012, wa + 0.03]); box(P, "trim", [x1 - 0.01, x1 + T + 0.01], [ya - 0.03, yb], [wb - 0.03, wb + 0.012]); box(P, "trim", [x1 - 0.012, x1 + T + 0.012], [yb - 0.03, yb + 0.012], [wa - 0.01, wb + 0.01]);
  for (const s of [0, 1]) box(P, "trim", [x1 - 0.035, x1 + 0.01], [ya - 0.02, yb + 0.03], s ? [wb - 0.004, wb + 0.12] : [wa - 0.12, wa + 0.004]); box(P, "trim", [x1 - 0.045, x1 + 0.012], [yb - 0.004, yb + 0.13], [wa - 0.15, wb + 0.15]);
  for (const [a, b] of [[wa + 0.025, wa + 0.075], [-0.08, -0.02], [1.02, 1.08], [wb - 0.075, wb - 0.025]] as R2[]) box(P, "sash", [3.3, 3.37], [ya - 0.02, yb - 0.02], [a, b]);
  for (const [a, b] of [[ya - 0.025, ya + 0.05], [2.34, 2.38], [yb - 0.085, yb - 0.025]] as R2[]) box(P, "sash", [3.305, 3.365], [a, b], [wa + 0.03, wb - 0.03]);
  rbox(P, "sill", [3.105, 0.527, 0.5], [0.41, 0.046, 2.48], 0.012); for (const z of [-0.45, 1.45]) { box(P, "trim", [3.02, 3.19], [0.42, 0.51], [z - 0.03, z + 0.03]); box(P, "trim", [3.1, 3.19], [0.3, 0.43], [z - 0.028, z + 0.028]); }
  // curtains on a brass rod
  cyl(P, "brass", [3.06, 3.1, -1.2], 0.013, 0.013, 3.4, 12, [Math.PI / 2, 0, 0]); for (const z of [-1.21, 2.21]) ball(P, "brass", [3.06, 3.1, z], 0.028); for (const z of [-1.17, 2.17]) box(P, "brass", [3.05, 3.21], [3.092, 3.108], [z - 0.008, z + 0.008]);
  drape(P, "curtain", 3.06, -1.16, -0.79, 0.05, 3.1, 4, 0.032); drape(P, "curtain", 3.06, 1.79, 2.16, 0.05, 3.1, 4, 0.032);
  // a cast iron radiator under the sill
  for (let i = 0; i < 9; i++) rbox(P, "rad", [3.095, 0.25, 0.1 + i * 0.1], [0.1, 0.34, 0.07], 0.03); for (const y of [0.13, 0.37]) cyl(P, "rad", [3.095, y, 0.08], 0.018, 0.018, 0.84, 10, [Math.PI / 2, 0, 0]); for (const z of [0.1, 0.9]) cyl(P, "rad", [3.095, 0, z], 0.018, 0.018, 0.12, 10);
  // the gallery: slab, joists, fascia, floor boards, posts up to the ceiling that carry its edge
  box(P, "cream", [x0, -1.52], [2.7, 2.89], [z0, 0.4]); for (const z of [-2.9, -2.1, -1.35, -0.4]) box(P, "beamC", [x0 - 0.02, -1.5], [2.585, 2.72], [z - 0.05, z + 0.05], 0.8); box(P, "floor", [x0, -1.49], [2.88, 2.912], [z0, 0.43], 1.5);
  box(P, "trim", [-1.525, -1.46], [2.66, 2.9], [z0 - 0.005, 0.395]); box(P, "trim", [x0 - 0.01, -1.455], [2.655, 2.905], [0.39, 0.458]);
  for (const z of [0.35, -1.7]) box(P, "trim", [-1.595, -1.505], [2.89, 5.42], [z - 0.045, z + 0.045]); box(P, "trim", [-2.75, -2.66], [2.89, 3.98], [0.305, 0.395]); rbox(P, "beam", [-2.705, 4.0, 0.35], [0.12, 0.05, 0.12], 0.015);
  // stairs: 14 steps along the left wall, a closed side with a cupboard door, balusters and a hand rail
  { const n = 14, r = 2.9 / n, run = (3.6 - 0.46) / n; for (let i = 0; i < n; i++) { const top = (i + 1) * r, za = 3.6 - (i + 1) * run, zb = 3.6 - i * run; if (i < n - 1) { box(P, "cream", [x0, -2.8], [0, top - 0.036], [za, zb]); box(P, "beam", [x0, -2.765], [top - 0.04, top], [za - 0.02, zb + 0.028], 0.8); box(P, "trim", [-2.832, -2.8], [top - 0.01, top + 0.88], [(za + zb) / 2 - 0.016, (za + zb) / 2 + 0.016]); } else box(P, "cream", [x0, -2.8], [0, 2.67], [za, zb]); }
    const y = (z: number) => ((3.6 - z) / run + 0.5) * r + 0.89; bar(P, "beam", [-2.816, y(3.62), 3.62], [-2.816, y(0.56), 0.56], 0.06, 0.05); box(P, "trim", [-2.861, -2.771], [0, 1.2], [3.62, 3.71]); rbox(P, "beam", [-2.816, 1.225, 3.665], [0.12, 0.05, 0.12], 0.015);
    box(P, "cabD", [-2.81, -2.778], [0.06, 1.5], [0.72, 1.36]); for (const [a, b] of [[0.14, 0.72], [0.8, 1.42]] as R2[]) box(P, "cab", [-2.8, -2.77], [a, b], [0.8, 1.28]); ball(P, "brass", [-2.752, 0.86, 1.32], 0.02); }
  // pictures
  frame(P, [0.35, 2.55, z0], 0, 1.5, 0.95, 0); frame(P, [0.35, 4.1, z0], 0, 0.56, 0.5, 3, "brass"); frame(P, [2.4, 3.8, z0], 0, 1.1, 0.95, 1); frame(P, [-2.55, 4.1, z0], 0, 1.1, 0.9, 2, "brass");
  frame(P, [x1, 4.12, 0.5], -Math.PI / 2, 1.5, 1.1, 2); frame(P, [x1, 1.68, -1.85], -Math.PI / 2, 0.8, 0.66, 5); frame(P, [x1, 1.72, 3.0], -Math.PI / 2, 0.95, 0.78, 6, "brass");
  frame(P, [x0, 1.72, -0.81], Math.PI / 2, 0.62, 0.52, 4, "brass"); frame(P, [x0, 2.55, 2.75], Math.PI / 2, 0.86, 0.7, 3); frame(P, [x0, 3.85, 1.5], Math.PI / 2, 0.95, 0.78, 0, "brass");
  // the shelf over the door and the small one beside the car
  box(P, "beam", [1.6, 3.0], [2.41, 2.45], [z0 - 0.01, -3.34], 0.8); box(P, "beam", [-1.36, -0.8], [1.86, 1.9], [z0 - 0.01, -3.42], 0.8); for (const [x, y, d] of [[1.72, 2.415, 0.2], [2.88, 2.415, 0.2], [-1.28, 1.865, 0.14], [-0.88, 1.865, 0.14]]) { box(P, "brass", [x - 0.012, x + 0.012], [y - 0.16, y], [z0 - 0.005, z0 + 0.014]); bar(P, "brass", [x, y - 0.15, z0 + 0.01], [x, y - 0.008, z0 + d], 0.018, 0.012); }
  // hooks with a jacket and a scarf between the car and the door
  box(P, "beam", [1.44, 1.86], [1.6, 1.68], [z0 - 0.01, z0 + 0.025], 0.8); for (const x of [1.53, 1.77]) cyl(P, "brass", [x, 1.62, z0 + 0.02], 0.009, 0.009, 0.07, 10, [Math.PI / 2, 0, 0]);
  rbox(P, "jacket", [1.55, 1.24, z0 + 0.115], [0.27, 0.74, 0.13], 0.06); rbox(P, "jacket", [1.42, 1.22, z0 + 0.11], [0.09, 0.6, 0.1], 0.045); rbox(P, "jacketIn", [1.55, 1.57, z0 + 0.125], [0.14, 0.1, 0.09], 0.04); rbox(P, "scarf", [1.77, 1.29, z0 + 0.075], [0.1, 0.68, 0.05], 0.022);
  // right wall behind the window: a low bookcase with a radio; a tall plant by the curtain
  box(P, "beam", [2.86, 3.15], [0.0, 0.06], [2.62, 3.8], 0.8); box(P, "beam", [2.86, 3.15], [0.84, 0.88], [2.6, 3.82], 0.8); box(P, "beam", [2.86, 3.15], [0.44, 0.47], [2.64, 3.78], 0.8); for (const z of [2.62, 3.2, 3.78]) box(P, "beam", [2.865, 3.15], [0.05, 0.85], [z - 0.018, z + 0.018], 0.8);
  { const r = rng(31); for (const [y, za, zb] of [[0.058, 2.65, 3.17], [0.468, 2.65, 3.0], [0.468, 3.23, 3.74], [0.058, 3.23, 3.6]]) { let z = za; while (z < zb - 0.05) { const w = 0.03 + r() * 0.035; box(P, `book${Math.floor(r() * 5)}`, [2.9, 3.1], [y, y + 0.22 + r() * 0.12], [z, z + w]); z += w + 0.005; } } }
  rbox(P, "radio", [3.0, 0.985, 3.35], [0.16, 0.2, 0.34], 0.03); rbox(P, "cream", [2.918, 0.985, 3.3], [0.01, 0.13, 0.18], 0.004); cyl(P, "brass", [2.925, 1.0, 3.45], 0.025, 0.025, 0.02, 16, [0, 0, Math.PI / 2]);
  potPlant(P, [2.5, 0, 2.24], "pot", 0.17, 0.34, 16, 0.44, 0.12, 1.0, 0.42, 5); potPlant(P, [3.0, 0.881, 2.78], "potB", 0.07, 0.12, 12, 0.24, 0.035, 0.14, 0.2, 8); potPlant(P, [3.1, 0.551, -0.38], "potB", 0.06, 0.1, 12, 0.17, 0.035, 0.12, 0.09, 9);
  // the rug and the round coffee table
  plane(P, "rug", H.rug.at, H.rug.w, H.rug.d, [-Math.PI / 2, 0, 0]);
  { const [x, , z] = H.coffee.at; cyl(P, "wood", [x, 0.4, z], 0.385, 0.4, 0.04, 48); cyl(P, "woodD", [x, 0.33, z], 0.24, 0.27, 0.075, 32); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; bar(P, "woodD", [x + 0.3 * Math.cos(a), 0, z + 0.3 * Math.sin(a)], [x + 0.17 * Math.cos(a), 0.36, z + 0.17 * Math.sin(a)], 0.035, 0.035); } rbox(P, "book1", [x + 0.12, 0.456, z + 0.08], [0.26, 0.032, 0.19], 0.006, 0.4); rbox(P, "book3", [x + 0.13, 0.4875, z + 0.08], [0.22, 0.03, 0.16], 0.006, 0.15); rbox(P, "black", [x - 0.06, 0.45, z + 0.24], [0.045, 0.02, 0.16], 0.008, 0.7); }
  // the gallery's furniture: a bookcase, plants that hang over the edge
  box(P, "beam", [x0 - 0.005, x0 + 0.02], [2.9, 4.95], [-3.1, -1.1], 0.8); for (const z of [-3.1, -2.1, -1.1]) box(P, "beam", [x0, x0 + 0.3], [2.9, 4.95], [z - 0.02, z + 0.02], 0.8);
  { const r = rng(77); for (let s = 0; s < 5; s++) { const y = 2.95 + s * 0.42; box(P, "beam", [x0 + 0.002, x0 + 0.295], [y - 0.03, y], [-3.085, -1.115], 0.8); if (s < 4) for (const za of [-3.07, -2.07]) { let z = za; while (z < za + 0.86) { const w = 0.035 + r() * 0.04; if (r() > 0.1) box(P, `book${Math.floor(r() * 5)}`, [x0 + 0.04, x0 + 0.25], [y - 0.002, y + 0.24 + r() * 0.12], [z, z + w]); z += w + 0.005; } } } }
  potPlant(P, [-1.86, 2.911, -3.28], "pot", 0.15, 0.3, 16, 0.6, 0.09, 0.7, 0.55, 12); for (const z of [-2.55, -0.75]) { rbox(P, "potB", [-1.66, 2.99, z], [0.14, 0.16, 0.5], 0.03); const r = rng(Math.round(z * -100)); for (let i = 0; i < 20; i++) frond(P, i % 3 ? "leaf" : "leaf2", [-1.64, 3.06, z - 0.22 + r() * 0.44], (r() - 0.5) * 1.5, 0.2 + 0.2 * r(), 0.05, 0.12 + 0.1 * r(), 0.3 + 0.75 * r()); }
  return P;
};
const rails = (): Parts => {
  const P: Parts = {}, x = -1.55, z = 0.35; box(P, "beam", [x - 0.04, x + 0.04], [3.8, 3.85], [H.z0 - 0.01, z - 0.04], 0.8); box(P, "trim", [x - 0.024, x + 0.024], [2.985, 3.02], [H.z0 - 0.01, z - 0.04]); box(P, "beam", [-2.67, x - 0.04], [3.8, 3.85], [z - 0.04, z + 0.04], 0.8); box(P, "trim", [-2.67, x - 0.04], [2.985, 3.02], [z - 0.024, z + 0.024]);
  for (let q = H.z0 + 0.13; q < z - 0.09; q += 0.135) if (Math.abs(q + 1.7) > 0.075) box(P, "trim", [x - 0.0165, x + 0.0165], [2.9, 3.81], [q - 0.0165, q + 0.0165]); for (let q = -2.55; q < x - 0.09; q += 0.135) box(P, "trim", [q - 0.0165, q + 0.0165], [2.9, 3.81], [z - 0.0165, z + 0.0165]);
  return P;
};
const kitchen = (): Parts => {
  const P: Parts = {}, x0 = H.x0, z0 = H.z0, xf = -3.045;
  // the fridge in the corner, its door to the room (+x), a child's drawing and magnets on it
  rbox(P, "fridge", [-3.24, 0.885, -3.21], [0.64, 1.71, 0.66], 0.05); rbox(P, "fridgeD", [-2.915, 0.58, -3.21], [0.05, 1.06, 0.64], 0.022); rbox(P, "fridgeD", [-2.915, 1.42, -3.21], [0.05, 0.6, 0.64], 0.022); for (const [a, b] of [[0.72, 1.04], [1.2, 1.44]]) { box(P, "steel", [-2.862, -2.846], [a, b], [-2.965, -2.94]); for (const y of [a + 0.02, b - 0.02]) box(P, "steel", [-2.895, -2.85], [y - 0.01, y + 0.01], [-2.96, -2.945]); }
  plane(P, "kid", [-2.8835, 1.47, -3.29], 0.2, 0.25, [0, Math.PI / 2, 0]); for (const [y, z, k] of [[1.585, -3.29, "magR"], [0.95, -3.38, "magY"], [0.86, -3.2, "magB"], [1.0, -3.12, "magR"]] as [number, number, string][]) cyl(P, k, [-2.8935, y, z], 0.016, 0.016, 0.018, 16, [0, 0, -Math.PI / 2]);
  // lower cabinets, the worktop, the sink, the stove
  box(P, "cab", [x0, xf], [0.1, 0.885], [-2.82, -1.38]); box(P, "black", [x0, xf - 0.05], [0, 0.11], [-2.81, -1.39]); rbox(P, "stone", [-3.31, 0.9, -2.1], [0.6, 0.04, 1.47], 0.008);
  for (const [a, b] of [[-2.8, -2.42], [-2.4, -2.02]] as R2[]) { box(P, "cabD", [xf - 0.01, xf + 0.02], [0.13, 0.85], [a, b]); box(P, "cab", [xf, xf + 0.027], [0.2, 0.78], [a + 0.06, b - 0.06]); ball(P, "brass", [xf + 0.034, 0.8, b - 0.04 - (a < -2.5 ? 0 : 0.3)], 0.015); }
  box(P, "steel", [xf - 0.01, xf + 0.022], [0.12, 0.86], [-1.98, -1.4]); box(P, "black", [xf, xf + 0.028], [0.24, 0.62], [-1.92, -1.46]); box(P, "steel", [xf + 0.045, xf + 0.06], [0.69, 0.705], [-1.92, -1.46]); for (const z of [-1.9, -1.48]) box(P, "steel", [xf + 0.01, xf + 0.05], [0.692, 0.703], [z - 0.01, z + 0.01]); for (let i = 0; i < 4; i++) cyl(P, "black", [xf + 0.015, 0.79, -1.86 + i * 0.12], 0.02, 0.018, 0.025, 14, [0, 0, -Math.PI / 2]);
  rbox(P, "black", [-3.32, 0.925, -1.69], [0.5, 0.02, 0.54], 0.006); for (const [x, z] of [[-3.44, -1.82], [-3.2, -1.82], [-3.44, -1.56], [-3.2, -1.56]]) cyl(P, "steel", [x, 0.932, z], 0.075, 0.075, 0.009, 24);
  rbox(P, "steel", [-3.31, 0.921, -2.4], [0.42, 0.012, 0.5], 0.005); box(P, "sink", [-3.48, -3.14], [0.925, 0.9335], [-2.61, -2.19]); cyl(P, "steel", [-3.54, 0.91, -2.4], 0.018, 0.014, 0.26, 14); bar(P, "steel", [-3.54, 1.16, -2.4], [-3.36, 1.19, -2.4], 0.022, 0.022); cyl(P, "steel", [-3.365, 1.13, -2.4], 0.012, 0.012, 0.06, 12);
  box(P, "tile", [x0 - 0.01, x0 + 0.012], [0.9, 1.44], [-2.84, -1.36], 0.24);
  // shelves over it; the hood
  for (const y of [1.5, 1.9]) { box(P, "beam", [x0 - 0.01, x0 + 0.25], [y - 0.035, y], [-2.82, -2.02], 0.8); for (const z of [-2.7, -2.14]) box(P, "brass", [x0 - 0.005, x0 + 0.18], [y - 0.055, y - 0.03], [z - 0.01, z + 0.01]); }
  { const y0 = 1.62, y1 = 1.98, a: V3[] = [[x0, y0, -1.99], [x0 + 0.42, y0, -1.99], [x0 + 0.42, y0, -1.39], [x0, y0, -1.39]], b: V3[] = [[x0, y1, -1.83], [x0 + 0.2, y1, -1.83], [x0 + 0.2, y1, -1.55], [x0, y1, -1.55]]; quad(P, "steel", a[1], a[2], b[2], b[1]); quad(P, "steel", a[2], a[3], b[3], b[2]); quad(P, "steel", a[0], a[1], b[1], b[0]); box(P, "steel", [x0 - 0.005, x0 + 0.43], [1.57, 1.622], [-2.0, -1.38]); box(P, "steel", [x0 - 0.005, x0 + 0.2], [1.97, 2.72], [-1.83, -1.55]); }
  // the dresser on the left wall, beyond the table
  box(P, "cab", [x0, -3.2], [0.06, 0.88], [-0.42, 0.36]); box(P, "black", [x0, -3.24], [0, 0.07], [-0.4, 0.34]); box(P, "beam", [x0, -3.17], [0.87, 0.91], [-0.44, 0.38], 0.8); for (const [a, b] of [[-0.4, -0.04], [-0.02, 0.34]] as R2[]) { box(P, "cabD", [-3.21, -3.18], [0.1, 0.84], [a, b]); box(P, "cab", [-3.2, -3.173], [0.17, 0.77], [a + 0.06, b - 0.06]); } for (const z of [-0.07, 0.01]) ball(P, "brass", [-3.165, 0.62, z], 0.014);
  box(P, "cab", [x0 - 0.005, x0 + 0.015], [0.9, 2.06], [-0.41, 0.35]); for (const z of [-0.4, 0.34]) box(P, "cab", [x0, x0 + 0.26], [0.9, 2.05], [z - 0.02, z + 0.02]); for (const y of [1.3, 1.68, 2.07]) box(P, y > 2 ? "beam" : "cab", [x0 + 0.002, x0 + (y > 2 ? 0.29 : 0.25)], [y - 0.03, y], y > 2 ? [-0.44, 0.38] : [-0.39, 0.33], 0.8);
  // a long shelf with jars and a trailing plant on the back wall
  box(P, "beam", [-2.72, -1.7], [1.98, 2.02], [z0 - 0.01, z0 + 0.2], 0.8); for (const x of [-2.6, -1.82]) box(P, "brass", [x - 0.01, x + 0.01], [1.94, 1.985], [z0 - 0.005, z0 + 0.15]); potPlant(P, [-1.88, 2.019, z0 + 0.105], "potB", 0.065, 0.11, 13, 0.24, 0.045, 0.13, 0.42, 15);
  // the table, two stools pushed under it
  { const { at: [tx, , tz], w, d, top } = H.table; rbox(P, "wood", [tx, top - 0.02, tz], [w, 0.04, d], 0.012); box(P, "woodD", [tx - w / 2 + 0.07, tx + w / 2 - 0.07], [top - 0.12, top - 0.035], [tz - d / 2 + 0.07, tz + d / 2 - 0.07]); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(P, "woodD", [tx + a * (w / 2 - 0.08), 0, tz + b * (d / 2 - 0.08)], 0.022, 0.034, top - 0.04, 14);
    for (const [x, z] of [[-1.78, -0.86], [-2.62, -0.56]]) { cyl(P, "seat", [x, 0.44, z], 0.165, 0.17, 0.045, 32); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; bar(P, "woodD", [x + 0.17 * Math.cos(a), 0, z + 0.17 * Math.sin(a)], [x + 0.1 * Math.cos(a), 0.45, z + 0.1 * Math.sin(a)], 0.026, 0.026); } cyl(P, "woodD", [x, 0.17, z], 0.128, 0.128, 0.016, 24); } }
  return P;
};
/** china and pans: one group that trembles with `shake` */
const dishes = (): Parts => {
  const P: Parts = {}, x0 = H.x0, plate = (x: number, y: number, z: number, r: number, k = "china") => { const Q: Parts = {}; lathe(Q, k, [0, 0, 0], [[0.001, 0], [r * 0.6, 0], [r, 0.016], [r, 0.021], [r * 0.62, 0.007], [0.001, 0.007]], 30); lathe(Q, "band", [0, 0, 0], [[r * 0.8, 0.0125], [r * 0.93, 0.0185]], 30); at(P, new THREE.Matrix4().makeRotationZ(-Math.PI / 2 + 0.16).setPosition(x, y, z), (O) => { for (const [a, gs] of Object.entries(Q)) for (const g of gs) add(O, a, g); }); };
  const cup = (x: number, y: number, z: number, k: string) => { lathe(P, k, [x, y, z], [[0.001, 0], [0.026, 0], [0.036, 0.03], [0.038, 0.075], [0.034, 0.075], [0.03, 0.02], [0.001, 0.012]], 22); const g = new THREE.TorusGeometry(0.02, 0.005, 8, 16, Math.PI * 1.1); g.rotateZ(-Math.PI * 0.55); g.rotateY(-Math.PI / 2); g.translate(x, y + 0.04, z + 0.035); add(P, k, g); };
  for (const z of [-0.26, -0.03, 0.2]) { plate(x0 + 0.045, 0.912 + 0.108, z, 0.108); plate(x0 + 0.045, 1.302 + 0.108, z, 0.108, z < -0.2 || z > 0.1 ? "china" : "chinaB"); } for (const [i, z] of [-0.29, -0.16, -0.03, 0.1, 0.23].entries()) cup(x0 + 0.12, 1.681, z, ["chinaB", "china", "chinaR"][i % 3]);
  for (const [i, z] of [-2.74, -2.62, -2.5, -2.38].entries()) cup(x0 + 0.12, 1.501, z, ["china", "chinaR", "china", "chinaB"][i]); for (const z of [-2.24, -2.09]) lathe(P, "glassJ", [x0 + 0.12, 1.501, z], [[0.001, 0], [0.05, 0], [0.052, 0.13], [0.04, 0.15], [0.042, 0.17], [0.001, 0.17]], 22);
  for (let i = 0; i < 5; i++) lathe(P, i % 2 ? "chinaB" : "china", [x0 + 0.125, 1.901 + i * 0.013, -2.62], [[0.001, 0], [0.06, 0], [0.1, 0.016], [0.1, 0.021], [0.001, 0.009]], 28); lathe(P, "chinaR", [x0 + 0.125, 1.901, -2.3], [[0.001, 0], [0.05, 0], [0.1, 0.07], [0.105, 0.08], [0.001, 0.05]], 28);
  // jars on the back shelf, the pot and the kettle on the stove, fruit and the plate on the table
  for (const [i, x] of [-2.62, -2.47, -2.32, -2.17].entries()) { const h = 0.13 + 0.03 * (i % 2); lathe(P, ["jarA", "jarB", "jarC", "jarA"][i], [x, 2.021, H.z0 + 0.1], [[0.001, 0], [0.05, 0], [0.054, 0.02], [0.054, h - 0.02], [0.044, h], [0.001, h]], 24); cyl(P, "wood", [x, 2.02 + h, H.z0 + 0.1], 0.047, 0.047, 0.022, 24); }
  lathe(P, "kettle", [-3.2, 0.9415, -1.56], [[0.001, 0], [0.09, 0], [0.098, 0.04], [0.07, 0.12], [0.03, 0.145], [0.001, 0.15]], 30); ball(P, "black", [-3.2, 1.098, -1.56], 0.014); bar(P, "kettle", [-3.13, 1.01, -1.56], [-3.075, 1.07, -1.56], 0.022, 0.022); { const g = new THREE.TorusGeometry(0.07, 0.008, 8, 24, Math.PI); g.translate(-3.2, 1.06, -1.56); add(P, "black", g); }
  lathe(P, "pan", [-3.44, 0.9415, -1.82], [[0.001, 0], [0.095, 0], [0.1, 0.01], [0.1, 0.12], [0.106, 0.124], [0.104, 0.132], [0.05, 0.146], [0.001, 0.15]], 30); ball(P, "black", [-3.44, 1.1, -1.82], 0.014);
  const [px, py, pz] = H.table.plate; lathe(P, "china", [px, py, pz], [[0.001, 0], [0.08, 0], [0.135, 0.016], [0.135, 0.021], [0.084, 0.007], [0.001, 0.007]], 40); lathe(P, "band", [px, py, pz], [[0.108, 0.0125], [0.125, 0.0178]], 40);
  lathe(P, "chinaB", [-2.76, 0.751, -0.72], [[0.001, 0], [0.055, 0], [0.115, 0.065], [0.12, 0.078], [0.11, 0.075], [0.001, 0.03]], 32); for (const [x, y, z, k] of [[-2.79, 0.83, -0.75, "apple"], [-2.71, 0.83, -0.72, "orange"], [-2.77, 0.832, -0.66, "apple"], [-2.75, 0.885, -0.715, "orange"]] as [number, number, number, string][]) ball(P, k, [x, y, z], 0.041, 18);
  for (const [x, k] of [[-1.86, "china"], [-1.8, "chinaR"]] as [number, string][]) { lathe(P, k, [x, 0.751, -0.66], [[0.001, 0], [0.022, 0], [0.018, 0.05], [0.001, 0.06]], 18); ball(P, "steel", [x, 0.811, -0.66], [0.016, 0.01, 0.016], 12); }
  { const [x, , z] = H.coffee.at; cup(x - 0.18, 0.441, z - 0.02, "chinaR"); }
  return P;
};
/** with the front wall away the boards run on under the camera */
const apron = (): Parts => { const P: Parts = {}; box(P, "floor", [H.x0 - 0.2, H.x1], [-0.1, 0], [H.z1 + 0.2, 9], 1.5); return P; };
/** the front wall and what stands on it (only with `front`) */
const frontWall = (): Parts => {
  const P: Parts = {}, z = H.z1; box(P, "paper", [H.x0, H.x1], [0, H.h], [z, z + 0.2], 0.64); wains(P, "zf", H.x0 + 0.86, H.x1 - 0.05); box(P, "trim", [H.x0, H.x1], [5.26, H.h + 0.02], [z - 0.05, z + 0.01]);
  rbox(P, "wood", [0.3, 0.3, z - 0.26], [1.7, 0.4, 0.4], 0.02); for (const x of [-0.13, 0.73]) { rbox(P, "woodD", [x, 0.3, z - 0.465], [0.8, 0.32, 0.02], 0.008); cyl(P, "brass", [x + (x < 0 ? 0.3 : -0.3), 0.3, z - 0.49], 0.014, 0.014, 0.02, 12, [Math.PI / 2, 0, 0]); } for (const x of [-0.45, 1.05]) for (const q of [z - 0.4, z - 0.14]) cyl(P, "woodD", [x, 0, q], 0.016, 0.024, 0.11, 12);
  rbox(P, "black", [0.3, 0.95, z - 0.2], [1.25, 0.74, 0.05], 0.018); box(P, "black", [0.0, 0.6], [0.498, 0.6], [z - 0.24, z - 0.16]); box(P, "tv", [-0.29, 0.89], [0.62, 1.28], [z - 0.231, z - 0.222]);
  frame(P, [-1.5, 1.95, z], Math.PI, 1.0, 0.8, 1); frame(P, [2.15, 1.95, z], Math.PI, 0.95, 0.76, 4, "brass"); frame(P, [0.3, 3.4, z], Math.PI, 1.6, 1.15, 0); potPlant(P, [1.75, 0, z - 0.35], "potB", 0.16, 0.3, 14, 0.6, 0.11, 0.75, 0.45, 21); potPlant(P, [-0.42, 0.499, z - 0.28], "pot", 0.06, 0.1, 10, 0.2, 0.04, 0.14, 0.14, 22);
  return P;
};

// ================================================================ outside
const buildOut = (): Parts => {
  const P: Parts = {}, xe = H.x1 + 0.2, z0 = H.z0 - 0.2, r = rng(19);
  // our own outer wall: lapped boards, corner boards, the casing, a flower box, eaves
  const lap = (z: R2, y: R2) => { const n = Math.round((y[1] - y[0]) / 0.14), s = (y[1] - y[0]) / n; for (let i = 0; i < n; i++) { const a = y[0] + i * s, b = a + s, xo = xe + 0.03, xi = xe + 0.012; quad(P, "siding", [xo, a, z[1]], [xo, a, z[0]], [xi, b, z[0]], [xi, b, z[1]]); quad(P, "sidingD", [xi, a, z[1]], [xi, a, z[0]], [xo, a, z[0]], [xo, a, z[1]]); } };
  const [wa, wb] = H.win.z; lap([z0, wa - 0.13], [-0.28, 5.46]); lap([wb + 0.13, H.z1 + 0.2], [-0.28, 5.46]); lap([wa - 0.13, wb + 0.13], [-0.28, 0.42]); lap([wa - 0.13, wb + 0.13], [3.12, 5.46]);
  for (const s of [0, 1]) box(P, "trimO", [xe - 0.005, xe + 0.055], [0.4, 3.02], s ? [wb - 0.012, wb + 0.15] : [wa - 0.15, wa + 0.012]); box(P, "trimO", [xe - 0.005, xe + 0.075], [2.888, 3.14], [wa - 0.2, wb + 0.2]); box(P, "trimO", [xe - 0.04, xe + 0.13], [0.46, 0.53], [wa - 0.2, wb + 0.2]); for (const z of [z0 + 0.05, H.z1 + 0.15]) box(P, "trimO", [xe - 0.005, xe + 0.05], [-0.28, 5.48], [z - 0.08, z + 0.08]);
  box(P, "stoneO", [xe - 0.05, xe + 0.05], [G - 0.1, -0.27], [z0, H.z1 + 0.2]); box(P, "trimO", [xe - 0.02, xe + 0.55], [5.45, 5.58], [z0 - 0.4, H.z1 + 0.5]); box(P, "roofO", [H.x0 - 0.6, xe + 0.6], [5.56, 5.66], [z0 - 0.45, H.z1 + 0.5]);
  box(P, "boxO", [xe + 0.045, xe + 0.27], [0.1, 0.36], [-0.3, 1.3]); for (let i = 0; i < 34; i++) { const z = -0.24 + r() * 1.48, x = xe + 0.09 + r() * 0.13; frond(P, i % 2 ? "leaf" : "leaf2", [x, 0.33, z], r() * TAU, 0.13 + r() * 0.08, 0.05, 0.08, 0.14); if (i % 2) ball(P, i % 4 === 1 ? "flowR" : "flowW", [x, 0.4 + r() * 0.05, z], [0.03, 0.022, 0.03], 9); }
  // the porch behind the front door: deck, two posts with a rail, a roof, a step, a mat
  box(P, "deck", [1.2, 3.9], [-0.14, -0.02], [-5.2, z0], 1); box(P, "stoneO", [1.25, 3.85], [G - 0.1, -0.13], [-5.15, z0]); box(P, "stoneO", [1.75, 3.2], [G - 0.1, -0.19], [-5.6, -5.14]); for (const x of [1.3, 3.8]) { box(P, "trimO", [x - 0.055, x + 0.055], [-0.03, 2.78], [-5.14, -5.03]); box(P, "trimO", [x - 0.03, x + 0.03], [0.8, 0.86], [-5.05, z0 + 0.01]); for (let z = -4.94; z < z0 - 0.05; z += 0.14) box(P, "trimO", [x - 0.015, x + 0.015], [-0.03, 0.81], [z - 0.015, z + 0.015]); }
  for (const [a, b] of [[1.3, 1.85], [3.1, 3.8]] as R2[]) { box(P, "trimO", [a, b], [0.8, 0.86], [-5.115, -5.055]); for (let x = a + 0.15; x < b - 0.06; x += 0.14) box(P, "trimO", [x - 0.015, x + 0.015], [-0.03, 0.81], [-5.1, -5.07]); box(P, "trimO", [a < 2 ? b - 0.03 : a - 0.03, a < 2 ? b + 0.03 : a + 0.03], [-0.03, 0.92], [-5.12, -5.05]); }
  box(P, "trimO", [1.1, 4.0], [2.76, 2.94], [-5.3, z0]); box(P, "roofO", [1.0, 4.1], [2.93, 3.02], [-5.42, z0]); rbox(P, "mat", [2.47, -0.009, -4.28], [0.8, 0.02, 0.5], 0.006); potPlant(P, [1.55, -0.021, -4.05], "potB", 0.13, 0.26, 13, 0.42, 0.08, 0.45, 0.3, 33);
  // the lawn, a path of wet slabs from the porch round the corner to the gate, the fence
  box(P, "grass", [-30, 9.0], [G - 0.3, G], [-34, 30]); { const slab = (x: number, z: number, w: number, d: number) => rbox(P, "slab", [x, G + 0.012, z], [w, 0.05, d], 0.014, 0.05 * (r() - 0.5)); for (let i = 0; i < 4; i++) slab(2.6 + i * 0.86, -6.1 + 0.06 * (i % 2), 0.78, 0.86); for (let i = 0; i < 7; i++) slab(6.05 + 0.08 * (i % 2), -6.05 + i * 0.86, 0.84, 0.78); for (let i = 0; i < 3; i++) slab(6.95 + i * 0.8, -0.86 + 0.05 * (i % 2), 0.72, 0.84); }
  for (let z = -13; z < 13; z += 0.17) if (z < -1.45 || z > -0.3) { const y = 0.6 + 0.012 * Math.sin(z * 9); box(P, "picket", [8.57, 8.6], [G - 0.02, y - 0.06], [z - 0.045, z + 0.045]); vtx(P, "picket", [8.57, y - 0.06, z + 0.045, 8.57, y - 0.06, z - 0.045, 8.57, y, z, 8.6, y - 0.06, z - 0.045, 8.6, y - 0.06, z + 0.045, 8.6, y, z, 8.57, y - 0.06, z - 0.045, 8.6, y - 0.06, z - 0.045, 8.6, y, z, 8.57, y - 0.06, z - 0.045, 8.6, y, z, 8.57, y, z, 8.6, y - 0.06, z + 0.045, 8.57, y - 0.06, z + 0.045, 8.57, y, z, 8.6, y - 0.06, z + 0.045, 8.57, y, z, 8.6, y, z]); }
  for (const y of [-0.12, 0.34]) for (const [a, b] of [[-13.05, -1.5], [-0.25, 13]] as R2[]) box(P, "picket", [8.595, 8.64], [y - 0.04, y + 0.04], [a, b]); for (const z of [-1.46, -0.28]) { box(P, "picket", [8.53, 8.67], [G - 0.05, 0.78], [z - 0.07, z + 0.07]); rbox(P, "picket", [8.6, 0.8, z], [0.19, 0.05, 0.19], 0.015); }
  for (let x = -14; x < 8.5; x += 0.17) box(P, "picket", [x - 0.045, x + 0.045], [G - 0.02, 0.56], [-10.03, -10.0]); for (const y of [-0.12, 0.34]) box(P, "picket", [-14, 8.58], [y - 0.04, y + 0.04], [-10.06, -10.02]);
  // shrubs by the porch and the fence, a mailbox
  for (const [x, z, a, h, s] of [[4.7, -3.4, 0.5, 0.45, 1], [4.55, -2.6, 0.38, 0.34, 2], [4.4, 2.7, 0.44, 0.42, 3], [4.6, 3.5, 0.5, 0.5, 4], [7.9, 2.0, 0.42, 0.36, 5], [7.8, 3.0, 0.55, 0.48, 6], [7.95, -3.2, 0.45, 0.38, 7], [0.4, -4.6, 0.5, 0.45, 8], [0.5, -8.9, 0.7, 0.6, 9], [4.6, -8.8, 0.8, 0.62, 10], [6.2, -9.0, 0.6, 0.5, 11], [-1.4, -8.8, 0.7, 0.7, 12]]) bush(P, s % 2 ? "shrub" : "shrub2", [x, G + h * 0.62, z], [a, h, a * 0.9], s * 7);
  for (const [x, z] of [[4.5, -2.7], [4.3, 2.8], [7.7, 2.9], [7.8, 1.9]]) for (let i = 0; i < 7; i++) { const a = r() * TAU; ball(P, i % 2 ? "flowR" : "flowW", [x + 0.38 * Math.cos(a), G + 0.42 + 0.14 * r(), z + 0.36 * Math.sin(a)], [0.05, 0.035, 0.05], 8); }
  box(P, "beamO", [9.0, 9.1], [G, 0.72], [-1.95, -1.85]); rbox(P, "mail", [9.05, 0.86, -1.9], [0.44, 0.27, 0.24], 0.06);
  // the street: pavement, kerb, wet road, pavement, lawns, a lamp
  box(P, "walk", [8.98, 10.9], [G - 0.3, G + 0.02], [-40, 40], 2); box(P, "curb", [10.88, 11.1], [G - 0.3, G + 0.03], [-40, 40]); box(P, "road", [11.05, 17.4], [G - 0.4, G - 0.1], [-40, 40], 6); box(P, "curb", [17.35, 17.57], [G - 0.3, G + 0.03], [-40, 40]); box(P, "walk", [17.55, 19.3], [G - 0.3, G + 0.02], [-40, 40], 2); box(P, "grass", [19.28, 60], [G - 0.3, G + 0.005], [-40, 40]);
  for (let z = -36; z < 38; z += 4.4) box(P, "lane", [14.16, 14.3], [G - 0.15, G - 0.09], [z, z + 2.2]); cyl(P, "lamp", [10.5, G, 5.4], 0.12, 0.09, 0.5, 14); cyl(P, "lamp", [10.5, 0.1, 5.4], 0.05, 0.04, 3.7, 12); cyl(P, "lampG", [10.5, 3.79, 5.4], 0.13, 0.19, 0.4, 14); cyl(P, "lamp", [10.5, 4.18, 5.4], 0.23, 0.02, 0.2, 14);
  // houses across the street and one behind the porch: a box, a painted front, a gable roof, a chimney, a porch
  const house = (m: THREE.Matrix4, k: number) => at(P, m, (Q) => {     // local: front on z = 0 facing +z, 8 m wide
    box(Q, `hw${k}`, [-4, 4], [G - 0.1, 5.05], [-7, 0]); plane(Q, `front${k}`, [0, 2.35, 0.05], 8, 5.4); const y = 5.0, t = 7.7, o = 4.5;
    vtx(Q, "roofO", [-o, y, 0.5, 0, t, 0.5, 0, t, -7.3, -o, y, 0.5, 0, t, -7.3, -o, y, -7.3, 0, t, 0.5, o, y, 0.5, o, y, -7.3, 0, t, 0.5, o, y, -7.3, 0, t, -7.3]); vtx(Q, `hw${k}`, [-4, y, 0.06, 4, y, 0.06, 0, t - 0.32, 0.06]); bar(Q, "trimO", [-o, y - 0.06, 0.48], [0.05, t - 0.03, 0.48], 0.12, 0.16); bar(Q, "trimO", [o, y - 0.06, 0.48], [-0.05, t - 0.03, 0.48], 0.12, 0.16); plane(Q, "atticW", [0, 6.05, 0.1], 0.9, 0.9);
    box(Q, "brickO", [1.9, 2.6], [5.4, 8.3], [-3.4, -2.7]); box(Q, "trimO", [-1.7, 1.7], [2.35, 2.5], [0.08, 1.7]); box(Q, "roofO", [-1.85, 1.85], [2.49, 2.6], [0.08, 1.85]); for (const x of [-1.55, 1.55]) box(Q, "trimO", [x - 0.07, x + 0.07], [G, 2.36], [1.45, 1.59]); box(Q, "stoneO", [-1.7, 1.7], [G - 0.1, -0.12], [0.06, 1.75]); box(Q, "stoneO", [-0.8, 0.8], [G - 0.1, -0.24], [1.7, 2.1]);
  });
  const A = -Math.PI / 2; house(mtx([23.5, 0, -14.6], [0, A, 0]), 0); house(mtx([23, 0, -3.8], [0, A, 0]), 1); house(mtx([23.4, 0, 7], [0, A, 0]), 2); house(mtx([23.2, 0, 17.6], [0, A, 0]), 3); house(mtx([1.2, 0, -17], [0, 0, 0]), 3); house(mtx([-9.6, 0, -17.6], [0, 0, 0]), 1);
  return P;
};
const treesOut = (): TreeI[] => memo("v16:trees", () => {
  const r = rng(47), T: TreeI[] = [], put = (x: number, z: number, s: number, sp: Sp, far = false) => T.push({ x, y: G, z, s, sy: 0.92 + r() * 0.2, yaw: r() * 6.28, sp, far, tint: r(), seed: Math.floor(r() * 9999) + 1 });
  put(9.9, -6.4, 0.5, 3); put(9.9, 8.2, 0.52, 0); put(20.4, -9.2, 0.62, 0); put(20.6, 1.6, 0.6, 3); put(20.5, 12.2, 0.64, 0); put(6.8, -12.2, 0.6, 0); put(-4.0, -12.4, 0.66, 3); for (let i = 0; i < 9; i++) put(33 + 3 * r(), -26 + i * 6.4 + 2 * r(), 0.95 + 0.4 * r(), ([0, 2, 1] as const)[i % 3], true); for (let i = 0; i < 7; i++) put(-18 + i * 6.5 + 2 * r(), -28 - 3 * r(), 0.95 + 0.4 * r(), ([2, 0, 1] as const)[i % 3], true);
  return T;
});

// ================================================================ materials
const mats = (): Record<string, THREE.Material> => memo("v16:mats", () => {
  const map = (t: THREE.Texture, roughness: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map: t, roughness, ...o }), two = { side: THREE.DoubleSide };
  const M: Record<string, THREE.Material> = {
    floor: map(oakT(), 0.5), paper: map(paperT(), 0.95), kwall: std("#ead8b2", 0.95), ceil: std("#efe9dc", 0.95), beam: std("#8a5a38", 0.65), beamC: std("#8a5a38", 0.7), trim: std("#f3ecdc", 0.55), trimP: std("#e4dbc6", 0.7), cream: std("#ede0c2", 0.75), creamP: std("#e0d0ac", 0.8), sash: std("#f6f1e4", 0.55), sill: std("#f8f3e7", 0.35), brass: std("#c99b46", 0.35, 0.6), curtain: std("#eadfc6", 0.95, 0, two), rad: std("#e9e2d2", 0.45), mount: std("#fbf6ea", 0.9),
    jacket: std("#4b5f43", 0.95), jacketIn: std("#c98a3c", 0.95), scarf: std("#b8483a", 0.95), radio: std("#b8563a", 0.45), pot: std("#c2683f", 0.8), potB: std("#e6dcc6", 0.5), leaf: std("#4d8a4a", 0.7, 0, two), leaf2: std("#6fa052", 0.7, 0, two), rug: map(rugT(), 1, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), wood: std("#b27a48", 0.5), woodD: std("#6d452b", 0.6), black: std("#25262a", 0.5), tv: std("#0f1620", 0.12, 0.3),
    book0: std("#b5503c", 0.8), book1: std("#2f6f86", 0.8), book2: std("#dcaa46", 0.8), book3: std("#efe5cf", 0.8), book4: std("#4f6b4a", 0.8), fridge: std("#a9d3c4", 0.35), fridgeD: std("#b6ddcf", 0.3), steel: std("#c3c8ca", 0.3, 0.55), kid: map(kidT(), 0.8), magR: std("#d23a32", 0.4), magY: std("#f2c230", 0.4), magB: std("#2f6fb0", 0.4), cab: std("#4c7c84", 0.55), cabD: std("#588b92", 0.5), stone: std("#efe8d8", 0.3), sink: std("#6b7276", 0.3, 0.5), tile: map(tileT(), 0.3), seat: std("#d0813f", 0.7),
    china: std("#fbf6e9", 0.25), chinaB: std("#5f93a8", 0.3), chinaR: std("#cf5f41", 0.3), band: std("#3f7d92", 0.3, 0, two), glassJ: std("#bcd8dc", 0.1, 0, { transparent: true, opacity: 0.45, depthWrite: false }), jarA: std("#d8a24a", 0.5), jarB: std("#8a4a34", 0.5), jarC: std("#e8dcc0", 0.5), kettle: std("#d2492f", 0.25, 0.1), pan: std("#4a6f8a", 0.3, 0.1), apple: std("#b8322a", 0.4), orange: std("#ec8a28", 0.55),
    // outside
    siding: std("#7d97a6", 0.6, 0, two), sidingD: std("#4a5d69", 0.8, 0, two), trimO: std("#eceae0", 0.5), stoneO: std("#8f9290", 0.8), roofO: std("#50565f", 0.6, 0, two), boxO: std("#8a5636", 0.6), flowR: std("#d8463c", 0.6), flowW: std("#f6e7c8", 0.6), deck: std("#a08a70", 0.35), mat: std("#6b5138", 1), slab: map(wetT("slab", "#9aa2a6", 5), 0.3), walk: map(wetT("walk", "#9ba1a4", 9), 0.35), curb: std("#b4b8b8", 0.5), road: map(wetT("road", "#59616b", 15), 0.28, { metalness: 0.08 }), lane: std("#dcdccf", 0.4), picket: std("#f1efe6", 0.55), beamO: std("#7a5a40", 0.7), mail: std("#b83a30", 0.35),
    shrub: std("#49713c", 0.9), shrub2: std("#5d8646", 0.9), lamp: std("#2c3236", 0.5, 0.4), lampG: glow("#ffe3a8", 1.1), brickO: std("#94614e", 0.9), atticW: std("#f6cd86", 0.4),
  };
  for (let i = 0; i < 7; i++) M[`art${i}`] = map(artT(i), 0.8); for (let i = 0; i < 4; i++) { M[`hw${i}`] = std(HOUSES[i][0], 0.85, 0, two); M[`front${i}`] = map(facadeT(i), 0.75); }
  return M;
});
const M1 = <T extends THREE.Material>(k: string, f: () => T): T => memo(`v16:m:${k}`, f);
const ROOM_NOCAST = ["floor", "beamC", "paper", "kwall", "ceil", "trim", "trimP", "cream", "creamP", "sash", "sill", "rug", "curtain", "brass"];

// ================================================================ the front door, lamps
const leafParts = (): Parts => {                          // hinge on x = 0, the leaf runs to x = -0.93 behind z = 0 (its room side)
  const P: Parts = {}, w = 0.93, h = H.door.h - 0.018; box(P, "door", [-w, 0], [0.012, h], [-0.05, -0.004]);
  for (const s of [0, 1]) { const z: R2 = s ? [-0.062, -0.045] : [-0.009, 0.008]; for (const [a, b] of [[0.14, 0.66], [0.76, 1.3]] as R2[]) for (const [p, q] of [[-w + 0.1, -w / 2 - 0.025], [-w / 2 + 0.025, -0.1]] as R2[]) box(P, "doorP", [p, q], [a, b], z); for (let i = 0; i < 3; i++) { const x = -w + 0.1 + i * 0.252; box(P, "pane", [x, x + 0.226], [1.45, 1.92], s ? [-0.058, -0.046] : [-0.008, 0.004]); } box(P, "brass", [-w + 0.03, -w + 0.075], [0.95, 1.13], s ? [-0.063, -0.045] : [-0.009, 0.009]); const zc = s ? -0.1 : 0.045; ball(P, "brass", [-w + 0.053, 1.04, zc], 0.03, 20); cyl(P, "brass", [-w + 0.053, 1.04, Math.min(zc, s ? -0.05 : 0)], 0.011, 0.011, 0.05, 12, [Math.PI / 2, 0, 0]); }
  return P;
};
const FrontDoor: React.FC<{ open: number }> = ({ open }) => (
  <group position={[H.door.hinge, 0, H.z0]} rotation={[0, 1.62 * clamp01(open), 0]}>
    <PartsB id="v16leaf" build={leafParts} mats={memo("v16:leafM", () => ({ door: std("#3f7a69", 0.45), doorP: std("#356a5b", 0.5), pane: new THREE.MeshBasicMaterial({ color: "#c4d2da" }), brass: std("#d8ab4a", 0.3, 0.6) } as Record<string, THREE.Material>))} noCast={["pane"]} />
  </group>);
const lampMats = () => memo("v16:lampM", () => ({ metal: std("#4a3a2c", 0.4, 0.4), shade: glow("#ffd598", 1.12), bulb: glow("#fff0cf", 1.7), enamel: std("#d2683c", 0.35, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#ff9a50"), emissiveIntensity: 0.16 }), paper: glow("#ffe6bd", 1.0), rib: std("#d9b98a", 0.8) } as Record<string, THREE.Material>));
/** hanging lamps turn round their hooks, the floor lamp round its foot */
const Lamps: React.FC<{ shake: number }> = ({ shake: s }) => {
  const m = lampMats(), T = H.lamp;
  return (<>
    <group position={[T.table[0], 2.7, T.table[2]]} rotation={[0.05 * s, 0, 0.13 * s]}><PartsB id="v16pend" mats={m} noCast={["bulb"]} noShadow={["bulb"]} build={() => { const P: Parts = {}; cyl(P, "metal", [0, -0.03, 0], 0.05, 0.05, 0.035, 20); cyl(P, "metal", [0, -0.29, 0], 0.005, 0.005, 0.28, 8); cyl(P, "metal", [0, -0.32, 0], 0.035, 0.028, 0.06, 18); lathe(P, "enamel", [0, -0.5, 0], [[0.23, 0], [0.22, 0.03], [0.17, 0.1], [0.09, 0.165], [0.034, 0.19]], 40); ball(P, "bulb", [0, -0.45, 0], 0.052, 18); return P; }} /></group>
    <group position={[T.globe[0], 5.17, T.globe[2]]} rotation={[0.04 * s, 0, 0.075 * s]}><PartsB id="v16globe" mats={m} noCast={["paper"]} noShadow={["paper"]} build={() => { const P: Parts = {}; cyl(P, "metal", [0, -0.03, 0], 0.055, 0.055, 0.035, 20); cyl(P, "metal", [0, -0.74, 0], 0.006, 0.006, 0.72, 8); ball(P, "paper", [0, -1, 0], [0.3, 0.27, 0.3], 32); for (let i = -3; i <= 3; i++) { const y = i * 0.07, g = new THREE.TorusGeometry(0.301 * Math.sqrt(1 - (y / 0.27) ** 2), 0.004, 6, 48); g.rotateX(Math.PI / 2); g.translate(0, -1 + y, 0); add(P, "rib", g); } return P; }} /></group>
    <group position={[T.floor[0], 0, T.floor[2]]} rotation={[0.008 * s, 0, 0.022 * s]}><PartsB id="v16floorL" mats={m} noCast={["shade"]} noShadow={["shade"]} build={() => { const P: Parts = {}; cyl(P, "metal", [0, 0, 0], 0.15, 0.14, 0.025, 30); cyl(P, "metal", [0, 0.02, 0], 0.012, 0.012, 1.42, 12); lathe(P, "shade", [0, 1.38, 0], [[0.2, 0], [0.135, 0.28], [0.001, 0.281]], 36); lathe(P, "shade", [0, 1.38, 0], [[0.001, 0.02], [0.197, 0.02]], 36); return P; }} /></group>
    <group position={[-2.9, 2.912, -0.35]}><PartsB id="v16galL" mats={m} noCast={["shade"]} noShadow={["shade"]} build={() => { const P: Parts = {}; cyl(P, "metal", [0, 0, 0], 0.12, 0.11, 0.022, 26); cyl(P, "metal", [0, 0.02, 0], 0.011, 0.011, 1.18, 10); lathe(P, "shade", [0, 1.14, 0], [[0.17, 0], [0.12, 0.23], [0.001, 0.231]], 32); return P; }} /></group>
  </>);
};

// ================================================================ things on the shelves that fall
type Item = { id: string; from: V3; to: [number, number]; rot: V3; d: number; build: (P: Parts) => void };
const bookI = (k: string, h: number, w: number) => (P: Parts) => { box(P, k, [-w / 2, w / 2], [0, h], [-0.075, 0.075]); box(P, "pages", [-w / 2 + 0.005, w / 2 - 0.005], [0.006, h - 0.006], [-0.068, 0.078]); };
const HP = Math.PI / 2;
/** base point on the shelf, landing point on the floor (x, z), final turn, start 0..0.4; the landing spots stay clear of the door's swing, of mom's way and of the couch */
const ITEMS: Item[] = [
  { id: "globe", from: [1.76, 2.451, -3.47], to: [1.55, -2.48], rot: [HP + TAU, 0.6, 0.4], d: 0.06, build: (P) => { cyl(P, "woodD", [0, 0, 0], 0.07, 0.06, 0.02, 24); cyl(P, "brass", [0, 0.015, 0], 0.009, 0.009, 0.05, 10); ball(P, "sea", [0, 0.155, 0], 0.095, 28); for (const [x, y, z, a, b] of [[0.05, 0.19, 0.066, 0.036, 0.03], [-0.045, 0.15, 0.079, 0.03, 0.045], [0.03, 0.105, 0.072, 0.03, 0.02], [-0.02, 0.225, 0.052, 0.04, 0.02]]) ball(P, "land", [x, y, z], [a, b, 0.018], 12); const g = new THREE.TorusGeometry(0.106, 0.005, 8, 40, Math.PI * 1.15); g.rotateZ(-HP - 0.25); g.translate(0, 0.155, 0); add(P, "brass", g); } },
  { id: "bookA", from: [1.95, 2.451, -3.47], to: [1.7, -3.29], rot: [0, 0.7, HP], d: 0.0, build: bookI("book0", 0.22, 0.036) },
  { id: "bookB", from: [1.992, 2.451, -3.47], to: [1.71, -2.62], rot: [0, -0.5, HP + TAU], d: 0.1, build: bookI("book2", 0.24, 0.036) },
  { id: "bookC", from: [2.035, 2.451, -3.47], to: [3.0, -2.36], rot: [0, 1.3, -HP], d: 0.18, build: bookI("book1", 0.2, 0.036) },
  { id: "vase", from: [2.32, 2.451, -3.47], to: [1.72, -3.01], rot: [HP, 0, 0.9 + TAU], d: 0.14, build: (P) => { lathe(P, "chinaB", [0, 0, 0], [[0.001, 0], [0.045, 0], [0.075, 0.06], [0.07, 0.12], [0.035, 0.17], [0.045, 0.2], [0.035, 0.2], [0.026, 0.17], [0.001, 0.15]], 30); } },
  { id: "cup", from: [2.56, 2.451, -3.47], to: [2.98, -1.62], rot: [HP + 0.16, 0, 1.2 - TAU], d: 0.26, build: (P) => { box(P, "woodD", [-0.05, 0.05], [0, 0.045], [-0.05, 0.05]); lathe(P, "gold", [0, 0.044, 0], [[0.001, 0], [0.03, 0], [0.01, 0.03], [0.012, 0.055], [0.05, 0.09], [0.062, 0.17], [0.056, 0.17], [0.001, 0.09]], 28); for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(0.03, 0.006, 8, 20); g.translate(s * 0.072, 0.17, 0); add(P, "gold", g); } } },
  { id: "tin", from: [2.82, 2.451, -3.47], to: [2.97, -2.02], rot: [0, 0.9, Math.PI], d: 0.2, build: (P) => { rbox(P, "chinaR", [0, 0.055, 0], [0.2, 0.11, 0.14], 0.016); rbox(P, "gold", [0, 0.117, 0], [0.21, 0.03, 0.15], 0.012); ball(P, "gold", [0, 0.138, 0], 0.014, 12); } },
  { id: "robot", from: [-1.24, 1.901, -3.5], to: [-1.26, -2.86], rot: [-HP, 0.5, 0], d: 0.04, build: (P) => { for (const s of [-1, 1]) { rbox(P, "steel", [s * 0.025, 0.02, 0.005], [0.036, 0.04, 0.05], 0.008); rbox(P, "chinaB", [s * 0.056, 0.088, 0], [0.018, 0.07, 0.024], 0.007); ball(P, "gold", [s * 0.018, 0.159, 0.03], 0.0085, 12); } rbox(P, "chinaB", [0, 0.08, 0], [0.09, 0.09, 0.055], 0.012); rbox(P, "chinaR", [0, 0.085, 0.028], [0.05, 0.035, 0.01], 0.004); rbox(P, "steel", [0, 0.155, 0], [0.066, 0.05, 0.05], 0.012); cyl(P, "gold", [0, 0.178, 0], 0.003, 0.003, 0.03, 8); ball(P, "chinaR", [0, 0.212, 0], 0.008, 10); } },
  { id: "bookD", from: [-1.12, 1.901, -3.505], to: [-0.92, -3.05], rot: [0, 0.4, HP], d: 0.12, build: bookI("book4", 0.19, 0.04) },
  { id: "bell", from: [-0.93, 1.901, -3.5], to: [-0.84, -2.62], rot: [HP + 0.2, 0, -0.6], d: 0.16, build: (P) => { lathe(P, "pot", [0, 0, 0], [[0.001, 0], [0.036, 0], [0.05, 0.075], [0.053, 0.08], [0.044, 0.08], [0.001, 0.07]], 24); ball(P, "leaf", [0, 0.125, 0], [0.034, 0.06, 0.034], 16); ball(P, "leaf", [0.04, 0.115, 0], [0.014, 0.028, 0.014], 10); ball(P, "flowR", [0, 0.187, 0], 0.013, 10); } },
];
/** height of the base point above the floor when the thing lies in its final turn */
const restY = (it: Item) => memo(`v16:rest:${it.id}`, () => { const P: Parts = {}; it.build(P); const q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...it.rot, "YXZ")), v = new THREE.Vector3(); let m = 0; for (const gs of Object.values(P)) for (const g of gs) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) m = Math.min(m, v.fromBufferAttribute(p, i).applyMatrix4(q).y); } return 0.002 - m; });
const itemMats = (): Record<string, THREE.Material> => memo("v16:itemM", () => ({ ...mats(), sea: std("#3f86a0", 0.35), land: std("#c9a452", 0.6), gold: std("#dcae48", 0.3, 0.55), pages: std("#f4ecd8", 0.9) }));
const itemAt = (it: Item, fall: number): { p: V3; r: V3 } => {
  const u = clamp01((fall - it.d) / 0.74), s = clamp01((u - 0.22) / 0.56), b = clamp01((u - 0.78) / 0.22), sl = ss(0, 0.22, u), y1 = restY(it), edge = it.from[2] + 0.16 * sl, [fx, fy] = it.from;
  // slide over the edge, fall along a parabola, one small hop
  return { p: [lerp(fx, it.to[0], 0.94 * s + 0.06 * ss(0, 1, b)), lerp(fy, y1, s * s) + 0.07 * Math.sin(Math.PI * b) * (1 - 0.3 * b), lerp(edge, it.to[1], s)], r: [lerp(0, it.rot[0], s), lerp(0, it.rot[1], s), lerp(0, it.rot[2], s)] };
};
const ShelfThings: React.FC<{ fall: number; shake: number }> = ({ fall, shake }) => <>{ITEMS.map((it, i) => { const { p, r } = itemAt(it, fall), k = fall < it.d ? shake * 0.004 * (i % 2 ? 1 : -1) : 0; return <group key={it.id} position={[p[0] + k, p[1], p[2]]} rotation={new THREE.Euler(r[0], r[1], r[2] + 4 * k, "YXZ")}><PartsB id={`v16it:${it.id}`} build={() => { const P: Parts = {}; it.build(P); return P; }} mats={itemMats()} /></group>; })}</>;

// ================================================================ the fork
const forkGeo = () => memo("v16:fork", () => {
  const s = new THREE.Shape(), n = 4, tw = 0.0042, gap = 0.0034, W = n * tw + (n - 1) * gap, y0 = 0.086, y1 = 0.101, y2 = 0.1375, L: R2[] = [];
  // the right half of the outline from the bottom of the handle to the head, then the tines from right to left, then the left half
  const half: R2[] = [[0.0035, -0.0625], [0.0062, -0.0605], [0.0072, -0.056], [0.0068, -0.04], [0.0055, -0.015], [0.0042, 0.02], [0.0036, 0.05], [0.0038, 0.066], [0.0062, 0.075], [0.0108, 0.081], [W / 2, y0], [W / 2, y1]];
  L.push(...half); for (let i = 0; i < n; i++) { const r = W / 2 - i * (tw + gap), l = r - tw; for (const q of [0.25, 0.5, 0.75]) L.push([r - 0.0002, lerp(y1, y2, q)]); L.push([r - 0.0008, y2 - 0.001], [(r + l) / 2, y2], [l + 0.0008, y2 - 0.001]); for (const q of [0.75, 0.5, 0.25]) L.push([l + 0.0002, lerp(y1, y2, q)]); L.push([l, y1]); if (i < n - 1) L.push([l - gap / 2, y1 - 0.0016], [l - gap, y1]); }
  L.push(...half.slice(0, -1).reverse().map(([x, y]) => [-x, y] as R2)); L.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0006, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -0.0006);
  const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = clamp01((y - 0.045) / 0.093), b = clamp01((-0.01 - y) / 0.052); p.setZ(i, p.getZ(i) - 0.009 * Math.sin(Math.PI * Math.min(1, a * 1.15)) + 0.012 * a * a * a + 0.003 * b * b); } g.computeVertexNormals(); return g;
});
export const Fork: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => (
  <group matrixAutoUpdate={false} matrix={matrix}><mesh geometry={forkGeo()} material={M1("fork", () => std("#dfe3e6", 0.24, 0.6, { envMapIntensity: 3 }))} castShadow receiveShadow layers={NOINK} frustumCulled={false} /></group>);

// ================================================================ the car
/** CAR SPACE: metres, wheels on y = 0, nose +z, roof +y, the driver's side +x. seat = where the driver's hips go (pelvis bone about 0.08 above it), wheel = centre of the steering wheel (radius 0.17, tilted by WHEEL_TILT
 *  about x), window = the middle of the OPEN driver's window, eye = about the driver's eyes, look = a good camera point outside that window */
export const CAR16 = { L: 4.35, W: 1.76, H: 1.56, axles: [-1.28, 1.28] as R2, R: 0.32, seat: [0.38, 0.46, -0.04] as V3, wheel: [0.38, 0.88, 0.44] as V3, wheelR: 0.17, wheelTilt: 0.44, window: [0.75, 1.22, 0.4] as V3, eye: [0.38, 1.18, 0.06] as V3, floor: 0.24, belt: 0.95, roofIn: 1.49, look: [1.75, 1.28, 0.75] as V3 };
export const WALL_CAR: THREE.Matrix4 = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)).setPosition(...H.car.at);
/** a point of car space in the world when the car hangs on the wall */
export const carToWorld = (p: V3): V3 => [H.car.at[0] - p[0], H.car.at[1] + p[2], H.car.at[2] + p[1]];
/** puts its children into car space on the wall. `k` 0..1 shrinks them toward the middle of the car */
export const WallCarFrame: React.FC<{ k?: number; children?: React.ReactNode }> = ({ k = 1, children }) => {
  const s = Math.max(1e-4, clamp01(k)); return <group matrixAutoUpdate={false} matrix={WALL_CAR}><group position={[0, 0.78 * (1 - s), 0]} scale={s}>{children}</group></group>;
};
const carParts = (): Parts => {
  const P: Parts = {}, hw = CAR16.W / 2, [ar, af] = CAR16.axles, arch = 0.42, yb = 0.3;
  const extr = (pts: R2[] | THREE.Shape, w: number, xc: number, bs = 0, bt = 0) => { const sh = Array.isArray(pts) ? new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))) : pts, d = w - 2 * bt, g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bt > 0, bevelSize: bs, bevelThickness: bt, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -d / 2); g.rotateY(-HP); g.translate(xc, 0, 0); return g; };
  // the two sides (0.14 thick, wheel arches cut in); between them the bonnet and the boot, 6 mm lower: a real panel gap
  const low: R2[] = [[-2.06, 0.3], [-2.1, 0.46], [-2.1, 0.76], [-2.02, 0.87], [-1.42, 0.9], [1.1, 0.9], [1.86, 0.82], [2.06, 0.72], [2.1, 0.5], [2.05, 0.3]], side = new THREE.Shape(); low.forEach(([z, y], i) => (i ? side.lineTo(z, y) : side.moveTo(z, y))); for (const a of [af, ar]) { side.lineTo(a + arch, yb); side.absarc(a, yb, arch, 0, Math.PI, false); }
  for (const s of [-1, 1]) add(P, "paint", extr(side, 0.14, s * (hw - 0.07), 0.05, 0.03));
  add(P, "paint", extr([[0.98, 0.72], [1.74, 0.72], [1.74, 0.31], [2.144, 0.31], [2.144, 0.5], [2.105, 0.742], [1.875, 0.864], [1.1, 0.944], [0.98, 0.944]], 1.5, 0)); add(P, "paint", extr([[-2.144, 0.31], [-1.76, 0.31], [-1.76, 0.72], [-1.2, 0.72], [-1.2, 0.944], [-1.42, 0.944], [-2.042, 0.914], [-2.144, 0.784]], 1.5, 0));
  box(P, "dark", [-0.62, 0.62], [0.26, 0.73], [0.96, 1.75]); box(P, "dark", [-0.62, 0.62], [0.26, 0.73], [-1.77, -1.19]); box(P, "dark", [-0.745, 0.745], [0.2, CAR16.floor], [-1.25, 1.0]);
  for (const s of [-1, 1]) { const o = (a: number, b: number): R2 => (s > 0 ? [a, b] : [-b, -a]);
    box(P, "card", o(0.715, 0.745), [0.24, 0.93], [-1.2, 0.98]); rbox(P, "tan", [s * 0.7, 0.68, 0.18], [0.06, 0.07, 0.6], 0.025); rbox(P, "tan", [s * 0.7, 0.68, -0.72], [0.06, 0.07, 0.5], 0.025); rbox(P, "trimC", [s * 0.785, 0.958, -0.1], [0.12, 0.03, 2.3], 0.012);      // inner doors, arm rests, the belt line
    for (const z of [-1.24, -0.1, 1.03]) box(P, "dark", o(hw - 0.012, hw + 0.005), [0.33, 0.915], [z - 0.006, z + 0.006]); for (const z of [0.12, -0.96]) rbox(P, "chrome", [s * (hw + 0.012), 0.8, z], [0.035, 0.03, 0.17], 0.012); box(P, "trimC", o(hw - 0.04, hw + 0.012), [0.24, 0.34], [ar + arch - 0.02, af - arch + 0.02]); rbox(P, "chrome", [s * (hw + 0.004), 0.56, 0], [0.018, 0.025, 1.62], 0.007);
    // the greenhouse: posts lean in from the belt to the roof
    const B = (z: number): V3 => [s * 0.8, 0.94, z], R = (z: number): V3 => [s * 0.665, 1.5, z]; bar(P, "paint", B(1.12), R(0.28), 0.055, 0.06); bar(P, "paint", B(-0.1), R(-0.12), 0.045, 0.085, [0, 0, 1]); bar(P, "paint", B(-1.42), R(-0.9), 0.055, 0.09); bar(P, "paint", [s * 0.665, 1.5, 0.32], [s * 0.665, 1.5, -0.94], 0.065, 0.06);
    const g = (a: number, b: number, c: number, d: number) => quad(P, "glass", [s * 0.79, 0.965, a], [s * 0.79, 0.965, b], [s * 0.676, 1.478, d], [s * 0.676, 1.478, c]); if (s < 0) g(1.04, -0.07, 0.27, -0.09); g(-0.14, -1.35, -0.15, -0.88);
    rbox(P, "paint", [s * (hw + 0.07), 1.02, 0.94], [0.16, 0.12, 0.09], 0.035); rbox(P, "mirror", [s * (hw + 0.07), 1.02, 0.893], [0.13, 0.09, 0.008], 0.003); rbox(P, "amber", [s * (hw + 0.07), 1.02, 0.988], [0.12, 0.03, 0.014], 0.005);
    // lamps that wrap over the wings: seen from the front, from the side and from above
    cyl(P, "chrome", [s * 0.6, 0.665, 2.0], 0.125, 0.118, 0.17, 32, [HP, 0, 0]); cyl(P, "lens", [s * 0.6, 0.665, 2.1], 0.1, 0.09, 0.083, 32, [HP, 0, 0]); rbox(P, "amber", [s * 0.79, 0.81, 1.96], [0.13, 0.1, 0.24], 0.03); rbox(P, "tail", [s * 0.79, 0.84, -2.03], [0.13, 0.2, 0.2], 0.03); rbox(P, "amber", [s * 0.655, 0.84, -2.045], [0.11, 0.17, 0.17], 0.03); rbox(P, "amber", [s * (hw + 0.004), 0.66, 1.88], [0.016, 0.04, 0.09], 0.005);
    // front seats
    const c = s * 0.38; rbox(P, "tan", [c, 0.385, 0.0], [0.5, 0.15, 0.52], 0.06); at(P, mtx([c, 0.42, -0.27], [-0.16, 0, 0]), (Q) => { rbox(Q, "tan", [0, 0.31, 0], [0.48, 0.62, 0.12], 0.05); rbox(Q, "tanD", [0, 0.31, 0.0625], [0.28, 0.5, 0.012], 0.004); rbox(Q, "tan", [0, 0.71, -0.02], [0.25, 0.15, 0.09], 0.04); for (const d of [-0.05, 0.05]) cyl(Q, "chrome", [d, 0.58, -0.02], 0.007, 0.007, 0.1, 8); }); bar(P, "dark", [s * 0.66, 1.38, -0.17], [s * 0.69, 0.42, -0.2], 0.012, 0.05, [1, 0, 0]);
  }
  rbox(P, "paint", [0, 1.53, -0.31], [1.37, 0.06, 1.3], 0.028); rbox(P, "lining", [0, 1.493, -0.31], [1.24, 0.03, 1.2], 0.012); rbox(P, "dark", [0, 1.561, -0.12], [0.74, 0.012, 0.5], 0.005);
  bar(P, "paint", [-0.665, 1.5, 0.3], [0.665, 1.5, 0.3], 0.06, 0.055); bar(P, "paint", [-0.665, 1.5, -0.93], [0.665, 1.5, -0.93], 0.06, 0.055); rbox(P, "trimC", [0, 0.95, 1.1], [1.5, 0.035, 0.12], 0.014);
  quad(P, "glass", [-0.755, 0.975, 1.115], [0.755, 0.975, 1.115], [0.64, 1.48, 0.33], [-0.64, 1.48, 0.33]); quad(P, "glass", [0.755, 0.97, -1.42], [-0.755, 0.97, -1.42], [-0.64, 1.48, -0.955], [0.64, 1.48, -0.955]);
  // back seat, parcel shelf, console with a gear lever
  rbox(P, "tan", [0, 0.39, -0.85], [1.38, 0.16, 0.5], 0.06); at(P, mtx([0, 0.44, -1.06], [-0.2, 0, 0]), (Q) => { rbox(Q, "tan", [0, 0.27, 0], [1.38, 0.54, 0.13], 0.05); for (const x of [-0.36, 0.36]) rbox(Q, "tanD", [x, 0.27, 0.0675], [0.46, 0.42, 0.012], 0.004); }); rbox(P, "trimC", [0, 0.955, -1.3], [1.4, 0.03, 0.28], 0.01);
  rbox(P, "trimC", [0, 0.4, 0.2], [0.2, 0.34, 1.1], 0.04); cyl(P, "chrome", [0, 0.56, 0.42], 0.009, 0.008, 0.13, 10); ball(P, "dark", [0, 0.7, 0.42], 0.026, 14);
  // the dashboard: two dials in front of the driver, vents, a radio, a glove box; the steering wheel on its column
  rbox(P, "trimC", [0, 0.79, 0.8], [1.42, 0.24, 0.32], 0.06); rbox(P, "tan", [0, 0.9, 0.82], [1.4, 0.05, 0.36], 0.022); rbox(P, "trimC", [0.38, 0.935, 0.76], [0.42, 0.06, 0.2], 0.028); box(P, "trimC", [-0.72, 0.72], [0.24, 0.72], [0.9, 0.97]); rbox(P, "woodC", [-0.02, 0.8, 0.638], [1.32, 0.05, 0.012], 0.004);
  for (const d of [-0.075, 0.075]) { cyl(P, "dial", [0.38 + d, 0.858, 0.632], 0.05, 0.05, 0.02, 28, [HP, 0, 0]); const g = new THREE.TorusGeometry(0.05, 0.006, 8, 30); g.translate(0.38 + d, 0.858, 0.631); add(P, "chrome", g); at(P, mtx([0.38 + d, 0.858, 0.628], [0, 0, 0.7 * Math.sign(d)]), (Q) => box(Q, "needle", [-0.003, 0.003], [-0.005, 0.04], [-0.002, 0.001])); }
  rbox(P, "dark", [0, 0.725, 0.636], [0.24, 0.075, 0.02], 0.006); box(P, "needle", [-0.08, 0.08], [0.732, 0.738], [0.62, 0.6245]); for (const x of [-0.09, 0.09]) cyl(P, "chrome", [x, 0.708, 0.6], 0.012, 0.012, 0.03, 14, [HP, 0, 0]); rbox(P, "tanD", [-0.42, 0.72, 0.638], [0.4, 0.1, 0.014], 0.005); for (const x of [-0.66, 0.66, 0.13, -0.13]) rbox(P, "dark", [x, 0.862, 0.638], [0.085, 0.045, 0.014], 0.005);
  at(P, mtx(CAR16.wheel, [CAR16.wheelTilt, 0, 0]), (Q) => { add(Q, "dark", new THREE.TorusGeometry(CAR16.wheelR, 0.0155, 14, 52)); rbox(Q, "trimC", [0, 0, 0.006], [0.12, 0.085, 0.034], 0.016); for (const a of [HP, -HP, Math.PI]) bar(Q, "chrome", [0.05 * Math.sin(a), 0.035 * Math.cos(a), 0.006], [0.164 * Math.sin(a), 0.164 * Math.cos(a), 0.002], 0.03, 0.011, [0, 0, 1]); cyl(Q, "trimC", [0, 0, 0.01], 0.032, 0.036, 0.26, 18, [HP, 0, 0]); });
  rbox(P, "dark", [0, 1.42, 0.22], [0.24, 0.07, 0.03], 0.013); rbox(P, "mirror", [0, 1.42, 0.2035], [0.215, 0.05, 0.006], 0.002); cyl(P, "dark", [0, 1.44, 0.235], 0.008, 0.008, 0.06, 8);
  // nose and tail: grille, bumpers, blank plates, wipers
  rbox(P, "dark", [0, 0.655, 2.125], [0.86, 0.13, 0.05], 0.02); for (const y of [0.625, 0.685]) rbox(P, "chrome", [0, y, 2.15], [0.82, 0.014, 0.012], 0.004); rbox(P, "chrome", [0, 0.42, 2.115], [1.74, 0.12, 0.12], 0.045); rbox(P, "chrome", [0, 0.42, -2.115], [1.74, 0.12, 0.12], 0.045); rbox(P, "plate", [0, 0.62, -2.147], [0.46, 0.12, 0.02], 0.006); for (const x of [-0.36, 0.22]) bar(P, "dark", [x, 0.975, 1.13], [x + 0.42, 1.02, 1.09], 0.018, 0.014);
  // wheels with hub caps
  for (const s of [-1, 1]) for (const z of [ar, af]) { const x = s * 0.745, w = 0.2, R = CAR16.R, prof: R2[] = [[0.2, -w * 0.46], [R - 0.045, -w / 2], [R - 0.012, -w * 0.42], [R, -w * 0.24], [R, w * 0.24], [R - 0.012, w * 0.42], [R - 0.045, w / 2], [0.2, w * 0.46]]; at(P, mtx([x, R, z], [0, 0, 0]), (Q) => { const t = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 44); t.rotateZ(HP); add(Q, "tyre", t); const o = s * w * 0.4; cyl(Q, "rim", [-0.08 * s, 0, 0], 0.205, 0.205, 0.08 + w * 0.4, 32, [0, 0, -s * HP]); const cap = new THREE.SphereGeometry(0.15, 24, 10, 0, TAU, 0, HP * 0.62); cap.scale(1, 0.32, 1); cap.translate(0, -0.02, 0); cap.rotateZ(-s * HP); cap.translate(o, 0, 0); add(Q, "chrome", cap); const ring = new THREE.TorusGeometry(0.235, 0.012, 8, 40); ring.rotateY(HP); ring.translate(s * w * 0.475, 0, 0); add(Q, "white", ring); }); }
  return P;
};
const carMats = (color: string, hz: number): Record<string, THREE.Material> => ({
  ...memo("v16:car:m", () => ({ dark: std("#17181b", 0.75), trimC: std("#3b3431", 0.7), card: std("#a87a50", 0.75), tan: std("#d3a272", 0.65), tanD: std("#b98557", 0.7), lining: std("#e6d9c0", 0.95), chrome: std("#cdd2d4", 0.25, 0.55, { envMapIntensity: 2 }), glass: std("#a9c0cb", 0.05, 0, { transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }), lens: std("#f2efe2", 0.15, 0, { emissive: new THREE.Color("#ffeec6"), emissiveIntensity: 0.25 }), tail: std("#8e1a16", 0.25, 0, { emissive: new THREE.Color("#ff2418"), emissiveIntensity: 0.15 }), mirror: std("#7f95a6", 0.08, 0.5), dial: std("#f1ead6", 0.5, 0, { emissive: new THREE.Color("#ffe6b0"), emissiveIntensity: 0.25 }), needle: std("#d8432c", 0.5), woodC: std("#7c4a2a", 0.4), plate: std("#e4e2d6", 0.55), tyre: std("#222224", 0.9, 0, { side: THREE.DoubleSide }), rim: std("#8d2a26", 0.4), white: std("#efe9da", 0.7) } as Record<string, THREE.Material>)),
  paint: memo(`v16:car:p${color}`, () => std(color, 0.32, 0.12, { envMapIntensity: 1.7 })), amber: memo(`v16:car:a${hz}`, () => std("#c8801e", 0.25, 0, { emissive: new THREE.Color("#ff9a1c"), emissiveIntensity: 0.1 + 0.42 * hz })),
});
/** the car with an honest cabin (car space, see CAR16); hazard 0..1 = the amber lamps and their light on the wall */
export const CarCabin: React.FC<{ color?: string; hazard?: number; shadows?: boolean }> = ({ color = "#b3282c", hazard = 0, shadows = true }) => {
  const h = clamp01(hazard);
  return (<>
    <PartsB id="v16car" build={carParts} mats={carMats(color, Math.round(h * 10))} noCast={shadows ? ["glass", "amber", "lens", "tail", "mirror", "needle", "dial"] : Object.keys(carMats(color, 0))} noShadow={["glass"]} />
    <pointLight position={[0, 1.0, 2.25]} color="#ff9a2a" intensity={2.6 * h} distance={3} decay={1.6} /><pointLight position={[0, 1.05, -2.2]} color="#ff9a2a" intensity={2.6 * h} distance={3} decay={1.6} />
  </>);
};

// ================================================================ wet glass
const glassMat = () => memo("v16:glass", () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uOut: { value: 0 }, uAmt: { value: 1 }, uClear: { value: new THREE.Vector3(0, -9, 0.1) } },
  vertexShader: /* glsl */ `varying vec2 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.zy; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `
    varying vec2 vP; uniform float uT, uOut, uAmt; uniform vec3 uClear; ${UNTONE_GLSL}
    float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1130) + 0.071); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 57.31); }
    vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 41.7)); }
    // a drop is a little lens: the sky lies at its bottom, the ground at its top. d = -1..1 inside; returns colour, alpha
    vec4 lens(vec2 d, float aa) { float l = length(d), m = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, l); if (m <= 0.0) return vec4(0.0);
      vec3 c = mix(vec3(0.36, 0.43, 0.50), vec3(0.91, 0.95, 0.98), 1.0 - smoothstep(-0.6, 0.55, d.y + 0.2 * d.x)); c = mix(c, vec3(0.24, 0.30, 0.37), 0.55 * smoothstep(0.62, 1.0, l)); c = mix(c, vec3(1.0), 1.0 - smoothstep(0.12, 0.3, length(d - vec2(-0.3, 0.36)))); return vec4(c, m * mix(0.5, 0.82, smoothstep(0.4, 1.0, l))); }
    vec4 over(vec4 a, vec4 b) { float o = b.a + a.a * (1.0 - b.a); return vec4(o > 1e-4 ? (b.rgb * b.a + a.rgb * a.a * (1.0 - b.a)) / o : vec3(0.0), o); }
    vec4 beads(float s, float seed, float dens, float keep, float px) {     // sitting drops that slowly swell and dry
      vec2 q = vP / s, i = floor(q), f = fract(q) - 0.5, r = h2(i + seed); float on = step(h1(i + seed + 7.3), dens), life = fract(uT * (0.02 + 0.03 * r.x) + r.y), g = smoothstep(0.0, 0.18, life) * (1.0 - smoothstep(0.86, 1.0, life));
      float R = (0.13 + 0.2 * h1(i + seed + 3.1)) * g * keep; if (on < 0.5 || R < 0.01) return vec4(0.0); vec2 d = (f - (r - 0.5) * 0.36) / R; d.y *= 0.88; return lens(d, clamp(px / (R * s), 0.02, 1.0)); }
    vec4 runs(float w, float seed, float keep, float px) {                  // drops that run down and leave a thin trail
      float c = floor(vP.x / w), r = h1(vec2(c, seed)), r2 = h1(vec2(c + 13.0, seed)); if (r2 > 0.62) return vec4(0.0); float H = 1.5 + 0.9 * r, v = 0.12 + 0.2 * r2, y = vP.y + v * uT + 0.05 * sin(uT * (0.7 + r) + 6.28 * r2);
      float u = fract(y / H + r) * H, x0 = (c + 0.5) * w + 0.2 * w * sin(vP.y * 7.0 + 6.28 * r) + 0.07 * w * sin(vP.y * 23.0 + 9.0 * r2), R = 0.0062 + 0.003 * r; vec2 d = vec2(vP.x - x0, u - R * 1.4) / vec2(R, R * 1.4); if (d.y > 0.0) d.y *= 0.72; vec4 head = lens(d / max(keep, 0.3), clamp(px / R, 0.02, 1.0));
      float L = 0.34 + 0.3 * r2, k = clamp(1.0 - u / L, 0.0, 1.0), hw = 0.0011 + 0.0028 * k, e = abs(vP.x - x0), t = (1.0 - smoothstep(hw - px * 0.5, hw + px, e)) * step(R, u) * k; vec4 tr = vec4(mix(vec3(0.85, 0.91, 0.95), vec3(0.42, 0.50, 0.57), smoothstep(-hw, hw, vP.x - x0)), 0.42 * t * keep); return over(tr, head); }
    void main() {
      float px = max(length(fwidth(vP)) * 0.7, 1e-5), k = smoothstep(uClear.z * 0.55, uClear.z * 1.35, length((vP - uClear.xy) * vec2(1.0, 0.8))), keep = mix(0.42, 1.0, k);
      // the pane itself: from the street it mirrors the bright sky, softly, more toward the top
      float sky = smoothstep(1.6, 2.85, vP.y + 0.16 * sin(vP.x * 2.4 + 0.6)) ; vec4 c = vec4(mix(vec3(0.72, 0.79, 0.84), vec3(0.86, 0.91, 0.95), sky), mix(0.035, 0.05 + 0.2 * sky, uOut));
      c = over(c, beads(0.021, 3.0, 0.42 * mix(0.5, 1.0, k), keep, px) * vec4(1.0, 1.0, 1.0, 0.8 * uAmt)); c = over(c, beads(0.047, 17.0, 0.34 * mix(0.25, 1.0, k), keep, px) * vec4(1.0, 1.0, 1.0, uAmt)); c = over(c, runs(0.083, 5.0, keep, px) * vec4(1.0, 1.0, 1.0, uAmt)); c = over(c, runs(0.137, 29.0, keep, px) * vec4(1.0, 1.0, 1.0, uAmt));
      gl_FragColor = vec4(untoneNeutral(pow(max(c.rgb, vec3(0.0)), vec3(2.2))), c.a);
    }`,
}));
const WetGlass: React.FC<{ w: number; out: boolean; amount: number; face?: V3 }> = ({ w, out, amount, face }) => {
  const st = useStage(), m = glassMat(), U = m.uniforms, e = st.cam.pos, x = H.win.glass, c = U.uClear.value as THREE.Vector3; U.uT.value = w / 30; U.uOut.value = out ? 1 : 0; U.uAmt.value = Math.min(1, amount);
  // from the street the glass in front of his face carries fewer and smaller drops: the spot where the line from the lens to the face crosses the pane
  if (out && face && e[0] > x + 0.05) { const t = (x - e[0]) / (face[0] - e[0]); c.set(lerp(e[2], face[2], t), lerp(e[1], face[1], t), 0.24 * (1 - 0.6 * t)); } else c.set(0, -9, 0.1);
  return <mesh position={[x, (H.win.y[0] + H.win.y[1]) / 2, 0.5]} rotation={[0, Math.PI / 2, 0]} material={m} layers={NOINK} renderOrder={out ? 15 : 25}><planeGeometry args={[2.16, 2.33]} /></mesh>;
};
/** drops that hit the outer sill and the slabs: tiny crowns, each on its own beat */
const Splashes: React.FC<{ w: number; amount: number }> = ({ w, amount }) => <Inst geo={memo("v16:splG", () => { const g = new THREE.TorusGeometry(1, 0.16, 5, 14); g.rotateX(HP); return g; })} mat={M1("spl", () => new THREE.MeshBasicMaterial({ color: "#e3edf3", transparent: true, opacity: 0.5, depthWrite: false }))} count={90} fill={(im) => {
  const r = rng(91), t = w / 30; for (let i = 0; i < 90; i++) { const a = r(), b = r(), c = r(), q = t * (1.4 + c) + a, n = Math.floor(q), u = q - n, j = (k: number) => { const v = Math.sin(n * 12.9898 + i * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); }, on = u < 0.3 && b < amount, s = 0.006 + 0.03 * u; const p: V3 = i < 26 ? [3.44 + 0.07 * j(1), 0.534, -0.75 + 2.5 * j(2)] : i < 60 ? [5.7 + 0.8 * j(1), G + 0.042, -6.3 + 5.8 * j(2)] : [1.9 + 1.2 * j(1), -0.184, -5.56 + 0.34 * j(2)]; setInst(im, i, on ? p : [0, -9, 0], [0, 0, 0], on ? [s, s * (1.2 - 3.6 * u), s] : 0.0001); }
}} />;

// ================================================================ clues: a wet palm-sized umbrella and a fork on the sill, a hoof print on the rug
const Clues: React.FC = () => {
  const s = 0.17, wet = M1("wet", () => std("#c9d6dd", 0.06, 0, { transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  return (<>
    {/* it lies on its rim and on the end of the handle: the shaft makes 29.9 deg with the sill */}
    <Umbrella m={mtx([3.07, H.sill.y + 0.0112, 1.14], [(60.1 * Math.PI) / 180, 0.3, 0], s)} color="#d8413a" />
    <mesh position={[3.1, H.sill.y + 0.0035, 1.25]} rotation={[-HP, 0, 0.3]} scale={[0.085, 0.13, 1]} material={wet} layers={NOINK}><circleGeometry args={[1, 32]} /></mesh>
    <Inst geo={memo("v16:dropG", () => { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(1, 0.45, 1); return g; })} mat={M1("dropS", () => std("#dce8ee", 0.05, 0, { transparent: true, opacity: 0.7, depthWrite: false }))} count={16} fill={(im) => { const r = rng(5); for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 0.09 + 0.1 * r(), q = 0.003 + 0.004 * r(); setInst(im, i, [3.08 + d * 0.8 * Math.cos(a), H.sill.y + 0.001 + 0.3 * q, 1.24 + d * 1.3 * Math.sin(a)], [0, 0, 0], q); } }} />
    <Fork matrix={memo("v16:forkM", () => { const y = new THREE.Vector3(-0.3, 0, 0.954).normalize(), z = new THREE.Vector3(0, 1, 0); return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(3.04, H.sill.y + 0.0105, 0.84); })} />
    <mesh position={[1.42, 0.0105, 1.16]} rotation={[-HP, 0, 0.5]} material={M1("hoof", () => new THREE.MeshStandardMaterial({ map: hoofT(), transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))} receiveShadow layers={NOINK}><planeGeometry args={[0.19, 0.2]} /></mesh>
  </>);
};

// ================================================================ the house
export type Home16Props = { f: number; w?: number; target: V3; size?: number; door?: number; front?: boolean; car?: number; hazard?: number; fall?: number; shake?: number; clues?: boolean; rain?: number; /** the gallery's railing (default true): switch it off when the camera has to pass it on the way to the car */ rail?: boolean; carColor?: string };
const Core: React.FC<Home16Props & { street?: boolean; face?: V3 }> = ({ f, w = f, target, size = 5, door = 0, front = false, car = 0, hazard = 0, fall = 0, shake = 0, clues = true, rain = 1, rail = true, carColor, street = false, face }) => {
  const grass = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", roughness: "ten/grass004/roughness.jpg", repeat: [0.22, 0.22], roughnessValue: 0.75, color: "#a3b57c" });
  if (!grass) return null;
  const m = mats(), out = memo("v16:outMats", () => ({ ...m, grass })), T = H.lamp;
  return (<>
    {/* the key comes in through the window wall: grey-blue daylight, high enough to clear the trees; warm lamps answer it inside */}
    <LookRig look="bank" background sunWorld={street ? [0.8, 0.66, -0.16] : [0.76, 0.6, 0.25]} target={target} shadowSize={size} keyColor="#e3ecf5" keyI={street ? 2.3 : 2.1} sky="#cddae6" ground="#a08a70" fillI={street ? 1.15 : 1.05} bg="#c6d0d8" fog={["#c6d0d8", 18, 80]} envI={0.3} />
    <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.25} rotation={40} />
    <mesh material={M1("sky", () => new THREE.MeshBasicMaterial({ map: skyT(), side: THREE.BackSide, fog: false, depthWrite: false }))} position={[6, G, 0]} layers={NOINK} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[140, 48, 32]} /></mesh>
    <PartsB id="v16room" build={room} mats={m} noCast={ROOM_NOCAST} /><PartsB id="v16kit" build={kitchen} mats={m} noCast={["tile", "steel"]} />{rail ? <PartsB id="v16rail" build={rails} mats={m} noCast={["trim"]} /> : null}{front ? <PartsB id="v16front" build={frontWall} mats={m} noCast={["paper", "trim", "trimP"]} /> : street ? null : <PartsB id="v16apron" build={apron} mats={m} noCast={["floor"]} />}
    <group position={[0.0025 * shake, 0.0015 * Math.abs(shake), 0.004 * shake]}><PartsB id="v16dish" build={dishes} mats={m} noCast={["glassJ", "band"]} noShadow={["glassJ"]} /></group>
    <Couch matrix={memo("v16:couchM", () => mtx(H.couch.at))} color="#7b9a62" pillow="#e0a942" />
    <ShelfThings fall={fall} shake={shake} /><Lamps shake={shake} /><FrontDoor open={door} />{clues ? <Clues /> : null}
    {car > 0.001 ? <WallCarFrame k={car}><CarCabin color={carColor} hazard={hazard * clamp01(car)} /></WallCarFrame> : null}
    {/* outside */}
    <PartsB id="v16out" build={buildOut} mats={out} noCast={["grass", "walk", "curb", "road", "lane", "slab", "siding", "sidingD", "trimO", "stoneO", "roofO", "deck", "picket", "lampG", "brickO", "atticW", "boxO", "hw0", "hw1", "hw2", "hw3", "front0", "front1", "front2", "front3"]} noShadow={["lampG"]} />
    <BackTrees trees={treesOut()} id="v16" />
    <Car kind="hatch" color="#4a6a82" position={[12.15, G - 0.1, -6.2]} yaw={0} seed={6} lod={1} shadows={false} /><Car kind="sedan" color="#d9d7cf" position={[16.3, G - 0.1, 5.2]} yaw={Math.PI} seed={7} lod={1} shadows={false} />
    <WetGlass w={w} out={street} amount={rain} face={face} />{rain > 0.01 ? <><Splashes w={w} amount={rain} />
      <Rain f={w} amount={0.62 * rain} area={memo("v16:rA", () => ({ center: [7.6, 2.6, 0.5] as V3, size: [4.0, 3.6, 7] as V3 }))} count={2100} wind={[0.05, 0.05]} color="#e2ebf2" seed={21} />
      <Rain f={w} amount={0.7 * rain} area={memo("v16:rB", () => ({ center: [2.2, 2.4, -8.4] as V3, size: [5.5, 3.4, 2.8] as V3 }))} count={1100} wind={[0.05, 0.03]} color="#e2ebf2" seed={22} /></> : null}
    {/* warm lamps, and the cool light of the sky just outside the panes that keeps the face at the window bright */}
    <pointLight position={[T.table[0], T.table[1] - 0.12, T.table[2]]} color="#ffc98a" intensity={3.6} distance={5} decay={1.7} /><pointLight position={[T.floor[0], T.floor[1], T.floor[2] + 0.1]} color="#ffc98a" intensity={3.4} distance={5.5} decay={1.8} /><pointLight position={[-2.9, 4.15, -0.35]} color="#ffcf96" intensity={2.6} distance={4.6} decay={1.8} />
    <pointLight position={[T.globe[0], T.globe[1] - 0.35, T.globe[2] + 0.1]} color="#ffdcae" intensity={5.2} distance={8} decay={1.6} /><pointLight position={street ? [5.7, 2.5, 0.4] : [4.5, 2.1, 0.5]} color="#dceaf7" intensity={street ? 7.5 : 5} distance={9} decay={1.7} />
  </>);
};
export const Home16: React.FC<Home16Props> = (p) => <Core {...p} />;
/** shot 2: the camera stands in the rain, x > 3.6 (for example pos [5.1, 1.5, 0.75], look [2.35, 1.45, 0.5], fov 34; the middle pane is clear from z -0.02 to 1.02). `face` = the head behind the glass: fewer drops there */
export const HomeWindowOutside: React.FC<{ w: number; face?: V3; clues?: boolean; rain?: number }> = ({ w, face = [2.4, 1.5, 0.5], clues = true, rain = 1 }) => <Core f={w} w={w} target={[face[0], 1.3, face[2]]} size={3.4} street face={face} clues={clues} rain={rain} />;

/** plain geometry for the offline checks (no textures, no GPU) */
export const HOME_QA = { room, rails, kitchen, dishes, frontWall, buildOut, carParts, leafParts, ITEMS, itemAt, forkGeo };
