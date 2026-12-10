// What If 06 "No Spacesuit": agent C's porthole frost - a round pane of white-blue ice crystals that grows from the rim of
// the glass toward the middle (amount 0..1; ~0.75 leaves a clear spy hole). One static procedural pattern, only the
// threshold moves, so nothing flickers. Lives just inside the porthole glass: `position` = the glass centre, `normal` =
// the direction toward the room (the side the camera looks from), `radius` = the pane radius (m).
// Hand-written ShaderMaterial: the engine patches it for log depth (antiflicker.ts patchLogDepth).
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine";

type V3 = [number, number, number];
const VS = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FS = /* glsl */ `
precision highp float;
varying vec2 vP;
uniform float uAmount;
uniform float uSeed;
uniform vec3 uColor;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
void main() {
  float r = length(vP);                       // 0 centre .. 1 rim
  if (r > 1.0) discard;
  float ang = atan(vP.y, vP.x);
  // feathery dendrites: ridged noise stretched along the radius (crystals point at the middle)
  vec2 q = vec2(ang * 5.2 + uSeed, r * 2.2);
  float ridge = 1.0 - abs(fbm(q * vec2(2.6, 1.0)) * 2.0 - 1.0);
  ridge = pow(ridge, 3.0);
  float cloud = fbm(vP * 4.0 + uSeed);
  float fine = fbm(vP * 17.0 + uSeed * 3.0);
  // frost front: the rim freezes first; noise breaks the front up into crystal tongues
  float front = (1.0 - r) + 0.22 * (cloud - 0.5) + 0.12 * (ridge - 0.4);
  float reach = uAmount * 0.95;
  float cover = smoothstep(reach, reach - 0.1, front);   // 1 inside the frozen band
  float density = clamp(0.38 + 0.5 * cloud + 0.35 * ridge + 0.2 * fine, 0.0, 1.0);
  float a = cover * density;
  // the rim is solid ice from the start of the growth
  a = max(a, uAmount * smoothstep(0.86, 0.97, r) * 0.9);
  a *= smoothstep(1.0, 0.985, r);
  vec3 col = mix(uColor * 0.78, vec3(1.0), clamp(ridge * 0.7 + fine * 0.35, 0.0, 1.0));
  gl_FragColor = vec4(col, a * 0.92);
}`;

export type PortholeFrostProps = { position: V3; normal: V3; radius: number; amount: number; seed?: number; color?: string; up?: V3 };
export const PortholeFrost: React.FC<PortholeFrostProps> = ({ position, normal, radius, amount, seed = 3, color = "#d6e8fb", up = [0, 1, 0] }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uAmount: { value: 0 }, uSeed: { value: seed }, uColor: { value: new THREE.Color(color) } },
  }), [seed, color]);
  mat.uniforms.uAmount.value = amount;
  const quat = useMemo(() => {
    const n = new THREE.Vector3(...normal).normalize();
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), n.clone().negate(), new THREE.Vector3(...up));   // +z of the disc -> n
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }, [normal[0], normal[1], normal[2]]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (amount <= 0.001) return null;
  return (
    <mesh position={position} quaternion={quat} scale={[radius, radius, 1]} layers={NOINK} renderOrder={12} material={mat}>
      <circleGeometry args={[1, 64]} />
    </mesh>
  );
};
