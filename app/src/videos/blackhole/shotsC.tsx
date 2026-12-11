// What If 07 "Black Hole": agent C's shots (s10, frames 1861 - end). "And you? You wake up on Earth, ten years in the past...
// and through the window, you see yourself."  The cliffhanger. Daylight, a sunny suburban lawn (world/hole/yard.tsx), a hard
// cut between shots, one smooth camera move in each.
//  C1 [s10, C2)   close on you lying on the lawn in the white suit, eyes closed, grass round the helmet; birds; at "wake" you
//                 blink open (groggy), then wonder.
//  C2 [C2, C3)    wide: you sit up and stand on the lawn of the suburban house, 2010s hints (a kid's bike, an older car in the
//                 drive, a mailbox); you look round, puzzled, then turn to the house and start walking.
//  C3 [C3, C4)    side view: you step up to the window and lean in, hands on the sill.
//  C4 [C4, end)   THE picture: through the glass, in the bright room, YOU ten years younger (coral sweatshirt, same face and
//                 hair) at his desk looks up and sees you; the spaceman and the kid in one frame, both stunned. Hold.
import React from "react";
import * as THREE from "three";
import { youHand } from "../../cast/You";
import { NOINK } from "../../engine/ink";
import type { Shot } from "../../engine/Stage";
import { HeroSuit, HERO07 } from "../../world/hole/suit";
import { Person } from "../../cast/people";
import type { ExprName } from "../../cast/face";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import { DIM, WALK, POSES } from "../../cast/rig";
import { lyingPose, sitPose, toPerson } from "../../world/sleep/oldPoses";
import { Yard, GrassTufts, YARD, KID_SPEC, KID_AT, DESK } from "../../world/hole/yard";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** switch expression a -> b on a blink closed at frame `at` (never crossfade two different eye shapes) */
const swap = (f: number, at: number, a: ExprName, b: ExprName): { expr: ExprName; blink?: number } =>
  ({ expr: f < at ? a : b, blink: Math.abs(f - at) <= 1 ? 1 : Math.abs(f - at) === 2 ? 0.5 : undefined });   // 5 frames, 3 closed
/** several swaps in a row: [[frame, expr], ...] (the first entry's frame is ignored), natural blinks in between */
const exprSeq = (f: number, seq: [number, ExprName][], blinks = true) => {
  for (let i = 1; i < seq.length; i++) if (Math.abs(f - seq[i][0]) < 3) return swap(f, seq[i][0], seq[i - 1][1], seq[i][1]);
  let cur = seq[0][1];
  for (let i = 1; i < seq.length; i++) if (f >= seq[i][0]) cur = seq[i][1];
  const d = (f + 31) % 83, near = seq.some(([at], i) => i > 0 && Math.abs(f - at) < 8);
  return { expr: cur, blink: blinks && cur !== "asleep" && !near && d < 5 ? [0.5, 1, 1, 1, 0.5][d] : undefined };
};

// ---------------------------------------------------------------- the shot split (1861 | 1905 | 1965 | 2010 | 2082)
const C2 = SEG.s10 + 44, C3 = C2 + 60, C4 = C3 + 45;
const WAKE = W.wake;

// ---------------------------------------------------------------- the hero (one placement for the whole segment)
// C1 / C2: he lies, sits and stands on the lawn FACING THE CAMERA (+z, never his back). C3: a hard cut, he is already turned to
// the house and walks the last two metres to the window (rotationY 180 = facing -z), the camera at his side. C4 inside.
const HERO_X = -0.55, HERO_Z = 3.9;                       // where he lies / sits / stands up (pelvis)
const W3_X = -1.03, W3_Z = 1.7;                          // C3: where the walk is at frame C3 (pelvis), mid-step
const ARR = C3 + 30;                                     // reaches the wall (1995)
const WIN_X = -0.46, STOP_Z = 0.62;                      // where he stands at the window (pelvis)
const HERO_K = 1.1;                                      // at the window he is a little larger (closer to the glass in the picture)
const WALK_V = 0.95;                                      // cycle speed factor
const GLASS: V3 = [-0.02, 1.2, -0.01];                   // the point of the glass his right glove touches (world)
const SILL_Y = YARD.win.y[0] + 0.06;

/** lying on his back on the lawn (the old couple's lying pose, origin on the surface) with both arms resting at his sides */
const LIE: PoseDef = {
  ...lyingPose(), neck: [8, 0, 0], head: [-2, 0, 0],
  ikL: { hand: [0.3, -0.4, 0.05], pole: [0.9, -0.2, -0.5], rot: [0, 0, 0], space: "chest" },
  ikR: { hand: [-0.3, -0.4, 0.05], pole: [-0.9, -0.2, -0.5], rot: [0, 0, 0], space: "chest" },
};
/** sitting on the lawn with the legs out in front, hands propped behind */
const SIT_GROUND: PoseDef = {
  root: [0, 0.1 - DIM.pelvisY, 0], pelvis: [-2, 0, 0], spine: [4, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  hipL: [-86, 0, 8], hipR: [-86, 0, -8], knL: 6, knR: 6, ftL: 6, ftR: 6,
  ikL: { hand: [0.3, 0.04, -0.22], pole: [0.8, 0.2, -0.6], rot: [0, 0, 0] }, ikR: { hand: [-0.3, 0.04, -0.22], pole: [-0.8, 0.2, -0.6], rot: [0, 0, 0] },
};
/** leaning in at the window: weight forward */
const LEAN: PoseDef = { pelvis: [8, 0, 0], spine: [10, 0, 0], neck: [4, 0, 0], head: [-2, 0, 0], shL: [3, 0, 8], shR: [3, 0, -8], elL: -10, elR: -10 };
const walkPose = (tt: number): PoseDef => (POSES.walk as (t: number) => PoseDef)(tt * WALK_V);

/** where he looks (yaw + = his left, pitch + = up): C2 a slow puzzled look left, right, up, then at us; C3 / C4 at the glass */
const heroLook = (f: number): [number, number] => {
  if (f < C2) return [0, 0];
  if (f < C3) {
    const a = ss(C2 + 16, C2 + 26, f), b = ss(C2 + 28, C2 + 40, f), c = ss(C2 + 40, C2 + 50, f), d = ss(C2 + 50, C2 + 58, f);
    return [26 * a - 56 * b + 30 * c, 4 * a + 8 * b - 12 * d];
  }
  return [-22 * ss(ARR - 14, ARR, f), f >= C4 ? 12 : -6 * ss(ARR - 14, ARR, f)];
};
const heroState = (f: number) => {
  const t = f / 30;
  const up1 = ss(C2 + 3, C2 + 17, f), up2 = ss(C2 + 14, C2 + 30, f);
  const inC3 = f >= C3;
  const u = clamp01((f - C3) / (ARR - C3)), e = 0.9 * u + 0.1 * ss(0, 1, u);
  const z = inC3 ? lerp(W3_Z, STOP_Z, e) : HERO_Z;
  const x = inC3 ? lerp(W3_X, WIN_X, e) : HERO_X;
  const wk = inC3 ? 1 - ss(ARR - 10, ARR - 1, f) : 0;
  const lean = inC3 ? ss(ARR - 8, ARR + 8, f) : 0;
  const pose: PoseInput = f < C2 ? [{ pose: LIE }]
    : inC3 ? [{ pose: "stand" }, { pose: walkPose, w: wk }, { pose: LEAN, w: lean }]
    : [{ pose: LIE }, { pose: SIT_GROUND, w: up1 }, { pose: "stand", w: up2 }];
  // C3: he walks the diagonal toward the window with the front turned a little to the camera, squares up to the glass at the end
  const rot = inC3 ? 147 + 33 * ss(ARR - 12, ARR - 2, f) : 0;
  const scale = inC3 ? HERO_K : 1;
  const pos: V3 = [x, f < C2 ? 0.04 : 0, z];
  // C3 / C4: the right glove (the near one) rises to the glass, the left rests on the sill
  const reach = inC3 ? ss(ARR - 12, ARR + 6, f) : 0;
  const goal = (w: V3) => toPerson({ position: pos, rotationY: rot, scale }, w);
  const reachR: IK | undefined = reach > 0 ? { hand: lerp3([-0.2, 0.78, 0.06], goal(GLASS), reach), pole: [-0.8, 0.3, -0.5], rot: [-80 * reach, 0, 0] } : undefined;
  const reachL: IK | undefined = reach > 0 ? { hand: lerp3([0.2, 0.78, 0.06], goal([WIN_X - 0.45, SILL_Y + 0.02, 0.2]), reach), pole: [0.8, 0.0, -0.4], rot: [-50 * reach, 0, 0] } : undefined;
  return { t, pose, pos, rot, scale, reachL, reachR };
};

const Hero: React.FC<{ f: number }> = ({ f }) => {
  const h = heroState(f);
  const e = exprSeq(f, [[SEG.s10, "limp"], [WAKE, "gasp"], [C2 + 6, "worried"], [C3 + 14, "wonder"], [C4 + 16, "gasp"]]);
  return <HeroSuit spec={HERO07} pose={h.pose} t={h.t} position={h.pos} rotationY={h.rot} scale={h.scale} look={heroLook(f)} reachL={h.reachL} reachR={h.reachR} {...e} />;
};

// ---------------------------------------------------------------- the kid (ten years younger), in profile at his desk
const KID_H = 0.82, KID_ROT = -125;                      // faces -x: PROFILE to the camera in the room (the astronaut is across the frame on his right)
const LEANB = C4 + 24, DROP = C4 + 31;                   // the small event in the hold: he leans back, the pencil drops
const kidProps = (f: number) => {
  const t = f / 30;
  const pos: V3 = [KID_AT[0], KID_AT[1] + 0.07, KID_AT[2]];
  const sheet = DESK.sheet;
  const up = ss(C4 - 14, C4 + 4, f);        // turns his head from the page to the window
  const lb = ss(LEANB, LEANB + 22, f);      // leans back a little, hands come up off the paper
  const writing = (1 - up) * (1 - lb);
  const P = { position: pos, rotationY: KID_ROT, scale: KID_H };
  const reachR: IK = { hand: toPerson(P, [sheet[0] + 0.05 * Math.sin(t * 5) * writing - 0.03 * lb, sheet[1] + 0.03 + 0.13 * lb, sheet[2] + 0.03 * Math.sin(t * 3.1) * writing + 0.05 * lb]), pole: [-0.5, 0.2, -0.4], rot: [-30, 0, 0] };
  const reachL: IK = { hand: toPerson(P, [sheet[0] + 0.0, sheet[1] + 0.02 + 0.1 * lb, sheet[2] + 0.2 - 0.04 * lb]), pole: [0.5, 0.2, -0.4], rot: [-20, 0, 0] };
  const pose = [{ pose: { ...sitPose(0, lerp(0.2, -1.6, lb)), head: [lerp(2, -8, lb), 0, 0] } as PoseDef }] as PoseInput;
  const look: [number, number] = [lerp(0, 6, up) + 2 * Math.sin(t * 0.9), lerp(-26, 5, up)];
  return { pose, t, position: pos, rotationY: KID_ROT, scale: KID_H, reachR, reachL, look, spec: KID_SPEC };
};
const Kid: React.FC<{ f: number }> = ({ f }) => {
  const k = kidProps(f);
  const e0 = exprSeq(f, [[C4 - 40, "neutral"], [C4 - 4, "gasp"]], false);
  const d = (f + 55) % 97, e = { ...e0, blink: f > C4 + 6 && d < 5 && Math.abs(f - LEANB) > 3 ? [0.5, 1, 1, 1, 0.5][d] : undefined };
  const { scale, spec, ...rest } = k;
  void scale;
  return <Person spec={spec} seed={11} {...rest} shadows={false} {...e} />;
};
/** the pencil: in his right hand while he writes, drops onto the desk at DROP, one small bounce, then lies there */
const PENCIL_REST = DESK.top + 0.008;
const Pencil: React.FC<{ f: number }> = ({ f }) => {
  const m = React.useMemo(() => ({ wood: new THREE.MeshStandardMaterial({ color: "#e8b830", roughness: 0.7 }), tip: new THREE.MeshStandardMaterial({ color: "#2b2420", roughness: 0.8 }), rub: new THREE.MeshStandardMaterial({ color: "#e98a8a", roughness: 0.8 }) }), []);
  const k = kidProps(Math.min(f, DROP));
  const h = youHand(k, -1, [0, -0.075, 0.02]);
  let y = h.y, x = h.x, z = h.z, flat = 0;
  if (f >= DROP) {
    const tt = (f - DROP) / 30, th = Math.sqrt(Math.max(0.0001, (h.y - PENCIL_REST) / 4.9));
    if (tt < th) y = h.y - 4.9 * tt * tt;
    else { const s = tt - th; y = PENCIL_REST + (s < 0.14 ? 0.03 * Math.sin((Math.PI * s) / 0.14) : 0); flat = 1; x = h.x - 0.0; }
  }
  const rot: [number, number, number] = flat ? [Math.PI / 2, 0, 0.5] : [Math.PI / 2 - 0.5, 0.2, 0.5];
  return (
    <group position={[x, y, z]} rotation={rot}>
      <mesh material={m.wood} castShadow layers={NOINK}><cylinderGeometry args={[0.0075, 0.0075, 0.15, 6]} /></mesh>
      <mesh material={m.tip} position={[0, -0.0875, 0]} layers={NOINK}><coneGeometry args={[0.0075, 0.025, 6]} /></mesh>
      <mesh material={m.rub} position={[0, 0.08, 0]} layers={NOINK}><cylinderGeometry args={[0.0078, 0.0078, 0.014, 6]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the shots
const dayShot = (o: Partial<Shot> & Pick<Shot, "id" | "from" | "to" | "cam" | "scene">): Shot => ({ look: "day", ink: false, bloom: 0.4, fov: 40, ...o });

const shotC1 = (): Shot => dayShot({
  id: "C1-wake", from: SEG.s10, to: C2,
  cam: [{ f: SEG.s10, cut: true, pos: [HERO_X + 0.12, 2.9, HERO_Z + 0.45], look: [HERO_X + 0.02, 0.2, HERO_Z - 0.34], fov: 34, push: 0.15 }],
  dof: { blur: 3, focus: [HERO_X, 0.2, HERO_Z - 0.45] },
  scene: ({ f }) => (
    <>
      <Yard target={[HERO_X, 0.5, 3.5]} shadow={7} />
      <GrassTufts at={[HERO_X, HERO_Z - 0.45]} n={40} radius={0.9} hole={0.36} seed={4} />
      <Hero f={f} />
    </>
  ),
});

const shotC2 = (): Shot => dayShot({
  id: "C2-yard", from: C2, to: C3,
  cam: [{ f: C2, cut: true, pos: [HERO_X + 0.2, 1.15, 7.8], look: [HERO_X + 0.4, 1.02, 3.6], fov: 50, push: 0.08 }],
  dof: { blur: 1.5, focus: [HERO_X, 1.0, HERO_Z] },
  scene: ({ f }) => (
    <>
      <Yard target={[HERO_X, 1, 3.5]} shadow={9} />
      <Hero f={f} />
    </>
  ),
});

/** C3: from his side, turned ~30 deg toward his front (he walks the diagonal toward us a little): the camera pans with him */
const shotC3 = (): Shot => dayShot({
  id: "C3-step", from: C3, to: C4,
  cam: [
    { f: C3, cut: true, pos: [3.3, 1.3, 0.55], look: [-0.5, 1.15, 1.1], fov: 40, push: 0.05 },
    { f: C3 + 1, dur: 42, pos: [3.3, 1.3, 0.55], look: [-0.48, 1.15, 0.78], fov: 40, push: 0.05 },
  ],
  dof: { blur: 2, focus: [-0.5, 1.2, 1.6] },
  scene: ({ f }) => (
    <>
      <Yard target={[0, 1, 1.5]} shadow={7} rightShrubs={false} />
      <Hero f={f} />
      <Kid f={f} />
    </>
  ),
});

/** C4: the camera INSIDE the room, the window ahead: the spaceman outside facing in (front-on, a glove on the glass); the kid
 *  in the foreground at his desk, in profile / 3/4, turning his head to the window */
const C4_SUN: V3 = [0.9, 0.45, 0.1];
const shotC4 = (): Shot => dayShot({
  id: "C4-twoshot", from: C4, to: SEG.end, bloom: 0.3,
  cam: [{ f: C4, cut: true, pos: [0.1, 1.3, -3.3], look: [-0.02, 1.6, 0.5], fov: 42, push: 0.1 }],
  dof: { blur: 2.5, focus: [-0.2, 1.55, 0.2] },
  scene: ({ f }) => (
    <>
      <Yard target={[0, 1.2, 0.0]} shadow={6} sun={C4_SUN} glass={0.1} />
      <Hero f={f} />
      <Kid f={f} />
      <Pencil f={f} />
    </>
  ),
});

export const shotsC = (): Shot[] => [shotC1(), shotC2(), shotC3(), shotC4()];
