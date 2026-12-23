// What If 17: the night: s7b the bank from outside, s8a he sneaks with the bag, s8b "Again.", s9 the window, s10 stuck, s11 he wiggles and falls in.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { Bank, BankLight, WIN } from "../../world/unrob/bank";
import { Dust } from "../../world/unrob/props";
import { Street, StreetLight } from "../../world/unrob/street";
import { Act, clamp01, dirW, exprs, FH, HAND, hnd, lerp, lerp3, liveOn, move, PoseDef, S, sh, ss, STAND, tt, u01, V3 } from "./act";
import { Loaded, strapHands } from "./bankact";
import { HERO_NIGHT } from "./cast";
import { CUT, W } from "./timeline";
/** the hall seen from the street */
const Inside: React.FC<{ sash?: number }> = ({ sash = 0 }) => <Bank sash={sash} skip={["F0", "C"]} near={0.06} far={160} />;
const Out: React.FC<{ f: number; target: V3; size?: number; sash?: number; keyI?: number; keyDir?: V3; fillI?: number }> = ({ f, target, size = 4, sash = 0, keyI, keyDir, fillI }) => <><StreetLight target={target} size={size} keyI={keyI} keyDir={keyDir} fillI={fillI} /><Street near={0.06} /><Inside sash={sash} />{void f}</>;

// ================================================================ s7b: the front of the bank, "OPENS 9 AM"; on "opens" his head comes out from behind a column
const s7b = sh("07b-bank", CUT.s7b, CUT.s8a, "night", move(CUT.s7b, CUT.s8a, [-0.95, 1.55, 11.6], [-0.85, 1.6, 10.5], [-0.12, 2.35, 4.9], [-0.12, 2.3, 4.9], 54, 53),
  ({ f }) => { const u = ss(W.opens - 8, W.opens + 1, f), a: Act = { pose: liveOn({ ...STAND, spine: [6, 0, 24 * u], neck: [0, 0, 12 * u], head: [0, 0, 6 * u], shL: [-30, 0, 12], elL: -60, shR: [-30, 0, -12], elR: -60 }, f, 0.4), t: tt(f), position: [lerp(1.46, 1.36, u), 0, 4.98], rotationY: -8, look: [-10, 0], ...exprs(f, [[0, "wary"]]) };
    return (<><Out f={f} target={[0, 1.5, 6]} size={6} keyDir={[-0.55, 0.9, 0.9]} keyI={1.5} />{u > 0.01 ? <Loaded s={HERO_NIGHT} a={a} /> : null}</>); }, { dof: { blur: 0.8, focus: [0, 1.6, 5] } });

// ================================================================ s8a: on tiptoe along the wall, under the lamp, with ten million dollars on his back
const sneak = (t: number): PoseDef => { const p = t * Math.PI * 2, s = S(p), c = Math.cos(p), up = (x: number) => Math.max(0, x); return { root: [0, -0.05 + 0.035 * Math.abs(c), 0], pelvis: [12, 5 * s, 0], spine: [17, -7 * s, 2 * s], neck: [-6, 0, 0], head: [-14, 0, 0], hipL: [-26 - 32 * s, 0, 5], knL: 26 + 52 * up(c), ftL: 16 * up(c) + 6, hipR: [-26 + 32 * s, 0, -5], knR: 26 + 52 * up(-c), ftR: 16 * up(-c) + 6, ground: true }; };
const s8a = sh("08a-sneak", CUT.s8a, CUT.s8b, "night", move(CUT.s8a, CUT.s8b, [-5.0, 1.12, -3.75], [-4.95, 1.14, -3.35], [-4.35, 1.3, 1.0], [-4.35, 1.32, 1.0], 50, 50),
  ({ f }) => { const u = u01(f, CUT.s8a - 20, CUT.s8b + 6), z = lerp(3.0, -0.35, u), t = (3.0 - z) / 0.95, turn = ss(W.break1 - 4, W.break1 + 8, f) * (1 - ss(W.same1 - 2, W.same1 + 10, f)), a: Act = { pose: sneak(t), t: tt(f), position: [-4.25, 0, z], rotationY: 180, look: [-30 * turn + 22 * ss(W.same1 - 2, W.same1 + 10, f), 0], ...exprs(f, [[0, "wary"], [W.same1 + 4, "determined"]]) };
    return (<><Out f={f} target={[-4.3, 1, z]} size={4} keyDir={[-0.85, 1.0, -0.6]} keyI={1.9} /><Loaded s={HERO_NIGHT} a={a} hands={strapHands(HERO_NIGHT, a)} /></>); }, { dof: { blur: 1.4, focus: [-4.25, 1.3, 0.4] } });

// ================================================================ s8b: from the dark hall: his head comes up in the same window. "Again."
const s8b = sh("08b-again", CUT.s8b, CUT.s9a, "night", move(CUT.s8b, CUT.s9a, [-1.42, 1.44, -1.7], [-1.55, 1.44, -1.72], [-3.1, 1.47, -1.9], [-3.1, 1.47, -1.9], 47, 46),
  ({ f }) => { const lift = ss(CUT.s8b - 5, CUT.s8b + 6, f), up = ss(CUT.s8b + 3, CUT.s8b + 16, f), a: Act = { pose: liveOn({ ...STAND, root: [0, -0.08 - 0.58 * (1 - up), 0], spine: [8, 0, 0], head: [-5, 0, 0], ikFL: { ankle: [0.1, 0.08, 0] }, ikFR: { ankle: [-0.1, 0.08, 0] } }, f, 0.4), t: tt(f), position: [-3.8, 0, WIN.zc], rotationY: 90, look: [5, 1], ...exprs(f, [[0, "wary"], [W.again1 - 1, "deadpan"]]) };
    const hands = ([1, -1] as const).map((s): FH => ({ side: s, wrist: [-3.43, WIN.y0 + 0.045, WIN.zc - s * 0.36], dir: [0.98, 0.02, 0], palm: [0, -1, 0], pose: HAND.open, pole: [s * 0.9, -0.6, 0], s: 1.12 }));
    return (<><BankLight f={f} target={[-3.2, 1.5, -1.9]} size={2.4} keyDir={[0.85, 0.55, 0.45]} keyColor="#cdd8ff" keyI={2.0} fillI={1.25} /><pointLight position={[-4.9, 2.6, -0.9]} color="#ffbf70" intensity={7} distance={5} decay={1.4} /><Bank sash={lift} skip={["R", "F"]} near={0.06} far={160} /><Street near={0.06} skip={["front"]} /><Loaded s={HERO_NIGHT} a={a} hands={hands.map((h) => ({ ...h, wrist: [h.wrist[0], h.wrist[1] - 0.3 * (1 - up), h.wrist[2]] as V3 }))} /></>); }, { dof: { blur: 0.9, focus: [-3.4, 1.55, -1.9] } });

// ================================================================ the window: he lies on the sill, the bag on his back jams under the sash. x of his hips; pitch = how far he tips over
const JAM: V3 = [-3.47, 0, WIN.zc];
const prone = (o: { x: number; y: number; pitch: number; kick?: number; f: number; arms?: "push" | "limp" | "free"; limp?: number; sway?: number; headUp?: number }): Act => {
  const k = o.kick ?? 0, q = (o.f / 30) * 7.6, l = o.limp ?? 0, sw = o.sway ?? 0;
  const pose: PoseDef = { root: [0, o.y - 0.86, 0], pelvis: [o.pitch, 5 * k * S(q * 0.9) + sw, 0], spine: [4, 6 * k * S(q * 0.9 + 0.8), 0], neck: [-26, 0, 0], head: [-(o.headUp ?? 46), 0, 0], hipL: [-46 - 30 * k * S(q) - 8 * l, 0, 7 + 8 * k], knL: 26 + 34 * k * (0.5 + 0.5 * S(q + 1.2)) + 6 * l, ftL: 22 + 14 * k * S(q), hipR: [-46 + 30 * k * S(q) - 8 * l, 0, -7 - 8 * k], knR: 26 + 34 * k * (0.5 - 0.5 * S(q + 1.2)) + 6 * l, ftR: 22 - 14 * k * S(q), shL: [-84, 0, 16], elL: -10, shR: [-84, 0, -16], elR: -10 };
  return { pose, t: tt(o.f), position: [o.x, 0, WIN.zc], rotationY: 90 };
};
/** palms on the inner edge of the sill, he pushes; or both arms hang down, limp */
const armsOf = (a: Act, mode: "push" | "limp", f: number, k = 1): FH[] => ([1, -1] as const).map((s): FH => mode === "push" ? { side: s, wrist: [-2.93 + 0.012 * k * S(f * 0.8), WIN.y0 + 0.035, WIN.zc - s * 0.33], dir: [0.55, -0.28, -s * 0.12], palm: [-0.2, -1, 0], pose: HAND.open, pole: [s * 1, 0.5, 0.2], s: 1.12 } : { side: s, wrist: [-2.7 + 0.008 * S(f / 9 + s), WIN.y0 - 0.05, WIN.zc - s * 0.23], dir: [0.03, -1, -s * 0.03], palm: [-0.9, 0, s * 0.35], pose: HAND.relaxed, pole: [s * 0.3, 0.6, 1], s: 1.12 });
void dirW; void hnd;
const JY = 1.225;
const s9a = sh("09a-climb", CUT.s9a, CUT.s9b, "night", move(CUT.s9a, CUT.s9b, [-0.95, 1.42, -0.55], [-1.08, 1.4, -0.68], [-3.0, 1.34, -1.86], [-3.0, 1.34, -1.86], 51, 50),
  ({ f }) => { const h1 = ss(CUT.s9a - 6, CUT.s9a + 16, f), h2 = ss(CUT.s9a + 18, CUT.s9a + 38, f), hit = f >= CUT.s9a + 38 ? Math.exp(-(f - CUT.s9a - 38) / 3) * S((f - CUT.s9a - 38) * 1.7) : 0, u = 0.62 * h1 + 0.38 * h2, a0 = prone({ x: lerp(-3.9, JAM[0], u) - 0.02 * hit, y: lerp(0.92, JY, ss(0, 0.55, u)), pitch: lerp(28, 84, ss(0, 0.8, u)), kick: 0.35, f, headUp: lerp(20, 46, u) }), a: Act = { ...a0, look: [6, 0], ...exprs(f, [[0, "strain"], [CUT.s9a + 40, "worried"]]) };
    const gx = lerp(-3.2, -2.93, ss(0.25, 0.8, u)), hands = ([1, -1] as const).map((s): FH => ({ side: s, wrist: [gx, WIN.y0 + 0.052, WIN.zc - s * 0.33], dir: [0.55, lerp(-0.03, -0.17, ss(0.55, 0.95, u)), -s * 0.12], palm: [-0.2, -1, 0], pose: HAND.open, pole: [s * 1, 0.5, 0.2], s: 1.12 }));
    return (<><BankLight f={f} target={[-2.8, 1.2, -1.9]} size={2.6} keyDir={[0.7, 0.85, 0.75]} keyColor="#c4d2ff" keyI={1.6} fillI={1.0} /><pointLight position={[-4.9, 2.6, -0.9]} color="#ffbf70" intensity={7} distance={5} decay={1.4} /><Bank sash={1} sashShake={0.012 * hit} skip={["R", "F", "K"]} near={0.06} far={160} /><Street near={0.06} skip={["front"]} /><Loaded s={HERO_NIGHT} a={a} hands={hands} ground={-50} /></>); }, { dof: { blur: 0.9, focus: [-2.9, 1.4, -1.9] } });

/** how hard he kicks: wildly, slower, one last kick, still */
const KICK = (f: number) => (f < CUT.s10 ? 1 * (1 - ss(W.full1 + 2, W.full1 + 16, f)) + 0.5 * Math.exp(-(((f - W.full1 - 21) / 2.6) ** 2)) : 0);
const s9b = sh("09b-legs", CUT.s9b, CUT.s10, "night", move(CUT.s9b, CUT.s10, [-6.05, 1.32, -3.75], [-5.85, 1.3, -3.55], [-3.62, 1.12, -1.95], [-3.62, 1.12, -1.95], 47, 46),
  ({ f }) => { const k = KICK(f), a: Act = { ...prone({ x: JAM[0] + 0.012 * k * S(f * 0.9), y: JY, pitch: 84, kick: k, limp: 1 - k, f }), look: [0, 0], expr: "strain" };
    return (<><Out f={f} target={[-3.8, 1, -2]} size={3.4} sash={1} keyDir={[-0.9, 0.95, -0.75]} keyI={2.0} /><Loaded s={HERO_NIGHT} a={a} hands={armsOf(a, "push", f, k)} ground={-50} /></>); }, { dof: { blur: 0.9, focus: [-3.8, 1.1, -2] } });

// ================================================================ s10: from the inside, close. He hangs there and looks at us. Nothing happens
const s10 = sh("10-stuck", CUT.s10, CUT.s11a, "night", move(CUT.s10, CUT.s11a, [-1.38, 1.3, -1.66], [-1.5, 1.31, -1.68], [-2.95, 1.33, -1.9], [-2.95, 1.33, -1.9], 45, 44),
  ({ f }) => { const sw = 1.2 * S(f / 15) * (1 - ss(CUT.s10, CUT.s11a, f)), a: Act = { ...prone({ x: JAM[0], y: JY, pitch: 84, f, limp: 1, sway: sw, headUp: 50 }), look: [6 * (1 - ss(884, 890, f)) + 1, -3 + 3 * ss(884, 890, f)], ...exprs(f, [[0, "worried"], [CUT.s10 + 12, "deadpan"], [CUT.s10 + 40, "deadpan"]]) };
    return (<><BankLight f={f} target={[-2.8, 1.2, -1.9]} size={2.2} keyDir={[0.8, 0.75, 0.6]} keyColor="#cbd6ff" keyI={1.75} fillI={1.05} /><pointLight position={[-4.9, 2.6, -0.9]} color="#ffbf70" intensity={7} distance={5} decay={1.4} /><Bank sash={1} skip={["R", "F", "K"]} near={0.06} far={160} /><Street near={0.06} skip={["front"]} /><Loaded s={HERO_NIGHT} a={a} hands={armsOf(a, "limp", f)} ground={-50} /></>); }, { dof: { blur: 1.0, focus: [-2.75, 1.35, -1.9] } });

// ================================================================ s11a: from behind: he wiggles; the bag creaks through
const s11a = sh("11a-wiggle", CUT.s11a, CUT.s11b, "night", move(CUT.s11a, CUT.s11b, [-5.75, 0.95, -1.5], [-5.6, 0.95, -1.55], [-3.5, 1.24, -1.9], [-3.5, 1.24, -1.9], 47, 46),
  ({ f }) => { const g = ss(CUT.s11a, CUT.s11b + 4, f), a: Act = { ...prone({ x: JAM[0] + 0.16 * g + 0.025 * S(f * 1.1), y: JY + 0.012 * S(f * 1.5), pitch: 84, kick: 1.15, f: f * 1.25, sway: 13 * S(f * 0.95) }), t: tt(f), look: [0, 0], expr: "strain" };
    return (<><Out f={f} target={[-3.8, 1, -2]} size={3.4} sash={1} keyDir={[-0.9, 0.95, 0.35]} keyI={2.0} /><Loaded s={HERO_NIGHT} a={a} hands={armsOf(a, "push", f)} ground={-50} k={1 - 0.05 * g} /></>); }, { dof: { blur: 0.9, focus: [-3.8, 1.1, -2] } });

// ================================================================ s11b: pop! He falls in, the bag on top of him
const LAND = W.fallIn + 1;
const s11b = sh("11b-fall", CUT.s11b, CUT.s12a, "night", move(CUT.s11b, CUT.s12a, [-0.15, 1.12, -0.25], [-0.25, 1.05, -0.35], [-2.15, 0.86, -1.9], [-1.62, 0.62, -1.9], 52, 51),
  ({ f }) => { const u = clamp01((f - CUT.s11b + 1) / (LAND - CUT.s11b + 1)), g = u * u, b = f > LAND ? Math.exp(-(f - LAND) / 3.2) * Math.abs(S((f - LAND) * 0.62)) : 0, y = lerp(JY, 0.165, g) + 0.09 * b, x = lerp(-3.3, -1.95, u ** 1.15), up = f > LAND ? 1 : 0;
    const a: Act = { ...prone({ x, y, pitch: lerp(84, 90, u) + 30 * S(u * Math.PI), f, headUp: up ? 30 + 22 * ss(LAND + 5, LAND + 13, f) : 20 }), look: [-40 * ss(LAND + 6, LAND + 14, f), 4], ...exprs(f, [[0, "scream"], [LAND + 1, "braceShut"], [LAND + 12, "embarrassed"]]) };
    const p = a.pose as PoseDef; if (u >= 0.99) Object.assign(p, { hipL: [-2, 0, 9], knL: 6 + 40 * b, ftL: 60, hipR: [-2, 0, -9], knR: 4 + 26 * b, ftR: 60 }); else Object.assign(p, { hipL: [-10 + 8 * u, 0, 9], knL: 24, ftL: 40, hipR: [-24 + 22 * u, 0, -9], knR: 34, ftR: 40 });
    Object.assign(p, { shL: [-158 - 16 * u, 0, 26], elL: -14, shR: [-150 - 22 * u, 0, -30], elR: -20 });
    return (<><BankLight f={f} target={[-2.2, 0.7, -1.8]} size={2.8} keyDir={[0.55, 0.9, 0.75]} keyColor="#c4d2ff" keyI={1.7} fillI={1.05} /><pointLight position={[-4.9, 2.6, -0.9]} color="#ffbf70" intensity={7} distance={5} decay={1.4} /><Bank sash={1} skip={["R", "F", "K"]} near={0.06} far={160} /><Street near={0.06} skip={["front"]} /><Loaded s={HERO_NIGHT} a={a} ground={-0.2} /><Dust t={(f - LAND) / 30} at={[-1.8, 0, -1.55]} k={0.75} /></>); }, { dof: { blur: 0.8, focus: [-2.1, 0.7, -1.8] } });
void THREE; void lerp3; void clamp01;
export const shots_night = (): Shot[] => [s7b, s8a, s8b, s9a, s9b, s10, s11a, s11b];
