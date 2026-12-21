// What If 14, agent B: small shared helpers of my sets: a real hand that pinches a flat thing, things put on a head, flat textured planes.
import React from "react";
import * as THREE from "three";
import { youMats, YouSpec, kidHead } from "../../cast/You";
import { NOINK } from "../../engine/ink";
import { gripStick } from "../usb/handC";
import type { FH } from "../vault/extras";
import { Act, placed } from "../death/actB";
import { canvasTex, std } from "../ten/motelKit";
import { clockFace } from "../sleep/nightsKit";
import { memo } from "../util";

export type V3 = [number, number, number];
export const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
export { canvasTex, std, memo };

/** a flat textured plane (double sided off), polygon offset so it never fights the thing behind it */
export const Pic: React.FC<{ id: string; tex: () => THREE.Texture; w: number; h: number; position?: V3; rotation?: V3; matrix?: THREE.Matrix4; lit?: boolean; alpha?: boolean; off?: number; k?: number }> = ({ id, tex, w, h, position, rotation, matrix, lit = false, alpha = false, off = 2, k = 1 }) => {
  const m = memo(`rb:pic:${id}:${lit}`, () => lit ? new THREE.MeshStandardMaterial({ map: tex(), roughness: 0.8, transparent: alpha, alphaTest: alpha ? 0.4 : 0, polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off }) : new THREE.MeshBasicMaterial({ map: tex(), transparent: alpha, alphaTest: alpha ? 0.4 : 0, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off }));
  if (!lit) (m as THREE.MeshBasicMaterial).color.setScalar(k);
  const g = memo(`rb:planeG:${w}:${h}`, () => new THREE.PlaneGeometry(w, h));
  return matrix ? <mesh geometry={g} material={m} matrixAutoUpdate={false} matrix={matrix} layers={NOINK} renderOrder={2} /> : <mesh geometry={g} material={m} position={position} rotation={rotation} layers={NOINK} renderOrder={2} />;
};

/** the matrix of a thing sitting on a head: `up` = how far above the head centre (head-centre units before the child scale), with a tilt */
export const onHead = (s: YouSpec, a: Act, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) => {
  const k = kidHead(s), m = youMats(placed(s, a)).head;
  return m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.18 * k, 0)).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)));
};

/** a right (side -1) or left real hand that pinches a flat thing: the thing's centre, its long axis `up` (from the fingers toward the far end),
 *  `face` = the normal of the side the thumb is on, size [length, width, thickness] in metres, `along` = metres from the thing's centre back to the pinch. */
export const pinch = (o: { side: 1 | -1; center: V3; up: V3; face: V3; size: V3; along?: number; roll?: number; k?: number; open?: number; pole?: V3 }): FH => {
  const k = o.k ?? 1.2, roll = o.roll ?? 1, G = gripStick({ roll, lean: 90, open: o.open ?? 0, size: [o.size[0] / k, o.size[1] / k, o.size[2] / k], along: (o.along ?? 0) / k });
  const M = G.stick.clone();
  if (o.side > 0) { const Mz = new THREE.Matrix4().makeScale(1, 1, -1); M.copy(Mz).multiply(G.stick).multiply(Mz); }
  const S = new THREE.Matrix4().extractRotation(M), sp = new THREE.Vector3().setFromMatrixPosition(M);
  const X = new THREE.Vector3(...o.up).normalize(), Z = new THREE.Vector3(...o.face).normalize().multiplyScalar(-1);
  Z.addScaledVector(X, -Z.dot(X)).normalize();
  const Y = new THREE.Vector3().crossVectors(Z, X);
  const B = new THREE.Matrix4().makeBasis(X, Y, Z), H = B.multiply(S.clone().transpose());
  const wrist = new THREE.Vector3(...o.center).sub(sp.applyMatrix4(H).multiplyScalar(k));
  return { side: o.side, wrist: v3(wrist), dir: v3(new THREE.Vector3(1, 0, 0).applyMatrix4(H)), palm: v3(new THREE.Vector3(0, 1, 0).applyMatrix4(H)), pose: G.pose, s: k, pole: o.pole ?? [o.side * 0.9, 0.2, -0.3] };
};

/** the wall clock of world/sleep/nightsKit, with the face standing clear of its back disc (the original is 1 mm off it and flickers when small) */
export const Clock: React.FC<{ p: V3; h: number; m?: number; r?: number; rim?: string }> = ({ p, h, m = 0, r = 0.2, rim = "#2b2622" }) => {
  const disc = memo("rb:clk:disc", () => new THREE.CylinderGeometry(1, 1, 1, 40)), torus = memo("rb:clk:rim", () => new THREE.TorusGeometry(1, 0.07, 8, 40));
  const face = memo("rb:clk:face", () => new THREE.CircleGeometry(1, 40)), bar = memo("rb:clk:bar", () => new THREE.BoxGeometry(1, 1, 1));
  const faceM = memo("rb:clk:faceM", () => new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.6 })), rimM = memo(`rb:clk:rimM:${rim}`, () => std(rim, 0.45)), hand = memo("rb:clk:hand", () => std("#16120f", 0.5));
  const a = (((h % 12) + m / 60) / 12) * Math.PI * 2, b = (m / 60) * Math.PI * 2;
  return (
    <group position={p} scale={r}>
      <mesh geometry={disc} material={rimM} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 0.1, 1.02]} layers={NOINK} />
      <mesh geometry={face} material={faceM} position={[0, 0, 0.11]} layers={NOINK} />
      <mesh geometry={torus} material={rimM} position={[0, 0, 0.09]} layers={NOINK} />
      <mesh geometry={bar} material={hand} position={[Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0.16]} rotation={[0, 0, -a]} scale={[0.075, 0.5, 0.025]} layers={NOINK} />
      <mesh geometry={bar} material={hand} position={[Math.sin(b) * 0.36, Math.cos(b) * 0.36, 0.21]} rotation={[0, 0, -b]} scale={[0.05, 0.76, 0.025]} layers={NOINK} />
      <mesh geometry={disc} material={hand} position={[0, 0, 0.23]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.05, 0.07]} layers={NOINK} />
    </group>
  );
};
