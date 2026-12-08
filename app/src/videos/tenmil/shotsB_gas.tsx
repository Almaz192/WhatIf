// What If 04 "Ten Million", v4 ending (owner 2026-12-07): the ten-dollar bill at the gas station, agent B.
// s3 (after the B3a mirror): "...and at the gas station, you pay with just one ten-dollar bill from the bags."
//  G3a [468, 506)  night, the station from the shop corner: his old car at the pump (the display rolls up and stops at
//                  10.00), he pushes the car door shut and walks warily to the night cashier window.     "gas station" 487
//  G3b [506, 542)  inside, behind the counter: he steps up to the window, takes ONE ten from his jacket and slides it
//                  through the steel tray under the glass; a tense glance up at the security camera (red LED) above
//                  the till.                                                                       "pay" 518, "one" 536
//  G3c [542, 572)  close on the tray from inside: the ten ("10") lies under the glass; the cashier's fingers draw it in.
//                                                                                         "ten-dollar bill" 548-558
//  G3d [572, 599)  the till: the drawer slides out, the cashier lays the ten in the tens slot, the drawer shuts; the
//                  camera with its red light right above; him outside the glass, waiting.      "bags" 583 (s4 xfades in)
// s10 [1482, 1744) "Because the bank had the number of every bill in that truck, and when the gas station took your ten
//                  to the bank, the police checked its camera... and saw your face." Flashback grade (cooler, vignette).
//  G10a [1482, 1524) the bank's back room, front view across the table: a worker takes the gas station's bills from
//                  their deposit bag and feeds them into a counting machine; it starts riffling.        "bank" 1500
//  G10b [1524, 1600) from the side: the monitor's list of serial numbers (a truck pictogram in its header) scrolls; the
//                  machine riffles in front.                                       "every bill" 1529, "truck" 1562
//  G10c [1600, 1650) her side, wider: at "your ten" the machine stops dead, one ten pops up out of the top slot, its lamp
//                  turns red and that row on the monitor turns red; she gasps and turns to the screen.  "ten" 1618
//  G10d [1650, 1700) the gas station at night, from over the counter: a detective (plain clothes) and the cashier watch
//                  the counter monitor; on it, the security footage of him paying.  "police" 1656, "camera" 1682
//  G10e [1700, 1744) push in to the monitor: the footage freezes (pause bars) on his glance up and blows up onto his
//                  face.                                                                 "saw" 1706, "your face" 1722
// s11a [1744, 1800) "Ten million dollars..." the detective's desk: the ten sealed in an EVIDENCE bag next to a print of
//                  his face from the camera; a slow push in under the green desk lamp.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly } from "../../engine/camera";
import { You, youMats, YOU, YouSpec } from "../../cast/You";
import type { PoseDef, PoseInput, IK } from "../../cast/rig";
import { WALK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { mixHex } from "../../cast/toon";
import { GasSet, GasLights, GAS, PAD, FOOT, monitorScreen } from "../../world/ten/gas";
import { BackRoom, BackRoomLights, CountingMachine, SerialMonitor, DepositBag, SmallStack, BR, MACHINE } from "../../world/ten/backroom";
import { DeskSet, DeskLights, EvidenceBag, FacePrint, EV } from "../../world/ten/evidence";
import { TenBill, BILL } from "../../world/ten/money";
import { heroAt } from "./hero";
import { toP, swap } from "./shotsB_motel";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** easing with a steady middle: smooth ramps over the first and last `r` of the move (peak speed 1/(1-r) x mean) */
const cruise = (r: number) => (u: number) => {
  const x = clamp01(u), v = 1 / (1 - r);
  return x < r ? 0.5 * v * x * x / r : x > 1 - r ? 1 - 0.5 * v * (1 - x) * (1 - x) / r : v * (x - r / 2);
};

/** shot boundaries (v4 frames; the gas station starts 12 frames after "jacket", where the B3a mirror ends) */
export const GAS_START = W.jacket + 12;
export const G3 = { a: GAS_START, b: 506, c: 542, d: 572, end: SEG.s4 };
export const G10 = { a: SEG.s10, b: 1524, c: 1600, d: 1650, e: 1700, end: SEG.s11a };
export const G11 = { a: SEG.s11a, end: SEG.s11b };

const HERO = heroAt(0);
const LIGHT = { gain: 0.95, tint: 0.4 };
const FLASH = { from: "night" as const, to: "bank" as const, t: 0.25 };
const FLASH_BANK = { from: "bank" as const, to: "night" as const, t: 0.3 };

// ---------------------------------------------------------------- people
const base = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, hairDots: mixHex(o.hair ?? YOU.hair, "#120a06", 0.45), ...o });
/** the night cashier: a young guy, curly dark hair, a teal work polo with a cream collar (no name, no logo) */
export const CASHIER: YouSpec = base({ skin: "#c98c5d", hair: "#1d1512", hairStyle: "curly", top: "tee", hoodie: "#2f8a83", top2: "#f3ead8",
  jeans: "#2f3442", shoe: "#2b1e18", sole: "#3a2a22", accent: "#dda13a", build: 0.98, height: 1.0 });
/** the bank worker: brown bun, glasses, an olive cardigan over a cream blouse, a grey skirt */
export const BANKER: YouSpec = base({ skin: "#eab894", hair: "#5a3626", hairStyle: "bun", lashes: true, glasses: "#3a2a22", top: "jacket", hoodie: "#7a8a52",
  top2: "#f4efe2", bottom: "skirt", jeans: "#5c5a62", legs: "#d8a07a", shoe: "#2b1e18", sole: "#3a2a22", accent: "#a8432e", build: 0.95, height: 0.97 });
/** the detective (plain clothes): a beige trench coat over a white shirt, dark trousers, greying hair, glasses, no badge */
export const DETECTIVE: YouSpec = base({ skin: "#d8a07a", hair: "#6a6058", hairStyle: "short", glasses: "#2b1e18", top: "jacket", hoodie: "#b49a6c",
  top2: "#f1efe8", jeans: "#3c3f48", shoe: "#3a2a22", sole: "#2a1e18", accent: "#6e4430", build: 1.08, height: 1.03, stubble: 0.2 });

type St = { pos: V3; rot: number; pose: PoseInput; reachL?: IK; reachR?: IK; expr: ExprName; blink?: number; look: [number, number, number] };
const ikW = (w: V3, pos: V3, rot: number, side: 1 | -1, r: V3 = [-80, 0, side * 10], pole?: V3): IK => ({ hand: toP(w, pos, rot), pole: pole ?? [side * 0.9, 0.1, -0.3], rot: r });
const handPos = (s: St, side: 1 | -1, f: number, scale = 1) => {
  const m = youMats({ pose: s.pose, t: f / 30, reachL: s.reachL, reachR: s.reachR, look: s.look, position: s.pos, rotationY: s.rot, scale });
  return new THREE.Vector3().setFromMatrixPosition(side > 0 ? m.haL : m.haR);
};
const flatM = (p: V3, yaw: number, tilt = 0) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0, "YXZ")), new THREE.Vector3(1, 1, 1));

// ---------------------------------------------------------------- the hero at the station (s3 + the recorded footage)
const P0: V3 = [-0.42, PAD, 0.12];                         // by the driver's door
const P1: V3 = GAS.customer;                              // at the cashier window
const WALK_A = 452, WALK_DIST = Math.hypot(P1[0] - P0[0], P1[2] - P0[2]), WALK_B = WALK_A + Math.round((WALK_DIST / WALK.speed) * 30) + 6;
const WALK_ROT = Math.atan2(P1[0] - P0[0], P1[2] - P0[2]) / D2R;
const TR = GAS.tray;
const TRAY_C: V3 = [(TR.x0 + TR.x1) / 2, TR.y, 0];
/** bill on the tray: slid (0 = put down at the outer end, 1 = pushed under the glass), then drawn in by the cashier */
const BILL_OUT: V3 = [TRAY_C[0] + 0.02, TR.y + 0.002, -1.86], BILL_IN: V3 = [TRAY_C[0] + 0.02, TR.y + 0.002, -2.13], BILL_PULL: V3 = [TRAY_C[0] - 0.02, TR.y + 0.002, -2.3];
const BILL_YAW = Math.PI;                                  // reads upright for the cashier (the inside G3b/G3c views)
const PAY = { pocket: W.pay - 10, over: W.pay, down: W.pay + 6, push: W.pay + 16, back: W.pay + 24 };
const GLANCE = { a: 524, b: 540 };                         // a tense glance up at the security camera (the footage freezes on it)
const DOOR_SHUT = { a: GAS_START - 2, b: GAS_START + 7 };  // the driver's door swings shut (car-door sound ~ the end)
type HeroS = St & { bill: THREE.Matrix4 | null };
/** the hero at frame ff of the s3 timeline (also used for the recorded footage) */
export function heroGas(ff: number): HeroS {
  const u = ss(WALK_A, WALK_B, ff);
  const lin = clamp01((ff - WALK_A) / (WALK_B - WALK_A));
  const walkU = lerp(lin, u, 0.5);
  const pos = lerp3(P0, P1, walkU);
  const walking = ff < WALK_B - 4;
  const rot = lerp(WALK_ROT, 180, ss(WALK_B - 16, WALK_B + 2, ff));
  const dist = walkU * WALK_DIST;
  const stand = ss(WALK_B - 10, WALK_B, ff);
  const pose: PoseInput = walking || stand < 1 ? [{ pose: "walk", t: dist / WALK.speed }, { pose: "stand", w: stand }] : [{ pose: "stand" }, { pose: { spine: [4, 0, 0], neck: [6, 0, 0] } as PoseDef, w: 1 }];
  // the pay: right hand into the jacket pocket, out with the ten, down onto the tray, push it under the glass, back
  const pk = ss(PAY.pocket - 6, PAY.pocket, ff), over = ss(PAY.pocket + 2, PAY.over, ff), down = ss(PAY.over, PAY.down, ff), push = ss(PAY.down + 1, PAY.push, ff), back = ss(PAY.push + 2, PAY.back, ff);
  const pocket: V3 = [pos[0] + 0.19, 0.98, pos[2] - 0.04];
  const wOver: V3 = [BILL_OUT[0], TR.y + 0.14, BILL_OUT[2] + 0.12], wOut: V3 = [BILL_OUT[0], TR.y + 0.07, BILL_OUT[2] + 0.1], wIn: V3 = [BILL_IN[0], TR.y + 0.07, BILL_IN[2] + 0.11];
  const rest: V3 = [pos[0] + 0.2, 0.86, pos[2] - 0.06];
  let reachR: IK | undefined;
  if (ff >= PAY.pocket - 6 && ff < PAY.back + 2) {
    let w: V3;
    if (ff < PAY.pocket) w = lerp3(rest, pocket, pk);
    else if (ff < PAY.over) w = lerp3(pocket, wOver, over);
    else if (ff < PAY.down) w = lerp3(wOver, wOut, down);
    else if (ff < PAY.push + 1) w = lerp3(wOut, wIn, push);
    else w = lerp3(wIn, rest, back);
    reachR = ikW(w, pos, rot, -1, [-95, 0, -8], [-0.9, -0.1, -0.2]);
  }
  // the door push: the left hand swings back toward the car door as he leaves it
  const dp = ss(DOOR_SHUT.a - 6, DOOR_SHUT.a, ff) * (1 - ss(DOOR_SHUT.b - 2, DOOR_SHUT.b + 6, ff));
  const reachL: IK | undefined = dp > 0.01 ? { hand: lerp3([0.22, 0.86, 0.05], [0.42, 1.0, -0.22], dp), pole: [0.9, 0.1, 0.3], rot: [-40, 0, 30] } : undefined;
  const g = ss(GLANCE.a - 4, GLANCE.a + 4, ff) * (1 - ss(GLANCE.b - 4, GLANCE.b + 4, ff));
  const scan = Math.sin((ff - WALK_A) / 9) * (1 - stand);
  const look: [number, number, number] = [lerp(26 * scan, -22, g), lerp(-4 - 18 * ss(PAY.pocket, PAY.down, ff) * (1 - back), 24, g), 0];
  const e = ff < GLANCE.a ? swap(ff, WALK_A + 8, "tense", "wary") : swap(ff, GLANCE.a + 2, "wary", "grim");
  const s: St = { pos, rot, pose, reachR, reachL, ...e, look };
  // the ten: in the hand from the pocket to the push, then lying on the tray
  let bill: THREE.Matrix4 | null = null;
  if (ff >= PAY.pocket && ff < PAY.push) {
    const h = handPos(s, -1, ff);
    const onTray = ss(PAY.over + 2, PAY.down, ff);
    bill = flatM([h.x, lerp(h.y - 0.035, TR.y + 0.002, onTray), lerp(h.z - 0.05, h.z - 0.115, onTray)], BILL_YAW, lerp(0.5, 0, onTray));
  } else if (ff >= PAY.push) bill = flatM(BILL_IN, BILL_YAW);
  return { ...s, bill };
}
const Hero: React.FC<{ h: HeroS; f: number; layer?: number }> = ({ h, f, layer }) => (
  <You spec={HERO} pose={h.pose} reachL={h.reachL} reachR={h.reachR} expr={h.expr} blink={h.blink} look={h.look} t={f / 30} position={h.pos} rotationY={h.rot} light={LIGHT} seed={3} layer={layer} />
);
const Ten: React.FC<{ m: THREE.Matrix4 | null; layer?: number }> = ({ m, layer }) => (m ? <TenBill matrix={m} crumple={0.12} seed={5} layer={layer} /> : null);

// ---------------------------------------------------------------- the cashier
const TAKE = { reach: 546, grab: 552, pull: 560, lift: 568 };
const DROP = { open: 575, over: 580, lay: 586, shut: 590 };
/** behind the counter: watches him, then draws the ten in (s3 G3b / G3c) */
function cashierPose(f: number): St {
  const pos = GAS.cashier, rot = 24;                       // beside the window, turned toward the tray; takes it with the LEFT hand
  const r = ss(TAKE.reach - 6, TAKE.grab, f), pull = ss(TAKE.grab + 1, TAKE.pull, f), lift = ss(TAKE.pull + 1, TAKE.lift, f);
  const lean = Math.max(r * (1 - lift * 0.8), 0.15);
  const grab: V3 = [BILL_IN[0] + 0.0, TR.y + 0.06, BILL_IN[2] - 0.1], pulled: V3 = [BILL_PULL[0], TR.y + 0.07, BILL_PULL[2] - 0.08], held: V3 = [pos[0] + 0.25, 1.12, pos[2] + 0.3];
  const restL: V3 = [pos[0] + 0.2, 0.99, pos[2] + 0.3];
  let w = lerp3(restL, grab, r);
  if (f >= TAKE.grab) w = lerp3(grab, pulled, pull);
  if (f >= TAKE.pull) w = lerp3(pulled, held, lift);
  return { pos, rot, pose: [{ pose: "stand" }, { pose: { spine: [6 + 30 * lean, 0, 0], neck: [4 - 8 * lean, 0, 0], pelvis: [10 * lean, 0, 0] } as PoseDef }],
    reachL: ikW(w, pos, rot, 1, [-90, 0, 10], [0.9, -0.2, -0.3]), reachR: ikW([pos[0] - 0.14, 0.99, pos[2] + 0.28], pos, rot, -1, [-80, 0, -10]),
    ...swap(f, 530, "neutral", "curious"), look: [-14, lerp(-6, -26, r * (1 - lift)), 0] };
}

export function cashierWin(f: number): St & { bill: THREE.Matrix4 | null } {
  const s = cashierPose(f);
  let bill: THREE.Matrix4 | null = null;
  if (f >= TAKE.grab) {
    // the bill keeps its offset from the fingers at the grab moment (no snap), lifts off the tray after the pull
    const h = handPos(s, 1, f), h0 = handPos(cashierPose(TAKE.grab), 1, TAKE.grab);
    const air = ss(TAKE.pull, TAKE.lift, f);
    const off = new THREE.Vector3(BILL_IN[0] - h0.x, 0, BILL_IN[2] - h0.z).multiplyScalar(1 - air);
    bill = flatM([h.x + off.x, Math.max(TR.y + 0.002, lerp(TR.y + 0.002, h.y - 0.04, air)), h.z + off.z + 0.06 * air], BILL_YAW, -0.4 * air);
  }
  return { ...s, bill };
}
const TILL_STAND: V3 = [1.62, PAD, -2.78];
const SLOT: V3 = [GAS.till[0] - 0.04, GAS.till[1] + 0.058, GAS.till[2] - 0.02 - 0.26 + 0.06];
const drawerAt = (f: number) => ss(DROP.open - 4, DROP.open + 3, f) * (1 - ss(DROP.shut, DROP.shut + 5, f));
/** at the till: opens the drawer, lays the ten in the tens slot, shuts it (s3 G3d) */
export function cashierTill(f: number): St & { bill: THREE.Matrix4 | null } {
  const pos = TILL_STAND, rot = 22;
  const o = ss(DROP.open - 6, DROP.open, f), ov = ss(DROP.open, DROP.over, f), ly = ss(DROP.over, DROP.lay, f), bk = ss(DROP.lay + 1, DROP.shut + 4, f);
  const d = drawerAt(f);
  const slot: V3 = [SLOT[0], SLOT[1], SLOT[2] + 0.26 * (1 - Math.max(d, f < DROP.lay ? 1 : d))];
  const held: V3 = [pos[0] + 0.12, 1.14, pos[2] + 0.3], over: V3 = [SLOT[0], SLOT[1] + 0.12, SLOT[2] - 0.02], lay: V3 = [SLOT[0], SLOT[1] + 0.06, SLOT[2] - 0.02];
  let w = lerp3(held, over, ov);
  if (f >= DROP.over) w = lerp3(over, lay, ly);
  if (f >= DROP.lay) w = lerp3(lay, [pos[0] + 0.15, 1.0, pos[2] + 0.3], bk);
  // the left hand pushes the drawer shut
  const push = ss(DROP.shut - 5, DROP.shut, f) * (1 - ss(DROP.shut + 6, DROP.shut + 12, f));
  const front: V3 = [GAS.till[0] - 0.1, GAS.till[1] + 0.05, GAS.till[2] - 0.24 - 0.26 * d];
  const s: St = { pos, rot, pose: [{ pose: "stand" }, { pose: { spine: [10, 0, 0], neck: [2, 0, 0] } as PoseDef }],
    reachR: ikW(w, pos, rot, -1, [-90, 0, -10], [-0.9, -0.2, -0.3]),
    reachL: ikW(lerp3([pos[0] + 0.12, 0.98, pos[2] + 0.28], front, push), pos, rot, 1, [-80, 0, 10]),
    ...swap(f, DROP.lay + 4, "neutral", "curious"), look: [lerp(-10, 18, ss(DROP.lay + 2, DROP.lay + 10, f)), lerp(-18, -4, ss(DROP.lay + 2, DROP.lay + 10, f)), 0] };
  void o;
  let bill: THREE.Matrix4 | null;
  if (f < DROP.lay) { const h = handPos(s, -1, f); bill = flatM([h.x, h.y - 0.04, h.z + 0.07], BILL_YAW + Math.PI / 2 * ly, -0.3 * (1 - ly)); }
  else bill = flatM([slot[0], SLOT[1] + 0.003, SLOT[2] - 0.26 * d + 0.26], Math.PI / 2 + BILL_YAW);
  return { ...s, bill };
}
const Cashier: React.FC<{ s: St; f: number }> = ({ s, f }) => (
  <You spec={CASHIER} pose={s.pose} reachL={s.reachL} reachR={s.reachR} look={s.look} position={s.pos} rotationY={s.rot} scale={CASHIER.height} expr={s.expr} blink={s.blink} light={LIGHT} seed={31} />
);

// ---------------------------------------------------------------- the bank worker (s10)
const LOAD = { reach: 1486, grab: 1492, hop: 1500, start: 1502 };
const STOP = W.yourTen;                      // the machine stops on his ten
const runAt = (f: number) => 0.85 * clamp01((f - LOAD.start) / (STOP - LOAD.start));
const machineState = (f: number) => ({ run: runAt(f), riffle: f >= LOAD.start && f < STOP, stop: ss(STOP, STOP + 6, f), count: Math.max(0, Math.floor(f >= STOP ? (STOP - LOAD.start) * 0.9 : (f - LOAD.start) * 0.9)) });
const HOPPER: V3 = [BR.machine[0], BR.top + MACHINE.h + 0.06, BR.machine[2] + MACHINE.d / 2 - 0.09];
export function bankerAt(f: number): St & { stack: V3 | null } {
  const pos = BR.worker, rot = 26 * ss(STOP + 5, STOP + 20, f);   // after the stop she turns to the monitor (her left)
  const r = ss(LOAD.reach - 6, LOAD.grab, f), hop = ss(LOAD.grab + 1, LOAD.hop, f), bk = ss(LOAD.hop + 2, LOAD.hop + 12, f);
  const bag: V3 = [BR.bag[0], BR.top + 0.07, BR.bag[2] + 0.0], hopW: V3 = [HOPPER[0] + 0.04, HOPPER[1] + 0.07, HOPPER[2] - 0.08];
  const restL: V3 = [pos[0] + 0.24, BR.top + 0.05, pos[2] + 0.36], restR: V3 = [pos[0] - 0.24, BR.top + 0.05, pos[2] + 0.36];
  let wl = lerp3(restL, bag, r);
  if (f >= LOAD.grab) wl = lerp3(bag, hopW, hop);
  if (f >= LOAD.hop) wl = lerp3(hopW, restL, bk);
  const stopped = ss(STOP + 2, STOP + 8, f);
  const toMon = ss(STOP + 6, STOP + 16, f);
  const lean = 0.5 * r * (1 - bk) + 0.4 * stopped;
  const s: St = { pos, rot, pose: [{ pose: "stand" }, { pose: { spine: [8 + 14 * lean, 0, 0], neck: [6, 0, 0], pelvis: [4 * lean, 0, 0] } as PoseDef }],
    reachL: ikW(wl, pos, rot, 1, [-80, 0, 10]), reachR: ikW(restR, pos, rot, -1, [-80, 0, -10]),
    ...(f < STOP + 2 ? swap(f, LOAD.start + 10, "neutral", "curious") : swap(f, STOP + 3, "curious", "gasp")),
    look: [lerp(lerp(8, -6, r), 22, toMon) + (f > LOAD.start + 20 && f < STOP ? 14 * Math.sin((f - LOAD.start) / 30) : 0), lerp(-22, -12, toMon), 0] };
  const stack = f >= LOAD.reach && f < LOAD.hop + 1 && r > 0.95 ? (() => { const h = handPos(s, 1, f, BANKER.height); return [h.x, h.y - 0.06, h.z + 0.04] as V3; })() : null;
  if (s.expr === "gasp" && f > STOP + 18) s.expr = "determined";
  return { ...s, stack };
}
const Banker: React.FC<{ s: St; f: number }> = ({ s, f }) => (
  <You spec={BANKER} pose={s.pose} reachL={s.reachL} reachR={s.reachR} look={s.look} position={s.pos} rotationY={s.rot} scale={BANKER.height} expr={s.expr} blink={s.blink} light={LIGHT} seed={41} />
);
const Bank: React.FC<{ f: number; hero: V3; children?: React.ReactNode }> = ({ f, hero, children }) => {
  const m = machineState(f), b = bankerAt(f);
  const scroll = f < STOP ? Math.max(0, (f - LOAD.start) * 0.16) : (STOP - LOAD.start) * 0.16;
  return (
    <>
      <BackRoomLights hero={hero} />
      <BackRoom />
      <CountingMachine f={f} run={m.riffle || m.stop > 0 ? m.run : 0} riffle={m.riffle} stop={m.stop} count={m.count} />
      <SerialMonitor scroll={scroll} alert={ss(STOP + 1, STOP + 5, f)} />
      <DepositBag left={f >= LOAD.grab ? 2 : 3} />
      {b.stack ? <SmallStack p={b.stack} h={0.011} band /> : null}
      <Banker s={b} f={f} />
      {children}
    </>
  );
};

// ---------------------------------------------------------------- s10 at the gas station: the detective + the cashier at the monitor
const MON = GAS.monitor;
const DET_AT: V3 = [MON[0] + 0.42, PAD, -2.86], CASH_AT: V3 = [MON[0] - 0.5, PAD, -2.84];
function detWatch(f: number): St {
  const lean = ss(G10.d + 4, G10.d + 20, f) * 0.6 + ss(W.saw - 12, W.saw + 22, f) * 0.25;   // v5: the lean-in smaller and slower (G10e: his head is near the lens)
  return { pos: DET_AT, rot: -28, pose: [{ pose: "stand" }, { pose: { pelvis: [4 * lean, 0, 0], spine: [6 + 16 * lean, 0, 0], neck: [6, 0, 0] } as PoseDef }],
    reachL: ikW([DET_AT[0] - 0.1, GAS.counter.top + 0.04, -2.5], DET_AT, -28, 1, [-80, 0, 10]), reachR: ikW([DET_AT[0] + 0.12, 1.0, DET_AT[2] + 0.18], DET_AT, -28, -1, [-60, 20, 0]),
    ...(f < W.saw ? swap(f, W.checked, "neutral", "curious") : swap(f, W.saw + 4, "curious", "determined")), look: [-8, lerp(-22, -26, lean), 0] };
}
function cashWatch(f: number): St {
  const pt = ss(W.camera2 - 8, W.camera2, f) * (1 - ss(W.camera2 + 14, W.camera2 + 24, f));
  const scr = monitorScreen();
  return { pos: CASH_AT, rot: 26, pose: [{ pose: "stand" }, { pose: { spine: [10, 0, 0], neck: [6, 0, 0] } as PoseDef }],
    reachR: ikW(lerp3([CASH_AT[0] + 0.1, GAS.counter.top + 0.04, -2.48], [scr[0] - 0.06, scr[1] + 0.02, scr[2] - 0.09], pt), CASH_AT, 26, -1, [-60, 0, -20]),
    reachL: ikW([CASH_AT[0] - 0.14, 1.0, CASH_AT[2] + 0.2], CASH_AT, 26, 1, [-60, -20, 0]),
    ...swap(f, W.camera2 - 10, "neutral", "curious"), look: [10, -24, 0] };
}
const Detective: React.FC<{ s: St; f: number }> = ({ s, f }) => (
  <You spec={DETECTIVE} pose={s.pose} reachL={s.reachL} reachR={s.reachR} look={s.look} position={s.pos} rotationY={s.rot} scale={DETECTIVE.height} expr={s.expr} blink={s.blink} light={LIGHT} seed={23} />
);
/** the recorded footage: the s3 hero action replayed on FOOT (only the security camera sees it) */
const FREEZE = W.saw - 1;
const footFrame = (f: number) => (f < G10.e ? 478 + (f - G10.d) : Math.min(GLANCE.a + 9, 528 + (f - G10.e)));
const Footage: React.FC<{ f: number }> = ({ f }) => {
  const ff = f >= FREEZE ? footFrame(FREEZE) : footFrame(f);
  const h = heroGas(ff);
  return (<><Hero h={h} f={ff} layer={FOOT} /><Ten m={h.bill} layer={FOOT} /></>);
};

// ---------------------------------------------------------------- the scene wrapper
const Station: React.FC<{ f: number; hero: V3; keyFrom?: V3; inside?: boolean; drawer?: number; pump?: number; carDoor?: number; freeze?: number; zoom?: number; car?: boolean; children?: React.ReactNode }> =
  ({ f, hero, keyFrom, inside, drawer = 0, pump = 10, carDoor = 0, freeze = 0, zoom = 0, car = true, children }) => (
    <>
      <GasLights hero={hero} keyFrom={keyFrom} inside={inside} />
      <GasSet f={f} drawer={drawer} pump={pump} carDoor={carDoor} freeze={freeze} zoom={zoom} car={car} />
      {children}
    </>
  );
const pumpAt = (f: number) => Math.round(lerp(9.58, 10, ss(GAS_START - 4, GAS_START + 14, f)) * 100) / 100;
const doorAt = (f: number) => 0.7 * (1 - ss(DOOR_SHUT.a, DOOR_SHUT.b, f));
const INSIDE_KEY: V3 = [1.4, GAS.shop.h - 0.1, -3.3];

// ---------------------------------------------------------------- the shots
export function shotsBGas(): Shot[] {
  const s3 = { look: "night" as const, ink: false, bloom: 0.8 };
  const s10g = { look: "night" as const, ink: false, bloom: 0.8, grade: FLASH };
  const s10b = { look: "bank" as const, ink: false, bloom: 0.6, grade: FLASH_BANK };
  return [
    // ------------------------------------------------ s3: the gas station
    {
      id: "G3a-station", from: G3.a, to: G3.b, xfade: 10, ...s3, fov: 50,
      cam: [{ f: G3.a, pos: dolly([5.7, 1.7, 1.7], [5.3, 1.65, 1.2], G3.a - 10, G3.b + 16), look: dolly([0.0, 0.95, -0.2], [0.6, 0.95, -1.0], G3.a - 10, G3.b + 16), fov: 50 }],
      dof: { blur: 4, focus: (f) => { const h = heroGas(f); return [h.pos[0], 1.5, h.pos[2]]; } },
      scene: ({ f }) => {
        const h = heroGas(f);
        return (
          <Station f={f} hero={[h.pos[0], 1.2, h.pos[2]]} pump={pumpAt(f)} carDoor={doorAt(f)}>
            <Hero h={h} f={f} />
          </Station>
        );
      },
    },
    {
      id: "G3b-pay", from: G3.b, to: G3.c, ...s3, fov: 48,
      // inside, behind the counter beside the cashier: him through the glass, the tray low, the camera above the till
      cam: [{ f: G3.b, pos: dolly([1.6, 1.14, -3.6], [1.52, 1.12, -3.42], G3.b - 10, G3.c + 20), look: dolly([1.2, 1.32, -1.6], [1.18, 1.3, -1.62], G3.b - 10, G3.c + 20), fov: 46 }],
      dof: { blur: 5, focus: [P1[0], 1.5, P1[2]] },
      scene: ({ f }) => {
        const h = heroGas(f), c = cashierWin(f);
        return (
          <Station f={f} hero={[P1[0], 1.4, P1[2]]} keyFrom={INSIDE_KEY}>
            <Hero h={h} f={f} />
            <Ten m={h.bill} />
            <Cashier s={c} f={f} />
          </Station>
        );
      },
    },
    {
      id: "G3c-ten", from: G3.c, to: G3.d, ...s3, fov: 38,
      // close on the tray from inside: the "10" reads upright; the cashier's fingers come in and draw it away
      cam: [{ f: G3.c, pos: dolly([1.7, 1.34, -2.92], [1.62, 1.3, -2.84], G3.c - 10, G3.d + 20), look: dolly([1.2, 0.98, -2.1], [1.18, 0.99, -2.16], G3.c - 10, G3.d + 20), fov: 40 }],
      dof: { blur: 7, focus: [BILL_IN[0], TR.y, -2.12] },
      scene: ({ f }) => {
        const h = heroGas(f), c = cashierWin(f);
        return (
          <Station f={f} hero={[P1[0], 1.2, -2.1]} keyFrom={INSIDE_KEY}>
            <Hero h={h} f={f} />
            <Ten m={c.bill ?? h.bill} />
            <Cashier s={c} f={f} />
          </Station>
        );
      },
    },
    {
      id: "G3d-till", from: G3.d, to: G3.end, ...s3, fov: 60,
      // from the shop floor at the end of the counter: the cashier at the till, the camera + red LED above, him outside
      cam: [{ f: G3.d, pos: dolly([4.0, 1.62, -2.9], [3.85, 1.6, -2.86], G3.d - 10, G3.end + 20), look: dolly([1.5, 1.52, -2.22], [1.5, 1.52, -2.24], G3.d - 10, G3.end + 20), fov: 58 }],
      dof: { blur: 5, focus: [TILL_STAND[0], 1.5, TILL_STAND[2]] },
      scene: ({ f }) => {
        const h = heroGas(f), c = cashierTill(f);
        return (
          <Station f={f} hero={[TILL_STAND[0], 1.4, TILL_STAND[2]]} keyFrom={INSIDE_KEY} drawer={drawerAt(f)}>
            <Hero h={h} f={f} />
            <Cashier s={c} f={f} />
            <Ten m={c.bill} />
          </Station>
        );
      },
    },
    // ------------------------------------------------ s10: the bank back room
    {
      id: "G10a-bank", from: G10.a, to: G10.b, xfade: 12, ...s10b, fov: 44,
      // 3/4 front from her right: the stack goes from the deposit bag into the hopper, clear of her face
      cam: [{ f: G10.a, pos: dolly([-1.35, 1.46, 0.85], [-1.18, 1.42, 0.68], G10.a - 12, G10.b + 16), look: dolly([-0.12, 1.12, -0.34], [-0.12, 1.12, -0.32], G10.a - 12, G10.b + 16), fov: 44 }],
      dof: { blur: 5, focus: [BR.worker[0], 1.3, BR.worker[2] + 0.2] },
      scene: ({ f }) => <Bank f={f} hero={[BR.worker[0], 1.2, BR.worker[2]]} />,
    },
    {
      id: "G10b-list", from: G10.b, to: G10.d, ...s10b, fov: 40,
      // one continuous move: the serial list fills the frame and the camera eases back at one slow steady speed
      // over the whole shot (v5 flicker pass: no 30-frame swing), so by "your ten" the machine and the worker are in:
      // the machine stops, the ten pops up, the list line turns red
      cam: [{ f: G10.b, pos: dolly([1.44, 1.38, -1.24], [1.58, 1.43, -1.52], G10.b, G10.d, cruise(0.2)), look: dolly([0.46, 1.22, 0.03], [0.06, 1.15, -0.28], G10.b, G10.d, cruise(0.2)),
        fov: (f) => lerp(44, 52, cruise(0.2)((f - G10.b) / (G10.d - G10.b))) }],
      dof: { blur: 4, focus: (f) => lerp3([BR.monitor[0], 1.2, BR.monitor[2]], [BR.machine[0], 1.15, BR.machine[2]], ss(1566, 1616, f)) },
      scene: ({ f }) => <Bank f={f} hero={[0.1, 1.2, -0.2]} />,
    },
    // ------------------------------------------------ s10: the police at the gas station
    {
      id: "G10d-police", from: G10.d, to: G10.e, xfade: 10, ...s10g, fov: 44,
      // from the lot through the shop window: the detective and the cashier behind the counter, bent to the monitor
      cam: [{ f: G10.d, pos: dolly([-0.62, 1.52, -0.35], [-0.6, 1.48, -0.62], G10.d - 10, G10.e + 20), look: dolly([-0.58, 1.38, -2.85], [-0.58, 1.36, -2.85], G10.d - 10, G10.e + 20), fov: 44 }],
      dof: { blur: 4, focus: [MON[0], 1.5, -2.8] },
      scene: ({ f }) => (
        <Station f={f} hero={[MON[0], 1.5, -2.85]} keyFrom={[-0.6, GAS.shop.h - 0.1, -3.3]} inside car={false}>
          <Detective s={detWatch(f)} f={f} />
          <Cashier s={cashWatch(f)} f={f} />
          <Footage f={f} />
        </Station>
      ),
    },
    {
      id: "G10e-face", from: G10.e, to: G10.end, ...s10g, fov: 40,
      // from behind, between their shoulders, pushing in until the screen nearly fills the frame
      // v5 (flicker pass): the push is a lens zoom at one steady speed (a dolly this close made their heads in the
      // foreground race past), the footage blow-up slower
      cam: [{ f: G10.e, pos: [-0.55, 1.58, -3.24], look: dolly([-0.55, 1.235, -2.37], monitorScreen(), G10.e, G10.end, cruise(0.2)),
        fov: (f) => lerp(40, 31, cruise(0.2)((f - G10.e) / (G10.end - G10.e))) }],
      dof: { blur: (f) => 4 + 5 * ss(G10.e, G10.end, f), focus: monitorScreen() },
      scene: ({ f }) => (
        <Station f={f} hero={[MON[0], 1.4, -2.7]} keyFrom={[-0.6, GAS.shop.h - 0.1, -3.3]} inside freeze={ss(FREEZE, FREEZE + 2, f)} zoom={0.8 * cruise(0.2)((f - W.saw + 2) / 54)}>
          <Detective s={detWatch(f)} f={f} />
          <Cashier s={cashWatch(f)} f={f} />
          <Footage f={f} />
        </Station>
      ),
    },
    // ------------------------------------------------ s11a: the evidence on the desk
    {
      id: "G11a-evidence", from: G11.a, to: G11.end, xfade: 12, look: "night", ink: false, bloom: 0.7, grade: FLASH, fov: 40,
      cam: [{ f: G11.a, pos: dolly([0.03, 1.3, 0.56], [0.02, 1.2, 0.46], G11.a - 12, G11.end + 10), look: dolly([0.01, 0.76, -0.04], [0.01, 0.76, -0.03], G11.a - 12, G11.end + 10), fov: 46 }],
      dof: { blur: 5, focus: [0.01, EV.top, -0.02] },
      scene: ({ f }) => {
        const h = heroGas(GLANCE.a + 9);
        return (
          <>
            <DeskLights target={[0.05, EV.top, 0]} />
            <DeskSet />
            <EvidenceBag />
            <FacePrint f={f}>
              <You spec={HERO} pose={h.pose} look={h.look} expr={h.expr} t={(GLANCE.a + 9) / 30} position={[0, PAD, 0]} rotationY={180} light={LIGHT} seed={3} layer={FOOT} />
            </FacePrint>
          </>
        );
      },
    },
  ];
}
void BILL;
