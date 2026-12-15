// What If 09 "Bitcoin USB" (agent B): the money metaphor on dark glossy planes.
//   BurstScene (s7a 691-757, and the s11b flashback): the big gold B coin stands on a dark glossy plane; at "split" (738) it bursts into
//     hundreds of small coins that fly, bounce and settle (seeded ballistics, a pure function of the frame).
//   BoxScene (s7b 757-850): the small coins rain into a grid of little glowing boxes; at "swap" (805) a wave flips the colours
//     (gold to blue / green / violet).
// Metres, y up. Everything instanced (coins, boxes, plates). Nothing random per frame.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { canvasTex } from "../ten/motelKit";
import { GoldCoin, coinGeo, coinMats } from "./coinB";
import { Backdrop, Inst, V3, clamp01, gl5, glowWhite, key1, lerp, rng, setInst, setInstColor, ss } from "./kitB";

export const BURST_T0 = 738;
const BIG_D = 0.62, BIG_Y = BIG_D / 2 + 0.004;

// ---------------------------------------------------------------- the burst
type Piece = { ox: number; oy: number; vx: number; vz: number; vy: number; d: number; w: V3; yaw: number };
const N_BURST = 360;
const pieces = () => memo("usb:burst:pieces", (): Piece[] => {
  const r = rng(907);
  return Array.from({ length: N_BURST }, (_, i) => {
    const a = r() * Math.PI * 2, sp = 0.5 + 3.4 * Math.pow(r(), 0.8), rr = 0.27 * Math.sqrt(r()), ang = r() * Math.PI * 2;
    // the burst leans toward the camera (+z) and up so the coins spread over the plane in front of the big one
    const vx = Math.cos(a) * sp * 0.9, vz = Math.sin(a) * sp * 0.75 + 0.6;
    return { ox: Math.cos(ang) * rr, oy: Math.sin(ang) * rr, vx, vz, vy: 1.5 + 2.4 * r() + 0.25 * sp, d: 0.085 + 0.045 * r(), w: [(r() - 0.5) * 22, (r() - 0.5) * 14, (r() - 0.5) * 22], yaw: r() * 6.28 };
  });
});
const E = 0.36;
/** one piece at t seconds after the burst: position + euler */
const flight = (p: Piece, t: number): { pos: V3; rot: V3 } => {
  const gy = p.d * 0.05 + 0.004, x0 = p.ox, y0 = BIG_Y + p.oy, z0 = 0.02;
  let x = x0, z = z0, y = y0, vy = p.vy, vx = p.vx, vz = p.vz, tt = t, t1 = -1, bounce = 0;
  // first flight
  const tLand = (vy + Math.sqrt(vy * vy + 19.6 * (y0 - gy))) / 9.8;
  t1 = tLand;
  let landed = false, tau = tt;
  if (tt <= tLand) { x = x0 + vx * tt; z = z0 + vz * tt; y = y0 + vy * tt - 4.9 * tt * tt; }
  else {
    landed = true;
    x = x0 + vx * tLand; z = z0 + vz * tLand; vy = E * (9.8 * tLand - vy); vx *= 0.5; vz *= 0.5; tau = tt - tLand; bounce = 1;
    for (let k = 0; k < 3; k++) {
      const dur = (2 * vy) / 9.8;
      if (tau <= dur) { y = gy + vy * tau - 4.9 * tau * tau; x += vx * tau; z += vz * tau; tau = -1; break; }
      x += vx * dur; z += vz * dur; tau -= dur; vy *= E; vx *= 0.5; vz *= 0.5;
    }
    if (tau >= 0) { y = gy; x += vx * Math.min(tau, 0.2) * 0.2; z += vz * Math.min(tau, 0.2) * 0.2; }
  }
  void bounce;
  const air = Math.min(tt, t1);
  const tum: V3 = [p.w[0] * air, p.yaw + p.w[1] * air, p.w[2] * air];
  const rest: V3 = [Math.round(tum[0] / Math.PI) * Math.PI, tum[1], Math.round(tum[2] / Math.PI) * Math.PI];
  const k = landed ? ss(t1, t1 + 0.32, tt) : 0;
  return { pos: [x, y, z], rot: [lerp(tum[0], rest[0], k), lerp(tum[1], rest[1], k), lerp(tum[2], rest[2], k)] };
};

const planeMat = () => memo("usb:plane:mat", () => new THREE.MeshStandardMaterial({ color: "#0a0e18", roughness: 0.2, metalness: 0.55 }));
const flashTex = () => canvasTex("usbFlashSprite", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 4, 128, 128, 126);
  gr.addColorStop(0, "rgba(255,250,225,1)"); gr.addColorStop(0.22, "rgba(255,225,150,0.75)"); gr.addColorStop(0.6, "rgba(255,170,60,0.22)"); gr.addColorStop(1, "rgba(255,140,30,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const flashMat = () => memo("usb:flash:mat2", () => new THREE.MeshBasicMaterial({ map: flashTex(), transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: true }));

export const BurstScene: React.FC<{ f: number; flash?: boolean }> = ({ f, flash = true }) => {
  const t = (f - BURST_T0) / 30, bursting = f >= BURST_T0;
  const g = coinGeo(), m = coinMats();
  const fm = flashMat(), fr = f - BURST_T0;
  const buildup = ss(BURST_T0 - 14, BURST_T0, f);
  fm.opacity = flash && fr >= 0 && fr < 9 ? (1 - fr / 9) ** 1.5 : 0;
  const fs = 0.9 + 2.6 * gl5(0, 8, fr);
  const turn = key1(f, [[600, 0.34], [BURST_T0, -0.1]], gl5);
  return (
    <>
      <Backdrop color="#04060b" fog={["#04060b", 5.5, 15]} />
      <hemisphereLight args={["#7f95c8", "#0a0c14", 0.7]} />
      <pointLight position={[0.6, 2.4, 1.6]} color="#ffe2a8" intensity={11 + 10 * buildup} distance={9} decay={1.5} />
      <pointLight position={[-2.2, 1.0, -1.4]} color="#5a86ff" intensity={6} distance={7} decay={1.6} />
      <pointLight position={[0.2, 0.5, 0.2]} color="#ffb830" intensity={flash && fr >= 0 ? 26 * (1 - clamp01(fr / 12)) : 0} distance={5} decay={1.7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={planeMat()} layers={NOINK} receiveShadow><planeGeometry args={[60, 60]} /></mesh>
      {!bursting ? (
        <group position={[0, BIG_Y + 0.012 * Math.sin(f * 0.06), 0]} rotation={[0, turn, 0.03 * Math.sin(f * 0.045)]} scale={1 + 0.1 * buildup}>
          <GoldCoin rotation={[Math.PI / 2, 0, 0]} scale={BIG_D} />
        </group>
      ) : null}
      {flash && fr >= -1 && fr < 9 ? <mesh position={[0, BIG_Y, 0.45]} scale={fs} material={fm} layers={NOINK} renderOrder={5}><planeGeometry args={[1, 1]} /></mesh> : null}
      <Inst geo={g} mat={m.all} count={N_BURST} cast fill={(im) => {
        const P = pieces();
        for (let i = 0; i < N_BURST; i++) {
          if (!bursting) { setInst(im, i, [0, -5, 0], [0, 0, 0], 0); continue; }
          const q = P[i], fl = flight(q, t);
          // the coin starts as a part of the big one: it grows from nothing in the first 2 frames
          setInst(im, i, fl.pos, fl.rot, q.d * Math.min(1, (fr + 1) / 2));
        }
      }} />
    </>
  );
};

// ---------------------------------------------------------------- the grid of boxes
const NX = 12, NZ = 20, SP = 0.36, NB = NX * NZ;
export const GRID_T0 = 757, SWAP_T = 805;
const PAL = ["#2f7bff", "#18d98d", "#9a52ff", "#1ec9ff", "#4a8cff", "#2fe0a0"];
const boxes = () => memo("usb:grid:boxes", () => {
  const r = rng(53), out: { x: number; z: number; tf: number; c: THREE.Color; cx: number; w: number }[] = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x = (i - (NX - 1) / 2) * SP, z = (j - (NZ - 1) / 2) * SP;
    const tf = GRID_T0 + 7 + 38 * Math.pow(r(), 0.85);
    const w = clamp01(((z + (NZ * SP) / 2) / (NZ * SP)) * 0.82 + ((x + (NX * SP) / 2) / (NX * SP)) * 0.18);
    out.push({ x, z, tf, c: new THREE.Color(PAL[Math.floor(r() * PAL.length)]), cx: i, w });
  }
  return out;
});
const bodyGeo = () => memo("usb:grid:body", () => new THREE.BoxGeometry(0.25, 0.2, 0.25));
const plateGeo = () => memo("usb:grid:plate", () => new THREE.BoxGeometry(0.19, 0.022, 0.19));
const bodyMat = () => memo("usb:grid:bodyMat", () => new THREE.MeshStandardMaterial({ color: "#19223a", roughness: 0.42, metalness: 0.5 }));
const GOLD = new THREE.Color("#ffb21c");
const _c = new THREE.Color();

export const BoxScene: React.FC<{ f: number }> = ({ f }) => {
  const B = boxes(), g = coinGeo(), m = coinMats();
  const FALL = 11;
  return (
    <>
      <Backdrop color="#04060b" fog={["#04060b", 9, 22]} />
      <hemisphereLight args={["#7f95c8", "#0a0c14", 0.9]} />
      <pointLight position={[0, 6.5, 2.5]} color="#cfdcff" intensity={30} distance={16} decay={1.4} />
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={planeMat()} layers={NOINK}><planeGeometry args={[60, 60]} /></mesh>
      {/* bodies (lit, they hop as the wave passes) */}
      <Inst geo={bodyGeo()} mat={bodyMat()} count={NB} cast fill={(im) => {
        for (let i = 0; i < NB; i++) {
          const b = B[i], fr = SWAP_T + 34 * b.w, p = ss(fr - 4, fr + 6, f) * (1 - ss(fr + 6, fr + 14, f));
          setInst(im, i, [b.x, 0.1 + 0.07 * Math.sin(Math.PI * clamp01((f - (fr - 4)) / 10)), b.z]);
          setInstColor(im, i, "#ffffff", 1 + 0.0 * p);
        }
      }} />
      {/* glowing plates on the boxes */}
      <Inst geo={plateGeo()} mat={glowWhite()} count={NB} fill={(im) => {
        for (let i = 0; i < NB; i++) {
          const b = B[i], fr = SWAP_T + 34 * b.w;
          const hop = 0.07 * Math.sin(Math.PI * clamp01((f - (fr - 4)) / 10));
          const fl = ss(fr - 3, fr + 5, f);                       // 0 -> 1: the flip
          const filled = f >= b.tf;
          const pulse = filled ? 1 + 2.4 * Math.exp(-(f - b.tf) / 4) : 0;
          const swapped = fl > 0.5;
          const base = swapped ? _c.copy(b.c) : _c.copy(GOLD);
          const flashW = Math.sin(Math.PI * clamp01((f - (fr - 3)) / 8));           // a white flash at the wave front
          const k = (filled ? 1.7 + 0.5 * pulse : 0.07) * (1 - 0.3 * flashW) + 2.6 * flashW * (filled ? 1 : 0);
          setInst(im, i, [b.x, 0.211 + hop, b.z], [Math.PI * fl, 0, 0], [1, Math.max(0.12, Math.abs(Math.cos(Math.PI * fl))), 1]);
          setInstColor(im, i, base.lerp(new THREE.Color("#ffffff"), Math.min(0.85, flashW * 0.9)), k);
        }
      }} />
      {/* the coins that rain in */}
      <Inst geo={g} mat={m.all} count={NB} fill={(im) => {
        for (let i = 0; i < NB; i++) {
          const b = B[i], u = (f - (b.tf - FALL)) / FALL;
          if (u < 0 || u >= 1) { setInst(im, i, [b.x, -9, b.z], [0, 0, 0], 0); continue; }
          const y = lerp(7.5, 0.25, u * u);
          setInst(im, i, [b.x, y, b.z], [0.5 + u * 4 * (1 + (i % 3)), i, 0.3], 0.16 * (u > 0.9 ? 1 - (u - 0.9) * 10 : 1));
        }
      }} />
    </>
  );
};
