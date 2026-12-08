// The yard's ground as ONE height function in ant units (scale.ts): sidewalk slabs with tooled joints and per-slab
// lips, a curb dropping to the asphalt, the slab edge dropping into a dirt strip (with drifted sand), the antlion pit,
// the stone's bed, jagged cracks (canyons at ant scale) and the lawn soil. Every zone builds its own ground mesh from
// it (groundGeo): a grid that is uniform and fine (0.2 AU) around the zone centre and grows geometrically out to
// 40 km, so the same ground reads at human height (giant view, ~600 AU up) and at ant height (2 AU up).
// Geometry detail that the local grid cannot carry (cracks / joints far from the centre) fades out of the mesh and is
// drawn by the ground shader instead (yard map canvas + procedural joints), so it never aliases.
import * as THREE from "three";
import { CRATER, HIDE, RAIN, STONE, YARD } from "./scale";
import { clamp, fbm, hash2, memo, rng, smooth, V3, vnoise } from "./util";

// ---------------------------------------------------------------- cracks (polylines in xz)
export type Crack = { pts: [number, number][]; w: number; depth: number; seed: number; box: [number, number, number, number] };
function crackLine(a: [number, number], b: [number, number], seed: number, rough = 0.16, levels = 7): [number, number][] {
  const r = rng(seed);
  let pts: [number, number][] = [a, b];
  for (let l = 0; l < levels; l++) {
    const next: [number, number][] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
      const off = (r() - 0.5) * 2 * rough * L;
      next.push([(p[0] + q[0]) / 2 - (dz / L) * off, (p[1] + q[1]) / 2 + (dx / L) * off], q);
    }
    pts = next;
  }
  return pts;
}
/** a crack through waypoints (each leg jagged by midpoint displacement) */
const mkCrack = (way: [number, number][], w: number, depth: number, seed: number, rough = 0.14, levels = 5): Crack => {
  const pts: [number, number][] = [];
  for (let i = 1; i < way.length; i++) pts.push(...crackLine(way[i - 1], way[i], seed + i * 7, rough, levels).slice(i > 1 ? 1 : 0));
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), m = w * 2 + 2;
  return { pts, w, depth, seed, box: [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...zs) - m, Math.max(...zs) + m] };
};
/** the yard's cracks: two in the sidewalk near the landing spot (one passes ~14 AU ahead of the hero), one branch,
 *  and the hiding crack in the dried dirt next to the stone */
export const CRACKS: Crack[] = [
  mkCrack([[-245, 40], [-150, 14], [-60, -2], [-18, -10], [8, -14], [45, -22], [120, -40], [240, -78], [372, -118]], 2.6, 5.4, 11),
  mkCrack([[14, -13], [40, 10], [70, 45], [150, 120]], 1.3, 3.2, 23, 0.18),
  mkCrack([[-120, -300], [-90, -480], [-40, -700]], 1.6, 3.6, 31, 0.16),
  mkCrack([[588, 212], [610, 204], [632, 196], [655, 184], [678, 172], [700, 150]], 2.9, 7.5, 47, 0.12),   // dirt crack by the stone: room to hide
  mkCrack([[700, 150], [720, 120], [742, 92]], 1.6, 4.0, 53, 0.2),
  mkCrack([[-249, 62], [-236, 55], [-220, 49], [-200, 44], [-176, 34], [-150, 16]], 2.0, 4.4, 61, 0.15),   // v2: by the shrink spot
];
export const HIDE_CRACK = CRACKS[3];

/** distance to a crack's centreline + local width factor (0 outside the box) */
function crackDist(c: Crack, x: number, z: number) {
  if (x < c.box[0] || x > c.box[1] || z < c.box[2] || z > c.box[3]) return { d: 1e9, t: 0 };
  let best = 1e9, bt = 0;
  const P = c.pts, n = P.length - 1;
  for (let i = 0; i < n; i++) {
    const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const u = clamp(((x - ax) * dx + (z - az) * dz) / L2);
    const ex = ax + dx * u - x, ez = az + dz * u - z, d = ex * ex + ez * ez;
    if (d < best) { best = d; bt = (i + u) / n; }
  }
  return { d: Math.sqrt(best), t: bt };
}
/** half-width of a crack at parameter t (tapers at both ends, wobbles along) */
const crackHalfW = (c: Crack, t: number) => 0.5 * c.w * (0.65 + 0.35 * vnoise(t * 9, c.seed)) * smooth(0, 0.08, t) * smooth(1, 0.9, t);

// ---------------------------------------------------------------- stone frame
const SC = Math.cos(STONE.yaw), SS = Math.sin(STONE.yaw);
/** world xz -> stone-local (u along its x size, v along its z size) */
export const stoneLocal = (x: number, z: number): [number, number] => {
  const dx = x - STONE.center[0], dz = z - STONE.center[2];
  return [dx * SC - dz * SS, dx * SS + dz * SC];
};

// ---------------------------------------------------------------- height
export type GroundSample = { h: number; cav: number; occ: number };
const slabIndex = (z: number) => Math.floor((z - YARD.joint0) / YARD.slabLen);
/** per-slab level offset (lips at the joints) */
const slabLift = (k: number) => (hash2(k, 3.7) - 0.5) * 0.7;
/** groove profile 0..1 at distance d from a joint centreline (rounded tooled edges) */
const groove = (d: number, w: number) => 1 - smooth(w * 0.5 - 1.0, w * 0.5 + 0.3, d);

/** the yard ground at (x, z): height h (AU), cavity depth cav (how deep a crack / joint carved here, for AO) and
 *  occlusion occ (0..1 under the stone). `fine` = local mesh spacing: details narrower than ~3 x fine fade out. */
export function yardSample(x: number, z: number, fine = 0.2): GroundSample {
  const Y = YARD;
  let h: number, cav = 0, occ = 0;
  // --- sidewalk / curb / road
  const side = clamp((x - Y.curbX) / 3.5 + 1);                                   // 0 road .. 1 curb top
  const kz = slabIndex(z), zIn = z - Y.joint0 - kz * Y.slabLen, dJ = Math.min(zIn, Y.slabLen - zIn);
  const slab = slabLift(kz) + (x - 60) * 0.00035 * (hash2(kz, 9.1) - 0.5);
  const road = x < Y.curbX ? Y.roadY + (x - Y.curbX) * 0.012 + 0.25 * fbm(x * 0.05, z * 0.05, 3, 5) : Y.roadY;
  const topRound = -4 + Math.sqrt(Math.max(0, 16 - Math.max(0, 4 - (x - Y.curbX)) ** 2));    // radius-4 rounded curb edge
  let walk = slab + Math.min(0, topRound);
  const jf = smooth(Y.jointW * 0.55, Y.jointW * 0.2, fine);                      // can this mesh carry the joints?
  if (jf > 0) {
    const g = Math.max(groove(dJ, Y.jointW), groove(Math.abs(x - (Y.curbX + Y.curbW)), Y.jointW * 0.8)) * jf;
    const d = Y.jointD * g * (0.8 + 0.2 * vnoise(x * 0.3, z * 0.3, 2));
    walk -= d; cav = Math.max(cav, d);
  }
  h = side < 1 ? road + (walk - road) * (side * side * (3 - 2 * side)) ** 0.35 : walk;
  if (x < Y.curbX - 3.5) h = road;
  // v2: far curb (mirrored) and far sidewalk at slab level, front gardens beyond
  if (x < Y.farCurbX + 3.5) {
    const s2 = clamp((Y.farCurbX + 3.5 - x) / 3.5);
    const far = 0.25 * fbm(x * 0.02, z * 0.02, 2, 6) + (x < Y.farWalkX ? 12 * smooth(Y.farWalkX, Y.farWalkX - 300, x) : 0);
    h = Y.roadY + (far - Y.roadY) * Math.pow(s2 * s2 * (3 - 2 * s2), 0.35);
  }
  // --- sidewalk edge -> dirt strip
  if (x > Y.edgeX - 0.6) {
    const dirt = Y.dirtY + 1.3 * fbm(x / 45, z / 45, 4, 7) + 0.45 * fbm(x / 8, z / 8, 3, 8);
    const drop = smooth(Y.edgeX - 0.6, Y.edgeX + 0.15, x);
    const drift = smooth(0.05, 0.45, fbm(z / 70, 3.3, 3, 9));                    // sand drifted against the edge
    const ramp = -0.6 - (x - Y.edgeX) * 0.48 + 0.3 * vnoise(x * 0.7, z * 0.7, 4);
    let g = dirt;
    if (drift > 0) g = Math.max(g, dirt + (ramp - dirt) * drift);
    // lawn soil (darker, a little lower, root bumps)
    const lawn = smooth(Y.lawnX - 60, Y.lawnX + 60, x + 40 * fbm(z / 120, 1.7, 3, 10));
    if (lawn > 0) g += (Y.soilY - Y.dirtY + 1.6 * fbm(x / 30, z / 30, 4, 11)) * lawn;
    h = h + (g - h) * drop;
  }
  // --- antlion pit: a perfect cone with a rounded rim and a lip of thrown-out sand
  {
    const dx = x - CRATER.center[0], dz = z - CRATER.center[2], r = Math.hypot(dx, dz), R = CRATER.R;
    if (r < R * 2.2) {
      const t = r / R, e = 0.006;
      const cone = 0.5 * ((1 - t) + Math.sqrt((1 - t) ** 2 + e)) - 0.5 * Math.sqrt(e);   // smooth max(1 - t, 0)
      const flat = smooth(R * 0.95, R * 1.4, r);                                  // the pit wall is perfectly smooth
      const base = CRATER.center[1] + (h - CRATER.center[1]) * flat;
      const lip = 0.38 * Math.exp(-(((r - R * 1.06) / (R * 0.22)) ** 2)) * (0.8 + 0.2 * vnoise(Math.atan2(dz, dx) * 3, 1, 12));
      h = base - CRATER.depth * cone + lip;
    }
  }
  // --- the stone's bed: a shallow scoop under it; occlusion under its footprint, open toward the mouth (-v side)
  {
    const [u, v] = stoneLocal(x, z), hx = STONE.size[0] / 2, hz = STONE.size[2] / 2;
    const q = Math.max(Math.abs(u) / hx, Math.abs(v) / hz);
    if (q < 1.6) {
      h -= 0.9 * smooth(1.1, 0.6, q);
      const inside = smooth(1.08, 0.85, q);
      const open = smooth(-hz * 0.2, -hz * 1.05, v);                              // light reaches in from the mouth side
      occ = Math.max(occ, inside * (1 - 0.65 * open));
    }
  }
  // --- v2: rain puddle basins (shallow, smooth)
  for (const [px, pz, pr, pd] of RAIN.puddles) {
    const d = Math.hypot(x - px, z - pz) / (pr * (1 + 0.12 * vnoise(Math.atan2(z - pz, x - px) * 2, pr, 14)));
    if (d < 1.3) h -= pd * Math.pow(Math.max(0, 1 - d * d / 1.69), 2) * 1.6;
  }
  // --- v2: occlusion under the hiding pebble (open on its entrance side, local -z)
  {
    const c = Math.cos(HIDE.yaw), sn = Math.sin(HIDE.yaw), dx = x - HIDE.center[0], dz = z - HIDE.center[2];
    const u = dx * c - dz * sn, v = dx * sn + dz * c, q = Math.max(Math.abs(u) / (HIDE.size[0] / 2), Math.abs(v) / (HIDE.size[2] / 2));
    if (q < 1.3) occ = Math.max(occ, smooth(1.05, 0.7, q) * (1 - 0.6 * smooth(-HIDE.size[2] * 0.15, -HIDE.size[2] * 0.5, v)));
  }
  // --- cracks
  for (const c of CRACKS) {
    const { d, t } = crackDist(c, x, z);
    if (d > c.w * 1.6) continue;
    const hw = crackHalfW(c, t);
    if (hw <= 0.02) continue;
    const cf = smooth(hw * 0.9, hw * 0.35, fine);                                  // mesh fine enough for this crack?
    if (cf <= 0) continue;
    const jag = 0.18 * vnoise(x * 1.9, z * 1.9, c.seed) * hw;
    const wall = 1 - smooth(hw * 0.4 + jag, hw + 0.25 + jag, d);
    const chip = 0.25 * (1 - smooth(hw, hw * 1.6, d));                            // chipped rims
    const depth = c.depth * (0.75 + 0.25 * vnoise(t * 14, c.seed + 3)) * smooth(0, 0.06, t) * smooth(1, 0.94, t);
    const cut = (depth * wall + chip) * cf;
    h -= cut; cav = Math.max(cav, cut);
  }
  return { h, cav, occ };
}
export const yardHeight = (x: number, z: number) => yardSample(x, z, 0.2).h;

/** ground point under (x, z) */
export const onGround = (x: number, z: number, lift = 0): V3 => [x, yardHeight(x, z) + lift, z];

// ---------------------------------------------------------------- the ground mesh
/** axis coordinates: uniform `h0` spacing out to r0, then each cell `g` x the previous one, out to R */
function axis(r0: number, h0: number, g: number, R: number) {
  const pos: number[] = [];
  const n0 = Math.ceil(r0 / h0);
  for (let i = -n0; i <= n0; i++) pos.push(i * h0);
  let x = n0 * h0, s = h0;
  const out: number[] = [];
  while (x < R) { s *= g; x += s; out.push(x); }
  return [...out.map((v) => -v).reverse(), ...pos, ...out];
}
export type GroundOpts = { r0?: number; h0?: number; grow?: number; R?: number };
/** the ground mesh around `center` (world xz): position, normal, aAO (cavity + stone occlusion) */
export function groundGeo(center: V3, o: GroundOpts = {}) {
  const r0 = o.r0 ?? 50, h0 = o.h0 ?? 0.22, g = o.grow ?? 1.07, R = o.R ?? 80000;
  return memo(`wi-ground:${center.join(",")}:${r0}:${h0}:${g}:${R}`, () => {
    const ax = axis(r0, h0, g, R), n = ax.length;
    const sp = ax.map((v, i) => Math.max(ax[Math.min(n - 1, i + 1)] - v, v - ax[Math.max(0, i - 1)]));
    const pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), ao = new Float32Array(n * n);
    const H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) {
      const z = center[2] + ax[j];
      for (let i = 0; i < n; i++) {
        const x = center[0] + ax[i], k = j * n + i;
        const s = yardSample(x, z, Math.max(sp[i], sp[j]));
        H[k] = s.h;
        pos[k * 3] = x; pos[k * 3 + 1] = s.h; pos[k * 3 + 2] = z;
        ao[k] = (1 - 0.82 * smooth(0.2, 4.5, s.cav)) * (1 - 0.93 * s.occ);
      }
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(n - 1, j + 1);
      const dx = (H[j * n + i1] - H[j * n + i0]) / (ax[i1] - ax[i0]), dz = (H[j1 * n + i] - H[j0 * n + i]) / (ax[j1] - ax[j0]);
      const l = Math.hypot(dx, 1, dz), k = (j * n + i) * 3;
      nor[k] = -dx / l; nor[k + 1] = 1 / l; nor[k + 2] = -dz / l;
    }
    const idx = new Uint32Array((n - 1) * (n - 1) * 6);
    let q = 0;
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.setAttribute("aAO", new THREE.BufferAttribute(ao, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(center[0], 0, center[2]), R * 1.5);
    return geo;
  });
}

// ---------------------------------------------------------------- yard map (crack lines + grime for far views)
/** world rectangle covered by the yard map texture: x0, z0, size (AU) */
export const MAP_RECT = { x0: -800, z0: -1400, size: 2400 };
/** RGBA canvas texture: R = crack line, G = grime (soft dark dirt along cracks, joints, edges) */
export const yardMap = () => memo("wi-yardmap", () => {
  const N = 2048, k = N / MAP_RECT.size;
  const toPx = (x: number, z: number): [number, number] => [(x - MAP_RECT.x0) * k, (z - MAP_RECT.z0) * k];
  const layer = (draw: (g: CanvasRenderingContext2D) => void, blur = 0) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = N;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
    if (blur) g.filter = `blur(${blur}px)`;
    g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineJoin = "round";
    draw(g);
    return g.getImageData(0, 0, N, N).data;
  };
  const strokeCrack = (g: CanvasRenderingContext2D, c: Crack, wMul: number, alpha: number) => {
    const n = c.pts.length - 1;
    for (let i = 0; i < n; i++) {
      const t = i / n, w = Math.max(0.6, crackHalfW(c, t) * 2 * wMul * k);
      g.globalAlpha = alpha; g.lineWidth = w;
      g.beginPath(); g.moveTo(...toPx(...c.pts[i])); g.lineTo(...toPx(...c.pts[i + 1])); g.stroke();
    }
  };
  const R = layer((g) => CRACKS.forEach((c) => strokeCrack(g, c, 1, 1)));
  const G = layer((g) => {
    CRACKS.forEach((c) => strokeCrack(g, c, 7, 0.5));
    // grime along the sidewalk edge and the curb gutter
    g.globalAlpha = 0.45; g.lineWidth = 40 * k;
    const [ex] = toPx(YARD.edgeX - 8, 0), [cx] = toPx(YARD.curbX + 10, 0);
    g.beginPath(); g.moveTo(ex, 0); g.lineTo(ex, N); g.moveTo(cx, 0); g.lineTo(cx, N); g.stroke();
  }, 10);
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { data[i * 4] = R[i * 4]; data[i * 4 + 1] = G[i * 4]; data[i * 4 + 2] = 0; data[i * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = 8; tex.needsUpdate = true;
  return tex;
});
