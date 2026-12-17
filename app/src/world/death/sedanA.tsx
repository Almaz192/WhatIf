// What If 10 "Faked Death" (agent A): a COPY of world/ten/arrivalCar.tsx (same sedan) with a SEE-THROUGH cabin: no painted greenhouse but a roof, pillars,
// clear glass, two front seats with headrests, a rear bench, a dashboard and a steering wheel, so everybody sees that the car is EMPTY. Lamps are switchable.
// Use: <SedanA color lights={0..1} tail={0..1} cabin={0..1} spin /> (car space: y = 0 under the wheels, nose +z, the driver's side +x).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { memo, rng, NOISE_GLSL } from "../util";

export type CarKind = "sedan" | "hatch" | "van" | "bus";
type P2 = [number, number];
type V3 = [number, number, number];
type Lamp = { x: number; y: number; w: number; h: number };
type Patch = { z: P2; y: P2; hw: number };
type Spec = {
  L: number; W: number; H: number; R: number; rimR: number; tyreW: number; axles: [number, number]; arch: number; bottom: number;
  bs: number; bt: number;
  low: P2[];                       // body outline (z, y): rear-bottom, over the top, to front-bottom (arches added)
  green?: P2[]; greenW?: number;   // greenhouse polygon + its width as a fraction of W (cars)
  windows: P2[][];                 // side windows on both sides (the first one is the driver's door window)
  winsL?: P2[][]; winsR?: P2[][];  // extra windows only on +x / -x (bus)
  screen?: [P2, P2]; rear?: [P2, P2];   // sloped glass (windscreen / rear window) as profile segments
  faceF?: Lamp[]; faceB?: Lamp[];       // flat glass on the nose / tail face
  door: { side: 1 | -1; z0: number; z1: number; y0: number; y1: number };
  seams: number[]; seamY: P2; handles: number[]; handleY: number; mirror?: P2;
  head: Lamp[]; tail: Lamp[]; amberF: Lamp[]; amberB: Lamp[]; grille?: Lamp; plateF?: Lamp; plateB?: Lamp; dest?: Lamp;
  bumperF: P2; bumperB: P2;
  patches: Patch[]; leafN: number;
};

const busWindows = (s: 1 | -1): P2[][] => {
  const out: P2[][] = [], y0 = 1.32, y1 = 2.62;
  for (let k = 0; k < 7; k++) {
    const a = -5.15 + k * 1.3, b = a + 1.17;
    const pieces: P2[] = s < 0 ? [[a, Math.min(b, -0.72)], [Math.max(a, 0.72), b]] : [[a, b]];
    for (const [p, q] of pieces) if (q - p > 0.25) out.push([[p, y0], [q, y0], [q, y1], [p, y1]]);
  }
  return out;
};

const SPECS: Record<CarKind, Spec> = {
  sedan: {
    L: 4.6, W: 1.8, H: 1.47, R: 0.32, rimR: 0.2, tyreW: 0.215, axles: [-1.38, 1.38], arch: 0.43, bottom: 0.3, bs: 0.05, bt: 0.07,
    low: [[-2.26, 0.3], [-2.3, 0.48], [-2.3, 0.78], [-2.2, 0.93], [-1.55, 0.97], [1.2, 0.97], [2.02, 0.87], [2.27, 0.74], [2.3, 0.5], [2.25, 0.3]],
    green: [[-1.62, 0.95], [-0.98, 1.39], [0.32, 1.42], [1.27, 0.95]], greenW: 0.84,
    windows: [[[-0.04, 1.0], [1.08, 1.0], [0.34, 1.37], [-0.04, 1.37]], [[-0.14, 1.0], [-0.14, 1.35], [-0.97, 1.35], [-1.46, 1.0]]],
    screen: [[1.27, 0.95], [0.32, 1.42]], rear: [[-0.98, 1.39], [-1.62, 0.95]],
    door: { side: 1, z0: -0.06, z1: 1.16, y0: 0.36, y1: 0.95 },
    seams: [-1.3, -0.06, 1.16], seamY: [0.36, 0.95], handles: [0.8, -0.52], handleY: 0.86, mirror: [1.08, 1.03],
    head: [{ x: 0.6, y: 0.71, w: 0.38, h: 0.1 }], tail: [{ x: 0.66, y: 0.83, w: 0.32, h: 0.12 }],
    amberF: [{ x: 0.83, y: 0.63, w: 0.1, h: 0.05 }], amberB: [{ x: 0.43, y: 0.83, w: 0.1, h: 0.1 }],
    grille: { x: 0, y: 0.6, w: 0.72, h: 0.12 }, plateF: { x: 0, y: 0.43, w: 0.5, h: 0.11 }, plateB: { x: 0, y: 0.6, w: 0.5, h: 0.11 },
    bumperF: [0.3, 0.38], bumperB: [0.3, 0.4],
    patches: [{ z: [1.28, 2.0], y: [0.97, 0.87], hw: 0.7 }, { z: [-0.9, 0.28], y: [1.39, 1.42], hw: 0.58 }, { z: [-2.15, -1.64], y: [0.93, 0.97], hw: 0.7 }, { z: [1.0, 1.24], y: [1.085, 0.96], hw: 0.6 }],
    leafN: 60,
  },
  hatch: {
    L: 4.05, W: 1.76, H: 1.53, R: 0.31, rimR: 0.19, tyreW: 0.205, axles: [-1.22, 1.3], arch: 0.42, bottom: 0.3, bs: 0.05, bt: 0.07,
    low: [[-1.98, 0.3], [-2.02, 0.5], [-2.02, 0.95], [1.1, 0.95], [1.84, 0.85], [2.0, 0.7], [2.03, 0.48], [1.98, 0.3]],
    green: [[-2.0, 0.93], [-1.8, 1.46], [0.28, 1.49], [1.15, 0.93]], greenW: 0.85,
    windows: [[[-0.02, 0.98], [0.99, 0.98], [0.3, 1.43], [-0.02, 1.43]], [[-0.12, 0.98], [-0.12, 1.43], [-1.38, 1.42], [-1.6, 0.98]]],
    screen: [[1.15, 0.93], [0.28, 1.49]], rear: [[-1.8, 1.46], [-2.0, 0.93]],
    door: { side: 1, z0: -0.04, z1: 1.02, y0: 0.36, y1: 0.93 },
    seams: [-1.25, -0.04, 1.02], seamY: [0.36, 0.93], handles: [0.68, -0.5], handleY: 0.84, mirror: [0.95, 1.0],
    head: [{ x: 0.6, y: 0.73, w: 0.34, h: 0.1 }], tail: [{ x: 0.68, y: 0.86, w: 0.26, h: 0.14 }],
    amberF: [{ x: 0.8, y: 0.62, w: 0.08, h: 0.05 }], amberB: [{ x: 0.47, y: 0.86, w: 0.1, h: 0.08 }],
    grille: { x: 0, y: 0.6, w: 0.6, h: 0.1 }, plateF: { x: 0, y: 0.42, w: 0.5, h: 0.11 }, plateB: { x: 0, y: 0.62, w: 0.5, h: 0.11 },
    bumperF: [0.3, 0.4], bumperB: [0.3, 0.44],
    patches: [{ z: [1.15, 1.8], y: [0.95, 0.86], hw: 0.68 }, { z: [-1.7, 0.22], y: [1.46, 1.49], hw: 0.6 }, { z: [0.9, 1.12], y: [1.09, 0.95], hw: 0.6 }],
    leafN: 55,
  },
  van: {
    L: 5.0, W: 1.95, H: 2.08, R: 0.34, rimR: 0.21, tyreW: 0.225, axles: [-1.45, 1.65], arch: 0.45, bottom: 0.33, bs: 0.05, bt: 0.07,
    low: [[-2.47, 0.33], [-2.5, 0.5], [-2.5, 1.98], [-2.42, 2.06], [1.05, 2.06], [1.3, 1.98], [1.82, 1.12], [2.3, 1.0], [2.47, 0.82], [2.5, 0.5], [2.45, 0.33]],
    windows: [[[0.98, 1.16], [1.66, 1.16], [1.25, 1.88], [0.98, 1.9]]],
    screen: [[1.82, 1.12], [1.3, 1.98]],
    faceB: [{ x: 0.45, y: 1.62, w: 0.6, h: 0.4 }],
    door: { side: 1, z0: 0.92, z1: 1.72, y0: 0.38, y1: 1.12 },
    seams: [0.92, 1.72, -0.25], seamY: [0.38, 1.9], handles: [1.02, -0.12], handleY: 1.0, mirror: [1.62, 1.28],
    head: [{ x: 0.68, y: 0.86, w: 0.34, h: 0.14 }], tail: [{ x: 0.85, y: 0.95, w: 0.14, h: 0.38 }],
    amberF: [{ x: 0.9, y: 0.76, w: 0.08, h: 0.06 }], amberB: [{ x: 0.85, y: 0.66, w: 0.14, h: 0.1 }],
    grille: { x: 0, y: 0.68, w: 0.9, h: 0.18 }, plateF: { x: 0, y: 0.47, w: 0.5, h: 0.11 }, plateB: { x: 0, y: 0.52, w: 0.5, h: 0.11 },
    bumperF: [0.33, 0.45], bumperB: [0.33, 0.45],
    patches: [{ z: [1.86, 2.3], y: [1.11, 1.0], hw: 0.8 }, { z: [-2.35, 1.0], y: [2.06, 2.06], hw: 0.85 }, { z: [1.62, 1.8], y: [1.45, 1.15], hw: 0.75 }],
    leafN: 85,
  },
  bus: {
    L: 11.0, W: 2.5, H: 3.05, R: 0.5, rimR: 0.3, tyreW: 0.3, axles: [-2.9, 3.0], arch: 0.75, bottom: 0.35, bs: 0.06, bt: 0.08,
    low: [[-5.47, 0.35], [-5.5, 0.6], [-5.5, 2.88], [-5.38, 3.05], [5.28, 3.05], [5.48, 2.86], [5.52, 0.62], [5.47, 0.35]],
    windows: [], winsL: [...busWindows(1), [[4.1, 1.22], [5.15, 1.22], [5.15, 2.62], [4.1, 2.62]]], winsR: busWindows(-1),
    faceF: [{ x: 0, y: 1.85, w: 2.25, h: 1.6 }], faceB: [{ x: 0, y: 2.25, w: 1.8, h: 0.7 }],
    door: { side: -1, z0: 4.1, z1: 5.2, y0: 0.42, y1: 2.72 },
    seams: [], seamY: [0.4, 2.7], handles: [], handleY: 1, mirror: [5.35, 2.35],
    head: [{ x: 0.95, y: 0.74, w: 0.42, h: 0.16 }], tail: [{ x: 1.04, y: 1.05, w: 0.2, h: 0.5 }],
    amberF: [{ x: 0.95, y: 0.95, w: 0.18, h: 0.07 }], amberB: [{ x: 1.04, y: 0.68, w: 0.2, h: 0.12 }],
    grille: { x: 0, y: 0.62, w: 1.1, h: 0.16 }, plateF: { x: 0, y: 0.45, w: 0.52, h: 0.12 }, plateB: { x: 0, y: 0.6, w: 0.52, h: 0.12 },
    dest: { x: 0, y: 2.74, w: 1.9, h: 0.14 },
    bumperF: [0.35, 0.56], bumperB: [0.35, 0.56],
    patches: [{ z: [-5.2, 5.1], y: [3.05, 3.05], hw: 1.1 }],
    leafN: 220,
  },
};

/** outer size of each kind (m): length, width, height */
export const CAR_SIZE: Record<CarKind, { L: number; W: number; H: number }> = Object.fromEntries(
  (Object.keys(SPECS) as CarKind[]).map((k) => [k, { L: SPECS[k].L, W: SPECS[k].W, H: SPECS[k].H }])) as Record<CarKind, { L: number; W: number; H: number }>;
/** muted, believable paints (no brand colours) */
export const CAR_COLORS = ["#8c9298", "#2c3a4e", "#6e2a26", "#d9d7cf", "#3c4a3a", "#1f2124", "#9a8a6e", "#4a6a82", "#a8a39a", "#5a3a2e", "#c4b48a", "#3a5a6a"];
/** hazard lamps: on for ~0.4 s, off for ~0.4 s (car batteries keep them blinking for a day) */
export const hazardBlink = (f: number, phase = 0) => (((f + phase) % 24) < 12 ? 1 : 0);

// ---------------------------------------------------------------- geometry helpers
type Parts = Record<string, THREE.BufferGeometry[]>;
const add = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(g.index ? g.toNonIndexed() : g); };
const box = (P: Parts, k: string, x: P2, y: P2, z: P2) => {
  const g = new THREE.BoxGeometry(Math.max(1e-3, x[1] - x[0]), Math.max(1e-3, y[1] - y[0]), Math.max(1e-3, z[1] - z[0]));
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  add(P, k, g);
};
const merge = (P: Parts) => {
  const out: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) {
    const clean = gs.map((g) => { for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a); return g; });
    out[k] = mergeGeometries(clean, false)!;
  }
  return out;
};
const polyShape = (pts: P2[], flipZ = false) => {
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(flipZ ? -z : z, y) : s.moveTo(flipZ ? -z : z, y)));
  return s;
};
/** a shape in the (z, y) profile plane extruded across x, centred on x = xc, total width w (bevelled edges) */
function extrudeX(shape: THREE.Shape, w: number, xc = 0, bs = 0, bt = 0, curve = 10) {
  const depth = Math.max(0.002, w - 2 * bt);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bt > 0, bevelSize: bs, bevelThickness: bt, bevelSegments: 3, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2);
  g.translate(xc, 0, 0);
  return g;
}
/** a flat (z, y) polygon on the side plane x = s * x, facing outward */
function sidePane(pts: P2[], x: number, s: 1 | -1) {
  const g = new THREE.ShapeGeometry(polyShape(pts, s > 0));
  g.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2);
  g.translate(s * x, 0, 0);
  return g;
}
/** a flat (x, y) rectangle on a face plane z (front s = +1 faces +z) */
function facePane(l: Lamp, z: number, s: 1 | -1) {
  const g = new THREE.PlaneGeometry(l.w, l.h);
  if (s < 0) g.rotateY(Math.PI);
  g.translate(l.x, l.y, z);
  return g;
}
/** a sloped glass quad on a profile segment a -> b (outward normal = (dy, -dz)), half width hw, lifted by off */
function slopeQuad(a: P2, b: P2, hw: number, off: number, inset = 0.05) {
  const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy), uz = dz / L, uy = dy / L, nz = uy, ny = -uz;
  const A: P2 = [a[0] + uz * inset + nz * off, a[1] + uy * inset + ny * off], B: P2 = [b[0] - uz * inset + nz * off, b[1] - uy * inset + ny * off];
  const g = new THREE.BufferGeometry();
  const v = [-hw, A[1], A[0], hw, A[1], A[0], hw, B[1], B[0], -hw, A[1], A[0], hw, B[1], B[0], -hw, B[1], B[0]];
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
/** z of the body outline at height y (front = the largest z) */
function edgeZ(poly: P2[], y: number, front: boolean) {
  let best = front ? -Infinity : Infinity;
  for (let i = 0; i < poly.length - 1; i++) {
    const [z0, y0] = poly[i], [z1, y1] = poly[i + 1];
    if (y0 !== y1 && (y - y0) * (y - y1) <= 0) { const z = z0 + ((z1 - z0) * (y - y0)) / (y1 - y0); best = front ? Math.max(best, z) : Math.min(best, z); }
  }
  return Number.isFinite(best) ? best : front ? poly[poly.length - 1][0] : poly[0][0];
}
/** grow a convex polygon by d (vertex along the bisector) */
function grow(pts: P2[], d: number): P2[] {
  const n = pts.length, cz = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n;
  return pts.map(([z, y]) => { const l = Math.hypot(z - cz, y - cy) || 1; return [z + ((z - cz) / l) * d * 1.25, y + ((y - cy) / l) * d]; });
}

function bodyShape(S: Spec) {
  const sh = new THREE.Shape(), o = S.low;
  sh.moveTo(o[0][0], o[0][1]);
  for (let i = 1; i < o.length; i++) sh.lineTo(o[i][0], o[i][1]);
  const [ar, af] = S.axles;
  for (const ax of [af, ar]) {
    sh.lineTo(ax + S.arch, S.bottom);
    sh.absarc(ax, S.bottom, S.arch, 0, Math.PI, false);
  }
  return sh;
}

// ---------------------------------------------------------------- build one kind (memo per kind + lod)
type Leaf = { hinge: V3; sign: number; parts: Record<string, THREE.BufferGeometry> };
type Built = {
  body: Record<string, THREE.BufferGeometry>;
  closed: Record<string, THREE.BufferGeometry>;   // drawn only with the door shut
  open: Record<string, THREE.BufferGeometry>;     // drawn only with the door open (the dark opening, the seat)
  leaves: Leaf[];
  wheels: { pos: V3; side: 1 | -1 }[];
  rim: Record<string, THREE.BufferGeometry>;
};
const W_OFF = (lod: number) => (lod ? 0.006 : 0.02);

function build(kind: CarKind, lod: 0 | 1): Built {
  return memo(`deathA:car:built:${kind}:${lod}`, () => {
    const S = SPECS[kind], P: Parts = {}, C: Parts = {}, O: Parts = {}, hw = S.W / 2, off = W_OFF(lod);
    const D = S.door, ds = D.side;
    // body + greenhouse
    add(P, "paint", extrudeX(bodyShape(S), S.W, 0, S.bs, S.bt, 12));
    const gw = S.green ? S.W * (S.greenW ?? 0.85) : S.W, ghw = gw / 2;
    if (S.green) {
      const [[z0, y0], [z1, y1], [z2, y2], [z3, y3]] = S.green;
      add(P, "paint", extrudeX(polyShape([[z1 - 0.03, y1 + 0.0], [z2 + 0.03, y2 + 0.0], [z2 - 0.02, y2 + 0.045], [z1 + 0.05, y1 + 0.045]]), gw - 0.02, 0, 0.02, 0.05));
      for (const sx of [1, -1]) {
        const xc = sx * (ghw - 0.035);
        add(P, "paint", extrudeX(polyShape([[z3 + 0.05, y3], [z3 - 0.06, y3], [z2 - 0.03, y2 + 0.02], [z2 + 0.05, y2 + 0.02]]), 0.06, xc, 0.006, 0.01));
        add(P, "paint", extrudeX(polyShape([[z0 + 0.2, y0], [z0 - 0.06, y0], [z1 - 0.05, y1 + 0.02], [z1 + 0.12, y1 + 0.02]]), 0.06, xc, 0.006, 0.01));
        add(P, "trim", extrudeX(polyShape([[-0.05, y0], [-0.13, y0], [-0.13, y1 + 0.02], [-0.05, y1 + 0.02]]), 0.05, xc, 0.004, 0.008));
        // the front seats: shoulders of the backrest and a headrest on two pins
        const sc = sx * 0.37;
        add(P, "seatL", extrudeX(polyShape([[0.06, 0.9], [-0.1, 0.9], [-0.16, 1.17], [-0.05, 1.18]]), 0.42, sc, 0.03, 0.04));
        add(P, "seatL", extrudeX(polyShape([[-0.06, 1.23], [-0.14, 1.23], [-0.16, 1.34], [-0.08, 1.34]]), 0.2, sc, 0.025, 0.03));
        for (const dx of [-0.05, 0.05]) box(P, "rim", [sc + dx - 0.006, sc + dx + 0.006], [1.14, 1.24], [-0.115, -0.1]);
        add(P, "seatL", extrudeX(polyShape([[-1.02, 1.12], [-1.1, 1.12], [-1.13, 1.22], [-1.05, 1.22]]), 0.22, sc * 1.0, 0.02, 0.03));
      }
      add(P, "seatL", extrudeX(polyShape([[-0.86, 0.9], [-1.06, 0.9], [-1.12, 1.1], [-1.0, 1.11]]), 1.24, 0, 0.03, 0.04));
      add(P, "dark", extrudeX(polyShape([[0.72, 0.96], [1.16, 0.96], [1.1, 1.0], [0.84, 1.045], [0.72, 1.02]]), gw - 0.14, 0, 0.01, 0.02));
      const wh = new THREE.TorusGeometry(0.165, 0.014, 10, 36); wh.rotateX(-0.42); wh.translate(0.37, 1.02, 0.6); add(P, "trim", wh);
      box(P, "trim", [-0.09, 0.09], [1.3, 1.36], [0.3, 0.32]);
    }
    // wheel wells (dark half discs between the tyres, so the arches never show daylight through the car)
    for (const ax of S.axles) {
      const s = new THREE.Shape(); s.moveTo(ax + S.arch - S.bs - 0.01, S.bottom); s.absarc(ax, S.bottom, S.arch - S.bs - 0.01, 0, Math.PI, false);
      add(P, "dark", extrudeX(s, S.W - 2 * S.tyreW - 0.2, 0));
    }
    // side windows (on the greenhouse for cars, on the body for the van / bus)
    const sideX = (S.green ? ghw : hw) + off;
    for (const s of [1, -1] as const) {
      const list = [...S.windows, ...(s > 0 ? S.winsL ?? [] : S.winsR ?? [])];
      list.forEach((w, i) => {
        if (S.green && !lod) return;                              // lod 0: the whole greenhouse is glass
        const isDoorWin = kind !== "bus" && i === 0 && s === ds;
        add(isDoorWin ? C : P, "glass", sidePane(w, sideX, s));
      });
    }
    // sloped glass
    const sw = (S.green ? ghw : hw) * 0.9;
    if (S.screen) add(P, "glass", slopeQuad(S.screen[0], S.screen[1], sw, 0.02));
    if (S.rear) add(P, "glass", slopeQuad(S.rear[0], S.rear[1], sw * 0.95, 0.02));
    // nose / tail faces: glass, lamps, grille, plates, bumpers (embedded boxes, never coplanar)
    const zF = (y: number) => edgeZ(S.low, y, true) + S.bs, zB = (y: number) => edgeZ(S.low, y, false) - S.bs;
    const faceBox = (k: string, l: Lamp, front: boolean, sym: boolean, depth = 0.06, out = 0.014) => {
      for (const sx of sym ? [1, -1] : [1]) {
        const x: P2 = [sx * l.x - l.w / 2, sx * l.x + l.w / 2], y: P2 = [l.y - l.h / 2, l.y + l.h / 2];
        const z = front ? Math.min(zF(y[0]), zF(y[1]), zF(l.y)) : Math.max(zB(y[0]), zB(y[1]), zB(l.y));
        box(P, k, x, y, front ? [z - depth, z + out] : [z - out, z + depth]);
      }
    };
    for (const l of S.head) faceBox("lamp", l, true, true);
    for (const l of S.tail) faceBox("tail", l, false, true);
    for (const l of S.amberF) faceBox("amber", l, true, true);
    for (const l of S.amberB) faceBox("amber", l, false, true);
    if (S.grille) faceBox("dark", S.grille, true, false, 0.06, 0.01);
    if (S.plateF) faceBox("plate", S.plateF, true, false, 0.05, 0.016);
    if (S.plateB) faceBox("plate", S.plateB, false, false, 0.05, 0.016);
    if (S.dest) faceBox("dark", S.dest, true, false, 0.06, 0.012);
    for (const l of S.faceF ?? []) faceBox("glass", l, true, false, 0.08, 0.012);
    for (const l of S.faceB ?? []) faceBox("glass", l, false, kind === "van", 0.08, 0.012);
    const bump = (y: P2, front: boolean) => { const yc = (y[0] + y[1]) / 2; faceBox("trim", { x: 0, y: yc, w: S.W - 0.16, h: y[1] - y[0] }, front, false, 0.1, 0.035); };
    bump(S.bumperF, true); bump(S.bumperB, false);
    // sills between the arches (dark), both sides
    const [ar, af] = S.axles, zs: P2[] = [[S.low[0][0] + 0.1, ar - S.arch + 0.02], [ar + S.arch - 0.02, af - S.arch + 0.02], [af + S.arch - 0.02, S.low[S.low.length - 1][0] - 0.1]];
    for (const s of [1, -1]) for (const z of zs) if (z[1] - z[0] > 0.1) box(P, "trim", s > 0 ? [hw - 0.04, hw + 0.012] : [-hw - 0.012, -hw + 0.04], [S.bottom - 0.02, S.bottom + (kind === "bus" ? 0.22 : 0.08)], z);
    if (kind === "bus") {
      // white roof cap and a dark band under the windows (a city-bus livery without any logo)
      box(P, "roofW", [-hw + 0.03, hw - 0.03], [3.02, 3.09], [-5.32, 5.24]);
      for (const s of [1, -1]) box(P, "trim", s > 0 ? [hw - 0.03, hw + 0.004] : [-hw - 0.004, -hw + 0.03], [1.18, 1.26], [-5.3, 5.3]);
      // mid doors (always shut): glass leaves + frames on -x
      for (const z of [[-0.62, -0.01], [0.01, 0.62]] as P2[]) add(P, "glass", sidePane([[z[0], 0.45], [z[1], 0.45], [z[1], 2.7], [z[0], 2.7]], hw + off, -1));
      box(P, "trim", [-hw - 0.012, -hw + 0.03], [0.42, 2.74], [-0.66, -0.62]); box(P, "trim", [-hw - 0.012, -hw + 0.03], [0.42, 2.74], [0.62, 0.66]);
      box(P, "trim", [-hw - 0.012, -hw + 0.03], [2.7, 2.76], [-0.66, 0.66]);
    }
    if (kind === "van") box(P, "dark", [-0.008, 0.008], [0.42, 1.98], [-2.5 - S.bs - 0.012, -2.5 - S.bs + 0.03]);   // rear doors split
    // details (lod 1): seams, handles, mirrors, wipers
    if (lod) {
      for (const s of [1, -1]) {
        const xa: P2 = s > 0 ? [hw - 0.012, hw + 0.004] : [-hw - 0.004, -hw + 0.012];
        for (const z of S.seams) box(P, "dark", xa, [S.seamY[0], S.seamY[1]], [z - 0.006, z + 0.006]);
        for (const z of S.handles) {
          const onDoor = s === ds && z > D.z0 && z < D.z1;
          box(onDoor ? C : P, "trim", s > 0 ? [hw - 0.01, hw + 0.025] : [-hw - 0.025, -hw + 0.01], [S.handleY - 0.02, S.handleY + 0.02], [z - 0.09, z + 0.09]);
        }
        if (S.mirror) {
          const [mz, my] = S.mirror, mx = kind === "bus" ? hw + 0.25 : hw + 0.1;
          box(P, kind === "bus" ? "trim" : "paint", s > 0 ? [mx - 0.16, mx + 0.02] : [-mx - 0.02, -mx + 0.16], [my - 0.06, my + 0.06], [mz - 0.06, mz + 0.05]);
          if (kind === "bus") box(P, "trim", s > 0 ? [hw, mx] : [-mx, -hw], [my + 0.25, my + 0.29], [mz - 0.02, mz + 0.02]);
        }
      }
      if (S.screen) for (const sx of [-0.35, 0.25]) {
        const [a] = S.screen, y = a[1] + 0.03 + S.bs, z = a[0] - 0.05;
        box(P, "dark", [sx * (S.W / 1.8) - 0.28, sx * (S.W / 1.8) + 0.28], [y, y + 0.025], [z - 0.02, z + 0.02]);
      }
    }
    // door: the dark opening + the seat (open), the swinging leaf (paint skin + dark inner panel + window)
    const leaves: Leaf[] = [];
    const doorRect: P2[] = [[D.z0, D.y0], [D.z1, D.y0], [D.z1, D.y1], [D.z0, D.y1]];
    add(O, "inside", sidePane(doorRect, hw + 0.005, ds));
    if (kind !== "bus") {
      const z0 = D.z0, y0 = D.y0;
      add(O, "seat", sidePane([[z0 + 0.06, y0 + 0.1], [z0 + 0.62, y0 + 0.1], [z0 + 0.6, y0 + 0.24], [z0 + 0.26, y0 + 0.28], [z0 + 0.2, D.y1], [z0 + 0.04, D.y1]], hw + 0.008, ds));
      {
        const px = S.green ? ghw : hw;
        add(O, "inside", sidePane(S.windows[0], px + off, ds));
        const w0 = S.windows[0], wz0 = Math.min(...w0.map((p) => p[0]));
        add(O, "seat", sidePane([[wz0 + 0.02, w0[0][1] - 0.01], [wz0 + 0.2, w0[0][1] - 0.01], [wz0 + 0.17, w0[0][1] + 0.2], [wz0 + 0.03, w0[0][1] + 0.22]], px + off + 0.003, ds));
        // steering wheel rim seen through the opening window
        const wheel = new THREE.Shape(); const cz = Math.max(...w0.map((p) => p[0])) - 0.42, cy = w0[0][1] + 0.08;
        wheel.absarc(-cz * (ds > 0 ? 1 : -1), cy, 0.17, 0, Math.PI * 2, false);
        const hole = new THREE.Path(); hole.absarc(-cz * (ds > 0 ? 1 : -1), cy, 0.14, 0, Math.PI * 2, true); wheel.holes.push(hole);
        const wg = new THREE.ShapeGeometry(wheel, 24); wg.rotateY(ds > 0 ? Math.PI / 2 : -Math.PI / 2); wg.translate(ds * (px + off + 0.004), 0, 0); add(O, "seat", wg);
      }
      // the leaf (hinge at the front edge)
      const LP: Parts = {}, hx = ds * (hw - 0.04), hz = D.z1;
      const r = 0.05, dsh = new THREE.Shape();
      dsh.moveTo(D.z0 + r, D.y0); dsh.lineTo(D.z1 - r, D.y0); dsh.quadraticCurveTo(D.z1, D.y0, D.z1, D.y0 + r); dsh.lineTo(D.z1, D.y1);
      dsh.lineTo(D.z0, D.y1); dsh.lineTo(D.z0, D.y0 + r); dsh.quadraticCurveTo(D.z0, D.y0, D.z0 + r, D.y0);
      add(LP, "paint", extrudeX(dsh, 0.035, ds * (hw - 0.0175), 0.008, 0.008, 6));
      add(LP, "inside", extrudeX(polyShape([[D.z0 + 0.04, D.y0 + 0.04], [D.z1 - 0.04, D.y0 + 0.04], [D.z1 - 0.04, D.y1 - 0.01], [D.z0 + 0.04, D.y1 - 0.01]]), 0.05, ds * (hw - 0.06)));
      for (const z of S.handles) if (z > D.z0 && z < D.z1) box(LP, "trim", ds > 0 ? [hw - 0.01, hw + 0.025] : [-hw - 0.025, -hw + 0.01], [S.handleY - 0.02, S.handleY + 0.02], [z - 0.09, z + 0.09]);
      if (S.green || kind === "van") {
        const w0 = S.windows[0], px = S.green ? ghw : hw;
        add(LP, "glass", sidePane(w0, px + off, ds));
        const fr = polyShape(grow(w0, 0.04)); const hole = new THREE.Path(); w0.forEach(([z, y], i) => (i ? hole.lineTo(z, y) : hole.moveTo(z, y))); fr.holes.push(hole);
        add(LP, "paint", extrudeX(fr, 0.03, ds * (px - 0.005)));
        if (S.green) add(LP, "paint", extrudeX(polyShape([[D.z0, D.y1 - 0.01], [D.z1, D.y1 - 0.01], [D.z1 - 0.05, w0[0][1]], [D.z0, w0[0][1]]]), hw - ghw + 0.02, ds * ((hw + ghw) / 2 - 0.01)));
      }
      const parts = merge(LP);
      for (const g of Object.values(parts)) g.translate(-hx, 0, -hz);
      leaves.push({ hinge: [hx, 0, hz], sign: Math.sign(D.z0 - D.z1) * ds, parts });
      // shut: the window pane of the door side is in C (above); with the door shut nothing else changes
    } else {
      // bus front doors: two glass leaves fold out (shut: panes in C)
      const x = hw + off;
      for (const [za, zb, hz] of [[4.12, 4.64, 4.12], [4.66, 5.18, 5.18]] as [number, number, number][]) {
        const pane: P2[] = [[za, 0.46], [zb, 0.46], [zb, 2.68], [za, 2.68]];
        add(C, "glass", sidePane(pane, x, -1));
        const LP: Parts = {};
        add(LP, "glass", sidePane(pane, x, -1));
        for (const yy of [[0.42, 0.48], [2.66, 2.72], [1.3, 1.34]] as P2[]) box(LP, "trim", [-hw - 0.02, -hw + 0.01], yy, [za, zb]);
        box(LP, "trim", [-hw - 0.02, -hw + 0.01], [0.42, 2.72], hz < 5 ? [za, za + 0.04] : [zb - 0.04, zb]);
        const parts = merge(LP), hx = -hw;
        for (const g of Object.values(parts)) g.translate(-hx, 0, -hz);
        const free = hz < 5 ? zb : za;
        leaves.push({ hinge: [hx, 0, hz], sign: Math.sign(free - hz) * ds, parts });
      }
      for (const z of [4.1, 4.65, 5.2]) box(C, "trim", [-hw - 0.012, -hw + 0.03], [0.42, 2.74], [z - 0.025, z + 0.025]);
      // steps inside the open door
      for (const y of [0.5, 0.76]) add(O, "seat", sidePane([[4.15, y - 0.03], [5.15, y - 0.03], [5.15, y + 0.02], [4.15, y + 0.02]], hw + 0.008, -1));
    }
    // wheels: FL, FR, RL, RR
    const wx = hw - S.tyreW / 2 - 0.03;
    const wheels: Built["wheels"] = [[1, af], [-1, af], [1, ar], [-1, ar]].map(([s, z]) => ({ pos: [s * wx, S.R, z] as V3, side: s as 1 | -1 }));
    return { body: merge(P), closed: merge(C), open: merge(O), leaves, wheels, rim: rimParts(S, lod) };
  });
}

// ---------------------------------------------------------------- wheels
function tyreGeo(S: Spec, flat: number) {
  return memo(`deathA:car:tyre:${S.R}:${S.tyreW}:${flat}`, () => {
    const R = S.R, hw = S.tyreW / 2, sh = Math.min(0.05, S.tyreW * 0.22), ri = S.rimR + 0.005;
    const prof: P2[] = [[ri, -hw * 0.9], [R - sh, -hw], [R - sh * 0.3, -hw * 0.82], [R, -hw * 0.45], [R, hw * 0.45], [R - sh * 0.3, hw * 0.82], [R - sh, hw], [ri, hw * 0.9]];
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 36);
    g.rotateZ(Math.PI / 2);
    if (flat > 0) {
      const p = g.attributes.position as THREE.BufferAttribute, d = flat * 0.6 * (R - S.rimR), lim = -(R - d);
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y < lim + d * 0.6) {
          const k = Math.min(1, (lim + d * 0.6 - y) / (d * 1.6));
          p.setX(i, p.getX(i) * (1 + 0.45 * k));
          if (y < lim) p.setY(i, lim - (lim - y) * 0.1);
        }
      }
    }
    g.computeVertexNormals();
    return g;
  });
}
/** rim (outer face toward +x) + spoke holes + hub, in wheel-local coordinates */
function rimParts(S: Spec, lod: number) {
  const P: Parts = {}, rr = S.rimR, w = S.tyreW * 0.86;
  const barrel = new THREE.CylinderGeometry(rr, rr, w, 28, 1, true); barrel.rotateZ(Math.PI / 2); add(P, "rim", barrel);
  const face = new THREE.CylinderGeometry(rr * 0.98, rr * 0.98, 0.02, 28); face.rotateZ(Math.PI / 2); face.translate(w / 2 - 0.03, 0, 0); add(P, "rim", face);
  const back = new THREE.CylinderGeometry(rr, rr, 0.01, 20); back.rotateZ(Math.PI / 2); back.translate(-w / 2 + 0.02, 0, 0); add(P, "dark", back);
  const lip = new THREE.TorusGeometry(rr * 0.97, 0.012, 6, 32); lip.rotateY(Math.PI / 2); lip.translate(w / 2 - 0.02, 0, 0); add(P, "rim", lip);
  if (lod) for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3, hole = new THREE.BoxGeometry(0.012, rr * 0.36, rr * 0.24);
    hole.rotateX(a); hole.translate(w / 2 - 0.016, Math.sin(a) * rr * 0.6, Math.cos(a) * rr * 0.6); add(P, "dark", hole);
  }
  const hub = new THREE.CylinderGeometry(rr * 0.22, rr * 0.26, 0.03, 16); hub.rotateZ(Math.PI / 2); hub.translate(w / 2 - 0.012, 0, 0); add(P, "trim", hub);
  return merge(P);
}

// ---------------------------------------------------------------- materials (dust film in the shader)
function dusted(m: THREE.MeshStandardMaterial, dust: number, glass: boolean, key: string) {
  if (dust <= 0.001) { m.customProgramCacheKey = () => `deathA-car-${key}`; return m; }
  const D = dust.toFixed(2);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCP = position;\nvCN = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vCP;\nvarying vec3 vCN;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec3 dNn = normalize(vCN);
        float dUp = smoothstep(0.15, 0.85, dNn.y);
        float dLow = (1.0 - abs(dNn.y)) * smoothstep(1.0, 0.3, vCP.y);
        float dN = 0.62 + 0.6 * wiFbm(vCP.xz * 2.3 + vCP.y * 1.7) + 0.22 * wiNoise(vCP.zy * 13.0 + vCP.x * 7.0);
        float dA = clamp(${D} * (0.22 + 0.78 * dUp + 0.7 * dLow) * dN, 0.0, ${glass ? "0.8" : "0.9"});
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.355, 0.29) * (0.85 + 0.3 * wiNoise(vCP.xz * 5.0)), dA);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, dA);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - dA;");
  };
  m.customProgramCacheKey = () => `deathA-car-dust-${D}-${glass ? 1 : 0}`;
  return m;
}
const q10 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 10) / 10;
function carMats(color: string, dust: number, hazard: number, hl = 0, tl = 0) {
  return memo(`deathA:car:mats:${color}:${dust}:${hazard}:${hl}:${tl}`, () => {
    const std = (key: string, o: THREE.MeshStandardMaterialParameters, glass = false) => dusted(new THREE.MeshStandardMaterial(o), dust, glass, key);
    return {
      paint: std("paint", { color, roughness: 0.3, metalness: 0.25, envMapIntensity: 1.6 }),
      glass: std("glass", { color: "#9fb8c4", roughness: 0.05, metalness: 0, envMapIntensity: 1.4, side: THREE.DoubleSide, transparent: true, opacity: 0.13, depthWrite: false }, true),
      seatL: new THREE.MeshStandardMaterial({ color: "#c79a6a", roughness: 0.7 }),
      trim: std("trim", { color: "#26282b", roughness: 0.75 }),
      dark: new THREE.MeshStandardMaterial({ color: "#121314", roughness: 0.9 }),
      rim: std("rim", { color: "#a9aaa6", roughness: 0.38, metalness: 0.7, envMapIntensity: 1.0 }),
      tyre: std("tyre", { color: "#1b1b1c", roughness: 0.92, side: THREE.DoubleSide }),
      lamp: std("lamp", { color: "#d9dcd8", roughness: 0.18, metalness: 0.3, envMapIntensity: 1.2, emissive: new THREE.Color("#ffeec6"), emissiveIntensity: hl * 9 }, true),
      tail: std("tail", { color: "#7a1612", roughness: 0.22, envMapIntensity: 1.1, emissive: new THREE.Color("#ff2418"), emissiveIntensity: tl * 3.2 }, true),
      amber: std("amber", { color: "#c8801e", roughness: 0.25, emissive: new THREE.Color("#ff9a1c"), emissiveIntensity: hazard * 5 }, true),
      plate: std("plate", { color: "#d6d6cf", roughness: 0.55 }),
      roofW: std("roofW", { color: "#e4e2dc", roughness: 0.5 }),
      inside: new THREE.MeshStandardMaterial({ color: "#1c1c1e", roughness: 0.95, side: THREE.DoubleSide }),
      seat: new THREE.MeshStandardMaterial({ color: "#3a3430", roughness: 0.9, side: THREE.DoubleSide }),
    } as Record<string, THREE.Material>;
  });
}
const NO_CAST = new Set(["glass", "inside", "seat", "plate", "lamp", "tail", "amber"]);

// ---------------------------------------------------------------- leaves (shared with the road litter)
/** autumn leaf colours (instance colours) */
export const LEAF_COLS = ["#c8641e", "#d89a2a", "#a8451c", "#8a5a2a", "#e0b040", "#7a3a18", "#b07a30", "#9a6a22", "#c0392b"];
/** one leaf, ~1 m long (scale it per instance to 0.06-0.14), lying flat (normal +y), slightly cupped */
export const leafGeometry = () => memo("deathA:leaf:geo", () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(0.5, -0.3, 0.38, 0.28, 0, 0.5); s.bezierCurveTo(-0.38, 0.28, -0.5, -0.3, 0, -0.5);
  const g = new THREE.ShapeGeometry(s, 5);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, 0.16 * p.getX(i) ** 2 + 0.04 * p.getZ(i));
  g.computeVertexNormals();
  return g;
});
export const leafMaterial = () => memo("deathA:leaf:mat", () => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => "deathA-leaf";
  return m;
});
function leafMesh(S: Spec, kind: CarKind, seed: number, n: number) {
  const r = rng(seed * 31 + 7), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const area = S.patches.map((p) => Math.abs(p.z[1] - p.z[0]) * p.hw);
  const tot = area.reduce((a, b) => a + b, 0);
  const im = new THREE.InstancedMesh(leafGeometry(), leafMaterial(), Math.max(1, n));
  for (let i = 0; i < n; i++) {
    let u = r() * tot, k = 0;
    while (k < area.length - 1 && u > area[k]) { u -= area[k]; k++; }
    const P = S.patches[k], t = r(), z = P.z[0] + (P.z[1] - P.z[0]) * t, y = P.y[0] + (P.y[1] - P.y[0]) * t + S.bs + 0.012;
    const x = (r() * 2 - 1) * P.hw * (0.75 + 0.2 * r()), pitch = -Math.atan2(P.y[1] - P.y[0], P.z[1] - P.z[0]);
    const s = (kind === "bus" ? 0.11 : 0.085) * (0.7 + r() * 0.6);
    e.set(pitch + (r() - 0.5) * 0.2, r() * Math.PI * 2, (r() - 0.5) * 0.25, "XYZ");
    im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e), new THREE.Vector3(s, s, s)));
    im.setColorAt(i, c.set(LEAF_COLS[Math.floor(r() * LEAF_COLS.length)]).multiplyScalar(0.8 + r() * 0.35));
  }
  im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
  im.layers.set(NOINK);
  return im;
}

// ---------------------------------------------------------------- <Car>
export type CarProps = {
  kind?: CarKind; color?: string; position?: V3; yaw?: number;
  door?: number; dust?: number; leaves?: number; flat?: number | [number, number, number, number]; hazard?: number;
  lod?: 0 | 1; seed?: number; shadows?: boolean;
  spin?: number;            // wheel roll angle (rad), + = rolling forward
};
const D2R = Math.PI / 180;
export const SedanA: React.FC<CarProps & { lights?: number; tail?: number; cabin?: number }> = ({ lights = 0, tail = 0, cabin = 0, kind = "sedan", color = "#8c9298", position = [0, 0, 0], yaw = 0, door = 0, dust = 0, leaves = 0, flat = 0, hazard = 0, lod = 1, seed = 1, shadows = true, spin = 0 }) => {
  const S = SPECS[kind], B = build(kind, lod), M = carMats(color, q10(dust), q10(hazard), q10(lights), q10(tail));
  const fl = (typeof flat === "number" ? [flat, flat, flat, flat] : flat).map((v) => Math.round(Math.min(1, Math.max(0, v)) * 4) / 4);
  const drops = fl.map((v) => v * 0.6 * (S.R - S.rimR));
  const avg = (drops[0] + drops[1] + drops[2] + drops[3]) / 4, wb = S.axles[1] - S.axles[0], tr = S.W - S.tyreW - 0.06;
  const pitch = ((drops[0] + drops[1]) / 2 - (drops[2] + drops[3]) / 2) / wb, roll = -((drops[0] + drops[2]) / 2 - (drops[1] + drops[3]) / 2) / tr;
  const nLeaves = lod ? Math.round(Math.min(1, Math.max(0, leaves)) * S.leafN) : 0;
  const lm = useMemo(() => (nLeaves > 0 ? leafMesh(S, kind, seed, nLeaves) : null), [S, kind, seed, nLeaves]);
  const open = door > 0.001, ang = Math.min(1, door) * (kind === "bus" ? 82 : 64) * D2R;
  const meshes = (parts: Record<string, THREE.BufferGeometry>, tag: string) =>
    Object.entries(parts).map(([k, g]) => <mesh key={`${tag}${k}`} geometry={g} material={M[k]} castShadow={shadows && !NO_CAST.has(k)} receiveShadow layers={NOINK} frustumCulled={false} />);
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group position={[0, -avg, 0]} rotation={[pitch, 0, roll]}>
        {meshes(B.body, "b")}
        {open ? meshes(B.open, "o") : meshes(B.closed, "c")}
        {open ? B.leaves.map((lf, i) => <group key={`l${i}`} position={lf.hinge} rotation={[0, lf.sign * ang, 0]}>{meshes(lf.parts, `l${i}`)}</group>) : null}
        {B.wheels.map((w, i) => (
          <group key={`w${i}`} position={w.pos} rotation={[0, w.side < 0 ? Math.PI : 0, 0]}>
            <group rotation={[spin * (w.side < 0 ? -1 : 1), 0, 0]}>
              <mesh geometry={tyreGeo(S, fl[i])} material={M.tyre} castShadow={shadows} receiveShadow layers={NOINK} frustumCulled={false} />
              {meshes(B.rim, `r${i}`)}
            </group>
          </group>
        ))}
        {cabin > 0 ? <pointLight position={[0, 1.3, 0.1]} color="#ffdca0" intensity={0.9 * cabin} distance={1.6} decay={1.2} /> : null}
        {lm ? <primitive object={lm} dispose={null} /> : null}
      </group>
    </group>
  );
};

export const CAR_R: Record<CarKind, number> = Object.fromEntries((Object.keys(SPECS) as CarKind[]).map((k) => [k, SPECS[k].R])) as Record<CarKind, number>;
