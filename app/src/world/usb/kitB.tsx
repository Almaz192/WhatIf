// What If 09 "Bitcoin USB" (agent B): shared helpers for the B scenes (math, instancing, backdrop colour, glow materials).
// Render-safe: instances are filled DURING RENDER from a pure function of the frame; nothing random per frame (seed by index).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useSceneState } from "../../engine/assets";
import { untone } from "../../engine/tone";
import { NOINK } from "../../engine/ink";

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const gl5 = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** soft-ended, even-middle move (peak speed 1.33 x the mean) */
export const even = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a)), k = 0.25, v = 1 / (1 - k), I = (u: number) => v * k * (u * u * u - (u * u * u * u) / 2);
  return t < k ? I(t / k) : t > 1 - k ? 1 - I((1 - t) / k) : (v * k) / 2 + v * (t - k);
};
export const even01 = (u: number) => even(0, 1, u);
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
/** a value from keys [[frame, value], ...] eased between neighbours, held outside */
export const key1 = (f: number, keys: [number, number][], e: (a: number, b: number, x: number) => number = gl5) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [b, vb] = keys[i], [a, va] = keys[i - 1]; if (f < b) return lerp(va, vb, e(a, b, f)); }
  return keys[keys.length - 1][1];
};
export const key3 = (f: number, keys: [number, V3][], e: (a: number, b: number, x: number) => number = gl5): V3 =>
  [0, 1, 2].map((i) => key1(f, keys.map(([k, v]) => [k, v[i]] as [number, number]), e)) as V3;
/** a matrix at `pos` whose local +z points at `target` and local +y leans toward `up` */
export const aimMat = (pos: V3, target: V3, up: V3 = [0, 1, 0], s = 1) => {
  const z = new THREE.Vector3(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]).normalize();
  const u = new THREE.Vector3(...up), x = new THREE.Vector3().crossVectors(u, z).normalize(), y = new THREE.Vector3().crossVectors(z, x).normalize();
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)).setPosition(pos[0], pos[1], pos[2]);
};
export const ptIn = (m: THREE.Matrix4, p: V3): V3 => { const v = new THREE.Vector3(...p).applyMatrix4(m); return [v.x, v.y, v.z]; };
/** world point -> person space of a person standing at `pos`, turned `rotY` deg, scaled by `k` */
export const toP = (w: V3, pos: V3, rotY: number, k = 1): V3 => {
  const a = (-rotY * Math.PI) / 180, x = w[0] - pos[0], z = w[2] - pos[2];
  return [(x * Math.cos(a) + z * Math.sin(a)) / k, (w[1] - pos[1]) / k, (-x * Math.sin(a) + z * Math.cos(a)) / k];
};
/** a blink value 0..1 around the listed frames (both eyes) plus the expression active at f */
export const blinkAt = (f: number, list: number[]) => { let b = 0; for (const c of list) { const d = Math.abs(f - c); if (d < 2.5) b = Math.max(b, 1 - d / 2.5); } return b; };

// ---------------------------------------------------------------- scene colour (set while rendering)
export const Backdrop: React.FC<{ color: string; fog?: [string, number, number] }> = ({ color, fog }) => {
  const { scene } = useThree();
  useSceneState(scene, JSON.stringify([color, fog ?? null]), () => ({ background: untone(color), fog: fog ? new THREE.Fog(untone(fog[0]), fog[1], fog[2]) : null }));
  return null;
};

// ---------------------------------------------------------------- instancing
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
/** write instance i: position, euler rotation (XYZ), scale (number or per axis); scale 0 hides it */
export const setInst = (im: THREE.InstancedMesh, i: number, p: V3, r: V3 = [0, 0, 0], s: number | V3 = 1) => {
  _p.set(p[0], p[1], p[2]); _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
  if (typeof s === "number") _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  im.setMatrixAt(i, _m.compose(_p, _q, _s));
};
/** instance colour from a hex string times an intensity (linear, may exceed 1 for bloom) */
export const setInstColor = (im: THREE.InstancedMesh, i: number, hex: string | THREE.Color, k = 1) => {
  if (typeof hex === "string") _c.set(hex); else _c.copy(hex);
  im.setColorAt(i, _c.multiplyScalar(k));
};
/** an instanced mesh built once; `fill` writes matrices / colours during render (pure function of the frame) */
export const Inst: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; count: number; fill: (im: THREE.InstancedMesh) => void; cast?: boolean; receive?: boolean }> = ({ geo, mat, count, fill, cast = false, receive = false }) => {
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
    m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = receive; m.layers.set(NOINK);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < Math.max(1, count); i++) m.setColorAt(i, _c.set("#ffffff"));
    m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    return m;
  }, [geo, mat, count, cast, receive]);
  fill(im);
  im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};

let _glow: THREE.MeshBasicMaterial | null = null;
/** an unlit white material: the colour comes from the instance colour (x intensity) */
export const glowWhite = () => (_glow ??= new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: true }));
