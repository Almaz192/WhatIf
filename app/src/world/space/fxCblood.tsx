// What If 06 "No Spacesuit": agent C's blood effects for sB ("But your blood doesn't boil, because your heart keeps it squeezed"):
// the X-ray look of the hero (glass body, see cast/invisible.ts) with a HEART in the chest and two VESSELS (artery + vein) down
// the arm, calm smooth red blood; a pressure RING that runs along the vessels on every beat (strong on "squeezed"); a few
// vapour BUBBLES that fizz on the skin OUTSIDE (never in the vessels). Everything is a smooth deterministic function of the
// frame (no random per frame). Stand-in for agent A's xray.tsx until that says READY; the API is small on purpose.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- the vessels
const VS = /* glsl */ `
uniform float uRing; uniform float uRingW; uniform float uAmp;
varying vec2 vUv; varying vec3 vN;
void main() {
  vUv = uv;
  float g = exp(-pow((uv.x - uRing) / uRingW, 2.0)) * uAmp;
  vec3 p = position + normal * 0.0055 * g;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FS = /* glsl */ `
precision highp float;
uniform vec3 uCol; uniform float uTime; uniform float uRing; uniform float uRingW; uniform float uAmp;
varying vec2 vUv; varying vec3 vN;
void main() {
  float flow = 0.5 + 0.5 * sin(vUv.x * 34.0 - uTime * 4.0);          // slow smooth bands of flow, a few % only
  vec3 base = uCol * (0.93 + 0.07 * flow);
  float lit = 0.5 + 0.5 * clamp(dot(normalize(vN), normalize(vec3(0.35, 0.5, 0.8))), 0.0, 1.0);
  float g = exp(-pow((vUv.x - uRing) / uRingW, 2.0)) * uAmp;
  vec3 col = base * lit + vec3(1.0, 0.72, 0.6) * g * 0.85;
  gl_FragColor = vec4(col, 1.0);
}`;
export type VesselsProps = { paths: V3[][]; colors: string[]; t: number; ring: number; ringAmp: number; radius?: number };
/** tubes along the given paths (uv.x = 0 at the heart .. 1 at the fingertip); `ring` 0..1 position of the pressure ring */
export const Vessels: React.FC<VesselsProps> = ({ paths, colors, t, ring, ringAmp, radius = 0.0075 }) => {
  const key = paths.flat(2).map((v) => v.toFixed(3)).join(",");
  const geos = useMemo(() => paths.map((p) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, "centripetal"), 72, radius, 8, false)), [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  const mats = useMemo(() => colors.map((c) => new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, depthTest: false, transparent: true,
    uniforms: { uCol: { value: new THREE.Color(c) }, uTime: { value: 0 }, uRing: { value: -1 }, uRingW: { value: 0.05 }, uAmp: { value: 0 } },
  })), [colors.join("|")]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  mats.forEach((m) => { m.uniforms.uTime.value = t; m.uniforms.uRing.value = ring; m.uniforms.uAmp.value = ringAmp; });
  return <>{geos.map((g, i) => <mesh key={i} geometry={g} material={mats[i]} layers={NOINK} renderOrder={15} />)}</>;
};

// ---------------------------------------------------------------- the heart
/** a cartoon heart organ (two atria, a big ventricle, the aorta stub) in the matrix `mat` (chest space), `squeeze` 0..1 shrinks it */
export const Heart: React.FC<{ mat: THREE.Matrix4; squeeze: number; glow?: number }> = ({ mat, squeeze, glow = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b3122a", roughness: 0.42, emissive: "#8a0018", emissiveIntensity: 0.9 }), []);
  const vein = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7a1020", roughness: 0.5, emissive: "#3a0008", emissiveIntensity: 0.5 }), []);
  useEffect(() => () => { m.dispose(); vein.dispose(); }, [m, vein]);
  m.emissiveIntensity = 0.9 + 1.3 * glow;
  const k = 1 - 0.16 * squeeze;
  return (
    <group matrixAutoUpdate={false} matrix={mat}>
      <group scale={[1.55 * k, 1.55 * (1 - 0.1 * squeeze), 1.55 * k]}>
        <mesh material={m} layers={NOINK} scale={[0.062, 0.078, 0.056]} position={[0, -0.01, 0]}><sphereGeometry args={[1, 32, 24]} /></mesh>
        <mesh material={m} layers={NOINK} scale={[0.034, 0.034, 0.034]} position={[-0.03, 0.045, 0.004]}><sphereGeometry args={[1, 24, 16]} /></mesh>
        <mesh material={m} layers={NOINK} scale={[0.036, 0.034, 0.034]} position={[0.03, 0.05, -0.002]}><sphereGeometry args={[1, 24, 16]} /></mesh>
        <mesh material={vein} layers={NOINK} position={[0.012, 0.09, 0]} scale={[0.017, 0.04, 0.017]}><cylinderGeometry args={[1, 1.3, 1, 16]} /></mesh>
        <mesh material={vein} layers={NOINK} position={[-0.03, 0.09, 0.004]} scale={[0.012, 0.035, 0.012]}><cylinderGeometry args={[1, 1.2, 1, 12]} /></mesh>
      </group>
    </group>
  );
};

/** an expanding ring of light round the heart (the pressure wave leaves the chest), p 0..1 */
export const PressureRing: React.FC<{ mat: THREE.Matrix4; p: number; a: number }> = ({ mat, p, a }) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9a80").multiplyScalar(1.6), transparent: true, depthWrite: false, depthTest: false }), []);
  useEffect(() => () => m.dispose(), [m]);
  m.opacity = a * (1 - p) * 0.9;
  if (a <= 0 || p <= 0 || p >= 1) return null;
  return (
    <group matrixAutoUpdate={false} matrix={mat}>
      <mesh material={m} layers={NOINK} renderOrder={20} scale={[1 + 3.2 * p, 1 + 3.2 * p, 1]} position={[0.01, 0, 0.0]}><torusGeometry args={[0.07, 0.0032, 8, 56]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- vapour bubbles on the skin
export type SkinSpot = { bone: string; y: [number, number]; r: number; a?: [number, number] };
/** small clear bubbles that grow on the skin, hold, and pop (shrink away) in cycles; positions follow the bones */
export const SkinBubbles: React.FC<{ spots: SkinSpot[]; mats: Record<string, THREE.Matrix4>; f: number; fadeIn?: number }> = ({ spots, mats, f, fadeIn = 1 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.15, metalness: 0, transparent: true, opacity: 0.62, emissive: "#9fb8d8", emissiveIntensity: 0.35 }), []);
  const g = useMemo(() => new THREE.SphereGeometry(1, 14, 10), []);
  useEffect(() => () => { m.dispose(); g.dispose(); }, [m, g]);
  const out: React.ReactNode[] = [];
  spots.forEach((s, i) => {
    const mat = mats[s.bone];
    if (!mat) return;
    const L = 34 + Math.floor(hash(i, 1) * 28), ph = hash(i, 2) * L, age = ((f + ph) % L) / L;       // 0..1 in the cycle
    const grow = ss(0, 0.62, age), pop = ss(0.82, 0.96, age);
    const r = (0.011 + 0.013 * hash(i, 3)) * grow * (1 + 0.5 * pop) * (1 - pop) * fadeIn;
    if (r < 0.0012) return;
    const ang = (s.a ? s.a[0] + (s.a[1] - s.a[0]) * hash(i, 4) : hash(i, 4) * Math.PI * 2);
    const y = s.y[0] + (s.y[1] - s.y[0]) * hash(i, 5);
    const rad = s.r + r * 0.6;
    const p = new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad).applyMatrix4(mat);
    out.push(<mesh key={i} geometry={g} material={m} position={p} scale={r} layers={NOINK} />);
  });
  return <>{out}</>;
};
