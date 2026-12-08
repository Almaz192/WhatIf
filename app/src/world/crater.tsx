// Zone 2 (golden sand): the antlion pit. The cone itself is part of the yard ground (terrain.ts, CRATER in scale.ts);
// here: sand grains as real 3D pebbles on the slopes and the rim (rounded, golden, a few clear quartz ones), and grains
// rolling down the wall (<SandSlide>): a steady trickle plus bursts (mini avalanches when the hero steps on the rim).
// Everything moving is computed from the frame during render (deterministic, no simulation state).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../engine/context";
import { triMaterial } from "./macro";
import { rockGeo } from "./rocks";
import { CRATER } from "./scale";
import { yardHeight } from "./terrain";
import { useTex } from "./textures";
import { clamp, instanced, jitter, rng, V3 } from "./util";

/** a burst of grains: from frame f, `n` grains start near the rim within +-spread (rad) around `angle`
 *  (atan2(dz, dx) from the pit centre, e.g. the hero's side: craterAngle(heroPos)) */
export type SandBurst = { f: number; angle: number; spread?: number; n?: number; speed?: number };
export const craterAngle = (p: V3) => Math.atan2(p[2] - CRATER.center[2], p[0] - CRATER.center[0]);
/** point on the pit wall at angle a and radius r (AU from the centre), on the surface */
export const craterPoint = (a: number, r: number, lift = 0): V3 => {
  const x = CRATER.center[0] + Math.cos(a) * r, z = CRATER.center[2] + Math.sin(a) * r;
  return [x, yardHeight(x, z) + lift, z];
};

type Grain = { a: number; r0: number; size: number; period: number; off: number; v0: number; acc: number; col: THREE.Color; spin: THREE.Vector3; start?: number };
const SAND_COLS = ["#d8b47a", "#e8cf9c", "#c09060", "#f2e6cc", "#a87850", "#ead8b0"];

export type SandSlideProps = {
  trickle?: number;          // number of looping grains (default 160)
  bursts?: SandBurst[];
  speed?: number;            // overall speed multiplier (default 1; macro "slow motion" feel)
  seed?: number;
};
/** grains rolling down the pit wall */
export const SandSlide: React.FC<SandSlideProps> = ({ trickle = 160, bursts = [], speed = 1, seed = 3 }) => {
  const st = useStage();
  const tex = useTex(["boulder.diff", "boulder.nor"]);
  const grains = useMemo(() => {
    const r = rng(seed), out: Grain[] = [];
    const mk = (a: number, r0: number, start?: number, sp = 1): Grain => ({
      a, r0, size: 0.05 + Math.pow(r(), 2.2) * 0.22, period: 90 + r() * 140, off: r() * 400, v0: (0.01 + r() * 0.02) * sp, acc: (0.0018 + r() * 0.003) * sp,
      col: jitter(SAND_COLS[Math.floor(r() * SAND_COLS.length)], r, 0.02, 0.08, 0.08), spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), start,
    });
    for (let i = 0; i < trickle; i++) out.push(mk(r() * Math.PI * 2, CRATER.R * (0.45 + r() * 0.55)));
    for (const b of bursts) for (let i = 0; i < (b.n ?? 120); i++) {
      const g = mk(b.angle + (r() - 0.5) * 2 * (b.spread ?? 0.35), CRATER.R * (0.82 + r() * 0.3), b.f + r() * 14, b.speed ?? 1.6);
      out.push(g);
    }
    return out;
  }, [trickle, JSON.stringify(bursts), seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const mesh = useMemo(() => {
    if (!tex) return null;
    const mat = triMaterial({ diff: tex["boulder.diff"], nor: tex["boulder.nor"], tile: 0.5, normalScale: 0.6, rough: 0.45, sat: 0.15, local: true, key: "sand-slide" });
    const m = instanced(rockGeo(21, { detail: 2, rough: 0.1 }), mat, grains.map(() => new THREE.Matrix4()), grains.map((g) => g.col));
    return m;
  }, [tex, grains]);
  if (!mesh) return null;
  // positions this frame
  const f = st.f, M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const slope = Math.atan(CRATER.depth / CRATER.R), cs = Math.cos(slope);
  grains.forEach((g, i) => {
    let t: number;
    if (g.start !== undefined) t = f - g.start;                 // burst: once
    else t = (f + g.off) % g.period;                            // trickle: loop
    const run = (g.r0 - 0.25) / cs;                             // slope length to the bottom
    const sAlong = t < 0 ? 0 : Math.min(run, (g.v0 * t + 0.5 * g.acc * t * t) * speed);
    const visible = t >= 0 && (g.start !== undefined || sAlong < run);
    const r = g.r0 - sAlong * cs;
    const x = CRATER.center[0] + Math.cos(g.a) * r, z = CRATER.center[2] + Math.sin(g.a) * r;
    const hop = Math.abs(Math.sin(sAlong * 2.3 + g.off)) * g.size * 0.6 * clamp(sAlong / 2);
    p.set(x, yardHeight(x, z) + g.size * 0.75 + hop, z);
    q.setFromAxisAngle(g.spin, sAlong / Math.max(0.03, g.size));
    s.setScalar(visible ? g.size : 0);
    M.compose(p, q, s);
    mesh.setMatrixAt(i, M);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} dispose={null} />;
};
