// READY (agent A, 2026-12-11) What If 07 "Black Hole" props of shotsA: the safety rope that snaps, the flashlight, and the
// beam of light that a black hole bends and swallows. Everything is a smooth function of time (no per-frame randomness).
//   <Rope pts radius? />                    a twisted orange / cream rope along world points
//   ropeTaut(a, b, hum?, t?)                a stretched rope (hum = a small smooth vibration, m)
//   ropeLoose(anchor, end0, t, o?)          one half after the snap: t = 0 is the straight rope anchor -> end0, then the end
//                                           whips back toward its anchor in a decaying wave and goes on drifting
//   <Frayed pts k? />                       the burst strands at the free end; <Fibres at t dir /> bits thrown off by the snap
//   <Flashlight on? matrix />               lens toward local +z; FLASH_LENS = lens centre (local)
//   beamPath(lamp, C, R, right, up, side)   light path round the ball: the real photon-orbit equation (u'' + u = 3 M u^2),
//                                           solved so the ray wraps `turn` radians and drops in; world points
//   <Beam pts head tail? width? k? />       glowing camera-facing beam drawn along pts up to `head` (0..1 of the length)
//     px = [near, far]: width in output pixels at the start / end instead of metres (a beam that runs far into the depth);
//     param = your own 0..1 position of every point (default: by length)
//   beamFall(lamp, aim, C, R, right, up, toCam)  a beam that leaves the lamp in depth, swings round the ball on a tilted orbit
//                                           and spirals into its near side: { pts, param }
import React, { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { NOINK } from "../../engine";
import { canvasTexture } from "../../engine/texcache";

export type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const perp = (d: THREE.Vector3): [THREE.Vector3, THREE.Vector3] => {
  const a = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize();
  return [a, new THREE.Vector3().crossVectors(d, a).normalize()];
};
/** geometry rebuilt during render when `key` changes; the old one is disposed */
const useGeo = (key: string, make: () => THREE.BufferGeometry) => {
  const prev = useRef<THREE.BufferGeometry | null>(null);
  const g = useMemo(make, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (prev.current && prev.current !== g) prev.current.dispose();
  prev.current = g;
  useEffect(() => () => { prev.current?.dispose(); }, []);
  return g;
};
const ptsKey = (p: THREE.Vector3[]) => p.map((v) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`).join(";");

// ---------------------------------------------------------------- the rope
const ropeTex = () => {
  const t = canvasTexture("hole:rope", 256, 256, 1, 0, (g) => {
    g.fillStyle = "#f07a2b"; g.fillRect(0, 0, 256, 256);
    for (let k = -2; k < 4; k++) {
      g.fillStyle = "#ffe9c8"; g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + 44, 0); g.lineTo(k * 128 + 172, 256); g.lineTo(k * 128 + 128, 256); g.closePath(); g.fill();
      g.strokeStyle = "rgba(90,36,8,0.55)"; g.lineWidth = 9; g.beginPath(); g.moveTo(k * 128 + 64, 0); g.lineTo(k * 128 + 192, 256); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};
export function ropeTaut(a: THREE.Vector3, b: THREE.Vector3, hum = 0, t = 0, n = 40): THREE.Vector3[] {
  const d = b.clone().sub(a).normalize(), [n1] = perp(d);
  return Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return a.clone().lerp(b, u).addScaledVector(n1, hum * Math.sin(Math.PI * 3 * u) * Math.sin(t * 22)); });
}
export function ropeLoose(anchor: THREE.Vector3, end0: THREE.Vector3, t: number, o: { amp?: number; keep?: number; seed?: number; pull?: V3 } = {}, n = 48): THREE.Vector3[] {
  const d = end0.clone().sub(anchor), L = d.length(); d.normalize();
  const [n1, n2] = perp(d), s = o.seed ?? 0, T = Math.max(0, t);
  const back = 1 - Math.exp(-5.5 * T), keep = o.keep ?? 0.62;                      // how much of the length is left along the line
  const amp = (o.amp ?? 0.17) * L * back * (0.45 + 0.55 * Math.exp(-1.5 * T));
  const pull = new THREE.Vector3(...(o.pull ?? [0, 0, 0]));
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, k = 1 - (1 - keep) * back * (0.35 + 0.65 * u), env = u * u * (3 - 2 * u);
    return anchor.clone().addScaledVector(d, L * u * k)
      .addScaledVector(n1, amp * env * Math.sin(5.2 * u - 5.6 * T + 1.2 + s) * 1.0 + amp * 0.5 * Math.sin(Math.PI * u) * Math.sin(3.1 * T + s))
      .addScaledVector(n2, amp * env * 0.7 * Math.cos(4.1 * u - 4.3 * T + s))
      .addScaledVector(pull, back * u * u);
  });
}
export const Rope: React.FC<{ pts: THREE.Vector3[]; radius?: number; pitch?: number }> = ({ pts, radius = 0.034, pitch = 0.32 }) => {
  const geo = useGeo(ptsKey(pts) + radius, () => {
    const c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), g = new THREE.TubeGeometry(c, 160, radius, 12, false);
    const uv = g.attributes.uv, L = c.getLength();
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / pitch / 2);
    return g;
  });
  const line = useGeo(ptsKey(pts) + "o" + radius, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 160, radius + 0.0055, 12, false));
  const m = useMemo(() => ({ r: new THREE.MeshStandardMaterial({ map: ropeTex(), roughness: 0.8, emissive: "#ffffff", emissiveMap: ropeTex(), emissiveIntensity: 0.42 }), o: new THREE.MeshBasicMaterial({ color: "#1c1210", side: THREE.BackSide }) }), []);
  useEffect(() => () => { m.r.dispose(); m.o.dispose(); }, [m]);
  return <><mesh geometry={geo} material={m.r} layers={NOINK} castShadow /><mesh geometry={line} material={m.o} layers={NOINK} /></>;
};
const strandG = () => { const g = new THREE.CapsuleGeometry(1, 1, 4, 8); g.translate(0, 0.5, 0); return g; };
let SG: THREE.BufferGeometry | null = null;
const strandM = { a: null as THREE.Material | null, b: null as THREE.Material | null };
const strandMats = () => { strandM.a ??= new THREE.MeshBasicMaterial({ color: "#ffb070" }); strandM.b ??= new THREE.MeshBasicMaterial({ color: "#fff0d6" }); return [strandM.a, strandM.b]; };
const Y = new THREE.Vector3(0, 1, 0);
/** burst strands at the last point of `pts` (k 0..1 grows them, size in m) */
export const Frayed: React.FC<{ pts: THREE.Vector3[]; k?: number; size?: number }> = ({ pts, k = 1, size = 0.11 }) => {
  SG ??= strandG();
  if (k <= 0.01) return null;
  const e = pts[pts.length - 1], d = e.clone().sub(pts[pts.length - 3]).normalize(), [a, b] = perp(d), ms = strandMats();
  return <>{Array.from({ length: 9 }, (_, i) => {
    const ang = i * 2.4, sp = 0.18 + 0.55 * hash(i, 3);
    const v = d.clone().addScaledVector(a, Math.cos(ang) * sp).addScaledVector(b, Math.sin(ang) * sp).normalize();
    const L = size * (0.6 + 0.7 * hash(i, 5)) * k;
    return <mesh key={i} geometry={SG!} material={ms[i % 2]} position={e.clone().addScaledVector(d, -0.01)} quaternion={new THREE.Quaternion().setFromUnitVectors(Y, v)} scale={[size * 0.045, L, size * 0.045]} layers={NOINK} />;
  })}</>;
};
/** fibres thrown off at the moment of the snap: t seconds since it (they fly apart, slow down and shrink away) */
export const Fibres: React.FC<{ at: THREE.Vector3; t: number; dir: THREE.Vector3; n?: number; speed?: number }> = ({ at, t, dir, n = 22, speed = 1.5 }) => {
  SG ??= strandG();
  if (t < 0 || t > 1.4) return null;
  const [a, b] = perp(dir), ms = strandMats();
  return <>{Array.from({ length: n }, (_, i) => {
    const ang = i * 2.399, h = hash(i, 1), h2 = hash(i, 2), q = (1 - Math.exp(-3.2 * t)) / 3.2 * speed * (0.5 + 1.1 * h);
    const p = at.clone().addScaledVector(a, Math.cos(ang) * q).addScaledVector(b, Math.sin(ang) * q).addScaledVector(dir, (h2 - 0.5) * 1.6 * q);
    const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(h * 6 + t * 5 * (h2 - 0.4), h2 * 6 + t * 4 * h, ang));
    const s = (1 - clamp01((t - 0.35) / 1.05)) * (0.7 + 0.6 * h2);
    return <mesh key={i} geometry={SG!} material={ms[i % 2]} position={p} quaternion={r} scale={[0.007 * s, 0.06 * s, 0.007 * s]} layers={NOINK} />;
  })}</>;
};

// ---------------------------------------------------------------- the flashlight (axis +z, the lens in front)
export const FLASH_LENS: V3 = [0, 0, 0.118];
const FP: [number, number][] = [[0.0, -0.085], [0.02, -0.085], [0.024, -0.08], [0.024, 0.04], [0.03, 0.055], [0.042, 0.085], [0.044, 0.112], [0.038, 0.116], [0.036, 0.106], [0.0, 0.106]];
const latheZ = (pts: [number, number][]) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), 28); g.rotateX(Math.PI / 2); return g; };
export const Flashlight: React.FC<{ matrix: THREE.Matrix4; on?: number; scale?: number }> = ({ matrix, on = 0, scale = 1.45 }) => {
  const g = useMemo(() => ({
    body: latheZ(FP), hull: latheZ(FP.map(([r, z]) => [r <= 0 ? 0 : r + (z > 0.05 ? 0.0095 : 0.0055), z + (z > 0.09 ? 0.005 : z < -0.07 ? -0.005 : 0)] as [number, number])),
    band: latheZ([[0.029, 0.05], [0.034, 0.052], [0.0455, 0.084], [0.0475, 0.1], [0.0475, 0.114], [0.04, 0.119], [0.0385, 0.119]]), lens: new THREE.CircleGeometry(0.037, 28), btn: new THREE.SphereGeometry(0.009, 12, 8), glow: new THREE.PlaneGeometry(1, 1),
  }), []);
  const m = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: "#f5a32f", roughness: 0.6, metalness: 0.05, emissive: "#f5a32f", emissiveIntensity: 0.32 }), hull: new THREE.MeshBasicMaterial({ color: "#1c1210", side: THREE.BackSide }),
    band: new THREE.MeshStandardMaterial({ color: "#dfe4e8", roughness: 0.5, emissive: "#dfe4e8", emissiveIntensity: 0.3 }), lens: new THREE.MeshBasicMaterial({ color: "#8c98a6" }),
  }), []);
  useEffect(() => () => { Object.values(g).forEach((x) => x.dispose()); Object.values(m).forEach((x) => x.dispose()); }, [g, m]);
  m.lens.color.setRGB(0.28 + 5 * on, 0.33 + 5.3 * on, 0.4 + 5.6 * on);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}><group scale={scale}>
      <mesh geometry={g.body} material={m.body} layers={NOINK} castShadow /><mesh geometry={g.hull} material={m.hull} layers={NOINK} />
      <mesh geometry={g.band} material={m.band} layers={NOINK} /><mesh geometry={g.btn} material={m.band} position={[0, 0.026, 0.02]} layers={NOINK} />
      <mesh geometry={g.lens} material={m.lens} position={[0, 0, 0.11]} layers={NOINK} />
    </group></group>
  );
};

// ---------------------------------------------------------------- the beam round the black hole
/** polar photon path in units of the ball radius: r(phi) from r0 down into the ball, for impact parameter b */
const ray = (r0: number, b: number, M: number, stop = 0.5) => {
  const h = 0.012, out: [number, number][] = [[0, r0]];
  let u = 1 / r0, v = Math.sqrt(Math.max(1e-6, 1 / (b * b) - u * u * (1 - 2 * M * u))), ph = 0;
  const acc = (x: number) => -x + 3 * M * x * x;
  for (let i = 0; i < 1400; i++) {
    const k1 = acc(u), u2 = u + (v * h) / 2, v2 = v + (k1 * h) / 2, k2 = acc(u2), u3 = u + (v2 * h) / 2, v3 = v + (k2 * h) / 2, k3 = acc(u3), u4 = u + v3 * h, v4 = v + k3 * h, k4 = acc(u4);
    u += (h / 6) * (v + 2 * v2 + 2 * v3 + v4); v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4); ph += h;
    if (u <= 1e-3) break;                           // it escaped
    out.push([ph, 1 / u]);
    if (1 / u < stop) return { out, fell: true, ph };
  }
  return { out, fell: false, ph };
};
export function beamPath(lamp: THREE.Vector3, C: THREE.Vector3, R: number, right: THREE.Vector3, up: THREE.Vector3, side: 1 | -1 = 1, turn = 5.2, rp = 1.17): THREE.Vector3[] {
  const d = lamp.clone().sub(C), x = d.dot(right) / R, y = d.dot(up) / R, r0 = Math.hypot(x, y), a0 = Math.atan2(y, x), M = rp / 3;
  let lo = 0.6, hi = 3 * Math.sqrt(3) * M;            // bisect the aim: closer to critical = more turns before it drops in
  for (let i = 0; i < 44; i++) { const b = (lo + hi) / 2, q = ray(r0, b, M); if (q.fell && q.ph < turn) lo = b; else hi = b; }
  const q = ray(r0, lo, M).out, w = new THREE.Vector3().crossVectors(right, up);
  const off = d.dot(w);                             // the lamp may sit a little off the plane of the ball: blend it out along the way
  return q.map(([ph, r]) => { const a = a0 + side * ph; return C.clone().addScaledVector(right, r * R * Math.cos(a)).addScaledVector(up, r * R * Math.sin(a)).addScaledVector(w, off * Math.max(0, 1 - ph / 0.7)); });
}
export function beamFall(lamp: THREE.Vector3, aim: THREE.Vector3, C: THREE.Vector3, R: number, right: THREE.Vector3, up: THREE.Vector3, toCam: THREE.Vector3, o: { tilt?: number; a0?: number; turns?: number; split?: number; eye?: THREE.Vector3 } = {}): { pts: THREE.Vector3[]; param: number[]; aim: THREE.Vector3 } {
  const tl = ((o.tilt ?? 30) * Math.PI) / 180, v = up.clone().multiplyScalar(Math.cos(tl)).addScaledVector(toCam, -Math.sin(tl)), turn = (o.turns ?? 1.5) * 2 * Math.PI, split = o.split ?? 0.34;
  const sm = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  let a0 = ((o.a0 ?? -70) * Math.PI) / 180;
  // radius: grazes in, circles at the light's orbit, then drops
  const orb = (u: number) => { const r = 1.62 - 0.30 * sm(0, 0.35, u) - 0.08 * sm(0.3, 0.62, u) - 0.92 * sm(0.60, 1, u) ** 1.2, a = a0 - turn * (u + 0.10 * u * u) / 1.1; return C.clone().addScaledVector(right, r * R * Math.cos(a)).addScaledVector(v, r * R * Math.sin(a)); };
  // `eye` given: start where the line from the lamp just grazes the orbit as seen from there, so the picture has no kink
  if (o.eye) {
    const scr = (p: THREE.Vector3) => { const q = p.clone().sub(o.eye!); return [q.dot(right) / -q.dot(toCam), q.dot(up) / -q.dot(toCam)]; }, l = scr(lamp);
    const g = (deg: number) => { a0 = (deg * Math.PI) / 180; const e = scr(orb(0)), n = scr(orb(0.003)); return (e[0] - l[0]) * (n[1] - e[1]) - (e[1] - l[1]) * (n[0] - e[0]); };
    let lo = 170, hi = 250; const s0 = Math.sign(g(lo)); for (let d = 172; d <= 250; d += 2) if (Math.sign(g(d)) !== s0) { lo = d - 2; hi = d; break; }
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (Math.sign(g(m)) === s0) lo = m; else hi = m; }
    a0 = (((lo + hi) / 2) * Math.PI) / 180;
  }
  const E = orb(0), T = orb(0.004).sub(E).normalize(), D = lamp.distanceTo(E), pts: THREE.Vector3[] = [], param: number[] = [], nA = 150, nO = 330;
  const c2 = E.clone().addScaledVector(T, -R * (o.eye ? 0.5 : 2.2)), dir = o.eye ? c2.clone().sub(lamp).normalize() : aim.clone().normalize(), c1 = lamp.clone().addScaledVector(dir, D * 0.5);
  // the approach is sampled by perspective: dense near the lamp
  for (let i = 0; i < nA; i++) { const q = i / nA, u = q ** 4 * 0.86 + 0.14 * q ** 2 * q, w = 1 - u; pts.push(lamp.clone().multiplyScalar(w * w * w).addScaledVector(c1, 3 * w * w * u).addScaledVector(c2, 3 * w * u * u).addScaledVector(E, u * u * u)); param.push(split * q); }
  if (o.eye) {   // the front of the beam travels evenly across the picture, not evenly in metres
    const sc = (p: THREE.Vector3) => { const q = p.clone().sub(o.eye!), z = Math.max(0.1, -q.dot(toCam)); return [q.dot(right) / z, q.dot(up) / z]; }, len = [0];
    for (let i = 1; i < nA; i++) { const a = sc(pts[i - 1]), b = sc(pts[i]); len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = (len[nA - 1] || 1) * (1 + 1 / nA); for (let i = 0; i < nA; i++) param[i] = (split * len[i]) / L;
  }
  for (let i = 0; i <= nO; i++) { const u = i / nO; pts.push(orb(u)); param.push(split + (1 - split) * u); }
  return { pts, param, aim: dir };
}
const BEAM_V = /* glsl */ `
attribute float aS; attribute float aX; varying float vS; varying float vX;
void main() { vS = aS; vX = aX; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const BEAM_F = /* glsl */ `
uniform float uHead, uTail, uK, uT, uEnd, uSoft, uTip; uniform vec3 uCool, uWarm; varying float vS; varying float vX;
void main() {
  float x = abs(vX);
  float w = mix(0.55, 1.0, smoothstep(0.0, 0.25, vS));
  float core = exp(-pow(x / (0.115 * w), 2.0)), mid = exp(-pow(x / (0.26 * w), 2.0)), halo = pow(clamp(1.0 - x, 0.0, 1.0), 2.5);
  float on = (1.0 - smoothstep(uHead - uSoft, uHead, vS)) * smoothstep(uTail - 0.06, uTail, vS);
  float tip = exp(-pow((vS - uHead + uSoft) / (uSoft * 0.8), 2.0)) * (1.0 - smoothstep(0.94, 1.0, uHead)) * uTip;
  float eaten = uEnd >= 1.0 ? 1.0 : 1.0 - smoothstep(uEnd, 1.0, vS);
  float flow = 0.93 + 0.07 * sin(vS * 38.0 - uT * 9.0);
  vec3 tint = mix(uCool, uWarm, smoothstep(0.72, 1.0, vS));
  vec3 c = vec3(1.0) * core * 3.2 + tint * mid * 1.25 * flow + tint * halo * 0.22;
  gl_FragColor = vec4(c * on * (1.0 + 0.8 * tip) * eaten * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const Beam: React.FC<{ pts: THREE.Vector3[]; head: number; tail?: number; width?: number; k?: number; t?: number; end?: number; soft?: number; tip?: number; warm?: V3; px?: [number, number]; param?: number[] }> = ({ pts, head, tail = -1, width = 0.2, k = 1, t = 0, end = 0.88, soft = 0.035, tip = 1, warm = [1, 0.72, 0.4], px, param }) => {
  const st = useContext(StageCtx);
  const cam = new THREE.Vector3(...(st?.cam.pos ?? [0, 0, 5]));
  const geo = useGeo(ptsKey(pts.filter((_, i) => i % 24 === 0)) + width + (px ? px.join() : "") + cam.toArray().map((v) => v.toFixed(3)).join(), () => {
    const n = pts.length, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6), S = new Float32Array(n * 2), X = new Float32Array(n * 2), ix: number[] = [];
    const s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = s[n - 1] || 1, pf = 960 / Math.tan((((st?.cam.fov ?? 40) / 2) * Math.PI) / 180), at = (i: number) => (param ? param[i] : s[i] / L);
    for (let i = 0; i < n; i++) {
      const wide = px ? (px[0] + (px[1] - px[0]) * Math.min(1, at(i) * 3)) * pts[i].distanceTo(cam) / pf : width;
      const tan = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]), side = tan.cross(pts[i].clone().sub(cam)).normalize().multiplyScalar(wide / 2);
      p.set([pts[i].x + side.x, pts[i].y + side.y, pts[i].z + side.z, pts[i].x - side.x, pts[i].y - side.y, pts[i].z - side.z], i * 6);
      S.set([at(i), at(i)], i * 2); X.set([1, -1], i * 2);
      if (i < n - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aS", new THREE.BufferAttribute(S, 1)); g.setAttribute("aX", new THREE.BufferAttribute(X, 1)); g.setIndex(ix);
    return g;
  });
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uHead: { value: 0 }, uTail: { value: -1 }, uK: { value: 1 }, uT: { value: 0 }, uEnd: { value: 0.93 }, uTip: { value: 1 }, uSoft: { value: 0.035 }, uCool: { value: new THREE.Vector3(0.45, 0.75, 1.0) }, uWarm: { value: new THREE.Vector3(1.0, 0.72, 0.4) } },
    vertexShader: BEAM_V, fragmentShader: BEAM_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  const u = m.uniforms;
  u.uHead.value = head * (1 + soft); u.uTail.value = tail; u.uK.value = k; u.uT.value = t; u.uEnd.value = end; u.uSoft.value = soft; u.uTip.value = tip; (u.uWarm.value as THREE.Vector3).set(...warm);
  if (k <= 0.001 || head <= 0) return null;
  return <mesh geometry={geo} material={m} layers={NOINK} renderOrder={9} frustumCulled={false} />;
};
/** a soft round glow facing the camera (the lit lens) */
export const Glow: React.FC<{ at: THREE.Vector3; size: number; k: number; color?: V3 }> = ({ at, size, k, color = [0.65, 0.85, 1] }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Vector3() }, uS: { value: 1 } },
    vertexShader: "uniform float uS; varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0,0.0,0.0,1.0); gl_Position = projectionMatrix * vec4(c.xy + position.xy * uS, c.z + 0.05, 1.0); }",
    fragmentShader: "uniform vec3 uC; varying vec2 vUv; void main(){ float r = clamp(1.0 - length(vUv - 0.5) * 2.0, 0.0, 1.0); gl_FragColor = vec4(uC * (pow(r, 3.0) * 1.2 + pow(r, 9.0) * 3.0), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  const g = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(() => () => g.dispose(), [g]);
  (m.uniforms.uC.value as THREE.Vector3).set(color[0] * k, color[1] * k, color[2] * k); m.uniforms.uS.value = size;
  return k > 0.002 ? <mesh geometry={g} material={m} position={at} layers={NOINK} renderOrder={10} frustumCulled={false} /> : null;
};
