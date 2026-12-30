// What If 19 "Read by Touch": c1..c7 the questions, g1..g4 he leaves, s1..s6 the door (agent M).
// The man never hurries. Everything he learns in the last six shots he learns from the dark glass of the door.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { EXPRS } from "../../cast/face";
import { DoorReflection, Guests, TR, Trattoria, TrattoriaProps } from "../../world/touch/trattoria";
import { BOOK, Book } from "../../world/touch/books";
import { ChefKit, Lace, Pizza } from "../../world/touch/kit";
import { memo } from "../../world/util";
import { canvasTex } from "../../world/ten/motelKit";
import { NOINK } from "../../engine/ink";
import { SweatDrop } from "../../world/luck/kitB";
import { Man as PuffMan } from "../stoptime/act";
import { Act, clamp01, dirW, Ex, FH, FIST, gripPole, gripStick, HAND, handM, hnd, lerp, lerp3, Man, mixPose, move, PoseDef, S, sh, ss, toW, u01, V3, v3, withHands, youMats, placed, yawTo } from "./act";
import { CHEF, HERO, MAN } from "./cast";
import { chefAct, FEET, heroAct, HeroSeated, manAct, ManIn, walkAct } from "./seat";
import { beats, CUT, W } from "./timeline";

// ================================================================ faces of these shots (the same eyes while the mouth moves, so nobody's eyes jump on a word)
const FACES = {
  mCalm: { eye: "half", brow: "neutral", mouth: "line", blush: 0.3, look: [0, 1] }, mTalk: { eye: "half", brow: "neutral", mouth: "o", blush: 0.3, look: [0, 1] },
  mHalf: { eye: "half", brow: "neutral", mouth: "halfsmile", blush: 0.3, look: [0, 1] }, mSmile: { eye: "half", brow: "neutral", mouth: "smile", blush: 0.3, look: [0, 1] },
  mFlat: { eye: "half", brow: "neutral", mouth: "set", blush: 0.3, look: [0, 1] }, mSide: { eye: "half", brow: "neutral", mouth: "set", blush: 0.3, look: [-8, 2] }, mSideTalk: { eye: "half", brow: "neutral", mouth: "slack", blush: 0.3, look: [-8, 2] }, mSideOpen: { eye: "half", brow: "neutral", mouth: "blow", blush: 0.3, look: [-8, 2] }, mStare: { eye: "half", brow: "neutral", mouth: "tight", blush: 0.2, look: [0, 0] },
  hStill: { eye: "shock", brow: "worried", mouth: "tight", blush: 0.2, look: [0, 0] }, hLow: { eye: "kid", brow: "worried", mouth: "tight", blush: 0.3, look: [0, 5] }, hUp: { eye: "shock", brow: "worried", mouth: "tight", blush: 0.1, look: [0, -4] },
  hPlain: { eye: "kid", brow: "worried", mouth: "set", blush: 0.4, look: [0, -1] }, hTalk: { eye: "kid", brow: "worried", mouth: "o", blush: 0.4, look: [0, -1] },
  hFlat: { eye: "kid", brow: "neutral", mouth: "tight", blush: 0.5, look: [0, 0] }, hFlatTalk: { eye: "kid", brow: "neutral", mouth: "o", blush: 0.5, look: [0, 0] },
  hPuff: { eye: "closed", brow: "worried", mouth: "puff", blush: 1.2 }, hBlow: { eye: "closed", brow: "worried", mouth: "blow", blush: 0.9 }, hEase: { eye: "closed", brow: "neutral", mouth: "smile", blush: 1 },
  hRelax: { eye: "half", brow: "neutral", mouth: "halfsmile", blush: 0.9, look: [0, 0] }, hDown1: { eye: "arch", brow: "neutral", mouth: "line", blush: 0.8, look: [5, 6] }, hDown2: { eye: "arch", brow: "neutral", mouth: "line", blush: 0.7, look: [8, 10] },
  cRound: { eye: "shock", brow: "shock", mouth: "small", blush: 0.4, look: [-1, 1] },
} as const;
type Face = keyof typeof FACES;
for (const k of Object.keys(FACES) as Face[]) (EXPRS as unknown as Record<string, unknown>)[`w19${k}`] = FACES[k];
const X = (k: Face): Ex => `w19${k}` as unknown as Ex;
/** faces by time; the change is hidden in a blink unless `cutFace` */
const faces = (f: number, keys: [number, Face][], blinks: number[] = []): { expr: Ex; blink: number } => { let e = keys[0][1], b = 0; for (const [a, k] of keys) if (f >= a) e = k; for (const t of blinks) { const d = Math.abs(f - t); if (d < 3) b = Math.max(b, d <= 1 ? 1 : 0.5); } return { expr: X(e), blink: b }; };
/** a slow change of the mouth only: both faces have the same eyes and brows */
const mix = (a: Face, b: Face, k: number): Ex => (k <= 0 ? X(a) : k >= 1 ? X(b) : ([X(a), X(b), k] as unknown as Ex));
const speak = (f: number, rest: Face, open: Face, b: [number, number][]): Face => (b.some(([p, q]) => f >= p && f < q) ? open : rest);

// ================================================================ people
/** after the relief his left leg is stretched out beside the table: the shoe with the loose lace is in the open */
const OUT = { ankle: [0.46, 0.08, 0.5] as V3, pole: [0.3, 0.9, 0.6] as V3, yaw: 22 };
const heroA = (f: number, x: Partial<Act> = {}, pose: Partial<PoseDef> = {}, k = 0.7): Act => heroAct(f, pose, { expr: X("hStill"), blink: 0, ...x }, k);
const Hero: React.FC<{ f: number; a: Act; hands?: FH[] }> = (p) => <HeroSeated {...p} />;
const manA = (f: number, p: V3, yaw: number, x: Partial<Act> = {}, pose: Partial<PoseDef> = {}, k = 0.35): Act => manAct(f, p, yaw, pose, { expr: X("mCalm"), blink: 0, ...x }, k);
const Boss: React.FC<{ f: number; a: Act; hands?: FH[]; sway?: number }> = (p) => <ManIn {...p} />;
/** where he stands during "Do you speak Italian?": he has walked round to the side of the table, slowly */
const SIDE: V3 = [-0.94, 0, 0.68], SIDE_YAW = yawTo(SIDE, [-0.5, 0, -0.42]);

const V = (p: V3) => new THREE.Vector3(...p);
/** a hand that holds a flat thing by its edge, the thumb on the side of N. at = the point of the edge zone between the fingers, D = from the hand into the thing, N = the normal on the thumb's side, th = thickness */
const TAU1 = (41 * Math.PI) / 180;
const holdEdge = (side: 1 | -1, at: V3, D: V3, N: V3, th: number, o: { s?: number; pole?: V3; open?: number } = {}): FH => {
  const s = o.s ?? 1.12, n = V(N).normalize(), d = V(D); d.addScaledVector(n, -d.dot(n)).normalize();
  const e = new THREE.Vector3(Math.cos(TAU1), Math.sin(TAU1), 0), g = new THREE.Vector3(-Math.sin(TAU1), Math.cos(TAU1), 0), zz = new THREE.Vector3(0, 0, 1);
  const K = new THREE.Matrix4().makeBasis(e, zz, g.clone().negate()), Wm = new THREE.Matrix4().makeBasis(d, n.clone().cross(d), n), R = Wm.multiply(K.invert());
  const gc = new THREE.Vector3(0.1135, 0.062, side < 0 ? 0.016 : -0.016).multiplyScalar(s).applyMatrix4(R), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(); R.extractBasis(x, y, z);
  const pose = gripStick({ roll: 1, lean: 0, open: o.open ?? 0, size: [0.1, 0.06, th / s], ring: [-3, 30, 40], pinky: [-8, 34, 44] }).pose;
  return { side, wrist: v3(V(at).sub(gc)), dir: v3(x), palm: v3(y), pose, pole: o.pole ?? [side * 0.8, -0.5, -0.3], s };
};
/** the closed notebook: c = its middle, up = the normal of the front cover, toward = where its lower edge looks */
const noteM = (c: V3, up: V3, toward: V3) => { const y = V(up).normalize(), z = V(toward); z.addScaledVector(y, -z.dot(y)).normalize(); const x = y.clone().cross(z); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(V(c).addScaledVector(y, -BOOK.note.t / 2)); };
const onNote = (m: THREE.Matrix4, u: number, v: number): V3 => v3(new THREE.Vector3(u * BOOK.note.w, BOOK.note.t / 2, v * BOOK.note.h).applyMatrix4(m));
const ax = (m: THREE.Matrix4, i: 0 | 1 | 2, k = 1): V3 => { const v = new THREE.Vector3().setFromMatrixColumn(m, i).multiplyScalar(k); return [v.x, v.y, v.z]; };
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** both hands of the hero on the near corners of the notebook (its lower edge looks at him) */
const twoHands = (m: THREE.Matrix4): FH[] => ([1, -1] as const).map((s) => holdEdge(s, onNote(m, -s * -0.34, 0.3), add(ax(m, 0, -s * 0.75), ax(m, 2, -0.65)), ax(m, 1), BOOK.note.t + 0.004, { pole: [s * 0.7, -0.75, -0.1] }));
/** the cook with a pizza in his hands */
const CH: V3 = [-0.2, 0, -3.42], CH5: V3 = [-1.98, 0, -3.36];
const Cook: React.FC<{ f: number; p?: V3; look?: V3; expr?: Face; hat?: number; dy?: number; plate?: boolean }> = ({ f, p = CH, look = [0, 0, 0], expr = "cRound", hat = 0, dy = 0, plate = true }) => {
  const a = chefAct(f, [p[0], dy, p[2]], 0, { spine: [4, 0, 0] }, { look, expr: X(expr), blink: 0 }, 0.2), c: V3 = toW(a, [0, 1.13, 0.36], 0.95);
  const hs = ([1, -1] as const).map((s) => holdEdge(s, [c[0] + s * 0.15, c[1] + 0.008, c[2] - 0.03], [-s, 0, 0.35], [0, 1, 0], 0.014, { pole: [s * 0.8, -0.6, -0.2] })), b = plate ? withHands(CHEF, a, hs) : a;
  return (<><Man s={CHEF} a={a} hands={plate ? hs : undefined} seed={4} ground={-2} /><ChefKit s={CHEF} a={b} hat={hat} />{plate ? <Pizza p={c} yaw={0.4} /> : null}</>);
};
const Set: React.FC<TrattoriaProps & { guests?: number[] }> = ({ guests = [0, 1, 2], ...p }) => (<><Trattoria {...p} /><Guests f={p.f} only={guests} /></>);

// ================================================================ c1: the shadow comes over the table and over him; he raises his eyes slowly
/** his shadow on the table cloth: the real key light does the hero, but the lamp over the table washes it out on the cloth; the same light (slope SL), the same outline */
const SL = 0.52, shadeTex = () => canvasTex("w19manShade", 512, 1024, (g) => { g.clearRect(0, 0, 512, 1024); g.filter = "blur(9px)"; g.fillStyle = "#1a0b10"; const y = (h: number) => 1024 * (1 - h / 2), x = (v: number) => 256 + v * 512; g.beginPath(); g.ellipse(x(0), y(1.6), 0.18 * 512, 0.215 * 512, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(x(-0.29), y(1.41), 0.58 * 512, 1100, 60); g.fill(); g.fillRect(x(-0.07), y(1.5), 0.14 * 512, 120); });
const TableShade: React.FC<{ z: number }> = ({ z }) => { const t = shadeTex(), geo = memo("w19manShadeG", () => { const g = new THREE.CircleGeometry(0.417, 64), q = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) uv.setXY(i, TR.table[0] + q.getX(i) + 0.42 + 0.5, (TR.top + SL * -(TR.table[2] - q.getY(i))) / 2); return g; });
  const m = memo("w19manShadeM", () => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.offset.set(0, (SL * z) / 2); return <mesh geometry={geo} material={m} position={[TR.table[0], TR.top + 0.006, TR.table[2]]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} renderOrder={2} />; };
const noteLow = (f: number) => noteM([-0.5, 0.86 + 0.002 * S(f / 9), -0.06], [0, 0.93, 0.36], [0, 0, -1]);
const c1 = sh("c1-shadow", CUT.c1, CUT.c2, "interior", move(CUT.c1, CUT.c2, [0.55, 1.42, 1.02], [0.46, 1.4, 0.92], [-0.5, 1.0, -0.3], [-0.5, 1.04, -0.3], 46, 44),
  ({ f }) => { const u = ss(CUT.c1 - 8, CUT.c2 - 12, f), z = lerp(2.5, 1.12, u), up = ss(CUT.c1 + 8, CUT.c1 + 23, f), m = noteLow(f);
    const a = heroA(f, { look: [0, lerp(-14, 12, up)], ...faces(f, [[0, "hLow"], [CUT.c1 + 9, "hStill"], [CUT.c1 + 17, "hUp"]], [CUT.c1 + 9]) }, { spine: [9 - 5 * up, 0, 0] }, 0.25);
    return (<><Set f={f} target={[-0.4, 0.8, 0.3]} size={2.9} keyDir={[0.02, SL, 1]} keyI={2.6} fillI={0.6} /><Hero f={f} a={a} hands={twoHands(m)} /><Book kind="note" matrix={m} /><Boss f={f} a={manA(f, [-0.42, 0, z], 180, {}, {})} sway={0.6 * (1 - u)} /><TableShade z={z} /></>); }, { dof: { blur: 0.8, focus: [-0.5, 1.1, -0.3] } });

// ================================================================ c2: "Did you read it?"
const c2 = sh("c2-read", CUT.c2, CUT.c3, "interior", move(CUT.c2, CUT.c3, [-0.2, 1.2, -0.46], [-0.22, 1.21, -0.34], [-0.42, 1.44, 1.12], [-0.42, 1.45, 1.12], 45, 44),
  ({ f }) => { const b = beats(W.did - 2, W.i - 6), nod = 2.2 * ss(W.did, W.did + 14, f), a = manA(f, TR.visit, 180, { look: [0, -13 - nod], ...faces(f, [[0, speak(f, "mCalm", "mTalk", b)]], [CUT.c3 - 8]) }, { spine: [5, 0, 0], head: [0, 0, 3] });
    return (<><Set f={f} target={[-0.4, 1.2, 0.9]} size={2.2} keyDir={[0.62, 0.8, -0.75]} keyI={2.3} fillI={0.6} /><Boss f={f} a={a} /></>); }, { dof: { blur: 1.2, focus: [-0.42, 1.55, 1.0] } });

// ================================================================ c3: "I didn't even open it." The closed notebook in two hands
const noteOut = (f: number, k: number) => noteM(lerp3([-0.5, 0.88, -0.08], [-0.48, 0.985 + 0.002 * S(f * 1.7), 0.12], k), [0, 0.82, 0.57], [0, 0, -1]);
const c3 = sh("c3-open", CUT.c3, CUT.c4, "interior", move(CUT.c3, CUT.c4, [-0.2, 1.46, 1.16], [-0.34, 1.48, 1.26], [-0.48, 1.0, -0.3], [-0.48, 1.01, -0.3], 43, 43),
  ({ f }) => { const k = ss(CUT.c3 - 2, CUT.c3 + 15, f), b = beats(W.i, CUT.c4 - 2), m = noteOut(f, k), shake = 1.6 * S(f / 2.6) * ss(W.i + 6, W.i + 12, f) * (1 - ss(W.open2, W.open2 + 8, f));
    const a = heroA(f, { look: [shake * 2.2, 9], ...faces(f, [[0, speak(f, "hPlain", "hTalk", b)]], [CUT.c3 + 5]) }, { spine: [6 + 5 * k, 0, 0] }, 0.4);
    return (<><Set f={f} target={[-0.4, 1, 0]} size={2.2} keyDir={[0.75, 0.8, 0.85]} keyI={2.3} /><Hero f={f} a={a} hands={twoHands(m)} /><Book kind="note" matrix={m} /></>); }, { dof: { blur: 1.2, focus: [-0.48, 1.15, -0.15] } });

// ================================================================ c4: that's the truth
const c4 = sh("c4-truth", CUT.c4, CUT.c5, "interior", move(CUT.c4, CUT.c5, [-0.36, 1.34, 0.88], [-0.36, 1.34, 0.8], [-0.5, 1.22, -0.3], [-0.5, 1.22, -0.3], 40, 40),
  ({ f }) => { const n = S(Math.PI * u01(f, W.truth + 1, W.truth + 17)), a = heroA(f, { look: [0, 8 - 12 * n], ...faces(f, [[0, "hPlain"]], [W.truth + 9]) }, { spine: [10, 0, 0], neck: [2 * n, 0, 0] }, 0.3), m = noteOut(f, 1);
    return (<><Set f={f} target={[-0.4, 1.1, -0.1]} size={2} keyDir={[0.75, 0.8, 0.85]} keyI={2.3} /><Hero f={f} a={a} hands={twoHands(m)} /><Book kind="note" matrix={m} /></>); }, { dof: { blur: 1.6, focus: [-0.5, 1.25, -0.2] } });

// ================================================================ c5: "Do you speak Italian?" He leans to the table; behind them the cook has stopped with a pizza in his hands
const c5 = sh("c5-italian", CUT.c5, CUT.c6, "interior", move(CUT.c5, CUT.c6, [2.34, 1.5, 1.94], [2.2, 1.49, 1.84], [-0.8, 1.22, -0.5], [-0.8, 1.23, -0.5], 53, 52),
  ({ f }) => { const l = ss(CUT.c5 - 4, CUT.c5 + 22, f), b = beats(W.do - 2, W.no - 8), a = manA(f, SIDE, SIDE_YAW, { look: [-20 * l, -4 + 12 * l], ...faces(f, [[0, speak(f, "mCalm", "mTalk", b)]], [W.italian4End + 4]) }, { pelvis: [8 * l, 0, 0], spine: [5 + 19 * l, 0, 0], neck: [-3 * l, 0, 0], hipL: [-8 * l, 0, 3], hipR: [-8 * l, 0, -3] });
    const rest = hnd(a, 1, [0.3, 0.8, 0.12], [0.1, -1, 0.1], [-1, 0, 0], HAND.relaxed, { k: MAN.height }), tb: FH = { side: 1, wrist: [-0.85, TR.top + 0.05, 0.33], dir: [0.75, -0.22, -0.6], palm: [0, -1, 0], pose: HAND.rest, pole: [0.7, 0.3, -0.7], s: 1.14 };
    const H: FH = { ...tb, wrist: lerp3(rest.wrist, tb.wrist, l), dir: lerp3(rest.dir, tb.dir, l), palm: lerp3(rest.palm, tb.palm, l), pose: mixPose(HAND.relaxed, HAND.rest, l) }, m = noteLow(f);
    const h = heroA(f, { look: [-24, 10], ...faces(f, [[0, "hStill"]]) }, { spine: [3, -5, 0] }, 0.25);
    return (<><Set f={f} target={[-0.6, 1, 0]} size={2.6} keyDir={[0.75, 0.85, 0.5]} keyI={2.2} /><Hero f={f} a={h} hands={twoHands(m)} /><Book kind="note" matrix={m} /><Boss f={f} a={a} hands={[H]} /><Cook f={f} p={CH5} look={[22, -6, 0]} /></>); }, { dof: { blur: 0.5, focus: [-0.7, 1.3, 0] } });

// ================================================================ c6: "No." seen from the man's side
const c6 = sh("c6-no", CUT.c6, CUT.c7, "interior", move(CUT.c6, CUT.c7, [-1.08, 1.4, 0.78], [-1.05, 1.39, 0.72], [-0.5, 1.18, -0.36], [-0.5, 1.18, -0.36], 38, 37),
  ({ f }) => { const b = beats(W.no - 1, W.noEnd + 3), a = heroA(f, { look: [-26, 7], ...faces(f, [[0, speak(f, "hFlat", "hFlatTalk", b)]]) }, { spine: [4, -6, 0] }, 0.2), M = youMats(placed(HERO, a)).head, d = u01(f, CUT.c6 + 4, CUT.c7 + 4), at = v3(new THREE.Vector3(-0.124, lerp(0.215, 0.11, d * d), lerp(0.122, 0.13, d)).applyMatrix4(M));
    return (<><Set f={f} target={[-0.5, 1.1, -0.2]} size={2} keyDir={[-0.35, 0.8, 0.95]} keyI={2.3} /><Hero f={f} a={a} /><SweatDrop at={at} size={0.02} /></>); }, { dof: { blur: 1.6, focus: [-0.55, 1.25, -0.25] } });

// ================================================================ c7: that's a lie. The cook goes down behind the counter, slowly; only the hat stays
const c7 = sh("c7-lie", CUT.c7, CUT.g1, "interior", move(CUT.c7, CUT.g1, [-0.12, 1.5, -0.85], [-0.14, 1.42, -0.92], [-0.2, 1.5, -3.2], [-0.2, 1.3, -3.2], 42, 41),
  ({ f }) => { const d = u01(f, CUT.c7 + 4, CUT.g1 - 9); return (<><Set f={f} target={[-0.2, 1, -2.8]} size={2.2} keyDir={[0.5, 0.9, 0.8]} keyI={2.1} /><Cook f={f} look={[0, 6 * d, 0]} dy={-0.53 * d} hat={0.25 + 0.5 * d} plate={false} /></>); }, { dof: { blur: 0.6, focus: [-0.2, 1.3, -3.2] } });

// ================================================================ g1: he smiles. It takes its time
const g1 = sh("g1-smile", CUT.g1, CUT.g2, "interior", move(CUT.g1, CUT.g2, [-0.36, 1.38, -0.52], [-0.38, 1.39, -0.46], [-0.915, 1.52, 0.66], [-0.915, 1.52, 0.66], 40, 37),
  ({ f }) => { const t0 = W.smiles - 4, a = manA(f, SIDE, SIDE_YAW, { look: [0, -9], expr: f < t0 + 9 ? mix("mFlat", "mHalf", ss(t0, t0 + 6, f)) : mix("mHalf", "mSmile", ss(t0 + 14, t0 + 20, f)), blink: Math.abs(f - CUT.g1 - 5) < 2 ? 1 : 0 }, { spine: [4, 0, 0], head: [0, 0, 5 * ss(t0, t0 + 26, f)] });
    return (<><Set f={f} target={[-1, 1.3, 0.5]} size={2} keyDir={[0.8, 0.75, -0.35]} keyI={2.3} fillI={0.6} /><Boss f={f} a={a} /></>); }, { dof: { blur: 1.4, focus: [-1.1, 1.58, 0.5] } });

// ================================================================ g2: he takes the notebook. For a moment it does not come
const g2 = sh("g2-takes", CUT.g2, CUT.g3, "interior", move(CUT.g2, CUT.g3, [0.16, 1.26, 0.5], [0.1, 1.26, 0.52], [-0.69, 0.92, 0.11], [-0.79, 0.94, 0.16], 36, 36),
  ({ f }) => { const grab = ss(CUT.g2 - 6, W.takes + 2, f), tug = ss(W.takes + 3, W.takes + 8, f) * (1 - 0.5 * ss(W.takes + 10, W.takes + 13, f)), go = ss(W.notebook2 - 1, CUT.g3 + 10, f);
    const c0: V3 = [-0.63, 0.97, 0.1], c: V3 = add(add(c0, [-0.02, 0.006, 0.02], tug), [-0.2, 0.12, 0.16], go), m = noteM(c, [0.25, 0.9, 0.3], [0.45, 0, -0.9]), hold = noteM(add(c0, [-0.02, 0.006, 0.02], tug), [0.25, 0.9, 0.3], [0.45, 0, -0.9]);
    const rel = ss(W.notebook2 - 2, W.notebook2 + 5, f), hh = twoHands(hold).map((h) => ({ ...h, wrist: add(h.wrist, [0.04, -0.05, -0.1], rel), pose: mixPose(h.pose, HAND.open, rel) }));
    const a = manA(f, [-1.0, 0, 0.56], SIDE_YAW, { look: [0, -14] }, { spine: [20 - 8 * go, 0, 0], pelvis: [10, 0, 0], hipL: [-10, 0, 4], hipR: [-10, 0, -4] }), t = holdEdge(-1, onNote(m, 0, -0.34), ax(m, 2, 1), ax(m, 1), BOOK.note.t + 0.004, { pole: [-0.6, -0.6, -0.4], s: 1.16 }), T = { ...t, wrist: add(t.wrist, [-0.16, 0.1, 0.14], 1 - grab), pose: mixPose(HAND.open, t.pose, clamp01(grab * 1.6 - 0.6)) };
    return (<><Set f={f} guests={[]} target={[-0.6, 0.9, 0.1]} size={2} keyDir={[0.75, 0.85, 0.6]} keyI={2.3} /><Hero f={f} a={heroA(f, { look: [-20, -2], ...faces(f, [[0, "hStill"]]) }, { spine: [10, -8, 0] }, 0.25)} hands={hh} /><Book kind="note" matrix={m} /><Boss f={f} a={a} hands={[T]} /></>); }, { dof: { blur: 0.9, focus: [-0.6, 1.0, 0.05] } });

// ================================================================ g3: he walks to the door
const G3: V3[] = [[0.1, 0, 1.12], [0.72, 0, 1.5], [1.5, 0, 2.68]];
const g3 = sh("g3-walks", CUT.g3, CUT.g4, "interior", move(CUT.g3, CUT.g4, [1.0, 0.86, -1.1], [1.02, 0.9, -0.72], [0.86, 0.98, 2.4], [1.0, 1.0, 2.6], 46, 44),
  ({ f }) => { const a = walkAct(MAN, G3, 0.25 + 0.036 * (f - CUT.g3), f, { step: 0.56, act: { expr: X("mCalm"), blink: 0 } }); return (<><Set f={f} target={[0.8, 0.9, 1.8]} size={2.6} keyDir={[-0.55, 0.9, -0.5]} keyI={2.0} fillI={0.62} /><Boss f={f} a={a} sway={1} /></>); }, { dof: { blur: 0.5, focus: [0.9, 1.1, 1.9] } });

// ================================================================ g4: you can breathe again
const g4 = sh("g4-breathe", CUT.g4, CUT.s1, "interior", move(CUT.g4, CUT.s1, [0.35, 1.34, 1.12], [0.42, 1.24, 1.26], [-0.53, 1.13, -0.31], [-0.5, 1.03, -0.29], 41, 43),
  ({ f }) => { const inn = ss(CUT.g4 - 2, CUT.g4 + 16, f), out = ss(W.breathe - 4, W.breathe + 24, f), a = heroA(f, { look: [0, lerp(-2, 10, out)], ...faces(f, [[0, "hPuff"], [W.breathe - 3, "hBlow"], [W.again + 10, "hEase"]]) }, { ...slump(out), }, 0.4);
    return (<><Set f={f} target={[-0.4, 0.9, 0]} size={2.3} keyDir={[0.75, 0.85, 0.7]} keyI={2.4} fillI={0.78} /><PuffMan s={HERO} a={a} cheeks={1.7 * inn * (1 - 0.85 * out)} chest={0.7 * inn * (1 - out)} /><Lace s={HERO} a={a} /></>); }, { dof: { blur: 1.0, focus: [-0.45, 1.15, -0.2] } });
/** he melts on the chair: the back round, the arms hang, the left leg slides out beside the table */
function slump(k: number): Partial<PoseDef> { return { root: [0, -0.28 - 0.02 * k, 0.05 * k], pelvis: [-10 * k, 0, 0], spine: [6 + 6 * k, 0, 3 * k], neck: [2 * k, 0, 0], shL: [-24 + 20 * k, 0, 12 + 4 * k], elL: -62 + 40 * k, shR: [-24 + 20 * k, 0, -12 - 4 * k], elR: -62 + 40 * k, ikFL: { ankle: add(lerp3(FEET.L, OUT.ankle, k), [0, 0.05 * S(Math.PI * k), 0]), pole: OUT.pole, yaw: lerp(9, OUT.yaw, k) } }; }
/** relaxed at the table (s2..s5); down 0..1 = he bends to look at his left shoe */
const easy = (f: number, down = 0, x: Partial<Act> = {}): Act => { const p = slump(1); return heroA(f, { look: [24 * down, -4 - 13 * down, 0], ...faces(f, [[0, down > 0.4 ? "hDown2" : f < W.scarpa + 4 ? "hEase" : "hRelax"]]), ...x }, { ...p, spine: [12 + 9 * down, 10 * down, -9 * down], neck: [2 + 8 * down, 4 * down, 0] }, 0.35); };

// ================================================================ s1: then he stops. The hand stays on the brass
const AT: V3 = [1.42, 0, 2.75], BAR: V3 = [1.145, 1.03, 3.155];
const bossDoor = (f: number, x: Partial<Act> = {}, pose: Partial<PoseDef> = {}, p: V3 = AT) => manA(f, p, 0, x, { spine: [3, 0, 0], ...pose }, 0.12);
const doorHand = (on = 1): FH => { const g = gripPole(-1, BAR, [0, 1, 0], [0.35, 0, 1], { s: 1.16, pole: [-0.5, -0.8, -0.2] }); return { ...g, wrist: add(add(g.wrist, g.dir, 0.024), [0.05, -0.05, -0.12], 1 - on), pose: mixPose(HAND.open, FIST, clamp01(on * 1.5 - 0.5)) }; };
const s1 = sh("s1-stops", CUT.s1, CUT.s2, "interior", move(CUT.s1, CUT.s2, [0.5, 1.28, 2.42], [0.54, 1.27, 2.48], [1.24, 1.06, 3.12], [1.24, 1.06, 3.12], 40, 38),
  ({ f }) => { const on = ss(CUT.s1 - 6, CUT.s1 + 8, f), push = ss(CUT.s1 + 8, W.stops - 2, f), door = 0.03 * push; void door; return (<><Set f={f} target={[1.2, 1.1, 2.9]} size={1.8} keyDir={[-0.6, 0.8, -0.5]} keyI={2.1} /><Boss f={f} a={bossDoor(f)} hands={[doorHand(on)]} sway={0.5 * (1 - ss(CUT.s1, CUT.s1 + 18, f))} /></>); }, { dof: { blur: 1.0, focus: BAR } });

// ================================================================ the glass: doubles at their real places, mirrored for real
const S2AT: V3 = [1.5, 0, 2.2];
const s2 = sh("s2-glass", CUT.s2, CUT.s3, "interior", move(CUT.s2, CUT.s3, [2.17, 1.58, 1.46], [2.15, 1.58, 1.5], [1.46, 1.33, 3.2], [1.46, 1.33, 3.2], 44, 43),
  ({ f }) => { const face = faces(f, [[0, "mFlat"]], [CUT.s2 + 30]), a = bossDoor(f, face, {}, S2AT); return (<><Set f={f} reflect target={[1.2, 1.1, 2.4]} size={2.2} keyDir={[-0.4, 0.8, -0.6]} keyI={2.8} fillI={1.6} /><Boss f={f} a={{ ...a, position: [1.465, 0, S2AT[2]] }} /><DoorReflection f={f} flip><Hero f={f} a={easy(f)} hands={[]} /><Boss f={f} a={a} /></DoorReflection></>); }, { dof: { blur: 0.4, focus: [1.2, 1.5, 4.4] } });

// ================================================================ s3: from the street, through the glass
const s3 = sh("s3-street", CUT.s3, CUT.s3b, "interior", move(CUT.s3, CUT.s3b, [1.96, 1.56, 4.68], [1.94, 1.57, 4.56], [1.33, 1.44, 2.7], [1.33, 1.45, 2.7], 40, 39),
  ({ f }) => { const a = bossDoor(f, faces(f, [[0, "mFlat"]], [CUT.s3 + 14])); return (<><Set f={f} outside target={[1.2, 1.2, 2.4]} size={2.6} keyI={1.3} fillI={0.85} /><Boss f={f} a={a} hands={[doorHand()]} /><Hero f={f} a={easy(f)} hands={[]} /></>); }, { dof: { blur: 1.6, focus: [1.45, 1.6, 2.85] } });
// ================================================================ s3b: he suspects nothing. Behind him, at the door, the dark back that does not move
const s3b = sh("s3b-back", CUT.s3b, CUT.s4, "interior", move(CUT.s3b, CUT.s4, [-1.94, 1.27, -1.16], [-1.9, 1.27, -1.13], [-0.66, 1.13, -0.16], [-0.66, 1.13, -0.16], 55, 54),
  ({ f }) => { const o = ss(CUT.s3b - 6, CUT.s4 - 4, f), e = easy(f, 0, { look: [lerp(-64, -56, o), lerp(0, 7, o), 4 * o], ...faces(f, [[0, "hRelax"], [CUT.s3b + 15, "hEase"]], [CUT.s3b + 15]) }), a: Act = { ...e, pose: { ...(e.pose as PoseDef), spine: [8 - 5 * o, -26, 3] } };
    return (<><Set f={f} guests={[0, 2]} skip={["candle"]} target={[0.2, 0.9, 0.9]} size={3} keyDir={[-0.85, 0.8, -0.35]} keyI={2.2} fillI={0.65} /><Hero f={f} a={a} hands={[]} /><Boss f={f} a={bossDoor(f)} hands={[doorHand()]} /></>); }, { dof: { blur: 0.7, focus: [-0.5, 1.2, -0.35] } });

// ================================================================ s4: his eyes and his lips in the dark glass, very close
const s4 = sh("s4-hai", CUT.s4, CUT.s5, "interior", move(CUT.s4, CUT.s5, [1.96, 1.6, 2.33], [1.95, 1.6, 2.35], [1.43, 1.53, 3.46], [1.43, 1.53, 3.46], 25, 22.5),
  ({ f }) => { const b = beats(W.hai, W.slacciataEnd + 1), t = W.quietly + 8, strong = b.some(([p, q], i) => f >= p && f < q && (Math.abs(p - W.hai) < 3 || Math.abs(p - W.scarpa) < 3 || i === b.length - 2)), a = bossDoor(f, { look: [-4 * ss(t - 4, t + 8, f), 0], ...faces(f, [[0, f >= t ? speak(f, "mSide", strong ? "mSideOpen" : "mSideTalk", b) : "mFlat"]], [t]) });
    return (<><Set f={f} reflect target={[1.2, 1.1, 2.4]} size={2.2} keyDir={[-0.4, 0.8, -0.6]} keyI={2.8} fillI={1.6} /><DoorReflection f={f} flip><Hero f={f} a={easy(f)} hands={[]} /><Boss f={f} a={a} /></DoorReflection></>); });

// ================================================================ s5: and you look
const s5 = sh("s5-look", CUT.s5, CUT.s6, "interior", move(CUT.s5, CUT.s6, [0.72, 1.3, 0.86], [0.74, 1.27, 0.88], [-0.36, 0.98, -0.3], [-0.33, 0.85, -0.25], 47, 47),
  ({ f }) => { const eyes = CUT.s5 + 7, d = ss(CUT.s5 + 11, CUT.s5 + 29, f); return (<><Set f={f} target={[-0.3, 0.7, 0]} size={2.3} keyDir={[0.75, 0.9, 0.7]} keyI={2.4} /><Hero f={f} a={easy(f, d, faces(f, [[0, "hRelax"], [eyes, "hDown1"], [eyes + 4, "hDown2"]], [eyes]))} hands={[]} /></>); }, { dof: { blur: 0.8, focus: [-0.4, 1.0, -0.15] } });

// ================================================================ s6: the glass again. He looks at his shoe. The man looks at him
const s6 = sh("s6-seen", CUT.s6, CUT.end, "interior", move(CUT.s6, CUT.end, [2.1, 1.4, 1.94], [2.1, 1.4, 1.98], [1.585, 1.225, 3.2], [1.585, 1.225, 3.2], 41.5, 41),
  ({ f }) => { const a = bossDoor(f, { look: [0, -5], ...faces(f, [[0, "mStare"]]) }, {}, [1.45, 0, 2.25]); return (<><Set f={f} reflect target={[1.2, 1.1, 2.4]} size={2.2} keyDir={[-0.4, 0.8, -0.6]} keyI={3.4} fillI={1.9} /><DoorReflection f={f} flip><Hero f={f} a={easy(f, 1, { look: [22, -26, 0] })} hands={[]} /><Boss f={f} a={{ ...a, rotationY: yawTo([1.45, 0, 2.25], [2.1, 0, 4.46]) }} /></DoorReflection></>); }, { dof: { blur: 0.2, focus: [1.2, 1.5, 4.4] } });
void dirW; void handM;
export const shots_man = (): Shot[] => [c1, c2, c3, c4, c5, c6, c7, g1, g2, g3, g4, s1, s2, s3, s3b, s4, s5, s6];
