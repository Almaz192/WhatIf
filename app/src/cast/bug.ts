// Shared kit for the macro creatures (realistic-stylised, NOT toon): rigid limb segments placed between two points,
// a planar two-bone leg IK, a swept tapered tube along a curve (mandibles, fangs, antennae), procedural canvas
// textures (chitin pores, banding, mottling) and the chitin material. Everything is computed during render or cached
// at module level (geometry / textures), so it is render-safe.
import * as THREE from "three";
import { geo, k3, smoothNormals } from "./toon";

export type V3 = [number, number, number];
const _y = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _s = new THREE.Vector3();

/** unit tapered segment along +y from 0 to 1: radius 1 at y = 0, k at y = 1, rounded ends */
export const segGeo = (k: number) => {
  const kk = Math.round(k * 20) / 20;
  return geo(`bugseg:${kk}`, () => {
    const pts: THREE.Vector2[] = [];
    const cap = 0.6;
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + (i / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a)), Math.sin(a) * cap * 0.08)); }
    for (let i = 1; i <= 5; i++) { const a = (i / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * kk), 1 + Math.sin(a) * cap * 0.08 * kk)); }
    const g = new THREE.LatheGeometry(pts, 12);
    g.computeVertexNormals();
    return g;
  });
};
/** matrix that maps the unit segment onto A -> B with base radius r */
export function segMatrix(A: THREE.Vector3, B: THREE.Vector3, r: number, out = new THREE.Matrix4()) {
  _d.subVectors(B, A);
  const len = Math.max(1e-5, _d.length());
  _q.setFromUnitVectors(_y, _d.multiplyScalar(1 / len));
  return out.compose(A, _q, _s.set(r, len, r));
}

/** two-bone IK in the plane through hip, ankle and `up`: returns the knee (bent toward `up`) */
export function knee(hip: THREE.Vector3, ankle: THREE.Vector3, L1: number, L2: number, up: THREE.Vector3, out = new THREE.Vector3()) {
  const d = new THREE.Vector3().subVectors(ankle, hip);
  const dist = THREE.MathUtils.clamp(d.length(), Math.abs(L1 - L2) + 1e-4, L1 + L2 - 1e-4);
  const dir = d.normalize();
  const a = (L1 * L1 + dist * dist - L2 * L2) / (2 * dist);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const perp = up.clone().addScaledVector(dir, -up.dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(0, 1, 0);
  perp.normalize();
  return out.copy(hip).addScaledVector(dir, a).addScaledVector(perp, h);
}

/** a tapered tube swept along a Catmull-Rom curve (radii from r0 to r1 with an optional profile), flattened by `flat`
 *  (y scale of the section), closed with a pointed tip */
export const sweep = (key: string, pts: V3[], r0: number, r1: number, flat = 1, seg = 40, radial = 10, profile?: (u: number) => number) => geo(`sweep:${key}:${k3(r0, r1, flat)}`, () => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(seg, false);
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, P = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i];
    const r = (r0 + (r1 - r0) * u) * (profile ? profile(u) : 1);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * flat;
      pos.push(P.x + N.x * c + B.x * s, P.y + N.y * c + B.y * s, P.z + N.z * c + B.z * s);
      uv.push(j / radial, u);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  // base cap
  const c0 = pos.length / 3, P0 = curve.getPointAt(0);
  pos.push(P0.x, P0.y, P0.z); uv.push(0.5, 0);
  for (let j = 0; j < radial; j++) idx.push(c0, j + 1, j);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  smoothNormals(g);
  g.computeBoundingSphere();
  return g;
});

// ---------------------------------------------------------------- procedural textures (cached)
const TEX = new Map<string, THREE.Texture>();
export function canvasTex(key: string, size: number, draw: (g: CanvasRenderingContext2D, n: number) => void, srgb = true, repeat: [number, number] = [1, 1]) {
  let t = TEX.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = size;
    draw(cv.getContext("2d")!, size);
    t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    TEX.set(key, t);
  }
  return t;
}
export const rand = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** grey bump map: fine pits / pores of chitin, plus soft lumps */
export const poreBump = (seed = 1, density = 1) => canvasTex(`pore:${seed}:${density}`, 512, (g, n) => {
  const r = rand(seed);
  g.fillStyle = "#808080"; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 90; i++) { const x = r() * n, y = r() * n, R = 20 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, R); const v = r() > 0.5 ? 150 : 105; gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, "rgba(128,128,128,0)"); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  for (let i = 0; i < 2600 * density; i++) { const x = r() * n, y = r() * n, R = 0.8 + r() * 2.2; g.fillStyle = `rgba(40,40,40,${0.35 + r() * 0.4})`; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(210,210,210,0.25)"; g.beginPath(); g.arc(x - R * 0.4, y - R * 0.4, R * 0.5, 0, Math.PI * 2); g.fill(); }
}, false, [2, 2]);
/** colour map with bands along v (legs, antennae): `bands` light / dark pairs */
export const bandTex = (a: string, b: string, bands: number, seed = 1) => canvasTex(`band:${a}:${b}:${bands}:${seed}`, 256, (g, n) => {
  const r = rand(seed);
  for (let y = 0; y < n; y++) { const t = (y / n) * bands, f = t - Math.floor(t), m = f < 0.62 ? 0 : 1; g.fillStyle = m ? b : a; g.fillRect(0, y, n, 1); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * n, r() * n, 2 + r() * 6, 1 + r() * 3); }
});
/** mottled colour map (sand-coloured antlion, dirt) */
export const mottleTex = (base: string, dark: string, light: string, seed = 1) => canvasTex(`mottle:${base}:${dark}:${light}:${seed}`, 512, (g, n) => {
  const r = rand(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, R = 6 + r() * 34; g.fillStyle = r() > 0.45 ? dark : light; g.globalAlpha = 0.2 + r() * 0.45; g.beginPath(); g.ellipse(x, y, R, R * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() > 0.5 ? dark : light; g.globalAlpha = 0.25; g.fillRect(r() * n, r() * n, 1.5, 1.5); }
  g.globalAlpha = 1;
});

export type ChitinOpt = { color: string; map?: THREE.Texture | null; rough?: number; coat?: number; sheen?: number; sheenColor?: string; bump?: number; bumpMap?: THREE.Texture | null; emissive?: string };
/** realistic-stylised chitin: matte-satin base, a clear coat for the macro sheen, a little sheen for fine hairs */
export function chitin(o: ChitinOpt) {
  const m = new THREE.MeshPhysicalMaterial({
    color: o.color, map: o.map ?? null, roughness: o.rough ?? 0.42, metalness: 0, clearcoat: o.coat ?? 0.55, clearcoatRoughness: 0.32,
    sheen: o.sheen ?? 0.45, sheenColor: new THREE.Color(o.sheenColor ?? "#b89878"), sheenRoughness: 0.55,
    // thin parts (legs, antennae, jaws, eyes) get no bump: three's bump perturbation can turn NaN on sliver-thin,
    // edge-on triangles, and one NaN pixel becomes a white block in the bloom pass
    bumpMap: o.bump === 0 ? null : o.bumpMap ?? poreBump(), bumpScale: o.bump ?? 1.2,
  });
  if (o.emissive) m.emissive.set(o.emissive);
  return m;
}

/** a ground / flight path sampled by arc length (V3 points); outside [0, length] it continues straight along the end
 *  tangents. Returns the point, the unit tangent and the yaw (degrees, for rotationY) */
export function pathAt(pts: V3[], a: number) {
  const P = pts.map((p) => new THREE.Vector3(...p));
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = cum[cum.length - 1];
  let p: THREE.Vector3, d: THREE.Vector3;
  if (a <= 0) { d = P[1].clone().sub(P[0]).normalize(); p = P[0].clone().addScaledVector(d, a); }
  else if (a >= L) { const n = P.length; d = P[n - 1].clone().sub(P[n - 2]).normalize(); p = P[n - 1].clone().addScaledVector(d, a - L); }
  else { let i = 1; while (cum[i] < a) i++; const u = (a - cum[i - 1]) / (cum[i] - cum[i - 1]); p = P[i - 1].clone().lerp(P[i], u); d = P[i].clone().sub(P[i - 1]).normalize(); }
  return { p, d, yaw: (Math.atan2(d.x, d.z) * 180) / Math.PI, length: L };
}
/** a walking foot: rest position (body space), gait phase 0..1, duty factor, stride, lift -> foot offset this frame */
export function gaitFoot(rest: THREE.Vector3, ph: number, duty: number, stride: number, lift: number) {
  const out = rest.clone();
  if (stride <= 0) return out;
  if (ph < duty) out.z += stride * (0.5 - ph / duty);
  else { const u0 = (ph - duty) / (1 - duty), u = u0 * u0 * (3 - 2 * u0); out.z += stride * (-0.5 + u); out.y += lift * Math.sin(Math.PI * u); }
  return out;
}
