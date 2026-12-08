// What If 02 "Invisible", segment 2 (agent B): the arena's people and props. People are the hero model recoloured
// (<Person spec>): two courtside VIPs in suits, courtside neighbours, a security guard and a fan with a wristband,
// players of the made-up FOXES (orange) and WAVES (teal), a referee. Poses for a padded courtside chair (feet planted by
// leg IK, seat on the cushion), a duck-walk under an arm, a dunk / rim hang, staring at a hand, leaning to peek, leaning
// back. Props: the ball, the guard's scanner, a wristband, the VIP's phone with the ticket app, a striped popcorn bucket
// and kernels. Pure functions + small components; everything placed from rig.ts / You.tsx helpers (render-safe).
import React, { useMemo } from "react";
import * as THREE from "three";
import { POSES } from "../../cast";
import type { PoseDef } from "../../cast/rig";
import type { YouSpec } from "../../cast/You";
import { YOU, youMats } from "../../cast/You";
import { mixHex } from "../../cast/toon";
import { memo } from "../util";
import { COURTSIDE, V3 } from "./arenaBowl";
import { TEAM, ticketApp, AppState } from "./arenaTex";

// ---------------------------------------------------------------- people
const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, hairDots: mixHex(o.hair ?? YOU.hair, "#120a06", 0.45), ...o });
export const ARENA_PEOPLE = {
  // the VIP on the hero's left: navy suit, white shirt, glasses, grey temples (the phone)
  vip1: spec({ skin: "#e8b088", hair: "#6b625a", hairStyle: "short", glasses: "#c9a34a", top: "jacket", hoodie: "#1f2a44", top2: "#f4f1ea", jeans: "#232838", shoe: "#2b1e18", sole: "#1a1210", accent: "#1f2a44", build: 1.06, height: 1.0 }),
  // the VIP on the hero's right: charcoal suit, pink shirt, beard (the popcorn)
  vip2: spec({ skin: "#8a5a3c", hair: "#16100c", hairStyle: "buzz", beard: "#16100c", top: "jacket", hoodie: "#3a3a42", top2: "#e9a7a0", jeans: "#2e2e34", shoe: "#2b1e18", sole: "#1a1210", accent: "#3a3a42", build: 1.1, height: 1.02 }),
  guard: spec({ skin: "#c98c5d", hair: "#1a1210", hairStyle: "buzz", beard: "#1a1210", top: "jacket", hoodie: "#1b1c21", top2: "#f4f1ea", jeans: "#16171b", shoe: "#111111", sole: "#111111", accent: "#1b1c21", build: 1.16, height: 1.06 }),
  fan: spec({ skin: "#f0c0a0", hair: "#8a4a2a", hairStyle: "long", lashes: true, top: "jacket", hoodie: "#8e8a3c", top2: "#f8efda", bottom: "skirt", jeans: "#2f3442", legs: "#3a3330", shoe: "#2b1e18", sole: "#1a1210", accent: "#dda13a", build: 0.94, height: 0.97 }),
  // courtside neighbours (rows A and B)
  n1: spec({ skin: "#f1c6a2", hair: "#d9b27a", hairStyle: "ponytail", lashes: true, top: "jacket", hoodie: "#f0b23a", top2: "#1b1c21", bottom: "skirt", jeans: "#1b1c21", legs: "#2a2420", shoe: "#1b1c21", sole: "#111", accent: "#1b1c21", build: 0.93, height: 0.96 }),
  n2: spec({ skin: "#7a4a30", hair: "#16100c", hairStyle: "curly", top: "tee", hoodie: TEAM.home.main, top2: TEAM.home.second, jeans: "#2f3442", shoe: "#fdf7ea", accent: TEAM.home.second, build: 1.04 }),
  n3: spec({ skin: "#e8b088", hair: "#3a2722", hairStyle: "cap", cap: TEAM.home.main, top: "sweat", hoodie: "#f4efe4", jeans: "#41557a", shoe: "#fdf7ea", accent: TEAM.home.main, build: 1.02 }),
  n4: spec({ skin: "#b47a52", hair: "#1d1512", hairStyle: "bun", lashes: true, top: "jacket", hoodie: "#a8432e", top2: "#f8efda", jeans: "#2f3442", shoe: "#2b1e18", sole: "#111", accent: "#dda13a", build: 0.95, height: 0.97 }),
  n5: spec({ skin: "#f0c0a0", hair: "#d8d2c6", hairStyle: "short", glasses: "#2b1e18", top: "jacket", hoodie: "#41557a", top2: "#f4f1ea", jeans: "#6b6a66", shoe: "#2b1e18", sole: "#111", accent: "#41557a", build: 1.04 }),
  n6: spec({ skin: "#c98c5d", hair: "#2e2420", hairStyle: "short", top: "tee", hoodie: TEAM.home.second, top2: TEAM.home.main, jeans: "#5e80a6", shoe: "#fdf7ea", accent: TEAM.home.main, build: 1.0 }),
  n7: spec({ skin: "#5c3a26", hair: "#16100c", hairStyle: "long", lashes: true, top: "sweat", hoodie: "#2f8a83", jeans: "#22242b", shoe: "#fdf7ea", accent: "#dda13a", build: 0.94, height: 0.96 }),
  n8: spec({ skin: "#f1c6a2", hair: "#4a2a1c", hairStyle: "short", beard: "#4a2a1c", top: "tee", hoodie: "#22242b", top2: TEAM.home.second, jeans: "#41557a", shoe: "#22242b", accent: TEAM.home.second, build: 1.08 }),
  ref: spec({ skin: "#e8b088", hair: "#3a2722", hairStyle: "buzz", top: "tee", hoodie: "#8d9096", top2: "#1b1c21", jeans: "#1b1c21", shoe: "#111111", sole: "#111", accent: "#1b1c21", build: 1.0, height: 1.02 }),
} satisfies Record<string, YouSpec>;
export type ArenaWho = keyof typeof ARENA_PEOPLE;
/** a player of a team (jersey + shorts in the team colours), tall */
export const player = (team: "home" | "away", skin: string, hair: string, style: YouSpec["hairStyle"] = "short", build = 1.0, height = 1.15): YouSpec => {
  const T = TEAM[team];
  return spec({
    skin, hair, hairStyle: style, top: "tee", hoodie: T.main, top2: T.second, bottom: "shorts", jeans: T.main, legs: skin,
    sock: "#fdf7ea", shoe: team === "home" ? "#1b1c21" : "#fdf7ea", sole: team === "home" ? "#fdf7ea" : "#1b1c21", accent: T.second, build, height,
  });
};
export const PLAYERS = {
  star: player("home", "#6e4430", "#16100c", "buzz", 1.04, 1.16),     // the dunker / the high five
  mate: player("home", "#e8b088", "#4a2a1c", "short", 1.0, 1.13),
  def1: player("away", "#8a5a3c", "#16100c", "curly", 1.02, 1.15),
  def2: player("away", "#f1c6a2", "#a8432e", "short", 1.0, 1.12),
};

// ---------------------------------------------------------------- poses
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a: V3 | number | undefined, b: V3): V3 => { const v: V3 = typeof a === "number" ? [a, 0, 0] : a ?? [0, 0, 0]; return [v[0] + b[0], v[1] + b[1], v[2] + b[2]]; };
/** pelvis height offset that puts the seat on a courtside cushion (seat top COURTSIDE.seatH, ~1 cm sink) */
export const SIT_ROOT_Y = COURTSIDE.seatH + 0.155 - 0.86;
/** seated in a courtside chair (person origin = the chair seat centre, see seatPlace): upright, feet planted, hands on
 *  the thighs; `lean` adds a trunk lean forward (+) / back (-), `side` a lean to the person's left (+) */
export const sitPose = (o: { lean?: number; side?: number; twist?: number; hands?: "thighs" | "lap" | "none" } = {}): PoseDef => {
  const lean = o.lean ?? 0, side = o.side ?? 0, tw = o.twist ?? 0;
  const d: PoseDef = {
    root: [0, SIT_ROOT_Y, 0.0], pelvis: [-4 + lean * 0.3, tw * 0.3, 0], spine: [4 + lean * 0.7, tw * 0.7, -side], neck: [2, tw * 0.3, -side * 0.3], head: [-2, 0, 0],
    ikFL: { ankle: [0.13, 0.08, 0.43], pole: [0.2, 0.9, 1.2], yaw: 6 }, ikFR: { ankle: [-0.13, 0.08, 0.43], pole: [-0.2, 0.9, 1.2], yaw: 6 },
  };
  const h = o.hands ?? "thighs";
  if (h === "thighs") { d.ikL = { hand: [0.15, 0.66, 0.3], pole: [0.6, 0.6, -0.2], rot: [-70, 0, 10] }; d.ikR = { hand: [-0.15, 0.66, 0.3], pole: [-0.6, 0.6, -0.2], rot: [-70, 0, -10] }; }
  if (h === "lap") { d.ikL = { hand: [0.06, 0.7, 0.22], pole: [0.6, 0.5, -0.2], rot: [-60, 30, 0] }; d.ikR = { hand: [-0.06, 0.7, 0.24], pole: [-0.6, 0.5, -0.2], rot: [-60, -30, 0] }; }
  return d;
};
/** seated and clapping (t seconds) */
export const sitClap = (t: number, k = 1): PoseDef => {
  const c = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 2.4);
  return { ...sitPose({ lean: 4 }), ikL: { hand: [0.03 + 0.08 * c * k, 1.02, 0.34], pole: [0.7, 0.6, -0.2], rot: [-20, -70, 0] }, ikR: { hand: [-0.03 - 0.08 * c * k, 1.02, 0.34], pole: [-0.7, 0.6, -0.2], rot: [-20, 70, 0] } };
};
/** seated, both arms up cheering (t seconds) */
export const sitCheer = (t: number): PoseDef => {
  const b = Math.sin(t * 2 * Math.PI * 1.8);
  return { ...sitPose({ lean: -4 }), ikL: { hand: [0.32, 1.72 + 0.05 * b, 0.12], pole: [0.9, 1.1, -0.2], rot: [0, 0, -10] }, ikR: { hand: [-0.32, 1.72 - 0.05 * b, 0.12], pole: [-0.9, 1.1, -0.2], rot: [0, 0, 10] }, head: [-12, 0, 0] };
};
/** duck-walk: the walk cycle bent low (k 0..1 how low) */
export const duckWalk = (k: number) => (t: number): PoseDef => {
  const w = (POSES.walk as (t: number) => PoseDef)(t);
  const r = w.root ?? [0, 0, 0];
  return {
    ...w, root: [0, r[1] - 0.2 * k, 0.02 * k], pelvis: add(w.pelvis, [26 * k, 0, 0]), spine: add(w.spine, [26 * k, 0, 0]),
    neck: add(w.neck, [-16 * k, 0, 0]), head: add(w.head, [-24 * k, 0, 0]),
    hipL: add(w.hipL, [-22 * k, 0, 0]), hipR: add(w.hipR, [-22 * k, 0, 0]), knL: (w.knL as number) + 30 * k, knR: (w.knR as number) + 30 * k,
    ftL: (w.ftL as number) - 8 * k, ftR: (w.ftR as number) - 8 * k,
    shL: add(w.shL, [-30 * k, 0, 6 * k]), shR: add(w.shR, [-30 * k, 0, -6 * k]), elL: (w.elL as number) - 40 * k, elR: (w.elR as number) - 40 * k,
  };
};
/** the dunk: u 0..1 progress (take-off crouch, flight with the ball cocked back in the right hand, the slam, the hang) */
export const dunkPose = (u: number): PoseDef => {
  const fly = sstep(0.12, 0.3, u), slam = sstep(0.46, 0.56, u), hang = sstep(0.56, 0.66, u), drop = sstep(0.82, 1, u);
  const cock = fly * (1 - slam);
  return {
    root: [0, -0.12 * (1 - fly) + 0.05 * drop, 0],
    pelvis: [6 - 10 * fly + 8 * hang, 0, 0], spine: [10 - 18 * cock + 6 * slam, 0, 0], neck: [-6, 0, 0], head: [-18 + 8 * slam, 0, 0],
    hipL: [-30 * fly - 20 + 14 * hang, 0, 4], knL: 30 + 60 * fly - 40 * hang, ftL: 20 * fly,
    hipR: [10 * fly - 14, 0, -4], knR: 24 + 30 * fly - 10 * hang, ftR: 25 * fly,
    ikR: { hand: [-0.08, 2.0 + 0.45 * cock + 0.25 * slam - 0.05 * drop, 0.12 - 0.35 * cock + 0.55 * slam], pole: [-0.8, 1.6, -0.6], rot: [-30 - 60 * slam, 0, 0] },
    ikL: hang > 0.01
      ? { hand: [0.12, 2.18, 0.62 - 0.05 * drop], pole: [0.8, 1.6, -0.6], rot: [-80, 0, 0] }
      : { hand: [0.4, 1.35 + 0.4 * fly, 0.25], pole: [0.9, 1.0, -0.3], rot: [-30, 0, 20] },
  };
};
/** looking at the own left palm, puzzled (raised in front) */
export const stareHand = (k: number): PoseDef => ({
  pelvis: [0, 0, 0], spine: [4 * k, 8 * k, 0], neck: [6 * k, 4 * k, 0], head: [8 * k, 6 * k, 0], hipL: [0, 0, 3], hipR: [0, 0, -3], knL: 6, knR: 6,
  // the left palm held up below the chin, out to the side (the face stays clear), turned up to look at it
  ikL: { hand: [0.3 + 0.04 * (1 - k), 0.92 + 0.1 * k, 0.12 + 0.2 * k], pole: [0.8, 0.2, -0.5], rot: [-30 * k - 40, 60 * k, 0] },
  shR: [4, 0, -9], elR: -14,
});

// ---------------------------------------------------------------- placement helpers
const D2R = Math.PI / 180;
/** a seated person in a courtside chair at (x, z) of the near (+z) side: position + rotationY (deg) for <You>/<Person> */
export const seatPlace = (x: number, side: 1 | -1 = 1, row: "A" | "B" = "A") => {
  const z = side * (row === "A" ? COURTSIDE.zA : COURTSIDE.zB), y = row === "B" ? COURTSIDE.riser : 0;
  // the pelvis sits 4 cm behind the seat centre: the origin moves toward the back (away from the court)
  return { position: [x, y, z + side * 0.04] as V3, rotationY: side > 0 ? 180 : 0 };
};
/** a world point in the person space of a placed person (inverse of the root transform) */
export function toPerson(p: { position?: V3; rotationY?: number; scale?: number }, w: V3): V3 {
  const [px, py, pz] = p.position ?? [0, 0, 0], a = -(p.rotationY ?? 0) * D2R, k = p.scale ?? 1;
  const dx = (w[0] - px) / k, dy = (w[1] - py) / k, dz = (w[2] - pz) / k;
  return [Math.cos(a) * dx + Math.sin(a) * dz, dy, -Math.sin(a) * dx + Math.cos(a) * dz];
}

// ---------------------------------------------------------------- props
const ballTex = () => memo("inv-arena:ball", () => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#d4642a"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${i % 2 ? 120 : 255},${i % 2 ? 50 : 140},40,0.18)`; g.fillRect((i * 37.3) % 256, (i * 17.9) % 128, 1.5, 1.5); }
  g.strokeStyle = "#1a120e"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke();
  for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  for (const x of [0, 128, 256]) { g.beginPath(); g.ellipse(x, 64, 34, 64, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); g.beginPath(); g.ellipse(x, 64, 34, 64, 0, Math.PI / 2, (3 * Math.PI) / 2); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
export const Ball: React.FC<{ at: V3; spin?: number }> = ({ at, spin = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.75 }), []);
  return <mesh material={m} position={at} rotation={[spin, spin * 0.3, 0]} castShadow><sphereGeometry args={[0.12, 24, 16]} /></mesh>;
};

/** the VIP's phone: a thin slab with the ticket app; `M` = the hand bone world matrix it sits in */
export const PHONE = { w: 0.075, h: 0.158, d: 0.008 };
export const Phone: React.FC<{ matrix: THREE.Matrix4; app: AppState; bright?: number }> = ({ matrix, app, bright = 1.25 }) => {
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: "#16171b", roughness: 0.35, metalness: 0.6 }), []);
  const scr = useMemo(() => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: ticketApp({ total: app.total, reveal: 0 }), emissiveIntensity: bright, roughness: 0.2 }), [bright, app.total]);
  scr.emissiveMap = ticketApp(app);   // same define (USE_EMISSIVEMAP) for every state: a plain texture swap
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh material={body}><boxGeometry args={[PHONE.w, PHONE.h, PHONE.d]} /></mesh>
      <mesh material={scr} position={[0, 0, PHONE.d / 2 + 0.0005]}><planeGeometry args={[PHONE.w - 0.006, PHONE.h - 0.008]} /></mesh>
    </group>
  );
};

/** the guard's handheld scanner (a small grip with a red window) in a hand matrix */
export const Scanner: React.FC<{ matrix: THREE.Matrix4; on?: number }> = ({ matrix, on = 1 }) => {
  const m = useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#26272c", roughness: 0.5 }), red: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ff2a1a", emissiveIntensity: 3 }) }), []);
  m.red.emissiveIntensity = 1 + 3 * on;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh material={m.body} position={[0, -0.09, 0.03]}><boxGeometry args={[0.05, 0.16, 0.04]} /></mesh>
      <mesh material={m.body} position={[0, -0.02, 0.1]} rotation={[0.5, 0, 0]}><boxGeometry args={[0.06, 0.04, 0.1]} /></mesh>
      <mesh material={m.red} position={[0, -0.04, 0.152]} rotation={[0.5, 0, 0]}><planeGeometry args={[0.045, 0.02]} /></mesh>
    </group>
  );
};
/** a fabric wristband (neon) around the wrist of a hand matrix */
export const Wristband: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c6ff3a", emissive: "#5a8a00", emissiveIntensity: 0.4, roughness: 0.7 }), []);
  return <group matrixAutoUpdate={false} matrix={matrix}><mesh material={m} position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.042, 0.012, 6, 16]} /></mesh></group>;
};

/** striped popcorn bucket with a mound of kernels; `at` = bottom centre, tilt about x (rad) */
const bucketTex = () => memo("inv-arena:bucket", () => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f6efe2" : "#c8332b"; g.fillRect(i * 32, 0, 32, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
});
const kernelGeo = () => memo("inv-arena:kernel", () => {
  const g = new THREE.IcosahedronGeometry(0.014, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.35 * Math.sin(x * 300 + y * 170) * Math.cos(z * 240); p.setXYZ(i, x * k, y * k * 0.85, z * k); }
  g.computeVertexNormals();
  return g;
});
export const KERNEL_MAT = () => memo("inv-arena:kernelMat", () => new THREE.MeshStandardMaterial({ color: "#fbe9b8", roughness: 0.85, emissive: "#3a2a10", emissiveIntensity: 0.15 }));
export const Kernel: React.FC<{ at: V3; s?: number; rot?: number }> = ({ at, s = 1, rot = 0 }) => (
  <mesh geometry={kernelGeo()} material={KERNEL_MAT()} position={at} rotation={[rot, rot * 1.7, rot * 0.6]} scale={s} castShadow />
);
export const PopcornBucket: React.FC<{ matrix: THREE.Matrix4; fill?: number }> = ({ matrix, fill = 1 }) => {
  const m = useMemo(() => ({ side: new THREE.MeshStandardMaterial({ map: bucketTex(), roughness: 0.7, side: THREE.DoubleSide }), inner: new THREE.MeshStandardMaterial({ color: "#e8dcc4", roughness: 0.8 }) }), []);
  const mound = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i < 60; i++) { const a = i * 2.399, r = 0.075 * Math.sqrt((i + 0.5) / 60); out.push([Math.cos(a) * r, 0.2 + 0.035 * (1 - r / 0.08) + ((i * 7) % 5) * 0.004, Math.sin(a) * r]); }
    return out;
  }, []);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh material={m.side} position={[0, 0.11, 0]} castShadow><cylinderGeometry args={[0.1, 0.075, 0.22, 24, 1, true]} /></mesh>
      <mesh material={m.inner} position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.075, 20]} /></mesh>
      {mound.map((p, i) => <Kernel key={i} at={[p[0], p[1] * fill + 0.02 * (1 - fill), p[2]]} rot={i * 1.3} s={1.15} />)}
    </group>
  );
};

/** world matrix of a hand of a placed person, with an extra local offset / rotation (props in hands) */
export function handMatrix(p: Parameters<typeof youMats>[0], side: 1 | -1, local: V3 = [0, -0.1, 0.03], rot: V3 = [0, 0, 0]) {
  const M = youMats(p)[side > 0 ? "haL" : "haR"];
  return M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...local), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])), new THREE.Vector3(1, 1, 1)));
}
