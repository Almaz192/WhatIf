// What If 20 "Copy Yourself", the jobs of four, five and six (agent J): g4 the yarn at Grandma's, g4b the portrait is changed, g5 the teeth, g5b his own tooth, g6 yelled at for him.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { CopyMan } from "../../world/copy/kit";
import { BA, Bath, Brush, BRUSH, BrokenVase, Cup, facePt, Foam, GR, GranRoom, Lolly, Lounge, Mouth, Needle, Placket, Portrait, PH, PW, Scarf, Skein, SoccerBall, Star, Tooth, useStageQ, Yarn, YarnBasket } from "../../world/copy/jobs";
import { GranHair } from "../../world/unrob/homeProps";
import { Act, clamp01, dirW, exprs as exprs0, FH, FIST, gripPole, HAND, handPose, hnd, lerp, lerp3, liveOn, Man, mixPose, move, mtx, pathLen, placed, POINT, PoseDef, S, sh, ss, STAND, toW, tt, V3, v3, walkAct, withHands, youMats } from "./act";
import { GRANDMA as GRANDMA0, HERO, MOM as MOM0 } from "./cast";
import { CUT, W } from "./timeline";

const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { side: a.side, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [a.side * 0.9, 0.3, -0.2], b.pole ?? [b.side * 0.9, 0.3, -0.2], t), s: lerp(a.s ?? 1.2, b.s ?? 1.2, t) });
const exprs = (f: number, k: Parameters<typeof exprs0>[1]) => { const e = exprs0(f, k); return { ...e, blink: e.blink ?? 0 }; };
type P = { position: V3; rotationY: number };
const act = (f: number, at: P, base: PoseDef, pose: Partial<PoseDef>, o: Partial<Act>, k = 0.8): Act => ({ pose: liveOn({ ...base, ...pose } as Record<string, unknown>, f, k), t: tt(f), ...at, expr: "neutral", ...o });
/** the matrix of the head bone with these hands */
const headOf = (s: typeof HERO, a: Act, hands: FH[]) => youMats(placed(s, hands.length ? withHands(s, a, hands) : a)).head;
const at = (m: THREE.Matrix4, p: V3): V3 => v3(new THREE.Vector3(...p).applyMatrix4(m));
const dirM = (m: THREE.Matrix4, d: V3): V3 => v3(new THREE.Vector3(...d).transformDirection(m));
/** a frame from its up (y) and front (z) directions */
const basis = (c: V3, y: V3, z: V3): THREE.Matrix4 => { const Y = new THREE.Vector3(...y).normalize(), Z = new THREE.Vector3(...z); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z).setPosition(...c); };
/** the hero's lolly in the corner of his mouth: the sweet is inside, the cheek is round, the stick wags */
const LollyIn: React.FC<{ m: THREE.Matrix4; wag?: number }> = ({ m, wag = 0 }) => { const c = facePt(0.05, -0.108, -0.018), d = new THREE.Vector3(0.86, -0.3 + 0.16 * wag, 0.42).normalize(); return (<><Lolly matrix={m.clone().multiply(basis(c, v3(d.clone().negate()), [0, 1, 0.2]))} /></>); };
/** their tops without the white shirt panel: plain and closed (stripes of the same colour = no pouch), the buttoned front is drawn by Placket. Only here */
const plain = (s: typeof HERO): typeof HERO => ({ ...s, top: "sweat", stripes: s.hoodie });
const GRANDMA = plain(GRANDMA0), MOM = plain(MOM0);
const spineOf = (s: typeof HERO, a: Act, hands: FH[]) => youMats(placed(s, withHands(s, a, hands))).spine;
const Granny: React.FC<{ a: Act; hands: FH[] }> = ({ a, hands }) => (<><Man s={GRANDMA} a={a} hands={hands} seed={12} /><Placket m={spineOf(GRANDMA, a, hands)} color={GRANDMA.hoodie} button="#f3e3c0" build={GRANDMA.build} /><GranHair m={headOf(GRANDMA, a, hands)} /></>);

// ================================================================ g4: number four holds the wool, Grandma cannot take her eyes off him
const chairSeat = (c: { p: V3; yaw: number }, z: number): P => ({ position: toW({ position: c.p, rotationY: c.yaw }, [0, 0, z]), rotationY: c.yaw });
const F4 = chairSeat(GR.chairA, 0.09), G4 = chairSeat(GR.chairB, 0.1), GK = GRANDMA.height ?? 1;
const SIT4: PoseDef = { root: [0, -0.232, 0], spine: [4, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], ikFL: { ankle: [0.12, 0.08, 0.4], yaw: 6 }, ikFR: { ankle: [-0.12, 0.08, 0.38], yaw: 6 }, shL: [-24, 0, 12], elL: -62, shR: [-24, 0, -12], elR: -62 };
const SITG: PoseDef = { ...SIT4, root: [0, -0.165, 0], ikFL: { ankle: [0.1, 0.08, 0.4], yaw: 4 }, ikFR: { ankle: [-0.1, 0.08, 0.42], yaw: 4 } };
const g4 = sh("g4", CUT.g4, CUT.g4b, "interior", move(CUT.g4, CUT.g4b, [-0.06, 1.24, 3.08], [0.02, 1.2, 2.84], [0.03, 0.98, 0], [0.035, 0.99, 0], 42.5),
  ({ f }) => {
    const rock = S(f / 7), kn = f / 3.2, nod = ss(W.visits, W.visits + 5, f) * (1 - ss(W.visits + 7, W.visits + 14, f));
    const a4 = act(f, F4, SIT4, { spine: [2, 0, 2 * rock] }, { look: [22, -1 - 6 * nod, 5], ...exprs(f, [[0, "smile"], [W.grandma + 2, "relieved"], [W.grandmaEnd + 4, "smile"]]) });
    const y = 0.93 + 0.012 * rock, hands4 = ([1, -1] as const).map((q) => hnd(a4, q, [q * 0.19, y + q * 0.014 * rock, 0.235], [-q * 0.04, 1, 0.08], [-q, 0, 0.08], HAND.open, { pole: [q * 0.55, -0.8, 0.45] }));
    const sk = mtx(toW(a4, [0, y + 0.078, 0.25]), [0, (F4.rotationY * Math.PI) / 180, -0.075 * rock]);
    const ag = act(f, G4, SITG, { spine: [7, 0, 3] }, { look: [-27 + 2 * S(f / 9), 5, -7], ...exprs(f, [[0, "tender"], [W.visits + 6, "smile"], [W.grandma + 6, "tender"]]) });
    const kp = (p: V3) => toW(ag, p, GK), c = S(kn), s = S(kn + 1.6), rP = kp([-0.105, 0.86 + 0.012 * c, 0.27]), lP = kp([0.105, 0.86 - 0.012 * c, 0.27]), rD = dirW(ag, [0.66 + 0.06 * s, 0.62, 0.3 + 0.12 * c]), lD = dirW(ag, [-0.66, 0.62 + 0.05 * s, 0.32 - 0.12 * c]);
    const along = (p: V3, d: V3, u: number): V3 => v3(new THREE.Vector3(...p).addScaledVector(new THREE.Vector3(...d).normalize(), u));
    const handsG = [gripPole(-1, rP, rD, dirW(ag, [0.25, -0.85, -0.3]), { pole: dirW(ag, [-0.95, -0.2, -0.25]) }), gripPole(1, lP, lD, dirW(ag, [-0.25, -0.85, -0.3]), { pole: dirW(ag, [0.95, -0.2, -0.25]) })];
    const from = at(sk, [0.2, -0.05, 0.05]), to = kp([-0.01, 0.955, 0.33]), mid: V3 = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 0.17 + 0.02 * rock, (from[2] + to[2]) / 2 + 0.06];
    return (<><GranRoom target={[0.1, 0.8, 0.1]} size={1.6} />
      <CopyMan n={4} f={f} a={a4} hands={hands4} /><Skein matrix={sk} />
      <Granny a={ag} hands={handsG} /><Needle a={along(rP, rD, -0.045)} b={along(rP, rD, 0.2)} /><Needle a={along(lP, lD, -0.045)} b={along(lP, lD, 0.2)} />
      <Scarf matrix={mtx(kp([0, 0.955, 0.325]), [0, (G4.rotationY * Math.PI) / 180, 0.04 * c])} pts={[[0, 0], [-0.1, 0.03], [-0.165, 0.07], [-0.185, 0.13], [-0.27, 0.165], [-0.42, 0.165]]} w={0.17} />
      <Yarn pts={[from, lerp3(from, mid, 0.55), mid, lerp3(mid, to, 0.55), to]} /></>);
  }, { dof: { blur: 2.4, focus: [-0.2, 1.1, 0.35] } });

// ================================================================ g4b: the portrait of the hero goes into the basket, number four gets the nail
const NAIL = GR.nail, HANG: V3 = [NAIL[0], NAIL[1] - PH / 2 - 0.045, NAIL[2] + 0.004], FLAT = handPose({ index: [6, 10, 14], middle: [0, 10, 14], ring: [-6, 12, 16], pinky: [-13, 14, 20], thumb: [0.082, 0.056, 0.05] });
/** a hand that holds a frame by its rim: e = the point of the rim (frame space), inw = the direction inwards; the fingers behind, the thumb in front */
const rim = (side: 1 | -1, m: THREE.Matrix4, e: XY, inw: V3, pole: V3): FH => { const s = 1.14, d = dirM(m, inw), n = dirM(m, [0, 0, 1]), c = new THREE.Vector3(...at(m, [e[0], e[1], 0])).addScaledVector(new THREE.Vector3(...d), -0.062 * s).addScaledVector(new THREE.Vector3(...n), -0.022 * s); return { side, wrist: v3(c), dir: d, palm: n, pose: FLAT, pole, s }; };
type XY = [number, number];
const g4b = sh("g4b", CUT.g4b, CUT.g5, "interior", move(CUT.g4b, CUT.g5, [1.16, 1.26, 1.56], [1.22, 1.24, 1.38], [1.49, 1.2, -1.3], [1.55, 1.2, -1.3], 36.5, 39.5),
  ({ f }) => {
    const t = f - CUT.g4b, off = ss(-5, 7, t), go = 10, fl = clamp01((t - go) / 7), up = ss(12, 25, t), love = ss(31, 38, t), fix = t > 24 ? S((t - 24) / 1.7) * Math.exp(-(t - 24) / 5) : 0, hop = t < go + 7 ? 0 : Math.abs(S((t - go - 7) / 2.6)) * Math.exp(-(t - go - 7) / 5);
    const B = GR.basket, p0: V3 = [HANG[0] - 0.02 * off, HANG[1] + 0.05 * off, HANG[2] + 0.13 * off], p1: V3 = [B[0] - 0.01, B[1] + 0.235, B[2] + 0.02], q = fl * fl;
    const old = t < go ? mtx(p0, [0, 0, 0.1 * off]) : mtx([lerp(p0[0], p1[0], fl), lerp(p0[1], p1[1], q) + 0.05 * S(Math.PI * Math.min(1, fl * 1.1)) * (1 - fl) + 0.012 * hop, lerp(p0[2], p1[2], fl)], [-0.2 * fl, 0.12 * fl, 0.1 + 0.2 * fl + 0.03 * hop]);
    const LOW: V3 = [1.63, 1.0, -0.72], arc = S(Math.PI * up), np: V3 = [lerp(lerp(LOW[0], HANG[0] - 0.055, ss(0, 0.45, up)), HANG[0], ss(0.72, 1, up)), lerp(LOW[1], HANG[1], up) + 0.02 * arc, lerp(LOW[2], HANG[2], ss(0.3, 0.95, up))], neu = mtx(np, [-0.04 * (1 - up), 0.1 * (1 - up), -0.1 * (1 - up) + 0.09 * fix]);
    const a = act(f, { position: [1.77, 0, -1.02], rotationY: -72 }, STAND, { spine: [lerp(6 + 4 * off * (1 - fl) - 5 * arc + 2 * up, -2, love), 0, 0], pelvis: [-2 * love, 0, 0] }, { look: [lerp(lerp(-26, 10, ss(go, go + 4, t)), -24, ss(16, 22, t)), lerp(lerp(8, -12, ss(go, go + 4, t)), 7, ss(16, 24, t)), lerp(0, -9, ss(34, 42, t))], ...exprs(f, [[0, "deadpan"], [CUT.g4b + 15, "smile"], [CUT.g4b + 33, "tender"]]) }, 0.6);
    const ex = PW / 2 + 0.03, r0 = rim(-1, old, [ex, -0.06], [-1, 0.05, 0], [0.2, -1, -0.1]), free = hnd(a, -1, [-0.2, 1.12 * GK + 0.02, 0.32], [0.2, 0.1, 1], [0.2, -1, 0], HAND.open, { pole: [0, -1, -0.2] }), r1 = rim(-1, neu, [ex, 0.03], [-1, 0.05, 0], [0.2, -1, -0.1]);
    const cl = (q: 1 | -1) => hnd(a, q, [q * 0.045, 1.09 + 0.004 * S(f / 6), 0.235], [-q * 0.42, 0.88, 0.1], [-q * 0.75, -0.2, -0.6], HAND.relaxed, { k: GK, pole: [q * 0.8, -0.7, 0], s: 1.14 });
    const R1 = t < go ? r0 : mixH(mixH({ ...r0, wrist: at(mtx(p0, [0, 0, 0.1]), [ex + 0.07, -0.06, -0.02]) }, free, ss(go, go + 3, t)), r1, ss(13, 18, t)), L1 = rim(1, neu, [ex - 0.06, -PH / 2 - 0.03], [-0.35, 1, 0], [1, -0.35, -0.5]), R = mixH(R1, cl(-1), love), L = mixH(L1, cl(1), ss(17, 24, t));
    return (<><GranRoom target={[1.45, 1.1, -1.0]} size={1.25} sun={[-0.5, 0.75, 0.95]} /><mesh position={[NAIL[0], NAIL[1], NAIL[2] + 0.014]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.0055, 0.0055, 0.03, 12]} /><meshStandardMaterial color="#4a3a30" roughness={0.4} /></mesh>
      <YarnBasket p={B} hop={hop} /><Portrait who="you" matrix={old} /><Portrait who="four" matrix={neu} /><Granny a={a} hands={[R, L]} /></>);
  }, { dof: { blur: 1.4, focus: [1.45, 1.2, -1.15] } });

// ================================================================ g5: number five brushes HIS teeth, the hero eats sweets
const B5: P = { position: BA.five, rotationY: 9 }, H5: P = { position: [BA.hero[0] - 0.02, 0, 0], rotationY: -10 };
const CUPG = handPose({ index: [3, 40, 44], middle: [0, 42, 46], ring: [-3, 44, 48], pinky: [-7, 48, 52], thumb: [0.076, 0.082, 0.03] }), THUMB = handPose({ index: [0, 84, 96], middle: [0, 84, 96], ring: [0, 84, 96], pinky: [0, 84, 96], thumb: [0.042, 0.012, 0.108] });
const G5: React.FC<{ f: number }> = ({ f }) => {
  const q = useStageQ(), out = ss(W.teeth1 - 5, W.teeth1 + 1, f), go = 1 - out, st = S(f * 1.25), sm = W.teeth1 + 2, shine = f < sm ? 0 : ss(sm, sm + 3, f) * (1 - 0.35 * ss(sm + 3, sm + 6, f)) * (1 - ss(sm + 12, sm + 17, f));
  const a5 = act(f, B5, STAND, { spine: [2 - 3 * out, 0, -1.5 * st * go], head: [-2 - 3 * out, 0, 1.2 * st * go] }, { look: [-6, 1 + 3 * out, 3 - 5 * out], ...exprs(f, [[0, "munch"], [sm - 1, "smirk"]]) });
  const m0 = headOf(HERO, a5, []), mouth = facePt(0.012 + 0.03 * st * go, -0.104, 0.024), tip = at(m0, mouth), Yb = dirM(m0, [0.93, 0.12 + 0.05 * st, -0.2]), Zb = dirM(m0, [0.1, 0, -1]);
  const inM = v3(new THREE.Vector3(...tip).addScaledVector(new THREE.Vector3(...Yb), -BRUSH.head)), outP = toW(a5, [-0.3, 1.2, 0.27]), Yo = dirW(a5, [0.25, 0.95, 0.1]), Zo = dirW(a5, [0.55, 0, 0.85]);
  const bm = basis(lerp3(inM, outP, out), lerp3(Yb, Yo, out), lerp3(Zb, Zo, out)), g = at(bm, [0, -0.03, 0]), yb = dirM(bm, [0, 1, 0]);
  const rh = gripPole(-1, g, yb, lerp3(dirW(a5, [0.05, -0.35, 0.94]), dirW(a5, [0.9, 0, 0.3]), out), { pole: [-0.75, -0.75, 0.1] });
  const cup = mtx(toW(a5, [0.115, 1.07 + 0.006 * st, 0.27]), [0, 0, 0]), lh = gripPole(1, v3(new THREE.Vector3(...at(cup, [0, 0.05, 0])).addScaledVector(new THREE.Vector3(...dirW(a5, [-0.95, 0, -0.15])), -0.022)), [0, 1, 0], dirW(a5, [-0.95, 0, -0.15]), { pose: CUPG, pole: dirW(a5, [0.35, -0.9, 0.35]) });
  const hands5 = [rh, lh], head5 = headOf(HERO, a5, hands5), up = ss(CUT.g5 - 6, CUT.g5 + 7, f), bob = S((f - CUT.g5) / 3.2) * Math.exp(-(f - CUT.g5) / 22) + 1.3 * (f > W.forYou1End - 5 ? S(Math.min(Math.PI, (f - W.forYou1End + 5) / 3)) : 0);
  const ah = act(f, H5, STAND, { spine: [1, 0, 2 + bob], head: [0, 0, 3] }, { look: [lerp(-24, 3, ss(W.teeth1 + 5, W.teeth1 + 10, f)), 1 - 2 * bob, 5], ...exprs(f, [[0, "smirk"], [W.teeth1 + 8, "smile"]]) });
  const th = hnd(ah, 1, [0.15, lerp(0.95, 1.12, up) + 0.018 * bob, 0.27], [-0.75, 0.22, 0.62], [-0.62, -0.05, -0.78], THUMB, { pole: [0.7, -0.75, 0], s: 1.24 });
  const headH = headOf(HERO, ah, [th]), tooth = at(head5, facePt(0.055, -0.09, 0.03));
  return (<><Bath target={[0, 1.2, 0]} size={1.2} />
    <CopyMan n={5} f={f} a={a5} hands={hands5} props={false} /><Mouth m={head5} kind={out > 0.5 ? "shine" : "brush"} sx={1.05} sy={out > 0.5 ? 1.12 : 1} /><Foam m={head5} f={f} k={1} left={out > 0.5} /><Brush matrix={bm} foam={0.6 + 0.4 * out} /><Cup matrix={cup} />
    <Man s={HERO} a={ah} hands={[th]} /><LollyIn m={headH} wag={S(f / 2.6)} /><Star p={tooth} s={0.088 * shine} rot={0.12 * (f - sm) * 0.16} q={q} /></>);
};
const g5 = sh("g5", CUT.g5, CUT.g5b, "bank", move(CUT.g5, CUT.g5b, [0.06, 1.46, 2.72], [-0.03, 1.45, 2.5], [0.0, 1.3, 0], [0.0, 1.32, 0], 37.5), ({ f }) => <G5 f={f} />, { dof: { blur: 2, focus: [0, 1.45, 0.12] } });

// ================================================================ g5b: "that's why YOUR teeth don't work"
const HB: P = { position: [BA.hero[0], 0, 0.02], rotationY: 4 };
const G5b: React.FC<{ f: number }> = ({ f }) => {
  const P0 = W.thats + 8, beat = (c: number) => (f < c - 1 ? 0 : f < c + 1 ? (f - c + 1) / 2 : Math.max(0, 1 - (f - c - 1) / 8)), pain = Math.max(beat(P0), beat(P0 + 11), beat(P0 + 21), beat(P0 + 31)), hurt = f >= P0 - 1, cheek = ss(P0 + 2, P0 + 9, f), lean = ss(P0, P0 + 6, f), itch = ss(W.workEnd - 7, W.workEnd - 1, f), scr = S(f * 1.5);
  const a = act(f, HB, STAND, { spine: [1 + 3 * lean, 0, -2 * lean], head: [2 * pain, 0, -5 * lean], shL: [2, 0, 8] }, { look: [lerp(-4, 7, lean), lerp(4, -1, lean) + 3 * pain, -5 * lean], expr: hurt ? "panic" : "smirk", blink: 0 });
  const L0 = hnd(a, 1, [0.27, 0.86, 0.12], [0.05, -1, 0.1], [-1, 0, 0.1], HAND.relaxed), L1 = hnd(a, 1, [0.195, 1.29 - 0.004 * pain, 0.125], [-0.13, 0.98, -0.12], [-0.93, -0.1, -0.35], HAND.open, { pole: [0.75, -0.8, 0.2], s: 1.16 });
  const R0 = hnd(a, -1, [-0.24, 1.09, 0.3], [0.1, 0.72, 0.6], [0.75, 0, 0.5], FIST, { pole: [-0.7, -0.8, 0] }), R1 = hnd(a, -1, [-0.27, 0.84, 0.14], [0, -1, 0.1], [1, 0, 0.1], HAND.relaxed), R2 = hnd(a, -1, [0.105 + 0.004 * scr, 1.15 + 0.022 * scr, 0.225], [0.93, 0.18 + 0.12 * scr, -0.12], [0.1, 0.05, -1], handPose({ index: [4, 34, 40], middle: [1, 36, 42], ring: [-4, 38, 44], pinky: [-10, 42, 48], thumb: [0.08, 0.05, 0.05] }), { pole: [-0.75, -0.5, 0.2] });
  const down = ss(P0 - 1, P0 + 6, f), R = mixH(mixH(R0, R1, down), R2, itch), L = mixH(L0, L1, cheek), hands = [L, R], m = headOf(HERO, a, hands), hold = gripPole(-1, toW(a, [-0.215, 1.16, 0.35]), dirW(a, [0.12, 0.95, 0.12]), dirW(a, [0.8, 0, 0.35]), { pole: [-0.7, -0.8, 0] }), Rr = down < 1 ? mixH(hold, R1, down) : R;
  const stick = basis(at(youHandM(Rr), [0.082, 0.034, down < 1 ? 0.135 : 0.135]), dirM(youHandM(Rr), [0, 0, 1]), dirW(a, [0, 0, 1]));
  return (<><Bath target={[0.3, 1.3, 0]} size={0.95} /><Man s={HERO} a={a} hands={[L, Rr]} /><Mouth m={m} kind={!hurt ? "rot" : "ouch"} sx={hurt ? 1.02 : 1.2} sy={hurt ? 1.12 + 0.14 * pain : 1.28} />
    {down < 1 ? <Lolly matrix={stick} /> : null}{hurt ? <Tooth m={m} k={pain} sx={1.02} sy={1.12 + 0.14 * pain} /> : null}</>);
};
/** the matrix of a hand (hand space to world) */
const youHandM = (h: FH) => basisX(h.wrist, h.dir, h.palm, h.side, h.s ?? 1.2);
const basisX = (w: V3, d: V3, p: V3, side: number, s: number) => { const x = new THREE.Vector3(...d).normalize(), y = new THREE.Vector3(...p); y.addScaledVector(x, -y.dot(x)).normalize(); const z = new THREE.Vector3().crossVectors(x, y).multiplyScalar(side < 0 ? 1 : -1); return new THREE.Matrix4().makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)).setPosition(...w); };
const g5b = sh("g5b", CUT.g5b, CUT.g6, "bank", move(CUT.g5b, CUT.g6, [0.2, 1.45, 2.1], [0.27, 1.46, 1.86], [0.33, 1.36, 0], [0.35, 1.37, 0], 35.5), ({ f }) => <G5b f={f} />, { dof: { blur: 3, focus: [0.3, 1.45, 0.15] } });

// ================================================================ g6: Mom yells at number six, the hero tiptoes out behind her back
const MP: P = { position: [0.64, 0, -0.14], rotationY: -58 }, SP: P = { position: [-0.42, 0, -0.1], rotationY: 22 }, MK = MOM.height ?? 1;
const PATH: V3[] = [[-0.5, 0, -1.5], [-0.2, 0, -1.58], [0.2, 0, -1.8]];
const g6 = sh("g6", CUT.g6, CUT.c1, "interior", move(CUT.g6, CUT.c1, [0.02, 1.56, 3.0], [0.06, 1.54, 2.78], [0.04, 1.1, -0.2], [0.045, 1.12, -0.2], 42.5),
  ({ f }) => {
    const t = f - CUT.g6, wag = S(t / 1.9), mo = Math.floor(t / 3) % 4, lean = 0.5 + 0.5 * S(t / 9);
    const am = act(f, MP, STAND, { spine: [8 + 3 * lean, 0, 0], head: [2, 0, 1.5 * wag] }, { look: [-6, -2, 0], expr: mo === 1 ? "talk" : "shout", blink: 0 });
    const fg = hnd(am, -1, [-0.1 + 0.03 * wag, 1.07, 0.37], [0.03 + 0.34 * wag, 0.93, 0.32], [0.95, -0.3 * wag, 0.1], POINT, { k: MK, pole: [-0.8, -0.7, -0.1] }), hip = hnd(am, 1, [0.25, 0.93, 0.04], [-0.75, -0.42, 0.45], [-0.6, -0.1, -0.8], FIST, { k: MK, pole: [0.95, 0.1, -0.4] });
    const fl = S(t / 2.1) * 0.6, sob = Math.max(0, S(t / 4)) ** 6, a6 = act(f, SP, STAND, { spine: [15 - 1.5 * sob, 0, 0], neck: [18, 0, 0], head: [2, 0, 0], shL: [-6, 0, 10], shR: [-6, 0, -10] }, { look: [9, -9 + 6 * ss(W.yelled, W.yelled + 6, f) * (1 - ss(W.yelledEnd - 14, W.yelledEnd - 8, f)), -7], expr: "worried", blink: [W.yelled, W.yelledEnd - 11].some((b) => Math.abs(f - b) < 2) ? 1 : 0 }, 0.5);
    // the hands wring each other low in front of him, the left one on top
    const h6 = [hnd(a6, 1, [0.075, 0.9 + 0.004 * fl, 0.235], [-0.72, -0.66, 0.1], [-0.45, 0.1, -0.88], HAND.rest, { pole: [0.95, 0.15, -0.25], s: 1.16 }), hnd(a6, -1, [-0.085, 0.885 - 0.004 * fl, 0.2], [0.72, -0.66, 0.1], [0.45, 0.1, -0.88], HAND.rest, { pole: [-0.95, 0.15, -0.25], s: 1.16 })];
    const D = pathLen(PATH), turn = ss(W.yelledEnd - 16, W.yelledEnd - 9, f), d = 0.06 + Math.min(D - 0.1, t * 0.0125), hush = ss(W.yelledEnd - 13, W.yelledEnd - 6, f);
    const w = walkAct(HERO, PATH, d, f, { step: 0.27, arms: 0, pose: { spine: [14 - 8 * turn, 0, 0], root: [0, -0.03, 0] }, yaw: () => lerp(74, 30, turn) }), ah: Act = { ...w, look: [lerp(-20, -22, turn), lerp(-2, 1, turn), 0], ...exprs(f, [[0, "wary"], [W.yelledEnd - 12, "smirk"]]) };
    const ball = toW(ah, [-0.275, 1.0, 0.09]), carry = hnd(ah, -1, [-0.3, 0.9, 0.0], [0.05, -0.15, 1], [0.35, 0.93, 0.1], handPose({ index: [6, 26, 30], middle: [1, 28, 32], ring: [-5, 30, 34], pinky: [-12, 32, 36], thumb: [0.07, 0.07, 0.06] }), { pole: [-0.9, -0.3, -0.6] });
    const lh = mixH(hnd(ah, 1, [0.26, 1.02, 0.27], [0.1, 0.35, 0.9], [0, -0.95, 0.3], HAND.open), hnd(ah, 1, [0.012, 1.14, 0.335], [-0.3, 0.93, -0.12], [-0.35, -0.2, -0.9], POINT, { pole: [0.8, -0.6, 0.1], s: 1.16 }), hush);
    return (<><Lounge target={[0, 0.95, -0.7]} size={1.9} /><BrokenVase f={t} />
      <Man s={HERO} a={ah} hands={[carry, lh]} /><SoccerBall matrix={mtx(ball, [0.4 + d, 0.6, 0.2])} />
      <CopyMan n={6} f={f} a={a6} hands={h6} flip /><Man s={MOM} a={am} hands={[fg, hip]} seed={11} /><Placket m={spineOf(MOM, am, [fg, hip])} color={MOM.hoodie} button="#f3dfc4" build={MOM.build} /></>);
  }, { dof: { blur: 1.4, focus: [0, 1.3, -0.3] } });

export const shots_jobs = (): Shot[] => [g4, g4b, g5, g5b, g6];
