// What If 09 "Bitcoin USB" (agent B), s13 (1653-1798): 2016. A dark room, a round vault door swung open in the back wall, a gold-lit vault
// behind it; a river of gold coins streams out through the opening, arcs through the air and funnels into the plug of a clean new USB stick
// held up by a hooded figure (face in shadow, plain dark clothes, no letters). Two shots: 13a (the vault + the river), 13b (the stick).
// Coins: one instanced mesh, each on the river at phase i/N (a pure function of the frame), they shrink in at the source and into the plug.
// Metres, y up. The vault is in the wall z = -3.6; the figure stands at (2.3, 0, 0.62) facing -x.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { You, youMats } from "../../cast/You";
import { DIM } from "../../cast/rig";
import type { IK } from "../../cast/rig";
import { HACKER } from "../../videos/usb/cast";
import { memo } from "../util";
import { UsbStick } from "./usbStick";
import { GripFingers } from "./macroHandA";
import { coinGeo, coinMats } from "./coinB";
import { Backdrop, Inst, V3, rng, setInst, ss, toP, lerp3 } from "./kitB";

export const S13 = { from: 1653, cut: 1718, to: 1798 };
const WALL_Z = -3.6;
export const FIG = { pos: [1.96, 0, 0.45] as V3, yaw: 0 };
export const STICK = { pos: [1.96, 1.2, 0.86] as V3, scale: 2.7 };
/** two fingers round the stick (they come from the hand on the right, over the side that faces the lens) */
const GRIP = new THREE.Matrix4().makeTranslation(STICK.pos[0], STICK.pos[1] - 0.052, STICK.pos[2]).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeScale(2.1, 2.1, 2.1));
const N = 600, QF = 1.35;

const curve = () => memo("usb:vault:curve", () => new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, 0.4, -6.0), new THREE.Vector3(0.0, 0.5, -4.0), new THREE.Vector3(0.1, 0.8, -2.6), new THREE.Vector3(0.45, 1.6, -1.2),
  new THREE.Vector3(1.0, 2.3, -0.1), new THREE.Vector3(1.6, 2.5, 0.5), new THREE.Vector3(1.9, 2.15, 0.8), new THREE.Vector3(1.96, 1.85, 0.86),
  new THREE.Vector3(1.96, 1.55, 0.865), new THREE.Vector3(1.96, 1.318, 0.865),
], false, "centripetal", 0.5));
const swarm = () => memo("usb:vault:swarm", () => { const r = rng(2016); return Array.from({ length: N }, (_, i) => ({ ph: i / N + (r() - 0.5) * 0.4 / N, a: r() * 6.28, rho: Math.sqrt(r()), rot: [r() * 6.28, r() * 6.28, r() * 6.28] as V3, w: [(r() - 0.5) * 7, (r() - 0.5) * 7, (r() - 0.5) * 5] as V3, k: 0.85 + 0.3 * r() })); });

const M = () => memo("usb:vault:mats", () => ({
  wall: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, color: "#555d6c", roughness: 0.8, emissive: "#3b4252", emissiveIntensity: 1.0 }),
  steel: new THREE.MeshStandardMaterial({ color: "#8b94a2", roughness: 0.35, metalness: 0.5, emissive: "#20252e", emissiveIntensity: 0.6 }),
  steelDark: new THREE.MeshStandardMaterial({ color: "#555d6a", roughness: 0.4, metalness: 0.5, emissive: "#14171d", emissiveIntensity: 0.6 }),
  floor: new THREE.MeshStandardMaterial({ color: "#12141b", roughness: 0.3, metalness: 0.4 }),
  inner: new THREE.MeshStandardMaterial({ color: "#6a5a38", roughness: 0.7, emissive: "#6a4a14", emissiveIntensity: 0.9 }),
  gold: new THREE.MeshStandardMaterial({ color: "#e9b43a", roughness: 0.35, metalness: 0.5, emissive: "#8a5a10", emissiveIntensity: 0.8 }),
  glowBack: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc65a").multiplyScalar(1.3) }),
  hood: new THREE.MeshStandardMaterial({ color: "#1d212c", roughness: 0.92 }),
  void: new THREE.MeshBasicMaterial({ color: "#020306" }),
}));

const wallGeo = () => memo("usb:vault:wallGeo", () => {
  const s = new THREE.Shape(); s.moveTo(-9, 0); s.lineTo(9, 0); s.lineTo(9, 5); s.lineTo(-9, 5); s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 1.35, 1.25, 0, Math.PI * 2, true); s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 40 });
});
const barGeo = () => memo("usb:vault:bar", () => new THREE.BoxGeometry(0.34, 0.085, 0.16));

const VaultRoom: React.FC = () => {
  const m = M();
  return (
    <group>
      {/* floor over the whole room, ceiling-less dark */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} material={m.floor} layers={NOINK} receiveShadow><planeGeometry args={[30, 30]} /></mesh>
      {/* the wall with a round opening, a steel frame ring */}
      <mesh position={[0, 1.35, WALL_Z]} material={m.wall} layers={NOINK}><ringGeometry args={[1.22, 9, 72, 1]} /></mesh>
      <mesh position={[0, 1.35, WALL_Z + 0.02]} material={m.steel} layers={NOINK}><torusGeometry args={[1.32, 0.12, 12, 56]} /></mesh>
      {/* the vault inside: a lit box room */}
      <mesh position={[0, 1.35, WALL_Z - 3.4]} material={m.glowBack} layers={NOINK}><planeGeometry args={[4.6, 3.0]} /></mesh>
      <mesh position={[-2.3, 1.3, WALL_Z - 1.7]} rotation={[0, Math.PI / 2, 0]} material={m.inner} layers={NOINK}><planeGeometry args={[3.4, 2.8]} /></mesh>
      <mesh position={[2.3, 1.3, WALL_Z - 1.7]} rotation={[0, -Math.PI / 2, 0]} material={m.inner} layers={NOINK}><planeGeometry args={[3.4, 2.8]} /></mesh>
      <mesh position={[0, 2.7, WALL_Z - 1.7]} rotation={[Math.PI / 2, 0, 0]} material={m.inner} layers={NOINK}><planeGeometry args={[4.6, 3.4]} /></mesh>
      <Inst geo={barGeo()} mat={m.gold} count={150} fill={(im) => {
        const r = rng(77); let i = 0;
        for (const sx of [-1, 1]) for (let row = 0; row < 5; row++) for (let k = 0; k < 6 - row && i < 150; k++) {
          setInst(im, i++, [sx * (1.65 + 0.38 * k - 0.12 * row * 0), 0.045 + row * 0.092, WALL_Z - 1.1 - 0.2 * row - (r() * 0.5)], [0, (r() - 0.5) * 0.3, 0], 1);
        }
        for (; i < 150; i++) setInst(im, i, [0, -5, 0], [0, 0, 0], 0);
      }} />
      {/* the round door, swung open ~105 deg on its right hinge: thick disc, a wheel, bolts */}
      <group position={[1.42, 1.35, WALL_Z + 0.2]} rotation={[0, -1.85, 0]}>
        <group position={[-1.38, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={m.steel} layers={NOINK} castShadow><cylinderGeometry args={[1.2, 1.2, 0.34, 48]} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.19]} material={m.steelDark} layers={NOINK}><cylinderGeometry args={[0.9, 0.9, 0.06, 40]} /></mesh>
          <mesh position={[0, 0, 0.29]} material={m.steel} layers={NOINK}><torusGeometry args={[0.36, 0.05, 8, 28]} /></mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} position={[Math.cos((k * Math.PI) / 3) * 0.2, Math.sin((k * Math.PI) / 3) * 0.2, 0.29]} rotation={[0, 0, (k * Math.PI) / 3]} material={m.steel} layers={NOINK}><boxGeometry args={[0.4, 0.06, 0.06]} /></mesh>)}
        </group>
      </group>
    </group>
  );
};

/** the river: positions along the curve; returns the flow frame data used by lights too */
const River: React.FC<{ f: number }> = ({ f }) => {
  const C = curve(), S = swarm(), g = coinGeo(), mm = coinMats();
  const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return (
    <Inst geo={g} mat={mm.all} count={N} cast fill={(im) => {
      for (let i = 0; i < N; i++) {
        const q = S[i];
        const u = (((q.ph + (f - S13.from) / 125) % 1) + 1) % 1, s = 1 - (1 - u) ** QF;
        C.getPointAt(s, _p); C.getTangentAt(s, _t); _n.crossVectors(_t, up).normalize(); _b.crossVectors(_n, _t);
        const rho = (0.34 * (1 - s) ** 1.2 + 0.035) * q.rho;
        const px = _p.x + (_n.x * Math.cos(q.a) + _b.x * Math.sin(q.a)) * rho, py = _p.y + (_n.y * Math.cos(q.a) + _b.y * Math.sin(q.a)) * rho, pz = _p.z + (_n.z * Math.cos(q.a) + _b.z * Math.sin(q.a)) * rho;
        const sc = 0.13 * q.k * ss(0.0, 0.07, s) * (1 - ss(0.96, 0.997, s)) * (1 - 0.68 * ss(0.55, 0.97, s));
        const tt = (f - S13.from) / 30;
        setInst(im, i, [px, py, pz], [q.rot[0] + q.w[0] * tt, q.rot[1] + q.w[1] * tt, q.rot[2] + q.w[2] * tt], sc);
      }
    }} />
  );
};

/** the hooded figure: the 2016 hacker faces the lens and holds the clean stick upright in front of his chest (plug up) */
export const figPlaced = (f: number) => {
  const wl = (p: V3): V3 => toP(p, FIG.pos, FIG.yaw, 1);
  void f;
  const reachL: IK = { hand: wl([2.035, 1.135, 0.84]), pole: wl([2.45, 0.8, 0.3]), rot: [-75, -10, 10] };
  return { pose: "stand" as const, t: f / 30, position: FIG.pos, rotationY: FIG.yaw, look: [0, -10, 0] as [number, number, number], reachL };
};
const Figure: React.FC<{ f: number }> = ({ f }) => {
  const p = figPlaced(f), m = M();
  const mats = youMats({ ...p });
  return (
    <>
      <You spec={HACKER} {...p} expr="neutral" blink={0} seed={5} />
      {/* a pointed cloth hood (sphere + a cone swept back) and a cowl round the neck; the face is a void */}
      <group matrixAutoUpdate={false} matrix={mats.head}>
        <mesh position={[0, DIM.headC + 0.01, -0.02]} scale={[0.225, 0.25, 0.235]} material={m.hood} layers={NOINK} castShadow><sphereGeometry args={[1, 24, 18]} /></mesh>
        <mesh position={[0, DIM.headC + 0.27, -0.16]} rotation={[-0.75, 0, 0]} material={m.hood} layers={NOINK}><coneGeometry args={[0.15, 0.4, 20]} /></mesh>
        <mesh position={[0, DIM.headC - 0.02, 0.17]} scale={[0.125, 0.15, 0.1]} material={m.void} layers={NOINK}><sphereGeometry args={[1, 18, 14]} /></mesh>
      </group>
      <group matrixAutoUpdate={false} matrix={mats.spine}>
        <mesh position={[0, 0.34, -0.01]} scale={[0.24, 0.1, 0.17]} material={m.hood} layers={NOINK} castShadow><sphereGeometry args={[1, 20, 12]} /></mesh>
      </group>
    </>
  );
};

export const VaultScene: React.FC<{ f: number; stick?: boolean }> = ({ f, stick = false }) => {
  const cut = f >= S13.cut;
  return (
    <>
      <Backdrop color="#05060a" fog={["#05060a", 9, 30]} />
      <hemisphereLight args={["#6d7ca8", "#0c0d14", 0.45]} />
      <directionalLight position={[-3, 5, 4]} intensity={0.55} color="#aebfe8" />
      <pointLight position={[0, 1.4, WALL_Z - 1.6]} color="#ffbf55" intensity={46} distance={12} decay={1.4} />
      <pointLight position={[0.3, 1.2, -1.6]} color="#ffc060" intensity={10} distance={5} decay={1.5} />
      <pointLight position={[-1.2, 2.6, -0.4]} color="#c7d6ff" intensity={16} distance={9} decay={1.4} />
      <pointLight position={[1.7, 1.9, 1.3]} color="#ffc866" intensity={cut ? 3.2 : 5} distance={3.5} decay={1.6} />
      <pointLight position={[2.0, 1.15, 1.35]} color="#fff0dc" intensity={cut ? 1.5 : 1.5} distance={1.6} decay={1.8} />
      <pointLight position={[2.9, 2.2, -0.9]} color="#7fa4ff" intensity={cut ? 14 : 6} distance={6} decay={1.6} />
      <pointLight position={[1.96, 2.5, -0.5]} color="#9fbcff" intensity={cut ? 24 : 8} distance={4} decay={1.5} />
      <VaultRoom />
      <River f={f} />
      <Figure f={f} />
      <UsbStick position={STICK.pos} rotation={[0, 0, Math.PI / 2]} scale={STICK.scale} clean={1} />
      {stick ? <GripFingers skin={HACKER.skin} gain={0.9} tint={0.3} matrix={GRIP} /> : null}
    </>
  );
};
