// What If 08 "Infinite Luck": agent B's shots: s3 (test), s4 (smiley), s5 (A+), s10 (garage sale + workshop), s11 (montage),
// s12 (photos), s13 (the turn: the same shots again with the friend in focus), s14 (the coin). Hard cuts. World: metres.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { dolly, glide } from "../../engine/camera";
import { ClassScene } from "../../world/luck/classB";
import { replayPhone } from "./shotsA";
import { GarageSale, GW } from "../../world/luck/garageB";
import { Workshop, friendRunAt } from "../../world/luck/workshopB";
import { TrafficScene, BusScene, busFriendAt, heroBus } from "../../world/luck/streetB";
import { ClawScene } from "../../world/luck/clawB";
import { BedScene } from "../../world/luck/bedroomB";
import { SEG } from "./timeline";

const DAY = { look: "interior" as const, ink: false, bloom: 0.5 };
const S = SEG;
export const shotsB = (): Shot[] => [...shotsB12(), ...shotsB13()];
const shotsB12 = (): Shot[] => [
  { id: "B3a-test", from: S.s3, to: 305, ...DAY, fov: 40,
    cam: [{ f: S.s3, pos: dolly([-0.9, 1.5, 3.2], [-0.75, 1.48, 3.05], S.s3, 305), look: [0.3, 1.0, -0.9], fov: 38 }],
    scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B3b-sweat", from: 305, to: S.s4, ...DAY, fov: 34,
    cam: [{ f: 305, pos: dolly([-0.55, 1.4, 2.6], [-0.5, 1.38, 2.5], 305, S.s4), look: [0.3, 1.05, -0.9], fov: 32 }],
    scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B4a-bubbles", from: S.s4, to: 448, ...DAY, fov: 40,
    cam: [{ f: S.s4, pos: dolly([0.0, 1.85, 0.9], [0.0, 1.8, 0.85], S.s4, 448), look: [0.0, 0.78, -0.5], fov: 30 }],
    dof: { blur: 4, focus: [0, 0.76, -0.45] }, scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B4b-laugh", from: 448, to: S.s5, ...DAY, fov: 32,
    cam: [{ f: 448, pos: dolly([-0.55, 1.45, 2.5], [-0.5, 1.43, 2.4], 448, S.s5), look: [0.3, 1.08, -0.9], fov: 30 }],
    dof: { blur: 40, focus: [0, 1.12, -0.85] }, scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B5a-aplus", from: S.s5, to: 530, ...DAY, fov: 40,
    cam: [{ f: S.s5, pos: dolly([-0.4, 1.7, 3.7], [-0.3, 1.66, 3.55], S.s5, 530), look: [0.08, 1.0, -0.6], fov: 40 }],
    dof: { blur: 45, focus: [-0.2, 1.2, -0.45] }, scene: ({ f }) => <ClassScene f={f} /> },
  { id: "B5b-stare", from: 530, to: 591, ...DAY, fov: 36,
    cam: [{ f: 530, pos: dolly([-0.1, 1.8, 3.1], [-0.05, 1.76, 2.95], 530, 591), look: [0.05, 1.0, -0.6], fov: 40 }],
    dof: { blur: 45, focus: [-0.2, 1.2, -0.45] }, scene: ({ f }) => <ClassScene f={f} /> },
  // ---- s10: the garage sale
  { id: "B10a-sale", from: S.s10, to: 1064, look: "day", ink: false, bloom: 0.4, fov: 38,
    cam: [{ f: S.s10, pos: dolly(GW([3.9, 1.5, 10.4]), GW([3.9, 1.46, 9.6]), S.s10, 1064), look: GW([4.0, 0.95, 3.0]), fov: 44 }],
    dof: { blur: 55, focus: (f) => GW([3.95 + 0 * f, 1.2, 3.5]) }, scene: ({ f }) => <GarageSale f={f} /> },
  { id: "B10b-pay", from: 1064, to: 1112, look: "day", ink: false, bloom: 0.4, fov: 34,
    cam: [{ f: 1064, pos: dolly(GW([4.3, 1.35, 9.0]), GW([4.3, 1.33, 8.4]), 1064, 1112), look: GW([4.3, 1.1, 3.4]), fov: 36 }],
    dof: { blur: 55, focus: GW([4.1, 1.1, 3.5]) }, scene: ({ f }) => <GarageSale f={f} /> },
  { id: "B10c-workshop", from: 1112, to: S.s11, look: "day", ink: false, bloom: 0.4, fov: 38,
    cam: [{ f: 1112, pos: dolly([0.0, 1.5, -5.7], [0.0, 1.48, -5.1], 1112, S.s11), look: [0.0, 1.2, 1.0], fov: 44 }],
    dof: { blur: 42, focus: [0.2, 1.3, -1.4] }, scene: ({ f }) => <Workshop f={f} /> },
  // ---- s11: the montage
  { id: "B11a-lights", from: S.s11, to: 1222, look: "day", ink: false, bloom: 0.6, fov: 36,
    cam: [{ f: S.s11, pos: dolly([4.5, 1.5, -6.7], [5.0, 1.5, -6.7], S.s11, 1222), look: [16, 2.5, -6.2], fov: 36 }],
    dof: { blur: 55, focus: (f) => [11.8 - 1.22 * ((f - S.s11) / 30), 1.3, -7.1] }, scene: ({ f }) => <TrafficScene f={f} /> },
  { id: "B11b-claw", from: 1222, to: 1262, look: "neon", ink: false, bloom: 0.8, fov: 36,
    cam: [{ f: 1222, pos: dolly([0.3, 1.45, 4.3], [0.35, 1.43, 4.0], 1222, 1262), look: [0.2, 1.2, 0.0], fov: 47 }],
    dof: { blur: 55, focus: [0.5, 1.1, 0.2] }, scene: ({ f }) => <ClawScene f={f} /> },
  { id: "B11c-bus", from: 1262, to: S.s12, look: "day", ink: false, bloom: 0.4, fov: 36,
    cam: [{ f: 1262, pos: dolly([6.9, 1.5, -8.6], [6.5, 1.5, -8.4], 1262, S.s12), look: [1.5, 1.2, -5.0], fov: 44 }],
    dof: { blur: 55, focus: (f) => { const p = heroBus(f).pos; return [p[0], p[1] + 1.2, p[2]] as V3; } }, scene: ({ f }) => <BusScene f={f} /> },
  // ---- s12: the photos
  { id: "B12a-bed", from: S.s12, to: 1360, look: "sunset", ink: false, bloom: 0.5, fov: 44,
    cam: [{ f: S.s12, pos: dolly([-0.2, 1.55, 0.9], [-0.35, 1.5, 0.7], S.s12, 1360), look: [-1.25, 0.95, -1.8], fov: 40 }],
    dof: { blur: 6, focus: [-1.3, 0.95, -1.6] }, scene: ({ f }) => <BedScene f={f} /> },
  { id: "B12b-phone", from: 1360, to: S.s13, look: "sunset", ink: false, bloom: 0.5, fov: 34,
    cam: [{ f: 1360, pos: dolly([-0.1, 1.5, -0.6], [-0.3, 1.45, -0.8], 1360, S.s13), look: [-1.3, 0.95, -1.85], fov: 30 }],
    dof: { blur: 7, focus: [-1.3, 1.0, -1.8] }, scene: ({ f }) => <BedScene f={f} /> },
  // ---- s14: the smile fades, the coin
  { id: "B14-coin", from: S.s14, to: S.s15, look: "sunset", ink: false, bloom: 0.5, fov: 32,
    cam: [{ f: S.s14, pos: dolly([-0.65, 1.28, -0.35], [-0.75, 1.1, 0.6], S.s14, S.s15 - 20), look: dolly([-1.0, 1.0, -2.0], [-0.75, 0.82, -2.0], S.s14, S.s15 - 20), fov: (f) => 28 + 8 * Math.min(1, Math.max(0, (f - S.s14 - 40) / 90)) }],
    dof: { blur: 8, focus: (f) => (f < S.s14 + 100 ? [-1.0, 1.05, -1.9] : [-0.55, 0.7, -2.0]) as [number, number, number] }, scene: ({ f }) => <BedScene f={f} coin /> },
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
export const extB: Partial<Record<"aplus" | "case" | "bus" | "photos", Shot[]>> = {};
