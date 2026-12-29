// READY  <Street18 f target size keyI? fillI? skip? walkF? />, <Light18/>, <Tape f/>; shot look "golden". Points (metres, yaw in degrees, 0 = looks at +z):
//   STAGE  the interrogation, free floor x -3.7..-0.4, z -8.4..-5.4 (center -2.05,0,-6.9): hero.p -2.85,0,-6.95 yaw 62 | dog.p -1.25,0,-6.55 yaw -52 | cop.p -1.75,0,-7.95 yaw -8
//   BENCH  p -7.6,0,-8.3 (looks at +z), length 1.8 along x: seat top y 0.46 at z -8.2, top edge of the back y 0.93 at z -8.5; bin at -6.2,0,-8.35; lamp post at -5.35,0,-5.65
//   DOOR   2.35,0,-9 (1.2 x 2.62), tape TAPE.a..b x 0.75..3.95, z -7.75, y 0.95 | JWIN shop window x -3.3..0.9, y 0.72..2.8 | POLICE car 8.3,0,-6.95 | sign JEWELRY x -3.7..1.2, y 3.1..3.9
//   BOOKS  across the road: window x -2.05..3.45, y 0.6..2.85, z 9.16; BOOKS.cat 0.6,0.78,9.5 = top of the red cushion behind the glass (the cat looks at -z); door -2.92,0,9
//   SUN18  the direction TO the sun: low in the west (-x), a little from the south (+z); shadows run to +x. Camera to -x = backlight, to +x = sunlit faces, to -z = the facade in side light.
//   Good cameras: facade [-1.6,.9,-1.6]->[-1.75,1.25,-8] fov 58 | west [2.4,.8,-6.1]->[-3.2,1.35,-7.2] fov 56 | east [-6.2,1,-6.6]->[1.5,1.3,-7.2] fov 54 | bench [-6,1.1,-4.9]->BENCH.seat fov 50
//   The passers-by walk away from the stage by walkF (default f % 900): for a shot that contains a multiple of 900 give your own walkF.
// What If 18 "Talk to Animals" (agent S): THE MAIN STREET in the early evening. Own shop fronts (kit: world/ten/townKit), the town beyond them: world/ten/backdrop.
// Metres, y up, the street runs along x, sidewalks at y 0 (z -9..-5 north, 5..9 south), the road at y -0.15. North fronts stand on z = -9 (look at +z), south fronts on z = +9.
//   <Street18 f target size keyI? skip? walkF? />   light, sky, haze and everything static. target = the middle of the shadow box, size = its half-size in m (5-14)
// The jewelry store is x -4..4 north; its inside (jewel.tsx) lies in the SAME world frame behind z = -9.35. BOOKS is straight across the road.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { Sky, SKY, SkyState, sunAt } from "../last/sky";
import { Car, CarKind } from "../last/cars";
import { StreetTrees, TreeSpot } from "../last/road";
import { Flock, Pigeon as Bird } from "../last/birds";
import { PoliceCar } from "../ten/street";
import { CROSS, TownBackdrop } from "../ten/backdrop";
import { addGeo, box, boxYaw, cyl, FUN, mergeParts, P2, Parts, PartsMesh, quad, SANS, SERIF, signTex, SignStyle, stripeTex, useTownMats, V3, wallHoles, windowIn } from "../ten/townKit";
import { canvasTex, std } from "../ten/motelKit";
import { FloorGlow, Halo } from "../unrob/bank";
import { memo, rng, useCamRange } from "../util";
import { Man } from "../../videos/stoptime/act";
import { PEOPLE } from "../../cast/people";
import { POSES } from "../../cast/rig";
import type { PoseDef } from "../../cast/rig";
export type { V3 };
const TAU = Math.PI * 2, ZN = -9, ZS = 9;

// ================================================================ the points
/** the direction TO the sun: low in the west (-x), a little from the south, so the north sidewalk is sunlit and shadows run to +x */
export const SUN18: V3 = sunAt(157, 17);
/** the interrogation: a free floor x -3.7..-0.4, z -8.4..-5.4 in front of the shop window. yaw in degrees (0 = looks at the road, +z) */
export const STAGE = {
  x: [-3.7, -0.4] as P2, z: [-8.4, -5.4] as P2, center: [-2.05, 0, -6.9] as V3,
  hero: { p: [-2.85, 0, -6.95] as V3, yaw: 62 }, dog: { p: [-1.25, 0, -6.55] as V3, yaw: -52 }, cop: { p: [-1.75, 0, -7.95] as V3, yaw: -8 },
};
/** the pigeon's bench against the flower shop wall; it looks at the road. seat / back = the middle of the seat top and of the back's top edge, len along x */
export const BENCH = { p: [-7.6, 0, -8.3] as V3, seat: [-7.6, 0.46, -8.2] as V3, back: [-7.6, 0.93, -8.5] as V3, len: 1.8, bin: [-6.2, 0, -8.35] as V3 };
/** the door of the jewelry store: the middle of the threshold, clear width and height */
export const DOOR = { p: [2.35, 0, ZN] as V3, w: 1.2, h: 2.62 };
export const JWIN = { x: [-3.3, 0.9] as P2, y: [0.72, 2.8] as P2, z: ZN };
/** the shop window of BOOKS across the road (glass plane, sill top): the cat's place */
export const BOOKS = { win: { x: [-2.05, 3.45] as P2, y: [0.6, 2.85] as P2, z: ZS + 0.16 }, cat: [0.6, 0.78, ZS + 0.5] as V3, door: [-2.92, 0, ZS] as V3 };
export const POLICE = { p: [8.3, 0, -6.95] as V3, yaw: -Math.PI / 2 - 0.13 };
export const TAPE = { a: [0.75, 0, -7.75] as V3, b: [3.95, 0, -7.75] as V3, y: 0.95 };
const LAMPS: V3[] = [[-5.35, 0, -5.65], [12.4, 0, -5.65], [-19, 0, -5.65], [-33, 0, -5.65], [-47, 0, -5.65], [27, 0, -5.65], [41, 0, -5.65], [6.2, 0, 5.65], [-9.5, 0, 5.65], [-24, 0, 5.65], [-39, 0, 5.65], [21, 0, 5.65], [35, 0, 5.65]];

// ================================================================ the light
export const SKY18: SkyState = { ...SKY.morning, zenith: "#6a92c4", horizon: "#f6c88e", ground: "#b99a80", sunDir: SUN18, sunCol: "#ffcf94", sunGlow: 0.85, disc: 1, twilight: 0.5, clouds: 0.55 };
export const Light18: React.FC<{ target: V3; size?: number; keyI?: number; fillI?: number }> = ({ target, size = 9, keyI = 4.3, fillI = 0.95 }) => (<>
  <LookRig look="golden" background={false} sunWorld={SUN18} target={target} shadowSize={size} keyColor="#ffc283" keyI={keyI} sky="#a9bbdf" ground="#a58468" fillI={fillI} fog={["#f2c48c", 30, 380]} envI={0.4} />
  <HDRI path="world/hdri/kloofendal_overcast_puresky_2k.hdr" intensity={0.45} rotation={30} />
  <Sky state={SKY18} />
</>);

// ================================================================ textures
const slabs = () => canvasTex("a18slabs", 1024, 1024, (g) => {       // 3 x 3 m: five rows of sandstone slabs, a warm joint
  const r = rng(31); g.fillStyle = "#7d6c5c"; g.fillRect(0, 0, 1024, 1024); const h = 1024 / 5;
  for (let j = 0; j < 5; j++) { let x = -r() * 160; const x0 = x; while (x < x0 + 1024 - 1) { const w = Math.min(190 + r() * 130, x0 + 1024 - x), k = w > x0 + 1024 - x - 90 ? x0 + 1024 - x : w, v = r() * 24, c = `rgb(${176 + v},${160 + v * 0.95},${140 + v * 0.8})`; for (const d of [0, 1024]) { g.fillStyle = c; g.fillRect(x + d + 3, j * h + 3, k - 6, h - 6); } x += k; } }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.55 ? "88,66,48" : "255,240,215"},${0.03 + 0.05 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 2 + r() * 22, 2 + r() * 12, r() * 3, 0, 7); g.fill(); }
});
const setts = () => canvasTex("a18setts", 1024, 1024, (g) => {       // 2.4 x 2.4 m of worn setts
  const r = rng(12); g.fillStyle = "#8a7d72"; g.fillRect(0, 0, 1024, 1024); const n = 14, h = 1024 / n;
  for (let j = 0; j < n; j++) for (let i = -1; i < 9; i++) { const w = 1024 / 8, x = i * w + (j % 2 ? w / 2 : 0), v = r() * 22; g.fillStyle = `rgb(${164 + v},${150 + v},${136 + v})`; for (const d of i < 0 ? [0, 1024] : [0]) { g.beginPath(); g.roundRect(x + d + 3, j * h + 3, w - 6, h - 6, 12); g.fill(); } }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "50,44,42" : "215,200,186"},.06)`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 4 + r() * 40, 3 + r() * 18, r() * 3, 0, 7); g.fill(); }
});
type Room = "books" | "flowers" | "bread" | "cups" | "cloth" | "plain";
/** the lit inside of a shop, seen through its window: a warm back wall with shelves (3.2 x 1.4) */
const roomTex = (k: Room, seed: number) => canvasTex(`a18room${k}${seed}`, 1024, 448, (g) => {
  const r = rng(seed * 17 + 5), W = 1024, H = 448, wall = { books: "#b9753c", flowers: "#9aa06a", bread: "#d0924e", cups: "#b98a66", cloth: "#a8707a", plain: "#c08c58" }[k];
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  const pal = { books: ["#8a2f2a", "#2f5a68", "#d8a63c", "#efe2c4", "#4e6a3c", "#6a3a5a", "#c8642a"], flowers: ["#e2607a", "#f2c14a", "#f4ead8", "#b05ac0", "#e8743c"], bread: ["#c8803a", "#e0a65a", "#a8602a", "#efcf94"], cups: ["#f3ead8", "#5a8a94", "#c8583c", "#e0b04a"], cloth: ["#efe2cc", "#2f4a6a", "#a83a3a", "#d8a64a", "#5a7a5a"], plain: ["#efe2c4", "#8a5a3a", "#4a6a74", "#c8703a"] }[k];
  for (let s = 0; s < 3; s++) {
    const y = 128 + s * 128; g.fillStyle = "rgba(50,24,10,.35)"; g.fillRect(24, y - 104, W - 48, 104);
    let x = 34; while (x < W - 60) { const c = pal[Math.floor(r() * pal.length)]; g.fillStyle = c;
      if (k === "books") { const w = 13 + r() * 15, h = 60 + r() * 34; g.fillRect(x, y - h, w, h); g.fillStyle = "rgba(255,240,200,.4)"; g.fillRect(x + 2, y - h + 10, w - 4, 5); x += w + 1.5 + (r() < 0.06 ? 30 : 0); }
      else if (k === "flowers") { const w = 40 + r() * 26, n = 26, cx = x + w / 2; g.fillStyle = ["#8a9a98", "#c9a27a", "#5f7f86"][Math.floor(r() * 3)]; g.beginPath(); g.moveTo(cx - 13, y - 30); g.lineTo(cx + 13, y - 30); g.lineTo(cx + 9, y); g.lineTo(cx - 9, y); g.fill(); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()), px = cx + Math.cos(a) * d * w * 0.52, py = y - 58 + Math.sin(a) * d * 30; g.fillStyle = i < n * 0.5 ? ["#3f5f30", "#587a3c", "#6d8c48"][i % 3] : c; g.beginPath(); g.ellipse(px, py, i < n * 0.5 ? 9 : 4 + r() * 3, i < n * 0.5 ? 6 : 4 + r() * 3, a, 0, 7); g.fill(); } x += w + 6; }
      else if (k === "bread") { const w = 56 + r() * 50; g.beginPath(); g.ellipse(x + w / 2, y - 18, w / 2, 20, 0, 0, 7); g.fill(); x += w + 9; }
      else { const w = 34 + r() * 46, h = 34 + r() * 50; g.beginPath(); g.roundRect(x, y - h, w, h, 8); g.fill(); x += w + 12; } }
    g.fillStyle = "#5a3218"; g.fillRect(18, y, W - 36, 12);
  }
  const l = g.createRadialGradient(W / 2, -40, 30, W / 2, 40, W * 0.62); l.addColorStop(0, "rgba(255,226,160,.65)"); l.addColorStop(0.5, "rgba(255,196,110,.2)"); l.addColorStop(1, "rgba(40,14,4,.5)"); g.fillStyle = l; g.fillRect(0, 0, W, H);
});
const curtainTex = () => canvasTex("a18curtain", 128, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, "#ffe0a0"); l.addColorStop(1, "#e89a4c"); g.fillStyle = l; g.fillRect(0, 0, 128, 256); g.fillStyle = "rgba(255,244,214,.75)"; for (const s of [0, 1]) { g.beginPath(); g.moveTo(s * 128, 0); g.lineTo(s ? 74 : 54, 0); g.quadraticCurveTo(s ? 84 : 44, 150, s ? 110 : 18, 256); g.lineTo(s * 128, 256); g.fill(); } });
const gemTex = () => canvasTex("a18gem", 900, 400, (g) => { g.fillStyle = "#0f3428"; g.fillRect(0, 0, 900, 400); g.strokeStyle = "#d9a441"; g.lineWidth = 24; g.strokeRect(32, 32, 836, 336); g.lineWidth = 13; g.lineJoin = "round"; g.strokeStyle = "#ffd277"; const p = (a: number[][], c?: string) => { g.beginPath(); a.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } g.stroke(); };
  p([[370, 100], [530, 100], [590, 170], [450, 316], [310, 170]], "#bfe6f2"); p([[310, 170], [590, 170], [450, 316]], "#8ccbe0"); p([[400, 170], [500, 170], [450, 316]], "#e6f7fb"); p([[370, 100], [400, 170], [450, 100], [500, 170], [530, 100]]); });
const tapeTex = () => canvasTex("a18tape", 1024, 80, (g) => { g.fillStyle = "#ffd21c"; g.fillRect(0, 0, 1024, 80); g.fillStyle = "#17130c"; g.fillRect(0, 0, 1024, 5); g.fillRect(0, 75, 1024, 5); g.font = `900 58px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("POLICE LINE", 330, 43); g.fillText("///", 760, 43); g.fillText("///", 920, 43); });

const mats = () => memo("a18:mats", () => {
  const M: Record<string, THREE.Material> = {
    slabs: std("#f0e6da", 0.9, 0, { map: slabs() }), setts: std("#efe4d8", 0.85, 0, { map: setts() }), kerb: std("#b3a89c", 0.85), brickBand: std("#96604a", 0.9), zebra: std("#e6ddcc", 0.8),
    tTeal: std("#2c6670", 0.55), tWine: std("#6e2836", 0.55), tNavy: std("#41607a", 0.55), tOlive: std("#6b7040", 0.6), tCream: std("#ece0c8", 0.65), tRust: std("#a8502c", 0.6), tPlum: std("#5c3a5e", 0.6),
    ochre: std("#d9a65c", 0.92), dusk: std("#8ea6b4", 0.92), shell: std("#e6c7ae", 0.92), pistach: std("#b3bd92", 0.92), clay: std("#c27a58", 0.92),
    tiles: std("#8c4a34", 0.85), iron: std("#1f2c2a", 0.45, 0.45), benchG: std("#2f7a4c", 0.5), binG: std("#2b5c42", 0.5, 0.1), roomSide: std("#7a5230", 0.9, 0, { emissive: new THREE.Color("#5a2c0c"), emissiveIntensity: 0.5 }), goods: std("#8a5a34", 0.8),
    winLit: new THREE.MeshBasicMaterial({ map: curtainTex(), color: new THREE.Color(1.15, 1.05, 0.95) }), bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffdf9e").multiplyScalar(3.6) }), tube: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd48a").multiplyScalar(1.9) }),
    jGreen: std("#123a2e", 0.42), jGreen2: std("#184a3a", 0.4), brass: std("#d2a659", 0.28, 0.72, { emissive: new THREE.Color("#5e4010"), emissiveIntensity: 0.35 }), velvet: std("#5a1626", 1), cushion: std("#c8483a", 0.9), leafy: std("#5c8040", 0.9), pinkF: std("#e8708a", 0.8), yellF: std("#f2c040", 0.8), whiteF: std("#f6ecd8", 0.8), zinc: std("#93a0a4", 0.5, 0.4), steelP: std("#30343a", 0.4, 0.5),
  };
  return M;
});
export const mats18 = mats;

// ================================================================ the display bust (shared with jewel.tsx)
const KEYS: [number, number, number, number][] = [[0, 0.1, 0.05, 0], [0.06, 0.112, 0.058, 0.002], [0.22, 0.132, 0.07, 0.004], [0.38, 0.156, 0.069, 0], [0.49, 0.166, 0.06, -0.008], [0.555, 0.152, 0.053, -0.014], [0.605, 0.106, 0.05, -0.02], [0.66, 0.066, 0.048, -0.025], [0.74, 0.05, 0.046, -0.03], [0.93, 0.049, 0.045, -0.039], [0.975, 0.046, 0.042, -0.041], [1, 0.034, 0.031, -0.042]];
const bustAt = (t: number) => { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], p = KEYS[Math.max(0, i - 1)], n = KEYS[Math.min(KEYS.length - 1, i + 2)], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const c = (k: number) => { const m0 = (b[k] - p[k]) / (b[0] - p[0] || 1) * (b[0] - a[0]), m1 = (n[k] - a[k]) / (n[0] - a[0] || 1) * (b[0] - a[0]), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * m1; }; return { rx: c(1), rz: c(2), c: c(3) }; };
export const BUST_H = 0.42;
/** a point on the bust: phi = angle from the front (rad), t = height 0..1, out = metres off the surface */
export const bustP = (phi: number, t: number, out = 0): V3 => { const q = bustAt(t); return [(q.rx + out) * Math.sin(phi), t * BUST_H, q.c + (q.rz + out) * Math.cos(phi)]; };
/** the necklace line, s -1..1 by length: from behind the neck down to the chest and up again -> [phi, t] */
export const NECK_T = 0.36;
const neckTab = () => memo("a18:neckTab", () => { const q = (u: number): [number, number] => [2.3 * u ** 2.1, NECK_T + 0.355 * u ** 1.02], n = 200, L = [0]; let a = bustP(...q(0)); for (let i = 1; i <= n; i++) { const b = bustP(...q(i / n)); L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); a = b; } return { q, L, n }; });
export const neckLine = (s: number): [number, number] => { const { q, L, n } = neckTab(), w = Math.min(1, Math.abs(s)) * L[n]; let i = 1; while (i < n && L[i] < w) i++; const [a, t] = q((i - 1 + (w - L[i - 1]) / (L[i] - L[i - 1] || 1)) / n); return [Math.sign(s) * a, t]; };
/** uv: u = phi / 2pi + 0.5, v = t */
export const bustGeo = () => memo("a18:bust", () => {
  const nu = 72, nv = 44, p: number[] = [], uv: number[] = [], id: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv, a = (i / nu - 0.5) * TAU; p.push(...bustP(a, t)); uv.push(i / nu, t); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; id.push(a, b, c, b, d, c); }
  const k = p.length / 3, top = bustAt(1); p.push(0, BUST_H + 0.008, top.c); uv.push(0.02, 1); for (let i = 0; i < nu; i++) id.push(nv * (nu + 1) + i, nv * (nu + 1) + i + 1, k);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
});
/** beads along the necklace line (gold chain look) + a drop; one merged geometry in bust space */
export const neckGeo = (n = 27, r = 0.0085, drop = 0.017) => memo(`a18:neck${n}:${r}:${drop}`, () => { const P: Parts = {}; for (let i = 0; i < n; i++) { const s = (i / (n - 1)) * 2 - 1, [a, t] = neckLine(s), k = r * (1 + 0.5 * (1 - Math.abs(s))), g = new THREE.SphereGeometry(k, 12, 9); g.translate(...bustP(a, t, k * 0.6)); addGeo(P, "g", g); } const d = new THREE.SphereGeometry(drop, 14, 10); d.scale(1, 1.35, 0.8); d.translate(...bustP(0, NECK_T - (drop * 1.35 + r) / BUST_H, drop * 0.5)); addGeo(P, "g", d); return mergeParts(P).g; });

// ================================================================ a shop
type Shop = { x0: number; x1: number; h: number; mat: string; trim: string; tile?: number; sign: string; bg: string; fg: string; font?: string; awn?: [string, string]; door: "l" | "r"; room: Room; roof: "flat" | "step" | "gable"; shut?: string };
const NORTH: Shop[] = [
  { x0: -66, x1: -57, h: 8.4, mat: "clay", trim: "tCream", sign: "SHOES", bg: "#ece0c8", fg: "#6e2836", door: "l", room: "cloth", roof: "gable", shut: "tTeal" },
  { x0: -57, x1: -47, h: 9.2, mat: "brick", trim: "tNavy", tile: 1.6, sign: "PAINT", bg: "#2d3f66", fg: "#f4e6c4", font: SANS, door: "r", room: "plain", roof: "step" },
  { x0: -47, x1: -38, h: 7.2, mat: "pistach", trim: "tCream", sign: "BAKERY", bg: "#ece0c8", fg: "#8a4a22", awn: ["#c87a34", "#f6e8cc"], door: "l", room: "bread", roof: "flat", shut: "tOlive" },
  { x0: -38, x1: -29, h: 8.8, mat: "ochre", trim: "tWine", sign: "TAILOR", bg: "#6e2836", fg: "#f4e0b8", door: "r", room: "cloth", roof: "gable", shut: "tWine" },
  { x0: -29, x1: -20.5, h: 7.8, mat: "brickPale", trim: "tTeal", tile: 1.6, sign: "TEA ROOM", bg: "#2c6670", fg: "#fbeccb", awn: ["#2c6670", "#f3e4c6"], door: "l", room: "cups", roof: "flat" },
  { x0: -20.5, x1: -12, h: 9.3, mat: "dusk", trim: "tCream", sign: "HATS", bg: "#ece0c8", fg: "#2d3f66", door: "r", room: "cloth", roof: "step", shut: "tNavy" },
  { x0: -12, x1: -4, h: 7.3, mat: "shell", trim: "tOlive", sign: "FLOWERS", bg: "#6b7040", fg: "#fdf0d2", awn: ["#d8707c", "#f8ead4"], door: "l", room: "flowers", roof: "gable", shut: "tOlive" },
  { x0: 4, x1: 13, h: 7.6, mat: "ochre", trim: "tRust", sign: "CAFE", bg: "#a8502c", fg: "#fdf0d2", awn: ["#a8502c", "#f8ead4"], door: "r", room: "cups", roof: "flat", shut: "tTeal" },
  { x0: 13, x1: 22, h: 9.0, mat: "tCream", trim: "tTeal", sign: "DENTIST", bg: "#f6efe0", fg: "#2c6670", font: SANS, door: "l", room: "plain", roof: "step", shut: "tTeal" },
  { x0: 22, x1: 32, h: 7.7, mat: "brickDark", trim: "tCream", tile: 1.6, sign: "GROCERY", bg: "#ece0c8", fg: "#3e5a34", awn: ["#5a7a46", "#f6ead0"], door: "r", room: "bread", roof: "gable" },
  { x0: 32, x1: 42, h: 9.1, mat: "dusk", trim: "tNavy", sign: "POST CARDS", bg: "#2d3f66", fg: "#f6e6c2", door: "l", room: "books", roof: "flat", shut: "tCream" },
  { x0: 42, x1: 53, h: 8.0, mat: "clay", trim: "tOlive", sign: "GARDEN", bg: "#6b7040", fg: "#fdf0d2", door: "r", room: "flowers", roof: "gable" },
  { x0: 53, x1: 64, h: 8.9, mat: "ochre", trim: "tWine", sign: "MUSIC", bg: "#6e2836", fg: "#f4e0b8", door: "l", room: "plain", roof: "step" },
];
const SOUTH: Shop[] = [
  { x0: -66, x1: -56, h: 7.9, mat: "ochre", trim: "tTeal", sign: "MARKET", bg: "#2c6670", fg: "#fbeccb", door: "l", room: "bread", roof: "gable" },
  { x0: -56, x1: -46, h: 8.8, mat: "brickDark", trim: "tCream", tile: 1.6, sign: "LAMPS", bg: "#ece0c8", fg: "#a8502c", door: "r", room: "cups", roof: "flat" },
  { x0: -46, x1: -36, h: 7.4, mat: "dusk", trim: "tCream", sign: "PIES", bg: "#a8502c", fg: "#fdf0d2", font: FUN, awn: ["#a8502c", "#f8ead4"], door: "l", room: "bread", roof: "gable", shut: "tNavy" },
  { x0: -36, x1: -26, h: 8.9, mat: "shell", trim: "tPlum", sign: "FABRICS", bg: "#5c3a5e", fg: "#fae6cc", door: "r", room: "cloth", roof: "step", shut: "tPlum" },
  { x0: -26, x1: -15, h: 7.8, mat: "brick", trim: "tOlive", tile: 1.6, sign: "HARDWARE", bg: "#6b7040", fg: "#fdf0d2", font: SANS, door: "l", room: "plain", roof: "flat" },
  { x0: -15, x1: -4, h: 8.5, mat: "pistach", trim: "tRust", sign: "TOYS", bg: "#c8583c", fg: "#fff0cc", font: FUN, awn: ["#d8a03c", "#f8ead4"], door: "r", room: "cloth", roof: "step", shut: "tRust" },
  { x0: -4, x1: 4, h: 7.6, mat: "brickPale", trim: "tNavy", tile: 1.6, sign: "BOOKS", bg: "#24425c", fg: "#ffe2a0", door: "r", room: "books", roof: "gable", shut: "tNavy" },
  { x0: 4, x1: 14, h: 8.8, mat: "clay", trim: "tCream", sign: "SALON", bg: "#ece0c8", fg: "#5c3a5e", awn: ["#7a5a80", "#f6ead8"], door: "l", room: "cups", roof: "flat", shut: "tCream" },
  { x0: 14, x1: 24, h: 7.5, mat: "dusk", trim: "tWine", sign: "CANDY", bg: "#6e2836", fg: "#ffd9a8", font: FUN, door: "r", room: "cups", roof: "gable" },
  { x0: 24, x1: 35, h: 9.0, mat: "ochre", trim: "tNavy", sign: "HOTEL", bg: "#2d3f66", fg: "#f6e6c2", door: "l", room: "plain", roof: "step", shut: "tNavy" },
  { x0: 35, x1: 46, h: 7.8, mat: "brick", trim: "tCream", tile: 1.6, sign: "CLOCKS", bg: "#ece0c8", fg: "#6e2836", door: "r", room: "cups", roof: "flat" },
  { x0: 46, x1: 57, h: 8.6, mat: "pistach", trim: "tTeal", sign: "FISHING", bg: "#2c6670", fg: "#fbeccb", door: "l", room: "plain", roof: "gable" },
];
/** upper floor: windows with sills, lintels, shutters, some lit; cornice; roof. Shared by the shops and the jewelry store (local frame: front z = 0, x 0..W) */
const upper = (P: Parts, s: Pick<Shop, "h" | "mat" | "trim" | "tile" | "roof" | "shut">, W: number, G: number, seed: number) => {
  const r = rng(seed), n = Math.max(2, Math.round(W / 3)), t = s.tile ?? 1.6, ups: [number, number, number, number][] = [], top = Math.min(G + 2.75, s.h - 0.8);
  for (let i = 0; i < n; i++) { const c = (W * (i + 0.5)) / n; ups.push([c - 0.52, c + 0.52, G + 0.95, top]); }
  wallHoles(P, s.mat, [0, W], [G, s.h], 0, 0.35, ups, t);
  for (const h of ups) { const lit = r() < 0.45, c = (h[0] + h[1]) / 2;
    windowIn(P, h, 0, { frame: "tCream", glass: "glassDark", inset: 0.15, bar: 0.07, sill: "tCream", transom: (h[2] + h[3]) / 2 }); if (lit) quad(P, "winLit", [c, (h[2] + h[3]) / 2, -0.138], h[1] - h[0] - 0.1, h[3] - h[2] - 0.1);
    box(P, s.mat.startsWith("brick") ? "tCream" : s.trim, [h[0] - 0.1, h[1] + 0.1], [h[3] + 0.005, h[3] + 0.17], [-0.05, 0.06]);
    if (s.shut) for (const q of [-1, 1]) box(P, s.shut, [c + q * 0.76 - 0.2, c + q * 0.76 + 0.2], [h[2] + 0.01, h[3] - 0.01], [-0.03, 0.045]); }
  box(P, "tCream", [0.012, W - 0.012], [G - 0.02, G + 0.12], [-0.05, 0.1]);
  box(P, s.trim, [0.012, W - 0.012], [s.h - 0.42, s.h - 0.2], [-0.05, 0.24]); box(P, s.trim, [0.02, W - 0.02], [s.h - 0.21, s.h - 0.06], [-0.05, 0.32]);
  box(P, s.mat, [0.004, W - 0.004], [G - 0.6, s.h - 0.02], [-13, -0.36], t);
  if (s.roof === "step") { box(P, s.mat, [W * 0.2, W * 0.8], [s.h - 0.05, s.h + 0.62], [-0.33, -0.02], t); box(P, s.trim, [W * 0.19, W * 0.81], [s.h + 0.61, s.h + 0.73], [-0.38, 0.05]); box(P, s.mat, [W * 0.36, W * 0.64], [s.h + 0.7, s.h + 1.2], [-0.33, -0.02], t); box(P, s.trim, [W * 0.35, W * 0.65], [s.h + 1.19, s.h + 1.31], [-0.38, 0.05]); }
  if (s.roof === "gable") { const sh = new THREE.Shape(); sh.moveTo(0.1, 0); sh.lineTo(W - 0.1, 0); sh.lineTo(W / 2, W * 0.36); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 12.8, bevelEnabled: false }); g.translate(0, s.h - 0.06, -12.9); addGeo(P, s.mat, g);
    const L = Math.hypot(W / 2, W * 0.36) + 0.25, a = Math.atan2(W * 0.36, W / 2); for (const q of [-1, 1]) { const b = new THREE.BoxGeometry(L, 0.14, 13.3); b.translate(-q * (L / 2) * -1, 0, 0); b.rotateZ(-q * a); b.translate(W / 2, s.h + W * 0.36 + 0.08, -6.45); addGeo(P, "tiles", b); }
    box(P, "tCream", [W / 2 - 0.42, W / 2 + 0.42], [s.h + 0.55, s.h + 1.5], [-0.12, -0.05]); box(P, "glassDark", [W / 2 - 0.32, W / 2 + 0.32], [s.h + 0.65, s.h + 1.4], [-0.06, -0.035]); }
};
const G0 = 3.95;
function shopParts(s: Shop): Parts {
  const P: Parts = {}, W = s.x1 - s.x0, t = s.tile ?? 1.6, L = s.door === "l", seed = Math.round(Math.abs(s.x0) * 7 + s.h * 10);
  const door: [number, number, number, number] = L ? [0.55, 1.62, 0, 2.6] : [W - 1.62, W - 0.55, 0, 2.6], win: [number, number, number, number] = L ? [2.05, W - 0.55, 0.6, 2.85] : [0.55, W - 2.05, 0.6, 2.85];
  wallHoles(P, s.trim, [0, W], [0, G0], 0, 0.35, [win, door], t);
  windowIn(P, win, 0, { frame: "tCream", glass: "glassClear", inset: 0.16, bar: 0.08, sill: "tCream", mullions: W > 9.4 ? 2 : 1, transom: 2.35 });
  windowIn(P, door, 0, { frame: s.trim, glass: "glassClear", inset: 0.24, bar: 0.11, sill: false, transom: 2.12 });
  box(P, s.trim, [door[0] + 0.05, door[1] - 0.05], [0.02, 0.85], [-0.27, -0.21]); box(P, "brass", L ? [door[1] - 0.2, door[1] - 0.16] : [door[0] + 0.16, door[0] + 0.2], [0.95, 1.35], [-0.2, -0.14]);
  for (const x of [0.16, L ? 1.84 : W - 1.84, W - 0.16]) box(P, s.trim, [x - 0.13, x + 0.13], [0, 3.06], [-0.05, 0.08]);
  const np = Math.max(2, Math.round((win[1] - win[0]) / 1.5)); for (let i = 0; i < np; i++) { const a = win[0] + ((win[1] - win[0]) * i) / np + 0.1, b = win[0] + ((win[1] - win[0]) * (i + 1)) / np - 0.1; box(P, "tCream", [a, b], [0.14, 0.17], [-0.05, 0.02]); box(P, "tCream", [a, b], [0.44, 0.47], [-0.05, 0.02]); }
  box(P, s.trim, [0.03, W - 0.03], [3.04, 3.84], [-0.05, 0.14]); quad(P, `sign:${s.sign}`, [W / 2, 3.44, 0.152], Math.min(W - 0.8, 7), 0.62);
  // the lit room: 1.6 m deep, a painted back wall, a lamp, goods on the window board
  const zb = -2.0; quad(P, `room:${s.room}:${seed % 4}:${W > 9.4 ? 2 : 1}`, [W / 2, 1.55, zb + 0.01], W - 0.1, 3.02);
  for (const x of [[0.0, 0.06], [W - 0.06, W]] as P2[]) box(P, "roomSide", x, [0, 3.2], [zb, -0.34]); box(P, "roomSide", [0.05, W - 0.05], [-0.05, 0.03], [zb, -0.34]); box(P, "roomSide", [0.05, W - 0.05], [3.0, 3.2], [zb, -0.34]);
  box(P, "roomSide", [win[0], win[1]], [0.52, 0.6], [-0.85, -0.34]);
  const r = rng(seed); for (let x = win[0] + 0.25; x < win[1] - 0.3; x += 0.5 + r() * 0.3) { const h = 0.16 + r() * 0.3, w = 0.12 + r() * 0.1; if (s.sign === "BOOKS" || s.sign === "FLOWERS") continue; box(P, ["goods", "tCream", "tTeal", "tRust", "pinkF"][Math.floor(r() * 5)], [x - w, x + w], [0.595, 0.6 + h], [-0.72, -0.5]); }
  box(P, "tube", [W * 0.25, W * 0.75], [2.93, 2.97], [-1.1, -1.0]);
  if (s.awn) { const a0 = win[0] - 0.12, a1 = win[1] + 0.12, out = 1.2, dr = 0.52, tp = 3.02, len = Math.hypot(out, dr), k = `awn:${s.awn[0]}:${s.awn[1]}:${Math.round(a1 - a0)}`; quad(P, k, [(a0 + a1) / 2, tp - dr / 2, out / 2 + 0.15], a1 - a0, len, 0, -Math.atan2(out, dr)); quad(P, k, [(a0 + a1) / 2, tp - dr - 0.13, out + 0.15], a1 - a0, 0.27); }
  upper(P, s, W, G0, seed);
  return P;
}
const place = (into: Parts, P: Parts, x0: number, x1: number, south: boolean) => { const m = new THREE.Matrix4(); if (south) m.makeRotationY(Math.PI).premultiply(new THREE.Matrix4().makeTranslation(x1, 0, ZS)); else m.makeTranslation(x0, 0, ZN); for (const [k, gs] of Object.entries(P)) for (const g of gs) { g.applyMatrix4(m); (into[k] ??= []).push(g); } };

// ================================================================ the jewelry store front (world frame)
const jewelFront = (): Parts => {
  const P: Parts = {}, z = ZN, w: [number, number, number, number] = [...JWIN.x, ...JWIN.y], d: [number, number, number, number] = [DOOR.p[0] - 0.6, DOOR.p[0] + 0.6, 0, DOOR.h];
  wallHoles(P, "jGreen", [-4, 4], [0, G0], z, 0.35, [w, d]);
  windowIn(P, w, z, { frame: "jGreen2", glass: "glassClear", inset: 0.14, bar: 0.08, sill: "brass", mullions: 1 });
  windowIn(P, d, z, { frame: "jGreen2", glass: "glassClear", inset: 0.22, bar: 0.12, sill: false, transom: 2.14 });
  box(P, "jGreen2", [d[0] + 0.06, d[1] - 0.06], [0.02, 0.78], [z - 0.25, z - 0.19]); box(P, "brass", [d[0] + 0.06, d[1] - 0.06], [0.04, 0.22], [z - 0.2, z - 0.182]); cyl(P, "brass", [d[0] + 0.2, z - 0.13], [0.92, 1.42], 0.018, 0.018, 12); for (const y of [0.97, 1.37]) box(P, "brass", [d[0] + 0.185, d[0] + 0.215], [y - 0.015, y + 0.015], [z - 0.19, z - 0.13]);
  // panels with brass beads under the window, pilasters with brass feet and caps
  for (let i = 0; i < 3; i++) { const a = -3.22 + i * 1.4, b = a + 1.24; box(P, "jGreen2", [a, b], [0.14, 0.58], [z - 0.05, z + 0.03]); for (const y of [0.18, 0.52]) box(P, "brass", [a + 0.05, b - 0.05], [y, y + 0.022], [z - 0.02, z + 0.042]); for (const x of [a + 0.05, b - 0.072]) box(P, "brass", [x, x + 0.022], [0.2, 0.53], [z - 0.02, z + 0.041]); }
  for (const x of [-3.72, 1.32, 3.45]) { box(P, "jGreen2", [x - 0.2, x + 0.2], [0, 3.08], [z - 0.05, z + 0.12]); box(P, "brass", [x - 0.225, x + 0.225], [2.86, 2.98], [z - 0.03, z + 0.15]); box(P, "brass", [x - 0.225, x + 0.225], [0.004, 0.16], [z - 0.03, z + 0.15]); }
  // fascia, the sign, the cornice, three swan-neck lamps, the ring over the pavement
  box(P, "jGreen", [-3.97, 3.97], [3.05, 3.98], [z - 0.05, z + 0.2]); quad(P, "sign:JEWELRY", [-1.28, 3.51, z + 0.214], 4.9, 0.8); quad(P, "sign:GEM", [2.42, 3.51, z + 0.214], 1.8, 0.8); box(P, "brass", [1.27, 1.37], [3.05, 3.97], [z + 0.15, z + 0.235]);
  box(P, "brass", [-3.985, 3.985], [3.97, 4.03], [z - 0.05, z + 0.3]); box(P, "jGreen2", [-3.98, 3.98], [4.02, 4.16], [z - 0.05, z + 0.36]);
  for (const x of [-2.4, 0, 2.4]) { const c = new THREE.CatmullRomCurve3([[x, 4.1, z + 0.3], [x, 4.42, z + 0.36], [x, 4.52, z + 0.62], [x, 4.4, z + 0.78]].map((p) => new THREE.Vector3(...(p as V3)))); addGeo(P, "brass", new THREE.TubeGeometry(c, 20, 0.022, 10)); const s = new THREE.ConeGeometry(0.17, 0.17, 24, 1, true); s.translate(x, 4.33, z + 0.8); addGeo(P, "brassD", s); const b = new THREE.SphereGeometry(0.062, 16, 12); b.translate(x, 4.265, z + 0.8); addGeo(P, "bulb", b); }
  { const y = 4.95, x = -3.45, zc = z + 0.62; box(P, "iron", [x - 0.02, x + 0.02], [y + 0.52, y + 0.56], [z - 0.02, z + 0.98]); box(P, "iron", [x - 0.012, x + 0.012], [y + 0.36, y + 0.53], [zc - 0.012, zc + 0.012]); const t = new THREE.TorusGeometry(0.25, 0.042, 14, 48); t.rotateY(Math.PI / 2); t.translate(x, y - 0.03, zc); addGeo(P, "brass", t); const g = new THREE.CylinderGeometry(0.13, 0.085, 0.06, 8); g.translate(x, y + 0.33, zc); addGeo(P, "gem", g); const g2 = new THREE.ConeGeometry(0.13, 0.13, 8); g2.rotateX(Math.PI); g2.translate(x, y + 0.236, zc); addGeo(P, "gem", g2); }
  // the window: a velvet board with steps
  box(P, "velvet", [w[0] + 0.02, w[1] - 0.02], [0.6, 0.74], [z - 1.0, z - 0.32]); for (const [x, h] of [[-2.55, 0.16], [-1.2, 0.3], [0.15, 0.16]] as P2[]) box(P, "velvet", [x - 0.32, x + 0.32], [0.735, 0.74 + h], [z - 0.84, z - 0.42]);
  const Q: Parts = {}; upper(Q, { h: 8.3, mat: "shell", trim: "jGreen2", roof: "step", shut: "jGreen2" }, 8, G0 + 0.2, 77); for (const [k, gs] of Object.entries(Q)) for (const g of gs) { g.translate(-4, 0, z); (P[k] ??= []).push(g); }
  return P;
};
/** the lit room behind the glass for views from outside (jewel.tsx is the real one) */
const jewelRoomLite = (): Parts => { const P: Parts = {}; const zb = -12.4; box(P, "jIn", [-3.98, 3.98], [0, 3.2], [zb - 0.1, zb]); for (const x of [[-4, -3.93], [3.93, 4]] as P2[]) box(P, "jIn", x, [0, 3.2], [zb, -9.36]); box(P, "roomSide", [-3.95, 3.95], [-0.05, 0.025], [zb, -9.34]); box(P, "jIn", [-3.95, 3.95], [3.1, 3.2], [zb, -9.34]);
  for (const y of [1.25, 1.9, 2.5]) { box(P, "brass", [-3.2, 3.2], [y, y + 0.045], [zb, zb + 0.28]); box(P, "tube", [-3.1, 3.1], [y - 0.03, y - 0.004], [zb + 0.03, zb + 0.07]); } box(P, "jGreen2", [-2.6, 1.4], [0, 1.0], [-11.7, -11.1]); box(P, "brass", [-2.62, 1.42], [0.985, 1.03], [-11.72, -11.08]);
  for (const x of [-2.1, -0.9, 0.3, 2.3]) { const g = new THREE.SphereGeometry(0.12, 18, 12); g.translate(x, 2.42, -11.2); addGeo(P, "bulb", g); cyl(P, "brass", [x, -11.2], [2.53, 3.12], 0.008, 0.008, 6); } return P; };
const BUSTS: [number, number, number, number, number][] = [[-2.55, 0.9, -9.63, 0.12, 0], [-1.2, 1.04, -9.63, 0, 1], [0.15, 0.9, -9.63, -0.12, 2], [-1.88, 0.74, -9.55, 0.05, 2], [-0.52, 0.74, -9.55, -0.05, 0]];
export const WindowBusts: React.FC = () => (<>{BUSTS.map(([x, y, z, a, k], i) => <group key={i} position={[x, y, z]} rotation={[0, a, 0]} scale={i < 3 ? 1.32 : 0.95}><mesh geometry={bustGeo()} material={memo("a18:bustC", () => std("#efe0c8", 0.95))} castShadow receiveShadow layers={NOINK} />
  <mesh geometry={[neckGeo(), neckGeo(21, 0.012, 0.022), neckGeo(33, 0.007, 0.02)][k]} material={[mats().brass, memo("a18:pearl", () => std("#fbf3e6", 0.25, 0.1)), memo("a18:ruby", () => std("#c81e3c", 0.15, 0.2, { emissive: new THREE.Color("#7a0818"), emissiveIntensity: 0.6 }))][k]} castShadow layers={NOINK} /></group>)}</>);

// ================================================================ the ground, the furniture
const ground = (): Parts => { const P: Parts = {}, X: P2 = [-95, 95]; box(P, "setts", X, [-0.5, -0.15], [-5, 5], 2.4);
  const segs: P2[] = []; let a = X[0]; for (const [p, q] of CROSS) { segs.push([a, p]); a = q; } segs.push([a, X[1]]);
  for (const s of [-1, 1]) for (const [x0, x1] of segs) { const zz = (p: number, q: number): P2 => (s < 0 ? [-q, -p] : [p, q]); box(P, "kerb", [x0, x1], [-0.5, 0.004], zz(5, 5.28)); box(P, "brickBand", [x0, x1], [-0.5, -0.006], zz(5.275, 5.6)); box(P, "slabs", [x0, x1], [-0.5, 0.002], zz(5.595, 9.4), 3); }
  for (let i = 0; i < 8; i++) box(P, "zebra", [-14.2, -11.2], [-0.16, -0.142], [-4.6 + i * 1.2, -4.0 + i * 1.2]);
  return P; };
const furniture = (): Parts => {
  const P: Parts = {};
  for (const [x, , z] of LAMPS) { const s = z < 0 ? 1 : -1; cyl(P, "iron", [x, z], [0, 0.14], 0.2, 0.17, 20); cyl(P, "iron", [x, z], [0.13, 0.75], 0.11, 0.075, 16); cyl(P, "iron", [x, z], [0.74, 0.82], 0.105, 0.105, 16); cyl(P, "iron", [x, z], [0.8, 3.5], 0.052, 0.04, 14);
    for (const q of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[x, 3.3, z], [x + q * 0.2, 3.52, z], [x + q * 0.42, 3.5, z], [x + q * 0.46, 3.36, z]].map((p) => new THREE.Vector3(...(p as V3)))); addGeo(P, "iron", new THREE.TubeGeometry(c, 14, 0.022, 8)); cyl(P, "iron", [x + q * 0.46, z], [3.28, 3.38], 0.17, 0.05, 16); const b = new THREE.SphereGeometry(0.15, 20, 14); b.translate(x + q * 0.46, 3.17, z); addGeo(P, "globe", b); } cyl(P, "iron", [x, z], [3.48, 3.74], 0.05, 0.012, 12); void s; }
  // the pigeon's bench: green slats on iron legs, a back that leans
  { const [x, , z] = BENCH.p, L = BENCH.len / 2; for (let k = 0; k < 4; k++) box(P, "benchG", [x - L, x + L], [0.425, 0.46], [z - 0.12 + k * 0.125, z - 0.015 + k * 0.125]);
    for (let k = 0; k < 3; k++) { const g = new THREE.BoxGeometry(BENCH.len, 0.115, 0.034); g.rotateX(-0.16); g.translate(x, 0.6 + k * 0.138, z - 0.155 - k * 0.0225); addGeo(P, "benchG", g); }
    for (const q of [-1, 1]) { const lx = x + q * (L - 0.24); for (const [y0, z0, y1, z1] of [[0, 0.33, 0.43, 0.27], [0, -0.26, 0.44, -0.14], [0.4, -0.155, 0.9, -0.235]]) { const v = new THREE.Vector3(0, y1 - y0, z1 - z0), g = new THREE.BoxGeometry(0.055, v.length(), 0.05); g.rotateX(Math.atan2(v.z, v.y)); g.translate(lx, (y0 + y1) / 2, z + (z0 + z1) / 2); addGeo(P, "iron", g); } box(P, "iron", [lx - 0.026, lx + 0.026], [0.385, 0.43], [z - 0.17, z + 0.3]); } }
  { const [x, , z] = BENCH.bin; cyl(P, "binG", [x, z], [0.05, 0.78], 0.21, 0.25, 24); cyl(P, "iron", [x, z], [0, 0.07], 0.17, 0.17, 20); cyl(P, "iron", [x, z], [0.76, 0.83], 0.275, 0.275, 24); cyl(P, "steelP", [x, z], [0.825, 0.835], 0.2, 0.2, 20); for (const y of [0.28, 0.56]) cyl(P, "brass", [x, z], [y, y + 0.03], 0.228 + y * 0.05, 0.23 + y * 0.05, 24); }
  // flower buckets of the neighbour, the cafe's tables further on
  { const r = rng(9); [[-11.1, -8.55, 0], [-10.6, -8.45, 1], [-11.35, -8.05, 2], [-9.95, -8.6, 2]].forEach(([x, z, c]) => { cyl(P, "zinc", [x, z], [0, 0.34], 0.13, 0.17, 18); for (let i = 0; i < 16; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.2, g = new THREE.IcosahedronGeometry(i % 3 ? 0.05 : 0.085, 1); g.translate(x + Math.cos(a) * d, 0.42 + r() * 0.2 + (i % 3 ? 0.06 : 0), z + Math.sin(a) * d); addGeo(P, i % 3 ? ["pinkF", "yellF", "whiteF"][c] : "leafy", g); } }); }
  { const r = rng(21); for (let i = 0; i < 9; i++) { const x = -9.55 + i * 0.6, z = -9.6, y = 0.59, c = ["pinkF", "whiteF", "yellF", "pinkF", "tPlum"][i % 5], h = 0.2 + (i % 3) * 0.05; cyl(P, i % 2 ? "zinc" : "tCream", [x, z], [y, y + h], 0.07, 0.1, 16); for (let k = 0; k < 20; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.19, q = k < 8, g = new THREE.IcosahedronGeometry(q ? 0.075 : 0.034 + r() * 0.014, 1); g.translate(x + Math.cos(a) * d, y + h + 0.06 + (q ? 0 : 0.07) + r() * 0.14 - d * 0.3, z + Math.sin(a) * d * 0.8); addGeo(P, q ? "leafy" : c, g); } } }
  // BOOKS across the road: a cushion on the window board, piles of books at its ends
  { const y = 0.6, z = ZS + 0.56; { const [cx] = BOOKS.cat; const g = new THREE.SphereGeometry(1, 28, 16); g.scale(0.42, 0.085, 0.2); g.translate(cx, y + 0.085, z); addGeo(P, "cushion", g); } const r = rng(3); for (const [x, n] of [[2.95, 7], [2.45, 4], [-0.75, 5], [-1.3, 8]] as P2[]) for (let i = 0; i < n; i++) boxYaw(P, ["tWine", "tTeal", "tCream", "tRust", "tNavy", "ochre"][Math.floor(r() * 6)], [x, y + 0.028 + i * 0.056, z], [0.3, 0.052, 0.21], (r() - 0.5) * 0.3); }
  // tape posts
  for (const p of [TAPE.a, TAPE.b]) { cyl(P, "steelP", [p[0], p[2]], [0.002, 0.045], 0.17, 0.15, 24); cyl(P, "steelP", [p[0], p[2]], [0.04, 1.0], 0.024, 0.024, 14); const g = new THREE.SphereGeometry(0.04, 14, 10); g.translate(p[0], 1.02, p[2]); addGeo(P, "steelP", g); }
  return P;
};
/** the police tape: a strip a -> b that hangs and stirs a little; text on both faces */
const tapeGeo = (id: string, a: V3, b: V3, sag: number, ph: number, back: boolean) => memo(`a18:tape${id}${ph}${back}`, () => {
  const n = 36, h = 0.105, p: number[] = [], uv: number[] = [], ix: number[] = [], A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), side = new THREE.Vector3(B.x - A.x, 0, B.z - A.z).normalize().cross(new THREE.Vector3(0, 1, 0)), w = (ph / 90) * TAU;
  for (let i = 0; i <= n; i++) { const u = i / n, e = Math.sin(Math.PI * u), c = A.clone().lerp(B, u); c.y -= sag * 4 * u * (1 - u); c.addScaledVector(side, 0.02 * e * Math.sin(w + u * 7)); const tw = 0.22 * e * Math.sin(w * 1 + u * 5 + 1); for (const s of [-1, 1]) { const q = c.clone().addScaledVector(side, s * Math.sin(tw) * h * 0.5 + (back ? -0.0025 : 0.0025)); p.push(q.x, q.y + (s * h) / 2 * Math.cos(tw), q.z); uv.push(((back ? -1 : 1) * u * L) / 1.35, s < 0 ? 0 : 1); } }
  for (let i = 0; i < n; i++) { const q = i * 2; if (back) ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); else ix.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
});
export const Tape: React.FC<{ f: number }> = ({ f }) => { const ph = ((Math.round(f) % 90) + 90) % 90, { a, b, y } = TAPE, m = memo("a18:tapeM", () => std("#ffffff", 0.45, 0, { map: tapeTex(), emissiveMap: tapeTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.42 }));
  const S: [string, V3, V3, number][] = [["f", [a[0], y, a[2] + 0.027], [b[0], y + 0.01, b[2] + 0.027], 0.07], ["l", [a[0], y - 0.02, a[2]], [a[0] + 0.55, y + 0.1, ZN + 0.13], 0.03], ["r", [b[0], y - 0.02, b[2]], [b[0] - 0.42, y + 0.1, ZN + 0.13], 0.03]];
  return <>{S.map(([id, p, q, s]) => [false, true].map((k) => <mesh key={id + k} geometry={tapeGeo(id, p, q, s, ph, k)} material={m} castShadow={!k} layers={NOINK} />))}</>; };

const TREES: TreeSpot[] = ([[-27, -1], [-41, -1], [-55, -1], [18.5, -1], [33.5, -1], [48, -1], [-17, 1], [-31.5, 1], [-46, 1], [-60, 1], [13.5, 1], [28, 1], [42, 1]] as P2[]).map(([x, s], i) => ({ at: [x, 0, s * 5.95] as V3, yaw: i * 1.7, s: 0.78 + ((i * 37) % 10) * 0.028, v: i % 3 }));
const CARS: [CarKind, number, -1 | 1, string][] = [["hatch", -22.5, -1, "#5f9a8c"], ["sedan", -36, -1, "#b9503c"], ["van", -50, -1, "#e3d3b0"], ["sedan", 24, -1, "#d2a648"], ["hatch", 37, -1, "#4c6c96"], ["sedan", -20.5, 1, "#e0d6c2"], ["hatch", -35, 1, "#8c4458"], ["hatch", 16.5, 1, "#c8683c"], ["sedan", 31, 1, "#4f7a6a"]];
const BIRDS: Bird[] = ([[-9.6, -6.3, 0.31], [-10.3, -6.8, 0.66], [-9.1, -7.0, 0.12], [-11.0, -6.1, 0.85], [-8.4, -5.9, 0.52]] as V3[]).map(([x, z, s]) => ({ p: [x, 0, z] as V3, yaw: s * 360, seed: s }));
const walk = POSES.walk as (t: number) => PoseDef;
const Folk: React.FC<{ f: number }> = ({ f }) => { const t = f / 30, L: [keyof typeof PEOPLE, number, number, 1 | -1, number][] = [["mum", -17.5, 7.3, -1, 0], ["grandpa", -24, -7.4, -1, 0.35], ["curly", 19, -7.2, 1, 0.6], ["walker", 14.5, 7.2, 1, 0.2]];
  return <>{L.map(([w, x, z, d, p]) => <Man key={w} s={PEOPLE[w]} a={{ pose: walk(t + p), t: t + p, position: [x + d * 1.05 * t, 0, z], rotationY: d * 90, look: [0, 0, 0], expr: "neutral", blink: 0 }} />)}</>; };

// ================================================================ <Street18>
const matFor = (k: string, M: Record<string, THREE.Material>): THREE.Material | undefined => {
  if (M[k]) return M[k];
  const own = mats(); if (own[k]) return own[k];
  return memo(`a18:m:${k}`, () => {
    if (k === "sign:JEWELRY") return new THREE.MeshBasicMaterial({ map: signTex("JEWELRY", 2048, 334, { bg: "#0f3428", fg: "#ffd277", font: SERIF, weight: 400, size: 0.86, spacing: 0.1, border: "#d9a441" } as SignStyle), color: new THREE.Color(1.15, 1.1, 1) });
    if (k === "sign:GEM") return new THREE.MeshBasicMaterial({ map: gemTex(), color: new THREE.Color(1.1, 1.08, 1) });
    if (k.startsWith("sign:")) { const s = [...NORTH, ...SOUTH].find((q) => `sign:${q.sign}` === k)!, w = Math.min(s.x1 - s.x0 - 0.8, 7), t = signTex(s.sign, 2048, Math.round((2048 * 0.62) / w), { bg: s.bg, fg: s.fg, font: s.font ?? SERIF, weight: s.font === SANS ? 800 : 400, size: s.font === FUN ? 0.8 : 0.9, spacing: 0.12 }), g = s.sign === "BOOKS" ? 0.62 : 0.34; return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: g, roughness: 0.6 }); }
    if (k.startsWith("room:")) { const [, r, sd, n] = k.split(":"), t = roomTex(r as Room, Number(sd)).clone(); t.repeat.set(Number(n) * 1.25, 1); t.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.12, 1.0, 0.86) }); }
    if (k.startsWith("awn:")) { const [, a, b, n] = k.split(":"), t = stripeTex(a, b).clone(); t.repeat.set(Math.max(1, Number(n) / 2.4), 1); t.needsUpdate = true; return std("#ffffff", 0.85, 0, { map: t, side: THREE.DoubleSide }); }
    if (k === "globe") return new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffdca0").multiplyScalar(3.1) });
    if (k === "gem") return std("#bfe9ff", 0.08, 0.1, { emissive: new THREE.Color("#7fc4ea"), emissiveIntensity: 0.9, flatShading: true });
    if (k === "jIn") return std("#1c5340", 0.8, 0, { emissive: new THREE.Color("#1d3a22"), emissiveIntensity: 0.5 });
    if (k === "brassD") { const m = (own.brass as THREE.MeshStandardMaterial).clone(); m.side = THREE.DoubleSide; return m; }
    return own.goods;
  });
};
export const Set18: React.FC<{ id: string; build: () => Parts; M: Record<string, THREE.Material>; shadows?: boolean }> = ({ id, build, M, shadows }) => { const g = memo(`a18:set:${id}`, () => mergeParts(build())), X: Record<string, THREE.Material> = {}; for (const k of Object.keys(g)) X[k] = matFor(k, M)!; return <PartsMesh parts={g} mats={X} shadows={shadows} />; };
export type Skip18 = "cars" | "police" | "tape" | "people" | "birds" | "trees" | "back" | "north" | "south" | "jewel" | "room" | "light" | "halos";
export type Street18Props = { f: number; target?: V3; size?: number; keyI?: number; fillI?: number; skip?: Skip18[]; walkF?: number };
export const Street18: React.FC<Street18Props> = ({ f, target = STAGE.center, size = 9, keyI, fillI, skip = [], walkF }) => {
  useCamRange(0.08, 1000); const M = useTownMats(), on = (k: Skip18) => !skip.includes(k); if (!M) return null;
  return (<>
    {on("light") ? <Light18 target={target} size={size} keyI={keyI} fillI={fillI} /> : null}
    <Set18 id="ground" build={ground} M={M} /><Set18 id="furn" build={furniture} M={M} />
    {on("north") ? <Set18 id="north" build={() => { const P: Parts = {}; NORTH.forEach((s) => place(P, shopParts(s), s.x0, s.x1, false)); return P; }} M={M} /> : null}
    {on("south") ? <Set18 id="south" build={() => { const P: Parts = {}; SOUTH.forEach((s) => place(P, shopParts(s), s.x0, s.x1, true)); return P; }} M={M} /> : null}
    {on("jewel") ? <><Set18 id="jewel" build={jewelFront} M={M} /><WindowBusts /></> : null}{on("jewel") && on("room") ? <Set18 id="jroom" build={jewelRoomLite} M={M} /> : null}
    {on("back") ? <TownBackdrop /> : null}
    {on("trees") ? <StreetTrees spots={TREES} spring /> : null}
    {on("cars") ? CARS.map(([k, x, s, c], i) => <Car key={i} kind={k} color={c} position={[x, -0.15, s * 3.85]} yaw={(s * -Math.PI) / 2} seed={i + 11} />) : null}
    {on("police") ? <PoliceCar f={f} position={POLICE.p} yaw={POLICE.yaw} lightI={0.75} /> : null}
    {on("tape") ? <Tape f={f} /> : null}
    {on("birds") ? <Flock birds={BIRDS} f={f} /> : null}
    {on("people") ? <Folk f={walkF ?? ((Math.round(f) % 900) + 900) % 900} /> : null}
    {on("halos") ? LAMPS.flatMap(([x, , z], i) => [-0.46, 0.46].map((d) => <Halo key={`${i}${d}`} p={[x + d, 3.17, z]} s={1.25} c="#ffc777" k={0.5} />)) : null}
    <pointLight position={[LAMPS[0][0], 3.0, LAMPS[0][2] - 0.1]} color="#ffc07a" intensity={7} distance={8} decay={1.6} />
    {on("jewel") ? <><pointLight position={[-1.2, 2.55, -9.75]} color="#ffcf8a" intensity={7} distance={5.5} decay={1.5} /><FloorGlow p={[-1.2, 0.012, -8.2]} sx={5} sz={2.6} c="#ffb35a" k={0.2} /></> : null}
    {on("south") ? <pointLight position={[0.7, 2.6, ZS + 0.75]} color="#ffc070" intensity={6} distance={5.5} decay={1.5} /> : null}
  </>);
};
