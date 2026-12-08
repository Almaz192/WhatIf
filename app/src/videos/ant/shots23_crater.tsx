// Shot 2 set pieces (owner: shots23): the antlion's jaws at the pit bottom with a puff of sand as they break the
// surface, a weed tuft on the rim whose blade sweeps across the lens at the end of the shot, and the dark shadow edge
// the camera rises over at the start (hand-off from shots1's crack shadow). Render-safe: matrices are set during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useStage } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { bladeGeo, grassMaterial, setLeafLight } from "../../world/grass";
import { rockGeo } from "../../world/rocks";
import { yardHeight } from "../../world/terrain";
import { CRATER } from "../../world/scale";
import { MoodArg } from "../../world/moods";
import { instanced, jitter, rng, V3 } from "../../world/util";
import type { CamS } from "./shots23_plan";

/** sand grains thrown up when the jaws break the surface at frame f0, falling back into the pit */
export const JawSand: React.FC<{ at: V3; f0: number; n?: number; seed?: number }> = ({ at, f0, n = 46, seed = 5 }) => {
  const st = useStage();
  const g = useMemo(() => {
    const r = rng(seed), cols = ["#b89a6a", "#a88a5a", "#c8b08a", "#9a7a52"];
    const grains = Array.from({ length: n }, () => {
      const a = r() * Math.PI * 2, rad = 0.15 + r() * 0.55;
      return { a, rad, vy: 0.02 + r() * 0.04, vr: 0.006 + r() * 0.02, s: 0.025 + Math.pow(r(), 2.5) * 0.06, d: r() * 14, spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), col: jitter(cols[Math.floor(r() * cols.length)], r, 0.02, 0.06, 0.06) };
    });
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const mesh = instanced(rockGeo(21, { detail: 2, rough: 0.1 }), mat, grains.map(() => new THREE.Matrix4()), grains.map((q) => q.col), [true, false]);
    return { grains, mesh };
  }, [n, seed]);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  g.grains.forEach((gr, i) => {
    const t = st.f - f0 - gr.d;
    let vis = t > 0;
    const rr = gr.rad + gr.vr * Math.max(0, t);
    const x = at[0] + Math.cos(gr.a) * rr, z = at[2] + Math.sin(gr.a) * rr;
    const gy = yardHeight(x, z) + gr.s * 0.6;
    let y = at[1] + 0.1 + gr.vy * t - 0.0026 * t * t;
    if (y < gy) { y = gy; if (t > 40) vis = false; }
    p.set(x, y, z); q.setFromAxisAngle(gr.spin, Math.max(0, t) * 0.3); s.setScalar(vis ? gr.s : 0);
    M.compose(p, q, s); g.mesh.setMatrixAt(i, M);
  });
  g.mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={g.mesh} dispose={null} />;
};

/** a weed tuft growing out of the dirt: one big blade facing `face` (the camera's way) plus a few smaller ones */
export const WeedTuft: React.FC<{ at: V3; face: V3; mood: MoodArg; size?: number; trans?: number }> = ({ at, face, mood, size = 1, trans = 1.1 }) => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = grassMaterial({ base: "#8ab050", mid: "#5aa030", tip: "#7ab040", sway: 0.4, key: "s23-weed" });
    const yaw = Math.atan2(face[0], face[2]);
    const r = rng(9), grp = new THREE.Group();
    const specs: [number, number, number, number, number, number, number][] = [
      // H, W, lean, twist, dx (across), dz (along face), yaw offset
      [16, 1.7, 0.15, 0.25, 0, 0, 0], [11, 1.0, 0.5, -0.6, 0.9, 0.5, 1.2], [13, 1.1, 0.4, 0.8, -1.0, 0.7, -0.9], [8, 0.8, 0.7, 0.3, 0.3, 1.3, 2.4], [9.5, 0.9, 0.6, -0.4, -0.5, -0.6, 3.6],
    ];
    const right: V3 = [face[2], 0, -face[0]];
    specs.forEach(([H, W, lean, tw, dx, dz, yo], i) => {
      const m = new THREE.Mesh(bladeGeo(H * size, W * size, lean, tw, 300 + i), mat);
      const x = at[0] + right[0] * dx * size + face[0] * dz * size, z = at[2] + right[2] * dx * size + face[2] * dz * size;
      m.position.set(x, yardHeight(x, z) - 0.2, z); m.rotation.set((r() - 0.5) * 0.1, yaw + yo, (r() - 0.5) * 0.12);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.layers.set(NOINK);
      grp.add(m);
    });
    return { grp, mat };
  }, [at.join(","), face.join(","), size]); // eslint-disable-line react-hooks/exhaustive-deps
  setLeafLight(o.mat, mood, camera, trans);
  return <primitive object={o.grp} dispose={null} />;
};

/** a soft dark shadow edge right in front of the camera at frame `f0` (the camera rises over it) */
export const ShadowEdge: React.FC<{ cam: CamS; ahead?: number; radius?: number; color?: string }> = ({ cam, ahead = 0.45, radius = 0.75, color = "#0d0c0b" }) => {
  const m = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.72, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const me = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color, alphaMap: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    me.layers.set(NOINK); me.renderOrder = 10; me.frustumCulled = false;
    // circle uv: map the radial alpha onto the disc
    return me;
  }, [color]);
  const d = cam.dir, p: V3 = [cam.pos[0] + d[0] * ahead, cam.pos[1] + d[1] * ahead, cam.pos[2] + d[2] * ahead];
  m.position.set(...p);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...p), new THREE.Vector3(...cam.pos), new THREE.Vector3(0, 1, 0)));
  m.scale.setScalar(radius);
  return <primitive object={m} dispose={null} />;
};

/** a few grains rolling down the pit wall from the rim at angle `angle` (rad, atan2(dz, dx) from the pit centre),
 *  starting at frame f0; small golden grains that accelerate down the 33-degree wall and sink into the sand at the
 *  bottom (so nothing piles up in front of the jaws) */
export const RimTrickle: React.FC<{ f0: number; angle: number; spread?: number; n?: number; seed?: number; speed?: number }> = ({ f0, angle, spread = 0.12, n = 14, seed = 7, speed = 1 }) => {
  const st = useStage();
  const g = useMemo(() => {
    const r = rng(seed), cols = ["#d8b47a", "#e8cf9c", "#c09060", "#f2e6cc", "#b08458"];
    const grains = Array.from({ length: n }, () => ({
      a: angle + (r() - 0.5) * 2 * spread, r0: CRATER.R * (0.93 + r() * 0.14), d: r() * 16, v0: 0.006 + r() * 0.01, acc: (0.0016 + r() * 0.0022) * speed,
      s: 0.035 + Math.pow(r(), 2) * 0.09, spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), col: jitter(cols[Math.floor(r() * cols.length)], r, 0.02, 0.06, 0.06),
    }));
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const mesh = instanced(rockGeo(22, { detail: 2, rough: 0.12 }), mat, grains.map(() => new THREE.Matrix4()), grains.map((q) => q.col), [true, false]);
    return { grains, mesh };
  }, [f0, angle, spread, n, seed, speed]);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const slope = Math.atan(CRATER.depth / CRATER.R), cs = Math.cos(slope);
  g.grains.forEach((gr, i) => {
    const t = st.f - f0 - gr.d;
    const along = t > 0 ? gr.v0 * t + 0.5 * gr.acc * t * t : 0;
    const rr = gr.r0 - along * cs;
    const sink = 1 - Math.min(1, Math.max(0, (1.4 - rr) / 0.8));
    const vis = t > 0 && rr > 0.6;
    const x = CRATER.center[0] + Math.cos(gr.a) * rr, z = CRATER.center[2] + Math.sin(gr.a) * rr;
    const hop = Math.abs(Math.sin(along * 2.1 + gr.d)) * gr.s * 0.5 * Math.min(1, along / 2);
    p.set(x, yardHeight(x, z) + gr.s * (0.7 * sink - 0.3) + hop, z);
    q.setFromAxisAngle(gr.spin, along / Math.max(0.03, gr.s));
    s.setScalar(vis ? gr.s : 0);
    M.compose(p, q, s); g.mesh.setMatrixAt(i, M);
  });
  g.mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={g.mesh} dispose={null} />;
};
