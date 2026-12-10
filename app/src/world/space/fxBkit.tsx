// What If 06 "No Spacesuit": agent B's effects kit (shots s4-s7): the spit bubbles on the tongue, the floating water ball that
// wobbles, boils and puffs into vapour, a warm "the heat stays in" aura, comic shout rings, a toon-key light.
// Everything is a closed-form function of the frame and of hashes of the slot index (no per-frame randomness: nothing
// sparkles), written during render. The shots run with the ink pass off, so nothing is outlined.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useStage } from "../../engine/context";
import { UNTONE_GLSL } from "../../engine/tone";
import { canvasTexture } from "../../engine/texcache";

export type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const v3 = (a: V3) => new THREE.Vector3(...a);

/** a (practically invisible) key light for the toon cards only: they read directional light 0 (colour + direction), and lights that
 *  cast shadows sort first, so this one casts a shadow too (an empty one, from a box far from the scene). `dir` = toward the light. */
export const ToonKey: React.FC<{ dir: V3; color?: string }> = ({ dir, color = "#fff6ea" }) => {
  const l = useMemo(() => {
    const k = new THREE.DirectionalLight("#ffffff", 0.0001);
    k.name = "toonKey"; k.castShadow = true; k.shadow.mapSize.set(16, 16);
    const c = k.shadow.camera; c.left = c.bottom = -0.05; c.right = c.top = 0.05; c.near = 0.5; c.far = 5; c.updateProjectionMatrix();
    return k;
  }, []);
  const d = v3(dir).normalize();
  l.color.set(color);
  l.position.set(1e4 + d.x * 2, 1e4 + d.y * 2, 1e4 + d.z * 2); l.target.position.set(1e4, 1e4, 1e4);
  return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};

// ================================================================ bubbles
const BUBBLE_FS = `${UNTONE_GLSL}
  uniform vec3 uSun; uniform vec3 uTint; uniform float uK; varying vec3 vN; varying vec3 vW;
  void main(){ vec3 n=normalize(vN); vec3 V=normalize(cameraPosition-vW); vec3 L=normalize(uSun);
    float nv=clamp(dot(n,V),0.0,1.0); float F=pow(1.0-nv,2.4);
    float spec=pow(max(dot(reflect(-L,n),V),0.0),40.0);
    float back=pow(max(dot(n,-L),0.0),3.0)*(1.0-F)*0.4;
    vec3 col=uTint*(0.35+0.65*F)+vec3(1.0)*spec+vec3(0.7,0.9,1.0)*back;
    float a=clamp((0.08+0.7*F+spec+back*0.7)*uK,0.0,0.94);
    gl_FragColor=vec4(untoneNeutral(col*0.96),a); }`;
const BUBBLE_VS = `varying vec3 vN; varying vec3 vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const bubbleMat = (tint: [number, number, number], k = 1) => new THREE.ShaderMaterial({
  uniforms: { uSun: { value: new THREE.Vector3(0.7, 0.5, 0.6) }, uTint: { value: new THREE.Vector3(...tint) }, uK: { value: k } },
  vertexShader: BUBBLE_VS, fragmentShader: BUBBLE_FS, transparent: true, depthWrite: false,
});

/** a soft round puff (white, alpha only) */
const puffTex = (frame: number) => canvasTexture("wiBPuff2", 128, 128, 1, frame, (g) => {
  g.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 16; i++) {
    const a = hash(i, 5) * Math.PI * 2, d = i ? 8 + hash(i, 6) * 22 : 0, r = 22 + hash(i, 7) * 18, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.2)"); gr.addColorStop(0.5, "rgba(255,255,255,0.1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
});
const ringTex = (frame: number) => canvasTexture("wiBRing", 128, 128, 1, frame, (g) => {
  g.clearRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 34, 64, 64, 62);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.45, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

export type TongueBubblesProps = {
  f: number; f0: number; f1: number;      // bubbles start at f0; the fizz is at full strength from f1
  anchor: V3;                             // centre of the visible tongue (world)
  out: V3;                                // direction the mouth faces (world, unit)
  up?: V3;                                // roughly up on the face (default world +y)
  spread?: [number, number];              // half-width / half-height of the tongue patch (m)
  size?: number;                          // bubble radius scale (1 = 3-9 mm)
  max?: number;                           // bubbles alive at full strength (default 14)
  tint?: V3; alpha?: number;              // bubble colour (rgb 0..1) and opacity scale (default pale white-blue, 1)
  sun?: V3; seed?: number;
};
/** tiny clear spheres growing on the tongue and popping (each with a short ring): a fizz that builds up */
export const TongueBubbles: React.FC<TongueBubblesProps> = ({ f, f0, f1, anchor, out, up = [0, 1, 0], spread = [0.022, 0.016], size = 1, max = 14, sun = [0.7, 0.5, 0.6], seed = 1, tint = [0.8, 0.92, 1.0], alpha = 1 }) => {
  const st = useStage();
  const N = 22;
  const mat = useMemo(() => bubbleMat([0.8, 0.92, 1.0]), []);
  mat.uniforms.uSun.value.set(...sun); mat.uniforms.uTint.value.set(...tint); mat.uniforms.uK.value = alpha;
  const ringMat = useMemo(() => Array.from({ length: N }, () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: "#ffffff", fog: false })), []);
  const rt = ringTex(st.f);
  const z = v3(out).normalize(), x = new THREE.Vector3().crossVectors(v3(up), z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  const act = f < f0 ? 0 : Math.round(3 + (max - 3) * ss(f0, f1, f));
  const q = useMemo(() => new THREE.Quaternion(), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  q.setFromRotationMatrix(m4.lookAt(v3(st.cam.pos), v3(st.cam.look), new THREE.Vector3(0, 1, 0)));
  const items: React.ReactNode[] = [];
  for (let i = 0; i < Math.min(N, act); i++) {
    const P = 26 + Math.floor(hash(i, seed, 1) * 18), t0 = f0 + Math.floor(hash(i, seed, 2) * P) - (i < 4 ? P * 0.4 : 0);
    const age = f - t0;
    if (age < 0) continue;
    const c = Math.floor(age / P), t = age - c * P, u = t / P;
    const rmax = (0.0035 + 0.0075 * hash(i, c, seed + 5) ** 1.3) * size;
    const px = (hash(i, c, seed + 6) * 2 - 1) * spread[0] * (1 - 0.5 * hash(i, c, 7)), py = (hash(i, c, seed + 8) * 2 - 1) * spread[1];
    const grow = ss(0, 0.72, u), wob = 1 + 0.05 * Math.sin(t * 0.7 + i * 2) * ss(0.4, 0.7, u);
    const popT = (u - 0.84) * P;                      // frames since the pop
    if (u > 0.84 + 3 / P) continue;
    const pop = popT > 0 ? 1 + 0.3 * clamp01(popT / 1.5) : 1;
    const r = rmax * grow * wob * pop;
    const pos = v3(anchor).addScaledVector(x, px).addScaledVector(y, py).addScaledVector(z, rmax * 0.55 * grow + 0.002);
    if (r > 0.0001 && popT < 1.5) items.push(<mesh key={`b${i}`} position={pos} scale={r} material={mat} renderOrder={5}><sphereGeometry args={[1, 24, 16]} /></mesh>);
    if (popT > 0 && popT < 3) {
      const rm = ringMat[i]; rm.map = rt; rm.opacity = 0.6 * (1 - popT / 3);
      items.push(<mesh key={`r${i}`} position={pos} quaternion={q} scale={rmax * (1.15 + 0.7 * popT / 3)} material={rm} renderOrder={6}><planeGeometry args={[2, 2]} /></mesh>);
    }
  }
  return <group>{items}</group>;
};

// ================================================================ the water ball
const BALL_VS = `
varying vec3 vN; varying vec3 vW; uniform float uT; uniform float uAmp; uniform float uRough;
float h31(vec3 p){ p=fract(p*0.3183099+vec3(0.71,0.113,0.419)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float disp(vec3 p){ return (vn(p*1.6+vec3(0.0,uT*0.7,uT*0.4))-0.5)*uAmp + (vn(p*5.0+vec3(uT*1.9,0.0,uT*1.3))-0.5)*uRough; }
void main(){
  vec3 p=normalize(position); float d=disp(p);
  vec3 e=vec3(0.04,0.0,0.0);
  vec3 g=vec3(disp(normalize(p+e.xyy))-disp(normalize(p-e.xyy)), disp(normalize(p+e.yxy))-disp(normalize(p-e.yxy)), disp(normalize(p+e.yyx))-disp(normalize(p-e.yyx)))/(2.0*0.04);
  vec3 n=normalize(p-(g-dot(g,p)*p));
  vec3 q=p*(1.0+d);
  vN=normalize(mat3(modelMatrix)*n); vec4 w=modelMatrix*vec4(q,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const BALL_FS = `${UNTONE_GLSL}
  uniform vec3 uSun; uniform float uBoil; varying vec3 vN; varying vec3 vW;
  void main(){ vec3 n=normalize(vN); vec3 V=normalize(cameraPosition-vW); vec3 L=normalize(uSun);
    float nv=clamp(dot(n,V),0.0,1.0); float F=pow(1.0-nv,2.2);
    float spec=pow(max(dot(reflect(-L,n),V),0.0),70.0);
    float spec2=pow(max(dot(reflect(-L,n),V),0.0),9.0)*0.25;
    float caus=smoothstep(0.55,0.98,dot(n,-L))*(1.0-0.6*F);                 // sunlight focused through the ball onto its far side
    vec3 deep=mix(vec3(0.20,0.50,0.85),vec3(0.55,0.75,0.92),uBoil*0.6);
    vec3 col=deep*(0.28+0.5*(1.0-nv))+vec3(0.75,0.92,1.0)*F*0.65+vec3(1.0,0.97,0.85)*caus*0.55+vec3(1.0)*(spec+spec2);
    float a=clamp(0.34+0.5*F+0.35*caus+spec+uBoil*0.14,0.0,0.95);
    gl_FragColor=vec4(untoneNeutral(col),a); }`;

export type WaterBallProps = {
  f: number; center: V3; r: number;
  boil?: [number, number];              // frame the boil starts, frame it is mostly vapour
  sun?: V3; seed?: number; fAppear?: number;
};
/** a floating ball of water: slowly wobbling, then boiling (inner bubbles, a rough frothing surface) and puffing into vapour */
export const WaterBall: React.FC<WaterBallProps> = ({ f, center, r, boil = [1e9, 1e9 + 1], sun = [0.7, 0.5, 0.6], seed = 3 }) => {
  const st = useStage();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uSun: { value: new THREE.Vector3() }, uT: { value: 0 }, uAmp: { value: 0.06 }, uRough: { value: 0 }, uBoil: { value: 0 } },
    vertexShader: BALL_VS, fragmentShader: BALL_FS, transparent: true, depthWrite: false,
  }), []);
  const inner = useMemo(() => bubbleMat([0.9, 0.97, 1.0], 0.9), []);
  inner.uniforms.uSun.value.set(...sun);
  const [b0, b1] = boil;
  const b = ss(b0, b1, f), onset = ss(b0, b0 + 14, f);
  const shrink = 1 - 0.55 * ss(b0 + 24, b1, f);
  const R = r * shrink;
  mat.uniforms.uSun.value.set(...sun); mat.uniforms.uT.value = f / 30 * (1 + 2.5 * onset);
  mat.uniforms.uAmp.value = 0.05 + 0.1 * onset + 0.1 * b; mat.uniforms.uRough.value = 0.1 * onset * (0.5 + 0.5 * b); mat.uniforms.uBoil.value = b;
  const pt = puffTex(st.f);
  const items: React.ReactNode[] = [];
  // inner bubbles: nucleate all through the water, swell, burst (a ring at the end)
  const NB = 34, nb = Math.round(NB * onset * (0.45 + 0.55 * (1 - ss(b1 - 20, b1 + 6, f))));
  for (let i = 0; i < nb; i++) {
    const P = 14 + Math.floor(hash(i, seed, 1) * 12), t0 = b0 + Math.floor(hash(i, seed, 2) * P);
    const age = f - t0; if (age < 0) continue;
    const c = Math.floor(age / P), t = age - c * P, u = t / P;
    if (u > 0.9) continue;
    const a = hash(i, c, 3) * Math.PI * 2, e = Math.acos(hash(i, c, 4) * 2 - 1), d = 0.8 * Math.cbrt(hash(i, c, 5));
    const rr = R * (0.07 + 0.15 * hash(i, c, 6)) * ss(0, 0.8, u) * (u > 0.8 ? 1 + 0.5 * (u - 0.8) / 0.1 : 1);
    const pos: V3 = [center[0] + R * d * Math.sin(e) * Math.cos(a), center[1] + R * d * Math.cos(e), center[2] + R * d * Math.sin(e) * Math.sin(a)];
    items.push(<mesh key={`ib${i}`} position={pos} scale={rr} material={inner} renderOrder={3}><sphereGeometry args={[1, 18, 12]} /></mesh>);
  }
  // vapour: soft sprites leave the surface and spread
  const NV = 46, nv = Math.round(NV * ss(b0 + 2, b0 + 30, f));
  for (let i = 0; i < nv; i++) {
    const life = 38 + hash(i, seed, 11) * 30, t0 = b0 + 4 + hash(i, seed, 12) * 70, age = f - t0;
    if (age < 0) continue;
    const c = Math.floor(age / life), t = age - c * life, u = t / life;
    const a = hash(i, c, 13) * Math.PI * 2, e = Math.acos(hash(i, c, 14) * 2 - 1);
    const dir = new THREE.Vector3(Math.sin(e) * Math.cos(a) + 0.7, Math.cos(e) * 0.8 + 0.1, Math.sin(e) * Math.sin(a) - 0.5).normalize();
    const dist = r * (0.7 + 2.2 * (1 - (1 - u) ** 2) * (0.5 + hash(i, c, 15)));
    const pos = v3(center).addScaledVector(dir, dist);
    const sz = r * (0.7 + 1.5 * u) * (0.7 + 0.6 * hash(i, c, 16));
    const op = 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.2 * (0.35 + 0.65 * b) * (1 - ss(b1 + 20, b1 + 60, f));
    if (op < 0.01) continue;
    items.push(
      <sprite key={`v${i}`} position={pos} scale={[sz, sz, 1]} renderOrder={4}>
        <spriteMaterial map={pt} color="#ffffff" transparent opacity={op} depthWrite={false} fog={false} rotation={hash(i, c, 17) * 6.28} />
      </sprite>);
  }
  return (
    <group>
      <mesh position={center} scale={R} material={mat} renderOrder={2}><sphereGeometry args={[1, 64, 48]} /></mesh>
      {items}
    </group>
  );
};

// ================================================================ the heat stays in
/** a faint warm halo behind a body: the heat that cannot leave (additive, soft, slow pulse) */
export const WarmAura: React.FC<{ f: number; center: V3; size: number; fIn: number; fOut?: number; strength?: number }> = ({ f, center, size, fIn, fOut = 1e9, strength = 0.5 }) => {
  const st = useStage();
  const tex = canvasTexture("wiBAura", 256, 256, 1, st.f, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 126);
    gr.addColorStop(0, "rgba(255,205,130,0.9)"); gr.addColorStop(0.45, "rgba(255,150,70,0.4)"); gr.addColorStop(1, "rgba(255,110,50,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
  const a = ss(fIn, fIn + 26, f) * (1 - ss(fOut - 20, fOut, f)) * strength * (0.9 + 0.1 * Math.sin(f * 0.11));
  if (a < 0.01) return null;
  return (
    <sprite position={center} scale={[size, size, 1]} renderOrder={-5}>
      <spriteMaterial map={tex} transparent opacity={a} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </sprite>
  );
};
