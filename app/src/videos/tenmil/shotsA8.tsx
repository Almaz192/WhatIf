// What If 04 "Ten Million": agent A, s8 [1215, 1332) "Two years later, the money looks clean, so you book a flight to a
// beach." His small-town home (world/last HomeFlat at the origin, ground floor; world/ten/home.tsx outside + props).
//   A8-seasons [1215, 1270)  xfade 12. Front-on over the bed, the bedroom window behind him: outside it snows (winter),
//                            then time runs: the snow melts, the light warms, summer ("two years later", 1219-1245). He
//                            sets the last empty, folded cash bag on a neat stack of four on the bed and pats it: on
//                            "clean" (1261) a small tight satisfied half-smile (smirk).
//   A8-book    [1270, 1300)  beside him at the dining table, 3/4 on the laptop: a beach photo and a round plane button;
//                            his finger taps the trackpad on "book" (1295): the button turns green with a check.
//   A8-shades  [1300, 1332)  front-on across the table: a tight half-smile, he picks up his sunglasses and puts them on on "beach"
//                            (1319): stage 2 complete (summer shirt + shades).
// Sound cues: wind / thaw ambience 1215-1245, soft fabric pat 1261, trackpad click 1295 (+ a soft chime 1297),
// sunglasses unfold 1311, on 1259.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { You, youHand, youPoint } from "../../cast/You";
import { DIM } from "../../cast/rig";
import type { PoseDef, PoseInput } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { HomeFlat, HOME } from "../../world/last/home";
import { Duvet } from "../../world/last/homeProps";
import { CashBag } from "../../world/ten/money";
import { SeasonView, Laptop, Sunglasses, LAPTOP } from "../../world/ten/home";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mixC = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t)).getHexString();
const exprSeq = (f: number, seq: [number, ExprName][]): { expr: ExprName; blink?: number } => {
  let e = seq[0][1], blink: number | undefined;
  for (let i = 1; i < seq.length; i++) {
    const [at, x] = seq[i];
    if (f >= at) e = x;
    if (Math.abs(f - at) < 3) blink = 1 - Math.abs(f - at) / 3;
  }
  return { expr: e, blink };
};
const F = { book: 1270, shades: 1300, pat: W.clean, click: W.book, on: W.beach };

// ---------------------------------------------------------------- light: winter -> summer through the windows
const season = (f: number) => ss(SEG.s8 + 8, SEG.s8 + 32, f);
const HomeRig: React.FC<{ s: number; target: V3; shadow?: number }> = ({ s, target, shadow = 4 }) => (
  // v5: the sun keeps ONE direction while the seasons turn (a turning sun made the shadows on the duvet shimmer)
  <LookRig look="interior" background={false} sunWorld={[0.3, 0.62, 0.75]} target={target} shadowSize={shadow}
    keyColor={mixC("#c9d8f0", "#ffdcaa", s)} keyI={lerp(0.9, 3.0, s)} sky={mixC("#b8c6d8", "#fff0dc", s)} ground="#8c6e58" fillI={lerp(0.85, 1.0, s)} />
);
const Home: React.FC<{ f: number; s: number }> = ({ f, s }) => (
  <>
    <HomeFlat mode="day" view="none" />
    <SeasonView season={s} f={f} />
    <Duvet fold={0.66} hip={1.05} torso={0} legs={0.02} />
  </>
);

// ---------------------------------------------------------------- A8-seasons: the folded bags on the bed
const STAND: V3 = [1.45, 0, -1.2];          // between the bed and the window, facing the bed (-z)
const STACK_AT: V3 = [1.42, HOME.bed.top + 0.035, -1.64];
const FOLD_H = 0.064;                        // one empty folded bag (fill 0, fold 1)
/** person (facing -z at P) -> world */
const pw = (P: V3, p: V3): V3 => [P[0] - p[0], P[1] + p[1], P[2] - p[2]];
const wp = (P: V3, w: V3): V3 => [P[0] - w[0], w[1] - P[1], P[2] - w[2]];
const LEAN: PoseDef = { pelvis: [8, 0, 0], spine: [14, 0, 0], neck: [6, 0, 0], head: [4, 0, 0], hipL: [-4, 0, 3], hipR: [-4, 0, -3], knL: 8, knR: 8, ftL: -4, ftR: -4 };
function shotSeasons(): Shot {
  // v5 (flicker pass): the lean, the put-down (held lower, 35 f) and the look up are slower (fast moves strobed)
  const put = (f: number) => ss(1222, 1257, f);            // the last bag goes down onto the stack
  const pat = (f: number) => Math.max(0, Math.sin(((f - 1259) / 5) * Math.PI)) * (f > 1259 && f < 1269 ? 1 : 0);
  const lastBag = (f: number): V3 => lerp3([STACK_AT[0] + 0.02, 0.9, -1.58], [STACK_AT[0], STACK_AT[1] + 3 * FOLD_H, STACK_AT[2]], put(f));
  return {
    id: "A8-seasons", from: SEG.s8, to: F.book, xfade: 12, look: "interior", ink: false, bloom: 0.5,
    grade: (f) => ({ from: "bank", to: "interior", t: season(f) }),
    cam: [
      { f: SEG.s8, pos: [1.58, 1.62, -3.75], look: [1.44, 1.08, -1.2], fov: 40 },
      { f: SEG.s8, dur: 60, pos: [1.56, 1.6, -3.66], look: [1.44, 1.07, -1.2], fov: 40 },   // v5: a creep only (he leans in)
    ],
    dof: { blur: 6, focus: [1.45, 1.3, -1.3] },
    scene: ({ f }) => {
      const s = season(f);
      const B = lastBag(f);
      const lean = 0.5 * ss(1222, 1257, f) * (1 - 0.6 * ss(1264, 1280, f));
      const hb = wp(STAND, B);
      const patK = pat(f);
      const props = {
        pose: ["stand", { pose: LEAN, w: lean }] as PoseInput, t: f / 30, position: STAND, rotationY: 180,
        reachL: { hand: [hb[0] + 0.2, hb[1] + 0.03, hb[2] - 0.02] as V3, pole: [0.8, 0.2, -0.4] as V3, rot: [-60, 0, 30] as V3 },
        // the right hand slides over onto the stack for the pat (it used to jump there in one frame)
        reachR: { hand: lerp3([hb[0] - 0.2, hb[1] + 0.03, hb[2] - 0.02], [hb[0] - 0.05, hb[1] + 0.05 + 0.06 * patK, hb[2]], ss(1253, 1260, f)), pole: [-0.8, 0.2, -0.4] as V3, rot: [-60, 0, -30] as V3 },
      };
      return (
        <>
          <HomeRig s={s} target={[1.4, 0.8, -1.4]} />
          <Home f={f} s={s} />
          {[0, 1, 2].map((i) => <CashBag key={i} position={[STACK_AT[0] + (i - 1) * 0.012, STACK_AT[1] + i * FOLD_H, STACK_AT[2] + (i % 2) * 0.01]} rotation={[0, 0.03 * (i - 1), 0]} fill={0} fold={1} seed={i + 1} />)}
          <CashBag position={B} rotation={[0, 0.06 * (1 - put(f)), 0]} fill={0} fold={1} seed={4} />
          <You spec={heroAt(2, { shades: false })} {...props} look={[0, lerp(lerp(-4, -12, lean), 10, ss(1252, 1263, f))]} {...exprSeq(f, [[SEG.s8, "tense"], [F.pat - 1, "smirk"]])} />
        </>
      );
    },
  };
}

// ---------------------------------------------------------------- the dining table: laptop + sunglasses
const SEAT: V3 = [HOME.chairs[0][0], 0, HOME.chairs[0][1] + 0.04];   // chair 0: window side, facing -z
const LAP_AT: V3 = [SEAT[0] + 0.02, HOME.table.h, -1.33];
const PAD_W: V3 = [LAP_AT[0], LAP_AT[1] + LAPTOP.base + 0.012, LAP_AT[2] + 0.068];
const SHADES_AT: V3 = [SEAT[0] - 0.3, HOME.table.h + 0.012, -1.18];
const SIT: PoseDef = {
  root: [0, -0.27, 0], pelvis: [-4, 0, 0], spine: [12, 0, 0], neck: [8, 0, 0], head: [4, 0, 0],
  hipL: [-88, 0, 6], hipR: [-88, 0, -6],
  ikFL: { ankle: [0.13, 0.08, 0.44], pole: [0.2, 1.0, 1.2], yaw: 6 }, ikFR: { ankle: [-0.13, 0.08, 0.42], pole: [-0.2, 1.0, 1.2], yaw: 6 },
};
const Table: React.FC<{ f: number; booked: number; press: number; shadesOnTable: boolean }> = ({ f, booked, press, shadesOnTable }) => {
  const s = 1;
  return (
    <>
      <HomeRig s={s} target={[4.7, 0.8, -1.3]} />
      <Home f={f} s={s} />
      <Laptop position={LAP_AT} booked={booked} press={press} />
      {shadesOnTable ? <Sunglasses position={SHADES_AT} rotation={[0, 0.5, 0]} fold={1} /> : null}
    </>
  );
};
function sitProps(f: number, hands: { R?: V3; L?: V3 }) {
  const restL: V3 = [0.17, 0.8, 0.36], restR: V3 = [-0.17, 0.8, 0.36];
  return {
    pose: [{ pose: SIT }] as PoseInput, t: f / 30, position: SEAT, rotationY: 180,
    reachL: { hand: hands.L ?? restL, pole: [0.9, 0.3, -0.3] as V3, rot: [-80, 0, 10] as V3 },
    reachR: { hand: hands.R ?? restR, pole: [-0.9, 0.3, -0.3] as V3, rot: [-80, 0, -10] as V3 },
  };
}
function shotBook(): Shot {
  const pad = wp(SEAT, PAD_W);
  const tap = (f: number) => Math.max(0, 1 - Math.abs(f - F.click) / 3);
  return {
    id: "A8-book", from: F.book, to: F.shades, look: "interior", ink: false, bloom: 0.6,
    cam: [
      { f: F.book, cut: true, pos: [SEAT[0] + 0.5, 1.12, -0.98], look: [LAP_AT[0] - 0.02, 0.9, LAP_AT[2] - 0.1], fov: 40 },
      { f: F.book, dur: 50, pos: [SEAT[0] + 0.44, 1.08, -1.0], look: [LAP_AT[0] - 0.02, 0.9, LAP_AT[2] - 0.1], fov: 36 },
    ],
    dof: { blur: 8, focus: [LAP_AT[0], 0.9, LAP_AT[2] - 0.08] },
    scene: ({ f }) => {
      const reach = ss(1278, 1290, f);
      const R: V3 = lerp3([-0.17, 0.8, 0.36], [pad[0] - 0.02, pad[1] + 0.03 + 0.02 * (1 - tap(f)) - 0.012 * tap(f), pad[2] - 0.02], reach);
      const props = sitProps(f, { R });
      return (
        <>
          <Table f={f} booked={f >= F.click + 1 ? 1 : 0} press={tap(f)} shadesOnTable />
          <You spec={heroAt(2, { shades: false })} {...props} look={[0, -24]} {...exprSeq(f, [[F.book, "tense"], [F.click + 2, "smirk"]])} />
        </>
      );
    },
  };
}
function shotShades(): Shot {
  return {
    id: "A8-shades", from: F.shades, to: SEG.s9, look: "interior", ink: false, bloom: 0.55,
    cam: [
      { f: F.shades, cut: true, pos: [SEAT[0] + 0.12, 1.28, -2.75], look: [SEAT[0], 1.2, -0.85], fov: 36 },
      { f: F.shades, dur: 44, pos: [SEAT[0] + 0.08, 1.26, -2.45], look: [SEAT[0], 1.22, -0.85], fov: 34 },
    ],
    dof: { blur: 10, focus: [SEAT[0], 1.25, -0.9] },
    scene: ({ f }) => {
      const pick = ss(1302, 1309, f), up = ss(1309, F.on - 1, f), down = ss(F.on + 2, F.on + 10, f);
      const on = f >= F.on;
      const table = wp(SEAT, [SHADES_AT[0], SHADES_AT[1] + 0.03, SHADES_AT[2]]);
      // the hand goes to his right temple (beside the head, never into it); the glasses slide onto the face from there
      const chest: V3 = [-0.14, 1.02, 0.3];
      const tw = youPoint(sitProps(f, { L: [0.12, 0.79, 0.34] }), "head", [-(DIM.headR[0] + 0.07), DIM.headC + 0.01, DIM.headR[2] * 0.55]);
      const face: V3 = wp(SEAT, [tw.x, tw.y, tw.z]);
      let R: V3 = lerp3([-0.17, 0.8, 0.36], table, pick);
      R = lerp3(R, chest, ss(1308, 1312, f));
      R = lerp3(R, face, up);
      R = lerp3(R, [-0.17, 0.8, 0.36], down);
      const props = sitProps(f, { R, L: [0.12, 0.79, 0.34] });
      const hw = youHand(props, -1, [0, -0.07, 0.04]);
      const faceW = youPoint(props, "head", [0, DIM.headC + 0.01, DIM.headR[2] + 0.03]);
      const held = f >= 1308 && !on;
      const gp: V3 = lerp3([hw.x + 0.05, hw.y + 0.02, hw.z - 0.05], [faceW.x, faceW.y, faceW.z], ss(1312, F.on - 1, f));
      return (
        <>
          <Table f={f} booked={1} press={0} shadesOnTable={f < 1308} />
          {held ? <Sunglasses position={gp} rotation={[0, Math.PI, 0]} fold={1 - ss(1309, 1313, f)} /> : null}
          <You spec={heroAt(2, { shades: on })} {...props} look={[lerp(18, 0, ss(1304, 1310, f)) * (1 - pick) + 10 * pick * (1 - up), lerp(-6, -14, pick * (1 - up)) + 4 * up]}
            {...exprSeq(f, [[F.shades, "smirk"]])} />
        </>
      );
    },
  };
}

export function shotsA8(): Shot[] {
  return [shotSeasons(), shotBook(), shotShades()];
}
