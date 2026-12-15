// What If 09 "Bitcoin USB" (agent B): THE MAZE, one place used three times.
//   mode "race" (s7c 850-956)   coins of light race outward from the glowing origin ring through a huge dark maze (a tree of wide glowing
//                               corridors); each trail fades out behind them; by "follow" (935) it is dark and calm.
//   mode "eyes" (s12a 1442-1541) the same maze from above: hundreds of round "eye" lights wake one after another and turn to look at the old
//                               box that stands on the origin ring (the old wallet).
//   mode "lit"  (s12b 1541-1653) every trail that was ever walked lights up again, bright and permanent; ALL lines lead back to the centre,
//                               where the hero (HERO_MONTH6) stands; waves of light run inward at "public" (1613) and "forever" (1643).
// The coin paths are the tree paths from the origin to their targets, so "the trails" of s7c and of s12b are the very same edges.
// Corridors are flat ribbons 0.15 m wide (>= 3 px at 1080 even at 60 m), nodes are discs that cover every joint (no coplanar overlap).
// Metres, y up; origin = the centre cell. Everything instanced, everything a pure function of the frame (seeded).
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { You } from "../../cast/You";
import { HERO_MONTH6 } from "../../videos/usb/cast";
import { memo } from "../util";
import { Backdrop, Inst, V3, clamp01, gl5, glowWhite, lerp, rng, setInst, setInstColor, ss } from "./kitB";

export const MAZE_RACE0 = 850, EYES0 = 1442, LIT0 = 1541;
const GS = 27, CS = 1.1, NC = GS * GS, ROOT = (GS >> 1) * GS + (GS >> 1);
const EW = 0.2, V_RACE = 0.62, FADE = 14;
const PALETTE = ["#2d86ff", "#19e08f", "#a05bff", "#22d3ff", "#5a9bff", "#35f0a8", "#c27bff"];

type Maze = {
  x: Float32Array; z: Float32Array; parent: Int32Array; depth: Int32Array; dmax: number;
  coins: { path: number[]; start: number; color: THREE.Color }[]; union: Uint8Array; owner: Int32Array;
  eyes: { cell: number; wake: number; look: number; a0: number }[];
};
const cellXZ = (c: number): [number, number] => [((c % GS) - (GS - 1) / 2) * CS, (Math.floor(c / GS) - (GS - 1) / 2) * CS];

const maze = (): Maze => memo("usb:maze:data", () => {
  const r = rng(404);
  const x = new Float32Array(NC), z = new Float32Array(NC), parent = new Int32Array(NC).fill(-1), depth = new Int32Array(NC), seen = new Uint8Array(NC);
  for (let c = 0; c < NC; c++) { [x[c], z[c]] = cellXZ(c); }
  const nb = (c: number) => { const i = c % GS, j = Math.floor(c / GS), o: number[] = []; if (i > 0) o.push(c - 1); if (i < GS - 1) o.push(c + 1); if (j > 0) o.push(c - GS); if (j < GS - 1) o.push(c + GS); return o; };
  // a growing tree: mostly "random frontier" (bushy, short routes) with some "newest" (winding corridors)
  const fr: [number, number][] = [];
  seen[ROOT] = 1; for (const n of nb(ROOT)) fr.push([n, ROOT]);
  while (fr.length) {
    const k = r() < 0.38 ? fr.length - 1 : Math.floor(r() * fr.length);
    const [c, from] = fr[k]; fr[k] = fr[fr.length - 1]; fr.pop();
    if (seen[c]) continue;
    seen[c] = 1; parent[c] = from; depth[c] = depth[from] + 1;
    for (const n of nb(c)) if (!seen[n]) fr.push([n, c]);
  }
  let dmax = 0; for (let c = 0; c < NC; c++) dmax = Math.max(dmax, depth[c]);
  // coin targets: cells at depth 18..27, spread around the origin by angle
  const cand: number[] = []; for (let c = 0; c < NC; c++) if (depth[c] >= 18 && depth[c] <= 27) cand.push(c);
  cand.sort((a, b) => Math.atan2(z[a], x[a]) - Math.atan2(z[b], x[b]));
  const N = 46, pick: number[] = []; for (let i = 0; i < N; i++) pick.push(cand[Math.floor(((i + 0.5) / N) * cand.length)]);
  const order = pick.map((_, i) => i).sort(() => r() - 0.5);
  const coins = order.map((oi, k) => {
    const path: number[] = []; for (let c = pick[oi]; c >= 0; c = parent[c]) path.push(c); path.reverse();
    return { path, start: MAZE_RACE0 + 2 + Math.floor((k / N) * 20 + r() * 3), color: new THREE.Color(PALETTE[(k * 3 + Math.floor(r() * 3)) % PALETTE.length]) };
  });
  const union = new Uint8Array(NC), owner = new Int32Array(NC).fill(-1);
  coins.forEach((cn, i) => { for (let k = 1; k < cn.path.length; k++) { const e = cn.path[k]; union[e] = 1; if (owner[e] < 0) owner[e] = i; } });
  // eyes: on ~38 % of the nodes outside the origin ring
  const eyes: Maze["eyes"] = [];
  for (let c = 0; c < NC; c++) {
    if (Math.hypot(x[c], z[c]) < 2.6 || r() > 0.38) continue;
    eyes.push({ cell: c, wake: EYES0 + 6 + Math.floor(r() * 62), look: 1496 + Math.floor(r() * 34), a0: r() * Math.PI * 2 });
  }
  return { x, z, parent, depth, dmax, coins, union, owner, eyes };
});

// ---------------------------------------------------------------- geometry / materials
const edgeGeoH = () => memo("usb:maze:eh", () => new THREE.BoxGeometry(CS, 0.04, EW));
const edgeGeoV = () => memo("usb:maze:ev", () => new THREE.BoxGeometry(EW, 0.04, CS));
const nodeGeo = () => memo("usb:maze:node", () => new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14));
const ballGeo = () => memo("usb:maze:ball", () => new THREE.SphereGeometry(1, 14, 10));
const discGeo = () => memo("usb:maze:disc", () => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2));
const floorMat = () => memo("usb:maze:floor", () => new THREE.MeshStandardMaterial({ color: "#070a12", roughness: 0.3, metalness: 0.5 }));
const BASE = new THREE.Color("#2d4478"), WHITE = new THREE.Color("#ffffff");
const _c = new THREE.Color();

/** per-cell edge (parent -> cell) brightness 0..1 for the race / lit state at frame f */
function edgeGlow(M: Maze, f: number, mode: "race" | "eyes" | "lit", out: Float32Array, hue: Int32Array) {
  out.fill(0); hue.fill(-1);
  if (mode === "race") {
    M.coins.forEach((cn, i) => {
      for (let k = 1; k < cn.path.length; k++) {
        const t0 = cn.start + (k - 1) / V_RACE, t1 = cn.start + k / V_RACE;
        if (f < t0) break;
        const b = f < t1 ? (f - t0) / (t1 - t0) : Math.pow(1 - clamp01((f - t1) / FADE), 1.5);
        if (b > 0.004) { const e = cn.path[k]; if (b > out[e]) { out[e] = b; hue[e] = i; } }
      }
    });
  } else {
    const dm = M.dmax;
    const R = mode === "lit" ? dm * 1.0 + 4 - (dm * 1.0 + 8) * gl5(LIT0 + 2, LIT0 + 40, f) : dm + 9;
    for (let e = 0; e < NC; e++) {
      if (!M.union[e]) continue;
      hue[e] = M.owner[e];
      const d = M.depth[e];
      const lit = mode === "lit" ? ss(R - 2, R + 1, d) : 0;
      let b = mode === "lit" ? 0.1 + 0.9 * lit : 0.09;
      if (mode === "lit") {
        for (const fw of [1613, 1643]) {
          const Rw = dm + 6 - (f - fw) * 0.95, w = (d - Rw) / 2.6;
          b += 2.2 * Math.exp(-w * w) * (f >= fw ? 1 : 0);
        }
      }
      out[e] = b;
    }
  }
}

export const MazeScene: React.FC<{ f: number; mode: "race" | "eyes" | "lit"; hero?: { yaw: number; expr: string; blink: number; look: [number, number, number] } }> = ({ f, mode, hero }) => {
  const M = maze();
  const glow = React.useMemo(() => new Float32Array(NC), []), hue = React.useMemo(() => new Int32Array(NC), []);
  edgeGlow(M, f, mode, glow, hue);
  const hs: number[] = [], vs: number[] = [];
  for (let c = 0; c < NC; c++) if (c !== ROOT) (Math.abs(M.x[c] - M.x[M.parent[c]]) > 0.01 ? hs : vs).push(c);
  const intens = mode === "race" ? 3.4 : mode === "lit" ? 4.8 : 2.6;
  const colorOf = (e: number, b: number, out: THREE.Color) => {
    const cn = hue[e] >= 0 ? M.coins[hue[e]].color : BASE;
    out.copy(BASE).multiplyScalar(0.55);
    if (b > 0) out.lerp(cn, Math.min(1, b * 1.3)).multiplyScalar(0.55 + intens * b).lerp(WHITE, Math.min(0.5, Math.max(0, b - 1) * 0.5));
    return out;
  };
  const edgeFill = (list: number[]) => (im: THREE.InstancedMesh) => {
    list.forEach((e, i) => {
      const p = M.parent[e];
      setInst(im, i, [(M.x[e] + M.x[p]) / 2, 0.02, (M.z[e] + M.z[p]) / 2]);
      setInstColor(im, i, colorOf(e, glow[e], _c));
    });
  };
  const nodeFill = (im: THREE.InstancedMesh) => {
    for (let c = 0; c < NC; c++) {
      setInst(im, c, [M.x[c], 0.035, M.z[c]]);
      setInstColor(im, c, c === ROOT ? _c.set("#7fb6ff").multiplyScalar(mode === "race" ? 1.5 : 1.0) : colorOf(c, glow[c], _c), 1);
    }
  };
  // the coins of light
  const heads = (im: THREE.InstancedMesh) => {
    M.coins.forEach((cn, i) => {
      const s = (f - cn.start) * V_RACE, L = cn.path.length - 1;
      if (mode !== "race" || s < 0 || s > L + 0.01) { setInst(im, i, [0, -9, 0], [0, 0, 0], 0); setInstColor(im, i, "#000000", 0); return; }
      const k = Math.min(L - 1, Math.floor(s)), u = s - k, a = cn.path[k], b = cn.path[k + 1];
      const fade = 1 - ss(L - 1.5, L, s);
      setInst(im, i, [lerp(M.x[a], M.x[b], u), 0.2, lerp(M.z[a], M.z[b], u)], [0, 0, 0], 0.23 * fade);
      setInstColor(im, i, _c.copy(cn.color).lerp(WHITE, 0.55), 5);
    });
  };
  // the eyes
  const sclera = (im: THREE.InstancedMesh) => {
    M.eyes.forEach((e, i) => {
      const o = mode === "race" ? 0 : gl5(e.wake, e.wake + 8, f), R = mode === "lit" ? 0.2 : 0.31;
      setInst(im, i, [M.x[e.cell], 0.11, M.z[e.cell]], [0, 0, 0], o > 0.001 ? [R, 1, R * Math.max(0.12, o)] : 0);
      setInstColor(im, i, "#bfeaff", mode === "lit" ? 1.05 : 2.6 * (0.5 + 0.5 * o));
    });
  };
  const pupils = (im: THREE.InstancedMesh) => {
    M.eyes.forEach((e, i) => {
      const o = mode === "race" ? 0 : gl5(e.wake, e.wake + 8, f), R = mode === "lit" ? 0.105 : 0.16;
      const ac = Math.atan2(-M.z[e.cell], -M.x[e.cell]);
      let da = ac - e.a0; da = Math.atan2(Math.sin(da), Math.cos(da));
      const a = mode === "lit" ? ac : e.a0 + da * gl5(e.look, e.look + 12, f);
      const off = (mode === "lit" ? 0.07 : 0.11) * Math.max(0.12, o);
      setInst(im, i, [M.x[e.cell] + Math.cos(a) * off, 0.125, M.z[e.cell] + Math.sin(a) * off * Math.max(0.12, o)], [0, 0, 0], o > 0.001 ? [R, 1, R * Math.max(0.12, o)] : 0);
      setInstColor(im, i, "#02040a", 1);
    });
  };
  const ringK = mode === "race" ? 1.7 : mode === "eyes" ? 1.2 + 0.5 * Math.sin(f * 0.07) : 1.7;
  return (
    <>
      <Backdrop color="#03050a" fog={["#03050a", 26, 95]} />
      <hemisphereLight args={["#6f86bd", "#0a0c14", 0.55]} />
      <directionalLight position={[3, 12, 6]} intensity={mode === "lit" ? 1.3 : 0.5} color="#cfdcff" />
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={floorMat()} layers={NOINK}><planeGeometry args={[400, 400]} /></mesh>
      <Inst geo={edgeGeoH()} mat={glowWhite()} count={hs.length} fill={edgeFill(hs)} />
      <Inst geo={edgeGeoV()} mat={glowWhite()} count={vs.length} fill={edgeFill(vs)} />
      <Inst geo={nodeGeo()} mat={glowWhite()} count={NC} fill={nodeFill} />
      <Inst geo={ballGeo()} mat={glowWhite()} count={M.coins.length} fill={heads} />
      <Inst geo={discGeo()} mat={glowWhite()} count={M.eyes.length} fill={sclera} />
      <Inst geo={discGeo()} mat={glowWhite()} count={M.eyes.length} fill={pupils} />
      {/* the origin: two glowing rings (the same in every shot) */}
      {[0.95, 1.5].map((rr, i) => (
        <mesh key={i} position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]} layers={NOINK}>
          <torusGeometry args={[rr, 0.055, 6, 64]} />
          <meshBasicMaterial color={new THREE.Color(i ? "#ffcf6a" : "#7fb6ff").multiplyScalar(ringK)} />
        </mesh>
      ))}
      {mode === "eyes" ? <OldBox f={f} /> : null}
      {mode === "lit" && hero ? (
        <>
          <pointLight position={[0.5, 3.2, 3.0]} color="#bcd0ff" intensity={14} distance={14} decay={1.5} />
          <pointLight position={[0, 1.0, 0]} color="#ffb040" intensity={6} distance={6} decay={1.6} />
          <You spec={HERO_MONTH6} pose="stand" position={[0, 0, 0]} rotationY={hero.yaw} t={f / 30} expr={hero.expr as never} blink={hero.blink} look={hero.look} seed={8} />
        </>
      ) : null}
    </>
  );
};

/** the old wallet: a dusty gold box on the origin */
const OldBox: React.FC<{ f: number }> = ({ f }) => {
  const m = React.useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#9a7a3a", roughness: 0.8, metalness: 0.2, emissive: "#4a3414", emissiveIntensity: 0.7 }), lid: new THREE.MeshStandardMaterial({ color: "#7a5e2a", roughness: 0.85, emissive: "#3a280e", emissiveIntensity: 0.6 }) }), []);
  const k = 2.3;
  return (
    <group position={[0, 0, 0]} scale={k} rotation={[0, 0.5, 0]}>
      <mesh position={[0, 0.2, 0]} material={m.body} layers={NOINK}><boxGeometry args={[0.8, 0.4, 0.55]} /></mesh>
      <mesh position={[0, 0.46, 0]} material={m.lid} layers={NOINK}><boxGeometry args={[0.86, 0.13, 0.6]} /></mesh>
      <pointLight position={[0, 0.9, 0]} color="#ffcf70" intensity={5 + 1.2 * Math.sin(f * 0.08)} distance={5} decay={1.6} />
    </group>
  );
};
export const MAZE_HERO_V: V3 = [0, 0, 0];
