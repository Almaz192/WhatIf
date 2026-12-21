// What If 15 "Stop Time", agent B: shots 23-27, the flat: the knock, the woman out of breath, the first floor, "We just want to talk", the breath and the window.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { tubePath } from "../../cast/toon";
import { youMats } from "../../cast/You";
import { Toon } from "../../world/vault/props";
import { placed } from "../../world/death/actB";
import { Apt } from "../../world/stop/aptB";
import { Act, clamp01, exprs, fz, HAND, Hero, hnd, lerp, lerp3, liveOn, Man, move, mtx, PoseDef, runPose, S, says, sh, ss, STAND, tt, u01, V3, wf, wt } from "./act";
import { WOMAN } from "./cast";
import { CUT, W } from "./timeline";

// ================================================================ s23: three knocks
const KNOCK = [1484, 1491, 1498];
const knock = (f: number) => KNOCK.reduce((v, k) => v + (f >= k ? Math.exp(-(f - k) / 1.6) * S((f - k) * 2.1 + 0.9) : 0), 0);
const SEAT: V3 = [-0.2, 0.0, 0.62];
const s23 = sh("23-knock", CUT.s23, CUT.s24, "bank", move(CUT.s23, CUT.s24, [0.3, 1.36, 3.0], [0.2, 1.34, 2.3], [-0.45, 1.0, -3.2], [-0.62, 1.06, -3.2], 49, 49),
  ({ f }) => {
    const u = ss(KNOCK[1] - 2, W.knock + 14, f), e = ss(KNOCK[0], KNOCK[0] + 4, f);
    const p: PoseDef = { root: [0, -0.215, -0.05], pelvis: [-6 + 4 * e, 0, 0], spine: [6, 14 * u, 0], neck: [0, 34 * u, 0], head: [-2, 38 * u, 0], hipL: [-82, 0, 8], knL: 82, ftL: 0, hipR: [-82, 0, -8], knR: 82, ftR: 0, shL: [-30, 0, 9], elL: -46, shR: [-30, 0, -9], elR: -46 };
    const a: Act = { pose: p, t: 100, position: SEAT, rotationY: 0, look: [0, 0, 0], ...exprs(f, [[0, "neutral"], [KNOCK[0] + 3, "alarm"], [KNOCK[2] + 3, "panic"]]) };
    return (<><Apt w={wf(f)} shake={knock(f)} feet={1} target={[-0.3, 0.6, 0.2]} size={4} /><Hero f={f} a={a} ground={-50} /></>);
  }, { dof: { blur: 1.5, focus: [-0.2, 1.1, 0.4] } });

// ================================================================ the woman at the door: calm, but her shoulders go up and down
const WP: V3 = [-0.02, 0, -3.92];
const pant = (f: number) => 0.5 - 0.5 * Math.cos(((f - CUT.s24) / 21) * Math.PI * 2);
const woman = (f: number, k: number, x: Partial<Act> = {}): Act => { const b = pant(f) * k; return { pose: { ...STAND, root: [0, 0.012 * b, 0], spine: [2 - 4 * b, 0, 0.6 * S(f / 24)], neck: [1 + 2 * b, 0, 0], head: [0, 0, 1.4 * S(f / 31)], shL: [3 - 5 * b, 0, 7 + 7 * b], elL: -15, shR: [3 - 5 * b, 0, -7 - 7 * b], elR: -15 }, t: tt(f), position: [WP[0], WP[1], WP[2]], rotationY: 2, ...x }; };
/** one wet strand of hair on her forehead */
const Strand: React.FC<{ a: Act }> = ({ a }) => { const m = youMats(placed(WOMAN, a)).head; return <Toon geo={tubePath("v15strand", [[0.012, 0.345, 0.12], [0.03, 0.31, 0.166], [0.052, 0.27, 0.181], [0.052, 0.235, 0.184], [0.04, 0.205, 0.186]], 0.0062)} color={WOMAN.hair} matrix={m.clone().multiply(mtx([0, 0, 0.004]))} hull={0.35} seed={3} shadows={false} />; };
const Woman: React.FC<{ f: number; a: Act; k: number }> = ({ f, a, k }) => <><Man s={WOMAN} a={a} seed={5} chest={0.62 * pant(f) * k} /><Strand a={a} /></>;
const s24 = sh("24-woman", CUT.s24, CUT.s25a, "bank", [{ f: CUT.s24, cut: true, pos: (f) => lerp3([0.38, 1.24, -1.72], [0.3, 1.4, -2.2], u01(f, CUT.s24, CUT.s25a)), look: (f) => lerp3([0.02, 1.12, -3.9], [0.0, 1.36, -3.9], u01(f, CUT.s24, CUT.s25a)), fov: (f) => lerp(45, 41, u01(f, CUT.s24, CUT.s25a)) }],
  ({ f }) => { const a = woman(f, 1, { look: [4, 1], ...exprs(f, [[0, "neutral"], [W.suit + 2, "smile"]]) }); return (<><Apt w={wf(f)} door={ss(CUT.s24 - 6, CUT.s24 + 8, f)} target={[0, 1, -3.6]} size={3} sofa={false} /><Woman f={f} a={a} k={1} /></>); }, { dof: { blur: 1.6, focus: [0, 1.3, -3.8] } });

// ================================================================ s25: which is weird
const s25a = sh("25a-weird", CUT.s25a, CUT.s25b, "bank", move(CUT.s25a, CUT.s25b, [0.0, 1.5, -4.32], [-0.01, 1.5, -4.2], [-0.05, 1.4, -2.7], [-0.05, 1.4, -2.7], 38, 37),
  ({ f }) => { const u = ss(CUT.s25a - 4, CUT.s25a + 12, f), a: Act = { pose: liveOn({ ...STAND, spine: [6 * u, 0, -5 * u], head: [0, 0, -5 * u] }, f, 0.8), t: tt(f), position: [-0.06, 0, -2.58], rotationY: 180, look: [0, -2], ...exprs(f, [[0, "neutral"], [W.weird - 6, "eyebrow"]]) }, open = lerp(0.74, 0.63, u), th = open * 1.62, ex = 0.669 - 0.94 * Math.cos(th), ez = -3.25 + 0.94 * Math.sin(th);
    const h = { side: -1 as const, wrist: [ex + 0.1, 1.2, ez + 0.1] as V3, dir: [-0.75, 0.35, -0.55] as V3, palm: [-0.45, 0, -0.9] as V3, pose: HAND.open, pole: [-0.7, 0.4, 0.3] as V3, s: 1.15 }; void h;
    return (<><Apt w={wf(f)} door={open} target={[0, 1, -3]} size={3} keyI={1.9} key2={[0.5, 0.7, -0.6]} /><Hero f={f} a={a} /></>); }, { dof: { blur: 2, focus: [0, 1.45, -2.75] } });
const s25b = sh("25b-first-floor", CUT.s25b, CUT.s26, "bank", move(CUT.s25b, CUT.s26, [-0.42, 1.5, -0.55], [-0.28, 1.48, -0.98], [0.47, 1.26, -3.2], [0.42, 1.2, -3.6], 51, 51),
  ({ f }) => { const a = woman(f, 0.55, { look: [-9, 0], ...exprs(f, [[0, "smile"]]) }); return (<><Apt w={wf(f)} door={lerp(0.9, 1, ss(CUT.s25b - 6, CUT.s25b + 14, f))} target={[0, 1, -3.6]} size={3} sofa={false} /><Woman f={f} a={a} k={0.55} /></>); });

// ================================================================ s26: we just want to talk
const TALK: [number, number][] = [[W.we, W.we + 4], [W.just, W.just + 5], [W.want, W.want + 5], [W.to, W.to + 2], [W.talk, W.talk + 7]];
const s26 = sh("26-talk", CUT.s26, CUT.s27, "bank", move(CUT.s26, CUT.s27, [0.17, 1.5, -2.62], [0.13, 1.5, -2.76], [-0.01, 1.4, -3.9], [-0.01, 1.41, -3.9], 41, 39),
  ({ f }) => { const a = woman(f, 0.3, { look: [6, 0], ...says(f, "smile", TALK) }); return (<><Apt w={wf(f)} door={1} target={[0, 1, -3.6]} size={3} sofa={false} /><Woman f={f} a={a} k={0.3} /></>); }, { dof: { blur: 2.6, focus: [0, 1.45, -3.75] } });

// ================================================================ s27: breathe in, and out of the window
const T0 = W.in4 + 14, H0: V3 = [0.45, 0, -1.72], H1: V3 = [1.86, 0, -0.78];
const CLIMB: PoseDef = { pelvis: [18, 0, 0], spine: [26, 0, 0], neck: [-6, 0, 0], head: [-16, 0, 0], hipL: [-104, 0, 8], knL: 96, ftL: 6, hipR: [-28, 0, -6], knR: 70, ftR: 24, shL: [-70, 0, 26], elL: -30, shR: [-70, 0, -26], elR: -30 };
const TUCK: PoseDef = { ...CLIMB, hipR: [-86, 0, -8], knR: 104, ftR: 10 };
const s27 = sh("27-window", CUT.s27, CUT.s28, "bank", [{ f: CUT.s27, cut: true, pos: (f) => lerp3([-0.42, 1.5, -2.42], [-0.62, 1.56, -2.5], u01(f, CUT.s27, CUT.s28)), look: (f) => lerp3([0.45, 1.41, -1.72], [1.3, 1.12, -1.2], ss(T0 - 4, T0 + 28, f)), fov: (f) => lerp(41, 50, ss(T0 - 4, T0 + 24, f)) }],
  ({ f }) => {
    const n = (f - T0) / 30, turn = ss(T0, T0 + 9, f), go = clamp01((f - T0 - 4) / 11), up = ss(T0 + 13, T0 + 20, f), out = clamp01((f - T0 - 19) / 10);
    const base = lerp3(H0, H1, go * go * (1.6 - 0.6 * go)), pos: V3 = [base[0] + 0.62 * up + 0.95 * out, 0.42 * up - 0.42 * out * out, base[2] + 0.18 * up + 0.4 * out], yaw = lerp(214, 58, turn);
    const inh = ss(W.breathe4 + 2, W.in4 + 5, f), stand: PoseDef = liveOn({ ...STAND, spine: [1 - 6 * inh, 0, 0], head: [-3 * inh, 0, 0], shL: [2, 0, 8 + 8 * inh], shR: [2, 0, -8 - 8 * inh] }, f, 0.7 * (1 - turn));
    const pose = [{ pose: stand }, { pose: runPose(n), w: ss(T0 + 4, T0 + 8, f) }, { pose: CLIMB, w: ss(T0 + 11, T0 + 17, f) }, { pose: TUCK, w: ss(T0 + 17, T0 + 22, f) }] as Act["pose"];
    const a: Act = { pose, t: tt(f), position: pos, rotationY: yaw, look: [lerp(0, -22, ss(T0 - 3, T0 + 3, f)) * (1 - turn), 0], ...exprs(f, [[0, "worried"], [W.breathe4 + 4, "holdBig"]]) };
    return (<><Apt w={wf(f)} still={fz(f)} win={ss(T0 + 9, T0 + 15, f)} door={1} target={[1, 0.8, -1.2]} size={3.5} key2={[-0.35, 0.75, -0.55]} /><Hero f={f} a={a} ground={f > T0 + 13 ? -50 : 0} /></>);
  }, { dof: { blur: (f: number) => lerp(1.8, 0.2, ss(T0, T0 + 16, f)), focus: (f: number) => lerp3([0.35, 1.45, -1.8], [1.8, 1.2, -0.9], ss(T0, T0 + 18, f)) } as Shot["dof"] });
void hnd; void wt; void THREE;
export const aptShots = (): Shot[] => [s23, s24, s25a, s25b, s26, s27];
