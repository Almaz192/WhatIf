// READY
// What If 10 "Faked Death" (agent A): the inside of the dark sedan at night for s4a, s4b, s5a, seen from the windscreen. Metres, the car's space:
// nose +z, the driver's side +x, floor y = 0.2. The front seats' cushions are at SEAT_F, the bench at SEAT_R. Outside: a dark parked street.
//   <Cabin f lamp={0..1} rear={0..1} key />   lamp = the roof light, rear = the rear door on -x (0 shut .. 1 open)
//   <Envelope m open />  <BadgeWallet m open />   the props
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { Parts, V3, box, rbox, cyl, std, glow, canvasTex, StaticParts } from "../sleep/nightsKit";
import { CashStack } from "../ten/money";
import { Halo } from "./dockA";

export const SEAT_F = 0.43, SEAT_R = 0.46, WHEEL: V3 = [0.38, 0.8, 0.42], ARMREST: V3 = [0.0, 0.66, -0.02], MIRROR: V3 = [0.02, 1.43, 0.42];
const T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const add = (P: Parts, k: string, g0: THREE.BufferGeometry, m?: THREE.Matrix4) => {
  const g = g0.index ? g0.toNonIndexed() : g0.clone(); for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a);
  if (m) g.applyMatrix4(m); (P[k] ??= []).push(g);
};
const pad = (P: Parts, k: string, sz: V3, r: number, m: THREE.Matrix4) => { const Q: Parts = {}; rbox(Q, "x", [0, 0, 0], sz, r); add(P, k, Q.x[0], m); };

// ---------------------------------------------------------------- the street outside (painted: dark houses, warm windows, lamps)
const SW = 2048, SH = 1024;
const streetTex = (k: number) => canvasTex(`deathA:street${k}`, SW, SH, (g) => {
  const r = rng(41 + k), s = g.createLinearGradient(0, 0, 0, 640); s.addColorStop(0, "#0a1026"); s.addColorStop(1, "#26305a"); g.fillStyle = s; g.fillRect(0, 0, SW, SH);
  for (let i = 0; i < 9; i++) {
    const x = i * 240 - 60 + 40 * r(), w = 190 + 60 * r(), h = 200 + 130 * r(), y = 640 - h;
    g.fillStyle = ["#141a34", "#1a2140", "#10162c"][i % 3]; g.fillRect(x, y, w, h); g.beginPath(); g.moveTo(x - 14, y + 2); g.lineTo(x + w / 2, y - 70); g.lineTo(x + w + 14, y + 2); g.fill();
    for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) if (r() < 0.5) { g.fillStyle = r() < 0.2 ? "#9fc4ff" : "#ffcf86"; g.fillRect(x + 22 + b * 54, y + 30 + a * 80, 32, 44); g.fillStyle = "rgba(20,14,20,0.6)"; g.fillRect(x + 36 + b * 54, y + 30 + a * 80, 4, 44); }
    g.fillStyle = i % 2 ? "#0c1a22" : "#0e2026"; for (let c = 0; c < 6; c++) { g.beginPath(); g.arc(x + w + 10 + 50 * (r() - 0.5), 560 + 70 * (r() - 0.5), 44 + 24 * r(), 0, 7); g.fill(); }
  }
  g.fillStyle = "#151a2c"; g.fillRect(0, 630, SW, 400); g.fillStyle = "#20273e"; g.fillRect(0, 630, SW, 26);
  for (let i = 0; i < 6; i++) { const x = 130 + i * 350; g.strokeStyle = "#0a0e1c"; g.lineWidth = 9; g.beginPath(); g.moveTo(x, 650); g.lineTo(x, 330); g.lineTo(x + 46, 318); g.stroke(); for (const [R, a] of [[130, 0.3], [56, 0.6], [22, 1]]) { const q = g.createRadialGradient(x + 50, 326, 0, x + 50, 326, R); q.addColorStop(0, `rgba(255,206,130,${a})`); q.addColorStop(1, "rgba(255,206,130,0)"); g.fillStyle = q; g.fillRect(x + 50 - R, 326 - R, 2 * R, 2 * R); } const q = g.createRadialGradient(0, 0, 0, 0, 0, 150); q.addColorStop(0, "rgba(255,206,130,0.4)"); q.addColorStop(1, "rgba(255,206,130,0)"); g.save(); g.translate(x + 50, 740); g.scale(1, 0.3); g.fillStyle = q; g.fillRect(-150, -150, 300, 300); g.restore(); }
});
const mats = () => memo("deathA:cab:m", () => ({
  trim: std("#23262d", 0.75), trimL: std("#3b4049", 0.8), roof: std("#8b867c", 0.95), seat: std("#b5835a", 0.6), seatD: std("#8a5f3f", 0.7), metal: std("#8d9298", 0.35, 0.7), black: std("#14161a", 0.6), wood: std("#6a3f26", 0.4),
  dial: glow("#6fe0d0", 1.3), dialW: glow("#ffd9a0", 1.2), screen: glow("#2f6f8a", 0.9), glass: std("#8fb0c4", 0.05, 0, { transparent: true, opacity: 0.1, depthWrite: false }), mir: std("#31405c", 0.08, 0.6),
  kraft: std("#d0a868", 0.85), kraftD: std("#a98248", 0.9), lea: std("#4a2c1c", 0.55), leaD: std("#2e1a10", 0.7), gold: std("#e8bf56", 0.25, 0.75), goldD: std("#a87c28", 0.35, 0.7), lampOn: glow("#ffeec8", 3.2), lampOff: std("#d8d4c8", 0.7),
} as Record<string, THREE.Material>));
function cabinParts(): Parts {
  const P: Parts = {}, X = 0.86;
  // floor, roof with its rim, pillars, door cards
  box(P, "trim", [-X, X], [0.16, 0.2], [-1.6, 1.0]); rbox(P, "trim", [0, 1.6, 1.15], [2.4, 0.1, 1.5], 0.03); rbox(P, "roof", [0, 1.545, -0.42], [2 * X - 0.1, 0.06, 1.75], 0.03);
  for (const s of [-1, 1]) {
    rbox(P, "roof", [s * (X - 0.07), 1.5, -0.42], [0.1, 0.07, 1.8], 0.03);
    pad(P, "trimL", [0.085, 0.8, 0.1], 0.03, T(s * (X - 0.06), 1.25, -0.52, 0.05, 0, s * 0.1));                       // the middle pillar
    pad(P, "trimL", [0.09, 0.85, 0.12], 0.03, T(s * (X - 0.12), 1.22, -1.42, 0.5, 0, s * 0.12));                      // the rear pillar
    if (s > 0) box(P, "trim", [X, X + 0.05], [0.2, 0.95], [-1.5, 0.75]); else box(P, "trim", [-X - 0.05, -X], [0.2, 0.95], [-0.5, 0.75]);
    rbox(P, "trimL", [s * (X - 0.03), 0.965, 0.12], [0.1, 0.05, 1.25], 0.02); rbox(P, "seatD", [s * (X - 0.05), 0.7, 0.05], [0.09, 0.07, 0.6], 0.03);
    // the belt from the pillar
    pad(P, "black", [0.05, 0.6, 0.006], 0.002, T(s * (X - 0.14), 1.1, -0.44, 0, 0, s * 0.12));
    // front seats
    const c = s * 0.38;
    rbox(P, "seat", [c, SEAT_F - 0.07, 0.0], [0.5, 0.14, 0.5], 0.055); pad(P, "seat", [0.5, 0.66, 0.13], 0.055, T(c, SEAT_F + 0.33, -0.27, -0.16)); pad(P, "seatD", [0.3, 0.56, 0.02], 0.008, T(c, SEAT_F + 0.33, -0.196, -0.16));
    if (s > 0) pad(P, "seat", [0.27, 0.19, 0.1], 0.045, T(c, SEAT_F + 0.815, -0.38, -0.12)); if (s > 0) for (const d of [-0.06, 0.06]) cyl(P, "metal", [c + d, SEAT_F + 0.6, -0.36], 0.007, 0.007, 0.16, 8);
  }
  // the bench
  rbox(P, "seat", [0, SEAT_R - 0.08, -1.0], [1.5, 0.16, 0.52], 0.06); pad(P, "seat", [1.5, 0.62, 0.15], 0.06, T(0, SEAT_R + 0.28, -1.3, -0.2)); for (const x of [-0.46, 0.46]) { pad(P, "seatD", [0.5, 0.5, 0.02], 0.008, T(x, SEAT_R + 0.28, -1.218, -0.2)); pad(P, "seat", [0.28, 0.14, 0.09], 0.04, T(x, SEAT_R + 0.66, -1.4, -0.15)); }
  rbox(P, "trim", [0, 1.0, -1.62], [1.6, 0.05, 0.3], 0.02);      // the parcel shelf
  pad(P, "trimL", [1.6, 0.06, 0.06], 0.02, T(0, 1.5, -1.38));
  // the console and its armrest, the gear lever, two cup holders
  rbox(P, "trim", [0, 0.42, 0.15], [0.22, 0.44, 1.0], 0.04); rbox(P, "seatD", [0, 0.625, -0.06], [0.23, 0.065, 0.5], 0.028); rbox(P, "wood", [0, 0.645, 0.36], [0.17, 0.012, 0.28], 0.004);
  cyl(P, "metal", [0.03, 0.64, 0.4], 0.01, 0.009, 0.1, 10); rbox(P, "black", [0.03, 0.755, 0.4], [0.045, 0.055, 0.06], 0.02);
  // the dashboard (low: the lens stands where the windscreen is) with two dials and a screen that light the driver
  rbox(P, "trim", [0, 0.66, 0.78], [1.72, 0.28, 0.3], 0.06); rbox(P, "wood", [0, 0.74, 0.626], [1.5, 0.04, 0.012], 0.004); rbox(P, "trim", [0.38, 0.81, 0.74], [0.4, 0.05, 0.16], 0.03);
  for (const d of [-0.085, 0.085]) { const g = new THREE.TorusGeometry(0.048, 0.006, 8, 30); add(P, "dial", g, T(0.38 + d, 0.725, 0.597, 0, Math.PI, 0)); add(P, "dialW", new THREE.BoxGeometry(0.005, 0.04, 0.003), T(0.38 + d, 0.737, 0.596, 0, 0, 0.5 * Math.sign(d))); }
  rbox(P, "screen", [0, 0.71, 0.615], [0.22, 0.1, 0.02], 0.006);
  // the wheel
  const W = T(WHEEL[0], WHEEL[1], WHEEL[2], 0.7); add(P, "black", new THREE.TorusGeometry(0.165, 0.017, 12, 44), W.clone().multiply(T(0, 0, 0, 0)));
  for (const a of [0, 2.2, -2.2]) add(P, "trimL", new THREE.BoxGeometry(0.032, 0.15, 0.014), W.clone().multiply(T(Math.sin(a) * 0.08, -Math.cos(a) * 0.08, 0, 0, 0, a))); pad(P, "trimL", [0.11, 0.09, 0.035], 0.016, W); add(P, "trim", new THREE.CylinderGeometry(0.03, 0.03, 0.25, 14), W.clone().multiply(T(0, 0, 0.13, Math.PI / 2)));
  // the mirror (its glass faces the driver)
  pad(P, "black", [0.23, 0.075, 0.03], 0.014, T(...MIRROR, 0.1, 0.22)); add(P, "black", new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), T(MIRROR[0], MIRROR[1] + 0.06, MIRROR[2] + 0.02));
  return P;
}
const doorParts = (): Parts => {   // the rear door on -x, its hinge at z = -0.55
  const P: Parts = {};
  box(P, "trim", [-0.05, 0], [0.2, 0.95], [-0.95, 0]); rbox(P, "trimL", [0.03, 0.965, -0.46], [0.1, 0.05, 0.9], 0.02); rbox(P, "seatD", [0.02, 0.7, -0.45], [0.08, 0.07, 0.4], 0.03);
  pad(P, "trimL", [0.05, 0.56, 0.05], 0.015, T(0.0, 1.22, -0.93, 0.25)); pad(P, "trimL", [0.05, 0.05, 0.9], 0.015, T(0.02, 1.49, -0.45));
  return P;
};
export type CabinProps = { f: number; lamp?: number; rear?: number; light: { key: V3; keyColor: string; keyI?: number }; target?: V3; fill?: number };
export const Cabin: React.FC<CabinProps> = ({ lamp = 0, rear = 0, light, target = [0.1, 1.05, -0.3], fill = 0.5 }) => {
  const m = mats(), street = (k: number) => memo(`deathA:streetM${k}`, () => new THREE.MeshBasicMaterial({ map: streetTex(k), fog: false, color: new THREE.Color(1.35, 1.35, 1.35) }));
  return (
    <group>
      <LookRig look="night" background={false} sunWorld={light.key} target={target} shadowSize={1.5} keyColor={light.keyColor} keyI={light.keyI ?? 0.5} sky="#46557f" ground="#1c1a22" fillI={fill} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.07 + 0.08 * lamp} />
      <mesh position={[0, 1.8, -13]} material={street(0)} layers={NOINK}><planeGeometry args={[26, 13]} /></mesh>
      <mesh position={[-12, 1.8, -4]} rotation={[0, Math.PI / 2, 0]} material={street(1)} layers={NOINK}><planeGeometry args={[26, 13]} /></mesh>
      <mesh position={[12, 1.8, -4]} rotation={[0, -Math.PI / 2, 0]} material={street(2)} layers={NOINK}><planeGeometry args={[26, 13]} /></mesh>
      <StaticParts id="deathA:cabin" build={cabinParts} mats={m} noCast={["roof", "dial", "dialW", "screen", "glass"]} noRecv={["dial", "dialW", "screen"]} />
      <group position={[-0.86, 0, -0.55]} rotation={[0, rear * 1.05, 0]}><StaticParts id="deathA:rdoor" build={doorParts} mats={m} /></group>
      <mesh position={[0, 1.508, -0.55]} material={lamp > 0.02 ? m.lampOn : m.lampOff} layers={NOINK}><boxGeometry args={[0.2, 0.02, 0.09]} /></mesh>
      {lamp > 0.01 ? <><pointLight position={[0, 1.42, -0.55]} color="#ffdcA4" intensity={1.5 * lamp} distance={3} decay={1.3} /><Halo p={[0, 1.49, -0.5]} s={0.5} color="#ffe2b0" k={0.35 * lamp} /></> : null}
      <pointLight position={[0.36, 0.95, 0.5]} color="#7fe0d4" intensity={0.35} distance={1.6} decay={1.4} />
      <pointLight position={[-1.6, 1.8, -1.6]} color="#ffc27a" intensity={1.6} distance={4} decay={1.4} />
      <pointLight position={[1.5, 1.7, -0.6]} color="#8aa4ff" intensity={1.1} distance={3} decay={1.4} />
    </group>
  );
};

// ---------------------------------------------------------------- props
/** a fat kraft envelope of cash: lies flat (top +y, the open end +x); the stacks peek out */
export const Envelope: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => {
  const M = mats();
  return (
    <group matrixAutoUpdate={false} matrix={m}>
      <StaticParts id="deathA:env" mats={M} build={() => { const P: Parts = {}; rbox(P, "kraft", [-0.01, 0.024, 0], [0.2, 0.048, 0.125], 0.016); rbox(P, "kraftD", [0.082, 0.024, 0], [0.018, 0.0485, 0.1255], 0.006); rbox(P, "kraftD", [-0.04, 0.0485, 0], [0.004, 0.002, 0.12], 0.0008); return P; }} />
      {[0, 1, 2].map((i) => <CashStack key={i} position={[0.058 + 0.008 * (i % 2), 0.0085 + i * 0.0122, 0.004 * (i - 1)]} rotation={[0, 0.04 * (i - 1), 0]} scale={0.98} />)}
    </group>
  );
};
const starGeo = () => memo("deathA:star", () => {
  const s = new THREE.Shape(), n = 7; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.021 : 0.034; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2 });
});
/** a leather wallet; its open face looks along +z, the fold is the bottom edge (y = 0): the upper flap carries a blank metal star, the lower one a blank card */
export const BadgeWallet: React.FC<{ m: THREE.Matrix4; open: number; s?: number }> = ({ m, open, s = 1 }) => {
  const M = mats(), a = (1 - open) * 2.9;
  const flap = (kids: React.ReactNode, dir: 1 | -1) => <><mesh position={[0, dir * 0.052, 0]} material={M.lea} castShadow receiveShadow layers={NOINK}><boxGeometry args={[0.094, 0.1, 0.008]} /></mesh><mesh position={[0, dir * 0.052, 0.0052]} material={M.leaD} receiveShadow layers={NOINK}><boxGeometry args={[0.083, 0.088, 0.004]} /></mesh>{kids}</>;
  return (
    <group matrixAutoUpdate={false} matrix={m}><group scale={s}>
      {flap(<><mesh geometry={starGeo()} position={[0, 0.053, 0.0075]} material={M.gold} castShadow layers={NOINK} /><mesh position={[0, 0.053, 0.013]} rotation={[Math.PI / 2, 0, 0]} material={M.goldD} layers={NOINK}><cylinderGeometry args={[0.0135, 0.0145, 0.003, 26]} /></mesh><mesh position={[0, 0.053, 0.0145]} rotation={[Math.PI / 2, 0, 0]} material={M.gold} layers={NOINK}><cylinderGeometry args={[0.0095, 0.0105, 0.003, 22]} /></mesh></>, 1)}
      <group rotation={[-a, 0, 0]}>{flap(<mesh position={[0, -0.053, 0.0082]} material={M.lampOff} layers={NOINK}><boxGeometry args={[0.066, 0.052, 0.002]} /></mesh>, -1)}</group>
    </group></group>
  );
};
