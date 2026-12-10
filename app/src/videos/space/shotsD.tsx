// What If 06 "No Spacesuit": agent D's shots (videos/06-no-spacesuit/BUILD_BRIEF.md), segment s11 = [SEG.s11, SEG.end).
// The real event: a NASA test volunteer in a Houston vacuum chamber in the 1960s; his suit's air hose came loose, he
// passed out in ~14 s, the chamber was re-pressurised and he woke up unharmed. Set: world/space/chamber.tsx, the
// volunteer + engineers: world/space/suit60.tsx. Hard cuts only.
//  D11a  [s11, A_END)   "And this really happened to a NASA volunteer in the sixties,"  the test hall: the tall steel chamber,
//                       the engineers at their console (profile), one slow push to the viewport: the volunteer inside.
//  D11b  [A_END, B_END) "when his test suit lost its air."  inside, on the volunteer: the hose pops off his chest at "lost"
//                       (frost puff), he grabs at his chest, wobbles, staggers back and slumps onto the bench.
//  D11c1 [B_END, C_END) "He woke up as soon as"  the console: the chamber-pressure needle lies at zero, the engineer yanks
//                       the red repress lever, the needle swings back up; he breathes out.
//  D11c2 [C_END, S12)   "the air came back,"  outside at the viewport: air mist pours into the chamber, the volunteer
//                       lifts his head and waves at the window.
//  D11d  [S12, end)     "and the last thing he remembered... was his spit starting to bubble."  back in OUR airlock
//                       (shotsD_loop.tsx).
import React from "react";
import type { Shot } from "../../engine/Stage";
import type { ExprName } from "../../cast/face";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import { You } from "../../cast/You";
import { CH, CON, CON_L, conWorld, leverKnob, ChamberSet, Console, ChamberMist, ChamberInLights, HallLights, HallLampTubes, Cable } from "../../world/space/chamber";
import { Suit60, ENGINEERS, ENG_SEEDS } from "../../world/space/suit60";
import { SEG, W } from "./timeline";
import { D11d } from "./shotsD_loop";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** a sequence of expressions, each switched on a blink (never crossfade two different eye shapes) */
export const exprSeq = (f: number, seq: [number, ExprName][]) => {
  let i = 0; while (i + 1 < seq.length && f >= seq[i + 1][0]) i++;
  const near = seq.slice(1).find(([k]) => Math.abs(f - k) < 3);
  return { expr: seq[i][1], blink: near ? 1 - Math.abs(f - near[0]) / 3 : undefined };
};
/** a move with constant speed in the middle and soft starts / stops (ramps of share a): 0..1 */
export const trap = (u: number, a = 0.3) => {
  const x = clamp01(u);
  const area = x < a ? (x * x) / (2 * a) : x < 1 - a ? a / 2 + (x - a) : a / 2 + (1 - 2 * a) + (a / 2 - ((1 - x) * (1 - x)) / (2 * a));
  return area / (1 - a);
};

// ================================================================ cuts
const A_END = W.sixties + 8;                // 2250: the push ends just after "sixties" starts (title "1960s" over it)
const POP = W.lost;                         // 2284: the hose pops off
const B_END = W.woke - 7;                   // 2310
const C_END = W.cameBack - 10;              // 2348: inside the chamber, the air comes back
export const S12 = W.last - 4;              // 2386: back to our airlock
const LEVER = B_END + 6;                    // the engineer yanks the repress lever
const MIST0 = C_END - 4;

// ================================================================ the volunteer
const MAN: V3 = CH.man, SEAT: V3 = CH.seat;
/** the bulky suit stands with its arms a little out */
const SUIT_STAND: PoseDef = { hipL: [0, 0, 4], hipR: [0, 0, -4], shL: [4, 0, 14], shR: [4, 0, -14], elL: -14, elR: -14, spine: [1, 0, 0] };
/** sitting slumped on the bench, head down, arms hanging beside him on the bench */
const SLUMP: PoseDef = {
  root: [0, -0.3, 0], pelvis: [-8, 0, 3], spine: [24, 0, 7], neck: [22, 0, 6], head: [16, 0, 12],
  hipL: [-84, 0, 12], hipR: [-84, 0, -10],
  ikFL: { ankle: [0.2, 0.08, 0.42], pole: [0.25, 1.0, 1.2], yaw: 14 }, ikFR: { ankle: [-0.18, 0.08, 0.38], pole: [-0.25, 1.0, 1.2], yaw: 12 },
  ikL: { hand: [0.33, 0.52, 0.08], pole: [0.8, 0.6, -0.2], rot: [0, 0, 0] }, ikR: { hand: [-0.33, 0.52, 0.1], pole: [-0.8, 0.6, -0.2], rot: [0, 0, 0] },
};
/** standing, the arms posed by chest-space IK at the hanging spot (same solver as the grab after the pop: no switch) */
const SUIT_HANG: PoseDef = {
  ...SUIT_STAND,
  ikL: { hand: [0.284, -0.155, 0.04], pole: [0.6, -0.2, 0.1], space: "chest", rot: [0, 0, 0] },
  ikR: { hand: [-0.284, -0.155, 0.04], pole: [-0.6, -0.2, 0.1], space: "chest", rot: [0, 0, 0] },
};
/** awake again, sitting up on the bench (the wave is added on the right arm) */
const SITUP: PoseDef = { ...SLUMP, pelvis: [-4, 0, 0], spine: [6, 0, 2], neck: [2, 0, 0], head: [-4, 0, 0], ikL: { hand: [0.28, 0.66, 0.3], pole: [0.8, 0.5, -0.1], rot: [0, 0, 0] } };

type Vol = { pose: PoseInput; position: V3; look: [number, number, number?]; expr: ExprName; blink?: number; pop: number; reachR?: IK; reachL?: IK };
function volunteer(f: number): Vol {
  const t = f / 30;
  const pop = f - POP;
  // before the pop: standing still, a slow breath, a small nod to the engineers at the window
  if (f < POP) {
    const nod = Math.sin(Math.PI * ss(SEG.s11 + 28, SEG.s11 + 46, f));
    return { pose: SUIT_HANG, position: MAN, look: [4 * Math.sin(t * 0.4), -2 - 8 * nod], ...exprSeq(f, [[0, "grim"], [W.sixties + 24, "tense"]]), pop };
  }
  // the pop: both hands go to the chest connector, he looks down at it; then he goes faint: the head droops, the hands
  // slide off his chest and he sways back a little. All slow (speed QA: the shot is close, ~1100 px per metre). The
  // slump onto the bench happens off-screen during D11c1 (the console shot), so D11c2 opens with him already on it.
  const grab = ss(POP + 1, POP + 15, f), faint = ss(POP + 12, B_END + 22, f);
  if (f < B_END) {
    // one full-weight pose whose chest-space wrist goals glide along a path (no bone slerp blend: that made the hands jump)
    const k = grab * (1 - 0.55 * faint), bulge = 0.1 * Math.sin(Math.PI * clamp01(grab * 1.0)) * (1 - faint);
    const hand = (hang: V3, chest: V3): V3 => [lerp(hang[0], chest[0], k), lerp(hang[1], chest[1], k), lerp(hang[2], chest[2], k) + bulge];
    const handsChest: PoseDef = {
      ...SUIT_STAND, spine: [1 + 11 * faint, 0, 3 * faint], neck: [10 * grab + 10 * faint, 0, 0], head: [12 * grab + 8 * faint, 0, 4 * faint],
      ikL: { hand: hand([0.284, -0.155, 0.04], [0.14, 0.2, 0.3]), pole: [0.6, -0.2, 0.1], space: "chest", rot: [-20 * k, -50 * k, 0] },
      ikR: { hand: hand([-0.284, -0.155, 0.04], [-0.02, 0.18, 0.32]), pole: [-0.6, -0.2, 0.1], space: "chest", rot: [-20 * k, 50 * k, 0] },
    };
    const pose: PoseInput = handsChest;
    const position = lerp3(MAN, SEAT, 0.14 * faint);
    return { pose, position, look: [0, -10 * grab * (1 - 0.5 * faint)], ...exprSeq(f, [[0, "tense"], [POP + 1, "alarm"], [POP + 10, "worried"], [POP + 21, "limp"]]), pop };
  }
  if (f < C_END) return { pose: SLUMP, position: SEAT, look: [0, 0], expr: "limp", pop };   // off-screen (D11c1)
  // c2: out cold on the bench, then the air comes back: the head comes up, he sits up and waves at the window
  const up = ss(MIST0 + 9, MIST0 + 20, f), wave = ss(MIST0 + 21, MIST0 + 28, f);
  const w = Math.sin((f - MIST0 - 21) * 0.42);
  const reachR: IK | undefined = wave > 0 ? { hand: [lerp(-0.33, -0.3, wave), lerp(0.52, 1.36 + 0.03 * w, wave), lerp(0.1, 0.36, wave)], pole: [-0.9, 0.7, -0.1], rot: [0, lerp(0, 10 * w, wave), lerp(0, -10 + 14 * w, wave)] } : undefined;
  return {
    pose: [SLUMP, { pose: SITUP, w: up }], position: SEAT, look: [6 * up, -4 * up], reachR,
    ...exprSeq(f, [[0, "limp"], [MIST0 + 14, "groggy"], [MIST0 + 30, "smile"]]), pop,
  };
}
const Volunteer: React.FC<{ f: number }> = ({ f }) => {
  const v = volunteer(f);
  return <Suit60 pose={v.pose} t={f / 30} f={f} position={v.position} rotationY={-4} look={v.look} expr={v.expr} blink={v.blink} reachR={v.reachR} reachL={v.reachL} hose={{ pop: v.pop, outlet: CH.hoseOut }} />;
};

// ================================================================ the engineers (at the console, facing the chamber)
/** console-local point -> the person space of an operator standing at `at` (console-local feet), facing local -z */
const toOp = (at: V3, p: V3): V3 => [-(p[0] - at[0]), p[1], -(p[2] - at[2])];
const OP_YAW = CON.yaw / D2R + 180;
type Op = { i: 0 | 1; f: number };
function engineer({ i, f }: Op) {
  const t = f / 30, at = i === 0 ? CON_L.op1 : CON_L.op2;
  const desk = (x: number): IK => ({ hand: toOp(at, [at[0] + x, CON.top + 0.04, 0.2]), pole: [x < 0 ? 0.8 : -0.8, 0.6, -0.3], rot: [-80, 0, 0] });
  const reachL: IK | undefined = desk(-0.24);
  let reachR: IK | undefined = desk(0.24);
  let look: [number, number] = [0, -6], spine = 9, expr: { expr: ExprName; blink?: number } = { expr: "neutral" };
  if (i === 0) {
    // operator 1: looks up at the viewport (to his left front), then down at his dials
    look = [lerp(26, 6, ss(SEG.s11 + 38, SEG.s11 + 54, f)), lerp(2, -14, ss(SEG.s11 + 38, SEG.s11 + 54, f))];
    expr = exprSeq(f, [[0, "neutral"], [W.sixties + 2, "wary"], [POP + 4, "tense"]]);
  } else {
    // operator 2: the lever man. c1: the needle at zero -> grabs the lever, pulls, watches the needle, breathes out
    look = [lerp(-10, -34, ss(SEG.s11 - 12, SEG.s11 + 28, f)), -14];
    if (f >= B_END) {
      const reach = ss(B_END, LEVER, f), pull = ss(LEVER, LEVER + 12, f), relief = ss(LEVER + 24, LEVER + 32, f);
      const knob = leverKnob(pull), wrist: V3 = [knob[0], knob[1] + 0.05 + 0.04, knob[2] + 0.06];
      const rest = toOp(at, [at[0] + 0.24, CON.top + 0.04, 0.2]), aim = toOp(at, wrist);
      reachR = { hand: lerp3(rest, aim, reach), pole: [-0.9, 0.5, -0.3], rot: [lerp(-80, -20, reach), 0, 0] };
      look = [lerp(-30, -42, reach), lerp(-20, -24, reach)];
      spine = lerp(14, 6, relief) + 6 * reach * (1 - relief);
      expr = exprSeq(f, [[0, "tense"], [LEVER + 28, "smile"]]);
    }
  }
  const pose: PoseDef = { hipL: [0, 0, 2.5], hipR: [0, 0, -2.5], spine: [spine, 0, 0], neck: [2, 0, 0], head: [-2, 0, 0] };
  return { pose, reachL, reachR, look, ...expr, t };
}
const Engineer: React.FC<Op> = (o) => {
  const e = engineer(o), at = o.i === 0 ? CON_L.op1 : CON_L.op2;
  return <You spec={ENGINEERS[o.i]} seed={ENG_SEEDS[o.i]} pose={e.pose} t={e.t} position={conWorld(at)} rotationY={OP_YAW} look={e.look} expr={e.expr} blink={e.blink} reachL={e.reachL} reachR={e.reachR} />;
};

/** console state over the whole segment */
const consoleAt = (f: number) => {
  const drop = ss(POP + 1, POP + 10, f), back = ss(LEVER + 4, LEVER + 26, f);
  const over = 0.03 * Math.sin(Math.PI * ss(LEVER + 20, LEVER + 34, f));
  return { gauge: lerp(lerp(0.52, 0.04, drop), 0.6, back) + over, lever: ss(LEVER, LEVER + 12, f), alarm: ss(POP + 2, POP + 10, f) * (1 - ss(LEVER + 16, LEVER + 28, f)), f };   // fades in/out (no hard flip)
};

// ================================================================ the scenes
const World: React.FC<{ f: number; inside: boolean; mist?: boolean }> = ({ f, inside, mist }) => (
  <>
    {inside ? <ChamberInLights /> : <HallLights />}
    <ChamberSet />
    <HallLampTubes />
    <Console {...consoleAt(f)} />
    <Engineer i={0} f={f} />
    <Engineer i={1} f={f} />
    <Volunteer f={f} />
    <Cable a={[CH.cart[0] + 0.2, 0.1, CH.cart[2] - 0.15]} b={[CH.cart[0] + 1.6, 0.03, CH.cart[2] - 1.2]} sag={0.02} r={0.014} />
    <Cable a={conWorld([-0.7, 0.05, -0.4])} b={[-1.9, 0.02, 2.75]} sag={0.0} r={0.02} />
    {mist ? <ChamberMist f={f} f0={MIST0} /> : null}
  </>
);

// cameras
const camA = (f: number) => {
  // a slow push toward the viewport (checked: background <= ~5 px/frame median, 10 max (near floor) at 1080 wide)
  const u = trap((f - SEG.s11) / (A_END - SEG.s11), 0.25);
  return {
    pos: lerp3([2.4, 1.4, 11.5], [1.6, 1.4, 9.8], u),
    look: lerp3([-0.4, 2.3, 3], [-0.1, 1.7, 3], u),
    fov: lerp(46, 40, u),
  };
};
const C1_CAM_A = conWorld([1.95, 1.45, -0.8]), C1_CAM_B = conWorld([1.8, 1.42, -0.72]);
const C1_LOOK = conWorld([0.45, 1.1, 0.1]);

export const shotsD = (): Shot[] => [
  {
    id: "D11a-hall", from: SEG.s11, to: A_END, look: "interior", ink: false, bloom: 0.5,
    cam: [{ f: SEG.s11, pos: (f) => camA(f).pos, look: (f) => camA(f).look, fov: (f) => camA(f).fov }],
    dof: { blur: (f) => 1.5 + 1.0 * ss(SEG.s11 + 40, A_END, f), focus: (f) => lerp(8.6, 6.9, ss(SEG.s11, A_END, f)) },
    scene: ({ f }) => <World f={f} inside={false} />,
  },
  {
    id: "D11b-pop", from: A_END, to: B_END, look: "interior", ink: false, bloom: 0.5, fov: 52,
    cam: [
      { f: A_END, pos: [0.3, 1.46, 2.67], look: [-0.38, 1.13, 0.9] },     // locked off (speed QA): only he moves
    ],
    dof: { blur: 2.5, focus: [-0.38, 1.15, 0.95] },
    scene: ({ f }) => <World f={f} inside />,
  },
  {
    id: "D11c1-lever", from: B_END, to: C_END, look: "interior", ink: false, bloom: 0.5, fov: 46,
    cam: [
      { f: B_END, pos: C1_CAM_A, look: C1_LOOK },
      { f: B_END, dur: C_END - B_END, pos: C1_CAM_B, look: C1_LOOK },
    ],
    dof: { blur: 2.5, focus: conWorld([0.85, 1.05, 0.0]) },
    scene: ({ f }) => <World f={f} inside={false} />,
  },
  {
    id: "D11c2-wave", from: C_END, to: S12, look: "interior", ink: false, bloom: 0.55, fov: 36,
    cam: [
      { f: C_END, pos: [0.3, 1.46, 4.3], look: [-0.36, 1.24, 1.5] },
      { f: C_END, dur: S12 - C_END, pos: [0.26, 1.45, 4.1], look: [-0.36, 1.24, 1.5] },
    ],
    dof: { blur: 2, focus: [-0.4, 1.1, 0.6] },
    scene: ({ f }) => <World f={f} inside={false} mist />,
  },
  ...D11d(S12, SEG.end),
];
