// What If 15 "Stop Time", agent B: shots 4, 5, 6, 8: the record in the park, the coffee line, rock against scissors, the vault he imagines.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { YouSpec } from "../../cast/You";
import { Flock, Pigeon } from "../../world/last/birds";
import { Disc, LeapDog, Park } from "../../world/stop/parkB";
import { Cafe, Pot, Stream } from "../../world/stop/cafeB";
import { DOOR, VaultDoor } from "../../world/stop/vaultDoorB";
import { rbox, taper } from "../../cast/toon";
import { Toon } from "../../world/vault/props";
import { Act, D2R, exprs, FH, FIST, HAND, handPose, Hero, hnd, lerp, lerp3, Man, mixPose, move, mtx, PoseDef, runPose, S, sh, ss, STAND, tt, u01, V3, wt } from "./act";
import { BARISTA, FRIEND, spec } from "./cast";
import { CUT, W } from "./timeline";

const still = (s: YouSpec, i: number, p: V3, r: number, pose: PoseDef, expr: Act["expr"], hands?: FH[], look: Act["look"] = [0, 0, 0]) => <Man key={i} s={s} seed={20 + i} a={{ pose, position: p, rotationY: r, t: wt(CUT.s4) + i, look, expr, blink: 0 }} hands={hands} />;

// ================================================================ s4: the record, counted on his fingers
const BIRDS: Pigeon[] = [[-3.4, 3.6, -9], [-2.7, 4.1, -9.6], [-1.9, 3.8, -10], [1.6, 4.6, -11], [2.4, 4.2, -11.5], [2.9, 4.9, -12]].map((p, i) => ({ p: [p[0], p[1] - 2.2, p[2]] as V3, yaw: 60, seed: (i * 0.137 + 0.11) % 1 }));
const down = (k: number, s: number): V3 => [s * (1 - k), lerp(4, 84, k), lerp(8, 96, k)];
const D4 = (W.thirty1 - CUT.s4) / 4.2;
const count = (f: number) => { const T = [0, 1, 2, 3].map((i) => ss(CUT.s4 + (i + 1) * D4 - 2, CUT.s4 + (i + 1) * D4 + 3, f)); return handPose({ pinky: down(T[0], -14), ring: down(T[1], -6), middle: down(T[2], 2), index: down(T[3], 10), thumb: [lerp(0.075, 0.07, T[3]), lerp(0.02, 0.04, T[3]), lerp(0.085, 0.0, T[3])] }); };
const P4: V3 = [0.3, 0, 0];
const s4 = sh("4-record", CUT.s4, CUT.s5, "day", [{ f: CUT.s4, cut: true, pos: (f) => { const a = lerp(-9, 4, u01(f, CUT.s4, CUT.s5)) * D2R, r = lerp(3.05, 2.8, u01(f, CUT.s4, CUT.s5)); return [0.05 + r * S(a), 1.42, r * Math.cos(a) - 0.05]; }, look: [0.0, 1.13, -0.2], fov: 46 }],
  ({ f }) => {
    const red = lerp(0.3, 1, ss(CUT.s4, W.thirty1 + 6, f)), sq = ss(CUT.s4 + 16, W.thirty1, f), wob = sq * 0.6 * S(f * 1.4), a: Act = { pose: { ...STAND, spine: [2 + 5 * sq, 0, wob], neck: [2, 0, 0], head: [2 * sq, 0, wob * 1.5], hipL: [0, 0, 5], hipR: [0, 0, -5] }, t: tt(f), position: P4, rotationY: -4, look: [6, 0], ...exprs(f, [[0, "holdWide"], [W.thirty1 - 3, "holdHurt"]]) };
    const tap = Math.abs(S((Math.min(4.2 * D4, f - CUT.s4 - 1) / D4) * Math.PI)), H = [hnd(a, 1, [0.2, 0.99, 0.32], [-0.05, 1, 0.05], [0, 0, 1], count(f)), hnd(a, -1, [-0.13, 1.03 + 0.02 * tap, 0.3], [0.62, 0.72, 0.1], [0.5, -0.4, -0.5], mixPose(FIST, HAND.relaxed, 0.35))];
    return (<><Park target={[0, 0.8, -0.8]} /><Hero f={f} a={a} hands={H} red={red} />
      <LeapDog matrix={mtx([-0.36, 0.5, -2.5], [-0.4, -1.1, 0.06])} /><Disc matrix={mtx([-0.86, 1.64, -2.2], [0.45, 0, -0.35])} /><Flock birds={BIRDS} f={40} takeoff={14} away={[1, 0, -0.4]} /></>);
  }, { dof: { blur: 0.8, focus: [0.3, 1.3, 0] } });

// ================================================================ s5: past the whole line
const LINE: YouSpec[] = [
  spec({ skin: "#8a5a3c", hair: "#1a1210", hairStyle: "bun", lashes: true, top: "jacket", hoodie: "#e0a93f", top2: "#fbf4e4", jeans: "#5a4a72", shoe: "#4a3428", build: 0.95, height: 0.98 }),
  spec({ skin: "#f0c0a0", hair: "#d8d2c6", hairStyle: "short", age: 0.7, specs: "#4b3a30", top: "jacket", hoodie: "#6f7f58", top2: "#f4ead2", tie: "#8a3a34", jeans: "#6b6a66", shoe: "#4a3428", height: 0.98 }),
  spec({ skin: "#e8b088", hair: "#c8793a", hairStyle: "ponytail", freckles: true, lashes: true, top: "tee", hoodie: "#8d6fc0", top2: "#fdf7ea", jeans: "#3e557c", shoe: "#fdf7ea", build: 0.92, height: 0.95 }),
  spec({ skin: "#c98c5d", hair: "#2e2420", hairStyle: "cap", cap: "#2f6fb0", beard: "#2e2420", top: "sweat", hoodie: "#4f9a86", jeans: "#33394a", shoe: "#e9dcc0", build: 1.1, height: 1.05 }),
  spec({ skin: "#f1c6a2", hair: "#2a1c18", hairStyle: "curly", glasses: "#2b1e18", top: "tee", hoodie: "#d8d2c0", top2: "#c2502e", jeans: "#7a5a40", shoe: "#2b1e18", height: 1.02 }),
];
const X5 = (f: number) => { const u = u01(f, CUT.s5 - 6, CUT.s6a - 8); return lerp(-0.34, 0.46, u); }, BP: V3 = [0.92, 0, -0.98], CUP: V3 = [0.64, 1.13, -0.55];
const walk = (d: number): PoseDef => { const p = (d / 1.22) * 6.283, s = S(p), c = Math.cos(p); return { root: [0, -0.012 + 0.012 * Math.cos(2 * p), 0], spine: [3, -7 * s, 0], pelvis: [2, 6 * s, 0], head: [-2, 2 * s, 0], hipL: [-23 * s, 0, 2], knL: 5 + 44 * Math.max(0, c) ** 1.6, hipR: [23 * s, 0, -2], knR: 5 + 44 * Math.max(0, -c) ** 1.6, shL: [24 * s, 0, 9], elL: -24, shR: [-24 * s, 0, -9], elR: -24 }; };
const Phone: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => <Toon geo={rbox(0.075, 0.15, 0.012, 0.012)} color="#2b3140" matrix={m} hull={0.6} seed={41} />;
const Barista: React.FC = () => { const a: Act = { pose: { ...STAND, spine: [6, 8, 0], head: [8, 0, 0] }, position: BP, rotationY: -8, t: 100, look: [10, -10, 0], expr: "smile", blink: 0 }, pot = mtx([0.24, 1.41, -0.6], [0, Math.PI, 0.95]);
  const L: FH = { side: -1, wrist: [0.17, 1.37, -0.69], dir: [0.6, 0.35, 0.72], palm: [0.75, -0.2, -0.5], pose: FIST, pole: [-0.9, 0.3, 0.1], s: 1.2 }, R: FH = { side: 1, wrist: [CUP[0] + 0.13, CUP[1] - 0.02, CUP[2] - 0.09], dir: [-0.72, 0.05, 0.62], palm: [-0.6, 0.1, -0.7], pose: handPose({ index: [4, 34, 44], middle: [1, 36, 46], ring: [-3, 38, 48], pinky: [-7, 40, 50], thumb: [0.09, 0.05, 0.05] }), pole: [0.9, 0.3, 0.1], s: 1.2 };
  return (<><Man s={BARISTA} seed={6} a={a} hands={[L, R]} /><Toon geo={taper(0.036, 0.05, 0.11, 0, 5)} color="#fffaf0" matrix={mtx([CUP[0], CUP[1] + 0.05, CUP[2]])} hull={0.8} seed={42} gain={1} tint={0.25} /><Pot matrix={pot} /><Stream a={[0.425, 1.385, -0.585]} b={[CUP[0], CUP[1] + 0.05, CUP[2]]} /></>); };
const Queue: React.FC = () => (<>
  {still(LINE[0], 1, [0.02, 0, 0.62], 78, { ...STAND, shR: [-40, 0, -10], elR: -60, head: [2, 0, 4] }, "smile", undefined, [-14, 0, 0])}
  {still(LINE[1], 2, [-0.78, 0, 0.6], 82, { ...STAND, spine: [6, 0, 0] }, "yawn", [{ side: -1, wrist: [-0.62, 1.3, 0.86], dir: [0.05, 0.9, -0.35], palm: [-0.5, 0, -0.85], pose: HAND.open, pole: [-0.2, 0.7, 1.4], s: 1.15 }], [-24, 4, 0])}
  {still(LINE[2], 3, [-1.55, 0, 0.62], 80, { ...STAND, head: [16, 0, 0] }, "tired", [{ side: -1, wrist: [-1.26, 1.05, 0.83], dir: [0.2, 0.7, -0.3], palm: [-0.8, 0.3, -0.3], pose: FIST, pole: [-1.8, 0.6, 1.3], s: 1.15 }], [-18, -12, 0])}
  <Phone m={mtx([-1.2, 1.2, 0.78], [-0.5, -1.1, 0])} />
  {still(LINE[3], 4, [-2.35, 0, 0.6], 80, { ...STAND, shL: [-60, 0, 20], elL: -80, hipL: [-14, 0, 4], knL: 14 }, "deadpan", undefined, [-20, 0, 0])}{still(LINE[4], 5, [-3.15, 0, 0.6], 80, { ...STAND, spine: [0, 0, 6], head: [0, 0, 8] }, "chew", undefined, [-10, 0, 0])}
</>);
const s5 = sh("5-coffee-line", CUT.s5, CUT.s6a, "interior", move(CUT.s5, CUT.s6a, [1.34, 1.5, 3.65], [1.68, 1.48, 3.65], [-0.2, 1.18, 0.35], [0.44, 1.2, 0.35], 48, 48),
  ({ f }) => { const x = X5(f), st = ss(CUT.s6a - 16, CUT.s6a - 7, f), wink = Math.max(0, 1 - Math.abs(f - (CUT.s6a - 9)) / 3.2), a: Act = { pose: [{ pose: walk(x + 0.6) }, { pose: { ...STAND, spine: [3, 0, 0], shR: [-20, 0, -12], elR: -30 }, w: st }], position: [x, 0, 1.34], rotationY: 66, t: tt(f), look: [lerp(-14, 6, ss(CUT.s6a - 22, CUT.s6a - 12, f)), -5 * wink, 7 * wink], expr: "holdSmug", blink: 0 };
    return (<><Cafe target={[0, 0.9, 0.6]} size={3.6} /><Queue /><Barista /><Hero f={f} a={a} /></>); }, { dof: { blur: 0.8, focus: [0.2, 1.3, 1.4] } });

// ================================================================ s6: rock against scissors
const SCI = handPose({ index: [15, 2, 5], middle: [-13, 2, 5], ring: [-3, 86, 96], pinky: [-6, 84, 96], thumb: [0.072, 0.04, -0.004] });
const HIT = W.rock + 4, SH: V3 = [2.52, 1.13, 2.17];
const friend = (f: number): { a: Act; h: FH[] } => {
  const q = ss(HIT, HIT + 3, f), g = ss(HIT + 6, HIT + 15, f), sway = g * 2.5 * S((f - HIT) / 5), a: Act = { pose: { ...STAND, spine: [8 - 14 * g, 0, sway], head: [4 - 10 * g, 0, sway * 1.5] }, position: [2.62, 0, 2.5], rotationY: 214, t: wt(f), look: [0, -4, 0], ...exprs(f, [[0, "determined"], [HIT + 3, "shock"], [HIT + 13, "ohno"]]) };
  if (f < W.rock) a.blink = 0;
  const gr = [1, -1].map((s) => hnd(a, s as 1 | -1, [s * 0.235, 1.43, 0.09], [-s * 0.5, 0.86, -0.05], [-s * 0.86, -0.45, -0.2], HAND.open, { pole: [s * 0.95, 1.05, 0.15] }));
  const R: FH = { side: -1, wrist: lerp3([SH[0], SH[1] - 0.12 * q, SH[2] + 0.02 * q], gr[1].wrist, g), dir: lerp3([0, 0.05 - 0.4 * q, -1], gr[1].dir, g), palm: lerp3([-1, 0, 0], gr[1].palm, g), pose: mixPose(SCI, HAND.open, g), pole: lerp3([2.2, 0.6, 2.9], [2.0, 1.1, 2.9], g), s: 1.25 };
  void gr[0].pole; return { a, h: g > 0.01 ? [{ ...gr[0], wrist: lerp3([2.9, 0.85, 2.4], gr[0].wrist, g) }, R] : [R] };
};
const s6a = sh("6a-look", CUT.s6a, CUT.s6b, "interior", move(CUT.s6a, CUT.s6b, [-0.5, 1.4, 1.7], [-0.2, 1.38, 1.7], [2.6, 1.2, 1.67], [2.6, 1.2, 1.68], 46, 45),
  ({ f }) => { const u = u01(f, CUT.s6a - 6, CUT.s6b), F = friend(f), a: Act = { pose: { ...STAND, pelvis: [14, 0, 0], spine: [lerp(16, 24, u), 0, 0], neck: [6, 0, 0], head: [-12, 0, lerp(0, 9, u)], hipL: [-16, 0, 5], hipR: [-12, 0, -5], shL: [14, 0, 10], shR: [22, 0, -12], elL: -36, elR: -50 }, position: [2.72, 0, 1.22], rotationY: -40, t: tt(f), look: [lerp(-12, -24, u), -2, 0], ...exprs(f, [[0, "holdBig"], [W.win + 6, "holdSmug"]]) };
    return (<><Cafe target={[2.6, 1, 1.9]} size={2.6} sun={[-0.75, 0.62, 0.1]} /><Man s={FRIEND} a={F.a} hands={F.h} seed={9} /><Hero f={f} a={a} /></>); }, { dof: { blur: 0.8, focus: [2.5, 1.3, 1.8] } });
const s6b = sh("6b-rock", CUT.s6b, CUT.s7, "interior", move(CUT.s6b, CUT.s7, [-0.55, 1.42, 1.86], [-0.75, 1.46, 1.88], [2.6, 1.22, 1.86], [2.6, 1.25, 1.86], 43, 44),
  ({ f }) => { const q = ss(W.rock, HIT, f), n = Math.max(0, f - HIT), j = 0.03 * Math.exp(-n / 3) * Math.abs(S(n / 1.5)), up = ss(HIT + 9, HIT + 17, f), F = friend(f), a: Act = { pose: { ...STAND, spine: [lerp(4, 14, q) - 14 * up, 0, 2 * up * S(f / 5)], head: [-4 * q - 4 * up, 0, 4 * up * S(f / 5)], root: [0, 0.02 * up * Math.abs(S(f / 4)), 0] }, position: [2.68, 0, 1.34], rotationY: -40, t: tt(f), look: [lerp(-18, -26, up), -2, 0], ...exprs(f, [[0, "holdSmug"], [W.rock + 3, "determined"], [HIT + 6, "laugh"]]) };
    const R = hnd(a, -1, [0, 0, 0], [0, 0, 1], [1, 0, 0], FIST), hit: V3 = [SH[0], SH[1] + 0.06 + j - 0.11 * ss(HIT, HIT + 3, f), SH[2] - 0.31], Rr: FH = { ...R, wrist: lerp3(lerp3([2.4, 1.2, 1.56], hit, q), [2.34, 1.14, 1.66], up), dir: lerp3(lerp3([0, 0.6, 0.8], [0, -0.12, 1], q), [0.05, 1, 0.12], up), palm: lerp3([1, 0, 0], [0.7, 0, 0.7], up), pole: [2.0, 0.7, 0.9], s: 1.25 };
    return (<><Cafe target={[2.6, 1, 1.9]} size={2.6} sun={[-0.75, 0.62, 0.1]} /><Man s={FRIEND} a={F.a} hands={F.h} seed={9} /><Hero f={f} a={a} hands={[Rr]} /></>); }, { dof: { blur: 0.5, focus: [2.5, 1.3, 1.9] } });

// ================================================================ s8: thirty-two seconds against six metres of steel
const GUARD: YouSpec = spec({ skin: "#d9a178", hair: "#5a4638", hairStyle: "cap", cap: "#2c3f6e", beard: "#5a4638", top: "jacket", hoodie: "#3f5c96", top2: "#e9edf4", tie: "#1f2c4c", jeans: "#2a3656", shoe: "#1b1a20", sole: "#0f0e12", build: 1.12, height: 1.03 });
const s8 = sh("8-vault", CUT.s8, CUT.s9, "bank", [{ f: CUT.s8, cut: true, pos: (f) => { const u = u01(f, CUT.s8 + 8, CUT.s9), d = 1.95 * Math.pow(5.9 / 1.95, u); return lerp3([0.3, 1.5, 0.8 + d], [0.55, 1.95, 0.8 + d], u); }, look: (f) => lerp3([0.04, 1.33, 0.8], [0.3, 2.3, 0], u01(f, CUT.s8 + 8, CUT.s9)), fov: (f) => lerp(43, 50, u01(f, CUT.s8, CUT.s9)) }],
  ({ f }) => {
    const pull = 0.5 + 0.5 * S((f - CUT.s8) / 5.2), late = ss(W.open - 4, W.vault + 4, f), turn = -0.1 * ss(CUT.s8 + 10, W.open + 8, f) - 0.012 * pull, sk = 0.7 * S(f * 1.9) * (0.4 + late), [wx, wy, wz] = DOOR.wheel, at = (g: number): V3 => [wx + DOOR.wr * Math.cos(g + turn), wy + DOOR.wr * Math.sin(g + turn), wz];
    const a: Act = { pose: { ...STAND, root: [0, -0.05 - 0.02 * pull, 0], pelvis: [6, 0, 0], spine: [6 + 5 * pull, -8, sk], head: [-4, 0, sk * 1.5], ikFL: { ankle: [0.2, 0.08, 0.22], yaw: 6 }, ikFR: { ankle: [-0.18, 0.08, -0.2], yaw: 14 } }, position: [-0.2, 0, 0.86], rotationY: 52, t: tt(f), look: [-34, 0, 0], ...exprs(f, [[0, "holdHurt"], [W.wont - 4, "holdBig"], [W.open + 2, "holdWide"]]) };
    const grip = (side: 1 | -1, g: number): FH => { const p = at(g), d = new THREE.Vector3(0.75, 0.1, -0.65).normalize(), pl = new THREE.Vector3(0.55, 0, 0.6); void pl; return { side, wrist: [p[0] - d.x * 0.115, p[1] - d.y * 0.115 + 0.02, p[2] - d.z * 0.115 + 0.045], dir: [d.x, d.y, d.z], palm: side > 0 ? [-0.2, -0.95, -0.2] : [-0.2, -0.95, -0.2], pose: handPose({ index: [3, 62, 78], middle: [0, 64, 80], ring: [-3, 66, 82], pinky: [-6, 68, 84], thumb: [0.085, 0.05, 0.02] }), pole: side > 0 ? [0.1, 0.6, 0.2] : [-0.3, 0.6, 1.7], s: 1.2 }; };
    const G: Act = { pose: { ...STAND, spine: [-5, 0, 0], head: [-10, 0, 5], shL: [6, 0, 9], elL: -22 }, position: [1.36, 0, 1.2], rotationY: -14, t: 100, look: [-6, 4, 0], expr: "yawn", blink: 0 };
    return (<><VaultDoor turn={turn} target={[0.4, 1.2, 0.8]} size={5} /><Hero f={f} a={a} hands={[grip(1, 2.62), grip(-1, 3.5)]} red={lerp(0.15, 0.9, u01(f, CUT.s8, CUT.s9))} /><Man s={GUARD} seed={12} a={G} hands={[hnd(G, -1, [-0.1, 1.27, 0.36], [0.25, 0.95, -0.1], [0.25, 0, -1], HAND.open)]} /></>);
  });
void runPose;
export const playShots = (): Shot[] => [s4, s5, s6a, s6b, s8];
