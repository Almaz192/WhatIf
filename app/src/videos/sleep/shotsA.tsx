// What If 05 "No Sleep": agent A's shots - the hook s1 [SEG.s1, SEG.s2) and the ending s15 [SEG.s15, SEG.end).
// Sets: world/sleep/parents.tsx (his parents' living room at 3 AM), parentsBed.tsx (their bedroom), D's street.tsx (A5).
//   A1  [0, 95)      "What if you never needed to sleep? Three AM." From the TV: a quick push in on him wide awake on the
//                    couch, cereal bowl on his belly, spoon to the mouth (bites 12, 50), chewing; the wall clock reads 3:00.
//   A2  [95, 128)    "Everyone's asleep." His parents in bed, high angle from the foot, slow push: mom asleep, dad snoring.
//   A3  [128, 188)   "A burglar climbs through the window": inside, facing the sash window: the masked burglar peeks in, the
//                    lower sash slides up (132-144), he climbs in (144-166) and tiptoes toward us with his empty sack.
//   A4a [188, 250)   "...and finds you on the couch, watching TV": the burglar's view - the hero in profile, lit by the TV,
//                    eats a spoonful (bite 200), then slowly turns his head to us (226-238) and stares, deadpan.
//   A4b [250, 305)   "You wave. He runs.": a two-shot from the TV: the burglar frozen by the couch; the hero gives a small
//                    friendly wave with the spoon (256-282); the burglar spins round (283), scrambles to the window and
//                    dives out (296-303).
//   A5  [305, 338)   "Nobody even woke up.": the street at night, every window dark except their warm living room (as D2); the burglar
//                    sprints across the lawn toward us and out of frame.
//   A15 [1734, end)  "Would you give up sleep? Yes or no? Follow for more.": the same couch at 3 AM, a slow push; he eats,
//                    turns his head to us (1752-1762) and raises one eyebrow (1766), small head tilts on "Yes" / "no".
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { Person } from "../../cast/people";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { LR, LivingRoom, LivingLight } from "../../world/sleep/parents";
import { PB, ParentsBedroom, ParentsLight } from "../../world/sleep/parentsBed";
import { tiptoe, freeze, climbIn, Sack } from "../../world/sleep/burglar";
import { NightStreet, WinCtl } from "../../world/sleep/street";
import { PARENTS, MOM_SEED, DAD_SEED } from "./cast";
import { SEG, W } from "./timeline";
import { CouchHero, Burglar, BUR, exprSeq, ss, lerp, lerp3, V3 } from "./shotsA_kit";
import { fk } from "../../cast/rig";
import { youRig } from "../../cast/You";

// ---------------------------------------------------------------- frames
const F = {
  a2: W.everyone,                 // 95
  a3: W.burglar - 4,              // 128 ("A burglar")
  sashUp: [132, 144] as [number, number],
  climb: [144, 166] as [number, number],
  a4a: W.finds,                   // 188
  turn: [226, 238] as [number, number],
  a4b: 250,
  wave: W.wave,                   // 261
  run: W.runs,                    // 283
  dive: [296, 304] as [number, number],
  a5: W.nobody,                   // 305
};
type Look = [number, number, number?];
type BState = { pose: PoseInput; position: V3; rotationY: number; look: Look; expr: ExprName; t: number; reachL?: { hand: V3 }; reachR?: { hand: V3 } };

// ================================================================ the couch (A1, A3, A4, A15)
const couchScene = (f: number, hero: React.ReactNode, win = 0) => (
  <>
    <LivingRoom f={f} win={win} />
    <LivingLight f={f} />
    {hero}
  </>
);

// ================================================================ A2: the parents asleep
const ParentsAsleep: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const snoreOpen = Math.sin((2 * Math.PI * (f - F.a2)) / 26) > -0.2;    // dad's snore: mouth hangs open, closes, opens
  const bm = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 3.6), bd = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 2.9 + 1);
  return (
    <>
      <ParentsBedroom breath={[bm, bd]} />
      <ParentsLight />
      <Person spec={PARENTS.mom} seed={MOM_SEED} headOnly position={PB.heads.mom} rotationY={0} look={[0, 90, -14]} expr="asleep" t={t} />
      <Person spec={PARENTS.dad} seed={DAD_SEED} headOnly position={PB.heads.dad} rotationY={0} look={[0, 90 + 4 * bd, 12]} expr={snoreOpen ? "snore" : "asleep"} t={t} />
    </>
  );
};

// ================================================================ A3: the burglar climbs in
const WX = (LR.win.x0 + LR.win.x1) / 2;
const O_OUT: V3 = [WX, LR.yard, LR.Z1 + 0.5];
const O_SILL: V3 = [WX, -0.12, LR.Z1 + 0.05];
const O_IN: V3 = [WX + 0.1, 0, LR.Z1 - 0.42];
const clampU = (x: number) => Math.min(1, Math.max(0, x));
const sashOpen = (f: number) => ss(F.sashUp[0], F.sashUp[1], f);
const TIP_V = (2 * 0.32) / 0.9;                       // m/s of the sneak
const burglarA3 = (f: number): BState => {
  const t = f / 30;
  if (f < F.climb[0]) {
    // outside, crouched at the glass; then both hands push the lower sash up
    const o = sashOpen(f), yRail = LR.win.y0 + LR.win.lift * o + 0.02 - O_OUT[1];
    const push = ss(F.sashUp[0] - 3, F.sashUp[0], f);
    const reachL = push > 0 ? { hand: [0.26, lerp(1.25, yRail, push), 0.4] as V3 } : undefined;
    const reachR = push > 0 ? { hand: [-0.26, lerp(1.25, yRail, push), 0.4] as V3 } : undefined;
    return { pose: climbIn(0), position: O_OUT, rotationY: 180, look: [8 * Math.sin(t * 2.2), 4], reachL, reachR, expr: "wary", t };
  }
  if (f < F.climb[1]) {
    const u = (f - F.climb[0]) / (F.climb[1] - F.climb[0]);
    const position = u < 0.5 ? lerp3(O_OUT, O_SILL, ss(0, 0.5, u)) : lerp3(O_SILL, O_IN, ss(0.5, 1, u));
    // draft 1 QA: the hands used to drop off the sash rail in one frame at climb start (a visible pop); now they
    // glide from the rail to where the climb pose puts them over the first 6 frames of the climb
    const let_go = ss(F.climb[0], F.climb[0] + 6, f);
    if (let_go < 1) {
      const yRail = LR.win.y0 + LR.win.lift + 0.02 - O_OUT[1];
      const m = fk(youRig({ spec: BUR, pose: climbIn(u), t }));
      const nat = (b: "haL" | "haR"): V3 => { const v = new THREE.Vector3().setFromMatrixPosition(m[b]); return [v.x, v.y, v.z]; };
      const hold = (x: number, b: "haL" | "haR") => ({ hand: lerp3([x, yRail, 0.4], nat(b), let_go) });
      return { pose: climbIn(u), position, rotationY: 180, look: [0, 0], expr: "wary", t, reachL: hold(0.26, "haL"), reachR: hold(-0.26, "haR") };
    }
    return { pose: climbIn(u), position, rotationY: 180, look: [0, 0], expr: "wary", t };
  }
  const tt = (f - F.climb[1]) / 30;
  const position: V3 = [O_IN[0], 0, O_IN[2] - TIP_V * Math.max(0, tt - 0.1)];
  const w = ss(F.climb[1], F.climb[1] + 6, f);
  return { pose: [climbIn(1), { pose: tiptoe(tt), w }], position, rotationY: 180, look: [26 * Math.sin(tt * 2.6), -6], expr: "wary", t };
};

// ================================================================ A4b: the wave and the escape
// The burglar stands behind the couch by the window, facing the camera (TV side), frozen; the hero sits in front of
// him, deadpan to camera, and waves over his shoulder; at "runs" the burglar spins and dives out of the window.
const BP: V3 = [-1.25, 0, 2.12];
const BYAW = 150;
const burglarA4b = (f: number): BState => {
  const t = f / 30;
  if (f < F.run) {
    const u = ss(F.a4b - 4, F.a4b + 2, f);
    const jolt = ss(F.wave + 2, F.wave + 5, f) * (1 - ss(F.wave + 5, F.wave + 12, f));   // a second jolt at the wave
    const pose: PoseDef = freeze(0.21, u);
    return { pose, position: [BP[0], BP[1] + 0.03 * jolt, BP[2]], rotationY: BYAW, look: [-6, 2 + 6 * jolt], expr: "shock", t };
  }
  // spin to the window (283-287), two scrambling steps (287-296), dive out (296-304)
  const R0: V3 = [-1.62, 0, 2.36];
  const yaw = lerp(BYAW, -30, ss(F.run, F.run + 4, f));
  if (f < F.dive[0]) {
    const u = ss(F.run + 3, F.dive[0], f);
    return { pose: "scramble", position: lerp3(BP, R0, u), rotationY: yaw, look: [0, 0], expr: "scared", t: t * 1.2 };
  }
  const u = (f - F.dive[0]) / (F.dive[1] - F.dive[0]);
  const position: V3 = [lerp(R0[0], -1.72, u), 0.55 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 0.9)), lerp(R0[2], LR.Z1 + 1.3, u)];
  return { pose: "dive", position, rotationY: -8, look: [0, 0], expr: "scared", t };
};
/** at the freeze he drops his empty sack: it falls from his raised left hand behind the couch (sound: thud ~256) */
const SACK0: V3 = [-1.47, 1.45, 1.88];
const DroppedSack: React.FC<{ f: number }> = ({ f }) => {
  const u = Math.min(1, Math.max(0, (f - F.a4b) / 7));
  const y = lerp(SACK0[1], 0.08, u * u), flop = ss(0.7, 1.3, u * 1.25);
  return <Sack position={[SACK0[0], y, SACK0[2] + 0.06 * u]} swing={[1.45 * flop, 0.25 * flop]} />;
};

// ================================================================ A5: the street
// the same as D's D2 (shotsD s2Windows) for the parents' house: the living room warm, the porch light on
const s5Windows: WinCtl = (h, k) => (h.alias === "parents" ? (k === 0 ? [1, "#ffd08c"] : k === 5 ? 0.9 : 0) : 0);
const RUN0: V3 = [13.4, 0, 0.6], RUN1: V3 = [8.2, 0, 5.6];
const burglarA5 = (f: number): BState => {
  const u = (f - F.a5) / (SEG.s2 - F.a5);
  const d = Math.hypot(RUN1[0] - RUN0[0], RUN1[2] - RUN0[2]) * u;
  const yaw = (Math.atan2(RUN1[0] - RUN0[0], RUN1[2] - RUN0[2]) * 180) / Math.PI;
  const back = 34 * ss(F.a5 + 8, F.a5 + 14, f) * (1 - ss(F.a5 + 22, F.a5 + 28, f));
  return { pose: "run", position: lerp3(RUN0, RUN1, u), rotationY: yaw, t: (d / 3.1) * 1.35 + 0.1, look: [back, 0], expr: "scared" };
};

// ================================================================ shots
export const shotsA = (): Shot[] => {
  const end = SEG.end, s15 = SEG.s15;
  const none = { expr: undefined, blink: undefined };
  return [
    {
      id: "A1-couch", from: SEG.s1, to: F.a2, look: "night", bloom: 0.55, fov: 40,
      cam: [
        { f: 0, cut: true, pos: [0.06, 1.22, -1.55], look: [-0.06, 1.12, 1.36] },
        { f: 0, dur: 28, pos: [0.02, 1.24, -0.4], look: [-0.07, 1.22, 1.36] },
        { f: 28, dur: F.a2 - 28, pos: [0.01, 1.24, -0.22], look: [-0.07, 1.23, 1.36] },
      ],
      scene: ({ f }) => {
        const e = f < 77 ? none : exprSeq(f, [[0, "neutral"], [80, "smirk"]]);
        return couchScene(f, <CouchHero f={f} bites={[12, 50]} look={[0, -3]} expr={e.expr} blink={e.blink} />);
      },
    },
    {
      id: "A2-parents", from: F.a2, to: F.a3, look: "night", bloom: 0.5, fov: 60,
      cam: [
        { f: F.a2, cut: true, pos: [0.02, 2.34, 0.12], look: [0.0, 0.62, -1.3] },
        { f: F.a2, dur: F.a3 - F.a2, pos: [0.02, 2.3, -0.06], look: [0.0, 0.62, -1.32] },
      ],
      scene: ({ f }) => <ParentsAsleep f={f} />,
    },
    {
      id: "A3-window", from: F.a3, to: F.a4a, look: "night", bloom: 0.55, fov: 50,
      cam: [
        { f: F.a3, cut: true, pos: [-1.3, 1.2, 0.2], look: [-1.68, 1.18, 2.7] },
        { f: F.a3, dur: F.a4a - F.a3, pos: [-1.32, 1.18, 0.05], look: [-1.66, 1.1, 2.6] },
      ],
      scene: ({ f }) => (
        <>
          {couchScene(f, null, sashOpen(f))}
          <Burglar {...burglarA3(f)} />
        </>
      ),
    },
    {
      id: "A4a-finds", from: F.a4a, to: F.a4b, look: "night", bloom: 0.55, fov: 40,
      cam: [
        { f: F.a4a, cut: true, pos: [-1.3, 1.5, 0.4], look: [-0.14, 1.12, 1.42] },
        { f: F.a4a, dur: F.a4b - F.a4a, pos: [-1.18, 1.47, 0.5], look: [-0.14, 1.13, 1.42] },
      ],
      scene: ({ f }) => {
        const k = ss(F.turn[0], F.turn[1], f);
        const e = f < F.turn[0] ? none : exprSeq(f, [[0, "neutral"], [F.turn[1] + 3, "deadpan"]]);
        return couchScene(f, <CouchHero f={f} bites={[200]} look={[lerp(0, 49, k), lerp(-3, 10, k)]} expr={e.expr} blink={e.blink} />, 1);
      },
    },
    {
      id: "A4b-wave", from: F.a4b, to: F.a5, look: "night", bloom: 0.55, fov: 50,
      cam: [
        { f: F.a4b, cut: true, pos: [0.4, 1.24, -0.62], look: [-0.55, 1.34, 1.72] },
        { f: F.a4b, dur: F.a5 - F.a4b, pos: [0.34, 1.24, -0.44], look: [-0.56, 1.34, 1.72] },
      ],
      scene: ({ f }) => {
        const wave = ss(F.wave - 5, F.wave + 1, f) * (1 - ss(F.wave + 19, F.wave + 25, f));
        const e = { expr: "deadpan" as const, blink: undefined };
        const look: Look = [-12, 2];
        return (
          <>
            {couchScene(f, <CouchHero f={f} look={look} expr={e.expr} blink={e.blink} wave={wave} waveT={(f - F.wave) / 30} wavePos={[-0.3, 1.22, 0.32]} />, 1)}
            <Burglar {...burglarA4b(f)} sack="none" />
            <DroppedSack f={f} />
          </>
        );
      },
    },
    {
      id: "A5-street", from: F.a5, to: SEG.s2, look: "night", ink: false, bloom: 0.6, fov: 40,
      cam: [
        { f: F.a5, cut: true, pos: [6.4, 1.0, 9.6], look: [10.8, 1.5, 2.0] },
        { f: F.a5, dur: SEG.s2 - F.a5, pos: [6.3, 1.0, 9.8], look: [10.2, 1.4, 2.6] },
      ],
      scene: ({ f }) => (
        <>
          <NightStreet sky={0} moonAt={[-60, 22]} windows={s5Windows} litLamps={[]} lampsOn={0.4} target={[9, 1, 3]} shadow={14} cars={false} />
          <Burglar {...burglarA5(f)} sack="none" light={{ gain: 1.15, tint: 0.3 }} />
        </>
      ),
    },
    {
      id: "A15-eyebrow", from: s15, to: end, look: "night", bloom: 0.55, fov: 40,
      cam: [
        { f: s15, cut: true, pos: [0.03, 1.26, -0.55], look: [-0.07, 1.3, 1.36] },
        { f: s15, dur: end - s15, pos: [0.01, 1.25, -0.2], look: [-0.07, 1.31, 1.36] },
      ],
      scene: ({ f }) => {
        const k = ss(1752, 1762, f);
        const tilt = 6 * Math.sin(Math.PI * ss(W.yes - 2, W.yes + 10, f)) - 6 * Math.sin(Math.PI * ss(W.no - 2, W.no + 10, f));
        const e = f < 1763 ? none : exprSeq(f, [[0, "neutral"], [1766, "eyebrow"]]);
        return couchScene(f, <CouchHero f={f} bites={[1741]} look={[lerp(-6, 0, k), lerp(-16, 0, k), tilt]} expr={e.expr} blink={e.blink} />);
      },
    },
  ];
};
