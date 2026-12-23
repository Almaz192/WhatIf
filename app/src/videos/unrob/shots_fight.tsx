// What If 17: s15 almost out, s16 glass, s17-18 three guys in masks, s19 "NO!" and the mop, s20 the charge and the cloud.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { Bank, BankLight, SHELF_Y, VC, WIN } from "../../world/unrob/bank";
import { axisM, Cloud, Flash, FlashHalo } from "../../world/unrob/props";
import { NOINK } from "../../engine/ink";
import { std } from "../../world/ten/motelKit";
import { memo } from "../../world/util";
import { withHands } from "../../world/vault/extras";
import { Act, clamp01, exprs, FH, FIST, HAND, hnd, lerp, lerp3, liveOn, move, mtx, POINT, PoseDef, runPose, S, says, sh, ss, STAND, toW, tt, u01, V3 } from "./act";
import { BigBag, gripPole, inP, Loaded, Man, Mop, mopHands, mopM } from "./bankact";
import { HERO_NIGHT, ROBBERS } from "./cast";
import { Outside } from "./shots_vault";
import { beats, CUT, W } from "./timeline";
/** the mop where he left it: leaning on the wall between the window and the pilaster */
export const LEAN_HEAD: V3 = [-2.6, 0.004, -0.98], LEAN_UP: V3 = [-0.3, 1.36, -0.02];
export const LeanMop: React.FC = () => <Mop matrix={mopM(LEAN_HEAD, LEAN_UP, [0, 0, 1])} />;
const BREAK = W.break2 + 1;
const since = (f: number) => (f - BREAK) / 30;

// ================================================================ s15: on tiptoe to the window with the empty bag
const tip = (t: number): PoseDef => { const p = t * Math.PI * 2, s = S(p), c = Math.cos(p), up = (x: number) => Math.max(0, x); return { root: [0, 0, 0], pelvis: [6, 5 * s, 0], spine: [10, -7 * s, 0], neck: [-4, 0, 0], head: [-8, 0, 0], hipL: [-16 - 30 * s, 0, 5], knL: 18 + 58 * up(c), ftL: 26, hipR: [-16 + 30 * s, 0, -5], knR: 18 + 58 * up(-c), ftR: 26, shL: [-34, 0, 34], elL: -74, shR: [-34, 0, -34], elR: -74, ground: true }; };
const s15 = sh("15-almost", CUT.s15, CUT.s16a, "night", move(CUT.s15, CUT.s16a, [-0.55, 1.22, -4.05], [-0.62, 1.22, -3.98], [-1.885, 1.03, -1.25], [-2.353, 1.05, -1.41], 56, 55),
  ({ f }) => { const u = u01(f, CUT.s15 - 14, CUT.s16a + 4), P0: V3 = [-1.25, 0, -0.95], P1: V3 = [-2.38, 0, -1.72], p = lerp3(P0, P1, u), a: Act = { pose: tip(u * 1.79 + 0.242), t: tt(f), position: p, rotationY: -124, look: [20 * S((f - CUT.s15) / 9), 0], ...exprs(f, [[0, "wary"], [W.out - 6, "smirk"]]) };
    return (<><BankLight f={f} target={[-1.8, 0.8, -1.4]} size={3.2} keyDir={[0.45, 0.95, -0.75]} keyI={1.9} vault={0.55} /><Bank open={104} full={1} sash={1} skip={["B", "V"]} near={0.06} far={160} vaultLight={0.55} /><Outside /><Loaded s={HERO_NIGHT} a={a} fill={0.05} /><LeanMop /></>); }, { dof: { blur: 0.9, focus: [-1.8, 1.2, -1.4] } });

const BASE = { position: [-3.02, 0, -1.92] as V3, rotationY: 58 };
// ================================================================ s16a: one leg over the sill. He freezes
const s16a = sh("16a-freeze", CUT.s16a, CUT.s16b, "night", move(CUT.s16a, CUT.s16b, [-1.05, 1.62, -0.35], [-1.2, 1.62, -0.5], [-2.75, 1.52, -1.8], [-2.75, 1.52, -1.8], 45, 44),
  ({ f }) => { const h = ss(W.hear - 3, W.hear + 7, f), a: Act = { pose: { root: [0, 0.42, 0], pelvis: [-4, 0, 0], spine: [10, 14 * h, 0], neck: [0, 12 * h, 0], head: [0, 16 * h, 0], hipL: [-60, 0, 30], knL: 62, ftL: 10, ikFR: { ankle: inP(BASE, [-3.6, 0.84, -1.68]), pole: inP(BASE, [-3.9, 1.9, -1.6]), toe: 20 }, shL: [-30, 0, 18], elL: -40, shR: [-30, 0, -18], elR: -40 }, t: 100, ...BASE, look: [6 * h, 0], ...exprs(f, [[0, "smirk"], [W.hear + 3, "alarm"]]) };
    const hands: FH[] = [{ side: 1, wrist: [-2.93, WIN.y0 + 0.05, -2.24], dir: [0.7, -0.2, 0.05], palm: [0, -1, 0], pose: HAND.open, pole: [0.8, -0.2, -0.5], s: 1.12 }]; void hands;
    return (<><BankLight f={f} target={[-2.8, 1.3, -1.9]} size={2.4} keyDir={[0.75, 0.85, 0.55]} keyColor="#cbd6ff" keyI={1.8} vault={0.5} /><pointLight position={[-4.9, 2.6, -0.9]} color="#ffbf70" intensity={7} distance={5} decay={1.4} /><Bank open={104} full={1} sash={1} skip={["R", "F", "V"]} near={0.06} far={160} vaultLight={0.5} /><Outside /><Loaded s={HERO_NIGHT} a={a} fill={0.05} ground={-50} /></>); }, { dof: { blur: 1.0, focus: [-2.9, 1.6, -1.9] } });

// ================================================================ s16b: the glass door bursts
const Brick: React.FC<{ f: number }> = ({ f }) => { const t = (f - BREAK + 7) / 30, z = 7.6 - 13 * t, hit = z < 4.6, tz = 4.6 - 5.2 * Math.max(0, t - 3 / 13), y0 = 1.35, u = Math.max(0, t - 3 / 13), y = hit ? Math.max(0.045, y0 + 0.9 * u - 4.9 * u * u) : 1.35; if (t < 0) return null; return <mesh position={[0.35, y, hit ? Math.max(2.35, tz) : z]} rotation={y > 0.05 ? [t * 11, t * 7, 0.4] : [0, 0.7, 0]} geometry={memo("w17:brick", () => new THREE.BoxGeometry(0.21, 0.075, 0.105))} material={memo("w17:brickM", () => std("#b9503a", 0.85))} castShadow receiveShadow layers={NOINK} />; };
const s16b = sh("16b-glass", CUT.s16b, CUT.s17, "night", move(CUT.s16b, CUT.s17, [0.5, 1.22, 0.2], [0.42, 1.2, 0.75], [0.0, 1.22, 4.6], [0.0, 1.2, 4.6], 50, 50),
  ({ f }) => (<><BankLight f={f} target={[0, 1, 3]} size={3.4} keyDir={[-0.5, 0.95, -0.6]} keyI={1.9} /><pointLight position={[0.4, 2.0, 6.6]} color="#ffd9a0" intensity={16} distance={6} decay={1.4} /><Bank broken={f >= BREAK ? since(f) : null} skip={["B", "V"]} near={0.05} far={160} /><Outside /><Brick f={f} /></>), { dof: { blur: 0.6, focus: [0, 1.2, 4.4] } });

// ================================================================ the three robbers; a flashlight in the right hand
const lampHand = (a: Act, wrist: V3, aim: V3, k: number): { h: FH; m: THREE.Matrix4 } => { const h = hnd(a, -1, wrist, aim, [0.15, -0.35, 0.2], FIST, { k }), d = new THREE.Vector3(...h.dir).normalize(), p = new THREE.Vector3(...h.wrist).addScaledVector(d, 0.1), pm = new THREE.Vector3(...h.palm); pm.addScaledVector(d, -pm.dot(d)).normalize(); p.addScaledVector(pm, 0.036); return { h, m: axisM([p.x, p.y, p.z], [pm.x, pm.y, pm.z], [0, 1, 0]).multiply(new THREE.Matrix4()) }; };
/** a flashlight that looks along `aim` out of the fist */
const Torch: React.FC<{ p: V3; aim: V3; on?: number; len?: number }> = ({ p, aim, on = 1, len }) => { const z = new THREE.Vector3(...aim).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return <><Flash matrix={new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p)} on={on} len={len} />{on > 0.1 ? <FlashHalo p={[p[0] + z.x * 0.1, p[1] + z.y * 0.1, p[2] + z.z * 0.1]} k={on} /> : null}</>; };
void lampHand;
/** the fist holds the torch like a hammer: its axis runs through the fist from the little finger to the thumb */
const torchGrip = (a: Act, p: V3, aim: V3, k: number): FH => gripPole(-1, p, aim, toDir(a, [0.5, -0.5, 0.2]), { pole: [-0.9, -0.3, -0.4], s: 1.12 * Math.min(1.05, k) });
export const toDir = (a: Act, d: V3): V3 => { const o = toW({ position: [0, 0, 0], rotationY: a.rotationY }, d); return o; };
const walkIn = (i: number, f: number): Act => { const s0 = [0, 7, 3][i], u = (f - CUT.s17 + 16 - s0) / 30, k = ROBBERS[i].height ?? 1, sp = [1.0, 1.12, 1.05][i], z = 6.0 - sp * u, t = (u * sp) / (0.95 * k), stop = 0; void stop; const p = t * Math.PI * 2 + i, s = S(p), c = Math.cos(p), up = (x: number) => Math.max(0, x);
  return { pose: { root: [0, 0, 0], pelvis: [5, 6 * s, 0], spine: [i === 1 ? 2 : 9, -8 * s, 0], neck: [0, 0, 0], head: [-3, 0, 0], hipL: [-12 - 25 * s, 0, 5], knL: 14 + 48 * up(c), ftL: 6, hipR: [-12 + 25 * s, 0, -5], knR: 14 + 48 * up(-c), ftR: 6, shL: [22 * s, 0, 9], elL: -24, shR: [-30, 0, -9], elR: -60, ground: true }, t: tt(f), position: [[-0.52, 0.08, 0.62][i], 0, z - [0, 0.0, 0.25][i]], rotationY: 180, look: [[18, 0, -16][i] * S(f / 17 + i), 0], expr: (["wary", "grim", "determined"] as const)[i] }; };
const s17 = sh("17-three", CUT.s17, CUT.s18a, "night", move(CUT.s17, CUT.s18a, [0.18, 1.12, -0.85], [0.12, 1.14, -0.55], [0.02, 1.12, 4], [0.02, 1.12, 4], 50, 50),
  ({ f }) => (<><BankLight f={f} target={[0, 1, 3]} size={3.6} keyDir={[-0.55, 1, -0.75]} keyI={2.1} vault={0.7} fillI={1.15} /><pointLight position={[0.2, 2.3, 6.4]} color="#ffd9a0" intensity={16} distance={6} decay={1.4} /><Bank open={104} broken={since(f)} skip={["B", "V"]} near={0.06} far={160} vaultLight={0.7} /><Outside />
    {[0, 1, 2].map((i) => { const a = walkIn(i, f), k = ROBBERS[i].height ?? 1, aim: V3 = [0.32 * S(f / 13 + i * 2) + [0.25, 0, -0.25][i], -0.34, -1], g = toW(a, [-0.2, 0.98, 0.32], k); return <React.Fragment key={i}><Man s={ROBBERS[i]} a={a} hands={[torchGrip(a, g, aim, k)]} seed={11 + i} /><Torch p={g} aim={aim} len={2.2} /></React.Fragment>; })}</>), { dof: { blur: 0.8, focus: [0, 1.3, 3.6] } });

// ================================================================ s18a: the warm light on three faces
const GR: V3[] = [[0.02, 0, 1.15], [0.32, 0, 0.62], [-0.3, 0, 0.66]];
const s18a = sh("18a-awe", CUT.s18a, CUT.s18b, "night", move(CUT.s18a, CUT.s18b, [0.03, 1.4, -1.98], [0.02, 1.4, -1.76], [-0.01, 1.33, 1.2], [-0.01, 1.33, 1.2], 50, 49),
  ({ f }) => { const g = ss(CUT.s18a + 2, CUT.s18a + 26, f); return (<><BankLight f={f} target={[0, 1.2, 0.8]} size={2.6} keyDir={[0.25, 0.55, -1]} keyColor="#ffc879" keyI={lerp(1.5, 2.7, g)} fillI={0.95} vault={0} /><pointLight position={[-1.6, 2.2, 3.4]} color="#6f92ff" intensity={14} distance={6} decay={1.4} /><Bank broken={9} skip={["B", "V", "S"]} near={0.06} far={160} vaultLight={1} /><Outside />
    {[0, 1, 2].map((i) => { const P = GR[i], a: Act = { pose: liveOn({ ...STAND, spine: [5 + 5 * g, 0, [4, 0, -4][i] * g], neck: [3, 0, 0], head: [-3 - 3 * g, 0, [5, -7, -3][i] * g], shL: [-8, 0, 9], elL: -20, shR: [-20, 0, -9], elR: -40 }, f + i * 40, 0.7), t: tt(f), position: P, rotationY: 180 + [0, -6, 6][i], look: [[0, 5, -5][i], 2], ...exprs(f, [[0, (["wary", "grim", "determined"] as const)[i]], [CUT.s18a + 9 + i * 5, (["wonder", "gasp", "wonder"] as const)[i]]]) }; return <Man key={i} s={ROBBERS[i]} a={a} seed={11 + i} />; })}</>); }, { dof: { blur: 0.9, focus: [0.05, 1.45, 0.65] } });

// ================================================================ s18b: the full, neat vault. The short one turns round to his friends: "It's full!"
const s18b = sh("18b-full", CUT.s18b, CUT.s19a, "night", move(CUT.s18b, CUT.s19a, [-0.42, 1.32, -0.2], [-0.36, 1.32, -0.5], [0.3, 1.36, -4.6], [0.3, 1.36, -4.6], 52, 51),
  ({ f }) => { const turn = ss(W.itsFull - 7, W.itsFull + 3, f), i = 1, k = ROBBERS[1].height ?? 1, a: Act = { pose: liveOn({ ...STAND, spine: [4, -10 * turn, 3 * turn], neck: [0, 6 * turn, 0], head: [-2, 10 * turn, 4 * turn], shL: [-8, 0, 12], elL: -24, shR: [-60, 0, -30], elR: -20 }, f, 0.8), t: tt(f), position: [0.36, 0, -2.45], rotationY: lerp(186, 334, turn), look: [8 * turn, 4], ...(f < W.itsFull - 3 ? exprs(f, [[0, "wonder"]]) : says(f, "wonder", beats(W.itsFull, CUT.s19a))) };
    const p = toW(a, [-0.46, 1.16, 0.02], k), hand: FH = { side: -1, wrist: toW(a, [lerp(-0.2, -0.5, turn), lerp(0.7, 1.12, turn), lerp(0.14, -0.1, turn)], k), dir: toDir(a, [lerp(-0.1, -0.8, turn), lerp(-1, 0.1, turn), lerp(0.2, -0.6, turn)]), palm: toDir(a, [0.2, -0.9, lerp(0.4, 0.1, turn)]), pose: turn > 0.5 ? POINT : HAND.open, pole: [-0.8, -0.4, 0.2], s: 1.12 * k }; void p; void i;
    return (<><BankLight f={f} target={[0.6, 1, -2.8]} size={3.2} vault={1} keyDir={[-0.55, 0.9, 0.8]} keyI={2.0} fillI={1.1} /><Bank open={104} full={1} broken={9} skip={["F"]} near={0.06} /><Man s={ROBBERS[1]} a={a} hands={[hand]} seed={12} /></>); }, { dof: { blur: 0.4, focus: [0.7, 1.3, -2.9] } });
void SHELF_Y; void VC;

// ================================================================ s19a: "NO!" - the hero in the window corner, very close
const s19a = sh("19a-no", CUT.s19a, CUT.s19b, "night", [{ f: CUT.s19a, cut: true, pos: (f: number) => lerp3([-1.35, 1.5, -0.85], [-1.72, 1.5, -1.15], ss(CUT.s19a, CUT.s19a + 7, f)), look: [-2.62, 1.43, -1.86], fov: (f: number) => lerp(48, 45, ss(CUT.s19a, CUT.s19a + 7, f)) }],
  ({ f }) => { const o = ss(W.no - 1, W.no + 3, f), a: Act = { pose: liveOn({ ...STAND, spine: [10 + 6 * o, 0, 0], neck: [6 * o, 0, 0], head: [-4 - 5 * o, 0, 0], shL: [-20, 0, 16 + 14 * o], elL: -70, shR: [-20, 0, -16 - 14 * o], elR: -70 }, f, 0.5), t: tt(f), position: [-2.58, 0, -1.84], rotationY: 52, look: [0, 0], expr: f < W.noEnd + 6 ? "shout" : "determined" };
    return (<><BankLight f={f} target={[-2.5, 1.4, -1.8]} size={2.2} keyDir={[0.75, 0.6, 0.35]} keyColor="#ffd9a4" keyI={2.2} fillI={1.0} vault={0.5} /><pointLight position={[-3.3, 2.3, -2.4]} color="#7f9cff" intensity={9} distance={4} decay={1.3} /><Bank sash={1} skip={["R", "F", "K"]} near={0.05} far={160} /><Outside /><Man s={HERO_NIGHT} a={a} /></>); }, { dof: { blur: 1.2, focus: [-2.5, 1.5, -1.8] } });

// ================================================================ s19b: he snatches the mop from the wall
const s19b = sh("19b-mop", CUT.s19b, CUT.s20a, "night", move(CUT.s19b, CUT.s20a, [-0.7, 1.18, 0.62], [-0.85, 1.2, 0.45], [-2.3, 1.02, -1.0], [-2.25, 1.04, -1.0], 50, 49),
  ({ f }) => { const g0 = CUT.s19b + 8, reach = ss(CUT.s19b - 3, g0, f), lift = ss(g0 + 2, g0 + 13, f), two = ss(g0 + 7, g0 + 14, f), a: Act = { pose: { ...STAND, root: [0, -0.04, 0], pelvis: [7 - 5 * lift, 0, 0], spine: [15 - 12 * lift, -10 * (1 - lift), 0], neck: [4, 0, 0], head: [-6, 0, 0], hipL: [-20, 0, 8], knL: 24, hipR: [6, 0, -8], knR: 18, shL: [-14, 0, 14], elL: -42, shR: [-20, 0, -12], elR: -50, ground: true }, t: tt(f), position: [lerp(-2.49, -2.3, lift), 0, lerp(-1.4, -1.3, lift)], rotationY: lerp(-4, 38, lift), look: [-12 * (1 - lift), -4 + 6 * lift], ...exprs(f, [[0, "determined"], [CUT.s20a - 12, "grim"]]) };
    const hd = lerp3(LEAN_HEAD, toW(a, [-0.56, 0.74, 0.36]), lift), up = lerp3(LEAN_UP, toDir(a, [0.92, 0.38, 0.0]), lift), d = new THREE.Vector3(...up).normalize(), at = (u: number): V3 => [hd[0] + d.x * u, hd[1] + d.y * u, hd[2] + d.z * u], ax: V3 = [d.x, d.y, d.z];
    const rest = toW(a, [0.27, 0.8, 0.16]), hands = [gripPole(-1, lerp3(toW(a, [-0.24, 0.84, 0.24]), at(lerp(0.98, 0.36, lift)), reach), ax, toDir(a, [0.35, -0.1 + 0.6 * lift, -1])), gripPole(1, lerp3(rest, at(0.86), two), ax, toDir(a, [-0.35, -0.1, -1]))];
    return (<><BankLight f={f} target={[-2.2, 1, -1.2]} size={2.8} keyDir={[0.8, 0.8, 0.65]} keyColor="#cfdaff" keyI={2.0} vault={0.6} /><Bank open={104} full={1} sash={1} skip={["R", "F", "K"]} near={0.06} far={160} vaultLight={0.6} /><Outside /><Man s={HERO_NIGHT} a={a} hands={hands} /><Mop matrix={mopM(hd, up, lerp3([0, 0, 1], toDir(a, [1, 0, 0]), lift))} flop={0.5 * S((f - g0) / 4) * lift} /></>); }, { dof: { blur: 0.8, focus: [-2.35, 1.2, -1.3] } });

// ================================================================ s20a: the charge
const s20a = sh("20a-charge", CUT.s20a, CUT.s20b, "night", [{ f: CUT.s20a, cut: true, pos: (f: number) => { const u = u01(f, CUT.s20a, CUT.s20b), z = lerp(-1.4, 1.3, u); return [0.25, 1.02 + 0.012 * S(f * 0.9), z + 2.25 - 0.3 * u] as V3; }, look: (f: number) => { const u = u01(f, CUT.s20a, CUT.s20b), z = lerp(-1.4, 1.3, u); return [-0.05, 1.36, z] as V3; }, fov: 54 }],
  ({ f }) => { const u = u01(f, CUT.s20a, CUT.s20b), z = lerp(-1.4, 1.3, u), t = f / 30 / 1.05, r = runPose(t), a: Act = { pose: { ...r, spine: [14, -5 * S(f * 0.35), 0], head: [-14, 0, 0], ground: true }, t: tt(f), position: [-0.05, 0, z], rotationY: 2, look: [0, 2], ...says(f, "shout", []) };
    const hd = toW(a, [0.46 + 0.04 * S(f * 0.5), 1.98 + 0.03 * S(f * 0.7), 0.16]), up = toDir(a, [-0.26, -0.95, 0.14]), d = new THREE.Vector3(...up).normalize(), at = (q: number): V3 => [hd[0] + d.x * q, hd[1] + d.y * q, hd[2] + d.z * q], ax: V3 = [-d.x, -d.y, -d.z];
    const talk = f > W.back3 || beats(CUT.s20a, CUT.s20b).some(([b, e]) => f >= b && f < e + 1); a.expr = talk ? "shout" : "grim";
    return (<><BankLight f={f} target={[0, 1, z]} size={3.2} keyDir={[-0.55, 0.9, 0.7]} keyI={2.2} vault={1} fillI={1.1} /><Bank open={104} full={1} sash={1} broken={9} skip={["F"]} near={0.06} far={160} /><Man s={HERO_NIGHT} a={a} hands={[gripPole(1, at(0.7), ax, toDir(a, [-0.2, 0.1, -1])), gripPole(-1, at(1.04), ax, toDir(a, [0.5, 0.1, -1]))]} /><Mop matrix={mopM(hd, up, [0.8, 0, 0.6])} flop={0.55 * S(f * 0.7)} /></>); }, { dof: { blur: 1.2, focus: null as never } });
delete (s20a as { dof?: unknown }).dof;

// ================================================================ s20b: the cartoon cloud: legs, a mask, the mop
const s20b = sh("20b-cloud", CUT.s20b, CUT.s21, "night", move(CUT.s20b, CUT.s21, [-0.2, 1.22, 3.3], [-0.12, 1.22, 2.95], [0.1, 1.0, -0.6], [0.1, 1.0, -0.6], 48, 48),
  ({ f }) => { const t = f - CUT.s20b, C: V3 = [0.1 + 0.05 * S(f * 0.8), 0.95 + 0.05 * Math.abs(S(f * 0.6)), -0.5], g = 0.82 + 0.18 * ss(0, 6, t), w = (i: number) => t * 0.23 * (i % 2 ? -1 : 1) + i * 1.6;
    // limbs stick out of the puffs: whole people turn round the middle, their bodies are inside
    const bod = (i: number): Act => { const q = w(i), flip = [0, 180, 90, -80][i]; return { pose: { root: [0, 0, 0], pelvis: [20 * S(q), 0, 24 * S(q * 1.3)], spine: [10, 20 * S(q), 0], hipL: [-50 + 40 * S(q * 2), 0, 24], knL: 40, hipR: [-20 - 40 * S(q * 2), 0, -24], knR: 40, shL: [-110 + 30 * S(q * 2.2), 0, 40], elL: -40, shR: [-110 - 30 * S(q * 2.2), 0, -40], elR: -40, head: [0, 0, 10 * S(q)] }, t: 100 + f / 30, position: [C[0] + 0.5 * Math.cos(q), [0.28, 0.02, 0.2, 0.1][i] + 0.12 * S(q * 1.4), C[2] + 0.12 + 0.2 * S(q)], rotationY: flip + 40 * S(q), look: [0, 0], expr: (["shout", "shock", "scream", "panic"] as const)[i] }; };
    const ma = w(0) * 1.3, hd: V3 = [C[0] + 0.75 * Math.cos(ma), C[1] + 0.72 + 0.16 * S(ma * 2), C[2] + 0.55];
    return (<><BankLight f={f} target={[0.1, 1, -0.5]} size={3} keyDir={[-0.6, 0.95, 0.75]} keyColor="#d5deff" keyI={2.3} vault={1} fillI={1.1} /><Bank open={104} full={1} broken={9} skip={["F"]} near={0.06} />
      {[0, 1, 2, 3].map((i) => <Man key={i} s={[HERO_NIGHT, ...ROBBERS][i]} a={bod(i)} seed={i + 4} ground={-50} />)}<Mop matrix={mopM(hd, [-0.5 * Math.cos(ma), -1, -0.35], [1, 0, 0])} flop={0.6 * S(f * 0.8)} /><Cloud f={t + 4} at={C} R={0.82} grow={g} /></>); }, { dof: { blur: 0.8, focus: [0.1, 1, -0.2] } });
void clamp01; void withHands; void mtx; void mopHands; void BigBag;
export const shots_fight = (): Shot[] => [s15, s16a, s16b, s17, s18a, s18b, s19a, s19b, s20a, s20b];
