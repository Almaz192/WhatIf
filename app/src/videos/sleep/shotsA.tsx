// What If 05 "No Sleep": agent A's shots - the hook s1 [SEG.s1, SEG.s2) and the ending s15 [SEG.s15, SEG.end).
// Sets: world/sleep/parents.tsx (his parents' living room at 3 AM), parentsBed.tsx (their bedroom), D's street.tsx (A5).
//   A1  [0, 95)      "What if you never needed to sleep? Three AM." From the TV: a quick push in on him wide awake on the
//                    couch, cereal bowl on his belly, spoon to the mouth (bites 12, 50), chewing; the wall clock reads 3:00.
//   A2  [95, 128)    "Everyone's asleep." His parents in bed, high angle from the foot, slow push: mom asleep, dad snoring.
//   Draft 2 (owner: "the couch and the burglar in one frame, camera at the other end of the room, wider lens"): A3 and A4
//   are ONE wide setup from the far end of the room (beside the TV, fov 60-64): the hero on the couch in front, the sash
//   window behind him on the right, so the burglar climbs in BEHIND the oblivious hero.
//   A3  [128, 188)   "A burglar climbs through the window": wide, slow push. The hero eats (bites 148, 178), watching TV;
//                    behind him the burglar peeks in, the lower sash slides up (132-144), he climbs in (144-166) and
//                    tiptoes behind the couch toward the hero's shoulder with his empty sack (166-192).
//   A4  [188, 305)   "...and finds you on the couch, watching TV. You wave. He runs.": a cut in to a tighter version of the
//                    same setup (both faces big, the window still in). The burglar looks down, sees him and freezes
//                    (jolt 192-197, shock); the hero keeps eating (bite 204), then slowly turns his head to him (226-238),
//                    deadpan; the sack slips from the burglar's hand (243, thud ~250); the hero waves with the spoon
//                    (256-282); the burglar spins (283), scrambles to the window and dives out (296-304) while the hero
//                    turns back to the TV (288-300) and takes another spoonful (303).
//   A5  [305, 338)   "Nobody even woke up.": the street at night, every window dark except their warm living room (as D2); the burglar
//                    sprints across the lawn toward us and out of frame.
//   A15 [1734, end)  "Would you give up sleep? Yes or no? Follow for more.": the same couch at 3 AM, a slow push; he eats,
//                    turns his head to us (1752-1762) and raises one eyebrow (1766), small head tilts on "Yes" / "no".
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { Person } from "../../cast/people";
import type { PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { LR, LivingRoom, LivingLight } from "../../world/sleep/parents";
import { PB, ParentsBedroom, ParentsLight } from "../../world/sleep/parentsBed";
import { tiptoe, freeze, climbIn, Sack } from "../../world/sleep/burglar";
import { NightStreet, WinCtl } from "../../world/sleep/street";
import { PARENTS, MOM_SEED, DAD_SEED } from "./cast";
import { SEG, W } from "./timeline";
import { CouchHero, Burglar, BUR, BUR_SCALE, chewExpr, exprSeq, ss, lerp, lerp3, V3 } from "./shotsA_kit";
import { fk } from "../../cast/rig";
import { youRig, youHand } from "../../cast/You";

// ---------------------------------------------------------------- frames
const F = {
  a2: W.everyone,                 // 95
  a3: W.burglar - 4,              // 128 ("A burglar")
  sashUp: [132, 144] as [number, number],
  climb: [144, 166] as [number, number],
  a4: W.finds,                    // 188
  stop: 192,                      // he stops behind the couch and freezes
  turn: [226, 238] as [number, number],
  drop: 243,                      // the sack slips from his raised hand
  back: [288, 300] as [number, number],   // the hero turns back to the TV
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
  return burglarFind(f);
};

// ================================================================ A3 -> A4: sneak, freeze, flee (draft 2: one wide setup)
// After the climb he tiptoes along the back wall, behind the couch, toward the hero's left shoulder (TIP_YAW: sideways,
// his head turned to the room), looks down (184-190), sees him and freezes (192-197): the body squares to the camera
// (BYAW), the eyes stay on the hero. At "runs" he spins to the window, two scrambling steps, dives out.
const BP: V3 = [-0.8, 0, 2.2];
const TIP_YAW = 112, BYAW = 160;
const R0: V3 = [-1.62, 0, 2.36];
/** where the hero's head is, seen from the burglar: [yaw rel. to his body, pitch] for a body yaw */
const lookAtHero = (yaw: number): Look => {
  const d = [-0.12 - BP[0], 1.15 - 1.62, 1.3 - BP[2]];
  const a = (Math.atan2(d[0], d[2]) * 180) / Math.PI;
  const pitch = (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI;
  return [a - yaw, pitch];
};
function burglarFind(f: number): BState {
  const t = f / 30;
  const tt = (f - F.climb[1]) / 30;
  const e = exprSeq(f, [[0, "wary"], [F.stop, "shock"]]);
  if (f < F.stop) {
    const position = lerp3(O_IN, BP, ss(F.climb[1] + 2, F.stop + 2, f));
    const yaw = lerp(180, TIP_YAW, ss(F.climb[1], F.climb[1] + 8, f));
    const w = ss(F.climb[1], F.climb[1] + 6, f);
    const scan: Look = [30 + 22 * Math.sin(tt * 2.6), -6];
    const down = ss(F.a4 - 4, F.stop, f), h = lookAtHero(TIP_YAW);
    return {
      pose: [climbIn(1), { pose: tiptoe(tt), w }], position, rotationY: yaw, t, ...e,
      look: [lerp(scan[0], h[0], down), lerp(scan[1], h[1], down)],
    };
  }
  const t0 = (F.stop - F.climb[1]) / 30;
  if (f < F.run) {
    const u = ss(F.stop, F.stop + 5, f);
    const yaw = lerp(TIP_YAW, BYAW, ss(F.stop, F.stop + 7, f));
    const jolt = ss(F.wave + 2, F.wave + 5, f) * (1 - ss(F.wave + 5, F.wave + 12, f));   // a second jolt at the wave
    const h = lookAtHero(yaw);
    return { pose: freeze(t0, u), position: [BP[0], BP[1] + 0.03 * jolt, BP[2]], rotationY: yaw, look: [h[0], h[1] + 6 * jolt], t, ...e };
  }
  // spin to the window (283-287), scramble (287-296) turning toward the opening, dive out (296-304)
  const yaw = f < F.run + 4 ? lerp(BYAW, 283, ss(F.run, F.run + 4, f)) : lerp(283, 352, ss(F.run + 6, F.dive[0], f));
  if (f < F.dive[0]) {
    const u = ss(F.run + 3, F.dive[0], f);
    return { pose: "scramble", position: lerp3(BP, R0, u), rotationY: yaw, look: [0, 0], expr: "scared", t: t * 1.2 };
  }
  const u = (f - F.dive[0]) / (F.dive[1] - F.dive[0]);
  const position: V3 = [lerp(R0[0], -1.72, u), 0.55 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 0.9)), lerp(R0[2], LR.Z1 + 1.3, u)];
  return { pose: "dive", position, rotationY: 352, look: [0, 0], expr: "scared", t };
}
/** the sack slips from his raised left hand at F.drop and falls behind the couch (sound: thud ~250) */
const SACK_LOCAL: V3 = [0, -0.08, 0.02];
const sackAtDrop = (() => {
  let c: V3 | null = null;
  return (): V3 => {
    if (c) return c;
    const b = burglarFind(F.drop);
    const h = youHand({ spec: BUR, pose: b.pose, t: b.t, position: b.position, rotationY: b.rotationY, scale: BUR_SCALE, look: b.look }, 1, SACK_LOCAL);
    return (c = [h.x, h.y, h.z]);
  };
})();
const DroppedSack: React.FC<{ f: number }> = ({ f }) => {
  const s0 = sackAtDrop();
  const u = Math.min(1, Math.max(0, (f - F.drop) / 7));
  const y = lerp(s0[1], 0.08, u * u), flop = ss(0.7, 1.3, u * 1.25);
  return <Sack position={[s0[0], y, s0[2] + 0.06 * u]} swing={[1.45 * flop, 0.25 * flop]} />;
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
// A3 / A4 camera: from the far end of the room, beside the TV (x -0.5..-0.6, the window side of it), looking at the couch
const CAM_W0: V3 = [-0.62, 1.27, -2.08], CAM_W1: V3 = [-0.6, 1.27, -1.85], LOOK_W: V3 = [-0.75, 1.22, 2.2];
const CAM_T0: V3 = [-0.5, 1.3, -1.4], CAM_T1: V3 = [-0.49, 1.3, -1.3], LOOK_T: V3 = [-0.55, 1.3, 2.2];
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
      // draft 2: the wide setup from the far end of the room (beside the TV): the hero in front, the window behind him
      id: "A3-wide", from: F.a3, to: F.a4, look: "night", bloom: 0.55,
      cam: [
        { f: F.a3, cut: true, pos: CAM_W0, look: LOOK_W, fov: 64 },
        { f: F.a3, dur: F.a4 - F.a3, pos: CAM_W1, look: LOOK_W, fov: 64 },
      ],
      scene: ({ f }) => (
        <>
          {couchScene(f, <CouchHero f={f} bites={[148, 178]} look={[0, -3]} />, sashOpen(f))}
          <Burglar {...burglarA3(f)} />
        </>
      ),
    },
    {
      // the same setup, cut in closer: both faces big, the window still in frame for the escape
      id: "A4-two", from: F.a4, to: F.a5, look: "night", bloom: 0.55,
      cam: [
        { f: F.a4, cut: true, pos: CAM_T0, look: LOOK_T, fov: 56 },
        { f: F.a4, dur: F.a5 - F.a4, pos: CAM_T1, look: LOOK_T, fov: 55 },
      ],
      scene: ({ f }) => {
        const k = ss(F.turn[0], F.turn[1], f), kb = ss(F.back[0], F.back[1], f), kf = ss(F.run + 2, F.back[0], f);
        const look: Look = [lerp(lerp(lerp(0, 36, k), 44, kf), 0, kb), lerp(lerp(-3, 16, k), -3, kb)];
        const wave = ss(F.wave - 5, F.wave + 1, f) * (1 - ss(F.wave + 19, F.wave + 25, f));
        const bites = [204, 303];
        const seq = exprSeq(f, [[0, "neutral"], [F.turn[1] + 3, "deadpan"], [F.back[0] + 1, "neutral"]]);
        const shown = f < F.turn[0] || f >= F.back[0] + 4 ? { expr: chewExpr(f, bites), blink: seq.blink } : seq;
        const b = burglarFind(f);
        return (
          <>
            {couchScene(f, <CouchHero f={f} bites={bites} look={look} expr={shown.expr} blink={shown.blink} wave={wave} waveT={(f - F.wave) / 30} wavePos={[-0.2, 1.42, 0.3]} />, 1)}
            <Burglar {...b} sack={f < F.drop ? "left" : "none"} />
            {f >= F.drop ? <DroppedSack f={f} /> : null}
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
