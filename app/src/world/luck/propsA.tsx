// What If 08 "Infinite Luck" (agent A): small props. <FriendPhone> = the friend's phone (a dark slab, a dim glowing feed on
// the screen; `broken` 0..1 = a cracked dead screen after the fall). Placed with a world matrix (handMatrix / free).
// Render-safe: canvases memoised, nothing random per frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo, rng } from "../util";
import { NOINK } from "../../engine/ink";

export const FPHONE = { w: 0.072, h: 0.15, d: 0.009 };
const feedTex = () => memo("luck:fphone:feed", () => {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#101318"; g.fillRect(0, 0, 128, 256);
  const cols = ["#4a7ab8", "#d9784a", "#6aa36a", "#b8577a", "#d8c06a", "#5ab0b0"];
  for (let i = 0; i < 4; i++) {
    g.fillStyle = "#2a2f38"; g.fillRect(8, 10 + i * 62, 20, 20);
    g.fillStyle = "#3a404c"; g.fillRect(34, 14 + i * 62, 60, 6);
    g.fillStyle = cols[i % cols.length]; g.fillRect(8, 34 + i * 62, 112, 30);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const crackTex = () => memo("luck:fphone:crack", () => {
  const c = document.createElement("canvas"); c.width = 128; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#07080a"; g.fillRect(0, 0, 128, 256);
  const r = rng(9);
  g.strokeStyle = "rgba(220,230,240,0.85)"; g.lineWidth = 1.4;
  const ox = 84, oy = 70;
  for (let k = 0; k < 11; k++) {
    let x = ox, y = oy; const a0 = (k / 11) * Math.PI * 2;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 7; s++) { const a = a0 + (r() - 0.5) * 0.8; x += Math.cos(a) * (14 + r() * 18); y += Math.sin(a) * (14 + r() * 18); g.lineTo(x, y); }
    g.stroke();
  }
  for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(ox, oy, 8 + k * 11, 0, Math.PI * 2 * (0.4 + r() * 0.5)); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const mats = () => memo("luck:fphone:mats", () => ({
  body: new THREE.MeshStandardMaterial({ color: "#1c1f24", roughness: 0.4, metalness: 0.4 }),
  feed: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffffff", emissiveMap: feedTex(), emissiveIntensity: 0.9, roughness: 0.2 }),
  crack: new THREE.MeshStandardMaterial({ map: crackTex(), roughness: 0.15, metalness: 0.2 }),
}));
/** the friend's phone in phone space (screen +z, long side +y), placed with `matrix` */
export const FriendPhone: React.FC<{ matrix: THREE.Matrix4; broken?: boolean; glow?: number }> = ({ matrix, broken = false, glow = 0.9 }) => {
  const M = mats();
  M.feed.emissiveIntensity = glow;
  const box = useMemo(() => new THREE.BoxGeometry(FPHONE.w, FPHONE.h, FPHONE.d), []);
  const scr = useMemo(() => new THREE.PlaneGeometry(FPHONE.w - 0.006, FPHONE.h - 0.01), []);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={box} material={M.body} castShadow layers={NOINK} />
      <mesh geometry={scr} material={broken ? M.crack : M.feed} position={[0, 0, FPHONE.d / 2 + 0.0008]} layers={NOINK} />
    </group>
  );
};
/** a world matrix from a position + euler (rad) */
export const placeM = (p: [number, number, number], r: [number, number, number] = [0, 0, 0], s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])), new THREE.Vector3(s, s, s));

// ---------------------------------------------------------------- the friend's grey hoodie, held up as a rain canopy
/** `open` 0 = bunched up in his hands (a soft lump), 1 = spread flat over two heads (body ~0.84 x 0.52 m, the hood at
 *  the back edge, both sleeves hanging from the sides). Local: centre at the origin, +x = the sleeves' axis, +z = front.
 *  Rebuilt from `open` each frame (a 24x14 grid): deterministic, seeded wrinkles. */
export const HOODIE_COLOR = "#8a8d91";
const HW = 0.42, HD = 0.26;
const hoodieMats = () => memo("luck:hoodie:mats", () => ({
  // a little self light: under the night street lamps plain grey cloth went black next to the toon-shaded kids
  cloth: new THREE.MeshStandardMaterial({ color: new THREE.Color(HOODIE_COLOR).multiplyScalar(0.82), emissive: new THREE.Color(HOODIE_COLOR).multiplyScalar(0.3), roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
  rib: new THREE.MeshStandardMaterial({ color: new THREE.Color(HOODIE_COLOR).multiplyScalar(0.7), emissive: new THREE.Color(HOODIE_COLOR).multiplyScalar(0.24), roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
}));
const hoodieWrinkle = (() => { const r = rng(31), a: number[] = []; for (let i = 0; i < 12; i++) a.push(r()); return a; })();
export const Hoodie: React.FC<{ matrix: THREE.Matrix4; open: number }> = ({ matrix, open }) => {
  const M = hoodieMats();
  const o = Math.min(1, Math.max(0, open));
  const sheet = useMemo(() => new THREE.PlaneGeometry(2 * HW, 2 * HD, 24, 14), []);
  const base = useMemo(() => Float32Array.from(sheet.attributes.position.array as Float32Array), [sheet]);
  const sleeve = useMemo(() => { const g = new THREE.CylinderGeometry(0.06, 0.05, 0.36, 10, 1, true); g.translate(0, -0.18, 0); return g; }, []);
  const hood = useMemo(() => { const g = new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.55, 0.8); return g; }, []);
  const p = sheet.attributes.position as THREE.BufferAttribute, w = hoodieWrinkle;
  for (let i = 0; i < p.count; i++) {
    const x0 = base[i * 3], y0 = base[i * 3 + 1];            // plane: x across, y = depth (-> -z)
    const u = x0 / HW, v = y0 / HD;
    // open: a shallow tent over the heads, the front and back edges hanging down
    const tent = 0.06 * (1 - u * u) - 0.16 * Math.max(0, Math.abs(v) - 0.55) ** 1.4 - 0.05 * Math.max(0, Math.abs(u) - 0.7);
    const wr = 0.009 * Math.sin(x0 * 23 + w[0] * 6 + y0 * 9) + 0.006 * Math.sin(y0 * 31 + w[1] * 6);
    // bunched: the sheet gathered into a lump ~0.22 m across
    const gx = x0 * 0.28 + 0.03 * Math.sin(y0 * 17 + w[2] * 6), gz = -y0 * 0.32 + 0.03 * Math.sin(x0 * 13 + w[3] * 6);
    const gy = 0.05 * Math.cos(u * 2.2) * Math.cos(v * 1.6) + 0.025 * Math.sin(x0 * 29 + y0 * 21 + w[4] * 6);
    p.setXYZ(i, gx + (x0 - gx) * o, gy + (tent + wr - gy) * o, gz + (-y0 - gz) * o);
  }
  p.needsUpdate = true; sheet.computeVertexNormals(); sheet.computeBoundingSphere();
  const sl = (s: 1 | -1) => <mesh geometry={sleeve} material={M.cloth} position={[s * HW * (0.3 + 0.7 * o), -0.04 * o, -0.02]} rotation={[0.2 * (1 - o), 0, s * 0.25 * (1 - o)]} scale={[1, 0.35 + 0.65 * o, 1]} castShadow />;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh geometry={sheet} material={M.cloth} castShadow receiveShadow />
      <mesh geometry={hood} material={M.rib} position={[0, 0.02 * o - 0.02, -HD * (0.3 + 0.7 * o) + 0.02]} scale={0.6 + 0.4 * o} castShadow />
      {sl(1)}{sl(-1)}
    </group>
  );
};
