// What If 06 "No Spacesuit" v3, agent A: the opening outside the station (draft 2): the BIG window, the blow-out, the
// scale shot, the breath. From the blow-out on the hero NEVER holds anything: hands empty, only the orange safety cord
// runs from his harness ring to the open hatch.
//  A1a [s1, hatchOpen)   from outside: a large round window in the middle of the frame, you inside, palms on the glass; at
//                        "space" the red lamp starts to pulse, you draw back, alarmed.
//  A1b [hatchOpen, sM)   the hatch bursts open, the air throws you out head first, you tumble, the cord pays out, snaps taut.
//  A2  [s2, s3)          the scale shot (one pull-back) from your face to a speck beside the station.
//  A3a [s3, A3_SPLIT)    floating, the breath held, the chest swelling.      A3b [A3_SPLIT, sE) breathe out everything.
import React from "react";
import * as THREE from "three";
import { getInputProps } from "remotion";
import type { Shot } from "../../engine/Stage";
import { You, youHarness, youHead, youMouth } from "../../cast/You";
import type { PoseInput } from "../../cast/rig";
import { SpaceBackdrop, type DeepOpts } from "../../world/space/backdrop";
import { Station } from "../../world/space/station";
import { Pen, StickyNote, Thermos } from "../../world/space/airlock";
import { AIR } from "../../world/space/layout";
import { BigWindow } from "../../world/space/fxMwindow";
import { Particles, burstParticles, breathParticles, type Particle } from "../../world/space/fxA";
import { HERO, HERO_SEED, keyToward } from "./cast";
import { SEG, W } from "./timeline";
import { D2R, FREE_POS, V3, clamp01, eyes, openCord, freeBase, lerp, spaceShot, ss } from "./shotsA_kit";

/** QA only: --props='{"noFx":true}' hides the frost cloud (to check the hero against the hatch rim) */
const NOFX = !!(getInputProps() as { noFx?: boolean }).noFx;
const A1_SPLIT = W.hatchOpen;
const A3_SPLIT = W.breatheOut - 13;
/** the Milky Way per view (a cheat: each shot hangs the band where the sky is free) */
const SKY = {
  window: { mw: [-0.25, -0.02, -1], tilt: 52 } as DeepOpts,
  out: { mw: [-0.72, 0.2, -0.62], tilt: 64 } as DeepOpts,
  side: { mw: [-1, 0.25, 0.1], tilt: -58 } as DeepOpts,
  scale: { mw: [-0.45, 0.12, -0.88], tilt: 60 } as DeepOpts,
};

// ================================================================ A1a: the big window
/** the window module hangs level in the world, far from the modelled station; the camera looks 10 deg down at it */
const WP: V3 = [40, 0, 40], WTILT = 7 * D2R, WYAW = 9 * D2R;
const WQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-WTILT, WYAW, 0, "YXZ"));
const winPt = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(WQ); return [WP[0] + v.x, WP[1] + v.y, WP[2] + v.z]; };
const pulseAt = (f: number) => (f < W.space ? 0 : 0.5 + 0.5 * Math.cos(((f - W.space) / 30) * Math.PI * 2 * 1.4 + Math.PI));
/** inside (window frame): person space, the head centre near [0, -0.02, -0.27], palms on the glass low left / right */
export const inside = (f: number) => {
  const t = f / 30, back = ss(W.space + 2, W.space + 18, f), turn = ss(W.spacesuit - 9, W.spacesuit + 5, f);
  const look: [number, number, number] = [lerp(lerp(-9, 6, ss(4, 24, f)), -30, turn), lerp(5, 1, back), lerp(-4, 3, turn)];
  const body = { pose: "float" as PoseInput, t, rotationY: 0, look };
  const head = youHead({ ...body, position: [0, 0, 0] });
  const position: V3 = [0.012 * Math.sin(t * 0.9) - head.x * 0.6, -0.015 + 0.01 * Math.sin(t * 0.7 + 1) - head.y, -0.275 - 0.09 * back - head.z];
  const hand = (sd: 1 | -1) => ({ hand: [sd * 0.212 - position[0], -0.215 + 0.012 * sd - position[1], -0.1 - position[2]] as V3, pole: [sd * 0.5, 0.75, -0.1] as V3, rot: [-38, 0, -sd * 14] as V3 });
  return { ...body, position, reachL: hand(1), reachR: hand(-1) };
};

// ================================================================ A1b: out of the hatch, free
const OUT0 = A1_SPLIT;
const TAUT = OUT0 + 42;                        // 107: the cord snaps tight
const outPelvis = (f: number): V3 => {
  const u = clamp01((f - OUT0 - 3) / (TAUT - OUT0 - 3)), e = 1 - (1 - u) ** 1.9, side = ss(0.3, 1, e);
  const a = f - TAUT, rec = a > 0 ? ss(0, 20, a) : 0;                                   // the rebound: pulled back a little, slowly
  return [AIR.x + 1.15 * side - 0.1 * rec, lerp(-0.12, 0.08, ss(0.25, 1, e)) - 0.04 * rec, AIR.zEnd - 0.75 + 3.3 * e - 0.22 * rec];
};
const outRot = (f: number): V3 => {
  // head first (the body along +z fits the 1.1 m hatch), then a forward tumble; the cord stops most of the spin
  const a = ss(0, 1, clamp01((f - OUT0 - 8) / 12)), s = Math.max(0, f - OUT0 - 12);
  const spin = 5.9 * Math.min(s, TAUT - OUT0 - 12) * a + 30 * (1 - Math.exp(-Math.max(0, f - TAUT) / 9));
  return [(80 + spin) * D2R, (40 * ss(OUT0 + 12, TAUT, f) + 8 * ss(TAUT, TAUT + 20, f)) * D2R, 18 * Math.sin((f - OUT0) / 17) * ss(OUT0 + 10, OUT0 + 24, f) * D2R];
};
const HeroOut: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30, P = outPelvis(f), R = outRot(f), eul = new THREE.Euler(R[0], R[1], R[2], "YXZ");
  const G = new THREE.Matrix4().compose(new THREE.Vector3(...P), new THREE.Quaternion().setFromEuler(eul), new THREE.Vector3(1, 1, 1));
  const pose: PoseInput = [{ pose: "pushOff", t }, { pose: "tumble", w: ss(OUT0 + 9, OUT0 + 20, f), t: t * 1.15 }];
  const props = { pose, t, position: [0, -0.86, 0] as V3, rotationY: 0 };
  const h = youHarness(props).applyMatrix4(G);
  const taut = ss(OUT0 + 14, TAUT, f), a = f - TAUT, twang = a > 0 ? 0.05 * Math.exp(-a / 7) * Math.cos(a * 0.9) : 0;
  return (
    <>
      <group position={P} rotation={eul}>
        <You spec={HERO} seed={HERO_SEED} {...props} look={[0, -4]} {...eyes(f, [[OUT0, "alarm"], [OUT0 + 12, "scream"], [TAUT + 6, "alarm"]])} />
      </group>
      {openCord(h, t * 2, Math.max(0, lerp(0.45, 0.02, taut) + twang), [0.5, -1, 0.3], 0.014)}
    </>
  );
};
/** the frost cloud never hides the hero: the puffs between him and the camera stay thin */
const A1B_EYE = new THREE.Vector3(AIR.x + 4.2, 0.84, 10.8);
const veil = (f: number, items: Particle[]): Particle[] => {
  const P = new THREE.Vector3(...outPelvis(f)), d = P.clone().sub(A1B_EYE), L = d.length(); d.normalize();
  return items.map((it) => {
    const q = new THREE.Vector3(...it.p).sub(A1B_EYE), along = q.dot(d), side = q.addScaledVector(d, -along).length();
    const inFront = ss(L + 0.6, L - 0.2, along) * (1 - ss(0.75, 1.5, side - it.s * 0.25));
    return { ...it, a: it.a * (1 - 0.86 * inFront) };
  });
};
/** the things the air throws out with you: a pen, a sticky note, the thermos (smooth flights, slow spins) */
const Debris: React.FC<{ f: number }> = ({ f }) => {
  const t = Math.max(0, (f - OUT0) / 30);
  const fly = (v: V3, k: number, delay: number): V3 => { const tt = Math.max(0, t - delay), d = (1 - Math.exp(-k * tt)) / k; return [AIR.x + v[0] * d, v[1] * d, AIR.zEnd - 0.3 + v[2] * d]; };
  return (
    <>
      <Pen position={fly([1.7, 2.3, 2.6], 0.6, 0.05)} rotation={[t * 5.2, t * 2.1, 0.4 + t * 3.3]} />
      <StickyNote position={fly([-0.7, 2.1, 2.3], 0.8, 0.0)} rotation={[t * 2.4, 0.6 + t * 3.0, t * 1.2]} curl={0.35 + 0.15 * Math.sin(t * 4)} />
      <Thermos position={fly([2.9, -2.1, 2.0], 0.5, 0.0)} rotation={[0.4 + t * 1.6, t * 0.6, 0.9 + t * 0.9]} />
    </>
  );
};

// ================================================================ floating free (A2, A3): the state E1 starts from
export type OpenOpts = { f: number; rot: number; expr: ReturnType<typeof eyes>; cheeks?: number; chest?: number; look?: [number, number, number?]; slack?: number; bend?: V3 };
const HeroFree: React.FC<OpenOpts> = ({ f, rot, expr, cheeks, chest, look, slack = 0.5, bend }) => {
  const p = freeBase(f, rot, look);
  return (
    <>
      <You spec={HERO} seed={HERO_SEED} {...p} {...expr} cheeks={cheeks} chest={chest} />
      {openCord(youHarness(p), p.t, slack, bend)}
    </>
  );
};
const headStill = (rot: number) => youHead({ pose: "float", t: 0, position: FREE_POS, rotationY: rot });

// ================================================================ A2: the scale shot (one continuous pull-back)
const A2 = { a: SEG.s2, b: SEG.s3 }, A2_ROT = 8;
const HEAD_HOLD = headStill(A2_ROT);
/** one straight pull-back along a FIXED view direction (the Earth and the stars do not slide at all), with a sideways
 *  drift that grows with the distance, so you end at the left third, a little below the middle */
const A2_F = new THREE.Vector3(-0.45, -0.15, -0.88).normalize();         // from your front-left (+x), a little above, toward the station
const A2_R = new THREE.Vector3().crossVectors(A2_F, new THREE.Vector3(0, 1, 0)).normalize();
const A2_U = new THREE.Vector3().crossVectors(A2_R, A2_F).normalize();
const A2_D0 = 1.35, A2_D1 = 62, A2_TAN = Math.tan(22 * D2R);
// dolly progress retimed from the QA speed measurement so the on-screen speed stays even (~9 px/frame) across the shot
const A2_E = [0, 0.0543, 0.1225, 0.203, 0.2837, 0.3615, 0.4289, 0.4878, 0.5455, 0.5954, 0.6403, 0.6871, 0.735, 0.7898, 0.8583, 0.9269, 1];
const a2u = (f: number) => {
  const x = clamp01((f - A2.a) / (A2.b - A2.a - 1)) * (A2_E.length - 1), i = Math.min(A2_E.length - 2, Math.floor(x)), t = x - i;
  const p0 = A2_E[Math.max(0, i - 1)], p1 = A2_E[i], p2 = A2_E[i + 1], p3 = A2_E[Math.min(A2_E.length - 1, i + 2)];
  const m1 = (p2 - p0) / (i > 0 ? 2 : 1), m2 = (p3 - p1) / (i + 2 < A2_E.length ? 2 : 1);
  return (2 * t ** 3 - 3 * t * t + 1) * p1 + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * p2 + (t ** 3 - t * t) * m2;
};
const a2cam = (f: number) => {
  const e = a2u(f);
  const dist = A2_D0 * Math.exp(Math.log(A2_D1 / A2_D0) * e);
  const k = ss(0.25, 1, e);
  const sx = 0.12 * k * dist * A2_TAN * (9 / 16), sy = 0.12 * k * dist * A2_TAN;
  const h = new THREE.Vector3(HEAD_HOLD.x, HEAD_HOLD.y + 0.02, HEAD_HOLD.z);
  const pos = h.clone().addScaledVector(A2_F, -dist).addScaledVector(A2_R, sx).addScaledVector(A2_U, sy);
  const look = pos.clone().addScaledVector(A2_F, dist);
  return { pos: [pos.x, pos.y, pos.z] as V3, look: [look.x, look.y, look.z] as V3, focus: [h.x, h.y, h.z] as V3 };
};

// ================================================================ A3: the breath
const A3A_ROT = (f: number) => lerp(68, 58, ss(SEG.s3, A3_SPLIT, f));
const A3B_ROT = (f: number) => lerp(-52, -58, ss(A3_SPLIT, SEG.sE, f));      // E1 starts at -58
const H3A = headStill(63), H3B = headStill(-55);
const off = (h: THREE.Vector3, o: V3): V3 => [h.x + o[0], h.y + o[1], h.z + o[2]];

export const shotsOpen = (): Shot[] => [
  // ---------------- A1a the big window
  spaceShot({
    id: "A1a-window", from: SEG.s1, to: A1_SPLIT, fov: 30,
    cam: [
      { f: SEG.s1, pos: [WP[0], WP[1] + 0.517, WP[2] + 2.64], look: [WP[0], WP[1] + 0.074, WP[2]] },
      { f: SEG.s1, dur: A1_SPLIT - SEG.s1, pos: [WP[0], WP[1] + 0.5, WP[2] + 2.55], look: [WP[0], WP[1] + 0.071, WP[2]] },
    ],
    dof: { blur: 0 },
    scene: ({ f }) => (
      <>
        <SpaceBackdrop stars={1} deep={SKY.window} lights={{ shadows: false, sunDir: [-0.55, 0.5, 0.67], sunI: 2.7, earthI: 0.8 }} shadowTarget={WP} shadowSize={1.2} />
        <group position={WP} quaternion={WQ}>
          <BigWindow pulse={pulseAt(f)} />
          <You spec={HERO} seed={HERO_SEED} {...inside(f)} {...eyes(f, [[0, "wonder"], [W.space + 5, "scared"], [W.spacesuit - 4, "alarm"]])} />
        </group>
      </>
    ),
  }),
  // ---------------- A1b out of the hatch (side view), nothing to hold
  spaceShot({
    id: "A1b-blowout", from: A1_SPLIT, to: SEG.sM, fov: 44,
    cam: [
      { f: A1_SPLIT, pos: [AIR.x + 4.3, 0.85, 10.85], look: [AIR.x + 0.6, 0.4, 7.0] },
      { f: A1_SPLIT, dur: SEG.sM - A1_SPLIT, pos: [AIR.x + 4.15, 0.82, 10.7], look: [AIR.x + 0.65, 0.4, 7.05] },
    ],
    dof: { blur: 0.8, focus: [AIR.x + 0.8, 0, 6.8] },
    scene: ({ f }) => {
      const tb = (f - A1_SPLIT) / 30;
      const hatch = ss(A1_SPLIT - 3, A1_SPLIT + 6, f) * 0.94 + 0.06 * ss(A1_SPLIT + 6, A1_SPLIT + 20, f);
      return (
        <>
          <SpaceBackdrop stars={1} deep={SKY.out} shadowTarget={[AIR.x + 1, 0, 6.5]} shadowSize={5} />
          <Station hatch={hatch} lamp="red" thermos={false} far={false} />
          <HeroOut f={f} />
          <Debris f={f} />
          {NOFX ? null : <Particles items={veil(f, burstParticles([AIR.x, 0, AIR.zEnd - 0.1], [0.12, 0.02, 1], tb, 80))} />}
        </>
      );
    },
  }),
  // ---------------- A2 the scale shot
  spaceShot({
    id: "A2-scale", from: A2.a, to: A2.b, fov: 44,
    cam: [{ f: A2.a, pos: (f: number) => a2cam(f).pos, look: (f: number) => a2cam(f).look }],
    dof: { blur: (f: number) => 9 * (1 - ss(A2.a, A2.a + 45, f)), focus: (f: number) => a2cam(f).focus },
    scene: ({ f }) => {
      const expr = eyes(f, [[A2.a, "panic"], [W.noAir + 2, "alarm"], [W.fifteen + 4, "panic"]]);
      const look: [number, number, number] = [lerp(4, 22, ss(A2.a + 10, A2.a + 50, f)) - 10 * ss(W.fifteen, W.fifteen + 20, f), -4 - 12 * ss(W.noAir, W.noAir + 20, f), 0];
      const close = f < A2.a + 50;
      return (
        <>
          <SpaceBackdrop stars={1} deep={SKY.scale} shadowTarget={close ? [FREE_POS[0], 0, FREE_POS[2] - 1] : [8, 2, 0]} shadowSize={close ? 5 : 50} />
          <Station hatch={0.94} lamp="red" thermos={false} />
          <HeroFree f={f} rot={A2_ROT} expr={expr} look={look} />
        </>
      );
    },
  }),
  // ---------------- A3a holding the breath
  spaceShot({
    id: "A3a-hold", from: SEG.s3, to: A3_SPLIT, fov: 38,
    cam: [
      { f: SEG.s3, pos: off(H3A, [1.98, 0.02, 0.42]), look: off(H3A, [0.0, -0.24, -0.06]) },
      { f: SEG.s3, dur: A3_SPLIT - SEG.s3, pos: off(H3A, [1.8, 0.0, 0.36]), look: off(H3A, [0.0, -0.22, -0.06]) },
    ],
    dof: { blur: 2, focus: [H3A.x, H3A.y, H3A.z] },
    scene: ({ f }) => {
      const cheeks = ss(W.hold - 2, W.hold + 8, f) * (1 + 0.15 * ss(W.expand, W.expand + 20, f));
      const chest = ss(W.expand, W.expand + 18, f);
      const expr = eyes(f, [[SEG.s3, "panic"], [W.hold + 1, "holdPanic"], [W.tear, "holdStrain"], [W.tear + 13, "holdPanic"]]);
      return (
        <>
          <SpaceBackdrop stars={1} deep={SKY.side} shadowTarget={[FREE_POS[0], 0, FREE_POS[2] - 0.5]} shadowSize={4} lights={{ sunDir: keyToward(off(H3A, [1.9, 0.2, 0.4]), [H3A.x, H3A.y, H3A.z], 0.35) }} />
          <Station hatch={0.94} lamp="red" thermos={false} far={false} />
          <HeroFree f={f} rot={A3A_ROT(f)} expr={expr} cheeks={cheeks} chest={chest} bend={[0.9, -0.3, 0.6]} look={[8, -3 - 8 * ss(W.expand, W.expand + 14, f), 0]} />
        </>
      );
    },
  }),
  // ---------------- A3b blowing out
  spaceShot({
    id: "A3b-blow", from: A3_SPLIT, to: SEG.sE, fov: 40,
    cam: [
      { f: A3_SPLIT, pos: off(H3B, [-0.5, -0.6, 2.0]), look: off(H3B, [-0.19, -0.12, 0]) },
      { f: A3_SPLIT, dur: SEG.sE - A3_SPLIT, pos: off(H3B, [-0.52, -0.64, 2.12]), look: off(H3B, [-0.22, -0.11, 0]) },
    ],
    dof: { blur: 1.5, focus: [H3B.x, H3B.y, H3B.z] },
    scene: ({ f }) => {
      const t0 = W.breatheOut - 2, rot = A3B_ROT(f);
      const cheeks = 1.1 * (1 - ss(t0, t0 + 8, f));
      const chest = 1 - ss(t0, t0 + 24, f);
      const expr = eyes(f, [[A3_SPLIT, "holdPanic"], [t0 - 1, "blowOpen"], [W.everything + 10, "panic"]]);
      const look: [number, number, number] = [6, -2 + 8 * ss(W.breatheOut - 12, W.breatheOut - 2, f), 0];
      const m = youMouth(freeBase(f, rot, look));
      const br = breathParticles([m.pos.x, m.pos.y, m.pos.z], [m.dir.x, m.dir.y + 0.12, m.dir.z], (f - t0) / 30, 1.0);
      return (
        <>
          <SpaceBackdrop stars={1} deep={SKY.scale} shadowTarget={[FREE_POS[0], 0, FREE_POS[2] - 0.5]} shadowSize={4} lights={{ sunDir: keyToward(off(H3B, [-0.5, 0.2, 1.7]), [H3B.x, H3B.y, H3B.z], 0.6) }} />
          <Station hatch={0.94} lamp="red" thermos={false} far={false} />
          <HeroFree f={f} rot={rot} expr={expr} cheeks={cheeks} chest={chest} look={look} />
          <Particles items={br.puff} order={6} />
          <Particles items={br.ice} kind="spark" order={7} />
        </>
      );
    },
  }),
];
export const OPEN_EVENTS = { hatchOpen: W.hatchOpen, cordTaut: TAUT };
