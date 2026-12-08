// <Alien>: our own Area 51 aliens (What If 02 "Invisible", agent D), built in the Retro-modern print style of the people
// (toon.ts: flat fill, a narrow halftone-dot band on the shadow edge, the colour plate printed off-register, a brush
// ink hull): a soft pear body with a paler belly, a wide bean head with FOUR round eyes (two big, two small higher up
// and further out), two soft antennae with bobbles, stubby arms with three-fingered mitten hands and short legs.
// Teal-grey and a little odd - never the movie "greys" (no almond black eyes, no thin limbs, no big bald forehead).
// Draft 2 (owner: "too kind"): scary scientists - `stern` drops heavy lids over the eyes and pulls the brows into a V
// (no smile: mouth "flat" / "frown"), `armour` a slate chest shell with shoulder pads and a glowing chest core,
// `blaster` a retro ray gun in the right hand (its emitter and cell glow, `blaster` = charge), `scanner` a handheld
// scanner in the left, `walk` / `stride` a short waddling step. Old props kept: two pairs of glasses, cards, a mug.
// Space: origin on the floor under the body, +y up, +z = the way the alien faces, +x = its LEFT. Angles in degrees.
// Render-safe like <You>: materials are made once (useMemo) and written every render; matrices are computed in render.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../engine";
import { StageCtx } from "../engine/context";
import { printScreen } from "./You";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, taper, ring, tubePath, rbox, INK, mixHex } from "./toon";
import { knee } from "./bug";

export type V3 = [number, number, number];
export type AlienExtra = "none" | "scarf" | "glasses" | "bowtie";
export type AlienSpec = {
  skin: string; belly: string; bobble: string; eye: string;
  extra?: AlienExtra; extraC?: string;   // identity prop and its colour
  size?: number;                          // overall scale (1 = 1.42 m standing)
  headW?: number;                         // head width factor
};
/** six aliens: teal-grey family with small differences (hue, head width, a prop each) */
export const ALIENS = {
  pip: { skin: "#7fa7a1", belly: "#b9d3c6", bobble: "#e2a27a", eye: "#fbf4e2", extra: "none", size: 1.16, headW: 1.0 },
  bo: { skin: "#6f9a9c", belly: "#a8c8c0", bobble: "#e9c06a", eye: "#fbf4e2", extra: "glasses", extraC: "#3a2620", size: 1.24, headW: 1.08 },
  ula: { skin: "#86ab9b", belly: "#c3d8c4", bobble: "#d98a8a", eye: "#fbf4e2", extra: "none", size: 1.1, headW: 0.96 },
  zed: { skin: "#7096a8", belly: "#adc9cf", bobble: "#e2a27a", eye: "#fbf4e2", extra: "none", size: 1.2, headW: 1.04 },
  mo: { skin: "#7aa39a", belly: "#b6d0bd", bobble: "#f0d08a", eye: "#fbf4e2", extra: "none", size: 1.13, headW: 0.98 },
  kit: { skin: "#8aa9a6", belly: "#c6d9cf", bobble: "#e9b07a", eye: "#fbf4e2", extra: "none", size: 1.17, headW: 1.02 },
} satisfies Record<string, AlienSpec>;
export type AlienName = keyof typeof ALIENS;

/** the cold end of the thermal (iron) palette: in their own heat view the aliens are cold bodies (dark blue-violet) */
const COLD = { skin: "#2c2b9e", belly: "#3d33b4", bobble: "#5d3cbc", eye: "#ab8ce6", extra: "#221f7a", pupil: "#07061e", mug: "#ffd24a", card: "#1c2270", rim: "#b3a6ff", armour: "#1d1c66", gun: "#2a2280" };
/** the blaster energy colour (bolts, emitter, cell) and its heat-view colour (hot: the aliens see the guns glow) */
export const BLASTER_GLOW = "#ff4fd8";
const BLASTER_HOT = "#fff1b0";

export type AlienProps = {
  spec?: AlienSpec | AlienName;
  position?: V3; rotationY?: number;
  t?: number;                 // seconds: breathing, idle antenna bob, leg swing
  seat?: number | null;       // stool seat height (m): sits with dangling legs; null = standing
  turn?: number;              // upper body yaw (deg, + = to its left)
  lean?: number;              // upper body pitch (deg, + = forward)
  look?: [number, number, number?];   // head yaw / pitch / roll relative to the upper body (deg)
  gaze?: V3 | null;           // world point the pupils look at (default: straight ahead along the head)
  wide?: number;              // 0..1 eyes widen (surprise)
  blink?: number;             // 0..1 (default: automatic)
  mouth?: "smile" | "flat" | "o" | "grin" | "frown";
  stern?: number;             // 0..1 heavy lids over the eyes + brows in a V (draft 2: the scary scientists)
  armour?: boolean;           // slate chest shell, shoulder pads, a glowing chest core
  blaster?: number | null;    // a ray gun in the right hand (barrel along the forearm); the value = glow charge 0..1
  scanner?: boolean;          // a handheld scanner in the left hand (screen glows)
  walk?: number;              // standing step cycle (cycles); with `stride` 0..1
  stride?: number;
  sway?: number;              // antenna sway (deg, + = to its left), e.g. a lag after a quick head turn
  handL?: V3 | null; handR?: V3 | null;   // wrist goals in UPPER-BODY space (null: arms rest on the belly)
  rotL?: number; rotR?: number;           // hand twist about the forearm (deg)
  cards?: boolean;            // a fan of cards in the left hand
  mug?: boolean;              // a mug in the right hand
  thermal?: number;           // 0..1: cold thermal palette (how the aliens look in their own heat view)
  light?: { gain?: number; tint?: number };
  layer?: number; shadows?: boolean; seed?: number;
};

const D2R = Math.PI / 180;
const _v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GLOW_SPHERE = new THREE.SphereGeometry(1, 14, 10);
const GLOW_PLANE = new THREE.PlaneGeometry(1, 1);
/** the eyelid: a closed dome (unit radius) over +y; tilted forward it covers the top of the eye */
const LID = (() => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(1e-4, Math.sin(a)), Math.cos(a))); }
  pts.push(new THREE.Vector2(1e-4, 0));
  const g = new THREE.LatheGeometry(pts, 24); g.computeVertexNormals(); return g;
})();
/** the blaster's emitter tip in right-hand space (see blasterInHand) */
export const BLASTER_TIP: V3 = [0, -0.3, 0.062];
const _Y = new THREE.Vector3(0, -1, 0);

// ---------------------------------------------------------------- body plan (metres, K = 1)
const LEG = { thigh: 0.17, shin: 0.17 };
const STAND_H = 0.37;                     // hip point height when standing
const BODY_C: V3 = [0, 0.29, 0], BODY_R: V3 = [0.25, 0.31, 0.21];
const BELLY_C: V3 = [0, 0.245, 0.13], BELLY_R: V3 = [0.165, 0.19, 0.088];
const NECK: V3 = [0, 0.585, -0.005];      // head pivot (upper-body space)
const HEAD_C: V3 = [0, 0.165, 0.0];       // head centre from the pivot
const HEAD_R: V3 = [0.245, 0.19, 0.205], HEAD_N = 2.5;
const SH = { x: 0.214, y: 0.455, z: 0.0 }, ARM = { up: 0.19, fore: 0.175 };
/** eyes in head space (head centre origin): [x, y, radius] */
const EYES: [number, number, number][] = [[-0.087, -0.008, 0.06], [0.087, -0.008, 0.06], [-0.168, 0.088, 0.037], [0.168, 0.088, 0.037]];

/** point on the head's superellipsoid surface above (x, y) on the front, and its outward normal */
function headSurf(x: number, y: number, rw: number): { p: THREE.Vector3; n: THREE.Vector3 } {
  const rx = HEAD_R[0] * rw, ry = HEAD_R[1], rz = HEAD_R[2], n = HEAD_N;
  const s = 1 - Math.abs(x / rx) ** n - Math.abs(y / ry) ** n;
  const z = rz * Math.max(0.02, s) ** (1 / n);
  const g = _v(Math.sign(x) * Math.abs(x) ** (n - 1) / rx ** n, Math.sign(y) * Math.abs(y) ** (n - 1) / ry ** n, z ** (n - 1) / rz ** n).normalize();
  return { p: _v(x, y, z), n: g };
}

/** automatic blink, deterministic per seed */
function alienBlink(t: number, seed: number) {
  const T = 2.9 + (seed % 5) * 0.37, d = 0.15, ph = (((t + seed * 0.53) % T) + T) % T;
  return ph < d ? Math.sin((Math.PI * ph) / d) : 0;
}

type Role = { fill: ToonMat; plate: ToonMat };
type PartOpt = { hull?: false | 0.5 | 1; plate?: boolean; shadow?: boolean };

export const Alien: React.FC<AlienProps> = (p) => {
  const spec: AlienSpec = typeof p.spec === "string" ? ALIENS[p.spec] : p.spec ?? ALIENS.pip;
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const t = p.t ?? 0, seed = p.seed ?? 5, K = spec.size ?? 1, rw = spec.headW ?? 1;
  const layer = p.layer ?? NOINK, sh = p.shadows ?? true, th = Math.min(1, Math.max(0, p.thermal ?? 0));
  const mats = useMemo(() => ({ bank: new Map<string, Role>(), hull: makeHull(), hullThin: makeHull(), glow: new Map<string, THREE.MeshBasicMaterial>() }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.glow.forEach((m) => m.dispose()); mats.hull.dispose(); mats.hullThin.dispose(); }, [mats]);
  /** additive glow material (blaster emitter / cell, chest core, scanner screen): colour x intensity, set every render */
  const glowM = (name: string, color: string, k: number) => {
    let m = mats.glow.get(name);
    if (!m) { m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); mats.glow.set(name, m); }
    m.color.set(color).multiplyScalar(k);
    return m;
  };
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const gain = p.light?.gain ?? cl.gain, tint = p.light?.tint ?? cl.tint;

  // ---------------- placement: root -> (seat) hip point H -> upper body (turn, lean) -> head pivot (look)
  const seated = p.seat !== null && p.seat !== undefined;
  const stride = !seated && p.walk !== undefined ? p.stride ?? 1 : 0, wph = 2 * Math.PI * (p.walk ?? 0);
  const hipY = seated ? (p.seat as number) / K + 0.03 : STAND_H + 0.018 * stride * Math.abs(Math.cos(wph));
  const breath = Math.sin((2 * Math.PI * t) / 3.4 + seed);
  const root = new THREE.Matrix4().compose(_v(...(p.position ?? [0, 0, 0])), new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), (p.rotationY ?? 0) * D2R), _v(K, K, K));
  const upperQ = new THREE.Quaternion().setFromEuler(new THREE.Euler((p.lean ?? 0) * D2R + 0.012 * breath, (p.turn ?? 0) * D2R, 0, "YXZ"));
  const upper = root.clone().multiply(new THREE.Matrix4().compose(_v(0, hipY, 0), upperQ, _v(1, 1, 1)));
  const [ly, lp, lr = 0] = p.look ?? [0, 0, 0];
  const headQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-lp * D2R + 0.02 * breath, ly * D2R, -lr * D2R, "YXZ"));
  const headM = upper.clone().multiply(new THREE.Matrix4().compose(_v(NECK[0], NECK[1] + 0.006 * breath, NECK[2]), headQ, _v(1, 1, 1)))
    .multiply(new THREE.Matrix4().makeTranslation(...HEAD_C));

  // ---------------- print screen anchored to the chest
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const chest = _v(0, 0.35, 0.1).applyMatrix4(upper);
  const screen = printScreen(st, W, H, chest);
  const off = { w: 0.02 * K, min: 2.4, max: 12, push: 0.04 * K };
  const role = (name: string, color: string, o: { t0?: number; shade?: string } = {}) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color, shade: o.shade, gain, tint, t0: o.t0, seed: mats.bank.size * 2.1 + seed, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const inkC = untone(th > 0 ? mixHex(INK, COLD.rim, th) : INK);   // heat view: a light cold rim instead of the ink line
  setHull(mats.hull, { res: [W, H], width: 0.016 * K * (1 + 0.35 * th), pxMin: 1.5, pxMax: 9, pxScale, seed: seed * 0.37, ink: inkC });
  setHull(mats.hullThin, { res: [W, H], width: 0.009 * K, pxMin: 1.0, pxMax: 5, pxScale, seed: seed * 0.53 + 3, ink: inkC, wob: 0.25 });
  const hot = (a: string, b: string) => (th > 0 ? mixHex(a, b, th) : a);
  const skin = role("skin", hot(spec.skin, COLD.skin));
  const belly = role("belly", hot(spec.belly, COLD.belly));
  const bob = role("bobble", hot(spec.bobble, COLD.bobble));
  const eyeW = role("eye", hot(spec.eye, COLD.eye), { t0: 0.1 });
  const ink = role("ink", hot(INK, COLD.pupil));
  const mouthM = role("mouth", hot("#6b2a2a", COLD.pupil));
  const extra = role("extra", hot(spec.extraC ?? "#d99a2e", COLD.extra));
  const cardB = role("cardBack", hot("#2f8a83", COLD.card)), cardF = role("cardFace", hot("#fdf7ea", COLD.card));
  const mugM = role("mug", hot("#f3e7cc", COLD.mug)), mugBand = role("mugBand", hot("#c4573a", COLD.mug));
  const armM = role("armour", hot("#46505e", COLD.armour)), armDark = role("armourDark", hot("#2c333d", COLD.armour));
  const gunM = role("gun", hot("#3d5a60", COLD.gun)), brass = role("brass", hot("#c9a24a", COLD.gun));
  const browM = role("brow", hot(mixHex(spec.skin, INK, 0.5), COLD.pupil));
  const charge = Math.max(0, p.blaster ?? 0);
  const gunGlow = glowM("gunGlow", th > 0 ? mixHex(BLASTER_GLOW, BLASTER_HOT, th) : BLASTER_GLOW, (2.2 + 4 * charge) * (1 + 0.6 * th));

  let n = 0;
  const part = (g: THREE.BufferGeometry, r: Role, pos?: V3 | THREE.Vector3, rot?: V3 | THREE.Euler, scale?: V3 | number, o: PartOpt = {}) => {
    const hull = o.hull ?? 1;
    const P = pos instanceof THREE.Vector3 ? (pos.toArray() as V3) : pos;
    const R = rot instanceof THREE.Euler ? rot : rot ? new THREE.Euler(...rot) : undefined;
    return (
      <group key={n++} position={P} rotation={R} scale={scale}>
        <mesh geometry={g} material={r.fill} castShadow={sh && (o.shadow ?? true)} receiveShadow={sh} layers={layer} />
        {(o.plate ?? true) && <mesh geometry={g} material={r.plate} receiveShadow={sh} layers={layer} renderOrder={1} />}
        {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
      </group>
    );
  };
  /** a limb segment (taper from y = 0 down to -L) placed from A to B */
  const limb = (g: THREE.BufferGeometry, r: Role, A: THREE.Vector3, B: THREE.Vector3, o: PartOpt = {}) => {
    const q = new THREE.Quaternion().setFromUnitVectors(_Y, B.clone().sub(A).normalize());
    return <group key={n++} position={A.toArray() as V3} quaternion={q}>{part(g, r, undefined, undefined, undefined, o)}</group>;
  };

  // ---------------- legs (root space, not turned): seated they stick forward and dangle, swinging a little
  const legs: React.ReactNode[] = [];
  for (const s of [-1, 1]) {
    const hip = _v(s * 0.1, hipY + 0.05, 0.03);
    let kn: THREE.Vector3, ft: THREE.Vector3;
    if (seated) {
      const swing = 0.035 * Math.sin(2 * Math.PI * t * 0.55 + seed + (s > 0 ? 0 : 1.9));
      kn = _v(s * 0.11, hipY + 0.0, 0.2);
      ft = _v(s * 0.115, hipY - LEG.shin + 0.01, 0.23 + swing);
    } else {
      const ph = wph + (s > 0 ? 0 : Math.PI), sw = stride * 0.1 * Math.sin(ph), lift = stride * 0.05 * Math.max(0, Math.cos(ph));
      kn = _v(s * 0.1, hipY - LEG.thigh + 0.01 + lift * 0.6, 0.025 + sw * 0.5 + 0.03 * stride);
      ft = _v(s * 0.1, 0.07 + lift, 0.01 + sw);
    }
    const L1 = +hip.distanceTo(kn).toFixed(2);
    ft = kn.clone().add(ft.clone().sub(kn).normalize().multiplyScalar(LEG.shin));     // fixed shin length (one geometry)
    legs.push(limb(taper(0.07, 0.062, L1, 0.04, 30 + s, 0.8), skin, hip, kn, { hull: 0.5 }));
    legs.push(limb(taper(0.062, 0.055, LEG.shin, 0.04, 32 + s, 0.8), skin, kn, ft, { hull: 0.5 }));
    legs.push(part(sblob(0.06, 0.045, 0.085, 2.3, 0.05, 34 + s, 18), skin, [ft.x, seated ? ft.y - 0.025 : ft.y - 0.024, ft.z + 0.03]));   // standing: soles on the floor
  }

  // ---------------- arms (upper-body space): two-bone IK to the wrist goals, rest on the belly by default
  const arm = (s: 1 | -1, goal: V3 | null | undefined, twist: number) => {
    const { S, E, Wr, fq } = armSolve(s, goal, twist);
    const out = [
      part(sblob(0.072, 0.07, 0.07, 2.2, 0.04, 20 + s, 18), skin, S, undefined, undefined, { hull: 0.5 }),
      limb(taper(0.062, 0.054, ARM.up, 0.04, 21 + s, 0.8), skin, S, E, { hull: 0.5 }),
      limb(taper(0.054, 0.046, ARM.fore, 0.04, 23 + s, 0.8), skin, E, Wr, { hull: 0.5 }),
    ];
    // mitten hand with three fingers, along the forearm (hand space: -y = fingers, +z = palm front)
    out.push(
      <group key={n++} position={Wr.toArray() as V3} quaternion={fq}>
        {part(sblob(0.052, 0.058, 0.034, 2.3, 0.04, 25 + s, 18), skin, [0, -0.045, 0])}
        {[-1, 0, 1].map((k) => <React.Fragment key={k}>{part(sblob(0.017, 0.034, 0.018, 2.1, 0.03, 26 + k, 12), skin, [k * 0.028, -0.1 + Math.abs(k) * 0.008, 0.004], [0, 0, -k * 0.22], undefined, { hull: 0.5 })}</React.Fragment>)}
        {part(sblob(0.016, 0.028, 0.017, 2.1, 0.03, 29, 12), skin, [-s * 0.05, -0.04, 0.02], [0, 0, s * 0.9], undefined, { hull: 0.5 })}
        {s > 0 && p.cards ? cardFan() : null}
        {s < 0 && p.mug ? mugInHand() : null}
        {s < 0 && p.blaster !== undefined && p.blaster !== null ? blasterInHand() : null}
        {s > 0 && p.scanner ? scannerInHand() : null}
      </group>,
    );
    return out;
  };
  const cardFan = () => (
    <group position={[0, -0.09, 0.035]} rotation={[0.25, 0, 0]}>
      {[-2, -1, 0, 1, 2].map((k) => (
        <group key={k} rotation={[0, 0, k * 0.2]}>
          <group position={[0, -0.05, k * 0.0012]}>
            {part(rbox(0.062, 0.088, 0.003, 0.004), cardB, [0, 0, -0.0016], undefined, undefined, { hull: 0.5, plate: false })}
            {part(rbox(0.056, 0.082, 0.001, 0.003), cardF, [0, 0, 0.0012], undefined, undefined, { hull: false, plate: false, shadow: false })}
          </group>
        </group>
      ))}
    </group>
  );
  /** the ray gun along the hand's -y (the forearm line): a fat body in the palm, a ringed barrel, a glowing emitter
   *  and a glowing energy cell on top; emitter tip at BLASTER_TIP (hand space) */
  const blasterInHand = () => (
    <group position={[0, 0, 0.05]}>
      {part(sblob(0.04, 0.085, 0.05, 2.4, 0.02, 90, 18), gunM, [0, -0.09, 0.01])}
      {part(rbox(0.03, 0.07, 0.05, 0.012), gunM, [0, -0.02, -0.035], [0.5, 0, 0], undefined, { hull: 0.5 })}
      {part(taper(0.022, 0.017, 0.13, 0.0, 91, 0.5), gunM, [0, -0.16, 0.012], undefined, undefined, { hull: 0.5 })}
      {[0, 1].map((k) => <React.Fragment key={k}>{part(ring(0.032, 0.032, 0.014, 0.008, 0, 92 + k), brass, [0, -0.2 - k * 0.045, 0.012], undefined, undefined, { hull: 0.5, plate: false })}</React.Fragment>)}
      {part(sblob(0.03, 0.03, 0.014, 2.2, 0, 94, 12), brass, [0, -0.14, 0.055], [0.4, 0, 0], undefined, { hull: 0.5, plate: false })}
      <mesh geometry={GLOW_SPHERE} material={gunGlow} position={[0, -0.3, 0.012]} scale={0.026 + 0.008 * charge} layers={layer} />
      <mesh geometry={GLOW_SPHERE} material={gunGlow} position={[0, -0.085, 0.066]} scale={[0.016, 0.045, 0.016]} layers={layer} />
    </group>
  );
  const scannerInHand = () => (
    <group position={[0, -0.07, 0.045]} rotation={[0.3, 0, 0]}>
      {part(rbox(0.09, 0.12, 0.022, 0.01), armDark, [0, -0.02, 0])}
      <mesh geometry={GLOW_PLANE} material={glowM("scan", th > 0 ? "#3a2aa0" : "#6ff7ff", 2.2)} position={[0, -0.02, 0.0125]} scale={[0.07, 0.09, 1]} layers={layer} />
    </group>
  );
  const mugInHand = () => (
    <group position={[0.0, -0.075, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
      {part(taper(0.045, 0.042, 0.095, 0.0, 3, 0.25), mugM, [0, 0.05, 0])}
      {part(ring(0.046, 0.046, 0.02, 0.004, 0, 4), mugBand, [0, 0.0, 0], undefined, undefined, { hull: false })}
      {part(ring(0.028, 0.012, 0.008, 0.009, 0, 5), mugM, [0.052, 0.0, 0], [0, 0, Math.PI / 2], undefined, { hull: 0.5 })}
    </group>
  );

  // ---------------- head (head-centre space)
  const headKids: React.ReactNode[] = [part(sblob(HEAD_R[0] * rw, HEAD_R[1], HEAD_R[2], HEAD_N, 0.035, 40 + seed, 40), skin)];
  // gaze: the world point in head space -> pupil direction per eye
  const inv = headM.clone().invert();
  const gz = p.gaze ? _v(...p.gaze).applyMatrix4(inv) : null;
  const blink = p.blink ?? alienBlink(t, seed);
  const wide = 1 + 0.16 * (p.wide ?? 0);
  const stern = Math.min(1, Math.max(0, p.stern ?? 0));
  EYES.forEach(([ex, ey, er], i) => {
    const { p: sp, n: sn } = headSurf(ex * rw, ey, rw);
    const c = sp.clone().addScaledVector(sn, -er * 0.38);
    let d = gz ? gz.clone().sub(c).normalize() : _v(0, -0.05, 1).normalize();
    // keep the pupil within ~45 deg of the eye's own front
    const fwd = sn.clone().lerp(_v(0, 0, 1), 0.6).normalize();
    const ang = d.angleTo(fwd);
    if (ang > 0.8) d = fwd.clone().lerp(d, 0.8 / ang).normalize();
    const R = er, pp = d.clone().multiplyScalar(R * 0.93);
    const pq = new THREE.Quaternion().setFromUnitVectors(_v(0, 0, 1), d);
    const sq = Math.max(0.1, 1 - 0.9 * blink);
    // the stern lid: a skin dome over the top of the eye, its rim dropped to the pupil and slanted down to the inside
    const lidA = -0.62 + 0.62 * stern - 0.25 * (p.wide ?? 0), roll = Math.sign(ex) * 0.38 * stern;
    headKids.push(
      <group key={`eye${i}`} position={c.toArray() as V3} scale={[wide, wide * sq, wide]}>
        {part(sblob(R, R, R, 2.0, 0.02, 50 + i, 22), eyeW, undefined, undefined, undefined, { hull: 0.5 })}
        {blink < 0.6 ? <group position={pp.toArray() as V3} quaternion={pq}>{part(sblob(R * 0.43, R * 0.47, R * 0.2, 2.0, 0.0, 55 + i, 14), ink, undefined, undefined, undefined, { hull: false, plate: false, shadow: false })}</group> : null}
        {stern > 0.01 ? part(LID, browM, undefined, new THREE.Euler(lidA, 0, roll, "ZXY"), R * 1.1, { hull: 0.5, plate: false }) : null}
      </group>,
    );
  });
  // a brow ridge over each big eye: kind (raised in the middle) .. stern (a heavy V, inner ends down)
  for (const s of [-1, 1]) {
    const { p: bp, n: bn } = headSurf(s * 0.09 * rw, 0.07 - 0.008 * stern, rw);
    const tilt = s * (0.12 + 0.1 * (p.wide ?? 0)) * (1 - stern) - s * 0.42 * stern;
    headKids.push(part(sblob(0.055, 0.012 + 0.006 * stern, 0.018, 2.2, 0.0, 60 + s, 12), stern > 0.3 ? browM : skin, bp.clone().addScaledVector(bn, -0.002), [0.2, 0, tilt], undefined, { hull: 0.5, plate: false }));
  }
  // mouth
  const mk = p.mouth ?? (stern > 0.3 ? "frown" : "smile");
  if (mk === "o" || mk === "grin") {
    const { p: mp, n: mn } = headSurf(0, -0.115, rw);
    const sz: V3 = mk === "o" ? [0.024, 0.03, 0.014] : [0.06, 0.03, 0.014];
    headKids.push(part(sblob(sz[0], sz[1], sz[2], 2.2, 0.0, 63, 16), mouthM, mp.clone().addScaledVector(mn, -0.006), [0.25, 0, 0], undefined, { hull: 0.5, plate: false }));
  } else {
    const pts: V3[] = [];
    for (let i = 0; i <= 8; i++) {
      const u = -1 + i / 4, x = u * 0.058, y = -0.11 - (mk === "smile" ? 0.02 * (1 - u * u) : mk === "frown" ? -0.016 * (1 - u * u) : 0.002 * u);
      const { p: mp, n: mn } = headSurf(x * rw, y, rw);
      pts.push(mp.clone().addScaledVector(mn, 0.002).toArray() as V3);
    }
    headKids.push(part(tubePath(`alien:mouth:${mk}:${rw.toFixed(2)}`, pts, 0.0065, 18), ink, undefined, undefined, undefined, { hull: false, plate: false, shadow: false }));
  }
  // antennae: soft stalks with bobbles; idle bob + sway
  const sway = p.sway ?? 0;
  for (const s of [-1, 1]) {
    const bobA = 4 * Math.sin(2 * Math.PI * t * 0.7 + seed + s) + sway;
    headKids.push(
      <group key={`ant${s}`} position={[s * 0.085 * rw, HEAD_R[1] * 0.86, -0.02]} rotation={[-0.15 + 0.02 * Math.sin(2 * Math.PI * t * 0.5 + s), 0, (-s * 22 + bobA) * D2R]}>
        {part(tubePath(`alien:stalk`, [[0, -0.02, 0], [0.0, 0.06, 0.005], [0.012, 0.13, 0.01]], 0.014, 12), skin, undefined, undefined, undefined, { hull: 0.5 })}
        {part(sblob(0.034, 0.034, 0.034, 2.0, 0.05, 70 + s, 16), bob, [0.014, 0.15, 0.01])}
      </group>,
    );
  }
  // identity props on the head: two pairs of round glasses
  if (spec.extra === "glasses") EYES.forEach(([ex, ey, er], i) => {
    const { p: sp, n: sn } = headSurf(ex * rw, ey, rw);
    const q = new THREE.Quaternion().setFromUnitVectors(_v(0, 1, 0), sn.clone().lerp(_v(0, 0, 1), 0.5).normalize());
    headKids.push(<group key={`gl${i}`} position={sp.clone().addScaledVector(sn, er * 0.55).toArray() as V3} quaternion={q}>{part(ring(er * 1.25, er * 1.25, 0.008, 0.006, 0, 80 + i), extra, undefined, undefined, undefined, { hull: false, plate: false })}</group>);
  });

  // ---------------- upper body (H space)
  const upperKids: React.ReactNode[] = [
    part(sblob(BODY_R[0], BODY_R[1], BODY_R[2], 2.3, 0.03, 10 + seed, 36), skin, BODY_C, undefined, [1, 1 + 0.012 * breath, 1]),
    part(sblob(BELLY_R[0], BELLY_R[1], BELLY_R[2], 2.4, 0.03, 12 + seed, 28), belly, BELLY_C, [0.12, 0, 0], undefined, { hull: 0.5 }),
  ];
  if (p.armour) {
    upperKids.push(part(sblob(0.272, 0.21, 0.236, 2.6, 0.01, 19, 32), armM, [0, 0.34, 0.01]));
    upperKids.push(part(ring(0.262, 0.226, 0.03, 0.012, 0, 8), armDark, [0, 0.215, 0.012], undefined, undefined, { hull: 0.5, plate: false }));
    for (const s of [-1, 1]) upperKids.push(part(sblob(0.095, 0.052, 0.1, 2.4, 0.01, 21 + s, 18), armDark, [s * 0.215, 0.515, 0], [0, 0, -s * 0.35]));
    upperKids.push(part(sblob(0.05, 0.05, 0.02, 2.2, 0, 23, 16), armDark, [0, 0.4, 0.236], undefined, undefined, { hull: 0.5, plate: false }));
    upperKids.push(<mesh key={n++} geometry={GLOW_SPHERE} material={glowM("core", th > 0 ? "#2a2090" : "#5ff0e8", 2.4)} position={[0, 0.4, 0.252]} scale={[0.032, 0.032, 0.008]} layers={layer} />);
  }
  if (spec.extra === "scarf") {
    upperKids.push(part(ring(0.16, 0.135, 0.07, 0.035, 0.08, 14, 2.2), extra, [0, 0.56, 0.0], [0.08, 0, 0]));
    upperKids.push(part(rbox(0.07, 0.17, 0.03, 0.012, 0.06, 15), extra, [0.08, 0.47, 0.155], [0.25, 0, 0.12]));
  }
  if (spec.extra === "bowtie") for (const s of [-1, 1]) upperKids.push(part(sblob(0.04, 0.03, 0.02, 2.2, 0.04, 16 + s, 12), extra, [s * 0.035, 0.535, 0.17], [0.3, 0, s * 0.2]));
  if (spec.extra === "bowtie") upperKids.push(part(sblob(0.016, 0.016, 0.016, 2, 0, 18, 10), extra, [0, 0.535, 0.18]));
  upperKids.push(...arm(1, p.handL, p.rotL ?? 0), ...arm(-1, p.handR, p.rotR ?? 0));

  const H0 = new THREE.Matrix4().compose(_v(0, hipY, 0), upperQ, _v(1, 1, 1));
  const headLocal = H0.clone().invert().multiply(root.clone().invert().multiply(headM));
  return (
    <group matrixAutoUpdate={false} matrix={root}>
      {legs}
      <group matrixAutoUpdate={false} matrix={H0}>
        {upperKids}
        <group matrixAutoUpdate={false} matrix={headLocal}>{headKids}</group>
      </group>
    </group>
  );
};

/** the arm IK (upper-body space): shoulder, elbow, wrist and the hand's rotation */
function armSolve(s: 1 | -1, goal: V3 | null | undefined, twist: number) {
  const S = _v(s * SH.x, SH.y, SH.z);
  const T = goal ? _v(...goal) : _v(s * 0.11, 0.26, 0.24);
  const E = knee(S, T, ARM.up, ARM.fore, _v(s * 0.8, -0.35, -0.5).normalize());
  const dir = T.clone().sub(E);
  const reach = Math.min(dir.length(), ARM.fore);
  const Wr = E.clone().add(dir.normalize().multiplyScalar(reach));
  const fq = new THREE.Quaternion().setFromUnitVectors(_Y, Wr.clone().sub(E).normalize())
    .multiply(new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), (twist + s * 15) * D2R));
  return { S, E, Wr, fq };
}
type Placement = Pick<AlienProps, "spec" | "position" | "rotationY" | "seat" | "turn" | "lean">;
/** the upper-body matrix (world) of a placed alien: wrist goals (handL / handR) live in this space */
export function alienUpper(p: Placement): THREE.Matrix4 {
  const spec: AlienSpec = typeof p.spec === "string" ? ALIENS[p.spec] : p.spec ?? ALIENS.pip;
  const K = spec.size ?? 1, seated = p.seat !== null && p.seat !== undefined;
  const hipY = seated ? (p.seat as number) / K + 0.03 : STAND_H;
  const root = new THREE.Matrix4().compose(_v(...(p.position ?? [0, 0, 0])), new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), (p.rotationY ?? 0) * D2R), _v(K, K, K));
  const uq = new THREE.Quaternion().setFromEuler(new THREE.Euler((p.lean ?? 0) * D2R, (p.turn ?? 0) * D2R, 0, "YXZ"));
  return root.multiply(new THREE.Matrix4().compose(_v(0, hipY, 0), uq, _v(1, 1, 1)));
}
/** the right-hand wrist goal (upper-body space) that points the forearm - and the blaster - at world point q */
export function aimGoal(p: Placement, q: V3, reach = 0.95): V3 {
  const inv = alienUpper(p).invert();
  const S = _v(-SH.x, SH.y, SH.z), T = _v(...q).applyMatrix4(inv);
  return S.clone().addScaledVector(T.sub(S).normalize(), (ARM.up + ARM.fore) * reach).toArray() as V3;
}
/** world position of the blaster's emitter tip (bolts start here) */
export function alienGunTip(p: Placement & Pick<AlienProps, "handR" | "rotR">): V3 {
  const { Wr, fq } = armSolve(-1, p.handR, p.rotR ?? 0);
  const hand = new THREE.Matrix4().compose(Wr, fq, _v(1, 1, 1));
  return _v(...BLASTER_TIP).applyMatrix4(hand).applyMatrix4(alienUpper(p)).toArray() as V3;
}
/** world position of an alien's head centre (for cameras, gaze targets, focus) */
export function alienHead(p: Pick<AlienProps, "spec" | "position" | "rotationY" | "seat" | "turn" | "lean" | "look">): V3 {
  const spec: AlienSpec = typeof p.spec === "string" ? ALIENS[p.spec] : p.spec ?? ALIENS.pip;
  const K = spec.size ?? 1, seated = p.seat !== null && p.seat !== undefined;
  const hipY = seated ? (p.seat as number) / K + 0.03 : STAND_H;
  const root = new THREE.Matrix4().compose(_v(...(p.position ?? [0, 0, 0])), new THREE.Quaternion().setFromAxisAngle(_v(0, 1, 0), (p.rotationY ?? 0) * D2R), _v(K, K, K));
  const uq = new THREE.Quaternion().setFromEuler(new THREE.Euler((p.lean ?? 0) * D2R, (p.turn ?? 0) * D2R, 0, "YXZ"));
  const [ly, lp, lr = 0] = p.look ?? [0, 0, 0];
  const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-lp * D2R, ly * D2R, -lr * D2R, "YXZ"));
  const m = root.multiply(new THREE.Matrix4().compose(_v(0, hipY, 0), uq, _v(1, 1, 1))).multiply(new THREE.Matrix4().compose(_v(...NECK), hq, _v(1, 1, 1)));
  return _v(...HEAD_C).applyMatrix4(m).toArray() as V3;
}
/** the hip point height of a seated alien (for the stool top) and the standing height, metres at size 1 */
export const ALIEN_DIM = { standHip: STAND_H, headTop: STAND_H + NECK[1] + HEAD_C[1] + HEAD_R[1] + 0.15, shoulder: SH };
