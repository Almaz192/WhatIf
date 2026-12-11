// What If 07 "Black Hole": agent B's shots, s7 + s8 + s9 (frames 1207-1861, hard cuts only).
//  B1 [s7, B2)        "Now the center isn't just a place anymore"  you float inside: every thread of light runs to one dark point
//  B2 [B2, B3)        "It's your future"  wide side view: you tiny, the threads straighten and all aim at the point, a wave of light runs in
//  B3 [B3, s8)        "turning back is as impossible as going back to yesterday"  you turn round, swim away: the point swings round and is ahead again
//  B4 [s8, B5)        "You have about thirty seconds left"  close on the face, the funnel mirrored in the visor, the lamps breathe
//  B5 [B5, B6)        "Nobody knows what's at the center"  your profile, the dark point big ahead, the darkness in it swirls
//  B6 [B6, s9)        "a spinning black hole could be a door to another time"  the funnel winds up and turns, the point opens, light floods you
//  B7 [s9, B8)        "Back on the ship, your crew never sees you fall in"  through the round window from outside: two faces, hands on the glass
//  B8 [B8, B9)        "To them, you slow down at the edge"  their view: you at the edge of the ball, slower and slower, frozen
//  B9 [B9, s10)       "turn red, and fade away"  the captain's face beside the window: you go red and fade to nothing
import React from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import type { Shot } from "../../engine/Stage";
import { You } from "../../cast/You";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { HoleLights, HoleSky, HOLE_GRADE, dirFrom } from "../../world/hole/sky";
import { HeroSuit, HeroSuitProps } from "../../world/hole/suit";
import { InsideSky, VisorShade, VisorStream } from "../../world/hole/inside";
import { Cabin, CabinLights } from "../../world/hole/cabin";
import { SHIP, Ship } from "../../world/hole/ship";
import { CREW1, CREW1_SEED, CREW2, CREW2_SEED } from "./crew";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** smoother ease (zero acceleration at both ends) */
const gl5 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
/** a move with soft ends and an even middle (peak speed only 1.33 x the mean): for big sweeps of the background */
const even = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))), k = 0.25, v = 1 / (1 - k), I = (u: number) => v * k * (u * u * u - (u * u * u * u) / 2);
  return t < k ? I(t / k) : t > 1 - k ? 1 - I((1 - t) / k) : v * k / 2 + v * (t - k); };
/** expression switches, each on a blink (both eyes), plus extra plain blinks; `blink` is always set (no random blinks) */
const exprs = (f: number, list: [number, ExprName][], blinks: number[] = []): { expr: ExprName; blink: number } => {
  let e = list[0][1], b = 0;
  for (let i = 1; i < list.length; i++) { const [at, x] = list[i]; if (f >= at) e = x; if (Math.abs(f - at) < 3) b = Math.max(b, 1 - Math.abs(f - at) / 3); }
  for (const c of blinks) { const d = Math.abs(f - c); if (d < 2.5) b = Math.max(b, 1 - d / 2.5); }
  return { expr: e, blink: b };
};

// ---------------------------------------------------------------- the beats
const S7 = SEG.s7, S8 = SEG.s8, S9 = SEG.s9, S10 = SEG.s10;
const B8 = W.fallIn + 12, B9 = W.edge2 + 17;
const B2 = W.future - 12, B3 = W.turning + 1, B5 = W.nobody - 2, B6 = W.scientists2 - 1;

// ---------------------------------------------------------------- the body in zero-g: pivots about the pelvis
const PELVIS = 0.86;
type BodyProps = Omit<HeroSuitProps, "position" | "rotationY"> & { at: V3; rot?: V3; stream?: { amount: number; at: [number, number]; rot?: number; color?: string } };
/** at = world position of the pelvis; rot = [pitch, yaw, roll] degrees (yaw first; yaw 0 = facing +z, the camera; -90 = facing screen left) */
const Body: React.FC<BodyProps> = ({ at, rot = [0, 0, 0], stream, ...p }) => (
  <group position={at} rotation={new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")}>
    <HeroSuit {...p} position={[0, -PELVIS, 0]} />
    {stream ? <VisorStream {...p} position={[0, -PELVIS, 0]} amount={stream.amount} at={stream.at} rot={stream.rot} color={stream.color} /> : null}
  </group>
);

// ---------------------------------------------------------------- poses
/** floating with the arms opening to both sides: "where am I?" */
const OPEN: PoseDef = {
  pelvis: [4, 0, 0], spine: [2, 0, 0], neck: [-2, 0, 0], head: [-2, 0, 0],
  shL: [-34, 0, 52], elL: -46, haL: [0, 30, 0], shR: [-30, 0, -48], elR: -52, haR: [0, -30, 0],
  hipL: [-26, 0, 8], knL: 42, ftL: 18, hipR: [-14, 0, -7], knR: 56, ftR: 22,
};
/** breaststroke with a frog kick; u = strokes (1 = one full stroke) */
const swim = (u: number): PoseDef => {
  const p = ((u % 1) + 1) % 1, pull = ss(0.28, 0.72, p) * (1 - ss(0.74, 1.0, p)), wide = Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.2) / 0.55)));
  const kick = Math.sin(2 * Math.PI * (p + 0.1));
  const hand = (s: number): V3 => [s * (0.3 + 0.34 * wide), 1.5 - 0.5 * pull, 0.5 - 0.14 * wide - 0.1 * pull];
  return {
    pelvis: [6, 0, 0], spine: [4, 0, 0], neck: [-12, 0, 0], head: [-14, 0, 0],
    ikL: { hand: hand(1), pole: [0.9, 1.2, -0.1], rot: [-30, 0, 20 * wide] }, ikR: { hand: hand(-1), pole: [-0.9, 1.2, -0.1], rot: [-30, 0, -20 * wide] },
    hipL: [-14 - 22 * kick, 0, 12], knL: 34 + 26 * kick, ftL: 34, hipR: [-14 - 22 * kick, 0, -12], knR: 34 + 26 * kick, ftR: 34,
  };
};
/** giving up: everything hangs */
const SLUMP: PoseDef = {
  pelvis: [6, 0, 0], spine: [10, 0, 0], neck: [6, 0, 0], head: [2, 0, 0],
  shL: [-12, 0, 14], elL: -20, haL: [10, 0, 0], shR: [-8, 0, -14], elR: -24, haR: [10, 0, 0],
  hipL: [-30, 0, 6], knL: 50, ftL: 28, hipR: [-20, 0, -6], knR: 60, ftR: 30,
};

// ================================================================ B1: one dark point
const B1 = ({ f }: { f: number }) => {
  const t = f / 30, u = (f - S7) / (B2 - S7);
  const at: V3 = [-0.16 + 0.05 * u, 0.0 + 0.02 * Math.sin(t * 0.9), 0];
  const turn = gl5(S7 + 22, S7 + 52, f);
  return (
    <>
      <InsideSky dir={dirFrom(4.2, 7.2)} size={1.35} order={0.15 + 0.2 * u} twist={0.14} rot={0.05 * u} t={t} />
      <HoleLights target={at} keyI={2.9} keyColor="#f3ecff" key_={[0.35, 0.6, 0.75]} />
      <Body at={at} rot={[2, lerp(-6, 24, turn), 5 - 4 * u]} t={t} pose={["float", { pose: OPEN, w: 0.35 + 0.55 * turn }]} {...exprs(f, [[0, "worried"], [S7 + 26, "wonder"]], [S7 + 8, S7 + 58])} look={[lerp(-4, 22, turn), lerp(0, 12, turn)]} lamp={0.6} />
    </>
  );
};

// ================================================================ B2: the future: everything aims at it
const B2s = ({ f }: { f: number }) => {
  const t = f / 30, u = (f - B2) / (B3 - B2);
  const aim = even(B2 + 1, B2 + 37, f);
  return (
    <>
      <InsideSky dir={dirFrom(3.6, 3.0)} size={2.3} order={lerp(0.1, 1, aim)} twist={lerp(0.34, 0.02, aim)} rot={lerp(-0.12, 0, aim)} t={t} pulse={lerp(-0.6, -5.2, ss(B2 + 6, B3 + 2, f))} gain={1.1} />
      <HoleLights target={[-0.9, 0, 0]} keyI={2.9} keyColor="#fff0de" key_={[0.75, 0.45, 0.6]} />
      <Body at={[-1.05 + 0.12 * u, -0.5 + 0.03 * u, 0]} rot={[10, 62, -4]} t={t} pose={["float", { pose: OPEN, w: 0.5 }]} {...exprs(f, [[0, "wonder"], [B2 + 24, "scared"]])} look={[6, 6]} lamp={0.7} />
    </>
  );
};

// ================================================================ B3: turn back -> it is ahead again
const B3s = ({ f }: { f: number }) => {
  const t = f / 30;
  const turn = gl5(B3 + 4, B3 + 24, f), swing = even(B3 + 12, B3 + 76, f), stop = ss(B3 + 60, B3 + 74, f), quit = ss(W.yesterday - 4, W.yesterday + 13, f);
  const go = ss(B3 + 16, B3 + 26, f) * (1 - stop);
  const side = lerp(1, -1, swing);
  const x = lerp(lerp(-0.42, -0.2, turn), 0.44, even(B3 + 6, B3 + 64, f));     // he swims, yet the point keeps in front of him
  const pitch = lerp(lerp(6, 34, go), 10, quit * (1 - go));
  const pose: PoseInput = ["float", { pose: swim((f - B3 - 18) / 30), w: go }, { pose: SLUMP, w: quit }];
  return (
    <>
      <InsideSky dir={dirFrom(5.4 * side, 3.6 + 4.6 * Math.sin(Math.PI * swing))} size={1.7} order={0.85} twist={0.05 + 0.16 * Math.sin(Math.PI * swing)} t={t} />
      <HoleLights target={[x, 0, 0]} keyI={2.9} keyColor="#fff0e2" key_={[0.7 * side, 0.5, 0.65]} />
      <Body at={[x, -0.12 + 0.05 * go - 0.06 * quit, 0]} rot={[pitch, lerp(lerp(52, -54, turn), -32, quit), 4 * side]} t={t} pose={pose} jet={go}
        {...exprs(f, [[0, "scared"], [B3 + 8, "determined"], [B3 + 57, "alarm"], [W.yesterday - 4, "sad"]])} look={[0, lerp(lerp(0, 10, go), 3, quit)]} lamp={0.7} />
    </>
  );
};

// ================================================================ B4: thirty seconds
const B4s = ({ f }: { f: number }) => {
  const t = f / 30, u = (f - S8) / (B5 - S8);
  const lamp = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (f - S8) / 30 - 0.6));
  return (
    <>
      <InsideSky dir={dirFrom(-15, 3)} size={1.6} order={0.6} twist={0.16} t={t} gain={0.85} />
      <HoleLights target={[0, 0.5, 0]} keyI={2.8} keyColor="#ffeedd" key_={[-0.6, 0.5, 0.7]} />
      <Body at={[0, 0.01 * Math.sin(t * 1.1), 0]} rot={[3, -8, 2]} t={t} pose="float" {...exprs(f, [[0, "worried"], [W.seconds + 2, "scared"]], [S8 + 10, W.left + 5])} look={[lerp(-3, -8, gl5(S8 + 26, S8 + 46, f)), lerp(0, 4, u)]} lamp={lamp}
        stream={{ amount: 0.55, at: [0.24 + 0.02 * u, 0.74], rot: 0.12 * u }} />
    </>
  );
};

// ================================================================ B5: nobody knows
const B5s = ({ f }: { f: number }) => {
  const t = f / 30, u = (f - B5) / (B6 - B5);
  return (
    <>
      <InsideSky dir={dirFrom(-4.2, 3.0)} size={lerp(3.4, 4.1, u)} order={0.75} twist={0.2} rot={0.04 * u} t={t} />
      <HoleLights target={[0.3, 0.5, 0]} keyI={2.8} keyColor="#ffe8cf" key_={[-0.85, 0.35, 0.5]} />
      <Body at={[0.36, -0.02 + 0.01 * Math.sin(t), 0]} rot={[2, -58, -2]} t={t} pose="float" {...exprs(f, [[0, "scared"]], [B5 + 16, B5 + 47])} look={[lerp(2, -4, u), lerp(2, 5, u)]} lamp={0.6}
        stream={{ amount: 0.5, at: [0.12, 0.62], rot: 0.05 * u }} />
    </>
  );
};

// ================================================================ B6: the door
const B6s = ({ f }: { f: number }) => {
  const t = f / 30;
  const spinV = (x: number) => { const a = W.spinning - 4, b = W.spinning + 40, r = 0.014; if (x <= a) return 0; if (x >= b) return r * ((b - a) / 2 + (x - b)); const q = (x - a) / (b - a); return r * (b - a) * (q * q * q - q * q * q * q / 2); };
  const rot = spinV(f), wind = gl5(W.spinning - 8, S9 - 4, f);
  const open = gl5(W.door - 14, W.door + 14, f), grow = gl5(W.door - 14, S9 + 6, f);
  const lit = open, arm = gl5(W.door - 2, W.door + 24, f);
  const REACH: PoseDef = { ikL: { hand: [0.46, 1.02, 0.3], pole: [0.9, 0.7, -0.1], rot: [-60, 0, 10] }, ikR: { hand: [-0.4, 1.46, 0.42], pole: [-0.9, 0.9, 0], rot: [-70, 0, -10] } };
  return (
    <>
      <InsideSky dir={dirFrom(-1.6, 4.6)} size={lerp(2.0, 2.4, ss(B6, W.spinning, f))} order={0.8} twist={lerp(0.1, 0.66, wind)} rot={-rot} t={t + 0.6 * wind} door={open} doorR={lerp(2.2, 10.5, grow)} gain={1 + 0.25 * lit} />
      <HoleLights target={[0.3, 0, 0]} keyI={lerp(2.8, 4.2, lit)} keyColor={lit > 0 ? `#${new THREE.Color("#ffe8cf").lerp(new THREE.Color("#ffeccb"), lit).getHexString()}` : "#ffe8cf"} key_={[-0.7, 0.5, 0.55]} fill={lerp(0.35, 1.2, lit)} />
      <Body at={[0.34 - 0.06 * wind, -0.62 + 0.04 * wind, 0]} rot={[lerp(4, -4, open), lerp(-52, -44, open), lerp(-2, 5, wind)]} t={t} pose={["float", { pose: REACH, w: arm, mask: "arms" }]}
        {...exprs(f, [[0, "scared"], [W.spinning + 4, "alarm"], [W.door + 2, "wonder"]], [B6 + 18])} look={[4, lerp(4, 14, wind)]} lamp={0.6 * (1 - lit)} light={{ tint: lerp(0.25, 0.5, lit) }} />
    </>
  );
};
/** the light of the door fills the picture (a warm radial flood, DOM on top of the shot; smooth) */
const Flood: React.FC<{ f: number }> = ({ f }) => {
  const a = gl5(W.time - 3, S9 + 1, f);
  if (a <= 0) return null;
  const r = 20 + 130 * a;
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 43% 32%, rgba(255,247,226,${Math.min(1, a * 1.25)}) 0%, rgba(255,240,205,${Math.min(0.97, a * 1.05)}) ${r * 0.45}%, rgba(255,226,170,${a * a * 0.95}) ${r}%)` }} />;
};

// ================================================================ B7-B9: the ship (everything in SHIP SPACE: the window faces +z)
const WC = SHIP.window.center, GZ = SHIP.window.glassZ;
const GLASS = 0.62;                                         // person space: the glass in front of a crew member at the window
/** both palms on the glass (the captain), one palm + one hand at the chest (the engineer) */
const PALMS: PoseDef = {
  pelvis: [6, 0, 0], spine: [8, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0], hipL: [-8, 0, 4], knL: 16, hipR: [-6, 0, -4], knR: 14,
  ikL: { hand: [0.22, 1.24, GLASS - 0.07], pole: [0.5, 0.1, 0.1], rot: [-85, -90, 0] }, ikR: { hand: [-0.21, 1.28, GLASS - 0.07], pole: [-0.5, 0.1, 0.1], rot: [-85, 90, 0] },
};
const ONEPALM: PoseDef = {
  pelvis: [6, 0, 0], spine: [7, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0], hipL: [-8, 0, 4], knL: 14, hipR: [-6, 0, -4], knR: 16,
  ikL: { hand: [0.2, 1.24, GLASS - 0.07], pole: [0.5, 0.1, 0.1], rot: [-85, -90, 0] }, ikR: { hand: [-0.1, 1.04, 0.26], pole: [-0.7, 0.8, 0.0], rot: [-30, 40, 0] },
};
const B7s = ({ f }: { f: number }) => {
  const t = f / 30;
  const h1 = ss(W.crew - 12, W.crew, f), h2 = ss(W.never - 6, W.never + 8, f);
  return (
    <>
      <HoleSky dir={[0.1, 0.15, 1]} size={10} stars={0.7} env={false} />
      <HoleLights key_={[-0.8, 0.45, 0.5]} keyColor="#ffe6c8" keyI={1.5} fill={0.25} rimI={0.6} rim={[0.8, 0.1, 1]} target={[0, 0, 1]} shadows={false} />
      <Ship glow={0.5} cabin={0.5} crew={<>
        <You spec={CREW1} seed={CREW1_SEED} position={[-0.27, -1.36, 0.84]} rotationY={5} t={t} pose={["stand", { pose: PALMS, w: h1 }]} {...exprs(f, [[0, "worried"], [W.crew - 4, "gasp"], [W.fallIn - 2, "scared"]], [S9 + 12, W.never + 6])} look={[4, 0]} />
        <You spec={CREW2} seed={CREW2_SEED} position={[0.33, -1.42, 0.8]} rotationY={-9} t={t + 1.3} pose={["stand", { pose: ONEPALM, w: h2 }]} {...exprs(f, [[0, "curious"], [W.never - 2, "panic"]], [S9 + 20, W.fallIn + 4])} look={[lerp(-16, -2, ss(W.crew - 8, W.crew + 8, f)), 2]} />
      </>} />
    </>
  );
};

/** your fall toward the ball as the crew sees it: slower and slower, frozen at "edge" (0 = start, 1 = the edge) */
const FREEZE = W.edge2 + 2;
const fallU = (f: number) => { const q = Math.min(1, Math.max(0, (f - (B8 - 6)) / (FREEZE - B8 + 6))); return 1 - Math.pow(1 - q, 2.3); };
/** his own clock also slows to a stop (seconds) */
const slowT = (f: number) => 46 + 1.55 * fallU(f);
const HOLE_DIR: V3 = dirTo(3.2, -1.2);
/** direction out of the window (+z): yaw + = screen right for a camera that looks out (+z), pitch + = up */
function dirTo(yaw: number, pitch: number): V3 { return [-Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R)]; }
const YouOut: React.FC<{ f: number; at: V3; scale?: number; yaw?: number }> = ({ f, at, scale = 1, yaw = 180 }) => {
  const u = fallU(f), red = gl5(W.turnRed - 2, W.red + 10, f), fade = gl5(W.fade - 4, W.away + 12, f);
  if (fade >= 1) return null;
  const who = { position: [0, -PELVIS * scale, 0] as V3, scale, pose: ["float", { pose: OUTREACH, w: 0.85 }] as PoseInput, t: slowT(f), look: [0, 6] as [number, number], ...exprs(f, [[0, "scared"]]) };
  return (
    <group scale={1} position={at} rotation={new THREE.Euler(lerp(-10, 8, u) * D2R, (yaw + lerp(-24, 10, u)) * D2R, lerp(-18, 10, u) * D2R, "YXZ")}>
      <HeroSuit {...who} redden={red} dim={fade} light={{ gain: 1 - fade, tint: 0.25 }} shadows={false} />
      <VisorShade {...who} red={red} fade={fade} />
    </group>
  );
};
/** one arm stretched out toward the ship */
const OUTREACH: PoseDef = {
  pelvis: [4, 0, 0], spine: [4, 0, 0], neck: [-2, 0, 0], head: [-2, 0, 0], 
  ikL: { hand: [0.46, 1.02, 0.26], pole: [0.9, 0.8, -0.2], rot: [-30, 0, 10] }, ikR: { hand: [-0.36, 1.72, 0.3], pole: [-0.9, 1.1, -0.1], rot: [-40, 0, 0] },
  hipL: [-30, 0, 12], knL: 46, ftL: 18, hipR: [-8, 0, -10], knR: 50, ftR: 22,
};
const B8s = ({ f }: { f: number }) => {
  const u = fallU(f);
  return (
    <>
      <HoleSky dir={HOLE_DIR} size={6.6} stars={0.8} />
      <CabinLights ring={0.9} cabin={0.55} />
      <Cabin />
      <YouOut f={f} at={lerp3([1.25, 1.25, 6.4], [0.27, 0.76, 10.0], u)} />
    </>
  );
};
const B9s = ({ f }: { f: number }) => {
  const t = f / 30;
  return (
    <>
      <HoleSky dir={[0.498, 0.078, 0.863]} size={5.3} stars={0.8} />
      <CabinLights dir={[-0.75, 0.3, 0.1]} ring={1} cabin={0.5} />
      <Cabin />
      <YouOut f={f} at={[5.45, 1.2, 10.6]} yaw={208} />
      <You spec={CREW1} seed={CREW1_SEED} position={[0.16, -1.46, 0.6]} rotationY={-80} t={t} pose="stand" {...exprs(f, [[0, "worried"], [W.fade + 2, "sad"]], [B9 + 12])} look={[-2, lerp(5, -3, ss(W.away, S10, f))]} />
    </>
  );
};

// ================================================================ the shots
type CamKeys = Shot["cam"];
/** one slow continuous move over the whole shot */
const slow = (a: number, b: number, p0: V3, l0: V3, p1: V3, l1: V3, fov0 = 40, fov1 = fov0): CamKeys => [
  { f: a, pos: p0, look: l0, fov: fov0 },
  { f: a, dur: b - a, pos: p1, look: l1, fov: fov1 },
];
const base = { look: "day" as const, grade: HOLE_GRADE, ink: false, bloom: 0.15 };

export const shotsB = (): Shot[] => [
  { ...base, id: "B1-inside", from: S7, to: B2, cam: slow(S7, B2, [0, 0.35, 3.6], [0, 0.22, 0], [0.02, 0.36, 3.2], [0.02, 0.24, 0]), scene: ({ f }) => <B1 f={f} /> },
  { ...base, id: "B2-future", from: B2, to: B3, cam: slow(B2, B3, [0, 0.1, 8.2], [0, 0.1, 0], [0.0, 0.12, 7.7], [0, 0.12, 0]), scene: ({ f }) => <B2s f={f} /> },
  { ...base, id: "B3-turnback", from: B3, to: S8, cam: slow(B3, S8, [0, 0.1, 5.5], [0, 0.1, 0], [0, 0.12, 5.1], [0, 0.12, 0]), scene: ({ f }) => <B3s f={f} /> },
  { ...base, id: "B4-thirty", from: S8, to: B5, cam: slow(S8, B5, [-0.14, 0.72, 1.95], [-0.015, 0.68, 0], [-0.12, 0.71, 1.68], [-0.02, 0.68, 0]), scene: ({ f }) => <B4s f={f} /> },
  { ...base, id: "B5-nobody", from: B5, to: B6, cam: slow(B5, B6, [0, 0.6, 2.0], [0, 0.6, 0], [0.02, 0.6, 1.85], [0.02, 0.6, 0]), scene: ({ f }) => <B5s f={f} /> },
  { ...base, id: "B6-door", from: B6, to: S9, bloom: (f) => 0.15 + 0.3 * gl5(W.door - 14, W.door + 14, f), cam: slow(B6, S9, [0, 0.0, 4.2], [0, 0.0, 0], [0.02, 0.1, 3.5], [0.02, 0.1, 0]), scene: ({ f }) => <B6s f={f} />, overlay: ({ f }) => <Flood f={f} /> },
  { ...base, id: "B7-crew", from: S9, to: B8, cam: slow(S9, B8, [0.12, 0.14, 4.75], [0.02, 0.08, 1.4], [0.06, 0.1, 4.3], [0.02, 0.08, 1.4], 36), dof: { blur: 3, focus: [0, 0.1, 1.3] }, scene: ({ f }) => <B7s f={f} /> },
  { ...base, id: "B8-slow", from: B8, to: B9, cam: slow(B8, B9, [0, 0.12, -1.3], [0, 0.12, 1.5], [0, 0.11, -1.05], [0, 0.11, 1.5], 52), dof: { blur: 0 }, scene: ({ f }) => <B8s f={f} /> },
  { ...base, id: "B9-fade", from: B9, to: S10, cam: slow(B9, S10, [-1.2, 0.14, -0.72], [0.12, 0.17, 1.1], [-1.13, 0.14, -0.62], [0.12, 0.17, 1.1], 52), dof: { blur: 0 }, scene: ({ f }) => <B9s f={f} /> },
];
