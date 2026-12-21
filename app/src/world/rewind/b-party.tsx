// What If 14, agent B: the backyard of the house at golden hour (shots 18-20, 22, 26): a copy of the What If 05 wedding yard without the flower arch,
// a house built from big parts (white stucco below, timber above, a flat roof, a garage, after world/death/houseB) that can be taken apart, the red
// coupe, the garden gate, strings of lights that can go out one by one. Metres, y up, the lawn y = 0, the house front at z = HZ.
import React from "react";
import * as THREE from "three";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { BackTrees, TreeI } from "../ten/backdropTrees";
import { Parts, V3, box, cyl, std, glow, canvasTex, StaticParts } from "../sleep/nightsKit";
import { memo, rng } from "../util";
import { clamp01 } from "../usb/kitB";

export const HZ = -8.2;                                  // the house front
const skyTex = () => canvasTex("rb:partysky", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#6f9ad8"); gr.addColorStop(0.35, "#c8b0d0"); gr.addColorStop(0.62, "#ffb98a"); gr.addColorStop(0.82, "#ffd9a0"); gr.addColorStop(1, "#ffe9bd");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const sun = g.createRadialGradient(90, 360, 4, 90, 360, 150); sun.addColorStop(0, "rgba(255,250,224,1)"); sun.addColorStop(0.2, "rgba(255,226,160,0.8)"); sun.addColorStop(1, "rgba(255,200,130,0)");
  g.fillStyle = sun; g.fillRect(0, 210, 300, 300);
  const r = rng(12);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,${200 + r() * 40},${180 + r() * 40},${0.25 + 0.25 * r()})`; const x = r() * 512, y = 150 + r() * 200; g.beginPath(); g.ellipse(x, y, 60 + r() * 70, 8 + r() * 8, 0, 0, Math.PI * 2); g.fill(); }
});

// ---------------------------------------------------------------- strings of lights
/** bulbs on a sagging wire; off(i, n) = this bulb is out */
export const Strand: React.FC<{ a: V3; b: V3; sag: number; off?: (p: V3) => boolean; k?: number }> = ({ a, b, sag, off, k = 1 }) => {
  const bulbs = memo(`rb:strand:${a}:${b}:${sag}`, () => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.3), out: V3[] = [];
    for (let i = 0; i <= n; i++) { const u = i / n; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]); }
    return out;
  });
  const on = memo(`rb:bulbOn${k}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffdf90").multiplyScalar(2.4 * k) })), dark = memo("rb:bulbOff", () => std("#5a5048", 0.4));
  const wire = memo("rb:wire", () => std("#2a2420", 0.8)), sph = memo("rb:bulbG", () => new THREE.SphereGeometry(0.048, 10, 8));
  return (
    <group>
      {bulbs.map((p, i) => <mesh key={i} geometry={sph} material={off?.(p) ? dark : on} position={p} layers={NOINK} />)}
      {bulbs.slice(1).map((p, i) => {
        const q = bulbs[i], d = new THREE.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]), len = d.length();
        return <mesh key={`w${i}`} material={wire} layers={NOINK} position={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.055, (p[2] + q[2]) / 2]} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize())}><boxGeometry args={[len, 0.012, 0.012]} /></mesh>;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- trees
const TREES: TreeI[] = (() => {
  const r = rng(31), out: TreeI[] = [];
  const add = (x: number, z: number, sp: 0 | 1 | 2 | 3, s: number) => out.push({ x, y: 0, z, s, sy: 0.9 + r() * 0.2, yaw: r() * 6.28, sp, far: false, tint: r(), seed: Math.floor(r() * 1e9) });
  add(-7.6, -9.5, 0, 1.2); add(7.4, -10, 3, 1.15); add(-11, -13, 0, 1.4); add(-3, -15, 3, 1.3); add(3.5, -16, 0, 1.5); add(11, -14, 1, 1.3); add(-8, -3.5, 0, 0.9); add(8.4, -4.5, 0, 0.9);
  return out;
})();

// ---------------------------------------------------------------- the garden: fence, the gate, the poles
function gardenParts(): Parts {
  const P: Parts = {};
  const fz = -3.7;
  for (let x = 2.66; x < 9; x += 0.2) box(P, "fence", [x, x + 0.12], [0, 0.95], [fz - 0.02, fz + 0.02]);
  for (const [x0, x1] of [[2.6, 9], [-9, 1.42]]) if (x0 > 0) { box(P, "rail", [x0, x1], [0.25, 0.32], [fz + 0.02, fz + 0.06]); box(P, "rail", [x0, x1], [0.7, 0.77], [fz + 0.02, fz + 0.06]); }
  // the gate: two tall posts with an arch over them, a half-open leaf
  for (const x of [1.46, 2.56]) box(P, "rail", [x - 0.07, x + 0.07], [0, 2.05], [fz - 0.07, fz + 0.07]);
  for (let i = 0; i <= 14; i++) { const a = Math.PI - (i / 14) * Math.PI, g = new THREE.BoxGeometry(0.15, 0.08, 0.12); g.rotateZ(a - Math.PI / 2); g.translate(2.01 + Math.cos(a) * 0.55, 2.03 + Math.sin(a) * 0.3, fz); (P.rail ??= []).push(g.toNonIndexed()); }
  // string-light poles
  for (const x of [-3.6, 3.6]) { cyl(P, "pole", [x, 0, -1.9], 0.06, 0.055, 3.25, 10); box(P, "pole", [x - 0.11, x + 0.11], [3.25, 3.3], [-2.0, -1.8]); }
  return P;
}
const GateLeaf: React.FC = () => {
  const m = memo("rb:gateM", () => std("#f6f0e2", 0.6));
  return (
    <group position={[1.55, 0, -3.7]} rotation={[0, 0.75, 0]}>
      {[0.06, 0.24, 0.42, 0.6, 0.78].map((x) => <mesh key={x} material={m} position={[x + 0.05, 0.5, 0]} castShadow><boxGeometry args={[0.11, 0.92 + 0.14 * Math.sin((x / 0.84) * Math.PI), 0.03]} /></mesh>)}
      {[0.27, 0.73].map((y) => <mesh key={y} material={m} position={[0.45, y, 0.03]}><boxGeometry args={[0.9, 0.07, 0.03]} /></mesh>)}
    </group>
  );
};

export type Out = (p: V3) => boolean;
/** sky, lawn, trees, the gate, the lights; `off` puts bulbs out; dim 0..1 takes the warmth away */
export const PartyYard: React.FC<{ off?: Out; dim?: number; strands?: boolean; fenceDrop?: number; sunK?: V3 }> = ({ off, dim = 0, strands = true, fenceDrop = 0, sunK = [-0.55, 0.45, 0.75] }) => {
  const grass = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", roughness: "ten/grass004/roughness.jpg", repeat: [30, 30], color: "#8fbe5c" });
  const M = memo("rb:gardenM", () => ({ fence: std("#f6f0e2", 0.6), rail: std("#efe7d4", 0.6), pole: std("#6a4a30", 0.8) } as Record<string, THREE.Material>));
  const sky = memo("rb:partyskyM", () => new THREE.MeshBasicMaterial({ map: skyTex(), fog: false }));
  sky.color.setScalar(1 - 0.35 * dim);
  return (
    <group>
      <LookRig look="golden" background={false} sunWorld={sunK} target={[0, 1.1, -0.5]} shadowSize={6} keyColor="#ffbb70" keyI={3.2 - 1.5 * dim} sky="#f0c8a8" ground="#7a6a48" fillI={0.95 - 0.25 * dim} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.25 - 0.1 * dim} />
      <mesh position={[0, 9, -30]} material={sky}><planeGeometry args={[90, 56]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -6]} material={grass ?? memo("rb:grassF", () => std("#6f9a48", 1))} receiveShadow><planeGeometry args={[70, 60]} /></mesh>
      {fenceDrop < 1 ? <group scale={[1, 1 - fenceDrop, 1]}><StaticParts id="rb:garden" build={gardenParts} mats={M} noCast={["fence", "rail"]} /><GateLeaf /></group> : null}
      <BackTrees trees={TREES} id="rbyard" />
      {strands ? <>
        <Strand a={[-3.6, 3.2, -1.9]} b={[3.6, 3.2, -1.9]} sag={0.75} off={off} />
        <Strand a={[-3.6, 3.15, -1.9]} b={[0.2, 3.5, HZ + 1.4]} sag={0.5} off={off} />
        <Strand a={[0.2, 3.5, HZ + 1.4]} b={[3.6, 3.15, -1.9]} sag={0.45} off={off} />
      </> : null}
      <pointLight position={[0, 2.8, 0.4]} color="#ffd08a" intensity={1.8 * (1 - 0.8 * dim)} distance={7} decay={1.4} />
    </group>
  );
};

// ---------------------------------------------------------------- the house, in parts
const slatTex = () => canvasTex("rb:slat", 512, 512, (g) => { const r = rng(4); for (let i = 0; i < 16; i++) { const k = 0.85 + r() * 0.3; g.fillStyle = `rgb(${164 * k},${102 * k},${62 * k})`; g.fillRect(i * 32, 0, 30, 512); g.fillStyle = "#4a2c1c"; g.fillRect(i * 32 + 30, 0, 2, 512); } }, [2, 1]);
const garageTex = () => canvasTex("rb:garage", 512, 320, (g) => { g.fillStyle = "#c9ccd2"; g.fillRect(0, 0, 512, 320); for (let i = 1; i < 5; i++) { g.fillStyle = "#8e929c"; g.fillRect(0, i * 64 - 5, 512, 9); } g.fillStyle = "#6a7488"; for (let i = 0; i < 5; i++) g.fillRect(24 + i * 100, 16, 70, 30); });
const glassTex = () => canvasTex("rb:glass", 256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "#ffd9a0"); gr.addColorStop(0.5, "#ffb86a"); gr.addColorStop(1, "#e8905a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(255,255,255,0.28)"; g.beginPath(); g.moveTo(40, 0); g.lineTo(110, 0); g.lineTo(0, 140); g.lineTo(0, 60); g.fill(); });
const hm = () => memo("rb:houseM", () => ({
  stucco: std("#f4ecdc", 0.9), wood: new THREE.MeshStandardMaterial({ map: slatTex(), roughness: 0.75 }), roof: std("#3a3d46", 0.7), trim: std("#2c2f36", 0.55), door: std("#8a4a2c", 0.55),
  garage: new THREE.MeshStandardMaterial({ map: garageTex(), roughness: 0.55 }), glass: new THREE.MeshBasicMaterial({ map: glassTex(), color: new THREE.Color(1.05, 1.05, 1.05) }), step: std("#b9b3a6", 0.85), shrub: std("#3f6a34", 0.95), metal: std("#d8c070", 0.3, 0.8),
}));
type Bx = [string, [number, number], [number, number], [number, number]];
const Boxes: React.FC<{ list: Bx[] }> = ({ list }) => <>{list.map(([k, x, y, z], i) => <mesh key={i} material={(hm() as Record<string, THREE.Material>)[k]} position={[(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2]} castShadow={k !== "glass"} receiveShadow={k !== "glass"} layers={NOINK}><boxGeometry args={[x[1] - x[0], y[1] - y[0], z[1] - z[0]]} /></mesh>)}</>;
const win = (x0: number, x1: number, y0: number, y1: number, z: number, mu = 1): Bx[] => [
  ["glass", [x0, x1], [y0, y1], [z - 0.02, z + 0.015]],
  ["trim", [x0 - 0.08, x1 + 0.08], [y0 - 0.08, y0 + 0.005], [z - 0.04, z + 0.07]], ["trim", [x0 - 0.08, x1 + 0.08], [y1 - 0.005, y1 + 0.08], [z - 0.04, z + 0.07]],
  ["trim", [x0 - 0.075, x0 + 0.005], [y0 + 0.004, y1 - 0.004], [z - 0.03, z + 0.06]], ["trim", [x1 - 0.005, x1 + 0.075], [y0 + 0.004, y1 - 0.004], [z - 0.03, z + 0.06]],
  ...Array.from({ length: mu }, (_, i) => { const x = x0 + ((x1 - x0) * (i + 1)) / (mu + 1); return ["trim", [x - 0.035, x + 0.035], [y0 + 0.004, y1 - 0.004], [z - 0.01, z + 0.04]] as Bx; }),
];
/** the parts of the house, in the order they come off; local z: 0 = the front */
export const HOUSE_PARTS: { id: string; up: number; at: V3; list: Bx[] }[] = [
  { id: "roof", up: 7, at: [0, 5.3, -1], list: [["roof", [-3.9, 3.9], [5.2, 5.42], [-3.2, 0.75]], ["trim", [-3.9, 3.9], [5.42, 5.52], [-3.2, 0.75]]] },
  { id: "upwin", up: 3.5, at: [0, 4.1, 0.5], list: [...win(-2.95, -0.55, 3.55, 4.65, 0.45, 2), ...win(0.8, 2.75, 3.55, 4.65, 0.45, 1)] },
  { id: "upL", up: 4.5, at: [-1.9, 4.1, -1], list: [["wood", [-3.5, -0.2], [2.95, 5.2], [-3, 0.4]]] },
  { id: "upR", up: 5, at: [1.6, 4.1, -1], list: [["stucco", [-0.2, 3.5], [2.95, 5.2], [-3, 0.4]]] },
  { id: "porch", up: -2, at: [0.2, 1.4, 0.4], list: [["trim", [-1.0, 1.3], [2.72, 2.95], [-0.2, 0.9]], ["trim", [-0.92, -0.82], [0.2, 2.72], [0.72, 0.82]], ["trim", [1.12, 1.22], [0.2, 2.72], [0.72, 0.82]], ["step", [-1.0, 1.3], [0, 0.2], [-0.2, 0.95]]] },
  { id: "door", up: -2.4, at: [0.15, 1.3, 0.1], list: [["door", [-0.35, 0.65], [0.2, 2.35], [-0.05, 0.07]], ["metal", [0.45, 0.5], [1.05, 1.6], [0.07, 0.11]]] },
  { id: "win", up: 2.2, at: [2.4, 1.5, 0.1], list: win(1.65, 3.2, 0.75, 2.35, 0.05, 2) },
  { id: "garage", up: 6, at: [-2.3, 1.2, 0.1], list: [["garage", [-3.3, -1.3], [0, 2.3], [-0.02, 0.06]], ["trim", [-3.42, -1.18], [2.3, 2.44], [-0.02, 0.1]]] },
  { id: "ground", up: 5.5, at: [0, 1.4, -1.5], list: [["stucco", [-3.5, 3.5], [0.001, 2.95], [-3, -0.08]]] },
];
/** gone(id, i) = 0 in place .. 1 vanished: the part lifts off (or drops), shrinks and is gone */
export const House: React.FC<{ gone?: (id: string, i: number) => number }> = ({ gone }) => (
  <group position={[0.1, 0, HZ]}>
    {HOUSE_PARTS.map((p, i) => {
      const u = gone ? clamp01(gone(p.id, i)) : 0; if (u >= 1) return null;
      const s = 1 - 0.92 * u * u, lift = p.up * u * u - 0.25 * Math.sin(Math.min(1, u * 3) * Math.PI) * Math.sign(p.up) * -1;
      return <group key={p.id} position={[p.at[0], p.at[1] + lift, p.at[2]]} scale={s} rotation={[0, 0, (i % 2 ? 0.35 : -0.35) * u]}><group position={[-p.at[0], -p.at[1], -p.at[2]]}><Boxes list={p.list} /></group></group>;
    })}
    {[[-3.9, 0.5, 0.42], [3.85, 0.5, 0.45]].map(([x, z, r], i) => { const u = gone ? clamp01(gone("shrub", i)) : 0; return u >= 1 ? null : <mesh key={i} material={hm().shrub} position={[x, r * 0.8, z]} scale={1 - u} castShadow><dodecahedronGeometry args={[r, 1]} /></mesh>; })}
  </group>
);
void glow;
