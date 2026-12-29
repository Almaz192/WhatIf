// What If 19 "Read by Touch", the home shots h1-i1: the hook, the math book, karate, the diary, the dictionary. The rule of the film: the book is CLOSED in every frame, only its pages fly.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { useStage } from "../../engine/context";
import { GRADES } from "../../engine/looks";
import type { GradeParams } from "../../engine/grade";
import { You, YouSpec } from "../../cast/You";
import { memo } from "../../world/util";
import { HandC, HideHands } from "../../world/usb/handC";
import { Book, BOOK, BookKind, PageStorm, StormLight, TINT } from "../../world/touch/books";
import { Chair, Chips, Desk, DeskStuff, Dust, formulaT, onHalf, Pencil, ST, Study, StudyProps, surfY } from "../../world/touch/study";
import { Act, clamp01, exprs, FH, Grounded, HAND, handM, handPose, hnd, lerp, lerp3, liveOn, mixPose, move, mtx, pinchPose, placed, POINT, PoseDef, S, sh, ss, toW, tt, u01, V3, v3, withHands, youMats, youPoint } from "./act";
import { HERO } from "./cast";
import { CUT, W } from "./timeline";

/** the grade of the home shots: lilac-blue shadows, neutral middle; only the window and the book are warm */
const HOME: GradeParams = { ...GRADES.interior, tintS: [0.034, 0.006], tintM: [0.004, 0.0], tintH: [-0.008, 0.004] };
const H = ST.desk.H, D2R = Math.PI / 180;
// ================================================================ the hero with two real hands
/** a wrist out of reach is pulled back onto the arm (the console tells); gain / tint = how the light of the storm paints him */
const Him: React.FC<{ a: Act; hands: FH[]; gain?: number; tint?: number; feet?: boolean; s?: YouSpec }> = ({ a: a0, hands: H0, gain = 1, tint = 0.25, feet = true, s = HERO }) => {
  const cp = useStage().cam.pos, dc = Math.hypot(cp[0] - a0.position[0], cp[1] - a0.position[1] - 1.1, cp[2] - a0.position[2]), S0 = youMats(placed(s, a0)), R = 0.474 * (s.height ?? 1), hands = H0.map((h) => { const o = new THREE.Vector3().setFromMatrixPosition(S0[h.side > 0 ? "shL" : "shR"]), w = new THREE.Vector3(...h.wrist), d = w.distanceTo(o); if (d <= R) return h; if (d > R + 0.02) console.error(`W19 home f${((a0.t - 100) * 30).toFixed(0)}: reach ${h.side > 0 ? "L" : "R"} +${(d - R).toFixed(3)}`); return { ...h, wrist: v3(w.sub(o).multiplyScalar(R / d).add(o)) }; });
  const a = withHands(s, a0, hands), M = youMats(placed(s, a));
  const L = hands.some((h) => h.side > 0), Rr = hands.some((h) => h.side < 0), q = placed(RIM, a);
  // the rim copy: the same silhouette from this camera (scaled about the lens, so it lies `RB` metres behind him), moved on screen toward the window
  const c = new THREE.Vector3(...cp), hd = new THREE.Vector3(a.position[0], a.position[1] + 1.1, a.position[2]), fw = hd.clone().sub(c).normalize(), wv = new THREE.Vector3(0.6, 1.6, ST.z0).sub(hd), side = wv.addScaledVector(fw, -wv.dot(fw)).normalize().add(new THREE.Vector3(0, 0.45, 0)).normalize(), rk = 1 + RB / dc, rp = c.clone().multiplyScalar(1 - rk).addScaledVector(side, 0.006 * dc);
  return (<><group position={v3(rp)} scale={rk}><HideHands key={`r${a.t}`} left={L} right={Rr}><You {...q} expr="neutral" blink={0} seed={8} light={{ gain: 1.12, tint: 0 }} line={{ width: 0, pxMin: 0, pxMax: 0 }} print={{ off: 0, dots: 0 }} shadows={false} /></HideHands></group>
    <HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}><You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={8} light={{ gain, tint }} /></HideHands>
    {hands.map((h, i) => { const m = handM(h), q = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]).applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={s.skin} side={h.side} fore={[q.x, q.y, -h.side * q.z]} gain={gain} tint={tint + 0.05} res={0.0015} />; })}
    {feet ? <Grounded s={s} a={a} /> : null}</>);
};
/** the light of the window behind him: a flat bright copy a centimetre toward the window, only its edge is seen (people are printed and take no light from behind) */
const RB = 0.11, RC = "#ffcf98", RIM: YouSpec = { ...HERO, skin: RC, hair: RC, hairDots: RC, hoodie: RC, jeans: RC, shoe: RC, sole: RC, accent: RC, noseInk: false, whites: false };
/** the tip of the index finger in hand space (right hand; the numbers of handC.tsx) */
const tipOf = (p: FH["pose"], side: 1 | -1): THREE.Vector3 => { const c = p.f[0], L = [0.034, 0.0235, 0.0195], v = new THREE.Vector3(0.079, 0, 0.0275); c.a.forEach((a, i) => v.add(new THREE.Vector3(...c.e1).multiplyScalar(Math.cos(a) * L[i])).add(new THREE.Vector3(...c.e2).multiplyScalar(S(a) * L[i]))); if (side > 0) v.z *= -1; return v; };
/** a hand whose index fingertip rests on the world point T of a surface with the normal n (dir, palm: world) */
const touch = (side: 1 | -1, T: V3, dir: V3, palm: V3, o: { pose?: FH["pose"]; pole?: V3; s?: number; n?: V3; up?: number } = {}): FH => { const s = o.s ?? 1.2, pose = o.pose ?? POKE, h: FH = { side, wrist: [0, 0, 0], dir, palm, pose, s, pole: o.pole ?? [side * 0.9, 0.1, -0.35] }, off = tipOf(pose, side).applyMatrix4(handM(h)), n = new THREE.Vector3(...(o.n ?? [0, 1, 0])).normalize(); const w = new THREE.Vector3(...T).addScaledVector(n, 0.0072 * s + (o.up ?? 0)).sub(off); return { ...h, wrist: v3(w) }; };
/** one pointing finger, the rest half folded */
const POKE = handPose({ index: [3, 14, 16], middle: [0, 52, 66], ring: [-3, 58, 72], pinky: [-7, 62, 74], thumb: [0.078, 0.044, 0.03] });
const BLADE = handPose({ index: [1, 3, 5], middle: [0, 3, 5], ring: [-1, 4, 6], pinky: [-3, 5, 7], thumb: [0.07, 0.03, 0.028] });
const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { side: a.side, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [a.side * 0.9, 0.3, -0.3], b.pole ?? [b.side * 0.9, 0.3, -0.3], t), s: lerp(a.s ?? 1.2, b.s ?? 1.2, t) });
const arc = (h: FH, y: number): FH => ({ ...h, wrist: [h.wrist[0], h.wrist[1] + y, h.wrist[2]] });

// ================================================================ poses
const sit = (lean = 6, x: Partial<PoseDef> = {}): PoseDef => ({ root: [0, -0.25, -0.03], pelvis: [0, 0, 0], spine: [lean, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], hipL: [-71, 0, 7], knL: 71, ftL: 0, hipR: [-71, 0, -7], knR: 71, ftR: 0, shL: [-18, 0, 12], elL: -50, shR: [-18, 0, -12], elR: -50, ...x });
const stand = (x: Partial<PoseDef> = {}): PoseDef => ({ hipL: [0, 0, 5], hipR: [0, 0, -5], spine: [3, 0, 0], shL: [2, 0, 8], elL: -16, shR: [2, 0, -8], elR: -16, ...x });
const kneel = (x: Partial<PoseDef> = {}): PoseDef => ({ root: [0, -0.39, 0], pelvis: [6, 0, 0], spine: [10, 0, 0], neck: [2, 0, 0], head: [-2, 0, 0], ikFL: { ankle: [0.1, 0.03, -0.3], pole: [0.15, 0, 1], toe: 150 }, ikFR: { ankle: [-0.1, 0.03, -0.3], pole: [-0.15, 0, 1], toe: 150 }, shL: [4, 0, 10], elL: -12, shR: [4, 0, -10], elR: -12, ...x });
const act = (f: number, position: V3, p: PoseDef, x: Partial<Act> = {}, k = 1): Act => ({ pose: liveOn(p as Record<string, unknown>, f, k), t: tt(f), position, rotationY: 0, ...x });
/** the resting hand on the desk (person coordinates) */
const deskHand = (a: Act, side: 1 | -1, x: number, z: number, yaw = 0.3): FH => hnd(a, side, [side * x, H + 0.034, z], [-side * S(yaw), -0.06, Math.cos(yaw)], [0, -1, -0.06], HAND.rest, { pole: [side * 0.9, 0.1, -0.5] });

// ================================================================ books and storms
const GLOW = TINT;
const flatBook = (x: number, z: number, yaw: number, y = H + 0.003) => mtx([x, y, z], [0, Math.PI + yaw, 0]);
/** a storm of pages + its light round his head; k = strength */
const Storm: React.FC<{ kind: Exclude<BookKind, "note">; f: number; from: number; m: THREE.Matrix4; a: Act; k?: number; r?: number; h?: number; n?: number; seed?: number; eye?: V3; cy?: number; light?: number; near?: number; signs?: number; clear?: number; mid?: V3 }> = ({ kind, f, from, m, a, k = 1, r = 0.62, h = 1.15, n = 80, seed = 1, eye, cy = 0, light = 0.45, near, signs, clear, mid }) => { if (f < from || k <= 0) return null; const b = BOOK[kind], p = v3(new THREE.Vector3(0, b.t, 0).applyMatrix4(m)), head = v3(youPoint(placed(HERO, a), "head", [0, 0.16, 0])); return (<><PageStorm kind={kind} f={f} from={from} book={p} center={mid ?? [head[0], head[1] + cy, head[2]]} head={head} r={r} h={h} n={n} k={k} seed={seed} eye={eye} near={near} signs={signs} clear={clear} /><StormLight f={f} from={from} book={p} center={head} k={k * light} color={GLOW[kind]} /></>); };
const lit = (k: number) => ({ gain: lerp(1, 0.96, k), tint: lerp(0.2, 0.34, k) });
const Room: React.FC<StudyProps & { t?: number; stuff?: boolean; sheets?: boolean; noLamp?: boolean; away?: number }> = ({ t = -1, stuff = true, sheets, noLamp, away = 0, ...p }) => (<><Study {...p} lampOn={t > 6 ? 0 : 1} /><Desk t={t} />{stuff ? <DeskStuff f={p.f} t={t} lamp={1} noLamp={noLamp} sheets={sheets} fly={p.k ?? 0} /> : null}<Chair away={away} /></>);

// ================================================================ h1 + h2: the hook. The hand is already on the closed book
const MB = flatBook(0, 0.13, 0.1), MT = H + 0.003 + BOOK.math.t;
const palmOn = (a: Act, f: number): FH => hnd(a, -1, [-0.055, MT + 0.036 + 0.0015 * S(f / 3), 0.385], [0.3, -0.1, 0.95], [0, -1, -0.1], handPose({ index: [9, 5, 13], middle: [1, 5, 14], ring: [-7, 6, 15], pinky: [-16, 7, 17], thumb: [0.08, 0.016, 0.072] }), { pole: [-0.9, 0.15, -0.3], s: 1.2 });
const hook = (f: number, x: Partial<PoseDef> = {}): Act => act(f, ST.seat, sit(15, { spine: [15 + 1.2 * S(f / 9), 0, 2 * S(f / 14)], neck: [2, 0, 0], head: [-4, 0, 3 + 2 * S(f / 11)], ...x }), { look: [6 * S(f / 13), -2, 0], ...exprs(f, [[-60, "alarm"], [34, "wonder"]]) });
const leftUp = (a: Act, f: number): FH => hnd(a, 1, [0.3 + 0.006 * S(f / 5), 0.93 + 0.012 * S(f / 6), 0.26], [0.12, 0.95, 0.12], [-0.25, 0.05, 1], HAND.open, { pole: [0.9, -0.6, 0], s: 1.18 });
const h1 = sh("h1-hook", CUT.h1, CUT.h2, "interior", move(CUT.h1, CUT.h2, [-0.34, 1.36, 1.34], [0.12, 1.4, 1.2], [0.01, 1.03, -0.1], [0.0, 1.05, -0.1], 47, 46),
  ({ f, cam }) => { const a = hook(f); return (<><Room f={f} k={1} color={GLOW.math} target={[0, 1, -0.1]} size={1.5} wind={1} /><Book kind="math" matrix={MB} glow={0.3} /><Him a={a} hands={[palmOn(a, f), leftUp(a, f)]} {...lit(1)} /><Storm kind="math" f={f} from={-90} m={MB} a={a} r={0.64} h={1.2} mid={[0.0, 1.02, -0.1]} near={2} n={110} light={0.36} seed={2} clear={0.3} eye={cam.pos} /></>); }, { grade: HOME, dof: { blur: 4, focus: [0, 1.2, -0.2] }, bloom: 0.6 });
const h2 = sh("h2-hand", CUT.h2, CUT.m1, "interior", move(CUT.h2, CUT.m1, [-0.34, 1.1, 0.66], [-0.28, 1.0, 0.58], [0.0, 0.79, 0.09], [0.0, 0.79, 0.09], 42, 40),
  ({ f, cam }) => { const a = hook(f); return (<><Room f={f} k={1} color={GLOW.math} target={[0, 0.9, 0]} size={0.9} wind={1} /><Book kind="math" matrix={MB} glow={0.3} /><Him a={a} hands={[palmOn(a, f)]} {...lit(1)} /><Storm kind="math" f={f} from={CUT.h2 - 9} m={MB} a={a} r={0.42} h={0.9} mid={[-0.02, 0.82, 0.14]} n={90} light={0.36} near={0} clear={0.12} seed={4} eye={cam.pos} /></>); }, { grade: HOME, dof: { blur: 5, focus: [0, 0.78, 0.12] }, bloom: 0.6 });

// ================================================================ m1: bored, one lazy finger on the closed textbook, half a second of nothing, then the storm
const M1 = { poke: W.touch1, go: W.math1 + 13 };
const m1 = sh("m1-math", CUT.m1, CUT.m2, "interior", move(CUT.m1, CUT.m2, [0.1, 1.26, 1.95], [0.06, 1.27, 1.6], [0.02, 0.92, -0.1], [0.01, 0.87, -0.1], 42, 42),
  ({ f, cam }) => {
    const g = M1.go, k = ss(g, g + 12, f), up = ss(g, g + 9, f), tap = Math.max(1 - ss(M1.poke - 9, M1.poke, f), 0.55 * Math.sin(Math.PI * clamp01((f - M1.poke - 4) / 9)));
    const a = act(f, ST.seat, sit(20, { spine: [lerp(22, 6, up), 0, lerp(-9, 0, up)], neck: [lerp(4, 0, up), 0, lerp(-6, 0, up)], head: [lerp(4, -3, up), 0, lerp(-12, 2, up)] }), { look: [lerp(-4, 6 * S((f - g) / 12), up), lerp(-16, 2, up), 0], ...exprs(f, [[0, "tired"], [g + 2, "alarm"], [g + 32, "wonder"]]) }, lerp(0.35, 1, up));
    const T = v3(new THREE.Vector3(0.02, BOOK.math.t, -0.03).applyMatrix4(MB)), right = touch(-1, T, [0.32, -0.42, 0.85], [0.1, -0.9, -0.42], { up: 0.05 * tap });
    const cheek = youPoint(placed(HERO, a), "head", [0.125, 0.05, 0.075]);
    const fist = handPose({ index: [0, 70, 88], middle: [0, 72, 90], ring: [0, 74, 90], pinky: [0, 76, 90], thumb: [0.07, 0.045, 0.012] });
    const prop: FH = { side: 1, wrist: [cheek.x + 0.03, cheek.y - 0.105, cheek.z - 0.01], dir: [-0.12, 1, 0.05], palm: [-0.55, 0.1, -0.8], pose: fist, pole: [0.75, -0.9, 0.25], s: 1.15 }, off = hnd(a, 1, [0.33, 0.98, 0.24], [0.25, 0.92, 0.2], [-0.2, 0.1, 1], HAND.open, { pole: [0.9, -0.5, 0], s: 1.15 });
    return (<><Room f={f} k={k} color={GLOW.math} target={[0, 0.95, -0.05]} size={1.6} /><Book kind="math" matrix={MB} glow={0.4 * k} /><Him a={a} hands={[right, mixH(prop, off, up)]} {...lit(k)} /><Storm kind="math" f={f} from={g - 13} m={MB} a={a} k={ss(g - 1, g + 9, f)} r={0.62} h={1.95} mid={[0, 1.0, -0.12]} clear={0.32} n={120} light={0.4} seed={2} eye={cam.pos} /></>);
  }, { grade: HOME, dof: { blur: 3, focus: [0, 1.15, -0.2] } });

// ================================================================ m2: a sheet covered with formulas; he puts the last full stop without looking
const SC: V3 = [0.03, H + 0.0085, 0.2], SY = 0.12, SW = 0.3, SHh = SW * 1.414;
const PX: V3 = [-Math.cos(SY), 0, S(SY)], PY: V3 = [S(SY), 0, Math.cos(SY)];
const onSheet = (u: number, v: number): V3 => [SC[0] + PX[0] * (u - 0.5) * SW + PY[0] * (0.5 - v) * SHh, SC[1], SC[2] + PX[2] * (u - 0.5) * SW + PY[2] * (0.5 - v) * SHh];
const PINCH = pinchPose({ thumb: [0.108, 0.05, 0.037], index: [0.121, 0.046, 0.024], middle: [0.116, 0.053, 0.012], ring: [-2, 58, 70], pinky: [-7, 62, 74] });
const penHand = (T: V3): { h: FH; m: THREE.Matrix4 } => { const s = 1.15, q = new THREE.Vector3(0.116, 0.051, 0.026), t = new THREE.Vector3(0.45, 0.86, 0.12).normalize(), dir: V3 = [0.62, -0.18, 0.74], palm: V3 = [0.3, -0.93, 0.05], h: FH = { side: -1, wrist: T, dir, palm, pose: PINCH, pole: [-0.9, 0.1, -0.3], s }, R = handM(h).setPosition(0, 0, 0), off = q.clone().addScaledVector(t, 0.05).applyMatrix4(R); h.wrist = [T[0] - off.x, T[1] - off.y, T[2] - off.z]; const ax = t.clone().applyMatrix4(R).normalize().negate(), x = new THREE.Vector3(1, 0, 0).addScaledVector(ax, -ax.x).normalize(), z = x.clone().cross(ax); return { h, m: new THREE.Matrix4().makeBasis(x, ax, z).setPosition(...T) }; };
const Sheet: React.FC<{ m: THREE.Matrix4; n: number; w?: number }> = ({ m, n, w = SW }) => <mesh matrixAutoUpdate={false} matrix={m} layers={NOINK} receiveShadow material={memo(`h19:sheet${n}`, () => new THREE.MeshStandardMaterial({ map: formulaT(n), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }))} geometry={memo(`h19:sheetG${w}`, () => new THREE.PlaneGeometry(w, w * 1.414))} />;
const sheetM = (c: V3, yaw: number) => new THREE.Matrix4().makeBasis(new THREE.Vector3(-Math.cos(yaw), 0, S(yaw)), new THREE.Vector3(S(yaw), 0, Math.cos(yaw)), new THREE.Vector3(0, 1, 0)).setPosition(...c);
const m2 = sh("m2-sheet", CUT.m2, CUT.k1, "interior", move(CUT.m2, CUT.k1, [1.18, 1.72, 0.04], [1.12, 1.67, -0.02], [0.0, 0.92, -0.1], [0.0, 0.93, -0.1], 49, 48),
  ({ f }) => {
    const dot = W.math2 + 1, wr = f < dot - 7, hop = Math.max(0, Math.sin(Math.PI * clamp01((f - dot + 7) / 7))), lift = ss(dot + 3, dot + 10, f), T0 = onSheet(0.8 + 0.1 * clamp01((f - CUT.m2) / (dot - 7 - CUT.m2)), 0.957), E = onSheet(0.955, 0.965), T = lerp3(T0, E, ss(dot - 7, dot, f)); if (wr) { T[2] += 0.004 * S(f * 1.9); T[0] += 0.002 * S(f * 1.2); }
    const pen = penHand([T[0], T[1] + 0.03 * hop + 0.05 * lift, T[2]]);
    const a = act(f, ST.seat, sit(13, { spine: [13, 14, 0], neck: [0, 12, 0], head: [-2, 0, -4] }), { look: [46, 4 + 3 * lift, 3], ...exprs(f, [[0, "smirk"], [dot + 2, "eyebrow"]]) }, 0.5);
    return (<><Room f={f} k={0} target={[0, 0.85, 0]} size={1.3} key0={[0.75, 0.75, 0.05]} sheets={false} noLamp />
      <Sheet m={sheetM(SC, SY)} n={0} /><Sheet m={sheetM([0.33, H + 0.0035, 0.26], -0.45)} n={2} w={0.22} /><Sheet m={sheetM([-0.3, H + 0.0035, 0.32], 0.5)} n={3} w={0.22} /><Sheet m={sheetM([0.02, H + 0.0015, 0.42], 0.25)} n={4} w={0.22} />
      {f >= dot ? <mesh position={[E[0], E[1] + 0.0012, E[2]]} rotation={[-Math.PI / 2, 0, 0]} material={memo("h19:dot", () => new THREE.MeshBasicMaterial({ color: "#23304f", polygonOffset: true, polygonOffsetFactor: -4 }))} layers={NOINK}><circleGeometry args={[0.0042, 20]} /></mesh> : null}
      <Him a={a} hands={[pen.h, hnd(a, 1, [0.24, 0.61, 0.2], [-0.3, -0.35, 0.9], [-0.1, -0.95, -0.35], HAND.rest, { pole: [0.9, 0.3, -0.6] })]} /><group matrixAutoUpdate={false} matrix={pen.m}><Pencil color={memo("h19:pen", () => new THREE.MeshStandardMaterial({ color: "#e0a63c", roughness: 0.6 }))} /></group></>);
  }, { grade: HOME, dof: { blur: 3, focus: [0, 0.95, -0.05] } });

// ================================================================ k1: one finger on the karate book, and the hands fly up by themselves
const KB = flatBook(0, 0.12, -0.12);
const K1 = { hit: W.touch2 + 4, go: W.touch2 + 8 };
const guard = (a: Act, f: number, u = 1): FH[] => [hnd(a, -1, [-0.15, 1.06 + 0.006 * S(f / 3), 0.25], [0.16, 0.92, 0.36], [0.85, -0.15, 0.4], BLADE, { pole: [-0.9, -0.5, 0.1] }), hnd(a, 1, [0.13, 1.17 + 0.006 * S(f / 3 + 1), 0.38 * u], [-0.12, 0.88, 0.45], [-0.8, -0.1, 0.55], BLADE, { pole: [0.9, -0.5, 0.2] })];
const k1 = sh("k1-karate", CUT.k1, CUT.k2, "interior", move(CUT.k1, CUT.k2, [-0.78, 1.3, 1.82], [-0.54, 1.24, 1.9], [0.0, 1.03, -0.12], [0.0, 1.04, -0.12], 44, 44),
  ({ f, cam }) => {
    const g = K1.go, k = ss(g, g + 10, f), up = ss(g + 5, g + 13, f), over = Math.exp(-(((f - g - 15) / 4) ** 2)), sd = ss(g + 17, g + 25, f) * (1 - ss(g + 31, g + 39, f));
    const a = act(f, ST.stand, stand({ pelvis: [lerp(13, 2, up), 0, 0], spine: [lerp(12, -2 - 4 * over, up), lerp(0, 10, up), 0], neck: [lerp(-6, 0, up), 0, 0], hipL: [lerp(-14, -4, up), 0, 9], hipR: [lerp(-14, 4, up), 0, -9], knL: lerp(2, 12, up), knR: lerp(2, 12, up), ground: true }), { look: [lerp(-6, lerp(14, -30, sd), up), lerp(-4, -8, up), 0], ...exprs(f, [[-20, "curious"], [g + 4, "alarm"]]) }, 0.6);
    const right = touch(-1, v3(new THREE.Vector3(0.015, BOOK.karate.t, 0.02).applyMatrix4(KB)), [0.26, -0.62, 0.74], [0.1, -0.8, -0.6], { up: 0.07 * (1 - ss(CUT.k1, K1.hit, f)) }), G = guard(a, f, 1 + 0.12 * over);
    return (<><Room f={f} k={k} color={GLOW.karate} target={[0, 1.05, -0.1]} size={1.6} away={1} /><Book kind="karate" matrix={KB} glow={0.4 * k} /><Him a={a} hands={[mixH(right, G[0], up), mixH(deskHand(a, 1, 0.24, 0.365), G[1], up)]} {...lit(k)} /><Storm kind="karate" f={f} from={g - 13} m={KB} a={a} k={ss(g - 1, g + 8, f)} r={0.64} h={1.95} mid={[0, 1.08, -0.1]} clear={0.36} n={120} light={0.4} seed={3} eye={cam.pos} /></>);
  }, { grade: HOME, dof: { blur: 3, focus: [0, 1.2, -0.15] } });

// ================================================================ k2: the desk in two halves; he looks at his own hand
const BR = W.break1;
const k2 = sh("k2-break", CUT.k2, CUT.d1, "interior", move(CUT.k2, CUT.d1, [0.5, 1.5, 2.95], [0.34, 1.42, 2.62], [0.02, 0.83, 0.1], [0.0, 0.9, 0.0], 45, 44),
  ({ f }) => {
    const t = f - BR, wind = ss(CUT.k2 - 2, BR - 3, f), down = ss(BR - 3, BR + 1, f), look = ss(BR + 17, BR + 28, f), rec = ss(BR + 7, BR + 17, f);
    const a = act(f, ST.stand, stand({ pelvis: [lerp(0, 16, down) * (1 - rec), 0, 0], spine: [lerp(-6, 15, down) * (1 - rec) + 2 * rec, lerp(-16, 10, down) * (1 - rec), 0], hipL: [-16 * down * (1 - rec) - 3, 0, 10], hipR: [-16 * down * (1 - rec) - 3, 0, -10], knL: 16 * (1 - rec) + 4, knR: 16 * (1 - rec) + 4, ground: true }), { look: [lerp(0, -13, look), lerp(lerp(-10, -12, down), -14, rec), -4 * look], ...exprs(f, [[0, "determined"], [BR + 8, "shock"], [BR + 26, "panic"]]) }, 0.5);
    const upH = hnd(a, -1, [-0.31, lerp(1.22, 1.36, wind), 0.06], [0.1, 0.96, 0.2], [0.95, 0, -0.2], BLADE, { pole: [-0.9, 0.3, 0.2] }), y = Math.max(H - 0.06, H + 0.03 - 0.03 * Math.max(0, t) ** 1.5), hit = hnd(a, -1, [-0.03, y, 0.34], [0.06, -0.12, 1], [1, 0, 0.0], BLADE, { pole: [-0.9, 0.5, -0.4] });
    const mine = hnd(a, -1, [-0.15, 1.1 + 0.004 * S(f * 2.2), 0.3], [0.1, 1, 0.12], [0.2, 0.05, -1], HAND.open, { pole: [-0.9, -0.5, 0.1] });
    const r = down < 1 ? mixH(upH, hit, down) : arc(mixH(hit, mine, rec), 0), left = mixH(hnd(a, 1, [0.17, 0.98, 0.12], [-0.2, 0.3, 0.95], [-1, 0, -0.1], BLADE, { pole: [0.9, -0.2, -0.4] }), hnd(a, 1, [0.33, 0.86, 0.2], [0.3, 0.3, 0.9], [0, -0.9, 0.3], HAND.open, { pole: [0.9, -0.1, -0.4] }), rec);
    const g = clamp01((t - 2) / 13), e = g * g * (3 - 2 * g), KM = t < 0 ? KB : onHalf(1, t, lerp(0.09, 0.2, e), lerp(0.12, 0.2, e), 0.003, [0, Math.PI - 0.12 - 0.5 * e, 0]);
    return (<><Room f={f} t={t} k={0} target={[0, 0.8, 0.1]} size={1.9} away={1} /><Book kind="karate" matrix={KM} /><Him a={a} hands={[r, left]} /><Chips t={t} /><Dust t={t} /></>);
  }, { grade: HOME, dof: { blur: 1.2, focus: [0, 1.0, 0.1] }, kicks: [[BR, 5]] });

// ================================================================ d1: the diary on the wreck. Nobody is looking
const T1 = 400;                                                         // the wreck long after the blow
const DX = -0.36, DZ = 0.27, DN: V3 = [Math.sin(0.4266), Math.cos(0.4266), 0], DB = () => onHalf(-1, T1, DX, DZ, 0.006, [0, Math.PI + 0.1, 0]);
const D1 = { hit: W.diary - 4, go: W.diary - 1 };
const diaryTouch = (up = 0): FH => touch(-1, v3(new THREE.Vector3(-0.02, BOOK.diary.t, -0.01).applyMatrix4(DB())), [-0.14, -0.5, 0.86], [0.1, -0.85, -0.45], { up, n: DN });
const d1 = sh("d1-diary", CUT.d1, CUT.d2, "interior", move(CUT.d1, CUT.d2, [0.42, 1.34, 1.85], [0.2, 1.26, 1.6], [-0.08, 0.76, -0.1], [-0.12, 0.74, -0.08], 46, 46),
  ({ f, cam }) => {
    const g = D1.go, k = ss(g, g + 9, f), L = ss(CUT.d1 + 1, CUT.d1 + 8, f) * (1 - ss(CUT.d1 + 11, CUT.d1 + 19, f)), R = ss(CUT.d1 + 11, CUT.d1 + 19, f) * (1 - ss(D1.hit - 9, D1.hit - 2, f)), on = ss(D1.hit - 14, D1.hit, f);
    const a = act(f, ST.kneel, kneel({ spine: [lerp(8, 15, on), 6 * L - 6 * R - 6 * on, 0] }), { look: [36 * L - 34 * R - 12 * on, lerp(0, -9, on), 0], ...exprs(f, [[0, "wary"], [D1.hit - 4, "curious"], [g + 5, "wonder"]]) }, 0.7);
    return (<><Room f={f} t={T1} k={k} color={GLOW.diary} target={[0, 0.75, 0]} size={1.6} away={1} /><Book kind="diary" matrix={DB()} glow={0.4 * k} /><Him a={a} hands={[diaryTouch(0.16 * (1 - on)), hnd(a, 1, [0.2, 0.6, 0.3], [-0.1, -0.3, 0.95], [0, -1, -0.2], HAND.rest, { pole: [0.9, 0.2, -0.4] })]} {...lit(k)} feet={false} /><Storm kind="diary" f={f} from={g} m={DB()} a={a} r={0.6} h={1.1} n={64} seed={5} eye={cam.pos} /></>);
  }, { grade: HOME, dof: { blur: 3, focus: [-0.1, 1.0, -0.2] } });

// ================================================================ d2: his face: curiosity, then horror; the hand jumps away and is wiped on the sweatshirt
const d2 = sh("d2-hadnt", CUT.d2, CUT.i1, "interior", move(CUT.d2, CUT.i1, [-0.12, 1.18, 1.1], [-0.06, 1.18, 0.88], [-0.02, 0.97, -0.3], [-0.02, 0.98, -0.3], 43, 42),
  ({ f, cam }) => {
    const h = W.wish - 5, y = ss(h, h + 7, f), wipe = ss(h + 15, h + 22, f), rub = wipe * S((f - h) / 2.6);
    const a = act(f, ST.kneel, kneel({ spine: [lerp(13, 2, y), -6 * (1 - y), 2 * rub * 0.6], neck: [lerp(0, -4, y), 0, 0] }), { look: [lerp(-12, lerp(-8, 4, wipe), y), lerp(-5, -2, y), 3 * y], ...exprs(f, [[0, "wonder"], [CUT.d2 + 6, "eyebrow"], [h, "scream"], [W.hadntEnd + 5, "panic"]]) }, 0.7);
    const off = hnd(a, -1, [-0.24, 0.79, 0.3], [-0.2, 0.9, 0.3], [0.1, -0.25, 1], HAND.open, { pole: [-0.9, -0.6, 0.1] }), chest = hnd(a, -1, [-0.12 + 0.012 * rub, 0.71 + 0.034 * rub, 0.205], [0.92, 0.22, 0.16], [0.1, 0.05, -1], HAND.rest, { pole: [-0.9, -0.5, 0.2] });
    return (<><Room f={f} t={T1} k={1} color={GLOW.diary} target={[0, 1.0, -0.3]} size={1.2} away={1} /><Book kind="diary" matrix={DB()} glow={0.4} /><Him a={a} hands={[mixH(mixH(diaryTouch(), off, y), chest, wipe)]} {...lit(1)} feet={false} /><Storm kind="diary" f={f} from={D1.go} m={DB()} a={a} r={0.56} h={1.5} mid={[0, 0.98, -0.25]} clear={0.3} near={2} n={56} seed={5} eye={cam.pos} /></>);
  }, { grade: HOME, dof: { blur: 4, focus: [0, 1.15, -0.3] }, bloom: 0.55 });

// ================================================================ i1: a dictionary as thick as a brick
/** drawn a third bigger than a normal dictionary; it bridges the two halves */
const IK = 1.34, IB = mtx([0.0, surfY((BOOK.dict.w * IK) / 2) + 0.012, 0.18], [0, Math.PI - 0.06, 0], IK);
const I1 = { hit: W.italian1 - 3, go: W.italian1 };
const i1 = sh("i1-dict", CUT.i1, CUT.r1, "interior", move(CUT.i1, CUT.r1, [-0.5, 0.98, 1.5], [-0.3, 1.06, 1.62], [0.0, 0.71, -0.15], [0.0, 0.75, -0.15], 46, 47),
  ({ f, cam }) => {
    const g = I1.go, k = ss(g, g + 9, f), on = ss(CUT.i1 + 2, I1.hit, f), up = ss(g + 4, g + 14, f);
    const a = act(f, ST.kneel, kneel({ spine: [lerp(4, 9, on) - 6 * up, 0, 0], head: [-2, 0, lerp(-6, 4, up)] }), { look: [lerp(6, 0, on), lerp(-17, -3, up), 0], ...exprs(f, [[0, "peek"], [g + 3, "wonder"], [g + 13, "smile"]]) }, 0.7);
    const r = touch(-1, v3(new THREE.Vector3(0.02, BOOK.dict.t, 0.03).applyMatrix4(IB)), [0.2, -0.45, 0.87], [0.1, -0.88, -0.45], { up: 0.11 * (1 - on) + 0.012 * S(f / 1.7) * (1 - on) });
    return (<><Room f={f} t={T1} k={k} color={GLOW.dict} target={[0, 0.8, -0.1]} size={1.5} away={1} /><Book kind="dict" matrix={IB} glow={0.4 * k} /><Him a={a} hands={[r, hnd(a, 1, [0.24, 0.85, 0.2], [0.05, 0.92, 0.25], [-0.3, 0.05, 1], HAND.open, { pole: [0.9, -0.6, 0] })]} {...lit(k)} feet={false} /><Storm kind="dict" f={f} from={g - 13} m={IB} a={a} k={ss(g - 1, g + 8, f)} r={0.62} h={1.95} mid={[0, 0.86, -0.15]} clear={0.34} n={120} light={0.4} seed={6} eye={cam.pos} /></>);
  }, { grade: HOME, dof: { blur: 3, focus: [0, 0.95, -0.2] } });
void u01; void toW; void D2R; void POINT;
export const shots_home = (): Shot[] => [h1, h2, m1, m2, k1, k2, d1, d2, i1];
