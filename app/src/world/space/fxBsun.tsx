// What If 06 "No Spacesuit": agent B's sunburn kit (shot sS): the sun comes out from the Earth's shadow (an invisible shadow
// caster sweeping across the hero, so the toon print shading shows a moving halftone terminator), red patches that tint the
// sunlit forearm / cheek (ellipsoids half sunk into the skin: only the cap that sticks out shows), and cartoon heat shimmer
// (soft wavy lines rising). Closed-form functions of the frame: nothing sparkles; everything is written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../engine/context";
import { canvasTexture } from "../../engine/texcache";

export type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const v3 = (a: V3) => new THREE.Vector3(...a);

/** the Earth's shadow: an invisible plane across the sun's rays (it casts a shadow but draws nothing). `off` slides it along the
 *  in-plane "up" axis of the sun (m): the shadow edge crosses the target from above (off falls) or from below (off rises). */
export const SunSweep: React.FC<{ sun: V3; target: V3; off: number }> = ({ sun, target, off }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), []);
  const s = v3(sun).normalize();
  const up = new THREE.Vector3(0, 1, 0), e = up.clone().addScaledVector(s, -up.dot(s)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), s);
  const pos = v3(target).addScaledVector(s, 4).addScaledVector(e, off);
  return <mesh position={pos} quaternion={q} material={mat} castShadow><planeGeometry args={[12, 12]} /></mesh>;
};

const PINK = new THREE.Color("#f4949a"), RED = new THREE.Color("#d8382a");
/** a sunburn patch: a squashed sphere (half sunk into the skin) tinted pink -> red. k 0..1 = how burnt (pink at 0.3, red at 1) */
export const BurnPatch: React.FC<{ pos: V3; quat?: THREE.Quaternion; scale: V3; k: number; max?: number }> = ({ pos, quat, scale, k, max = 0.62 }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), []);
  mat.color.copy(PINK).lerp(RED, clamp01((k - 0.25) / 0.75));
  mat.opacity = max * ss(0, 0.35, k);
  if (k <= 0.001) return null;
  return <mesh position={pos} quaternion={quat} scale={scale} material={mat} renderOrder={4}><sphereGeometry args={[1, 28, 18]} /></mesh>;
};

const waveTex = (frame: number) => canvasTexture("wiBWave", 64, 256, 1, frame, (g) => {
  g.clearRect(0, 0, 64, 256);
  g.lineCap = "round"; g.lineWidth = 7;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.25, "rgba(255,255,255,0.9)"); gr.addColorStop(0.75, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.strokeStyle = gr; g.beginPath();
  for (let y = 8; y <= 248; y += 4) { const x = 32 + 14 * Math.sin((y / 256) * Math.PI * 4); if (y === 8) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
});

/** cartoon heat shimmer: soft wavy lines rising from a spot (screen-facing quads that sway and fade) */
export const HeatShimmer: React.FC<{ f: number; origin: V3; up?: V3; f0: number; f1: number; n?: number; width?: number; height?: number; spread?: number; seed?: number; color?: string }> = ({ f, origin, up = [0, 1, 0], f0, f1, n = 5, width = 0.05, height = 0.2, spread = 0.12, seed = 1, color = "#ffe6c8" }) => {
  const st = useStage();
  const tex = waveTex(st.f);
  const mats = useMemo(() => Array.from({ length: 12 }, () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, color: "#ffe6c8" })), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  q.setFromRotationMatrix(m4.lookAt(v3(st.cam.pos), v3(st.cam.look), new THREE.Vector3(0, 1, 0)));
  const on = ss(f0, f0 + 14, f) * (1 - ss(f1 - 12, f1, f));
  if (on <= 0.01) return null;
  const U = v3(up).normalize();
  const side = new THREE.Vector3().crossVectors(U, new THREE.Vector3(0, 0, 1)).normalize();
  const items: React.ReactNode[] = [];
  for (let i = 0; i < Math.min(12, n); i++) {
    const P = 34 + hash(i, seed, 1) * 24, age = f - f0 - hash(i, seed, 2) * P;
    if (age < 0) continue;
    const c = Math.floor(age / P), u = (age - c * P) / P;
    const x = (hash(i, c, seed + 3) * 2 - 1) * spread;
    const pos = v3(origin).addScaledVector(side, x + 0.012 * Math.sin(u * 9 + i)).addScaledVector(U, 0.03 + height * 1.4 * u);
    const m = mats[i]; m.map = tex; m.color.set(color); m.opacity = 0.5 * on * Math.sin(Math.PI * u) ** 1.3;
    items.push(<mesh key={i} position={pos} quaternion={q} scale={[width, height, 1]} material={m} renderOrder={5}><planeGeometry args={[1, 1]} /></mesh>);
  }
  return <group>{items}</group>;
};

/** a wet, glossy tear line along a lower lid: a light-blue tube with two specular dots (pts = world points along the lid) */
export const TearLine: React.FC<{ pts: V3[]; f: number; f0: number; width?: number }> = ({ pts, f, f0, width = 0.0042 }) => {
  const a = ss(f0, f0 + 14, f);
  const key = pts.map((p) => p.map((x) => x.toFixed(4)).join(",")).join("|");
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3)), 24, width, 6, false), [key, width]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => geo.dispose(), [geo]);
  const m = useMemo(() => ({
    line: new THREE.MeshBasicMaterial({ color: "#8fd2ff", transparent: true, depthWrite: false, fog: false }),
    spec: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, fog: false }),
  }), []);
  m.line.opacity = 0.9 * a; m.spec.opacity = a;
  if (a <= 0.01) return null;
  const n = pts.length - 1, at = (u: number) => { const k = Math.round(u * n); return v3(pts[Math.max(0, Math.min(n, k))]); };
  return (
    <group>
      <mesh geometry={geo} material={m.line} renderOrder={4} />
      <mesh position={at(0.3)} scale={width * 0.9} material={m.spec} renderOrder={5}><sphereGeometry args={[1, 10, 8]} /></mesh>
      <mesh position={at(0.72)} scale={width * 0.6} material={m.spec} renderOrder={5}><sphereGeometry args={[1, 10, 8]} /></mesh>
    </group>
  );
};
