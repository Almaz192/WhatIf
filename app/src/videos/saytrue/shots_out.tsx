// What If 16 "Everything You Said Came True", agent 2: outside and the friend. Shots 4 (a cat lands on his car, then a dog), 5 (the sky full of them), 16 (the friend in the cafe).
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { Pet, place, S as Sc } from "../../cast/say/cat";
import { Floater, FloaterSky, GRIP, PET_COLORS, PetUmbrella, skyItems, umbOnFloor } from "../../cast/say/pets";
import { CAR_AT, RedCar, ROAD, Yard } from "../../world/say/yard";
import { Phone, PHONE } from "../../world/last/phone";
import { pinch } from "../../world/rewind/b-util";
import { Cafe } from "../../world/stop/cafeB";
import { Rain } from "../../world/luck/rainA";
import { Parts, PartsB, box, canvasTex, cyl, std } from "../../world/death/kitB";
import { memo, rng } from "../../world/util";
import { spec } from "../stoptime/cast";
import type { YouSpec } from "../../cast/You";
import { Act, clamp01, HAND, hnd, lerp, lerp3, liveOn, Man, move, mtx, PoseDef, S, say, scr, sh, ss, STAND, tt, u01, V3 } from "./act";
import { FRIEND as FR0 } from "./cast";
import { beats, CUT, W } from "./timeline";

// ================================================================ shot 4
const LAND = [W.lands + 6, W.dog - 2] as const;                                          // the paws touch the roof / the bonnet
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** height over the landing place, `v` metres a frame, the last frames softer */
const drop = (m: number, v: number) => (m <= 0 ? 0 : m < 8 ? (v * m * m) / 16 + (v * m) / 2 : v * m);
const spring = (n: number, a: number) => (n <= 0 ? 0 : a * Math.exp(-n / 9) * S(n / 2.9));
const mixM = (a: THREE.Matrix4, b: THREE.Matrix4, k: number, arc: number) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p2 = p.clone(), q2 = q.clone(); a.decompose(p, q, s); b.decompose(p2, q2, s); p.lerp(p2, k); p.y += arc * S(Math.PI * k); return new THREE.Matrix4().compose(p, q.slerp(q2, k), s); };
/** one animal comes down on `at` (world), bends its legs, sits down; its umbrella tips over and lies down at `lay` */
const Lander: React.FC<{ kind: "cat" | "dog"; f: number; land: number; at: V3; rot: number; v: number; lay: V3; layYaw: number; umb: string; color: string; patch: string; seed: number; give: V3; tilt?: number; look: [number, number] }> = ({ kind, f, land, at, rot, v, lay, layYaw, umb, color, patch, seed, give, tilt = 0, look }) => {
  const n = f - land;
  if (n < 0) return <Floater kind={kind} position={plus(at, [0, drop(-n, v), 0])} rotationY={rot} t={tt(f)} color={color} patch={patch} umbrella={umb} seed={seed} sway={Math.min(1, -n / 14)} look={look} blink={0} />;
  const sit = 11, a = n < sit ? 0.2 * Math.exp(-n / 3.2) * Math.cos(n / 2.2) : 0.14 * Math.exp(-(n - sit) / 3) * Math.cos((n - sit) / 2.2), m = place(plus(at, give), rot).multiply(new THREE.Matrix4().makeRotationX((tilt * Math.PI) / 180)).multiply(Sc(1 + 0.45 * a, 1 - a, 1 + 0.45 * a));
  const u0 = place(at, rot).multiply(new THREE.Matrix4().makeTranslation(...GRIP[kind])), u = mixM(u0, umbOnFloor(lay, layYaw), ss(1, 15, n), 0.1);
  return (<><Pet kind={kind} matrix={m} pose={n < sit ? "stand" : "sit"} t={tt(f)} color={color} patch={patch} look={look} seed={seed} tail={1.6} blink={Math.max(0, 1 - Math.abs(n - sit) / 3)} mouth={kind === "dog" && n > 3 ? 0.55 : 0} /><PetUmbrella matrix={new THREE.Matrix4().makeTranslation(...give).multiply(u)} color={umb} /></>);
};
const carP = (p: V3): V3 => plus(CAR_AT, p);
const s4 = sh("4-lands", CUT.s4, CUT.s5, "bank", move(CUT.s4, CUT.s5, [15.35, 1.6, 4.75], [15.1, 1.5, 4.5], [12.16, 1.03, 1.04], [12.05, 0.97, 1.28], 45, 45), ({ f }) => {
  const c = f - LAND[0], d = f - LAND[1], dy = -spring(c, 0.05) - spring(d, 0.05) - 0.012 * ss(0, 8, c) - 0.018 * ss(0, 8, d), nose = spring(d, 1.7) + 0.5 * ss(0, 8, d) - spring(c, 0.35), rad = (nose * Math.PI) / 180;
  return (<><Yard w={f} target={[13, 0.8, 1.2]} /><RedCar dy={dy} nose={nose} />
    <Lander kind="cat" f={f} land={LAND[0]} at={carP([0.12, 1.568, -0.1])} rot={38} v={0.034} lay={carP([-0.3, 1.568, -0.62])} layYaw={20} umb="#f0b42e" color={PET_COLORS.cats[0].color} patch={PET_COLORS.cats[0].patch!} seed={2} give={[0, dy, 0]} look={[lerp(4, -14, ss(LAND[1] - 34, LAND[1] - 14, f)), lerp(-6, 16, ss(LAND[1] - 34, LAND[1] - 14, f)) - 20 * ss(LAND[1] - 10, LAND[1], f)]} />
    <Lander kind="dog" f={f} land={LAND[1]} at={carP([0.24, 0.905, 1.42])} rot={40} v={0.038} lay={carP([-0.34, 0.905, 1.4])} layYaw={-30} umb="#3f74c4" color={PET_COLORS.dogs[1].color} patch={PET_COLORS.dogs[1].patch!} seed={5} give={[0, dy - Math.tan(rad) * 1.42, 0]} tilt={5} look={[6, 4]} /></>);
}, { dof: { blur: 0.8, focus: [12.4, 1.1, 0.8] } });

// ================================================================ shot 5: the sky is full of them
const P5A: V3 = [14.25, 0.0, 15.2], P5B: V3 = [14.2, 0.18, 14.95], L5A: V3 = [13.75, 4.3, 5.2], L5B: V3 = [13.75, 4.62, 4.95], F5 = 60;
const NEAR: { kind: "cat" | "dog"; x: number; y: number; d: number; rot: number; umb: string; c: number; seed: number; v: number; look: [number, number] }[] = [
  { kind: "cat", x: 0.29, y: 0.47, d: 2.35, rot: 14, umb: "#f0b42e", c: 0, seed: 3, v: 0.005, look: [4, -16] }, { kind: "dog", x: 0.76, y: 0.33, d: 3.0, rot: -18, umb: "#e2503c", c: 1, seed: 6, v: 0.007, look: [-4, -14] },
  { kind: "cat", x: 0.6, y: 0.66, d: 4.6, rot: -30, umb: "#2f9c93", c: 2, seed: 4, v: 0.01, look: [10, -10] }, { kind: "dog", x: 0.14, y: 0.17, d: 4.8, rot: 25, umb: "#e87aa0", c: 2, seed: 9, v: 0.011, look: [0, -18] }, { kind: "cat", x: 0.5, y: 0.13, d: 4.4, rot: 5, umb: "#8a5fb8", c: 1, seed: 11, v: 0.01, look: [0, -20] },
];
const SKY1 = memo("v16:sky1", () => skyItems(34, 5, { x: [7, 21], y: [-1, 13], z: [-12, 8] })), SKY2 = memo("v16:sky2", () => skyItems(40, 9, { x: [-3, 30], y: [-1, 21], z: [-42, -12] })), SKY3 = memo("v16:sky3", () => skyItems(40, 12, { x: [-14, 40], y: [-1, 30], z: [-85, -42] }));
/** the clouds open a little at the end of the street: a warm glow and a pale rainbow in the rain */
const glowT = () => canvasTex("v16rainbow", 1024, 1024, (g) => { g.clearRect(0, 0, 1024, 1024); const q = g.createRadialGradient(512, 760, 20, 512, 760, 500); q.addColorStop(0, "rgba(255,240,205,.95)"); q.addColorStop(0.45, "rgba(255,236,205,.45)"); q.addColorStop(1, "rgba(255,236,205,0)"); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024);
  const b = g.createRadialGradient(512, 900, 380, 512, 900, 480), c = ["150,110,220", "90,140,235", "80,200,190", "130,215,110", "250,225,100", "250,165,80", "240,100,90"]; b.addColorStop(0, "rgba(150,110,220,0)"); c.forEach((x, i) => b.addColorStop(0.14 + i * 0.12, `rgba(${x},.62)`)); b.addColorStop(1, "rgba(240,100,90,0)"); g.fillStyle = b; g.fillRect(0, 0, 1024, 1024);
  const f = g.createLinearGradient(0, 820, 0, 960); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = f; g.fillRect(0, 820, 1024, 204); });
const LightBreak: React.FC = () => <mesh position={[14, 32, -112]} material={memo("v16:break", () => new THREE.MeshBasicMaterial({ map: glowT(), transparent: true, opacity: 0.85, depthWrite: false, fog: false }))} layers={NOINK} renderOrder={-5}><planeGeometry args={[130, 105]} /></mesh>;
const s5 = sh("5-sky", CUT.s5, CUT.s6, "bank", move(CUT.s5, CUT.s6, P5A, P5B, L5A, L5B, F5), ({ f }) => (<>
  <Yard w={f} target={[13.8, 1.5, 9]} rain={0.7} />
  <FloaterSky t={tt(f)} items={SKY1} y0={-1} y1={13} /><FloaterSky t={tt(f)} items={SKY2} y0={-1} y1={21} /><FloaterSky t={tt(f)} items={SKY3} y0={-1} y1={30} />
  <LightBreak />
  {NEAR.map((q, i) => { const p = scr(P5A, L5A, F5, q.x, q.y, q.d), s = q.kind === "cat" ? PET_COLORS.cats[q.c] : PET_COLORS.dogs[q.c]; return <Floater key={i} kind={q.kind} position={[p[0], p[1] - 0.45 - q.v * (f - (CUT.s5 + CUT.s6) / 2), p[2]]} rotationY={q.rot + 4 * S(f / 25 + i)} t={tt(f)} color={s.color} patch={s.patch} umbrella={q.umb} seed={q.seed} look={q.look} blink={i === 0 ? Math.max(0, 1 - Math.abs(f - W.umbrellas - 4) / 3) : undefined} />; })}
</>));

// ================================================================ shot 16: the friend in a cafe
const FRIEND: YouSpec = { ...FR0, beard: undefined };      // this near and with an open mouth the beard reads as a black scarf
const FP: V3 = [-3.05, 0, 1.92], FR = 58;
const outT = () => canvasTex("v16cafeRain", 1024, 512, (g) => {                          // a grey street behind a wet shop window
  const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, "#93a5b4"); q.addColorStop(1, "#c3ced5"); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); const r = rng(8), C = ["#8a7a70", "#7d8f99", "#97816c", "#74868a", "#a08f7a"];
  for (let i = 0; i < 6; i++) { const x = i * 176 - 10, y = 70 + r() * 90; g.fillStyle = C[i % 5]; g.fillRect(x, y, 172, 460); for (let k = 0; k < 9; k++) { g.fillStyle = r() < 0.5 ? "#ffdf9e" : "#53677a"; g.fillRect(x + 22 + (k % 3) * 46, y + 28 + Math.floor(k / 3) * 74, 30, 44); } }
  g.fillStyle = "#7e8b93"; g.fillRect(0, 430, 1024, 82); for (let i = 0; i < 24; i++) { g.fillStyle = "rgba(230,238,244,.35)"; g.fillRect(r() * 1000, 440 + r() * 66, 40 + r() * 60, 4); }
  for (let i = 0; i < 260; i++) { const x = r() * 1024, y = r() * 512, s = 1 + 2 * r() * r(); g.fillStyle = "rgba(226,236,243,.5)"; g.beginPath(); g.ellipse(x, y, s, s * 1.3, 0, 0, 7); g.fill(); } for (let i = 0; i < 90; i++) { g.strokeStyle = "rgba(236,244,249,.45)"; g.lineWidth = 2; const x = r() * 1024, y = r() * 300; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 70 + 120 * r()); g.stroke(); }
});
const dress = (): Parts => {                                                              // chairs, a striped valance over the window, hanging plants
  const P: Parts = {}; for (const [x, z] of [[-5.12, 2.98], [-5.12, 2.3], [-4.62, 4.62]]) { cyl(P, "seat", [x, 0.44, z], 0.19, 0.19, 0.05, 26); for (const [a, b] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) cyl(P, "leg", [x + a, 0, z + b], 0.014, 0.014, 0.45, 8); }
  for (let i = 0; i < 26; i++) box(P, i % 2 ? "stA" : "stB", [-5.48, -5.44], [2.36, 2.68], [-1.9 + i * 0.26, -1.9 + (i + 1) * 0.26]);
  for (const z of [0.9, 2.2, 3.5]) { cyl(P, "leg", [-4.75, 2.2, z], 0.006, 0.006, 0.9, 6); const g = new THREE.LatheGeometry([[0.03, 0.17], [0.09, 0.15], [0.17, 0.05], [0.2, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 32); g.translate(-4.75, 2.05, z); (P.lamp ??= []).push(g.toNonIndexed()); const b = new THREE.SphereGeometry(0.07, 18, 12); b.translate(-4.75, 2.07, z); (P.bulb ??= []).push(b.toNonIndexed()); }
  return P;
};
const GUESTS: YouSpec[] = [
  spec({ skin: "#f0c0a0", hair: "#d8d2c6", hairStyle: "short", age: 0.7, specs: "#4b3a30", top: "jacket", hoodie: "#5f6f98", top2: "#f4ead2", jeans: "#6b6a66", shoe: "#4a3428", height: 0.98 }),
  spec({ skin: "#e8b088", hair: "#c8793a", hairStyle: "ponytail", freckles: true, lashes: true, top: "sweat", hoodie: "#d9a441", jeans: "#3e557c", shoe: "#fdf7ea", build: 0.92, height: 0.95 }),
];
const SIT: PoseDef = { root: [0, -0.4, 0], hipL: [-84, 0, 6], knL: 84, hipR: [-84, 0, -6], knR: 84, spine: [6, 0, 0], shL: [-34, 0, 8], elL: -58, shR: [-34, 0, -8], elR: -58 };
const guest = (i: number, p: V3, r: number, e: Act["expr"], look: [number, number], f: number, s = 0) => <Man s={GUESTS[i]} seed={30 + i} shadow={false} a={{ pose: liveOn({ ...SIT, head: [4, 0, s] }, f + 40 * i, 1.2), position: p, rotationY: r, t: tt(f) + i, look, expr: e }} />;
const PK = 1.2;
const s16 = sh("16-friend", CUT.s16, CUT.s17, "interior", move(CUT.s16, CUT.s17, [-0.82, 1.52, 2.72], [-0.95, 1.52, 2.68], [-3.4, 1.35, 2.07], [-3.4, 1.36, 2.06], 45, 44), ({ f }) => {
  const n = f - CUT.s16, bob = 2.4 * S(n / 4.2), up = ss(W.lunch, W.lunch + 8, f), a: Act = { pose: { ...STAND, spine: [2 - 2 * up, 4, 1.5 * S(n / 9)], head: [bob * 0.6 - 3 * up, 0, 6 - 2 * up], shL: [-6, 0, 10], elL: -30 }, t: tt(f), position: FP, rotationY: FR, look: [-4, 1], ...say(f, "smile", beats(W.wanna, W.lunch + 8), "laugh"), blink: Math.max(0, 1 - Math.abs(f - (W.lunch + 9)) / 2.5) };
  const ear = hnd(a, -1, [-0.236, 1.5, 0.05], [0, 0, 1], [1, 0, 0], HAND.open).wrist, to = hnd(a, -1, [0.7, 1.5, -0.4], [0, 0, 1], [1, 0, 0], HAND.open).wrist, nz = new THREE.Vector3(to[0] - ear[0], to[1] - ear[1], to[2] - ear[2]).normalize(), fr = (FR * Math.PI) / 180;
  const Y = new THREE.Vector3(-0.33 * S(fr), 1, -0.33 * Math.cos(fr)).normalize(), X = new THREE.Vector3().crossVectors(Y, nz).normalize(), Z = new THREE.Vector3().crossVectors(X, Y), m = new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(PK), Y.clone().multiplyScalar(PK), Z.clone().multiplyScalar(PK)).setPosition(...ear);
  const hold = pinch({ side: -1, center: ear, up: Y.toArray() as V3, face: Z.toArray() as V3, size: [PHONE.h * PK, PHONE.w * PK, PHONE.d * PK], along: -0.04, roll: 1, pole: [-0.9, -0.5, -0.2] });
  const ask = hnd(a, 1, [0.27, lerp(1.0, 1.08, up), 0.3], [0.35, 0.5, 0.8], [-0.2, 0.9, -0.3], HAND.open, { pole: [0.9, -0.2, -0.2] });
  return (<><Cafe target={[-3.4, 1.1, 2.2]} size={3.2} sun={[0.35, 0.75, 0.62]} />
    <PartsB id="v16cafeDress" build={dress} mats={memo("v16cafeDressM", () => ({ seat: std("#c9593f", 0.7), leg: std("#2a2c2c", 0.6), stA: std("#c9483a", 0.9), stB: std("#f6ecd6", 0.9), lamp: std("#e0a83e", 0.6, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#ff9a3c"), emissiveIntensity: 0.25 }), bulb: std("#fff0cf", 0.5, 0, { emissive: new THREE.Color("#ffdf9e"), emissiveIntensity: 1.6 }) } as Record<string, THREE.Material>))} />
    <mesh position={[-5.66, 1.7, 1.5]} rotation={[0, Math.PI / 2, 0]} material={memo("v16cafeRainM", () => new THREE.MeshBasicMaterial({ map: outT() }))} layers={NOINK}><planeGeometry args={[7.4, 2.4]} /></mesh>
    <Rain f={f} amount={0.9} area={memo("v16cafeRainA", () => ({ center: [-5.62, 1.7, 1.5] as V3, size: [0.03, 1.4, 3.6] as V3 }))} count={420} wind={[0, 0.04]} color="#eef4f8" seed={6} occlude />
    {guest(0, [-5.12, 0, 2.98], 105, "smile", [22, 0], f, 3)}{guest(1, [-5.12, 0, 2.3], 70, "smile", [-22, 0], f, -3)}
    <Man s={FRIEND} a={a} hands={[hold, ask]} /><pointLight position={[-4.6, 1.95, 2.6]} color="#ffc67e" intensity={3.2} distance={3.6} decay={1.8} /><Phone matrix={m} ui={{ bars: 4, noSvc: 0, bright: 0.9 }} frame={f} /></>);
}, { dof: { blur: 2.2, focus: [-3.2, 1.5, 2.15] } });

void clamp01; void lerp3; void u01; void mtx; void ROAD;
export const shotsOut = (): Shot[] => [s4, s5, s16];
