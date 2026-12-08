// Shared helpers for the What If macro world (src/world): numbers, seeded random, value noise (JS + GLSL twins), a
// module cache for heavy geometry (built once per page, shared by every shot / canvas), the shared clock + wind uniforms,
// the camera clip range and the NOINK layer helper (the world is never outlined; the hero keeps the ink pass).
// Render-safety (docs/BRIEF.md): everything here is called DURING RENDER or inside useMemo, never in effects.
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK } from "../engine/ink";

export type V3 = [number, number, number];

// ---------------------------------------------------------------- numbers
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const add3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const nrm3 = (a: V3): V3 => { const l = len3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** log-space interpolation (scales, distances that span decades) */
export const lerpLog = (a: number, b: number, t: number) => Math.exp(lerp(Math.log(a), Math.log(b), t));

/** mulberry32: deterministic 0..1 stream */
export const rng = (seed: number) => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const hash2 = (x: number, z: number, s = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/** smooth value noise in -1..1 */
export function vnoise(x: number, z: number, s = 0) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, s), b = hash2(ix + 1, iz, s), c = hash2(ix, iz + 1, s), d = hash2(ix + 1, iz + 1, s);
  return (a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz) * 2 - 1;
}
export function fbm(x: number, z: number, oct = 4, s = 0) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += a * vnoise(x * f, z * f, s + i * 13); f *= 2.03; a *= 0.5; }
  return v;
}

export const NOISE_GLSL = /* glsl */ `
float wiHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wiNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  float a = wiHash(i), b = wiHash(i + vec2(1.0, 0.0)), c = wiHash(i + vec2(0.0, 1.0)), d = wiHash(i + vec2(1.0, 1.0));
  return (a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y) * 2.0 - 1.0;
}
float wiFbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * wiNoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
`;

// ---------------------------------------------------------------- module cache
const cache = new Map<string, unknown>();
/** build once per page (geometry, canvas maps) and share between shots and canvases */
export const memo = <T,>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
};

// ---------------------------------------------------------------- clock + wind (shared uniforms)
/** one set of uniforms for every swaying world material; written during render by the zone roots (setClock) */
export const WIND = {
  uTime: { value: 0 },
  uWind: { value: 0.3 },                         // 0 calm .. 1 gusty
  uWindDir: { value: new THREE.Vector2(0.8, 0.6) },
  uWet: { value: 0 },                            // v2: rain wetness of the ground 0..1 (set by <RainZone> / setWet)
};
export const setWet = (w: number) => { WIND.uWet.value = w; };
export const setClock = (f: number, wind = 0.3, fps = 30, wet = 0) => { WIND.uTime.value = f / fps; WIND.uWind.value = wind; WIND.uWet.value = wet; };

/** camera clip range, set during render (the shrink spans 350x, so near / far follow the hero scale) */
export function useCamRange(near: number, far: number) {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  if (Math.abs(c.near - near) > near * 1e-4 || c.far !== far) { c.near = near; c.far = far; c.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------- objects
/** put an object (and all its children) on the NOINK layer only: the world never gets ink outlines */
export function noInk<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => c.layers.set(NOINK));
  return o;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
/** compose a matrix from position, euler (rad, YXZ) and scale */
export const mat4 = (p: V3, rot: V3 = [0, 0, 0], s: number | V3 = 1, out = new THREE.Matrix4()) =>
  out.compose(_p.set(...p), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2], "YXZ")), typeof s === "number" ? _s.set(s, s, s) : _s.set(...s));

/** instanced mesh on NOINK from matrices (+ optional per-instance colours); frustum culling off */
export function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], cols?: THREE.Color[], shadows: [boolean, boolean] = [true, true]) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, mats.length));
  mats.forEach((x, i) => m.setMatrixAt(i, x));
  if (cols) cols.forEach((c, i) => m.setColorAt(i, c));
  m.count = mats.length;
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.castShadow = shadows[0]; m.receiveShadow = shadows[1];
  m.frustumCulled = false;
  return noInk(m);
}
/** a plain mesh on NOINK */
export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, shadows: [boolean, boolean] = [true, true]) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadows[0]; m.receiveShadow = shadows[1];
  m.frustumCulled = false;
  return noInk(m);
}
const _c = new THREE.Color();
/** a colour with a little seeded hue / saturation / lightness jitter */
export const jitter = (hex: string, r: () => number, h = 0.02, s = 0.06, l = 0.06, out = new THREE.Color()) => {
  out.set(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl);
  return out.setHSL(hsl.h + (r() - 0.5) * 2 * h, clamp(hsl.s + (r() - 0.5) * 2 * s), clamp(hsl.l + (r() - 0.5) * 2 * l));
};
export const mixHex = (a: string, b: string, t: number) => "#" + _c.set(a).lerp(new THREE.Color(b), t).getHexString();
