// What If 05 "No Sleep", agent B, DRAFT 2: the new nights montage, v2 time (timeline2.ts), tiling [SEG2.montage, SEG2.diner)
// = [408, 658). "You learn guitar. You study all night and ace every exam. You binge every show, learn to cook every
// dish... and you get ripped." Owner (draft 1 notes): ripped goes LAST, reading is dropped, the exam beat is the sleepy
// class with him the only one awake. Hard cuts only.
//  B6a [408, 446) guitar   - draft-1 B3b re-timed (-39): the grin lands 4 f after "guitar" 423; strums every 8 f
//  B6b [446, 482) study    - NEW (shotsB_exam.tsx): his desk at night, the clocks race 11 PM -> 6:45 AM, dawn
//  B6c [482, 503) exam     - NEW: the sleeping exam room, him wide awake, writing; finishes ~496
//  B6d [503, 525) A+       - NEW: he holds the paper up, the red A+ slams on at 505 ("exam" 503)
//  B6e [525, 566) binge    - draft-1 B3d re-timed (+10): flops onto the sofa on "binge" 527, laughs on "show" 547
//  B6f [566, 612) cook     - draft-1 B3e re-timed (+12): flame whoosh on "cook" 576, the dishes pop on "dish" 594
//  B6g [612, 658) ripped   - draft-1 B3a re-timed by CurlT: curls, arms swelling; drops the dumbbells 635, the double-biceps
//                           flex lands on "ripped" 639 (in by 643), a proud squeeze ~648, held to the cut at 658
import React from "react";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { SEG2, W2 } from "./timeline2";
import { shotsB3, CurlShot, CookShot, CurlT, common } from "./shotsB_nights";
import { shotsB6exam, STUDY_A, EXAM_END } from "./shotsB_exam";

/** move a draft-1 (v1-time) shot by d frames and give it the range [from, to) */
const sh = (v: unknown, d: number): unknown => (typeof v === "function" ? (f: number) => (v as (f: number) => unknown)(f - d) : v);
function retime(s: Shot, id: string, d: number, from: number, to: number): Shot {
  return {
    ...s, id, from, to,
    cam: s.cam.map((k) => ({ ...k, f: k.f + d, pos: sh(k.pos, d), look: sh(k.look, d), fov: sh(k.fov, d), roll: sh(k.roll, d) }) as typeof k),
    kicks: s.kicks?.map(([f, k]) => [f + d, k] as [number, number]),
    grade: sh(s.grade, d) as Shot["grade"], bloom: sh(s.bloom, d) as Shot["bloom"],
    dof: s.dof ? ({ ...s.dof, blur: sh(s.dof.blur, d), focus: sh(s.dof.focus, d) } as Shot["dof"]) : undefined,
    scene: (c) => s.scene({ ...c, f: c.f - d }),
    overlay: s.overlay ? (c) => s.overlay!({ ...c, f: c.f - d }) : undefined,
  };
}

const A = SEG2.montage, BINGE = EXAM_END, COOK = 566, RIP = 612, END = SEG2.diner;
// the ripped shot, last now: the clock says 4:40 (the last of the nights)
const RIPPED: CurlT = { a: RIP, period: 16, grow0: RIP + 2, grow1: W2.ripped + 6, strain: RIP + 8, drop: W2.ripped - 4, flex0: W2.ripped - 3, flex1: W2.ripped + 4, smirk: W2.ripped + 3, proud: W2.ripped + 9, clockH: 4, clockM: 40 };

export const shotsB2 = (): Shot[] => {
  const old = Object.fromEntries(shotsB3().map((s) => [s.id, s]));
  return [
    retime(old["B3b-guitar"], "B6a-guitar", W2.guitar + 4 - 466, A, STUDY_A),
    ...shotsB6exam(),
    retime(old["B3d-binge"], "B6e-binge", W2.binge - 517, BINGE, COOK),
    // B6f: draft-1 B3e re-timed (+12) with a new, closer and lower camera (coordinator: no empty dark band at the bottom)
    {
      ...retime(old["B3e-cook"], "B6f-cook", W2.cook - 564, COOK, RIP),
      fov: 50,
      cam: [{ f: COOK, pos: dolly([0.32, 1.18, 1.2], [0.32, 1.2, 1.02], COOK - 4, RIP + 4), look: dolly([0.34, 1.38, -1.6], [0.34, 1.38, -1.6], COOK - 4, RIP + 4), fov: 50 }],
      dof: { blur: 3, focus: [0.1, 1.2, -1.6] },
      scene: ({ f }) => <CookShot f={f - (W2.cook - 564)} close />,
    },
    {
      id: "B6g-ripped", from: RIP, to: END, ...common, fov: 40,
      cam: [{ f: RIP, pos: dolly([0.05, 1.3, 1.75], [0.0, 1.33, 1.42], RIP - 4, END + 4), look: dolly([0.0, 1.42, -1.15], [0.0, 1.46, -1.15], RIP - 4, END + 4), fov: 40 }],
      kicks: [[RIPPED.drop + 12, 1.2]],
      dof: { blur: 4, focus: [0, 1.3, -1.15] },
      scene: ({ f }) => <CurlShot f={f} T={RIPPED} />,
    },
  ];
};
