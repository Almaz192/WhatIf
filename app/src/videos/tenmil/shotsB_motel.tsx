// What If 04 "Ten Million", agent B, s2 [150, 346): "In your motel room, it's over two hundred pounds of cash, so first
// you hide it in four different places." + the s3 opener [346, 400): "From now on, you have to look broke," (mirror).
// The motel room at night (world/ten/motel.tsx): the bedside lamp is the key, the pink MOTEL neon in the curtain gap.
//  B2a [150, 205) four bags on the bed, one open (stacks); he stands between the bed and the glowing curtains, shock
//                 -> worried, wringing his hands; push in from the room's front corner.                       "motel room" 163-181
//  B2b [205, 250) he grips a bag by both straps and heaves it off the bed: it barely comes up, he sags under it.
//                                                                                              "pounds" 219
//  B2c [250, 274) place 1: kneeling at the lifted floorboards he lowers a bag into the floor and lets it drop.
//                                                                                              "first you hide it" 261-299
//  B2d [274, 298) place 2: the wall vent, the grille off: he shoves a bag in and glances at us.  "in four" 299-314
//  B2e [298, 322) place 3: the closet's high shelf, arms up, he pushes a bag over the blankets.  "different" 314
//  B2f [322, 346) place 4: the bathroom, a bag in the tub, he draws the shower curtain.          "places" 323
//  B3a [346, 400) (s3, xfade 12) seen from the mirror: the crumpled jacket on, he roughs up his hair, pulls the collar
//                 crooked, sags his shoulders: "broke".                                          "look broke" 390-404
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { You } from "../../cast/You";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { MotelRoom, MotelLights, MOTEL, neonFlicker } from "../../world/ten/motel";
import { CashBag, CashStack, BAG, bagGrip } from "../../world/ten/money";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** world point -> person space of someone at pos, rotY (deg) */
export const toP = (w: V3, pos: V3, rotY: number): V3 => {
  const a = -rotY * D2R, x = w[0] - pos[0], z = w[2] - pos[2];
  return [x * Math.cos(a) + z * Math.sin(a), w[1] - pos[1], -x * Math.sin(a) + z * Math.cos(a)];
};
/** expression swap on a blink (the face never cross-fades) */
export const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) < 3 ? 1 - Math.abs(f - at) / 3 : undefined });

export const S2 = { a: SEG.s2, b: 205, c: 250, d: 274, e: 298, f: 322,   // each hiding place 24 f (owner: no shot < 24 f)
  end: SEG.s3, mirrorEnd: W.jacket + 12 };   // v4: the mirror runs on through "you wear an old jacket" up to the gas station
const HERO = heroAt(0, { jacket: false });     // the first night, before the jacket goes on (s3)
const HERO_J = heroAt(0);
const LIGHT = { gain: 0.92, tint: 0.5 };

// ---------------------------------------------------------------- the bags
const BED_TOP = MOTEL.bed.top;
type BagPose = { p: V3; yaw: number; roll?: number; tip?: number; open?: boolean; carry?: number };
/** the four bags on the bed (bag 0 is the one he lifts) */
const BED_BAGS: BagPose[] = [
  { p: [-0.66, BED_TOP - 0.02, -1.22], yaw: 90, roll: 0 },
  { p: [0.1, BED_TOP + 0.1, -0.84], yaw: 62, tip: 34, open: true },     // tipped on its side, the mouth toward us
  { p: [-0.18, BED_TOP - 0.02, -1.86], yaw: 84 },
  { p: [-0.32, BED_TOP + 0.3, -1.5], yaw: 70, roll: -16 },
];
const bagMatrix = (b: BagPose) => new THREE.Matrix4().compose(new THREE.Vector3(...b.p),
  new THREE.Quaternion().setFromEuler(new THREE.Euler((b.tip ?? 0) * D2R, b.yaw * D2R, (b.roll ?? 0) * D2R, "YXZ")), new THREE.Vector3(1, 1, 1));
const Bag: React.FC<{ b: BagPose }> = ({ b }) => <CashBag matrix={bagMatrix(b)} open={b.open ? 1 : 0} carry={b.carry ?? 0} />;
/** where each hand grips the two handles held together (bag space: bagGrip, the fists side by side along x) */
const strapW = (b: BagPose, side: 1 | -1): V3 => {
  const g = bagGrip(1);
  const v = new THREE.Vector3(g[0] + side * 0.05, g[1] - 0.02, g[2]).applyMatrix4(bagMatrix(b));
  return [v.x, v.y, v.z];
};
/** loose stacks spilled on the spread by the open bag */
const SPILL: { p: V3; yaw: number }[] = [
  { p: [0.22, BED_TOP + 0.01, -0.5], yaw: 20 }, { p: [0.36, BED_TOP + 0.01, -0.62], yaw: -35 }, { p: [0.28, BED_TOP + 0.04, -0.56], yaw: 5 },
  { p: [-0.1, BED_TOP + 0.01, -0.52], yaw: 60 }, { p: [-0.02, BED_TOP + 0.01, -0.66], yaw: -12 },
  { p: [0.4, BED_TOP + 0.01, -0.42], yaw: 80 }, { p: [0.14, BED_TOP + 0.01, -0.44], yaw: -48 }, { p: [0.33, BED_TOP + 0.024, -0.48], yaw: 30 },
  { p: [0.44, BED_TOP + 0.01, -0.74], yaw: 12 }, { p: [-0.22, BED_TOP + 0.01, -0.62], yaw: 100 },
];
const Spill: React.FC = () => <>{SPILL.map((s, i) => <CashStack key={i} position={s.p} rotation={[0, s.yaw * D2R, 0]} />)}</>;

// ---------------------------------------------------------------- B2a / B2b: at the bed
const HB: V3 = [-1.3, 0, -1.22], HB_ROT = 90;      // between the A/C and the bed, facing the bed (+x)
const lookAtBags = (f: number): [number, number, number] => [-8 + 10 * Math.sin((f - S2.a) / 22), -12, 0];
const WOW: PoseDef = { pelvis: [-2, 0, 0], spine: [4, 0, 0], neck: [10, 0, 0], head: [8, 0, 0], hipL: [-2, 0, 4], hipR: [-2, 0, -4], knL: 6, knR: 6, ftL: -2, ftR: -2,
  shL: [-18, 0, 26], elL: -36, haL: [0, 30, 0], shR: [-18, 0, -26], elR: -36, haR: [0, -30, 0] };
const RUB: (t: number) => PoseDef = (t) => {
  const r = Math.sin(t * Math.PI * 2 * 3.2) * 0.025;
  return { pelvis: [2, 0, 0], spine: [8, 0, 0], neck: [10, 0, 0], head: [4, 0, 0], hipL: [-2, 0, 4], hipR: [-2, 0, -4], knL: 4, knR: 4,
    ikL: { hand: [0.03 + r, 1.06, 0.3], pole: [0.6, 0.4, -0.3], rot: [-10, -70, 0] }, ikR: { hand: [-0.03 - r, 1.07, 0.31], pole: [-0.6, 0.4, -0.3], rot: [-10, 70, 0] } };
};
const stareHero = (f: number) => {
  const grin = ss(186, 196, f);
  const pose: PoseInput = [{ pose: "stand" }, { pose: WOW, w: 1 - grin }, { pose: RUB(f / 30), w: grin }];
  return { pose, ...swap(f, 190, "wonder", "worried"), look: lookAtBags(f) };
};
/** the lift: grab 205-215, heave 215-233 (the bag rises off the bed and swings toward him), hold, knees sagging.
 *  v5 (flicker pass 2026-12-07): every phase slower, the strain wobble slow (period ~13 f) and small - no per-frame shake */
const LIFT = { grab: 214, up: 236, drop: 250 };
const liftBag = (f: number): BagPose => {
  const u = ss(LIFT.grab, LIFT.up, f), dn = ss(LIFT.up, LIFT.drop, f), b0 = BED_BAGS[0];
  const shake = 0.006 * Math.sin(f * 0.48) * dn;
  // up off the bed, then it swings toward him and drags down to hang at his knees
  return { p: [lerp(lerp(b0.p[0], -0.82, u), -0.96, dn), lerp(b0.p[1], 0.66, u) - 0.36 * dn + shake, b0.p[2]], yaw: 90, roll: 3 * u - 6 * dn, carry: 1 };
};
const liftHero = (f: number) => {
  const u = ss(LIFT.grab, LIFT.up, f), bend = ss(S2.b - 8, LIFT.grab, f) * (1 - u), dn = ss(LIFT.up, LIFT.drop, f);
  const b = liftBag(f);
  const shake = Math.sin(f * 0.5) * (u + dn) * 0.3;
  const body: PoseDef = {
    root: [0, -0.04 * bend - 0.11 * dn, -0.02 * dn],
    pelvis: [11 * bend - 3 * u + 9 * dn, 0, 0], spine: [13 * bend - 5 * u - 3 * dn + 1.5 * shake, 0, 1.5 * shake], neck: [4, 0, 0], head: [lerp(-2, -6, u) + 3 * dn, 0, 2 * shake],
    hipL: [-4 * bend - 20 * dn, 0, 8], hipR: [-4 * bend - 20 * dn, 0, -8], knL: 9 * bend + 30 * dn, knR: 9 * bend + 30 * dn, ftL: -4 * bend - 10 * dn, ftR: -4 * bend - 10 * dn,
  };
  const reachL: IK = { hand: toP(strapW(b, 1), HB, HB_ROT), pole: [0.9, 0.3, -0.4], rot: [-90, 0, 0] };
  const reachR: IK = { hand: toP(strapW(b, -1), HB, HB_ROT), pole: [-0.9, 0.3, -0.4], rot: [-90, 0, 0] };
  const e = f < LIFT.up + 4 ? swap(f, LIFT.grab - 2, "tense", "strain") : swap(f, LIFT.up + 4, "strain", "ohno");
  return { pose: [{ pose: "stand" }, { pose: body }] as PoseInput, reachL, reachR, bag: b, ...e, look: [0, lerp(-15, 0, u) - 6 * dn, 3 * shake] as [number, number, number] };
};

const Room: React.FC<{ f: number; hero: V3; boards?: number; grille?: number; shower?: number; keyFrom?: V3; keyI?: number; children?: React.ReactNode }> = ({ f, hero, children, keyFrom, keyI, ...p }) => {
  const nf = neonFlicker(f);
  return (
    <>
      <MotelLights hero={hero} neon={nf} keyFrom={keyFrom} keyI={keyI} />
      <MotelRoom neon={nf} {...p} />
      {children}
    </>
  );
};

// ---------------------------------------------------------------- B2c: the floorboards
const HF: V3 = [1.05, 0, 0.3], HF_ROT = 180;
const KNEEL = (lean: number): PoseDef => ({
  root: [0, -0.39, 0.0], pelvis: [8 + 18 * lean, 0, 0], spine: [14 + 22 * lean, 0, 0], neck: [6, 0, 0], head: [-4 - 26 * lean, 0, 0],
  ikFL: { ankle: [0.1, 0.03, -0.3], pole: [0.15, 0.0, 1.0], toe: 150 }, ikFR: { ankle: [-0.1, 0.03, -0.3], pole: [-0.15, 0.0, 1.0], toe: 150 },
  shL: [4, 0, 10], elL: -12, shR: [4, 0, -10], elR: -12,
});
const FLOOR = { low: S2.c + 11, drop: S2.c + 15 };     // lowered by 261, let go 265
const floorBag = (f: number): BagPose => {
  const h = MOTEL.hole, cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
  const u = ss(S2.c - 6, FLOOR.low, f);
  const y0 = 0.36, y1 = 0.02, yb = -h.depth + 0.005;
  const dt = Math.max(0, f - FLOOR.drop) / 30;
  const y = f < FLOOR.drop ? lerp(y0, y1, u) : Math.max(yb, y1 - 0.5 * 9.8 * dt * dt);
  return { p: [cx, y, cz], yaw: 0, roll: f < FLOOR.drop ? 4 * Math.sin(f * 0.4) * (1 - u) : 0, carry: f < FLOOR.drop ? 1 : 0 };
};
const floorHero = (f: number) => {
  const b = floorBag(Math.min(f, FLOOR.drop));
  const rel = ss(FLOOR.drop, FLOOR.drop + 8, f), up = ss(FLOOR.drop + 4, FLOOR.drop + 16, f);
  const lean = lerp(0.45, 0.8, ss(S2.c, FLOOR.low, f)) * (1 - 0.6 * up);
  const reach = (side: 1 | -1): IK => {
    const g = toP(strapW(b, side), HF, HF_ROT);
    const rest: V3 = [side * 0.2, 0.55, 0.32];
    return { hand: lerp3(g, rest, rel), pole: [side * 0.9, 0.2, -0.3], rot: [-90 + 40 * rel, 0, 0] };
  };
  return { pose: KNEEL(lean) as PoseInput, reachL: reach(1), reachR: reach(-1), ...swap(f, FLOOR.drop + 6, "strain", "wary"), look: [14 * up, lerp(-8, 10, up), 0] as [number, number, number] };
};

// ---------------------------------------------------------------- B2d: the vent
const HV: V3 = [1.55, 0, -1.52], HV_ROT = 180;
const ventBag = (f: number): BagPose => {
  const v = MOTEL.vent, u = ss(S2.d - 4, S2.e + 2, f);
  return { p: [(v.x0 + v.x1) / 2, v.y0 + 0.005, lerp(-2.0, -2.55, u)], yaw: 90 };
};
const ventHero = (f: number) => {
  const b = ventBag(f);
  const rear: V3 = [b.p[0], b.p[1] + 0.22, b.p[2] + BAG.L / 2 + 0.02];
  const hand = (side: 1 | -1): IK => ({ hand: toP([rear[0] - side * 0.1, rear[1], rear[2]], HV, HV_ROT), pole: [side * 0.9, -0.2, -0.2], rot: [-10, 0, side * 70] });
  const glance = ss(S2.d + 5, S2.d + 10, f);
  return { pose: KNEEL(0.7) as PoseInput, reachL: hand(1), reachR: hand(-1), ...swap(f, S2.d + 6, "tense", "scared"), look: [-56 * glance, lerp(-20, 4, glance), 0] as [number, number, number] };
};

// ---------------------------------------------------------------- B2e: the closet shelf
const HC: V3 = [1.14, 0, 0.74], HC_ROT = 116;
const closetBag = (f: number): BagPose => {
  const c = MOTEL.closet, u = ss(S2.e - 6, S2.f, f);
  return { p: [lerp(1.5, 1.8, u), c.shelf + 0.005, 0.66], yaw: 90, roll: 0 };
};
const closetHero = (f: number) => {
  const b = closetBag(f);
  const hand = (side: 1 | -1): IK => ({ hand: toP([b.p[0] - BAG.D / 2 - 0.02, b.p[1] + 0.22, b.p[2] - side * 0.16], HC, HC_ROT), pole: [side * 0.8, -0.6, -0.2], rot: [-150, 0, 0] });
  const tip = ss(S2.e, S2.e + 8, f);
  const pose: PoseDef = { root: [0, 0.03 * tip, 0], pelvis: [-4, 0, 0], spine: [-6, 0, 0], neck: [-10, 0, 0], head: [-10, 0, 0], hipL: [0, 0, 4], hipR: [0, 0, -4], ftL: 18 * tip, ftR: 18 * tip };
  const glance = ss(S2.f - 6, S2.f - 1, f);
  return { pose: [{ pose: "stand" }, { pose }] as PoseInput, reachL: hand(1), reachR: hand(-1), ...swap(f, S2.f - 5, "strain", "scared"), look: [10 + 30 * glance, 14 - 12 * glance, 0] as [number, number, number] };
};

// ---------------------------------------------------------------- B2f: the tub
const HT: V3 = [2.6, 0, -1.2], HT_ROT = 90;
const TUB_BAG: BagPose = { p: [2.64, 0.07, -2.02], yaw: 0, roll: -8 };
const showerK = (f: number) => lerp(0.2, 0.62, ss(S2.f - 4, S2.end + 10, f));
const tubHero = (f: number) => {
  const t = MOTEL.tub, k = showerK(f), full = t.x1 - t.x0 - 0.04, edge = t.x1 - 0.02 - (0.32 + (full - 0.32) * k);
  const hand: IK = { hand: toP([edge, 1.42, MOTEL.rodZ + 0.05], HT, HT_ROT), pole: [0.8, -0.4, -0.3], rot: [-80, 0, -60] };
  const pose: PoseDef = { pelvis: [-2, -6, 0], spine: [2, -8, 0], neck: [0, 0, 0], head: [0, 0, 0], hipL: [-2, 0, 4], hipR: [-2, 0, -4], knL: 4, knR: 4, shR: [4, 0, -8], elR: -14 };
  return { pose: [{ pose: "stand" }, { pose }] as PoseInput, reachL: hand, ...swap(f, S2.f + 6, "wary", "grim"), look: [-14, -4, 0] as [number, number, number] };
};

// ---------------------------------------------------------------- B3a: the mirror
const HM: V3 = [0.8, 0, 0.72], HM_ROT = 0;
// v4 (2026-12-07): roughs up his hair, sags on "broke", then tugs the crumpled jacket on straight on "wear an old jacket"
const MIRROR = { hair: W.look - 30, sag: W.broke, wear: W.wear, jacket: W.jacket };
const mirrorHero = (f: number) => {
  // v5: the arm goes up and comes down over ~20 f each (8 f popped as a flat blur), the ruffle is slow
  const cr = (a: number, b: number) => { const x = clamp01((f - a) / (b - a)), r = 0.25, v = 1 / (1 - r);
    return x < r ? 0.5 * v * x * x / r : x > 1 - r ? 1 - 0.5 * v * (1 - x) * (1 - x) / r : v * (x - r / 2); };
  const hair = cr(MIRROR.hair - 24, MIRROR.hair + 2) * (1 - cr(MIRROR.hair + 8, MIRROR.hair + 38));
  const sag = ss(MIRROR.sag - 6, MIRROR.sag + 14, f) * (1 - 0.5 * ss(MIRROR.wear - 10, MIRROR.wear + 6, f));
  const col = cr(MIRROR.wear - 18, MIRROR.wear + 2) * (1 - cr(MIRROR.jacket - 6, MIRROR.jacket + 12));
  const tug = col * 0.03 * Math.sin(Math.max(0, f - MIRROR.wear) * 0.35);
  const ruffle = Math.sin(f * 0.6) * 0.025 * hair;
  const base: PoseDef = { pelvis: [2 + 4 * sag, 0, 0], spine: [2 + 10 * sag, 0, 0], neck: [4 + 6 * sag, 0, 0], head: [-2 - 6 * sag, 0, 4 * sag],
    hipL: [-2, 0, 4], hipR: [-2, 0, -4], knL: 4, knR: 4, shL: [6, 0, 8 - 4 * sag], elL: -10, shR: [6, 0, -8 + 4 * sag], elR: -10 };
  // roughing up the hair: the wrist stays OUTSIDE the head (beside it, above the ear), the hand curls over onto the hair
  // the jacket: both hands grip the lapels at the chest and tug the jacket on, straight (hands stay in front of the chest)
  // v5: each IK reach starts at the FK resting wrist (REST_*) and curves out round the side (bez control), its hand
  // rotation easing in with it - the old reach started 25 cm away and the arm popped there in one frame
  const bez = (p0: V3, c: V3, p1: V3, t: number): V3 => lerp3(lerp3(p0, c, t), lerp3(c, p1, t), t);
  const REST_R: V3 = [-0.234, 0.75 + 0.02 * sag, -0.02], REST_L: V3 = [0.234, 0.75 + 0.02 * sag, -0.02];
  // the arms stay on IK for the whole shot (an FK <-> IK switch moved the elbow in one frame); the right elbow's pole
  // turns from the hair reach (out, back, down: it never lines up with the arm) to the jacket tug while the hand rests
  const poleR = lerp3([-0.75, 0.9, -0.6], [-0.8, 0.2, -0.3], ss(MIRROR.sag + 16, MIRROR.wear - 14, f));
  const reachR: IK = col > 0.001 ? { hand: bez(REST_R, [-0.28, 1.0, 0.22], [-0.15, 1.24 - tug, 0.2], col), pole: poleR, rot: [-80 * col, 0, -20 * col] }
    : { hand: bez(REST_R, [-0.34, 1.18, 0.16], [-0.235, 1.6 + ruffle * 0.6, 0.03 + ruffle], hair), pole: poleR, rot: [0, 0, lerp(0, -70, hair)] };
  const reachL: IK = { hand: bez(REST_L, [0.28, 1.0, 0.22], [0.15, 1.24 - tug, 0.2], col), pole: [0.8, 0.2, -0.3], rot: [-80 * col, 0, 20 * col] };
  const e = f < MIRROR.sag ? swap(f, MIRROR.hair - 2, "worried", "grim") : f < MIRROR.wear ? swap(f, MIRROR.sag + 2, "grim", "sad") : swap(f, MIRROR.wear + 2, "sad", "grim");
  return { pose: base as PoseInput, reachR, reachL, ...e, look: [0, -2 + 4 * hair - 6 * col, 0] as [number, number, number] };
};

// ---------------------------------------------------------------- the shots
export function shotsB2(): Shot[] {
  const { a, b, c, d, e, f: ff, end, mirrorEnd } = S2;
  const common = { look: "night" as const, ink: false, bloom: 0.7 };
  return [
    {
      id: "B2a-bags", from: a, to: b, xfade: 12, ...common, fov: 44,
      cam: [{ f: a, pos: dolly([1.72, 2.06, 1.74], [1.46, 1.94, 1.32], a - 12, b + 10), look: dolly([-0.6, 0.82, -1.26], [-0.7, 0.9, -1.24], a - 12, b + 10), fov: 50 }],
      dof: { blur: 7, focus: [HB[0], 1.4, HB[2]] },
      scene: ({ f }) => {
        const h = stareHero(f);
        return (
          <Room f={f} hero={[HB[0], 1.3, HB[2]]}>
            <You spec={HERO} {...h} t={f / 30} position={HB} rotationY={HB_ROT} light={LIGHT} seed={3} />
            {BED_BAGS.map((bb, i) => <Bag key={i} b={bb} />)}
            <Spill />
          </Room>
        );
      },
    },
    {
      id: "B2b-lift", from: b, to: c, ...common, fov: 42,
      // v5: a step further back (he moves less of the frame), the same slow drift back
      cam: [{ f: b, pos: dolly([1.3, 0.98, 1.3], [1.4, 1.01, 1.46], b, c + 20), look: dolly([-1.02, 0.92, -1.24], [-1.02, 0.96, -1.22], b, c + 20), fov: 46 }],
      dof: { blur: 9, focus: [HB[0], 1.2, HB[2]] },
      scene: ({ f }) => {
        const h = liftHero(f);
        return (
          <Room f={f} hero={[HB[0], 1.1, HB[2]]}>
            <You spec={HERO} pose={h.pose} reachL={h.reachL} reachR={h.reachR} expr={h.expr} blink={h.blink} look={h.look} t={f / 30} position={HB} rotationY={HB_ROT} light={LIGHT} seed={3} />
            <Bag b={h.bag} />
            {BED_BAGS.slice(1).map((bb, i) => <Bag key={i} b={bb} />)}
            <Spill />
          </Room>
        );
      },
    },
    {
      id: "B2c-floor", from: c, to: d, ...common, fov: 42,
      cam: [{ f: c, pos: dolly([-1.1, 1.3, -0.14], [-0.86, 1.22, -0.12], c - 10, d + 30), look: dolly([1.0, 0.36, -0.14], [1.0, 0.38, -0.12], c - 10, d + 30), fov: 50 }],
      dof: { blur: 8, focus: [HF[0], 0.6, HF[2] - 0.1] },
      scene: ({ f }) => {
        const h = floorHero(f);
        return (
          <Room f={f} hero={[HF[0], 0.8, HF[2]]} boards={1}>
            <You spec={HERO} {...h} t={f / 30} position={HF} rotationY={HF_ROT} light={LIGHT} seed={3} />
            <Bag b={floorBag(f)} />
          </Room>
        );
      },
    },
    {
      id: "B2d-vent", from: d, to: e, ...common, fov: 44,
      // seen from the bathroom, through its open door: his right side, the vent beyond him
      cam: [{ f: d, pos: dolly([3.42, 1.32, -1.2], [3.26, 1.26, -1.26], d - 20, e + 24), look: dolly([1.5, 0.5, -2.0], [1.5, 0.5, -2.04], d - 20, e + 24), fov: 50 }],
      dof: { blur: 8, focus: [HV[0], 0.7, HV[2]] },
      scene: ({ f }) => {
        const h = ventHero(f);
        return (
          <Room f={f} hero={[HV[0], 0.8, HV[2]]} grille={1} boards={0} keyFrom={[3.0, 2.3, -1.3]}>
            <You spec={HERO} {...h} t={f / 30} position={HV} rotationY={HV_ROT} light={LIGHT} seed={3} />
            <Bag b={ventBag(f)} />
          </Room>
        );
      },
    },
    {
      id: "B2e-closet", from: e, to: ff, ...common, fov: 46,
      cam: [{ f: e, pos: dolly([0.42, 1.3, -1.42], [0.5, 1.33, -1.26], e - 24, ff + 24), look: dolly([1.4, 1.56, 0.62], [1.42, 1.58, 0.64], e - 24, ff + 24), fov: 50 }],
      dof: { blur: 7, focus: [HC[0], 1.5, HC[2]] },
      scene: ({ f }) => {
        const h = closetHero(f);
        return (
          <Room f={f} hero={[HC[0], 1.4, HC[2]]} grille={0}>
            <You spec={HERO} {...h} t={f / 30} position={HC} rotationY={HC_ROT} light={LIGHT} seed={3} />
            <Bag b={closetBag(f)} />
          </Room>
        );
      },
    },
    {
      id: "B2f-tub", from: ff, to: end, ...common, fov: 46,
      cam: [{ f: ff, pos: dolly([4.3, 1.92, -0.36], [4.2, 1.86, -0.46], ff - 26, end + 26), look: dolly([2.78, 0.92, -1.56], [2.8, 0.94, -1.58], ff - 26, end + 26), fov: 60 }],
      dof: { blur: 7, focus: [HT[0], 1.4, HT[2]] },
      scene: ({ f }) => {
        const h = tubHero(f);
        return (
          <Room f={f} hero={[HT[0], 1.4, HT[2]]} shower={showerK(f)} keyFrom={[3.0, 2.3, -1.3]}>
            <You spec={HERO} {...h} t={f / 30} position={HT} rotationY={HT_ROT} light={LIGHT} seed={3} />
            <Bag b={TUB_BAG} />
          </Room>
        );
      },
    },
    {
      id: "B3a-mirror", from: end, to: mirrorEnd, xfade: 12, ...common, fov: 40,
      cam: [{ f: end, pos: dolly([0.86, 1.6, 2.1], [0.82, 1.57, 2.04], end - 12, mirrorEnd + 10), look: dolly([0.78, 1.28, -0.4], [0.8, 1.32, -0.3], end - 12, mirrorEnd + 10), fov: 48 }],
      dof: { blur: 8, focus: [HM[0], 1.5, HM[2]] },
      scene: ({ f }) => {
        const h = mirrorHero(f);
        return (
          <Room f={f} hero={[HM[0], 1.5, HM[2]]} keyFrom={[MOTEL.mirror.x - 0.5, 2.0, MOTEL.mirror.z]}>
            <You spec={HERO_J} {...h} t={f / 30} position={HM} rotationY={HM_ROT} light={LIGHT} seed={3} />
          </Room>
        );
      },
    },
  ];
}
void W;
