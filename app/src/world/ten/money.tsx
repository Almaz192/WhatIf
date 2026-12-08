// READY (agent A, 2026-12-06) - stable API: CashBag, CashStack, CashPile, DollarBill, BAG, STACK, BILL, bagTop, bagGrip,
// bagHangPos, billMaterials. Visual tuning continues inside without API changes.
// What If 04 "Ten Million": the money props (realistic world props, NOINK, no ink outlines, no logos, no real designs).
//   <CashBag>    a heavy canvas cash duffel (khaki canvas, two webbing straps that wrap under it and rise as handles, a
//                zip along the top with a small brass padlock). Bag space: origin on the floor under its centre, the long
//                axis is x (BAG.L), +y up, +z = its front. Options:
//                  fill   0..1  1 = stuffed and round (25 kg of cash), 0 = empty: it sags flat, wrinkled, spreads a bit
//                  open   0..1  the zip opened (0.5+ shows the mouth): flaps folded back, the banded stacks inside
//                  carry  0..1  0 = the handles flop on the sides, 1 = both handles up together at bagGrip(fill)
//                  fold   0..1  >= 0.5 = the empty bag folded in half: a neat soft slab (FOLD: 0.38 x 0.062 x 0.44)
//   <CashStack>  one banded stack of hundreds (100 bills = $10,000; STACK = 156 x 11.5 x 66 mm), mustard paper band
//   <CashPile>   many stacks in an instanced grid (nx along x, nz along z, layers), seeded jitter (beds, tills, bags)
//   <DollarBill> one bill (generic: a plain oval, the numeral, a border; no portrait, no seal, no real text);
//                denom 1 (default) or 100; crumple 0..1 (slightly creased / crumpled); both faces printed.
// Units: metres. Render-safety: geometry / textures / materials are built once per page (memo) during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { memo, rng, fbm, mat4 } from "../util";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const q = (v: number, n: number) => Math.round(clamp01(v) * n) / n;

// ================================================================ the bag
export const BAG = { L: 0.68, D: 0.34, H: 0.32, handleH: 0.18, strapS: 0.42 };
const E = 2.4, M_END = 4.0, HOLE_S = 0.7, HOLE_A = 0.52;
const hK = (fill: number) => lerp(0.11, 1, fill), dK = (fill: number) => lerp(1.34, 1, fill), lK = (fill: number) => lerp(1.04, 1, fill);
/** height of the top of the bag (bag space) */
export const bagTop = (fill = 1) => BAG.H * hK(clamp01(fill));
/** where the hand holds the two handles when carry = 1 (bag space) */
export const bagGrip = (fill = 1): V3 => [0, bagTop(fill) + BAG.handleH * lerp(0.6, 1, clamp01(fill)), 0];
/** the bag's position so that it hangs from a hand at world point `hand` (bag upright, turned by yaw radians) */
export const bagHangPos = (hand: V3 | THREE.Vector3, fill = 1): V3 => {
  const h = Array.isArray(hand) ? hand : [hand.x, hand.y, hand.z];
  const g = bagGrip(fill);
  return [h[0], h[1] - g[1] + 0.02, h[2]];
};

/** the cross-section point (unit superellipse) at angle t: t = pi/2 top, -pi/2 bottom, 0 = front (+z) */
const sec = (t: number): [number, number] => {
  const s = Math.sin(t), c = Math.cos(t), p = 2 / E;
  return [Math.sign(s) * Math.abs(s) ** p, Math.sign(c) * Math.abs(c) ** p];
};
/** bag surface point for (s along the length -1..1, t around) at a fill, plus an outward offset (m) */
function bagPoint(s: number, t: number, fill: number, off = 0, seed = 1): V3 {
  const r = Math.pow(Math.max(0, 1 - Math.abs(s) ** M_END), 1 / M_END);
  let [y, z] = sec(t);
  y *= r; z *= r;
  if (y < -0.58) y = -0.58 + (y + 0.58) * 0.1;                            // the flat bottom on the floor
  const yn = (y + 0.622) / 1.622;
  const X = s * (BAG.L / 2) * lK(fill);
  let Y = yn * BAG.H * hK(fill), Z = z * (BAG.D / 2) * dK(fill);
  // a full bag bulges at the sides, a slack one slumps: the top droops between the straps
  const slack = 1 - fill;
  Y -= slack * 0.35 * BAG.H * hK(fill) * Math.max(0, y) * (1 - Math.abs(s) ** 2) * 0.6;
  // canvas wrinkles (more when slack), always along the outward direction of the section
  const w = (0.0025 + 0.011 * slack) * fbm(X * 7.5 + seed * 3.1, Z * 7.5 + Y * 6.1 + t * 0.7, 3, seed) + (0.002 + 0.006 * slack) * Math.sin(X * 38 + t * 5 + seed);
  const nl = Math.hypot(y * 0.6, z) || 1;
  const o = off + (Y > 0.004 ? w : 0);
  return [X, Y + (y / nl) * 0.6 * o, Z + (z / nl) * o];
}

/** one parametric patch of the bag skin: s in [s0, s1], t in [t0, t1], offset outward */
function patchGeo(s0: number, s1: number, t0: number, t1: number, ns: number, nt: number, fill: number, off: number, seed: number, skip?: (s: number, t: number) => boolean) {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
    const s = lerp(s0, s1, i / ns), t = lerp(t0, t1, j / nt);
    const p = bagPoint(s, t, fill, off, seed);
    pos.push(...p);
    uv.push(p[0] / 0.05, (t * 0.36) / 0.05);
    const g = 0.86 + 0.1 * fbm(p[0] * 4 + 9, p[1] * 5 + p[2] * 4, 2, seed + 5) + 0.06 * (p[1] / BAG.H);
    col.push(g, g, g);
  }
  for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
    if (skip && skip(lerp(s0, s1, (i + 0.5) / ns), lerp(t0, t1, (j + 0.5) / nt))) continue;
    const a = j * (ns + 1) + i, b = a + 1, c = a + ns + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const TOP = Math.PI / 2;
function bagGeos(fill: number, open: boolean, carry: number, seed: number) {
  return memo(`ten:bag:${fill}:${open}:${carry}:${seed}`, () => {
    const holeSkip = (s: number, t: number) => Math.abs(s) < HOLE_S && Math.abs(t - TOP) < HOLE_A;
    const body = patchGeo(-1, 1, -Math.PI / 2, (3 * Math.PI) / 2, 56, 64, fill, 0, seed, open ? holeSkip : undefined);
    const straps = [-1, 1].map((k) => patchGeo(k * BAG.strapS - 0.035, k * BAG.strapS + 0.035, -Math.PI / 2, (3 * Math.PI) / 2, 3, 64, fill, 0.0045, seed));
    const strap = mergeGeos(straps);
    // the zip: a dark tape along the top (closed) or the two zip tapes on the folded-back flaps (open)
    let zip: THREE.BufferGeometry, flaps: THREE.BufferGeometry | null = null;
    if (!open) zip = patchGeo(-0.8, 0.8, TOP - 0.05, TOP + 0.05, 40, 2, fill, 0.003, seed);
    else {
      // flaps: the cut skin folded back over the body on both sides (a band of skin lifted 7 mm)
      flaps = mergeGeos([
        patchGeo(-HOLE_S, HOLE_S, TOP - HOLE_A - 0.62, TOP - HOLE_A + 0.02, 30, 8, fill, 0.007, seed + 2),
        patchGeo(-HOLE_S, HOLE_S, TOP + HOLE_A - 0.02, TOP + HOLE_A + 0.62, 30, 8, fill, 0.007, seed + 3),
      ]);
      zip = mergeGeos([
        patchGeo(-HOLE_S, HOLE_S, TOP - HOLE_A - 0.64, TOP - HOLE_A - 0.56, 30, 1, fill, 0.0105, seed + 2),
        patchGeo(-HOLE_S, HOLE_S, TOP + HOLE_A + 0.56, TOP + HOLE_A + 0.64, 30, 1, fill, 0.0105, seed + 3),
      ]);
    }
    // handles: from each strap's top on the front (+z) and on the back (-z) side, a webbing loop
    const handles: THREE.BufferGeometry[] = [];
    const grip = bagGrip(fill);
    for (const side of [1, -1]) {
      const tA = TOP - side * 0.62;
      const A = new THREE.Vector3(...bagPoint(-BAG.strapS, tA, fill, 0.008, seed)), B = new THREE.Vector3(...bagPoint(BAG.strapS, tA, fill, 0.008, seed));
      const mid = A.clone().add(B).multiplyScalar(0.5);
      const lying = mid.clone().add(new THREE.Vector3(0, 0.03 + 0.04 * fill, side * (0.2 + 0.03 * (1 - fill))));
      const up = new THREE.Vector3(grip[0], grip[1], side * 0.012);
      const M = lying.lerp(up, carry);
      const C = M.clone().multiplyScalar(2).sub(mid);
      const curve = new THREE.QuadraticBezierCurve3(A, C, B);
      handles.push(ribbon(curve, B.clone().sub(A).cross(M.clone().sub(A)).normalize(), 0.034, 0.004));
    }
    const handle = mergeGeos(handles);
    return { body, strap, zip, flaps, handle };
  });
}
/** a flat webbing strap along a curve: width w across `side`, thickness th (a thin closed box section) */
function ribbon(curve: THREE.Curve<THREE.Vector3>, side: THREE.Vector3, w: number, th: number, n = 28) {
  const pos: number[] = [], idx: number[] = [];
  const pts = curve.getPoints(n);
  for (let i = 0; i <= n; i++) {
    const p = pts[i], t = curve.getTangent(i / n), nrm = side.clone().cross(t).normalize();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = p.clone().addScaledVector(side, (a * w) / 2).addScaledVector(nrm, (b * th) / 2);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = a + 4, d = b + 4;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const uv: number[] = [];
  for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) uv.push(k % 2, i / 4);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function mergeGeos(gs: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  let base = 0;
  for (const g of gs) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      col.push(c ? c.getX(i) : 1, c ? c.getY(i) : 1, c ? c.getZ(i) : 1);
    }
    const ix = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
    for (const i of ix) idx.push(i + base);
    base += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}

// ---------------------------------------------------------------- textures (canvas, once per page)
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false, srgb = true) => memo(`ten:tex:${key}`, () => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
});
/** canvas weave (greyscale; the material colour tints it) */
const weaveTex = () => canvasTex("weave", 256, 256, (g) => {
  const r = rng(11);
  g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, 256, 256);
  const n = 40, d = 256 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const over = (i + j) % 2 === 0, v = 208 + Math.floor(r() * 28) + (over ? 16 : -10);
    g.fillStyle = `rgb(${v},${v},${v})`;
    if (over) g.fillRect(i * d + 0.4, j * d + 1.3, d - 0.8, d - 2.6); else g.fillRect(i * d + 1.3, j * d + 0.4, d - 2.6, d - 0.8);
  }
  for (let k = 0; k < 900; k++) { const v = 160 + Math.floor(r() * 80); g.fillStyle = `rgba(${v},${v},${v},0.2)`; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
}, true);
/** webbing (ribbed nylon strap) */
const webTex = () => canvasTex("web", 64, 256, (g) => {
  g.fillStyle = "#bdbdbd"; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 4) { g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, y, 64, 1.6); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, y + 2, 64, 1); }
}, true);

// ---------------------------------------------------------------- materials
const lining = (m: THREE.MeshStandardMaterial, key: string) => {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.32, 0.31, 0.3);");
  };
  m.customProgramCacheKey = () => `ten-bag-${key}`;
  return m;
};
const bagMats = (color: string, web: string) => memo(`ten:bagMats:${color}:${web}`, () => ({
  canvas: lining(new THREE.MeshStandardMaterial({ color, map: weaveTex(), bumpMap: weaveTex(), bumpScale: 1.2, roughness: 0.96, vertexColors: true, side: THREE.DoubleSide }), "canvas"),
  flap: lining(new THREE.MeshStandardMaterial({ color, map: weaveTex(), roughness: 0.96, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), "flap"),
  strap: new THREE.MeshStandardMaterial({ color: web, map: webTex(), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  zip: new THREE.MeshStandardMaterial({ color: "#1e1f22", roughness: 0.6, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  handle: new THREE.MeshStandardMaterial({ color: web, map: webTex(), roughness: 0.8, side: THREE.DoubleSide }),
  brass: new THREE.MeshStandardMaterial({ color: "#b8913e", roughness: 0.35, metalness: 0.85 }),
  steel: new THREE.MeshStandardMaterial({ color: "#a7a9ab", roughness: 0.3, metalness: 0.9 }),
}));

/** an empty bag folded in half: a soft canvas slab with the strap and the zip showing (bag space, on the floor) */
const FOLD = { L: 0.38, D: 0.44, H: 0.062 };
const foldedGeos = (seed: number) => memo(`ten:bagFold:${seed}`, () => {
  const body = new RoundedBoxGeometry(FOLD.L, FOLD.H, FOLD.D, 3, 0.026);
  const p = body.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.004 * fbm(x * 9 + seed, z * 9, 2, seed) + (y > 0 ? 0.006 * Math.sin(z * 14 + seed) * (1 - Math.abs(x) / FOLD.L) : 0);
    p.setXYZ(i, x, y + n + (y > 0 ? -0.008 * (x / FOLD.L + 0.5) : 0), z);
  }
  body.translate(0, FOLD.H / 2, 0);
  body.computeVertexNormals();
  const col = new Float32Array(p.count * 3).fill(0.92);
  body.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const strap = new THREE.BoxGeometry(0.036, FOLD.H + 0.006, FOLD.D + 0.006).translate(-0.06, FOLD.H / 2, 0);
  const zip = new THREE.BoxGeometry(FOLD.L - 0.04, 0.004, 0.014).translate(0, FOLD.H + 0.001, -0.08);
  return { body, strap, zip };
});
export type CashBagProps = {
  fill?: number; open?: number | boolean; carry?: number; fold?: number;
  position?: V3; rotation?: V3; scale?: number; matrix?: THREE.Matrix4;
  color?: string; webbing?: string; seed?: number; shadows?: boolean;
};
/** the canvas cash duffel (see the header) */
export const CashBag: React.FC<CashBagProps> = ({ fill = 1, open = 0, carry = 0, fold = 0, position, rotation, scale = 1, matrix, color = "#dcd49e", webbing = "#34435a", seed = 1, shadows = true }) => {
  const fl = q(fill, 20), op = (typeof open === "boolean" ? (open ? 1 : 0) : open) >= 0.5, ca = q(carry, 10), fo = clamp01(fold);
  const G = bagGeos(fl, op, ca, seed), Mt = bagMats(color, webbing);
  const sh = shadows;
  if (fo >= 0.5) {
    const FG = foldedGeos(seed);
    const kids = (
      <>
        <mesh geometry={FG.body} material={Mt.canvas} castShadow={sh} receiveShadow layers={NOINK} />
        <mesh geometry={FG.strap} material={Mt.strap} receiveShadow layers={NOINK} />
        <mesh geometry={FG.zip} material={Mt.zip} layers={NOINK} />
      </>
    );
    if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
    return <group position={position} rotation={rotation} scale={scale}>{kids}</group>;
  }
  const inner = (
    <group scale={[lerp(1, 0.5, fo), lerp(1, 1.9, fo), 1]}>
      <mesh geometry={G.body} material={Mt.canvas} castShadow={sh} receiveShadow layers={NOINK} frustumCulled={false} />
      <mesh geometry={G.strap} material={Mt.strap} castShadow={false} receiveShadow layers={NOINK} frustumCulled={false} />
      <mesh geometry={G.zip} material={Mt.zip} receiveShadow layers={NOINK} frustumCulled={false} />
      {G.flaps ? <mesh geometry={G.flaps} material={Mt.flap} castShadow={sh} receiveShadow layers={NOINK} frustumCulled={false} /> : null}
      {fo < 0.5 ? <mesh geometry={G.handle} material={Mt.handle} castShadow={sh} receiveShadow layers={NOINK} frustumCulled={false} /> : null}
      {!op && fo < 0.5 ? <Padlock at={bagPoint(0.83, TOP - 0.02, fl, 0.004, seed)} mats={Mt} /> : null}
      {op && fl > 0.05 ? <BagCash fill={fl} seed={seed} /> : null}
    </group>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{inner}</group>;
  return <group position={position} rotation={rotation} scale={scale}>{inner}</group>;
};
/** zip pull + a small brass padlock at the end of the zip */
const Padlock: React.FC<{ at: V3; mats: ReturnType<typeof bagMats> }> = ({ at, mats }) => (
  <group position={at}>
    <mesh position={[0.012, 0.006, 0]} material={mats.steel} castShadow layers={NOINK}><boxGeometry args={[0.03, 0.006, 0.012]} /></mesh>
    <mesh position={[0.04, 0.012, 0]} rotation={[0, 0, 0.5]} material={mats.steel} layers={NOINK}><torusGeometry args={[0.009, 0.0025, 6, 14]} /></mesh>
    <mesh position={[0.058, 0.0, 0.0]} rotation={[0, 0, 0.5]} material={mats.brass} castShadow layers={NOINK}><boxGeometry args={[0.028, 0.032, 0.012]} /></mesh>
  </group>
);
/** the stacks showing in the open mouth: a packed top layer and a second one under it */
const BagCash: React.FC<{ fill: number; seed: number }> = ({ fill, seed }) => {
  const items = useMemo(() => {
    const r = rng(seed * 17 + 3), out: { p: V3; r: V3 }[] = [];
    const top = bagTop(fill) - 0.035 - (1 - fill) * 0.05;
    for (let l = 0; l < 2; l++) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
      const x = (i - 1.5) * 0.158 + (r() - 0.5) * 0.02 + (l ? 0.05 : 0), z = (k - 1) * 0.072 + (r() - 0.5) * 0.012;
      if (Math.abs(x) > BAG.L / 2 * HOLE_S * 0.95) continue;
      out.push({ p: [x, top - l * 0.014 - Math.abs(x) * 0.06 - Math.abs(z) * 0.2, z], r: [(r() - 0.5) * 0.12, (r() - 0.5) * 0.3 + (l ? 0.2 : 0), (r() - 0.5) * 0.14 - x * 0.25] });
    }
    return out;
  }, [fill, seed]);
  return <CashPile items={items} />;
};

// ================================================================ banded stacks of hundreds
export const STACK = { w: 0.156, h: 0.0115, d: 0.066 };
export const BILL = { w: 0.156, h: 0.066 };
const GREEN = "#26402f";
/** a bill face: paper, guilloche border, the oval (no portrait), the numerals. front / back, denomination */
function drawBill(g: CanvasRenderingContext2D, W: number, H: number, denom: 1 | 10 | 100, back: boolean) {
  const r = rng(denom * 7 + (back ? 3 : 0));
  g.fillStyle = back ? (denom === 10 ? "#c9c6a4" : "#b9c8ad") : denom === 100 ? "#d5dccb" : denom === 10 ? "#e2dcc4" : "#dcdcc8";
  g.fillRect(0, 0, W, H);
  // paper fibres + a faint wash
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${60 + r() * 60},${90 + r() * 50},${70 + r() * 40},${0.05 + r() * 0.06})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
  const ink = back ? "#2f5638" : GREEN;
  // border: a double frame and a guilloche band of sine strands
  g.strokeStyle = ink; g.lineWidth = H * 0.012; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
  g.lineWidth = H * 0.005; g.strokeRect(H * 0.11, H * 0.11, W - H * 0.22, H - H * 0.22);
  g.globalAlpha = 0.35; g.lineWidth = H * 0.003;
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    for (let x = H * 0.06; x < W - H * 0.06; x += 2) { const y = H * 0.08 + Math.sin(x * 0.09 + k) * H * 0.018; x === H * 0.06 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
    g.beginPath();
    for (let x = H * 0.06; x < W - H * 0.06; x += 2) { const y = H * 0.92 + Math.sin(x * 0.09 + k) * H * 0.018; x === H * 0.06 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  }
  g.globalAlpha = 1;
  // the central oval (rosette rings, no portrait)
  const cx = W / 2, cy = H / 2, rx = H * 0.36, ry = H * 0.3;
  g.fillStyle = back ? "#d3dcc6" : "#ecebdd";
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = ink; g.lineWidth = H * 0.012; g.stroke();
  g.globalAlpha = 0.45; g.lineWidth = H * 0.0035;
  for (let k = 1; k < 7; k++) { g.beginPath(); g.ellipse(cx, cy, rx * (1 - k * 0.11), ry * (1 - k * 0.11), 0, 0, Math.PI * 2); g.stroke(); }
  g.globalAlpha = 1;
  // numerals: big in the oval on the back, in the four corners on both faces
  const num = String(denom);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 ${H * (denom === 100 ? 0.3 : denom === 10 ? 0.36 : 0.4)}px Georgia, 'Times New Roman', serif`;
  g.fillText(num, cx, cy + H * 0.01);
  g.font = `900 ${H * (denom === 100 ? 0.15 : denom === 10 ? 0.18 : 0.2)}px Georgia, 'Times New Roman', serif`;
  for (const [x, y] of [[0.13, 0.22], [0.87, 0.22], [0.13, 0.78], [0.87, 0.78]]) g.fillText(num, x * W + (x < 0.5 ? H * 0.05 : -H * 0.05), y * H);
  // two plain side panels (rosettes) left and right of the oval
  g.globalAlpha = 0.5; g.lineWidth = H * 0.004;
  for (const x of [0.27, 0.73]) for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(x * W, cy, H * (0.05 + k * 0.012), 0, Math.PI * 2); g.stroke(); }
  g.globalAlpha = 1;
}
const billTex = (denom: 1 | 10 | 100, back: boolean) => canvasTex(`bill:${denom}:${back}`, 768, 324, (g) => drawBill(g, 768, 324, denom, back));
/** the long sides of a stack: 100 paper edges */
const edgeTex = () => canvasTex("stackEdge", 256, 128, (g) => {
  const r = rng(5);
  g.fillStyle = "#c7cdb9"; g.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 1.28) { const v = 150 + Math.floor(r() * 70); g.fillStyle = `rgba(${v - 20},${v},${v - 30},0.55)`; g.fillRect(0, y, 256, 0.6); }
});
const bandTex = () => canvasTex("band", 128, 128, (g) => {
  g.fillStyle = "#c9a346"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(90,60,10,0.35)"; g.fillRect(0, 10, 128, 3); g.fillRect(0, 115, 128, 3);
});
/** materials for bills / stacks (exported for other props that print money) */
export const billMaterials = () => memo("ten:billMats", () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const top = std({ map: billTex(100, false) }), bot = std({ map: billTex(100, true) }), edge = std({ map: edgeTex() });
  const band = std({ map: bandTex(), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return {
    stack: [edge, edge, top, bot, edge, edge] as THREE.Material[],   // box faces: +x, -x, +y, -y, +z, -z
    band: [band, band, band, band, band, band] as THREE.Material[],
    one: std({ map: billTex(1, false), side: THREE.FrontSide }), oneBack: std({ map: billTex(1, true), side: THREE.BackSide }),
    hundred: std({ map: billTex(100, false), side: THREE.FrontSide }), hundredBack: std({ map: billTex(100, true), side: THREE.BackSide }),
  };
});
const stackGeo = () => memo("ten:stackGeo", () => {
  const g = new THREE.BoxGeometry(STACK.w, STACK.h, STACK.d);
  g.translate(0, STACK.h / 2, 0);
  return g;
});
const bandGeo = () => memo("ten:bandGeo", () => {
  const g = new THREE.BoxGeometry(0.03, STACK.h + 0.0016, STACK.d + 0.0016);
  g.translate(0, STACK.h / 2, 0);
  return g;
});

export type CashStackProps = { position?: V3; rotation?: V3; scale?: number; matrix?: THREE.Matrix4; band?: boolean; shadows?: boolean };
/** one banded stack ($10,000); origin at the centre of its bottom face, long side along x */
export const CashStack: React.FC<CashStackProps> = ({ position, rotation, scale = 1, matrix, band = true, shadows = true }) => {
  const M = billMaterials();
  const kids = (
    <>
      <mesh geometry={stackGeo()} material={M.stack} castShadow={shadows} receiveShadow layers={NOINK} />
      {band ? <mesh geometry={bandGeo()} material={M.band} receiveShadow layers={NOINK} /> : null}
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
  return <group position={position} rotation={rotation} scale={scale}>{kids}</group>;
};

export type CashPileProps = {
  /** explicit stacks (local position of the bottom centre + euler rad), or a grid: */
  items?: { p: V3; r?: V3 }[];
  nx?: number; nz?: number; layers?: number; gap?: number; jitter?: number; seed?: number;
  position?: V3; rotation?: V3; scale?: number; shadows?: boolean;
};
/** many stacks at once (instanced): a neat grid (nx x nz x layers, centred on the origin, bottom at y = 0) or items */
export const CashPile: React.FC<CashPileProps> = ({ items, nx = 3, nz = 2, layers = 2, gap = 0.004, jitter = 0.3, seed = 1, position, rotation, scale = 1, shadows = true }) => {
  const list = useMemo(() => {
    if (items) return items;
    const r = rng(seed * 13 + 1), out: { p: V3; r?: V3 }[] = [];
    for (let l = 0; l < layers; l++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const x = (i - (nx - 1) / 2) * (STACK.w + gap) + (r() - 0.5) * 0.012 * jitter, z = (k - (nz - 1) / 2) * (STACK.d + gap) + (r() - 0.5) * 0.01 * jitter;
      out.push({ p: [x, l * STACK.h * 1.02, z], r: [0, (r() - 0.5) * 0.08 * jitter, 0] });
    }
    return out;
  }, [items, nx, nz, layers, gap, jitter, seed]);
  const meshes = useMemo(() => {
    const M = billMaterials();
    const mk = (g: THREE.BufferGeometry, m: THREE.Material[], cast: boolean) => {
      const im = new THREE.InstancedMesh(g, m, Math.max(1, list.length));
      list.forEach((it, i) => im.setMatrixAt(i, mat4(it.p, it.r ?? [0, 0, 0])));
      im.count = list.length; im.instanceMatrix.needsUpdate = true;
      im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; im.layers.set(NOINK);
      return im;
    };
    return [mk(stackGeo(), M.stack, shadows), mk(bandGeo(), M.band, false)];
  }, [list, shadows]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}
    </group>
  );
};

// ================================================================ a single bill
const billGeo = (crumple: number, seed: number) => memo(`ten:billGeo:${crumple}:${seed}`, () => {
  const g = new THREE.PlaneGeometry(BILL.w, BILL.h, 24, 10);
  g.rotateX(-Math.PI / 2);                    // lying flat, front face up (+y)
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    // a soft centre fold (folded once in half before) + creases and crumples
    const fold = 0.004 * (1 - Math.abs(x) / (BILL.w / 2)) * (0.4 + crumple);
    const cr = crumple * (0.006 * fbm(x * 40 + seed, z * 40, 3, seed) + 0.0025 * Math.abs(Math.sin(x * 90 + z * 60 + seed)));
    const curl = crumple * 0.012 * ((Math.abs(x) / (BILL.w / 2)) ** 2);
    p.setY(i, fold + cr + curl);
  }
  g.computeVertexNormals();
  return g;
});
export type DollarBillProps = { position?: V3; rotation?: V3; scale?: number; matrix?: THREE.Matrix4; crumple?: number; denom?: 1 | 100; seed?: number; shadows?: boolean };
/** one bill lying flat (front up, long side along x, origin at its centre); crumple 0..1 */
export const DollarBill: React.FC<DollarBillProps> = ({ position, rotation, scale = 1, matrix, crumple = 0.15, denom = 1, seed = 1, shadows = true }) => {
  const M = billMaterials(), g = billGeo(q(crumple, 10), seed);
  const kids = (
    <>
      <mesh geometry={g} material={denom === 1 ? M.one : M.hundred} castShadow={shadows} receiveShadow layers={NOINK} />
      <mesh geometry={g} material={denom === 1 ? M.oneBack : M.hundredBack} receiveShadow layers={NOINK} />
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
  return <group position={position} rotation={rotation} scale={scale}>{kids}</group>;
};

// ================================================================ the ten-dollar bill (What If 04 v4 ending, added by the gas-station agent)
/** materials of the generic $10 bill: big "10" in the oval, the same guilloche border, no portrait, no seal */
export const tenBillMaterials = () => memo("ten:billTenMats", () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  return { front: std({ map: billTex(10, false), side: THREE.FrontSide }), back: std({ map: billTex(10, true), side: THREE.BackSide }) };
});
export type TenBillProps = { position?: V3; rotation?: V3; scale?: number; matrix?: THREE.Matrix4; crumple?: number; seed?: number; shadows?: boolean; layer?: number };
/** one generic ten-dollar bill lying flat (front up, long side along x, origin at its centre), same size as BILL */
export const TenBill: React.FC<TenBillProps> = ({ position, rotation, scale = 1, matrix, crumple = 0.12, seed = 1, shadows = true, layer = NOINK }) => {
  const M = tenBillMaterials(), g = billGeo(q(crumple, 10), seed);
  const kids = (
    <>
      <mesh geometry={g} material={M.front} castShadow={shadows} receiveShadow layers={layer} />
      <mesh geometry={g} material={M.back} receiveShadow layers={layer} />
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
  return <group position={position} rotation={rotation} scale={scale}>{kids}</group>;
};
