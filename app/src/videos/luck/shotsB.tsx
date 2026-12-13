// What If 08 "Infinite Luck": agent B's shots: s3 (test), s4 (smiley), s5 (A+), s10 (garage sale + workshop), s11 (montage),
// s12 (photos), s13 (the turn: the same shots again with the friend in focus), s14 (the coin). Hard cuts. World: metres.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { dolly, glide } from "../../engine/camera";
import { ClassScene } from "../../world/luck/classB";
import { replayPhone } from "./shotsA";
import { GarageSale, GW, heroPos as garageHero } from "../../world/luck/garageB";
import { Workshop, friendRunAt } from "../../world/luck/workshopB";
import { TrafficScene, BusScene, busDoorX, friendChaseX, busFriendAt, heroBus } from "../../world/luck/streetB";
import { ClawScene } from "../../world/luck/clawB";
import { BedScene } from "../../world/luck/bedroomB";
import { SEG, EXT_AT, EXT_LEN } from "./timeline";
import { even, lerp } from "../../world/luck/kitB";

const DAY = { look: "interior" as const, ink: false, bloom: 0.5 };
/** soft-ended, even-middle camera ease (peak speed 1.33x the mean) */
const even01 = (u: number) => even(0, 1, u);
const S = SEG;
export const shotsB = (): Shot[] => [...shotsB12(), ...shotsB13()];
const shotsB12 = (): Shot[] => [
  { id: "B3a-test", from: S.s3, to: 305, ...DAY, fov: 40,
    cam: [{ f: S.s3, pos: dolly([-0.95, 1.52, 3.25], [-0.58, 1.46, 2.85], S.s3, 305, even01), look: dolly([0.3, 1.0, -0.9], [0.26, 1.02, -0.9], S.s3, 305, even01), fov: 38 }],
    scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B3b-sweat", from: 305, to: S.s4, ...DAY, fov: 34,
    cam: [{ f: 305, pos: dolly([-0.6, 1.41, 2.62], [-0.36, 1.37, 2.32], 305, S.s4, even01), look: [0.3, 1.05, -0.9], fov: 32 }],
    scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B4a-bubbles", from: S.s4, to: 448, ...DAY, fov: 40,
    cam: [{ f: S.s4, pos: dolly([-0.06, 1.86, 0.92], [0.1, 1.78, 0.74], S.s4, 448, even01), look: dolly([0.0, 0.78, -0.5], [0.02, 0.78, -0.48], S.s4, 448, even01), fov: (f) => 30 - 2 * even01((f - S.s4) / (448 - S.s4)) }],
    dof: { blur: 4, focus: [0, 0.76, -0.45] }, scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B4b-laugh", from: 448, to: S.s5, ...DAY, fov: 32,
    cam: [{ f: 448, pos: dolly([-0.6, 1.46, 2.55], [-0.38, 1.42, 2.22], 448, S.s5, even01), look: [0.3, 1.08, -0.9], fov: 30 }],
    dof: { blur: 40, focus: [0, 1.12, -0.85] }, scene: ({ f }) => <ClassScene f={f} /> },
  // s5: the teacher walks in, slaps the A+ down, can't believe it, reads it again (slow arc in from the front-right)
  { id: "B5a-aplus", from: S.s5, to: 530, ...DAY, fov: 40,
    cam: [{ f: S.s5, pos: dolly([-0.8, 1.62, 3.55], [-0.15, 1.55, 3.05], S.s5, 530, even01), look: dolly([-0.28, 1.1, -0.4], [-0.18, 1.2, -0.35], S.s5, 530, even01), fov: 40 }],
    dof: { blur: 45, focus: [-0.2, 1.25, -0.3] }, scene: ({ f }) => <ClassScene f={f} /> },
  // glasses pushed up, the sheet back on his desk, the head scratch; the hero grabs it (front-left, slow push)
  { id: "B5b-stare", from: 530, to: 591, ...DAY, fov: 38,
    cam: [{ f: 530, pos: dolly([1.15, 1.46, 2.3], [0.8, 1.4, 1.85], 530, 591, even01), look: dolly([-0.22, 1.22, -0.4], [-0.15, 1.16, -0.5], 530, 591, even01), fov: 38 }],
    dof: { blur: 45, focus: [-0.15, 1.25, -0.45] }, scene: ({ f }) => <ClassScene f={f} /> },
  // ---- s10: the garage sale
  // the garage sale: the camera tracks along with him as he walks up to the table (the friend browses behind, soft)
  { id: "B10a-sale", from: S.s10, to: 1064, look: "day", ink: false, bloom: 0.4, fov: 40,
    cam: [{ f: S.s10, pos: dolly(GW([2.5, 1.45, 9.7]), GW([3.9, 1.38, 8.6]), S.s10, 1064, even01), look: dolly(GW([2.3, 0.98, 3.5]), GW([4.15, 1.0, 3.3]), S.s10, 1064, even01), fov: 40 }],
    dof: { blur: 55, focus: (f) => { const p = garageHero(f).pos; return GW([p[0], 1.1, p[2]]); } }, scene: ({ f }) => <GarageSale f={f} /> },
  // pays with the crumpled five, lifts the painting, turns to the lens (a slow arc from left to right)
  { id: "B10b-pay", from: 1064, to: 1112, look: "day", ink: false, bloom: 0.4, fov: 36,
    cam: [{ f: 1064, pos: dolly(GW([3.3, 1.3, 7.5]), GW([5.0, 1.24, 7.0]), 1064, 1112, even01), look: dolly(GW([4.32, 1.05, 3.4]), GW([4.22, 1.0, 3.85]), 1064, 1112, even01), fov: 36 }],
    dof: { blur: 55, focus: (f) => { const p = garageHero(f).pos; return GW([p[0] + 0.25, 1.05, p[2]]); } }, scene: ({ f }) => <GarageSale f={f} /> },
  { id: "B10c-workshop", from: 1112, to: S.s11, look: "day", ink: false, bloom: 0.4, fov: 38,
    cam: [{ f: 1112, pos: dolly([0.0, 1.5, -5.7], [0.0, 1.48, -5.1], 1112, S.s11), look: [0.0, 1.2, 1.0], fov: 44 }],
    dof: { blur: 42, focus: [0.2, 1.3, -1.4] }, scene: ({ f }) => <Workshop f={f} /> },
  // ---- s11: the montage
  { id: "B11a-lights", from: S.s11, to: 1222, look: "day", ink: false, bloom: 0.6, fov: 36,
    cam: [{ f: S.s11, pos: dolly([4.2, 1.52, -6.75], [5.4, 1.46, -6.6], S.s11, 1222, even01), look: [16, 2.5, -6.2], fov: 36 }],
    dof: { blur: 55, focus: (f) => [11.8 - 1.22 * ((f - S.s11) / 30), 1.3, -7.1] }, scene: ({ f }) => <TrafficScene f={f} /> },
  { id: "B11b-claw", from: 1222, to: 1262, look: "neon", ink: false, bloom: 0.8, fov: 36,
    cam: [{ f: 1222, pos: dolly([0.12, 1.5, 4.45], [0.4, 1.41, 3.9], 1222, 1262, even01), look: [0.2, 1.2, 0.0], fov: 47 }],
    dof: { blur: 55, focus: [0.5, 1.1, 0.2] }, scene: ({ f }) => <ClawScene f={f} /> },
  { id: "B11c-bus", from: 1262, to: S.s12, look: "day", ink: false, bloom: 0.4, fov: 36,
    cam: [{ f: 1262, pos: dolly([7.15, 1.52, -8.72], [6.5, 1.5, -8.4], 1262, S.s12), look: [1.5, 1.2, -5.0], fov: 44 }],
    dof: { blur: 55, focus: (f) => { const p = heroBus(f).pos; return [p[0], p[1] + 1.2, p[2]] as V3; } }, scene: ({ f }) => <BusScene f={f} /> },
  // ---- s12: the photos (he raises the phone to his face at "Until you look at the photos")
  { id: "B12a-bed", from: S.s12, to: 1360, look: "sunset", ink: false, bloom: 0.5, fov: 40,
    cam: [{ f: S.s12, pos: dolly([-0.14, 1.28, 0.82], [-0.5, 1.22, 0.44], S.s12, 1360, even01), look: dolly([-1.24, 0.95, -1.75], [-1.3, 0.98, -1.85], S.s12, 1360, even01), fov: (f) => 40 - 3 * even01((f - S.s12) / 54) }],
    dof: { blur: 6, focus: [-1.3, 0.95, -1.75] }, scene: ({ f }) => <BedScene f={f} /> },
  { id: "B12b-phone", from: 1360, to: S.s13, look: "sunset", ink: false, bloom: 0.5, fov: 32,
    cam: [{ f: 1360, pos: dolly([0.76, 1.53, -0.5], [0.36, 1.46, -0.78], 1360, S.s13, even01), look: dolly([-1.3, 1.0, -1.88], [-1.31, 1.02, -1.88], 1360, S.s13, even01), fov: (f) => 40 - 2 * even01((f - 1360) / 57) }],
    dof: { blur: 7, focus: [-1.32, 1.1, -1.9] }, scene: ({ f }) => <BedScene f={f} /> },
  // ---- s14: the smile fades (close), then he lays the phone by the coin on the nightstand and looks at it
  { id: "B14a-face", from: S.s14, to: 1606, look: "sunset", ink: false, bloom: 0.5, fov: 30,
    cam: [{ f: S.s14, pos: dolly([0.03, 1.37, 0.04], [-0.15, 1.33, -0.31], S.s14, 1606, even01), look: dolly([-1.0, 1.05, -1.96], [-1.0, 1.07, -1.97], S.s14, 1606, even01), fov: 32 }],
    dof: { blur: 8, focus: [-1.0, 1.1, -2.0] }, scene: ({ f }) => <BedScene f={f} coin /> },
  { id: "B14b-coin", from: 1606, to: S.s15, look: "sunset", ink: false, bloom: 0.5, fov: 34,
    cam: [{ f: 1606, pos: dolly([0.27, 1.26, -0.79], [0.72, 1.2, -0.64], 1606, S.s15, even01), look: dolly([-0.88, 1.02, -1.88], [-0.72, 0.9, -2.0], 1606, S.s15, even01), fov: (f) => 38 + 6 * even01((f - 1606) / 84) }],
    dof: { blur: 8, focus: (f) => lerp3([-0.9, 1.15, -1.9], [-0.56, 0.62, -2.1], gl(1644, 1664, f)) }, scene: ({ f }) => <BedScene f={f} coin /> },
];

// ======================================================================== the replays (s13: "In every single one, in the background... is your best friend")
// The same scene frozen at the friend's moment; the camera starts where the original shot's camera started and slowly pushes
// toward the friend; the focus moves from the hero onto the friend in the first 8 frames (the friend sharp, the hero soft).
type V3 = [number, number, number];
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const gl = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); };
type Rep = { id: string; look: "interior" | "day"; from: V3; fromLook: V3; fromFov: number; to: V3; toLook: V3; toFov: number; heroAt: V3; friendAt: (f0: number) => V3; blur: number; scene: () => React.ReactNode };
const PHOTO = ({ f, from, to }: { f: number; from: number; to: number }) => {
  const t = (f - from) / Math.max(1, to - from), a = Math.min(1, Math.max(0, t * 6)) * (1 - Math.min(1, Math.max(0, (t - 0.9) * 10)) * 0);
  void a;
  return <div style={{ position: "absolute", inset: 0, boxSizing: "border-box", border: "22px solid #fbf8ef", boxShadow: "inset 0 0 0 2px rgba(0,0,0,0.25), inset 0 0 40px rgba(0,0,0,0.25)", pointerEvents: "none" }} />;
};
const replay = (r: Rep, from: number, to: number): Shot => {
  const mk = (f0: number) => r.friendAt(f0);
  void mk;
  return {
    id: r.id, from, to, look: r.look, ink: false, bloom: 0.4, fov: r.fromFov,
    cam: [{ f: from, pos: dolly(r.from, r.to, from, to, glide), look: dolly(r.fromLook, r.toLook, from, to, glide), fov: (f: number) => r.fromFov + (r.toFov - r.fromFov) * gl(from, to, f) }],
    dof: { blur: (f) => r.blur, focus: (f) => lerp3(r.heroAt, r.friendAt(0), gl(from, from + 8, f)) },
    scene: () => <>{r.scene()}</>,
    overlay: ({ f }) => <PHOTO f={f} from={from} to={to} />,
  };
};
const FZ_F = 506, FZ_BIKE = 1152, FZ_BUS = 1302;
export const replayF = (from: number, to: number): Shot => replay({
  id: "R-F", look: "interior", from: [-0.1, 1.8, 3.1], fromLook: [0.05, 1.0, -0.6], fromFov: 40, to: [0.45, 1.4, 0.2], toLook: [0.55, 0.98, -1.6], toFov: 24,
  heroAt: [0, 1.1, -0.85], friendAt: () => [0.55, 1.0, -1.55], blur: 40, scene: () => <ClassScene f={FZ_F} />,
}, from, to);
export const replayBike = (from: number, to: number): Shot => replay({
  id: "R-Bike", look: "day", from: [0.0, 1.5, -5.7], fromLook: [0.0, 1.2, 1.0], fromFov: 44, to: [-1.7, 1.45, -4.0], toLook: [-0.9, 1.25, 8.4], toFov: 24,
  heroAt: [0.6, 1.3, -1.3], friendAt: () => { const p = friendRunAt(FZ_BIKE); return [p[0], 1.0, p[2]] as V3; }, blur: 40, scene: () => <Workshop f={FZ_BIKE} />,
}, from, to);
export const replayBus = (from: number, to: number): Shot => replay({
  id: "R-Bus", look: "day", from: [6.9, 1.5, -8.6], fromLook: [1.5, 1.2, -5.0], fromFov: 44, to: [3.4, 1.45, -7.6], toLook: [1.4, 1.35, -5.7], toFov: 30,
  heroAt: [1.9, 1.2, -4.0], friendAt: () => { const p = busFriendAt(FZ_BUS); return [p[0], 1.4, p[2]] as V3; }, blur: 40, scene: () => <BusScene f={FZ_BUS} />,
}, from, to);

/** s13: four frozen photos, ~30 frames each, joined to shotsB() */
export const shotsB13 = (): Shot[] => {
  const a = S.s13, b = S.s14, n = 4, L = Math.floor((b - a) / n);
  return [replayF(a, a + L), replayPhone(a + L, a + 2 * L), replayBike(a + 2 * L, a + 3 * L), replayBus(a + 3 * L, b)];
};

// draft 3: ext windows owned by B (timeline.ts EXT): shots in LOCAL frames 0..len-1, keyed by ext id
const XP = EXT_AT.photos;   // = S.s13: the scene clock runs on past the segment (1417 + g)
const XC = EXT_AT.case;     // = S.s11 (1172): the workshop runs on to 1292
const XB = EXT_AT.bus;      // = S.s12 (1306): the bus street runs on to 1381
const XA = EXT_AT.aplus;    // = S.s6 (591): the class scene runs on to 636
export const extB: Partial<Record<"aplus" | "case" | "bus" | "photos", Shot[]>> = {
  // close on him: the sheet to his face, a look up at the teacher and back, a disbelieving laugh, a small fist pump
  aplus: [
    { id: "X-aplus", from: 0, to: EXT_LEN.aplus, ...DAY, fov: 36,
      cam: [{ f: 0, pos: dolly([0.36, 1.3, 1.42], [0.28, 1.27, 1.08], 0, EXT_LEN.aplus, even01), look: dolly([-0.04, 1.0, -0.7], [-0.03, 1.02, -0.72], 0, EXT_LEN.aplus, even01), fov: 36 }],
      dof: { blur: 40, focus: [0, 1.1, -0.72] }, scene: ({ f }) => <ClassScene f={XA + f} /> },
  ],
  // the workshop runs on: the appraiser pulls a briefcase from under the table, swings it up (thud), flicks the latches ...
  case: [
    { id: "X-case1", from: 0, to: 36, look: "day", ink: false, bloom: 0.4, fov: 44,
      cam: [{ f: 0, pos: dolly([0.0, 1.48, -5.1], [0.04, 1.43, -4.6], 0, 36, even01), look: dolly([0.0, 1.2, 1.0], [0.03, 1.04, -1.4], 0, 36, even01), fov: 44 }],
      dof: { blur: 40, focus: [-0.2, 1.1, -1.5] }, scene: ({ f }) => <Workshop f={XC + f} /> },
    // ... the latches, the lid: the money bursts out and pours over the table edge toward the lens
    { id: "X-case2", from: 36, to: 72, look: "day", ink: false, bloom: 0.4, fov: 46,
      cam: [{ f: 36, pos: dolly([1.05, 1.5, -5.0], [0.8, 1.44, -4.6], 36, 72, even01), look: dolly([0.04, 0.98, -1.6], [0.08, 1.04, -1.55], 36, 72, even01), fov: 46 }],
      dof: { blur: 30, focus: [-0.2, 1.0, -1.8] }, scene: ({ f }) => <Workshop f={XC + f} /> },
    // CUT: on him, at his eye height, clear of the table: he staggers back, both hands to his head, jaw dropped; bills drift through
    { id: "X-case3", from: 72, to: EXT_LEN.case, look: "day", ink: false, bloom: 0.4, fov: 36,
      cam: [{ f: 72, pos: dolly([0.74, 1.14, -3.02], [0.69, 1.18, -2.84], 72, EXT_LEN.case, even01), look: dolly([0.6, 1.26, -0.95], [0.63, 1.28, -0.9], 72, EXT_LEN.case, even01), fov: 36 }],
      dof: { blur: 26, focus: [0.62, 1.3, -0.95] }, scene: ({ f }) => <Workshop f={XC + f} /> },
  ],
  // the bus pulls away; the friend sprints after it and is left behind. The camera drifts after them and pans with the bus
  bus: [
    { id: "X-bus", from: 0, to: EXT_LEN.bus, look: "day", ink: false, bloom: 0.4, fov: 44,
      cam: [{ f: 0, pos: dolly([6.5, 1.5, -8.4], [1.0, 2.05, -8.3], 0, EXT_LEN.bus, (u) => u * u * (1.5 - 0.5 * u)),
        look: (g) => { const fx = friendChaseX(XB + g), bx = busDoorX(XB + g), u = Math.min(1, Math.max(0, g) / 12); return [lerp(1.5, fx + 0.3 * (bx - fx), u), lerp(1.2, 1.0, u), lerp(-5.0, -5.3, u)] as V3; },
        fov: (g) => 44 + 6 * even01(g / EXT_LEN.bus) }],
      dof: { blur: 22, focus: (g) => [friendChaseX(XB + g), 1.0, -6.1] as V3 }, scene: ({ f }) => <BusScene f={XB + f} /> },
  ],
  // insert: the phone in his hands, close, from beside his face: his thumb flicks through the gallery, the scrolling stops on one photo
  photos: [
    { id: "X-photos", from: 0, to: EXT_LEN.photos, look: "sunset", ink: false, bloom: 0.5, fov: 30,
      cam: [{ f: 0, pos: dolly([-1.05, 1.11, -1.86], [-1.1, 1.09, -1.82], 0, EXT_LEN.photos, even01), look: [-1.32, 1.045, -1.662], fov: (g) => 40 - 4 * even01(g / EXT_LEN.photos) }],
      dof: { blur: 5, focus: [-1.32, 1.045, -1.662] }, scene: ({ f }) => <BedScene f={XP + f} /> },
  ],
};
