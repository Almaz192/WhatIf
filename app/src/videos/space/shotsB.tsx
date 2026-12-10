// What If 06 "No Spacesuit": agent B's shots (BUILD_BRIEF.md, script v2): s4, s5, sT, s5b, s6, sS, s7 (hard cuts only; C owns sB in between).
//  B4a  [s4, "but")     "You don't explode like in the movies"  eyes squeezed shut (both, short), braced for the bang; both open: nothing
//  B4b  ["but", strong-16)  "but your skin puffs up like a balloon"  the backs of the hands and the cheeks puff up
//  B4c  [strong-16, s5) "It's strong enough to hold you together"  the skin stays taut: a relieved nod, he pats his puffy forearm
//  B5a  [s5, sT)        "Your spit starts bubbling, like it's boiling"  extreme close-up: tongue out, bubbles fizz on it
//  sT   [sT, s5b)       "and so do the tears on your eyes"  extreme close-up on the eyes: tiny bubbles on the wet tear line, both eyes blink
//  B5b  [s5b, B5C)      "because with no air pressing on them, water boils..."  a ball of water drifts in and boils
//  B5c  [B5C, sB)       "...even at body temperature"  vapour; he touches his own forehead
//  B6a  [s6, B6B)       "You don't freeze, because space..."  arms round yourself, no frost, puzzled
//  B6b  [B6B, sS)       "...works like a thermos"  the thermos tumbles past, you catch it
//  sSa  [sS, SSB)       "But in the sun, with no air to block it..."  out of the Earth's shadow into hard sunlight (a shadow edge sweeps over him)
//  sSb  [SSB, s7)       "...you'd get a nasty sunburn"  the sunlit forearm and cheek go pink then red, heat shimmer; he winces, shades his arm
//  B7a/b/c [s7, s8)     "You shout for help, but nobody hears a thing. Sound can't travel without air."  porthole: you wave + shout, pound the glass, silent shout
import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { You, YouProps, YouSpec, youPoint, youHand, youMats } from "../../cast/You";
import type { PoseDef, PoseInput } from "../../cast/rig";
import { POUND } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { SEG, W } from "./timeline";
import { HERO, HERO_SEED, FRIEND, FRIEND_SEED, X } from "./shotsBcast";
import { TongueBubbles, WaterBall, WarmAura, ToonKey, ss, V3 } from "../../world/space/fxBkit";
import { SunSweep, BurnPatch, HeatShimmer, TearLine } from "../../world/space/fxBsun";
import { SpaceBackdrop, SUN_DIR, SPACE_GRADE } from "../../world/space/backdrop";
import { Thermos } from "../../world/space/airlock";
import { Station, WINDOW } from "../../world/space/station";
import { ModuleLights } from "../../world/space/module";

const D2R = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** natural blink (both eyes, 5 frames) on a global schedule: every 77 frames (offset `off` per person) */
const nat = (f: number, off = 0): number => { const k = (((f + off - 29) % 77) + 77) % 77, d = Math.min(k, 77 - k); return d < 2.5 ? 1 - d / 2.5 : 0; };
/** expression switches in a row, each on a blink: [[frame, expr], ...] (first = the start expression). `blink` is ALWAYS set
 *  (0 = eyes open): the person wants both eyes open, closed only for a blink or a short squeeze (never the engine's random blink) */
const exprs = (f: number, list: [number, ExprName][], natural = true): { expr: ExprName; blink: number } => {
  let e = list[0][1], blink = natural ? nat(f) : 0;
  for (let i = 1; i < list.length; i++) {
    const [at, x] = list[i];
    if (f >= at) e = x;
    if (Math.abs(f - at) < 3) blink = Math.max(blink, 1 - Math.abs(f - at) / 3);
  }
  return { expr: e, blink };
};

// ---------------------------------------------------------------- the beats (frames)
const S4 = SEG.s4, S5 = SEG.s5, ST = SEG.sT, S5B = SEG.s5b, SB = SEG.sB, S6 = SEG.s6, SS = SEG.sS, S7 = SEG.s7, S8 = SEG.s8;
const B7B = SEG.s7 + 48, B7C = SEG.s7 + 92;
const B4B = 811, B4C = W.strong - 16, B5C = W.body - 17, B6B = W.thermos - 23, SSB = W.nasty - 31;   // "but" (811); the others are word-relative

/** extra explicit blinks (both eyes, 5 frames each) at these frames */
const withBlinks = (e: { expr: ExprName; blink?: number }, f: number, list: number[]) => {
  let b = e.blink ?? 0;
  for (const c of list) { const d = Math.abs(f - c); if (d < 2.5) b = Math.max(b, 1 - d / 2.5); }
  return { expr: e.expr, blink: b };
};

// ---------------------------------------------------------------- poses
/** both hands held out in front of you, fingers up, palms toward your face (the camera sees the backs of the hands) */
const HANDS: PoseDef = {
  pelvis: [4, 0, 0], spine: [8, 0, 0], neck: [10, 0, 0], head: [0, 0, 0],
  hipL: [-24, 0, 7], knL: 40, ftL: 18, hipR: [-14, 0, -6], knR: 52, ftR: 20,
  ikL: { hand: [0.1, 1.24, 0.4], pole: [0.8, 0.9, 0.0], rot: [-100, 90, 0] },
  ikR: { hand: [-0.1, 1.24, 0.4], pole: [-0.8, 0.9, 0.0], rot: [-100, -90, 0] },
};
/** bracing for a bang: curled up, fists tight in front of the chest (below the face), head tucked */
const BRACE: PoseDef = {
  pelvis: [16, 0, 0], spine: [18, 0, 0], neck: [6, 0, 0], head: [0, 0, 0],
  hipL: [-60, 0, 6], knL: 85, ftL: 20, hipR: [-55, 0, -6], knR: 90, ftR: 20,
  ikL: { hand: [0.1, 0.26, 0.24], pole: [0.7, -0.2, 0.1], space: "chest", rot: [-40, -30, 0] },
  ikR: { hand: [-0.1, 0.26, 0.24], pole: [-0.7, -0.2, 0.1], space: "chest", rot: [-40, 30, 0] },
};
/** one hand flat on the forehead (checking for a fever) */
const FOREHEAD: PoseDef = { ikR: { hand: [-0.02, 1.7, 0.27], pole: [-0.7, 1.3, -0.1], rot: [-95, 0, -10] } };
/** the left arm held out in front (the sunlit / patted one); person space */
const LARM: PoseDef = { ikL: { hand: [0.3, 1.3, 0.42], pole: [0.9, 0.9, -0.1], rot: [0, 0, 0] } };

// ---------------------------------------------------------------- the body in zero-g
const PELVIS = 0.86;
type BodyProps = Omit<YouProps, "spec" | "position" | "rotationY"> & { at: V3; rot?: V3; spec?: YouSpec };
const groupMatrix = (at: V3, rot: V3) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")), new THREE.Vector3(1, 1, 1));
/** You, pivoting about the pelvis (at = world position of the pelvis; rot = [pitch, yaw, roll] degrees, yaw first) */
const Body: React.FC<BodyProps> = ({ at, rot = [0, 0, 0], spec = HERO, seed = HERO_SEED, ...p }) => (
  <group position={at} rotation={new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")}>
    <You {...p} spec={spec} seed={seed} position={[0, -PELVIS, 0]} />
  </group>
);
/** a slow drift: position + velocity (m / frame), plus a hint of bob (<= 1 cm) */
const drift = (p0: V3, v: V3, f: number, f0: number): V3 => [p0[0] + v[0] * (f - f0), p0[1] + v[1] * (f - f0) + 0.006 * Math.sin(f * 0.05), p0[2] + v[2] * (f - f0)];
/** the midpoint of the left forearm (person space) for a pose + time */
const forearmMid = (pose: PoseInput, t: number, look: [number, number] = [0, 0]): THREE.Vector3 => {
  const m = youMats({ pose, t, look, position: [0, 0, 0] });
  return new THREE.Vector3().setFromMatrixPosition(m.elL).add(new THREE.Vector3().setFromMatrixPosition(m.haL)).multiplyScalar(0.5);
};

// ---------------------------------------------------------------- the common space stage (agent A's backdrop: black sky, Earth, sun)
const SUN: V3 = SUN_DIR;
const Space: React.FC<{ at: V3; shadow?: number; children?: React.ReactNode }> = ({ at, shadow = 3, children }) => (
  <>
    <SpaceBackdrop shadowTarget={at} shadowSize={shadow} />
    {children}
  </>
);

// ================================================================ B4a: braced for the bang
const B4a = ({ f }: { f: number }) => {
  const lf = f - S4, t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0004, 0], f, S4);
  const SQ = S4 + 12;                                          // a short squeeze (both eyes), then eyes open
  const check = 0.6 * ss(SQ + 8, SQ + 42, f);   // only partly toward the hands: the cut to B4b hides the rest
  const tremor = (1 - check) * 1.1 * Math.sin(2 * Math.PI * 3.2 * t);            // a slow body tremor (the camera stays steady)
  const pose: PoseInput = [BRACE, { pose: HANDS, w: check }];
  const expr = exprs(f, [[0, X.braceShut], [SQ, X.check], [W.movies, X.alarm]]);
  return (
    <Space at={at}>
      <Body at={at} rot={[0 - lf * 0.03, f < SQ ? -10 : lerp(-10, 2, ss(SQ + 4, SQ + 46, f)), 5 + tremor]} pose={pose} t={t} {...expr} look={[0, lerp(14, -4, ss(SQ, SQ + 24, f))]} />
    </Space>
  );
};

// ================================================================ B4b: the hands puff up
const B4b = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0003, 0], f, B4B);
  const swell = ss(W.skin - 4, W.balloon + 4, f);
  const expr = withBlinks(exprs(f, [[0, X.check], [W.skin + 8, X.alarm], [W.puff + 14, X.panic]]), f, []);
  return (
    <Space at={at}>
      <Body at={at} rot={[-4, 8, 2]} pose={HANDS} t={t} {...expr} look={[0, 4]} swell={swell} />
    </Space>
  );
};

// ================================================================ B4c: it holds together
const B4c = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, B4C);
  const ROT: V3 = [2, 26, 3];
  const arm = ss(B4C, B4C + 12, f);
  const base: PoseInput = ["float", { pose: LARM, w: arm, mask: "armL" }];
  const M = forearmMid(base, t);
  const pats = [W.together - 14, W.together - 4, W.together + 5];                      // three pats on "hold you together"
  const bob = pats.reduce((m, c) => Math.max(m, Math.max(0, 1 - Math.abs(f - c) / 3.5)), 0);
  const PAT: PoseDef = { ikR: { hand: [M.x - 0.02, M.y + 0.11 - 0.04 * bob, M.z + 0.0], pole: [-0.7, 0.9, 0.2], rot: [-30, 0, -20] } };
  const pose: PoseInput = ["float", { pose: LARM, w: arm, mask: "armL" }, { pose: PAT, w: ss(W.strong - 2, W.strong + 8, f) * (1 - ss(W.together + 6, W.together + 18, f)), mask: "armR" }];
  const nod = Math.sin(Math.PI * ss(W.together - 14, W.together + 2, f)) * -14;       // a small relieved nod
  const expr = exprs(f, [[0, X.panic], [W.strong + 12, X.check], [W.together - 8, "smile"]]);
  return (
    <Space at={at}>
      <Body at={at} rot={ROT} pose={pose} t={t} {...expr} look={[lerp(0, 14, arm), nod - 8 * arm]} swell={1} />
    </Space>
  );
};

// ================================================================ B5a: the spit fizzes
const B5A_ROT: V3 = [4, 12, 2], B5A_LOOK: [number, number] = [-4, -6];
const B5a = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, S5);
  const placed = { pose: "float" as PoseInput, t, look: B5A_LOOK, position: [0, -PELVIS, 0] as V3 };
  const g = groupMatrix(at, B5A_ROT);
  const c = youPoint(placed, "head", [0.006, 0.046, 0.168]).applyMatrix4(g);                     // the visible tongue (head space -> world)
  const out = youPoint(placed, "head", [0.006, 0.046, 0.368]).applyMatrix4(g).sub(c).normalize();
  const up = youPoint(placed, "head", [0.006, 0.146, 0.168]).applyMatrix4(g).sub(c).normalize();
  return (
    <Space at={at}>
      <Body at={at} rot={B5A_ROT} pose="float" t={t} {...exprs(f, [[0, X.tongue]])} look={B5A_LOOK} />
      <TongueBubbles f={f} f0={S5} f1={W.boiling} anchor={c.toArray() as V3} out={out.toArray() as V3} up={up.toArray() as V3} spread={[0.03, 0.018]} size={4.2} max={14} sun={SUN} />
    </Space>
  );
};

// ================================================================ sT: the tears boil
const ST_ROT: V3 = [2, 10, 1], ST_LOOK: [number, number] = [-3, 0];
const SecT = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, ST);
  const placed = { pose: "float" as PoseInput, t, look: ST_LOOK, position: [0, -PELVIS, 0] as V3 };
  const g = groupMatrix(at, ST_ROT);
  const P = (x: number, y: number, z = 0.17) => youPoint(placed, "head", [x, y, z]).applyMatrix4(g);
  const up = P(0, 0.28).sub(P(0, 0.18)).normalize(), out = P(0, 0.18, 0.37).sub(P(0, 0.18)).normalize();
  // the wet lower lid of each eye (head space, from the painted eyes of face.ts: x = -15.5 / +16.5 px, 1 px = 0.0039 m)
  const lidPts = (cx: number, y0: number): V3[] => [-1, -0.5, 0, 0.5, 1].map((u) => P(cx + u * 0.04, y0 + 0.013 * u * u).toArray() as V3);
  const expr = withBlinks({ expr: X.check }, f, [ST + 27, ST + 44]);
  const BLUE: V3 = [0.42, 0.74, 1.0];
  return (
    <Space at={at}>
      <Body at={at} rot={ST_ROT} pose="float" t={t} {...expr} look={ST_LOOK} />
      <TearLine pts={lidPts(-0.061, 0.151)} f={f} f0={ST + 2} />
      <TearLine pts={lidPts(0.065, 0.155)} f={f} f0={ST + 4} />
      <TongueBubbles f={f} f0={ST + 12} f1={W.eyes} anchor={P(-0.061, 0.158).toArray() as V3} out={out.toArray() as V3} up={up.toArray() as V3} spread={[0.03, 0.004]} size={0.85} max={9} seed={5} sun={SUN} tint={BLUE} alpha={2.2} />
      <TongueBubbles f={f} f0={ST + 14} f1={W.eyes} anchor={P(0.065, 0.162).toArray() as V3} out={out.toArray() as V3} up={up.toArray() as V3} spread={[0.028, 0.004]} size={0.85} max={9} seed={9} sun={SUN} tint={BLUE} alpha={2.2} />
      <HeatShimmer f={f} origin={P(-0.108, 0.17).toArray() as V3} up={up.toArray() as V3} f0={ST + 16} f1={S5B} n={3} width={0.014} height={0.05} spread={0.006} seed={4} color="#e8f6ff" />
      <HeatShimmer f={f} origin={P(0.112, 0.175).toArray() as V3} up={up.toArray() as V3} f0={ST + 18} f1={S5B} n={3} width={0.014} height={0.05} spread={0.006} seed={7} color="#e8f6ff" />
    </Space>
  );
};

// ================================================================ B5b / B5c: the water ball
const BALL_R = 0.12;
const ballAt = (f: number): V3 => {
  const u = ss(S5B, B5C + 20, f);
  return [lerp(0.64, 0.44, u) + 0.004 * Math.sin(f * 0.07), 1.5 + 0.012 * Math.sin(f * 0.05), lerp(0.42, 0.5, u)];
};
const BOIL: [number, number] = [W.water + 2, W.temperature + 22];
const B5b = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, S5B);
  const b = ballAt(f);
  const yaw = Math.atan2(b[0], b[2]) / D2R;
  return (
    <Space at={at}>
      <Body at={at} rot={[4, 6, 2]} pose="float" t={t} {...exprs(f, [[0, X.puzzled], [W.water - 6, X.alarm]])} look={[yaw * 0.55, -2]} />
      <WaterBall f={f} center={b} r={BALL_R} boil={BOIL} sun={SUN} />
    </Space>
  );
};
const B5c = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, B5C);
  const touch = ss(W.body - 12, W.body + 2, f) * (1 - ss(W.temperature + 14, W.temperature + 26, f));
  const pose: PoseInput = ["float", { pose: FOREHEAD, w: touch, mask: "armR" }];
  const b = ballAt(f);
  return (
    <Space at={at}>
      <Body at={at} rot={[4, 6, 2]} pose={pose} t={t} {...exprs(f, [[0, X.alarm], [W.body + 6, X.check]])} look={[16, 0]} />
      <WaterBall f={f} center={b} r={BALL_R} boil={BOIL} sun={SUN} />
    </Space>
  );
};

// ================================================================ B6a: the cold that never comes
/** arms off the body, elbows bent, palms up: "what?" (after the hug lets go) */
const SHRUG: PoseDef = {
  pelvis: [4, 0, 0], spine: [6, 0, 0], neck: [4, 0, 0], head: [0, 0, 0],
  hipL: [-26, 0, 7], knL: 44, ftL: 18, hipR: [-16, 0, -6], knR: 56, ftR: 20,
  shL: [-78, 0, 16], elL: -34, haL: [0, 0, 0], shR: [-78, 0, -16], elR: -34, haR: [0, 0, 0],
};
const B6a = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0.0002, 0.0001, 0], f, S6);
  const cold = 1 - ss(W.freeze + 6, W.freeze + 20, f);
  const hug = 1;                                               // already hugging at the cut: no fast arm swing (speed QA)
  const shrug = 0;
  const pose: PoseInput = ["float", { pose: SHRUG, w: shrug }, { pose: "hugFloat", w: hug }];
  const expr = exprs(f, [[0, X.check], [W.freeze - 4, X.braceShut], [W.freeze + 6, X.check], [W.empty + 2, X.puzzled]]);   // a short squeeze (both eyes) on "freeze"
  const look: [number, number] = [0, lerp(-4, -18, ss(W.empty - 4, W.empty + 8, f))];
  return (
    <Space at={at}>
      <WarmAura f={f} center={[at[0] - 0.1, at[1] + 0.35, at[2] - 0.4]} size={1.5} fIn={W.empty - 4} strength={0.5} />
      <Body at={at} rot={[4, 26, 3 + 1.3 * cold * hug * Math.sin(2 * Math.PI * 3.4 * t)]} pose={pose} t={t} {...expr} look={look} />
    </Space>
  );
};

/** the flask casts no shadow on the body: its fast tumble made the halftone shadow edge on the shirt flip (patchflip QA) */
const NoShadow: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null);
  const fix = () => ref.current?.traverse((o) => { o.castShadow = false; });
  useFrame(fix, -1);
  return <group ref={ref} onUpdate={fix}>{children}</group>;
};
// ================================================================ B6b: the thermos
const thermosPath = (f: number): V3 => {
  const u = ss(B6B, W.thermos + 1, f);
  const p = lerp3([0.62, 1.3, 0.95], [0.05, 1.2, 0.62], u);
  return [p[0], p[1] + 0.02 * Math.sin(f * 0.07) * (1 - u), p[2]];
};
const B6b = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0, 0], f, B6B);
  const ROT: V3 = [4, 14, 3];
  const catchU = ss(W.thermos - 18, W.thermos + 1, f);
  const tp = thermosPath(f);
  const CATCH: PoseDef = { ikR: { hand: [tp[0] - at[0], tp[1] - (at[1] - PELVIS), tp[2] - at[2]], pole: [-0.7, 0.9, 0.1], rot: [-70, 0, 0] } };
  const pose: PoseInput = ["float", { pose: CATCH, w: catchU, mask: "armR" }];
  const look: [number, number] = [lerp(22, 0, ss(B6B, W.thermos, f)), lerp(-4, -20, ss(W.thermos + 4, W.thermos + 14, f))];
  const g = groupMatrix(at, ROT);
  const placed = { pose, t, look, position: [0, -PELVIS, 0] as V3 };
  // after the catch the flask rides with the right hand
  const hand = youHand(placed, -1, [0, -0.1, 0.03]).applyMatrix4(g).toArray() as V3;
  const pos = lerp3(tp, hand, ss(0.5, 1, catchU));
  const spin = (1 - catchU) * (f - B6B);            // (not * f: its derivative at the catch would spin the flask wildly)
  return (
    <Space at={at}>
      <Body at={at} rot={ROT} pose={pose} t={t} {...exprs(f, [[0, X.check], [W.thermos + 8, X.puzzled]])} look={look} />
      <NoShadow><Thermos position={pos} rotation={[spin * 0.02 + 0.4, spin * 0.012, 1.1 + 0.2 * catchU]} /></NoShadow>
    </Space>
  );
};

// ================================================================ sS: the sunburn
const SS_ROT: V3 = [2, 28, 3];
/** out of the Earth's shadow: a shadow edge sweeps down over him (the toon print shading shows it), then it is hard sun */
const SsA = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, SS);
  const off = lerp(-3.0, -6.6, ss(W.sun - 22, W.sun + 4, f));
  return (
    <Space at={at}>
      <SunSweep sun={SUN} target={at} off={off} />
      <Body at={at} rot={SS_ROT} pose="float" t={t} {...exprs(f, [[0, "neutral"], [W.sun - 6, "tense"], [W.sun + 30, X.check]])} look={[10, -2]} />
    </Space>
  );
};
const SsB = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([0, 1.0, 0], [0, 0.0002, 0], f, SSB);
  const arm = ss(SSB, SSB + 22, f);
  const base: PoseInput = ["float", { pose: LARM, w: arm, mask: "armL" }];
  const M = forearmMid(base, t);
  const shade = ss(W.sunburn - 4, W.sunburn + 10, f);
  const SH: PoseDef = { ikR: { hand: [M.x + 0.03, M.y + 0.12, M.z + 0.02], pole: [-0.7, 0.9, 0.2], rot: [-40, 0, -20] } };
  const pose: PoseInput = ["float", { pose: LARM, w: arm, mask: "armL" }, { pose: SH, w: shade, mask: "armR" }];
  const WINCE = W.nasty - 2;
  const expr = exprs(f, [[0, X.check], [WINCE, X.braceShut], [WINCE + 9, X.alarm]]);
  const k = ss(SSB + 2, W.sunburn + 18, f);                          // how burnt: pink about a third in, red at the end
  const look: [number, number] = [lerp(8, 22, arm), lerp(0, -12, arm)];
  const g = groupMatrix(at, SS_ROT);
  const placed = { pose, t, look, position: [0, -PELVIS, 0] as V3 };
  const mats = youMats(placed);
  const E = new THREE.Vector3().setFromMatrixPosition(mats.elL).applyMatrix4(g), H = new THREE.Vector3().setFromMatrixPosition(mats.haL).applyMatrix4(g);
  const mid = E.clone().add(H).multiplyScalar(0.5), L = E.distanceTo(H), dir = H.clone().sub(E).normalize();
  const qa = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const nrm = new THREE.Vector3(0.45, -0.1, 0.88).normalize();
  const cheekP = youPoint(placed, "head", [0.1, 0.103, 0.15]).applyMatrix4(g);
  const cheekN = youPoint(placed, "head", [0.1 + nrm.x, 0.103 + nrm.y, 0.15 + nrm.z]).applyMatrix4(g).sub(cheekP).normalize();
  const qc = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), cheekN);
  return (
    <Space at={at}>
      <Body at={at} rot={SS_ROT} pose={pose} t={t} {...expr} look={look} />
      <BurnPatch pos={mid.toArray() as V3} quat={qa} scale={[0.044, L * 0.5, 0.044]} k={k * arm} />
      <BurnPatch pos={cheekP.addScaledVector(cheekN, -0.012).toArray() as V3} quat={qc} scale={[0.05, 0.036, 0.022]} k={k} />
      <HeatShimmer f={f} origin={mid.clone().addScaledVector(new THREE.Vector3(0, 1, 0), 0.05).toArray() as V3} f0={SSB + 14} f1={S7} n={6} width={0.05} height={0.2} spread={0.1} seed={2} />
    </Space>
  );
};

// ================================================================ B7: the window (agent A's lab: a round porthole r 0.3 in the +z wall of the module)
const GLASS_Z = WINDOW.center[2] - 0.06;                         // the pane
const OUT_AT: V3 = [WINDOW.center[0], -0.3, GLASS_Z + POUND.glassZ + 0.04];   // the hero's pelvis when he pounds: palms on the pane (he faces -z: rotation 180)
/** the world of the window shots: the station outside, the lab inside (cabin lights when the camera is inside) */
const WindowWorld: React.FC<{ inside: boolean; toon: V3; target: V3; children?: React.ReactNode }> = ({ inside, toon, target, children }) => (
  <>
    <ToonKey dir={toon} />
    <SpaceBackdrop shadowTarget={target} shadowSize={5} />
    <Station interior lamps={false} detail={false} />
    {inside ? <ModuleLights intensity={1} /> : null}
    {children}
  </>
);
const FRIEND_AT: V3 = [6.2, -0.42, 0.5];           // pelvis of the friend, floating at "his laptop" facing the camera (-z), back to the window
const Friend: React.FC<{ f: number; at?: V3 }> = ({ f, at = FRIEND_AT }) => (
  <Body at={at} rot={[0, 205, 0]} pose="floatType" t={f / 30} spec={FRIEND} seed={FRIEND_SEED} expr="neutral" blink={nat(f, 29)} />
);
const B7a = ({ f }: { f: number }) => {
  const t = f / 30;
  const at = drift([WINDOW.center[0], -0.38, GLASS_Z + 1.7], [0, 0.0001, 0.0006], f, S7);
  return (
    <WindowWorld inside toon={[0.2, 0.5, -0.85]} target={[WINDOW.center[0], 0.2, 1.0]}>
      <Body at={at} rot={[0, 180, 0]} pose="waveBoth" t={t} {...exprs(f, [[0, X.scream]])} />
      <Friend f={f} />
    </WindowWorld>
  );
};
const B7b = ({ f }: { f: number }) => {
  const t = (f - B7B) / 30;
  const at = drift(OUT_AT, [0, 0.00008, 0], f, B7B);
  return (
    <WindowWorld inside={false} toon={[0.8, 0.4, -0.2]} target={[WINDOW.center[0], 0.1, GLASS_Z + 0.5]}>
      <Body at={at} rot={[0, 180, 0]} pose="pound" t={t} {...withBlinks(exprs(f, [[0, X.pound]], false), f, [B7B + 27])} look={[-62, 4]} />
    </WindowWorld>
  );
};
const B7c = ({ f }: { f: number }) => {
  const t = (f - B7B) / 30;
  const at = drift(OUT_AT, [0, 0.00008, 0], f, B7B);
  return (
    <WindowWorld inside toon={[0.2, 0.5, -0.85]} target={[WINDOW.center[0], 0.2, 1.0]}>
      <Body at={at} rot={[0, 180, 0]} pose="pound" t={t} {...withBlinks(exprs(f, [[0, X.pound]], false), f, [B7C + 21])} />
      <Friend f={f} at={[6.2, -0.4, 0.5]} />
    </WindowWorld>
  );
};

// ================================================================ the shots
type CamKeys = Shot["cam"];
/** a slow push: key 0 frames the shot, key 1 glides (smootherstep) to the end framing over the whole shot */
const slow = (a: number, b: number, p0: V3, l0: V3, p1: V3, l1: V3, fov0 = 36, fov1 = fov0): CamKeys => [
  { f: a, pos: p0, look: l0, fov: fov0 },
  { f: a, dur: b - a, pos: p1, look: l1, fov: fov1 },
];
const base = { look: "day" as const, grade: SPACE_GRADE, ink: false, bloom: 0.12 };

export const shotsB = (): Shot[] => [
  {
    ...base, id: "B4a-brace", from: S4, to: B4B,
    cam: slow(S4, B4B, [0.95, 1.5, 2.9], [0, 1.15, 0], [0.78, 1.5, 2.65], [0, 1.2, 0], 38),
    dof: { blur: 5, focus: [0, 1.4, 0] },
    scene: ({ f }) => <B4a f={f} />,
  },
  {
    ...base, id: "B4b-hands", from: B4B, to: B4C,
    cam: slow(B4B, B4C, [0.35, 1.6, 2.0], [0, 1.38, 0.25], [0.25, 1.55, 1.8], [0, 1.34, 0.3], 38),
    dof: { blur: 6, focus: [0, 1.22, 0.46] },
    scene: ({ f }) => <B4b f={f} />,
  },
  {
    ...base, id: "B4c-holds", from: B4C, to: S5,
    cam: slow(B4C, S5, [1.5, 1.55, 2.4], [0.15, 1.3, 0.25], [1.25, 1.5, 2.1], [0.15, 1.3, 0.25], 38),
    dof: { blur: 4, focus: [0.1, 1.3, 0.3] },
    scene: ({ f }) => <B4c f={f} />,
  },
  {
    ...base, id: "B5a-tongue", from: S5, to: ST,
    cam: slow(S5, ST, [0.55, 1.57, 1.9], [0, 1.4, 0.05], [0.32, 1.5, 1.45], [0, 1.4, 0.1], 34),
    dof: { blur: 6, focus: [0, 1.4, 0.2] },
    scene: ({ f }) => <B5a f={f} />,
  },
  {
    ...base, id: "sT-tears", from: ST, to: S5B,
    cam: slow(ST, S5B, [0.3, 1.58, 1.2], [0, 1.53, 0.05], [0.18, 1.56, 1.0], [0, 1.53, 0.1], 30),
    dof: { blur: 5, focus: [0, 1.53, 0.17] },
    scene: ({ f }) => <SecT f={f} />,
  },
  {
    ...base, id: "B5b-water", from: S5B, to: B5C,
    cam: slow(S5B, B5C, [0.75, 1.6, 2.4], [0.28, 1.45, 0.2], [0.6, 1.58, 2.1], [0.26, 1.45, 0.25], 40),
    dof: { blur: 6, focus: [0.3, 1.45, 0.5] },
    scene: ({ f }) => <B5b f={f} />,
  },
  {
    ...base, id: "B5c-forehead", from: B5C, to: SB,
    cam: slow(B5C, SB, [0.6, 1.64, 2.0], [0.22, 1.52, 0.3], [0.5, 1.62, 1.8], [0.2, 1.52, 0.3], 38),
    dof: { blur: 6, focus: [0, 1.55, 0.25] },
    scene: ({ f }) => <B5c f={f} />,
  },
  {
    ...base, id: "B6a-nofrost", from: S6, to: B6B,
    cam: slow(S6, B6B, [1.3, 1.65, 2.2], [0, 1.2, 0], [1.1, 1.63, 2.1], [0, 1.22, 0], 40),
    dof: { blur: 4, focus: [0, 1.2, 0] },
    scene: ({ f }) => <B6a f={f} />,
  },
  {
    ...base, id: "B6b-thermos", from: B6B, to: SS,
    cam: slow(B6B, SS, [1.5, 1.62, 2.1], [0.3, 1.3, 0.3], [1.25, 1.6, 2.0], [0.25, 1.3, 0.3], 40),
    dof: { blur: 4, focus: [0.2, 1.3, 0.4] },
    scene: ({ f }) => <B6b f={f} />,
  },
  {
    ...base, id: "sSa-sunrise", from: SS, to: SSB,
    cam: slow(SS, SSB, [1.6, 1.7, 2.4], [0.1, 1.25, 0.2], [1.35, 1.65, 2.2], [0.1, 1.25, 0.2], 38),
    dof: { blur: 4, focus: [0.1, 1.3, 0.3] },
    scene: ({ f }) => <SsA f={f} />,
  },
  {
    ...base, id: "sSb-burn", from: SSB, to: S7,
    cam: slow(SSB, S7, [1.7, 1.6, 2.2], [0.3, 1.32, 0.35], [1.45, 1.56, 2.0], [0.3, 1.32, 0.35], 36),
    dof: { blur: 4, focus: [0.2, 1.3, 0.4] },
    scene: ({ f }) => <SsB f={f} />,
  },
  {
    ...base, id: "B7a-inside", from: S7, to: B7B,
    cam: slow(S7, B7B, [5.88, 0.3, -1.0], [5.95, 0.12, 2.6], [5.88, 0.26, -0.7], [5.95, 0.12, 2.6], 52),
    dof: { blur: 2.5, focus: [5.95, 0.2, 1.3] },
    scene: ({ f }) => <B7a f={f} />,
  },
  {
    ...base, id: "B7b-pound", from: B7B, to: B7C,
    cam: slow(B7B, B7C, [8.8, 0.5, 3.3], [5.9, 0.15, 2.35], [8.4, 0.45, 3.15], [5.9, 0.15, 2.35], 32),
    dof: { blur: 4, focus: [6.0, 0.2, 2.6] },
    scene: ({ f }) => <B7b f={f} />,
  },
  {
    ...base, id: "B7c-glass", from: B7C, to: S8,
    cam: slow(B7C, S8, [5.7, 0.25, -0.5], [5.95, 0.22, 2.6], [5.8, 0.24, -0.2], [5.95, 0.22, 2.6], 28),
    dof: { blur: 6, focus: [5.95, 0.3, 2.6] },
    scene: ({ f }) => <B7c f={f} />,
  },
];
