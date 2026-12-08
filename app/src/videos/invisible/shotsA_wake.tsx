// What If 02 "Invisible" draft 2, the new first line "What if you woke up invisible... for one day?" (agent W): the
// morning in HIS small bedroom (world/inv/bedroom.tsx), v2 frames [0, WAKE_END), every beat on the word frames in `H`.
// Front / side cameras, one slow glide each; A2 (the ticket checker) follows with a hard cut, so it ends on action.
//   W1-wake  [0, S2)          "What if you woke up invisible..."  wide from the foot-right corner, the morning sun
//                             through the window lands on his face; asleep -> eyes open on "woke" -> sits up on "up" into a
//                             big stretch + yawn -> on "invisible" the glass sweeps out from his raised hands down over
//                             him (his shadow on the pillow goes) -> he lowers his hands and stares at them (wonder) ->
//                             a big grin, hands spread (cut on that action). The camera glides in and up as he rises.
//   W2-clock [S2, WAKE_END)   "for one day?"  closer, from the foot of the bed: the alarm clock on the sill reads 7:00;
//                             on "for" he glances at it (focus racks to the clock), on "one" his eyes go wide, on "day" he
//                             whips back with an excited grin, flings the duvet back, swivels 3/4 toward us, swings his
//                             legs out and springs up off the bed (cut as he comes up, arms flying). The camera dollies
//                             right with him all shot long, so he never leaves the frame.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { You, youHead } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import { Bedroom } from "../../world/inv/bedroom";
import { Duvet } from "../../world/inv/bedroomDuvet";
import { bedPose, BED0, BedState } from "../../world/inv/bedroomPoses";
import { BR, SUN, HERO_BED, V3 } from "../../world/inv/bedroomLayout";
import { H, T2, WAKE_END } from "./timeline";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const F = { for: T2.at("for"), one: T2.at("one") };
/** the cut W1 -> W2: on the grin, hands still spreading */
const S2 = H.invisibleEnd + 4;
/** the duvet's top edge: over his chest asleep, slipping into his lap as he sits up */
const DUVET_TOP0 = HERO_BED[2] - 0.2, DUVET_TOP1 = HERO_BED[2] + 0.16;

// ---------------------------------------------------------------- the action (one function of the frame for both shots)
function hero(f: number) {
  const iv = H.invisible;
  const st: BedState = {
    ...BED0, t: f / 30,
    up: ss(H.woke + 1, H.up + 11, f),
    stretch: ss(H.up - 1, iv + 3, f) * (1 - ss(iv + 6, iv + 12, f)),
    hands: ss(iv + 6, iv + 13, f) * (1 - ss(H.invisibleEnd - 3, H.invisibleEnd + 3, f)),
    cheer: ss(H.invisibleEnd - 3, H.invisibleEnd + 6, f),
    lap: ss(F.for - 2, F.for + 5, f),
    fling: ss(H.day, H.day + 6, f),
    swing: ss(H.day + 5, H.day + 13, f),
    rise: ss(H.day + 10, H.day + 26, f),
  };
  // the swivel to his left (the room side, 3/4 toward the camera), scooting to the edge as the legs come round
  const turn = ss(H.day + 3, H.day + 12, f);
  const position: V3 = [HERO_BED[0] + 0.35 * turn, 0, HERO_BED[2] + 0.1 * turn];
  const rotationY = 62 * turn;
  // the head: toward the camera asleep, the clock glance on "for" (right, down), back to us on "day", then ahead
  const glance = ss(F.for - 1, F.for + 4, f) * (1 - ss(H.day - 4, H.day, f));
  const look: [number, number, number] = [
    lerp(lerp(14, 0, ss(H.woke, H.up + 8, f)), -40, glance) + 6 * ss(H.invisibleEnd - 3, H.invisibleEnd + 4, f) * (1 - glance) - 30 * turn,
    -15 * glance + 4 * ss(H.day - 3, H.day + 2, f),
    lerp(6, 0, ss(H.woke, H.up, f)),
  ];
  // the face: asleep, groggy, the yawn (eyes shut, O mouth) through the stretch, noticing, wonder, the big grin; for
  // the clock: reading, eyes wide on "one", the excited grin on "day"
  const yawn = f >= iv - 3 && f < iv + 6;
  let expr: ExprName | [ExprName, ExprName, number];
  if (f < H.woke + 2) expr = "neutral";
  else if (f < iv - 3) expr = "curious";
  else if (yawn) expr = "wonder";
  else if (f < iv + 11) expr = "curious";
  else if (f < H.invisibleEnd - 2) expr = ["curious", "wonder", ss(iv + 11, iv + 13, f)];
  else if (f < F.for) expr = ["wonder", "laugh", ss(H.invisibleEnd - 2, H.invisibleEnd, f)];
  else if (f < F.one) expr = ["laugh", "curious", ss(F.for, F.for + 2, f)];
  else if (f < H.day) expr = ["curious", "gasp", ss(F.one, F.one + 2, f)];
  else expr = ["gasp", "laugh", ss(H.day, H.day + 2, f)];
  const blink = f < H.woke + 2 ? 1 - ss(H.woke - 1, H.woke + 2, f) : yawn ? ss(iv - 3, iv - 1, f) * (1 - ss(iv + 4, iv + 6, f)) : undefined;
  const placed = { pose: bedPose(st), t: f / 30, look, position, rotationY };
  return { placed, expr, blink, top: lerp(DUVET_TOP0, DUVET_TOP1, ss(H.woke + 1, H.up + 6, f)), fold: ss(H.day + 1, H.day + 8, f) };
}
/** the glass: it sweeps out from his raised hands on "invisible" */
const inv = (f: number) => ss(H.invisible, H.invisible + 26, f);
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** W2: from the foot of the bed (the clock left, his face centre) to the room side of it (him standing up) */
const W2_POS0: V3 = [-1.3, 1.35, 0.5], W2_POS1: V3 = [-0.7, 1.5, 0.8];
const W2_LOOK0: V3 = [-1.47, 1.1, -1.05], W2_LOOK1: V3 = [-0.55, 1.28, -1.05];

const Scene: React.FC<{ f: number; target: V3 }> = ({ f, target }) => {
  const h = hero(f);
  return (
    <>
      <LookRig look="interior" background={false} sunWorld={SUN} target={target} shadowSize={4.5} keyI={3.2} keyColor="#ffe2b4" fillI={1.25} />
      <Bedroom f={f} />
      <Duvet body={h.placed} top={h.top} fold={h.fold} air={0.16 * Math.sin(Math.PI * h.fold)} />
      <You {...h.placed} expr={h.expr} blink={h.blink} invisible={inv(f)} />
    </>
  );
};
const headAt = (f: number): V3 => { const v = youHead(hero(f).placed); return [v.x, v.y, v.z]; };

export const shotsAWake = (): Shot[] => {
  const w1: Shot = {
    id: "W1-wake", from: 0, to: S2, look: "interior", ink: false, bloom: 0.55,
    cam: [
      { f: 0, pos: [-0.2, 1.9, 1.4], look: [-1.5, 0.95, -1.3], fov: 46 },
      { f: 4, dur: 58, pos: [-0.55, 1.58, 0.62], look: [-1.42, 1.12, -1.3], fov: 42 },
    ],
    dof: { blur: (f) => lerp(5, 9, ss(10, 50, f)), focus: headAt },
    scene: ({ f }) => <Scene f={f} target={[-1.1, 0.8, -1.4]} />,
  };
  const w2: Shot = {
    id: "W2-clock", from: S2, to: WAKE_END, look: "interior", ink: false, bloom: 0.55,
    // one continuous slow move: a sideways dolly to the right over the whole shot, the pan joining it from the gasp
    // on, so he stays framed (3/4 front) as he swivels, swings his legs out and springs up
    cam: [{
      f: S2, cut: true,
      pos: (f) => mix(W2_POS0, W2_POS1, ss(S2, WAKE_END + 3, f)),
      look: (f) => mix(W2_LOOK0, W2_LOOK1, ss(F.one - 2, WAKE_END + 3, f)),
      fov: (f) => lerp(46, 52, ss(S2, WAKE_END + 3, f)),
    }],
    dof: {
      blur: 8,
      focus: (f) => {
        const c: V3 = [BR.clock.pos[0], BR.clock.pos[1] + 0.06, BR.clock.pos[2]], hd = headAt(f);
        const k = ss(F.for + 1, F.for + 6, f) * (1 - ss(H.day - 3, H.day + 1, f));
        return [lerp(hd[0], c[0], k), lerp(hd[1], c[1], k), lerp(hd[2], c[2], k)];
      },
    },
    scene: ({ f }) => <Scene f={f} target={[-1.1, 0.8, -1.3]} />,
  };
  return [w1, w2];
};
