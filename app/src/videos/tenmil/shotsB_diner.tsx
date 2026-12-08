// What If 04 "Ten Million", agent B: the diner (world/ten/diner.tsx), the same set in s3 and the flashback s10, + s11a.
// s3 [400, 539) "...so at the diner, you order the cheapest thing and tip the waitress one dollar."
//  B3b [400, 446) down the counter from its left end: he sits on a stool, glancing round; the waitress comes along
//                 behind the counter with her pad; the DINER neon, the till and the little camera over it at the far end.
//                                                                                          "diner" 431
//  B3c [446, 492) from behind the counter, front-on: he points up at the menu, then her hand slides a plate with one
//                 slice of dry toast and a coffee in front of him; tense, unsmiling.         "cheapest" 466
//  B3d [492, 518) closer: he lays ONE dollar on the check, smooths it, taps it.                "one dollar" 513
//  B3e [518, 539) the waitress over the till: she looks down at the lone dollar, then up at him, eyes narrowing; the
//                 security camera over her shoulder blinks red.                              (s4 cross-fades from 539)
// s10 [1418, 1603) "Because that first night, the waitress remembered the guy who tipped her one dollar and showed the
//                 police her diner camera." Flashback (warm grade, heavier vignette), the empty diner later that night.
//  B10a [1418, 1492) she stands at the counter holding his dollar, turning it; she remembers (narrowed eyes); red / blue
//                 light from the police car outside sweeps across her.                     "remembered" 1477
//  B10b [1492, 1548) two-shot from the side: the detective at the counter, she holds the dollar up to him; the camera on
//                 the wall between them in the back.                                          "one dollar" 1520-1534
//  B10c [1548, 1603) she swivels the little monitor to him; on its screen the camera footage: you at the counter laying the
//                 dollar. Push in to the screen.                                            "camera" 1583
// s11a [1603, 1643) "Ten million dollars..." the wall of first dollars: his crumpled dollar pinned up next to the frames
//                 a red push pin through it; slow push in.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { You, youMats, YOU, YouSpec } from "../../cast/You";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { mixHex } from "../../cast/toon";
import { NOINK } from "../../engine/ink";
import { memo } from "../../world/util";
import { DinerSet, DinerLights, DINER, FOOT, ToastPlate, Mug, Check, PushPin, OrderPad, ApronAndTag, stoolAt } from "../../world/ten/diner";
import { DollarBill, billMaterials, BILL } from "../../world/ten/money";
import { heroAt } from "./hero";
import { toP, swap } from "./shotsB_motel";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const S3 = { b: 400, c: 446, d: 492, e: 518, end: SEG.s4 };
export const S10 = { a: SEG.s10, b: 1492, c: 1548, end: SEG.s11a };
export const S11 = { a: SEG.s11a, end: SEG.s11b };
const HERO = heroAt(0);
const LIGHT = { gain: 0.95, tint: 0.45 };

// ---------------------------------------------------------------- people
const base = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, hairDots: mixHex(o.hair ?? YOU.hair, "#120a06", 0.45), ...o });
/** the waitress: mint uniform dress (tee + skirt), white apron (prop), a blank name tag, auburn bun, lashes */
export const WAITRESS: YouSpec = base({ skin: "#eab894", hair: "#a8432e", hairStyle: "bun", lashes: true, freckles: true, top: "tee", hoodie: "#8fcfbe",
  top2: "#f6f3ea", bottom: "skirt", jeans: "#8fcfbe", legs: "#e2b08c", shoe: "#f6f3ea", sole: "#d8d0c0", accent: "#c8343a", build: 0.94, height: 0.96 });
/** the detective: a beige trench coat (jacket) over a white shirt, dark trousers, greying hair, glasses, no badge shown */
export const DETECTIVE: YouSpec = base({ skin: "#d8a07a", hair: "#6a6058", hairStyle: "short", glasses: "#2b1e18", top: "jacket", hoodie: "#b49a6c",
  top2: "#f1efe8", jeans: "#3c3f48", shoe: "#3a2a22", sole: "#2a1e18", accent: "#6e4430", build: 1.08, height: 1.03, stubble: 0.2 });

const HS = stoolAt(DINER.hero);                       // his stool (seat centre)
const HERO_AT: V3 = [HS[0], 0, HS[2] + 0.04];
const HERO_ROT = 180;                                   // facing the counter (-z)
/** on a counter stool: thighs level, feet on the foot ring, leaning toward the counter */
const STOOL: PoseDef = {
  root: [0, 0.035, -0.02], pelvis: [-4, 0, 0], spine: [12, 0, 0], neck: [6, 0, 0], head: [2, 0, 0],
  hipL: [-84, 0, 7], hipR: [-84, 0, -7],
  ikFL: { ankle: [0.13, 0.42, 0.3], pole: [0.2, 1.4, 1.2], yaw: 6 }, ikFR: { ankle: [-0.13, 0.42, 0.28], pole: [-0.2, 1.4, 1.2], yaw: 6 },
};
const TOP = DINER.counter.top;
/** counter spots in front of his stool (world). He faces -z, so HIS right is world +x. */
const PLATE_AT: V3 = [HS[0] - 0.04, TOP, 0.08];
const MUG_AT: V3 = [HS[0] - 0.3, TOP, 0.1];
const CHECK_AT: V3 = [HS[0] + 0.25, TOP, 0.17];
const BILL_ON_CHECK: V3 = [CHECK_AT[0] + 0.0, TOP + 0.004, CHECK_AT[2] + 0.0];
/** hands resting on the counter edge (world) */
const RESTL: V3 = [HS[0] - 0.2, TOP + 0.04, 0.26], RESTR: V3 = [HS[0] + 0.2, TOP + 0.04, 0.26];
const ik = (w: V3, side: 1 | -1, rot: V3 = [-80, 0, side * 10], pole?: V3): IK => ({ hand: toP(w, HERO_AT, HERO_ROT), pole: pole ?? [side * 0.9, 0.2, -0.3], rot });

/** a bill held up at a hand's position, facing +z (toward the customer side), tipped back by `back` rad */
const billFacing = (hand: THREE.Matrix4, back = 0.3, yaw = 0) => {
  const p = new THREE.Vector3().setFromMatrixPosition(hand);
  return new THREE.Matrix4().compose(p.add(new THREE.Vector3(0, 0.02, 0.03)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - back, yaw, 0, "YXZ")), new THREE.Vector3(1, 1, 1));
};
const billFlat = (p: V3, yaw: number) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));
/** his dollar (A's bill); on the FOOT layer a plain flat copy for the recorded footage */
const footBillGeo = () => { const g = new THREE.PlaneGeometry(BILL.w, BILL.h); g.rotateX(-Math.PI / 2); return g; };
const Bill: React.FC<{ m: THREE.Matrix4; layer?: number }> = ({ m, layer }) => (layer === undefined
  ? <DollarBill matrix={m} crumple={0.35} seed={4} />
  : <mesh geometry={memo("ten:b:footBill", footBillGeo)} material={billMaterials().one} matrixAutoUpdate={false} matrix={m} layers={layer} />);

// ---------------------------------------------------------------- the hero at the counter (s3 + the footage)
type HeroS = { pose: PoseInput; reachL?: IK; reachR?: IK; expr: ExprName; blink?: number; look: [number, number, number]; bill?: THREE.Matrix4 | null; billDown?: boolean };
/** B3b: sitting, glancing round the room, hands on the counter */
const heroSit = (f: number): HeroS => {
  const glance = Math.sin(((f - S3.b) / 46) * Math.PI);
  return { pose: STOOL, reachL: ik(RESTL, 1), reachR: ik(RESTR, -1), ...swap(f, 414, "tense", "wary"), look: [38 * glance, 6 * glance - 4, 0] };
};
/** B3c: points up at the menu (behind the staff side), then the toast arrives; a small polite smile */
const MENU_PT = 452, TOAST_IN = 462;
const heroOrder = (f: number): HeroS => {
  const pt = ss(MENU_PT - 4, MENU_PT + 4, f) * (1 - ss(TOAST_IN - 2, TOAST_IN + 6, f));
  const point: V3 = [HS[0] + 0.1, 1.62, -0.05];
  const reachR: IK = { hand: toP(lerp3(RESTR, point, pt), HERO_AT, HERO_ROT), pole: [-0.9, -0.2, -0.2], rot: [lerp(-80, -170, pt), 0, -10] };
  const e = f < TOAST_IN + 6 ? swap(f, MENU_PT - 6, "wary", "tense") : swap(f, TOAST_IN + 8, "tense", "grim");
  return { pose: STOOL, reachL: ik(RESTL, 1), reachR, ...e, look: [0, lerp(-6, 22, pt) - 8 * ss(TOAST_IN, TOAST_IN + 6, f), 0] };
};
/** the dollar: out of the jacket (492-500), laid on the check (500-513), smoothed / tapped (513-518) */
const PUT = { take: 494, over: 504, down: 512 };
const heroTip = (f: number, f0 = 0): HeroS => {
  const ff = f - f0;
  const take = ss(PUT.take - 2, PUT.over, ff), down = ss(PUT.over, PUT.down, ff), back = ss(PUT.down + 6, PUT.down + 16, ff);
  const pocket: V3 = [HS[0] + 0.14, 1.02, 0.58], over: V3 = [BILL_ON_CHECK[0], TOP + 0.14, BILL_ON_CHECK[2] + 0.02], on: V3 = [BILL_ON_CHECK[0], TOP + 0.045, BILL_ON_CHECK[2] + 0.06];
  const w = ff < PUT.over ? lerp3(RESTR, lerp3(pocket, over, take), Math.min(1, take * 2)) : lerp3(lerp3(over, on, down), RESTR, back);
  const reachR: IK = { hand: toP(w, HERO_AT, HERO_ROT), pole: [-0.9, 0.1, -0.3], rot: [-90, 0, -10] };
  const e = ff < PUT.down + 4 ? swap(ff, PUT.take + 2, "wary", "tense") : swap(ff, PUT.down + 6, "tense", "wary");
  return { pose: STOOL, reachL: ik(RESTL, 1), reachR, ...e, look: [0, ff < PUT.down + 8 ? -16 : 2, 0], billDown: ff >= PUT.down };
};
/** the bill lies flat, turned to read the right way up for the waitress (she is across the counter) */
const BILL_YAW = 0.15 + Math.PI;
/** his bill: pinched flat under his fingers (it follows the hand down and lands exactly on the check), then lying there */
const heroBill = (h: HeroS, f: number): THREE.Matrix4 => {
  if (h.billDown) return billFlat(BILL_ON_CHECK, BILL_YAW);
  const m = youMats({ pose: h.pose, t: f / 30, reachL: h.reachL, reachR: h.reachR, look: h.look, position: HERO_AT, rotationY: HERO_ROT });
  const p = new THREE.Vector3().setFromMatrixPosition(m.haR);
  return billFlat([p.x, Math.max(TOP + 0.004, p.y - 0.041), p.z - 0.06], BILL_YAW);
};

// ---------------------------------------------------------------- the waitress
type Wst = { pos: V3; rot: number; pose: PoseInput; reachL?: IK; reachR?: IK; expr: ExprName; blink?: number; look: [number, number, number]; pad?: boolean };
const WAIT_BEHIND: V3 = [HS[0] - 0.62, 0, -0.62];      // behind the counter, left of him
/** B3b: walks along behind the counter toward him with her pad, stops */
const waitWalk = (f: number): Wst => {
  const u = ss(S3.b - 10, S3.c - 8, f);
  const x = lerp(-1.6, WAIT_BEHIND[0], u);
  const walking = u < 0.97;
  return { pos: [x, 0, WAIT_BEHIND[2]], rot: lerp(90, 24, ss(S3.c - 16, S3.c - 4, f)),
    pose: walking ? [{ pose: "walk", t: (x + 1.6) / 1.1 }, { pose: "stand", w: ss(0.8, 1, u) }] : "stand",
    reachL: { hand: [0.16, 1.0, 0.3], pole: [0.8, -0.2, -0.3], rot: [-70, -20, 0] }, expr: "neutral", look: [0, -4, 0], pad: true };
};
/** B3c: by his place writing, then she sets the plate down (her arm only in frame) */
const waitOrder = (f: number): Wst => {
  const pos: V3 = [HS[0] - 0.55, 0, -0.66], rot = 20;      // staff side, facing the customers (+z)
  const serve = ss(TOAST_IN - 8, TOAST_IN, f) * (1 - ss(TOAST_IN + 6, TOAST_IN + 14, f));
  const write = Math.sin(f * 0.9) * 0.015 * (1 - serve);
  const plateHand = toP([PLATE_AT[0] - 0.12, TOP + 0.05, PLATE_AT[2] - 0.05], pos, rot);
  return { pos, rot, pose: [{ pose: "stand" }, { pose: { spine: [6 + 14 * serve, 0, 0], neck: [10, 0, 0] } as PoseDef }],
    reachL: { hand: [0.12, 1.08, 0.3], pole: [0.8, -0.2, -0.3], rot: [-70, -20, 0] },
    reachR: { hand: lerp3([-0.02 + write, 1.12, 0.34], plateHand, serve), pole: [-0.8, 0, -0.3], rot: [-80, 0, -10] }, expr: "neutral", look: [0, -12, 0], pad: serve < 0.5 };
};
/** B3e: at the till, looks down at the dollar, then up at him (eyes narrowing) */
const STARE_UP = 527;
const waitStare = (f: number): Wst => {
  const pos: V3 = [HS[0] + 0.5, 0, -0.62], rot = -20;
  const up = ss(STARE_UP - 4, STARE_UP + 4, f);
  return { pos, rot, pose: [{ pose: "stand" }, { pose: { spine: [8 - 6 * up, 0, 0], neck: [6, 0, 0], shL: [4, 0, 8], shR: [4, 0, -8], elL: -60, elR: -60 } as PoseDef }],
    reachL: { hand: [0.12, 1.04, 0.28], pole: [0.8, -0.2, -0.3], rot: [-70, -20, 0] }, reachR: { hand: [-0.12, 1.02, 0.28], pole: [-0.8, -0.2, -0.3], rot: [-70, 20, 0] },
    ...swap(f, STARE_UP, "curious", "determined"), look: [lerp(4, 0, up), lerp(-28, 0, up), 6 * up], pad: true };
};

const Waitress: React.FC<{ s: Wst; f: number; layer?: number; bill?: (m: ReturnType<typeof youMats>) => THREE.Matrix4 | null }> = ({ s, f, layer, bill }) => {
  const placed = { pose: s.pose, t: f / 30, reachL: s.reachL, reachR: s.reachR, look: s.look, position: s.pos, rotationY: s.rot, scale: WAITRESS.height };
  const m = youMats(placed);
  const bm = bill ? bill(m) : null;
  return (
    <>
      <You spec={WAITRESS} {...placed} expr={s.expr} blink={s.blink} light={LIGHT} seed={17} layer={layer} />
      <ApronAndTag pelvis={m.pelvis} spine={m.spine} layer={layer} />
      {s.pad ? <OrderPad m={m.haL} /> : null}
      {bm ? <Bill m={bm} /> : null}
    </>
  );
};

// ---------------------------------------------------------------- the scene wrapper
const Diner: React.FC<{ f: number; hero: V3; keyFrom?: V3; police?: number; monitorYaw?: number; cctv?: boolean; children?: React.ReactNode }> = ({ f, hero, keyFrom, police = 0, monitorYaw = 0, cctv = false, children }) => (
  <>
    <DinerLights hero={hero} keyFrom={keyFrom} f={f} police={police} />
    <DinerSet f={f} police={police} monitorYaw={monitorYaw} cctv={cctv} />
    {children}
  </>
);
/** s3 table dressing in front of his stool (from the toast on) */
const Dressing: React.FC<{ f: number; toast: boolean; layer?: number; eaten?: number }> = ({ toast, layer, eaten = 0 }) => (
  <>
    {toast ? <ToastPlate p={PLATE_AT} yaw={0.2} bites={eaten} layer={layer} /> : null}
    {toast ? <Mug p={MUG_AT} layer={layer} /> : null}
    <Check p={CHECK_AT} yaw={0.15} layer={layer} />
  </>
);

// ---------------------------------------------------------------- s10 people
const WAIT_NIGHT: V3 = [HS[0], 0, -0.6];
/** B10a: holding the dollar in both hands at the chest, turning it a little; she looks off, remembering */
const waitRemember = (f: number): Wst => {
  const rem = ss(W.remembered - 6, W.remembered + 4, f);
  const turn = Math.sin((f - S10.a) / 14) * 0.02;
  return { pos: WAIT_NIGHT, rot: 8, pose: [{ pose: "stand" }, { pose: { spine: [6, 0, 0], neck: [4, 0, 0] } as PoseDef }],
    reachR: { hand: [-0.06 + turn, 1.1, 0.26], pole: [-0.8, -0.2, -0.3], rot: [-40, 30, 0] }, reachL: { hand: [0.12, 1.08, 0.26], pole: [0.8, -0.2, -0.3], rot: [-40, -30, 0] },
    ...swap(f, W.remembered - 2, "curious", "determined"), look: [lerp(0, 22, rem), lerp(-26, 6, rem), 0] };
};
const DET_AT: V3 = [HS[0] + 0.38, 0, 0.84];             // standing between two stools
/** B10b: she holds the dollar up to the detective; he leans in a little */
const SHOW = 1516;
const waitShow = (f: number): Wst => {
  const up = ss(SHOW - 8, SHOW + 4, f);
  return { pos: [HS[0] + 0.38, 0, -0.58], rot: 0, pose: [{ pose: "stand" }, { pose: { spine: [6 + 6 * up, 0, 0], neck: [2, 0, 0] } as PoseDef }],
    reachR: { hand: lerp3([-0.08, 1.1, 0.28], [-0.06, 1.36, 0.5], up), pole: [-0.8, -0.3, -0.3], rot: [lerp(-40, -100, up), 30, 0] }, reachL: { hand: [0.16, 1.02, 0.28], pole: [0.8, -0.2, -0.3], rot: [-70, -20, 0] },
    ...swap(f, SHOW + 2, "curious", "determined"), look: [0, lerp(-10, 6, up), 0] };
};
type Dst = { pos: V3; rot: number; pose: PoseInput; reachL?: IK; reachR?: IK; expr: ExprName; blink?: number; look: [number, number, number] };
const detListen = (f: number): Dst => {
  const lean = ss(SHOW, SHOW + 10, f);
  return { pos: DET_AT, rot: 0 + 180, pose: [{ pose: "stand" }, { pose: { spine: [4 + 10 * lean, 0, 0], neck: [6, 0, 0], shL: [8, 0, 10], elL: -60, shR: [8, 0, -10], elR: -60 } as PoseDef }],
    reachL: { hand: [0.14, 0.98, 0.18], pole: [0.8, -0.3, -0.3], rot: [-60, -20, 0] }, reachR: { hand: [-0.14, 0.98, 0.18], pole: [-0.8, -0.3, -0.3], rot: [-60, 20, 0] },
    ...swap(f, SHOW + 6, "neutral", "curious"), look: [0, lerp(-8, 4, lean), 0] };
};
/** B10c: the monitor swivels round (1552-1566); both lean in to watch */
const TURN = { a: 1552, b: 1566 };
const monYaw = (f: number) => 180 * ss(TURN.a, TURN.b, f);
const waitTurn = (f: number): Wst => {
  const pos: V3 = [DINER.monitor[0] - 0.35, 0, -0.62], rot = 0;
  const u = ss(TURN.a - 6, TURN.a, f) * (1 - ss(TURN.b + 2, TURN.b + 10, f));
  const mon = toP([DINER.monitor[0] - 0.14, DINER.monitor[1] + 0.24, DINER.monitor[2] - 0.02], pos, rot);
  return { pos, rot, pose: [{ pose: "stand" }, { pose: { spine: [10, 0, 0], neck: [6, 0, 0] } as PoseDef }],
    reachL: { hand: lerp3([0.12, 1.02, 0.28], mon, u), pole: [0.8, -0.2, -0.3], rot: [-40, -60, 0] }, reachR: { hand: [-0.14, 1.04, 0.3], pole: [-0.8, -0.2, -0.3], rot: [-70, 20, 0] },
    expr: "determined", look: [22, -22, 0] };
};
const detWatch = (f: number): Dst => {
  const lean = ss(TURN.b - 4, TURN.b + 14, f);
  return { pos: [DINER.monitor[0] - 0.36, 0, 0.95], rot: 180 - 12, pose: [{ pose: "stand" }, { pose: { pelvis: [6 * lean, 0, 0], spine: [6 + 18 * lean, 0, 0], neck: [8, 0, 0] } as PoseDef }],
    reachL: { hand: [0.2, 1.0, 0.3 + 0.1 * lean], pole: [0.8, -0.3, -0.3], rot: [-80, -10, 0] }, reachR: { hand: [-0.14, 1.0, 0.24], pole: [-0.8, -0.3, -0.3], rot: [-60, 20, 0] },
    ...swap(f, TURN.b + 18, "curious", "determined"), look: [-12, lerp(-10, -20, lean), 0] };
};
const Detective: React.FC<{ s: Dst; f: number }> = ({ s, f }) => (
  <You spec={DETECTIVE} pose={s.pose} t={f / 30} reachL={s.reachL} reachR={s.reachR} look={s.look} position={s.pos} rotationY={s.rot} scale={DETECTIVE.height}
    expr={s.expr} blink={s.blink} light={LIGHT} seed={23} />
);
/** the footage on the monitor (layer FOOT only): him on the stool laying the dollar (a replay of the s3 action) */
const Footage: React.FC<{ f: number }> = ({ f }) => {
  const ff = Math.max(PUT.take - 14, PUT.take + f - 1568);     // the recording plays his tip once the screen faces the detective: the bill lands at 1586 ("camera" 1583)
  const h = heroTip(ff);
  const bm = heroBill(h, ff);
  return (
    <>
      <You spec={HERO} pose={h.pose} t={ff / 30} reachL={h.reachL} reachR={h.reachR} look={h.look} position={HERO_AT} rotationY={HERO_ROT} expr={h.expr} light={LIGHT} seed={3} layer={FOOT} />
      <Dressing f={ff} toast layer={FOOT} eaten={1} />
      <Bill m={bm} layer={FOOT} />
    </>
  );
};

// ---------------------------------------------------------------- grades
const FLASH = { from: "interior" as const, to: "era70s" as const, t: 0.65 };

// ---------------------------------------------------------------- the shots
export function shotsB3(): Shot[] {
  const { b, c, d, e, end } = S3;
  const common = { look: "night" as const, ink: false, bloom: 0.75, grade: { from: "night" as const, to: "interior" as const, t: 0.55 } };
  return [
    {
      id: "B3b-diner", from: b, to: c, ...common, fov: 46,
      cam: [{ f: b, pos: dolly([-3.55, 1.6, 1.5], [-2.85, 1.52, 1.3], b - 10, c + 30), look: dolly([0.98, 1.25, -0.3], [1.02, 1.25, -0.32], b - 10, c + 30), fov: 46 }],
      dof: { blur: 5, focus: [HS[0], 1.3, HS[2]] },
      scene: ({ f }) => {
        const h = heroSit(f), w = waitWalk(f);
        return (
          <Diner f={f} hero={[HS[0], 1.3, HS[2]]}>
            <You spec={HERO} {...h} t={f / 30} position={HERO_AT} rotationY={HERO_ROT} light={LIGHT} seed={3} />
            <Waitress s={w} f={f} />
            <Dressing f={f} toast={false} />
          </Diner>
        );
      },
    },
    {
      id: "B3c-toast", from: c, to: d, ...common, fov: 44,
      cam: [{ f: c, pos: dolly([1.02, 1.34, -1.05], [1.06, 1.3, -0.86], c - 10, d + 20), look: dolly([1.15, 1.22, 0.7], [1.15, 1.2, 0.7], c - 10, d + 20), fov: 44 }],
      dof: { blur: 8, focus: [HS[0], 1.35, HS[2]] },
      scene: ({ f }) => {
        const h = heroOrder(f), w = waitOrder(f);
        const plateU = ss(TOAST_IN - 8, TOAST_IN, f);
        return (
          <Diner f={f} hero={[HS[0], 1.3, HS[2]]} keyFrom={[HS[0] + 0.9, DINER.pendY, -0.4]}>
            <You spec={HERO} {...h} t={f / 30} position={HERO_AT} rotationY={HERO_ROT} light={LIGHT} seed={3} />
            <Waitress s={w} f={f} />
            {plateU > 0 ? <ToastPlate p={lerp3([PLATE_AT[0] - 0.35, TOP, PLATE_AT[2] - 0.25], PLATE_AT, plateU)} yaw={0.2} /> : null}
            {plateU > 0.99 ? <Mug p={MUG_AT} /> : null}
            <Check p={CHECK_AT} yaw={0.15} />
          </Diner>
        );
      },
    },
    {
      id: "B3d-dollar", from: d, to: e, ...common, fov: 42,
      // insert from the staff side: the check fills the frame, his hand comes in and lays ONE bill on it (reads "1")
      cam: [{ f: d, pos: dolly([1.45, 1.54, -0.56], [1.44, 1.5, -0.46], d - 14, e + 30), look: dolly([1.4, 1.07, 0.2], [1.4, 1.07, 0.19], d - 14, e + 30), fov: 42 }],
      dof: { blur: 7, focus: [BILL_ON_CHECK[0], TOP, BILL_ON_CHECK[2]] },
      scene: ({ f }) => {
        const h = heroTip(f);
        return (
          <Diner f={f} hero={[HS[0], 1.3, HS[2]]} keyFrom={[HS[0] + 0.9, DINER.pendY, -0.4]}>
            <You spec={HERO} pose={h.pose} reachL={h.reachL} reachR={h.reachR} expr={h.expr} blink={h.blink} look={h.look} t={f / 30} position={HERO_AT} rotationY={HERO_ROT} light={LIGHT} seed={3} />
            <Dressing f={f} toast eaten={1} />
            <Bill m={heroBill(h, f)} />
          </Diner>
        );
      },
    },
    {
      id: "B3e-stare", from: e, to: end, ...common, fov: 44,
      // from the customer side just right of his stool: her face, and the little camera on the wall over her shoulder
      cam: [{ f: e, pos: dolly([1.78, 1.52, 1.62], [1.7, 1.54, 1.32], e - 10, end + 22), look: dolly([1.59, 1.45, -0.9], [1.59, 1.47, -0.9], e - 10, end + 22), fov: 48 }],
      dof: { blur: 7, focus: [HS[0] + 0.5, 1.5, -0.62] },
      scene: ({ f }) => (
        <Diner f={f} hero={[HS[0] + 0.5, 1.5, -0.62]} keyFrom={[DINER.pendants[3], DINER.pendY, 0.4]}>
          <Waitress s={waitStare(f)} f={f} />
          <Dressing f={f} toast eaten={1} />
          <Bill m={billFlat(BILL_ON_CHECK, BILL_YAW)} />
        </Diner>
      ),
    },
  ];
}

export function shotsB10(): Shot[] {
  const { a, b, c, end } = S10;
  const common = { look: "night" as const, ink: false, bloom: 0.8, grade: FLASH };
  return [
    {
      id: "B10a-remember", from: a, to: b, xfade: 12, ...common, fov: 42,
      cam: [{ f: a, pos: dolly([1.32, 1.52, 2.45], [1.22, 1.5, 1.55], a - 12, b + 8), look: dolly([1.15, 1.18, -0.6], [1.15, 1.2, -0.6], a - 12, b + 8), fov: 42 }],
      dof: { blur: (f) => 4 + 5 * ss(a, b, f), focus: [WAIT_NIGHT[0], 1.5, WAIT_NIGHT[2]] },
      scene: ({ f }) => {
        const pol = ss(1440, 1452, f);
        return (
          <Diner f={f} hero={[WAIT_NIGHT[0], 1.5, WAIT_NIGHT[2]]} police={pol}>
            <Waitress s={waitRemember(f)} f={f} bill={(m) => billFacing(m.haR, 0.35, 0.1)} />
          </Diner>
        );
      },
    },
    {
      id: "B10b-show", from: b, to: c, ...common, fov: 42,
      // past the detective's shoulder (customer side): she holds the dollar up to him, facing us
      cam: [{ f: b, pos: dolly([2.5, 1.62, 2.0], [2.42, 1.58, 1.72], b - 10, c + 20), look: dolly([1.23, 1.4, -0.49], [1.25, 1.42, -0.49], b - 10, c + 20), fov: 44 }],
      dof: { blur: 6, focus: [HS[0] + 0.38, 1.5, 0.13] },
      scene: ({ f }) => (
        <Diner f={f} hero={[HS[0] + 0.38, 1.5, 0.13]} police={1}>
          <Waitress s={waitShow(f)} f={f} bill={(m) => billFacing(m.haR, 0.1, 0)} />
          <Detective s={detListen(f)} f={f} />
        </Diner>
      ),
    },
    {
      id: "B10c-footage", from: c, to: end, ...common, fov: 40,
      // past the detective's shoulder (he is in the left of frame), pushing in until the screen nearly fills the frame
      cam: [
        { f: c, pos: dolly([3.02, 1.9, 2.9], [2.78, 1.66, 1.3], c, end + 4), look: dolly([2.45, 1.3, -0.12], [2.45, 1.3, -0.12], c, end + 4), fov: 30 },
      ],
      dof: { blur: (f) => 5 + 6 * ss(1570, end, f), focus: [DINER.monitor[0], DINER.monitor[1] + 0.24, DINER.monitor[2] + 0.06] },
      scene: ({ f }) => (
        <Diner f={f} hero={[DINER.monitor[0] - 0.3, 1.4, 0.2]} police={1} monitorYaw={monYaw(f)} cctv>
          <Waitress s={waitTurn(f)} f={f} />
          <Detective s={detWatch(f)} f={f} />
          <Footage f={f} />
        </Diner>
      ),
    },
  ];
}

export function shotsB11a(): Shot[] {
  const { a, end } = S11;
  const pin = DINER.pin;
  const BILL_PIN: V3 = [pin[0], pin[1], pin[2] + 0.004];
  return [
    {
      id: "B11a-wall", from: a, to: end, xfade: 12, look: "night", ink: false, bloom: 0.8, grade: FLASH, fov: 40,
      // close on the pinned bill (about half the frame width), two framed first dollars beside it; slow push in
      cam: [{ f: a, pos: dolly([-1.98, 1.67, -1.44], [-2.0, 1.66, -1.6], a - 12, end + 6), look: dolly([-2.06, 1.64, -2.3], [-2.06, 1.64, -2.3], a - 12, end + 6), fov: 40 }],
      dof: { blur: 7, focus: [pin[0], pin[1], pin[2]] },
      scene: ({ f }) => {
        return (
          <Diner f={f} hero={[pin[0] + 0.4, 1.5, -1.6]} keyFrom={[DINER.neon.x, DINER.neon.y, -1.6]}>
            <group matrixAutoUpdate={false} matrix={new THREE.Matrix4().compose(new THREE.Vector3(...BILL_PIN), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.12)), new THREE.Vector3(1, 1, 1))}>
              <DollarBill crumple={0.4} seed={4} />
            </group>
            <PushPin p={[pin[0] + 0.05, pin[1] + 0.012, pin[2] + 0.008]} />
          </Diner>
        );
      },
    },
  ];
}
void D2R; void NOINK; void W;
