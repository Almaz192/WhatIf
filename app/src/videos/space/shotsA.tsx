// What If 06 "No Spacesuit": agent A's shots, tiling [SEG.s1, SEG.s4); hard cuts.
//  v3 opening (2026-12-11)   shotsA_open.tsx: A1a the big window, A1b the blow-out on the cord, A2 the scale shot, A3a / A3b
//                            the breath - always floating free, only the orange cord holds him.
//                            shotsA_myth.tsx: M1-M3 the myths (black and white), M4 "But NASA says..." (colour).
//                            shotsA_kit.tsx: shared helpers.
//  E1  [sE, E_SPLIT)     drifted out from the hatch, black sky + Earth: your ears pop (hands to ears, two comic rings), the
//                        belly gurgles and bulges, you look down, alarmed.
//  E2  [E_SPLIT, sL)     wider, side-ish 3/4: a tiny frozen burp puff from the mouth and one from behind; embarrassed.
//  L   [sL, s4)          one slow push-in: the chest becomes an X-ray card (world/space/xray.tsx): lungs, heart, vessels;
//                        air chevrons flow in, flip at "backwards"; at "pull" red oxygen dots leave the vessels, run up the
//                        windpipe and out of the mouth into space as red glints; the blood turns bluish, the face goes pale.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { You, youHarness, youMouth, youPoint, type YouSpec } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { PoseInput } from "../../cast/rig";
import { SpaceBackdrop } from "../../world/space/backdrop";
import { Particles, breathParticles, type Particle } from "../../world/space/fxA";
import { XRayChest, beatAt, o2Glints } from "../../world/space/xray";
import { HERO, HERO_SEED, keyToward } from "./cast";
import { SEG, W } from "./timeline";
import { FREE_POS, V3, add, cordFrom, exprSeq, freeBase, freeChest, freeHead, lerp, mixHex, spaceShot, ss } from "./shotsA_kit";
import { OPEN_EVENTS, shotsOpen } from "./shotsA_open";
import { MYTH_EVENTS, shotsMyth } from "./shotsA_myth";

// ================================================================ sE / sL: drifted out from the hatch, black sky + Earth
const E_SPLIT = W.wayOut - 7;          // 531: wider for "both ways"
type FreeOpts = { f: number; rot: number; look?: [number, number, number?]; ears?: number; belly?: number; hands?: number; spec?: YouSpec };
/** the free-floating hero with optional hands on the ears (ears 0..1) or on the belly (hands 0..1) */
const freeProps = (o: FreeOpts) => {
  const b = freeBase(o.f, o.rot, o.look);
  const p0 = { ...b, position: [0, 0, 0] as V3, rotationY: 0 };
  const layers: PoseInput = [{ pose: "float", t: b.t }];
  const ear = (sd: 1 | -1) => { const v = youPoint(p0, "head", [sd * 0.2, 0.17, -0.01]); return [v.x + sd * 0.05, v.y - 0.075, v.z - 0.01] as V3; };
  const bel = (sd: 1 | -1) => { const v = youPoint(p0, "pelvis", [sd * 0.075, 0.13, 0.15]); return [v.x + sd * 0.02, v.y - 0.02, v.z + 0.06] as V3; };
  if ((o.ears ?? 0) > 0.001) layers.push({ pose: { ikL: { hand: ear(1), pole: [0.7, 1.1, -0.3] }, ikR: { hand: ear(-1), pole: [-0.7, 1.1, -0.3] } }, w: o.ears, mask: "arms" });
  if ((o.hands ?? 0) > 0.001) layers.push({ pose: { ikL: { hand: bel(1), pole: [0.6, 0.9, -0.4] }, ikR: { hand: bel(-1), pole: [-0.6, 0.9, -0.4] } }, w: o.hands, mask: "arms" });
  return { ...b, pose: layers };
};
const FreeHero: React.FC<FreeOpts & { expr: { expr: ExprName; blink?: number }; children?: React.ReactNode }> = (o) => {
  const p = freeProps(o);
  return (
    <>
      <You spec={o.spec ?? HERO} seed={HERO_SEED} {...p} {...o.expr} belly={o.belly} />
      {cordFrom(youHarness(p), p.t, 0.5)}
    </>
  );
};
const E1_ROT = (f: number) => lerp(-58, -50, ss(SEG.sE, E_SPLIT, f));
const E2_ROT = (f: number) => lerp(-42, -36, ss(E_SPLIT, SEG.sL, f));
const L_ROT = -62;
/** comic "pop" rings at both ears: expand and fade in ~10 frames */
const popRings = (f: number, at: number, p: ReturnType<typeof freeProps>): Particle[] => {
  const age = (f - at + 2) / 16;   // grows over 16 frames: fades in over 4, out over the rest
  if (age <= 0 || age >= 1) return [];
  return ([1, -1] as const).map((sd) => { const v = youPoint(p, "head", [sd * 0.24, 0.18, 0]); return { p: [v.x, v.y, v.z] as V3, s: 0.07 + 0.2 * age, a: ss(0, 0.25, age) * (1 - ss(0.45, 1, age)), c: [1, 0.97, 0.85] as V3 }; });
};
const paleSpec = (k: number): YouSpec => { const q = Math.round(k * 8) / 8; return q <= 0 ? HERO : { ...HERO, skin: mixHex(HERO.skin, "#cfd6d8", 0.5 * q) }; };

// ================================================================ the shots
export const shotsA = (): Shot[] => [
  ...shotsOpen(), ...shotsMyth(),
  // ---------------- E1 ears pop, belly gurgles
  spaceShot({
    id: "E1-ears", from: SEG.sE, to: E_SPLIT, fov: 35,
    cam: [
      { f: SEG.sE, pos: add(freeHead(SEG.sE, -58), [-1.75, 0.3, 0.34]), look: add(freeHead(SEG.sE, -58), [0, -0.24, 0]) },
      { f: SEG.sE, dur: E_SPLIT - SEG.sE, pos: add(freeHead(SEG.sE, -58), [-1.58, 0.28, 0.31]), look: add(freeHead(SEG.sE, -58), [0, -0.26, 0]) },
    ],
    dof: { blur: 4, focus: (f: number) => freeHead(f, E1_ROT(f)) },
    scene: ({ f }) => {
      const rot = E1_ROT(f), t = f / 30;
      const ears = ss(SEG.sE - 12, W.pop + 4, f) * (1 - ss(W.belly + 14, W.belly + 18, f));   // slow, no 2-3 frame arm swings
      const hands = ss(W.belly - 18, W.belly + 12, f);   // straight from the ears to the belly (overrides the ears layer)
      const belly = ss(W.belly - 2, W.belly + 12, f) * (0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 2.3));
      const look: [number, number, number] = [6, lerp(-2, -30, ss(W.belly, W.belly + 10, f)), 0];
      const expr = exprSeq(f, [[SEG.sE, "scared"], [W.pop, "braceShut"], [W.pop + 16, "alarm"], [W.belly + 3, "scared"], [W.forces + 2, "panic"]]);
      const p = freeProps({ f, rot, look, ears });
      const head = freeHead(f, rot), cam = add(freeHead(SEG.sE, -58), [-1.65, 0.3, 0.32]);
      return (
        <>
          <SpaceBackdrop shadowTarget={head} shadowSize={3} lights={{ sunDir: keyToward(cam, head, 0.65) }} />
          <FreeHero f={f} rot={rot} look={look} ears={ears} hands={hands} belly={belly} expr={expr} />
          <Particles items={popRings(f, W.pop, p)} kind="ring" order={8} />
        </>
      );
    },
  }),
  // ---------------- E2 both ways
  spaceShot({
    id: "E2-both", from: E_SPLIT, to: SEG.sL, fov: 35,
    cam: [
      { f: E_SPLIT, pos: add(FREE_POS, [-3.15, 1.5, 0.3]), look: add(FREE_POS, [0, 0.92, 0.02]) },
      { f: E_SPLIT, dur: SEG.sL - E_SPLIT, pos: add(FREE_POS, [-2.95, 1.48, 0.28]), look: add(FREE_POS, [0, 0.92, 0.02]) },
    ],
    dof: { blur: 2, focus: add(FREE_POS, [0, 1.0, 0]) },
    scene: ({ f }) => {
      const rot = E2_ROT(f);
      const hands = 1 - ss(W.both - 2, W.both + 16, f);
      const belly = 1 - ss(W.ways, W.ways + 10, f);
      const look: [number, number, number] = [lerp(-4, 22, ss(W.ways + 2, W.ways + 14, f)), lerp(-24, -6, ss(W.both, W.both + 10, f)), 0];
      const expr = exprSeq(f, [[E_SPLIT, "panic"], [W.both, "alarm"], [W.ways + 3, "embarrassed"]]);
      const p = freeProps({ f, rot, look, hands });
      const m = youMouth(p);
      const burp = breathParticles([m.pos.x, m.pos.y, m.pos.z], [m.dir.x, m.dir.y + 0.15, m.dir.z], (f - W.both - 1) / 30, 0.22, 0.32);
      const bo = youPoint(p, "pelvis", [0, -0.05, -0.17]), bd = youPoint(p, "pelvis", [0, -0.2, -0.6]).sub(bo).normalize();
      const fart = breathParticles([bo.x, bo.y, bo.z], [bd.x, bd.y, bd.z], (f - W.ways - 1) / 30, 0.22, 0.32);
      const head = freeHead(f, rot), cam = add(FREE_POS, [-3.05, 1.5, 0.3]);
      return (
        <>
          <SpaceBackdrop shadowTarget={add(FREE_POS, [0, 0.9, 0])} shadowSize={3} lights={{ sunDir: keyToward(cam, head, 0.65) }} />
          <FreeHero f={f} rot={rot} look={look} hands={hands} belly={belly} expr={expr} />
          <Particles items={[...burp.puff, ...fart.puff]} order={6} />
          <Particles items={[...burp.ice, ...fart.ice]} kind="spark" order={7} />
        </>
      );
    },
  }),
  // ---------------- L: X-ray chest - flow flips at "backwards", oxygen pulled out from "pull" (one slow push-in)
  spaceShot({
    id: "L-xray", from: SEG.sL, to: SEG.s4, fov: 38,
    cam: [
      { f: SEG.sL, pos: add(freeChest(SEG.sL, L_ROT), [-1.9, 0.3, 0.36]), look: add(freeChest(SEG.sL, L_ROT), [0, 0.2, 0.02]) },
      { f: SEG.sL, dur: SEG.s4 - SEG.sL, pos: add(freeChest(SEG.sL, L_ROT), [-1.42, 0.26, 0.48]), look: add(freeChest(SEG.sL, L_ROT), [0, 0.27, 0.09]) },
    ],
    dof: { blur: 3, focus: (f: number) => freeChest(f, L_ROT) },
    scene: ({ f }) => {
      const t = f / 30;
      const pale = ss(W.pull + 4, W.blood + 10, f);
      const flip = ss(W.backwards, W.backwards + 12, f), pull = ss(W.pull - 6, W.pull + 8, f);
      const look: [number, number, number] = [lerp(lerp(4, -8, flip), -6, pull), lerp(lerp(-6, -22, flip), 4, pull), 0];
      const expr = exprSeq(f, [[SEG.sL, "scared"], [W.backwards, "alarm"], [W.backwards + 22, "scared"], [W.pull, "panic"], [W.blood, "scared"]]);
      const p = freeProps({ f, rot: L_ROT, look });
      const m = youMouth(p);
      const flow = lerp(1, -1, ss(W.backwards - 2, W.backwards + 4, f));
      const cam = add(freeChest(SEG.sL, L_ROT), [-1.6, 0.28, 0.42]);
      return (
        <>
          <SpaceBackdrop shadowTarget={freeChest(f, L_ROT)} shadowSize={3} lights={{ sunDir: keyToward(cam, freeChest(f, L_ROT), 0.65) }} />
          <FreeHero f={f} rot={L_ROT} look={look} expr={expr} spec={paleSpec(pale)} />
          <XRayChest placed={p} reveal={ss(SEG.sL + 3, SEG.sL + 20, f)} flow={flow} o2={ss(W.pull, W.pull + 16, f)} blue={0.85 * ss(W.pull + 6, SEG.s4, f)}
            beat={beatAt(t, 84 + 20 * ss(W.pull, SEG.s4, f))} breath={lerp(0.5 + 0.35 * Math.sin(t * 2.2), 0.2, ss(W.backwards, W.backwards + 30, f))} t={t} />
          <Particles items={o2Glints(m.pos, new THREE.Vector3(0.1, 0.5, 1), t, ss(W.pull + 8, W.pull + 24, f))} kind="spark" order={7} />
        </>
      );
    },
  }),
];
/** frames of agent A's key sound events */
export const A_EVENTS = { alarmOn: W.space, ...OPEN_EVENTS, ...MYTH_EVENTS, holdBreath: W.hold, chestSwell: W.expand, tear: W.tear, blowOut: W.breatheOut - 2, earPop: W.pop, bellyGurgle: W.belly, burp: W.both + 1, fart: W.ways + 1, flowFlip: W.backwards, o2Out: W.pull };
