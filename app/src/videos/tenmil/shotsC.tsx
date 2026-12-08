// What If 04 "Ten Million", agent C (town: bank, showroom, car wash): segments s5, s6, s7. Each shot is one smooth move.
//  C5-street  [741, 793)  the main street from the road: he walks east past the stone BANK, glances at its door and walks
//                          on; the camera trails at 0.3x his pace (background ~4 px/frame), he crosses the frame
//  C5-teller  [793, 874)  through the bank window: the teller counts a thick stack bill by bill; she looks at her monitor
//                          and a red warning pops on it on "reported" (866)
//  C6-show    [874, 932)  from inside the showroom, low behind the red coupe: he stops at the glass, tempted (sports
//                          910), shakes it off and walks out of frame (the camera only creeps in 0.4 m)
//  C6-phone   [932, 1000) his phone, steady, filling the frame (static camera): a new post of the coupe "NEW RIDE!!",
//                          thumb over POST (post 949) ... pulls back, taps the trash: "POST DELETED"; MOM calls, he answers
//  C6-him     [1000, 1030) on the sidewalk in front of the bakery, phone at his ear: worried, not a word
//  C6-mom     [1030, 1060) mom in her warm kitchen (window, fridge with a kid's drawing), phone at her ear, laughing
//  C7-wash    [1000, 1061) his small car wash: CAR WASH sign, a customer's car in foam, spinning brushes, a car waiting
//  C7-till    [1061, 1155) the till in the booth: customers' bills; he slips a banded stack under them (slowly 1083),
//                          takes a customer's cash, adds a second stack and shuts the drawer (money 1144)
// Beats: shotsC_plan.tsx. Sets: world/ten/{town,bank,showroom,phone,momHome,carwash}.tsx.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { dolly, glide, V3 } from "../../engine/camera";
import { You, youHead, youHand, youPoint } from "../../cast/You";
import { DIM } from "../../cast/rig";
import type { PoseInput, IK } from "../../cast/rig";
import { WALK } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { Person } from "../../cast/people";
import { MainStreet, TownLight, BANK, SHOWROOM, WALK_Z } from "../../world/ten/town";
import { TELLER, tellerAt, Monitor, monitorMatrix, iconPop, BillStack, STATION } from "../../world/ten/bank";
import { CashStack, DollarBill } from "../../world/ten/money";
import { Phone, PhoneUI, phonePoint, screenLocal, POST_PILL, TRASH_BTN } from "../../world/ten/phone";
import { MomKitchen, MomLight, KITCHEN } from "../../world/ten/momHome";
import { ss, mix, mix3 } from "../../world/ten/townKit";
import { CarWash, Till, tillComp, Sack, SACK, WASH } from "../../world/ten/carwash";
import { Car } from "../../world/last/cars";
import { C, EV, HERO1 } from "./shotsC_plan";

const hero = () => HERO1;
type Hero = { pose: PoseInput; t: number; expr: ExprName | [ExprName, ExprName, number]; look: [number, number, number?]; position: V3; rotationY: number; reachL?: IK; reachR?: IK };

// ================================================================ s5: past the bank
const WALK_V = WALK.speed / 30;                       // m per frame
const hx5 = (f: number) => -10.7 + (f - (EV.glanceBank + 10)) * WALK_V;   // just past the BANK door on "bank" (door behind him)
function heroS5(f: number): Hero {
  const g = ss(EV.glanceBank - 4, EV.glanceBank + 4, f) * (1 - ss(EV.glanceBank + 14, EV.glanceBank + 22, f));
  return {
    pose: "walk", t: f / 30, position: [hx5(f), 0, WALK_Z], rotationY: 90,
    expr: f < EV.glanceBank + 14 ? (f < EV.glanceBank - 2 ? "tense" : "wary") : "grim",
    look: [mix(-6, 58, g), mix(-2, 4, g), 0],
  };
}
const Street5: React.FC<{ f: number }> = ({ f }) => {
  const h = heroS5(f);
  return (
    <>
      <TownLight target={[hx5(f), 1, WALK_Z]} shadowSize={16} />
      <MainStreet />
      <You spec={hero()} {...h} seed={7} />
      <TellerStation f={f} />
    </>
  );
};

// ---------------------------------------------------------------- the teller station (inside the bank, live)
const TP = BANK.teller;
const tAdd = (a: V3): V3 => [TP[0] + a[0], TP[1] + a[1], TP[2] + a[2]];
const TellerStation: React.FC<{ f: number }> = ({ f }) => {
  const s = tellerAt(f, { start: EV.billFirst - 60, glance: EV.tellerGlance, icon: EV.icon });
  const n = s.counted;
  const hA = Math.max(0.03, 0.058 - n * 0.0006), hB = Math.min(0.03, 0.002 + n * 0.0006);
  const fly = new THREE.Matrix4().compose(new THREE.Vector3(...tAdd(s.fly)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.2, s.flyRot)), new THREE.Vector3(1, 1, 1));
  return (
    <>
      <Person spec={TELLER} pose={s.pose} t={s.t} expr={s.expr} look={s.look} reachL={s.reachL} reachR={s.reachR} position={TP} rotationY={0} seed={21} />
      {[0, 1, 2, 3].map((k) => (hA > 0.012 * k + 0.004 ? <CashStack key={k} position={tAdd([STATION.stackA[0] + (k % 2) * 0.004, STATION.stackA[1] + 0.0118 * k, STATION.stackA[2]])} rotation={[0, 0.08 - k * 0.03, 0]} band={k < 3} /> : null))}
      <BillStack position={tAdd(STATION.stackB)} yaw={-0.12} h={hB} band={false} />
      {s.flying ? <DollarBill matrix={fly} denom={100} crumple={0} /> : null}
      <Monitor matrix={monitorMatrix(TP)} icon={iconPop(f, EV.icon)} frame={f} />
    </>
  );
};
const Bank5: React.FC<{ f: number }> = ({ f }) => (
  <>
    <TownLight target={[-8, 1, -11]} shadowSize={14} />
    <MainStreet />
    <TellerStation f={f} />
  </>
);

// ================================================================ s6: the showroom, the phone, mom
const SP: V3 = [8.2, 0, -8.62];         // he stands at the showroom glass, nose a hand's width from the pane
function heroS6(f: number): Hero {
  const lean = ss(EV.carLook - 6, EV.carLook + 8, f) * (1 - ss(EV.turnAway - 2, EV.turnAway + 6, f));
  const away = ss(EV.turnAway, EV.turnAway + 7, f);
  const walk = ss(EV.walkOff, EV.walkOff + 10, f);
  const x = SP[0] + Math.max(0, f - EV.walkOff - 4) * WALK_V * walk;
  return {
    pose: walk > 0.05 ? [{ pose: "stand" }, { pose: "walk", w: walk, t: (f - EV.walkOff) / 30 }] : "stand",
    t: f / 30, position: [x, 0, SP[2] + 0.12 * walk], rotationY: mix(180, 90, ss(EV.walkOff - 2, EV.walkOff + 8, f)),
    expr: f < EV.turnAway ? (f < EV.carLook ? "tense" : "wonder") : "grim",
    // eyes on the coupe (inside, to his left and low), then he turns his head away toward the street ahead
    look: [mix(mix(12, 16, lean), -55, away) * (1 - walk), mix(-3, -6, lean) * (1 - away), 0],
  };
}
const Show6: React.FC<{ f: number }> = ({ f }) => {
  const h = heroS6(f);
  return (
    <>
      <TownLight target={[9, 1, -11]} shadowSize={14} />
      <MainStreet />
      <You spec={hero()} {...h} seed={7} />
    </>
  );
};

// ---- the phone (static camera, steady phone; the thumb does the acting)
const HP: V3 = [22.6, 0, -7.25];       // he stands on the sidewalk in front of the bakery (the same spot for the call)
type Phase = { ui: PhoneUI; thumb: [number, number, number] };   // thumb: screen u, v and the lift above the glass (m)
type TKey = [number, [number, number, number]];
// the tip stays at the lower-right edge of each button, so the hand never hides the word POST / the trash icon
// (the mitten reaches ~0.22 of the screen width left of and ~0.04 above its tip point)
const POSTP: [number, number] = [POST_PILL.u + 0.52, POST_PILL.v + 0.065], TRASHP: [number, number] = [TRASH_BTN.u + 0.42, TRASH_BTN.v + 0.035];
const GREEN_BTN = { u: 400 / 540, v: 965 / 1175 };
const THUMB: TKey[] = [
  // every move of the (big, close) mitten takes >= 8 frames; it waits low at the right edge, never over the photo
  [C.s6phone, [1.0, 0.94, 0.03]], [EV.hover - 2, [POSTP[0], POSTP[1], 0.012]], [EV.pull - 2, [POSTP[0], POSTP[1], 0.01]],
  [EV.trashTap - 2, [TRASHP[0], TRASHP[1], 0.012]], [EV.trashTap, [TRASHP[0], TRASHP[1], 0.0]],
  [EV.trashTap + 6, [TRASHP[0] + 0.08, TRASHP[1] + 0.02, 0.03]], [EV.ring + 2, [TRASHP[0] + 0.12, TRASHP[1], 0.03]],
  [EV.answer - 3, [GREEN_BTN.u + 0.14, GREEN_BTN.v + 0.06, 0.012]], [EV.answer, [GREEN_BTN.u + 0.14, GREEN_BTN.v + 0.06, 0.0]],
  [EV.answer + 3, [GREEN_BTN.u + 0.14, GREEN_BTN.v + 0.06, 0.0]], [C.s6him, [GREEN_BTN.u + 0.16, GREEN_BTN.v + 0.09, 0.025]],
];
const tkeyAt = (keys: TKey[], f: number): [number, number, number] => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) { const [f0, a] = keys[i - 1], [f1, b] = keys[i]; const u = glide((f - f0) / (f1 - f0)); return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]; }
  return keys[keys.length - 1][1];
};
function phonePhase(f: number): Phase {
  let ui: PhoneUI;
  if (f < EV.deleted - 1) ui = { screen: "post", press: ss(EV.hover - 2, EV.hover + 3, f) * (1 - ss(EV.pull - 2, EV.pull + 2, f)), trash: ss(EV.trashTap - 3, EV.trashTap, f) };
  else if (f < EV.ring) ui = { screen: "deleted", gone: ss(EV.deleted - 1, EV.deleted + 4, f) };
  else if (f < EV.answer + 1) ui = { screen: "call", pulse: ((f - EV.ring) % 14) / 14 };
  else ui = { screen: "talk", secs: (f - EV.answer) / 30 };
  return { ui, thumb: tkeyAt(THUMB, f) };
}
/** his pose holding the phone up in front of his chest (steady: no vibration of the hand or the camera) */
function heroPhone(f: number): Hero & { phase: Phase } {
  const ph = phonePhase(f);
  return {
    pose: "stand", t: f / 30, position: HP, rotationY: 90, phase: ph,
    expr: f < EV.pull ? "tense" : f < EV.ring ? "grim" : "worried",
    look: [0, -12, 0],
    reachR: { hand: [-0.04, 1.25, 0.5], pole: [-0.7, 0.2, -0.4], rot: [-75, 18, 0] },
  };
}
/** a fixed eye point (the rest pose at the shot start), so neither the phone tilt nor the camera follows his breathing */
const EYE6 = (() => { const h = heroPhone(950); const yaw = (h.rotationY * Math.PI) / 180; return youHead(h).add(new THREE.Vector3(Math.sin(yaw) * 0.21, 0.02, Math.cos(yaw) * 0.21)); })();
/** the phone in his right hand, its screen turned to his eyes, its top edge away from him (world matrix) */
function phoneM(h: Hero) {
  const P = youHand(h, -1, [0.0, -0.07, 0.03]);
  const E = EYE6;
  const yaw = (h.rotationY * Math.PI) / 180, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const z = E.clone().sub(P).normalize();
  const top = fwd.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.6, 0));
  const y = top.addScaledVector(z, -top.dot(z)).normalize();
  const x = y.clone().cross(z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  const yy = new THREE.Vector3().setFromMatrixColumn(m, 1), zz = new THREE.Vector3().setFromMatrixColumn(m, 2);
  m.setPosition(P.clone().addScaledVector(yy, 0.05).addScaledVector(zz, 0.022));
  return m;
}
const personInv = (h: Hero) => new THREE.Matrix4().compose(new THREE.Vector3(...h.position), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (h.rotationY * Math.PI) / 180), new THREE.Vector3(1, 1, 1)).invert();
/** the left hand's wrist goal (person space) that puts the mitten's tip over screen point (u, v), `lift` m above the glass */
function thumbHand(h: Hero, m: THREE.Matrix4, u: number, v: number, lift: number): IK {
  const [sx, sy, sz] = screenLocal(u, v);
  const inv = personInv(h);
  const goal = phonePoint(m, [sx, sy, sz + 0.008 + lift]).applyMatrix4(inv);
  const pole: V3 = [0.6, 0.3, -0.3], rot: V3 = [60, 0, 0];   // the mitten comes up from below the phone, its wrist off the screen
  const w = goal.clone().add(new THREE.Vector3(0.04, -0.05, -0.07));
  for (let i = 0; i < 4; i++) {
    const tip = youHand({ ...h, reachL: { hand: [w.x, w.y, w.z], pole, rot } }, 1, [0, -0.085, 0.02]).applyMatrix4(inv);
    w.add(goal.clone().sub(tip));
  }
  return { hand: [w.x, w.y, w.z], pole, rot };
}
const phoneHero = (f: number) => {
  const h = heroPhone(f), m = phoneM(h);
  const [u, v, lift] = h.phase.thumb;
  return { h: { ...h, reachL: thumbHand(h, m, u, v, lift) }, m };
};
const Phone6: React.FC<{ f: number }> = ({ f }) => {
  const { h, m } = phoneHero(f);
  return (
    <>
      <TownLight target={[HP[0], 1, HP[2]]} shadowSize={6} />
      <MainStreet />
      <You spec={hero()} {...h} seed={7} />
      <Phone matrix={m} ui={h.phase.ui} frame={f} />
    </>
  );
};
/** the camera: fixed, just in front of his eyes, looking at the phone (which sits a little high, clear of the captions) */
const CAM6 = (() => {
  const { m } = phoneHero(950);
  const c = phonePoint(m, [0, 0.0, 0]);
  const pos = EYE6.clone().lerp(c, 0.12);
  return { pos: pos.toArray() as V3, look: c.clone().add(new THREE.Vector3(0, -0.03, 0)).toArray() as V3, dist: pos.distanceTo(c) };
})();

// ---- the call: phone at the ear (him on the sidewalk, mom at home)
type Placed = Hero & { scale?: number };
const placedInv = (h: Placed) => new THREE.Matrix4().compose(new THREE.Vector3(...h.position), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (h.rotationY * Math.PI) / 180), new THREE.Vector3().setScalar(h.scale ?? 1)).invert();
/** the phone against the right ear (world matrix): screen to the cheek, top edge up and back */
function earPhone(h: Placed) {
  const k = h.scale ?? 1;
  const ear = youPoint(h, "head", [-0.2, DIM.headC - 0.03, 0.01]);
  const c = youHead(h);
  const yaw = (h.rotationY * Math.PI) / 180, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const z = c.clone().sub(ear).setY(0).normalize();
  const top = new THREE.Vector3(0, 1, 0).addScaledVector(fwd, -0.5);
  const y = top.addScaledVector(z, -top.dot(z)).normalize();
  const x = y.clone().cross(z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.setPosition(ear.clone().addScaledVector(z, -0.012 * k).addScaledVector(y, -0.02 * k).addScaledVector(fwd, 0.035 * k));
  return m;
}
/** the wrist goal (person space) that puts the right hand behind the phone at the ear */
function earReach(h: Placed): IK {
  const m = earPhone({ ...h, reachR: undefined });
  const k = h.scale ?? 1;
  const yy = new THREE.Vector3().setFromMatrixColumn(m, 1), zz = new THREE.Vector3().setFromMatrixColumn(m, 2);
  const w = new THREE.Vector3().setFromMatrixPosition(m).addScaledVector(zz, -0.05 * k).addScaledVector(yy, -0.085 * k);
  w.applyMatrix4(placedInv(h));
  return { hand: [w.x, w.y, w.z], pole: [-0.7, 0.6, -0.4], rot: [-40, 70, -10] };
}
function heroCall(f: number): Hero {
  const u = f - C.s6him;
  // owner 2026-12-07: no smiling - worried, listening, lips pressed; a small swallow-and-nod halfway
  const nod = Math.sin(Math.max(0, u - 10) * 0.3) * 2.5 * ss(8, 14, u);
  return {
    pose: "stand", t: f / 30, position: HP, rotationY: -90,
    expr: u > 12 && u < 18 ? "tense" : "worried",
    look: [-6, -5 + nod, -6],
  };
}
const Him6: React.FC<{ f: number }> = ({ f }) => {
  const h0 = heroCall(f), h = { ...h0, reachR: earReach(h0) };
  return (
    <>
      <TownLight target={[HP[0], 1, HP[2]]} shadowSize={8} />
      <MainStreet />
      <You spec={hero()} {...h} seed={7} />
      <Phone matrix={earPhone(h)} ui={{ screen: "talk", secs: (f - EV.answer) / 30 }} frame={f} />
    </>
  );
};
// mom: a warm laugh, head tilted, chatting (her face changes on a slow beat, never every frame)
const MUM_H = 0.96;   // PEOPLE.mum.height (Person multiplies its scale by it)
function momAt(f: number): Placed {
  const u = f - C.s6mom;
  const laugh = u >= EV.momLaugh - C.s6mom && u < EV.momLaugh - C.s6mom + 10;
  const beat = Math.floor(u / 7) % 3;
  return {
    pose: "stand", t: f / 30, position: KITCHEN.mom, rotationY: -12, scale: MUM_H,
    expr: laugh ? "laugh" : beat === 1 ? "smirk" : "relieved",
    look: [-8, 4 + (laugh ? 3 : 0) * ss(0, 3, u - (EV.momLaugh - C.s6mom)), 8],
  };
}
const Mom6: React.FC<{ f: number }> = ({ f }) => {
  const m0 = momAt(f), m = { ...m0, reachR: earReach(m0) };
  const { scale: _s, ...p } = m;
  return (
    <>
      <MomLight target={[KITCHEN.mom[0], 1.3, KITCHEN.mom[2]]} />
      <MomKitchen />
      <Person who="mum" {...p} seed={11} />
      <Phone matrix={earPhone(m)} ui={{ screen: "talk", secs: (f - EV.answer) / 30 }} frame={f} />
    </>
  );
};

// ================================================================ s7: the car wash
const HW: V3 = [0.0, 0, 6.4];          // he stands in front of his bay, grim and watchful
const foamAt = (f: number) => mix(0.5, 0.78, ss(C.s7, EV.foamBlast - 4, f)) + 0.22 * ss(EV.foamBlast - 2, EV.foamBlast + 6, f);
function heroWash(f: number): Hero {
  const nod = Math.sin((f - C.s7) * 0.25) * 2 * ss(EV.foamBlast - 4, EV.foamBlast + 4, f);
  return {
    pose: "determined", t: f / 30, position: HW, rotationY: -24,
    expr: f < C.s7 + 14 ? "wary" : "grim",
    look: [8, -2 + nod, 0],
  };
}
const Wash7: React.FC<{ f: number }> = ({ f }) => (
  <>
    <TownLight target={[1, 1, 1]} shadowSize={14} />
    <CarWash f={f} foam={foamAt(f)} />
    <Car kind="hatch" color="#c8641e" position={[-5.8, 0, 7.2]} yaw={Math.PI * 0.82} seed={9} />
    <Person who="grandpa" pose="stand" t={f / 30} position={[5.5, 0, 2.35]} rotationY={186} seed={31} expr="neutral" />
    <You spec={hero()} {...heroWash(f)} seed={7} />
  </>
);

// ---- the till: keyframed wrists (person space of the clerk, who faces +z)
type Key = [number, V3];
const keyAt = (keys: Key[], f: number): V3 => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) { const [f0, a] = keys[i - 1], [f1, b] = keys[i]; return mix3(a, b, glide((f - f0) / (f1 - f0))); }
  return keys[keys.length - 1][1];
};
const CK = WASH.clerk;
const toP = (w: V3): V3 => [w[0] - CK[0], w[1] - CK[1], w[2] - CK[2]];
const COMP = (i: number) => toP(tillComp(i, 1));
const BAG = toP([SACK.c[0], SACK.c[1] + 0.3, SACK.c[2]]);
const REST_R: V3 = [-0.24, 0.98, 0.26], REST_L: V3 = [0.24, 0.98, 0.26];
const up = (v: V3, dy: number, dz = 0): V3 => [v[0], v[1] + dy, v[2] + dz];
const KR: Key[] = [
  [C.s7till, REST_R], [EV.drawer + 4, REST_R], [EV.stack1 - 14, up(BAG, 0.06)], [EV.stack1 - 10, up(BAG, 0.0)],
  [EV.stack1 - 3, up(COMP(3), 0.07, -0.06)], [EV.stack1 + 4, up(COMP(3), 0.0, -0.06)], [EV.stack1 + 12, REST_R],
  [EV.customer, REST_R], [EV.customer + 8, [0.0, 1.12, 0.48]], [EV.customer + 12, [0.0, 1.12, 0.48]],
  [EV.stack2 - 12, up(BAG, 0.06)], [EV.stack2 - 8, up(BAG, 0.0)], [EV.stack2 - 1, up(COMP(2), 0.07, -0.06)], [EV.stack2 + 5, up(COMP(2), 0.0, -0.06)],
  [EV.close - 2, REST_R], [EV.close + 3, [-0.05, 1.0, 0.34]], [C.end, REST_R],
];
const KL: Key[] = [
  [C.s7till, REST_L], [EV.stack1 - 10, REST_L], [EV.stack1 - 5, up(COMP(3), 0.12, -0.04)], [EV.stack1 + 5, up(COMP(3), 0.12, -0.04)], [EV.stack1 + 12, REST_L],
  [EV.customer + 8, REST_L], [EV.customer + 14, [-0.08, 1.24, 0.5]], [EV.customer + 18, [-0.08, 1.2, 0.48]],
  [EV.stack2 - 4, up(COMP(2), 0.15, -0.02)], [EV.stack2 + 6, up(COMP(2), 0.1, -0.02)], [EV.close - 4, REST_L], [C.end, REST_L],
];
/** what is in his hands: the stack (right, from the bag), the customer's bills (left) */
function tillState(f: number) {
  const r = keyAt(KR, f), l = keyAt(KL, f);
  const hasStack1 = f >= EV.stack1 - 10 && f < EV.stack1 + 4, hasStack2 = f >= EV.stack2 - 8 && f < EV.stack2 + 5;
  const custBills = f >= EV.customer + 2 && f < EV.customer + 14;              // in the customer's hand, coming in
  const leftBills = f >= EV.customer + 14 && f < EV.stack2 + 4;                 // in his left hand
  const pile = [0, 0, 0.012 * ss(EV.stack2 + 3, EV.stack2 + 6, f) + 0.004 * ss(EV.stack2 + 2, EV.stack2 + 5, f), 0.012 * ss(EV.stack1 + 2, EV.stack1 + 5, f), 0];
  const open = ss(C.s7till - 4, EV.drawer, f) * (1 - ss(EV.close - 2, EV.close + 3, f));
  const lift = ss(EV.stack1 - 6, EV.stack1 - 2, f) * (1 - ss(EV.stack1 + 4, EV.stack1 + 9, f)) + ss(EV.stack2 - 5, EV.stack2 - 1, f) * (1 - ss(EV.stack2 + 5, EV.stack2 + 10, f));
  const look: [number, number, number] = f > EV.customer - 8 && f < EV.customer + 22 ? [6, -2, 0] : [4, -16, 0];
  const expr: ExprName = f < EV.stack1 - 12 ? "wary" : f < EV.stack1 + 10 ? "tense" : f < EV.customer - 8 ? "wary" : f < EV.close ? "tense" : "grim";
  return { r, l, hasStack1, hasStack2, custBills, leftBills, pile, open, lift, look, expr };
}
const Till7: React.FC<{ f: number }> = ({ f }) => {
  const s = tillState(f);
  const h: Hero = { pose: "stand", t: f / 30, position: CK, rotationY: 0, expr: s.expr, look: s.look,
    reachR: { hand: s.r, pole: [-0.7, 0.4, -0.5], rot: [-80, 20, 0] }, reachL: { hand: s.l, pole: [0.7, 0.4, -0.5], rot: [-80, -20, 0] } };
  const hr = youHand(h, -1, [0, -0.1, 0.05]), hl = youHand(h, 1, [0, -0.1, 0.05]);
  // the customer's hand comes in through the window with the bills
  const cIn = ss(EV.customer - 4, EV.customer + 6, f) * (1 - ss(EV.customer + 16, EV.customer + 26, f));
  const cust: IK = { hand: mix3([-0.25, 0.95, 0.15], [-0.35, 1.32, 0.5], cIn), pole: [-0.6, 0.3, -0.3], rot: [-80, 0, 0] };
  const cPos: V3 = [4.95, 0, 1.86];
  const ch = youHand({ pose: "stand", t: f / 30, position: cPos, rotationY: 180, reachR: cust, scale: PEOPLE_H }, -1, [0, -0.1, 0.05]);
  return (
    <>
      <TownLight target={[5.4, 1, 0.5]} shadowSize={6} />
      <CarWash f={f} foam={1} spray={0.6} />
      <You spec={hero()} {...h} seed={7} />
      <Till open={s.open} pile={s.pile} lift={s.lift} liftAt={f < EV.customer ? 3 : 2} />
      <Sack fill={f < EV.stack1 - 10 ? 0.72 : f < EV.stack2 - 8 ? 0.7 : 0.68} />
      {s.hasStack1 || s.hasStack2 ? <CashStack position={[hr.x, hr.y - 0.014, hr.z + 0.02]} rotation={[0, 0.1, 0]} /> : null}
      {f >= EV.stack1 + 4 ? <CashStack position={tillComp(3, s.open)} rotation={[0, Math.PI / 2, 0]} /> : null}
      {s.custBills ? <BillStack position={[ch.x, ch.y - 0.01, ch.z]} yaw={0.4} h={0.004} value={5} band={false} /> : null}
      {s.leftBills ? <BillStack position={[hl.x, hl.y - 0.012, hl.z]} yaw={-0.2} h={0.004} value={5} band={false} /> : null}
      <Person who="grandpa" pose="stand" t={f / 30} position={cPos} rotationY={180} reachR={cust} seed={31} expr="neutral" />
    </>
  );
};
const PEOPLE_H = 0.97;

export function shotsC(): Shot[] {
  const shots: Shot[] = [];
  // ---------------------------------------------------------------- s5
  // (flicker pass 2026-12-07: every camera here creeps or stands; background median <= 8 px/frame at 1080 wide)
  shots.push({
    id: "C5-street", from: C.s5, to: C.s5teller, look: "day", ink: false, bloom: 0.35,
    // from the far lane, looking north at the bank front; the camera trails him at 0.3x his pace, so he crosses the frame
    cam: [{ f: C.s5, pos: (f) => [mix(-12.53, -11.9, (f - C.s5) / (C.s5teller - C.s5)), 1.35, -1.7], look: (f) => [mix(-11.73, -11.1, (f - C.s5) / (C.s5teller - C.s5)), 1.95, -8.6], fov: 44 }],
    dof: { blur: 4, focus: (f) => [hx5(f), 1.4, WALK_Z] as V3 },
    scene: ({ f }) => <Street5 f={f} />,
  });
  shots.push({
    id: "C5-teller", from: C.s5teller, to: C.s6, look: "day", ink: false, bloom: 0.4,
    cam: [{ f: C.s5teller, pos: dolly([-7.6, 1.95, -7.3], [-7.9, 1.82, -8.6], C.s5teller, C.s6 + 6), look: dolly([-8.2, 1.2, -13.0], [-8.45, 1.12, -12.85], C.s5teller, C.s6 + 6), fov: (f) => mix(30, 24, glide((f - C.s5teller) / (C.s6 - C.s5teller))) }],
    dof: { blur: 8, focus: tAdd([-0.2, 1.2, 0.3]) },
    scene: ({ f }) => <Bank5 f={f} />,
  });
  // ---------------------------------------------------------------- s6
  shots.push({
    id: "C6-show", from: C.s6, to: C.s6phone, look: "day", ink: false, bloom: 0.45,
    // inside the showroom, low behind the coupe's tail, looking out through the glass at him; a 0.4 m creep, no pan
    cam: [{ f: C.s6, pos: dolly([9.0, 1.95, -18.6], [8.95, 1.92, -18.2], C.s6, C.s6phone), look: dolly([8.32, 1.2, -8.6], [8.3, 1.22, -8.6], C.s6, C.s6phone), fov: (f) => mix(25, 23.5, (f - C.s6) / (C.s6phone - C.s6)) }],
    dof: { blur: 3, focus: [SP[0], 1.45, SP[2]] },
    scene: ({ f }) => <Show6 f={f} />,
  });
  shots.push({
    id: "C6-phone", from: C.s6phone, to: C.s6him, look: "day", ink: false, bloom: 0.3,
    cam: [{ f: C.s6phone, pos: CAM6.pos, look: CAM6.look, fov: 54 }],
    dof: { blur: 10, focus: CAM6.dist },
    scene: ({ f }) => <Phone6 f={f} />,
  });
  shots.push({
    id: "C6-him", from: C.s6him, to: C.s6mom, look: "day", ink: false, bloom: 0.35,
    // from the shop side, looking east-south-east past him: the sidewalk, the curb trees, the road and the shops across
    cam: [{ f: C.s6him, pos: dolly([HP[0] - 2.25, 1.48, HP[2] - 1.15], [HP[0] - 2.13, 1.48, HP[2] - 1.1], C.s6him, C.s6mom), look: [HP[0], 1.5, HP[2] + 0.05], fov: 34 }],
    dof: { blur: 8, focus: [HP[0], 1.5, HP[2]] },
    scene: ({ f }) => <Him6 f={f} />,
  });
  shots.push({
    id: "C6-mom", from: C.s6mom, to: C.s7, look: "interior", ink: false, bloom: 0.45,
    cam: [{ f: C.s6mom, pos: dolly([0.42, 1.4, 1.05], [0.4, 1.4, 0.95], C.s6mom, C.s7), look: [0.02, 1.42, -0.85], fov: 40 }],
    dof: { blur: 5, focus: [KITCHEN.mom[0], 1.5, KITCHEN.mom[2]] },
    scene: ({ f }) => <Mom6 f={f} />,
  });
  // ---------------------------------------------------------------- s7
  shots.push({
    id: "C7-wash", from: C.s7, to: C.s7till, xfade: 12, look: "day", ink: false, bloom: 0.4,
    cam: [{ f: C.s7, pos: dolly([-2.6, 2.1, 13.0], [-1.6, 1.55, 10.6], C.s7, C.s7till + 8), look: dolly([0.8, 2.6, 0.5], [1.2, 2.1, 0.5], C.s7, C.s7till + 8), fov: (f) => mix(50, 46, glide((f - C.s7) / 60)) }],
    dof: { blur: 5, focus: [HW[0], 1.5, HW[2]] },
    scene: ({ f }) => <Wash7 f={f} />,
  });
  shots.push({
    id: "C7-till", from: C.s7till, to: C.end, xfade: 10, look: "day", ink: false, bloom: 0.35,
    cam: [{ f: C.s7till, pos: dolly([5.68, 1.8, 2.25], [5.6, 1.74, 2.0], C.s7till, C.end + 8), look: dolly([5.27, 1.2, 0.86], [5.28, 1.18, 0.84], C.s7till, C.end + 8), fov: 44 }],
    dof: { blur: 5, focus: [5.4, 1.12, 0.92] },
    scene: ({ f }) => <Till7 f={f} />,
  });
  return shots;
}
