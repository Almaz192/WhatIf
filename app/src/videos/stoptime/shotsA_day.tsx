// What If 15, agent A: the sunny main street: 1a, 1b, 2, 3 (the hook and the rule), 7 (the bank), 9, 10 (grandpa), 11 (the camera on the wall).
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { PEOPLE } from "../../cast/people";
import type { YouSpec } from "../../cast/You";
import { Bike, bikeAt, riderPose, ridePath } from "../../world/last/bike";
import { Flock, Pigeon } from "../../world/last/birds";
import { CoffeeCup } from "../../world/ten/street";
import { seatedK } from "../../world/luck/kitB";
import { Coffee, CoffeeArc, Drop, holdV, IceCream, Scoop, Splat, SunTown, WallCam } from "../../world/stop/dayPropsA";
import { memo } from "../../world/util";
import { spec } from "./cast";
import { Act, clamp01, D2R, exprs, FIST, HAND, Hero, hnd, lerp, lerp3, Man, mixPose, move, mtx, POINT, PoseDef, S, sh, ss, STAND, toW, tt, u01, V3, wf, wt } from "./act";
import { faceCam, stride } from "./shotsA_rain";
import { CUT, W } from "./timeline";

const P = (n: keyof typeof PEOPLE, o: Partial<YouSpec> = {}): YouSpec => spec({ ...PEOPLE[n], ...o });
const MUM = P("mum"), TEEN2 = P("teen"), CURLY = P("curly"), WALKER = P("walker"), JOGGER = P("jogger"), DAD = P("dad");
export const GRANDPA = P("grandpa", { age: 1, specs: "#4b4757", glasses: undefined });

// ---------------------------------------------------------------- 1a..3: one place, one moment; q = the world frame inside the scene (the freeze is at q = QF)
const H: V3 = [8, 0, -7], HR = 84, QF = 40;
const BIRDS: Pigeon[] = ([[6.6, -8.15, 0.11], [6.7, -5.75, 0.62], [5.3, -8.0, 0.35], [6.0, -5.5, 0.83], [4.6, -7.6, 0.27], [4.2, -5.2, 0.52], [3.4, -7.3, 0.44]] as V3[]).map(([x, z, s]) => ({ p: [x, 0, z] as V3, yaw: s * 360, seed: s }));
const DP: V3 = [5.5, 0, -6.35];                                                 // the man who drops his cup
const cupFall = (q: number) => { const t = Math.max(0, (q - 31) / 30), land = 0.42; const u = Math.min(t, land); return { t, u, p: toW({ position: DP, rotationY: 80 }, [-0.24 + 0.1 * u, 1.02 + 0.35 * u - 4.905 * u * u, 0.46 + 0.7 * u]) as V3, landed: t > land, since: t - land }; };
const RIDE = () => ridePath([[-60, 0, -4.35], [-20, 0, -4.35], [20, 0, -4.3], [60, 0, -4.3]], "stopRide");
const Passers: React.FC<{ q: number; drop?: boolean }> = ({ q, drop = true }) => {
  const t = 100 + q / 30, walk = (a: V3, r: number, v: number, ph: number, s: YouSpec, k: number, e: Act["expr"] = "neutral") => <Man key={k} s={s} seed={k} a={{ pose: stride(ph + (q - QF) / 34), position: [a[0] + Math.sin(r * D2R) * v * (q - QF) / 30, 0, a[2] + Math.cos(r * D2R) * v * (q - QF) / 30], rotationY: r, t, expr: e, blink: 0 }} />;
  const c = cupFall(q), sl = ss(25, 34, q), a: Act = { pose: { ...STAND, spine: [6 * sl, 8 * sl, 0], hipL: [-14, 0, 3], knL: 12, hipR: [10, 0, -3], knR: 8 }, position: DP, rotationY: 80, t, look: [-6 * sl, -14 * sl, 0], ...exprs(q, [[0, "smile"], [32, "alarm"]]) };
  const h = holdV(a, -1, [-0.24, 1.02, 0.4], { r: 0.034 }), l = hnd(a, 1, [0.3 + 0.08 * sl, 0.86 + 0.32 * sl, 0.12 + 0.2 * sl], [0.2, 0.3 * sl - 0.4 * (1 - sl), 0.9], [-0.3, 0.2, 0.3], HAND.open), r = { ...h.h, pose: mixPose(h.h.pose, HAND.open, ss(28, 32, q)) };
  return (<>
    {walk([2.6, 0, -7.9], 95, 1.0, 0.22, MUM, 31)}{walk([1.2, 0, -6.2], 265, 1.1, 0.7, CURLY, 32)}{walk([-1.6, 0, -7.2], 88, 1.0, 0.3, WALKER, 33)}{walk([-4.4, 0, -6.5], 92, 1.1, 0.75, TEEN2, 34)}{walk([-7.5, 0, -7.6], 268, 1.0, 0.2, JOGGER, 35)}
    <Man s={DAD} seed={36} a={a} hands={[r, l]} />
    {drop ? (<>{c.t <= 0 ? <CoffeeCup matrix={h.m.clone().multiply(mtx([0, -0.06, 0]))} /> : <CoffeeCup matrix={mtx([c.p[0], Math.max(0.045, c.p[1]), c.p[2]], [0, 0.4, c.landed ? 1.5 : -2.1 * c.u / 0.41 * 0.8])} />}
      <Coffee t={c.t - 0.02} at={toW(a, [-0.26, 1.06, 0.52])} v={[0.9, 1.5, 0.1]} n={18} seed={5} spread={0.6} size={1.7} /><Splat t={c.since} p={[c.p[0], 0, c.p[2]]} /></>) : null}
  </>);
};
const Street: React.FC<{ q: number; drop?: boolean }> = ({ q, drop }) => {
  const st = { ...bikeAt(RIDE(), 60 - 2.2 + ((q - QF) / 30) * 5.2, 5.2) }, r = riderPose({ ...st, pos: [st.pos[0], -0.15, st.pos[2]] }, { lookYaw: -8 });
  return (<><SunTown target={[H[0] - 1.5, 1, H[2]]} size={8} /><Passers q={q} drop={drop} /><Flock birds={BIRDS} f={q} takeoff={22} away={[1, 0, 0]} climb={48} scale={1.35} />
    <Bike state={{ ...st, pos: [st.pos[0], -0.15, st.pos[2]] }} color="#d2402f" /><Man s={P("teen", { hairStyle: "ponytail", hoodie: "#4f7fd0", height: 1 })} seed={37} ground={-0.15} shadow={false} a={{ ...r, t: 100 + q / 30, expr: "smile", blink: 0 } as Act} /></>);
};
/** 1a: the spilled coffee round him, in his own space */
const HookCoffee: React.FC<{ a: Act }> = ({ a }) => {
  const m = new THREE.Matrix4().makeTranslation(...a.position).multiply(new THREE.Matrix4().makeRotationY(a.rotationY * D2R)), w = (p: V3) => toW(a, p);
  const D: [number, number, number, number][] = [[0.292, 1.57, 0.12, 0.021], [0.27, 1.69, 0.02, 0.013], [0.30, 1.42, 0.2, 0.012], [-0.255, 1.63, 0.2, 0.014], [-0.29, 1.72, 0.05, 0.02], [-0.3, 1.52, 0.1, 0.01], [0.37, 1.3, 0.1, 0.015], [-0.42, 1.38, 0.1, 0.018], [0.5, 1.6, 0, 0.022], [-0.52, 1.6, 0, 0.02], [0.13, 0.98, 0.34, 0.013], [-0.08, 1.0, 0.36, 0.01], [0.55, 1.15, 0.1, 0.02], [-0.5, 1.02, 0.15, 0.016], [0.42, 0.9, 0.2, 0.014]];
  return (<><CoffeeCup matrix={m.clone().multiply(mtx([0.3, 1.09, 0.2], [0.35, 0.3, 0.95], 1.15))} />
    <CoffeeArc id="hook" m={m} pts={[[0.19, 1.17, 0.24], [0.1, 1.2, 0.33], [-0.03, 1.15, 0.38], [-0.14, 1.12, 0.37], [-0.225, 1.17, 0.33]]} r0={0.034} r1={0.011} />
    <CoffeeArc id="hook2" m={m} pts={[[0.17, 1.2, 0.27], [0.12, 1.27, 0.33], [0.04, 1.27, 0.37], [-0.03, 1.235, 0.39]]} r0={0.018} r1={0.007} />
    {([[-0.262, 1.235, 0.31, 0.017], [-0.285, 1.33, 0.27, 0.021], [-0.295, 1.43, 0.22, 0.013], [-0.075, 1.225, 0.4, 0.011], [-0.12, 1.24, 0.39, 0.007], [-0.2, 1.06, 0.34, 0.012], [0.02, 1.07, 0.38, 0.014], [0.08, 1.11, 0.36, 0.008]] as [number, number, number, number][]).map(([x, y, z, r], i) => <Drop key={`c${i}`} p={w([x, y, z])} r={r} d={[S(i * 2), 0.6, 0.3]} st={1.4} />)}
    {D.map(([x, y, z, r], i) => <Drop key={i} p={w([x, y, z])} r={r} d={[S(i) * 0.4, 1, 0]} st={1.2} />)}</>);
};

// ---------------------------------------------------------------- 7, 9, 10, 11
const cupM = (m: THREE.Matrix4) => m.clone().multiply(mtx([0, -0.06, 0]));
const puffM = () => memo("stop:puff", () => new THREE.MeshBasicMaterial({ color: "#f2ead9", transparent: true, opacity: 0.55, depthWrite: false }));
/** a little clap of air and dust */
const Puff: React.FC<{ p: V3; t: number }> = ({ p, t }) => (t <= 0 || t >= 1 ? null : <>{Array.from({ length: 9 }, (_, i) => { const a = i * 0.7, r = 0.25 + 0.55 * (1 - (1 - t) ** 2); return <mesh key={i} position={[p[0] + Math.cos(a) * r, p[1] + 0.12 + 0.12 * (i % 3) + 0.25 * t, p[2] + S(a) * r]} scale={(0.09 + 0.03 * (i % 4)) * (1 - t) ** 0.7} material={puffM()} layers={NOINK}><sphereGeometry args={[1, 16, 12]} /></mesh>; })}</>);
const BENCH: V3 = [24.35, 0, -7.44];
const Grandpa: React.FC<{ f: number; rot: number; look: [number, number, number?]; e: ReturnType<typeof exprs>; fall?: number; at?: V3 }> = ({ f, rot, look, e, fall, at = [-0.2, 0.98, 0.42] }) => {
  const a: Act = { pose: seatedK(0.48, 0.97, 4), position: BENCH, rotationY: rot, t: wt(f), look, ...e }, tilt = fall === undefined ? 0 : ss(fall - 3, fall + 6, f) * 34, k = 0.97, c = holdV(a, -1, at, { k, r: 0.02, lean: [tilt, 6] });
  const l = hnd(a, 1, [0.19, 0.58, 0.28], [-0.1, -0.25, 1], [0, -1, -0.2], HAND.rest, { k });
  const t = fall === undefined ? 0 : Math.max(0, (f - fall) / 30), top = new THREE.Vector3(0, 0.115, 0).applyMatrix4(c.m), y = top.y - 4.905 * t * t, land = Math.sqrt(Math.max(0, top.y - 0.04) / 4.905), sq = ss(land, land + 0.07, t);
  return (<><Man s={GRANDPA} seed={44} a={a} hands={[c.h, l]} /><IceCream m={c.m} scoop={t <= 0} />{t > 0 ? <Scoop p={[top.x - 0.25 * Math.min(t, land), Math.max(0.028, y), top.z]} s={[1 + 0.55 * sq, 1 - 0.5 * sq]} /> : null}</>);
};
const CAMP: V3 = [-5.32, 2.62, -8.6];

export const shotsDay = (): Shot[] => {
  const pull = (f: number) => 1 - (1 - clamp01(f / 58)) ** 2 + 0.0009 * f, c1 = (f: number) => faceCam(H, HR, 1.28 * pull(f));
  const w0 = (f: number) => { const p = 1 - (1 - clamp01((f - CUT.s1b) / 26)) ** 1.5; return toW({ position: H, rotationY: HR }, [0, 0, 0.75 * p]); };
  const HB = toW({ position: H, rotationY: HR }, [0, 0, 0.75]), b = { position: HB, rotationY: HR }, kb = (f: number) => { const t = clamp01((f - CUT.s1b) / 66); return lerp(t, ss(0, 1, t), 0.35); };
  const POKE = 85, far10: V3 = [17, 0, -7.25], near10: V3 = [22.75, 0, -8.02];
  return [
    sh("s1a", CUT.s1a, CUT.s1b, "day", [{ f: 0, cut: true, pos: (f: number) => c1(f).pos, look: (f: number) => { const l = c1(f).look, k = clamp01(pull(f)); return [l[0], lerp(l[1], 1.3, k), l[2]] as V3; }, fov: 40 }], ({ f }) => {
      const a: Act = { pose: { ...STAND, shL: [4, 0, 12], shR: [4, 0, -12] }, position: H, rotationY: HR, t: tt(f), look: [lerp(0, 5, ss(20, 50, f)), 0, lerp(0, 4, ss(20, 50, f))], expr: "holdSmug", blink: f === 38 || f === 41 ? 0.5 : f === 39 || f === 40 ? 1 : 0 };
      return (<><Street q={QF} drop={false} /><HookCoffee a={{ ...a, look: undefined }} /><Hero f={f} a={a} /></>);
    }),
    sh("s1b", CUT.s1b, CUT.s2, "day", [{ f: CUT.s1b, cut: true, pos: (f: number) => toW(b, [lerp(0.5, 0.12, kb(f)), lerp(1.42, 1.47, kb(f)), lerp(2.25, 1.32, kb(f)) - 0.0012 * (f - CUT.s1b)]), look: (f: number) => toW(b, [0.02, lerp(1.26, 1.42, kb(f)), 0]), fov: 40 }], ({ f }) => {
      const p = w0(f), stop = ss(CUT.s1b + 14, CUT.s1b + 26, f), up = ss(CUT.s1b + 2, POKE - 4, f), hit = ss(POKE - 6, POKE, f) - 0.5 * ss(POKE + 3, POKE + 14, f), dn = ss(POKE + 12, POKE + 26, f), away = f < POKE ? 0 : 1 - Math.exp(-(f - POKE) / 16), wob = f < POKE ? 0 : Math.exp(-(f - POKE) / 11) * S((f - POKE) / 1.7);
      const a: Act = { pose: [STAND, { pose: stride((f - CUT.s1b) / 30 + 0.1), w: 0.85 * (1 - stop), mask: "legs" }], position: p, rotationY: HR, t: tt(f), look: [lerp(10, 0, ss(POKE + 6, POKE + 20, f)), lerp(-16, 0, ss(POKE + 6, POKE + 20, f)), 0], ...exprs(f, [[0, "holdSmug"], [W.breath1 - 4, "holdBig"]]) };
      const wr = lerp3(lerp3([-0.3, 0.86, 0.1], [-0.27, 1.17, 0.36], up), [-0.36, 0.8, 0.12], dn), h = hnd(a, -1, [wr[0] + 0.08 * hit, wr[1], wr[2]], lerp3(lerp3([0, -1, 0.2], [0.95, 0.2, 0.25], up), [0, -1, 0.2], dn), lerp3(lerp3([1, 0, 0], [0.2, -0.95, 0.1], up), [1, 0, 0], dn), mixPose(HAND.relaxed, POINT, up * (1 - dn)));
      const dp = toW(b, [0.105 + 0.3 * away, 1.225 + 0.05 * away, 0.46 + 0.03 * away]);
      return (<><Street q={QF} drop={false} /><Drop p={dp} r={0.036} d={dirB(b, wob)} st={1.15 + 0.42 * wob} />{([[0.34, 1.02, 0.3, 0.02], [-0.42, 1.52, 0.1, 0.022], [0.44, 1.48, 0.05, 0.017], [-0.5, 1.2, 0.0, 0.015], [0.3, 1.7, 0.1, 0.012], [-0.3, 1.02, 0.5, 0.012]] as [number, number, number, number][]).map(([x, y, z, r], i) => <Drop key={i} p={toW(b, [x, y, z])} r={r} st={1.2} />)}<Hero f={f} a={a} hands={[h]} red={0.45 * ss(W.breath1 - 14, CUT.s2, f)} /></>);
    }),
    sh("s2", CUT.s2, CUT.s3, "day", move(CUT.s2, CUT.s3, [11.35, 1.42, -6.25], [11.05, 1.4, -6.75], [8, 1.16, -6.62], [8, 1.16, -6.7], 42), ({ f }) => {
      const inh = ss(W.breathe1, W.freezes - 4, f), a: Act = { pose: { ...STAND, spine: [1 - 5 * inh, 0, 0], shL: [2, 0, 8 + 7 * inh], shR: [2, 0, -8 - 7 * inh] }, position: H, rotationY: HR - 4, t: tt(f), look: [0, 6 * inh, 0], ...exprs(f, [[0, "neutral"], [W.breathe1 + 3, "talk"], [W.freezes - 13, "holdBig"]]) };
      return (<><Street q={wf(f)} /><Hero f={f} a={a} /></>);
    }),
    sh("s3", CUT.s3, CUT.s4, "day", move(CUT.s3, CUT.s4, [11.8, 0.78, -5.1], [11.45, 0.76, -5.14], [7.4, 1.04, -6.56], [7.4, 1.05, -6.6], 45), ({ f }) => {
      const out = ss(W.out1 - 2, W.out1 + 12, f), a: Act = { pose: { ...STAND, spine: [-3 + 9 * out, 0, 0], shL: [2, 0, 14 - 7 * out], shR: [2, 0, -14 + 7 * out] }, position: H, rotationY: HR - 19, t: tt(f), look: [0, 4 - 8 * out, 0], ...exprs(f, [[0, "holdBig"], [W.out1, "blowOut"], [238, "relieved"], [W.again + 2, "smile"]]) };
      return (<><Street q={wf(f)} /><Hero f={f} a={a} /></>);
    }),
    sh("s7", CUT.s7, CUT.s8, "day", move(CUT.s7, CUT.s8, [-11.0, 1.2, 8.55], [-11.08, 1.3, 8.45], [-11.27, 1.38, 5.6], [-11.32, 1.8, 5.6], 42), ({ f }) => {
      const k = ss(W.bank - 6, W.bank + 6, f), a: Act = { pose: { ...STAND, hipL: [-4, 0, 6], spine: [1, -6, 0] }, position: [-11.4, 0, 5.75], rotationY: lerp(62, 40, k), t: tt(f), look: [lerp(24, -8, k), lerp(6, 0, k), 0], ...exprs(f, [[0, "neutral"], [W.bank, "eyebrow"]]) }, c = holdV(a, -1, [-0.17, 1.02, 0.36], { r: 0.034 });
      return (<><SunTown target={[-11, 1, 5]} size={9} skip={[8]} />{[[-13.5, -7.2, 95, 0.2, MUM], [-7.6, -6.6, 268, 0.7, CURLY]].map(([x, z, r, ph, s], i) => <Man key={i} s={s as YouSpec} seed={60 + i} a={{ pose: stride((ph as number) + f / 36), position: [(x as number) + (i ? -1 : 1) * (f - CUT.s7) / 28, 0, z as number], rotationY: r as number, t: tt(f), expr: "neutral" }} />)}<Hero f={f} a={a} hands={[c.h]} gain={1.45} /><CoffeeCup matrix={cupM(c.m)} /></>);
    }),
    sh("s9", CUT.s9, CUT.s10, "day", move(CUT.s9, CUT.s10, [23.74, 1.36, -2.6], [23.76, 1.36, -2.85], [23.67, 1.14, -6], [23.69, 1.15, -6], 44), ({ f }) => {
      const sip = 1 - ss(CUT.s9 + 7, CUT.s9 + 15, f), see = ss(W.problem - 10, W.problem - 3, f), a: Act = { pose: { ...STAND, spine: [-2 * sip, 0, 0] }, position: [23.3, 0, -5.55], rotationY: 14, t: tt(f), look: [lerp(0, 42, see), 5 * sip, 0], ...exprs(f, [[0, "relieved"], [CUT.s9 + 9, "smile"], [W.problem - 5, "wary"]]) }, c = holdV(a, -1, lerp3([-0.18, 1.04, 0.36], [-0.07, 1.23, 0.3], sip), { r: 0.034, lean: [-38 * sip, 0], pole: [-0.9, 0.5, 0.1] });
      return (<><SunTown target={[24, 1, -6.5]} size={7} /><Grandpa f={f} rot={-20} look={[-34, 4, 0]} e={exprs(f, [[0, "shock"]])} /><Hero f={f} a={a} hands={[c.h]} /><CoffeeCup matrix={cupM(c.m)} /></>);
    }),
    sh("s10", CUT.s10, CUT.s11, "day", [{ f: CUT.s10, cut: true, pos: [26.35, 1.5, -7.85], look: [20, 1.08, -7.22], fov: 44 }], ({ f }) => {
      const J = W.tele, on = f >= J, wave = ss(J + 9, J + 16, f), pos = on ? near10 : far10;
      const a: Act = { pose: { ...STAND, ...(on ? {} : { hipL: [-10, 0, 3], hipR: [8, 0, -3] }), spine: [on ? 7 * (1 - wave) : 1, 0, 0] } as PoseDef, position: pos, rotationY: on ? 88 : 90, t: tt(f), look: [on ? 4 : 0, on ? -3 : 0, on ? 5 * wave : 0], ...(on ? { expr: f < J + 9 ? "blowOut" as const : "embarrassed" as const, blink: 0 } : exprs(f, [[0, "neutral"], [J - 12, "talk"]])) };
      const r = hnd(a, -1, lerp3([-0.3, 0.8, 0.1], [-0.33, 1.26, 0.22], wave), lerp3([0, -1, 0.1], [S(f / 3.2) * 0.35, 1, 0], wave), lerp3([1, 0, 0], [0, 0, 1], wave), mixPose(HAND.relaxed, HAND.open, wave));
      return (<><SunTown target={[21.5, 1, -7.2]} size={8} /><Grandpa f={f} rot={-52} look={[-34, 3, 0]} e={exprs(f, [[0, "neutral"]])} fall={J + 3} at={[-0.52, 1.1, 0.2]} /><Hero f={f} a={a} hands={on ? [r] : []} cheeks={0} />{on ? <><Puff p={far10} t={(f - J + 1) / 11} /><Puff p={near10} t={(f - J + 1) / 11} /></> : null}</>);
    }),
    sh("s11", CUT.s11, CUT.s12, "day", move(CUT.s11, CUT.s12, [-4.75, 1.62, -5.05], [-4.95, 1.55, -5.2], [-5.55, 1.9, -8.7], [-5.6, 1.66, -8.7], 38), ({ f }) => {
      const turn = ss(CUT.s11 + 8, W.cameras + 6, f), peek = ss(W.check1 - 4, W.check1 + 6, f), a: Act = { pose: { ...STAND, shL: [-6, 0, 24], shR: [-6, 0, -24], elL: -6, elR: -6, spine: [-2, 0, 0] }, position: [-5.86, 0, -8.66], rotationY: 4, t: tt(f), look: [lerp(26, 6, peek), lerp(24, 4, peek), 0], ...exprs(f, [[0, "wary"], [W.check1, "tense"], [W.cameras + 2, "relieved"]]) };
      const flat = (s: 1 | -1) => hnd(a, s, [s * 0.36, 0.88, -0.03], [s * 0.35, -0.95, 0], [0, 0, -1], HAND.open);
      return (<><SunTown target={[-5.6, 1, -8]} size={6} /><WallCam p={CAMP} pan={lerp(-38, 62, turn)} tilt={-24} on={f % 20 < 13} /><Hero f={f} a={a} hands={[flat(1), flat(-1)]} /></>);
    }),
  ];
};
const dirB = (_b: unknown, w: number): V3 => [0.2 * w, 0.3, -0.95]; void FIST; void u01;
export { CAMP };
