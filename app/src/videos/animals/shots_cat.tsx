// What If 18 "Talk to Animals", agent 4: the cat who knows (s25-s33, the book shop).
// SHARED STAGING for s34+ (agent 5): CAT_SIT / CAT_ROT (she sits across the window; CAT_AT = where she stands for pose="eat", facing -x; look yaw + = to the hero, - = to the window), BOWL_AT (on the pedestal book, the same spot in every shot,
//   = CAT_PTS.sit.bowl and, within 3 mm, CAT_PTS.eat.bowl), HERO_AT4 + suitor() (he leans on the sill), DOG_AT / DOG_ROT, <Shop4 f .../> (the shop + the book), <Bowl4 kind level/>, <DogOnLeash .../> (the dog + the loose leash beside him), TIN_HAND.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { Madame, MadameProps, CAT_PTS } from "../../cast/animals/cat";
import { Scruff, ScruffProps, DOG_COLORS, DOG_PTS } from "../../cast/animals/dog";
import { CatBowl, FancyTin, Kibble, KibbleBag } from "../../cast/animals/food";
import { bake, place, Print } from "../../cast/say/cat";
import { tubePath, sblob } from "../../cast/toon";
import { memo } from "../../world/util";
import { BookShop, BookShopProps, bellSwing } from "../../world/animals/shop";
import { Act, D2R, exprs, FH, HAND, handPose, Hero, lerp, lerp3, liveOn, mixPose, move, PoseDef, S, say, sh, ss, STAND, tt, V3 } from "./act";
import { beats, CUT, jaw, W } from "./timeline";

const LOOK = "interior" as const;
// ================================================================ the shared staging
export const CAT_AT: V3 = [0.1, 1.035, -2.6], CAT_ROT = -80;
/** sitting she keeps 5 cm back, so that her tail lies between the paws and the bowl (pose "eat" = CAT_AT) */
export const CAT_SIT: V3 = [0.149, 1.035, -2.609];
const off = (p: V3): V3 => [CAT_AT[0] + p[0] * Math.cos(CAT_ROT * D2R) + p[2] * Math.sin(CAT_ROT * D2R), CAT_AT[1] + p[1], CAT_AT[2] - p[0] * Math.sin(CAT_ROT * D2R) + p[2] * Math.cos(CAT_ROT * D2R)];
/** the bowl: on the book that lies on the sill in front of her cushion */
export const BOWL_AT: V3 = off(CAT_PTS.sit.bowl), CAT_EYES: V3 = [0.09, 1.33, -2.6];
export const HERO_AT4: V3 = [0.12, 0, -1.84], HERO_ROT4 = 180;
/** he sits on the rug behind the hero, side on to the window */
export const DOG_AT: V3 = [-0.61, 0.008, 0.1], DOG_ROT = -128;

/** the thick book under the bowl */
const BOOK = { w: 0.17, h: BOWL_AT[1] - 0.952, d: 0.2 };
const Book: React.FC = () => { const { w, h, d } = BOOK, cover = memo("an18c:cover", () => new THREE.MeshStandardMaterial({ color: "#2f5a5c", roughness: 0.7 })), page = memo("an18c:page", () => new THREE.MeshStandardMaterial({ color: "#ead9b4", roughness: 0.95 }));
  const slab = (k: string, p: V3, s: V3, m: THREE.Material) => <mesh key={k} position={p} layers={NOINK} material={m} castShadow receiveShadow><boxGeometry args={s} /></mesh>;
  return <group position={[BOWL_AT[0], 0.952, BOWL_AT[2]]} rotation={[0, 0.1, 0]}>{slab("a", [0, 0.005, 0], [w, 0.01, d], cover)}{slab("b", [0, h - 0.005, 0], [w, 0.01, d], cover)}{slab("c", [0, h / 2, d / 2 - 0.005], [w - 0.001, h - 0.002, 0.01], cover)}{slab("p", [0, h / 2, -0.006], [w - 0.014, h - 0.016, d - 0.016], page)}</group>; };
export const Shop4: React.FC<BookShopProps> = (p) => <><BookShop sun="window" {...p} /><Book /></>;
export const Bowl4: React.FC<{ kind?: "dry" | "good"; level?: number; lift?: V3 }> = ({ kind = "dry", level = 0, lift = [0, 0, 0] }) => <CatBowl position={[BOWL_AT[0] + lift[0], BOWL_AT[1] + 0.001 + lift[1], BOWL_AT[2] + lift[2]]} rotationY={-90} kind={kind} level={level} />;
export const Cat4: React.FC<Omit<MadameProps, "t"> & { f: number }> = ({ f, ...p }) => <Madame position={CAT_SIT} rotationY={CAT_ROT} t={tt(f)} {...p} />;

/** the loose leash: from the ring down to the rug, round in a lazy curve, the handle loop at its end. In the space of the sitting dog */
const LEASH_PTS: V3[] = (() => { const [x, y, z] = DOG_PTS.sit.ring; return [[x, y - 0.05, z], [x + 0.012, y * 0.5, z + 0.03], [x + 0.03, 0.05, z + 0.05], [x + 0.08, 0.013, z + 0.1], [x + 0.2, 0.012, z + 0.1], [x + 0.29, 0.012, z - 0.02], [x + 0.24, 0.012, z - 0.16], [x + 0.32, 0.012, z - 0.29], [x + 0.46, 0.012, z - 0.27], [x + 0.55, 0.012, z - 0.16], [x + 0.64, 0.012, z - 0.17], [x + 0.68, 0.012, z - 0.26], [x + 0.61, 0.012, z - 0.32], [x + 0.55, 0.014, z - 0.25], [x + 0.553, 0.02, z - 0.17]]; })();
const leashParts = () => [{ bone: "w", role: "leash", hull: 0.5, g: tubePath("an18c:leash", LEASH_PTS, 0.0095, 120) }, { bone: "w", role: "metal", hull: 0.5, g: sblob(0.013, 0.03, 0.013, 2.4, 0, 71, 14), m: new THREE.Matrix4().makeTranslation(LEASH_PTS[0][0], LEASH_PTS[0][1] + 0.012, LEASH_PTS[0][2]) }];
export const LooseLeash: React.FC<{ position?: V3; rotationY?: number }> = ({ position = DOG_AT, rotationY = DOG_ROT }) => <Print model={bake("an18c:leash", leashParts)} bones={{ w: new THREE.Matrix4() }} root={place(position, rotationY)} colors={DOG_COLORS} line={0.0092} mid={[0.2, 0, 0.2]} />;
export const DogOnLeash: React.FC<Omit<ScruffProps, "t" | "leash" | "pose"> & { f: number }> = ({ f, ...p }) => <><Scruff position={DOG_AT} rotationY={DOG_ROT} pose="sit" t={tt(f)} {...p} /><LooseLeash position={p.position} rotationY={p.rotationY} /></>;

/** a palm that rests on the edge of the sill (world x) */
const onSill = (side: 1 | -1, x: number, z = -2.27): FH => ({ side, wrist: [x, 0.985, z], dir: [side * 0.25, -0.05, -1], palm: [0, -1, -0.05], pose: HAND.rest, pole: [side * 0.9, 0.1, -0.3], s: 1.15 });
/** he bends over the sill toward her. lean 0 = upright .. 1 = his chin almost on her cushion */
export const suitor = (f: number, o: { lean?: number; at?: V3; rot?: number; look?: [number, number, number?]; head?: V3; spine?: V3 } = {}, face: Pick<Act, "expr" | "blink"> = { expr: "curious" }): Act => {
  const k = o.lean ?? 0.6, h = o.head ?? [0, 0, 0], s = o.spine ?? [0, 0, 0], pose: PoseDef = { ...STAND, root: [0, -0.02 * k, -0.1 * k], pelvis: [26 * k, 0, 0], spine: [20 * k + s[0], s[1], s[2]], neck: [-10 * k, 0, 0], head: [-18 * k + h[0], h[1], h[2]], hipL: [-26 * k, 0, 4], hipR: [-26 * k, 0, -4], knL: 4, knR: 4 };
  return { pose: liveOn(pose as Record<string, unknown>, f, 0.7), t: tt(f), position: o.at ?? HERO_AT4, rotationY: o.rot ?? HERO_ROT4, look: o.look ?? [0, 0], ...face };
};
export const handsOnSill = (x: number): FH[] => [onSill(1, x - 0.21), onSill(-1, x + 0.21)];

// ================================================================ s25: the street. The two of them before the warm window, she sits in it
const OUT = -0.15;
const s25 = sh("25-window", CUT.s25, CUT.s26, LOOK, move(CUT.s25, CUT.s26, [1.03, 0.68, -8.2], [0.96, 0.72, -7.8], [0.1, 1.34, -2.6], [0.1, 1.34, -2.6], 41), ({ f }) => {
  const back = ss(1229, 1243, f), gulp = Math.sin(Math.PI * Math.min(1, Math.max(0, (f - 1219) / 9)));
  const a: Act = { pose: liveOn({ ...STAND, spine: [1, -6, 0], head: [-2, -14, 0] }, f), t: tt(f), position: [0.94, OUT, -4.7], rotationY: -30, look: [lerp(-14, -30, ss(1226, 1238, f)), lerp(4, -14, ss(1226, 1238, f))], expr: "curious", blink: 0 };
  return (<><Shop4 f={f} target={[0, 0.9, -3.6]} size={3.2} beams={0.3} sunI={2.6} /><Cat4 f={f} scale={1.2} look={[-60, 6]} lids={0.5} tail={1} />
    <Hero a={a} ground={OUT} />
    <Scruff position={[0.06 - 0.2 * back, OUT, -4.75 - 0.1 * back]} rotationY={72} pose="walk" phase={-0.224 * back / 0.5} t={tt(f)} look={[lerp(-30, 64, ss(1222, 1232, f)), 8 - 9 * gulp]} mood={["worried", "guilty", back]} mouth={0.16 * gulp} tail={0.15} leash={[0.74, OUT + 0.74, -4.82]} /></>);
}, { dof: { blur: 0.8, focus: [0, 1.2, -4.2] } });

// ================================================================ s26: a queen in the last sun; behind her the door opens
const s26 = sh("26-queen", CUT.s26, CUT.s27, LOOK, move(CUT.s26, CUT.s27, [-0.02, 1.5, -3.95], [-0.0, 1.47, -3.8], [-0.05, 1.17, -1.6], [-0.05, 1.18, -1.6], 44), ({ f }) => {
  const d = (f - CUT.s26) / 30, z = 2.62 - 0.85 * d, o = ss(CUT.s26 - 14, CUT.s26 + 8, f);
  const a: Act = { pose: [liveOn(STAND, f), { pose: "walk", w: 0.85, t: (0.85 * d) / 1.22 + 0.3 }], t: tt(f), position: [-0.84, 0, z], rotationY: 170, look: [-6, -4], expr: "curious", blink: 0 };
  return (<><Shop4 f={f} target={[-0.2, 1, -0.6]} size={3.4} door={0.3 + 0.7 * o} bell={bellSwing(f, CUT.s26 - 6)} beams={0.6} />
    <Cat4 f={f} look={[lerp(-56, -64, ss(1256, 1286, f)), 8]} lids={lerp(0.5, 0.66, ss(1262, 1276, f))} mood="bored" tail={1} /><Bowl4 />
    <Hero a={a} /><Scruff position={[-0.44, 0.0, z + 0.42]} rotationY={176} pose="walk" speed={0.85} phase={(0.85 * d) / 0.5} t={tt(f)} look={[-8, 2]} mood="worried" tail={0.3} leash={[-0.6, 0.72, z]} /></>);
}, { dof: { blur: 3, focus: CAT_EYES } });

// ================================================================ s27: he bows, she turns away
const TURN = W.doesnt - 1, AWAY = -58;
const awayAt = (f: number) => lerp(6, AWAY, ss(TURN, TURN + 21, f));
const s27 = sh("27-turns-away", CUT.s27, CUT.s28, LOOK, move(CUT.s27, CUT.s28, [-1.72, 1.6, -1.98], [-1.6, 1.58, -2.0], [0.16, 1.17, -2.31], [0.16, 1.18, -2.33], 47), ({ f }) => {
  const u = ss(TURN + 6, TURN + 26, f), a = suitor(f, { at: [0.36, 0, -1.86], rot: 204, lean: lerp(0.8, 1.05, u), look: [lerp(-14, -20, u), 2], head: [0, lerp(26, 36, u), lerp(2, -8, u)] }, exprs(f, [[0, "forced"], [TURN + 15, "worried"]]));
  return (<><Shop4 f={f} target={[0.1, 1.1, -2.1]} size={2.2} beams={0.6} /><Cat4 f={f} look={[awayAt(f), lerp(-2, 9, ss(TURN, TURN + 21, f))]} lids={lerp(0.4, 0.62, ss(TURN - 2, TURN + 12, f))} mood="bored" /><Bowl4 />
    <Hero a={a} hands={[{ ...onSill(1, 0.14, -2.3), dir: [-0.75, -0.04, -0.8], pole: [0.3, -1, 0.2] }, { ...onSill(-1, 0.5, -2.32), dir: [-0.6, -0.04, -0.9], pole: [-0.3, -1, 0.2] }]} /><DogOnLeash f={f} look={[-40, 4]} mood="worried" tail={0.5} /></>);
}, { dof: { blur: 1.4, focus: [0.1, 1.35, -2.4] } });

// ================================================================ s28: "I know who did it", to the window
const s28 = sh("28-i-know", CUT.s28, CUT.s29, LOOK, move(CUT.s28, CUT.s29, [-0.86, 1.43, -2.32], [-0.81, 1.43, -2.34], [0.06, 1.3, -2.62], [0.06, 1.3, -2.62], 38), ({ f }) => {
  const m = jaw(f, CUT.s28, CUT.s28 + 28);
  return (<><Shop4 f={f} target={[0.1, 1.2, -2.4]} size={1.8} beams={0.5} /><Cat4 f={f} look={[AWAY, 9 - 3 * m + 2 * S(f / 9)]} lids={lerp(0.6, 0.46, ss(W.know + 4, W.know + 14, f))} mood={["bored", "knowing", ss(W.know + 2, W.know + 14, f)]} mouth={m} blink={ss(CUT.s29 - 9, CUT.s29 - 3, f)} /><Bowl4 /></>);
}, { dof: { blur: 4, focus: [0.04, 1.34, -2.62] } });

// ================================================================ s29: "Who?" His eyes light up; behind him a tail stops
const STOP = W.whoQ + 3;
const s29 = sh("29-who", CUT.s29, CUT.s30, LOOK, move(CUT.s29, CUT.s30, [-0.3, 1.62, -3.72], [-0.29, 1.61, -3.62], [-0.22, 1.23, -2.0], [-0.22, 1.23, -2.0], 40), ({ f }) => {
  const u = ss(CUT.s29 - 3, CUT.s29 + 7, f), a = suitor(f, { at: [-0.02, 0, -1.8], lean: lerp(0.5, 0.72, u), look: [8, -5], head: [0, 2, 3 * S(f / 14)] }, say(f, f < W.whoQ + 3 ? "wonder" : "curious", beats(W.whoQ - 1, W.whoQEnd)));
  return (<><Shop4 f={f} target={[-0.1, 1, -1.2]} size={2.8} beams={0.4} /><Cat4 f={f} look={[AWAY, 9]} lids={0.6} /><Bowl4 />
    <Hero a={a} hands={handsOnSill(-0.02)} /><DogOnLeash f={f} look={[lerp(-46, 26, ss(STOP + 2, STOP + 9, f)), 2]} mood={["worried", "guilty", ss(STOP, STOP + 6, f)]} tail={1.2 * (1 - ss(STOP - 2, STOP + 1, f))} blink={0} /></>);
}, { dof: { blur: 1.2, focus: [0, 1.25, -2.0] } });

// ================================================================ s30: she looks at her bowl. It is empty
const G0 = W.looks1 + 1;
const s30 = sh("30-empty-bowl", CUT.s30, CUT.s31, LOOK, move(CUT.s30, CUT.s31, [-0.82, 1.6, -2.02], [-0.78, 1.58, -2.05], [0.0, 1.18, -2.58], [0.0, 1.18, -2.58], 45), ({ f }) => {
  const d = ss(G0, G0 + 16, f);
  return (<><Shop4 f={f} target={[0.1, 1.2, -2.4]} size={1.8} beams={0.5} /><Cat4 f={f} look={[lerp(-20, 0, ss(CUT.s30 - 8, G0 + 8, f)), lerp(4, -26, ss(G0 + 4, G0 + 20, f))]} gaze={[0, -20 * d]} lids={lerp(0.5, 0.42, d)} mood={["bored", "knowing", ss(G0 + 14, G0 + 24, f)]} blink={0} tail={1} /><Bowl4 /></>);
}, { dof: { blur: 2.4, focus: [-0.05, 1.25, -2.58] } });

// ================================================================ s31: he fills it up
const P0 = W.fill - 3, P1 = W.up + 7;
const BAG_TILT = -108;
const bagLip = (m: THREE.Matrix4, tilt: number): V3 => new THREE.Vector3(-0.078, 0.296 - 0.165, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -tilt * D2R).add(new THREE.Vector3(0, 0.165, 0)).applyMatrix4(m).toArray() as V3;
const s31 = sh("31-fill", CUT.s31, CUT.s32, LOOK, move(CUT.s31, CUT.s32, [-0.8, 1.43, -2.88], [-0.76, 1.42, -2.87], [0.0, 1.16, -2.52], [0.0, 1.16, -2.52], 47), ({ f }) => {
  const up = ss(P1, CUT.s32 + 6, f), tilt = lerp(BAG_TILT, -72, up) + 3 * S(f / 1.6) * (1 - up), m = place([BOWL_AT[0] - 0.01, 1.13 + 0.06 * up, BOWL_AT[2] + 0.15 + 0.08 * up], -90), lip = bagLip(m, tilt);
  const c = new THREE.Vector3(0.02, 0.165, -0.05).applyMatrix4(m), a = suitor(f, { at: [0.2, 0, -1.8], lean: 0.3 }, { expr: "smile" });
  return (<><Shop4 f={f} target={[0, 1.2, -2.4]} size={1.8} beams={0.4} /><Cat4 f={f} look={[0, lerp(-22, -12, ss(W.up, W.up + 9, f))]} gaze={[0, -16]} lids={0.52} mood="bored" blink={0} />
    <Bowl4 level={ss(P0 + 4, P1 + 4, f)} /><KibbleBag matrix={m} tilt={tilt} /><Kibble from={lip} to={[BOWL_AT[0], BOWL_AT[1] + 0.03, BOWL_AT[2]]} t={f / 30} t0={(P0 - 6) / 30} t1={P1 / 30} />
    <Hero a={a} hands={[{ side: 1, wrist: [c.x + 0.02, c.y + 0.02, c.z + 0.17], dir: [-0.12, -0.12, -1], palm: [-1, 0, 0.1], pose: handPose({ index: [6, 30, 30], middle: [1, 32, 32], ring: [-4, 34, 34], pinky: [-10, 36, 36], thumb: [0.06, 0.05, 0.07] }), pole: [0.8, -0.4, -0.2], s: 1.15 }]} /></>);
}, { dof: { blur: 1.6, focus: BOWL_AT } });

// ================================================================ s32: the bowl. You. The bowl. No.
const s32 = sh("32-not-good-enough", CUT.s32, CUT.s33, LOOK, move(CUT.s32, CUT.s33, [-0.86, 1.42, -2.5], [-0.8, 1.41, -2.51], [0.02, 1.19, -2.58], [0.02, 1.19, -2.58], 43), ({ f }) => {
  const you = ss(W.looks2 + 6, W.looks2 + 12, f) * (1 - ss(W.again + 1, W.again + 8, f)), no = ss(W.again + 8, W.again + 18, f);
  return (<><Shop4 f={f} target={[0.1, 1.2, -2.4]} size={1.8} beams={0.5} /><Cat4 f={f} look={[16 * you, lerp(-20, -2, you)]} gaze={[30 * you, lerp(-20, 8, you)]} lids={lerp(lerp(0.48, 0.3, you), 0.62, no)} mood={["bored", "knowing", you]} blink={0} tail={1} /><Bowl4 level={1} /></>);
}, { dof: { blur: 2.4, focus: [0, 1.3, -2.6] } });

// ================================================================ s33: the good stuff
const LAND = W.good + 2;
/** the open gold tin in his left hand, shown beside his chin */
export const TIN_HAND = (at: V3, yaw = -160): { m: THREE.Matrix4; h: FH } => ({ m: place(at, yaw, 1.25), h: { side: 1, wrist: [at[0] + 0.0, at[1] - 0.045, at[2] + 0.1], dir: [0, 0.25, -1], palm: [0, 1, 0.25], pose: handPose({ index: [8, 26, 30], middle: [2, 24, 30], ring: [-5, 28, 32], pinky: [-12, 34, 36], thumb: [0.06, 0.055, 0.06] }), pole: [0.9, -0.5, 0], s: 1.15 } });
const s33 = sh("33-the-good-stuff", CUT.s33, CUT.s34, LOOK, move(CUT.s33, CUT.s34, [-1.08, 1.38, -2.84], [-1.03, 1.37, -2.83], [0.05, 1.21, -2.4], [0.05, 1.21, -2.4], 54), ({ f }) => {
  const d = ss(CUT.s33 - 6, LAND, f), go = ss(LAND + 4, LAND + 18, f), y = 0.15 * (1 - d), big = ss(LAND - 4, LAND + 10, f);
  const a = suitor(f, { at: [0.33, 0, -1.87], rot: 206, lean: lerp(0.55, 0.42, go), look: [4, -6], head: [6 * (1 - go), 0, 0] }, exprs(f, [[0, "determined"], [LAND + 7, "smirk"]]));
  const rim: V3 = [BOWL_AT[0] + 0.02, BOWL_AT[1] + 0.05 + y, BOWL_AT[2] + 0.07], w: V3 = lerp3([rim[0] + 0.03, rim[1] + 0.05, rim[2] + 0.085], [0.12, 1.02, -2.2], go), tin = TIN_HAND([0.12, 1.13, -2.14], -124);
  return (<><Shop4 f={f} target={[0, 1.1, -2.2]} size={2} beams={0.4} /><Cat4 f={f} look={[4, -20]} gaze={[0, -14]} lids={lerp(0.5, 0.0, big)} pupil={lerp(0.2, 1, big)} mood={["bored", "pleased", big * 0.6]} blink={0} tail={1} />
    <Bowl4 kind="good" level={1} lift={[0, y, 0.02 * (1 - d)]} /><FancyTin matrix={tin.m} open={0.85} />
    <Hero a={a} hands={[tin.h, { side: -1, wrist: w, dir: [-0.25, -0.5, -1], palm: [-0.3, -0.9, 0.3], pose: mixPose(handPose({ index: [4, 40, 34], middle: [0, 42, 36], ring: [-4, 46, 40], pinky: [-8, 50, 44], thumb: [0.075, 0.05, 0.03] }), HAND.relaxed, go), pole: [-0.9, 0.2, 0], s: 1.15 }]} />
    <DogOnLeash f={f} look={[30, 0]} mood="guilty" tail={0} /></>);
}, { dof: { blur: 1, focus: [0, 1.25, -2.4] } });

export const shots_cat = (): Shot[] => [s25, s26, s27, s28, s29, s30, s31, s32, s33];
