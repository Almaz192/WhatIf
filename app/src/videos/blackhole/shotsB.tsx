// What If 07 "Black Hole": s7 + the first half of s8, inside the hole (frames 1207-1471, hard cuts only); shotsE takes over at SEG.fall.
//  B1 [s7, B2)        "Now the center isn't just a place anymore"  you float inside: every thread of light runs to one dark point
//  B2 [B2, B3)        "It's your future"  wide side view: you tiny, the threads straighten and all aim at the point, a wave of light runs in
//  B3 [B3, s8)        "turning back is as impossible as going back to yesterday"  you turn round, swim away: the point swings round and is ahead again
//  B4 [s8, B5)        "You have about thirty seconds left"  close on the face, the funnel mirrored in the visor, the lamps breathe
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
const S7 = SEG.s7, S8 = SEG.s8;
const B2 = W.future - 12, B3 = W.turning + 1, B5 = SEG.fall;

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
  const turn = gl5(B3 + 4, B3 + 24, f), swing = even(B3 + 8, B3 + 90, f), stop = ss(B3 + 60, B3 + 74, f), quit = ss(W.yesterday - 4, W.yesterday + 13, f);
  const go = ss(B3 + 16, B3 + 26, f) * (1 - stop);
  const side = lerp(1, -1, swing);
  const x = lerp(lerp(-0.42, -0.2, turn), 0.44, even(B3 + 6, B3 + 64, f));     // he swims, yet the point keeps in front of him
  const pitch = lerp(lerp(6, 34, go), 10, quit * (1 - go));
  const pose: PoseInput = ["float", { pose: swim((f - B3 - 18) / 30), w: go }, { pose: SLUMP, w: quit }];
  return (
    <>
      <InsideSky dir={dirFrom(4.2 * side, 3.6 + 2.2 * Math.sin(Math.PI * swing))} size={1.7} order={0.85} twist={0.08 + 0.05 * Math.sin(Math.PI * swing)} t={t} />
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

type CamKeys = Shot["cam"];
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
];
