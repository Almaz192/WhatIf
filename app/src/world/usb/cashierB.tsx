// What If 09 "Bitcoin USB" (agent B), s6 (583-691): a slightly stylised dark set. The gold coin rolls along a dark counter toward a generic
// cashier window (glass, warm light, a teller behind it); at "exchange" (635) a steel grate drops in front of the window; the coin bumps it and
// wobbles; at "ID" (675) a red sign `ID?` lights up on the counter. Metaphor only: no service, logo or interface.
// Metres, y up. Counter top y = 1.0; window wall at z = -0.5; the grate plane at z = -0.2; the coin rolls from (-0.35, .., 0.5) toward the window.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { You } from "../../cast/You";
import { TELLER } from "../ten/bank";
import { memo } from "../util";
import { canvasTex } from "../ten/motelKit";
import { GoldCoin } from "./coinB";
import { Backdrop, V3, gl5, lerp, ss } from "./kitB";

export const S6 = { from: 583, to: 691, exchange: 635, id: 675 };
const CY = 1.0;                       // counter top
const R = 0.17;                       // coin radius (diameter 0.34 m)
const PHI = (30 * Math.PI) / 180;     // the coin's path turns 30 deg toward the window
const START: V3 = [-0.36, CY + R + 0.002, 0.36];
const HIT_Z = -0.2 + 0.05 + 0.03;     // the coin's centre when its front edge touches the grate (approx)
const D = [Math.cos(PHI), -Math.sin(PHI)] as const;       // travel direction in (x, z)
const L_HIT = (HIT_Z - START[2]) / D[1];                  // path length at the contact
const T_HIT = 653;

/** coin state at frame f: centre, spin about its axis, lean (the wobble) */
export function coinAt(f: number) {
  const tR = f - S6.from;
  let s = 0.0, lean = 0, bump = 0;
  const v = L_HIT / (T_HIT - S6.from);                              // m per frame along the path (a slow roll)
  const tb = f - T_HIT;
  if (tb < 0) s = v * tR - 0; else {
    // the bump: it is stopped, rebounds ~0.09 m with a damped rock, then rests against the grate
    const k = 1 - Math.exp(-tb / 6);
    s = L_HIT - 0.085 * k * (1 - 0.35 * Math.cos(tb * 0.34) * Math.exp(-tb / 22)) + 0.0 * k;
    lean = 0.34 * Math.exp(-tb / 26) * Math.sin(tb * 0.5);
    bump = 1;
  }
  s = Math.min(s, L_HIT + 0.002);
  const pos: V3 = [START[0] + D[0] * s, CY + R * Math.cos(lean) + 0.017 * Math.abs(Math.sin(lean)) + 0.002, START[2] + D[1] * s];
  const spin = -s / R;                                              // rolling without slipping
  void bump;
  return { pos, spin, lean, travelled: s };
}

/** grate height offset (m) above its rest: raised out of the frame, falls at `exchange`, a small rebound */
const grateDy = (f: number) => {
  const t = f - S6.exchange;
  if (t < 0) return 1.7;
  if (t < 7) return 1.7 * (1 - (t / 7) ** 2);
  const u = t - 7;
  return 0.05 * Math.exp(-u / 4) * Math.abs(Math.sin(u * 0.6));
};

const signTex = () => canvasTex("usbIdSign", 512, 320, (g) => {
  g.fillStyle = "#1a0b0d"; g.fillRect(0, 0, 512, 320);
  g.lineJoin = "round"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 230px Arial, Helvetica, sans-serif";
  g.shadowColor = "#ff2a2a"; g.shadowBlur = 40; g.fillStyle = "#ff5a50"; g.fillText("ID?", 256, 168);
  g.shadowBlur = 14; g.fillStyle = "#ffd6d0"; g.fillText("ID?", 256, 168);
  g.shadowBlur = 0; g.lineWidth = 12; g.strokeStyle = "#ff3b30"; g.strokeRect(14, 14, 484, 292);
}, [1, 1]);

const M = () => memo("usb:cashier:mats", () => ({
  wall: new THREE.MeshStandardMaterial({ color: "#3a4a5e", roughness: 0.85 }),
  counter: new THREE.MeshStandardMaterial({ color: "#1b2230", roughness: 0.28, metalness: 0.35 }),
  counterFace: new THREE.MeshStandardMaterial({ color: "#222c3c", roughness: 0.6 }),
  brass: new THREE.MeshStandardMaterial({ color: "#c79a4a", roughness: 0.4, metalness: 0.55, emissive: "#4a3410", emissiveIntensity: 0.6 }),
  steel: new THREE.MeshStandardMaterial({ color: "#aab4c0", roughness: 0.38, metalness: 0.4, emissive: "#2a3038", emissiveIntensity: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ color: "#9fc4e8", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.14, depthWrite: false }),
  warm: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb066").multiplyScalar(0.9) }),
  floor: new THREE.MeshStandardMaterial({ color: "#10141c", roughness: 0.5, metalness: 0.2 }),
  signBody: new THREE.MeshStandardMaterial({ color: "#2a1518", roughness: 0.5 }),
}));

const Box: React.FC<{ p: V3; s: V3; m: THREE.Material; rot?: V3 }> = ({ p, s, m, rot }) => <mesh position={p} scale={s} rotation={rot} material={m} layers={NOINK} castShadow receiveShadow><boxGeometry args={[1, 1, 1]} /></mesh>;

const Grate: React.FC<{ dy: number }> = ({ dy }) => {
  const m = M();
  const x0 = 0.15, x1 = 1.85, z = -0.2, n = 18;
  return (
    <group position={[0, dy, z]}>
      {Array.from({ length: n }, (_, i) => <Box key={i} p={[lerp(x0, x1, i / (n - 1)), 2.3, 0]} s={[0.034, 2.6, 0.034]} m={m.steel} />)}
      <Box p={[(x0 + x1) / 2, 1.06, 0]} s={[x1 - x0 + 0.06, 0.07, 0.05]} m={m.steel} />
      <Box p={[(x0 + x1) / 2, 1.62, 0]} s={[x1 - x0 + 0.06, 0.05, 0.045]} m={m.steel} />
      <Box p={[(x0 + x1) / 2, 2.18, 0]} s={[x1 - x0 + 0.06, 0.07, 0.05]} m={m.steel} />
    </group>
  );
};

/** the reflection of the sign on the plate; `on` 0..1 */
const Sign: React.FC<{ on: number }> = ({ on }) => {
  const m = M();
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: signTex(), color: "#ffffff" }), []);
  mat.color.setScalar(0.15 + 1.5 * on);
  return (
    <group position={[0.98, CY + 0.2, 0.22]} rotation={[-0.16, -0.22, 0]}>
      <Box p={[0, 0, -0.012]} s={[0.6, 0.36, 0.02]} m={m.signBody} />
      <mesh position={[0, 0, 0.002]} material={mat} layers={NOINK}><planeGeometry args={[0.56, 0.35]} /></mesh>
      <Box p={[0, -0.2, 0.0]} s={[0.4, 0.04, 0.12]} m={m.signBody} />
    </group>
  );
};

export const CashierScene: React.FC<{ f: number }> = ({ f }) => {
  const m = M(), c = coinAt(f);
  const idOn = f < S6.id ? 0 : Math.min(1, 0.55 + 0.45 * ss(S6.id, S6.id + 3, f)) * (1 - 0.0);
  const flash = f >= S6.id && f < S6.id + 6 ? 1 - (f - S6.id) / 6 : 0;
  const dy = grateDy(f);
  return (
    <>
      <Backdrop color="#06080e" />
      <hemisphereLight args={["#9db5e4", "#141824", 0.9]} />
      <directionalLight position={[-2.2, 3.2, 3.4]} intensity={1.5} color="#dce8ff" />
      <pointLight position={[0.9, 1.9, -1.1]} color="#ffb070" intensity={9} distance={5} decay={1.6} />
      <pointLight position={[0.4, 1.7, 0.9]} color="#ffe0b0" intensity={2.4} distance={3} decay={1.6} />
      <pointLight position={[1.1, 1.3, -0.05]} color="#ff3a30" intensity={2.2 * idOn + 3 * flash} distance={0.95} decay={2} />
      {/* floor, counter (top + front), the wall with the window opening, brass frame, glass, the warm room behind */}
      <Box p={[0, -0.05, 0]} s={[14, 0.1, 14]} m={m.floor} />
      <Box p={[-0.2, CY - 0.06, 0.0]} s={[6.2, 0.12, 1.1]} m={m.counter} />
      <Box p={[-0.2, (CY - 0.12) / 2, 0.5]} s={[6.2, CY - 0.12, 0.1]} m={m.counterFace} />
      {/* wall: left of the window, right of it, below, above */}
      <Box p={[-1.55, 1.9, -0.55]} s={[3.2, 1.9, 0.1]} m={m.wall} />
      <Box p={[2.1, 1.9, -0.55]} s={[1.6, 1.9, 0.1]} m={m.wall} />
      <Box p={[1.0, 1.18, -0.55]} s={[1.6, 0.34, 0.1]} m={m.wall} />
      <Box p={[1.0, 2.42, -0.55]} s={[1.6, 0.54, 0.1]} m={m.wall} />
      <Box p={[1.0, 1.4, -0.5]} s={[1.46, 0.05, 0.12]} m={m.brass} />
      <Box p={[1.0, 2.2, -0.5]} s={[1.46, 0.05, 0.12]} m={m.brass} />
      <Box p={[0.27, 1.8, -0.5]} s={[0.05, 0.85, 0.12]} m={m.brass} />
      <Box p={[1.73, 1.8, -0.5]} s={[0.05, 0.85, 0.12]} m={m.brass} />
      <mesh position={[1.0, 1.8, -0.5]} material={m.glass} layers={NOINK}><planeGeometry args={[1.42, 0.8]} /></mesh>
      <mesh position={[1.0, 1.75, -2.2]} material={m.warm} layers={NOINK}><planeGeometry args={[3.4, 1.9]} /></mesh>
      <Box p={[-0.9, 1.9, -2.0]} s={[0.1, 2.0, 0.1]} m={m.wall} />
      <You spec={TELLER} pose="stand" position={[1.0, 0, -1.35]} rotationY={0} t={f / 30} expr="neutral" blink={0} look={[0, 0, 0]} seed={31} />
      <Grate dy={dy} />
      <Sign on={idOn + flash * 0.4} />
      {/* the coin: outer yaw (axis = the coin's normal), spin, lean, then the unit coin turned so its face looks along +z */}
      <group position={c.pos} rotation={[0, PHI, 0]}>
        <group rotation={[c.lean, 0, 0]}>
          <group rotation={[0, 0, c.spin]}>
            <GoldCoin rotation={[Math.PI / 2, 0, 0]} scale={2 * R} />
          </group>
        </group>
      </group>
    </>
  );
};
void gl5;
