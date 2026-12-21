// What If 12 "Million by Midnight", shots 1-9: the hook, the card, the house, the car, the watch, the closing stores, the all-night store. Hard cuts; one smooth camera move per shot.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { bikeAt, ridePath, riderPose } from "../../world/last/bike";
import { Supercar } from "../../world/ten/showroom";
import { HouseFront, HouseRig } from "../../world/death/houseB";
import { PartsB, Parts, cyl } from "../../world/death/kitB";
import { std } from "../../world/ten/motelKit";
import { Blob } from "../../world/vault/extras";
import { gl5 } from "../../world/usb/kitB";
import { Card, M1, Sign, Sold } from "../../world/midnight/kit";
import { Couch, PaperBurst, PaperStack, Tv, TV, PG } from "../../world/midnight/loot";
import { BigSign, BikeAt, BIKE_X, COUCHES, DayTown, Hall, NightTown, Showroom, StoreOutside, TV_AT, WatchShop } from "../../world/midnight/places";
import { Act, balance, cardAt, cardW, cu, clamp01, CUT, D2R, Ex, exprs, faceTo, FIST, HAND, Hero, hnd, hop, lerp, lerp3, liveOn, mixPose, move, mtx, P, PoseDef, runPose, S, sh, SPLAY, ss, STAND, Stranger, TAU, tt, u01, V3, yawTo, toW } from "./act";
import { REALTOR } from "./cast";
import { W } from "./timeline";
const e = (f: number, k: [number, Ex][]) => exprs(f, k);

// ================================================================ s1: the stranger and the card (also the loop's end)
export const SP: V3 = [0.6, 0, -6.95];
export const CAM0 = { pos: [-0.56, 1.5, -7.14] as V3, look: [0.1, 1.5, -7.14] as V3, fov: 40 };
const CARD0: V3 = [0.1, 1.5, -7.14];
/** f may run below 0: the last shot counts toward the first frame */
export const strangerAct = (f: number): Act => ({ pose: liveOn({ ...STAND, spine: [0, 0, 0], shL: [4, 0, 8], elL: -20 }, f, 0.7), t: tt(f), position: SP, rotationY: -90, look: [0, 2], expr: "smirk" });
export const StrangerCard: React.FC<{ f: number; v: number; glow?: number }> = ({ f, v, glow = 0.35 }) => {
  const a = strangerAct(f), m = faceTo([CARD0[0], CARD0[1] + 0.004 * S(f / 11), CARD0[2]], [CAM0.pos[0], 1.5, CAM0.pos[2]], 0.02 * S(f / 17), 0), c = cardAt(a, [0, 0, 0], [0, 0, 0]);
  void c; const h = cardFrom(m);
  return <><Stranger a={a} hands={[h]} /><Card matrix={m} v={v} glow={glow} /></>;
};
import { holdCard } from "./act";
const cardFrom = (m: THREE.Matrix4) => holdCard(m, { along: -0.045, pole: [-0.7, 0.2, -0.3] });
const pull = (f: number) => gl5(4, 64, f);
const s1a = sh("1a-card", CUT.s1a, CUT.s1b, "night", [{ f: 0, cut: true, pos: (f) => lerp3(CAM0.pos, [-1.75, 1.46, -6.75], pull(f)), look: (f) => lerp3(CAM0.look, [0.6, 1.62, -6.98], pull(f)), fov: (f) => lerp(CAM0.fov, 43, pull(f)) }],
  ({ f }) => (<><NightTown target={[0, 1, -6.6]} t={11.6} clock={false} /><StrangerCard f={f} v={1000000} /></>), { dof: { blur: (f) => 5 - 2 * pull(f), focus: () => [0.1, 1.5, -7.1] } });
const sweep = (f: number) => lerp(9.02, 12, gl5(CUT.s1b - 2, W.mid + 9, f));
const s1b = sh("1b-midnight", CUT.s1b, CUT.s2a, "night", move(CUT.s1b, CUT.s2a, [0.2, 2.35, -7.35], [0.75, 2.6, -7.1], [3.1, 3.86, -6.1], [3.1, 3.78, -6.1], 42, 38),
  ({ f }) => (<><NightTown target={[2, 1, -6.6]} t={sweep(f)} clockGlow={f > W.mid + 8 ? 1.25 : 0.95} /></>));

// ================================================================ s2: one cent; everything gone
const P2: V3 = [0.7, 0, -6.95];
const A2 = { position: P2, rotationY: -90 }, C2 = cu(A2);
const s2a = sh("2a-cent", CUT.s2a, CUT.s2b, "night", C2.cam(CUT.s2a, CUT.s2b, 0.14),
  ({ f }) => { const a: Act = { pose: liveOn({ ...STAND, head: [6, 4, 3 * S(f / 5)] }, f, 1), t: tt(f), ...A2, look: [-4, -6], ...e(f, [[0, "worried"], [116, "ohno"]]) }, c = cardW(C2.at(0.38, 0.645), C2.pos, { roll: 0.03 * S(f / 7) });
    return (<><NightTown target={[0.4, 1, -6.8]} t={11.98} clock={false} /><Hero a={a} hands={[c.h, hnd(a, 1, [0.27, 1.24, 0.18], [-0.1, 1, 0.1], [-0.7, 0, 0.5], SPLAY)]} /><Card matrix={c.m} v={0.01} glow={0.7} k={1.5} /></>); }, { dof: { blur: 3, focus: [0.45, 1.4, -6.95] } });
/** the loot on the road: where each thing stands (base on the roadway) */
const RY = -0.15;
export const LOOT: { k: "car" | "couch" | "tv" | "bike"; p: V3; yaw: number; i: number }[] = [
  { k: "tv", p: [2.3, RY + 0.45, -4.2], yaw: -1.35, i: 0 }, { k: "tv", p: [2.3, RY + 1.2, -4.2], yaw: -1.5, i: 3 }, { k: "tv", p: [2.3, RY + 1.95, -4.2], yaw: -1.3, i: 4 },
  { k: "bike", p: [1.1, RY, -2.15], yaw: -2.2, i: 1 }, { k: "bike", p: [1.9, RY, -1.75], yaw: -2.0, i: 6 }, { k: "couch", p: [3.4, RY, -2.95], yaw: -1.5, i: 1 }, { k: "car", p: [5.6, RY, -2.6], yaw: -1.05, i: 0 },
];
/** dy(i) lifts thing i, tilt(i) rocks it */
export const Loot: React.FC<{ dy: (i: number) => number; tilt?: (i: number) => number }> = ({ dy, tilt = () => 0 }) => <>{LOOT.map((l, i) => { const y = dy(i); if (y > 9) return null; const q = tilt(i), p: V3 = [l.p[0], l.p[1] + y, l.p[2]], o = 0.75 * (1 - ss(0.05, 1.6, y)), sz = l.k === "car" ? [2.6, 5.0] : l.k === "couch" ? [1.3, 2.4] : l.k === "bike" ? [0.6, 1.9] : [1.4, 0.5];
  return (<React.Fragment key={i}>
    {l.k === "car" ? <group position={p} rotation={[q, l.yaw, q * 0.6]}><Supercar color="#c4151b" /></group> : l.k === "couch" ? <Couch matrix={mtx(p, [q, l.yaw, q])} color={COUCHES[l.i][2]} pillow={COUCHES[l.i][3]} /> : l.k === "tv" ? <Tv matrix={mtx(p, [q, l.yaw, q])} i={l.i} legs={i === 0} /> : <group position={p} rotation={[q, l.yaw - RIDE_YAW, q]}><group position={[-RIDE_X(l.i), -RIDE_Y, -RIDE_Z]}><Ride i={l.i} /></group></group>}
    {l.k === "tv" && i > 0 ? null : <Blob p={[l.p[0], RY + 0.006 + i * 0.0006, l.p[2]]} sx={sz[0]} sz={sz[1]} yaw={l.yaw} o={o} />}
  </React.Fragment>); })}</>;
const UP = [2, 1, 0, 3, 4, 5, 6].map((o) => CUT.s2b + 16 + o * 4.2);
const flyUp = (t0: number, f: number) => { const t = Math.max(0, f - t0) / 30; return 13 * t * t; };
const s2b = sh("2b-lost", CUT.s2b, CUT.s3a, "night", move(CUT.s2b, CUT.s3a, [-3.2, 1.35, -3.35], [-2.5, 1.4, -3.3], [1.2, 1.35, -3.2], [1.0, 1.55, -3.2], 50, 48),
  ({ f }) => { const l = ss(W.lost - 2, W.lost + 10, f), d = ss(W.everything1 + 10, W.everything1 + 22, f), a: Act = { pose: liveOn({ ...STAND, spine: [lerp(1, -6, l) + 12 * d, 0, 0], head: [lerp(0, -14, l) + 22 * d, 10 * S(f / 6) * (1 - d), 0], shL: [-30 * l * (1 - d), 0, 12 + 110 * l * (1 - d)], elL: -20, shR: [-30 * l * (1 - d), 0, -12 - 110 * l * (1 - d)], elR: -20 }, f, 1), t: tt(f), position: [0.35, RY, -3.25], rotationY: -90, ...e(f, [[0, "worried"], [W.lost - 3, "shock"], [W.everything1 + 12, "sad"]]) };
    return (<><NightTown target={[1, 1, -3.2]} t={12} /><Hero a={a} watch={undefined} ground={RY} /><Loot dy={(i) => flyUp(UP[i], f)} tilt={(i) => 0.05 * S(f * 1.4 + i) * ss(UP[i] - 10, UP[i] - 2, f) + 0.5 * Math.max(0, f - UP[i]) / 30} /></>); });

// ================================================================ s3: a stranger hands you a card
const SD: V3 = [0.98, 0, -6.42], HD: V3 = [0.95, 0, -7.52];
const s3a = sh("3a-give", CUT.s3a, CUT.s3b, "day", move(CUT.s3a, CUT.s3b, [-2.25, 1.5, -7.3], [-2.1, 1.5, -7.2], [1.0, 1.48, -6.98], [1.0, 1.5, -6.96], 54, 53),
  ({ f }) => { const g = ss(W.stranger + 4, W.hands + 2, f), take = ss(W.hands + 2, W.card1, f), s: Act = { pose: liveOn({ ...STAND, spine: [3 * g, 0, 0] }, f, 0.6), t: tt(f), position: SD, rotationY: 244, look: [-34, 0], ...e(f, [[0, "smirk"]]) }, h: Act = { pose: liveOn({ ...STAND, spine: [4 * take, 0, 0], head: [4 * take, 0, 0] }, f, 1), t: tt(f), position: HD, rotationY: -22, look: [-4, -2], ...e(f, [[0, "curious"], [W.hands + 4, "wonder"]]) };
    const m = faceTo(lerp3([0.74, 1.0, -6.72], [0.68, 1.27, -6.9], g), [-1.75, 1.5, -7.2], 0.04 * S(f / 15)), hh = hnd(h, 1, lerp3([0.28, 0.85, 0.12], [0.24, 1.2, 0.36], take), lerp3([0, -1, 0.1], [-0.3, 0.35, 0.9], take), lerp3([-1, 0, 0], [0, 1, 0.2], take), mixPose(HAND.relaxed, HAND.open, take));
    return (<><DayTown target={[0.9, 1, -7]} t={10} /><Stranger a={s} hands={[holdCard(m, { along: 0.05, pole: [-0.7, 0.2, -0.3] })]} /><Hero a={h} hands={[hh]} /><Card matrix={m} v={1000000} glow={0.2} /></>); }, { dof: { blur: 2.5, focus: [0.7, 1.4, -7] } });
const A3: V3 = [0.85, 0, -7.0], C3 = cu({ position: A3, rotationY: -90 });
const s3b = sh("3b-million", CUT.s3b, CUT.s4a, "day", C3.cam(CUT.s3b, CUT.s4a, 0.16),
  ({ f }) => { const g0 = W.go + 5, go = clamp01((f - g0) / 16), run = ss(W.go + 1, W.go + 8, f), z = -7.0 + 1.7 * go ** 1.6, a: Act = { pose: [{ pose: liveOn({ ...STAND, spine: [-3, 0, 0] }, f, 1) }, { pose: runPose, w: run, t: (f - W.go) / 30 }], t: tt(f), position: [0.85 - 0.1 * go, 0, z], rotationY: lerp(-90, -20, run), look: [-5 * (1 - run), -6], ...e(f, [[0, "wonder"], [W.one1 + 4, "gasp"], [W.go - 4, "determined"]]) };
    const p0 = C3.at(0.38, 0.645), c = cardW(lerp3(p0, toW(a, [-0.1, 1.26, 0.43]), run), run > 0.6 ? toW(a, [-0.1, 1.4, 3]) : C3.pos, { roll: 0.03 * S(f / 9) });
    return (<><DayTown target={[0.5, 1, -6.8]} t={10.02} clock={false} /><Hero a={a} hands={[c.h, hnd(a, 1, [0.27, 1.18, 0.18], [-0.1, 1, 0.2], [-0.6, 0, 0.6], SPLAY)]} /><Card matrix={c.m} v={1000000} glow={0.35} /></>); }, { dof: { blur: 2.5, focus: [0.6, 1.4, -7] } });
// ================================================================ s4: the house
const postP = (): Parts => { const Q: Parts = {}; cyl(Q, "w", [0, 0, 0], 0.035, 0.035, 2.05, 14); return Q; };
const ForSale: React.FC<{ p: V3; yaw: number }> = ({ p, yaw }) => (<group position={p} rotation={[0, yaw, 0]}><PartsB id="v12salepost" build={postP} mats={{ w: M1("white", () => std("#f7f3e8", 0.6)) }} /><Sign p={[0, 2.3, 0.05]} w={1.2} h={0.72} text="FOR SALE" o={{ bg: "#d3322c", fg: "#fff", border: "#fff3d8", sub: "DREAM HOUSE", subSize: 0.16, size: 0.36 }} back /></group>);
const HH: V3 = [-0.4, 0, 2.35], RR: V3 = [-1.18, 0, 2.05];
const House: React.FC = () => (<><HouseRig mode="day" target={[-0.8, 0.8, 2]} /><HouseFront evening={0} /><ForSale p={[-0.82, 0, 0.9]} yaw={0.04} /></>);
const realtor = (f: number, talk: boolean): { a: Act; h: ReturnType<typeof hnd>[] } => { const g = S(f / 5.5), a: Act = { pose: liveOn({ ...STAND, hipL: [0, 0, 2], hipR: [0, 0, -4] }, f, 1), t: tt(f), position: RR, rotationY: 42, look: [6, 0], ...e(f, talk ? [[0, "smile"], [W.great, "talk"], [W.month + 12, "smile"]] : [[0, "smile"]]) }; return { a, h: [hnd(a, -1, [-0.36, 1.12 + 0.04 * g, 0.26], [-0.5, 0.6, 0.6], [0.2, 0.75, 0.6], HAND.open, { k: 0.99 })] }; };
const s4a = sh("4a-house", CUT.s4a, CUT.s4b, "day", move(CUT.s4a, CUT.s4b, [-0.6, 1.5, 4.95], [-0.76, 1.5, 4.85], [-0.74, 1.62, 1.2], [-0.78, 1.58, 1.2], 57, 55),
  ({ f }) => { const t = (f - CUT.s4a) / 30, arr = clamp01(t / 0.6), r = 1 - ss(0.75, 1, arr), a: Act = { pose: [{ pose: liveOn({ ...STAND, spine: [4, 0, 0] }, f, 1) }, { pose: runPose, w: r, t }], t: tt(f), position: lerp3([1.0, 0, 3.6], HH, 1 - (1 - arr) ** 2), rotationY: lerp(-120, -42, ss(0.6, 1, arr)), look: [6 * r, 0], ...e(f, [[0, "laugh"]]) }, c = cardAt(a, [-0.12, 1.3, 0.44], [-0.5, 1.5, 4.9]), R = realtor(f, false);
    return (<><House /><P s={REALTOR} a={R.a} hands={R.h} seed={3} /><Hero a={a} hands={[c.h]} /><Card matrix={c.m} v={1000000} glow={0.2} /></>); });
const LAND = W.paper + 1;
const s4b = sh("4b-paper", CUT.s4b, CUT.s4c, "day", move(CUT.s4b, CUT.s4c, [-0.78, 1.45, 4.85], [-0.76, 1.42, 4.65], [-0.78, 1.36, 2.1], [-0.76, 1.34, 2.1], 55, 53),
  ({ f }) => { const R = realtor(f, true), t = (f - LAND) / 30, n = Math.max(0, f - LAND), sag = f < LAND ? 0 : 0.09 * (1 - Math.exp(-n / 3)) + 0.05 * Math.exp(-n / 5) * S(n / 1.7), y = -sag, h = 0.3 + 0.24 * ss(W.paper + 12, W.month + 2, f), a: Act = { pose: { root: [0, y, -0.03], pelvis: [2, 0, 0], spine: [lerp(2, -9, ss(LAND, LAND + 4, f)), 0, 2 * S(f / 4) * ss(LAND, LAND + 5, f)], neck: [0, 0, 0], head: [lerp(0, -9, ss(LAND, LAND + 6, f)), 0, 0], ikFL: { ankle: [0.13, 0.08, 0.03], yaw: 12 }, ikFR: { ankle: [-0.13, 0.08, 0], yaw: 12 } }, t: tt(f), position: HH, rotationY: -14, look: [f < LAND ? -14 : 0, 0], ...e(f, [[0, "laugh"], [LAND - 2, "shock"], [W.month - 4, "deadpan"]]) };
    const base: V3 = [0, 0.93 + y, 0.34], arms = [1, -1].map((s) => hnd(a, s as 1 | -1, [s * 0.215, 0.9 + y, 0.2], [-s * 0.35, 0.05, 1], [-s * 0.15, 1, 0], HAND.open)), fall = f < LAND ? 4.9 * 5 * t * t : 0;
    return (<><House /><P s={REALTOR} a={R.a} hands={R.h} seed={3} /><Hero a={a} hands={arms} /><PaperStack matrix={mtx(toW(a, [base[0], base[1] + 0.025 + fall, base[2]]), [0, a.rotationY * D2R + Math.PI / 2 + 0.06, 0])} h={Math.round(h / 0.052) * 0.052} /></>); });
const s4c = sh("4c-nope", CUT.s4c, CUT.s5a, "day", move(CUT.s4c, CUT.s5a, [-0.52, 1.46, 4.1], [-0.5, 1.46, 3.9], [-0.42, 1.42, 2.3], [-0.42, 1.42, 2.3], 42, 40),
  ({ f }) => { const k = ss(CUT.s4c, CUT.s4c + 6, f), a: Act = { pose: liveOn({ ...STAND, head: [0, 13 * S((f - W.nope) / 3.1) * ss(W.nope - 2, W.nope + 3, f), 0] }, f, 1), t: tt(f), position: HH, rotationY: -6, ...e(f, [[0, "deadpan"]]) }, arms = [1, -1].map((s) => hnd(a, s as 1 | -1, lerp3([s * 0.2, 1.0, 0.3], [s * 0.46, 1.24, 0.14], k), lerp3([-s * 0.3, 0, 1], [s * 0.75, 0.55, 0.3], k), [0, 1, 0.3], HAND.open));
    const clear2 = (v: THREE.Vector3) => [v.x + (v.x > -0.45 ? 0.35 : -0.35), v.y, v.z] as V3, eye: V3 = [-0.5, 1.46, 3.95], face: V3 = [HH[0], 1.5, HH[2] + 0.1], clear = (p: V3): V3 => { const E = new THREE.Vector3(...eye), d = new THREE.Vector3(...face).sub(E), L = d.length(); d.divideScalar(L); const q = new THREE.Vector3(...p), s = q.clone().sub(E).dot(d); const near = E.distanceTo(q); if (near < 1.15) { const w = q.clone().sub(E).multiplyScalar(1.15 / Math.max(near, 0.05)); return clear2(E.clone().add(w)); } if (s < 0.05 || s > L + 0.3) return p; const c = E.clone().addScaledVector(d, s), o = q.clone().sub(c), n = o.length() || 1e-3, R = 0.3 * Math.min(1, s / L) + 0.2; return n > R ? p : (c.addScaledVector(o, R / n).toArray() as V3); };
    return (<><House /><P s={REALTOR} a={{ ...realtor(f, false).a, ...e(f, [[0, "shock"]]) }} seed={3} /><Hero a={a} hands={arms} /><PaperBurst t={(f - CUT.s4c) / 30 + 0.1} at={[HH[0] + 0.02, 1.1, HH[2] + 0.35]} n={54} clear={clear} v={1.1} /></>); });

// ================================================================ s5: the sports car
const CARP: V3 = [8, 0.12, -13.06], CY = 0.93;
const s5a = sh("5a-car", CUT.s5a, CUT.s5b, "day", move(CUT.s5a, CUT.s5b, [13.3, 1.55, -9.5], [12.9, 1.4, -9.7], [9.9, 1.35, -12.0], [9.95, 1.25, -12.0], 55, 52),
  ({ f }) => { const t = (f - CUT.s5a) / 30, arr = clamp01(t / 0.5), r = 1 - ss(0.7, 1, arr), j = hop(f, 15, 0.16), a: Act = { pose: [{ pose: j.pose }, { pose: runPose, w: r, t }], t: tt(f), position: [lerp(11.7, 10.75, arr), 0.12 * (1 - ss(10.9, 11.2, lerp(11.7, 10.75, arr))) + j.y * (1 - r), lerp(-13.4, -11.75, arr)], rotationY: lerp(-40, 48, ss(0.5, 1, arr)), ...e(f, [[0, "wonder"], [W.sports, "laugh"]]) };
    return (<Showroom><Supercar position={CARP} yaw={CY} color="#c4151b" /><Hero a={a} ground={0.12 * (1 - ss(10.9, 11.2, a.position[0]))} /></Showroom>); }, { bloom: 0.2 });
const A5 = { position: [10.55, 0.12, -11.5] as V3, rotationY: 53 }, C5 = cu(A5);
const s5b = sh("5b-300k", CUT.s5b, CUT.s6, "day", C5.cam(CUT.s5b, CUT.s6, 0.16),
  ({ f }) => { const a: Act = { pose: liveOn({ ...STAND, spine: [-2, 0, 0], head: [2, 0, 4 * S(f / 8)] }, f, 1), t: tt(f), ...A5, look: [-4, -5], ...e(f, [[0, "laugh"], [W.gone - 4, "wonder"], [W.gone + 8, "smirk"]]) }, c = cardW(C5.at(0.38, 0.645), C5.pos, { roll: 0.03 * S(f / 9) });
    return (<Showroom><Supercar position={CARP} yaw={CY} color="#c4151b" /><Hero a={a} hands={[c.h, hnd(a, 1, [0.3, 1.26, 0.16], [0.1, 1, 0.1], [-0.2, 0, -1], FIST)]} ground={0.12} /><Card matrix={c.m} v={balance(f)} glow={0.4} /></Showroom>); }, { bloom: 0.2, dof: { blur: 3, focus: C5.at(0.5, 0.4, 0.15) } });
// ================================================================ s6: the gold watch
const A6 = { position: [0, 0, 0.1] as V3, rotationY: 0 }, C6 = cu(A6, 1.45, 1.34);
const W6: V3 = [0.165, 1.31, 0.4];
const s6 = sh("6-watch", CUT.s6, CUT.s7a, "interior", [{ f: CUT.s6, cut: true, pos: (f) => lerp3([0.26, 1.36, 1.02], C6.pos, ss(CUT.s6 + 10, W.twoH + 4, f)), look: (f) => lerp3([0.17, 1.25, 0.4], C6.look, ss(CUT.s6 + 10, W.twoH + 4, f)), fov: (f) => lerp(40, 43, ss(CUT.s6 + 10, W.twoH + 4, f)) }],
  ({ f }) => { const c1 = ss(W.twoH - 12, W.twoH - 1, f), a: Act = { pose: liveOn({ ...STAND, spine: [-2, 0, 0], head: [3, lerp(12, -6, c1), 0] }, f, 1), t: tt(f), ...A6, look: [lerp(10, -6, c1), -5], ...e(f, [[0, "wonder"], [W.watch1 + 8, "laugh"]]) }, c = cardW(lerp3(toW(a, [-0.2, 0.92, 0.4]), C6.at(0.29, 0.645, 0.47), c1), C6.pos);
    const tw = S(f / 6), L = hnd(a, 1, [W6[0], W6[1] + 0.006 * tw, W6[2] - 0.1], [-0.1 + 0.04 * tw, 1, 0.02], [0.1, 0, -1], FIST, { pole: [0.36, 0.2, 0.35] });
    return (<><WatchShop /><Hero a={a} hands={[c.h, L]} watch={[0.12 * tw, 0.1, 1]} wt={2.2} /><Card matrix={c.m} v={balance(f)} glow={0.3} /></>); }, { dof: { blur: 3, focus: [0.1, 1.35, 0.45] } });
// ================================================================ s7: nine p.m., the stores close
const s7a = sh("7a-nine", CUT.s7a, CUT.s7b, "night", move(CUT.s7a, CUT.s7b, [-1.35, 1.1, -7.2], [-1.2, 1.12, -7.15], [3.1, 2.36, -6.72], [3.1, 2.3, -6.72], 57, 55),
  ({ f }) => { const g0 = W.nine + 24, t = (f - g0) / 30, go = ss(-0.1, 0.2, t), a: Act = { pose: [{ pose: liveOn({ ...STAND, spine: [-3, 0, 0], neck: [-6, 20 * (1 - go), 0], head: [-10 * (1 - go), 30 * (1 - go), 0], shL: [4, 0, 16], elL: -24, shR: [4, 0, -16], elR: -24 }, f, 1) }, { pose: runPose, w: go, t }], t: tt(f), position: [1.1 - 2.0 * Math.max(0, t) ** 1.5, 0, -7.25], rotationY: -90, ...e(f, [[0, "shock"], [W.nine + 16, "panic"]]) };
    return (<><NightTown target={[1.1, 1, -7]} t={9} clockGlow={1.1} lit={(s) => (s.sign === "BAKERY" && f > 612 ? 0 : 1)} /><Hero a={a} watch={[-1, 0, 0]} wt={9} /></>); });
const OFF = W.closing + 3;
const s7b = sh("7b-closing", CUT.s7b, CUT.s8, "night", move(CUT.s7b, CUT.s8, [0.1, 1.46, -5.75], [-0.35, 1.48, -6.2], [-1.95, 1.56, -8.3], [-1.68, 1.45, -8.1], 52, 42),
  ({ f }) => { const tn = ss(W.still - 10, W.still + 2, f), flick = f < OFF ? 1 : f < OFF + 3 ? 0.15 : f < OFF + 5 ? 0.7 : 0, sg = clamp01((f - OFF - 2) / 9) * Math.PI, P7: V3 = [-1.6, 0, -8.1], yb = 168, yc = yawTo(P7, [-0.2, 0, -6]), a: Act = { pose: liveOn({ ...STAND, spine: [lerp(8, 0, tn), 0, 0], head: [lerp(-4, 4, tn), 0, 5 * S(f / 7) * tn] }, f, 1), t: tt(f), position: P7, rotationY: lerp(yb, yc, tn), look: [-6 * tn, 0], ...e(f, [[0, "worried"], [W.still - 4, "panic"], [W.half + 6, "ohno"]]) };
    const eye: V3 = [-0.25, 1.5, -6.1], c = cardAt(a, lerp3([-0.2, 1.1, 0.36], [-0.16, 1.32, 0.43], tn), eye), L = hnd(a, 1, lerp3([0.22, 1.38, 0.42], [0.34, 1.22, 0.2], tn), [0, 1, lerp(0, 0.1, tn)], lerp3([0, 0, 1], [-0.4, 0.2, 0.8], tn), SPLAY);
    return (<><NightTown target={[-1.6, 1, -8]} t={9.03} lit={(s) => (s.sign === "PHARMACY" ? flick : s.x0 % 2 ? 0 : 1)} /><group position={[-2.62, 2.06, -8.93]} rotation={[0, sg, 0]}><Sign w={0.86} h={0.42} d={0.016} text="OPEN" o={{ bg: "#2f9c5a", fg: "#fff", border: "#fff", size: 0.56, glow: 0.5 }} /><group rotation={[0, Math.PI, 0]}><Sign p={[0, 0, 0.011]} w={0.86} h={0.42} d={0.004} text="CLOSED" o={{ bg: "#c4251f", fg: "#fff", border: "#fff", size: 0.56, glow: 0.6 }} /></group></group>
      <Hero a={a} hands={[c.h, L]} watch={toW({ position: [0, 0, 0], rotationY: 0 }, [0.6, 0, 0.8])} wt={9.03} /><Card matrix={c.m} v={balance(f)} glow={0.5 * tn} /></>); }, { dof: { blur: 2, focus: [-1.6, 1.4, -7.9] } });

// ================================================================ s8: open all night
const s8 = sh("8-open", CUT.s8, CUT.s9a, "night", move(CUT.s8, CUT.s9a, [0.3, 1.35, 13.4], [-0.4, 1.6, 11.6], [-0.4, 2.5, 5], [-0.6, 2.35, 5], 58, 56),
  ({ f }) => { const t = (f - CUT.s8) / 30, see = 1 - ss(0.75, 1.0, t), z = lerp(9.6, 4.2, clamp01((t - 0.8) / 1.25)), a: Act = { pose: [{ pose: liveOn({ ...STAND, spine: [-6, 0, 0], head: [-8, 0, 0], shL: [-20, 0, 120], elL: -20, shR: [-20, 0, -120], elR: -20 }, f, 1) }, { pose: runPose, w: 1 - see, t }], t: tt(f), position: [lerp(-0.2, -1.0, clamp01((t - 0.8) / 1.0)), -0.02, z], rotationY: 180 + 8 * see, ...e(f, [[0, "wonder"]]) };
    return (<><StoreOutside open={ss(CUT.s8 + 38, CUT.s8 + 50, f)} /><Hero a={a} ground={-0.016} /></>); });
void BigSign;

// ================================================================ s9: every TV, every bike, every couch
const s9a = sh("9a-tvs", CUT.s9a, CUT.s9b, "interior", move(CUT.s9a, CUT.s9b, [-1.0, 1.6, -1.6], [0.9, 1.6, -1.9], [-0.8, 1.95, -8], [0.8, 1.95, -8], 58, 56),
  ({ f }) => { const t = (f - CUT.s9a) / 30, x = lerp(-3.2, 2.4, clamp01(t / 1.35)), a: Act = { pose: [{ pose: runPose, t }, { pose: { shR: [-30, 0, -150 + 26 * S(t * 16)], elR: -14 }, mask: "armR", w: 1 }], t: tt(f), position: [x, 0, -6.0], rotationY: 62, ...e(f, [[0, "laugh"]]) };
    return (<><Hall time="11:20" bikes={false} led={false} flick={f} target={[0, 1, -6]} skip={[0, 1, 2, 3, 4]} /><Hero a={a} watch={[0, 0, 1]} wt={11.33} />{Array.from({ length: 21 }, (_, k) => { const i = k % 7, j = Math.floor(k / 7), p = TV_AT(i, j); return <Sold key={k} matrix={mtx([p[0] + 0.26, p[1] - 0.16, p[2] + TV.d / 2 + 0.03 + 0.004 * (k % 3)])} t={f - TVT(i, j)} s={0.3} tilt={0.1 - 0.08 * (k % 3)} price={j === 2 ? 3 * TV_PRICE : undefined} pop={0.78} />; })}</>); });
const RB = 4;
const s9b = sh("9b-bikes", CUT.s9b, CUT.s9c, "interior", move(CUT.s9b, CUT.s9c, [-0.5, 1.05, 1.75], [0.45, 1.05, 1.6], [-0.15, 1.02, -2.4], [0.25, 1.02, -2.4], 50, 48),
  ({ f }) => { const st = { ...bikeAt(ridePath([[0, 0, 0], [0, 0, 4]], "v12still"), 1, 0), pos: [BIKE_X(RB), 0.16, -2.5] as V3, yaw: 0.5, lean: 0, steer: 0.22, wheel: 0.4, crank: 1.2 }, r = riderPose(st, { lookYaw: -10 }), up = ss(CUT.s9b + 4, CUT.s9b + 12, f), a: Act = { pose: { ...r.pose, spine: [lerp(14, 2, up), 0, 4 * S(f / 3) * up], shL: [-10, 0, 150], elL: -20, shR: [-10, 0, -150], elR: -20 }, t: tt(f), position: r.position as V3, rotationY: r.rotationY, look: [-14, 4], ...(up < 0.5 ? { reachL: r.reachL, reachR: r.reachR } : {}), ...e(f, [[0, "laugh"]]) };
    return (<><Hall time="11:35" led={false} target={[0, 1, -2.5]} skip={[0, 1, 2, 3, 4]} flick={f} /><P s={HERO_()} a={a} ground={-50} />{Array.from({ length: 9 }, (_, i) => { const x = BIKE_X(i); void x; const q = RIDE_TAG(i); return <Sold key={i} matrix={mtx([q[0], q[1], q[2] + 0.01 * i], [0, 0.1, 0])} t={f - RIDET(i)} s={0.3} tilt={0.14 - 0.06 * (i % 3)} price={RIDE_PRICE[i]} />; })}</>); });
import { HERO } from "./cast";
import { COUCH_PRICE, COUCHT, EXTRA_PRICE, EXTRAT, HIT, RIDE_PRICE, RIDET, TV_PRICE, TVT } from "./spree";
import { EXTRAS_TAG, Ride, RIDE_TAG, RIDE_X, RIDE_Y, RIDE_YAW, RIDE_Z } from "../../world/midnight/rides";
const HERO_ = () => HERO;
const s9c = sh("9c-couch", CUT.s9c, CUT.s10a, "interior", move(CUT.s9c, CUT.s10a, [0.95, 1.32, 5.5], [0.75, 1.2, 5.15], [0.0, 0.92, 2.2], [0.0, 0.85, 2.2], 52, 49),
  ({ f }) => { const t = clamp01((f - CUT.s9c) / (HIT - CUT.s9c)), n = Math.max(0, f - HIT), b = 0.1 * Math.exp(-n / 5) * Math.abs(S(n / 2.6)), y = f < HIT ? lerp(0.95, 0, t * t) : b, a: Act = { pose: { root: [0, -0.31, -0.05], pelvis: [-16, 0, 0], spine: [-10, 0, 3 * S(f / 5)], neck: [8, 0, 0], head: [6, 0, 5 * S(f / 6)], hipL: [-78 - 14 * (1 - t), 0, 12], knL: 64 - 30 * (1 - t) + 10 * S(f / 3), ftL: -6, hipR: [-72, 0, -14], knR: 50 - 10 * S(f / 3), ftR: -6, shL: [6, 0, 96], elL: -18, shR: [6, 0, -96], elR: -18 }, t: tt(f), position: [0, 0.02 + y, 2.22], rotationY: 8, ...e(f, [[0, "shout"], [HIT + 2, "laugh"]]) };
    return (<><Hall time="11:50" target={[0, 1, 2]} skip={[3, 4]} flick={f} led={false} /><Hero a={a} watch={[0, 0.3, 1]} wt={11.83} ground={-50} />{[0, 1, 2].map((i) => { const [p, yw] = COUCHES[i], q: V3 = toW({ position: p, rotationY: yw * 57.3 }, [i === 1 ? 0.62 : 0, i === 1 ? 0.36 : 0.3, 0.5]); return <Sold key={i} matrix={mtx(q, [0, yw, 0])} t={f - COUCHT(i)} s={i === 1 ? 0.27 : 0.32} tilt={i === 1 ? -0.1 : 0.12} price={COUCH_PRICE[i]} />; })}{EXTRAS_TAG.map((q, i) => <Sold key={`x${i}`} matrix={mtx(q, [0, 0, 0])} t={f - EXTRAT(i)} s={0.3} tilt={0.1 - 0.1 * (i % 2)} price={EXTRA_PRICE[i]} />)}</>); });
void TAU; void u01; void PG;
export const shotsA = (): Shot[] => [s1a, s1b, s2a, s2b, s3a, s3b, s4a, s4b, s4c, s5a, s5b, s6, s7a, s7b, s8, s9a, s9b, s9c];
