// What If 06 "No Spacesuit": agent C's air mist - the white vapour that bursts out of the airlock vents when the air
// comes back ("the air rushes back in"). Soft cloud sprites on the NOINK layer: every vent fires a jet (puffs leave in a
// cone, decelerate, grow, thin out) and a haze fills the chamber and then lingers. Fully deterministic (positions are
// closed-form functions of the frame and a hash of the puff index: no per-frame randomness, nothing sparkles).
// Render-safe: textures are drawn once into the canvas cache, everything else is derived from `f` while rendering.
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine";
import { canvasTexture } from "../../engine/texcache";
import { StageCtx } from "../../engine/context";
import { applyCamera } from "../../engine/camera";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

/** a soft cloud puff: several overlapping radial blobs, alpha only (white), edge fades to 0 well inside the canvas */
const cloudTex = (variant: number, frame: number) =>
  canvasTexture(`wiMistCloud${variant}`, 256, 256, 1, frame, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) {
      const a = hash(variant, i, 1) * Math.PI * 2, d = (i === 0 ? 0 : 20 + hash(variant, i, 2) * 46), r = 40 + hash(variant, i, 3) * 40;
      const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.85;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,255,255,${0.2 + hash(variant, i, 4) * 0.16})`);
      gr.addColorStop(0.55, "rgba(255,255,255,0.08)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    }
  });

export type Vent = { pos: V3; dir: V3 };
export type AirMistProps = {
  vents: Vent[];
  f: number;                 // current absolute frame
  f0: number;                // burst starts
  fHaze?: number;            // frames for the haze to build (default 26)
  haze?: { center: V3; size: V3 };   // the chamber volume the haze fills (box: centre + full size, m)
  speed?: number;            // jet speed, m per frame at the start (default 0.075)
  puffs?: number;            // puffs per vent (default 26)
  size?: number;             // puff size scale (default 1)
  opacity?: number;          // overall (default 0.8)
  seed?: number;
  tint?: string;
  hazeK?: number;            // haze strength (default 0.045)
  edge?: [number, number];        // only near the left / right frame edges: opacity x smoothstep(e0, e1, |screen x| in -1..1) (keeps faces in the middle clear)
  clearZone?: [number, number];   // sprites closer to the camera than [a, b] metres fade out (keeps faces in front of the lens clear)
};

export const AirMist: React.FC<AirMistProps> = ({ vents, f, f0, fHaze = 26, haze, speed = 0.075, puffs = 26, size = 1, opacity = 0.8, seed = 1, tint = "#f2f7ff", clearZone, edge, hazeK = 0.045 }) => {
  const st = useContext(StageCtx);
  const cp = st?.cam.pos;
  const cam = useMemo(() => new THREE.PerspectiveCamera(40, 9 / 16, 0.05, 1000), []);
  if (edge && st) applyCamera(cam, st.cam);
  const _v = new THREE.Vector3();
  const clear = (p: V3, size = 0) => {
    let k = clearZone && cp ? ss(clearZone[0], clearZone[1], Math.hypot(p[0] - cp[0], p[1] - cp[1], p[2] - cp[2])) : 1;
    if (edge && st) { _v.set(p[0], p[1], p[2]).project(cam); const dist = Math.max(0.3, Math.hypot(p[0] - cp![0], p[1] - cp![1], p[2] - cp![2])), r = (0.5 * size) / (dist * Math.tan((st.cam.fov * Math.PI) / 360) * (9 / 16)); k *= ss(edge[0], edge[1], Math.abs(_v.x) - r); }
    return k;
  };
  const maps = useMemo(() => [0, 1, 2].map((v) => cloudTex(v, f)), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const sprites: React.ReactNode[] = [];
  if (f >= f0) {
    vents.forEach((v, vi) => {
      const dir = new THREE.Vector3(...v.dir).normalize();
      // two vectors perpendicular to the jet for the cone
      const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const u = new THREE.Vector3().crossVectors(dir, up).normalize(), w = new THREE.Vector3().crossVectors(dir, u);
      for (let i = 0; i < puffs; i++) {
        const t0 = f0 + (i / puffs) * 22 + hash(i, vi, seed) * 1.5, a = f - t0;
        if (a < 0) continue;
        const life = 46 + hash(i, vi, seed + 3) * 26;
        if (a > life) continue;
        const cone = 0.34 + 0.2 * hash(i, vi, seed + 5), ang = hash(i, vi, seed + 7) * Math.PI * 2, rr = Math.sqrt(hash(i, vi, seed + 9)) * cone;
        const d = new THREE.Vector3().copy(dir).addScaledVector(u, Math.cos(ang) * rr).addScaledVector(w, Math.sin(ang) * rr).normalize();
        const tau = 12 + 6 * hash(i, vi, seed + 11);
        const run = speed * tau * (1 - Math.exp(-a / tau)) * (0.75 + 0.5 * hash(i, vi, seed + 13));   // decelerating jet
        const p = new THREE.Vector3(...v.pos).addScaledVector(d, run);
        p.y += 0.0012 * a;   // a slow rise of the cloud
        const s = (0.1 + 0.4 * Math.sqrt(a / 6 + 0.1) * (0.8 + 0.5 * hash(i, vi, seed + 15))) * size * (1 + a / life * 0.8);
        const o = opacity * 0.55 * ss(0, 3, a) * (1 - ss(life * 0.45, life, a)) * clear([p.x, p.y, p.z], s);
        sprites.push(
          <sprite key={`j${vi}_${i}`} position={p} scale={[s, s, 1]} layers={NOINK} renderOrder={10}>
            <spriteMaterial map={maps[(i + vi) % 3]} color={tint} transparent opacity={o} depthWrite={false} fog={false} rotation={hash(i, vi, seed + 17) * 6.28 + a * 0.004 * (hash(i, vi, 5) - 0.5)} />
          </sprite>,
        );
      }
    });
    if (haze) {
      const n = 14, g = ss(f0, f0 + fHaze, f), fadeOut = 1 - 0.28 * ss(f0 + 70, f0 + 150, f);
      for (let i = 0; i < n; i++) {
        const p: V3 = [haze.center[0] + (hash(i, 1, seed) - 0.5) * haze.size[0], haze.center[1] + (hash(i, 2, seed) - 0.5) * haze.size[1], haze.center[2] + (hash(i, 3, seed) - 0.5) * haze.size[2]];
        const delay = hash(i, 4, seed) * 0.6, k = ss(delay, delay + 0.5, g);
        const s = (0.7 + 0.8 * hash(i, 5, seed)) * Math.max(...haze.size) * 0.5 * (0.5 + 0.5 * k) * size;
        sprites.push(
          <sprite key={`h${i}`} position={p} scale={[s, s, 1]} layers={NOINK} renderOrder={11}>
            <spriteMaterial map={maps[i % 3]} color={tint} transparent opacity={opacity * hazeK * k * fadeOut * (clearZone ? clear(p, s) : 1)} depthWrite={false} fog={false} rotation={hash(i, 6, seed) * 6.28} />
          </sprite>,
        );
      }
    }
  }
  return <>{sprites}</>;
};
