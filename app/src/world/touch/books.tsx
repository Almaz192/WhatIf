// What If 19 "Read by Touch": the closed books, the storm of pages round the hero, the light of the book, the big readable pages of the black notebook. Pure functions of the frame; everything is drawn in bookArt.ts.
//  <Book kind matrix glow/>          a CLOSED book; origin = centre of the BOTTOM cover, +y = up through the book, +z = its lower edge (to the reader), +x = right (the spine is at -x). glow 0..1 = light out of the cut edges.
//  <PageStorm kind f from book center/>   curved pages burst out of the slit from frame `from` on, wind round `center` and tumble; signs are pulled into the temples. from = -90: the storm is already full at frame 0.
//      book = the point the pages come from (top of the closed book), center = THE FACE of the hero (youHead(...)). Best a STILL point (the head at the start of the shot; the moving head goes into `head`). The way between the camera and the face stays free; eye = the camera (default: the camera of this frame, enough in nearly every shot).
//      r, h = radius and height of the storm (default: fits the shot, 0.62 x 1.15 m, tighter in a close-up), n = pages, k 0..1 = strength (fade it to let the pages go), near = big pages close to the lens (soft when the shot has dof), signs = flying letters. No page moves faster than ~36 px a frame.
//  <StormLight f from book center k color/>   the warm light out of the book: a lamp, a glow over the slit, dust. People (toon) only see the key light of LookRig: spread {...stormKey(book, center)} into it.
//  <Page tex matrix p glow/>         one big page (PAGE.w x PAGE.h m, front +z, up +y, centre at the origin). p = how far it is written: italian line by line, names portrait by portrait, money the barrel, then the red arrow, then $,
//      tony the plan, then the red cross, then "Tony"; banks: the fronts are always there, p strikes them out one after another. Default 1 = finished.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { useStage } from "../../engine/context";
import { memo } from "../util";
import { V3, clamp01, lerp, rng, ss } from "../usb/kitB";
import { std } from "../ten/motelKit";
import { glowTex } from "../unrob/bank";
import { backTex, bigPage, BIGPAGE, coverTex, edgeTex, pageAtlas, signAtlas, spineTex } from "./bookArt";
const TAU = Math.PI * 2, D2R = Math.PI / 180;
export type BookKind = "math" | "karate" | "diary" | "dict" | "note";
export const BOOK: Record<BookKind, { w: number; h: number; t: number }> = { math: { w: 0.21, h: 0.275, t: 0.046 }, karate: { w: 0.165, h: 0.235, t: 0.026 }, diary: { w: 0.15, h: 0.19, t: 0.036 }, dict: { w: 0.17, h: 0.235, t: 0.085 }, note: { w: 0.092, h: 0.142, t: 0.018 } };
/** the colour of each book's light and signs */
export const TINT: Record<BookKind, string> = { math: "#ffd27a", karate: "#ff9a55", diary: "#ff9cc6", dict: "#ffd98a", note: "#ffc67a" };
const SIGN: Record<BookKind, string[]> = { math: ["#8fe8ff", "#ffe08a", "#ffffff"], karate: ["#ffb070", "#ff6a48", "#ffe2b0"], diary: ["#ff7fb4", "#ffb8d8", "#ff5c9a"], dict: ["#9be8a4", "#fff3d8", "#ff9a86"], note: ["#ffdf9c", "#fff1cf", "#ffc56a"] };

// ================================================================ the closed book
const TB: Record<BookKind, number> = { math: 0.0036, karate: 0.0026, diary: 0.0042, dict: 0.0042, note: 0.0018 };
/** uv from the x and z of a lying book: the picture reads from the +z side */
const planar = (g: THREE.BufferGeometry, w: number, h: number) => { const p = g.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = clamp01(p.getX(i) / w + 0.5); uv[i * 2 + 1] = clamp01(0.5 - p.getZ(i) / h); } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; };
const board = (k: BookKind, top: boolean) => memo(`w19:board${k}${top}`, () => {
  const { w, h, t } = BOOK[k], b = TB[k], R = k === "note" ? 0.009 : k === "diary" ? 0.008 : 0.003, s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2, z = h / 2;
  s.moveTo(x0, -z); s.lineTo(x1 - R, -z); s.quadraticCurveTo(x1, -z, x1, -z + R); s.lineTo(x1, z - R); s.quadraticCurveTo(x1, z, x1 - R, z); s.lineTo(x0, z); s.closePath();
  const bv = b * 0.28, g = new THREE.ExtrudeGeometry(s, { depth: b - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, bv); g.rotateX(-Math.PI / 2);
  g.translate(0, top ? t - b : 0, 0); g.computeVertexNormals(); return planar(g, w, h);
});
/** a padded top (diary) or a slightly swollen one (note): a shallow dome with the cover picture */
const dome = (k: BookKind, amp: number) => memo(`w19:dome${k}`, () => { const { w, h, t } = BOOK[k], g = new THREE.PlaneGeometry(w - 0.006, h - 0.006, 28, 34); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = Math.abs(p.getX(i)) / (w / 2 - 0.003), v = Math.abs(p.getZ(i)) / (h / 2 - 0.003); p.setY(i, t - 0.0016 + (amp + 0.0016) * Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.5)); } g.computeVertexNormals(); return planar(g, w, h); });
const block = (k: BookKind) => memo(`w19:block${k}`, () => {
  const { w, h, t } = BOOK[k], b = TB[k], x0 = -w / 2 + 0.002, x1 = w / 2 - (k === "note" ? 0.0022 : 0.005), H = h - (k === "note" ? 0.004 : 0.009), T = t - 2 * b + 0.0012, g = new THREE.BoxGeometry(x1 - x0, T, H, 1, 12, 1); g.translate((x0 + x1) / 2, t / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, C = Math.min(0.011, t * 0.13);
  for (let i = 0; i < p.count; i++) { const q = (p.getY(i) - t / 2) / (T / 2); if (p.getX(i) > 0) p.setX(i, x1 - C * (1 - q * q)); uv.setXY(i, Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) / 0.12 : p.getX(i) / 0.12, q / 2 + 0.5); } g.computeVertexNormals(); return g;
});
/** the rounded back: an arc from cover to cover, 0.6 mm outside both, with the title along the book */
const spine = (k: BookKind) => memo(`w19:spine${k}`, () => {
  const { w, h, t } = BOOK[k], x = -w / 2 + 0.0045, B = Math.min(0.016, t * (k === "dict" ? 0.2 : 0.34)) + 0.0045, N = 18, th = 0.0022, z = h / 2, pos: number[] = [], uv: number[] = [], pt = (i: number, o: number): [number, number] => { const a = -Math.PI / 2 + (i / N) * Math.PI, e = 0.62; return [x - Math.pow(Math.max(0, Math.cos(a)), e) * (B - o), t / 2 + Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.9) * (t / 2 + 0.0006 - o)]; };
  const quad = (a: V3, b: V3, c: V3, d: V3, ua: number[], ub: number[], uc: number[], ud: number[]) => { for (const v of [a, b, c, a, c, d]) pos.push(...v); for (const v of [ua, ub, uc, ua, uc, ud]) uv.push(...v); };
  for (let i = 0; i < N; i++) { const [a, b] = pt(i, 0), [c, d] = pt(i + 1, 0), [e, f] = pt(i, th), [m, n] = pt(i + 1, th), u0 = i / N, u1 = (i + 1) / N; quad([a, b, -z], [a, b, z], [c, d, z], [c, d, -z], [0, u0], [1, u0], [1, u1], [0, u1]); quad([e, f, z], [e, f, -z], [m, n, -z], [m, n, z], [1, 0.02], [0, 0.02], [0, 0.02], [1, 0.02]); quad([a, b, z], [e, f, z], [m, n, z], [c, d, z], [1, 0.02], [1, 0.02], [1, 0.02], [1, 0.02]); quad([e, f, -z], [a, b, -z], [c, d, -z], [m, n, -z], [0, 0.02], [0, 0.02], [0, 0.02], [0, 0.02]); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
});
const RO: Record<BookKind, number> = { math: 0.42, karate: 0.5, diary: 0.55, dict: 0.5, note: 0.62 };
const coverMat = (k: BookKind, part: "f" | "b" | "s") => memo(`w19:cm${k}${part}`, () => { const { h, t } = BOOK[k], map = part === "f" ? coverTex(k) : part === "b" ? backTex(k) : spineTex(k, h / (t * 1.5)); return new THREE.MeshStandardMaterial({ map, roughness: RO[k], bumpMap: k === "note" ? map : null, bumpScale: k === "note" ? 1.2 : 0, side: part === "s" ? THREE.DoubleSide : THREE.FrontSide }); });
const edgeMat = (k: BookKind, glow: number) => { const q = Math.round(clamp01(glow) * 20); return memo(`w19:em${k}${q}`, () => new THREE.MeshStandardMaterial({ map: edgeTex(k), roughness: 0.9, emissive: new THREE.Color(TINT[k]), emissiveMap: edgeTex(k), emissiveIntensity: q * 0.115 })); };
const heartGeo = () => memo("w19:heart", () => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.75, 0, -0.55, 0.62, -0.2, 0.55); s.bezierCurveTo(-0.05, 0.52, 0, 0.38, 0, 0.28); s.bezierCurveTo(0, 0.38, 0.05, 0.52, 0.2, 0.55); s.bezierCurveTo(0.55, 0.62, 0.75, 0, 0, -0.5); const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 5, curveSegments: 14 }); g.rotateX(-Math.PI / 2); return g; });
const rb = (key: string, x: number, y: number, z: number, r: number) => memo(`w19:rb${key}`, () => new RoundedBoxGeometry(x, y, z, 3, r));
const M = (key: string, c: string, r: number, m = 0, e?: string, ei = 0) => memo(`w19:m${key}`, () => std(c, r, m, e ? { emissive: new THREE.Color(e), emissiveIntensity: ei } : {}));
const gold = () => M("gold", "#f2bf45", 0.28, 0.55, "#8a5208", 0.45);
const P: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: number | V3 }> = ({ g, m, p, r, s }) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow receiveShadow layers={NOINK} />;
/** the lock of the diary: a strap round the cut edge, a golden padlock on the cover */
const DiaryLock: React.FC = () => { const { w, t } = BOOK.diary, x = w / 2, D = M("strap", "#c23a78", 0.5); return (<>
  <P g={rb("st1", 0.042, 0.0042, 0.032, 0.0015)} m={D} p={[x - 0.0175, t + 0.0028, 0]} /><P g={rb("st2", 0.0042, t + 0.0095, 0.032, 0.0015)} m={D} p={[x + 0.0038, t / 2 + 0.0002, 0]} /><P g={rb("st3", 0.042, 0.0042, 0.032, 0.0015)} m={D} p={[x - 0.0175, -0.0018 + 0.0004, 0]} />
  <P g={rb("lock", 0.034, 0.011, 0.038, 0.004)} m={gold()} p={[x - 0.026, t + 0.0092, 0]} /><P g={memo("w19:shk", () => { const g = new THREE.TorusGeometry(0.0115, 0.0032, 10, 24, Math.PI); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2); return g; })} m={M("silv", "#dfe3ea", 0.25, 0.6, "#59606e", 0.4)} p={[x - 0.0095, t + 0.0092, 0]} />
  <P g={memo("w19:kh1", () => new THREE.CylinderGeometry(0.0046, 0.0046, 0.002, 20))} m={M("khole", "#33200c", 0.8)} p={[x - 0.029, t + 0.0142, 0]} /><P g={memo("w19:kh2", () => new THREE.BoxGeometry(0.0105, 0.002, 0.0036))} m={M("khole", "#33200c", 0.8)} p={[x - 0.0235, t + 0.0141, 0]} /></>); };
/** the rubber band of the notebook: one closed loop over both covers */
const bandGeo = () => memo("w19:band", () => { const { h, t } = BOOK.note, z = h / 2 + 0.0011, y1 = t + 0.0042, y0 = -0.0007, W = 0.0056, c = new THREE.CatmullRomCurve3([[y0, -z + 0.004], [y1 / 2 - 0.004, -z], [y1 - 0.003, -z + 0.003], [y1, -z * 0.5], [y1 + 0.0002, 0], [y1, z * 0.5], [y1 - 0.003, z - 0.003], [y1 / 2 - 0.004, z], [y0, z - 0.004], [y0, 0]].map(([y, q]) => new THREE.Vector3(0, y, q)), true, "centripetal"), g = new THREE.TubeGeometry(c, 90, 0.0011, 8, true), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (W / 0.0022)); g.computeVertexNormals(); return g; });
export type BookProps = { kind: BookKind; matrix: THREE.Matrix4; glow?: number };
export const Book: React.FC<BookProps> = ({ kind: k, matrix, glow = 0 }) => {
  const { w, h, t } = BOOK[k], hb = k !== "note";
  return (<group matrixAutoUpdate={false} matrix={matrix}>
    <P g={board(k, false)} m={coverMat(k, "b")} /><P g={board(k, true)} m={coverMat(k, k === "diary" || k === "note" ? "b" : "f")} />{k === "diary" ? <P g={dome(k, 0.0055)} m={coverMat(k, "f")} /> : k === "note" ? <P g={dome(k, 0.0022)} m={coverMat(k, "f")} /> : null}
    <P g={block(k)} m={edgeMat(k, glow)} /><P g={spine(k)} m={coverMat(k, "s")} />
    {hb ? [-1, 1].map((q) => <P key={q} g={memo(`w19:hb${k}`, () => { const g = new THREE.CylinderGeometry(0.0022, 0.0022, t - 0.008, 10); return g; })} m={M(`hb${k}`, k === "math" ? "#ffc93f" : k === "dict" ? "#c4302b" : "#efe2c4", 0.7)} p={[-w / 2 + 0.004, t / 2, q * (h / 2 - 0.004)]} />) : null}
    {k === "diary" ? <><P g={heartGeo()} m={M("hrt", "#e0295f", 0.32, 0, "#7a0d2c", 0.35)} p={[-0.006, t + 0.0062, 0.004]} s={[0.058, 0.026, 0.058]} /><DiaryLock /></> : null}
    {k === "note" ? <P g={bandGeo()} m={M("rub", "#4a403c", 0.75)} p={[w / 2 - 0.0135, 0, 0]} /> : null}
  </group>);
};

// ================================================================ the storm: where every page is
export type StormProps = { kind: BookKind; f: number; from: number; book: V3; center: V3; r?: number; h?: number; n?: number; k?: number; seed?: number; eye?: V3; /** the head of this frame, where the signs go (default: center) */ head?: V3; near?: number; signs?: number; /** radius of the free way to the face (m, at the face) */ clear?: number };
type Cam = { eye: V3; F: number };   // F = focal length in px of a 1080 x 1920 picture
type S0 = { book: V3; center: V3; r: number; h: number; n: number; seed: number; clear: number; bw: number };
type Pg = { phi: number; rr: number; y1: number; rise: number; jx: number; jz: number; cap: number; dly: number; sc: number; cell: number; sp: number; spin: number; w1: number; w2: number; bend: number; dir: number; wob: number; st: number; up: number; far: number };
const V = THREE.Vector3, _d = new V(), _o = new V();
const pages = (o: S0, kind: BookKind): Pg[] => { const q = rng(o.seed * 17 + 5), base = kind === "note" || kind === "diary" ? 0.94 : 1.06; return Array.from({ length: o.n }, (_, i) => ({ phi: TAU * (1.05 + 0.55 * q()), rr: o.r * (0.78 + 0.62 * Math.pow(q(), 1.3)), y1: q(), rise: 0.16 + 0.3 * q(), jx: q() * 0.03, jz: (q() - 0.65) * 0.07, cap: 25 + 10 * q(), dly: (i < o.n * 0.58 ? 24 * (i / (o.n * 0.58)) : 24 + 84 * ((i / o.n - 0.58) / 0.42)) + 3 * q(), sc: base * (0.72 + 0.42 * q()), cell: Math.floor(q() * 12), sp: (q() < 0.45 ? 1 : 0) * (0.2 + 0.22 * q()) * (q() < 0.5 ? -1 : 1), spin: q() * TAU, w1: q() * TAU, w2: q() * TAU, bend: 0.75 + 0.95 * q(), dir: q() * Math.PI, wob: 0.7 + 0.6 * q(), st: ((u) => (u < 0.62 ? -2.9 + 1.1 * (u / 0.62) : 0.95 + 0.85 * ((u - 0.62) / 0.38)))((i * 0.618 + 0.1 * q()) % 1), up: q(), far: q() })); };
/** the path of a page: phi = how far it went round (rad); no camera in it */
const raw = (o: S0, p: Pg, phi: number): V3 => {
  const bx = o.book[0] - o.center[0], bz = o.book[2] - o.center[2], rb0 = Math.hypot(bx, bz), t0 = Math.atan2(bx, bz), u = ss(0, 0.8, phi), th = t0 + phi + p.st * ss(0.02, 0.85, phi), low = o.book[1] + 0.12, top = o.center[1] + o.h * 0.5, y = lerp(o.book[1], low + (top - low) * (0.92 * p.y1), ss(-0.12, 0.8, phi)) + o.h * p.rise * (phi / p.phi) + 0.05 * Math.sin(phi * 2.3 + p.w1);
  // low pages stay outside the arms and the book; near the end the storm opens up
  const near = Math.max(0, Math.cos(th - t0)) * (1 - ss(-0.35, -0.08, y - o.center[1])), R = Math.max(p.rr, lerp(0, rb0 + 0.17, near)) + 0.5 * o.r * ss(0.8, 1, phi / p.phi), rad = lerp(rb0, R, u), j = 1 - u, e = Math.sign(p.st) * (o.bw / 2 + p.jx) * j, cx = Math.cos(t0), sx = Math.sin(t0);
  return [o.center[0] + Math.sin(th) * rad + cx * e + sx * p.jz * j, y, o.center[2] + Math.cos(th) * rad - sx * e + cx * p.jz * j];
};
/** keeps the way from the eye to the face free: a page in front of the face passes over or under it; side = +1 over, -1 under */
const clearWay = (x: V3, o: S0, eye: V3, side: number, half: number, far = 0): V3 => {
  _d.set(o.center[0] - eye[0], o.center[1] - eye[1], o.center[2] - eye[2]); const L = _d.length(); _d.divideScalar(L); _o.set(x[0] - eye[0], x[1] - eye[1], x[2] - eye[2]); const s = _o.dot(_d); if (s > L + 0.1 || s < 0.05) return x;
  const hx = -_d.z, hz = _d.x, hl = Math.hypot(hx, hz) || 1, oh = Math.abs((_o.x * hx + _o.z * hz) / hl), k = Math.min(1.15, s / L), R = o.clear * k + half, q = oh / (1.6 * R); if (q >= 1) return x;
  const need = R * (1.1 + far) * Math.pow(1 - q * q, 1.4), axis = eye[1] + _d.y * s, ov = (x[1] - axis) * side, w = (1 - ss(0.72, 1, q)) * (1 - ss(L - 0.16, L + 0.1, s)); if (w <= 0) return x;
  const e = 0.05, m = need + e * Math.log(1 + Math.exp((ov - need) / e)); return [x[0], x[1] + side * (m - ov) * w, x[2]];   // a soft max
};
const sideOf = (o: S0, p: Pg, phi: number, eye: V3) => { const t0 = Math.atan2(o.book[0] - o.center[0], o.book[2] - o.center[2]), te = Math.atan2(eye[0] - o.center[0], eye[2] - o.center[2]), a = (((te - t0) % TAU) + TAU) % TAU, g = phi + p.st * ss(0.02, 0.85, phi), n = Math.round((g - a) / TAU), x = Math.max(0.85, a + n * TAU - p.st), y = raw(o, p, x); const e = Math.hypot(eye[0] - o.center[0], eye[2] - o.center[2]) || 1, u = Math.hypot(y[0] - o.center[0], y[2] - o.center[2]) / e; return y[1] > lerp(o.center[1], eye[1], u) - 0.04 ? 1 : -1; };
/** the closed book and the hand on it stay in sight: a page between them and the camera slides aside, to the arm of the fountain it belongs to */
const clearHand = (x: V3, o: S0, eye: V3, arm: number, half: number): V3 => {
  _d.set(o.book[0] - eye[0], o.book[1] + 0.035 - eye[1], o.book[2] - eye[2]); const L = _d.length(); _d.divideScalar(L); _o.set(x[0] - eye[0], x[1] - eye[1], x[2] - eye[2]); const s = _o.dot(_d); if (s > L + 0.16 || s < 0.05) return x;
  const hl = Math.hypot(_d.x, _d.z) || 1, hx = -_d.z / hl, hz = _d.x / hl, k = Math.min(1.1, s / L), ox = _o.x * hx + _o.z * hz, uy = (_o.y - _d.y * s) * hl, need = (o.bw / 2 + 0.005) * k + half * 0.95, w = (1 - ss(0.1 * k + half * 0.7, 0.14 * k + half * 1.5, Math.abs(uy))) * (1 - ss(L + 0.02, L + 0.16, s)), ov = ox * arm; if (w <= 0) return x;
  const e = 0.03, m = need + e * Math.log(1 + Math.exp(Math.min(40, (ov - need) / e))), d = (m - ov) * w * arm; return [x[0] + hx * d, x[1], x[2] + hz * d];
};
const HALF = 0.115;
/** out of the slit a page goes under the face to one side (left or right arm of the fountain); later most pages cross in front of him OVER the head */
const where = (o: S0, p: Pg, phi: number, eye: V3): V3 => {
  const x = raw(o, p, phi), h = HALF * p.sc, t = ss(0.45, 1.05, phi), low = 0.28 * clamp01((o.center[1] - o.book[1] - 0.52) / 0.2), over = p.up > low, A = t < 1 ? clearWay(x, o, eye, -1, h, p.far * 0.12)[1] : 0, B = t > 0 ? clearWay(x, o, eye, over ? 1 : sideOf(o, p, phi, eye), h, p.far * (over ? 0.75 : 0.12))[1] : 0, y: V3 = [x[0], lerp(A, B, t), x[2]];
  const c = 1 - ss(1.1, 1.7, phi); if (c <= 0) return y; const z = clearHand(y, o, eye, Math.sign(p.st), h * ss(-0.35, 0.35, phi)); return [lerp(y[0], z[0], c), y[1], lerp(y[2], z[2], c)];
};
/** phi of a page at every age (frames): it goes as fast as its own pixel limit lets it, seen from the camera at the start of the shot */
const STEP = 0.025;
const travel = (o: S0, p: Pg, cam: Cam): Float32Array => {
  const out: number[] = [0], a = new V(), b = new V(), z = new V(o.center[0] - cam.eye[0], o.center[1] - cam.eye[1], o.center[2] - cam.eye[2]).normalize(), rx = new V(-z.z, 0, z.x).normalize(), ry = new V().crossVectors(rx, z), pr = (v: V3, t: THREE.Vector3) => { const x = v[0] - cam.eye[0], y = v[1] - cam.eye[1], q = v[2] - cam.eye[2], d = Math.max(0.3, x * z.x + y * z.y + q * z.z); return t.set(((x * rx.x + q * rx.z) / d) * cam.F, ((x * ry.x + y * ry.y + q * ry.z) / d) * cam.F, 0); };
  let t = 0, X = where(o, p, 0, cam.eye); pr(X, a);
  for (let phi = STEP; phi <= p.phi + STEP; phi += STEP) { const Y = where(o, p, phi, cam.eye); pr(Y, b); const dt = Math.max(a.distanceTo(b) / p.cap, Math.hypot(Y[0] - X[0], Y[1] - X[1], Y[2] - X[2]) / 0.08), t1 = t + dt; for (let k = out.length; k <= t1 && out.length < 1500; k++) out.push(phi - STEP + (STEP * (k - t)) / dt); t = t1; X = Y; a.copy(b); }
  return new Float32Array(out);
};
export type PageState = { p: V3; q: THREE.Quaternion; s: number; cell: number; bend: number; dir: number; lit: number };
const _e = new THREE.Euler(), _q2 = new THREE.Quaternion();
const cache = new Map<string, { pg: Pg[]; tr: Float32Array[] }>();
const plan = (o: S0, kind: BookKind, cam: Cam) => { const key = JSON.stringify([kind, o, cam]); let c = cache.get(key); if (!c) { const pg = pages(o, kind); c = { pg, tr: pg.map((p) => travel(o, p, cam)) }; if (cache.size > 12) cache.clear(); cache.set(key, c); } return c; };
/** every page of the storm at frame f. warm = frames the storm ran before the shot began (a close-up runs slower: it starts as full as the wide shot before it) */
export const stormAt = (o: S0, kind: BookKind, f: number, from: number, shot: number, cam: Cam, eye: V3, k: number): PageState[] => {
  const { pg, tr } = plan(o, kind, cam), pre = Math.max(0, shot - from), boost = Math.min(4, Math.max(1, (cam.F / Math.max(0.5, Math.hypot(eye[0] - o.center[0], eye[2] - o.center[2]) - o.r)) / 950)), run = f < shot ? f - from : pre * boost + (f - Math.max(shot, from));
  return pg.map((p, i) => {
    const T = tr[i], L = T.length - 2, age0 = run - p.dly, age = age0 < 0 ? -1 : age0 % (L + 6); if (age < 0) return { p: o.book, q: new THREE.Quaternion(), s: 0, cell: 0, bend: 0, dir: 0, lit: 0 };
    const a = Math.min(L, Math.floor(age)), phi = lerp(T[a], T[a + 1], clamp01(age - a)), P0 = where(o, p, phi, eye), t = f / 30, out = ss(0, 13, age), th = Math.atan2(P0[0] - o.center[0], P0[2] - o.center[2]);
    const q = new THREE.Quaternion().setFromEuler(_e.set(0.55 * Math.sin(t * 1.5 * p.wob + p.w1) + (p.sp ? 0 : -0.15), th + 0.6 * Math.sin(t * 1.15 * p.wob + p.w2) + (p.sp ? 0 : 0.25), 0.55 * Math.sin(t * 0.9 * p.wob + p.spin), "YXZ")); if (p.sp) q.multiply(_q2.setFromAxisAngle(_d.set(Math.cos(p.dir), Math.sin(p.dir), 0), p.spin + t * TAU * p.sp));
    q.slerp(_q2.setFromEuler(_e.set(-1.35, th, 0.3 * Math.sin(p.w1), "YXZ")), 1 - out);
    const alive = clamp01((k * 1.25 - ((i * 0.618) % 1)) / 0.25), s = p.sc * lerp(0.3, 1, ss(0, 11, age)) * (1 - ss(L - 9, L + 1, age)) * alive * alive * (3 - 2 * alive);
    return { p: P0, q, s, cell: p.cell, bend: p.bend * (0.72 + 0.28 * Math.sin(t * 2.1 * p.wob + p.w2)) * (Math.sin(p.w1 * 3) > 0 ? 1 : -1), dir: p.dir * 0.22 - 0.35, lit: 0.55 + 0.9 * (1 - out) };
  });
};
/** big pages that glide past close to the lens, only above the head and under the book, left to right like the front of the storm */
const nearAt = (o: S0, f: number, from: number, shot: number, cam: Cam, eye: V3, n: number, k: number): PageState[] => {
  const q = rng(o.seed * 31 + 9), z = new V(o.center[0] - eye[0], o.center[1] - eye[1], o.center[2] - eye[2]), L = z.length(); z.divideScalar(L); const rx = new V(-z.z, 0, z.x).normalize(), ry = new V().crossVectors(rx, z), W = 1080 / cam.F, H = 1920 / cam.F, B = new V(o.book[0] - eye[0], o.book[1] - eye[1], o.book[2] - eye[2]), yb = B.dot(ry) / Math.max(0.2, B.dot(z)), face = o.clear / L;
  return Array.from({ length: n }, (_, i) => {
    const u = [q(), q(), q(), q(), q(), q(), q()], d = L * (0.5 + 0.16 * u[0]), sc = 0.62 * Math.min(1.25, d / 0.9) * (0.85 + 0.4 * u[1]), hs = (HALF * 1.2 * sc) / d, lowRoom = yb - 0.1 > -H / 2 - hs * 0.4, up = !lowRoom || i % 3 !== 2, span = W / 2 + hs * 1.3, v = (12 + 8 * u[2]) / cam.F, per = (2 * span) / v, t0 = u[3] * per, run = f - from - 14, start = Math.max(0, shot - from - 14), g = run + t0, cyc = Math.floor(g / per), x = -span + (g - cyc * per) * v, born = cyc * per - t0 >= -1 || start > 40, t = f / 30;
    const lo = face + hs * 1.15, hi = Math.max(lo, H / 2 - hs * 0.1), arch = (x / span) ** 2 * 0.05, y = up ? lerp(lo, hi, 0.25 + 0.75 * u[4]) - arch * 0.5 : Math.min(yb - 0.08 - hs, -H / 2 + hs * (0.1 + 0.5 * u[4])) + arch, P0 = new V(...eye).addScaledVector(z, d).addScaledVector(rx, x * d).addScaledVector(ry, y * d);
    const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rx, ry, z.clone().negate())).multiply(_q2.setFromEuler(_e.set(0.5 * Math.sin(t * 1.1 + u[5] * 6), 0.7 * Math.sin(t * 0.9 + u[6] * 6), -0.35 + 0.5 * Math.sin(t * 0.7 + u[1] * 6))));
    return { p: [P0.x, P0.y, P0.z] as V3, q: Q, s: born && run > 0 ? sc * ss(0.15, 0.6, k) : 0, cell: Math.floor(u[5] * 12), bend: 0.9 * Math.sin(t * 1.3 + u[2] * 6) + 0.5, dir: 0.3 - u[6] * 0.6, lit: 0.5 };
  });
};

// ================================================================ the storm: how the pages look
const PW = 0.172, PH = 0.2293;
const pageGeo = (n: number) => { const g = new THREE.PlaneGeometry(PW, PH, 12, 14); g.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); return g; };
/** (the page coordinates are clamped in the shader: at the rim of an edge-on page they run far out of 0..1, unclamped exp() became infinite and the bloom spread it into a black block)
 * paper that is drawn on both sides, bends in the vertex shader, shines through a little and glows along its edges */
const pageMat = (kind: BookKind) => memo(`w19:storm${kind}`, () => {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: "#ffffff" }), U = { uAtlas: { value: pageAtlas(kind) }, uRim: { value: new THREE.Color(TINT[kind]) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 iA; varying vec2 vPg; varying float vCell; varying float vLit;`)
      .replace("#include <beginnormal_vertex>", `vec2 bd = vec2(cos(iA.y), sin(iA.y)); float bu = dot(position.xy, bd), bk = iA.x / ${PH.toFixed(3)}, ba = bu * bk;
vec3 objectNormal = vec3(-sin(ba) * bd, cos(ba));`)
      .replace("#include <begin_vertex>", `float bs = abs(ba) < 0.002 ? bu : sin(ba) / bk; vec3 transformed = vec3(position.xy + bd * (bs - bu), abs(ba) < 0.002 ? 0.0 : (1.0 - cos(ba)) / bk);
vPg = uv; vCell = iA.z; vLit = iA.w;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform sampler2D uAtlas; uniform vec3 uRim; varying vec2 vPg; varying float vCell; varying float vLit;`)
      .replace("#include <map_fragment>", `vec2 pg = clamp(vPg, 0.0, 1.0); vec2 pu = vec2(gl_FrontFacing ? pg.x : 1.0 - pg.x, pg.y); float pc = gl_FrontFacing ? vCell : mod(vCell + 5.0, 12.0);
vec2 cell = vec2(mod(floor(pc + 0.5), 4.0), 2.0 - floor((pc + 0.5) / 4.0)); vec4 pt = texture2D(uAtlas, (cell + 0.004 + pu * 0.992) / vec2(4.0, 3.0)); diffuseColor.rgb *= pt.rgb;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
vec2 pe = min(pg, 1.0 - pg) * vec2(0.75, 1.0); float ed = min(pe.x, pe.y);
totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(1.0), uRim, 0.45) * (0.16 + 0.3 * vLit) + uRim * (1.7 * exp(-ed * 70.0) + 0.28 * exp(-ed * 14.0)) * vLit;`)
      .replace("#include <opaque_fragment>", "outgoingLight = any(isnan(outgoingLight)) ? vec3(0.0) : clamp(outgoingLight, vec3(0.0), vec3(1.9));\n#include <opaque_fragment>");   // a page that flies past the lamp must not burn a hole into the bloom
  };
  m.customProgramCacheKey = () => "w19page"; return m;
});
const signGeo = (n: number) => { const g = new THREE.PlaneGeometry(1, 1); g.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); return g; };
const signMat = (kind: BookKind) => memo(`w19:sign${kind}`, () => {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: true }), U = { uAtlas: { value: signAtlas(kind) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 iA; attribute vec3 iC; varying vec2 vPg; varying vec4 vA; varying vec3 vC;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPg = uv; vA = iA; vC = iC;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uAtlas; varying vec2 vPg; varying vec4 vA; varying vec3 vC;").replace("#include <map_fragment>", "vec4 sg = texture2D(uAtlas, (vec2(mod(vA.x, 4.0), 3.0 - floor((vA.x + 0.5) / 4.0)) + clamp(vPg, 0.01, 0.99)) / 4.0); if (sg.a < 0.45) discard; diffuseColor = vec4(sg.rgb / max(sg.a, 0.4) * vC, 1.0);"); };
  m.customProgramCacheKey = () => "w19sign"; return m;
});
const _m = new THREE.Matrix4(), _p = new V(), _s = new V();
const useInst = (key: string, geo: (n: number) => THREE.BufferGeometry, mat: THREE.Material, n: number, order = 0) => useMemo(() => { const im = new THREE.InstancedMesh(geo(Math.max(1, n)), mat, Math.max(1, n)); im.frustumCulled = false; im.layers.set(NOINK); im.renderOrder = order; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return im; }, [key, mat, n]);   // eslint-disable-line react-hooks/exhaustive-deps

/** letters, numbers, pictures that leave the pages and are drawn into the two temples */
const Signs: React.FC<{ kind: BookKind; f: number; from: number; o: S0; cam: Cam; eye: V3; n: number; k: number }> = ({ kind, f, from, o, cam, eye, n, k }) => {
  const im = useInst(`s${kind}`, signGeo, signMat(kind), n, 8), a = im.geometry.attributes.iA as THREE.InstancedBufferAttribute, c = im.geometry.attributes.iC as THREE.InstancedBufferAttribute, q = rng(o.seed * 13 + 3), z = new V(o.center[0] - eye[0], o.center[1] - eye[1], o.center[2] - eye[2]), L = z.length(); z.divideScalar(L); const rx = new V(-z.z, 0, z.x).normalize(), ry = new V().crossVectors(rx, z), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rx, ry, z.clone().negate())), col = new THREE.Color(), slow = Math.max(1, cam.F / L / 1050), big = kind === "dict" ? 1.25 : 1;
  for (let i = 0; i < n; i++) {
    const u = [q(), q(), q(), q(), q(), q()], life = (38 + 26 * u[0]) * slow, run = f - from - 12 - u[1] * life * 1.3, t = run < 0 ? -1 : (run % life) / life, side = i % 2 ? 1 : -1, e = Math.pow(Math.max(0, t), 1.55), x0 = 0.27 + 0.3 * u[2], y0 = -0.42 + 0.95 * u[3], x = lerp(x0, 0.168, e) + 0.07 * Math.sin(e * Math.PI) * (u[4] - 0.2), y = lerp(y0, 0.035, e) + 0.12 * Math.sin(e * Math.PI) * (u[4] - 0.5), d = lerp(0.24 * u[5] - 0.02, -0.01, e), sz = lerp(0.082, 0.022, Math.pow(Math.max(0, t), 2)) * big * (0.8 + 0.45 * u[4]) * ss(0, 0.16, t) * (1 - ss(0.95, 1, t)) * (t < 0 ? 0 : 1) * ss(0, 0.5, k);
    _p.set(...o.center).addScaledVector(rx, x * side).addScaledVector(ry, y).addScaledVector(z, -d); im.setMatrixAt(i, _m.compose(_p, _q2.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(_d.set(0, 0, 1), 0.5 * Math.sin(f / 17 + i))), _s.setScalar(sz)));
    col.set(SIGN[kind][i % 3]).multiplyScalar(1.15 + 0.9 * e); a.setXYZW(i, Math.floor(u[2] * 97 + i) % 16, ss(0, 0.2, t) * (1 - ss(0.94, 1, t)), 0, 0); c.setXYZ(i, col.r, col.g, col.b);
  }
  im.instanceMatrix.needsUpdate = true; a.needsUpdate = true; c.needsUpdate = true; return n > 0 ? <primitive object={im} dispose={null} /> : null;
};
export const PageStorm: React.FC<StormProps> = ({ kind, f, from, book, center, r: R0, h: H0, n = 96, k = 1, seed = 1, eye: E, near = 6, signs = 44, clear = 0.27, head }) => {
  const st = useStage(), F = (c: { fov: number }) => 960 / Math.tan((c.fov * D2R) / 2), v3 = (v: ArrayLike<number>) => [v[0], v[1], v[2]] as V3, eye = E ?? v3(st.cam.pos as unknown as number[]), cam0: Cam = { eye: v3(st.cam0.pos as unknown as number[]), F: F(st.cam0) }, hw = (Math.hypot(...center.map((x, i) => x - cam0.eye[i])) * 540) / cam0.F, r = R0 ?? Math.min(0.62, Math.max(0.43, hw * 1.35)), h = H0 ?? Math.min(1.15, Math.max(0.75, hw * 2.6)), o: S0 = { book, center, r, h, n, seed, clear, bw: BOOK[kind].w }, shot = f - st.lf, N = n + near;
  const im = useInst(`p${kind}`, pageGeo, pageMat(kind), N), a = im.geometry.attributes.iA as THREE.InstancedBufferAttribute, L = f < from || k <= 0 ? [] : [...stormAt(o, kind, f, from, shot, cam0, eye, k), ...nearAt(o, f, from, shot, { eye, F: F(st.cam) }, eye, near, k)];
  for (let i = 0; i < N; i++) { const p = L[i], s = p?.s ?? 0; im.setMatrixAt(i, _m.compose(_p.set(...(p?.p ?? book)), p?.q ?? _q2.identity(), _s.setScalar(Math.max(s, 1e-5)))); if (p) a.setXYZW(i, p.bend, p.dir, p.cell, p.lit); }
  im.visible = L.length > 0; im.instanceMatrix.needsUpdate = true; a.needsUpdate = true;
  return (<><primitive object={im} dispose={null} />{f >= from ? <Signs kind={kind} f={f} from={from} o={head ? { ...o, center: head } : o} cam={cam0} eye={eye} n={signs} k={k} /> : null}</>);
};

// ================================================================ the light of the book
export type LightProps = { f: number; from: number; book: V3; center?: V3; k?: number; color?: string };
/** the key light of LookRig as if it came from the book: <LookRig {...stormKey(book, face, eye?)} .../> (people are printed: they take light only from the key) */
export const stormKey = (book: V3, center: V3, color = "#ffd08a") => ({ keyColor: color, target: center, sunWorld: [(book[0] - center[0]) * 1.1 + 0.28, Math.max(-0.12, (book[1] - center[1]) * 0.35 + 0.3), book[2] - center[2] + 0.35] as V3 });
const haloMat = (c: string, q: number) => memo(`w19:halo${c}${q}`, () => new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(c), transparent: true, opacity: q / 40, depthWrite: false, blending: THREE.AdditiveBlending }));
export const StormLight: React.FC<LightProps> = ({ f, from, book, center, k = 1, color = "#ffc46a" }) => {
  const cp = useStage().cam.pos as unknown as V3, cd = new V(book[0] - cp[0], 0, book[2] - cp[2]).normalize().multiplyScalar(0.13);   // the glow stands behind the book: it never washes out the cover and the hand
  const on = k * ss(from - 2, from + 7, f), fl = 1 + 0.05 * Math.sin(f / 3.1) + 0.04 * Math.sin(f / 7.3), up: V3 = center ? [lerp(book[0], center[0], 0.35), book[1] + 0.24, lerp(book[2], center[2], 0.35)] : [book[0], book[1] + 0.22, book[2]], n = 46;
  const im = useInst("dust", (m) => { const g = new THREE.OctahedronGeometry(1, 0); void m; return g; }, memo(`w19:dust${color}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.9), toneMapped: true })), n), q = rng(71);
  for (let i = 0; i < n; i++) { const u = [q(), q(), q(), q()], life = 46 + 40 * u[0], a = f - from - u[1] * 60, t = a < 0 ? 1 : (a % life) / life, an = u[2] * TAU + t * 2.2, R = 0.05 + 0.3 * t * (0.4 + u[3]); im.setMatrixAt(i, _m.compose(_p.set(book[0] + Math.cos(an) * R, book[1] + 0.02 + (0.12 + 0.42 * u[3]) * t, book[2] + Math.sin(an) * R), _q2.identity(), _s.setScalar(Math.max(1e-5, 0.0032 * (0.5 + u[0]) * Math.sin(Math.PI * t) * on)))); } im.instanceMatrix.needsUpdate = true;
  if (on <= 0.01) return null; const Q = (x: number) => Math.max(1, Math.round(x * 40 * on * fl));
  return (<><pointLight position={up} color={color} intensity={1.6 * on * fl} distance={4.5} decay={1.6} /><pointLight position={[book[0], book[1] + 0.07, book[2] + 0.02]} color={color} intensity={0.03 * on * fl} distance={1.1} decay={1.8} />
    <sprite position={[book[0] + cd.x, book[1] + 0.03, book[2] + cd.z]} scale={[0.95, 0.62, 1]} material={haloMat(color, Q(0.3))} layers={NOINK} renderOrder={6} /><sprite position={[book[0] + cd.x, book[1] + 0.02, book[2] + cd.z]} scale={[0.36, 0.2, 1]} material={haloMat("#fff0cc", Q(0.34))} layers={NOINK} renderOrder={6} /><primitive object={im} dispose={null} /></>);
};

// ================================================================ the big readable page
export type PageTex = "names" | "banks" | "money" | "tony" | "italian";
export const PAGE = { w: 0.3, h: (0.3 * BIGPAGE.h) / BIGPAGE.w };
const sheetGeo = () => memo("w19:sheet", () => {
  const g = new THREE.PlaneGeometry(PAGE.w, PAGE.h, 24, 32), p = g.attributes.position as THREE.BufferAttribute, q = rng(5), jag = Array.from({ length: 33 }, () => q());
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = x / PAGE.w, v = y / PAGE.h, row = Math.round((0.5 - v) * 32); p.setZ(i, 0.02 * (u + 0.5) * (1 - u) * Math.sin((u + 0.5) * 2.6) + 0.028 * Math.pow(Math.max(0, u + v), 3) + 0.004 * Math.sin(v * 7 + u * 3)); if (u < -0.499) p.setX(i, x + 0.0035 * jag[row]); } g.computeVertexNormals(); return g;
});
const sheetMat = (tex: PageTex) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide }), B = bigPage(tex), U = { uPaper: { value: B.paper }, uInk: { value: B.ink }, uOrd: { value: B.order }, uRed: { value: B.red }, uP: { value: 1 }, uGl: { value: 0 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPg;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPg = uv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uPaper, uInk, uOrd, uRed; uniform float uP, uGl; varying vec2 vPg;").replace("#include <map_fragment>", `vec3 pa = texture2D(uPaper, vPg).rgb; float od = texture2D(uOrd, vPg).r; vec4 rd = texture2D(uRed, vPg);
if (gl_FrontFacing) { pa = mix(pa, texture2D(uInk, vPg).rgb, smoothstep(-0.004, 0.004, uP * 1.03 - od - 0.004)); float ro = rd.r / max(rd.g, 0.05); pa = mix(pa, vec3(0.56, 0.018, 0.012), rd.g * 0.93 * smoothstep(-0.004, 0.004, uP * 1.03 - ro - 0.004) * step(0.03, rd.g)); } else pa *= 0.92;
diffuseColor.rgb *= pa;`).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.9, 0.72) * uGl;"); };
  m.customProgramCacheKey = () => "w19sheet"; return { m, U }; };
export const Page: React.FC<{ kind?: "note"; tex: PageTex; matrix: THREE.Matrix4; p?: number; /** 0..1 the page shines by itself (dark room) */ glow?: number }> = ({ tex, matrix, p = 1, glow = 0.35 }) => { const { m, U } = useMemo(() => sheetMat(tex), [tex]); U.uP.value = clamp01(p); U.uGl.value = glow; return <group matrixAutoUpdate={false} matrix={matrix}><mesh geometry={sheetGeo()} material={m} castShadow receiveShadow layers={NOINK} /></group>; };
