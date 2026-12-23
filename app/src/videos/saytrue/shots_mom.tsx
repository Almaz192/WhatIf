// What If 16 "Everything You Said Came True", agent 5: shots 23-34, the end of the story: he covers his mouth, Mom walks in, "Ugh... forget it", the soft click of the world, everybody forgets.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { GRADES } from "../../engine/looks";
import type { GradeParams } from "../../engine/grade";
import { youMats } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import type { PoseInput } from "../../cast/rig";
import { geo, lumpy, sblob, taper } from "../../cast/toon";
import { Horse } from "../../cast/say/horse";
import { Cat, PetDog, PET_COLORS, PetUmbrella, umbOnFloor } from "../../cast/say/pets";
import { carToWorld, HOME, Home16 } from "../../world/say/home";
import { placed } from "../../world/death/actB";
import { canvasTex } from "../../world/death/kitB";
import { Toon } from "../../world/vault/props";
import { memo } from "../../world/util";
import { flushed } from "../stoptime/cast";
import { HERO, MOM } from "./cast";
import { Act, clamp01, D2R, FH, HAND, handPose, Hero, hnd, lerp, lerp3, liveOn, Man, mixPose, move, mtx, PoseDef, POINT, S, say, sh, SPLAY, ss, STAND, toW, tt, V3, vanish, yawTo } from "./act";
import { beats, CLICK, CUT, W } from "./timeline";

const LOOK = "bank" as const;
/** where he stands from shot 23 to 34, and where Mom stops */
const HM: V3 = [0.5, 0, 1.7], MP: V3 = [2.1, 0, -2.4], HORSE_AT: V3 = [HOME.horse.x, 0, HOME.horse.chestZ];
const TO_MOM = yawTo(HM, MP), MOM_ROT = -20, MK = MOM.height ?? 1;
const bell = (f: number, a: number, b: number) => Math.sin(Math.PI * clamp01((f - a) / (b - a)));
/** with white eyeballs the lidded faces never close all the way: the shut eye is the sleeping face. at = the closed frame */
const lids = (f: number, at: number[], face: { expr: ExprName; blink?: number }): Pick<Act, "expr" | "blink"> => { const d = Math.min(...at.map((a) => Math.abs(f - a))); return d < 1.5 ? { expr: "asleep", blink: 0 } : d < 3 ? { ...face, blink: 0.5 } : { ...face, blink: face.blink ?? 0 }; };
const at = (f: number, keys: [number, ExprName][]): { expr: ExprName } => ({ expr: keys.reduce((e, [k, x]) => (f >= k ? x : e), keys[0][1]) });

// ================================================================ his hands on his mouth
/** a flat hand that wraps the cheek a little */
const COVER = handPose({ index: [3, 8, 14], middle: [0, 10, 16], ring: [-3, 12, 18], pinky: [-7, 14, 22], thumb: [0.084, 0.022, 0.05] });
const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { ...a, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [0, 0, 0], b.pole ?? [0, 0, 0], t) });
/** both palms over the mouth, one on top of the other; they are tied to the head, so they turn with it. slide = metres down the face, out = metres off the face */
const cover = (a: Act, slide = 0, out = 0): [FH, FH] => {
  const M = youMats(placed(HERO, a)).head, p = (v: V3): V3 => new THREE.Vector3(...v).applyMatrix4(M).toArray() as V3, d = (v: V3): V3 => new THREE.Vector3(...v).transformDirection(M).toArray() as V3;
  const k = clamp01(slide / 0.12), z = out + 0.012 * k;
  return [
    { side: -1, wrist: p([-0.13 - 0.01 * k, 0.03 - slide, 0.163 + z]), dir: d([1, 0.24 + 0.25 * k, 0.05]), palm: d([0.12, 0, -1]), pose: COVER, pole: [-0.85, 0.72, 0.12], s: 1.2 },
    { side: 1, wrist: p([0.126 + 0.01 * k, 0.008 - slide, 0.206 + z]), dir: d([-1, 0.3 + 0.2 * k, 0.0]), palm: d([-0.1, 0, -1]), pose: COVER, pole: [0.85, 0.7, 0.12], s: 1.2 },
  ];
};
/** the arms hang by his sides */
const hang = (a: Act): [FH, FH] => [hnd(a, -1, [-0.25, 0.83, 0.05], [0, -1, 0.12], [1, -0.05, 0.1], HAND.relaxed, { pole: [-0.7, 1.0, -0.6] }), hnd(a, 1, [0.25, 0.83, 0.05], [0, -1, 0.12], [-1, -0.05, 0.1], HAND.relaxed, { pole: [0.7, 1.0, -0.6] })];

// ================================================================ the mess
const lookAt = (p: V3, rot: number, eyeY: number, eye: V3): [number, number] => { const y = ((yawTo(p, eye) - rot + 540) % 360) - 180, d = Math.hypot(eye[0] - p[0], eye[2] - p[2]); return [Math.max(-48, Math.min(48, y)), Math.max(-20, Math.min(30, Math.atan2(eye[1] - p[1] - eyeY, d) / D2R))]; };
type Pt = { kind: "cat" | "dog"; p: V3; rot: number; pose: "sit" | "stand" | "lie"; c?: number; scale?: number; seed: number };
const { seatY: SY, seatZ: SZ } = HOME.couch;
const PETS: Pt[] = [
  { kind: "cat", p: [-0.35, SY, SZ], rot: 16, pose: "sit", seed: 0 }, { kind: "dog", p: [0.62, SY, SZ], rot: -8, pose: "sit", seed: 1 },          // these two sit there since shot 22
  { kind: "cat", p: [0.12, SY, SZ + 0.07], rot: 4, pose: "sit", c: 1, scale: 0.74, seed: 2 }, { kind: "dog", p: [-0.86, 0, -1.3], rot: 12, pose: "stand", c: 1, seed: 3 },
];
const UMBS: { p: V3; yaw: number; c: string; k?: number }[] = [{ p: [-1.12, 0, -0.42], yaw: 24, c: PET_COLORS.umbrellas[0] }, { p: [0.62, 0, -0.98], yaw: -14, c: PET_COLORS.umbrellas[3] }, { p: [-0.28, 0, -0.02], yaw: 38, c: PET_COLORS.umbrellas[1] }, { p: [1.05, SY, SZ + 0.02], yaw: -16, c: PET_COLORS.umbrellas[2], k: 0.8 }];
/** the frames at which they are gone (shot 33): the cats, the dogs, their umbrellas, the horse, the car */
const G0 = CUT.s33 + 4, GONE = { pets: [G0, G0 + 5, G0 + 2, G0 + 8], umbs: [G0 + 9, G0 + 5, G0 + 3, G0 + 6], horse: G0 + 13, car: G0 + 21 }, BACK: [number, number] = [G0 + 17, G0 + 40];
/** the hazard lamps: 9 frames on, 11 off, soft edges, one clock for all the shots */
const hz = (f: number) => { const q = (((f - (W.car3 + 1)) % 20) + 20) % 20; return ss(0, 2.5, q) * (1 - ss(8, 11, q)); };
/** soft amber halos on the hazard lamps of the car (nose corners and mirrors), so that the blinking reads in a wide shot */
const haloTex = () => canvasTex("v16halo", 128, 128, (g) => { g.clearRect(0, 0, 128, 128); const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,190,70,1)"); r.addColorStop(0.3, "rgba(255,150,30,.5)"); r.addColorStop(1, "rgba(255,130,10,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const Halos: React.FC<{ f: number }> = ({ f }) => { const h = hz(f) * (1 - ss(GONE.car - 5, GONE.car, f)); return h < 0.02 ? null : (<>{([[0.79, 0.9, 2.06, 0.62], [-0.79, 0.9, 2.06, 0.62], [0.95, 1.05, 1.03, 0.36], [-0.95, 1.05, 1.03, 0.36]] as number[][]).map(([x, y, z, r], i) => <sprite key={i} position={carToWorld([x, y, z])} scale={[r, r, 1]} layers={NOINK} renderOrder={28}><spriteMaterial map={haloTex()} transparent opacity={0.85 * h} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>)}</>); };
const Pets: React.FC<{ f: number; eye: V3; blink?: number }> = ({ f, eye, blink }) => (<>
  {PETS.map((q, i) => { const k = vanish(f, GONE.pets[i]); if (k < 0.01) return null; const C = q.kind === "cat" ? Cat : PetDog, col = q.c === undefined ? {} : (q.kind === "cat" ? PET_COLORS.cats : PET_COLORS.dogs)[q.c]; return <C key={i} t={tt(f) + q.seed * 2.3} pose={q.pose} position={q.p} rotationY={q.rot} scale={(q.scale ?? 1) * k} look={lookAt(q.p, q.rot, q.kind === "cat" ? 0.27 : 0.48, eye)} blink={blink} {...col} />; })}
  {UMBS.map((u, i) => { const k = vanish(f, GONE.umbs[i]) * (u.k ?? 1); return k < 0.01 ? null : <PetUmbrella key={i} matrix={umbOnFloor(u.p, u.yaw).scale(new THREE.Vector3(k, k, k))} color={u.c} />; })}
</>);
const TheHorse: React.FC<{ f: number; look?: [number, number]; nod?: number; blink?: number; ears?: number }> = ({ f, look = [20, 2], nod = 0, blink, ears = 0.7 }) => { const k = vanish(f, GONE.horse); return k < 0.01 ? null : <Horse position={HORSE_AT} scale={k} t={tt(f)} look={look} nod={nod} blink={blink} ears={ears} hoofUp={1} fork={1} />; };

// ================================================================ Mom: a paper bag in her left arm, a wet folded umbrella in her right hand
const ROD = handPose({ index: [2, 55, 72], middle: [0, 57, 73], ring: [-2, 59, 74], pinky: [-5, 62, 76], thumb: [0.05, 0.036, 0.09] });
const bagGeo = () => geo("v16:bag", () => {
  const s = new THREE.Shape(), h = new THREE.Path(), w = 0.125, d = 0.082, t = 0.007; s.moveTo(-w, -d); s.lineTo(w, -d); s.lineTo(w, d); s.lineTo(-w, d); s.closePath(); h.moveTo(-w + t, -d + t); h.lineTo(-w + t, d - t); h.lineTo(w - t, d - t); h.lineTo(w - t, -d + t); h.closePath(); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.31, bevelEnabled: false, steps: 6 }), p = g.attributes.position as THREE.BufferAttribute; g.rotateX(-Math.PI / 2);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i), c = Math.sin(y * 34) * 0.0022 + 0.004 * Math.sin(y * 13 + x * 9); p.setXYZ(i, x * (1 + 0.05 * y) + c, y + (y > 0.3 ? 0.007 * Math.sin(x * 60 + z * 31) : 0), z + c * 0.6); }
  g.computeVertexNormals(); return lumpy(g, 0, 1, 3);
});
const boxG = (k: string, x: number, y: number, z: number) => geo(`v16:box${k}`, () => lumpy(new THREE.BoxGeometry(x, y, z), 0, 1, 1));
const Bag: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => { const P = (g: THREE.BufferGeometry, c: string, p: V3, r: V3 = [0, 0, 0], hull = 0.7, seed = 5) => <Toon geo={g} color={c} matrix={m.clone().multiply(mtx(p, r))} hull={hull} seed={seed} />; return (<>
  {P(bagGeo(), "#c99a63", [0, 0, 0], [0, 0, 0], 0.9)}{P(boxG("bagIn", 0.232, 0.25, 0.146), "#8a6238", [0, 0.128, 0], [0, 0, 0], 0)}
  {P(taper(0.03, 0.034, 0.36, 0.04, 6), "#dc9f4d", [0.05, 0.47, -0.012], [0.08, 0, -0.2], 0.8, 6)}
  {P(boxG("milk", 0.075, 0.2, 0.07), "#f3efe4", [-0.062, 0.29, -0.026], [0, 0.25, 0.04], 0.7, 7)}{P(boxG("milkB", 0.078, 0.05, 0.073), "#4f8fc4", [-0.0615, 0.31, -0.026], [0, 0.25, 0.04], 0, 7)}
  {([[-0.02, 0.44, 0.04, 0.3, -0.12], [0.012, 0.47, 0.046, 0.22, 0.1], [-0.05, 0.42, 0.046, 0.42, 0.3]] as number[][]).map(([x, y, z, rx, rz], i) => <React.Fragment key={i}>{P(taper(0.006, 0.02, 0.22, 0.06, 8 + i), i % 2 ? "#5f9a4a" : "#4d873f", [x, y, z], [rx, 0, rz], 0.6, 8 + i)}</React.Fragment>)}
  {P(sblob(0.036, 0.034, 0.036, 2.1, 0.02, 4), "#d8432f", [0.086, 0.286, 0.04], [0, 0, 0], 0.7, 9)}
</>); };
/** a few drops from the tip of the umbrella and the small wet spot under it */
const Drips: React.FC<{ tip: V3; f: number; from: number }> = ({ tip, f, from }) => {
  const m = memo("v16:drip", () => new THREE.MeshStandardMaterial({ color: "#cfe0ea", roughness: 0.1, transparent: true, opacity: 0.85 })), w = memo("v16:dripW", () => new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 0.06, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const g = memo("v16:dripG", () => new THREE.SphereGeometry(1, 12, 8)), n = f - from, r = 0.045 + 0.075 * ss(0, 40, n);
  return n < 0 ? null : (<>{[0, 1].map((i) => { const q = ((n + i * 9) % 18) / 11, y = tip[1] - 0.012 - 1.2 * q * q * tip[1]; return y > 0.006 && q > 0.04 ? <mesh key={i} geometry={g} material={m} position={[tip[0], y, tip[2]]} scale={[0.0085, 0.013, 0.0085]} layers={NOINK} /> : null; })}
    <mesh position={[tip[0], 0.004, tip[2]]} rotation={[-Math.PI / 2, 0, 0.4]} scale={[r, r * 0.8, 1]} material={w} layers={NOINK}><circleGeometry args={[1, 32]} /></mesh></>);
};
type MomP = { f: number; pos?: V3; rot?: number; walk?: number; /** metres walked, drives the steps */ dist?: number; look?: [number, number, number?]; lean?: V3; face: Pick<Act, "expr" | "blink">; /** 0..1 the umbrella hand opens to the side: "what is this?" */ ask?: number; drip?: number; shadow?: boolean };
const Mom: React.FC<MomP> = ({ f, pos = MP, rot = MOM_ROT, walk = 0, dist = 0, look = [0, 0], lean = [0, 0, 0], face, ask = 0, drip }) => {
  const st = liveOn({ ...STAND, spine: [1 + lean[0], lean[1], lean[2]], hipL: [0, 0, 3], hipR: [0, 0, -3] }, f, 0.6), pose: PoseInput = walk > 0.01 ? ([st, { pose: "walk", w: walk, t: dist / 1.22 }] as PoseInput) : st;
  const a: Act = { pose, t: tt(f), position: pos, rotationY: rot, look, ...face }, bob = 0.008 * walk * S((dist / 1.22) * Math.PI * 4);
  const L = hnd(a, 1, [0.292, 0.985 + bob, 0.316], [-1, 0.1, 0.05], [0.05, 0, -1], HAND.open, { k: MK, pole: [0.75, 0.8, -0.1], s: 1.12 });
  const gp = lerp3([-0.275, 0.965 + bob, 0.2], [-0.4, 1.06 + bob, 0.26], ask), R = hnd(a, -1, gp, [0.05 - 0.5 * ask, 0.05, 1], [1, 0, 0.0 + 0.5 * ask], ROD, { k: MK, pole: [-0.8, 0.75, -0.6], s: 1.12 });
  // the shaft runs down through the fist: hand space [0.072, 0.0275]
  const X = new THREE.Vector3(...R.dir).normalize(), Y = new THREE.Vector3(...R.palm); Y.addScaledVector(X, -Y.dot(X)).normalize();
  const c = new THREE.Vector3(...R.wrist).addScaledVector(X, 0.072 * 1.12).addScaledVector(Y, 0.0275 * 1.12), sw = 0.05 * S(f / 9) + 0.12 * walk * S((dist / 1.22) * Math.PI * 2);
  const U = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(mtx([0, 0, 0], [Math.PI + sw, rot * D2R, 0.1 * ask])).multiply(new THREE.Matrix4().makeScale(1.6, 1.6, 1.6)), tip = new THREE.Vector3(0, 0.476, 0).applyMatrix4(U);
  return (<><Man s={MOM} a={a} hands={[L, R]} seed={3} /><Bag m={mtx(toW(a, [0.168, 0.862 + bob, 0.23], MK), [0.04, (rot + 6) * D2R, 0])} /><PetUmbrella matrix={U} color="#3f74c4" color2="#3a69b0" open={0} />{drip !== undefined ? <Drips tip={tip.toArray() as V3} f={f} from={drip} /> : null}</>);
};

// ================================================================ s23: "You cover your mouth. No more talking"
const CLAP = W.cover + 5;
const s23 = sh("23-cover", CUT.s23, CUT.s24, LOOK, move(CUT.s23, CUT.s24, [0.02, 1.52, 3.62], [0.06, 1.5, 3.36], [0.4, 1.37, 1.7], [0.42, 1.385, 1.7], 42, 41),
  ({ f }) => {
    const up = ss(CUT.s23 - 4, CLAP, f), hit = Math.exp(-Math.max(0, f - CLAP) / 4) * (f >= CLAP ? 1 : 0), no = ss(W.talking - 22, W.talking - 16, f) * (1 - ss(CUT.s24 - 8, CUT.s24, f)), side = 13 * ss(CLAP + 9, CLAP + 13, f) - 25 * ss(W.talking - 26, W.talking - 21, f) + 12 * ss(CUT.s24 - 12, CUT.s24 - 6, f);
    const a: Act = { pose: liveOn({ ...STAND, spine: [2 - 4 * hit, 0, 0], neck: [0, 0, 0], head: [2 + 5 * hit, 0, 0] }, f, 0.5), t: tt(f), position: HM, rotationY: -8, look: [-4 + side + 6 * no * S(f / 2.6), 0], ...lids(f, [W.talking - 24], at(f, [[0, "scared"], [CLAP - 1, "panic"]])) };
    const low = [hnd(a, -1, [-0.2, 1.12, 0.3], [0.5, 0.8, 0.1], [0.5, 0.1, -1], SPLAY), hnd(a, 1, [0.2, 1.1, 0.33], [-0.5, 0.8, 0.1], [-0.5, 0.1, -1], SPLAY)], c = cover(a);
    return (<><Home16 f={f} target={[0.4, 1.1, 0.6]} size={3.6} car={1} fall={1} hazard={hz(f)} /><Halos f={f} /><Pets f={f} eye={[HM[0], 1.4, HM[2]]} /><TheHorse f={f} /><Hero a={a} hands={[mixH(low[0], c[0], up), mixH(low[1], c[1], up)]} /></>);
  }, { dof: { blur: 1.8, focus: [0.48, 1.45, 1.86] } });

// ================================================================ s24: the whole mess; not one word
const s24 = sh("24-mess", CUT.s24, CUT.s25, LOOK, move(CUT.s24, CUT.s25, [-0.12, 1.92, 5.3], [-0.14, 1.9, 5.08], [-0.37, 1.62, -2], [-0.37, 1.62, -2], 65, 65),
  ({ f }) => {
    const n = f - CUT.s24, a: Act = { pose: liveOn({ ...STAND, spine: [1, 0, 0] }, f, 0.3), t: tt(f), position: HM, rotationY: -12, look: [-10 + 26 * ss(9, 17, n) - 22 * ss(25, 32, n), -2], expr: "panic", blink: 0 };
    return (<><Home16 f={f} target={[-0.3, 1.4, -0.6]} size={5.4} car={1} fall={1} hazard={hz(f)} /><Halos f={f} /><Pets f={f} eye={[HM[0], 1.5, HM[2]]} /><TheHorse f={f} look={[26, 0]} blink={clamp01(1 - Math.abs(n - 21) / 3)} /><Hero a={a} hands={cover(a)} /></>);
  });

// ================================================================ s25: "Then Mom walks in"
const PUSH = CUT.s25 + 4, STOP = W.walks + 20;
const momX = (f: number): V3 => { const u = ss(CUT.s25 - 8, STOP + 5, f), z = lerp(-4.35, MP[2], u); return [lerp(2.47, MP[0], ss(-3.7, MP[2], z)), z < -3.7 ? -0.018 : 0, z]; };
const s25 = sh("25-mom", CUT.s25, CUT.s26, LOOK, move(CUT.s25, CUT.s26, [1.25, 1.52, 0.62], [1.32, 1.5, 0.42], [2.22, 1.16, -3.2], [2.17, 1.16, -3.0], 46, 45),
  ({ f }) => {
    const p = momX(f), d = p[2] + 4.35, w = 1 - ss(STOP - 7, STOP + 2, f), see = ss(STOP - 9, STOP - 2, f), door = ss(PUSH - 3, PUSH + 17, f) * (1 + 0.03 * Math.exp(-Math.max(0, f - PUSH - 17) / 5) * S((f - PUSH - 17) / 2));
    return (<><Home16 f={f} target={[2.2, 1.1, -2.6]} size={3} car={1} fall={1} hazard={hz(f)} door={Math.min(1, door)} /><Pets f={f} eye={[p[0], 1.45, p[2]]} />
      <Mom f={f} pos={p} rot={lerp(-6, MOM_ROT, ss(-3.6, MP[2], p[2]))} walk={w} dist={d} look={[lerp(4, -14, see), lerp(-7, 2, see)]} lean={[-3 * see, 0, 0]} face={lids(f, [STOP - 8], at(f, [[0, "neutral"], [STOP - 8, "worried"]]))} drip={PUSH + 14} /></>);
  }, { dof: { blur: 0.8, focus: [2.15, 1.4, -2.7] } });

// ================================================================ s26: she sees the cats
const s26 = sh("26-cats", CUT.s26, CUT.s27, LOOK, move(CUT.s26, CUT.s27, [0.72, 1.34, 1.35], [0.66, 1.26, 1.08], [0.25, 0.63, -1.7], [0.23, 0.65, -1.7], 52, 52),
  ({ f, cam }) => <><Home16 f={f} target={[0.3, 0.8, -1.3]} size={2.8} car={1} fall={1} hazard={hz(f)} door={1} /><Halos f={f} /><Pets f={f} eye={cam.pos as V3} /></>, { dof: { blur: 0.7, focus: [0.3, 0.8, -1.7] } });

// ================================================================ s27: the horse nods politely
const s27 = sh("27-horse", CUT.s27, CUT.s28, LOOK, move(CUT.s27, CUT.s28, [-1.22, 1.5, 0.72], [-1.28, 1.49, 0.6], [-2.3, 1.36, -1.12], [-2.31, 1.36, -1.12], 45, 45),
  ({ f }) => { const n = f - W.horse3, nod = 22 * Math.sin(Math.PI * clamp01((n + 1) / 16)) ** 2; return (<><Home16 f={f} target={[-2.3, 1, -1.1]} size={2.6} car={1} fall={1} hazard={hz(f)} door={1} /><Halos f={f} /><Pets f={f} eye={MP} /><TheHorse f={f} look={[14, 4]} nod={nod} blink={clamp01(1.4 - Math.abs(n - 7) / 4)} ears={0.8} /></>); }, { dof: { blur: 1.4, focus: [-2.35, 1.4, -1.0] } });

// ================================================================ s28: the car on the wall, hazard lights on
const s28 = sh("28-car", CUT.s28, CUT.s29, LOOK, move(CUT.s28, CUT.s29, [2.0, 1.62, 1.55], [1.88, 1.66, 1.4], [0.42, 2.45, -2.7], [0.42, 2.5, -2.7], 58, 58),
  ({ f }) => <><Home16 f={f} target={[0.4, 2.4, -2.2]} size={4} car={1} fall={1} hazard={hz(f)} door={1} /><Halos f={f} /><Pets f={f} eye={MP} /></>);

// ================================================================ s29: "What is going on here?"
const Q29 = beats(W.what2, W.here + 11);
const s29 = sh("29-what", CUT.s29, CUT.s30, LOOK, move(CUT.s29, CUT.s30, [1.62, 1.47, -0.72], [1.65, 1.46, -0.86], [2.13, 1.3, -2.4], [2.13, 1.32, -2.4], 41, 40),
  ({ f }) => {
    const k = ss(W.what2 - 1, W.what2 + 9, f), y = -20 * (1 - ss(W.what2 + 5, W.what2 + 14, f)) + 9 * bell(f, W.what2 + 15, W.here + 4), open: ExprName = f < W.what2 + 8 || f >= W.here ? "alarm" : "wonder";
    return (<><Home16 f={f} target={[2.1, 1.1, -2.2]} size={2.4} car={1} fall={1} hazard={hz(f)} door={1} /><Halos f={f} />
      <Mom f={f} look={[y, 2 + 2 * S(f / 5) * k, 5 * k]} lean={[2 * k, 0, 1.5 * k]} ask={k} face={{ ...say(f, "worried", Q29, open), blink: 0 }} drip={PUSH + 14} /></>);
  }, { dof: { blur: 2, focus: [2.1, 1.42, -2.2] } });

// ================================================================ s30: "You want to explain. Don't say it": the mouth opens, the hands catch it
const CATCH = W.explain + 18, AZ30 = 132;
const s30 = sh("30-explain", CUT.s30, CUT.s31, LOOK, move(CUT.s30, CUT.s31, [HM[0] + 1.62 * S(AZ30 * D2R), 1.5, HM[2] + 1.62 * Math.cos(AZ30 * D2R)], [HM[0] + 1.5 * S(AZ30 * D2R), 1.49, HM[2] + 1.5 * Math.cos(AZ30 * D2R)], [0.5, 1.37, 1.7], [0.5, 1.385, 1.7], 43, 42),
  ({ f }) => {
    const down = ss(CUT.s30 + 2, W.want2 + 6, f) * (1 - ss(CATCH - 6, CATCH, f)), pt = ss(W.want2 + 3, W.want2 + 11, f) * (1 - ss(CATCH - 7, CATCH - 2, f)), hit = f >= CATCH ? Math.exp(-(f - CATCH) / 4) : 0, no = ss(W.dont2, W.dont2 + 4, f) * (1 - ss(CUT.s31 - 7, CUT.s31, f)), inh = ss(W.want2 + 2, W.explain, f) * (1 - ss(CATCH - 6, CATCH, f));
    const a: Act = { pose: liveOn({ ...STAND, spine: [1 + 5 * inh - 8 * hit, 0, 0], head: [-3 * inh + 5 * hit, 0, 0], shL: [0, 0, 8], shR: [0, 0, -8] }, f, 0.6), t: tt(f), position: HM, rotationY: TO_MOM - 12, look: [4 + 7 * no * S(f / 2.7), 1], ...lids(f, [W.want2 - 1], at(f, [[0, "panic"], [W.want2, "worried"], [W.want2 + 8, "wonder"], [CATCH - 1, "panic"]])) };
    const c = cover(a, 0, 0.02 * bell(f, CATCH - 6, CATCH)), one = hnd(a, -1, [-0.2, 1.2, 0.3], [0.05, 1, 0.12], [0.35, 0.05, 1], POINT, { pole: [-0.75, 0.75, 0.0] }), two = hnd(a, 1, [0.17, 1.06, 0.27], [-0.65, 0.5, 0.35], [-0.35, 0.6, -0.7], HAND.relaxed, { pole: [0.8, 0.75, -0.1] });
    const low: [FH, FH] = [mixH(cover(a, 0.12, 0.03)[0], one, pt), mixH(cover(a, 0.12, 0.03)[1], two, pt)];
    return (<><Home16 f={f} target={[0.3, 1.1, 1.7]} size={3} front car={1} fall={1} hazard={hz(f)} door={1} /><Halos f={f} /><Hero a={a} hands={[mixH(c[0], low[0], down), mixH(c[1], low[1], down)]} /></>);
  }, { dof: { blur: 2.6, focus: [0.56, 1.45, 1.6] } });

// ================================================================ s31: "Don't say it." Very close: puffed cheeks, the hands slide down
const HURT = W.dont3 + 42, AZ31 = 146;
const s31 = sh("31-dont-say-it", CUT.s31, CUT.s32, LOOK, move(CUT.s31, CUT.s32, [HM[0] + 1.3 * S(AZ31 * D2R), 1.5, HM[2] + 1.3 * Math.cos(AZ31 * D2R)], [HM[0] + 1.16 * S(AZ31 * D2R), 1.49, HM[2] + 1.16 * Math.cos(AZ31 * D2R)], [0.5, 1.45, 1.7], [0.5, 1.46, 1.7], 41, 41),
  ({ f }) => {
    const fill = ss(CUT.s31 - 6, CUT.s31 + 26, f), sl = ss(W.dont3 + 13, HURT + 6, f), q = fill * (0.4 + 0.6 * ss(CUT.s31 + 20, HURT + 10, f)), j = q * S(f * 2.7) * 0.7;
    const a: Act = { pose: { ...STAND, spine: [-2 * fill, 0, 0.3 * j], neck: [0, 0, 0], head: [2 - 3 * sl, 0, j] }, t: tt(CUT.s31), position: HM, rotationY: AZ31 + 2, look: [1, 1], ...lids(f, [HURT], at(f, [[0, "holdWide"], [HURT, "holdHurt"]])) };
    return (<><Home16 f={f} target={[0.3, 1.1, 1.7]} size={2.6} front car={1} fall={1} hazard={hz(f)} door={1} /><Halos f={f} /><Man s={flushed(HERO, 0.62 * q)} a={a} hands={cover(a, 0.165 * sl, 0.01 + 0.012 * fill)} cheeks={0.6 + 1.3 * fill} /></>);
  }, { dof: { blur: 3, focus: [0.55, 1.46, 1.58] } });

// ================================================================ s32: "Ugh... forget it" - he says it; the world clicks
const WAVE = W.forget + 3;
const s32 = sh("32-forget-it", CUT.s32, CUT.s33, LOOK, move(CUT.s32, CUT.s33, [0.36, 1.47, 3.42], [0.38, 1.47, 3.26], [0.65, 1.37, 1.7], [0.65, 1.38, 1.7], 43, 43),
  ({ f }) => {
    const turn = ss(CUT.s32 - 6, CUT.s32 + 12, f), ugh = ss(W.ugh - 3, W.ugh + 3, f) * (1 - ss(W.ugh + 11, W.forget - 2, f)), lift = ss(W.ugh + 12, WAVE, f), flick = ss(WAVE, WAVE + 8, f), fall = ss(WAVE + 15, WAVE + 36, f), sag = ss(W.forget, CLICK - 4, f), odd = ss(CLICK + 3, CLICK + 13, f);
    const mouth = f < W.forget - 4 ? { expr: (f >= W.ugh && f < W.ugh + 11 ? "yawn" : f < W.ugh ? "holdHurt" : "tired") as ExprName } : say(f, f > W.it + 6 ? "sad" : "tired", beats(W.forget, W.it + 8), "groggy");
    const a: Act = { pose: liveOn({ ...STAND, spine: [1 - 5 * ugh + 5 * sag, 0, -2 * flick * (1 - fall)], neck: [0, 0, 0], head: [-13 * ugh + 3 * sag, 0, 6 * ugh - 3 * sag] }, f, 0.5), t: tt(f), position: HM, rotationY: lerp(82, 2, turn), look: [lerp(-4, 6, odd), 0], ...(f >= CLICK - 1 ? lids(f, [CLICK + 3], { expr: "sad" }) : { ...mouth, blink: 0 }) };
    // the left hand comes up loosely and throws the whole thing away to the side
    const h = hang(a), up = hnd(a, 1, [0.17, 1.27, 0.3], [-0.45, 0.85, 0.15], [-0.4, 0.1, -1], HAND.relaxed, { pole: [0.8, 0.72, 0.0] }), out = hnd(a, 1, [0.245, 1.29, 0.3], [0.5, 0.42, 0.6], [0.05, -0.8, 0.6], SPLAY, { pole: [0.75, 0.75, -0.1] });
    const L = mixH(mixH(mixH(cover(a, 0.18, 0.05)[1], up, lift), out, flick), h[1], fall), R = mixH(cover(a, 0.18, 0.05)[0], h[0], ss(CUT.s32 + 2, W.ugh + 10, f));
    return (<><Home16 f={f} target={[0.9, 1.1, 0.4]} size={4} car={1} fall={1} hazard={hz(f)} door={1} /><Halos f={f} /><Pets f={f} eye={[HM[0], 1.4, HM[2]]} /><Mom f={f} look={[2, 0, 4]} face={lids(f, [1706, CLICK + 6], { expr: "worried" })} /><Man s={flushed(HERO, 0.6 * (1 - ss(W.ugh, W.forget + 6, f)))} a={a} hands={[R, L]} cheeks={1.9 * (1 - ss(W.ugh - 3, W.ugh + 1, f))} /></>);
  }, { dof: { blur: 2.2, focus: [0.5, 1.45, 1.86] }, grade: (f: number) => ({ from: LOOK, to: SOFT, t: ss(CLICK, CLICK + 6, f) * (1 - ss(CLICK + 9, CUT.s33 + 1, f)) }), overlay: ({ f }) => <Ripple n={f - CLICK} /> });
/** the click: for a moment the picture is a little lighter and paler, a soft ring of light runs outward from him */
const g0 = GRADES[LOOK], SOFT: GradeParams = { ky: g0.ky.map((v, i) => v + [0, 0.02, 0.03, 0.03, 0.02, 0.008, 0][i]), sat: [g0.sat[0] * 0.88, g0.sat[1] * 0.88, g0.sat[2] * 0.9], tintS: [g0.tintS[0] - 0.004, g0.tintS[1] + 0.006], tintM: [g0.tintM[0] - 0.008, g0.tintM[1] + 0.006], tintH: [g0.tintH[0] - 0.008, g0.tintH[1] + 0.004], vig: g0.vig };
const Ripple: React.FC<{ n: number }> = ({ n }) => { if (n < 0 || n > 21) return null; const r = 120 + 52 * n, o = 0.3 * Math.sin(Math.PI * clamp01((n + 1) / 23)); return <div style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "soft-light", opacity: o * 2, background: `radial-gradient(circle at 40% 44%, rgba(255,246,222,0) ${Math.max(0, r - 260)}px, rgba(255,246,222,0.95) ${r}px, rgba(255,246,222,0) ${r + 260}px)` }} />; };

// ================================================================ s33: "And everybody does"
/** a soft puff where something was: a few round wisps that open and fade */
const puffTex = () => canvasTex("v16puff", 128, 128, (g) => { g.clearRect(0, 0, 128, 128); const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, "rgba(255,252,242,.95)"); r.addColorStop(0.55, "rgba(255,250,238,.6)"); r.addColorStop(1, "rgba(255,250,238,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const Puff: React.FC<{ f: number; at: number; p: V3; r: number }> = ({ f, at: a, p, r }) => {
  const u = (f - a - 3) / 20; if (u <= 0 || u >= 1) return null; const o = 0.62 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) * (1 - u), e = 1 - (1 - u) ** 2;
  return (<>{Array.from({ length: 7 }, (_, i) => { const an = i * 0.898 + a, d = r * (0.25 + 0.6 * e) * (i ? 1 : 0), s = r * (0.75 + 0.5 * e) * (0.8 + 0.12 * (i % 3)); return <sprite key={i} position={[p[0] + d * Math.cos(an), p[1] + d * 0.8 * S(an) + 0.12 * r * e, p[2] + 0.02 * i]} scale={[s, s, 1]} layers={NOINK} renderOrder={30}><spriteMaterial map={puffTex()} transparent opacity={Math.max(0, o)} depthWrite={false} /></sprite>; })}</>);
};
const MBLINK = G0 + 10, TURN = G0 + 13;
const s33 = sh("33-everybody-does", CUT.s33, CUT.s34, LOOK, move(CUT.s33, CUT.s34, [1.0, 1.85, 6.65], [0.98, 1.84, 6.42], [-0.09, 1.82, -2], [-0.09, 1.82, -2], 60, 60),
  ({ f }) => {
    const go = clamp01((f - TURN - 5) / (CUT.s34 - TURN - 5)), u = go * go * (1.6 - 0.6 * go), mp = lerp3(MP, [2.44, 0, -3.5], u), rot = lerp(MOM_ROT, 162, ss(TURN, TURN + 12, f)), dist = u * 1.15;
    const a: Act = { pose: liveOn({ ...STAND, spine: [5, 0, 0], head: [3, 0, 0] }, f, 0.8), t: tt(f), position: HM, rotationY: 2, look: [6 - 26 * ss(G0 + 14, G0 + 24, f) + 14 * ss(G0 + 33, G0 + 42, f), 0], ...lids(f, [G0 + 26], at(f, [[0, "tired"], [G0 + 26, "worried"]])) };
    return (<><Home16 f={f} target={[-0.2, 1.4, -0.8]} size={5.8} car={vanish(f, GONE.car)} fall={1 - ss(BACK[0], BACK[1], f)} hazard={hz(f)} door={1} /><Halos f={f} /><Pets f={f} eye={[HM[0], 1.4, HM[2]]} /><TheHorse f={f} look={[26, 0]} />
      {PETS.map((q, i) => <Puff key={i} f={f} at={GONE.pets[i]} p={[q.p[0], q.p[1] + 0.2, q.p[2] + 0.1]} r={0.3} />)}<Puff f={f} at={GONE.horse} p={[-2.25, 1.15, -1.0]} r={0.9} /><Puff f={f} at={GONE.car} p={[0.35, 2.8, -2.6]} r={1.3} />
      <Mom f={f} pos={mp} rot={rot} walk={ss(TURN + 3, TURN + 10, f)} dist={dist} look={[3 * (1 - ss(TURN, TURN + 6, f)), 0, 0]} face={lids(f, [MBLINK], at(f, [[0, "worried"], [MBLINK, "neutral"]]))} /><Hero a={a} hands={hang(a)} /></>);
  });

// ================================================================ s34: "Even you"
const GOES = W.even + 6;
const s34 = sh("34-even-you", CUT.s34, CUT.s35, LOOK, move(CUT.s34, CUT.s35, [-0.8, 1.74, 2.56], [-0.7, 1.73, 2.5], [0.86, 1.42, 1.66], [0.86, 1.43, 1.66], 47, 47),
  ({ f }) => {
    const n = ss(GOES - 2, GOES + 14, f), a: Act = { pose: liveOn({ ...STAND, spine: [4 - 2 * n, 0, 0], neck: [0, 0, 0], head: [3 - 3 * n, 0, -5 * n] }, f, 0.7), t: tt(f), position: HM, rotationY: -44, look: [lerp(-6, 24, n), lerp(-3, 4, n)], ...lids(f, [GOES], at(f, [[0, "worried"], [GOES, "neutral"]])) };
    return (<><Home16 f={f} target={[1.2, 1.1, 1.4]} size={3.4} front /><Hero a={a} hands={hang(a)} /></>);
  }, { dof: { blur: 0.9, focus: [0.42, 1.45, 1.82] } });

export const shotsMom = (): Shot[] => [s23, s24, s25, s26, s27, s28, s29, s30, s31, s32, s33, s34];
