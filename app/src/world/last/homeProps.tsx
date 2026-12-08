// What If 03 "Last Human" (agent A): the moving props of the flat (home.tsx frame).
//   <Duvet>     the bed cover, re-draped every frame over his legs (and over his chest while he lies), its top edge
//               at `fold` (x); it hangs over the sides and the foot of the bed
//   <TapWater>  the kitchen tap: a steady stream, then the sputter (chunks of water and air), drips, nothing
//   <Tumbler>   a drinking glass (world matrix), optional water inside
//   <Dinner>    his place at the table: a plate of stew from a tin, the opened tin, a glass of water; the spoon is
//               drawn by the shot in his hand (<Spoon matrix>)
// Render-safe: geometry is created in useMemo, positions written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HOME, useDuvetMat } from "./home";
import { memo } from "../util";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export type DuvetProps = {
  fold: number;          // x of the top edge (toward the head)
  hip: number;           // x of his hips (legs run from here to the foot)
  torso?: number;        // 0..1 how much his chest lifts the duvet (1 lying under it, 0 sitting up)
  legs?: number;         // ridge height over the legs (m)
};
const NU = 46, NV = 30, DROP = 0.24;
/** the bed cover over his legs */
export const Duvet: React.FC<DuvetProps> = ({ fold, hip, torso = 0, legs = 0.26 }) => {
  const mat = useDuvetMat();
  const g = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1, NU, NV);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.4, uv.getY(i) * 1.6);
    return geo;
  }, []);
  const B = HOME.bed, zc = (B.z0 + B.z1) / 2, top = B.top + 0.025;
  const L = B.x1 + 0.03 - fold;
  const p = g.attributes.position as THREE.BufferAttribute;
  const width = B.z1 - B.z0 + 0.06;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const k = j * (NU + 1) + i;
    const s = i / NU, t = j / NV;
    // along: fold .. foot, then down the foot end; across: the near side hangs, the top, the far side hangs
    const along = s * (L + DROP), across = t * (width + 2 * DROP) - DROP;
    let x = fold + Math.min(along, L), z = B.z0 - 0.03 + Math.min(Math.max(across, 0), width), y = top;
    // the body under it
    const dz = (z - zc) / 0.3;
    const legH = x > hip - 0.05 ? legs * (1 - 0.25 * ss(hip + 0.4, hip + 0.75, x)) + 0.17 * ss(B.x1 - 0.4, B.x1 - 0.24, x) * (1 - ss(B.x1 - 0.12, B.x1 - 0.02, x)) : 0;
    const torH = x < hip + 0.05 ? torso * 0.3 * ss(fold - 0.02, fold + 0.12, x) : 0;
    const body = Math.max(legH, torH) * Math.exp(-dz * dz);
    y += body + 0.012 * Math.sin(x * 9 + z * 5) * ss(0, 0.2, Math.abs(z - zc) - 0.2);
    // the top edge rolls a little; the overhangs fall
    y -= 0.02 * (1 - ss(0, 0.06, x - fold));
    if (along > L) { const d = along - L; x = B.x1 + 0.03 + 0.03 * ss(0, 0.05, d); y = top - d + 0.02; }
    if (across < 0) { const d = -across; z = B.z0 - 0.03 - 0.03 * ss(0, 0.05, d); y = Math.min(y, top + 0.01) - d; }
    if (across > width) { const d = across - width; z = B.z1 + 0.03 + 0.03 * ss(0, 0.05, d); y = Math.min(y, top + 0.01) - d; }
    p.setXYZ(k, x, y, z);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
  if (!mat) return null;
  mat.side = THREE.DoubleSide;
  return <mesh geometry={g} material={mat} castShadow receiveShadow frustumCulled={false} />;
};

// ---------------------------------------------------------------- the kitchen tap
const waterMat = () => memo("home:water", () => new THREE.MeshStandardMaterial({ color: "#dff1fa", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.62, envMapIntensity: 1.6 }));
const capsule = () => memo("home:capsule", () => new THREE.CapsuleGeometry(1, 1, 4, 10));
export type TapTimes = { on: number; sputter: number; dry: number };
/** frames: the stream runs from `on`, breaks up at `sputter`, the last drop falls at `dry`. Falls into `floorY`. */
export const TapWater: React.FC<{ f: number; times: TapTimes; floorY?: number }> = ({ f, times, floorY = HOME.counter.y - HOME.sink.depth }) => {
  const S = HOME.spout, g = 9.8, fps = 30;
  const fallTo = (t: number) => 0.5 * g * t * t + 0.25 * t;              // metres fallen after t s (a little exit speed)
  const H0 = S[1] - floorY;
  const pieces: React.ReactNode[] = [];
  const add = (key: string, y0: number, y1: number, r: number) => {
    const a = Math.max(floorY, Math.min(y0, S[1])), b = Math.max(floorY, Math.min(y1, S[1]));
    if (a - b < 0.004) return;
    pieces.push(<mesh key={key} geometry={capsule()} material={waterMat()} position={[S[0], (a + b) / 2, S[2]]} scale={[r, Math.max(0.001, (a - b) / 2 - r), r]} />);
  };
  // steady stream (wobbles thinner as it falls)
  if (f >= times.on && f < times.sputter + 3) {
    const head = fallTo((f - times.on) / fps);
    const tail = f >= times.sputter ? fallTo((f - times.sputter) / fps) : 0;
    add("stream", S[1] - tail, S[1] - Math.min(H0, head), 0.0062);
  }
  // sputter: spurts released at irregular frames between sputter and dry, shorter and thinner as it dies
  const SP = [0, 2, 3, 6, 7, 10, 14, 15, 19, 24, 31];
  SP.forEach((d, i) => {
    const t0 = times.sputter + d * ((times.dry - times.sputter) / 31);
    if (f < t0 || t0 > times.dry) return;
    const age = (f - t0) / fps, len = 0.05 * (1 - i / SP.length) + 0.012;
    const yHead = S[1] - fallTo(age), yTail = S[1] - Math.max(0, fallTo(Math.max(0, age - len * 0.9)));
    if (yHead < floorY - 0.02 && yTail < floorY) return;
    add(`sp${i}`, yTail, yHead, 0.0055 * (1 - 0.45 * i / SP.length));
  });
  // the last drops: hang, swell, fall
  for (const [k, t0] of [[0, times.dry - 2], [1, times.dry + 9]] as [number, number][]) {
    if (f < t0 - 8) continue;
    const swell = ss(t0 - 8, t0, f), age = (f - t0) / fps;
    const y = age > 0 ? S[1] - 0.008 - fallTo(age) : S[1] - 0.006 - 0.004 * swell;
    if (y < floorY) continue;
    pieces.push(<mesh key={`drop${k}`} geometry={memo("home:drop", () => new THREE.SphereGeometry(1, 14, 10))} material={waterMat()} position={[S[0], y, S[2]]} scale={[0.0045 * (0.5 + 0.5 * swell), 0.0055 * (0.5 + 0.5 * swell), 0.0045 * (0.5 + 0.5 * swell)]} />);
  }
  return <>{pieces}</>;
};

// ---------------------------------------------------------------- a drinking glass
const tumblerGeo = () => memo("home:tumbler", () => {
  const pts = [[0.0, 0], [0.03, 0], [0.032, 0.006], [0.033, 0.012], [0.036, 0.11], [0.034, 0.11], [0.031, 0.012], [0.0, 0.012]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 24);
});
const tumblerMat = () => memo("home:tumblerMat", () => new THREE.MeshStandardMaterial({ color: "#e4f2f8", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.32, side: THREE.DoubleSide, envMapIntensity: 1.8, depthWrite: false }));
/** a glass standing at `position` (base centre), `fill` 0..1 of water */
export const Tumbler: React.FC<{ position: V3; fill?: number; rotation?: V3 }> = ({ position, fill = 0, rotation }) => (
  <group position={position} rotation={rotation}>
    <mesh geometry={tumblerGeo()} material={tumblerMat()} renderOrder={5} />
    {fill > 0.01 ? <mesh position={[0, 0.012 + fill * 0.045, 0]} material={waterMat()} renderOrder={4}><cylinderGeometry args={[0.031 + fill * 0.002, 0.031, fill * 0.09, 20]} /></mesh> : null}
  </group>
);

// ---------------------------------------------------------------- dinner
const stewTex = () => memo("home:stewTex", () => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8a3c1e"; g.fillRect(0, 0, 256, 256);
  let s = 3; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256; g.fillStyle = r() < 0.7 ? "#c0642e" : "#e0a050"; g.beginPath(); g.ellipse(x, y, 7, 5, r() * 3, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(255,230,180,0.5)"; g.fillRect(x - 3, y - 3, 3, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
/** his place: a plate of stew, the opened tin beside it, a glass of water. `eaten` 0..1 lowers the stew. */
export const Dinner: React.FC<{ seat?: number; eaten?: number }> = ({ seat = 0, eaten = 0.3 }) => {
  const [cx, cz] = HOME.chairs[seat], dir = cz > HOME.table.c[2] ? -1 : 1, y = HOME.table.h;
  const pz = cz + dir * 0.38;
  const mats = memo("home:dinnerMats", () => ({
    plate: new THREE.MeshStandardMaterial({ color: "#f1ede4", roughness: 0.35 }),
    stew: new THREE.MeshStandardMaterial({ map: stewTex(), roughness: 0.45 }),
    tin: new THREE.MeshStandardMaterial({ color: "#c3c6c9", roughness: 0.28, metalness: 0.9 }),
    label: new THREE.MeshStandardMaterial({ color: "#b8562e", roughness: 0.7 }),
    lid: new THREE.MeshStandardMaterial({ color: "#d4d7da", roughness: 0.22, metalness: 0.95, side: THREE.DoubleSide }),
    napkin: new THREE.MeshStandardMaterial({ color: "#d9cdb4", roughness: 1 }),
  }));
  return (
    <group>
      <mesh position={[cx, y + 0.012, pz]} material={mats.plate} castShadow receiveShadow><cylinderGeometry args={[0.13, 0.095, 0.024, 36]} /></mesh>
      <mesh position={[cx, y + 0.026 - 0.006 * eaten, pz]} material={mats.stew}><cylinderGeometry args={[0.085 - 0.02 * eaten, 0.09, 0.012, 32]} /></mesh>
      <group position={[cx + 0.24, y, pz - dir * 0.06]}>
        <mesh position={[0, 0.055, 0]} material={mats.tin} castShadow><cylinderGeometry args={[0.038, 0.038, 0.11, 24, 1, true]} /></mesh>
        <mesh position={[0, 0.055, 0]} material={mats.label}><cylinderGeometry args={[0.0385, 0.0385, 0.07, 24, 1, true]} /></mesh>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.tin}><circleGeometry args={[0.038, 24]} /></mesh>
        <mesh position={[0.0, 0.112, -0.04]} rotation={[-1.2, 0, 0]} material={mats.lid}><circleGeometry args={[0.036, 24]} /></mesh>
      </group>
      <Tumbler position={[cx - 0.22, y, pz - dir * 0.04]} fill={0.55} />
      <mesh position={[cx - 0.02, y + 0.002, pz + dir * 0.17]} rotation={[-Math.PI / 2, 0, 0.1]} material={mats.napkin} receiveShadow><planeGeometry args={[0.16, 0.12]} /></mesh>
    </group>
  );
};
/** a spoon held in a hand: pass the hand bone's world matrix (You youMats(...).haR); bowl forward of the fingers */
export const Spoon: React.FC<{ matrix: THREE.Matrix4; full?: number }> = ({ matrix, full = 0 }) => {
  const m = memo("home:spoonMat", () => new THREE.MeshStandardMaterial({ color: "#d8dcdf", roughness: 0.2, metalness: 1 }));
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <group position={[0, -0.075, 0.03]} rotation={[-1.25, 0, 0]}>
        <mesh position={[0, 0.06, 0]} material={m}><boxGeometry args={[0.012, 0.13, 0.004]} /></mesh>
        <mesh position={[0, 0.145, 0.004]} scale={[0.022, 0.032, 0.008]} material={m}><sphereGeometry args={[1, 14, 10]} /></mesh>
        {full > 0.05 ? <mesh position={[0, 0.145, 0.009]} scale={[0.018, 0.026, 0.006 * full]} material={memo("home:stewBite", () => new THREE.MeshStandardMaterial({ color: "#b65a28", roughness: 0.5 }))}><sphereGeometry args={[1, 12, 8]} /></mesh> : null}
      </group>
    </group>
  );
};
