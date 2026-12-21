// What If 15 "Stop Time", agent B: shots 20, 21, 22: every news channel, the scientists frame by frame, the black cars.
import React from "react";
import type { Shot } from "../../engine/Stage";
import { Car } from "../../world/last/cars";
import { useRec } from "../../world/stop/recB";
import { Lab, TvShop } from "../../world/stop/labB";
import { Collar, HideHouse } from "../../world/stop/hideB";
import { BLACK, RainStreet, ROAD } from "../../world/stop/rainStreetA";
import { Act, exprs, FIST, HAND, Hero, hnd, lerp, Man, mixPose, move, mtx, PoseDef, runPose, S, sh, ss, STAND, toW, tt, u01, V3, wt } from "./act";
import { HERO, MEN, SCIENTISTS } from "./cast";
import { CUT, W } from "./timeline";

// ================================================================ s20: his face in every television
const TV0 = CUT.s20;
const S20: React.FC<{ f: number }> = ({ f }) => {
  const rec = useRec(), trn = ss(TV0 + 12, TV0 + 24, f), up = ss(TV0 + 24, TV0 + 34, f), dn = ss(TV0 + 34, TV0 + 41, f), k = Math.max(0.0, up), a: Act = { pose: { ...STAND, spine: [2 + 5 * up, 0, 0], neck: [2, 0, 0], head: [2 + 3 * up, 0, 0] }, position: [0.16, 0, 0.72], rotationY: lerp(146, 32, trn), t: tt(f), look: [lerp(12, 22 * S((f - TV0 - 24) / 6), trn), lerp(6, -2, trn), 0], ...exprs(f, [[0, "alarm"], [TV0 + 17, "panic"]]) };
  if (!rec) return null;
  const y = lerp(1.0, 1.245, up), H = up > 0.01 && dn < 1.01 ? [1, -1].map((s) => hnd(a, s as 1 | -1, [s * lerp(0.2, 0.15, up), y - 0.03, lerp(0.2, 0.135, up)], [-s * 0.35, 0.92, -0.05], [-s * 0.5, 0, -0.86], mixPose(HAND.relaxed, FIST, up), { pole: [s * 0.6, 0.8, 0.1] })) : undefined;
  return (<><TvShop rec={rec} f={f} /><Hero f={f} a={a} hands={H} /><Collar matrix={mtx(toW(a, [0, 1.238, 0.012]), [0.08, (lerp(146, 32, trn) * Math.PI) / 180, 0])} k={k} color={HERO.hoodie} /></>);
};
const s20 = sh("20-news", CUT.s20, CUT.s21, "day", move(CUT.s20, CUT.s21, [0.95, 1.46, 3.5], [0.7, 1.46, 2.75], [0.0, 1.5, 0], [0.14, 1.44, 0], 46, 44), ({ f }) => <S20 f={f} />, { dof: { blur: 0.4, focus: [0.1, 1.4, 0.4] } });

// ================================================================ s21: frame 211, frame 212
const S21: React.FC<{ f: number }> = ({ f }) => {
  const rec = useRec(); if (!rec) return null; const n = f >= W.frame2 ? 212 : 211, d = f - W.frame2, turn = ss(W.frame2 + 5, W.frame2 + 11, f), lean = ss(CUT.s21 + 30, W.frame2 - 8, f) * (1 - ss(W.frame2, W.frame2 + 4, f));
  const man = (i: 0 | 1): Act => { const s = i ? 1 : -1; return { pose: { ...STAND, spine: [3 + 9 * lean - 5 * turn, 0, 0], neck: [2, 0, 0], head: [-8 + 6 * turn, 0, 0], shL: [4, 0, 9], elL: -18, shR: [4, 0, -9], elR: -18 }, position: [s * 0.43, 0, i ? 0.12 : 0], rotationY: -s * lerp(114, 82, turn), t: wt(f) + i * 37, look: [s * lerp(-4, 8, turn), lerp(12, 0, turn), 0], ...exprs(f, i ? [[0, "tense"], [W.frame2 + 3, "alarm"]] : [[0, "neutral"], [W.frame2 + 2, "shock"]]) }; };
  const L = man(0), R = man(1), g = ss(CUT.s21 + 10, CUT.s21 + 20, f);
  return (<><Lab rec={rec} n={n} flash={d >= 0 ? Math.exp(-d / 3) : 0} /><Man s={SCIENTISTS[0]} a={L} seed={3} hands={[hnd(L, 1, [0.12, 0.98, 0.3], [-0.6, 0.5, 0.3], [0, -0.3, -1], HAND.relaxed), hnd(L, -1, [-0.1, 1.0, 0.3], [0.6, 0.5, 0.3], [0, -0.3, -1], HAND.relaxed)]} /><Man s={SCIENTISTS[1]} a={R} seed={5} hands={[hnd(R, 1, [lerp(0.24, 0.13, g), lerp(0.85, 1.17, g), lerp(0.15, 0.2, g)], [-0.45, 0.85, 0.05], [-0.3, 0.1, -0.95], HAND.relaxed)]} /></>);
};
const s21 = sh("21-frames", CUT.s21, CUT.s22, "bank", move(CUT.s21, CUT.s22, [0.0, 1.58, 3.3], [0.0, 1.56, 2.95], [0, 1.9, -1.9], [0, 1.86, -1.9], 46, 45), ({ f }) => <S21 f={f} />);

// ================================================================ s22: the column from above; then his window
const CUT22 = CUT.s22 + 48, HX = 7, HZ = -7.9;
type C = [("sedan" | "van"), number, number, number];
const drive = (f: number): C[] => [["sedan", -2.4, 1.7, 1], ["van", -9.8, 1.7, 1], ["sedan", -17.2, 1.7, 1], ["sedan", -24.4, 1.7, 1], ["van", -31.5, 1.7, 1]].map(([k, x, z, s]) => [k, (x as number) + (f - CUT.s22) * 0.085, z, s] as C);
const PARKED: C[] = [["sedan", 9.2, -3.85, -1], ["sedan", 2.6, -3.85, -1], ["van", -4.6, -3.85, -1], ["sedan", -12, -3.85, -1], ["sedan", -19, -3.85, -1], ["sedan", 0.4, 4.0, 1], ["sedan", -7.5, 4.0, 1], ["van", -15, 4.0, 1]];
const Cars: React.FC<{ list: C[]; lod?: 0 | 1 }> = ({ list }) => <>{list.map(([k, x, z, s], i) => <Car key={i} kind={k} color={BLACK} position={[x, ROAD, z]} yaw={(s * Math.PI) / 2} seed={i + 3} lod={x > -6 ? 1 : 0} />)}</>;
const agent = (f: number, i: number, p: V3, r: number, look: V3 = [0, 0, 0]) => <Man key={`${i}${p[0]}`} s={MEN[i % 4]} seed={30 + i} ground={p[1]} a={{ pose: { ...STAND, shL: [2, 0, 9], elL: -10, shR: [2, 0, -9], elR: -10 }, position: p, rotationY: r, t: wt(f) + i * 23, look: [look[0] + 14 * S(f / 26 + i * 2), look[1], 0], expr: "deadpan", blink: 0 }} />;
const walker = (f: number, i: number, x: number, z: number) => { const v = 0.036, d = (f - CUT.s22) * v; return <Man key={`w${i}`} s={MEN[i % 4]} seed={40 + i} a={{ pose: runPose(0) && walkP(d + i), position: [x + d, 0, z], rotationY: 90, t: wt(f) + i, look: [-10, 0, 0], expr: "deadpan" }} />; };
const walkP = (d: number): PoseDef => { const p = (d / 1.22) * 6.283, s = S(p), c = Math.cos(p); return { root: [0, -0.012 + 0.012 * Math.cos(2 * p), 0], spine: [2, -5 * s, 0], hipL: [-22 * s, 0, 2], knL: 5 + 42 * Math.max(0, c) ** 1.6, hipR: [22 * s, 0, -2], knR: 5 + 42 * Math.max(0, -c) ** 1.6, shL: [18 * s, 0, 8], elL: -16, shR: [-18 * s, 0, -8], elR: -16 }; };
const s22 = sh("22-black-cars", CUT.s22, CUT.s23, "day", [
  ...move(CUT.s22, CUT22, [11.2, 5.4, 3.4], [10.6, 4.3, 3.0], [-3.5, 0.4, -1.2], [-3.5, 0.75, -1.2], 48, 47),
  ...move(CUT22, CUT.s23, [HX + 0.7, 2.1, -3.0], [HX + 0.4, 1.8, -4.1], [HX - 0.04, 1.36, HZ], [HX - 0.02, 1.5, HZ], 42, 40),
], ({ f }) => {
  const near = f >= CUT22, hide = ss(CUT.s23 - 9, CUT.s23, f), rain = ss(W.all - 8, CUT.s23, f), g = f - CUT22, OP = lerp(1.25, 0.9, hide), edge = 0.75 - (1.02 - 0.42 * OP), hx = lerp(-0.04, 0.17, hide);
  const a: Act = { pose: { ...STAND, spine: [4, 0, 0], head: [2, 0, 0] }, position: [HX + hx, 0.1, HZ - 0.52], rotationY: 6, t: tt(f), look: [lerp(-22, 16, ss(CUT22 + 8, CUT22 + 22, f)), -6, 0], ...exprs(f, [[0, "panic"]]) };
  return (<>
    <RainStreet target={near ? [HX, 1, -5] : [1, 0.5, 0]} f={f} cars={[]} rain={0.1 + 0.4 * rain} shadow={near ? 6 : 13} bright={1.15} />
    <Cars list={near ? [["sedan", HX - 6.2 + g * 0.075, -2.05, 1], PARKED[1], ["sedan", 14.8, -3.85, -1]] : [...drive(f), ...PARKED]} />
    <HideHouse at={[HX, 0, HZ]} open={OP} />
    {near ? <><Hero f={f} a={a} ground={0.1} hands={[hnd(a, 1, [edge - hx + 0.03, 1.2, 0.37], [-0.35, 0.93, 0], [-0.3, 0, -1], FIST)]} />{agent(f, 1, [HX - 0.6, 0, -6.35], 196)}</> : <>{agent(f, 0, [7.9, 0, -5.7], 60)}{agent(f, 2, [3.6, ROAD, -2.55], 60)}{agent(f, 0, [-3.0, ROAD, -2.5], 50)}{agent(f, 1, [-9.5, ROAD, -2.5], 80)}{agent(f, 3, [1.4, 0, -5.8], 75)}{agent(f, 1, [-3.4, 0, -5.8], 50)}{walker(f, 0, -7.6, -6.4)}{agent(f, 2, [-10.6, 0, -5.8], 70)}{agent(f, 1, [1.6, 0, 5.85], 110)}{agent(f, 3, [-6.2, 0, 5.85], 100)}</>}
  </>);
}, { dof: { blur: 0.3, focus: [HX, 1.4, HZ] } });
export const afterShots = (): Shot[] => [s20, s21, s22];
