// What If 07 "Black Hole": agent E's shots, the ending, tiling [SEG.fall, TOTAL); hard cuts only.
//  E1 [1471, 1518) "You just fall..."  you let go: the body turns and leans into the fall, motes of light stream past into the point
//  E2 [1518, 1581) "until the last tenth of a second"  the dark centre swells behind you; at "tenth" (1538) everything hangs still, the camera drifts round you
//  E3 [1581, 1686) "gravity pulls you apart into a stream of atoms"  pulled 1605, dissolves from the feet 1625, only a river of light by 1665
//  E4 [1686, 1772) "the black hole gets one astronaut heavier"  one spark drops into the giant (1724), a wave of light runs round its ring (1726)
//  E5 [1772, 1866) "So how did Cooper survive"  another astronaut tumbles past the camera (1800) and away toward the hole
//  E6 [1866, 1961) "a gentler center ... still wasn't enough"  he drifts through a soft ring of blue light (1872), then on into the dark
//  E7 [1961, 2032) "people from the future had to catch him"  strands of light weave a net round him (1967), it catches him (2008), people of light hold it
//  E8 [2032, 2143) "nobody's there to catch you"  the huge real hole, rocks, your torn rope; nobody
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { glide } from "../../engine/camera";
import type { ExprName } from "../../cast/face";
import { fk, Noodle, noodleLeg, NoodlePath, PoseDef } from "../../cast/rig";
import { youMats, youRig } from "../../cast/You";
import { HoleLights, HOLE_GRADE, dirFrom } from "../../world/hole/sky";
import { HeroSuit, HERO07, HeroSuitProps } from "../../world/hole/suit";
import { InsideSky } from "../../world/hole/inside";
import { Gargantua, GargantuaProps, GargLights, HOLE2_GRADE } from "../../world/hole/gargantua";
import { Asteroid, Asteroids, RockLayer } from "../../world/hole/asteroids";
import { Rope, Frayed } from "../../world/hole/propsA";
import { Atoms, BlueSuit, Born, CalmSky, DarkCentre, Dissolve, grainAt, Grain, hash, LightFigure, Motes, Ripple, RingGrains, SoftRing, Strokes, suitGrains } from "../../world/hole/ending";
import { SEG, T, TOTAL, W } from "./timeline";

type V3 = [number, number, number];
const D2R = Math.PI / 180, TAU = Math.PI * 2, S = Math.sin, C = Math.cos;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gl = (a: number, b: number, x: number) => glide((x - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const vec = (v: V3) => new THREE.Vector3(...v);
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
/** expression switches, each on a blink of both eyes, plus extra plain blinks */
const exprs = (f: number, list: [number, ExprName][], blinks: number[] = []): { expr: ExprName; blink: number } => {
  let e = list[0][1], b = 0;
  for (let i = 1; i < list.length; i++) { if (f >= list[i][0]) e = list[i][1]; b = Math.max(b, 1 - Math.abs(f - list[i][0]) / 3); }
  for (const c of blinks) b = Math.max(b, 1 - Math.abs(f - c) / 2.5);
  return { expr: e, blink: clamp01(b) };
};
/** a smooth curve through [frame, value] keys (Catmull-Rom, flat ends) */
const curve = (k: [number, number][]) => (f: number) => {
  if (f <= k[0][0]) return k[0][1];
  const n = k.length; if (f >= k[n - 1][0]) return k[n - 1][1];
  let i = 0; while (f > k[i + 1][0]) i++;
  const m = (j: number) => (j <= 0 || j >= n - 1 ? 0 : (k[j + 1][1] - k[j - 1][1]) / (k[j + 1][0] - k[j - 1][0]));
  const h = k[i + 1][0] - k[i][0], t = (f - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m(i + 1);
};

// ---------------------------------------------------------------- framing by screen pixels (1080 x 1920), as in shotsD
type View = { yaw: number; pitch: number; fov: number };
const rayAt = (v: View, x: number, y: number) => {
  const fw = vec(dirFrom(v.yaw, v.pitch)), r = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, fw), th = Math.tan((v.fov * D2R) / 2);
  return fw.addScaledVector(r, ((x - 540) / 960) * th).addScaledVector(u, (-(y - 960) / 960) * th);
};
const skyAt = (v: View, x: number, y: number): V3 => arr(rayAt(v, x, y).normalize());
type CamP = { pos: V3; look: V3 };
/** a camera that shows the world point `a` at pixel (x, y), `d` metres deep */
const camFor = (v: View, a: V3, x: number, y: number, d: number): CamP => {
  const p = vec(a).addScaledVector(rayAt(v, x, y), -d);
  return { pos: arr(p), look: arr(p.clone().addScaledVector(vec(dirFrom(v.yaw, v.pitch)), 5)) };
};
const keys = (from: number, cam: (f: number) => CamP, fov: number): Shot["cam"] => [{ f: from, pos: (f: number) => cam(f).pos, look: (f: number) => cam(f).look, fov }];

// ---------------------------------------------------------------- a body in free fall: pivots round the pelvis, limbs lag behind the turn
const PELVIS = 0.86;
const bodyQ = (rot: V3) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ"));
const ONE = new THREE.Vector3(1, 1, 1);
/** person space -> world */
const bodyM = (at: V3, rot: V3) => new THREE.Matrix4().compose(vec(at), bodyQ(rot), ONE).multiply(new THREE.Matrix4().makeTranslation(0, -PELVIS, 0));
type BodyProps = Omit<HeroSuitProps, "position" | "rotationY"> & { at: V3; rot: V3; blue?: boolean; glow?: string };
const Body: React.FC<BodyProps> = ({ at, rot, blue, glow, ...p }) => (
  <group position={at} rotation={new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, "YXZ")}>
    {blue ? <BlueSuit {...p} glow={glow} position={[0, -PELVIS, 0]} /> : <HeroSuit {...p} position={[0, -PELVIS, 0]} />}
  </group>
);
/** limp limbs that trail the rotation `rot(f)`: shoulders 3 frames late, elbows and knees 7, hands and feet 11; slow own drift on top.
 *  open = arms raised / spread 0..1; k = how strongly they swing; kick 0..1 = thrashing for a hold */
const limp = (rot: (f: number) => V3, f: number, t: number, o: { open?: number; k?: number; knee?: number; legs?: number; kick?: number } = {}): PoseDef => {
  const open = o.open ?? 0.6, k = (o.k ?? 1) * 3.2, kn = o.knee ?? 1, lg = o.legs ?? 0;
  const w = (d: number): V3 => { const a = rot(f - d - 1.5), b = rot(f - d + 1.5); return [(b[0] - a[0]) / 3, (b[1] - a[1]) / 3, (b[2] - a[2]) / 3]; };
  const c = (x: number, m: number) => m * Math.tanh(x / m);          // never past m degrees
  const q = o.kick ?? 0, k1 = q * S(t * 5.2), k2 = q * S(t * 5.2 - 0.9), k3 = q * S(t * 4.3 + 0.8);
  const s = w(3), e = w(7), h = w(11), d1 = S(t * 1.05), d2 = S(t * 0.83 + 1.9), d3 = S(t * 0.94 + 4.1);
  return {
    pelvis: [0, 0, 0], spine: [c(-s[0] * k * 0.5, 12) + 3 * d1, c(-s[1] * k * 0.4, 12), c(-s[2] * k * 0.4, 10)], neck: [0, 0, 0], head: [0, 0, c(-e[2] * k * 0.5, 8)],
    shL: [lerp(-20, -74, open) + c((s[0] - s[1]) * k, 38) + 8 * d2 - 22 * k3, 0, lerp(26, 58, open) + c(-s[2] * k, 30) + 6 * d1], elL: Math.min(-6, lerp(-34, -42, open) - c((e[0] - e[1]) * k, 34) - 7 * d3), haL: [c(h[0] * k, 26) + 8 * d1, 0, 10 * d2],
    shR: [lerp(-14, -62, open) + c((s[0] + s[1]) * k, 38) + 8 * d3 + 22 * k3, 0, -lerp(28, 62, open) + c(-s[2] * k, 30) - 6 * d2], elR: Math.min(-6, lerp(-40, -50, open) - c((e[0] + e[1]) * k, 34) - 7 * d1), haR: [c(h[0] * k, 26) + 8 * d3, 0, -10 * d1],
    hipL: [-30 * kn + lg + c((s[0] - 0.5 * s[1]) * k, 26) + 4 * d3 - 24 * k1, 0, 10 + c(-s[2] * k, 16)], knL: Math.max(6, 48 * kn + c(e[0] * k, 26) + 6 * d1 + 24 * k2), ftL: 24 + c(h[0] * k, 14),
    hipR: [-12 * kn + lg + c((s[0] + 0.5 * s[1]) * k, 26) - 4 * d2 + 24 * k1, 0, -10 + c(-s[2] * k, 16)], knR: Math.max(6, 64 * kn + c(e[0] * k, 26) - 6 * d3 - 24 * k2), ftR: 28 + c(h[0] * k, 14),
  };
};

// ---------------------------------------------------------------- THE HOLE SEEN FROM OUTSIDE: one place to swap its look
const Hole: React.FC<GargantuaProps> = (p) => <Gargantua tilt={11} roll={24} outer={8} heat={3.2} {...p} />;
const BALL = 2.598;            // radius of the black ball you see / horizon radius
const base = { look: "day" as const, grade: HOLE_GRADE, ink: false as const, bloom: 0.2 };
const outside = { look: "day" as const, grade: HOLE2_GRADE, ink: false as const, bloom: 0.55 };

const E1 = SEG.fall, E2 = W.until - 4, E3 = SEG.s9, E4 = W.hole4 - 14, E5 = SEG.s10, E6 = W.gentler - 22, E7 = W.people - 6, E8 = SEG.s11;

// ================================================================ E1: you just fall
const V1 = (f: number): View => ({ yaw: lerp(-3, 4, (f - E1) / (E2 - E1)), pitch: 0, fov: 48 });
const r1 = [curve([[E1 - 16, 2], [E1 + 8, 12], [E2 + 14, 46]]), curve([[E1 - 16, -46], [E1 + 8, -36], [E2 + 14, 20]]), curve([[E1 - 16, 14], [E1 + 10, 13], [E2 + 14, -14]])];
const rot1 = (f: number): V3 => [r1[0](f), r1[1](f), r1[2](f)];
const at1 = (f: number): V3 => [0, 0, lerp(0.25, -0.35, (f - E1) / (E2 - E1))];
const cam1 = (f: number) => camFor(V1(f), [0, 0.15, 0], lerp(440, 385, gl(E1 - 10, E2 + 10, f)), lerp(1010, 1030, gl(E1 - 10, E2 + 10, f)), lerp(3.4, 2.75, gl(E1 - 10, E2 + 10, f)));
const dir1 = skyAt({ yaw: 0, pitch: 0, fov: 48 }, 800, 1010);
const sE1: Shot = {
  ...base, id: "E1-fall", from: E1, to: E2, cam: keys(E1, cam1, 48),
  scene: ({ f }) => {
    const t = f / 30, u = (f - E1) / (E2 - E1), letGo = ss(E1 - 4, E1 + 26, f);
    return (
      <>
        <InsideSky dir={dir1} size={lerp(2.6, 4.6, u)} order={0.75} twist={0.16} rot={0.06 * u} t={t * 1.2} gain={0.9} />
        <HoleLights target={[0, 0, 0]} keyI={2.9} keyColor="#ffeedd" key_={[-0.35, 0.65, 0.75]} />
        <Motes tau={t} rate={1 / 30} dir={dir1} at={[0.1, 0.1, 0]} n={520} inner={0.95} outer={6.5} speed={6.5} swirl={0.06} size={0.017} />
        <Body at={at1(f)} rot={rot1(f)} t={t} pose={["float", { pose: limp(rot1, f, t, { open: 0.75 }), w: letGo }]} {...exprs(f, [[0, "scared"], [E1 + 12, "worried"]], [E1 + 34])} look={[lerp(16, 2, u), lerp(8, 34, u)]} lamp={0.6} />
      </>
    );
  },
};

// ================================================================ E2: the last tenth of a second
const FREEZE = W.tenth;
/** stream time: races, then at "tenth" drops to 4 % within 7 frames */
const rate2 = (f: number) => (1 / 30) * (f < FREEZE - 3 ? lerp(1.0, 1.25, ss(E2, FREEZE - 4, f)) : lerp(1.25, 0.04, ss(FREEZE - 3, FREEZE + 4, f)));
const tau2 = (f: number) => { let s = E2 / 30; for (let x = E2; x < f; x += 0.25) s += 0.25 * rate2(x + 0.125); return f < E2 ? E2 / 30 + (f - E2) * rate2(E2) : s; };
const orbit2 = (f: number) => gl(FREEZE - 6, E3 + 8, f);
const V2 = (f: number): View => ({ yaw: lerp(5.5, -5.5, orbit2(f)), pitch: lerp(-2, 1, orbit2(f)), fov: 45 });
/** the body's own turn runs on stream time too */
const r2 = [curve([[-0.4, 12], [0, 18], [1.0, 34], [1.6, 38]]), curve([[-0.4, -34], [0, -26], [1.0, 8], [1.6, 12]]), curve([[-0.4, 16], [0, 13], [1.0, -9], [1.6, -12]])];
const rot2 = (f: number): V3 => { const s = tau2(f) - E2 / 30; return [r2[0](s), r2[1](s), r2[2](s)]; };
const cam2 = (f: number) => camFor(V2(f), [0, 0.5, 0.2], lerp(530, 455, orbit2(f)), lerp(960, 985, orbit2(f)), lerp(lerp(2.75, 2.4, ss(E2 - 6, FREEZE + 6, f)), 1.95, gl(FREEZE - 4, E3 + 10, f)));
const sE2: Shot = {
  ...base, id: "E2-tenth", from: E2, to: E3, cam: keys(E2, cam2, 45),
  scene: ({ f }) => {
    const tau = tau2(f), o = orbit2(f), v = V2(f), t = f / 30, x = f - FREEZE;
    const size = lerp(10.5, 16, ss(E2 - 14, FREEZE + 10, f)) + lerp(0, 2.6, (f - E2) / (E3 - E2));
    const dir = skyAt({ yaw: v.yaw * 0.8, pitch: v.pitch * 0.8, fov: 45 }, 600, 930);      // the sky turns with the camera for the most part (a calm background)
    const hit = x >= 0 ? Math.exp(-x / 9) * (1 - Math.exp(-(x + 0.5) / 1.5)) : 0;
    return (
      <>
        <InsideSky dir={dir} size={4.6} order={0.7} twist={0.2} rot={0.06 + 0.03 * o} t={tau} gain={0.9 + 0.25 * hit} />
        <DarkCentre dir={dir} size={size} t={tau} edge={1 + 0.6 * hit} />
        <HoleLights target={[0, 0.4, 0]} keyI={2.9} keyColor="#ffe9d2" key_={[0.5 - 0.5 * o, 0.5, 0.75]} />
        <Motes tau={tau} rate={rate2(f)} dir={skyAt({ yaw: 0, pitch: 0, fov: 45 }, 580, 940)} at={[0, 0.3, 0]} n={460} inner={0.8} outer={4.2} back={-3.6} front={12} speed={5.5} swirl={0.1} size={0.021} gain={1.15} focus={2.6} seed={50} />
        <Body at={[0, 0.02 * S(tau), 0]} rot={rot2(f)} t={tau} pose={limp(rot2, f, tau, { open: 0.85, k: 1.25 })} {...exprs(f, [[0, "worried"], [FREEZE + 3, "shock"]], [E2 + 9, FREEZE + 29])}
          look={[lerp(6, -8, gl(FREEZE + 12, FREEZE + 36, f)) + 4 * (1 - o), lerp(16, 20, o)]} lamp={0.7 + 0.1 * S(t)} light={{ gain: 1, tint: 0.35 }} />
      </>
    );
  },
};

// ================================================================ E3: a stream of atoms
const PULL = W.pulls, GO = W.apart, GONE = W.atoms;
const FOV3 = 46, PX = 700, PY = 1040;                     // where the point is on screen in the reference view
const V3r: View = { yaw: 0, pitch: 0, fov: FOV3 };
const V3v = (f: number): View => ({ yaw: lerp(4, -3, gl(E3 - 20, E4 + 20, f)), pitch: 0, fov: FOV3 });
const r3 = [curve([[E3 - 10, 16], [PULL, 22], [PULL + 26, 6], [GONE, 12]]), curve([[E3 - 10, -16], [PULL, 4], [GO, 20], [GONE, 26]]), curve([[E3 - 10, -10], [PULL, -2], [PULL + 22, 13], [GONE, 17]])];
const rot3 = (f: number): V3 => [r3[0](f), r3[1](f), r3[2](f)];
const at3 = (f: number): V3 => [0.03 * S(f / 19), 0.02 * S(f / 16), 0];
const HEAD3: V3 = [0, 0.62, 0.1];
const cam3 = (f: number) => camFor(V3v(f), HEAD3, lerp(430, 345, gl(E3 - 10, GONE, f)), lerp(770, 700, gl(E3 - 10, GONE, f)), lerp(2.75, 4.0, gl(PULL - 10, GONE + 8, f)));
const REF3 = camFor(V3r, HEAD3, 385, 730, 3.45);           // the river is laid out in this camera's picture
const dir3 = skyAt(V3r, PX, PY);
const POL = (() => { const p = vec([0.05, -0.1, 0]).sub(vec(REF3.pos)), d = -p.z, k = 960 / Math.tan((FOV3 * D2R) / 2); const x = 540 + (p.x / d) * k, y = 960 - (p.y / d) * k; return { d, r: Math.hypot(x - PX, y - PY), a: Math.atan2(y - PY, x - PX) }; })();
const TURNS = 2.6, rr3 = curve([[-0.32, 470], [-0.2, 430], [0, POL.r + 10], [0.17, POL.r + 70], [0.42, 345], [0.67, 290], [1, 238], [1.5, 160], [2, 86], [2.45, 24], [2.6, 5]]);
/** the river of light: from the hips down and out toward the camera, then 2.6 even turns of a spiral, farther and farther away, into the point */
const river = (u: number, o: THREE.Vector3) => {
  const n = TURNS * Math.min(1, Math.max(-0.13, u)), a = POL.a - TAU * n, r = rr3(n);
  const dep = POL.d * (1 - 0.36 * S(Math.PI * clamp01(n / 0.6)) ** 2) * Math.exp(2.9 * clamp01((n - 0.23) / (TURNS - 0.23)) ** 1.2);
  return o.copy(rayAt(V3r, PX + r * C(a), PY + r * S(a))).multiplyScalar(dep).add(vec(REF3.pos));
};
/** the way the stretched legs take: the same start, 1.4 tighter turns */
const legWay = (u: number, o: THREE.Vector3) => {
  const a = POL.a - TAU * 1.42 * u, q = Math.max(0, 1 - u) ** 1.3, r = (POL.r + 165 * ss(0, 0.26, u)) * q;
  const dep = POL.d * (1 - 0.42 * S(Math.PI * clamp01(u / 0.42)) ** 2) * Math.exp(2.9 * clamp01((u - 0.16) / 0.84) ** 1.35);
  return o.copy(rayAt(V3r, PX + r * C(a), PY + r * S(a))).multiplyScalar(dep).add(vec(REF3.pos));
};
const LEG_U = 0.5;                                        // how far along the river the stretched legs reach
const pull3 = (f: number) => 0.12 * ss(PULL - 10, PULL, f) + 0.88 * gl(PULL - 4, GO + 10, f);
const BANDS: Noodle["bands"] = [{ u: 0.2, color: "#f07a2b" }, { u: 0.45, color: "#f07a2b" }, { u: 0.72, color: "#f07a2b" }];
const through = (pts: V3[]): NoodlePath => {
  let c: THREE.CatmullRomCurve3 | null = null;
  return (u, hip) => (c ??= new THREE.CatmullRomCurve3([hip.clone(), ...pts.map(vec)], false, "centripetal")).getPoint(clamp01(u));
};
const noodle3 = (f: number): Noodle => {
  const g = pull3(f), inv = bodyM(at3(f), rot3(f)).invert(), w = new THREE.Vector3(), t = f / 30;
  const leg = (s: number) => through(Array.from({ length: 12 }, (_, i) => {
    const u = (i + 1) / 12, wob = 0.05 * g * S(Math.PI * u), ph = t * 5 + (s > 0 ? 0 : 1.2);
    legWay(0.02 + (LEG_U - 0.02) * u * (0.25 + 0.75 * g) + (s > 0 ? 0.01 : 0), w);
    w.x += s * 0.1 * (1 - 0.6 * u) + wob * S(u * 10 - ph); w.y += wob * C(u * 10 - ph); w.applyMatrix4(inv);
    const h: V3 = [s * 0.1, 0.81 - 0.74 * u, 0.05 + 0.2 * S(Math.PI * u)];
    return [lerp(h[0], w.x, g), lerp(h[1], w.y, g), lerp(h[2], w.z, g)] as V3;
  }));
  return { L: leg(1), R: leg(-1), k: Math.max(0.02, ss(PULL - 10, PULL + 6, f)), thin: lerp(1, 0.66, g), bands: BANDS, footL: [10 * g, 0, 8 * S(t * 4)], footR: [10 * g, 0, 8 * S(t * 4 + 1.3)] };
};
const suit3 = (f: number): Omit<HeroSuitProps, "jet"> => {
  const t = f / 30, g = pull3(f), up = ss(PULL - 2, GO, f), l = limp(rot3, f, t, { open: 0.7, k: 1 });
  // the arms trail behind the pull: up and toward the camera, hands open
  const trail: PoseDef = { ...l, spine: [-10 * up, 0, 4], shL: [-118 + 8 * S(t * 1.7), 0, 44], elL: -26 - 8 * S(t * 1.4), shR: [-96 + 8 * S(t * 1.5 + 1), 0, -58], elR: -34 + 8 * S(t * 1.6), haL: [18, 0, 14], haR: [18, 0, -14] };
  const dn = ss(PULL, PULL + 9, f) * (1 - ss(GO - 2, GO + 14, f));
  return {
    pose: [l, { pose: trail, w: up }], t, look: [lerp(4, 14, dn), lerp(lerp(10, -20, dn), 10, ss(GO, GO + 16, f))], noodle: noodle3(f), shadows: f < GO,
    ...exprs(f, [[0, "scared"], [PULL + 3, "gasp"], [GO - 1, "wonder"], [GO + 14, "limp"]], [E3 + 12]),
    lamp: 0.6, light: { gain: 1 + 0.05 * g, tint: 0.4 },
  };
};
const DONE = GO + 30;                                     // 1655: nothing of him is left
/** the radius round his chest that is still there: the legs go first (far away), then arms, helmet, face and hips together, the chest last */
const radius3 = (() => { const k = curve([[GO - 3, Math.log(16)], [GO + 10, Math.log(1.0)], [GO + 18, Math.log(0.6)], [GO + 24, Math.log(0.3)], [DONE, Math.log(0.05)]]); return (f: number) => (f < GO - 2 ? 1e3 : Math.exp(k(f))); })();
const core3 = (f: number): THREE.Vector3 => new THREE.Vector3(0, 0.26, 0.05).applyMatrix4(youMats({ ...suit3(f), spec: HERO07, position: [0, 0, 0] }).spine).applyMatrix4(bodyM(at3(f), rot3(f)));
/** where on the spiral (turns / TURNS, negative = before its start at the hips) a point of the body already is: all of him is drawn round the same way */
const turn = (p: THREE.Vector3) => {
  const d = REF3.pos[2] - p.z, k = 960 / Math.tan((FOV3 * D2R) / 2), x = 540 + ((p.x - REF3.pos[0]) / d) * k - PX, y = 960 - ((p.y - REF3.pos[1]) / d) * k - PY;
  let n = (POL.a - Math.atan2(y, x)) / TAU; n -= Math.round(n);
  return Math.min(0.15, Math.max(-0.32, n)) / TURNS;
};
let cache3: { grains: Grain[]; born: (Born | null)[] } | null = null;
/** when and where the dissolving edge sets every grain free (solved once, from the same pose functions the picture uses) */
const atoms3 = () => {
  if (cache3) return cache3;
  const grains = suitGrains(6400), born: (Born | null)[] = grains.map(() => null), p = new THREE.Vector3();
  for (let f = Math.floor(GO - 4); f <= DONE + 1; f++) {
    const s = suit3(f), M = fk(youRig({ ...s, spec: HERO07 })), P = bodyM(at3(f), rot3(f)), R = f >= DONE ? -1 : radius3(f), c = core3(f);
    const legs = { L: noodleLeg(M, 1, s.noodle!), R: noodleLeg(M, -1, s.noodle!) };
    grains.forEach((g, i) => {
      if (born[i]) return;
      grainAt(g, M, legs, P, p);
      if (p.distanceTo(c) + (0.08 + 0.22 * Math.min(Math.max(R, 0), 2)) * (g.h - 0.5) < R) return;
      born[i] = { f: f + 5 * g.h2 ** 2, p: p.clone(), u: g.side ? ((0.02 + (LEG_U - 0.02) * g.u!) * 1.42) / TURNS : turn(p) + 0.03 * g.h };
    });
  }
  return (cache3 = { grains, born });
};
const sE3: Shot = {
  ...base, id: "E3-atoms", from: E3, to: E4, cam: keys(E3, cam3, FOV3),
  scene: ({ f, cam }) => {
    const t = f / 30, dim = ss(GO - 6, GO + 20, f), a = f >= GO - 4 ? atoms3() : null;
    return (
      <>
        <InsideSky dir={dir3} size={lerp(4.2, 6, (f - E3) / (E4 - E3))} order={0.7} twist={lerp(0.3, 0.46, gl(PULL - 10, GONE, f))} rot={0.2 * gl(E3, E4 + 30, f)} t={t} gain={lerp(0.9, 0.42, dim)} />
        <HoleLights target={[0, 0.2, 0]} keyI={2.9} keyColor="#ffeedd" key_={[0.15, 0.6, 0.8]} shadowSize={3} />
        <Motes tau={t} rate={1 / 30} dir={dir3} at={[0, 0, 0]} n={260} inner={1.5} outer={7} speed={7} swirl={0.12} gain={lerp(0.9, 0.45, dim)} seed={90} />
        {f < DONE ? <Dissolve at={arr(core3(f))} R={radius3(f)} glass={1 - ss(GO + 12, GO + 21, f)}><Body at={at3(f)} rot={rot3(f)} {...suit3(f)} /></Dissolve> : null}
        {a ? <Atoms f={f} grains={a.grains} born={a.born} river={river} life={40} width={0.1 * lerp(1, 0.3, ss(GONE - 5, E4 - 8, f))} gain={1.9} keep={(u, h) => ss(0, 0.2, u - lerp(-0.4, 0.9, clamp01((f - DONE) / (E4 - 2 - DONE))) + 0.4 * h)} /> : null}
        {f > GONE - 8 ? <Strokes n={72} min={4} core={1.2} order={8} depth={false} fill={(put) => {
          // what is left in the end: one bright thread, and the last spark at its tip
          const a = new THREE.Vector3(), b = new THREE.Vector3(), eye = vec(cam.pos), n = 70, x = (f - GONE + 8) / (E4 - 1 - GONE + 8), u = lerp(0.3, 0.975, x ** 1.15), len = lerp(0.16, 0.42, ss(0, 0.6, x)) * (1 - 0.35 * ss(0.8, 1, x)), on = ss(0, 0.35, x);
          for (let i = 0; i < n; i++) {
            const q = u - (len * i) / n; river(q, a); river(q - len / n, b);
            put(i, a, b, (lerp(6.5, 2.4, i / n) / 2262) * a.distanceTo(eye), i < 10 ? [1, 0.92, 0.75] : [1, 0.74, 0.4], on * 1.2 * (1 - i / n) ** 1.3);
          }
          river(u, a); const d = a.distanceTo(eye) / 2262;
          put(n, a, a, 46 * d, [1, 0.72, 0.36], on * 0.8); put(n + 1, a, a, 17 * d, [1, 0.95, 0.85], on * 2.2);
        }} /> : null}
      </>
    );
  },
};

// ================================================================ E4: one astronaut heavier
const H4: V3 = [0, 0, -300], R4 = 15;
const V4: View = { yaw: 0, pitch: 0, fov: 40 };
const v4 = (f: number): View => ({ ...V4, yaw: lerp(2.4, -2.4, (f - E4) / (E5 - E4)) });
const cam4 = (f: number) => camFor(v4(f), H4, 540, 1000, lerp(300, 286, (f - E4) / (E5 - E4)));
const RIP4 = W.astronaut, IN4 = RIP4 - 2;                  // the spark is gone at 1724; the wave starts at 1726
const REF4 = camFor(V4, H4, 540, 1000, 293);
/** the spark's path in the picture of the camera at frame f: from the near left, over the ball, round and into it */
const spark = (f: number, u: number, o: THREE.Vector3) => {
  const a = lerp(196, -38, u ** 1.25) * D2R, r = lerp(560, 120, u ** 1.1), dep = Math.exp(lerp(Math.log(9), Math.log(262), u ** 0.75));
  return o.copy(rayAt(v4(f), 540 + r * C(a), 1000 - r * 0.8 * S(a))).multiplyScalar(dep).add(vec(cam4(f).pos));
};
const u4 = (f: number) => { const x = (f - E4 + 9) / (IN4 - E4 + 9); return 0.45 * x + 0.55 * x * x; };
const BELT4: RockLayer[] = [
  { n: 7, min: [-7, -9, -22], max: [7, 6, -9], size: [0.08, 0.34], flow: [0.25, 0.05, 0], spin: 16, detail: "mid" },
  { n: 40, min: [-46, -44, -130], max: [46, 30, -26], size: [0.25, 2.2], pow: 2.2, flow: [0.5, 0.1, 0], spin: 9, detail: "mid", roll: 24, core: 0.35 },
  { n: 150, min: [-130, -40, -255], max: [130, 40, -140], size: [0.5, 3.2], pow: 2.2, flow: [0.8, 0, 0], spin: 5, detail: "far", roll: 24, core: 0.6 },
];
const sE4: Shot = {
  ...outside, id: "E4-heavier", from: E4, to: E5, cam: keys(E4, cam4, 40),
  scene: ({ f, cam }) => {
    const t = f / 30, u = u4(f), x = f - RIP4, swell = x >= 0 ? ss(0, 10, x) * Math.exp(-x / 16) : 0, eye = vec(cam.pos);
    return (
      <>
        <Hole at={H4} r={R4} face={REF4.pos} t={t} heat={3.2 + 0.9 * swell} photon={1.6 + 1.2 * swell} />
        <GargLights key_={[-0.66, 0.5, 0.42]} hole={[0, 0.05, -1]} target={[0, 0, -14]} shadows={false} />
        <Asteroids t={t} seed={21} layers={BELT4} keep={[[6, 0, -28, 5], [4, 0, -55, 9], [2, 0, -95, 14], [-6, 0, -40, 6], [0, 0, -300, 60]]} />
        {u < 1 ? <Strokes n={44} min={5} core={1.6} order={8} depth={false} fill={(put) => {
          const a = new THREE.Vector3(), b = new THREE.Vector3(), n = 30, fade = ss(E4 - 6, E4 + 4, f) * (1 - ss(0.95, 1, u)), q = (i: number) => u - 0.0068 * i * (1 + 0.03 * i);
          for (let i = 0; i < n; i++) {
            if (q(i + 1) < 0) break;
            spark(f, q(i), a); spark(f, q(i + 1), b);
            const px = lerp(30, 7, i / n) * lerp(1.25, 0.75, u);
            put(i, a, b, (px / 2637) * a.distanceTo(eye), i < 3 ? [1, 0.9, 0.7] : [1, 0.66, 0.3], fade * (1 - i / n) ** 2 * 1.1);
          }
          spark(f, u, a); const d = a.distanceTo(eye) / 2637;
          put(n, a, a, 105 * d * lerp(1.1, 0.75, u), [1, 0.72, 0.36], fade * 0.9);
          put(n + 1, a, a, 40 * d * lerp(1.1, 0.8, u), [1, 0.95, 0.85], fade * 2.4);
        }} /> : null}
        <Ripple at={H4} R={R4 * BALL} from={-34} u={clamp01(x / 31) ** 0.85} k={x < 0 ? 0 : 2.3 * ss(-1, 4, x) * (1 - ss(26, 42, x))} w={0.13} />
      </>
    );
  },
};

// ================================================================ E5: the other astronaut falls past the camera
const PASS = W.cooper + 3;                                // 1800: nearest to the camera
const V5 = (f: number): View => ({ yaw: lerp(-3.5, 3.5, gl(E5 - 25, E6 + 25, f)), pitch: lerp(2, -1, gl(E5 - 25, E6 + 25, f)), fov: 46 });
const cam5 = (f: number): CamP => ({ pos: [0, 0, 0], look: arr(vec(dirFrom(V5(f).yaw, V5(f).pitch)).multiplyScalar(5)) });
const V5r: View = { yaw: 0, pitch: 0, fov: 46 };
const x5 = curve([[E5 - 8, 268], [E5 + 8, 330], [PASS, 590], [PASS + 24, 560], [E6 + 6, 420]]), y5 = curve([[E5 - 8, 560], [E5 + 8, 740], [PASS, 1180], [PASS + 24, 1150], [E6 + 6, 1010]]);
const d5 = curve([[E5 - 8, 1.62], [E5 + 8, 1.36], [PASS, 0.80], [PASS + 24, 1.30], [E6 + 6, 2.3]]);      // log metres
const at5 = (f: number): V3 => arr(rayAt(V5r, x5(f), y5(f)).multiplyScalar(Math.exp(d5(f))));
const r5 = [curve([[E5 - 10, -24], [PASS, 44], [PASS + 32, -26], [E6 + 8, 8]]), curve([[E5 - 10, 48], [PASS, -14], [PASS + 30, -40], [E6 + 8, 6]]), curve([[E5 - 10, 34], [PASS - 4, 17], [PASS + 26, -30], [E6 + 8, -62]])];
const rot5 = (f: number): V3 => [r5[0](f), r5[1](f), r5[2](f)];
const H5: V3 = arr(rayAt(V5r, 800, 560).multiplyScalar(300));
const BELT5: RockLayer[] = [
  { n: 6, min: [-7, -9, -24], max: [8, 8, -11], size: [0.1, 0.36], flow: [0.2, 0.1, 0.1], spin: 16, detail: "mid" },
  { n: 44, min: [-46, -50, -140], max: [50, 40, -30], size: [0.25, 2.6], pow: 2.2, flow: [0.4, 0.1, 0], spin: 9, detail: "mid", roll: 24, core: 0.35 },
];
const sE5: Shot = {
  ...outside, id: "E5-cooper", from: E5, to: E6, cam: keys(E5, cam5, 46),
  scene: ({ f }) => {
    const t = f / 30, at = at5(f), grab = ss(PASS - 8, PASS + 8, f) * (1 - ss(W.interstellar, W.interstellar + 16, f));
    const l = limp(rot5, f, t, { open: 0.8, k: 1.1, kick: 1 });
    const hand: PoseDef = { ...l, ikL: { hand: [0.46 + 0.03 * S(t * 5), 1.5 + 0.03 * S(t * 6.3), 0.4], pole: [0.95, 0.8, 0.1], rot: [-20, 0, 20] } };
    return (
      <>
        <Hole at={H5} r={19} face={[0, 0, 0]} t={t} tilt={9.5} roll={25} />
        <GargLights key_={[0.35, 0.5, 0.8]} hole={[0.1, 0.25, -1]} target={[0, 0, -4]} shadowSize={5} />
        <Asteroids t={t} seed={33} layers={BELT5} keep={[[at[0], at[1], at[2], 2.2], [0.3, 0, -20, 6], [2, 12, -70, 14]]} />
        <Body blue at={at} rot={rot5(f)} t={t} pose={[l, { pose: hand, w: grab }]} {...exprs(f, [[0, "scared"], [PASS - 12, "alarm"], [W.interstellar, "worried"]], [E5 + 8])} look={[lerp(-14, 14, gl(E5, PASS + 20, f)), curve([[E5, 16], [PASS, 34], [PASS + 30, -6], [E6, 4]])(f)]} light={{ gain: 1.08, tint: 0.35 }} />
      </>
    );
  },
};

// ================================================================ E6: the gentle centre
const R6 = 1.62, BUT = T.at("but#2");
const z6 = curve([[E6 - 10, -2.5], [E6 + 12, -1.35], [W.center2, 0.9], [W.enough, 3.5], [E7 + 10, 4.3]]);
const x6 = curve([[E6, -0.2], [W.center2, 0.0], [E7, -0.2]]), yy6 = curve([[E6, -0.12], [W.center2, -0.02], [E7, -0.22]]);
const at6 = (f: number): V3 => [x6(f), yy6(f), z6(f)];
const cz6 = curve([[E6 - 10, 5.2], [E6 + 12, 5.0], [W.center2, 5.1], [W.enough, 6.65], [E7 + 10, 7.1]]);
const cam6 = (f: number): CamP => { const z = cz6(f), x = lerp(0.75, -0.35, gl(E6 - 15, E7 + 5, f)); return { pos: [x, 0.42, z], look: [x * 0.35, 0.28, z - 5] }; };
const r6 = [curve([[E6 - 12, 34], [W.center2, -20], [W.enough - 8, 24], [E7 + 10, 40]]), curve([[E6 - 12, -52], [W.center2, 26], [W.enough - 10, -14], [E7 + 10, -32]]), curve([[E6 - 12, 26], [W.center2, -20], [W.enough, 12], [E7 + 10, 24]])];
const rot6 = (f: number): V3 => [r6[0](f), r6[1](f), r6[2](f)];
const sE6: Shot = {
  ...base, bloom: 0.35, id: "E6-gentler", from: E6, to: E7, cam: keys(E6, cam6, 42),
  scene: ({ f }) => {
    const t = f / 30, dark = ss(W.enough - 22, E7 - 2, f), calm = ss(E6 + 4, W.center2 - 6, f) * (1 - ss(W.enough - 24, W.enough - 4, f)), at = at6(f), ring = 1 - 0.86 * dark;
    const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((-12 + 5 * S(t * 0.7)) * D2R, (16 - 10 * gl(E6, E7, f)) * D2R, 0));
    return (
      <>
        <CalmSky dir={[0, 0.02, -1]} t={t} veils={0.2 * (1 - 0.8 * dark)} glow={0.26 * (1 - 0.95 * dark)} />
        <HoleLights target={at} keyI={2.9} keyColor="#cfe2ff" key_={[-0.3, 0.6, 0.8]} rimI={3.4 * ring} />
        <group matrixAutoUpdate={false} matrix={M}><SoftRing R={R6} t={t} gain={ring} /></group>
        <RingGrains M={M} R={R6} t={t} gain={ring * 0.9} />
        <Motes tau={t} rate={1 / 30} dir={[0.05, 0.1, 1]} at={[0, 0, 0]} n={150} inner={0.9} outer={5} back={-12} front={9} speed={0.5} swirl={0.02} size={0.01} gain={0.55 * (1 - 0.75 * dark)} color={(h) => (h < 0.6 ? [0.55, 0.76, 1] : [0.85, 0.93, 1])} focus={4} seed={140} />
        <Body blue glow="#8fc0ff" at={at} rot={rot6(f)} t={t} pose={limp(rot6, f, t, { open: lerp(0.35, 0.75, ss(E6, W.center2, f)) - 0.1 * dark, k: 1 })}
          {...exprs(f, [[0, "braceShut"], [E6 + 11, "wonder"], [W.center2 - 1, "relieved"], [BUT + 2, "worried"], [BUT + 12, "scared"]])}
          look={[lerp(10, -4, gl(E6, W.center2, f)), lerp(lerp(8, 2, calm), 10, dark)]} light={{ gain: lerp(1.0, 0.5, dark), tint: 0.5 }} />
      </>
    );
  },
};

// ================================================================ E7: caught
const CATCH = W.catch1, WEAVE = E7 + 6;                   // 2008, 1967
const RN = 1.72, RF = 2.45, REST = -0.34, BOTTOM = 0.27;   // net radius, the figures' radius, the pelvis at rest, pelvis above the net's bottom
const y7 = (f: number) => {
  const x = f - CATCH; if (x < 0) return 0.2 - 0.052 * x;        // falls in gently (2.6 m up at the start of the shot)
  return REST + Math.exp(-x / 9.5) * ((0.2 - REST) * C(0.17 * x) + 0.03 * S(0.17 * x));
};
const r7 = [curve([[E7 - 10, -8], [E7 + 20, -34], [CATCH, -56], [CATCH + 12, -50], [E8 + 8, -54]]), curve([[E7 - 10, 30], [CATCH, 14], [E8 + 8, 8]]), curve([[E7 - 10, -20], [CATCH - 8, -7], [CATCH + 12, 3], [E8 + 8, 0]])];
const rot7 = (f: number): V3 => [r7[0](f), r7[1](f), r7[2](f)];
/** how far the net hangs below its rim */
const net7 = (f: number, x: number, z: number) => {
  const r = Math.hypot(x, z), push = Math.max(0, 0.02 - (y7(f) - BOTTOM)), w = f - CATCH;
  const wave = w > 0 ? 0.07 * Math.exp(-w / 10) * S(r * 6 - w * 0.5) * ss(0, 0.4, w * 0.12 - r + 0.4) * (1 - r / (RN * 1.05)) : 0;
  return 0.2 * (r / RN) ** 2 - push * Math.exp(-((r / 0.95) ** 2)) + wave;
};
const V7 = (f: number): View => ({ yaw: lerp(7, -6, gl(E7 - 20, E8 + 20, f)), pitch: -24, fov: 40 });
const cam7 = (f: number) => camFor(V7(f), [0, lerp(1.35, 0.3, gl(E7 - 16, CATCH + 6, f)), 0], 540, 985, lerp(8.2, 5.5, gl(E7 - 14, E8 + 14, f)));
const FIGS = [-112, -68, -30, 14, 50, 92].map((a, i) => ({ a, i, p: [RF * S(a * D2R), -1.18, -RF * C(a * D2R)] as V3 }));
const fig7 = (f: number, k: number): Omit<HeroSuitProps, "jet"> => {
  const F = FIGS[k], w = Math.max(0, f - CATCH), lean = 10 + 9 * ss(CATCH - 3, CATCH + 8, f) - 4 * ss(CATCH + 10, CATCH + 24, f) + 1.5 * S(f / 17 + k * 2), dip = 0.06 * Math.exp(-w / 10) * S(w * 0.3);
  const h = (s: number): V3 => [s * (0.16 + 0.02 * (k % 3)), 1.12 - dip * 2, 0.34];
  return { position: F.p, rotationY: Math.atan2(-F.p[0], -F.p[2]) / D2R, scale: 1.12 + 0.07 * hash(k, 3), t: f / 30 + k * 3,
    pose: { pelvis: [-lean, 0, 0], spine: [4, 0, 0], head: [8, 0, 0], hipL: [-lean * 0.6 - 14, 0, 10], knL: 20, ftL: -4, hipR: [10 - lean * 0.4, 0, -8], knR: 14, ftR: -8, ikL: { hand: h(1), pole: [0.8, 0.6, -0.4] }, ikR: { hand: h(-1), pole: [-0.8, 0.6, -0.4] } } };
};
const GOLD: V3 = [1, 0.72, 0.36], PALE: V3 = [1, 0.88, 0.68];
/** the lattice: s 0 (middle of the net) .. 1 (its rim) .. 2.2 (strands that rise round him into the dark) */
const lat = (f: number, s: number, phi: number, o: THREE.Vector3) => {
  if (s <= 1) { const r = RN * (0.06 + 0.94 * s), x = S(phi) * r, z = -C(phi) * r; return o.set(x, net7(f, x, z), z); }
  const q = s - 1, r = RN * (1 + 0.5 * q - 0.16 * q * q); return o.set(S(phi) * r, 0.2 + 2.1 * q ** 1.25, -C(phi) * r);
};
const NL = 17, SEGS = 34, RINGS = 9, RSEG = 60, FS = 10;
const N1 = NL * 2 * SEGS, N2 = N1 + RINGS * RSEG, N3 = N2 + FIGS.length * 2 * FS;
const Lattice: React.FC<{ f: number }> = ({ f }) => (
  <Strokes n={N3 + NL * 2} min={2.6} max core={0.5} order={4} fill={(put) => {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), x = f - CATCH, hit = x >= 0 ? Math.exp(-x / 12) : 0;
    // dimmer in front of him, and far up
    const vis = (p: THREE.Vector3) => (1 - 0.93 * ss(0.1, 1.2, p.z) * ss(0.1, 0.5, p.y)) * (1 - ss(1.3, 2.6, p.y));
    for (let d = 0; d < 2; d++) for (let i = 0; i < NL; i++) {
      const h = hash(i, d + 2), g = gl(WEAVE - 5 + 12 * h, WEAVE + 21 + 14 * h, f), tip = lerp(2.3, 0, g), phi0 = (i / NL) * TAU + (d ? 0.18 : 0), id = d * NL + i;
      const phi = (s: number) => phi0 + (d ? -1 : 1) * (0.62 * s + (1 - g) * 1.1);                     // the strands swing in as they grow
      for (let j = 0; j < SEGS; j++) {
        const s0 = Math.max((2.2 * j) / SEGS, tip), s1 = (2.2 * (j + 1)) / SEGS;
        if (s1 <= tip) continue;
        lat(f, s0, phi(s0), a); lat(f, s1, phi(s1), b); c.addVectors(a, b).multiplyScalar(0.5);
        const run = x >= 0 ? Math.exp(-(((s0 - x * 0.09) / 0.2) ** 2)) * hit ** 0.4 : 0;                // a flash runs outward along every strand
        put(id * SEGS + j, a, b, 0.015, s0 < 1 ? PALE : GOLD, (0.5 + 0.9 * run + (s0 < 1 ? 0.25 * hit : 0)) * vis(c));
      }
      if (g > 0.001 && g < 0.999) { lat(f, Math.max(tip, 0.01), phi(tip), a); put(N3 + id, a, a, 0.05, PALE, 1.3 * ss(0, 0.12, g) * (1 - ss(0.86, 1, g)) * vis(a)); }
    }
    for (let k = 0; k < RINGS; k++) {
      const s = k < 5 ? 0.2 * (k + 1) : 1 + 0.28 * (k - 4), g = gl(WEAVE + 24 - 2 * k, WEAVE + 40 - 2 * k, f), ph0 = k * 1.9;
      for (let j = 0; j < RSEG; j++) {
        const q0 = j / RSEG, q1 = Math.min((j + 1) / RSEG, g); if (q0 >= g) break;
        lat(f, s, ph0 + q0 * TAU, a); lat(f, s, ph0 + q1 * TAU, b);
        put(N1 + k * RSEG + j, a, b, k === 4 ? 0.026 : 0.014, k < 5 ? PALE : GOLD, (k === 4 ? 0.95 : 0.46) * vis(a) * (1 + 0.5 * hit));
      }
    }
    FIGS.forEach((F, k) => {
      const m = youMats({ ...fig7(f, k), spec: HERO07 }), g = ss(WEAVE + 6 + 3 * k, WEAVE + 24 + 3 * k, f);
      (["haL", "haR"] as const).forEach((h, q) => {
        const from = new THREE.Vector3(0, -0.06, 0.02).applyMatrix4(m[h]);
        lat(f, 1, F.a * D2R + (q ? 1 : -1) * 0.17, c);
        for (let j = 0; j < FS; j++) { if (j / FS >= g) break; a.lerpVectors(from, c, j / FS); b.lerpVectors(from, c, Math.min((j + 1) / FS, g)); put(N2 + (k * 2 + q) * FS + j, a, b, 0.022, PALE, 0.8); }
      });
    });
  }} />
);
const sE7: Shot = {
  ...base, bloom: 0.4, id: "E7-catch", from: E7, to: E8, cam: keys(E7, cam7, 40),
  scene: ({ f }) => {
    const t = f / 30, x = f - CATCH, soft = ss(0, 14, x), lit = ss(E7 + 8, CATCH, f);
    // before: limbs trail up; on the net they sink after the body, one after another, and settle
    const l = limp(rot7, f, t, { open: 0.95, k: 1, knee: 1.15, legs: -30 });
    const bn = x > 0 ? 14 * Math.exp(-x / 9) * S(x * 0.34) : 0;
    const rest: PoseDef = { pelvis: [0, 0, 0], spine: [20, 0, 0], neck: [12, 0, 0], head: [8, 0, 0], shL: [-12 - bn, 0, 62], elL: -22, haL: [8, 0, 10], shR: [-8 - bn, 0, -66], elR: -26, haR: [8, 0, -10], hipL: [-88, 0, 20], knL: 34 - bn, ftL: 12, hipR: [-80, 0, -22], knR: 24 - bn, ftR: 14 };
    const tuck: PoseDef = { ...l, hipL: rest.hipL, knL: rest.knL, ftL: rest.ftL, hipR: rest.hipR, knR: rest.knR, ftR: rest.ftR };       // the legs come up before he lands: no foot goes through the net
    return (
      <>
        <CalmSky dir={[0, 0, -1]} t={t} veils={0.04} glow={0.11 * lit} color="#ffb877" />
        <HoleLights target={[0, 0.3, 0]} keyI={2.9} keyColor="#ffe6c4" key_={[0.25, 0.75, 0.75]} rimI={2.6 * lit} />
        {FIGS.map((F) => <LightFigure key={F.i} suit={fig7(f, F.i)} gain={0.95 * ss(E7 + 8 + 3 * F.i, E7 + 34 + 3 * F.i, f) * (1 + 0.25 * (x >= 0 ? Math.exp(-x / 14) : 0))} y0={-1.15} y1={0.15} />)}
        <Lattice f={f} />
        <Body blue glow="#ffd9a0" at={[0, y7(f), 0.05]} rot={rot7(f)} t={t} pose={[l, { pose: tuck, w: ss(CATCH - 22, CATCH - 4, f) }, { pose: rest, w: soft }]} {...exprs(f, [[0, "scared"], [E7 + 15, "wonder"], [CATCH - 10, "gasp"], [CATCH + 13, "relieved"]])}
          look={[lerp(-6, 4, gl(E7, CATCH, f)), lerp(-10, 2, gl(CATCH - 10, CATCH + 10, f))]} light={{ gain: lerp(0.6, 1.0, lit), tint: 0.45 }} />
      </>
    );
  },
};

// ================================================================ E8: nobody
const H8: V3 = [0, 9, -150];
const ROPE8: V3 = [-0.1, -0.62, -3.4];
const cam8 = (f: number): CamP => {
  const e = gl(E8 - 26, TOTAL + 26, f), p: V3 = [lerp(0.55, -0.5, e), lerp(-0.95, -2.0, e), lerp(-0.9, 4.8, e)];
  return { pos: p, look: [p[0] + lerp(0.1, -0.05, e), p[1] + lerp(0.1, 0.04, e), p[2] - 5] };
};
/** the torn rope: a lazy wave that turns slowly in space */
const rope8 = (f: number) => {
  const t = (f - E8) / 30, q = new THREE.Quaternion().setFromEuler(new THREE.Euler((14 + 5 * t) * D2R, (24 - 9 * t) * D2R, (-15 + 3.5 * t) * D2R)), n = 46, o = vec(ROPE8).add(new THREE.Vector3(0.02 * t, 0.03 * t, 0));
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n - 0.5, a = u * 5.6;
    return new THREE.Vector3(u * 1.9 + 0.05 * S(a * 2 + t * 0.5), 0.26 * S(a + 0.5 + t * 0.35) + 0.1 * S(a * 1.9 + t * 0.6), 0.3 * C(a * 0.9 + 0.8 - t * 0.3)).applyQuaternion(q).add(o);
  });
};
const BELT8: RockLayer[] = [
  { n: 9, min: [-6, -7, -24], max: [6, 7, -7], size: [0.06, 0.26], pow: 2.2, flow: [0.1, 0.03, 0.04], spin: 9, detail: "mid" },
  { n: 42, min: [-40, -20, -100], max: [40, 24, -22], size: [0.15, 1.2], pow: 2.2, flow: [0.2, 0.04, 0], spin: 6, detail: "mid", roll: -7, core: 0.4 },
];
const sE8: Shot = {
  ...outside, id: "E8-nobody", from: E8, to: TOTAL, cam: keys(E8, cam8, 52),
  scene: ({ f }) => {
    const t = f / 30, p = rope8(f), q = [...p].reverse();
    return (
      <>
        <Hole at={H8} r={11} face={[0, 0, 0]} t={t} tilt={3.6} roll={-7} outer={24} spin={0.15} density={8} heat={5.2} />
        <GargLights key_={[0.5, 0.55, 0.5]} hole={[0, 0.2, -1]} holeI={5.5} target={ROPE8} shadowSize={3} />
        <Asteroids t={t} seed={44} layers={BELT8} keep={[[ROPE8[0], ROPE8[1], ROPE8[2], 1.6], [0, 1, -8, 2.2], [0, 2, -20, 4]]} />
        <Asteroid seed={12} size={0.2} position={[1.05, -1.5, -4.6]} rotation={[20, 50, 0]} spin={7} t={t} />
        <Rope pts={p} radius={0.034} /><Frayed pts={p} size={0.13} /><Frayed pts={q} size={0.1} />
      </>
    );
  },
};

export const shotsE = (): Shot[] => [sE1, sE2, sE3, sE4, sE5, sE6, sE7, sE8];
