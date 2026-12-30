// What If 20 "Copy Yourself", the home shots h1-n3 and g2 (agent H): the copier, the paper double, the mirror, the school bus, back to bed, five more, the numbers, the count, the homework.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { useStage } from "../../engine/context";
import { You, YouSpec } from "../../cast/You";
import { DIM } from "../../cast/rig";
import { rbox as tbox, ring, sblob, taper } from "../../cast/toon";
import { memo } from "../../world/util";
import { HandC, HideHands } from "../../world/usb/handC";
import { Toon } from "../../world/vault/props";
import { Blob } from "../../world/vault/extras";
import { std } from "../../world/ten/motelKit";
import { Parts, PartsB, box, canvasTex, rbox } from "../../world/death/kitB";
import { rng } from "../../world/usb/kitB";
import { ArmNo, CopyMan, copySpec } from "../../world/copy/kit";
import { Copier, CP, FaceGlow, FLAT, PaperDouble, Scraps, SHEET } from "../../world/copy/copier";
import { BD, Bedroom, Duvet, Pillow } from "../../world/copy/bedroom";
import { DOOR_Z, HW, SchoolBus } from "../../world/rewind/a-bus";
import { BUS_X, ROAD_Y, model } from "../../world/rewind/a-stop";
import { NightStreet } from "../../world/sleep/street";
import { StreetRig } from "../../world/sleep/streetSky";
import { BackTrees, Sp, TreeI } from "../../world/ten/backdropTrees";
import { Car } from "../../world/last/cars";
import { Act, clamp01, exprs, FH, FIST, HAND, handM, handPose, hnd, inP, lerp, lerp3, liveOn, Man, mixPose, move, mtx, pinchPose, placed, POINT, PoseDef, S, sh, SPLAY, ss, STAND, toW, tt, u01, V3, v3, withHands, youMats, youPoint } from "./act";
import { CopyNo, HERO } from "./cast";
import { CUT, W } from "./timeline";

const HP = Math.PI / 2, D2R = Math.PI / 180;
const O3: V3 = [0, 0, 0];
const act = (f: number, position: V3, rotationY: number, p: PoseDef, x: Partial<Act> = {}, k = 1): Act => ({ pose: liveOn(p as Record<string, unknown>, f, k), t: tt(f), position, rotationY, expr: "neutral", ...x });
const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { side: a.side, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [a.side * 0.9, 0.3, -0.2], b.pole ?? [b.side * 0.9, 0.3, -0.2], t), s: lerp(a.s ?? 1.2, b.s ?? 1.2, t) });
const bump = (f: number, a: number, b: number) => Math.sin(Math.PI * clamp01((f - a) / (b - a)));
/** a person without the shadow on the floor (inside the paper group, on the copier, in bed) */
const Fig: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; seed?: number; cheeks?: number; no?: number; toward?: V3; flip?: boolean }> = ({ s, a: a0, hands = [], seed = 8, cheeks = 0, no, toward, flip }) => {
  const a = hands.length ? withHands(s, a0, hands) : a0, M = youMats(placed(s, a));
  return (<><HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}><You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} cheeks={cheeks} light={{ gain: 1, tint: 0.25 }} /></HideHands>
    {hands.map((h0) => { const h = { ...h0, wrist: v3(new THREE.Vector3().setFromMatrixPosition(M[h0.side > 0 ? "haL" : "haR"])) }, m = handM(h), q = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]).applyMatrix4(m.clone().invert()).normalize(); return <HandC key={h.side} matrix={m} pose={h.pose} skin={s.skin} side={h.side} fore={[q.x, q.y, -h.side * q.z]} gain={1} tint={0.3} res={0.0015} />; })}
    {no ? <ArmNo s={s} a={a} n={no} toward={toward} flip={flip} /> : null}</>);
};
/** relaxed hanging hands (person space) */
const hang = (a: Act, k = 1, w = 0.315): FH[] => ([1, -1] as const).map((q) => hnd(a, q, [q * w, 0.81, 0.09], [q * 0.08, -1, 0.12], [-q, 0, 0.1], HAND.relaxed, { k, pole: [q * 0.8, 0.9, -0.8], s: 1.15 }));
/** the right hand behind the back */
const backR = (a: Act): FH => hnd(a, -1, [-0.1, 0.98, -0.19], [0.75, -0.55, -0.1], [0, 0.1, -1], HAND.relaxed, { pole: [-0.75, 0.95, -0.5], s: 1.12 });
/** swelling 0..1 with one overshoot; u = frames since the pop */
const swell = (u: number) => (u < 0 ? FLAT : [0.55, 1.2, 1.1, 0.93, 0.98, 1.02][Math.floor(u)] ?? 1);

// ================================================================ h1: the hook
const PF = W.yourself - 1, STANDS = W.copy1 - 1;
/** he lies on the glass (up 0) and props himself up on his hands (up 1). He faces +x; his face looks at the camera */
const glassMan = (f: number, up: number, x: Partial<Act> = {}): Act => ({ pose: { root: [0, 0.07, 0], pelvis: [85, 0, 0], spine: [lerp(4, -17, up), 0, 0], neck: [lerp(0, -20, up), lerp(-34, -20, up), 0], head: [lerp(-2, -26, up), lerp(-54, -34, up), lerp(0, 5, up)], ikFL: { ankle: [0.1, 0.21, -0.14], toe: 42 }, ikFR: { ankle: [-0.13, 0.36 + 0.05 * S(f / 3), -0.4], toe: 60 }, shL: [0, 0, 20], shR: [0, 0, -20] } as PoseDef, t: tt(f), position: [-0.8, 0, -0.02], rotationY: 90, expr: "neutral", ...x });
const PALM = handPose({ index: [9, 3, 8], middle: [1, 3, 9], ring: [-7, 4, 10], pinky: [-16, 5, 12], thumb: [0.078, 0.012, 0.078] });
const glassHands = (): FH[] => [{ side: -1, wrist: [-0.4, CP.glassY + 0.03, 0.2], dir: [0.8, -0.04, 0.42], palm: [0, -1, -0.04], pose: PALM, pole: [-1.0, 1.35, 0.1], s: 1.18 }, { side: 1, wrist: [-0.03, CP.glassY + 0.03, -0.2], dir: [0.9, -0.04, -0.2], palm: [0, -1, -0.04], pose: PALM, pole: [0.9, 1.2, 0.2], s: 1.18 }];
/** the path of the first sheet: out of the slit, a hop with its feet first, a landing */
const sheet1 = (f: number): THREE.Matrix4 => {
  const a = STANDS - 10, b = STANDS - 4, c = STANDS + 1, u = clamp01(f / a), s = CP.slit, y0 = 1.42 - SHEET.h, y1 = 0.22;
  const k1 = clamp01((f - a) / (b - a)), k2 = ss(b, c, f), w = f > c ? Math.exp(-(f - c) / 5) : 0;
  const y = f < a ? lerp(y0, y1, u) : f < b ? lerp(y1, 0.36, k1) : lerp(0.36, 0, k2 * k2), z = f < a ? s.z : lerp(s.z, 0.9, ss(a, c, f)), pitch = -0.2 * ss(a, b, f) * (1 - ss(b, c, f)) + 0.1 * w * S((f - c) / 1.7);
  return mtx([s.x - 0.08 * ss(a, c, f), y, z], [pitch, 0.07 * w * S(f / 2.1), 0.05 * w * S(f / 1.9)]);
};
const h1 = sh("h1", CUT.h1, CUT.h2, "interior", move(CUT.h1, W.yourself + 3, [0.12, 1.56, 3.72], [0.1, 1.54, 3.5], [0.17, 1.17, 0.2], [0.13, 1.42, 0.2], 43, 43),
  ({ f }) => {
    const up = ss(PF + 1, PF + 10, f), a = glassMan(f, up, exprs(f, [[-60, "strain"], [PF + 1, "shock"]])), scan = Math.abs((((f + 9) / 24) % 2) - 1), on = 1 - 0.75 * ss(PF, PF + 8, f), P = sheet1(f), u = f - PF, live = ss(PF + 2, PF + 9, f), bx = lerp(CP.glass.x[0] + 0.07, CP.glass.x[1] - 0.07, scan);
    const d = act(f, O3, 0, { ...STAND, hipL: [0, 0, 7], hipR: [0, 0, -7], pelvis: [0, -12 * live, 0], spine: [0, -6 * live, lerp(5, 0, live)], neck: [0, lerp(-6, -9, live), 0], head: [0, lerp(-10, -15, live), lerp(16, 5, live)] }, exprs(f, [[-60, "strain"], [PF + 3, "smile"]]), 0.6 * live);
    const flat = [hnd(d, 1, [0.33, 1.43, 0.1], [0.12, 1, 0], [0, 0, 1], PALM, { pole: [0.95, 0.9, 0] }), hnd(d, -1, [-0.31, 1.2, 0.1], [-0.18, 1, 0], [0, 0, 1], PALM, { pole: [-0.95, 0.7, 0] })], rest = hang(d), hs = flat.map((h, i) => mixH(h, rest[i], live));
    return (<Bedroom target={[0.1, 0.95, 0.2]} size={2.5} gobo={null}><Copier lid={1} scan={scan} glow={on} press={1} />
      <Fig s={HERO} a={a} hands={glassHands()} cheeks={0.7 * (1 - up)} /><FaceGlow p={[bx, CP.glassY + 0.03, 0.27]} s={[0.62, 0.34]} k={0.5 * on} />
      <Blob p={[-0.92, 0.004, 0]} sx={0.5} sz={0.6} o={0.6} />
      <PaperDouble P={P} k={swell(u)} sheet={u < 0} t={f / 22}><Fig s={HERO} a={d} hands={hs} cheeks={0.7 * (1 - ss(PF, PF + 4, f))} /></PaperDouble>{f > STANDS - 6 ? <Blob p={[0.47, 0.009, 0.92]} sx={0.7} sz={0.5} o={0.7 * ss(STANDS - 6, STANDS, f)} /> : null}
      <Scraps P={P} t={(f - PF) / 30} /></Bedroom>);
  }, { dof: { blur: 1.6, focus: [0.2, 1.1, 0.5] }, bloom: 0.6 });

// ================================================================ h2: the mirror. The copy pulls up his sleeve: 1
/** the sweatshirt built on bare arms, so that one forearm sleeve can slide: up 0 = down to the wrist, 1 = bunched at the elbow */
const BARE: YouSpec = { ...HERO, top: "tee", top2: HERO.hoodie };
const Sleeves: React.FC<{ s: YouSpec; a: Act; up: number }> = ({ s, a, up }) => {
  const M = youMats(placed(s, a)), c = HERO.hoodie, L = lerp(0.2, 0.036, up), T = { color: c, gain: 1, tint: 0.25 }, on = (m: THREE.Matrix4, p: V3, k: V3 = [1, 1, 1]) => m.clone().multiply(mtx(p, [0, 0, 0], k));
  return (<>{(["L", "R"] as const).map((q) => { const l = q === "L" ? L : 0.224, b = q === "L" ? up : 0; return (<React.Fragment key={q}>
    <Toon geo={taper(0.071, 0.061, DIM.upper, 0.05, 22, 0.6, 2.6)} matrix={M[`sh${q}`]} hull={1.8} seed={3} {...T} />
    <Toon geo={taper(0.068, 0.058, 0.2, 0.05, 24, 0.6, 2.6)} matrix={on(M[`el${q}`], [0, 0, 0], [1 + 0.12 * b, l / 0.2, 1 + 0.12 * b])} hull={1.8} seed={4} {...T} />
    <Toon geo={sblob(0.074, 0.074, 0.074, 2.2, 0.05, 25, 20)} matrix={on(M[`el${q}`], [0, 0.0, 0])} hull={1.8} seed={5} {...T} />
    <Toon geo={ring(0.055, 0.053, 0.04, 0.009, 0, 2, 2.6)} matrix={on(M[`el${q}`], [0, -l - 0.0 - 0.004, 0], [1 + 0.1 * b, 1, 1 + 0.1 * b])} hull={1.1} seed={5} {...T} />
    {b > 0.25 ? [0.014, 0.038].map((y, i) => <Toon key={i} geo={ring(0.071, 0.069, 0.024, 0.012, 0.03, 6 + i, 2.6)} matrix={on(M[`el${q}`], [0, -y, 0], [1 + 0.1 * b, 1, 1 + 0.1 * b])} hull={1.1} seed={6 + i} {...T} />) : null}</React.Fragment>); })}
    <Toon geo={tbox(0.21, 0.11, 0.028, 0.008, 0.06, 3)} matrix={M.spine.clone().multiply(mtx([0.004, -0.02, 0.112], [-0.05, 0, 0.02]))} hull={1.5} seed={3} {...T} /></>);
};
const h2 = sh("h2", CUT.h2, CUT.h3, "interior", move(CUT.h2, CUT.h3, [0.0, 1.46, 3.62], [0.01, 1.44, 3.4], [0.0, 1.4, 0.9], [0.01, 1.38, 0.9], 35, 35),
  ({ f }) => {
    const g = W.copy2 - 12, pull = ss(g + 4, g + 11, f), raise = ss(g - 5, g + 3, f), tilt = 13 * S((f - CUT.h2 + 5) / 6.2) * (1 - raise), look = ss(g + 5, g + 11, f);
    const body = (q: 1 | -1, x: Partial<Act>, sp: V3 = [0, 0, 0]): Act => act(f, [-q * 0.3, 0, 0.9], q * 52, { ...STAND, spine: [4 + sp[0], sp[1], sp[2]], neck: [0, q * 6, q * tilt * 0.4], head: [0, q * 8, q * tilt] }, x, 0.3);
    const A = body(1, { look: [-22 * look, -20 * look, 0], ...exprs(f, [[0, "curious"], [g + 9, "wonder"]]) }), B = body(-1, { look: [4 * look, -10 * look, 0], ...exprs(f, [[0, "curious"], [g + 1, "smirk"]]) }, [0, 16 * raise, 0]);
    const tip = (q: 1 | -1, a: Act): FH => ({ side: -q as 1 | -1, wrist: [-q * 0.155, 1.0 + 0.006 * S(f / 4), 1.2], dir: [q, 0.3, 0.06], palm: [-q * 0.25, -0.2, -1], pose: POINT, pole: [-q * 1.1, 0.5, 0.1], s: 1.15 });
    const show: FH = { side: 1, wrist: [0.255, 1.25, 1.17], dir: [-0.1, 1, 0.08], palm: [-0.3, -0.05, -0.95], pose: FIST, pole: [0.5, 0.4, 0.3], s: 1.15 }, L = mixH(tip(-1, B), show, raise);
    const mB = youMats(placed(BARE, withHands(BARE, B, [L]))).elL, cuff = new THREE.Vector3(0, -lerp(0.195, 0.05, pull), 0).applyMatrix4(mB), grab: FH = { side: -1, wrist: [cuff.x - 0.1, cuff.y - 0.045, cuff.z + 0.072], dir: [0.95, 0.3, 0.0], palm: [0.0, 0.1, -1], pose: handPose({ index: [3, 38, 50], middle: [0, 42, 52], ring: [-3, 46, 54], pinky: [-7, 50, 56], thumb: [0.085, 0.045, 0.045] }), pole: [-0.3, 0.6, 0.4], s: 1.1 }, down = hang(B, 1, 0.23)[1], R = mixH(mixH(down, grab, raise), down, ss(g + 11, g + 17, f)), hb = [L, R];
    return (<Bedroom target={[0, 1.1, 0.9]} size={1.7} gobo={null}><Copier lid={0} /><Man s={HERO} a={A} hands={[mixH(tip(1, A), hang(A, 1, 0.23)[1], raise), hang(A, 1, 0.23)[0]]} />
      <Man s={BARE} a={B} hands={hb} /><Sleeves s={BARE} a={withHands(BARE, B, hb)} up={pull} />{pull > 0.2 ? <ArmNo s={BARE} a={withHands(BARE, B, hb)} n={1} /> : null}</Bedroom>);
  }, { dof: { blur: 3, focus: [0, 1.3, 1.05] } });

// ================================================================ h3: number one goes to school. A summer morning, seen from the rear of the bus
const summer = () => memo("w20h:trees", () => { const out: TreeI[] = [], r = rng(33), add = (x: number, z: number, sp: Sp, s: number, far = false) => out.push({ x, y: 0, z, s, sy: 0.9 + r() * 0.2, yaw: r() * 6.28, sp, far, tint: r(), seed: Math.floor(r() * 1e9) }); add(-9.4, 5.5, 0, 0.8); add(-10.2, 14, 3, 0.95); add(-9.3, 23, 0, 0.9); add(9.4, 12, 0, 0.9); add(9.2, 26, 3, 1); for (let i = 0; i < 22; i++) for (const s of [-1, 1]) add(s * (9.2 + r() * 1.8), 34 + i * 11 + r() * 5, r() < 0.6 ? 0 : 3, 0.85 + r() * 0.3, i > 2); for (let i = 0; i < 40; i++) for (const s of [-1, 1]) add(s * (27 + r() * 22), -30 + i * 9 + r() * 6, ([0, 0, 3, 1] as Sp[])[Math.floor(r() * 4)], 0.9 + r() * 0.5, true); for (let i = 0; i < 80; i++) add((r() - 0.5) * 420, 330 + r() * 160, ([0, 3, 1] as Sp[])[Math.floor(r() * 3)], 1.1 + r() * 0.7, true); return out; });
const SkyModelS = () => memo("w20h:sky", () => { const m = model(0), l = Math.hypot(-0.62, 0.62, -0.42), dir: V3 = [-0.62 / l, 0.62 / l, -0.42 / l]; return { ...m, sunDir: dir, state: { ...m.state, sunDir: dir, clouds: 0.5 }, key: { dir, color: "#ffe7b8", I: 3.3 }, hemi: { sky: "#cfe4fb", ground: "#8f9a66", I: 0.95 } }; });
const BUSZ = -2.35, DZ = (DOOR_Z[0] + DOOR_Z[1]) / 2;
const h3 = sh("h3", CUT.h3, CUT.h4, "day", move(CUT.h3, CUT.h4, [-7.05, 1.66, BUSZ + DZ - 0.75], [-6.85, 1.68, BUSZ + DZ - 0.6], [-4.2, 1.66, BUSZ + DZ + 0.12], [-4.2, 1.68, BUSZ + DZ + 0.1], 41, 40),
  ({ f }) => {
    const w = S((f - CUT.h3) / 2.6), a = act(f, [BUS_X - HW + 0.24, ROAD_Y + 0.51, BUSZ + DZ], -98, { ...STAND, spine: [2, 0, 3 + 2 * w], neck: [0, -6, 0], head: [0, -12, 5 + 2 * w] }, { ...exprs(f, [[0, "smile"], [W.school - 2, "laugh"]]) }, 0.6);
    const L = hnd(a, 1, [0.33 + 0.035 * w, 1.33, 0.2], [0.05 + 0.3 * w, 1, 0.05], [-0.1, 0.05, 1], SPLAY, { pole: [0.95, 0.4, 0.2], s: 1.2 }), R = hnd(a, -1, [-0.14, 1.12, 0.2], [0.3, 0.6, -0.5], [0.4, 0.2, -0.9], FIST, { pole: [-0.9, 0.5, 0.2], s: 1.12 });
    return (<><StreetRig m={SkyModelS()} target={[-4.6, 1.2, BUSZ + 1.5]} shadow={7} moon={false} stars={0} /><group position={[0, 0, 7]}><NightStreet sky={1} rig={false} trees={false} cars={false} lampsOn={0} /></group><BackTrees trees={summer()} id="w20summer" />
      <Car kind="sedan" color="#d9a13b" position={[3.3, 0, 9]} yaw={Math.PI} seed={3} lod={1} /><Car kind="hatch" color="#4f86a8" position={[-10.6, 0, 16]} yaw={HP} seed={5} lod={0} />
      <SchoolBus p={[BUS_X, ROAD_Y, BUSZ]} door={1} lit={2} /><CopyMan n={1} f={f} a={a} hands={[L, R]} ground={ROAD_Y + 0.51} /></>);
  }, { dof: { blur: 1.4, focus: [-4.3, 1.7, BUSZ + DZ] } });

// ================================================================ h4: back to bed
const BX = -1.8, HB = CUT.h4 + 5;
const h4 = sh("h4", CUT.h4, CUT.n1, "interior", move(CUT.h4, CUT.n1, [-1.18, 2.0, 0.55], [-1.24, 1.9, 0.3], [-1.47, 0.76, -1.72], [-1.5, 0.78, -1.75], 43, 41),
  ({ f }) => {
    const u = clamp01((f - CUT.h4 + 4) / (HB - CUT.h4 + 4)), fly = 0.62 * (1 - u * u), t = f - HB, bounce = t > 0 ? 0.1 * Math.abs(S(t / 2.6)) * Math.exp(-t / 3.6) : 0, y = fly + bounce, cov = ss(HB + 4, HB + 13, f), arms = 1 - ss(HB + 2, HB + 9, f);
    const a = act(f, [BX, -0.225 + y, -1.2], 0, { root: [0, 0, 0], pelvis: [lerp(-62, -90, u), 0, 0], spine: [0, 0, 0], neck: [lerp(4, 14, u), 10 * cov, 0], head: [lerp(0, 16, u), 14 * cov, 6 * cov], hipL: [-24 * (1 - u) - 3, 0, 6], hipR: [-38 * (1 - u) - 3, 0, -6], knL: 30 * (1 - u) + 4, knR: 44 * (1 - u) + 4 }, exprs(f, [[-60, "laugh"], [HB + 7, "asleep"]]), 0.4);
    const top = lerp(-0.72, -1.71, cov), hd = v3(youPoint(placed(HERO, a), "head", [0, 0.07, 0.15])), yT = hd[1];
    const fling = ([1, -1] as const).map((q): FH => ({ side: q, wrist: [BX + q * 0.46, 0.66 + y * 1.15 + 0.1 * (1 - u), -1.72], dir: [q * 0.8, 0.25, -0.5], palm: [0, 1, 0.2], pose: SPLAY, pole: [q * 0.9, 1.3, -0.3], s: 1.18 })), hold = ([1, -1] as const).map((q): FH => ({ side: q, wrist: [BX + q * 0.2, lerp(0.74, yT - 0.02, cov), top + 0.13], dir: [-q * 0.15, 0.3, -1], palm: [0, -1, -0.25], pose: FIST, pole: [q * 0.9, 0.9, 0.4], s: 1.15 }));
    const hs = fling.map((h, i) => mixH(h, hold[i], 1 - arms)), sq = 0.35 + 0.65 * ss(HB - 1, HB + 2, f);
    return (<Bedroom target={[-1.6, 0.7, -1.4]} size={1.9} gobo={[-1.7, 0.72, -1.55]} gw={2.6} gh={2.4} fill={0.7} rug><Pillow matrix={mtx([BX, 0.62, -1.93], [0.3, 0.04, 0])} dent={sq} />
      <Duvet f={f} bodies={[placed(HERO, withHands(HERO, a, hs))]} top={top} air={0.34 * bump(f, HB + 3, HB + 15)} />
      <Fig s={HERO} a={a} hands={hs} /><Copier p={[-0.5, 0, -1.86]} lid={0.1} scan={Math.abs((((f - CUT.h4) / 34) % 2) - 1)} glow={0.8} reams={false} cord={false} /></Bedroom>);
  }, { dof: { blur: 1.8, focus: [BX, 0.8, -1.8] }, bloom: 0.6 });

// ================================================================ n1: five more, one after another
const ROW: V3[] = [[-0.74, 0, 1.02], [-0.37, 0, 1.28], [0, 0, 1.03], [0.37, 0, 1.3], [0.74, 0, 1.02]];
const LAUNCH = (i: number) => CUT.n1 - 9 + Math.round(7.4 * i), FLY = 12;
const N5: CopyNo[] = [2, 3, 4, 5, 6];
const flight = (f: number, i: number): THREE.Matrix4 | null => {
  const u = (f - LAUNCH(i)) / FLY; if (u < 0) return null; const s = CP.slit, T = ROW[i], e = clamp01((u - 0.3) / 0.7), up = clamp01(u / 0.34), q = 1 - (1 - e) ** 1.4;
  if (u < 0.3) return mtx([s.x, lerp(-1.4, 0.55, up), s.z], [0, 0, 0]);
  const w = u > 1 ? Math.exp(-(f - LAUNCH(i) - FLY) / 4) : 0; return mtx([lerp(s.x, T[0], q), lerp(0.55, 0, e * e) + 1.9 * e * (1 - e), lerp(s.z, T[2], q)], [-0.7 * S(Math.PI * e) + 0.1 * w * S(f / 1.5), 0.62 * S(Math.PI * 2 * ss(0, 0.95, e)) * (i % 2 ? 1 : -1), 0.35 * S(Math.PI * e) * (T[0] < s.x ? 1 : -1)]);
};
const MOOD: Record<number, [Act["expr"], Act["expr"]]> = { 2: ["alarm", "worried"], 3: ["wonder", "tired"], 4: ["wonder", "smile"], 5: ["eyebrow", "smirk"], 6: ["scared", "sad"] };
const n1 = sh("n1", CUT.n1, CUT.n2, "interior", move(CUT.n1, CUT.n2, [0.0, 2.05, 5.6], [0.0, 2.0, 5.3], [0.0, 1.08, 0.8], [0.0, 1.1, 0.8], 41, 41),
  ({ f }) => {
    const beat = ((f - CUT.n1) % 7.4) / 7.4, hit = Math.exp(-beat * 4);
    const h: Act = act(f, [-0.42, 0.895, -0.04], 14, { root: [0, -0.39, 0], pelvis: [4, 0, 0], spine: [2 + 8 * hit, 0, 5 * S(f / 5)], neck: [0, 0, 0], head: [2, 0, 5 * S(f / 5)], ikFL: { ankle: [0.1, 0.03, -0.3], pole: [0.15, 0, 1], toe: 150 }, ikFR: { ankle: [-0.1, 0.03, -0.3], pole: [-0.15, 0, 1], toe: 150 } }, { look: [16, 2, 0], expr: "laugh" });
    const arms = ([1, -1] as const).map((q) => hnd(h, q, [q * 0.4, 0.98 + 0.2 * (1 - hit), 0.2], [q * 0.3, 1, 0.1], [-q * 0.3, 0, 1], SPLAY, { pole: [q * 0.95, 0.3, 0], s: 1.18 }));
    return (<Bedroom target={[0, 0.95, 0.7]} size={2.9} gobo={null}><Copier lid={0} scan={(f / 7.4) % 1} glow={1} press={hit} /><Fig s={HERO} a={h} hands={arms} />
      {N5.map((n, i) => { const P = flight(f, i); if (!P) return null; const u = f - LAUNCH(i) - FLY - 2, s = copySpec(n, false), live = ss(2, 9, u), a = act(f + i * 17, O3, 0, { ...STAND, hipL: [0, 0, 6], hipR: [0, 0, -6], head: [n === 6 ? 8 * live : 0, 0, (i % 2 ? -8 : 8) * (1 - live)] }, exprs(u, [[-90, MOOD[n][0]!], [9, MOOD[n][1]!]] as Parameters<typeof exprs>[1]), 0.6 * live), up = ([1, -1] as const).map((q) => hnd(a, q, [q * 0.33, 1.25, 0.1], [q * 0.12, 1, 0], [0, 0, 1], PALM, { pole: [q * 0.95, 0.7, 0] })), dn = hang(a);
        return (<React.Fragment key={n}><PaperDouble P={P} k={swell(u)} sheet={u < 0} t={f / 20 + i * 0.3}><Fig s={s} a={a} hands={up.map((q, j) => mixH(q, dn[j], live))} seed={8 + n * 3} /></PaperDouble><Scraps P={P} t={u / 30} seed={n} /><Blob p={[ROW[i][0], 0.009 + i * 0.0006, ROW[i][2]]} sx={0.6} sz={0.5} o={0.7 * clamp01((f - LAUNCH(i) - 8) / 4)} /></React.Fragment>); })}</Bedroom>);
  }, { dof: { blur: 0.8, focus: [0, 1.2, 1.1] }, bloom: 0.55 });

// ================================================================ n2: the forearms, 2 to 6
/** two calm framings (2 3 4, then 5 6): one long track along the row ran 20 px a frame */
const N2B = CUT.n3 - 30, rowScene = ({ f }: { f: number }) => {
    const cx = lerp(-0.5, 0.8, u01(f, CUT.n2, CUT.n3));
    return (<Bedroom target={[0, 1.1, 0.9]} size={1.9} gobo={null}><Copier lid={0} />
      {N5.map((n, i) => { const x = -0.87 + i * 0.45, x0 = -0.74 + i * 0.37, near = Math.exp(-(((cx - x0 - 0.05) / 0.26) ** 2)), s6 = n === 6, s5 = n === 5, z = i % 2 ? 0.82 : 0.92;
        const a = act(f + i * 23, [x, 0, z], 0, { ...STAND, spine: [s6 ? 8 : 1, 0, 0], neck: [s6 ? 8 : 0, 0, 0], head: [s6 ? 6 : s5 ? -6 : 0, 0, n === 4 ? 6 : n === 3 ? -7 : 0] }, { look: [lerp(14, 22 * clamp01((cx - x0) * 2) - 4, 0.6) * (n === 2 ? 1 : 0.5), (n === 2 ? -10 * near : 0) - (s6 ? 4 : 0), 0], ...(n === 4 ? exprs(f, [[0, "neutral"], [CUT.n2 + 30, "smile"]]) : n === 5 ? exprs(f, [[0, "eyebrow"], [CUT.n2 + 42, "smirk"]]) : n === 2 ? exprs(f, [[0, "worried"], [CUT.n2 + 14, "alarm"]]) : { expr: n === 3 ? "tired" : "sad" }) }, 0.6);
        const y = 1.18 + 0.012 * near - (s6 ? 0.03 : 0), tr = n === 2 ? 0.004 * S(f * 1.9) : 0, L = hnd(a, 1, [0.015 + tr, y, 0.265], [-0.25, 1, 0.05], [-0.25, 0, -1], FIST, { pole: [0.1, 0.3, 0.45], s: 1.12 });
        return <CopyMan key={n} n={n} f={f} a={a} hands={[L, backR(a)]} props={false} toward={[x + 0.1, 1.3, 3.7]} />; })}</Bedroom>);
  };
const n2 = sh("n2", CUT.n2, N2B, "interior", move(CUT.n2, N2B, [-0.43, 1.42, 4.62], [-0.39, 1.42, 4.54], [-0.43, 1.21, 0.9], [-0.39, 1.21, 0.9], 38, 38), rowScene, { dof: { blur: 2.4, focus: [-0.42, 1.25, 1.05] } });
const n2b = sh("n2b", N2B, CUT.n3, "interior", move(N2B, CUT.n3, [0.69, 1.42, 3.52], [0.73, 1.42, 3.44], [0.7, 1.26, 0.9], [0.73, 1.26, 0.9], 38, 38), rowScene, { dof: { blur: 2.4, focus: [0.75, 1.25, 1.05] } });

// ================================================================ n3: so nobody gets confused. He is confused; he scratches his LEFT forearm through the sleeve
const boardT = () => canvasTex("w20h:board", 384, 512, (g) => { g.fillStyle = "#8a5a34"; g.fillRect(0, 0, 384, 512); g.fillStyle = "#fbf4e2"; g.fillRect(24, 44, 336, 446); g.lineCap = "round"; for (let i = 0; i < 6; i++) { const y = 104 + i * 64; g.strokeStyle = "#26242c"; g.lineWidth = 7; g.strokeRect(52, y - 20, 38, 38); g.strokeStyle = "rgba(60,70,90,.55)"; g.lineWidth = 9; g.beginPath(); g.moveTo(116, y); g.bezierCurveTo(170, y - 14, 230, y + 12, 326, y - 2); g.stroke(); if (i < 4) { g.strokeStyle = "#c23a2c"; g.lineWidth = 11; g.beginPath(); g.moveTo(54, y - 6); g.lineTo(70, y + 14); g.lineTo(102, y - 34); g.stroke(); } if (i === 2 || i === 3) { g.beginPath(); g.moveTo(108, y + 6); g.lineTo(330, y - 8); g.stroke(); } } });
const Board: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => (<group matrixAutoUpdate={false} matrix={m}><mesh castShadow receiveShadow layers={NOINK} material={memo("w20h:bm", () => std("#b57a45", 0.7))}><boxGeometry args={[0.245, 0.325, 0.01]} /></mesh><mesh position={[0, 0, 0.0065]} receiveShadow layers={NOINK} material={memo("w20h:bt", () => new THREE.MeshStandardMaterial({ map: boardT(), roughness: 0.9 }))}><planeGeometry args={[0.24, 0.32]} /></mesh><mesh position={[0, 0.148, 0.014]} castShadow layers={NOINK} material={memo("w20h:bc", () => std("#c9ced4", 0.3, 0.7))}><boxGeometry args={[0.11, 0.03, 0.02]} /></mesh></group>);
/** a pen in the pinch of a hand: its tip points away from the palm along the fingers */
const PINCH = pinchPose({ thumb: [0.108, 0.05, 0.037], index: [0.121, 0.046, 0.024], middle: [0.116, 0.053, 0.012], ring: [-2, 58, 70], pinky: [-7, 62, 74] });
const Pen: React.FC<{ h: FH; color?: string; ax?: V3; world?: V3; slide?: number }> = ({ h, color = "#c23a2c", ax = [0.9, 0.35, -0.25], world, slide = 0 }) => { const s = h.s ?? 1.15, q = new THREE.Vector3(0.116, 0.051, h.side > 0 ? -0.026 : 0.026), a = new THREE.Vector3(ax[0], ax[1], h.side > 0 ? -ax[2] : ax[2]).normalize(), iv = handM({ ...h, s }).invert(), aw = world ? a.lerp(new THREE.Vector3(...world).transformDirection(iv), clamp01(slide)).normalize() : a, m = handM({ ...h, s }).multiply(new THREE.Matrix4().compose(q, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aw), new THREE.Vector3(1, 1, 1))); return (<><Toon geo={tbox(0.012, 0.15, 0.012, 0.005)} color={color} matrix={m.clone().multiply(mtx([0, -0.015 - 0.045 * slide, 0]))} hull={0.5} seed={5} /><Toon geo={sblob(0.0045, 0.014, 0.0045, 2, 0, 5, 10)} color="#22202a" matrix={m.clone().multiply(mtx([0, 0.066 - 0.045 * slide, 0]))} hull={0.3} seed={6} /></>); };
const G3: [CopyNo, V3, number][] = [[2, [-0.6, 0, 1.2], 40], [3, [-0.2, 0, 0.72], 28], [4, [0.14, 0, 0.3], 14], [5, [-0.62, 0, 0.2], 20], [6, [-0.2, 0, 0.0], 14]];
const n3 = sh("n3", CUT.n3, CUT.g2, "interior", move(CUT.n3, CUT.g2, [-0.08, 1.66, 4.5], [-0.02, 1.62, 4.2], [-0.08, 1.2, 0.9], [-0.02, 1.19, 0.9], 39, 38),
  ({ f }) => {
    const t = f - CUT.n3, scr = ss(W.confused + 5, W.confused + 13, f), p0: V3 = [0.4, 0, 1.18], ry = -34;
    const seq: V3[] = [[-0.6, 1.4, 1.2], [-0.2, 1.42, 0.72], [-0.62, 1.4, 0.2], [0.14, 1.4, 0.3], [-0.6, 1.4, 1.2], [-0.2, 1.42, 0.72], [-0.6, 1.4, 1.2]], at = [-3, 4, 9, 14, 23, 28, 33]; let k = 0; while (k < at.length - 1 && t >= at[k + 1]) k++; const e = ss(at[k], at[k] + 4, t), T = lerp3(seq[Math.max(0, k - 1)], seq[k], e), tap = bump(t, at[k] + 2, at[k] + 6), lost = ss(16, 19, t) * (1 - ss(22, 25, t));
    const yawT = Math.atan2(T[0] - p0[0], T[2] - p0[2]) / D2R, a = act(f, p0, ry, { ...STAND, spine: [3, 0, 0], neck: [0, 0, 0], head: [0, 0, 7 * lost + 9 * scr] }, { look: [lerp(clamp(yawT - ry, -36, 40), 38, scr), lerp(-2 - 8 * lost, 4, scr), 0], ...exprs(f, [[0, "determined"], [CUT.n3 + 17, "eyebrow"], [CUT.n3 + 23, "determined"], [W.confused + 3, "worried"]]) }, 0.6);
    // the pen hand stays in front of the chest, above the clipboard: short pokes toward the face he counts
    const q = clamp(yawT - ry, -58, -28) * D2R, poke = 0.075 * tap, aim = hnd(a, -1, [-0.1 + S(q) * poke, 1.21 - 0.015 * tap, 0.31 + Math.cos(q) * poke], [S(q), 0.16, Math.cos(q)], [0.1, -1, 0.15], PINCH, { pole: [-0.8, 0.5, 0.0], s: 1.15 });
    const Lh = mixH(hnd(a, 1, [0.15, 0.99, 0.27], [-0.6, 0.12, 0.8], [0.1, 1, -0.25], HAND.open, { pole: [0.95, 0.4, -0.2], s: 1.15 }), hnd(a, 1, [0.02, 0.97, 0.31], [-0.95, -0.12, 0.25], [0.0, -0.1, -1], FIST, { pole: [0.95, 0.5, 0.1], s: 1.15 }), scr);
    const el = youMats(placed(HERO, withHands(HERO, a, [Lh]))).elL, rub = 0.028 * S(f / 1.5) * ss(W.confused + 15, W.confused + 18, f), mid = new THREE.Vector3(0, -0.1 + rub, 0).applyMatrix4(el), itch: FH = { side: -1, wrist: v3(mid.clone().add(new THREE.Vector3(...toW({ position: O3, rotationY: ry }, [-0.12, 0.112, 0.095])))), dir: toW({ position: O3, rotationY: ry }, [0.8, -0.62, -0.1]), palm: toW({ position: O3, rotationY: ry }, [-0.5, -0.7, -0.5]), pose: PINCH, pole: [-0.95, 0.7, 0.3], s: 1.15 };
    const bm = scr < 0.5 ? mtx(toW(a, [0.03, 1.09, 0.36]), [-0.62, (ry + 180) * D2R, 0.1], 1).multiply(mtx([0, 0, 0], [0, Math.PI, 0])) : null;
    const bA = toW(a, lerp3([0.04, 1.08, 0.37], [-0.13, 0.86, 0.37], scr)), board = new THREE.Matrix4().compose(new THREE.Vector3(...bA), new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(-1.25, -0.25, scr), (ry + 180) * D2R * 1, lerp(0.12, 0.5, scr), "YXZ")), new THREE.Vector3(1, 1, 1)); void bm;
    // first the clipboard goes down, then the pen hand comes over it in a small arc and scratches with the pen still in the fingers
    const sR = ss(W.confused + 9, W.confused + 17, f), arc = Math.sin(Math.PI * sR), R0 = mixH(aim, itch, sR), up = toW({ position: O3, rotationY: ry }, [0, 0.07 * arc, 0.05 * arc]), Rh: FH = { ...R0, wrist: [R0.wrist[0] + up[0], R0.wrist[1] + up[1], R0.wrist[2] + up[2]] };
    return (<Bedroom target={[-0.2, 1.1, 1.0]} size={2.1} gobo={null}><Copier lid={0} p={[0.25, 0, -0.75]} />
      {G3.map(([n, p, y], i) => { const b = act(f + i * 31, p, y, { ...STAND, spine: [n === 6 ? 6 : 1, 0, 0], head: [n === 6 ? 6 : 0, 0, [0, 6, -6, 0, 5][i] * (1 - lost) - [0, 6, -6, 0, 5][i] * lost] }, { look: [lerp(16, 26, scr), 0, 0], expr: (["worried", "tired", "smile", "smirk", "sad"] as const)[i] }, 0.6); return <CopyMan key={n} n={n} f={f} a={b} hands={i < 3 ? hang(b) : undefined} props={false} flip />; })}
      <Man s={HERO} a={a} hands={[Lh, Rh]} /><Pen h={Rh} world={toW({ position: O3, rotationY: ry }, [-0.85, -0.45, -0.35])} slide={sR} /><Board m={board} /></Bedroom>);
  }, { dof: { blur: 1.2, focus: [0.1, 1.2, 1.4] } });
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

// ================================================================ g2: the homework
const CV = ["#c9533c", "#2f6f8f", "#e2ab3e", "#5c8a4a", "#7a5a94", "#efe3c8"];
const pileParts = (): Parts => { const P: Parts = {}, r = rng(21), H = BD.desk.top; for (const [x, z, n] of [[2.24, -0.74, 13], [2.4, -0.5, 6], [2.3, 0.28, 13], [2.12, 0.5, 21], [2.46, 0.02, 5]] as [number, number, number][]) for (let i = 0, y = H; i < n; i++) { const h = 0.016 + 0.016 * r(), c = Math.floor(r() * 6), yaw = (r() - 0.5) * 0.5, dx = (r() - 0.5) * 0.03, dz = (r() - 0.5) * 0.03; rbox(P, `c${c}`, [x + dx, y + h / 2, z + dz], [0.2, h - 0.001, 0.27], 0.003, yaw); if (h > 0.021) rbox(P, "page", [x + dx + 0.003, y + h / 2, z + dz], [0.2, h - 0.008, 0.262], 0.002, yaw); y += h + 0.0006; } return P; };
const pageT = () => canvasTex("w20h:page", 512, 360, (g) => { g.fillStyle = "#fbf5e6"; g.fillRect(0, 0, 512, 360); g.strokeStyle = "rgba(80,130,180,.35)"; g.lineWidth = 2; for (let y = 34; y < 360; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } g.fillStyle = "rgba(120,100,80,.35)"; g.fillRect(253, 0, 6, 360); g.strokeStyle = "#2a3a5c"; g.lineWidth = 4; const r = rng(6); for (let y = 30; y < 330; y += 26) for (const x0 of [26, 284]) { g.beginPath(); g.moveTo(x0, y); for (let x = x0; x < x0 + 190 * (0.6 + 0.4 * r()); x += 8) g.lineTo(x, y - 4 - 9 * r()); g.stroke(); } });
const PileMats = () => memo("w20h:pm", () => ({ ...Object.fromEntries(CV.map((c, i) => [`c${i}`, std(c, 0.8)])), page: std("#f4ecd8", 0.95), wood: std("#8a5a34", 0.6), seat: std("#c9533c", 0.8), hs: std("#26303c", 0.4) }) as Record<string, THREE.Material>);
const chairParts = (): Parts => { const P: Parts = {}; rbox(P, "seat", [0, 0.45, 0], [0.42, 0.05, 0.42], 0.02); rbox(P, "wood", [0, 0.86, -0.21], [0.4, 0.12, 0.03], 0.012); for (const x of [-0.18, 0.18]) { box(P, "wood", [x - 0.016, x + 0.016], [0, 0.9], [-0.225, -0.193]); box(P, "wood", [x - 0.016, x + 0.016], [0, 0.44], [0.17, 0.2]); } return P; };
const Puffs: React.FC<{ f: number; at: V3 }> = ({ f, at }) => <>{Array.from({ length: 5 }, (_, i) => { const u = ((f * 0.034 + i / 5) % 1 + 1) % 1, k = (0.35 + 0.9 * u) * (1 - ss(0.72, 1, u)) * ss(0, 0.12, u); return k < 0.03 ? null : <Toon key={i} geo={sblob(0.075, 0.066, 0.075, 2, 0.16, 90 + i, 18)} color="#fffdf6" matrix={mtx([at[0], at[1] + 0.36 * u, at[2] + (i % 2 ? 1 : -1) * (0.03 + 0.05 * u) + 0.02 * S(u * 6 + i)], [0, i, 0], k)} hull={0.45} seed={90 + i} shadows={false} />; })}</>;
const g2 = sh("g2", CUT.g2, CUT.g3, "interior", move(CUT.g2, CUT.g3, [4.55, 1.95, -0.4], [4.35, 1.88, -0.4], [1.2, 1.02, -0.4], [1.2, 1.01, -0.4], 33, 32),
  ({ f }) => {
    const H = BD.desk.top, seat: V3 = [1.62, 0, -0.18], a = act(f, seat, 90, { root: [0, -0.28, 0], pelvis: [2, 0, 0], spine: [11, 0, 2 * S(f / 5)], neck: [-2, 0, 0], head: [-4, 0, 3 * S(f / 5)], hipL: [-84, 0, 7], knL: 84, hipR: [-84, 0, -7], knR: 84 }, { look: [14 * S(f / 5.5), -5, 0], expr: "strain" }, 0.6);
    const pen = (q: 1 | -1): FH => ({ side: q, wrist: [seat[0] + 0.33 + 0.012 * S(f * 1.7 + q), H + 0.062 + 0.004 * S(f * 2.3), seat[2] - q * (0.23 - 0.05 * (((f * (q > 0 ? 1 : 1.15)) / 9) % 1))], dir: [0.86, -0.32, q * 0.3], palm: [-0.15, -0.8, q * 0.55], pose: PINCH, pole: [q * 0.95, 0.5, -0.2], s: 1.15 }), hs = [pen(1), pen(-1)];
    const lz = -1.12, GY = 58, bd = BD.bed, g = act(f, [-1.62, bd.top - 0.72, lz], GY, { root: [0, 0, 0], pelvis: [82, 0, 0], spine: [-36, 0, 0], neck: [-14, 0, 0], head: [-26, 0, 5 * S(f / 14)], hipL: [4, 0, 4], hipR: [4, 0, -4], knL: 92 + 22 * S(f / 7), knR: 92 - 22 * S(f / 7), ftL: 20, ftR: 20 }, { expr: "smile", look: [0, -14, 0] }, 0.4);
    const W2 = (p: V3) => toW({ position: O3, rotationY: GY }, p), add3 = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]], con: V3 = add3([-1.62, bd.top + 0.2, lz], W2([0, 0, 0.62])), grip = ([1, -1] as const).map((q): FH => ({ side: q, wrist: add3(con, W2([q * 0.13, -0.05, -0.1])), dir: W2([-q * 0.2, 0.5, 0.8]), palm: W2([-q, 0.1, 0.1]), pose: handPose({ index: [2, 50, 50], middle: [0, 52, 54], ring: [-2, 54, 56], pinky: [-5, 56, 58], thumb: [0.085, 0.04, 0.03 + 0.008 * S(f / 2 + q)] }), pole: [q * 0.7, 0.6, 0.3], s: 1.12 }));
    return (<Bedroom right={false} target={[0.8, 0.9, -0.5]} size={2.6} gobo={[0.6, 1.0, -0.5]} gw={2.6} gh={2.3} sun={[0.72, 0.62, 0.42]} bedShift={[0.42, 0, 0]} rug={false}>
      <PartsB id="w20h:piles" build={pileParts} mats={PileMats()} /><mesh position={[seat[0] + 0.48, H + 0.004, seat[2]]} rotation={[-HP, 0, -HP]} layers={NOINK} receiveShadow material={memo("w20h:pageM", () => new THREE.MeshStandardMaterial({ map: pageT(), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }))}><planeGeometry args={[0.46, 0.32]} /></mesh>
      <group position={[seat[0] - 0.04, 0, seat[2]]} rotation={[0, HP, 0]}><PartsB id="w20h:chair" build={chairParts} mats={PileMats()} /></group>
      <CopyMan n={2} f={f} a={a} hands={hs} flip />{hs.map((h) => <Pen key={h.side} h={h} color="#e6a92c" ax={[0.35, 0.9, -0.1]} />)}<Puffs f={f} at={v3(youPoint(placed(copySpec(2), a), "head", [0, 0.42, 0]))} />
      <Fig s={HERO} a={g} hands={grip} /><Toon geo={tbox(0.23, 0.1, 0.02, 0.01)} color="#2b3f66" matrix={mtx(con, [-0.35, GY * D2R, 0])} seed={7} /><FaceGlow p={[-0.99, bd.top + 0.3, lz]} k={0.0} />
      <Copier p={[-0.35, 0, 0.62]} lid={0} reams={false} cord={false} /></Bedroom>);
  }, { dof: { blur: 1.6, focus: [1.7, 1.1, -0.3] } });
void useStage; void inP;
export const shots_home = (): Shot[] => [h1, h2, h3, h4, n1, n2, n2b, n3, g2];
