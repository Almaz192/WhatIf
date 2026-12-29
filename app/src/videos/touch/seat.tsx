// What If 19 "Read by Touch": who sits and stands in the trattoria (agent T; agent M uses it too). Pure functions of the frame, world metres.
//  heroAct(f, pose?, act?, k?)      the hero on TR.seat, facing +z: seat of the trousers on the chair, both soles on the floor (the LEFT shoe on TR.shoeL), knees under the table. pose = extra joints (spine, head, root ...), act = look, expr ...
//  <HeroSeated f pose? act? hands? lace?/>  the same with the untied lace; hands = FH[] or (a) => FH[] (default: both hands rest on the cloth); lace={false} hides it
//  tableHand(a, side, x, z, yaw)    a flat hand on the cloth (person space: x to his left, z forward; the cloth begins at z = 0.27 and is 0.84 wide)
//  manAct(f, p, yaw, pose?, act?)   the man standing;  <ManIn f a hands? sway?/> with the long coat (the coat follows the hands)
//  walkAct(s, path, d, f, o?)       an honest walk: d = metres already walked along the path (V3[] on the floor); a planted sole never slides, he starts and ends with both feet together; D = its length (pathLen)
//  chefAct(f, p, yaw, pose?, act?)  the chef;  <ChefIn f a hands? hat?/> with the hat, neckerchief and apron (hat 0..1 = it trembles)
import React from "react";
import * as THREE from "three";
import type { YouSpec } from "../../cast/You";
import { ChefKit, Coat, Lace } from "../../world/touch/kit";
import { TR } from "../../world/touch/trattoria";
import { Act, clamp01, D2R, FH, HAND, hnd, inP, lerp, liveOn, Man, PoseDef, S, ss, STAND, tt, V3, withHands } from "./act";
import { CHEF, HERO, MAN } from "./cast";

// ---------------------------------------------------------------- the hero on his chair
/** the ankles of the seated hero in person space (the soles are flat on the floor, the shoes on both sides of the iron foot of the table) */
export const FEET = { L: [0.142, 0.08, 0.365] as V3, R: [-0.15, 0.08, 0.33] as V3 };
export const SEAT: PoseDef = { root: [0, -0.28, 0], pelvis: [0, 0, 0], spine: [6, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], ikFL: { ankle: FEET.L, yaw: 9 }, ikFR: { ankle: FEET.R, yaw: 11 }, shL: [-24, 0, 12], elL: -62, shR: [-24, 0, -12], elR: -62 };
export const heroAct = (f: number, pose: Partial<PoseDef> = {}, act: Partial<Act> = {}, k = 1): Act => ({ pose: liveOn({ ...SEAT, ...pose } as Record<string, unknown>, f, k), t: tt(f), position: [TR.seat[0], 0, TR.seat[2]], rotationY: 0, expr: "neutral", ...act });
/** a flat hand on the table cloth, fingers forward (yaw > 0 = turned inwards) */
export const tableHand = (a: Act, side: 1 | -1, x = 0.17, z = 0.335, yaw = 0.35): FH => hnd(a, side, [side * x, TR.top + 0.046, z], [-side * S(yaw), -0.13, Math.cos(yaw)], [0, -1, -0.13], HAND.rest, { pole: [side * 0.95, 0.75, -0.35], s: 1.18 });
type Hands = FH[] | ((a: Act) => FH[]);
const hs = (h: Hands | undefined, a: Act) => (typeof h === "function" ? h(a) : h);
export const HeroSeated: React.FC<{ f: number; pose?: Partial<PoseDef>; act?: Partial<Act>; a?: Act; hands?: Hands; lace?: boolean; k?: number }> = ({ f, pose, act, a: A, hands, lace = true, k }) => {
  const a = A ?? heroAct(f, pose, act, k), H = hs(hands, a) ?? [tableHand(a, 1), tableHand(a, -1)];
  return (<><Man s={HERO} a={a} hands={H} />{lace ? <Lace s={HERO} a={a} /> : null}</>);
};

// ---------------------------------------------------------------- the man in the long coat
export const MANSTAND: PoseDef = { ...STAND, hipL: [0, 0, 4], hipR: [0, 0, -4], shL: [4, 0, 14], elL: -14, shR: [4, 0, -14], elR: -14 };
export const manAct = (f: number, p: V3 = TR.visit, yaw = 180, pose: Partial<PoseDef> = {}, act: Partial<Act> = {}, k = 0.7): Act => ({ pose: liveOn({ ...MANSTAND, ...pose } as Record<string, unknown>, f, k), t: tt(f), position: p, rotationY: yaw, expr: "deadpan", ...act });
export const ManIn: React.FC<{ f: number; a?: Act; hands?: Hands; sway?: number }> = ({ f, a: A, hands, sway = 0 }) => { const a = A ?? manAct(f), H = hs(hands, a) ?? []; return (<><Man s={MAN} a={a} hands={H} seed={5} /><Coat s={MAN} a={H.length ? withHands(MAN, a, H) : a} sway={sway} /></>); };

// ---------------------------------------------------------------- the walk: planted soles
const curves = new Map<string, THREE.CatmullRomCurve3>();
const curve = (p: V3[]) => { const k = JSON.stringify(p); let c = curves.get(k); if (!c) { c = new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v)), false, "centripetal"); c.arcLengthDivisions = 400; curves.set(k, c); } return c; };
export const pathLen = (p: V3[]) => curve(p).getLength();
/** a point of the path and the direction there (degrees) at d metres */
export const pathAt = (p: V3[], d: number): { p: V3; yaw: number } => { const c = curve(p), u = clamp01(d / c.getLength()), q = c.getPointAt(u), t = c.getTangentAt(u); return { p: [q.x, q.y, q.z], yaw: Math.atan2(t.x, t.z) / D2R }; };
export const walkAct = (s: YouSpec, path: V3[], d: number, f: number, o: { step?: number; pose?: Partial<PoseDef>; act?: Partial<Act>; arms?: number; yaw?: (d: number) => number } = {}): Act => {
  const D = pathLen(path), k = s.height ?? 1, L = (o.step ?? 0.5) * k, x = Math.min(D, Math.max(0, d)), at = pathAt(path, x), ahead = pathAt(path, Math.min(D, x + 0.18)), yaw = o.yaw ? o.yaw(x) : at.yaw + (((ahead.yaw - at.yaw + 540) % 360) - 180) * 0.5, me = { position: at.p, rotationY: yaw }, live = ss(0, L * 0.7, x) * (1 - ss(D - L * 0.7, D, x));
  const foot = (side: 1 | -1) => {
    const off = side > 0 ? 0 : L, n = Math.floor((x - off + L) / (2 * L)), c0 = 2 * L * n + off, late = x > c0 + 0.6 * L, a = Math.max(0, c0 + 0.6 * L), b = Math.min(D, c0 + 1.4 * L), from = Math.min(D, Math.max(0, c0)), to = Math.min(D, Math.max(0, c0 + 2 * L)), early = x < c0 - 0.6 * L, a1 = Math.max(0, c0 - 1.4 * L), b1 = Math.min(D, c0 - 0.6 * L), from1 = Math.min(D, Math.max(0, c0 - 2 * L));
    const sw = late ? { u: clamp01((x - a) / Math.max(1e-3, b - a)), A: from, B: to } : early ? { u: clamp01((x - a1) / Math.max(1e-3, b1 - a1)), A: from1, B: from } : { u: 0, A: from, B: from };
    const e = sw.u * sw.u * (3 - 2 * sw.u), go = clamp01((sw.B - sw.A) / L), dist = lerp(sw.A, sw.B, e), P = pathAt(path, dist), w = 0.088 * k, r = P.yaw * D2R, lift = 0.055 * Math.sin(Math.PI * sw.u) * go * k;
    // the heel comes up behind him, the toes are up when the heel lands
    const back = clamp01((x - dist) / (0.6 * L)), heel = sw.u > 0 ? 28 * (1 - ss(0, 0.45, sw.u)) * go : 28 * ss(0.45, 1, back) * live, toe = sw.u > 0 ? -16 * ss(0.5, 1, sw.u) * go : -16 * (1 - ss(-1, -0.72, -clamp01((dist - x) / (0.6 * L)))) * live, th = (heel + toe) * D2R, piv = heel > -toe ? 0.15 : -0.05;
    const az = piv - (piv * Math.cos(th) - 0.08 * Math.sin(th)), ay = 0.08 * Math.cos(th) + piv * Math.sin(th), W: V3 = [P.p[0] + Math.cos(r) * w * side + Math.sin(r) * az * k, P.p[1] + ay * k + lift, P.p[2] - Math.sin(r) * w * side + Math.cos(r) * az * k];
    const dy = (((P.yaw - yaw + 540) % 360) - 180); return { ankle: inP(me, W, k), toe: heel + toe, yaw: side * dy + 4 };
  };
  const ph = (x / (2 * L)) * Math.PI * 2, A = 20 * (o.arms ?? 1) * live, sn = Math.cos(ph);
  return { pose: liveOn({ root: [0, -0.052 * live - 0.012 - 0.014 * live * Math.cos(2 * ph + Math.PI), 0], pelvis: [2 * live, 5 * sn * live, 0], spine: [2, -6 * sn * live, 0], neck: [0, 0, 0], head: [0, 0, 0], ikFL: foot(1), ikFR: foot(-1), shL: [4 + A * sn, 0, 14], elL: -16 - 8 * live, shR: [4 - A * sn, 0, -14], elR: -16 - 8 * live, ...o.pose } as Record<string, unknown>, f, 0.5), t: tt(f), position: at.p, rotationY: yaw, expr: "deadpan", ...o.act };
};

// ---------------------------------------------------------------- the chef
export const chefAct = (f: number, p: V3 = TR.chef, yaw = 0, pose: Partial<PoseDef> = {}, act: Partial<Act> = {}, k = 1): Act => ({ pose: liveOn({ ...STAND, shL: [2, 0, 14], shR: [2, 0, -14], ...pose } as Record<string, unknown>, f, k), t: tt(f), position: p, rotationY: yaw, expr: "neutral", ...act });
export const ChefIn: React.FC<{ f: number; a?: Act; hands?: Hands; hat?: number }> = ({ f, a: A, hands, hat = 0 }) => { const a = A ?? chefAct(f), H = hs(hands, a) ?? []; return (<><Man s={CHEF} a={a} hands={H} seed={4} /><ChefKit s={CHEF} a={H.length ? withHands(CHEF, a, H) : a} hat={hat} /></>); };
