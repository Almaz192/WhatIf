// What If 06 - agent A's effects: soft camera-facing particles (one instanced draw), the air burst out of the hatch
// (a white frost cloud that expands and thins, never flickers: every particle is a smooth function of time) and the
// breath that freezes into a slow cloud of glittering ice crystals (glints are slow sine waves per crystal, not random).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

type V3 = [number, number, number];
export type Particle = { p: V3; s: number; a: number; c?: V3; rot?: number; seed?: number };
const VS = /* glsl */ `
attribute float aA; attribute vec3 aC; attribute float aRot; attribute float aSeed;
varying vec2 vUv; varying float vA; varying vec3 vC; varying float vSeed;
void main() {
  vUv = uv; vA = aA; vC = aC; vSeed = aSeed;
  vec3 c = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
  float s = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float cr = cos(aRot), sr = sin(aRot);
  vec2 q = vec2(position.x * cr - position.y * sr, position.x * sr + position.y * cr) * s;
  vec4 wp = vec4(c + R * q.x + U * q.y, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FS_PUFF = /* glsl */ `
varying vec2 vUv; varying float vA; varying vec3 vC; varying float vSeed;
void main() {
  vec2 d = vUv - 0.5; float r = length(d) * 2.0;
  float a = atan(d.y, d.x);
  float edge = 0.9 + 0.05 * sin(a * 2.0 + vSeed * 6.0) + 0.03 * sin(a * 3.0 + vSeed * 11.0);
  float m = 1.0 - smoothstep(0.0, edge, r); m = m * m * (3.0 - 2.0 * m);
  float shade = 0.82 + 0.18 * (1.0 - d.y * 1.4);
  gl_FragColor = vec4(vC * shade, m * vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const FS_SPARK = /* glsl */ `
varying vec2 vUv; varying float vA; varying vec3 vC; varying float vSeed;
void main() {
  vec2 d = vUv - 0.5; float r = length(d) * 2.0;
  float core = 1.0 - smoothstep(0.0, 0.35, r);
  float cross = (1.0 - smoothstep(0.0, 0.06, abs(d.x))) * (1.0 - smoothstep(0.0, 1.0, r)) + (1.0 - smoothstep(0.0, 0.06, abs(d.y))) * (1.0 - smoothstep(0.0, 1.0, r));
  float m = core + 0.5 * cross;
  gl_FragColor = vec4(vC * m * vA, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const FS_RING = /* glsl */ `
varying vec2 vUv; varying float vA; varying vec3 vC; varying float vSeed;
void main() {
  vec2 d = vUv - 0.5; float r = length(d) * 2.0;
  float w = fwidth(r) * 1.5;
  float band = smoothstep(0.66 - w, 0.66 + w, r) * (1.0 - smoothstep(0.86 - w, 0.86 + w, r));
  float ink = smoothstep(0.58 - w, 0.58 + w, r) * (1.0 - smoothstep(0.94 - w, 0.94 + w, r));
  vec3 col = mix(vec3(0.11, 0.1, 0.13), vC, band);
  gl_FragColor = vec4(col, ink * vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** soft particles: "puff" (normal blending, soft lumpy discs), "spark" (additive glints) or "ring" (a comic ink ring) */
export const Particles: React.FC<{ items: Particle[]; kind?: "puff" | "spark" | "ring"; max?: number; order?: number }> = ({ items, kind = "puff", max = 256, order = 5 }) => {
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute("aA", new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
    g.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("aRot", new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: kind === "puff" ? FS_PUFF : kind === "ring" ? FS_RING : FS_SPARK, transparent: true, depthWrite: false,
      blending: kind === "spark" ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const im = new THREE.InstancedMesh(g, m, max);
    im.frustumCulled = false;
    return im;
  }, [kind, max]);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); }, [mesh]);
  const g = mesh.geometry, A = g.getAttribute("aA") as THREE.InstancedBufferAttribute, C = g.getAttribute("aC") as THREE.InstancedBufferAttribute;
  const Rr = g.getAttribute("aRot") as THREE.InstancedBufferAttribute, S = g.getAttribute("aSeed") as THREE.InstancedBufferAttribute;
  const m4 = new THREE.Matrix4();
  const n = Math.min(max, items.length);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    m4.makeScale(it.s, it.s, it.s).setPosition(...it.p);
    mesh.setMatrixAt(i, m4);
    A.setX(i, it.a); C.setXYZ(i, ...(it.c ?? [1, 1, 1])); Rr.setX(i, it.rot ?? 0); S.setX(i, it.seed ?? i * 0.37);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true; A.needsUpdate = C.needsUpdate = Rr.needsUpdate = S.needsUpdate = true;
  mesh.renderOrder = order;
  return <primitive object={mesh} />;
};

const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const v = (x: V3) => new THREE.Vector3(...x);

/** the air bursting out of the hatch at t (s since the hatch opened): a white frost cloud thrown along `dir`, spreading,
 *  slowing down and thinning out over ~2.5 s */
export function burstParticles(origin: V3, dir: V3, t: number, n = 70, scale = 1): Particle[] {
  if (t < 0) return [];
  const o = v(origin), d = v(dir).normalize();
  const a = new THREE.Vector3(0, 1, 0).cross(d); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize();
  const b = new THREE.Vector3().crossVectors(d, a);
  const out: Particle[] = [];
  for (let i = 0; i < n; i++) {
    const h1 = hash(i, 1), h2 = hash(i, 2), h3 = hash(i, 3), h4 = hash(i, 4);
    const delay = h4 * 0.12, tt = Math.max(0, t - delay);
    if (tt <= 0) continue;
    const sp = (3.2 + 4.0 * h1) * scale, k = 1.6 + h2;                  // initial speed m/s, drag
    const dist = (sp / k) * (1 - Math.exp(-k * tt));
    const ang = h3 * Math.PI * 2, cone = 0.15 + 0.55 * h2;
    const p = o.clone().addScaledVector(d, dist).addScaledVector(a, Math.cos(ang) * cone * dist).addScaledVector(b, Math.sin(ang) * cone * dist);
    const s = (0.25 + 0.5 * h1) * scale * (1 + 1.6 * (1 - Math.exp(-1.4 * tt)));
    const life = 1.6 + 1.2 * h4;
    const alpha = Math.min(1, tt / 0.06) * Math.max(0, 1 - tt / life) ** 1.4 * (0.35 + 0.35 * h2);
    if (alpha <= 0.003) continue;
    out.push({ p: [p.x, p.y, p.z], s, a: alpha, c: [0.93, 0.96, 1.0], rot: h1 * 6.28 + tt * (h2 - 0.5), seed: h3 * 10 });
  }
  return out;
}

/** a breath blown out: a vapour puff + ice crystals that drift on slowly and glint (smooth sines); t s since the start */
export function breathParticles(mouth: V3, dir: V3, t: number, dur = 1.1, amount = 1): { puff: Particle[]; ice: Particle[] } {
  if (t < 0) return { puff: [], ice: [] };
  const o = v(mouth), d = v(dir).normalize();
  const a = new THREE.Vector3(0, 1, 0).cross(d); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize();
  const b = new THREE.Vector3().crossVectors(d, a);
  const puff: Particle[] = [], ice: Particle[] = [];
  const nP = Math.max(3, Math.round(26 * amount)), nI = Math.round(140 * amount);
  for (let i = 0; i < nP; i++) {
    const h1 = hash(i, 11), h2 = hash(i, 12), h3 = hash(i, 13);
    const born = h1 * dur, tt = t - born;
    if (tt <= 0) continue;
    const dist = (0.25 + 0.65 * amount) * (1 - Math.exp(-2.2 * tt)) + 0.05 * tt;
    const ang = h2 * 6.28, cone = 0.25 * h3;
    const p = o.clone().addScaledVector(d, dist).addScaledVector(a, Math.cos(ang) * cone * dist).addScaledVector(b, Math.sin(ang) * cone * dist);
    const s = (0.08 + 0.32 * (1 - Math.exp(-1.5 * tt)) + 0.05 * h3) * (0.4 + 0.6 * amount);
    const al = Math.min(1, tt / 0.1) * Math.max(0, 1 - tt / 1.6) ** 1.5 * 0.26;
    if (al > 0.003) puff.push({ p: [p.x, p.y, p.z], s, a: al, c: [0.8, 0.86, 0.94], rot: h2 * 6.28, seed: h1 * 9 });
  }
  for (let i = 0; i < nI; i++) {
    const h1 = hash(i, 21), h2 = hash(i, 22), h3 = hash(i, 23), h4 = hash(i, 24);
    const born = h1 * dur, tt = t - born;
    if (tt <= 0) continue;
    const sp = (0.5 + 0.9 * h2) * (0.35 + 0.65 * amount);
    const dist = sp * (1 - Math.exp(-1.6 * tt)) / 1.6 + 0.06 * tt;
    const ang = h3 * 6.28, cone = 0.1 + 0.45 * h4;
    const p = o.clone().addScaledVector(d, dist).addScaledVector(a, Math.cos(ang) * cone * dist).addScaledVector(b, Math.sin(ang) * cone * dist + 0.02 * Math.sin(tt * 0.8 + i));
    const glint = 0.45 + 0.55 * Math.max(0, Math.sin(tt * (1.1 + 1.3 * h4) + h1 * 20)) ** 3;
    const al = Math.min(1, tt / 0.15) * glint * (0.6 + 0.4 * h2);
    ice.push({ p: [p.x, p.y, p.z], s: 0.006 + 0.008 * h4, a: al * 2.2, c: [0.85, 0.93, 1.0], rot: h2 * 3 });
  }
  return { puff, ice };
}
