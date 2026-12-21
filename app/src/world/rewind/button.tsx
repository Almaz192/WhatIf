// What If 14: the rewind button: a round glowing blue puck with only ◄◄ on it (there is no place for ►►). Nothing else in the video glows blue.
// LOCAL SPACE (metres): the centre of the back face at the origin, the face looks along +z, "up" of the icon = +y. R = radius, the cap stands PUCK.d thick.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { canvasTex, std } from "../ten/motelKit";
import { memo } from "../util";
import { Toon } from "../vault/props";
export const PUCK = { R: 0.046, d: 0.02, cap: 0.034 };
const TAU = Math.PI * 2;
const lathe = (key: string, pts: [number, number][]) => memo(key, () => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), 56); g.rotateX(Math.PI / 2); return g; });
const base = () => lathe("rew:puck", [[0.0001, 0], [PUCK.R * 0.94, 0], [PUCK.R, 0.003], [PUCK.R, 0.012], [PUCK.R * 0.95, 0.0155], [PUCK.cap + 0.003, 0.016]]);
const cap = () => lathe("rew:cap", [[PUCK.cap, 0], [PUCK.cap, 0.0065], [PUCK.cap * 0.965, 0.0088], [PUCK.cap * 0.88, 0.0098], [0.0001, 0.0102]]);
const iconTex = () => canvasTex("rew:icon", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); g.fillStyle = "#ffffff"; g.strokeStyle = "#0b3f86"; g.lineWidth = 26; g.lineJoin = "round";
  for (const x of [66, 236]) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 180, 128); g.lineTo(x + 180, 384); g.closePath(); g.stroke(); g.fill(); }
});
/** press 0..1 = the cap goes in; ring 0..1 = how much of the light ring is lit (starts at the top, runs against the clock); glow 0..1.4 = brightness of the light; flat = no contour */
export const RewButton: React.FC<{ matrix: THREE.Matrix4; press?: number; ring?: number; glow?: number; hull?: number }> = ({ matrix, press = 0, ring = 0, glow = 1, hull = 0.8 }) => {
  const g = Math.round(glow * 20) / 20, seg = Math.round(ring * 48), z = 0.0125 - 0.0052 * press;
  const capM = memo(`rew:capM${g}`, () => std("#1e8bff", 0.35, 0.05, { emissive: new THREE.Color("#0f6bff"), emissiveIntensity: 0.55 * g }));
  const dim = memo("rew:ringDim", () => std("#0d2c63", 0.5, 0.1)), lit = memo(`rew:ringLit${g}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fe4ff").multiplyScalar(0.4 + 1.25 * g), toneMapped: false }));
  const icon = memo("rew:iconM", () => new THREE.MeshBasicMaterial({ map: iconTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <Toon geo={base()} color="#17305e" matrix={memo("rew:id", () => new THREE.Matrix4())} hull={hull} seed={41} gain={1} tint={0.2} />
      <mesh geometry={memo("rew:ringG", () => new THREE.TorusGeometry((PUCK.R * 0.95 + PUCK.cap) / 2 + 0.0012, 0.0026, 10, 64))} material={dim} position={[0, 0, 0.0158]} layers={NOINK} />
      {seg > 0 ? <mesh geometry={memo(`rew:ringL${seg}`, () => new THREE.TorusGeometry((PUCK.R * 0.95 + PUCK.cap) / 2 + 0.0012, 0.0032, 10, Math.max(6, seg), (TAU * seg) / 48))} material={lit} position={[0, 0, 0.0162]} rotation={[0, 0, Math.PI / 2]} layers={NOINK} /> : null}
      <mesh geometry={cap()} material={capM} position={[0, 0, z]} layers={NOINK} castShadow />
      <mesh geometry={memo("rew:iconG", () => new THREE.PlaneGeometry(0.05, 0.05))} material={icon} position={[0, 0, z + 0.0107]} layers={NOINK} renderOrder={3} />
    </group>
  );
};
