// What If 17 "Un-rob a Bank", the home shots (76-566): ten million on the coffee table, nobody saw, the phone, Grandma crying, the look at the bag, the envelope, the hat.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { CamState } from "../../engine/camera";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { You, YouSpec, youMats } from "../../cast/You";
import { taper } from "../../cast/toon";
import { memo } from "../../world/util";
import { placed } from "../../world/death/actB";
import { Grounded, handM, withHands } from "../../world/vault/extras";
import { Toon } from "../../world/vault/props";
import { bagGrip } from "../../world/ten/money";
import { KITCHEN, MomKitchen } from "../../world/ten/momHome";
import { HandC, HideHands } from "../../world/usb/handC";
import { HomeRoom, HR } from "../../world/unrob/homeRoom";
import { Brick, CallFrame, ScreenGlow, GranHair, Hankie, HomePhone, HP, Late, LootBag, MoneyFan, phoneFlat, TABLE, TableMoney, Tears } from "../../world/unrob/homeProps";
import { cardAt } from "../midnight/act";
import { Act, clamp01, exprs, faceTo, FH, FIST, HAND, handPose, hnd, lerp, lerp3, liveOn, move, mtx, PoseDef, S, sh, ss, toW, tt, u01, V3 } from "./act";
import { GRANDMA, HERO, HERO_NIGHT } from "./cast";
import { beats, CUT, W } from "./timeline";

/** where the forearm goes, in the hand's own (right-hand) space: for a left hand z is mirrored, else the wrist stub pokes out of the sleeve as a skin ball */
const foreOf = (m: THREE.Matrix4, elbow: THREE.Vector3, side: 1 | -1): V3 => { const q = elbow.applyMatrix4(m.clone().invert()).normalize(); return [q.x, q.y, -side * q.z]; };
/** a person with two real hands: bankact's Man (a wrist out of reach is pulled back, console tells) with that mirror fixed */
const Man: React.FC<{ s: YouSpec; a: Act; hands: FH[]; seed?: number; feet?: boolean; gain?: number; tint?: number }> = ({ s, a: a0, hands: H0, seed = 8, feet = true, gain = 1, tint = 0.25 }) => {
  const S0 = youMats(placed(s, a0)), R = 0.474 * (s.height ?? 1), hands = H0.map((h) => { const o = new THREE.Vector3().setFromMatrixPosition(S0[h.side > 0 ? "shL" : "shR"]), w = new THREE.Vector3(...h.wrist), d = w.distanceTo(o); if (d <= R) return h; if (d > R + 0.025) console.error(`W17 home t${((a0.t - 100) * 30).toFixed(0)}: reach ${h.side > 0 ? "L" : "R"} +${(d - R).toFixed(3)}`); w.sub(o).multiplyScalar(R / d).add(o); return { ...h, wrist: [w.x, w.y, w.z] as V3 }; });
  const a = withHands(s, a0, hands), M = youMats(placed(s, a));
  return (<><HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}><You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain, tint }} /></HideHands>
    {hands.map((h, i) => { const m = handM(h); return <HandC key={i} matrix={m} pose={h.pose} skin={s.skin} side={h.side} fore={foreOf(m, new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]), h.side)} gain={gain} tint={tint + 0.05} res={0.0015} />; })}
    {feet ? <Grounded s={s} a={a} /> : null}</>);
};

const SEAT = HR.seat, TY = HR.table.y;
/** sitting on the couch, feet flat on the floor; `lean` = the chest forward (deg) */
const sit = (lean = 6, x: Partial<PoseDef> = {}): PoseDef => ({ root: [0, -0.215, -0.05], pelvis: [-4, 0, 0], spine: [lean, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], hipL: [-61, 0, 8], knL: 65, ftL: 0, hipR: [-61, 0, -8], knR: 65, ftR: 0, shL: [-18, 0, 12], elL: -50, shR: [-18, 0, -12], elR: -50, ...x });
const him = (f: number, p: PoseDef, x: Partial<Act> = {}, k = 1): Act => ({ pose: liveOn(p as Record<string, unknown>, f, k), t: tt(f), position: SEAT, rotationY: 0, ...x });
/** the table: bag, bundles, notes, the phone lying there (or not) */
const Things: React.FC<{ f: number; phone?: boolean }> = ({ f, phone = true }) => (<><LootBag /><TableMoney />{phone ? <HomePhone matrix={phoneFlat()} ui={{ mode: "dark" }} f={f} /> : null}</>);
/** fingers closed round a thing ~9 cm wide */
const HOLD = handPose({ index: [4, 34, 44], middle: [1, 36, 46], ring: [-3, 38, 48], pinky: [-8, 40, 50], thumb: [0.082, 0.05, 0.05] });

// ================================================================ s2: you did it
const s2 = sh("02-loot", CUT.s2, CUT.s3, "interior", move(CUT.s2, CUT.s3, [0.3, 1.7, 3.2], [0.12, 1.62, 2.88], [0.03, 0.93, 0.4], [0.02, 0.955, 0.4], 48, 47.5),
  ({ f }) => {
    const eye: V3 = [0.2, 1.6, 2.9], wav = S((f - CUT.s2) / 5.2), up = ss(W.ten - 6, W.ten + 6, f);
    const a = him(f, sit(13, { spine: [13, 5, 2 * S(f / 16)], head: [-6 - 3 * up, 0, 3 * S(f / 16)] }), { look: [6, -4 + 6 * up, -4], ...exprs(f, [[0, "smile"], [W.ten - 1, "laugh"]]) });
    const c = cardAt(a, [-0.285, 1.1 + 0.02 * up, 0.3], eye, { roll: 0.3 + 0.17 * wav, tip: 0.1, pole: [-0.9, 0.35, -0.1] });
    const left = hnd(a, 1, [0.285, 0.835, 0.415], [0.1, -0.12, 1], [0, -1, -0.12], HAND.rest, { pole: [0.9, 0.7, -0.2] });
    return (<><HomeRoom /><Things f={f} /><Man s={HERO} a={a} hands={[c.h, left]} /><MoneyFan matrix={c.m.clone().multiply(mtx([0, -0.05, 0]))} /></>);
  }, { dof: { blur: 3, focus: [-0.1, 1.2, 0.35] } });

// ================================================================ s3: nobody saw you, nobody knows
const s3 = sh("03-nobody", CUT.s3, CUT.s4, "interior", move(CUT.s3, CUT.s4, [-0.3, 1.36, 2.2], [-0.12, 1.38, 2.04], [-0.08, 1.14, 0.16], [-0.08, 1.15, 0.16], 41, 41),
  ({ f }) => {
    const L = ss(CUT.s3 + 3, CUT.s3 + 11, f) * (1 - ss(184, 194, f)), R = ss(184, 194, f) * (1 - ss(204, 213, f)), back = ss(206, 224, f), hunch = 1 - back;
    const a = him(f, sit(4, { spine: [7 * hunch - 9 * back, 9 * L - 9 * R, 0], neck: [3 * hunch, 0, 0], head: [2 * hunch - 2 * back, 0, 5 * back] }), { look: [44 * L - 44 * R + 4 * back, -3 + 5 * back, 0], ...exprs(f, [[0, "wary"], [186, "deadpan"], [W.knows + 1, "smirk"]]) }, 0.8);
    const y = 0.93 + 0.02 * back, z = 0.225 - 0.035 * back, m = mtx(toW(a, [0.0, y, z]), [0.05 - 0.2 * back, 0, 0.05]);
    const hr = hnd(a, -1, [-0.125, y - 0.062, z + 0.08], [1, 0.1, 0.02], [0, 0, -1], HAND.rest, { pole: [-0.9, 0.2, 0.1] }), hl = hnd(a, 1, [0.128, y + 0.052, z + 0.08], [-1, 0.06, 0.02], [0, 0, -1], HAND.rest, { pole: [0.9, 0.3, 0.1] });
    return (<><HomeRoom target={[-0.1, 1.0, 0.3]} size={1.6} /><Things f={f} /><Man s={HERO} a={a} hands={[hr, hl]} /><Brick matrix={m} n={7} /></>);
  }, { dof: { blur: 4, focus: [-0.1, 1.25, 0.2] } });

// ================================================================ s4: the phone rings. Seen from the couch (his eyes)
const BUZZ: [number, number][] = [[W.phone - 6, 268], [276, 294], [299, 320]];
const buzz = (f: number) => BUZZ.reduce((v, [a, b]) => Math.max(v, ss(a, a + 2, f) * (1 - ss(b - 3, b, f))), 0);
const crawl = (f: number) => BUZZ.reduce((v, [a, b]) => v + clamp01((f - a) / (b - a)), 0) / 2.4;
const s4 = sh("04-rings", CUT.s4, CUT.s5a, "interior", [{ f: CUT.s4, cut: true, pos: (f) => { const u = ss(252, 298, f), v = u01(f, CUT.s4, CUT.s5a); return lerp3(lerp3([-0.09, 1.13, 0.2], [-0.1, 1.11, 0.23], v), [-0.158, 0.83, 0.63], u); }, look: (f) => lerp3([-0.08, 0.42, 0.91], [-0.162, 0.42, 0.842], ss(250, 296, f)), fov: 41 }],
  ({ f }) => {
    const b = buzz(f), q = Math.floor(f / 2) % 2 ? 1 : -1, on = f >= W.phone - 7, c = crawl(f), p0 = TABLE.phone.p;
    const p: V3 = [p0[0] + 0.004 * c + 0.0011 * b * q, p0[1] + 0.0008 * b, p0[2] + 0.016 * c], yaw = TABLE.phone.yaw - 0.09 * c + 0.009 * b * q;
    return (<><HomeRoom light="pov" target={[0, 0.5, 1.0]} size={1.5} /><LootBag /><TableMoney />
      <HomePhone matrix={phoneFlat(p, yaw)} ui={on ? { mode: "ring", pulse: (f - W.phone) / 22, bright: 1.3 } : { mode: "dark" }} f={f} />
      {on ? <pointLight position={[p[0], TY + 0.16, p[2]]} color="#c3d4ff" intensity={0.1 * ss(W.phone - 7, W.phone - 3, f)} distance={0.6} decay={1.6} /> : null}</>);
  }, { dof: { blur: 2.5, focus: TABLE.phone.p } });

// ================================================================ s5a: Grandma on the screen
const GP: V3 = [0.6, 0, -0.98], GK = GRANDMA.height ?? 1;
const camM = (c: Pick<CamState, "pos" | "look">) => { const p = new THREE.Vector3(...c.pos), z = p.clone().sub(new THREE.Vector3(...c.look)).normalize(), x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), z).normalize(), y = new THREE.Vector3().crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p); };
/** his hand at the lens: wrist / directions in camera space (x right, y up, z toward us), the elbow gives the forearm */
const LensHand: React.FC<{ cam: THREE.Matrix4; h: FH; elbow: V3 }> = ({ cam, h, elbow }) => {
  const m = cam.clone().multiply(handM(h));
  const w = new THREE.Vector3(...h.wrist), d = new THREE.Vector3(...elbow).sub(w).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d), s = h.s ?? 1;
  return (<><HandC matrix={m} pose={h.pose} skin={HERO.skin} side={h.side} fore={foreOf(m, new THREE.Vector3(...elbow).applyMatrix4(cam), h.side)} gain={0.93} tint={0.3} res={0.0015} />
    <Toon geo={taper(0.034, 0.044, 0.2, 0.04, 5)} color={HERO.hoodie} matrix={cam.clone().multiply(new THREE.Matrix4().compose(w.clone().addScaledVector(d, 0.03 * s), q, new THREE.Vector3(s, s, s)))} seed={3} gain={0.92} shadows={false} /></>);
};
const TALK = beats(W.somebody - 1, CUT.s5b);
const mouthOpen = (f: number) => TALK.some(([a, b]) => f >= a && f < b);
const s5a = sh("05a-grandma", CUT.s5a, CUT.s5b, "interior", [{ f: CUT.s5a, cut: true, pos: (f) => { const u = u01(f, CUT.s5a, CUT.s5b); return [0.58 + 0.012 * S(f / 13), 1.72 + 0.008 * S(f / 9 + 1), lerp(0.76, 0.56, u)]; }, look: (f) => [0.6 + 0.01 * S(f / 13), 1.262 + 0.006 * S(f / 9), GP[2]], fov: 36 }],
  ({ f, cam }) => {
    const sob = 0.5 + 0.5 * S((f - 303) * 0.72), wail = 1 - ss(334, 340, f), dab = S((f - 303) / 7);
    const e = f < 338 ? exprs(f, [[0, "cry"]]) : { ...exprs(f, [[0, "cry"], [338, "ohno"]]), ...(mouthOpen(f) ? { expr: f >= W.robbed - 1 && f < W.bank2 - 8 ? ("cry" as const) : ("blowOpen" as const) } : {}) };
    const a: Act = { pose: { ...STANDG, spine: [3 + 2.2 * sob * (0.4 + 0.6 * wail), 0, 1.5 * S(f / 15)], head: [-3 - 3 * sob * wail, 0, 5 + 2 * S(f / 12)] }, t: tt(f), position: GP, rotationY: 0, look: [-3, 0, 0], ...e };
    const w: V3 = [-0.225, 1.3 + 0.012 * dab, 0.2], hand = hnd(a, -1, w, [0.42, 0.9, -0.12], [0.75, -0.3, -0.5], HOLD, { k: GK, s: 1.08, pole: [-0.9, 0.2, 0.2] });
    const head = youMats(placed(GRANDMA, withHands(GRANDMA, a, [hand]))).head, hk = handM(hand).multiply(mtx([0.112, 0.05, 0.0], [0.3, 0.2, -0.3], 1.12));
    const C = camM(cam), D = 0.42, k = 1.34, H = 2 * D * Math.tan((cam.fov * Math.PI) / 360), drift: V3 = [0.0012 * S(f / 17), 0.0016 * S(f / 12), 0], P = C.clone().multiply(mtx([drift[0], drift[1] + 0.002, -D], [0, 0, 0.006 * S(f / 19)], k)), hw = (HP.w * k) / 2;
    const lens = (sd: 1 | -1): { h: FH; elbow: V3 } => {
      const h: FH = { side: sd, wrist: [-sd * (hw + 0.046) + drift[0], -0.15 + drift[1], -D - 0.03], dir: [sd * 0.45, 0.86, -0.24], palm: [sd * 0.42, 0.1, 0.9], pose: HOLD, s: 1.5 };
      const T = new THREE.Vector3(-sd * (hw - 0.012) + drift[0], -0.072 + drift[1], -D + (HP.d / 2) * k + 0.0125).applyMatrix4(handM(h).invert());
      return { h: { ...h, pose: handPose({ index: [5, -6, 2], middle: [1, -6, 2], ring: [-3, -5, 3], pinky: [-7, -4, 4], thumb: [T.x, T.y, -sd * T.z] }) }, elbow: [-sd * (hw + 0.16), -0.46, -D + 0.02] };
    };
    const L = lens(1), R = lens(-1), DW = D + 0.16;
    return (<>
      <LookRig look="interior" background sunWorld={[-0.6, 0.62, 0.62]} target={[GP[0], 1.1, GP[2]]} shadowSize={1.3} keyColor="#ffdcae" keyI={2.0} sky="#ffe9d0" ground="#8a6a54" fillI={0.85} bg="#141c3a" envI={0.4} />
      <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.35} />
      <MomKitchen />
      <mesh position={[(KITCHEN.win[0] + KITCHEN.win[1]) / 2, 1.6, KITCHEN.zb - 0.32]} layers={NOINK} material={memo("v17:nightYard", () => new THREE.MeshBasicMaterial({ color: "#1a2a5e", fog: false }))}><planeGeometry args={[2.4, 1.9]} /></mesh>
      <pointLight position={[KITCHEN.lamp[0], KITCHEN.lamp[1] - 0.08, KITCHEN.lamp[2]]} color="#ffc98a" intensity={2.2} distance={4.5} decay={1.4} />
      <Man s={GRANDMA} a={a} hands={[hand]} seed={12} feet={false} /><Tears m={head} f={f} /><GranHair m={head} /><Hankie matrix={hk} />
      <CallFrame matrix={P} f={f} secs={7 + Math.floor((f - CUT.s5a) / 30)} view={[H * 0.5625 * (DW / D) * 1.04, H * (DW / D) * 1.04]} wall={{ m: C.clone().multiply(mtx([drift[0] * (DW / D), (drift[1] + 0.002) * (DW / D), -DW])), hole: (k * DW * 1.03) / D }} />
      <Late><LensHand cam={C} h={L.h} elbow={L.elbow} /><LensHand cam={C} h={R.h} elbow={R.elbow} /></Late>
    </>);
  }, { bloom: 0.3 });
const STANDG: PoseDef = { hipL: [0, 0, 3], hipR: [0, 0, -3], spine: [2, 0, 0], shL: [4, 0, 8], elL: -18, shR: [4, 0, -8], elR: -18 };

// ================================================================ s5b + s6a: his face in the light of the screen
/** the phone in his right hand, its screen toward his face */
const heldPhone = (a: Act, p: V3) => { const m = faceTo(toW(a, p), toW(a, [0.02, 1.26, 0.1]), 0.06); const h = new THREE.Vector3(0.006, -0.112, -0.036).applyMatrix4(m), d = new THREE.Vector3(0.05, 1, -0.02).transformDirection(m), n = new THREE.Vector3(0.12, 0.05, 1).transformDirection(m); return { m, h: { side: -1, wrist: h.toArray() as V3, dir: d.toArray() as V3, palm: n.toArray() as V3, pose: handPose({ index: [16, 16, 20], middle: [5, 16, 22], ring: [-6, 18, 24], pinky: [-18, 20, 26], thumb: [0.085, 0.052, 0.058] }), pole: [-0.9, 0.3, 0.1], s: 1.2 } as FH }; };
const lapHand = (a: Act) => hnd(a, 1, [0.17, 0.665, 0.25], [-0.02, -0.4, 0.92], [0, -0.92, -0.4], HAND.rest, { pole: [0.9, 0.5, -0.4] });
const s5b = sh("05b-gone", CUT.s5b, CUT.s6a, "interior", move(CUT.s5b, CUT.s6a, [-0.02, 1.3, 1.78], [-0.06, 1.28, 1.6], [-0.12, 1.172, 0.26], [-0.12, 1.177, 0.26], 38, 38),
  ({ f }) => {
    const u = ss(W.money - 2, W.money + 8, f), v = ss(W.gone - 1, W.gone + 6, f), gulp = Math.exp(-(((f - 433) / 3) ** 2));
    const a = him(f, sit(4, { spine: [4 - 3 * u, 0, 0], neck: [2 - 2 * v, 0, 0], head: [2 - 3 * v + 2.5 * gulp, 0, 2 * u] }), { look: [-7, -12 + 2 * v, 0], ...exprs(f, [[0, "smirk"], [402, "worried"], [W.gone + 2, "panic"]]) }, 0.6);
    const h = heldPhone(a, [-0.105, 0.998, 0.335]);
    return (<><HomeRoom light="phone" target={[-0.1, 1.1, 0.2]} size={0.9} /><Things f={f} phone={false} /><Man s={HERO} a={a} hands={[h.h, lapHand(a)]} gain={1.03} tint={0.6} /><ScreenGlow p={toW(a, [-0.07, 0.98, 0.24])} w={0.5} h={0.42} o={0.24} /><HomePhone matrix={h.m} ui={{ mode: "ring", pulse: 0 }} f={f} /><pointLight position={toW(a, [-0.05, 1.02, 0.27])} color="#bcd4ff" intensity={0.35} distance={1.1} decay={1.7} /></>);
  }, { dof: { blur: 5, focus: [-0.12, 1.26, 0.4] } });

const s6a = sh("06a-look", CUT.s6a, CUT.s6b, "interior", move(CUT.s6a, CUT.s6b, [-0.4, 1.5, 2.5], [-0.35, 1.48, 2.4], [0.09, 1.0, 0.5], [0.09, 1.0, 0.5], 42, 42),
  ({ f }) => {
    const h1 = ss(CUT.s6a + 11, CUT.s6a + 31, f), g = lerp(0, 1, h1);
    const a = him(f, sit(3), { look: [lerp(-9, 38, g), lerp(-14, -27, g), 3 * g], ...exprs(f, [[0, "panic"], [CUT.s6a + 7, "forced"]]) }, 0.25);
    const h = heldPhone(a, [-0.1, 0.93, 0.33]);
    return (<><HomeRoom target={[0, 0.9, 0.4]} size={1.6} /><Things f={f} phone={false} /><Man s={HERO} a={a} hands={[h.h, lapHand(a)]} /><HomePhone matrix={h.m} ui={{ mode: "ring", pulse: 0 }} f={f} /></>);
  }, { dof: { blur: 3, focus: [-0.1, 1.2, 0.45] } });

// ================================================================ s6b: the envelope
const s6b = sh("06b-envelope", CUT.s6b, CUT.s7a, "interior", move(CUT.s6b, CUT.s7a, [0.045, 1.235, 0.305], [0.09, 1.165, 0.395], [0.298, 0.787, 0.935], [0.305, 0.796, 0.93], 39, 38),
  ({ f }) => (<><HomeRoom light="pov" target={[0.2, 0.6, 1.0]} size={1.3} /><Things f={f} phone={false} /></>), { dof: { blur: 4, focus: [0.29, 0.8, 0.93] } });

// ================================================================ s7a: the hat goes on, the bag goes back
const s7a = sh("07a-hat", CUT.s7a, CUT.s7b, "interior", [{ f: CUT.s7a, cut: true, pos: (f) => lerp3([-0.1, 1.44, 2.66], [0.0, 1.5, 2.98], u01(f, CUT.s7a, CUT.s7b)), look: (f) => lerp3([0.02, 1.06, 0.5], [0.08, 1.16, 0.5], ss(CUT.s7a + 6, CUT.s7b, f)), fov: 44 }],
  ({ f }) => {
    const tug = ss(522, 530, f), bend = ss(530, 542, f), up = ss(544, 561, f), B = TABLE.bag, k2 = (a: number, b: number, c: number) => lerp(lerp(a, b, bend), c, up);
    const st: PoseDef = { root: [0, k2(-0.215, -0.1, 0), k2(-0.05, 0.1, 0.24)], pelvis: [k2(-4, 30, 2), 6 * bend * (1 - up), 0], spine: [k2(6, 24, -1), 8 * bend * (1 - up), -3 * up], neck: [k2(0, -16, 0), 0, 0], head: [k2(-2, -24, 0), 0, 3 * up], ikFL: { ankle: [0.12, 0.08, 0.29], yaw: 8 }, ikFR: { ankle: [-0.12, 0.08, 0.29], yaw: 8 } };
    const a = him(f, st, { look: [k2(0, 24, 8), k2(2, -8, 2), 0], ...exprs(f, [[0, "determined"]]) }, 0.35);
    const yaw = lerp(B.yaw, 0.85, up), bm = mtx(lerp3(B.p, [0.31, TY + 0.075, 0.63], up), [0, yaw, 0]), g = bagGrip(1), gw = new THREE.Vector3(g[0], g[1], g[2]).applyMatrix4(bm);
    const hat = (sd: 1 | -1) => toW(a, [sd * 0.232, 1.3 - 0.035 * tug, 0.07]), pal: V3 = [-Math.sin(yaw), 0, -Math.cos(yaw)], grip: V3 = [gw.x - pal[0] * 0.024, gw.y + 0.086, gw.z - pal[2] * 0.024];
    const bow = (u: number) => Math.sin(Math.PI * u), go = ss(530, 542, f), rr = ss(530, 541, f), L = lerp3(hat(1), grip, go), Rw = lerp3(hat(-1), toW(a, [-0.25, k2(0.8, 0.72, 0.76), k2(0.1, 0.24, 0.29)]), rr);
    const lh: FH = { side: 1, wrist: [L[0] + 0.1 * bow(go), L[1], L[2] + 0.12 * bow(go)], dir: lerp3([-0.62, 0.78, 0.05], [0, -1, 0.02], go), palm: lerp3([-0.78, -0.62, -0.1], pal, go), pose: go > 0.85 ? FIST : HOLD, pole: [0.9, 0.35, -0.2], s: 1.2 };
    const rh: FH = { side: -1, wrist: [Rw[0] - 0.1 * bow(rr), Rw[1], Rw[2] + 0.2 * bow(rr)], dir: lerp3([0.62, 0.78, 0.05], [0.06, -1, 0.12], rr), palm: lerp3([0.78, -0.62, -0.1], [1, 0.05, -0.1], rr), pose: rr > 0.7 ? FIST : HOLD, pole: [-0.9, 0.35, -0.2], s: 1.2 };
    return (<><HomeRoom target={[0, 0.9, 0.5]} seated={false} /><HomePhone matrix={phoneFlat()} ui={{ mode: "dark" }} f={f} /><LootBag matrix={bm} closed carry={ss(526, 534, f)} /><Man s={HERO_NIGHT} a={a} hands={[lh, rh]} /></>);
  }, { dof: { blur: 3, focus: [-0.05, 1.25, 0.4] } });

export const shots_home = (): Shot[] => [s2, s3, s4, s5a, s5b, s6a, s6b, s7a];
