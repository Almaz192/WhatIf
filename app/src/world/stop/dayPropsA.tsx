// What If 15 "Stop Time" (agent A): the sunny main street and what hangs in the air there. Pure functions of the frame; everything moves on WORLD time given by the shot.
//   <SunTown target sun? skip? />           the main street by day without a clock (skip = parked cars that are left out, sun = another sun direction for a shot group)
//   holdV(a, side, p, o) -> { h, m }        a real fist round an upright thing: h = the hand (FH), m = the thing's matrix (origin in the fist, +y up); lean [forward, to his left] deg
//   <Coffee t at v seed />                  coffee that flew out of a cup t seconds ago (ballistic drops); <CoffeeArc m t /> a thick hanging ribbon of coffee
//   <Splat t p />                           the cup hits the ground: a crown of drops and a stain;  <IceCream m scoop /> , <Scoop p s />, <Ball p r />, <WallCam p pan tilt />
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { sblob, lathe, rbox, geo, lumpy, smoothNormals } from "../../cast/toon";
import { MainStreet, TownLight } from "../ten/town";
import { CoffeeSpill } from "../ten/street";
import { SecCam } from "../inv/storeProps";
import { memo, rng } from "../util";
import { mtx, Toon } from "../vault/props";
import type { Act, FH } from "../../videos/stoptime/act";
import { D2R, FIST, hnd, S, toW } from "../../videos/stoptime/act";
export type V3 = [number, number, number];

export const SunTown: React.FC<{ target: V3; size?: number; sun?: V3; skip?: number[]; keyI?: number }> = ({ target, size = 9, sun, skip = [8], keyI }) => (<><TownLight target={target} shadowSize={size} sun={sun} keyI={keyI} /><MainStreet skipCars={(i) => skip.includes(i)} />
  {/* the underside of the showroom's red cornice lies in one plane with the white fascia (it flickers from below): a thin slat under it */}
  <mesh position={[11, 4.708, -9.045]} material={memo("stop:slat", () => new THREE.MeshStandardMaterial({ color: "#7b2a26", roughness: 0.55 }))}><boxGeometry args={[16.26, 0.012, 0.53]} /></mesh></>);

/** round thing of radius r held upright in a fist at a point p of person space */
export const holdV = (a: Act, side: 1 | -1, p: V3, o: { lean?: [number, number]; yaw?: number; r?: number; pose?: FH["pose"]; k?: number; pole?: V3; s?: number } = {}): { h: FH; m: THREE.Matrix4 } => {
  const [lf, ll] = o.lean ?? [0, 0], r = o.r ?? 0.018, k = o.k ?? 1, e = new THREE.Euler(lf * D2R, 0, -ll * D2R, "YXZ"), y = (o.yaw ?? 0.36) * -side, v = (x: number, q: number, z: number) => new THREE.Vector3(x, q, z).applyEuler(e);
  const dir = v(Math.sin(y) * -1 * -1, 0, Math.cos(y)), palm = v(-side * Math.cos(y), 0, side * Math.sin(y)), up = v(0, 1, 0), s = (o.s ?? 1.2) / k;
  const w: V3 = [p[0] - dir.x * 0.088 * s - palm.x * (0.014 * s + r), p[1] - dir.y * 0.088 * s - palm.y * (0.014 * s + r), p[2] - dir.z * 0.088 * s - palm.z * (0.014 * s + r)];
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...toW(a, p, k)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.rotationY * D2R).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)), new THREE.Vector3(1, 1, 1));
  return { h: hnd(a, side, w, dir.toArray() as V3, palm.toArray() as V3, o.pose ?? FIST, { k, pole: o.pole, s: o.s ?? 1.2 }), m };
};

// ---------------------------------------------------------------- coffee
export const COFFEE = "#94521f", FOAM = "#c98a4e";
const G9 = 9.81;
const drop = (r: number) => sblob(r, r, r, 2, 0.08, 4, 18);
/** one hanging drop with a light spot; st = stretch along d */
export const Drop: React.FC<{ p: V3; r: number; d?: V3; st?: number; color?: string; squash?: number }> = ({ p, r, d = [0, 1, 0], st = 1.15, color = COFFEE }) => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()), m = new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(r / 0.02 / Math.sqrt(st), (r / 0.02) * st, r / 0.02 / Math.sqrt(st)));
  return (<><Toon geo={drop(0.02)} color={color} matrix={m} hull={0.55} seed={11} />{r > 0.009 ? <mesh position={[p[0], p[1], p[2]]} layers={NOINK} material={memo("stop:shine", () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, uniforms: {}, vertexShader: "varying vec2 q; void main(){ q = position.xy; vec4 m = modelViewMatrix * vec4(0.0,0.0,0.0,1.0); float s = length(modelMatrix[0].xyz); m.xyz += vec3(position.xy * s * 0.30 + vec2(-0.34, 0.36) * s, s * 1.05); gl_Position = projectionMatrix * m; }", fragmentShader: "varying vec2 q; void main(){ float a = 1.0 - smoothstep(0.7, 1.0, length(q)); gl_FragColor = vec4(vec3(1.0, 0.93, 0.84), a * 0.95); }" }))} geometry={memo("stop:shineG", () => new THREE.PlaneGeometry(2, 2))} scale={r} renderOrder={6} /> : null}</>);
};
/** drops that left `at` t seconds ago with a mean velocity v (m/s); they stop at the ground gy */
export const Coffee: React.FC<{ t: number; at: V3; v?: V3; n?: number; seed?: number; spread?: number; gy?: number; size?: number }> = ({ t, at, v = [0, 1.6, 0], n = 14, seed = 3, spread = 1, gy = 0, size = 1 }) => {
  if (t <= 0) return null; const r = rng(seed);
  return <>{Array.from({ length: n }, (_, i) => {
    const a = r() * 6.283, sp = (0.25 + 0.75 * r()) * spread, vx = v[0] + Math.cos(a) * sp, vy = v[1] * (0.5 + 0.9 * r()), vz = v[2] + Math.sin(a) * sp, s = (0.008 + 0.017 * r() ** 2) * size, y = at[1] + vy * t - (G9 / 2) * t * t;
    if (y < gy + 0.005) return null;
    return <Drop key={i} p={[at[0] + vx * t, y, at[2] + vz * t]} r={s} d={[vx, vy - G9 * t, vz]} st={1.35} />;
  })}</>;
};
/** the hanging ribbon: a lumpy tube through points (local to m), thick at u = 0, thin at the end */
export const CoffeeArc: React.FC<{ id: string; pts: V3[]; r0: number; r1: number; m?: THREE.Matrix4; color?: string }> = ({ id, pts, r0, r1, m = new THREE.Matrix4(), color = COFFEE }) => {
  const g = geo(`stopArc:${id}`, () => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), N = 70, K = 16, t = new THREE.TubeGeometry(c, N, 1, K, false), p = t.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= N; i++) { const u = i / N, o = c.getPointAt(u), ends = Math.sqrt(Math.max(0, Math.min(1, u / 0.05))) * Math.sqrt(Math.max(0, Math.min(1, (1 - u) / 0.09))), r = (r0 + (r1 - r0) * u) * (1 + 0.34 * S(u * 19 + 1) + 0.2 * S(u * 41)) * ends; for (let j = 0; j <= K; j++) { const q = i * (K + 1) + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * r, o.y + (p.getY(q) - o.y) * r, o.z + (p.getZ(q) - o.z) * r); } }
    return smoothNormals(t);
  });
  return <Toon geo={g} color={color} matrix={m} hull={0.75} seed={12} />;
};
/** the cup bursts on the ground t seconds ago */
export const Splat: React.FC<{ t: number; p: V3 }> = ({ t, p }) => {
  if (t <= 0) return null; const r = rng(17);
  return (<><CoffeeSpill position={p} grow={2.3 * (1 - Math.exp(-t * 7))} />{Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.283 + r() * 0.3, h = 0.7 + r() * 1.0, vy = 1.7 + r() * 1.7, y = p[1] + 0.02 + vy * t - (G9 / 2) * t * t, s = 0.012 + 0.014 * r(); return y < p[1] ? null : <Drop key={i} p={[p[0] + Math.cos(a) * h * t, y, p[2] + Math.sin(a) * h * t]} r={s} d={[Math.cos(a) * h, vy - G9 * t, Math.sin(a) * h]} st={1.5} />; })}</>);
};

// ---------------------------------------------------------------- ice cream, ball
export const ICE = "#ff9ec4";
const coneG = () => lathe("stopCone", [[0.002, -0.16], [0.012, -0.15], [0.037, 0], [0.039, 0.006], [0.03, 0.008]], 1, 1, 24, 0, 2);
export const Scoop: React.FC<{ p: V3; s?: [number, number]; r?: number }> = ({ p, s = [1, 1], r = 0.05 }) => <Toon geo={sblob(r, r * 0.92, r, 2.2, 0.09, 7)} color={ICE} matrix={mtx(p, [0, 0, 0], [s[0], s[1], s[0]])} hull={0.7} seed={21} />;
/** origin = the middle of the cone (in the fist) */
export const IceCream: React.FC<{ m: THREE.Matrix4; scoop?: boolean }> = ({ m, scoop = true }) => (<><Toon geo={coneG()} color="#dc9a4a" matrix={m.clone().multiply(mtx([0, 0.075, 0]))} hull={0.65} seed={20} />{scoop ? <Toon geo={sblob(0.05, 0.046, 0.05, 2.2, 0.09, 7)} color={ICE} matrix={m.clone().multiply(mtx([0, 0.115, 0]))} hull={0.7} seed={21} /> : null}</>);
export const Ball: React.FC<{ p: V3; r?: number; rot?: V3 }> = ({ p, r = 0.13, rot = [0, 0, 0] }) => { const m = mtx(p, rot); return (<><Toon geo={sblob(r, r, r, 2, 0.015, 5, 32)} color="#ee2b25" matrix={m} seed={41} /><Toon geo={geo(`stopBand${r}`, () => { const g = new THREE.TorusGeometry(r * 0.985, r * 0.09, 10, 48); g.scale(1, 1, 1.5); return lumpy(g, 0, 1, 1); })} color="#fdf7ea" matrix={m} hull={0} seed={42} shadows={false} /></>); };

// ---------------------------------------------------------------- the security camera on a wall bracket (wall faces +z at z = p[2] - 0.34)
export const WallCam: React.FC<{ p: V3; pan: number; tilt: number; on?: boolean }> = ({ p, pan, tilt, on = true }) => (<>
  <Toon geo={rbox(0.09, 0.07, 0.36, 0.02)} color="#e8ebef" matrix={mtx([p[0], p[1] + 0.19, p[2] - 0.17])} seed={51} /><Toon geo={rbox(0.22, 0.26, 0.05, 0.02)} color="#d3d8de" matrix={mtx([p[0], p[1] + 0.17, p[2] - 0.33])} seed={52} />
  <SecCam pos={[p[0], p[1], p[2]]} pan={pan} tilt={tilt} scale={1.75} led={false} />
  <group position={p} rotation={[0, pan * D2R, 0]}><group rotation={[-tilt * D2R, 0, 0]}><mesh position={[0.062, 0.043, 0.252]} layers={NOINK} material={memo(`stop:led${on}`, () => new THREE.MeshBasicMaterial({ color: on ? new THREE.Color(1.9, 0.03, 0.02) : "#3a0c0c" }))}><sphereGeometry args={[0.021, 16, 12]} /></mesh></group></group>
</>);
