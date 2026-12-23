// READY (agent A) - What If 16 "Everything You Said Came True": THE CAT AND THE SMALL DOG, plus the little rig kit the horse and the umbrella share.
// Same print look as <Dog> in cast/people.tsx: flat fills (ToonMat), an off-register plate, a brush ink hull. Render-safe: everything is a pure function of the props.
//   <Cat t={t} pose="sit" position={[x, floorY, z]} rotationY={20} look={[15, 5]} color="#e0a050" patch="#a8602c" />        <PetDog .../> takes exactly the same props
//   pose   sit | stand | lie | hang.  Origin = on the floor between the paws, +z forward, +y up, +x = the animal's left. For "hang" the origin is the point just under the
//          dangling hind paws and the front paws hold a shaft that passes through GRIP.cat / GRIP.dog ([0, y, 0]): put <PetUmbrella> there, or simply use <Floater> (pets.tsx)
//   look   [yaw, pitch] in degrees, + = to its left, + = up (as in <You>); the head takes about 2/3 of it, the pupils the rest
//   blink  0 open .. 1 closed (left out: blinks by itself from t)    mouth 0..1 = "meow" / open jaw    tail 0 still, 1 idle swish (default), 2 lively
// Sizes: cat 0.38 m sitting, 0.35 standing at the head; dog 0.55 sitting, 0.63 standing.  EYES.cat.sit etc. = the point between the eyes at look [0, 0], scale 1.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { printScreen } from "../You";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, taper, ring, tubePath, facets, geo, smoothNormals, lumpy, k3, INK, mixHex } from "../toon";

export type V3 = [number, number, number];
const D = Math.PI / 180, TAU = Math.PI * 2;
export const vec = (a: V3 | THREE.Vector3) => (Array.isArray(a) ? new THREE.Vector3(...a) : a.clone());
export const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
export const S = (x: number, y = x, z = x) => new THREE.Matrix4().makeScale(x, y, z);
export const Rx = (d: number) => new THREE.Matrix4().makeRotationX(d * D);
export const Ry = (d: number) => new THREE.Matrix4().makeRotationY(d * D);
export const Rz = (d: number) => new THREE.Matrix4().makeRotationZ(d * D);
export const mul = (...m: THREE.Matrix4[]) => m.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
/** rotate about a point */
export const about = (p: V3, ...m: THREE.Matrix4[]) => mul(T(...p), ...m, T(-p[0], -p[1], -p[2]));
export const place = (position: V3 = [0, 0, 0], rotationY = 0, scale = 1) => mul(T(...position), Ry(rotationY), S(scale));
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
/** 0..1 lids of an animal that blinks by itself (any t, also negative) */
export const autoBlink = (t: number, seed = 0, every = 3.4) => {
  const q = t / every + seed * 0.377, k = Math.floor(q), h = Math.abs(Math.sin(k * 91.7 + seed * 13.3)) % 1, u = (q - k - 0.15 - 0.6 * h) * every;
  return u < 0 || u > 0.26 ? 0 : u < 0.08 ? smooth(u / 0.08) : u < 0.13 ? 1 : 1 - smooth((u - 0.13) / 0.13);
};

// ================================================================ kit: geometry
/** one key ring of a body: height, depth, half width, thickness above / below the path */
export type Ring = [y: number, z: number, rx: number, rt: number, rb: number];
export type Surf = { P: (u: number, a: number) => THREE.Vector3; N: (u: number, a: number) => THREE.Vector3 };
const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const numN = (P: Surf["P"], u: number, a: number) => {
  const e = 1e-3, x = P(u, a + e).sub(P(u, a - e)), y = P(Math.min(1, u + e), a).sub(P(Math.max(0, u - e), a));
  return x.cross(y).normalize();
};
/** a skin around a path in the y-z plane. u 0..1 along the path, a = angle round it: 0 = +x (its left), 90 deg = the "top" side (back / face), 270 = belly / throat */
export function loftSurf(rings: Ring[], n = 2.3): Surf {
  const at = (u: number) => {
    const x = clamp01(u) * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(x)), f = x - i;
    const g = (k: number) => rings[Math.min(rings.length - 1, Math.max(0, k))];
    return [0, 1, 2, 3, 4].map((c) => cr(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], f)) as Ring;
  };
  const P = (u: number, a: number) => {
    const r = at(u), r0 = at(Math.max(0, u - 0.02)), r1 = at(Math.min(1, u + 0.02));
    let ty = r1[0] - r0[0], tz = r1[1] - r0[1]; const L = Math.hypot(ty, tz) || 1; ty /= L; tz /= L;
    const c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, 1 / n), h = (s > 0 ? r[3] : r[4]) * s * k;
    return new THREE.Vector3(r[2] * c * k, r[0] + tz * h, r[1] - ty * h);
  };
  const flip = (() => { const p = P(0.5, 0.3), c = P(0.5, 0.3 + Math.PI); return numN(P, 0.5, 0.3).dot(p.sub(c)) < 0 ? -1 : 1; })();
  return { P, N: (u, a) => numN(P, u, a).multiplyScalar(flip) };
}
/** make a closed mesh face outward (signed volume) */
const outward = (g: THREE.BufferGeometry) => {
  const p = g.attributes.position as THREE.BufferAttribute, ix = g.index!.array as Uint32Array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0;
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); v += a.dot(b.cross(c)); }
  if (v < 0) for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; }
  return g;
};
const mesh = (pos: number[], idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); return g; };
/** a closed tube of rings (each ring = a list of points), pinched to a point at both ends */
export function skin(rings: THREE.Vector3[][], lump = 0, seed = 1, size = 0.1) {
  const n = rings[0].length, pos: number[] = [], idx: number[] = [], mid = (r: THREE.Vector3[]) => r.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(n);
  rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
  [0, rings.length - 1].forEach((r, e) => { const c = pos.length / 3, m = mid(rings[r]); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) { const a = r * n + j, b = r * n + ((j + 1) % n); if (e) idx.push(a, b, c); else idx.push(b, a, c); } });
  const g = outward(mesh(pos, idx)); g.computeVertexNormals();
  return lumpy(g, lump, 2 / size, seed);
}
/** the mesh of a loft with rounded ends of depth c0 / c1 */
export const loft = (key: string, rings: Ring[], c0: number, c1: number, o: { n?: number; seg?: number; sub?: number; lump?: number; seed?: number } = {}) => geo(`say:loft:${key}`, () => {
  const s = loftSurf(rings, o.n ?? 2.3), seg = o.seg ?? 26, M = (rings.length - 1) * (o.sub ?? 4), out: THREE.Vector3[][] = [];
  const rg = (u: number) => Array.from({ length: seg }, (_, j) => s.P(u, (j / seg) * TAU));
  const cap = (u: number, u2: number, d: number, th: number) => { const r = rg(u), c = new THREE.Vector3(0, (s.P(u, Math.PI / 2).y + s.P(u, -Math.PI / 2).y) / 2, (s.P(u, Math.PI / 2).z + s.P(u, -Math.PI / 2).z) / 2), q = s.P(u, 0).add(s.P(u, Math.PI)).sub(s.P(u2, 0)).sub(s.P(u2, Math.PI)).normalize(); return r.map((p) => p.sub(c).multiplyScalar(Math.cos(th)).add(c).addScaledVector(q, d * Math.sin(th))); };
  for (const k of [0.98, 0.85, 0.65, 0.45, 0.22]) out.push(cap(0, 0.03, c0, (k * Math.PI) / 2));
  for (let i = 0; i <= M; i++) out.push(rg(i / M));
  for (const k of [0.22, 0.45, 0.65, 0.85, 0.98]) out.push(cap(1, 0.97, c1, (k * Math.PI) / 2));
  return skin(out, o.lump ?? 0.002, o.seed ?? 1, 0.2);
});
/** the surface of sblob(rx, ry, rz, n): u -1..1 = azimuth / 180 deg from +z toward +x, a = elevation (rad) */
export const blobSurf = (rx: number, ry: number, rz: number, n: number): Surf => {
  const P = (u: number, a: number) => { const x = Math.sin(u * Math.PI) * Math.cos(a), y = Math.sin(a), z = Math.cos(u * Math.PI) * Math.cos(a), k = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n); return new THREE.Vector3(x * k * rx, y * k * ry, z * k * rz); };
  return { P, N: (u, a) => { const e = 1e-3, m = P(u + e, a).sub(P(u - e, a)).cross(P(u, a + e).sub(P(u, a - e))).normalize(); return m.dot(P(u, a)) < 0 ? m.negate() : m; } };
};
/** a printed patch lying on a surface: centre (u, a in deg), half sizes; shape(s) = half width along the long axis (-1..1). Its edge dips under the surface, the middle is lifted by `lift` */
export const decal = (key: string, s: Surf, u: number, aDeg: number, du: number, daDeg: number, lift = 0.004, shape: (s: number) => number = (x) => Math.sqrt(Math.max(0, 1 - x * x)), along: "u" | "a" = "u") => geo(`say:decal:${key}`, () => {
  const N = 14, M = 10, pos: number[] = [], idx: number[] = [], nr: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const p = (i / N) * 2 - 1, q = (j / M) * 2 - 1, w = shape(p) * q, uu = u + du * (along === "u" ? p : w), aa = (aDeg + daDeg * (along === "u" ? w : p)) * D, e = Math.max(Math.abs(p), Math.abs(q)), n = s.N(uu, aa), P = s.P(uu, aa).addScaledVector(n, e > 0.99 ? -lift * 0.8 : lift * (1 - 0.45 * e ** 4));
    pos.push(P.x, P.y, P.z); nr.push(n);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const v = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), m = Math.floor(N / 2) * (M + 1) + Math.floor(M / 2);
  if (v(m + M + 1).sub(v(m)).cross(v(m + 1).sub(v(m))).dot(nr[m]) < 0) for (let i = 0; i < idx.length; i += 3) { const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; }
  const g = mesh(pos, idx); g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere(); return g;
});
/** a flat strand swept along points (hair clumps, ears, strands): nrm = the flat side's direction at each point, w / th = half width / half thickness */
export const strand = (key: string, pts: V3[], nrm: V3 | V3[], w: number[], th: number[], sub = 4, seg = 12) => geo(`say:strand:${key}`, () => {
  const c = new THREE.CatmullRomCurve3(pts.map(vec)), M = (pts.length - 1) * sub, out: THREE.Vector3[][] = [];
  const lerpA = (a: number[], u: number) => { const x = u * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * smooth(x - i); };
  for (let i = 0; i <= M; i++) {
    const u = i / M, p = c.getPoint(u), t = c.getTangent(u), n = Array.isArray(nrm[0]) ? (() => { const L = nrm as V3[], x = u * (L.length - 1), k = Math.min(L.length - 2, Math.floor(x)); return vec(L[k]).lerp(vec(L[k + 1]), x - k); })() : vec(nrm as V3);
    const b = t.clone().cross(n).normalize(), m = b.clone().cross(t).normalize(), ww = Math.max(1e-3, lerpA(w, u)), tt = Math.max(7e-4, lerpA(th, u));
    out.push(Array.from({ length: seg }, (_, j) => p.clone().addScaledVector(b, Math.cos((j / seg) * TAU) * ww).addScaledVector(m, Math.sin((j / seg) * TAU) * tt)));
  }
  return skin(out, 0, 1, 0.1);
});
/** a round cap on the unit ball around +z (iris, pupil): half angles in degrees */
const ballCap = (R: number, ax: number, ay: number) => geo(`say:cap:${k3(R, ax, ay)}`, () => {
  const pos: number[] = [0, 0, R], idx: number[] = [], K = 18, M = 4;
  for (let i = 1; i <= M; i++) for (let j = 0; j < K; j++) { const f = (j / K) * TAU, x = (ax * i / M) * Math.cos(f) * D, y = (ay * i / M) * Math.sin(f) * D, r = i === M ? 0.97 : R; pos.push(Math.sin(x) * Math.cos(y) * r, Math.sin(y) * r, Math.cos(x) * Math.cos(y) * r); }
  for (let j = 0; j < K; j++) { idx.push(0, 1 + j, 1 + ((j + 1) % K)); for (let i = 0; i < M - 1; i++) { const a = 1 + i * K + j, b = 1 + i * K + ((j + 1) % K); idx.push(a, a + K, b, b, a + K, b + K); } }
  const g = mesh(pos, idx); g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere(); return g;
});
/** the upper eyelid: a half dome over the unit ball */
export const lidGeo = () => geo("say:lid", () => { const g = new THREE.SphereGeometry(1.2, 20, 8, 0, TAU, 0, Math.PI / 2); const h = new THREE.SphereGeometry(1.08, 20, 8, 0, TAU, 0, Math.PI / 2); const p: number[] = [], ix: number[] = []; [g, h].forEach((q, k) => { const o = p.length / 3, a = q.attributes.position; for (let i = 0; i < a.count; i++) p.push(a.getX(i), a.getY(i), a.getZ(i)); const I = q.index!.array; for (let i = 0; i < I.length; i += 3) k ? ix.push(I[i] + o, I[i + 2] + o, I[i + 1] + o) : ix.push(I[i], I[i + 1], I[i + 2]); }); const n = 21, r0 = 8 * n, r1 = 9 * n + 8 * n; for (let j = 0; j < 20; j++) ix.push(r0 + j, r1 + j, r0 + j + 1, r0 + j + 1, r1 + j, r1 + j + 1); const m = mesh(p, ix); m.computeVertexNormals(); smoothNormals(m); m.computeBoundingSphere(); return m; });

// ================================================================ kit: a model = parts on bones
/** hull = line weight: 1 body line, 0.5 thin, 0.25 finest, 0 none. fine = left out on far copies */
export type Part = { bone: string; role: string; g: THREE.BufferGeometry; m?: THREE.Matrix4; hull?: number; fine?: boolean };
export type Bones = Record<string, THREE.Matrix4>;
/** a bone that is not drawn at this moment */
export const HIDE = new THREE.Matrix4();
export type Baked = { key: string; bone: string; role: string; hull: number; fine: boolean; g: THREE.BufferGeometry };
const mergeInto = (list: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[]) => {
  const pos: number[] = [], nor: number[] = [], hul: number[] = [], idx: number[] = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { g, m } of list) {
    const o = pos.length / 3, p = g.attributes.position, n = g.attributes.normal, h = g.attributes.hullN ?? n, flip = m.determinant() < 0; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); v.fromBufferAttribute(h, i).applyMatrix3(nm).normalize(); hul.push(v.x, v.y, v.z); }
    const ix = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) flip ? idx.push(o + ix[i], o + ix[i + 2], o + ix[i + 1]) : idx.push(o + ix[i], o + ix[i + 1], o + ix[i + 2]);
  }
  const g = mesh(pos, idx); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("hullN", new THREE.Float32BufferAttribute(hul, 3)); g.computeBoundingSphere(); return g;
};
const BAKED = new Map<string, Baked[]>();
/** merge a model's parts per bone + role + line weight (once per page) */
export const bake = (key: string, make: () => Part[], map?: (bone: string) => { to: string; m: THREE.Matrix4 }): Baked[] => {
  let b = BAKED.get(key);
  if (!b) {
    const G = new Map<string, { q: Omit<Baked, "g">; list: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[] }>();
    for (const p of make()) {
      if (map && p.fine) continue;
      const t = map ? map(p.bone) : { to: p.bone, m: new THREE.Matrix4() }, hull = p.hull ?? 1, fine = !!p.fine, k = `${t.to}|${p.role}|${hull}|${fine}`;
      if (!G.has(k)) G.set(k, { q: { key: k, bone: t.to, role: p.role, hull, fine }, list: [] });
      G.get(k)!.list.push({ g: p.g, m: t.m.clone().multiply(p.m ?? new THREE.Matrix4()) });
    }
    b = [...G.values()].map(({ q, list }) => ({ ...q, g: mergeInto(list) })); BAKED.set(key, b);
  }
  return b;
};
type Mats = { fill: Map<string, ToonMat>; plate: Map<string, ToonMat>; hull: Map<number, THREE.ShaderMaterial> };
/** draws a baked model: root = model space -> world, line = ink width in model metres, far = no plate, no fine parts */
export const Print: React.FC<{ model: Baked[]; bones: Bones; root: THREE.Matrix4; colors: Record<string, string>; line: number; mid?: V3; shadows?: boolean; far?: boolean }> = ({ model, bones, root, colors, line, mid = [0, 0.3, 0], shadows = true, far }) => {
  const st = useContext(StageCtx), { gl } = useThree();
  const M = useMemo<Mats>(() => ({ fill: new Map(), plate: new Map(), hull: new Map() }), []);
  useEffect(() => () => { [M.fill, M.plate, M.hull].forEach((x) => x.forEach((m) => m.dispose())); }, [M]);
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day, size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const K = root.getMaxScaleOnAxis(), screen = printScreen(st, W, H, vec(mid).applyMatrix4(root)), off = { w: line * 1.3 * K, min: 2.2, max: 12, push: line * 2.5 * K };
  Object.keys(colors).forEach((r, i) => { for (const pl of far ? [false] : [false, true]) { const B = pl ? M.plate : M.fill; let m = B.get(r); if (!m) { m = makeToon({ plate: pl }); B.set(r, m); } setToon(m, { color: colors[r], gain: cl.gain, tint: cl.tint, seed: i * 2.3 + 1, screen, off }); } });
  for (const h of [1, 0.5, 0.25]) { let m = M.hull.get(h); if (!m) { m = makeHull(); M.hull.set(h, m); } setHull(m, { res: [W, H], width: line * (h === 1 ? 1 : h === 0.5 ? 0.62 : 0.36) * K, pxMin: h === 1 ? 1.5 : h === 0.5 ? 1 : 0.8, pxMax: h === 1 ? 9 : h === 0.5 ? 5.4 : 3.6, pxScale, seed: 2.1 + h, ink: untone(INK), wob: h === 1 ? 0.32 : 0.2 }); }
  return (<>{model.map((p) => {
    const b = bones[p.bone]; if (!b || b === HIDE || (far && p.fine)) return null;
    return (
      <group key={p.key} matrixAutoUpdate={false} matrix={root.clone().multiply(b)}>
        <mesh geometry={p.g} material={M.fill.get(p.role)} castShadow={shadows} receiveShadow={shadows} layers={NOINK} />
        {!far && <mesh geometry={p.g} material={M.plate.get(p.role)} receiveShadow={shadows} layers={NOINK} renderOrder={1} />}
        {p.hull > 0 && <mesh geometry={p.g} material={M.hull.get(p.hull)} layers={NOINK} renderOrder={2} />}
      </group>
    );
  })}</>);
};

// ================================================================ kit: eyes and limbs
/** eye parts on bones eye{side} (unit ball), pup{side}, lid{side}; roles white / iris / ink / lidRole */
export const eyeParts = (side: "L" | "R", lidRole: string, iris: [number, number], pupil: [number, number]): Part[] => [
  { bone: `eye${side}`, role: "white", g: sblob(1, 1, 1, 2, 0, 3, 24), hull: 0.5 }, { bone: `pup${side}`, role: "iris", g: ballCap(1.07, ...iris), hull: 0 }, { bone: `pup${side}`, role: "ink", g: ballCap(1.14, ...pupil), hull: 0 },
  { bone: `lid${side}`, role: lidRole, g: lidGeo(), hull: 0.5 },
];
/** eye matrices: at = the eye frame (centre, facing +z), r = radii of the ball, gaze in deg (yaw to its left, pitch up), open = how far the resting lid is raised, close = how far down it goes, tilt = the outer corner hangs (kind eyes), deg */
export const eyeBones = (B: Bones, side: "L" | "R", at: THREE.Matrix4, r: V3, gaze: [number, number], blink: number, open = 44, close = 62, tilt = 9) => {
  const e = at.clone().multiply(S(...r)); B[`eye${side}`] = e;
  B[`pup${side}`] = mul(e, Ry(Math.max(-32, Math.min(32, gaze[0]))), Rx(-Math.max(-26, Math.min(26, gaze[1]))));
  B[`lid${side}`] = mul(e, Rz(side === "L" ? -tilt : tilt), Rx(-open + (open + close) * clamp01(blink)));
};
/** bone of a limb whose mesh hangs from y = 0 to y = -L: from joint a to joint b (stretches a little when |ab| != L) */
export const limb = (a: THREE.Vector3, b: THREE.Vector3, L: number) => {
  const y = a.clone().sub(b), d = Math.max(1e-4, y.length()); y.divideScalar(d); const x = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x); if (x.lengthSq() < 1e-4) x.set(0, 0, 1).addScaledVector(y, -y.z); x.normalize();
  return new THREE.Matrix4().makeBasis(x, y.clone().multiplyScalar(d / L), x.clone().cross(y)).setPosition(a);
};
export type PetProps = { position?: V3; rotationY?: number; scale?: number; t: number; pose?: "sit" | "stand" | "hang" | "lie"; color?: string; patch?: string; look?: [number, number]; blink?: number; mouth?: number; tail?: number; shadows?: boolean };
export type PetKind = "cat" | "dog";
type PoseName = NonNullable<PetProps["pose"]>;

// ================================================================ the two animals: numbers (metres, side +1 = its left)
type PoseDef = { torso: Ring[]; caps: [number, number]; head: [y: number, z: number, pitch: number]; front: [V3, V3, V3]; rear: [V3, V3, V3]; pawF: V3; pawR: V3; haunch: V3; haunchRot: number; tail: V3; curl: [number, number][] };
type Def = { rL: [number, number]; fr: [number, number, number]; rr: [number, number, number]; paw: V3; haunch: V3; tailSeg: number; tailR: [number, number]; eye: { at: V3; yaw: number; r: V3 }; head: V3; headN: number; poses: Record<PoseName, PoseDef> };
const CURL_SIT: [number, number][] = [[140, 0], [108, 0], [80, 0], [52, 0], [26, 0], [4, 8], [-14, 24]];
const CAT: Def = {
  rL: [0.078, 0.082], fr: [0.027, 0.021, 0.018], rr: [0.034, 0.024, 0.018], paw: [0.022, 0.016, 0.03], haunch: [0.036, 0.055, 0.064], tailSeg: 0.042, tailR: [0.02, 0.0125],
  eye: { at: [0.039, 0.01, 0.0645], yaw: 17, r: [0.0225, 0.025, 0.014] }, head: [0.09, 0.071, 0.074], headN: 2.5,
  poses: {
    sit: { torso: [[0.045, -0.052, 0.072, 0.062, 0.06], [0.085, -0.044, 0.079, 0.07, 0.062], [0.135, -0.02, 0.068, 0.057, 0.056], [0.185, 0.006, 0.053, 0.044, 0.046], [0.22, 0.018, 0.042, 0.035, 0.037]], caps: [0.041, 0.03], head: [0.262, 0.036, 0], front: [[0.035, 0.155, 0.035], [0.039, 0.088, 0.048], [0.034, 0.022, 0.052]], pawF: [0.034, 0.0155, 0.066], rear: [[0.056, 0.075, -0.04], [0.062, 0.07, 0.01], [0.064, 0.025, 0.0]], pawR: [0.069, 0.0155, 0.046], haunch: [0.056, 0.055, -0.022], haunchRot: 0, tail: [0, 0.024, -0.102], curl: CURL_SIT },
    stand: { torso: [[0.205, -0.14, 0.045, 0.042, 0.044], [0.205, -0.1, 0.06, 0.05, 0.055], [0.2, -0.03, 0.061, 0.05, 0.06], [0.2, 0.05, 0.06, 0.052, 0.06], [0.215, 0.1, 0.05, 0.05, 0.05], [0.245, 0.13, 0.042, 0.038, 0.04]], caps: [0.03, 0.03], head: [0.282, 0.162, 0], front: [[0.036, 0.185, 0.082], [0.039, 0.108, 0.076], [0.035, 0.026, 0.082]], pawF: [0.035, 0.0155, 0.096], rear: [[0.037, 0.185, -0.105], [0.043, 0.112, -0.082], [0.039, 0.026, -0.112]], pawR: [0.039, 0.0155, -0.098], haunch: [0.035, 0.172, -0.094], haunchRot: 0, tail: [0, 0.222, -0.165], curl: [[180, 30], [180, 55], [180, 78], [180, 92], [0, 82], [0, 68], [0, 60]] },
    lie: { torso: [[0.063, -0.14, 0.058, 0.05, 0.052], [0.068, -0.09, 0.077, 0.062, 0.062], [0.068, -0.01, 0.072, 0.06, 0.062], [0.082, 0.05, 0.058, 0.052, 0.058], [0.12, 0.085, 0.045, 0.04, 0.043]], caps: [0.04, 0.03], head: [0.17, 0.105, 0], front: [[0.042, 0.07, 0.05], [0.054, 0.024, 0.03], [0.04, 0.019, 0.112]], pawF: [0.04, 0.0155, 0.128], rear: [[0.05, 0.07, -0.085], [0.06, 0.06, -0.04], [0.064, 0.022, -0.05]], pawR: [0.075, 0.0155, -0.012], haunch: [0.055, 0.056, -0.076], haunchRot: 0, tail: [0, 0.03, -0.175], curl: CURL_SIT },
    hang: { torso: [[0.166, -0.014, 0.056, 0.05, 0.052], [0.21, -0.014, 0.064, 0.052, 0.06], [0.265, -0.012, 0.057, 0.046, 0.05], [0.315, -0.006, 0.047, 0.04, 0.042], [0.345, 0.004, 0.038, 0.033, 0.035]], caps: [0.045, 0.025], head: [0.386, 0.042, 4], front: [[0.04, 0.318, -0.008], [0.104, 0.432, -0.03], [0.026, 0.546, -0.012]], pawF: [0.015, 0.565, 0], rear: [[0.034, 0.172, -0.012], [0, 0, 0], [0, 0, 0]], pawR: [0, 0, 0], haunch: [0.036, 0.168, -0.004], haunchRot: 65, tail: [0, 0.158, -0.056], curl: [[165, -35], [140, -50], [120, -58], [110, -52], [105, -30], [100, 0], [95, 30]] },
  },
};
const DOG: Def = {
  rL: [0.115, 0.118], fr: [0.045, 0.035, 0.029], rr: [0.055, 0.038, 0.029], paw: [0.034, 0.022, 0.045], haunch: [0.052, 0.085, 0.09], tailSeg: 0.036, tailR: [0.024, 0.0145],
  eye: { at: [0.04, 0.026, 0.0835], yaw: 15, r: [0.0205, 0.0235, 0.014] }, head: [0.095, 0.086, 0.098], headN: 2.5,
  poses: {
    sit: { torso: [[0.075, -0.1, 0.1, 0.085, 0.085], [0.14, -0.085, 0.113, 0.1, 0.1], [0.23, -0.045, 0.1, 0.085, 0.09], [0.32, -0.005, 0.08, 0.07, 0.074], [0.39, 0.018, 0.062, 0.055, 0.057]], caps: [0.072, 0.03], head: [0.462, 0.05, 0], front: [[0.055, 0.3, 0.04], [0.06, 0.165, 0.065], [0.054, 0.035, 0.078]], pawF: [0.054, 0.0215, 0.096], rear: [[0.08, 0.12, -0.06], [0.09, 0.11, 0.02], [0.092, 0.035, 0.0]], pawR: [0.103, 0.0215, 0.075], haunch: [0.086, 0.085, -0.035], haunchRot: 0, tail: [0.02, 0.035, -0.17], curl: [[165, 10], [155, 25], [145, 40], [140, 52], [135, 62], [130, 66], [130, 66]] },
    stand: { torso: [[0.385, -0.235, 0.078, 0.07, 0.072], [0.38, -0.16, 0.107, 0.094, 0.1], [0.375, 0, 0.11, 0.1, 0.105], [0.385, 0.13, 0.108, 0.1, 0.105], [0.42, 0.195, 0.082, 0.077, 0.082], [0.475, 0.235, 0.062, 0.057, 0.06]], caps: [0.05, 0.03], head: [0.545, 0.285, 0], front: [[0.066, 0.345, 0.165], [0.069, 0.185, 0.158], [0.066, 0.036, 0.168]], pawF: [0.066, 0.0215, 0.186], rear: [[0.066, 0.31, -0.18], [0.073, 0.16, -0.14], [0.068, 0.036, -0.185]], pawR: [0.068, 0.0215, -0.167], haunch: [0.062, 0.318, -0.155], haunchRot: 0, tail: [0, 0.43, -0.262], curl: [[180, 35], [180, 52], [180, 66], [180, 78], [180, 88], [0, 84], [0, 78]] },
    lie: { torso: [[0.092, -0.215, 0.088, 0.08, 0.082], [0.1, -0.13, 0.112, 0.094, 0.095], [0.1, 0, 0.106, 0.09, 0.094], [0.128, 0.09, 0.086, 0.078, 0.084], [0.195, 0.14, 0.063, 0.057, 0.06]], caps: [0.055, 0.03], head: [0.27, 0.178, 0], front: [[0.068, 0.11, 0.085], [0.088, 0.04, 0.05], [0.068, 0.0295, 0.195]], pawF: [0.068, 0.0215, 0.218], rear: [[0.09, 0.11, -0.14], [0.1, 0.1, -0.06], [0.1, 0.035, -0.08]], pawR: [0.118, 0.0215, -0.03], haunch: [0.09, 0.08, -0.125], haunchRot: 0, tail: [0, 0.055, -0.262], curl: [[165, 5], [150, 0], [135, 0], [120, 8], [105, 18], [95, 25], [95, 25]] },
    hang: { torso: [[0.24, -0.018, 0.086, 0.078, 0.08], [0.3, -0.018, 0.1, 0.085, 0.092], [0.385, -0.016, 0.09, 0.075, 0.08], [0.455, -0.008, 0.073, 0.064, 0.067], [0.505, 0.005, 0.057, 0.051, 0.054]], caps: [0.065, 0.03], head: [0.57, 0.052, 4], front: [[0.062, 0.455, -0.012], [0.158, 0.625, -0.05], [0.042, 0.79, -0.018]], pawF: [0.024, 0.815, 0], rear: [[0.05, 0.245, -0.014], [0, 0, 0], [0, 0, 0]], pawR: [0, 0, 0], haunch: [0.052, 0.245, -0.004], haunchRot: 65, tail: [0, 0.225, -0.08], curl: [[160, -25], [135, -38], [115, -40], [105, -30], [100, -10], [95, 10], [90, 25]] },
  },
};
const DEF = { cat: CAT, dog: DOG };
// lift the hanging pose so that the lowest hind paw just reaches y = 0 at the bottom of its swing
for (const [d, up] of [[CAT, 0.026], [DOG, 0.043]] as [Def, number][]) { const q = d.poses.hang, y = (p: V3): V3 => [p[0], p[1] + up, p[2]]; q.torso = q.torso.map((r): Ring => [r[0] + up, r[1], r[2], r[3], r[4]]); q.head = [q.head[0] + up, q.head[1], q.head[2]]; q.front = q.front.map(y) as [V3, V3, V3]; q.pawF = y(q.pawF); q.rear = [y(q.rear[0]), q.rear[1], q.rear[2]]; q.haunch = y(q.haunch); q.tail = y(q.tail); }
/** the point the hanging paws hold (animal space, scale 1) */
export const GRIP: Record<PetKind, V3> = { cat: [0, CAT.poses.hang.pawF[1], 0], dog: [0, DOG.poses.hang.pawF[1], 0] };
const eyePt = (k: PetKind, p: PoseName): V3 => { const d = DEF[k], h = d.poses[p].head, e = d.eye.at, m = mul(T(0, h[0], h[1]), Rx(h[2])); return new THREE.Vector3(0, e[1], e[2]).applyMatrix4(m).toArray() as V3; };
/** the point between the eyes (animal space, scale 1, look [0, 0]) */
export const EYES: Record<PetKind, Record<PoseName, V3>> = { cat: { sit: eyePt("cat", "sit"), stand: eyePt("cat", "stand"), hang: eyePt("cat", "hang"), lie: eyePt("cat", "lie") }, dog: { sit: eyePt("dog", "sit"), stand: eyePt("dog", "stand"), hang: eyePt("dog", "hang"), lie: eyePt("dog", "lie") } };

// ---------------------------------------------------------------- parts
const SIDES = [["L", 1], ["R", -1]] as ["L" | "R", 1 | -1][];
const catHead = (): Part[] => {
  const H = CAT.head, s = blobSurf(...H, CAT.headN), P: Part[] = [{ bone: "head", role: "fur", g: sblob(...H, CAT.headN, 0.03, 74, 32) }];
  // tabby marks on the brow and the cheeks
  P.push({ bone: "head", role: "patch", g: decal("cat:brow0", s, 0, 58, 0.045, 24, 0.003, undefined, "a"), hull: 0 });
  for (const [n, k] of SIDES) {
    P.push({ bone: "head", role: "patch", g: decal(`cat:brow${n}`, s, k * 0.13, 56, 0.04, 17, 0.003, undefined, "a"), hull: 0 }, { bone: "head", role: "patch", g: decal(`cat:chk1${n}`, s, k * 0.46, -2, 0.085, 5.5, 0.003), hull: 0 }, { bone: "head", role: "patch", g: decal(`cat:chk2${n}`, s, k * 0.46, -22, 0.07, 5, 0.003), hull: 0 });
    P.push({ bone: "head", role: "light", g: sblob(0.027, 0.0215, 0.022, 2.2, 0.03, 75 + k, 18), m: T(k * 0.0185, -0.028, 0.069), hull: 0.5 });
    P.push({ bone: `ear${n}`, role: "fur", g: facets(`cat:ear${n}`, [[-0.033, -0.012, 0.004], [0.033, -0.012, 0.004], [0.022, -0.012, -0.022], [-0.022, -0.012, -0.022], [k * 0.007 - 0.006, 0.062, -0.006], [k * 0.007 + 0.006, 0.062, -0.006], [-0.024, 0.02, 0.006], [0.024, 0.02, 0.006]]) });
    P.push({ bone: `ear${n}`, role: "pink", g: facets(`cat:earIn${n}`, [[-0.019, -0.004, 0.002], [0.019, -0.004, 0.002], [-0.019, -0.004, 0.0105], [0.019, -0.004, 0.0105], [k * 0.006, 0.047, 0.003], [k * 0.006, 0.045, 0.0055]]), hull: 0 });
    P.push(...eyeParts(n, "fur", [50, 50], [27, 40]));
    for (const j of [0, 1]) P.push({ bone: "head", role: "ink", g: tubePath(`cat:wh${n}${j}`, [[k * 0.036, -0.026 - j * 0.009, 0.078], [k * 0.07, -0.02 - j * 0.017, 0.082], [k * 0.112, -0.021 - j * 0.026, 0.068]], 0.0011, 10), hull: 0, fine: true });
  }
  P.push({ bone: "head", role: "pink", g: sblob(0.0125, 0.0085, 0.009, 2.4, 0.03, 77, 14), m: T(0, -0.0135, 0.0905), hull: 0.5 });
  P.push({ bone: "jaw", role: "light", g: sblob(0.022, 0.014, 0.02, 2.2, 0.03, 78, 16), m: T(0, -0.049, 0.064), hull: 0.5 });
  P.push({ bone: "mouth", role: "mouth", g: sblob(1, 1, 1, 2.2, 0, 5, 18), hull: 0.5 }, { bone: "tongue", role: "pink", g: sblob(1, 1, 1, 2, 0, 6, 14), hull: 0 });
  return P;
};
const dogHead = (): Part[] => {
  const H = DOG.head, s = blobSurf(...H, DOG.headN), P: Part[] = [{ bone: "head", role: "fur", g: sblob(...H, DOG.headN, 0.04, 74, 32) }];
  P.push({ bone: "head", role: "patch", g: decal("dog:eyepatch", s, 0.17, 22, 0.13, 30, 0.003), hull: 0 });
  P.push({ bone: "head", role: "light", g: decal("dog:blaze", s, 0, 40, 0.035, 34, 0.003, (x) => 0.75 - 0.35 * x, "a"), hull: 0 });
  P.push({ bone: "head", role: "light", g: sblob(0.052, 0.04, 0.07, 2.5, 0.03, 75, 24), m: T(0, -0.026, 0.092), hull: 0.5 }, { bone: "head", role: "ink", g: sblob(0.022, 0.0165, 0.016, 2.2, 0.05, 76, 14), m: T(0, -0.003, 0.156), hull: 0 });
  P.push({ bone: "jaw", role: "light", g: sblob(0.041, 0.016, 0.056, 2.4, 0.03, 78, 18), m: T(0, -0.012, 0.052), hull: 0.5 }, { bone: "jaw", role: "mouth", g: sblob(0.033, 0.008, 0.046, 2.4, 0, 79, 16), m: T(0, 0.001, 0.052), hull: 0 }, { bone: "jaw", role: "pink", g: sblob(0.021, 0.007, 0.043, 2.2, 0.03, 80, 14), m: mul(T(0, 0.006, 0.06), Rx(4)), hull: 0 });
  for (const [n, k] of SIDES) P.push(...eyeParts(n, k > 0 ? "patch" : "fur", [44, 44], [33, 36]), { bone: `ear${n}`, role: "patch", g: sblob(0.018, 0.072, 0.045, 2.3, 0.06, 79 + k, 18), m: mul(T(k * 0.014, -0.056, 0), Rz(k * 10)) });
  return P;
};
/** limb lengths of a pose: standing, sitting and lying legs keep one length, a hanging animal's arms are stretched */
const lens = (kind: PetKind, pose: PoseName) => { const [a, b, c] = DEF[kind].poses[pose].front, L = (x: V3, y: V3) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); return [L(a, b), L(b, c)]; };
const petParts = (kind: PetKind, pose: PoseName): Part[] => {
  const d = DEF[kind], q = d.poses[pose], fL = lens(kind, pose), thin = pose === "hang" ? 0.88 : 1, cat = kind === "cat", s = loftSurf(q.torso), id = `${kind}:${pose}`, P: Part[] = cat ? catHead() : dogHead(), seed = cat ? 0 : 40, up = pose === "sit" || pose === "hang";
  P.push({ bone: "torso", role: "fur", g: loft(`${id}:torso`, q.torso, ...q.caps, { lump: cat ? 0.0025 : 0.004, seed: 70 }) });
  if (cat) (up ? [0.2, 0.42, 0.64] : [0.24, 0.42, 0.6]).forEach((u, i) => P.push({ bone: "torso", role: "patch", g: decal(`${id}:str${i}`, s, u, 90, 0.05, 66 - i * 6, 0.003, undefined, "a"), hull: 0 }));
  else P.push({ bone: "torso", role: "patch", g: decal(`${id}:saddle`, s, 0.36, 75, 0.17, 52, 0.0045), hull: 0 });
  // the bib: a light chest
  P.push({ bone: "torso", role: "light", g: decal(`${id}:bib`, s, up ? 0.66 : 0.86, 270, up ? 0.3 : 0.12, up ? 40 : 44, cat ? 0.003 : 0.0045), hull: 0 });
  if (!cat) P.push({ bone: "collar", role: "collar", g: ring(0.063, 0.058, 0.026, 0.009, 0, 73, 2.2), hull: 0.5 }, { bone: "collar", role: "tag", g: sblob(0.013, 0.014, 0.005, 2, 0, 74, 14), m: T(0, -0.022, 0.069), hull: 0.5 });
  for (const [n, k] of SIDES) {
    const i = k > 0 ? 0 : 1, w = (a: number, b: number, L: number, sd: number) => taper(a, b, L, 0.03, sd + seed, 0.9, 2.3);
    P.push({ bone: `fu${n}`, role: "fur", g: w(d.fr[0] * thin, d.fr[1] * thin, fL[0], 80 + i) }, { bone: `fl${n}`, role: "fur", g: w(d.fr[1] * thin, d.fr[2] * thin, fL[1], 82 + i) }, { bone: `fp${n}`, role: "light", g: sblob(...d.paw, 2.4, 0.04, 88 + i, 18), hull: 0.5 });
    P.push({ bone: `ru${n}`, role: "fur", g: w(d.rr[0], d.rr[1], d.rL[0], 84 + i) }, { bone: `rl${n}`, role: "fur", g: w(d.rr[1], d.rr[2], d.rL[1], 86 + i) }, { bone: `rp${n}`, role: "light", g: sblob(...d.paw, 2.4, 0.04, 90 + i, 18), hull: 0.5 });
    P.push({ bone: `ha${n}`, role: "fur", g: sblob(...d.haunch, 2.3, 0.04, 92 + i, 22), hull: pose === "hang" ? 0 : 1 });
  }
  const N = q.curl.length; for (let i = 0; i < N; i++) { const r = (x: number) => d.tailR[0] + (d.tailR[1] - d.tailR[0]) * (x / N); P.push({ bone: `t${i}`, role: cat ? (i === N - 1 || i === N - 3 ? "patch" : "fur") : i >= N - 2 ? "light" : "fur", g: taper(r(i), r(i + 1), d.tailSeg, 0.02, 60 + i, 1, 2), hull: 1 }); }
  return P;
};

// ---------------------------------------------------------------- bones
type PoseIn = { kind: PetKind; pose: PoseName; t: number; look: [number, number]; blink: number; mouth: number; tail: number; seed: number };
export const petBones = ({ kind, pose, t, look, blink, mouth, tail, seed }: PoseIn): Bones => {
  const d = DEF[kind], q = d.poses[pose], cat = kind === "cat", hang = pose === "hang", B: Bones = {}, ph = seed * 1.7;
  // hanging: the body swings a little about the paws, which stay on the shaft
  const body = hang ? about(GRIP[kind], Rz(3 * Math.sin(t * 1.9 + ph)), Rx(3 * Math.sin(t * 1.5 + 1 + ph))) : new THREE.Matrix4();
  const br = 1 + 0.012 * Math.sin(t * 2.4 + ph), mid = q.torso[2];
  B.torso = mul(body, about([0, mid[0], mid[1]], S(br, 1, br)));
  const bp = (p: V3, k: number) => new THREE.Vector3(p[0] * k, p[1], p[2]).applyMatrix4(body);
  // head: 2/3 of the look, the pupils the rest
  const yaw = look[0] * 0.66 + 2.5 * Math.sin(t * 0.7 + ph), pit = look[1] * 0.6 + 1.5 * Math.sin(t * 0.9 + 2 + ph), roll = 2 * Math.sin(t * 0.53 + ph) - (hang ? 2 * Math.sin(t * 1.9 + ph) : 0);
  const hy = q.head[0] - (cat ? 0.03 : 0.045), hz = q.head[1] - 0.01;
  const head = mul(body, T(0, hy, hz), Ry(yaw), Rx(q.head[2] - pit), Rz(roll), T(0, q.head[0] - hy, q.head[1] - hz)); B.head = head;
  for (const [n, k] of SIDES) {
    const e = d.eye; eyeBones(B, n, mul(head, T(k * e.at[0], e.at[1], e.at[2]), Ry(k * e.yaw), Rx(-3)), e.r, [look[0] * 0.55 - k * e.yaw * 0.75, look[1] * 0.6 + 2], blink);
    const tw = 6 * Math.max(0, Math.sin(t * 1.3 + ph + k * 2)) ** 12;
    B[`ear${n}`] = cat ? mul(head, T(k * 0.054, 0.058, -0.004), Ry(k * 16), Rz(-k * (20 + tw)), Rx(-4)) : mul(head, T(k * 0.074, 0.052, -0.018), Rz(k * (14 + tw + (hang ? 4 * Math.sin(t * 1.9 + ph - 0.7) : 0))), Rx(6));
  }
  const m = clamp01(mouth);
  if (cat) {
    B.jaw = mul(head, T(0, -0.017 * m, -0.004 * m));
    B.mouth = m > 0.02 ? mul(head, T(0, -0.041 - 0.008 * m, 0.07), S(0.011 + 0.006 * m, 0.004 + 0.0165 * m, 0.0165)) : HIDE; B.tongue = m > 0.1 ? mul(head, T(0, -0.047 - 0.017 * m, 0.0785), S(0.0095, 0.0065 * m, 0.009)) : HIDE;
  } else { B.jaw = mul(head, T(0, -0.052, 0.036), Rx(4 + 24 * m)); const cu = pose === "stand" ? [0.455, 0.225, 38] : pose === "lie" ? [0.185, 0.136, 24] : pose === "sit" ? [0.382, 0.016, 14] : [0.54, 0.003, 12]; B.collar = mul(body, T(0, cu[0], cu[1]), Rx(cu[2])); }
  // legs
  const fL = lens(kind, pose);
  for (const [n, k] of SIDES) {
    const [a, b0, c0] = q.front, A = bp(a, k);
    // the elbow / wrist of a hanging animal follow half of the body's swing, the paws none of it
    const el = hang ? new THREE.Vector3(b0[0] * k, b0[1], b0[2]).lerp(bp(b0, k), 0.6) : bp(b0, k), wr = new THREE.Vector3(c0[0] * k, c0[1] + (hang ? k * d.paw[1] * 0.75 : 0), c0[2]);
    B[`fu${n}`] = limb(A, el, fL[0]); B[`fl${n}`] = limb(el, wr, fL[1]);
    // hanging paws: one above the other, each wrapped round the shaft from its own side
    B[`fp${n}`] = hang ? mul(T(k * q.pawF[0], q.pawF[1] + k * d.paw[1] * 0.75, q.pawF[2]), Ry(k * -8), Rz(k * 14), S(0.95, 1, 0.8)) : T(k * q.pawF[0], q.pawF[1], q.pawF[2]);
    const R = bp(q.rear[0], k);
    if (hang) {
      const w = 2.6, th = (13 + 15 * Math.sin(t * w + ph + (k > 0 ? 0 : 2.5))) * D, sh = th - (16 + 13 * Math.sin(t * w + ph + (k > 0 ? 0 : 2.5) - 1.1)) * D, side = k * 0.06;
      const kn = R.clone().add(new THREE.Vector3(side * d.rL[0], -Math.cos(th) * d.rL[0], Math.sin(th) * d.rL[0])), an = kn.clone().add(new THREE.Vector3(0, -Math.cos(sh) * d.rL[1], Math.sin(sh) * d.rL[1]));
      B[`ru${n}`] = limb(R, kn, d.rL[0]); B[`rl${n}`] = limb(kn, an, d.rL[1]); B[`rp${n}`] = mul(T(an.x, an.y, an.z), Rx(-sh / D + 38), T(0, -d.paw[1] * 0.3, d.paw[2] * 0.4));
    } else { const K = bp(q.rear[1], k), C = bp(q.rear[2], k); B[`ru${n}`] = limb(R, K, d.rL[0]); B[`rl${n}`] = limb(K, C, d.rL[1]); B[`rp${n}`] = mul(T(k * q.pawR[0], q.pawR[1], q.pawR[2]), Ry(pose === "stand" ? 0 : k * 10)); }
    B[`ha${n}`] = mul(body, T(k * q.haunch[0], q.haunch[1], q.haunch[2]), Rx(q.haunchRot));
  }
  // tail: a chain, the swish travels to the tip
  let p = bp(q.tail, 1); const N = q.curl.length, wag = cat ? 1.6 : 6.5, amp = (cat ? 13 : 17) * tail * (hang ? 0.8 : 1), flat = pose === "sit" || pose === "lie";
  let acc = 0;
  for (let i = 0; i < N; i++) {
    acc += (amp / N) * (0.4 + (1.6 * i) / N) * 2.2; const sw = acc * Math.sin(t * wag + ph - i * (cat ? 0.55 : 0.22)), [yw, pt] = q.curl[i], fl = cat && flat;
    const cp = Math.cos((pt + (fl && i > 4 ? Math.abs(sw) * 0.8 : 0)) * D), dir = new THREE.Vector3(Math.sin(yw * D) * cp, Math.sin((pt + (fl && i > 4 ? Math.abs(sw) * 0.8 : 0)) * D), Math.cos(yw * D) * cp); if (!fl) dir.applyAxisAngle(new THREE.Vector3(0, hang || !flat ? 0 : 1, hang || !flat ? 1 : 0).normalize(), sw * D);
    if (hang) dir.transformDirection(body); const e = p.clone().addScaledVector(dir, d.tailSeg); B[`t${i}`] = limb(p, e, d.tailSeg); p = e;
  }
  return B;
};

// ---------------------------------------------------------------- the components
export const petColors = (kind: PetKind, color: string, patch: string): Record<string, string> => ({ fur: color, patch, light: mixHex(color, "#fdf3e0", 0.78), ink: INK, white: "#fffaf0", iris: kind === "cat" ? "#a9bf4a" : "#7a4a28", pink: "#e8968c", mouth: "#7c2f2c", ...(kind === "dog" ? { collar: "#2f8a83", tag: "#dda13a" } : {}) });
/** the hanging copy for far away: body, two legs and tail merged (about 20 draws instead of 110) */
const FAR_T = 0.4;
/** fewer triangles for far copies: vertices of one cell become one */
const coarse = (g: THREE.BufferGeometry, cell: number) => {
  const A = g.attributes, id = new Map<string, number>(), to: number[] = [], sum: number[][] = [], ix = g.index!.array, idx: number[] = [], q = (x: number) => Math.round(x / cell);
  for (let i = 0; i < A.position.count; i++) {
    const n = A.normal, k = `${q(A.position.getX(i))},${q(A.position.getY(i))},${q(A.position.getZ(i))},${Math.round(n.getX(i))},${Math.round(n.getY(i))},${Math.round(n.getZ(i))}`; let c = id.get(k);
    if (c === undefined) { c = sum.length; id.set(k, c); sum.push([0, 0, 0, 0, 0, 0, 0]); } to.push(c);
    [A.position.getX(i), A.position.getY(i), A.position.getZ(i), n.getX(i), n.getY(i), n.getZ(i), 1].forEach((x, j) => { sum[c][j] += x; });
  }
  for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], c = to[ix[i + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const o = mesh(sum.flatMap((s) => [s[0] / s[6], s[1] / s[6], s[2] / s[6]]), idx), nr = new Float32Array(sum.flatMap((s) => { const l = Math.hypot(s[3], s[4], s[5]) || 1; return [s[3] / l, s[4] / l, s[5] / l]; }));
  o.setAttribute("normal", new THREE.BufferAttribute(nr, 3)); o.setAttribute("hullN", new THREE.BufferAttribute(nr.slice(), 3)); o.computeBoundingSphere(); return o;
};
const FARM = new Map<PetKind, Baked[]>();
const farModel = (kind: PetKind) => { if (!FARM.has(kind)) FARM.set(kind, farBake(kind).map((b) => (b.role === "iris" || b.role === "ink" ? b : { ...b, g: coarse(b.g, (kind === "cat" ? 0.012 : 0.017) * (b.role === "fur" ? 1 : 0.65)) }))); return FARM.get(kind)!; };
const farBake = (kind: PetKind) => { const rest = petBones({ kind, pose: "hang", t: FAR_T, look: [0, -8], blink: 0, mouth: 0, tail: 1, seed: 0 }); return bake(`far:${kind}`, () => petParts(kind, "hang"), (b) => ({ to: /^r[ulp]L/.test(b) ? "legL" : /^r[ulp]R/.test(b) ? "legR" : /^t\d/.test(b) ? "tail" : "body", m: rest[b] === HIDE ? S(1e-5) : rest[b] })); };
const farBones = (kind: PetKind, t: number, seed: number): Bones => { const q = DEF[kind].poses.hang, h = (k: number): V3 => [k * q.rear[0][0], q.rear[0][1], q.rear[0][2]], w = t * 2.6 + seed * 1.7; return { body: new THREE.Matrix4(), legL: about(h(1), Rx(-14 * Math.sin(w))), legR: about(h(-1), Rx(-14 * Math.sin(w + 2.5))), tail: about(q.tail, Rz(8 * Math.sin(t * 1.8 + seed))) }; };
/** one animal placed by a matrix (Cat / PetDog / Floater use it) */
export const Pet: React.FC<Omit<PetProps, "position" | "rotationY" | "scale"> & { kind: PetKind; matrix: THREE.Matrix4; seed?: number; far?: boolean }> = ({ kind, matrix, t, pose = "sit", color, patch, look = [0, 0], blink, mouth = 0, tail = 1, shadows = true, seed = 0, far }) => {
  const cat = kind === "cat", c = color ?? (cat ? "#e2a052" : "#c9a06a"), k = patch ?? (color ? mixHex(color, "#3a2014", 0.5) : cat ? "#a85f2c" : "#6e4430");
  const f = far && pose === "hang", model = f ? farModel(kind) : bake(`${kind}:${pose}`, () => petParts(kind, pose));
  const bones = f ? farBones(kind, t, seed) : petBones({ kind, pose, t, look, blink: blink ?? autoBlink(t, seed + (cat ? 0 : 5)), mouth, tail, seed });
  return <Print model={model} bones={bones} root={matrix} colors={petColors(kind, c, k)} line={cat ? 0.0075 : 0.0105} mid={[0, DEF[kind].poses[pose].head[0], 0]} shadows={shadows} far={f} />;
};
export const Cat: React.FC<PetProps> = ({ position, rotationY, scale, ...p }) => <Pet kind="cat" matrix={place(position, rotationY, scale)} {...p} />;
/** the small dog: the same breed as <Dog> in people.tsx at 3/4 of its size, but it can sit, lie and hang */
export const PetDog: React.FC<PetProps> = ({ position, rotationY, scale, ...p }) => <Pet kind="dog" matrix={place(position, rotationY, scale)} {...p} />;

/** for checks outside the browser: parts and bones of a pose */
export const petDebug = (kind: PetKind, pose: PoseName, t: number, o: Partial<PoseIn> = {}) => ({ model: bake(`${kind}:${pose}`, () => petParts(kind, pose)), bones: petBones({ kind, pose, t, look: [0, 0], blink: 0, mouth: 0, tail: 1, seed: 0, ...o }), colors: petColors(kind, kind === "cat" ? "#e2a052" : "#c9a06a", kind === "cat" ? "#a85f2c" : "#6e4430") });
export const farDebug = (kind: PetKind, t: number) => ({ model: farModel(kind), bones: farBones(kind, t, 0) });
