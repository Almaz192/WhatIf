// READY (agent C, 2026-12-06) - stable API: <MainStreet/>, <TownLight/>, TOWN_SKY, TOWN, WALK_Z, BANK, SHOWROOM,
// NORTH_SHOPS, SOUTH_SHOPS, PARKED. Visual tuning continues inside without API changes.
// What If 04 "Ten Million" (agent C): the small American town's MAIN STREET (shots 4-6). Real metres, y up, +x east.
// Layout (townLayout.ts): a two-lane street along x (asphalt 0.15 m below the sidewalks, a double yellow centre line,
// parking bays), 4 m concrete sidewalks with granite curbs, and two rows of 1-3 storey shop fronts: brick and painted
// plaster, shop windows with dim interiors behind the glass, painted fascia signs with plain words (HARDWARE, BARBER,
// BOOKS, ...; no brands), striped awnings, upper-floor sash windows, cornices. On the north row: the stone BANK
// (bank.tsx) and the glass car SHOWROOM "MOTORS" (showroom.tsx, the red coupe inside). Acorn lamp posts, green street
// trees (world/last/road.tsx StreetTrees), benches, bins, a hydrant, parked cars (world/last/cars.tsx). Around it the
// rest of the town out to the hills (backdrop.tsx: houses, side streets, church, water tower, trees, fields; the fog of
// <TownLight> hazes it into the horizon). Everything is NOINK and built once per page (memo).
// Usage (any shot): <TownLight target={[x, 1, z]} /> + <MainStreet />. Options: `coupe` (default true) shows the red
// coupe in the showroom, `cars` the parked cars, `trees` the street trees, `skipCars` filters parked cars by index.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { SKY_HDRI } from "../lights";
import { Sky, SKY, skyFog, sunAt, SkyState } from "../last/sky";
import { Car, CarKind } from "../last/cars";
import { StreetTrees, TreeSpot } from "../last/road";
import { memo, rng } from "../util";
import { BANK, SHOWROOM, TOWN, WALK_Z, V3 } from "./townLayout";
import { box, cyl, mergeParts, Parts, quad, wallHoles, windowIn, signTex, stripeTex, SignStyle, SERIF, SANS, FUN, useTownMats, PartsMesh, addGeo, P2 } from "./townKit";
import { bankParts, bankMats, BankLights } from "./bank";
import { CROSS, TownBackdrop } from "./backdrop";
import { BackTrees, Sp, TreeI } from "./backdropTrees";
import { showroomParts, showroomMats, ShowroomLights, Supercar } from "./showroom";

export { BANK, SHOWROOM, TOWN, WALK_Z };

// ---------------------------------------------------------------- the shops
export type Shop = {
  x0: number; x1: number; h: number;
  mat: string; trim: string; tile?: number;                  // wall material key (townKit) + trim key
  sign: string; style: SignStyle;
  awning?: [string, string];                                  // stripe colours
  door: "l" | "r";
};
const sg = (bg: string, fg: string, font = SANS, extra: Partial<SignStyle> = {}): SignStyle => ({ bg, fg, font, weight: font === SANS ? 800 : 400, spacing: 0.12, size: 0.6, ...extra });
/** north row (fronts on z = -9, facing +z); the bank and the showroom fill [-19, -5] and [3, 19] */
export const NORTH_SHOPS: Shop[] = [
  { x0: -66, x1: -55, h: 8.2, mat: "brick", trim: "trimGreen", tile: 1.6, sign: "HARDWARE", style: sg("#2f4f45", "#f1e6c8"), awning: ["#2f4f45", "#efe6d0"], door: "r" },
  { x0: -55, x1: -46, h: 7.2, mat: "cream", trim: "trimRed", tile: 2, sign: "BARBER", style: sg("#7b2a26", "#f6ecd6", SERIF), door: "l" },
  { x0: -46, x1: -37, h: 9.6, mat: "brickDark", trim: "trim", tile: 1.6, sign: "BOOKS", style: sg("#efe8d8", "#2a2a2a", SERIF), awning: ["#28466a", "#efe6d0"], door: "r" },
  { x0: -37, x1: -28, h: 7.6, mat: "sage", trim: "trim", tile: 2, sign: "CAFE", style: sg("#f1ede4", "#2f4f45", SERIF, { size: 0.68 }), awning: ["#c8641e", "#f3e7cf"], door: "l" },
  { x0: -28, x1: -19, h: 8.0, mat: "brick", trim: "trim", tile: 1.6, sign: "FLOWERS", style: sg("#f1ede4", "#7b2a26", SERIF), awning: ["#6e8a52", "#f3e7cf"], door: "r" },
  { x0: -5, x1: 3, h: 7.8, mat: "brickPale", trim: "trimBlue", tile: 1.6, sign: "PHARMACY", style: sg("#28466a", "#ffffff"), door: "l" },
  { x0: 19, x1: 28, h: 8.4, mat: "rose", trim: "trim", tile: 2, sign: "BAKERY", style: sg("#f1ede4", "#8a3a2a", SERIF), awning: ["#8a3a2a", "#f3e7cf"], door: "l" },
  { x0: 28, x1: 37, h: 9.8, mat: "brick", trim: "trimGreen", tile: 1.6, sign: "TAILOR", style: sg("#2f4f45", "#f1e6c8", SERIF), door: "r" },
  { x0: 37, x1: 47, h: 7.4, mat: "mustard", trim: "trim", tile: 2, sign: "GIFTS", style: sg("#f1ede4", "#28466a", SERIF), awning: ["#28466a", "#f3e7cf"], door: "l" },
  { x0: 47, x1: 58, h: 8.6, mat: "brickDark", trim: "trim", tile: 1.6, sign: "HARDWARE", style: sg("#efe8d8", "#7b2a26"), door: "r" },
];
/** south row (fronts on z = +9, facing -z) */
export const SOUTH_SHOPS: Shop[] = [
  { x0: -66, x1: -54, h: 8.0, mat: "cream", trim: "trimGreen", tile: 2, sign: "GROCERY", style: sg("#2f4f45", "#f1e6c8"), awning: ["#2f4f45", "#efe6d0"], door: "l" },
  { x0: -54, x1: -44, h: 9.4, mat: "brick", trim: "trim", tile: 1.6, sign: "SHOES", style: sg("#f1ede4", "#2a2a2a", SERIF), door: "r" },
  { x0: -44, x1: -32, h: 11.4, mat: "brickDark", trim: "trim", tile: 1.6, sign: "HOTEL", style: sg("#7b2a26", "#f6ecd6", SERIF, { spacing: 0.3 }), door: "l" },
  { x0: -32, x1: -23, h: 7.6, mat: "sky", trim: "trim", tile: 2, sign: "PIZZA", style: sg("#f1ede4", "#b5221c", FUN, { weight: 400, size: 0.7 }), awning: ["#b5221c", "#f3e7cf"], door: "r" },
  { x0: -23, x1: -13, h: 8.6, mat: "brick", trim: "trimBlue", tile: 1.6, sign: "HARDWARE", style: sg("#28466a", "#ffffff"), door: "l" },
  { x0: -13, x1: -3, h: 7.8, mat: "white", trim: "trimRed", tile: 2, sign: "DRUGSTORE", style: sg("#7b2a26", "#ffffff"), awning: ["#7b2a26", "#f3e7cf"], door: "r" },
  { x0: -3, x1: 7, h: 9.0, mat: "brickPale", trim: "trim", tile: 1.6, sign: "TOYS", style: sg("#f1ede4", "#c8641e", FUN, { weight: 400, size: 0.7 }), door: "l" },
  { x0: 7, x1: 17, h: 8.2, mat: "sage", trim: "trim", tile: 2, sign: "SALON", style: sg("#f1ede4", "#2f4f45", SERIF), awning: ["#2f4f45", "#efe6d0"], door: "r" },
  { x0: 17, x1: 28, h: 9.8, mat: "brick", trim: "trimGreen", tile: 1.6, sign: "MARKET", style: sg("#2f4f45", "#f1e6c8"), door: "l" },
  { x0: 28, x1: 38, h: 7.4, mat: "rose", trim: "trim", tile: 2, sign: "BAKERY", style: sg("#f1ede4", "#8a3a2a", SERIF), awning: ["#8a3a2a", "#f3e7cf"], door: "r" },
  { x0: 38, x1: 48, h: 8.8, mat: "brickDark", trim: "trim", tile: 1.6, sign: "PAINT", style: sg("#efe8d8", "#28466a"), door: "l" },
  { x0: 48, x1: 58, h: 7.6, mat: "mustard", trim: "trim", tile: 2, sign: "BOOKS", style: sg("#28466a", "#ffffff", SERIF), door: "r" },
];

const G = 3.9;   // ground-floor height
/** one shop in its local frame (front at z = 0 facing +z, x in [0, W]) */
function shopParts(s: Shop): Parts {
  const P: Parts = {}, W = s.x1 - s.x0, t = s.tile ?? 1.6, d = 0.35;
  const door: [number, number, number, number] = s.door === "r" ? [W - 1.6, W - 0.55, 0, 2.6] : [0.55, 1.6, 0, 2.6];
  const win: [number, number, number, number] = s.door === "r" ? [0.55, W - 1.95, 0.55, 3.0] : [1.95, W - 0.55, 0.55, 3.0];
  const floors = s.h > 10.5 ? 2 : 1, n = Math.max(2, Math.round(W / 2.7));
  const ups: [number, number, number, number][] = [];
  for (let k = 0; k < floors; k++) for (let i = 0; i < n; i++) {
    const cx = (W * (i + 0.5)) / n, y0 = G + 0.95 + k * 3.0;
    ups.push([cx - 0.55, cx + 0.55, y0, y0 + 1.7]);
  }
  wallHoles(P, s.mat, [0, W], [0, s.h], 0, d, [win, door, ...ups], t);
  // shop window, door, bulkhead trim, pilasters
  windowIn(P, win, 0, { frame: s.trim, glass: "glassShop", inset: 0.16, bar: 0.07, sill: s.trim, mullions: W > 8 ? 1 : 0, transom: 2.45 });
  windowIn(P, door, 0, { frame: s.trim, glass: "glassDark", inset: 0.3, bar: 0.09, sill: false, transom: 2.1 });
  box(P, "steel", [door[0] + 0.12, door[0] + 0.15], [0.95, 1.3], [-0.3, -0.22]);
  for (const x of [[0, 0.3], [W - 0.3, W]] as P2[]) box(P, s.trim, x, [0, G], [0, 0.07]);
  // fascia board + sign face (1.5 cm proud of the board)
  box(P, s.trim, [0.3, W - 0.3], [3.12, 3.86], [0, 0.1]);
  quad(P, `sign:${s.sign}`, [W / 2, 3.49, 0.115], Math.min(W - 0.9, 7.5), 0.56);
  // upper windows: sash bar, lintel; cornice and cap
  for (const h of ups) {
    windowIn(P, h, 0, { frame: "trim", glass: "glassDark", inset: 0.14, bar: 0.06, sill: "trim", transom: (h[2] + h[3]) / 2 });
    box(P, s.mat.startsWith("brick") ? "stone" : s.trim, [h[0] - 0.1, h[1] + 0.1], [h[3], h[3] + 0.16], [-0.02, 0.05], 2);
  }
  box(P, s.trim, [-0.05, W + 0.05], [s.h - 0.55, s.h - 0.32], [-0.02, 0.26]);
  box(P, s.trim, [-0.03, W + 0.03], [s.h - 0.08, s.h], [-0.02, 0.06]);
  // the shop room behind the window (dim, with shelves and goods) and the building body
  const rd = 4.2;
  box(P, "roomDim", [0.05, W - 0.05], [-0.05, 0], [-rd, -d]);
  box(P, "roomDim", [0.05, W - 0.05], [0, 3.15], [-rd - 0.2, -rd]);
  box(P, "roomDim", [0.05, W - 0.05], [3.05, 3.15], [-rd, -d]);
  box(P, "roomDim", [0.0, 0.05], [0, 3.15], [-rd, -d]); box(P, "roomDim", [W - 0.05, W], [0, 3.15], [-rd, -d]);
  const r = rng(Math.round(s.x0 * 13 + s.h * 7));
  for (let x = 0.4; x < W - 1.2; x += 1.6 + r() * 0.4) {
    box(P, "roomShelf", [x, x + 1.2], [0, 1.9], [-rd, -rd + 0.45]);
    for (let y = 0.35; y < 1.8; y += 0.5) for (let k = 0; k < 4; k++) if (r() > 0.25) { const gx = x + 0.08 + k * 0.28; box(P, "roomGoods", [gx, gx + 0.2], [y, y + 0.18 + r() * 0.14], [-rd + 0.06, -rd + 0.36]); }
  }
  box(P, "roomShelf", [W * 0.3, W * 0.62], [0, 0.85], [-2.4, -1.7]);
  box(P, "lampGlow", [W * 0.3, W * 0.7], [3.02, 3.05], [-2.4, -1.6]);
  box(P, s.mat, [0, W], [3.15, s.h - 0.55], [-14, -d - 0.02], t);
  box(P, s.mat, [0, W], [0, 3.15], [-14, -rd - 0.2], t);
  box(P, "roof", [0.25, W - 0.25], [s.h - 0.6, s.h - 0.55], [-13.75, -d - 0.02], 4);
  // awning: striped canvas sloping out, a valance
  if (s.awning) {
    const a0 = Math.min(win[0], door[0]) - 0.1, a1 = Math.max(win[1], door[1]) + 0.1, out = 1.35, drop = 0.5, top = 3.06;
    const len = Math.hypot(out, drop), pitch = -Math.atan2(out, drop);
    quad(P, `awn:${s.awning[0]}:${s.awning[1]}:${Math.round(a1 - a0)}`, [(a0 + a1) / 2, top - drop / 2, out / 2 + 0.02], a1 - a0, len, 0, pitch);
    quad(P, `awn:${s.awning[0]}:${s.awning[1]}:${Math.round(a1 - a0)}`, [(a0 + a1) / 2, top - drop - 0.14, out + 0.02], a1 - a0, 0.28);
    for (const x of [a0, a1]) box(P, "metal", [x - 0.015, x + 0.015], [top - drop - 0.02, top - drop + 0.01], [0, out + 0.02]);
  }
  return P;
}
/** move a part set into the world (north row: as is at fzN; south row: turned 180 deg at fzS) and pour it into `into` */
function place(into: Parts, P: Parts, s: Shop, south: boolean) {
  const m = new THREE.Matrix4();
  if (south) m.makeRotationY(Math.PI).premultiply(new THREE.Matrix4().makeTranslation(s.x1, 0, TOWN.fzS));
  else m.makeTranslation(s.x0, 0, TOWN.fzN);
  for (const [k, gs] of Object.entries(P)) for (const g of gs) { g.applyMatrix4(m); (into[k] ??= []).push(g); }
}

// ---------------------------------------------------------------- street, sidewalks, furniture
const streetParts = () => memo("ten:town:street", () => {
  const P: Parts = {}, X: P2 = [TOWN.x0, TOWN.x1], R = TOWN.roadHalf, c = TOWN.curb;
  box(P, "asphalt", X, [-0.5, TOWN.road], [-R, R], 6);
  // the sidewalks and curbs run in segments between the cross streets (backdrop.tsx CROSS); curb returns at the corners
  const segs: P2[] = [];
  let x0 = X[0];
  for (const [a, b] of CROSS) { segs.push([x0, a]); x0 = b; }
  segs.push([x0, X[1]]);
  for (const s of [-1, 1]) {
    const zc: P2 = s < 0 ? [-R - c, -R] : [R, R + c], zw: P2 = s < 0 ? [TOWN.fzN - 0.4, -R - c] : [R + c, TOWN.fzS + 0.4];
    const zr: P2 = s < 0 ? [zw[0], -R] : [R, zw[1]];
    segs.forEach(([g0, g1], i) => {
      const w0 = i > 0 ? g0 + c : g0, w1 = i < segs.length - 1 ? g1 - c : g1;
      box(P, "curb", [g0, g1], [-0.5, 0], zc, 1.5);
      if (i > 0) box(P, "curb", [g0, g0 + c], [-0.5, 0], s < 0 ? [zr[0], zc[0]] : [zc[1], zr[1]], 1.5);
      if (i < segs.length - 1) box(P, "curb", [g1 - c, g1], [-0.5, 0], s < 0 ? [zr[0], zc[0]] : [zc[1], zr[1]], 1.5);
      box(P, "walkBase", [w0, w1], [-0.5, -0.012], zw);
      // slabs 1.5 x ~1.25 m with 12 mm joints
      const w = zw[1] - zw[0], n = 3, sw = w / n;
      for (let x = w0; x < w1 - 0.05; x += 1.5) for (let k = 0; k < n; k++) {
        const z0 = zw[0] + k * sw;
        box(P, "sidewalk", [x + 0.006, Math.min(x + 1.5, w1) - 0.006], [-0.08, 0], [z0 + 0.006, z0 + sw - 0.006], 3);
      }
    });
    // parking bay ticks and the edge line
    for (let x = -60; x <= 60; x += 6.5) box(P, "lineWhite", [x - 0.06, x + 0.06], [TOWN.road, TOWN.road + 0.008], s < 0 ? [-R, -R + 2.2] : [R - 2.2, R]);
  }
  for (const z of [-0.13, 0.03]) box(P, "lineYellow", X, [TOWN.road, TOWN.road + 0.008], [z, z + 0.1]);
  for (const t of ALT_TREES) box(P, "soil", [t.x - 0.6, t.x + 0.6], [-0.01, 0.012], [t.z - 0.6, t.z + 0.6]);
  return mergeParts(P);
});
const inCross = (x: number, m = 1.5) => CROSS.some(([a, b]) => x > a - m && x < b + m);
/** lamp posts (acorn heads), benches, bins, a hydrant */
const furnitureParts = () => memo("ten:town:furniture", () => {
  const P: Parts = {};
  for (let x = TOWN.x0 + 11; x < TOWN.x1 - 5; x += 14) for (const s of [-1, 1]) {
    if (inCross(x)) continue;
    const z = s * TOWN.lampZ;
    cyl(P, "lampMetal", [x, z], [0, 0.55], 0.16, 0.12, 16);
    cyl(P, "lampMetal", [x, z], [0.55, 3.75], 0.065, 0.05, 12);
    cyl(P, "lampMetal", [x, z], [3.75, 3.86], 0.12, 0.09, 12);
    const gl = new THREE.SphereGeometry(0.21, 18, 12); gl.scale(1, 1.25, 1); gl.translate(x, 4.1, z); addGeo(P, "lampOff", gl);
    const cap = new THREE.ConeGeometry(0.17, 0.2, 12); cap.translate(x, 4.45, z); addGeo(P, "lampMetal", cap);
  }
  // benches facing the street, bins, a hydrant
  for (const [x, s] of [[-31, -1], [24.5, -1], [-38, 1], [13, 1]] as [number, number][]) {
    const z = s * 7.4, f = s < 0 ? 1 : -1;
    for (const k of [0, 1, 2]) box(P, "wood", [x - 0.9, x + 0.9], [0.44, 0.48], [z + f * (k * 0.13 - 0.2), z + f * (k * 0.13 - 0.2) + f * 0.1].sort((a, b) => a - b) as P2);
    for (const k of [0, 1]) box(P, "wood", [x - 0.9, x + 0.9], [0.6 + k * 0.16, 0.7 + k * 0.16], [z - f * 0.3, z - f * 0.27].sort((a, b) => a - b) as P2);
    for (const dx of [-0.75, 0.75]) box(P, "lampMetal", [x + dx - 0.04, x + dx + 0.04], [0, 0.9], [z - 0.3, z + 0.25]);
  }
  for (const [x, s] of [[-22, -1], [21.5, -1], [-20, 1], [33, 1]] as [number, number][]) { cyl(P, "lampMetal", [x, s * 5.9], [0, 0.95], 0.28, 0.26, 18); cyl(P, "metal", [x, s * 5.9], [0.95, 1.0], 0.3, 0.3, 18); }
  cyl(P, "hydrant", [-2.6, -5.9], [0, 0.55], 0.12, 0.13, 14); cyl(P, "hydrant", [-2.6, -5.9], [0.55, 0.68], 0.1, 0.06, 14);
  box(P, "hydrant", [-2.78, -2.42], [0.35, 0.43], [-5.95, -5.85]);
  // (the trees behind the roofs, the water tower and the rest of the town: backdrop.tsx)
  return mergeParts(P);
});
/** the street trees (spring green), kept out of the bank and showroom fronts */
const ALL_SPOTS: TreeSpot[] = (() => {
  const out: TreeSpot[] = [], r = rng(19);
  for (let x = TOWN.x0 + 4; x < TOWN.x1 - 4; x += 14) for (const s of [-1, 1]) {
    if (s < 0 && ((x > -21 && x < -3) || (x > 1 && x < 21))) continue;
    if (inCross(x)) continue;
    out.push({ at: [x, 0, s * (TOWN.lampZ + 0.1)], yaw: r() * Math.PI * 2, s: 0.82 + r() * 0.42, v: Math.floor(r() * 3) });
  }
  return out;
})();
/** toward both ends of the street every other pit holds another species (round lindens, birches: backdropTrees.tsx) */
const altSpot = (t: TreeSpot, i: number) => (t.at[0] >= 40 || t.at[0] <= -50) && i % 2 === 1;
export const TREE_SPOTS: TreeSpot[] = ALL_SPOTS.filter((t, i) => !altSpot(t, i));
const ALT_TREES: TreeI[] = ALL_SPOTS.filter(altSpot).map((t, i) => ({
  x: t.at[0], y: 0, z: t.at[2], s: i % 3 === 2 ? 0.74 : 0.6 + (i % 2) * 0.06, sy: 0.95 + (i % 4) * 0.05, yaw: t.yaw,
  sp: (i % 3 === 2 ? 3 : 0) as Sp, far: false, tint: (i * 0.37) % 1, seed: 5000 + i,
}));
/** parked cars: [kind, x, side (-1 north / +1 south), colour] - nose east on the north side, west on the south side */
export const PARKED: [CarKind, number, -1 | 1, string][] = [
  ["sedan", -58, -1, "#4a6a82"], ["hatch", -44, -1, "#9a8a6e"], ["van", -30.5, -1, "#d9d7cf"], ["sedan", 27, -1, "#2c3a4e"], ["hatch", 40, -1, "#6e2a26"],
  ["hatch", -50, 1, "#3c4a3a"], ["sedan", -36, 1, "#a8a39a"], ["sedan", -16, 1, "#5a3a2e"], ["hatch", -2, 1, "#8c9298"], ["sedan", 12, 1, "#c4b48a"], ["van", 30, 1, "#3a5a6a"],
];

export const TOWN_SKY: SkyState = { ...SKY.noon, sunDir: sunAt(52, 44), zenith: "#4c84cc", horizon: "#d4e3ee", clouds: 0.4 };
/** the town's light: one sun (south-east, mid-morning), sky dome, overcast HDRI for soft fill + reflections */
export const TownLight: React.FC<{ target: V3; sun?: V3; shadowSize?: number; keyI?: number }> = ({ target, sun = TOWN_SKY.sunDir, shadowSize = 14, keyI = 3.1 }) => (
  <>
    <LookRig look="day" background={false} sunWorld={sun} target={target} shadowSize={shadowSize} keyColor="#fff6e6" keyI={keyI}
      sky="#c4d8f0" ground="#a29a8c" fillI={0.75} fog={[skyFog(TOWN_SKY), 70, 960]} envI={0.55} />
    <HDRI path={SKY_HDRI} intensity={0.55} rotation={30} />
    <Sky state={{ ...TOWN_SKY, sunDir: sun }} />
  </>
);

// ---------------------------------------------------------------- <MainStreet>
const shopsGeo = () => memo("ten:town:shops", () => {
  const P: Parts = {};
  NORTH_SHOPS.forEach((s) => place(P, shopParts(s), s, false));
  SOUTH_SHOPS.forEach((s) => place(P, shopParts(s), s, true));
  return mergeParts(P);
});
/** the shop sign materials */
const streetMats = () => memo("ten:town:streetmats", () => {
  const M: Record<string, THREE.Material> = {};
  for (const s of [...NORTH_SHOPS, ...SOUTH_SHOPS]) M[`sign:${s.sign}`] ??= new THREE.MeshStandardMaterial({ map: signTex(s.sign, 2048, 152, s.style), roughness: 0.6 });
  return M;
});
const awningMat = (key: string) => memo(`ten:awn:${key}`, () => {
  const [, a, b, w] = key.split(":");
  const t = stripeTex(a, b).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Number(w) / 2), 1); t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
});
const extraMats = () => memo("ten:town:extra", () => ({
  lampOff: new THREE.MeshStandardMaterial({ color: "#f2efe6", roughness: 0.25, transparent: false, envMapIntensity: 1.2 }),
  hydrant: new THREE.MeshStandardMaterial({ color: "#b5221c", roughness: 0.5 }),
}) as Record<string, THREE.Material>);

export type MainStreetProps = {
  coupe?: boolean;          // the red coupe on the showroom turntable (default true)
  cars?: boolean;           // parked cars (default true)
  skipCars?: (i: number) => boolean;
  trees?: boolean;          // street trees (default true)
  lights?: boolean;         // the bank / showroom interior lamps (default true)
  backdrop?: boolean;       // the town around the main street, fields, hills (backdrop.tsx; default true)
};
/** the whole main street (static); live pieces (teller station, people) are added by the shots */
export const MainStreet: React.FC<MainStreetProps> = ({ coupe = true, cars = true, skipCars, trees = true, lights = true, backdrop = true }) => {
  const M = useTownMats();
  const parts = useMemo(() => (M ? { street: streetParts(), shops: shopsGeo(), furn: furnitureParts(), bank: bankParts(), show: showroomParts() } : null), [M]);
  if (!M || !parts) return null;
  const sm = streetMats(), xm = extraMats();
  const shopExtra: Record<string, THREE.Material> = { ...sm };
  for (const k of Object.keys(parts.shops)) if (k.startsWith("awn:")) shopExtra[k] = awningMat(k);
  return (
    <>
      <PartsMesh parts={parts.street} mats={M} />
      <PartsMesh parts={parts.shops} mats={M} extra={shopExtra} />
      <PartsMesh parts={parts.furn} mats={M} extra={xm} />
      <PartsMesh parts={parts.bank} mats={M} extra={bankMats()} />
      <PartsMesh parts={parts.show} mats={M} extra={showroomMats()} />
      {lights ? <><BankLights /><ShowroomLights /></> : null}
      {coupe ? <Supercar position={SHOWROOM.car} yaw={SHOWROOM.carYaw} /> : null}
      <Car kind="sedan" color="#a9adb0" position={[15.6, 0, -18.2]} yaw={0.9} />
      {cars ? PARKED.map(([kind, x, s, color], i) => (skipCars?.(i) ? null : <Car key={i} kind={kind} color={color} position={[x, TOWN.road, s * TOWN.park]} yaw={s < 0 ? Math.PI / 2 : -Math.PI / 2} seed={i + 3} />)) : null}
      {trees ? <StreetTrees spots={TREE_SPOTS} spring pits /> : null}
      {trees ? <BackTrees trees={ALT_TREES} id="street" /> : null}
      {backdrop ? <TownBackdrop trees={trees} /> : null}
    </>
  );
};
export { NOINK };
