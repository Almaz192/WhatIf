// What If 02 "Invisible", segment 2 (agent B): the arena bowl as data - a rounded-rectangle plan around the floor,
// stepped rows in two tiers (lower bowl, fascia with the LED ribbon and the suites, upper bowl), aisles that radiate,
// the players' tunnel under the +x end. Pure math (no scene): the geometry builders and the crowd both read it.
// World: metres, y up, court centre at the origin, long axis x; +z = the near sideline (the hero's courtside row).
import * as THREE from "three";

export type V3 = [number, number, number];
/** the stands' front wall: a rounded rectangle (half-extents bx, bz, corner radius rc) */
export const BOWL = { bx: 18.4, bz: 11.4, rc: 5.5 };
/** row tiers: tread r covers offsets [o0 + r d, o0 + (r+1) d] at height y0 + r rise */
export const LOWER = { rows: 22, d: 0.85, y0: 1.1, rise: 0.4, o0: 0 };
export const UPPER = { rows: 18, d: 0.8, y0: 12.9, rise: 0.55, o0: LOWER.rows * LOWER.d };
export const FASCIA = { o: LOWER.rows * LOWER.d, y0: LOWER.y0 + (LOWER.rows - 1) * LOWER.rise, y1: UPPER.y0 };
export const ROOF_Y = 34;
export const OUTER = UPPER.o0 + UPPER.rows * UPPER.d;    // back wall offset
/** the players' tunnel through the lower rows at the +x end (z range, rows replaced by a solid block up to y top) */
export const TUNNEL = { z0: 2.2, z1: 5.4, rows: 5, top: LOWER.y0 + 5 * LOWER.rise, open: [2.5, 5.1] as [number, number], h: 2.7 };
/** seat pitch along a row (m) and aisle half-width (m, measured along the row) */
export const SEAT_PITCH = 0.56, AISLE_W = 0.6;

export type PathPt = { x: number; z: number; nx: number; nz: number; s: number; side: "E" | "N" | "W" | "S" | "C" };
/** the base path (offset 0), counter-clockwise from (bx, -sz) going +z; `s` = arc length along it */
export const PATH: PathPt[] = (() => {
  const { bx, bz, rc } = BOWL, sx = bx - rc, sz = bz - rc;
  const out: PathPt[] = [];
  const push = (x: number, z: number, nx: number, nz: number, side: PathPt["side"]) => {
    const prev = out[out.length - 1];
    if (prev && Math.hypot(prev.x - x, prev.z - z) < 1e-6) return;
    out.push({ x, z, nx, nz, s: prev ? prev.s + Math.hypot(prev.x - x, prev.z - z) : 0, side });
  };
  const straight = (ax: number, az: number, bx2: number, bz2: number, nx: number, nz: number, side: PathPt["side"], extra: number[] = []) => {
    const L = Math.hypot(bx2 - ax, bz2 - az), n = Math.max(1, Math.ceil(L / 0.7));
    const us = new Set<number>(); for (let i = 0; i <= n; i++) us.add(i / n);
    for (const e of extra) us.add(e);
    [...us].sort((a, b) => a - b).forEach((u) => push(ax + (bx2 - ax) * u, az + (bz2 - az) * u, nx, nz, side));
  };
  const corner = (cx: number, cz: number, a0: number, a1: number) => {
    const n = 24;
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, c = Math.cos(a), s = Math.sin(a); push(cx + rc * c, cz + rc * s, c, s, "C"); }
  };
  const H = Math.PI / 2;
  // E straight (+x end) carries exact samples at the tunnel bounds
  straight(bx, -sz, bx, sz, 1, 0, "E", [TUNNEL.z0, TUNNEL.z1].map((z) => (z + sz) / (2 * sz)));
  corner(sx, sz, 0, H);
  straight(sx, bz, -sx, bz, 0, 1, "N");
  corner(-sx, sz, H, 2 * H);
  straight(-bx, sz, -bx, -sz, -1, 0, "W");
  corner(-sx, -sz, 2 * H, 3 * H);
  straight(-sx, -bz, sx, -bz, 0, -1, "S");
  corner(sx, -sz, 3 * H, 4 * H);
  // close the loop exactly
  out.push({ ...out[0], s: out[out.length - 1].s + Math.hypot(out[out.length - 1].x - out[0].x, out[out.length - 1].z - out[0].z) });
  return out;
})();
export const PATH_LEN = PATH[PATH.length - 1].s;
/** aisle centres (base arc length): evenly spaced, about every 8.5 m of the base path */
export const AISLES: number[] = (() => { const n = Math.round(PATH_LEN / 8.5), a: number[] = []; for (let i = 0; i < n; i++) a.push(((i + 0.5) * PATH_LEN) / n); return a; })();

export const at = (p: PathPt, o: number): [number, number] => [p.x + p.nx * o, p.z + p.nz * o];
/** is segment i (PATH[i] -> PATH[i+1]) inside the tunnel's z range on the E side */
export const inTunnel = (i: number) => {
  const a = PATH[i], b = PATH[i + 1];
  if (a.side !== "E" || b.side !== "E") return false;
  const zm = (a.z + b.z) / 2;
  return zm > TUNNEL.z0 && zm < TUNNEL.z1;
};

export type Seat = { pos: V3; yaw: number; tier: 0 | 1; row: number; i: number; x: number; z: number };
/** every seat of the bowl (both tiers), aisles and the tunnel block left out; yaw (rad) turns +z toward the court */
export const SEATS: Seat[] = (() => {
  const out: Seat[] = [];
  const tiers: [0 | 1, typeof LOWER][] = [[0, LOWER], [1, UPPER]];
  for (const [tier, T] of tiers) for (let r = 0; r < T.rows; r++) {
    const o = T.o0 + r * T.d + 0.42, y = T.y0 + r * T.rise;
    let acc = 0.28 + ((r * 0.37) % 0.56);
    for (let i = 0; i < PATH.length - 1; i++) {
      const a = PATH[i], b = PATH[i + 1];
      const [ax, az] = at(a, o), [bx, bz] = at(b, o);
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-6) continue;
      const tun = tier === 0 && r < TUNNEL.rows && inTunnel(i);
      const ratio = (b.s - a.s) / L;
      while (acc < L) {
        const u = acc / L;
        const s = a.s + (b.s - a.s) * u;
        const inAisle = AISLES.some((c) => Math.abs(s - c) < AISLE_W * ratio || Math.abs(s - c - PATH_LEN) < AISLE_W * ratio);
        if (!tun && !inAisle) {
          const nx = a.nx + (b.nx - a.nx) * u, nz = a.nz + (b.nz - a.nz) * u, nl = Math.hypot(nx, nz) || 1;
          const x = ax + (bx - ax) * u, z = az + (bz - az) * u;
          out.push({ pos: [x, y, z], yaw: Math.atan2(-nx / nl, -nz / nl), tier, row: r, i: out.length, x, z });
        }
        acc += SEAT_PITCH;
      }
      acc -= L;
    }
  }
  return out;
})();

// ---------------------------------------------------------------- courtside floor seats (two rows each side)
/** courtside chairs: row A on the floor at z = +-8.9, row B on a 0.25 m riser at z = +-9.85; yaw faces the court */
export const COURTSIDE = { zA: 8.9, zB: 9.85, riser: 0.25, pitch: 0.65, x0: -11.05, n: 35, seatH: 0.47 };
export type FloorSeat = { pos: V3; yaw: number; row: "A" | "B"; side: 1 | -1; k: number };
export const FLOOR_SEATS: FloorSeat[] = (() => {
  const out: FloorSeat[] = [];
  for (const side of [1, -1] as const) for (const row of ["A", "B"] as const) for (let k = 0; k < COURTSIDE.n; k++) {
    const x = COURTSIDE.x0 + k * COURTSIDE.pitch;
    if (side < 0 && Math.abs(x) < 4.2) continue;                     // the scorer's table on the far side
    const z = side * (row === "A" ? COURTSIDE.zA : COURTSIDE.zB), y = row === "B" ? COURTSIDE.riser : 0;
    out.push({ pos: [x, y, z], yaw: side > 0 ? Math.PI : 0, row, side, k });
  }
  return out;
})();
/** the courtside seat x of chair k */
export const seatX = (k: number) => COURTSIDE.x0 + k * COURTSIDE.pitch;

// ---------------------------------------------------------------- geometry of the stands (merged, built once)
type G = { pos: number[] };
const quad = (g: G, A: V3, B: V3, C: V3, D: V3) => g.pos.push(...A, ...B, ...C, ...A, ...C, ...D);
const mk = (g: G) => { const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(g.pos, 3)); b.computeVertexNormals(); return b; };
/** concrete treads + risers of both tiers, the fascia, the back wall, the tunnel block and tunnel */
export function standsGeometry() {
  const conc: G = { pos: [] }, dark: G = { pos: [] };
  const P = (p: PathPt, o: number, y: number): V3 => { const [x, z] = at(p, o); return [x, y, z]; };
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1], tun = inTunnel(i);
    // lower tier
    for (let r = 0; r < LOWER.rows; r++) {
      if (tun && r < TUNNEL.rows) continue;
      const o0 = LOWER.o0 + r * LOWER.d, o1 = o0 + LOWER.d, y = LOWER.y0 + r * LOWER.rise, yp = r ? y - LOWER.rise : 0;
      quad(conc, P(a, o0, y), P(b, o0, y), P(b, o1, y), P(a, o1, y));            // tread (up)
      quad(conc, P(a, o0, yp), P(b, o0, yp), P(b, o0, y), P(a, o0, y));          // riser (faces the court)
    }
    // fascia between the tiers (the ribbon and the suites are separate meshes in front of it)
    quad(dark, P(a, FASCIA.o, FASCIA.y0), P(b, FASCIA.o, FASCIA.y0), P(b, FASCIA.o, FASCIA.y1), P(a, FASCIA.o, FASCIA.y1));
    // upper tier
    for (let r = 0; r < UPPER.rows; r++) {
      const o0 = UPPER.o0 + r * UPPER.d, o1 = o0 + UPPER.d, y = UPPER.y0 + r * UPPER.rise, yp = r ? y - UPPER.rise : FASCIA.y1;
      quad(conc, P(a, o0, y), P(b, o0, y), P(b, o1, y), P(a, o1, y));
      if (r) quad(conc, P(a, o0, yp), P(b, o0, yp), P(b, o0, y), P(a, o0, y));
    }
    // back wall up to the roof
    const yt = UPPER.y0 + (UPPER.rows - 1) * UPPER.rise;
    quad(dark, P(a, OUTER, yt), P(b, OUTER, yt), P(b, OUTER, ROOF_Y), P(a, OUTER, ROOF_Y));
    // tunnel block: front wall with the opening, top deck
    if (tun) {
      const T = TUNNEL, oT = TUNNEL.rows * LOWER.d;
      quad(conc, P(a, 0, T.top), P(b, 0, T.top), P(b, oT, T.top), P(a, oT, T.top));
      const zm = (a.z + b.z) / 2, open = zm > T.open[0] && zm < T.open[1];
      quad(conc, P(a, 0, open ? T.h : 0), P(b, 0, open ? T.h : 0), P(b, 0, T.top), P(a, 0, T.top));
    }
  }
  return { conc: mk(conc), dark: mk(dark) };
}
/** the tunnel: walls, ceiling, floor, back (x from the front wall into the block) */
export function tunnelGeometry() {
  const g: G = { pos: [] }, x0 = BOWL.bx, x1 = BOWL.bx + 12, [z0, z1] = TUNNEL.open, h = TUNNEL.h;
  quad(g, [x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0]);         // left wall (faces +z)
  quad(g, [x1, 0, z1], [x0, 0, z1], [x0, h, z1], [x1, h, z1]);         // right wall (faces -z)
  quad(g, [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]);         // ceiling (faces down)
  quad(g, [x1, 0, z0], [x1, 0, z1], [x1, h, z1], [x1, h, z0]);         // back
  const xf = 19.0;   // the floor plane of the court (FLOOR.FX) covers the mouth: start the tunnel floor where it ends (no z-fight)
  quad(g, [xf, 0, z1], [x1, 0, z1], [x1, 0, z0], [xf, 0, z0]);         // floor
  return mk(g);
}
/** a strip mesh along the path at offset o between heights y0..y1 facing the court; uv.u = metres / uRep */
export function stripGeometry(o: number, y0: number, y1: number, uRep: number, skipTunnel = false) {
  const pos: number[] = [], uv: number[] = [];
  let u = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1];
    const [ax, az] = at(a, o), [bx, bz] = at(b, o), L = Math.hypot(bx - ax, bz - az);
    if (skipTunnel && inTunnel(i)) { u += L / uRep; continue; }
    const u1 = u + L / uRep;
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    uv.push(u, 0, u1, 0, u1, 1, u, 0, u1, 1, u, 1);
    u = u1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
