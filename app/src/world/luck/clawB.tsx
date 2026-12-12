// What If 08 "Infinite Luck" (agent B): s11b (1222-1262) "Every shot goes in": a claw machine in an arcade. The cabinet (glass box
// on a solid base, a lit header with the word PRIZES) stands front-on to the lens; the claw picks the yellow bear on its own and
// carries it to the chute at the right; the bear drops into the chute and comes out of the side flap straight into the cupped
// hands of the hero, who stands at the right side of the machine in profile. Behind, other machines glow; the friend plays at
// one of them (his grey hoodie and orange backpack to the lens), out of focus. Coordinates: metres, the machine at the origin,
// the front toward +z, floor y = 0.
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { YouProps } from "../../cast/You";
import { POSES } from "../../cast/rig";
import type { IK, PoseDef } from "../../cast/rig";
import { Kid, kidPlaced, HERO, FRIEND, mute } from "../../videos/luck/cast";
import { Parts, V3, box, rbox, cyl, std, canvasTex, StaticParts } from "../sleep/nightsKit";
import { memo, rng } from "../util";
import { blinkList, exprs, gl5, ikW, lerp, lerp3, ss, FriendKid } from "./kitB";

export const CL_LIGHT = { gain: 1.0, tint: 0.45 };
const HK = HERO.height ?? 1, FK = FRIEND.height ?? 1;
const FRIEND_SPEC = mute(FRIEND, 0.1);
export const CT = { start: 1222, down: 1226, grab: 1234, up: 1240, over: 1247, open: 1250, drop: 1250, hidden: 1254, out: 1258 };
const HERO_AT: V3 = [0.98, 0, 0.1];            // right of the machine, facing -x
const FLAP: V3 = [0.5, 0.82, 0.12];           // the side flap (the bear comes out here)
const BEAR_AT: V3 = [-0.12, 1.06, 0.0];       // where the bear sits
const CHUTE: V3 = [0.3, 1.0, 0.0];

const carpet = () => canvasTex("luck:carpet", 256, 256, (g) => {
  const r = rng(5);
  g.fillStyle = "#1c1636"; g.fillRect(0, 0, 256, 256);
  const cols = ["#ff4fa8", "#3fd0ff", "#ffd23a", "#7a5cff"];
  for (let i = 0; i < 40; i++) { g.fillStyle = cols[i % 4]; g.globalAlpha = 0.55; const x = r() * 256, y = r() * 256; g.beginPath(); g.arc(x, y, 3 + r() * 5, 0, 7); g.fill(); g.fillRect(x, y, 12, 3); }
  g.globalAlpha = 1;
}, [4, 4]);
const headerTex = () => canvasTex("luck:prizes", 512, 96, (g) => {
  g.fillStyle = "#2a1a5a"; g.fillRect(0, 0, 512, 96);
  g.fillStyle = "#ffd23a"; g.font = "900 70px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PRIZES", 256, 52);
  g.strokeStyle = "#ff4fa8"; g.lineWidth = 6; g.strokeRect(6, 6, 500, 84);
}, [1, 1]);

/** a plush toy (rounded body + head + ears) as merged parts of one colour key */
const plush = (P: Parts, key: string, c: V3, s: number, yaw: number) => {
  rbox(P, key, [c[0], c[1] + 0.09 * s, c[2]], [0.16 * s, 0.17 * s, 0.14 * s], 0.06 * s, yaw);
  rbox(P, key, [c[0], c[1] + 0.22 * s, c[2]], [0.13 * s, 0.12 * s, 0.12 * s], 0.05 * s, yaw);
  for (const sx of [-1, 1]) rbox(P, key, [c[0] + Math.cos(yaw) * sx * 0.05 * s, c[1] + 0.29 * s, c[2] - Math.sin(yaw) * sx * 0.05 * s], [0.045 * s, 0.045 * s, 0.035 * s], 0.017 * s, yaw);
};
const TOY_KEYS = ["t1", "t2", "t3", "t4", "t5"];
const machineParts = (): Parts => {
  const P: Parts = {}, w = 0.45, d = 0.4;
  box(P, "base", [-w, w], [0.0, 0.95], [-d, d]);
  box(P, "baseTrim", [-w - 0.02, w + 0.02], [0.93, 0.97], [-d - 0.02, d + 0.02]);
  box(P, "panel", [-w + 0.05, w - 0.05], [0.55, 0.9], [d, d + 0.012]);                           // front control panel
  box(P, "frame", [-w, w], [1.82, 1.92], [-d, d]);                                               // header body
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(P, "frame", [sx * w - 0.025, sx * w + 0.025], [0.97, 1.82], [sz * d - 0.025, sz * d + 0.025]);
  box(P, "floorIn", [-w + 0.02, w - 0.02], [0.95, 1.0], [-d + 0.02, d - 0.02]);                  // the toy floor
  // the chute hole (dark) at the right-front of the toy floor and the flap on the right side wall
  box(P, "hole", [0.2, 0.4], [0.99, 1.0], [-0.1, 0.1]);
  box(P, "flapFrame", [w, w + 0.03], [0.62, 0.92], [0.0, 0.26]);
  // the toys
  const r = rng(11);
  for (let i = 0; i < 26; i++) {
    const x = -0.38 + r() * 0.5, z = -0.32 + r() * 0.64, y = 1.0 + 0.1 * (r() < 0.35 ? 1 : 0);
    if (Math.hypot(x - BEAR_AT[0], z - BEAR_AT[2]) < 0.14) continue;
    plush(P, TOY_KEYS[i % 5], [x, y, z], 0.8 + r() * 0.4, r() * 6);
  }
  // the gantry rail
  box(P, "rail", [-w + 0.03, w - 0.03], [1.78, 1.8], [-0.01, 0.01]);
  return P;
};
const mats = () => memo("luck:claw:mats", () => ({
  base: std("#5a3fb8", 0.5), baseTrim: std("#ffd23a", 0.4), panel: std("#1c1c2a", 0.5), frame: std("#d9d4e6", 0.4, 0.5), floorIn: std("#2a2250", 0.9), hole: std("#07070b", 1), flapFrame: std("#ffd23a", 0.4),
  t1: std("#ff6a8a", 0.95), t2: std("#4fd0e8", 0.95), t3: std("#9a7aff", 0.95), t4: std("#7ed36a", 0.95), t5: std("#ffa04a", 0.95), rail: std("#9aa2aa", 0.3, 0.8),
  glass: std("#cfe8f0", 0.05, 0.0, { transparent: true, opacity: 0.1, depthWrite: false }),
}) as Record<string, THREE.Material>);

export const clawState = (f: number) => {
  // x of the carriage, y of the claw tip, opening 0..1, whether it holds the bear
  const xGrab = BEAR_AT[0], xChute = CHUTE[0];
  const x = f < CT.down ? lerp(0.1, xGrab, gl5(CT.start, CT.down - 1, f)) : f < CT.up ? xGrab : f < CT.over ? lerp(xGrab, xChute, gl5(CT.up + 2, CT.over, f)) : xChute;
  const dive = f < CT.up ? gl5(CT.down, CT.grab - 1, f) : 1 - gl5(CT.up - 4, CT.up + 4, f);
  const tipY = lerp(1.62, BEAR_AT[1] + 0.3, f < CT.up - 2 ? gl5(CT.down, CT.grab - 1, f) : 1 - 0) * (1 - 0) ;
  const y = f < CT.grab ? lerp(1.62, BEAR_AT[1] + 0.32, dive) : f < CT.over ? lerp(BEAR_AT[1] + 0.32, 1.62, gl5(CT.grab + 2, CT.up + 4, f)) : 1.62;
  void tipY;
  const open = f < CT.grab - 4 ? 1 : f < CT.grab ? 1 - ss(CT.grab - 4, CT.grab, f) : f < CT.open ? 0.0 : ss(CT.open, CT.open + 3, f);
  const holds = f >= CT.grab && f < CT.open + 1;
  return { x, y, open, holds };
};
export const bearAt = (f: number): { p: V3; vis: boolean; spin: number } => {
  const cs = clawState(f);
  if (f < CT.grab) return { p: BEAR_AT, vis: true, spin: 0 };
  if (f < CT.drop) return { p: [cs.x, cs.y - 0.3, 0], vis: true, spin: 0.2 * (f - CT.grab) * 0.2 };
  if (f < CT.hidden) { const u = (f - CT.drop) / (CT.hidden - CT.drop); return { p: [CHUTE[0], lerp(cs.y - 0.3, 1.0, u * u), 0], vis: true, spin: 0 }; }
  if (f < CT.out) return { p: [0.3, 0.8, 0.1], vis: false, spin: 0 };
  // slides out of the flap into his hands: from the flap to the cupped hands (hands rise a little as he takes it)
  const u = ss(CT.out, CT.out + 4, f);
  return { p: [lerp(0.45, 0.78, u), 0.82 + 0.05 * u, 0.12], vis: true, spin: 0 };
};
const Claw: React.FC<{ f: number }> = ({ f }) => {
  const s = clawState(f), M = React.useMemo(() => ({ m: std("#c9d0d8", 0.35, 0.8), dark: std("#2a2d33", 0.5, 0.6) }), []);
  const spread = 0.05 + 0.07 * s.open;
  return (
    <group position={[s.x, 0, 0]}>
      <mesh material={M.dark} position={[0, 1.79, 0]}><boxGeometry args={[0.1, 0.06, 0.1]} /></mesh>
      <mesh material={M.m} position={[0, (1.79 + s.y) / 2 + 0.1, 0]}><cylinderGeometry args={[0.008, 0.008, 1.79 - s.y - 0.1 + 0.2, 6]} /></mesh>
      <mesh material={M.dark} position={[0, s.y + 0.12, 0]}><cylinderGeometry args={[0.05, 0.05, 0.06, 12]} /></mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        return (
          <group key={i} position={[Math.cos(a) * 0.03, s.y + 0.1, Math.sin(a) * 0.03]} rotation={[0, -a, 0]}>
            <group rotation={[0, 0, -0.25 - 0.75 * s.open * 0.35 + 0.35 * (1 - s.open)]}>
              <mesh material={M.m} position={[0.0, -0.1, 0]}><cylinderGeometry args={[0.012, 0.012, 0.22, 6]} /></mesh>
              <group position={[0, -0.21, 0]} rotation={[0, 0, 0.9 - 0.4 * s.open]}><mesh material={M.m} position={[0, -0.04, 0]}><cylinderGeometry args={[0.009, 0.004, 0.1, 6]} /></mesh></group>
            </group>
          </group>
        );
      })}
      <mesh position={[0, s.y + 0.1, 0]} visible={false}><sphereGeometry args={[spread, 4, 4]} /></mesh>
    </group>
  );
};

const OtherMachines: React.FC = () => {
  const M = React.useMemo(() => ({ b: std("#241c48", 0.6), s1: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#3fd0ff", emissiveIntensity: 3.2 }), s2: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ff4fa8", emissiveIntensity: 3.2 }), s3: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffd23a", emissiveIntensity: 3 }) }), []);
  const spots: [number, number, number][] = [[-1.9, -1.8, 0.3], [-0.9, -2.0, 0], [0.3, -2.1, 0], [1.4, -2.0, -0.2], [2.5, -1.9, -0.4], [-3.0, -1.5, 0.5]];
  return (
    <>
      {spots.map(([x, z, yaw], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, yaw, 0]}>
          <mesh material={M.b} position={[0, 0.85, 0]}><boxGeometry args={[0.8, 1.7, 0.7]} /></mesh>
          <mesh material={M[["s1", "s2", "s3"][i % 3] as "s1"]} position={[0, 1.3, 0.355]}><planeGeometry args={[0.6, 0.42]} /></mesh>
          <mesh material={M.b} position={[0, 1.78, 0]}><boxGeometry args={[0.84, 0.24, 0.74]} /></mesh>
        </group>
      ))}
    </>
  );
};

export const FRIEND_ARCADE: V3 = [0.78, 0, -1.2];
export const ClawScene: React.FC<{ f: number }> = ({ f }) => {
  const M = React.useMemo(mats, []);
  const head = React.useMemo(() => new THREE.MeshStandardMaterial({ map: headerTex(), emissive: "#ffffff", emissiveMap: headerTex(), emissiveIntensity: 1.6 }), []);
  const floor = React.useMemo(() => new THREE.MeshStandardMaterial({ map: carpet(), roughness: 0.95 }), []);
  const wall = React.useMemo(() => new THREE.MeshStandardMaterial({ color: "#150f2c", roughness: 0.95 }), []);
  const bear = bearAt(f);
  const bm = React.useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffd24a", roughness: 0.95 }), []);
  // hero: profile at the right, hands cupped at the flap, a quick surprise then a grin
  const fy = HERO_AT, hold = ss(CT.hidden - 4, CT.out + 2, f);
  const hw = (w: V3, pole: V3, rot: V3): IK => ikW(w, pole, fy, -90, HK, rot);
  const take = ss(CT.out - 1, CT.out + 5, f);
  const hero: Omit<YouProps, "seed"> = {
    pose: { pelvis: [2, 0, 0], spine: [6 + 6 * hold, 0, 0], neck: [4, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: f / 30, position: fy, rotationY: -90, light: CL_LIGHT,
    look: [lerp(0, 22, ss(CT.start, CT.start + 10, f)) * (1 - take) + 0, lerp(8, -14, hold), 0],
    reachL: hw([0.58, 0.86 + 0.06 * take, 0.2], [0.9, 1.1, 0.7], [-70, 0, 20]), reachR: hw([0.58, 0.86 + 0.06 * take, 0.04], [0.9, 1.1, -0.4], [-70, 0, -20]),
  };
  const e = exprs(f, [[CT.start, "wonder"], [CT.drop, "gasp"], [CT.out + 2, "smile"]], blinkList(CT.start, CT.out + 20, 56, 14));
  // the friend: at another machine (back to the lens), hands on the controls
  const fp: V3 = FRIEND_ARCADE;
  const fr: Omit<YouProps, "seed"> = { pose: { pelvis: [4, 0, 0], spine: [8, 0, 0], neck: [8, 0, 0], hipL: [0, 0, 2.5], hipR: [0, 0, -2.5] }, t: f / 30 + 3, position: fp, rotationY: 180 + 0, light: CL_LIGHT, spec: FRIEND_SPEC, look: [0, -4, 0],
    reachL: ikW([fp[0] + 0.2, 1.0, fp[2] - 0.45], [fp[0] + 0.5, 1.0, fp[2]], fp, 180, FK, [-60, 0, 0]), reachR: ikW([fp[0] - 0.2, 1.0 + 0.03 * Math.sin(f * 0.4), fp[2] - 0.45], [fp[0] - 0.5, 1.0, fp[2]], fp, 180, FK, [-60, 0, 0]) };
  void kidPlaced;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} material={floor}><planeGeometry args={[14, 12]} /></mesh>
      <mesh position={[0, 2, -3.1]} material={wall}><planeGeometry args={[14, 5]} /></mesh>
      <mesh position={[-3.2, 2, 0]} rotation={[0, Math.PI / 2, 0]} material={wall}><planeGeometry args={[12, 5]} /></mesh>
      <mesh position={[0, 3.6, -3.0]} material={new THREE.MeshBasicMaterial({ color: "#ff4fa8" })}><boxGeometry args={[9, 0.05, 0.05]} /></mesh>
      <StaticParts id="luckClaw" build={machineParts} mats={M} noCast={[]} />
      <mesh material={head} position={[0, 1.87, 0.402]}><planeGeometry args={[0.86, 0.14]} /></mesh>
      <mesh material={M.glass} position={[0, 1.4, 0.42]}><planeGeometry args={[0.9, 0.85]} /></mesh>
      <Claw f={f} />
      {bear.vis ? (
        <group position={bear.p} rotation={[0, bear.spin, 0]}>
          <mesh material={bm} position={[0, 0.0, 0]}><boxGeometry args={[0.15, 0.15, 0.12]} /></mesh>
          <mesh material={bm} position={[0, 0.12, 0]}><boxGeometry args={[0.12, 0.11, 0.1]} /></mesh>
          <mesh material={bm} position={[-0.05, 0.19, 0]}><boxGeometry args={[0.04, 0.04, 0.03]} /></mesh>
          <mesh material={bm} position={[0.05, 0.19, 0]}><boxGeometry args={[0.04, 0.04, 0.03]} /></mesh>
        </group>
      ) : null}
      <OtherMachines />
      <pointLight position={[0.0, 2.3, 1.4]} color="#ffb0e8" intensity={20} distance={7} decay={1.5} />
      <pointLight position={[1.8, 1.8, 1.0]} color="#8fd8ff" intensity={14} distance={6} decay={1.5} />
      <pointLight position={[-1.5, 2.4, 0.8]} color="#fff0d0" intensity={9} distance={6} decay={1.5} />
      <LookRig look="neon" background={false} sunWorld={[0.3, 0.8, 0.8]} target={[0.5, 1, 0]} shadowSize={4} keyColor="#ffe0f0" keyI={1.2} sky="#7a6cff" ground="#2a1a48" fillI={0.9} fog={["#150f2c", 8, 30]} envI={0.2} />
      <Kid who="hero" {...hero} expr={e.expr} blink={e.blink} />
      <FriendKid {...fr} expr="determined" blink={exprs(f, [[0, "determined"]], blinkList(CT.start, CT.out + 20, 66, 25)).blink} />
    </>
  );
};
void cyl; void lerp3;
