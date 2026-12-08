// Shot 1 helpers (owned by shots1.tsx): a POSABLE copy of the cast's retro toon dog (cast/people.tsx <Dog> has a fixed
// head), so the dog can stop, prick its ears, tilt its head at the "dog whistle", lower its nose to the tiny hero and be
// tugged away by the leash; a coin standing on edge (the "wall" next to the 5 mm hero); the dog-walker's phone.
// Dog space as in people.tsx: origin on the ground between the paws, +z forward, +y up, metres x scale.
// Render-safe: every matrix is computed during render; materials are created in useMemo and updated during render.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { printScreen } from "../../cast/You";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, taper, ring, tubePath, rbox, INK } from "../../cast/toon";
import { segGeo, segMatrix } from "../../cast/bug";
import { worldPatch } from "../../world/thermal";
import { memo, NOISE_GLSL, V3 } from "../../world/util";

const D2R = Math.PI / 180;
export type DogPose = {
  pos: V3; rotY: number; K: number;   // ground point, heading (deg, 0 = +z), scale (350 x 0.95 for the giant dog)
  t: number; speed: number;           // seconds, trot speed m/s (0 = standing)
  bodyPitch?: number;                 // deg, front down (around the hips)
  neckPitch?: number;                 // deg, nose down (around the neck base)
  neckYaw?: number;                   // deg, + = toward the dog's left
  headRoll?: number;                  // deg, the head tilt dogs do at a strange sound
  ears?: number;                      // 0 floppy .. 1 pricked up
  wag?: number;                       // tail wag amplitude 0..1 (default 1)
  idle?: number;                      // idle head motion when standing 0..1 (default 1)
};
const HIP: V3 = [0, 0.42, -0.22];
const NECK: V3 = [0, 0.6, 0.25];          // neck base (pivot of the neck + head)
const HEAD: V3 = [0, 0.13, 0.2];          // head centre from the neck base (a slightly longer neck than the cast dog)
const NOSE: V3 = [0, -0.02, 0.225];       // nose tip in head space
const COLLAR: V3 = [0, 0.04, 0.07];       // collar ring in neck space
const v = (a: V3) => new THREE.Vector3(...a);
const T = (a: V3) => new THREE.Matrix4().makeTranslation(a[0], a[1], a[2]);
const Rx = (d: number) => new THREE.Matrix4().makeRotationX(d * D2R);
const Ry = (d: number) => new THREE.Matrix4().makeRotationY(d * D2R);
const Rz = (d: number) => new THREE.Matrix4().makeRotationZ(d * D2R);
const mul = (...m: THREE.Matrix4[]) => m.reduce((a, b) => a.multiply(b), new THREE.Matrix4());

/** the dog's group matrices: root (world), body (dog space, pitched around the hips), neck, head (dog space) */
export function dogMats(p: DogPose) {
  const root = mul(T(p.pos), Ry(p.rotY), new THREE.Matrix4().makeScale(p.K, p.K, p.K));
  const bob = p.speed > 0 ? 0.015 * Math.abs(Math.sin(2 * Math.PI * Math.max(1.6, p.speed / 0.55) * p.t)) : 0;
  const body = mul(T([0, bob, 0]), T(HIP), Rx(p.bodyPitch ?? 0), T([-HIP[0], -HIP[1], -HIP[2]]));
  const idle = (p.speed > 0 ? 0 : 1) * (p.idle ?? 1);
  const neck = mul(body.clone(), T(NECK), Ry((p.neckYaw ?? 0) + idle * 4 * Math.sin(p.t * 0.7)), Rx((p.neckPitch ?? 0) + idle * 1.5 * Math.sin(p.t * 2)));
  const head = mul(neck.clone(), T(HEAD), Rz(p.headRoll ?? 0));
  return { root, body, neck, head, bob };
}
const toWorld = (p: DogPose, m: THREE.Matrix4, local: V3): V3 => v(local).applyMatrix4(m).applyMatrix4(dogMats(p).root).toArray() as V3;
/** world position of the nose tip / the collar (leash anchor) */
export const dogNose = (p: DogPose): V3 => toWorld(p, dogMats(p).head, NOSE);
export const dogCollar = (p: DogPose): V3 => toWorld(p, dogMats(p).neck, COLLAR);
export const dogHead = (p: DogPose): V3 => toWorld(p, dogMats(p).head, [0, 0, 0]);
/** the neck pitch (deg) that brings the nose down to world height y (bisection; body pose as given) */
export function neckPitchFor(p: DogPose, y: number) {
  let lo = -20, hi = 120;
  for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (dogNose({ ...p, neckPitch: m })[1] > y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

type Role = { fill: ToonMat; plate: ToonMat };
/** two-bone leg in the y-z plane: from the shoulder to a paw target (dog space), knee bending forward (front legs) */
function legIK(sh: THREE.Vector3, paw: THREE.Vector3, L1: number, L2: number, bend: number) {
  const d = paw.clone().sub(sh), D = Math.min(L1 + L2 - 1e-4, Math.max(Math.abs(L1 - L2) + 1e-4, Math.hypot(d.y, d.z)));
  const base = Math.atan2(d.z, -d.y);                                    // angle from straight down, + = forward
  const a = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D));       // upper leg off the base line
  const k = Math.PI - Math.acos((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2));
  return { upper: base - bend * a, knee: bend * k };                    // rotations (rad) about x: + swings forward
}

/** the giant dog (posable). leashTo: world point of the walker's hand; taut 0..1 straightens the leash */
export const PoseDog: React.FC<{ pose: DogPose; leashTo?: V3; taut?: number; color?: string; patch?: string; collar?: string; layer?: number }> = ({ pose: p, leashTo, taut = 0, ...o }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const layer = o.layer ?? NOINK, K = p.K;
  const mats = useMemo(() => ({ bank: new Map<string, Role>(), hull: makeHull(), hullThin: makeHull() }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.hull.dispose(); mats.hullThin.dispose(); }, [mats]);
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const M = dogMats(p);
  const screen = printScreen(st, W, H, v([0, 0.5, 0]).applyMatrix4(M.root));
  const off = { w: 0.021 * K, min: 2.4, max: 12, push: 0.04 * K };
  const role = (name: string, color: string) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color, gain: cl.gain, tint: cl.tint, seed: mats.bank.size * 2.3, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const inkC = untone(INK);
  setHull(mats.hull, { res: [W, H], width: 0.016 * K, pxMin: 1.5, pxMax: 9, pxScale, seed: 2.1, ink: inkC });
  setHull(mats.hullThin, { res: [W, H], width: 0.01 * K, pxMin: 1, pxMax: 5.4, pxScale, seed: 3.3, ink: inkC, wob: 0.25 });
  const fur = role("fur", o.color ?? "#c9a06a"), patch = role("patch", o.patch ?? "#6e4430"), ink = role("ink", INK), collar = role("collar", o.collar ?? "#2f8a83");
  let n = 0;
  const part = (g: THREE.BufferGeometry, r: Role, at?: V3, rt?: V3, sc?: V3 | number, hull: false | 0.5 | 1 = 1) => (
    <group key={n++} position={at} rotation={rt} scale={sc}>
      <mesh geometry={g} material={r.fill} castShadow receiveShadow layers={layer} />
      <mesh geometry={g} material={r.plate} receiveShadow layers={layer} renderOrder={1} />
      {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
    </group>
  );
  const grp = (m: THREE.Matrix4, kids: React.ReactNode, key: string) => <group key={key} matrixAutoUpdate={false} matrix={m}>{kids}</group>;
  // legs: rear legs hang from the hips (fixed by the pitch pivot), front legs reach from the pitched shoulders
  const speed = p.speed, t = p.t, f = speed > 0 ? Math.max(1.6, speed / 0.55) : 0, ph = 2 * Math.PI * f * t;
  const legs = ([[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]] as [number, number, number][]).map(([s, fb, o2], i) => {
    const sw = speed > 0 ? 28 * Math.sin(ph + o2) : 0, kn = speed > 0 ? 25 * Math.max(0, Math.sin(ph + o2 + 1.2)) : 4;
    const hip0: V3 = [s * 0.09, 0.42 + M.bob, fb * 0.22];
    let upper = -sw * D2R, knee = (fb > 0 ? -kn : kn) * D2R, at = hip0;
    if (fb > 0) {
      // the paw where the unpitched leg would put it, reached from the pitched shoulder
      const pawRest = new THREE.Vector3(0, -0.21, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), upper)
        .add(new THREE.Vector3(0, -0.2, 0.02).applyAxisAngle(new THREE.Vector3(1, 0, 0), upper + knee)).add(v([hip0[0], 0.42, hip0[2]]));
      const sh = v([hip0[0], 0.42, hip0[2]]).applyMatrix4(M.body);
      const ik = legIK(sh, pawRest, 0.21, 0.2, 1);
      // (a rotation about x by -a swings a hanging limb forward by a)
      upper = -ik.upper; knee = -ik.knee; at = sh.toArray() as V3;
    }
    return (
      <group key={`leg${i}`} position={at} rotation={[upper, 0, 0]}>
        {part(taper(0.05, 0.04, 0.21, 0.04, 80 + i, 0.6, 2.4), fur)}
        <group position={[0, -0.21, 0]} rotation={[knee, 0, 0]}>
          {part(taper(0.038, 0.032, 0.19, 0.03, 84 + i, 0.6, 2.4), fur)}
          <group rotation={[-(upper + knee), 0, 0]} position={[0, -0.2, 0.02]}>
            {part(sblob(0.04, 0.025, 0.055, 2.4, 0.05, 88 + i, 14), fur, [0, 0, 0], undefined, undefined, 0.5)}
          </group>
        </group>
      </group>
    );
  });
  const wag = Math.sin(t * (speed > 0 ? 9 : 6)) * 0.5 * (p.wag ?? 1);
  const ears = Math.min(1, Math.max(0, p.ears ?? 0));
  const earsUp = (s: number) => ({
    at: [s * (0.11 - 0.02 * ears), -0.02 + 0.1 * ears, -0.02 - 0.01 * ears] as V3,
    rot: [0.1 - 0.35 * ears, 0, s * (0.35 - 0.75 * ears)] as V3,
  });
  const body = (
    <>
      {part(sblob(0.15, 0.15, 0.34, 2.4, 0.04, 70, 28), fur, [0, 0.5, 0])}
      {part(sblob(0.1, 0.09, 0.12, 2.3, 0.05, 71, 20), patch, [0.04, 0.6, -0.08], undefined, undefined, 0.5)}
      <group position={[0, 0.58, -0.32]} rotation={[0, wag, 0]}>
        {part(tubePath("dog:tail", [[0, 0, 0], [0, 0.08, -0.08], [0, 0.18, -0.12]], 0.026, 10), fur, undefined, undefined, undefined, 0.5)}
      </group>
    </>
  );
  const neck = (
    <>
      {part(taper(0.075, 0.07, 0.2, 0.03, 72, 0.6, 2.2), fur, [0, 0.0, 0.0], [-1.0, 0, 0])}
      {part(ring(0.07, 0.07, 0.03, 0.01, 0, 73, 2.2), collar, COLLAR, [-1.0, 0, 0], undefined, 0.5)}
    </>
  );
  const head = (
    <>
      {part(sblob(0.12, 0.11, 0.13, 2.5, 0.05, 74, 24), fur)}
      {part(sblob(0.065, 0.06, 0.1, 2.6, 0.04, 75, 18), fur, [0, -0.04, 0.12])}
      {part(sblob(0.028, 0.022, 0.02, 2.2, 0.05, 76, 12), ink, [0, -0.02, 0.215], undefined, undefined, false)}
      {[-1, 1].map((s) => <React.Fragment key={s}>
        {part(sblob(0.016, 0.019, 0.01, 2, 0.05, 77 + s, 10), ink, [s * 0.05, 0.03, 0.115], undefined, undefined, false)}
        {part(sblob(0.022, 0.09, 0.055, 2.3, 0.06, 79 + s, 16), patch, earsUp(s).at, earsUp(s).rot)}
      </React.Fragment>)}
    </>
  );
  const dog = (
    <group matrixAutoUpdate={false} matrix={M.root}>
      {legs}
      {grp(M.body, body, "body")}
      {grp(M.neck, neck, "neck")}
      {grp(M.head, head, "head")}
    </group>
  );
  // the leash: a chain of thin segments from the collar to the hand, sagging unless taut
  const leash: React.ReactNode[] = [];
  if (leashTo) {
    const a = v(dogCollar(p)), b = v(leashTo), N = 16, sag = (0.12 * K + 0.08 * a.distanceTo(b)) * (1 - Math.min(1, taut));
    let prev = a;
    for (let i = 1; i <= N; i++) {
      const u = i / N, q = a.clone().lerp(b, u); q.y -= sag * 4 * u * (1 - u);
      leash.push(<mesh key={`ls${i}`} geometry={segGeo(1)} material={ink.fill} matrixAutoUpdate={false} matrix={segMatrix(prev, q, 0.008 * K)} castShadow layers={layer} />);
      prev = q;
    }
  }
  return <>{dog}{leash}</>;
};

// ---------------------------------------------------------------- a coin standing on edge (world props.tsx coin, upright)
function coinGeo() {
  return memo("s1-coin", () => {
    const R = 3.85, Tk = 0.62, prof: [number, number][] = [[0, Tk * 0.92], [R * 0.86, Tk * 0.95], [R * 0.88, Tk], [R * 0.995, Tk], [R, Tk * 0.9], [R, 0.06], [R * 0.99, 0], [0, 0]];
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 128);
    g.translate(0, -Tk / 2, 0);
    g.computeVertexNormals();
    return g;
  });
}
function coinMaterial() {
  return memo("s1-coinMat", () => {
    const m = new THREE.MeshStandardMaterial({ color: "#c8a050", roughness: 0.35, metalness: 1.0, envMapIntensity: 1.2 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vKP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKP = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vKP;\n${NOISE_GLSL}`)
        .replace("#include <map_fragment>", `
          float rr = length(vKP.xz), an = atan(vKP.z, vKP.x);
          float relief = smoothstep(0.3, 0.7, wiNoise(vKP.xz * 1.3)) * (1.0 - smoothstep(2.6, 2.8, rr));
          float letters = step(2.85, rr) * step(rr, 3.25) * step(0.5, fract(an * 9.0)) * step(0.4, fract(an * 27.0));
          float milled = step(3.8, rr) * step(0.5, fract(an * 70.0));
          float h = relief * 0.6 + letters * 0.5 + milled * 0.5;
          float tarnish = smoothstep(0.2, 0.8, wiFbm(vKP.xz * 0.8 + 3.0));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.42, 0.3), tarnish * 0.55) * (0.9 + 0.2 * h);
          float wiH = h;`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(wiH), hy = dFdy(wiH);
            vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
            normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 0.06); }`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.28, 0.6, smoothstep(0.2, 0.8, wiFbm(vKP.xz * 0.8 + 3.0)));");
      worldPatch(sh, 0.0);
    };
    m.customProgramCacheKey = () => "s1-coin";
    return m;
  });
}
/** a coin standing on its edge, wedged in a crack: centre at `at` (world, the lowest point `sink` below ground),
 *  face normal at heading `yaw` (rad, 0 = +z), leaning back by `lean` (rad) */
export const StandingCoin: React.FC<{ at: V3; yaw: number; lean?: number; sink?: number }> = ({ at, yaw, lean = 0.1, sink = 1.2 }) => {
  const obj = useMemo(() => {
    const m = new THREE.Mesh(coinGeo(), coinMaterial());
    m.castShadow = true; m.receiveShadow = true;
    m.layers.set(NOINK);
    return m;
  }, []);
  obj.position.set(at[0], at[1] + 3.85 - sink, at[2]);
  obj.rotation.set(0, 0, 0);
  obj.rotateY(yaw); obj.rotateX(Math.PI / 2 - lean);
  obj.updateMatrix();
  return <primitive object={obj} dispose={null} />;
};

// ---------------------------------------------------------------- the walker's phone (held in the right hand)
export const Phone: React.FC<{ at: V3; yaw: number; pitch: number; K: number }> = ({ at, yaw, pitch, K }) => {
  const mat = useMemo(() => { const m = new THREE.MeshStandardMaterial({ color: "#1d1f24", roughness: 0.35, metalness: 0.2 }); return m; }, []);
  const scr = useMemo(() => new THREE.MeshBasicMaterial({ color: "#9cc2e0" }), []);
  useEffect(() => () => { mat.dispose(); scr.dispose(); }, [mat, scr]);
  return (
    <group position={at} rotation={[pitch, yaw, 0, "YXZ"]} scale={K}>
      <mesh geometry={rbox(0.072, 0.012, 0.15, 0.008)} material={mat} layers={NOINK} castShadow />
      <mesh geometry={rbox(0.064, 0.002, 0.135, 0.004)} material={scr} position={[0, 0.0065, 0]} layers={NOINK} />
    </group>
  );
};
