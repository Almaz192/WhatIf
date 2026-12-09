// What If 05 "No Sleep": agent D's shots (videos/05-no-sleep/BUILD_BRIEF.md): the night street (world/sleep/street*.tsx).
//  D2    [SEG.s2, SEG.s3)    "Every night, you get eight free hours."  the street at night under a moon, a slow push toward his
//                            parents' house; the neighbours' windows go dark one by one, by "eight" only his stays lit (warm).
//  D10a  [SEG.s10, 1232)     "You talk to the streetlights."  him (48, greying temples) on a bench under a streetlamp, talking up
//                            to it, one hand open in the air, a moth circling the bulb; every house dark.
//  D10b  [1232, SEG.s11)     "They're the only ones awake."  closer, the lamp's warm pool on him; he nods up at it like a friend.
//  D14   [SEG.s14, SEG.s15)  "For you, it was one long day... that lasted seventy years."  one slow pull-back from his lit window
//                            (an old man in an armchair) over the sleeping street and the town; the sky time-lapses through
//                            days and nights (smooth, never a flash) while his window stays lit.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { You } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import { NightStreet, WinCtl, houseById, lampHead, skyModel, streetGrade, toWorld, OLD_ROOM } from "../../world/sleep/street";
import { Bench, Moth, sitDown } from "../../world/sleep/streetProps";
import { heroAt, HERO_SEED } from "./cast";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) < 3 ? 1 - Math.abs(f - at) / 3 : undefined });
/** talking: the mouth opens / closes in uneven beats of 3-6 frames between f0 and f1 (only mouth shapes change, the eyes stay) */
const talking = (f: number, f0: number, f1: number, rest: ExprName = "neutral"): ExprName => {
  if (f < f0 || f >= f1) return rest;
  const k = Math.floor((f - f0) / 4.5);
  return hash(k, 3.1) < 0.62 ? "talk" : rest;
};

// ================================================================ D2: the street goes to sleep
/** window lights of s2: everyone is up at first, the windows go dark one by one, his parents' living room stays on */
const s2Windows = (f: number): WinCtl => (h, k) => {
  if (h.alias === "parents") return k === 0 ? [1, "#ffd08c"] : k === 5 ? 0.9 : 0;
  const lit0 = hash(h.x, h.z, k) < (h.central ? 0.8 : 0.4);
  if (!lit0) return 0;
  const off = SEG.s2 + 4 + hash(h.z, k, h.x) * (W.eight - 9 - SEG.s2 - 4);
  return 1 - ss(off, off + 8, f);
};

// ================================================================ D10: the streetlight
const L0 = lampHead(0);                                   // [3.3, 5.35, 4]: the lamp on the right-hand strip
const BENCH_AT: V3 = [6.5, 0.05, 5.7];                    // on the sidewalk, facing the road (-x), the lamp post to his right
const HERO_AT: V3 = [6.6, 0.05, 5.7];
const D10_SPLIT = 1232;
/** the street at night, every house dark, the lamp (a real light) on */
const night10: WinCtl = () => 0;

const Hero10: React.FC<{ f: number; close: boolean }> = ({ f, close }) => {
  const t = f / 30;
  const up = lerp(24, 22, ss(1186, 1232, f));
  let look: [number, number] = [-20, up], pose = sitDown("knees");
  let expr: { expr: ExprName; blink?: number };
  if (!close) {
    // D10a: talking up to the lamp, the right hand open in the air (a slow, small gesture)
    const g = ss(1190, 1204, f) * (1 - ss(1222, 1232, f));
    pose = sitDown("talk", { hand: [-0.3 - 0.03 * Math.sin(t * 2.2), 1.08 + 0.1 * g + 0.05 * Math.sin(t * 3.1), 0.42] });
    look = [-20 + 3 * Math.sin(t * 1.3), up];
    expr = { expr: talking(f, 1190, 1226) };
  } else {
    // D10b: still, warm, a slow nod at "awake" (the head dips and comes back)
    const nod = Math.sin(Math.PI * ss(1244, 1262, f));
    look = [-14, up - 20 * nod];
    expr = swap(f, 1246, "wistful", "wistful");
  }
  return <You spec={heroAt(2)} seed={HERO_SEED} pose={pose} t={t} position={HERO_AT} rotationY={-90} look={look} {...expr} />;
};
const Scene10: React.FC<{ f: number; close: boolean }> = ({ f, close }) => (
  <>
    <NightStreet sky={0} moonAt={[-30, 38]} windows={night10} litLamps={[0]} target={[6, 1, 5]} shadow={10} cars={false} />
    <Bench position={BENCH_AT} rotationY={-90} />
    <Hero10 f={f} close={close} />
    {!close ? <Moth center={[L0[0], L0[1] - 0.25, L0[2]]} f={f} r={0.5} scale={1.9} /> : null}
  </>
);

// ================================================================ D14: one long day
const D14 = { a: SEG.s14, b: SEG.s15 };
const AMP = 22, H0 = 22, HOURS = 30;                      // the sun's peak (deg), the start hour, how many hours the shot spans
const easeSin = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(u));
const u14 = (f: number) => (f - D14.a) / (D14.b - D14.a);
export const clock14 = (f: number) => H0 + HOURS * easeSin(u14(f));
const old = () => houseById("old")!;
const WIN14 = (): V3 => { const h = old(), w0 = h.wins[0]; return toWorld(h, [(w0.x0 + w0.x1) / 2, 2.05, 0]); };
/** evenings: the neighbours' windows come on at dusk and go dark by ~11 PM (smooth); his stay lit the whole time */
const s14Windows = (f: number): WinCtl => (h, k) => {
  if (h.alias === "old") return k === 0 ? [1, "#ffcf86"] : k === h.porchK ? 1 : 0;
  if (hash(h.x, h.z, k) > 0.5) return 0;
  const hr = ((clock14(f) % 24) + 24) % 24, st = hash(h.z, k, 1);
  return ss(17.2 + st * 2.2, 17.8 + st * 2.2, hr) * (1 - ss(22.0 + st * 1.8, 22.6 + st * 1.8, hr));
};
/** a move with constant speed in the middle and soft starts / stops (ramps of share `a`): 0..1 */
const trap = (u: number, a = 0.14) => {
  const x = clamp01(u);
  const area = x < a ? (x * x) / (2 * a) : x < 1 - a ? a / 2 + (x - a) : a / 2 + (1 - 2 * a) + (a / 2 - ((1 - x) * (1 - x)) / (2 * a));
  return area / (1 - a);
};
const cam14 = (f: number) => {
  const e = trap(u14(f));
  const T = WIN14();
  const d = 5.2 * Math.exp(Math.log(27 / 5.2) * e);
  const el = (2 + 15 * easeSin(u14(f))) * (Math.PI / 180), yw = (-4 - 22 * easeSin(u14(f))) * (Math.PI / 180);
  const pos: V3 = [T[0] + d * Math.cos(el) * Math.cos(yw), T[1] + d * Math.sin(el) - 0.35 * (1 - e), T[2] + d * Math.cos(el) * Math.sin(yw)];
  const look: V3 = [T[0], T[1] + 4.2 * easeSin(u14(f)) ** 2, T[2]];
  return { pos, look };
};
const Hero14: React.FC<{ f: number }> = ({ f }) => {
  const h = old(), r = OLD_ROOM(h), at = toWorld(h, [r.chair[0], r.floor, r.chair[2] + 0.02]);
  const t = f / 30;
  return (
    <You spec={heroAt(3)} seed={HERO_SEED} pose={sitDown("chair", { lean: 0.2 })} t={t} position={at} rotationY={90} look={[0, 4 + 2 * Math.sin(t * 0.5)]} expr="wistful" />
  );
};

export const shotsD = (): Shot[] => {
  const a = SEG.s2, b = SEG.s3;
  return [
    {
      id: "D2-street", from: a, to: b, look: "night", ink: false, bloom: 0.6, fov: 46,
      cam: [
        { f: a, pos: [-5.5, 1.8, 36], look: [13.5, 4.0, -6] },
        { f: a, dur: b - a, pos: [-2.5, 1.7, 26], look: [14.5, 3.8, -3] },
      ],
      dof: { blur: 2, focus: [15, 2, 0] },
      scene: ({ f }) => <NightStreet sky={0} moonAt={[-60, 22]} windows={s2Windows(f)} litLamps={[0]} target={[10, 1, 0]} shadow={22} />,
    },
    {
      id: "D10a-lamp", from: SEG.s10, to: D10_SPLIT, look: "night", ink: false, bloom: 0.6, fov: 46,
      cam: [
        { f: SEG.s10, pos: [-3.9, 1.5, 5.2], look: [5.2, 2.7, 5.0] },
        { f: SEG.s10, dur: D10_SPLIT - SEG.s10, pos: [-2.9, 1.5, 5.2], look: [5.2, 2.65, 5.0] },
      ],
      dof: { blur: 2, focus: [6.5, 1.2, 5.7] },
      scene: ({ f }) => <Scene10 f={f} close={false} />,
    },
    {
      id: "D10b-nod", from: D10_SPLIT, to: SEG.s11, look: "night", ink: false, bloom: 0.6, fov: 34,
      cam: [
        { f: D10_SPLIT, pos: [2.0, 1.42, 7.7], look: [6.6, 1.33, 5.7] },
        { f: D10_SPLIT, dur: SEG.s11 - D10_SPLIT, pos: [2.8, 1.4, 7.4], look: [6.6, 1.33, 5.7] },
      ],
      dof: { blur: 4, focus: [6.6, 1.3, 5.7] },
      scene: ({ f }) => <Scene10 f={f} close />,
    },
    {
      id: "D14-pullback", from: D14.a, to: D14.b, look: "night", ink: false, bloom: 0.6, fov: 42,
      cam: [{ f: D14.a, pos: (f) => cam14(f).pos, look: (f) => cam14(f).look }],
      grade: (f) => streetGrade(skyModel(0, clock14(f), undefined, AMP)),
      dof: { blur: (f) => 3 * (1 - ss(D14.a, D14.a + 40, f)), focus: () => WIN14() },
      scene: ({ f }) => (
        <>
          <NightStreet sky={0} clock={clock14(f)} sunAmp={AMP} windows={s14Windows(f)} litLamps={[1]} target={WIN14()} shadows={false} cars />
          <Hero14 f={f} />
        </>
      ),
    },
  ];
};
