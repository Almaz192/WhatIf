// What If 14 (agent A), the hook: a sunny race track with a tyre wall and an open red and white racing kart.
// WORLD: the straight runs along z (x -5 .. 5) and ends in a corner at z -12 .. -3; a kerb at z -3 .. -2.5, gravel, the TYRE WALL along x at z = 0; the camera stands behind the wall and looks at -z.
// <Kart> is built in its own frame: origin on the ground under the seat, the nose looks along +z; everything passed as children rides with it.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { rbox, ring, sblob, taper, tubePath, geo, smoothNormals } from "../../cast/toon";
import { Parts, PartsB, box } from "../death/kitB";
import { std } from "../ten/motelKit";
import { memo } from "../util";
import { Inst, V3, clamp01, rng, setInst, setInstColor } from "../usb/kitB";
import { StreetRig } from "../sleep/streetSky";
import { Blob } from "../vault/extras";
import { Toon, mtx } from "../vault/props";
import { BackTrees, Sp, TreeI } from "./a-trees";
import { model } from "./a-stop";

const RED = "#e3322b", WHITE = "#fff7ea", DARK = "#2b2e38";
// ---------------------------------------------------------------- the place
const place = (): Parts => {
  const P: Parts = {};
  box(P, "asphalt", [-60, 60], [-0.1, 0.01], [-13, -3]); box(P, "asphalt", [-5, 5], [-0.1, 0.01], [-160, -13]); box(P, "gravel", [-60, 60], [-0.1, 0.004], [-2.5, 8]);
  for (let i = -60; i < 60; i++) box(P, i % 2 ? "red" : "white", [i * 0.6, i * 0.6 + 0.6], [-0.1, 0.05], [-3, -2.5]);
  for (const s of [-1, 1]) for (let i = 0; i < 120; i++) box(P, i % 2 ? "red" : "white", s > 0 ? [5, 5.5] : [-5.5, -5], [-0.1, 0.05], [-14 - i, -13 - i]);
  // the stands: a big one across the far end, a low one on each side
  for (let r = 0; r < 7; r++) box(P, r % 2 ? "step" : "step2", [-46, 46], [0, 1 + r * 0.85], [-96 - r * 1.1, -94.9 - r * 1.1]);
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) box(P, r % 2 ? "step" : "step2", s > 0 ? [9 + r, 10 + r] : [-10 - r, -9 - r], [0, 0.7 + r * 0.6], [-72, -24]);
  for (const s of [-1, 1]) box(P, "barrier", s > 0 ? [7.6, 7.8] : [-7.8, -7.6], [0, 0.85], [-90, -15]);
  box(P, "roof", [-47, 47], [10.4, 10.8], [-105, -94]);
  return P;
};
const placeMats = () => memo("rew:race:mats", () => ({ asphalt: std("#7d828c", 0.95), gravel: std("#e2c78f", 0.95), red: std(RED, 0.6), white: std("#fffaf0", 0.6), step: std("#c3c9d4", 0.9), step2: std("#aeb6c4", 0.9), barrier: std("#f4f1e6", 0.7), roof: std(RED, 0.6) }) as Record<string, THREE.Material>);
const PEOPLE = ["#f2b632", "#e2504a", "#3f86d0", "#fdf7ea", "#4fae5c", "#ef7fa6", "#8a62c0", "#ff8a3a"], SKIN = ["#f1c6a2", "#c98c5d", "#8a5a3c", "#f6d2b4"];
const crowd = () => memo("rew:race:crowd", () => { const r = rng(77), o: { p: V3; c: string; s: string; ph: number }[] = []; const put = (x: number, y: number, z: number) => { if (r() < 0.9) o.push({ p: [x + (r() - 0.5) * 0.25, y, z], c: PEOPLE[Math.floor(r() * 8)], s: SKIN[Math.floor(r() * 4)], ph: r() * 6.28 }); }; for (let q = 0; q < 7; q++) for (let x = -34; x < 34; x += 0.95) put(x, 1 + q * 0.85, -95.4 - q * 1.1); for (const s of [-1, 1]) for (let q = 0; q < 4; q++) for (let z = -72; z < -24; z += 0.95) put(s * (9.5 + q), 0.7 + q * 0.6, z); return o; });
const bodyG = () => memo("rew:race:body", () => { const g = new THREE.CapsuleGeometry(0.3, 0.5, 4, 10); g.translate(0, 0.5, 0); return g; }), headG = () => memo("rew:race:head", () => { const g = new THREE.SphereGeometry(0.25, 12, 10); g.translate(0, 1.28, 0); return g; });
const plain = () => memo("rew:race:plain", () => std("#ffffff", 0.9)), puffM = () => memo("rew:race:puffM", () => std("#ffffff", 1, 0, { emissive: new THREE.Color("#dfe6ee"), emissiveIntensity: 0.35 }));
const trees = () => memo("rew:race:trees", () => { const r = rng(31), out: TreeI[] = []; for (let i = 0; i < 70; i++) out.push({ x: (r() - 0.5) * 220, y: 0, z: -125 - r() * 70, s: 1.0 + r() * 0.7, sy: 1, yaw: r() * 6, sp: 2 as Sp, far: true, tint: r(), seed: Math.floor(r() * 1e9) }); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) out.push({ x: s * (20 + r() * 8), y: 0, z: -20 - i * 6, s: 0.9 + r() * 0.4, sy: 1, yaw: r() * 6, sp: 2 as Sp, far: i > 4, tint: r(), seed: Math.floor(r() * 1e9) }); return out; });
export const Track: React.FC<{ f: number; target: V3; children?: React.ReactNode }> = ({ f, target, children }) => {
  const c = crowd(), hopY = (ph: number) => 0.22 * Math.max(0, Math.sin(f / 3.2 + ph));
  return (<><StreetRig m={model(0)} target={target} shadow={8} moon={false} stars={0} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, -60]} receiveShadow layers={NOINK} material={memo("rew:race:grass", () => std("#7fb64a", 0.95))}><planeGeometry args={[500, 400]} /></mesh>
    <PartsB id="rew:race:place" build={place} mats={placeMats()} /><BackTrees trees={trees()} id="race" />
    <Inst geo={bodyG()} mat={plain()} count={c.length} fill={(im) => c.forEach((q, i) => { setInst(im, i, [q.p[0], q.p[1] + hopY(q.ph), q.p[2]]); setInstColor(im, i, q.c); })} /><Inst geo={headG()} mat={plain()} count={c.length} fill={(im) => c.forEach((q, i) => { setInst(im, i, [q.p[0], q.p[1] + hopY(q.ph), q.p[2]]); setInstColor(im, i, q.s); })} />
    {children}</>);
};

// ---------------------------------------------------------------- the tyre wall and the cones; t = seconds after the hit (< 0 = whole), hitX = where
const tyreG = () => geo("rew:tyre", () => { const p: THREE.Vector2[] = []; const pr: [number, number][] = [[0.17, -0.09], [0.2, -0.11], [0.27, -0.108], [0.3, -0.08], [0.31, 0], [0.3, 0.08], [0.27, 0.108], [0.2, 0.11], [0.16, 0.09], [0.15, 0], [0.16, -0.09]]; const c = new THREE.CatmullRomCurve3(pr.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal"); c.getPoints(36).forEach((q) => p.push(new THREE.Vector2(q.x, q.y))); const g = new THREE.LatheGeometry(p, 40); g.computeVertexNormals(); return smoothNormals(g); });
const stacks = () => memo("rew:tyres", () => { const r = rng(12), o: { x: number; i: number; v: V3; w: V3; yaw: number; c: string }[] = []; for (let k = -7; k <= 7; k++) for (let i = 0; i < 3; i++) o.push({ x: k * 0.63, i, v: [(r() - 0.5) * 1.2, r(), r()], w: [(r() - 0.5) * 9, (r() - 0.5) * 5, (r() - 0.5) * 9], yaw: r() * 6, c: (k + i + 70) % 2 ? WHITE : RED }); return o; });
export const TyreWall: React.FC<{ t: number; hitX: number }> = ({ t, hitX }) => (<>
  {stacks().map((q, n) => { const dx = q.x - hitX, near = Math.max(0, 1 - Math.abs(dx) / 1.75), T = Math.max(0, t - Math.abs(dx) * 0.035), y0 = 0.11 + q.i * 0.222, on = near > 0 && T > 0, side = q.x < 0.1 ? -1 : 1, mid = Math.abs(q.x) < 0.7;
    // the middle ones slide away low and to the sides, so the face stays clear
    const flyer = q.i === 2 && mid && Math.abs(q.x) > 0.3;
    const v: V3 = flyer ? (q.x > 0 ? [-0.4, 4.3, -2.2] : [-0.05, 4.7, -2.4]) : [side * (mid ? 2.6 : 0.9 + 1.2 * near) + q.v[0] * 0.6, mid ? 0.5 + 0.8 * q.v[1] : (1.6 + 1.2 * q.i + 1.5 * q.v[1]) * (0.35 + 0.65 * near), mid ? 0.1 : 0.2 + 0.5 * q.v[2]], y = Math.max(0.11 + 0.16 * Math.min(1, T * 3) * (q.i % 2), y0 + v[1] * T - 4.9 * T * T), air = Math.min(T, 0.62);
    const m = on ? mtx([q.x + v[0] * T * 0.8, y, v[2] * T], [q.w[0] * air * near, q.yaw, q.w[2] * air * near]) : mtx([q.x, y0, 0.03 * ((n * 7) % 3)], [0, q.yaw, 0]);
    return <React.Fragment key={n}><Toon geo={sblob(0.178, 0.085, 0.178, 9, 0, 58, 24)} color="#08090b" matrix={m} hull={0} gain={0.6} tint={0} seed={58} /><Toon geo={tyreG()} color="#3b404c" matrix={m} hull={0.9} gain={1} tint={0.25} seed={40 + (n % 9)} /><Toon geo={ring(0.309, 0.309, 0.12, 0.012, 0, 57, 2)} color={q.c} matrix={m} hull={0.35} gain={1} tint={0.25} seed={41 + (n % 9)} /></React.Fragment>; })}
</>);
const CONES: [number, number, V3, V3][] = [[-1.0, -1.15, [-1.1, 3.4, 1.0], [5, 1, 7]], [-0.35, -1.0, [-0.6, 4.6, -0.6], [-6, 2, 5]], [1.0, -1.0, [-1.2, 4.2, -0.8], [6, -2, -8]], [1.7, -1.15, [0.9, 2.6, 0.6], [-4, 2, -6]]];
export const Cones: React.FC<{ t: number }> = ({ t }) => (<>{CONES.map(([x, z, v, w], i) => { const T = Math.max(0, t - (i % 2) * 0.03), y = Math.max(T > 0 ? 0.1 : 0, v[1] * T - 4.9 * T * T), a = Math.min(T, 0.8), m = mtx([x + v[0] * T, y, z + v[2] * T], [w[0] * a, w[1] * a, w[2] * a]), on = (p: V3) => m.clone().multiply(mtx(p)); return <React.Fragment key={i}><Toon geo={taper(0.03, 0.135, 0.42, 0, 50, 0.4)} color="#ff7a1f" matrix={on([0, 0.46, 0])} seed={51} gain={1} tint={0.25} /><Toon geo={ring(0.095, 0.095, 0.09, 0.008, 0, 52, 2)} color={WHITE} matrix={on([0, 0.24, 0])} hull={0.3} seed={52} gain={1} tint={0.25} /><Toon geo={rbox(0.34, 0.035, 0.34, 0.012)} color="#ff7a1f" matrix={on([0, 0.02, 0])} seed={53} gain={1} tint={0.25} /></React.Fragment>; })}</>);

// ---------------------------------------------------------------- the kart
export type KartAt = { pos: V3; yaw: number; pitch?: number; roll?: number; spin: number; steer: number };
const wheelG = (w: number) => geo(`rew:kart:wheel${w}`, () => { const pr: [number, number][] = [[0.52, -w * 0.42], [0.7, -w * 0.5], [0.9, -w * 0.48], [0.985, -w * 0.3], [1, 0], [0.985, w * 0.3], [0.9, w * 0.48], [0.7, w * 0.5], [0.52, w * 0.42]]; const g = new THREE.LatheGeometry(new THREE.CatmullRomCurve3(pr.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal").getPoints(28).map((q) => new THREE.Vector2(q.x, q.y)), 40); g.rotateZ(Math.PI / 2); g.computeVertexNormals(); return smoothNormals(g); });
const hubG = (w: number) => geo(`rew:kart:hub${w}`, () => { const g = new THREE.CylinderGeometry(0.56, 0.56, w * 0.7, 28); g.rotateZ(Math.PI / 2); return smoothNormals(g); });
export const WHEEL = { at: [0, 0.665, 0.44] as V3, tilt: -0.42, r: 0.135 };
const rimG = () => geo("rew:kart:rim", () => smoothNormals(new THREE.TorusGeometry(WHEEL.r, 0.017, 12, 40)));
export const Kart: React.FC<{ k: KartAt; children?: React.ReactNode }> = ({ k, children }) => {
  const I = mtx([0, 0, 0]), T = (key: string, g: THREE.BufferGeometry, c: string, p: V3, r: V3 = [0, 0, 0], hull = 1, s: number | V3 = 1) => <Toon key={key} geo={g} color={c} matrix={mtx(p, r, s)} hull={hull} gain={1} tint={0.25} seed={60 + key.length} />;
  const wheel = (s: number, front: boolean) => { const R = front ? 0.245 : 0.31, w = front ? 0.75 : 0.85, m = mtx([s * (front ? 0.74 : 0.78), R, front ? 1.12 : -0.72], [0, front ? k.steer : 0, 0]).multiply(new THREE.Matrix4().makeRotationX(k.spin / R)), sc = new THREE.Matrix4().makeScale(R, R, R); return <React.Fragment key={`${s}${front}`}><Toon geo={wheelG(w)} color={DARK} matrix={m.clone().multiply(sc)} gain={1} tint={0.25} seed={71} /><Toon geo={hubG(w)} color={WHITE} matrix={m.clone().multiply(sc)} hull={0.5} gain={1} tint={0.25} seed={72} />{[0, 1, 2, 3].map((i) => <Toon key={i} geo={rbox(w * R * 0.74, R * 0.2, R * 0.2, 0.01)} color={RED} matrix={m.clone().multiply(new THREE.Matrix4().makeRotationX(i * 1.57)).multiply(mtx([0, R * 0.36, 0]))} hull={0} gain={1} tint={0.25} seed={73} />)}</React.Fragment>; };
  return (<><Blob p={[k.pos[0], 0.055, k.pos[2]]} sx={2.2} sz={3.4} yaw={k.yaw} o={0.6} />
    <group position={k.pos} rotation={[k.pitch ?? 0, k.yaw, k.roll ?? 0]}>
      <group rotation={[0, 0, 0]}>
        {T("tub", rbox(0.78, 0.13, 1.95, 0.05), RED, [0, 0.185, 0.1])}{[-1, 1].map((s) => <React.Fragment key={s}>
          {T(`wall${s}`, rbox(0.1, 0.3, 1.0, 0.045), RED, [s * 0.32, 0.38, 0.12])}{T(`pod${s}x`, rbox(0.32, 0.27, 0.98, 0.1), RED, [s * 0.52, 0.31, -0.02])}{T(`str${s}xx`, rbox(0.115, 0.012, 0.93, 0.005), WHITE, [s * 0.53, 0.447, -0.02], [0, 0, 0], 0.4)}
          {T(`plate${s}xy`, rbox(0.03, 0.17, 0.4, 0.012), RED, [s * 0.69, 0.185, 1.74])}{T(`rp${s}xyz`, rbox(0.03, 0.32, 0.36, 0.012), WHITE, [s * 0.54, 0.9, -1.05])}{T(`rs${s}xyzt`, rbox(0.035, 0.5, 0.09, 0.012), DARK, [s * 0.2, 0.64, -1.03])}
          <Toon geo={tubePath(`rew:kart:arm${s}`, [[s * 0.2, 0.32, 1.02], [s * 0.45, 0.28, 1.08], [s * 0.68, 0.25, 1.12]], 0.02, 10)} color={DARK} matrix={I} hull={0.5} gain={1} tint={0.25} seed={80} /><Toon geo={tubePath(`rew:kart:arm2${s}`, [[s * 0.2, 0.3, 1.26], [s * 0.45, 0.27, 1.2], [s * 0.68, 0.25, 1.13]], 0.017, 10)} color={DARK} matrix={I} hull={0.5} gain={1} tint={0.25} seed={81} /><Toon geo={tubePath(`rew:kart:arm3${s}`, [[s * 0.2, 0.32, -0.7], [s * 0.7, 0.31, -0.72]], 0.035, 8)} color={DARK} matrix={I} hull={0.5} gain={1} tint={0.25} seed={82} />
        </React.Fragment>)}
        {T("cowl", rbox(0.6, 0.31, 0.74, 0.13, 0, 61, 8), RED, [0, 0.42, 0.83], [0.1, 0, 0])}{T("nose1", sblob(0.23, 0.145, 0.52, 2.5, 0, 62, 30), RED, [0, 0.34, 1.36], [0.08, 0, 0])}{T("tip12", sblob(0.15, 0.105, 0.2, 2.4, 0, 63, 24), WHITE, [0, 0.27, 1.77])}{T("stripe", rbox(0.17, 0.02, 0.66, 0.008), WHITE, [0, 0.574, 0.83], [0.1, 0, 0], 0.4)}
        {T("fwing", rbox(1.38, 0.035, 0.3, 0.014), WHITE, [0, 0.13, 1.75])}{T("rwing1", rbox(1.08, 0.045, 0.3, 0.018), RED, [0, 0.98, -1.05], [-0.14, 0, 0])}{T("engine2", rbox(0.5, 0.34, 0.62, 0.12, 0, 64, 8), RED, [0, 0.44, -0.66])}
        {T("seat", rbox(0.52, 0.6, 0.12, 0.055), DARK, [0, 0.56, -0.27], [-0.16, 0, 0])}{T("cushion", rbox(0.5, 0.09, 0.5, 0.04), DARK, [0, 0.27, 0.0])}
        <Toon geo={tubePath("rew:kart:hoop", [[-0.27, 0.5, -0.44], [-0.27, 0.95, -0.43], [-0.17, 1.17, -0.42], [0, 1.22, -0.42], [0.17, 1.17, -0.42], [0.27, 0.95, -0.43], [0.27, 0.5, -0.44]], 0.032, 40)} color={WHITE} matrix={I} gain={1} tint={0.25} seed={83} />
        {(() => { const m = mtx(WHEEL.at, [WHEEL.tilt, 0, 0]).multiply(new THREE.Matrix4().makeRotationZ(k.steer * 1.6)); return <><Toon geo={rimG()} color={DARK} matrix={m} hull={0.7} gain={1} tint={0.25} seed={84} /><Toon geo={rbox(0.25, 0.05, 0.02, 0.008)} color={DARK} matrix={m} hull={0.5} gain={1} tint={0.25} seed={85} /><Toon geo={sblob(0.045, 0.045, 0.02, 2.4, 0, 86, 14)} color="#ffd23a" matrix={m.clone().multiply(mtx([0, 0, -0.012]))} hull={0.5} gain={1} tint={0.25} seed={86} /><Toon geo={tubePath("rew:kart:col", [[0, 0.665, 0.45], [0, 0.55, 0.68]], 0.022, 6)} color={DARK} matrix={I} hull={0.4} gain={1} tint={0.25} seed={87} /></>; })()}
        {wheel(-1, true)}{wheel(1, true)}{wheel(-1, false)}{wheel(1, false)}
        {children}
      </group>
    </group></>);
};
const puffG = () => memo("rew:race:puffG", () => new THREE.IcosahedronGeometry(1, 3));
/** white tyre smoke left behind on the path of the kart (a pure function of the frame, so it runs backwards too) */
export const Smoke: React.FC<{ f: number; path: (f: number) => KartAt; from: number; to: number }> = ({ f, path, from, to }) => {
  const n = Math.max(1, Math.round((to - from) * 2)); return <Inst geo={puffG()} mat={puffM()} count={n} receive fill={(im) => { const r = rng(19); for (let i = 0; i < n; i++) { const b = from + i / 2, age = f - b, a = r(), q = r(), h = r(), k = path(b), s = i % 2 ? 1 : -1, c = Math.cos(k.yaw), sn = Math.sin(k.yaw), lx = s * 0.8, lz = -0.85, u = clamp01(age / 26), R = age <= 0 || u >= 1 ? 0 : (0.1 + 0.42 * Math.sqrt(u)) * (1 - u ** 3) * (0.7 + 0.5 * a); setInst(im, i, [k.pos[0] + lx * c + lz * sn + (a - 0.5) * 0.7, 0.12 + 0.5 * u + 0.3 * h * u, k.pos[2] - lx * sn + lz * c - 0.6 * u + (q - 0.5) * 0.4], [a * 6, q * 6, 0], R); } }} />;
};
/** two dark skid lines behind the kart */
export const Skid: React.FC<{ z: number; x: number; z0: number; x0: number }> = ({ z, x, z0, x0 }) => { const L = Math.hypot(z - z0, x - x0); return L < 0.05 ? null : <group position={[(x + x0) / 2, 0.016, (z + z0) / 2]} rotation={[0, Math.atan2(x - x0, z - z0), 0]}>{[-0.7, 0.75].map((d, i) => <mesh key={i} position={[d, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} receiveShadow material={memo("rew:skid", () => std("#565b65", 0.95))}><planeGeometry args={[0.18, 1]} /></mesh>).map((m, i) => <group key={i} scale={[1, 1, L]}>{m}</group>)}</group>; };
