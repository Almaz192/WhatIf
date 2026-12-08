// A moss cushion (short green pass-through into shot 4, next to the stone): moss shoots 3-8 AU tall (1-2 cm) with
// spiralled leaflets like little palm trees, a low carpet of young shoots, and spore capsules on thin red stalks
// rising above (sporophytes). The camera dives through it (leaflets brush the lens), see wipes.tsx / PassMoss.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useThree } from "@react-three/fiber";
import { grassMaterial, setLeafLight } from "./grass";
import { MoodArg } from "./moods";
import { yardHeight } from "./terrain";
import { instanced, jitter, mat4, memo, rng, V3 } from "./util";

/** one leaflet: a small lanceolate blade along +y (uv like the grass blades) */
function leaflet(L: number, W: number) {
  const N = 4, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = W * Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.5 + 0.004, z = -0.25 * L * t * t;
    pos.push(-w, L * t, z + w * 0.4, 0, L * t, z, w, L * t, z + w * 0.4);
    uv.push(0, t, 0.5, t, 1, t);
  }
  for (let i = 0; i < N; i++) { const a = i * 3, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/** a moss shoot: curved stem + ~34 leaflets in a spiral, densest at the top (merged, uv.y ~ height fraction) */
export function mossShootGeo(H: number, seed: number) {
  return memo(`wi-moss:${H}:${seed}`, () => {
    const r = rng(seed), parts: THREE.BufferGeometry[] = [];
    const bend = (r() - 0.5) * 0.25, lean = (t: number) => bend * H * t * t;
    const stem = new THREE.CylinderGeometry(0.05, 0.08, H, 5, 6, true);
    stem.translate(0, H / 2, 0);
    const sp = stem.attributes.position as THREE.BufferAttribute, suv = stem.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) { const y = sp.getY(i), t = y / H; sp.setX(i, sp.getX(i) + lean(t)); suv.setXY(i, 0.5, t * 0.6); }
    stem.deleteAttribute("normal");
    parts.push(stem);
    const n = 34;
    for (let i = 0; i < n; i++) {
      const t = 0.18 + 0.82 * Math.pow(i / (n - 1), 0.7), L = 0.42 + 0.3 * r() * (1 - 0.4 * t), g = leaflet(L, 0.16 + 0.05 * r());
      const m = new THREE.Matrix4().makeRotationY(i * 2.4 + r() * 0.3)
        .multiply(new THREE.Matrix4().makeRotationX(-(0.75 + 0.5 * (1 - t) + (r() - 0.5) * 0.3)));
      m.setPosition(lean(t), H * t, 0);
      g.applyMatrix4(m);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setY(k, 0.45 + 0.55 * t * (0.6 + 0.4 * uv.getY(k)));
      parts.push(g);
    }
    const out = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false)!;
    out.deleteAttribute("normal");
    out.computeVertexNormals();
    return out;
  });
}
/** sporophyte: thin reddish stalk + nodding capsule with a pointed lid (one geometry, uv.y 0..1 along it) */
function sporeGeo(H: number, seed: number) {
  return memo(`wi-spore:${H}:${seed}`, () => {
    const r = rng(seed), curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3((r() - 0.5) * 1.5, H * 0.6, 0), new THREE.Vector3((r() - 0.5) * 2.5, H, (r() - 0.5) * 1.2));
    const seta = new THREE.TubeGeometry(curve, 24, 0.05, 5, false);
    const cap = new THREE.SphereGeometry(1, 14, 10);
    cap.scale(0.27, 0.62, 0.27); cap.translate(0, -0.25, 0);
    const lid = new THREE.ConeGeometry(0.2, 0.32, 10); lid.translate(0, -0.95, 0);
    const end = curve.getPoint(1), tan = curve.getTangent(1);
    const m = new THREE.Matrix4().makeRotationZ(Math.atan2(tan.x, tan.y) + 1.9 + (r() - 0.5) * 0.4);   // nodding
    m.setPosition(end);
    cap.applyMatrix4(m); lid.applyMatrix4(m);
    const setUv = (g: THREE.BufferGeometry, v: number) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, v); };
    setUv(seta, 0.2); setUv(cap, 0.85); setUv(lid, 0.98);
    const out = mergeGeometries([seta, cap, lid].map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
    out.deleteAttribute("normal"); out.computeVertexNormals();
    return out;
  });
}

export type MossProps = { center: V3; radius?: number; seed?: number; mood: MoodArg; capsules?: number; keep?: [number, number, number][] };
/** moss cushion: tall shoots, a carpet of small ones, spore capsules */
export const MossCushion: React.FC<MossProps> = ({ center, radius = 12, seed = 13, mood, capsules = 48, keep = [] }) => {
  const { camera } = useThree();
  const parts = useMemo(() => {
    const r = rng(seed);
    const mat = grassMaterial({ base: "#24401a", mid: "#3f7a1e", tip: "#9ccc48", sway: 0.5, key: "moss" });
    const spm = grassMaterial({ base: "#6a2a18", mid: "#8a3a1c", tip: "#c88a3a", sway: 0.25, key: "spore" });
    const shapes = [mossShootGeo(3.6, 1), mossShootGeo(5.0, 2), mossShootGeo(6.4, 3), mossShootGeo(7.8, 4)];
    const sets: THREE.Matrix4[][] = shapes.map(() => []), cols: THREE.Color[][] = shapes.map(() => []);
    const free = (x: number, z: number) => keep.every(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) > kr);
    const step = 0.75;
    for (let gx = -radius; gx <= radius; gx += step) for (let gz = -radius; gz <= radius; gz += step) {
      const x = center[0] + gx + (r() - 0.5) * step, z = center[2] + gz + (r() - 0.5) * step, d = Math.hypot(x - center[0], z - center[2]) / radius;
      if (d > 1 || !free(x, z)) continue;
      const dome = Math.sqrt(1 - d * d);                            // cushion: taller in the middle
      const v = Math.min(3, Math.floor(r() * 2 + dome * 2.4)), s = 0.75 + 0.35 * r();
      sets[v].push(mat4([x, yardHeight(x, z) - 0.2, z], [(r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3], s * (0.55 + 0.45 * dome)));
      cols[v].push(jitter("#ffffff", r, 0.04, 0, 0.12));
    }
    const meshes: THREE.Object3D[] = shapes.map((g, i) => instanced(g, mat, sets[i], cols[i]));
    const sm: THREE.Matrix4[] = [], sc: THREE.Color[] = [];
    for (let i = 0; i < capsules; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * radius * 0.85, x = center[0] + Math.cos(a) * d, z = center[2] + Math.sin(a) * d;
      if (!free(x, z)) continue;
      sm.push(mat4([x, yardHeight(x, z) + 2.5, z], [0, r() * 6.28, 0], 0.8 + r() * 0.4));
      sc.push(jitter(r() < 0.5 ? "#ffffff" : "#d8f0b0", r, 0.03, 0.05, 0.1));
    }
    meshes.push(instanced(sporeGeo(10, 5), spm, sm, sc));
    return { meshes, mat, spm };
  }, [center.join(","), radius, seed, capsules, JSON.stringify(keep)]); // eslint-disable-line react-hooks/exhaustive-deps
  setLeafLight(parts.mat, mood, camera, 1.1);
  setLeafLight(parts.spm, mood, camera, 0.8);
  return <>{parts.meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</>;
};
