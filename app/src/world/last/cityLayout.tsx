// What If 03 "Last Human": the city plan (pure data, no React). Owner: agent B.
// A street grid of square blocks (pitch 80 m: 60 m block + 12 m roadway + 2 x 4 m sidewalks), real metres, y up,
// +x = east, -z = north. Street centrelines run along x = 80k and z = 80k, so the main crossroad is at (0, 0, 0).
// Inner blocks (i, j in [-IN, IN-1]) are perimeter blocks of 4-9 storey houses (shops on the ground floor, parapets,
// roof clutter); a downtown of towers sits east of the crossroad (DOWNTOWN); a far ring of simpler blocks runs out
// to +-FAR*80 m for the skyline and the night aerials. Block (i, j) covers x in [80i+10, 80i+70], z in [80j+10, 80j+70].
// His flat: HOME_BUILDING is the corner house at the north-west corner of block (0, 0), right at the crossroad; his
// window (HOME_WINDOW) is on its west front (facing -x, over the north-south street x = 0), top floor.
import { rng, V3 } from "../util";

export const CITY = {
  P: 80,            // street grid pitch (m)
  ROAD: 6,          // roadway half width (curb line at +-6 from a street centreline)
  WALK: 4,          // sidewalk width (block edge at +-10)
  CURB: 0.15,       // sidewalk height
  IN: 6,            // inner (detailed) blocks: i, j in [-IN, IN-1]
  FAR: 18,          // far ring out to i, j in [-FAR, FAR-1]
  TEX: 64,          // block-light texture size (block (i, j) -> texel (i + 32, j + 32))
} as const;
export const DOWNTOWN: V3 = [400, 0, -40];

/** facade styles (the shader draws each one) */
export const STYLE = { brick: 0, brickDark: 1, plaster: 2, panel: 3, glass: 4, stone: 5 } as const;
/** face kinds: 0 street facade with shops, 1 facade (no shops), 2 blank party wall, 3 roof, 4 parapet, 5 roof box */
export const KIND = { shop: 0, facade: 1, party: 2, roof: 3, parapet: 4, box: 5 } as const;

export type Bldg = {
  x0: number; x1: number; z0: number; z1: number;
  h: number;          // top of the walls (roof level)
  gH: number;         // ground-floor height (shops)
  fH: number;         // upper floor height
  cw: number;         // window cell width
  ww: number;         // window width (m)
  wh: number;         // window height (m)
  sill: number;       // sill height above a floor level (m)
  style: number;
  seed: number;       // 0..1
  street: [boolean, boolean, boolean, boolean];   // faces on a street: north (-z), south (+z), west (-x), east (+x)
  party: [boolean, boolean, boolean, boolean];    // blank party walls (shared with a neighbour lot)
  parapet: number;    // parapet height (0 = none)
  boxes: { x0: number; x1: number; z0: number; z1: number; h: number }[];   // roof clutter (absolute heights)
  far: boolean;
  home?: boolean;
};
export type Block = { i: number; j: number; cx: number; cz: number; kind: "perimeter" | "towers" | "far" };

const P = CITY.P;
/** block indices of a world point (the block whose square of the grid contains it) */
export const blockIJ = (x: number, z: number): [number, number] => [Math.floor(x / P), Math.floor(z / P)];

// ---------------------------------------------------------------- his building and window
const HOME_LOT = { x0: 10, x1: 28, z0: 10, z1: 30 };
/** his house: 8 storeys, warm cream plaster, flat roof with a parapet (the roof of s4b and s8) */
export const HOME_BUILDING = {
  ...HOME_LOT,
  floors: 8, gH: 4.4, fH: 3.1, h: 4.4 + 7 * 3.1, parapet: 1.05,
  cw: 3.2, ww: 1.5, wh: 1.75, sill: 0.85,
  /** roof walking level (top of the roof membrane) */
  roofY: 4.4 + 7 * 3.1,
};
/** cells of a facade of width W with cell width cw: [count, offset of the first cell] (the shader uses the same rule) */
export const cellsOf = (W: number, cw: number): [number, number] => {
  const n = Math.max(0, Math.floor((W - 1.6) / cw));
  return [n, (W - n * cw) / 2];
};
/** his window: top floor, 2nd window from the corner of the west front (facing -x). `center` is the middle of the
 *  opening on the outer facade plane (x = 10); the glass sits `depth` m inside it. A's bedroom puts its window wall
 *  here; inside the house is +x. */
export const HOME_WINDOW = (() => {
  const B = HOME_BUILDING, W = B.z1 - B.z0, [, off] = cellsOf(W, B.cw), k = 1, r = B.floors - 1;
  const floorY = B.gH + (r - 1) * B.fH;
  const u = off + (k + 0.5) * B.cw;
  return {
    center: [B.x0, floorY + B.sill + B.wh / 2, B.z0 + u] as V3,
    normal: [-1, 0, 0] as V3,       // outward (west)
    inward: [1, 0, 0] as V3,
    width: B.ww, height: B.wh,
    depth: 0.2,                      // glass recess
    floorY,                          // his floor level (m)
    ceilY: floorY + B.fH - 0.3,      // his ceiling
    sillY: floorY + B.sill,
    cell: k, floor: r,
  };
})();

// ---------------------------------------------------------------- generator
const DT = (x: number, z: number) => Math.hypot(x - DOWNTOWN[0], z - DOWNTOWN[2]);
const PLASTER_STYLES = [STYLE.brick, STYLE.brick, STYLE.brickDark, STYLE.plaster, STYLE.plaster, STYLE.plaster, STYLE.panel];

function residential(r: () => number, x: number, z: number, far: boolean) {
  const d = DT(x, z);
  let floors = 4 + Math.floor(r() * 4);                       // 4-7
  if (r() < (far ? 0.06 : 0.1)) floors += 3 + Math.floor(r() * 5);   // occasional taller slab
  if (d < 480) floors += Math.round((1 - d / 480) * 6 * r());
  const style = PLASTER_STYLES[Math.floor(r() * PLASTER_STYLES.length)];
  const fH = style === STYLE.panel ? 2.9 : 3.0 + r() * 0.3;
  const gH = style === STYLE.panel ? 3.3 : 4.0 + r() * 0.6;
  const cw = style === STYLE.panel ? 3.6 + r() * 0.6 : 2.9 + r() * 0.7;
  const ww = style === STYLE.panel ? cw * (0.62 + r() * 0.1) : Math.min(cw - 1.1, 1.25 + r() * 0.4);
  const wh = style === STYLE.panel ? 1.45 : Math.min(fH - 1.2, 1.55 + r() * 0.35);
  return { h: gH + (floors - 1) * fH, gH, fH, cw, ww, wh, sill: style === STYLE.panel ? 0.9 : 0.8 + r() * 0.12, style };
}
function tower(r: () => number, x: number, z: number) {
  const d = DT(x, z), k = Math.exp(-((d / 210) ** 2));
  const glass = r() < 0.62;
  const fH = glass ? 3.8 : 3.6;
  const floors = Math.round(10 + k * (14 + r() * 30) + r() * 6);
  return {
    h: 5.5 + (floors - 1) * fH, gH: 5.5, fH, cw: glass ? 1.55 : 2.2 + r() * 0.6,
    ww: glass ? 1.45 : 1.3, wh: glass ? fH - 0.95 : 2.1, sill: glass ? 0.85 : 0.8,
    style: glass ? STYLE.glass : STYLE.stone,
  };
}
function roofBoxes(r: () => number, b: { x0: number; x1: number; z0: number; z1: number; h: number }, big: boolean) {
  const out: Bldg["boxes"] = [];
  const n = big ? 2 + Math.floor(r() * 3) : Math.floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const w = big ? 4 + r() * 6 : 1.0 + r() * 2.6, dd = big ? 4 + r() * 6 : 1.0 + r() * 2.2, hh = big ? 3 + r() * 4 : (k === 0 ? 2.4 + r() * 0.6 : 0.8 + r() * 0.9);
    const sx = b.x1 - b.x0 - w - 2, sz = b.z1 - b.z0 - dd - 2;
    if (sx < 0.5 || sz < 0.5) continue;
    const x0 = b.x0 + 1 + r() * sx, z0 = b.z0 + 1 + r() * sz;
    out.push({ x0, x1: x0 + w, z0, z1: z0 + dd, h: b.h + hh });
  }
  return out;
}

/** perimeter block: rows of lots along the 4 sides (west / east rows own the corners) */
function perimeterBlock(blk: Block, r: () => number, far: boolean, out: Bldg[]) {
  const bx0 = blk.i * P + 10, bx1 = bx0 + 60, bz0 = blk.j * P + 10, bz1 = bz0 + 60;
  const isHome = blk.i === 0 && blk.j === 0;
  const lotLen = () => (far ? 18 + r() * 22 : 12 + r() * 12);
  const dep = () => (far ? 13 + r() * 5 : 12 + r() * 5);
  // west and east rows (along z): corner lots first / last
  const rowsZ: { side: "w" | "e"; lots: { z0: number; z1: number; d: number }[] }[] = [];
  for (const side of ["w", "e"] as const) {
    const lots: { z0: number; z1: number; d: number }[] = [];
    let z = bz0;
    if (isHome && side === "w") { lots.push({ z0: HOME_LOT.z0, z1: HOME_LOT.z1, d: HOME_LOT.x1 - HOME_LOT.x0 }); z = HOME_LOT.z1; }
    while (z < bz1 - 0.01) {
      let L = lotLen();
      if (bz1 - (z + L) < 10) L = bz1 - z;
      lots.push({ z0: z, z1: z + L, d: dep() });
      z += L;
    }
    rowsZ.push({ side, lots });
  }
  const cornerD = (side: "w" | "e", first: boolean) => { const l = rowsZ.find((q) => q.side === side)!.lots; return (first ? l[0] : l[l.length - 1]).d; };
  // north and south rows (along x), between the corner lots
  for (const side of ["n", "s"] as const) {
    const first = side === "n";
    const xa = bx0 + cornerD("w", first), xb = bx1 - cornerD("e", first);
    let x = xa;
    while (x < xb - 0.01) {
      let L = lotLen();
      if (xb - (x + L) < 10) L = xb - x;
      const d = dep();
      const sp = residential(r, x, bz0, far);
      const b: Bldg = {
        x0: x, x1: x + L, z0: side === "n" ? bz0 : bz1 - d, z1: side === "n" ? bz0 + d : bz1, ...sp, seed: r(),
        street: [side === "n", side === "s", false, false], party: [false, false, true, true],
        parapet: far ? 0 : 0.7 + r() * 0.5, boxes: [], far,
      };
      b.boxes = far ? (r() < 0.3 ? roofBoxes(r, b, false).slice(0, 1) : []) : roofBoxes(r, b, false);
      out.push(b);
      x += L;
    }
  }
  for (const row of rowsZ) {
    row.lots.forEach((l, k) => {
      const corner0 = k === 0, corner1 = k === row.lots.length - 1;
      const west = row.side === "w";
      const x0 = west ? bx0 : bx1 - l.d, x1 = west ? bx0 + l.d : bx1;
      const home = isHome && west && k === 0;
      const sp = home
        ? { h: HOME_BUILDING.h, gH: HOME_BUILDING.gH, fH: HOME_BUILDING.fH, cw: HOME_BUILDING.cw, ww: HOME_BUILDING.ww, wh: HOME_BUILDING.wh, sill: HOME_BUILDING.sill, style: STYLE.plaster }
        : residential(r, x0, l.z0, far);
      const b: Bldg = {
        x0, x1, z0: l.z0, z1: l.z1, ...sp, seed: home ? 0.137 : r(),
        street: [corner0, corner1, west, !west],
        party: [!corner0, !corner1, false, false],
        parapet: home ? HOME_BUILDING.parapet : far ? 0 : 0.7 + r() * 0.5, boxes: [], far, home,
      };
      // his neighbours stay a little lower than his roof, so the roof views (s4b, s8) look over them
      if (!far && Math.abs(blk.i) <= 1 && Math.abs(blk.j) <= 1 && !home) b.h = Math.min(b.h, b.gH + 5 * b.fH);
      b.boxes = home ? [] : far ? (r() < 0.3 ? roofBoxes(r, b, false).slice(0, 1) : []) : roofBoxes(r, b, false);
      out.push(b);
    });
  }
}

/** downtown block: 1-4 towers with plazas around them */
function towerBlock(blk: Block, r: () => number, out: Bldg[]) {
  const bx0 = blk.i * P + 10, bz0 = blk.j * P + 10;
  const split = r() < 0.55;
  const lots = split
    ? [[0, 0], [1, 0], [0, 1], [1, 1]].filter(() => r() < 0.8).map(([a, b]) => ({ x0: bx0 + 2 + a * 30, z0: bz0 + 2 + b * 30, w: 22 + r() * 4, d: 22 + r() * 4 }))
    : [{ x0: bx0 + 6 + r() * 4, z0: bz0 + 6 + r() * 4, w: 34 + r() * 10, d: 30 + r() * 12 }];
  for (const l of lots) {
    const sp = tower(r, l.x0, l.z0);
    const b: Bldg = {
      x0: l.x0, x1: l.x0 + l.w, z0: l.z0, z1: l.z0 + l.d, ...sp, seed: r(),
      street: [true, true, true, true], party: [false, false, false, false], parapet: 1.2, boxes: [], far: false,
    };
    b.boxes = roofBoxes(r, b, true);
    out.push(b);
  }
}

export type CityPlan = { blocks: Block[]; bldgs: Bldg[] };
let PLAN: CityPlan | null = null;
/** the whole city (built once per page) */
export function cityPlan(): CityPlan {
  if (PLAN) return PLAN;
  const blocks: Block[] = [], bldgs: Bldg[] = [];
  for (let j = -CITY.FAR; j < CITY.FAR; j++) for (let i = -CITY.FAR; i < CITY.FAR; i++) {
    const cx = i * P + 40, cz = j * P + 40;
    const inner = i >= -CITY.IN && i < CITY.IN && j >= -CITY.IN && j < CITY.IN;
    const d = DT(cx, cz);
    const kind: Block["kind"] = d < 230 ? "towers" : inner ? "perimeter" : "far";
    const blk: Block = { i, j, cx, cz, kind };
    blocks.push(blk);
    const r = rng(1000 + (i + 64) * 131 + (j + 64) * 7);
    if (kind === "towers") towerBlock(blk, r, bldgs);
    else perimeterBlock(blk, r, kind === "far", bldgs);
  }
  PLAN = { blocks, bldgs };
  return PLAN;
}
/** the home building record of the plan */
export const homeBldg = () => cityPlan().bldgs.find((b) => b.home)!;
