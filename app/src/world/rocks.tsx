// Grit, grains and pebbles as real 3D geometry (the strongest macro cue: grains like boulders). A few rock shapes
// (displaced icospheres, some with flat fracture facets) are instanced by the thousand with a power-law size mix,
// sitting slightly sunk into the yard ground (terrain.ts), extra dense along cracks and inside them.
//   <Grit center radius count kind />  - sidewalk grit (grey / beige / quartz), dirt pebbles, golden sand grains
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { triMaterial } from "./macro";
import { CRACKS, yardSample } from "./terrain";
import { useTex } from "./textures";
import { clamp, hash2, instanced, jitter, mat4, memo, rng, V3 } from "./util";

// ---------------------------------------------------------------- 3D value noise
const h3 = (x: number, y: number, z: number, s: number) => { const v = Math.sin(x * 127.1 + y * 269.5 + z * 113.5 + s * 71.3) * 43758.5453; return v - Math.floor(v); };
export function noise3(x: number, y: number, z: number, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => h3(ix + dx, iy + dy, iz + dz, s);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}

/** one rock / grain shape, radius ~1, base near y = -0.6 (sunk into the ground when placed) */
export function rockGeo(seed: number, o: { detail?: number; rough?: number; facets?: number; flat?: number } = {}) {
  return memo(`wi-rock:${seed}:${JSON.stringify(o)}`, () => {
    const r = rng(seed);
    const g0 = new THREE.IcosahedronGeometry(1, o.detail ?? 3);
    g0.deleteAttribute("normal"); g0.deleteAttribute("uv");
    const g = mergeVertices(g0);
    const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    const planes = Array.from({ length: o.facets ?? 0 }, () => ({ n: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), d: 0.42 + r() * 0.3 }));
    const sx = 0.8 + r() * 0.45, sz = 0.8 + r() * 0.45, sy = o.flat ?? 0.72 + r() * 0.2, rough = o.rough ?? 0.22;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + rough * noise3(v.x * 1.3 + seed, v.y * 1.3, v.z * 1.3, seed) + rough * 0.35 * noise3(v.x * 3.7, v.y * 3.7 + seed, v.z * 3.7, seed + 1);
      v.multiplyScalar(k);
      for (const pl of planes) { const e = v.dot(pl.n) - pl.d; if (e > 0) v.addScaledVector(pl.n, -e); }
      p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
    }
    g.computeVertexNormals();
    return g;
  });
}

// ---------------------------------------------------------------- scatter
export type GritKind = "street" | "dirt" | "sand" | "soil";
const PALETTE: Record<GritKind, { cols: string[]; weights: number[] }> = {
  street: { cols: ["#a8a398", "#c4beb2", "#7c7870", "#e4e0d8", "#9a8a74", "#55524c"], weights: [0.3, 0.24, 0.16, 0.14, 0.1, 0.06] },
  dirt: { cols: ["#8a7158", "#a48a6a", "#6a5644", "#c8b49a", "#58483a", "#9a9288"], weights: [0.3, 0.22, 0.18, 0.1, 0.1, 0.1] },
  sand: { cols: ["#d8b47a", "#e8cf9c", "#c09060", "#f2e6cc", "#a87850", "#8a8278"], weights: [0.32, 0.24, 0.16, 0.14, 0.08, 0.06] },
  soil: { cols: ["#5a4636", "#6e5a44", "#3e3228", "#8a7a64", "#4a4a3a"], weights: [0.3, 0.25, 0.2, 0.15, 0.1] },
};
const pick = (r: () => number, w: number[]) => { let x = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return w.length - 1; };

export type GritOpts = {
  center: V3; radius: number; count: number; kind: GritKind; seed?: number;
  sizes?: [number, number];      // min / max radius AU (power-law between, default 0.06 .. 1.2)
  power?: number;                // size distribution exponent (default 2.4: many small, few big)
  crackBoost?: number;           // extra grains along / inside cracks (fraction of count, default 0.35)
  keep?: [number, number, number][]; // [x, z, r] circles kept free (the hero's path)
  accept?: (x: number, z: number) => number;   // 0..1 density multiplier
  sink?: number;                 // fraction of the height sunk into the ground (default 0.3)
};
type Placed = { m: THREE.Matrix4; c: THREE.Color; v: number };
/** instance transforms + colours per shape variant */
export function scatterGrit(o: GritOpts): Placed[][] {
  const key = `wi-grit:${JSON.stringify({ ...o, accept: o.accept ? String(o.accept) : 0 })}`;
  return memo(key, () => {
    const r = rng(o.seed ?? 5), out: Placed[][] = [[], [], [], [], [], []];
    const [s0, s1] = o.sizes ?? [0.06, 1.2], pw = o.power ?? 2.4, pal = PALETTE[o.kind];
    const place = (x: number, z: number) => {
      for (const [kx, kz, kr] of o.keep ?? []) if (Math.hypot(x - kx, z - kz) < kr) return;
      if (o.accept && r() > o.accept(x, z)) return;
      const u = r(), s = s0 * Math.pow(s1 / s0, Math.pow(u, pw));
      const g = yardSample(x, z, 0.2), y = g.h;
      const v = Math.floor(r() * 6);
      const sy = 0.6 + r() * 0.5;
      const m = mat4([x, y + s * sy * (0.62 - (o.sink ?? 0.3)), z], [r() * 0.5, r() * Math.PI * 2, r() * 0.5], [s, s * sy, s]);
      const c = jitter(pal.cols[pick(r, pal.weights)], r, 0.02, 0.08, 0.07);
      out[v].push({ m, c, v });
    };
    const R = o.radius;
    for (let i = 0; i < o.count; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R;
      place(o.center[0] + Math.cos(a) * d, o.center[2] + Math.sin(a) * d);
    }
    const boost = Math.floor(o.count * (o.crackBoost ?? 0.35));
    const near = CRACKS.filter((c) => c.pts.some((p) => Math.hypot(p[0] - o.center[0], p[1] - o.center[2]) < R));
    for (let i = 0; i < boost && near.length; i++) {
      const c = near[Math.floor(r() * near.length)], j = Math.floor(r() * (c.pts.length - 1)), p = c.pts[j], q = c.pts[j + 1];
      const t = r(), off = (r() - 0.5) * c.w * (r() < 0.5 ? 0.6 : 2.6);
      const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1;
      const x = p[0] + dx * t - (dz / L) * off, z = p[1] + dz * t + (dx / L) * off;
      if (Math.hypot(x - o.center[0], z - o.center[2]) < R) place(x, z);
    }
    return out;
  });
}

/** rock material for a grit kind (world triplanar, instance colours) */
const GRIT_TEX = ["boulder.diff", "boulder.nor"];
export const Grit: React.FC<GritOpts> = (o) => {
  const tex = useTex(GRIT_TEX);
  const sets = scatterGrit(o);
  const meshes = useMemo(() => {
    if (!tex) return [];
    const mat = triMaterial({ diff: tex["boulder.diff"], nor: tex["boulder.nor"], tile: o.kind === "sand" ? 0.9 : 0.9, normalScale: 0.9, rough: o.kind === "sand" ? 0.5 : 0.82, sat: 0.2, local: true, key: `grit-${o.kind}` });
    const shapes = [
      rockGeo(1, { detail: 2, rough: 0.2, facets: 6 }), rockGeo(2, { detail: 2, rough: 0.25, facets: 8 }), rockGeo(3, { detail: 2, rough: 0.15, facets: 5 }),
      rockGeo(4, { detail: 2, rough: 0.28, facets: 7 }), rockGeo(5, { detail: 2, rough: 0.12, flat: 0.55, facets: 4 }), rockGeo(6, { detail: 2, rough: 0.22, facets: 9 }),
    ];
    const roundish = o.kind === "sand" ? [rockGeo(11, { detail: 2, rough: 0.1 }), rockGeo(12, { detail: 2, rough: 0.12 }), rockGeo(13, { detail: 2, rough: 0.08, flat: 0.8 })] : null;
    return sets.map((s, i) => instanced(roundish ? roundish[i % 3] : shapes[i], mat, s.map((p) => p.m), s.map((p) => p.c)));
  }, [tex, sets, o.kind]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</>;
};

/** density helper: more grit near the sidewalk edge, in joints and along the curb (x, z) -> 0..1 */
export const streetGritDensity = (x: number, z: number) => clamp(0.35 + 0.65 * hash2(Math.floor(x / 6), Math.floor(z / 6), 3) ** 3);
