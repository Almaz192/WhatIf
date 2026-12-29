// What If 19 "Read by Touch" (agent H): the hero's ATTIC room at sunset. Metres, y up, floor y = 0; the camera looks -z, the hero sits behind the desk and faces +z.
//   gable wall z = ST.z0 with the window (low sun, roofs, trees), a stepped bookcase on its left, the bed with a tartan blanket on the right under the slope; two plank slopes meet at the ridge
//   the desk ST.desk is made of two halves: <Desk t/> t = frames since the blow (< 0 = whole); each half (top + side + front panel) turns about its foot until the front panel stands on the floor
//   surfY(x) = height of the broken top (a V, lowest in the middle); halfM(side, t) = matrix of a half, things on it live in the coordinates of the whole desk
// <Study f k color wind .../> = room + light: k 0..1 = a storm of pages is on (the sunset and the lamps dim, the key light comes from the book). Pure functions of the frame, everything built once per page (memo).
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { HDRI, usePBR } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { mixHex } from "../../cast/toon";
import { memo } from "../util";
import { Inst, rng, setInst, V3 } from "../usb/kitB";
import { add, box, canvasTex, clamp01, cyl, glow, lerp, Parts, PartsB, rbox, ss, std, worldUV } from "../death/kitB";
import { mtx } from "../vault/props";
import { Blob } from "../vault/extras";

const TAU = Math.PI * 2, S = Math.sin;
export const ST = {
  x0: -2.1, x1: 2.1, z0: -2.1, z1: 3.9, knee: 1.4, ridge: 3.1,
  win: { x: [0.06, 1.14] as [number, number], y: [0.92, 1.98] as [number, number] },
  desk: { hw: 0.66, H: 0.72, yb: 0.3, z: [-0.02, 0.58] as [number, number], t: 0.036 },
  lamp: [0.5, 0.72, 0.1] as V3,
  /** where the hero sits / stands (person origin on the floor) */
  seat: [0, 0, -0.36] as V3, stand: [0, 0, -0.34] as V3, kneel: [0, 0, -0.37] as V3,
};
const D = ST.desk;
/** ceiling height under the slopes */
export const roofY = (x: number) => ST.ridge - ((ST.ridge - ST.knee) * Math.abs(x)) / ST.x1;

// ================================================================ the broken desk
export const TH = Math.atan(D.yb / D.hw);
/** the angle of the halves t frames after the blow: they fall like a hinge, hit the floor at t = 9, one small bounce */
export const fold = (t: number) => { if (t <= 0) return 0; const u = t / 9; if (u < 1) return TH * u * u * (0.75 + 0.25 * u); const b = (t - 9) / 6; return TH * (1 - (b < 1 ? 0.07 * 4 * b * (1 - b) : 0)); };
/** matrix of a half (side 1 = +x); the foot slides out so that the two broken edges meet in the middle */
export const halfM = (side: 1 | -1, t: number) => { const a = fold(t), d = D.H * S(a) + D.hw * Math.cos(a) - D.hw + (a > 0 ? 0.004 : 0); return new THREE.Matrix4().makeTranslation(side * (D.hw + d), 0, 0).multiply(new THREE.Matrix4().makeRotationZ(side * a)).multiply(new THREE.Matrix4().makeTranslation(-side * D.hw, 0, 0)); };
/** the top of the settled wreck */
export const surfY = (x: number) => D.H * Math.cos(TH) - D.hw * S(TH) + Math.tan(TH) * Math.abs(x);
/** a thing lying on a half: (x, z) of the whole desk, lifted by h, own rotation r */
export const onHalf = (side: 1 | -1, t: number, x: number, z: number, h = 0, r: V3 = [0, 0, 0]) => halfM(side, t).multiply(mtx([x, D.H + h, z], r));
const ZIG: [number, number][] = [[0.012, 0], [-0.03, 0.12], [0.022, 0.2], [-0.012, 0.33], [0.034, 0.45], [-0.026, 0.62], [0.018, 0.74], [-0.02, 0.88], [0.01, 1]];
const tris = (P: Parts, k: string, q: V3[][]) => { const pos: number[] = []; for (const [a, b, c, d] of q) for (const v of [a, b, c, a, c, d]) pos.push(...v); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); add(P, k, worldUV(g, 0.6)); };
/** a plate between a zig-zag edge and a straight one (built by hand: ExtrudeGeometry gives no caps in this three build). edge = [x, v] pairs, X = the straight edge; at(x, v, d) places a point, d = 0 front .. 1 back */
const plate = (P: Parts, k: string, side: 1 | -1, edge: [number, number][], X: number, at: (x: number, v: number, d: number) => V3) => {
  const F: V3[][] = [], R: V3[][] = [], push = (L: V3[][], a: V3, b: V3, c: V3, d: V3) => L.push(side > 0 ? [a, b, c, d] : [d, c, b, a]);
  for (let i = 0; i + 1 < edge.length; i++) { const [xa, va] = edge[i], [xb, vb] = edge[i + 1]; push(F, at(xa, va, 0), at(X, va, 0), at(X, vb, 0), at(xb, vb, 0)); push(F, at(xb, vb, 1), at(X, vb, 1), at(X, va, 1), at(xa, va, 1)); push(R, at(xa, va, 0), at(xb, vb, 0), at(xb, vb, 1), at(xa, va, 1)); push(R, at(X, va, 1), at(X, vb, 1), at(X, vb, 0), at(X, va, 0)); }
  const a = edge[0], b = edge[edge.length - 1]; push(R, at(a[0], a[1], 1), at(X, a[1], 1), at(X, a[1], 0), at(a[0], a[1], 0)); push(R, at(b[0], b[1], 0), at(X, b[1], 0), at(X, b[1], 1), at(b[0], b[1], 1)); tris(P, k, F); tris(P, "raw", R); };
const half = (side: 1 | -1) => (): Parts => {
  const P: Parts = {}, [za, zb] = D.z, X = side * D.hw, { H, t, yb } = D;
  plate(P, "top", side, ZIG, X, (x, v, d) => [x, H - d * t, lerp(zb, za, v)]);
  plate(P, "panel", side, ZIG.map(([x, v]) => [x * 0.9, v]), side * (D.hw - 0.03), (x, v, d) => [x, lerp(yb, H - t + 0.004, v), zb - 0.048 - d * 0.022]);
  box(P, "side", [Math.min(X - side * 0.006, X - side * 0.042), Math.max(X - side * 0.006, X - side * 0.042)], [0, H - t + 0.004], [za + 0.03, zb - 0.03], 0.6);
  return P;
};
/** the raw splinters that stick out of the broken edges */
const spikes = (side: 1 | -1) => (): Parts => { const P: Parts = {}, r = rng(side > 0 ? 5 : 9); for (let i = 0; i < 17; i++) { const z = lerp(D.z[0] + 0.03, D.z[1] - 0.03, (i + 0.5) / 17), l = 0.035 + r() * 0.06, g = new THREE.ConeGeometry(0.006 + r() * 0.006, l, 5); g.rotateZ(side * (Math.PI / 2) + (r() - 0.5) * 0.7); g.translate(-side * (l * 0.25 - 0.01) , D.H - 0.008 - r() * 0.02, z); add(P, "raw", g); } return P; };
const stickerT = () => canvasTex("t19stick", 1024, 512, (g) => {
  g.clearRect(0, 0, 1024, 512); const blob = (c: string, f: () => void) => { g.save(); g.lineJoin = "round"; g.strokeStyle = "#fbf4e2"; g.lineWidth = 34; g.beginPath(); f(); g.closePath(); g.stroke(); g.fillStyle = c; g.fill(); g.restore(); };
  blob("#f0b43c", () => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 44 : 100; g.lineTo(190 + Math.cos(a) * r, 190 + Math.sin(a) * r); } });
  blob("#e2704f", () => { g.moveTo(470, 60); g.lineTo(390, 230); g.lineTo(460, 230); g.lineTo(420, 380); g.lineTo(560, 180); g.lineTo(480, 180); g.lineTo(540, 60); });
  blob("#5fb0a8", () => { g.arc(800, 250, 96, 0, 7); }); g.fillStyle = "#24333a"; g.beginPath(); g.arc(768, 230, 13, 0, 7); g.arc(832, 230, 13, 0, 7); g.fill(); g.strokeStyle = "#24333a"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.arc(800, 262, 40, 0.3, 2.84); g.stroke();
});
const oakT = (k: string, a: string, b: string, seed: number) => canvasTex(`t19oak${k}`, 1024, 1024, (g) => { const r = rng(seed); g.fillStyle = a; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 210; i++) { const y = r() * 1024, h = 2 + r() * 9; g.strokeStyle = mixHex(a, b, 0.2 + r() * 0.6); g.globalAlpha = 0.25 + r() * 0.3; g.lineWidth = h; g.beginPath(); g.moveTo(-10, y); g.bezierCurveTo(300, y + (r() - 0.5) * 60, 700, y + (r() - 0.5) * 60, 1034, y + (r() - 0.5) * 24); g.stroke(); } g.globalAlpha = 1; });

export const Desk: React.FC<{ t?: number }> = ({ t = -1 }) => {
  const M = mats(), sm = memo("t19:stickM", () => new THREE.MeshStandardMaterial({ map: stickerT(), transparent: true, alphaTest: 0.4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  return (<>{([1, -1] as const).map((s) => (<group key={s} matrixAutoUpdate={false} matrix={halfM(s, t)}>
    <PartsB id={`t19desk${s}`} build={half(s)} mats={M} />{t > 0 ? <PartsB id={`t19spk${s}`} build={spikes(s)} mats={M} /> : null}
    {s < 0 ? <mesh position={[-0.33, 0.52, D.z[1] - 0.048 + 0.004]} material={sm} layers={NOINK} receiveShadow geometry={memo("t19:stickG", () => new THREE.PlaneGeometry(0.44, 0.22))} /> : null}
  </group>))}</>);
};

// ---------------------------------------------------------------- the things on the desk: they slide down into the crack
const slide = (t: number, d: number, n = 15) => { const u = clamp01((t - d) / n); return u * u * (3 - 2 * u); };
const LampBody: React.FC<{ matrix: THREE.Matrix4; on: number }> = ({ matrix, on }) => (<group matrixAutoUpdate={false} matrix={matrix}>
  <PartsB id="t19lamp" build={() => { const P: Parts = {}; cyl(P, "lampC", [0, 0, 0], 0.075, 0.07, 0.02, 28); cyl(P, "brass", [0, 0.015, 0], 0.009, 0.009, 0.24, 12, [0, 0, -0.35]); cyl(P, "brass", [0.082, 0.236, 0], 0.009, 0.009, 0.19, 12, [0, 0, 0.95]); const j = new THREE.SphereGeometry(0.016, 14, 10); j.translate(0.082, 0.24, 0); add(P, "brass", j); const h = new THREE.CylinderGeometry(0.028, 0.082, 0.1, 32, 1, true); h.rotateZ(-0.35); h.translate(-0.09, 0.318, 0); add(P, "lampC", h); return P; }} mats={mats()} />
  <mesh position={[-0.105, 0.285, 0]} layers={NOINK} material={memo(`t19:bulb${on > 0.5 ? 1 : 0}`, () => glow("#ffd999", on > 0.5 ? 4 : 0.35))} geometry={memo("t19:bulbG", () => new THREE.SphereGeometry(0.03, 18, 12))} />
</group>);
/** everything on the desk except the book of the shot: t = frames since the blow, `fly` = 0..1 the wind of the storm in the loose sheets */
export const DeskStuff: React.FC<{ t?: number; f: number; lamp?: number; noLamp?: boolean; sheets?: boolean; fly?: number }> = ({ t = -1, f, lamp = 1, noLamp, sheets = true, fly = 0 }) => {
  const M = mats(), u = (d: number, n?: number) => slide(t, d, n), q = u(3, 14), on = t >= 6 ? (t < 20 && Math.floor(t / 2) % 2 ? 1 : 0) : lamp;
  const lm = halfM(1, t).multiply(mtx([lerp(ST.lamp[0], 0.57, q), D.H + 0.0 + 0.055 * u(5, 9), lerp(ST.lamp[2], 0.07, q)], [0, 0.3 * q, 0])).multiply(mtx([0, 0, 0], [0, 0, 1.28 * u(5, 10)]));
  const books: [string, number, number, number, number][] = [["book2", 0.2, 0.034, 0.27, 0.12], ["book0", 0.18, 0.03, 0.25, -0.2], ["book5", 0.165, 0.036, 0.23, 0.25]];
  const mug = u(4, 13), jar = u(2, 15);
  return (<>
    {noLamp ? null : <LampBody matrix={lm} on={on} />}
    {books.map(([k, w, h, l, yaw], i) => { const g = u(3 + i * 1.5, 13 + i * 2), y0 = [0.017, 0.049, 0.082][i] + 0.001 * i, x = lerp(0.47, [0.115, 0.31, 0.4][i], g), z = lerp(0.44, [0.42, 0.47, 0.3][i], g); return <mesh key={k} matrixAutoUpdate={false} matrix={onHalf(1, t, x, z, lerp(y0, h / 2 + 0.002, g) + 0.05 * Math.sin(Math.PI * g), [0, yaw + [0.7, -0.9, 1.7][i] * g, 0])} material={memo(`t19:bk${k}`, () => [M[k], M.paper, M[k], M[k], M.paper, M.paper])} geometry={memo(`t19:bkG${i}`, () => new THREE.BoxGeometry(w, h, l))} castShadow receiveShadow layers={NOINK} />; })}
    <group matrixAutoUpdate={false} matrix={onHalf(-1, t, lerp(-0.5, -0.17, mug), lerp(0.44, 0.47, mug), 0.043 * u(4, 7), [0, 0, 0]).multiply(mtx([0, 0, 0], [0, 0.4, -(Math.PI / 2) * u(4, 7)]))}>
      <PartsB id="t19mug" build={() => { const P: Parts = {}; const g = new THREE.LatheGeometry([[0, 0.002], [0.036, 0.002], [0.04, 0.01], [0.042, 0.092], [0.037, 0.092], [0.035, 0.014], [0, 0.012]].map(([a, b]) => new THREE.Vector2(a, b)), 36); add(P, "mug", g); const h = new THREE.TorusGeometry(0.026, 0.0065, 10, 24); h.translate(-0.05, 0.05, 0); add(P, "mug", h); return P; }} mats={M} /></group>
    {/* the pencil jar tips over, the pencils roll into the crack */}
    <group matrixAutoUpdate={false} matrix={onHalf(-1, t, lerp(-0.54, -0.3, jar), lerp(0.12, 0.1, jar), 0.037 * u(3, 7)).multiply(mtx([0, 0, 0], [0, 0, -(Math.PI / 2) * u(3, 7)]))}><mesh position={[0, 0.05, 0]} material={M.jar} layers={NOINK} castShadow receiveShadow geometry={memo("t19:jarG", () => new THREE.CylinderGeometry(0.036, 0.034, 0.1, 28, 1, true))} /><mesh position={[0, 0.004, 0]} material={M.jar} layers={NOINK} geometry={memo("t19:jarB", () => new THREE.CylinderGeometry(0.0335, 0.0335, 0.006, 28))} /></group>
    {["book2", "book0", "book1", "book4", "book5"].map((k, i) => { const g = u(4 + i * 0.7, 12 + i * 2), up = 1 - u(3 + i * 0.4, 6), r = TAU * i / 5, X0 = -0.54 + 0.014 * Math.cos(r), Z0 = 0.12 + 0.014 * S(r), X1 = [-0.085, -0.13, -0.2, -0.105, -0.26][i], Z1 = [0.12, 0.3, 0.22, 0.4, 0.34][i];
      return <group key={k + i} matrixAutoUpdate={false} matrix={onHalf(-1, t, lerp(X0, X1, g), lerp(Z0, Z1, g), lerp(0.007, 0.09, up) + 0.03 * Math.sin(Math.PI * g), [0, (0.9 + i * 0.75) * g, 0]).multiply(mtx([0, 0, 0], [lerp(Math.PI / 2, 0.16 * S(r), up), 0, lerp(0, -0.16 * Math.cos(r), up)]))}><Pencil color={(M[k] as THREE.MeshStandardMaterial)} /></group>; })}
    {sheets ? [0, 1, 2].map((i) => { const s = (i === 1 ? -1 : 1) as 1 | -1, g = u(2 + i, 16), x = [0.25, -0.33, 0.3][i], z = [0.1, 0.33, 0.27][i], w = fly * (0.5 + 0.5 * S(f / (3.1 + i) + i * 2)); return <mesh key={i} matrixAutoUpdate={false} matrix={onHalf(s, t, lerp(x, s * (0.13 + 0.05 * i), g), z, 0.0025 + 0.0022 * i + 0.012 * w, [0, [0.2, -0.35, 0.6][i] + 1.1 * g * s, 0.09 * w * -s])} material={memo("t19:looseM", () => new THREE.MeshStandardMaterial({ map: formulaT(1), roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }))} geometry={memo("t19:looseG", () => { const p = new THREE.PlaneGeometry(0.15, 0.21, 8, 1); const a = p.attributes.position as THREE.BufferAttribute; for (let j = 0; j < a.count; j++) a.setZ(j, 0.0012 + 0.006 * (a.getX(j) / 0.075) ** 4); p.rotateX(-Math.PI / 2); p.rotateY(Math.PI); p.computeVertexNormals(); return p; })} receiveShadow layers={NOINK} />; }) : null}
  </>);
};
/** a pencil standing on its point end at the origin, along +y (0.17 m) */
export const Pencil: React.FC<{ color: THREE.Material; len?: number }> = ({ color, len = 0.17 }) => (<><mesh position={[0, len / 2 + 0.012, 0]} material={color} castShadow layers={NOINK} geometry={memo(`t19:penG${len}`, () => new THREE.CylinderGeometry(0.0052, 0.0052, len - 0.02, 8))} /><mesh position={[0, 0.011, 0]} rotation={[Math.PI, 0, 0]} material={mats().raw} layers={NOINK} geometry={memo("t19:penT", () => new THREE.ConeGeometry(0.0052, 0.022, 8))} /><mesh position={[0, len + 0.006, 0]} material={mats().pink} layers={NOINK} geometry={memo("t19:penE", () => new THREE.CylinderGeometry(0.0056, 0.0056, 0.016, 10))} /></>);

// ---------------------------------------------------------------- chips and dust of the blow
const CH = 64;
export const Chips: React.FC<{ t: number }> = ({ t }) => { if (t < 0) return null; return <Inst key={`c${t}`} geo={memo("t19:chipG", () => new THREE.BoxGeometry(1, 1, 1))} mat={mats().raw} count={CH} cast fill={(im) => { const r = rng(41); for (let i = 0; i < CH; i++) {
  const z0 = lerp(0.02, 0.55, r()), vx = (r() - 0.5) * 3.4, vz = (r() - 0.35) * 2.0, vy = 1.4 + r() * 2.8, a = r() * 6, b = r() * 6, w = 6 + r() * 16, big = i % 6 === 0 ? 2.2 : 1, sz: V3 = [0.02 * big * (0.6 + r()), 0.005 + 0.003 * r(), 0.007 + 0.006 * r()];
  const at = (s: number): V3 => [vx * s, D.H + vy * s - 4.9 * s * s, z0 + vz * s]; let s = t / 30, lo = 0; const land = (p: V3) => (Math.abs(p[0]) < 0.58 && p[2] > D.z[0] && p[2] < D.z[1] ? surfY(p[0]) : 0) + 0.006;
  let p = at(s); if (vy - 9.8 * s < 0 && p[1] < land(p)) { lo = 0; let hi = s; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2, q = at(m); if (vy - 9.8 * m < 0 && q[1] < land(q)) hi = m; else lo = m; } s = lo; p = at(s); p[1] = land(p); }
  const rest = s < t / 30 - 1e-4, on = rest && p[1] > 0.05; setInst(im, i, p, rest ? [0, b, on ? Math.sign(p[0]) * TH : 0] : [a + w * s, b, w * s * 0.7], sz); } }} />; };
const puffT = () => canvasTex("t19puff", 256, 256, (g) => { g.clearRect(0, 0, 256, 256); const r = rng(3); for (let i = 0; i < 26; i++) { const x = 128 + (r() - 0.5) * 120, y = 128 + (r() - 0.5) * 120, R = 26 + r() * 40, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, "rgba(255,240,214,.17)"); q.addColorStop(1, "rgba(255,240,214,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } });
export const Dust: React.FC<{ t: number }> = ({ t }) => { if (t < 1 || t > 60) return null; const r = rng(12), s = t / 30; return (<>{Array.from({ length: 16 }, (_, i) => { const a = r() * TAU, v = 0.35 + r() * 0.6, y0 = i % 2 ? 0.08 : 0.5, e = 1 - Math.exp(-s * 3.2), x = Math.cos(a) * v * e * 1.1, z = 0.32 + S(a) * v * e * 0.7, k = 0.22 + 0.7 * e * (0.6 + 0.6 * r()), o = 0.5 * ss(0, 4, t) * (1 - ss(8 + 10 * r(), 40, t)); return <sprite key={i} position={[x, y0 + 0.25 * e * r() + 0.05, z]} scale={[k, k, 1]} layers={NOINK} renderOrder={6} material={dustM(i, o, r() * 6 + s * 0.6)} />; })}</>); };
const dustM = (i: number, o: number, rot: number) => { const m = memo(`t19:dust${i}`, () => new THREE.SpriteMaterial({ map: puffT(), transparent: true, depthWrite: false, color: "#d9cfc4" })); m.opacity = o; m.rotation = rot; return m; };

// ================================================================ painted pictures
/** a sheet full of formulas, edge to edge; n = the version */
export const formulaT = (n: number) => canvasTex(`t19formula${n}`, 1024, 1448, (g) => {
  g.fillStyle = "#fbf5e4"; g.fillRect(0, 0, 1024, 1448); g.strokeStyle = "rgba(90,140,190,.32)"; g.lineWidth = 2; for (let i = 1; i < 27; i++) { g.beginPath(); g.moveTo(0, i * 54); g.lineTo(1024, i * 54); g.stroke(); } for (let i = 1; i < 19; i++) { g.beginPath(); g.moveTo(i * 54, 0); g.lineTo(i * 54, 1448); g.stroke(); }
  const r = rng(30 + n), F = ["a² + b² = c²", "x = −b ± √(b² − 4ac)", "sin²x + cos²x = 1", "∫ x² dx = x³/3 + C", "S = πr²", "f′(x) = 2x + 7", "(a+b)² = a² + 2ab + b²", "log₂ 64 = 6", "V = ⁴⁄₃πr³", "Σ n = n(n+1)/2", "tan α = a/b", "e^iπ + 1 = 0", "y = kx + m", "√2 ≈ 1.41421", "lim 1/n = 0"];
  let k = Math.floor(r() * 9); for (let y = 66; y < 1420; y += 74) { let x = 26 + r() * 20; g.save(); while (x < 930) { const s = F[k++ % F.length], z = 50 + Math.floor(r() * 12); g.font = `600 ${z}px "Segoe Print", "Comic Sans MS", cursive`; g.fillStyle = k % 7 === 3 ? "#b23a2c" : "#23304f"; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.035); g.fillText(s, 0, 0); if (k % 5 === 1) { g.strokeStyle = "#b23a2c"; g.lineWidth = 5; g.beginPath(); g.moveTo(-4, 14); g.lineTo(g.measureText(s).width, 11); g.stroke(); } const w = g.measureText(s).width; g.restore(); x += w + 44; } g.restore(); }
});
const plankT = () => canvasTex("t19plank", 1024, 1024, (g) => { const r = rng(8); for (let i = 0; i < 8; i++) { const c = mixHex("#d8b98a", "#b98f5e", r() * 0.7); g.fillStyle = c; g.fillRect(0, i * 128, 1024, 128); for (let j = 0; j < 9; j++) { g.strokeStyle = "rgba(110,66,30,.16)"; g.lineWidth = 3 + r() * 4; const y = i * 128 + 10 + r() * 108; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(340, y + 8, 680, y - 8, 1024, y); g.stroke(); } g.fillStyle = "rgba(60,32,14,.6)"; g.fillRect(0, i * 128, 1024, 6); if (r() > 0.4) { g.fillStyle = "rgba(100,56,26,.5)"; g.beginPath(); g.ellipse(r() * 1024, i * 128 + 64, 15, 10, 0, 0, 7); g.fill(); } } });
const tartanT = () => canvasTex("t19tartan", 512, 512, (g) => { g.fillStyle = "#a63f33"; g.fillRect(0, 0, 512, 512); for (const [p, w, c] of [[60, 92, "rgba(28,58,66,.62)"], [316, 92, "rgba(28,58,66,.62)"], [226, 16, "rgba(246,214,140,.8)"], [482, 16, "rgba(246,214,140,.8)"], [98, 12, "rgba(246,232,200,.55)"], [354, 12, "rgba(246,232,200,.55)"]] as [number, number, string][]) { g.fillStyle = c; g.fillRect(p, 0, w, 512); g.fillRect(0, p, 512, w); } const r = rng(6); for (let i = 0; i < 5000; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; g.fillRect(r() * 512, r() * 512, 3, 3); } }, [1, 1]);
const rugT = () => canvasTex("t19rug", 1024, 1024, (g) => { const c = ["#2b4a68", "#d8cba8", "#4a7f8c", "#2b4a68", "#d3a24e", "#4a7f8c", "#e6dcc0"]; g.clearRect(0, 0, 1024, 1024); c.forEach((x, i) => { g.fillStyle = x; g.beginPath(); g.arc(512, 512, 508 - i * 70, 0, 7); g.fill(); }); const r = rng(7); for (let i = 0; i < 16000; i++) { const a = r() * TAU, d = r() * 500; g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.1)"; g.fillRect(512 + Math.cos(a) * d, 512 + S(a) * d, 4, 3); } });
/** poster 1: a whale carries a lighthouse through the clouds; poster 2: a fox on a bicycle in front of a big sun (our own drawings, no letters) */
const whaleT = () => canvasTex("t19whale", 600, 840, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 840); q.addColorStop(0, "#1f4a5c"); q.addColorStop(0.6, "#e39a5c"); q.addColorStop(1, "#f6d79a"); g.fillStyle = q; g.fillRect(0, 0, 600, 840); g.fillStyle = "#f7e3b4"; for (const [x, y, s] of [[110, 610, 70], [210, 640, 90], [360, 655, 100], [500, 620, 80], [60, 200, 34], [110, 190, 44], [480, 130, 40], [430, 145, 30]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } g.fillRect(0, 640, 600, 200);
  g.fillStyle = "#23394f"; g.beginPath(); g.moveTo(70, 440); g.bezierCurveTo(90, 330, 330, 320, 430, 410); g.bezierCurveTo(480, 440, 500, 400, 500, 350); g.bezierCurveTo(530, 370, 560, 360, 575, 340); g.bezierCurveTo(580, 430, 520, 520, 400, 545); g.bezierCurveTo(250, 570, 90, 560, 70, 440); g.fill(); g.fillStyle = "#e9d9b4"; g.beginPath(); g.moveTo(80, 478); g.bezierCurveTo(150, 520, 300, 525, 380, 545); g.bezierCurveTo(250, 570, 100, 555, 80, 478); g.fill(); g.fillStyle = "#fbf4e2"; g.beginPath(); g.arc(150, 430, 13, 0, 7); g.fill(); g.fillStyle = "#101820"; g.beginPath(); g.arc(148, 432, 7, 0, 7); g.fill();
  g.fillStyle = "#fbf4e2"; g.beginPath(); g.moveTo(222, 345); g.lineTo(238, 200); g.lineTo(292, 200); g.lineTo(308, 345); g.fill(); g.fillStyle = "#c9462f"; g.fillRect(232, 242, 66, 32); g.fillRect(226, 304, 78, 32); g.beginPath(); g.moveTo(228, 164); g.lineTo(265, 122); g.lineTo(302, 164); g.fill(); g.fillStyle = "#ffd873"; g.fillRect(242, 164, 46, 36); g.fillStyle = "rgba(255,226,140,.35)"; g.beginPath(); g.moveTo(288, 182); g.lineTo(600, 90); g.lineTo(600, 250); g.fill();
});
const foxT = () => canvasTex("t19fox", 600, 760, (g) => { g.fillStyle = "#2f6f6a"; g.fillRect(0, 0, 600, 760); g.fillStyle = "#f3b545"; g.beginPath(); g.arc(300, 330, 220, 0, 7); g.fill(); g.fillStyle = "#1d3f45"; g.fillRect(0, 620, 600, 140); g.strokeStyle = "#1d2a33"; g.lineWidth = 14; for (const x of [180, 420]) { g.beginPath(); g.arc(x, 560, 74, 0, 7); g.stroke(); } g.lineWidth = 12; g.beginPath(); g.moveTo(180, 560); g.lineTo(250, 440); g.lineTo(390, 440); g.lineTo(300, 560); g.closePath(); g.moveTo(390, 440); g.lineTo(420, 560); g.moveTo(390, 440); g.lineTo(380, 390); g.lineTo(420, 380); g.stroke(); g.fillStyle = "#d9582b"; g.beginPath(); g.ellipse(270, 350, 52, 90, 0.35, 0, 7); g.fill(); g.beginPath(); g.moveTo(230, 420); g.bezierCurveTo(90, 440, 70, 330, 120, 270); g.bezierCurveTo(140, 340, 190, 370, 240, 370); g.fill(); g.beginPath(); g.moveTo(250, 200); g.lineTo(262, 130); g.lineTo(310, 176); g.lineTo(362, 140); g.lineTo(366, 214); g.lineTo(420, 260); g.lineTo(320, 292); g.closePath(); g.fill(); g.fillStyle = "#fbf0d8"; g.beginPath(); g.moveTo(420, 260); g.lineTo(330, 250); g.lineTo(320, 292); g.fill(); g.fillStyle = "#1d1a1a"; g.beginPath(); g.arc(330, 222, 9, 0, 7); g.arc(420, 260, 10, 0, 7); g.fill(); g.strokeStyle = "#d9582b"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(300, 330); g.lineTo(400, 384); g.moveTo(280, 420); g.lineTo(330, 490); g.lineTo(300, 555); g.stroke(); });
/** the evening outside: k 0 = sky with clouds, 1 = hills and roofs, 2 = the near tree */
const outT = (k: number) => canvasTex(`t19out${k}`, 2048, 1024, (g) => {
  const r = rng(50 + k); g.clearRect(0, 0, 2048, 1024);
  if (k === 0) { const q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, "#4d5f9a"); q.addColorStop(0.34, "#c9788a"); q.addColorStop(0.6, "#ff9a52"); q.addColorStop(0.8, "#ffd07a"); q.addColorStop(1, "#ffe6a8"); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024); for (let i = 0; i < 15; i++) { const x = r() * 2048, y = 120 + r() * 470, w = 200 + r() * 420; g.fillStyle = y < 330 ? "rgba(255,170,150,.5)" : "rgba(255,226,160,.6)"; for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(x + (j - 3) * w * 0.13, y + (r() - 0.5) * 14, w * 0.17, 9 + r() * 13, 0, 0, 7); g.fill(); } } }
  else if (k === 1) { g.fillStyle = "#b8606a"; g.beginPath(); g.moveTo(0, 1024); for (let x = 0; x <= 2048; x += 32) g.lineTo(x, 330 + 60 * S(x / 260) + 34 * S(x / 97 + 2)); g.lineTo(2048, 1024); g.fill(); for (let row = 0; row < 3; row++) { let x = -60 + row * 40; while (x < 2048) { const w = 150 + r() * 130, h = 90 + r() * 70, y = 520 + row * 150; const wall = ["#8a4a52", "#6e3d4e", "#4c2f44"][row], roof = ["#6e3a48", "#52303f", "#372436"][row]; g.fillStyle = wall; g.fillRect(x, y, w, 400); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + w / 2, y - h); g.lineTo(x + w + 14, y); g.fill(); if (r() > 0.4) g.fillRect(x + w * 0.7, y - h * 0.9, 20, h * 0.6); for (let i = 0; i < 3; i++) if (r() > 0.35) { g.fillStyle = "#ffd68a"; g.fillRect(x + 22 + i * (w / 3.4), y + 30, 24, 34); } x += w + 26 + r() * 40; } } }
  else { g.strokeStyle = "#2c1c2c"; g.lineCap = "round"; const br = (x: number, y: number, a: number, l: number, w: number, d: number) => { const X = x + Math.cos(a) * l, Y = y + S(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (d > 0) for (let i = 0; i < 3; i++) br(X, Y, a + (r() - 0.5) * 1.5, l * (0.62 + r() * 0.2), w * 0.62, d - 1); else { g.fillStyle = r() > 0.5 ? "#7a3a2c" : "#a5502e"; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(X + (r() - 0.5) * 44, Y + (r() - 0.5) * 36, 11, 6, r() * 3, 0, 7); g.fill(); } } }; br(1780, 1040, -1.75, 270, 46, 4); }
});

// ================================================================ the fixed parts
const at = (P: Parts, k: string, g: THREE.BufferGeometry, m: THREE.Matrix4) => { g.applyMatrix4(m); add(P, k, g); };
const build = (): Parts => {
  const P: Parts = {}, { x0, x1, z0, z1, knee, ridge, win: w } = ST, [wa, wb] = w.x, [ya, yb] = w.y, W = 0.14;
  box(P, "floor", [x0, x1], [-0.1, 0], [z0, z1], 1.3);
  for (const s of [-1, 1]) box(P, "wall", [Math.min(s * x1, s * (x1 + W)), Math.max(s * x1, s * (x1 + W))], [-0.02, knee + 0.05], [z0 - W, z1], 1.6);
  // the gable wall: one piece with the window hole
  { const q = (a: number, b: number, lo: number, ha: number, hb: number): V3[] => [[a, lo, z0], [b, lo, z0], [b, hb, z0], [a, ha, z0]], R = (x: number) => roofY(x) + 0.05; tris(P, "gable", [q(x0, 0, -0.05, R(x0), R(0)), q(0, wa, -0.05, R(0), R(wa)), q(wa, wb, -0.05, ya, ya), q(wa, wb, yb, R(wa), R(wb)), q(wb, x1, -0.05, R(wb), R(x1))]); }
  // the slopes: planks along z, rafters, the ridge beam
  const L = Math.hypot(x1, ridge - knee), A = Math.atan2(ridge - knee, x1);
  for (const s of [-1, 1]) { const m = mtx([(s * x1) / 2, (ridge + knee) / 2, (z0 + z1) / 2], [0, 0, -s * A]); const g = new THREE.BoxGeometry(L + 0.1, 0.06, z1 - z0 + 0.2); g.translate(0, 0.03, 0); const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 1.4, p.getX(i) / 1.2); at(P, "plank", g, m);
    for (const z of [-1.55, -0.45, 0.65, 1.75, 2.85]) { const b = new THREE.BoxGeometry(L - 0.02, 0.13, 0.09); b.translate(0, -0.055, 0); at(P, "rafter", worldUV(b, 0.8), mtx([(s * x1) / 2, (ridge + knee) / 2, z], [0, 0, -s * A])); } }
  rbox(P, "rafter", [0, ridge - 0.12, (z0 + z1) / 2], [0.13, 0.17, z1 - z0], 0.01);
  // skirting
  box(P, "trim", [x0 + 0.02, x1 - 0.02], [-0.01, 0.11], [z0 - 0.02, z0 + 0.02]); for (const s of [-1, 1]) box(P, "trim", [Math.min(s * (x1 + 0.01), s * (x1 - 0.022)), Math.max(s * (x1 + 0.01), s * (x1 - 0.022))], [-0.01, 0.112], [z0 + 0.03, z1]);
  // the window: a deep sill, a frame, one cross
  box(P, "trim", [wa - 0.12, wb + 0.1], [ya - 0.06, ya + 0.005], [z0 - W - 0.01, z0 + 0.15]); box(P, "trim", [wa - 0.085, wb + 0.085], [yb - 0.006, yb + 0.08], [z0 - W - 0.012, z0 + 0.028]); for (const [a, b] of [[wa - 0.08, wa + 0.006], [wb - 0.006, wb + 0.08]]) box(P, "trim", [a, b], [ya, yb], [z0 - W - 0.011, z0 + 0.026]);
  const wm = (wa + wb) / 2, ym = 1.56; box(P, "trim", [wm - 0.02, wm + 0.02], [ya, yb], [z0 - 0.09, z0 - 0.05]); box(P, "trim", [wa, wb], [ym - 0.018, ym + 0.018], [z0 - 0.085, z0 - 0.055]);
  cyl(P, "pot", [0.98, ya + 0.004, z0 + 0.06], 0.045, 0.058, 0.085, 22); { const g = new THREE.SphereGeometry(0.046, 16, 12); g.scale(0.9, 1.7, 0.9); g.translate(0.98, ya + 0.16, z0 + 0.06); add(P, "leaf", g); }
  // under the window: a long chest with a cushion
  rbox(P, "chest", [0.6, 0.215, z0 + 0.24], [1.12, 0.43, 0.42], 0.02); box(P, "raw", [0.05, 1.15], [0.426, 0.45], [z0 + 0.02, z0 + 0.46]); rbox(P, "cush", [0.6, 0.485, z0 + 0.25], [1.04, 0.075, 0.38], 0.035); for (const x of [0.35, 0.85]) cyl(P, "brass", [x, 0.29, z0 + 0.445], 0.014, 0.014, 0.022, 14, [Math.PI / 2, 0, 0]);
  // the stepped bookcase
  { const r = rng(23), cols: [number, number, number][] = [[-1.72, -1.23, 1.38], [-1.23, -0.71, 1.74], [-0.71, -0.19, 2.1]], zb = z0 + 0.3;
    for (const [a, b, h] of cols) { box(P, "shelf", [a, a + 0.03], [0, h], [z0 + 0.004, zb], 0.8); box(P, "shelf", [b - 0.03, b - 0.003], [0, h], [z0 + 0.004, zb - 0.004], 0.8); box(P, "back", [a + 0.02, b - 0.02], [0.02, h - 0.01], [z0 + 0.006, z0 + 0.02]); const n = Math.round(h / 0.35); for (let i = 0; i <= n; i++) { const y = 0.05 + ((h - 0.05) * i) / n; box(P, "shelf", [a + 0.004, b - 0.007], [y - 0.028, y], [z0 + 0.008, zb - 0.008], 0.8); if (i === n) break; const gap = (h - 0.05) / n - 0.03; let x = a + 0.036; const kind = r();
      if (kind < 0.16) { const g = new THREE.SphereGeometry(0.07, 20, 14); g.translate(a + 0.14, y + 0.068, z0 + 0.17); add(P, "ball", g); x = a + 0.24; }
      while (x < b - 0.09) { const ww = 0.026 + r() * 0.034, hh = gap * (0.66 + r() * 0.28), c = Math.floor(r() * 7), d = zb - 0.03 - r() * 0.035; if (r() < 0.08) { x += 0.05; continue; } box(P, `book${c}`, [x, x + ww], [y - 0.002, y + hh], [z0 + 0.05, d]); if (ww > 0.036) { const bc = c === 3 ? "book0" : "book3"; box(P, bc, [x + 0.005, x + ww - 0.005], [y + hh * 0.7, y + hh * 0.82], [d - 0.01, d + 0.004]); } x += ww + 0.004; } } } }
  // on top of the bookcase: a globe, a plant, a box of games
  { const x = -1.47, y = 1.38, z = z0 + 0.17; cyl(P, "brass", [x, y - 0.002, z], 0.055, 0.05, 0.016, 26); cyl(P, "brass", [x, y + 0.01, z], 0.008, 0.008, 0.05, 10); const a = new THREE.TorusGeometry(0.105, 0.006, 10, 40, Math.PI * 1.1); a.rotateZ(-1.95); a.translate(x, y + 0.155, z); add(P, "brass", a); }
  { const x = -0.97, y = 1.74, z = z0 + 0.16; cyl(P, "pot", [x, y - 0.002, z], 0.05, 0.068, 0.11, 24); const r = rng(4); for (let i = 0; i < 16; i++) { const l = 0.1 + r() * 0.08, g = new THREE.SphereGeometry(l, 10, 8); g.scale(0.26, 1, 0.08); g.translate(0, l * 0.92, 0); g.rotateZ(0.35 + r() * 1.35); g.rotateY((i / 16) * TAU + r()); g.translate(x, y + 0.1, z); add(P, i % 3 ? "leaf" : "leaf2", g); } }
  rbox(P, "book1", [-0.5, 2.1 + 0.04, z0 + 0.16], [0.26, 0.075, 0.2], 0.006, 0.1); rbox(P, "book2", [-0.49, 2.1 + 0.1, z0 + 0.165], [0.22, 0.04, 0.17], 0.006, -0.12);
  // the bed under the right slope
  { const a = 1.24, b = 2.08, c = z0 + 0.06, e = -0.16; box(P, "chest", [a + 0.03, b], [0.1, 0.3], [c + 0.02, e - 0.02], 0.8); for (const x of [a + 0.06, b - 0.06]) for (const z of [c + 0.06, e - 0.06]) box(P, "rafter", [x - 0.03, x + 0.03], [0, 0.11], [z - 0.03, z + 0.03]); rbox(P, "sheet", [(a + b) / 2, 0.38, (c + e) / 2], [b - a - 0.02, 0.2, e - c - 0.02], 0.05); rbox(P, "chest", [(a + b) / 2, 0.42, c - 0.0], [b - a, 0.7, 0.05], 0.015); rbox(P, "pillow", [1.66, 0.545, c + 0.24], [0.62, 0.15, 0.34], 0.07);
    const g = new THREE.PlaneGeometry(1, 1, 30, 26), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, s = u * 1.16, over = Math.max(0, 0.3 - s), x = a - 0.012 + Math.max(0, s - 0.3), z = c + 0.5 + v * 1.36; const y = 0.5 - over * 1.0 + (over > 0 ? 0 : 0.012 * S(x * 9 + z * 4) * S(z * 7)); p.setXYZ(i, Math.min(b, x) - (over > 0 ? 0.012 + 0.014 * S(z * 14) * (over / 0.3) : 0), y, z); uv.setXY(i, s * 1.9, v * 2.4); } g.computeVertexNormals(); add(P, "tartan", g); }
  // his backpack against the chest
  { const m = mtx([0.95, 0.0, z0 + 0.72], [-0.14, -0.3, 0]); at(P, "pack", new THREE.CapsuleGeometry(0.145, 0.16, 8, 24).scale(1, 1, 0.62).translate(0, 0.222, 0), m); at(P, "packD", new THREE.CapsuleGeometry(0.1, 0.05, 8, 20).scale(1, 0.9, 0.5).translate(0, 0.155, 0.075), m); at(P, "packD", new THREE.TorusGeometry(0.03, 0.009, 8, 18, Math.PI).translate(0, 0.445, -0.01), m); at(P, "raw", new THREE.BoxGeometry(0.13, 0.012, 0.012).translate(0, 0.3, 0.092), m); }
  // the guitar leans on the left wall beside the bookcase
  { const m = mtx([-1.72, 0.0, -1.32], [0, 0.95, 0]).multiply(mtx([0, 0, 0], [-0.24, 0, 0.0])), b = (r: number, y: number, h: number, k: string, z0b = 0) => at(P, k, new THREE.CylinderGeometry(r, r, h, 40).rotateX(Math.PI / 2).translate(0, y, z0b), m); b(0.19, 0.2, 0.09, "guitar"); b(0.145, 0.45, 0.088, "guitar"); b(0.05, 0.36, 0.006, "packD", 0.048); at(P, "rafter", new THREE.BoxGeometry(0.15, 0.022, 0.014).translate(0, 0.16, 0.05), m); at(P, "rafter", new THREE.BoxGeometry(0.048, 0.56, 0.026).translate(0, 0.83, 0.046), m); at(P, "rafter", new THREE.BoxGeometry(0.074, 0.15, 0.022).translate(0, 1.17, 0.04), m); at(P, "sheet", new THREE.BoxGeometry(0.022, 0.86, 0.003).translate(0, 0.62, 0.0615), m); }
  // left side (seen in the shot over the desk): a low record shelf, a beanbag
  box(P, "chest", [x0 + 0.02, x0 + 0.38], [0.02, 0.05], [0.0, 1.5], 0.8); box(P, "chest", [x0 + 0.02, x0 + 0.4], [0.46, 0.49], [-0.02, 1.52], 0.8); for (const z of [0, 0.5, 1.0, 1.5]) box(P, "chest", [x0 + 0.021, x0 + 0.38], [0, 0.465], [z - 0.014, z + 0.014], 0.8); { const r = rng(9); for (let c = 0; c < 3; c++) { let z = c * 0.5 + 0.03; while (z < c * 0.5 + 0.43) { const t = 0.02 + r() * 0.03; box(P, `book${Math.floor(r() * 7)}`, [x0 + 0.06, x0 + 0.33 + r() * 0.03], [0.049, 0.3 + r() * 0.1], [z, z + t]); z += t + 0.004; } } }
  { const g = new THREE.SphereGeometry(0.42, 32, 22), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (y > 0 ? 0.92 : 1.05), Math.max(-0.26, y * (y > 0 ? 1.05 : 0.8)) + 0.262 - 0.1 * Math.exp(-((p.getX(i) - 0.08) ** 2 + p.getZ(i) ** 2) / 0.05) * (y > 0 ? 1 : 0), p.getZ(i)); } g.computeVertexNormals(); g.translate(-1.35, 0, 1.75); add(P, "bean", g); }
  return P;
};
const mats = (): Record<string, THREE.Material> => memo("t19:mats", () => { const two = { side: THREE.DoubleSide }; return {
  top: new THREE.MeshStandardMaterial({ map: oakT("top", "#8a6248", "#54382a", 3), roughness: 0.5 }), panel: new THREE.MeshStandardMaterial({ map: oakT("pan", "#74523f", "#453026", 5), roughness: 0.6 }), side: new THREE.MeshStandardMaterial({ map: oakT("pan", "#74523f", "#453026", 5), roughness: 0.6 }), raw: std("#dcc7a2", 0.85),
  plank: new THREE.MeshStandardMaterial({ map: plankT(), roughness: 0.8, color: "#9c9aa8" }), rafter: std("#4a3a3c", 0.75), trim: std("#eadfc8", 0.6), brass: std("#c99a48", 0.35, 0.7), pot: std("#cf7350", 0.8), leaf: std("#4e8f52", 0.75, 0, two), leaf2: std("#7bb060", 0.75, 0, two),
  chest: std("#5d5560", 0.6), cush: std("#d99a3a", 0.95), shelf: std("#4f6277", 0.65), back: std("#26334a", 0.8), sheet: std("#eee3cc", 0.9), pillow: std("#5f9aa0", 0.95), tartan: new THREE.MeshStandardMaterial({ map: tartanT(), roughness: 1, side: THREE.DoubleSide }), pack: std("#3b6fa0", 0.8), packD: std("#28405e", 0.8), guitar: std("#c97a34", 0.35), bean: std("#5a4a86", 0.95), ball: std("#e6b34c", 0.7),
  book0: std("#a8443a", 0.8), book1: std("#2f7690", 0.8), book2: std("#e0a63c", 0.8), book3: std("#efe2c4", 0.8), book4: std("#6b4c80", 0.8), book5: std("#3f7f5c", 0.8), book6: std("#7f9fb8", 0.8), paper: std("#f5ecd6", 0.95), mug: std("#f0ead8", 0.35), jar: std("#3f8f88", 0.4, 0, two), lampC: std("#c8452f", 0.4, 0.1, two), pink: std("#e88a8a", 0.8), chair: std("#3c3440", 0.6),
}; });

// ---------------------------------------------------------------- live parts
const dimBasic = (key: string, make: () => THREE.MeshBasicMaterial, c: [number, number, number], k: number) => { const m = memo(`t19:${key}`, make); m.color.setRGB(c[0] * k, c[1] * k, c[2] * k); return m; };
/** the evening behind the glass; d = brightness */
const Outside: React.FC<{ d: number }> = ({ d }) => (<>
  <mesh position={[2.6, 2.3, -16]} layers={NOINK} material={dimBasic("sky", () => new THREE.MeshBasicMaterial({ map: outT(0), fog: false }), [1.2, 1.08, 1.0], d)}><planeGeometry args={[24, 11]} /></mesh>
  <mesh position={[3.35, 1.95, -15.4]} layers={NOINK} material={dimBasic("sun", () => new THREE.MeshBasicMaterial({ fog: false }), [6, 3.9, 1.7], d)}><circleGeometry args={[0.62, 48]} /></mesh>
  <mesh position={[2.2, -1.75, -13]} layers={NOINK} material={dimBasic("roofs", () => new THREE.MeshBasicMaterial({ map: outT(1), alphaTest: 0.5, fog: false }), [1.15, 0.95, 0.9], d)}><planeGeometry args={[15, 6]} /></mesh>
  <mesh position={[0.3, 1.0, -6]} layers={NOINK} material={dimBasic("tree", () => new THREE.MeshBasicMaterial({ map: outT(2), alphaTest: 0.5, fog: false }), [1.1, 0.8, 0.75], d)}><planeGeometry args={[7, 3.5]} /></mesh>
</>);
const beamT = () => canvasTex("t19beam", 256, 512, (g) => { g.clearRect(0, 0, 256, 512); const im = g.createImageData(256, 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 256; x++) { const v = y / 511, u = Math.abs(x / 127.5 - 1), a = Math.pow(1 - v, 1.4) * ss(0, 0.06, v) * (1 - ss(0.45, 1, u)), i = (y * 256 + x) * 4; im.data[i] = 255; im.data[i + 1] = 204; im.data[i + 2] = 128; im.data[i + 3] = 255 * a; } g.putImageData(im, 0, 0); });
/** sun rays from the window panes down into the room */
const Beams: React.FC<{ o: number }> = ({ o }) => { const m = memo("t19:beamM", () => new THREE.MeshBasicMaterial({ map: beamT(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.opacity = o; const [wa, wb] = ST.win.x; return (<>{[0.14, 0.4, 0.62, 0.86].map((u, i) => { const a = new THREE.Vector3(lerp(wa, wb, u), 1.78 - 0.1 * i, ST.z0 + 0.05), d = new THREE.Vector3(-0.42, -0.4, 1).normalize(), x = new THREE.Vector3(0.85, 0.5, 0).addScaledVector(d, -0.85 * d.x - 0.5 * d.y).normalize(), n = new THREE.Vector3().crossVectors(x, d.clone().negate()), M = new THREE.Matrix4().makeBasis(x, d.clone().negate(), n).setPosition(a); return <mesh key={i} matrixAutoUpdate={false} matrix={M} layers={NOINK} renderOrder={4} material={m} frustumCulled={false} geometry={memo(`t19:beamG${i}`, () => new THREE.PlaneGeometry([0.3, 0.5, 0.36, 0.44][i], 3.1).translate(0, -1.55, 0))} />; })}</>); };
/** motes in the rays */
const Motes: React.FC<{ f: number; o: number }> = ({ f, o }) => { const m = memo("t19:moteM", () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.45, 0.85), transparent: true, depthWrite: false })); m.opacity = o; return <Inst key={`m${f}`} geo={memo("t19:moteG", () => new THREE.SphereGeometry(1, 8, 6))} mat={m} count={46} fill={(im) => { const r = rng(77); for (let i = 0; i < 46; i++) { const u = r(), x = lerp(1.0, -0.9, u) + (r() - 0.5) * 0.7, z = lerp(-1.7, 0.6, u) + (r() - 0.5) * 0.5, y = lerp(1.8, 0.8, u) + (r() - 0.5) * 0.8, p = r() * 6; setInst(im, i, [x + 0.05 * S(f / 60 + p), y + 0.04 * S(f / 47 + p * 2), z + 0.04 * S(f / 71 + p)], [0, 0, 0], 0.0022 + 0.0022 * r()); } }} />; };
const CURT = (s: 1 | -1) => memo(`t19:curtG${s}`, () => { const g = new THREE.PlaneGeometry(0.3, 1.3, 40, 12); g.translate(0, -0.65, 0); return g; });
/** two short curtains; `wind` makes them billow */
const Curtains: React.FC<{ f: number; wind: number }> = ({ f, wind }) => { const [wa, wb] = ST.win.x, y = ST.win.y[1] + 0.09; return (<><mesh position={[(wa + wb) / 2, y + 0.012, ST.z0 + 0.075]} rotation={[0, 0, Math.PI / 2]} material={mats().brass} layers={NOINK} geometry={memo("t19:rod", () => new THREE.CylinderGeometry(0.011, 0.011, wb - wa + 0.22, 12))} />
  {([-1, 1] as const).map((s) => { const g = CURT(s), p = g.attributes.position as THREE.BufferAttribute; for (let j = 0; j <= 12; j++) for (let i = 0; i <= 40; i++) { const u = i / 40, v = j / 12, k = j * 41 + i, b = wind * v * v * (0.75 + 0.25 * S(f / 5 + s + u * 3)); p.setXYZ(k, (u - 0.5) * lerp(0.26, 0.34, v) - s * 0.1 * b, -1.24 * v + 0.12 * b, 0.02 * S(u * TAU * 5) * (1 + 0.3 * v) + 0.34 * b); } p.needsUpdate = true; g.computeVertexNormals(); return <mesh key={s} position={[s < 0 ? wa + 0.02 : wb - 0.02, y, ST.z0 + 0.075]} geometry={g} material={memo("t19:curtM", () => std("#1f5566", 0.95, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#1c4a66"), emissiveIntensity: 0.3 }))} receiveShadow layers={NOINK} frustumCulled={false} />; })}</>); };
const globeT = () => canvasTex("t19globe", 512, 256, (g) => { g.fillStyle = "#3d86a6"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#d9b866"; const r = rng(15); for (let c = 0; c < 7; c++) { const x = r() * 512, y = 60 + r() * 130; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 70, y + (r() - 0.5) * 60, 14 + r() * 24, 10 + r() * 18, r() * 3, 0, 7); g.fill(); } } });
const Bulbs: React.FC<{ d: number }> = ({ d }) => (<><mesh material={memo("t19:wire", () => std("#2c211c", 0.8))} layers={NOINK} geometry={memo("t19:wireG", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(STR.map((p) => new THREE.Vector3(...p))), 90, 0.0045, 6))} />
  <Inst geo={memo("t19:bG", () => new THREE.SphereGeometry(0.021, 14, 10))} mat={dimBasic("bulbs", () => new THREE.MeshBasicMaterial(), [4.2, 2.7, 1.2], 0.35 + 0.65 * d)} count={13} fill={(im) => { const c = new THREE.CatmullRomCurve3(STR.map((p) => new THREE.Vector3(...p))); for (let i = 0; i < 13; i++) { const p = c.getPointAt((i + 0.5) / 13); setInst(im, i, [p.x, p.y - 0.02, p.z]); } }} /></>);
const STR: V3[] = [[-1.78, 1.56, -1.72], [-1.45, 1.6, -1.72], [-1.12, 1.96, -1.72], [-0.8, 1.95, -1.72], [-0.42, 2.46, -1.72], [0, 2.4, -1.72], [0.42, 2.46, -1.72], [0.85, 2.13, -1.72], [1.2, 2.03, -1.72]];
const Pic: React.FC<{ p: V3; r?: V3; w: number; h: number; tex: THREE.Texture; k: string }> = ({ p, r = [0, 0, 0], w, h, tex, k }) => (<group position={p} rotation={r}><mesh material={mats().paper} layers={NOINK}><boxGeometry args={[w + 0.03, h + 0.03, 0.006]} /></mesh><mesh position={[0, 0, 0.0085]} material={memo(`t19:pic${k}`, () => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }))} receiveShadow layers={NOINK}><planeGeometry args={[w, h]} /></mesh></group>);
/** the chair he sits on; `away` = pushed back when he stands */
export const Chair: React.FC<{ away?: number }> = ({ away = 0 }) => (<group position={[0.1 * away, 0, ST.seat[2] - 0.02 - 0.55 * away]} rotation={[0, 0.35 * away, 0]}><PartsB id="t19chair" build={() => { const P: Parts = {}; rbox(P, "chair", [0, 0.455, -0.04], [0.42, 0.035, 0.4], 0.015); for (const x of [-0.18, 0.18]) { cyl(P, "chair", [x, 0, 0.12], 0.014, 0.018, 0.45, 12); box(P, "chair", [x - 0.016, x + 0.016], [0, 0.93], [-0.25, -0.218]); } for (const y of [0.64, 0.76, 0.88]) rbox(P, "chair", [0, y, -0.235], [0.37, 0.055, 0.018], 0.007); return P; }} mats={mats()} /></group>);

// ================================================================ the room with its light
/** the warm evening key comes from the front right (a skylight in the other half of the attic); in a storm it comes from the book, low and in front */
export type StudyProps = { f: number; k?: number; color?: string; wind?: number; target?: V3; size?: number; key0?: V3; keyK?: V3; lampOn?: number; lampP?: V3; keyI?: number; fill?: number; sun?: number };
export const Study: React.FC<StudyProps> = ({ f, k = 0, color = "#ffd48a", wind, target = [0, 0.9, 0], size = 1.7, key0 = [0.62, 0.66, 0.72], keyK = [-0.38, 0.3, 0.9], lampOn = 1, lampP, keyI = 2.1, fill = 0.6, sun = 1 }) => {
  const floor = usePBR({ albedo: "last/home/tex/laminate_floor_02/color.jpg", normal: "last/home/tex/laminate_floor_02/normal_gl.jpg", arm: "last/home/tex/laminate_floor_02/arm.jpg", repeat: [1, 1], roughnessValue: 0.75, metalness: 0, color: "#837268" });
  const wall = usePBR({ albedo: "last/home/tex/painted_plaster_wall/color.jpg", normal: "last/home/tex/painted_plaster_wall/normal_gl.jpg", repeat: [1, 1], roughnessValue: 0.95, normalScale: 0.6, color: "#4b6a84" });
  if (!floor || !wall) return null;
  const d = 1 - 0.62 * k, dir: V3 = [lerp(key0[0], keyK[0], k), lerp(key0[1], keyK[1], k), lerp(key0[2], keyK[2], k)], [lx, ly, lz] = lampP ?? [ST.lamp[0] - 0.11, ST.lamp[1] + 0.25, ST.lamp[2]];
  const M = { ...mats(), floor, wall, gable: wall };
  return (<>
    <LookRig look="interior" background sunWorld={dir} target={target} shadowSize={size} keyColor={mixHex("#ffe0bd", color, k)} keyI={keyI * (1 - 0.72 * k)} sky={mixHex("#97a0dc", "#565fb4", k)} ground={mixHex("#5c5072", "#453f70", k)} fillI={fill * (1 - 0.35 * k)} bg="#f0a066" envI={0.2} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.2 * (1 - 0.6 * k)} />
    <PartsB id="t19room" build={build} mats={M} noCast={["floor", "wall", "gable", "plank", "rafter", "trim", "sheet"]} />
    <mesh position={[-1.47, 1.535, ST.z0 + 0.17]} rotation={[0.2, f / 400, 0.4]} material={memo("t19:globeM", () => new THREE.MeshStandardMaterial({ map: globeT(), roughness: 0.5 }))} layers={NOINK} castShadow receiveShadow geometry={memo("t19:globeG", () => new THREE.SphereGeometry(0.094, 32, 22))} />
    <mesh position={[0, 0.006, 0.45]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} receiveShadow material={memo("t19:rugM", () => new THREE.MeshStandardMaterial({ map: rugT(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }))} geometry={memo("t19:rugG", () => new THREE.CircleGeometry(1.28, 72))} />
    <Outside d={sun * (1 - 0.6 * k)} /><Beams o={0.34 * sun * (1 - 0.75 * k)} /><Motes f={f} o={0.8 * (1 - 0.8 * k)} /><Curtains f={f} wind={wind ?? 0.75 * k} /><Bulbs d={d} />
    <Pic p={[1.5, 1.2, ST.z0 + 0.008]} r={[0, 0, 0.03]} w={0.36} h={0.46} tex={foxT()} k="fox" />
    <Pic p={[ST.x0 + 0.008, 0.95, 0.62]} r={[0, Math.PI / 2, 0]} w={0.5} h={0.7} tex={whaleT()} k="whale" />
    <Pic p={[ST.x0 + 0.008, 0.95, -0.35]} r={[0, Math.PI / 2, 0]} w={0.36} h={0.46} tex={foxT()} k="fox" />
    {/* the sunset from the window, the lamp on the desk, the string of bulbs, a cool breath of the evening from the left */}
    <pointLight position={[0.62, 1.55, ST.z0 + 0.45]} color="#ff9a4a" intensity={3.6 * sun * d} distance={4.6} decay={1.5} />
    {lampOn > 0 ? <pointLight position={[lx, ly, lz]} color="#ffc47c" intensity={0.75 * lampOn * (1 - 0.7 * k)} distance={2.2} decay={1.6} /> : null}
    <pointLight position={[-1.0, 1.85, -1.45]} color="#ffb765" intensity={0.8 * d} distance={2.4} decay={1.5} />
    <pointLight position={[-1.6, 1.3, 1.3]} color="#7386ea" intensity={2.0 * (1 - 0.35 * k)} distance={4} decay={1.5} />
    <Blob p={[0, 0.0085, 0.28]} sx={1.6} sz={0.9} o={0.4} />
  </>);
};
