// What If 15, agent A: the rainy street (28..31): the run through the hanging rain, the look back, THE WOMAN.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import type { YouSpec } from "../../cast/You";
import { ROAD, RainStreet, runTunnel, Umbrella } from "../../world/stop/rainStreetA";
import { MEN, WOMAN } from "./cast";
import { Act, D2R, FIST, Hero, hnd, Man, move, PoseDef, PUFF, S, STAND, V3, exprs, lerp, lerp3, runPose, sh, ss, toW, tt, u01, wt } from "./act";
import { CUT, W } from "./timeline";

/** THE FACE CAMERA: the first frame of the video (hero) and the last one (the woman): the same head, the same place, the same size */
export const FACE = { d: 1.5, y: 1.47, ly: 1.43, fov: 40 };
export const faceCam = (p: V3, rot: number, back = 0) => ({ pos: toW({ position: p, rotationY: rot }, [0, FACE.y, FACE.d + back]), look: toW({ position: p, rotationY: rot }, [0, FACE.ly, 0]) });

const RZ = 0.35;                                                                 // the line he runs along
/** a man in mid-stride (stands still while time stands): ph 0..1 */
export const stride = (ph: number): PoseDef => { const s = S(ph * 6.283); return { ground: true, spine: [4, 0, 0], hipL: [-26 * s, 0, 2], knL: s < 0 ? 30 : 10, hipR: [26 * s, 0, -2], knR: s > 0 ? 30 : 10, shL: [24 * s, 0, 8], elL: -22, shR: [-24 * s, 0, -8], elR: -22 }; };
/** a calm walk (WALK: 1.22 m/s) */
const calm = (f: number): PoseDef => { const p = (f / 30) * 6.283, s = S(p), c = Math.cos(p); return { ground: true, spine: [2, -4 * s, 0], pelvis: [0, 4 * s, 0], hipL: [-24 * s, 0, 2], knL: 8 + 34 * Math.max(0, c), hipR: [24 * s, 0, -2], knR: 8 + 34 * Math.max(0, -c), shL: [18 * s, 0, 6], elL: -14, shR: [-18 * s, 0, -6], elR: -14 }; };
type Ag = { i: number; p: [number, number]; r: number; ph: number; u?: [number, number]; e?: Act["expr"]; g?: V3 };
/** a frozen agent; u = his umbrella leans [forward, to his left] in degrees */
const Agent: React.FC<{ s: YouSpec; f: number; q: Ag; k: number }> = ({ s, f, q, k }) => {
  const y = Math.abs(q.p[1]) > 5.2 ? 0 : ROAD, a: Act = { pose: stride(q.ph), position: [q.p[0], y, q.p[1]], rotationY: q.r, t: wt(f), expr: q.e ?? (k % 2 ? "tense" : "neutral"), blink: 0 };
  if (!q.u) return <Man s={s} seed={20 + k} ground={y} a={a} />;
  const e = new THREE.Euler(q.u[0] * D2R, 0, -q.u[1] * D2R, "YXZ"), v = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyEuler(e), dir = v(0.35, 0, 0.94), palm = v(0.94, 0, -0.35), up = v(0, 1, 0);
  const g: V3 = q.g ?? [-0.1, 1.14, 0.34], w: V3 = [g[0] - dir.x * 0.108 - palm.x * 0.04, g[1] - dir.y * 0.108 - palm.y * 0.04, g[2] - dir.z * 0.108 - palm.z * 0.04];
  const m = new THREE.Matrix4().makeTranslation(a.position[0], a.position[1], a.position[2]).multiply(new THREE.Matrix4().makeRotationY(q.r * D2R)).multiply(new THREE.Matrix4().compose(new THREE.Vector3(...g), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up), new THREE.Vector3(1, 1, 1)));
  return (<><Man s={s} seed={20 + k} ground={y} a={a} hands={[hnd(a, -1, w, dir.toArray() as V3, palm.toArray() as V3, FIST)]} /><Umbrella m={m} /></>);
};
const Agents: React.FC<{ f: number; list: Ag[] }> = ({ f, list }) => <>{list.map((q, k) => <Agent key={k} k={k} s={MEN[q.i]} f={f} q={q} />)}</>;
const SQUAD: Ag[] = [{ i: 0, p: [-3.4, -1.75], r: 60, ph: 0.25, e: "shock" }, { i: 1, p: [-6.8, 2.3], r: 118, ph: 0.7, u: [10, 0] }, { i: 2, p: [-10.5, -1.5], r: 75, ph: 0.3 }, { i: 3, p: [-14, 1.9], r: 100, ph: 0.2, u: [6, 0] }, { i: 0, p: [-19, -1.4], r: 85, ph: 0.75, u: [6, 0] }];
const HX = (f: number) => lerp(-7.5, 2.4, (f - CUT.s28) / (CUT.s29 - CUT.s28));   // 3 m/s

// 29: farther down the street
const X29 = (f: number) => lerp(8.5, 13, (f - CUT.s29) / (CUT.s30 - CUT.s29));
const SQ29: Ag[] = [{ i: 1, p: [7.4, -2.0], r: 40, ph: 0.25, u: [8, 4] }, { i: 2, p: [5.2, -1.7], r: 60, ph: 0.7, u: [8, 0] }, { i: 0, p: [1.4, -1.3], r: 80, ph: 0.3, u: [6, 0] }, { i: 3, p: [3.4, 2.1], r: 120, ph: 0.75, u: [8, 0] }, { i: 2, p: [-3.5, 1.7], r: 95, ph: 0.2, u: [8, 0] }];
// 30, 31: he has stopped here
const HX3 = 13.4, SQ31: Ag[] = [{ i: 1, p: [HX3 - 3.1, RZ - 0.86], r: 62, ph: 0.25, u: [38, 12], g: [-0.03, 1.09, 0.36] }, { i: 2, p: [HX3 - 6.6, RZ + 1.35], r: 80, ph: 0.7, u: [8, 0] }, { i: 0, p: [HX3 - 8.8, RZ - 1.5], r: 85, ph: 0.3, u: [6, 0] }, { i: 3, p: [HX3 - 12.5, RZ + 1.5], r: 95, ph: 0.2, u: [8, 0] }];
const XW = (f: number) => HX3 - 10.4 + ((f - CUT.s31a) / 30) * 1.22;             // she walks through 31a
const X31 = 9.6;                                                                // and stands here at the end

export const shotsRain = (): Shot[] => {
  const k28 = (f: number) => u01(f, CUT.s28, CUT.s29), up = (f: number) => ss(CUT.s28 + 38, CUT.s29 - 6, f);
  const p28 = (f: number): V3 => [HX(f) + lerp(3.1, 3.9, up(f)), lerp(1.25, 1.72, up(f)), RZ + lerp(0.3, 0.6, up(f))], l28 = (f: number): V3 => [HX(f) - lerp(0, 1.0, up(f)), lerp(1.12, 0.98, up(f)), RZ + lerp(0.1, 0.34, up(f))];
  const p29 = (f: number): V3 => [X29(f) + 2.75, 1.32, RZ + lerp(1.35, 1.0, u01(f, CUT.s29, CUT.s30))], l29 = (f: number): V3 => [X29(f), 1.08, RZ - 0.12];
  const FA = (f: number): V3 => [lerp(X31 - 1.7, X31, 1 - (1 - Math.min(1, (f - CUT.s31b) / 48)) ** 1.6), ROAD, RZ], end = faceCam([X31, ROAD, RZ], 90), far = faceCam([X31, ROAD, RZ], 90, 0.55);
  return [
    sh("s28", CUT.s28, CUT.s29, "day", [{ f: CUT.s28, cut: true, pos: p28, look: l28, fov: 50 }], ({ f }) => {
      const x = HX(f), a: Act = { pose: runPose(tt(f)), position: [x, ROAD, RZ], rotationY: 90, t: tt(f), look: [0, 6, 0], ...exprs(f, [[0, "holdBig"], [W.frozen, "holdWide"]]) };
      return (<><RainStreet target={[x - 3, 0.5, 0]} f={f} tunnel={runTunnel([-40, RZ], [x + 0.1, RZ])} area={{ x: [-26, 9], y: [ROAD, 5.5], z: [-6, 6] }} density={11} lane={[{ eye: p28(f), p: [x + 0.2, 1.25, RZ], r: 0.62 }, { eye: p28(f), p: [x + 0.2, 0.5, RZ], r: 0.6 }, { eye: p28(f), p: [x, 1.45, RZ + 0.35], r: 0.6 }]} />
        <Agents f={f} list={SQUAD} /><Hero f={f} a={a} ground={ROAD} red={0.15} /></>);
    }),
    sh("s29", CUT.s29, CUT.s30, "day", [{ f: CUT.s29, cut: true, pos: p29, look: l29, fov: 44 }], ({ f }) => {
      const x = X29(f), a: Act = { pose: runPose(tt(f) * 0.86), position: [x, ROAD, RZ], rotationY: 86, t: tt(f), look: [-6, 5, 0], ...exprs(f, [[0, "holdBig"], [W.twenty2 - 1, "holdHurt"], [W.twenty2 + 13, "holdBig"]]) };
      return (<><RainStreet target={[x - 2, 0.5, 0]} f={f} tunnel={runTunnel([-40, RZ], [x + 0.1, RZ])} area={{ x: [-14, 18], y: [ROAD, 5.5], z: [-6, 6] }} density={11} lane={[{ eye: p29(f), p: [x + 0.2, 1.2, RZ], r: 0.6 }, { eye: p29(f), p: [x + 0.2, 0.4, RZ], r: 0.5 }]} />
        <Agents f={f} list={SQ29} /><Hero f={f} a={a} ground={ROAD} red={lerp(0.2, 0.5, u01(f, CUT.s29, CUT.s30))} /></>);
    }),
    sh("s30", CUT.s30, CUT.s31a, "day", move(CUT.s30, CUT.s31a, [HX3 - 1.95, 1.36, RZ + 0.75], [HX3 - 1.5, 1.36, RZ + 0.5], [HX3, 1.2, RZ - 0.02], [HX3, 1.24, RZ], 40), ({ f }) => {
      const t = ss(CUT.s30, CUT.s30 + 15, f), slow = 1 - ss(CUT.s30 - 6, CUT.s30 + 8, f);
      const a: Act = { pose: [STAND, { pose: runPose(tt(f)), w: slow * 0.8 }], position: [HX3 - 0.25 * slow, ROAD, RZ], rotationY: lerp(-16, -56, t), t: tt(f), look: [lerp(6, -14, ss(CUT.s30, CUT.s30 + 11, f)), 2, 0], ...exprs(f, [[0, "holdBig"], [CUT.s30 + 18, "holdWide"]]) };
      return (<><RainStreet target={[HX3, 0.5, 0]} f={f} tunnel={runTunnel([-40, RZ], [HX3 + 0.1, RZ])} area={{ x: [HX3 - 3, HX3 + 22], y: [ROAD, 5.5], z: [-6, 6] }} density={11} lane={[{ eye: [HX3 - 1.7, 1.36, RZ + 0.6], p: [HX3, 1.2, RZ], r: 0.6 }]} /><Hero f={f} a={a} ground={ROAD} red={0.45} /></>);
    }),
    sh("s31a", CUT.s31a, CUT.s31b, "day", move(CUT.s31a, CUT.s31b, [HX3 + 1.5, 1.52, RZ - 0.3], [HX3 + 1.22, 1.5, RZ - 0.27], [HX3 - 7, 1.0, RZ + 0.02], [HX3 - 7, 0.98, RZ], 42), ({ f }) => {
      const a: Act = { pose: STAND, position: [HX3, ROAD, RZ], rotationY: -100, t: tt(f), look: [-26, 0, 0], expr: "holdWide", blink: 0 };
      const w: Act = { pose: calm(f), position: [XW(f), ROAD, RZ], rotationY: 90, t: tt(f), expr: "holdCalm", blink: 0 };
      return (<><RainStreet target={[HX3 - 4, 0.5, 0]} f={f} tunnel={runTunnel([-40, RZ], [HX3 + 3, RZ])} area={{ x: [HX3 - 26, HX3 + 1], y: [ROAD, 5.5], z: [-6, 6] }} density={11} />
        <Agents f={f} list={SQ31} /><Man s={WOMAN} a={w} ground={ROAD} cheeks={PUFF} chest={0.8} /><Hero f={f} a={a} ground={ROAD} red={0.45} /></>);
    }),
    sh("s31b", CUT.s31b, CUT.end, "day", [{ f: CUT.s31b, cut: true, pos: (f: number) => lerp3([far.pos[0], 1.2, RZ + 0.25], end.pos, ss(CUT.s31b - 14, CUT.end - 24, f)), look: (f: number) => { const k = ss(CUT.s31b - 10, W.cheeks + 20, f); return [end.look[0], lerp(1.12, end.look[1], k), RZ] as V3; }, fov: 40 }], ({ f }) => {
      const p = FA(f), st = 1 - ss(CUT.s31b + 30, CUT.s31b + 48, f), a: Act = { pose: [STAND, { pose: calm(f), w: st }], position: p, rotationY: 90, t: tt(f), look: [0, 0, 0], ...exprs(f, [[0, "holdCalm"]]), blink: f > 2106 && f < 2112 ? (f === 2107 || f === 2110 ? 0.5 : f === 2108 || f === 2109 ? 1 : 0) : 0 };
      return (<><RainStreet target={[X31, 0.5, 0]} f={f} tunnel={runTunnel([-40, RZ], [X31 + 5, RZ])} area={{ x: [X31 - 26, X31 + 1], y: [ROAD, 5.5], z: [-6, 6] }} density={11} bright={1.12} />
        <Agents f={f} list={SQ31.map((q) => ({ ...q, p: [q.p[0] - 3.4, q.p[1]] as [number, number] })).slice(1)} /><Man s={WOMAN} a={a} ground={ROAD} cheeks={PUFF} chest={0.8} /></>);
    }),
  ];
};
