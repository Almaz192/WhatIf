// What If 06 "No Spacesuit" v3, agent A: the myths, a fast BLACK-AND-WHITE montage (the shot's grade, not an overlay), hard
// cuts on the words, pure rubber-hose gags (no blood, no wounds, no body parts) - then colour comes back on "But NASA says".
//  M1 [sM, M2_0)     "You'd think your eyes pop,"   both eyes swell, then shoot out on springs on "pop" and wobble
//  M2 [M2_0, M3_0)   "your blood boils,"            you are a kettle: steam from both ears, the hair hops like a lid
//  M3 [M3_0, sN)     "and you explode!"             blown up like a balloon, POP on W.mExplode + 2: confetti, stars, sneakers, the tee
//  M4 [sN, s2)       "But NASA says... none of that happens."   COLOUR: floating on the cord, whole; pats, then a little shrug
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { camQuat } from "../../engine/camera";
import type { GradeParams } from "../../engine/grade";
import { You, youHarness, youHead, youPoint } from "../../cast/You";
import type { PoseInput } from "../../cast/rig";
import { SpaceBackdrop, SPACE_GRADE, type DeepOpts } from "../../world/space/backdrop";
import { Station } from "../../world/space/station";
import { mixGrade } from "../../world/space/fxCgrade";
import { Particles, type Particle } from "../../world/space/fxA";
import { Balloon, Burst, HairLid, MythBack, SpringEyes, ballAt, steamJet, type EyeState } from "../../world/space/fxMgags";
import { HERO, HERO_SEED, keyToward } from "./cast";
import { SEG, W } from "./timeline";
import { FREE_POS, V3, add, clamp01, eyes, freeBase, lerp, mixHex, openCord, spaceShot, ss } from "./shotsA_kit";

const M2_0 = W.mBlood - 3, M3_0 = W.mExplode - 9, BANG = W.mExplode + 2;
/** black and white: the space grade with the saturation at zero, a lifted middle and deep blacks */
const g0 = mixGrade(SPACE_GRADE, { grey: 1, close: 0.12, black: 0, expo: 1.16 });
const BW: GradeParams = { ...g0, ky: [0, 0.034, 0.17, 0.52, 0.83, 0.96, 1], sat: [0, 0, 0], tintS: [0, 0], tintM: [0, 0], tintH: [0, 0] };
const MW: DeepOpts = { mw: [0.1, 0.1, -1], tilt: 52, band: 0.35 };
const KEY: V3 = [-0.5, 0.62, 0.62];
const bwShot = (o: Parameters<typeof spaceShot>[0]): Shot => spaceShot({ grade: BW, bloom: 0.5, ...o });
/** the simple starry stage of the gags: no Earth, a soft glow behind the figure */
const Stage: React.FC<{ at: V3; quat: THREE.Quaternion; r?: number; k?: number }> = ({ at, quat, r, k }) => (
  <>
    <SpaceBackdrop earth={false} sun={false} stars={1} deep={MW} shadowTarget={at} shadowSize={1.6} lights={{ sunDir: KEY, earthI: 0.6 }} />
    <MythBack at={[at[0], at[1], at[2] - 1.4]} quat={quat} r={r} k={k} />
  </>
);

// ================================================================ M1 the eyes
const M1_ROT = 5;
const m1Props = (f: number) => {
  const t = f / 30, jolt = f >= W.mPop ? Math.exp(-(f - W.mPop) / 5) : 0;
  return { pose: "float" as PoseInput, t, position: [0, 0, 0] as V3, rotationY: M1_ROT, look: [1, 2 + 9 * jolt, -4] as [number, number, number] };
};
const eyeState = (f: number, side: 1 | -1): EyeState => {
  const a = f - (W.mPop - 1);
  if (a < 0) {   // swelling, pressing against the face, a short pull-back right before the launch
    const g = ss(SEG.sM - 10, W.mPop - 5, f), sq = ss(W.mPop - 5, W.mPop - 1, f), tr = 0.02 * g * Math.sin((f * Math.PI * 2) / 5 + side);
    return { out: [side * 0.006 * g, 0, 0.004 + 0.03 * g - 0.03 * sq], scale: 1.1 + 0.36 * g - 0.26 * sq + tr, pupil: [-side * 0.25, 0.05] };
  }
  const env = Math.exp(-a / 8), x = 1 - Math.exp(-a / 4.6) * Math.cos((a * Math.PI * 2) / 11);
  const sway = Math.sin((a * Math.PI * 2) / 12 + (side > 0 ? 0.4 : 1.5)) * (0.35 + 0.65 * env) * ss(0, 4, a), nod = Math.cos((a * Math.PI * 2) / 10 + side) * (0.3 + 0.7 * env) * ss(0, 4, a);
  const L = side > 0 ? 0.3 : 0.4, xl = Math.min(1.12, x);
  return {
    out: [xl * (side > 0 ? 0.075 : -0.12) + 0.03 * sway, xl * (side > 0 ? 0.085 : -0.06) + 0.045 * nod, L * x],
    bow: [0.06 * sway * side, 0.05 * nod - 0.02, 0], scale: lerp(1.2, 1.12, ss(0, 5, a)),
    pupil: [-side * 0.1 + 0.25 * sway, 0.2 * nod],
  };
};

// ================================================================ M2 the kettle
const m2Props = (f: number) => {
  const t = f / 30, k = ss(M2_0 - 4, W.mBoils, f), r = Math.sin((f * Math.PI * 2) / 5), r2 = Math.sin((f * Math.PI * 2) / 7 + 1);
  return { pose: "float" as PoseInput, t, position: [0.0045 * k * r, 0.004 * k * r2, 0] as V3, rotationY: -8, look: [0, 2, 1.6 * k * r] as [number, number, number] };
};
const hopAt = (f: number) => {
  const p = 8, a = f - (M2_0 + 1), n = Math.floor(a / p), u = (a - n * p) / p, big = lerp(0.045, 0.085, ss(W.mBoils - 3, W.mBoils + 1, f));
  return a < 0 ? { y: 0, tilt: 0 } : { y: big * 4 * u * (1 - u), tilt: 0.1 * (n % 2 ? -1 : 1) * 4 * u * (1 - u) };
};

// ================================================================ M3 the balloon
const M3_POSE = (t: number) => ({
  spine: [0, 0, 0], neck: [-4, 0, 0], head: [-4, 0, 0],
  shL: [-8, 0, 118 + 4 * Math.sin(t * 9)], elL: -26, shR: [-8, 0, -118 + 4 * Math.sin(t * 9 + 1)], elR: -26,
  hipL: [-4, 0, 34], knL: 8, ftL: 20, hipR: [-4, 0, -34], knR: 8, ftR: 20,
}) as const;
const m3k = (f: number) => {   // pumped up in three quick gulps
  const x = (f - M3_0) / (BANG - M3_0), base = 0.3 + 0.8 * clamp01(x) ** 0.85;
  return { k: base, squash: 0.035 * Math.sin(x * Math.PI * 6) };
};

// ================================================================ M4 "none of that happens"
const M4_ROT = (f: number) => lerp(56, 62, ss(SEG.sN, SEG.s2, f));
/** pat times: the chest (left / right hand in turn), then both hands on the sides of the head */
const CHEST: [number, 1 | -1][] = [[259, -1], [265, 1], [271, -1], [277, 1]];
const HEADP = [290, 296];
const pat = (f: number, at: number) => Math.abs(f - at) < 5 ? 0.5 + 0.5 * Math.cos(((f - at) / 5) * Math.PI) : 0;   // 1 = the palm is on
export const m4Props = (f: number) => {
  const look: [number, number, number] = [
    lerp(-2, 7, ss(300, 310, f)), -5 - 12 * ss(250, 258, f) + 15 * ss(279, 289, f), 9 * ss(302, 311, f)];
  const b = freeBase(f, M4_ROT(f), look), p0 = { ...b, position: [0, 0, 0] as V3, rotationY: 0 };
  const wChest = ss(248, 257, f) * (1 - ss(280, 288, f)), wHead = ss(280, 288, f) * (1 - ss(299, 308, f)), wShrug = ss(300, 310, f) * (1 - 0.35 * ss(318, 330, f));
  const chest = (sd: 1 | -1) => {
    const on = Math.max(0, ...CHEST.filter(([, s]) => s === sd).map(([a]) => pat(f, a)));
    const v = youPoint(p0, "spine", [sd * 0.115, 0.245 + 0.015 * sd, 0.137 + 0.085 * (1 - on)]); return v.toArray() as V3;
  };
  const head = (sd: 1 | -1) => {
    const on = Math.max(0, ...HEADP.map((a) => pat(f, a)));
    const v = youPoint(p0, "head", [sd * (0.245 + 0.06 * (1 - on)), 0.2, 0.085]); return v.toArray() as V3;
  };
  const pose: PoseInput = [{ pose: "float", t: b.t }];
  const arms = (w: number, g: (sd: 1 | -1) => { hand: V3; pole: V3; rot?: V3 }) => { if (w > 0.001) pose.push({ pose: { ikL: g(1), ikR: g(-1) }, w, mask: "arms" }); };
  arms(wChest, (sd) => ({ hand: chest(sd), pole: [sd * 0.75, 0.85, -0.15], rot: [-18, -sd * 45, 0] }));
  arms(wHead, (sd) => ({ hand: head(sd), pole: [sd * 0.75, 1.05, 0.1], rot: [0, 0, -sd * 8] }));
  arms(wShrug, (sd) => ({ hand: [sd * 0.4, 1.2, 0.24], pole: [sd * 0.36, 0.7, -0.5], rot: [-55, 0, -sd * 30] }));
  if (wShrug > 0.001) pose.push({ pose: { spine: [-4, 0, 0], neck: [6, 0, 0], head: [2, 0, 0] }, w: 0.5 * wShrug, mask: "head" });
  return { ...b, pose };
};
const M4H = youHead({ pose: "float", t: 0, position: FREE_POS, rotationY: 58 });

export const shotsMyth = (): Shot[] => {
  const m1Cam = { pos: [0.02, 1.56, 2.62] as V3, look: [0.01, 1.4, 0] as V3 };
  const m2Cam = { pos: [0, 1.5, 2.75] as V3, look: [0, 1.4, 0] as V3 };
  const m3Cam = { pos: [0, 1.0, 5.0] as V3, look: [0, 0.86, 0] as V3 };
  const q = (c: { pos: V3; look: V3 }) => camQuat({ ...c, fov: 30, roll: 0 });
  return [
    // ---------------- M1 the eyes pop
    bwShot({
      id: "M1-eyes", from: SEG.sM, to: M2_0, fov: 30,
      cam: [{ f: SEG.sM, ...m1Cam, push: 0.1 }],
      dof: { blur: 0 },
      scene: ({ f }) => {
        const p = m1Props(f), out = f >= W.mPop - 1;
        return (
          <>
            <Stage at={[0, 1.45, 0]} quat={q(m1Cam)} r={1.5} />
            <You spec={HERO} seed={HERO_SEED} {...p} expr={out ? "noEyes" : "panic"} blink={0} />
            <SpringEyes placed={p} R={eyeState(f, -1)} L={eyeState(f, 1)} />
          </>
        );
      },
    }),
    // ---------------- M2 the kettle
    bwShot({
      id: "M2-kettle", from: M2_0, to: M3_0, fov: 30,
      cam: [{ f: M2_0, ...m2Cam, push: 0.1 }],
      dof: { blur: 0 },
      scene: ({ f }) => {
        const p = m2Props(f), hot = Math.round(ss(M2_0 - 10, W.mBoils + 4, f) * 8) / 8, hop = hopAt(f);
        const skin = mixHex(HERO.skin, "#d2553f", 0.62 * hot), spec = { ...HERO, skin, hair: skin, hairDots: mixHex(skin, "#4a2012", 0.4), noCowlick: true };   // bald under the lid
        const t = (f - M2_0 + 7) / 30, pw = lerp(0.62, 1, ss(W.mBoils - 4, W.mBoils + 2, f));       // already whistling on the first frame
        const jets: Particle[] = [];
        for (const sd of [1, -1] as const) {
          const o = youPoint(p, "head", [sd * 0.215, 0.165, -0.02]), d = youPoint(p, "head", [sd * 0.9, 0.46, 0.0]).sub(o);
          jets.push(...steamJet(o, d, t, { power: pw, seed: sd > 0 ? 10 : 20 }));
        }
        const top = youPoint(p, "head", [0, 0.375, 0.0]);
        const lid = steamJet(top, new THREE.Vector3(0, 1, 0.1), t, { power: 0.3 + 0.18 * pw, seed: 30, rate: 120 }).map((x) => ({ ...x, a: x.a * 0.5 }));
        return (
          <>
            <Stage at={[0, 1.4, 0]} quat={q(m2Cam)} r={1.5} />
            <Particles items={lid} order={4} />
            <You spec={spec} seed={HERO_SEED} {...p} expr="holdPanic" blink={0} cheeks={ss(M2_0 - 6, W.mBoils, f)} swell={0.5 * hot} />
            <HairLid placed={p} spec={HERO} hop={hop.y} tilt={hop.tilt} />
            <Particles items={jets} order={6} />
          </>
        );
      },
    }),
    // ---------------- M3 the balloon and the pop
    bwShot({
      id: "M3-explode", from: M3_0, to: SEG.sN, fov: 30,
      cam: [{ f: M3_0, ...m3Cam, push: 0.08 }],
      dof: { blur: 0 },
      scene: ({ f }) => {
        const t = f / 30, { k, squash } = m3k(f), p = { pose: M3_POSE(t) as unknown as PoseInput, t, position: [0, 0, 0] as V3, rotationY: 0, look: [0, 4, 0] as [number, number, number], breathe: false };
        const c: V3 = [0, 0.86 + ballAt(1).c[1] + 0.12, 0];
        return (
          <>
            <Stage at={[0, 0.95, 0]} quat={q(m3Cam)} r={2.3} />
            {f < BANG ? <><You spec={HERO} seed={HERO_SEED} {...p} expr="holdPanic" blink={0} cheeks={1} swell={1} /><Balloon placed={p} spec={HERO} k={k} squash={squash} /></> : null}
            <Burst at={c} t={(f - BANG) / 30} spec={HERO} quat={q(m3Cam)} />
          </>
        );
      },
    }),
    // ---------------- M4 colour: none of that happens
    spaceShot({
      id: "M4-nasa", from: SEG.sN, to: SEG.s2, fov: 38,
      cam: [
        { f: SEG.sN, pos: add(FREE_POS, [3.15, 1.35, 0.78]), look: add(FREE_POS, [0, 0.98, -0.1]) },
        { f: SEG.sN, dur: SEG.s2 - SEG.sN, pos: add(FREE_POS, [2.95, 1.33, 0.72]), look: add(FREE_POS, [0, 1.0, -0.09]) },
      ],
      dof: { blur: 1, focus: [M4H.x, M4H.y - 0.3, M4H.z] },
      scene: ({ f }) => {
        const p = m4Props(f);
        const expr = eyes(f, [[SEG.sN, "alarm"], [280, "wonder"], [303, "smile"]]);
        return (
          <>
            <SpaceBackdrop stars={1} deep={{ mw: [-1, 0.25, 0.1], tilt: -58 }} shadowTarget={add(FREE_POS, [0, 0.9, -0.5])} shadowSize={4} lights={{ sunDir: keyToward(add(FREE_POS, [3.6, 1.35, 0.9]), [M4H.x, M4H.y, M4H.z], 0.35) }} />
            <Station hatch={0.94} lamp="red" thermos={false} far={false} />
            <You spec={HERO} seed={HERO_SEED} {...p} {...expr} />
            {openCord(youHarness(p), p.t, 0.45, [0.6, -0.8, 0.3])}
          </>
        );
      },
    }),
  ];
};
/** frames of the sound events */
export const MYTH_EVENTS = { eyesPop: W.mPop, steamStart: M2_0, steamEnd: M3_0 - 1, inflateStart: M3_0, bang: BANG, patsChest: CHEST.map(([a]) => a), patsHead: HEADP, colourBack: SEG.sN };
