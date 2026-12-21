// What If 14 (the video chat): the hand that holds the rewind button like a game buzzer: fingers behind the puck, the thumb on its cap. Pure functions of the frame.
import * as THREE from "three";
import { pinchPose, HandPose, V3 } from "../usb/handC";
import { PUCK } from "./button";
/** hand space of HandC: the axis from the fingers to the thumb leans back by TAU; the puck's front (+z) looks along it */
const TAU = (52 * Math.PI) / 180, G = new THREE.Vector3(-Math.sin(TAU), Math.cos(TAU), 0), E = new THREE.Vector3(Math.cos(TAU), Math.sin(TAU), 0), Z = new THREE.Vector3(0, 0, 1);
/** where the middle of the puck's back lies (hand space); the thumb lands off centre so that the sign stays readable */
const C = new THREE.Vector3(0.113, 0.052, 0.004);
const at = (e: number, z: number, g: number): V3 => { const p = C.clone().addScaledVector(E, e).addScaledVector(Z, z).addScaledVector(G, g); return [p.x, p.y, p.z]; };
/** s = the hand's scale in the world (the puck keeps its real size); lift 0 = the thumb on the cap .. 1 = 3 cm above it; press 0..1 = the cap's travel */
export const holdPuck = (o: { s?: number; lift?: number; press?: number } = {}): { puck: THREE.Matrix4; pose: HandPose } => {
  const s = o.s ?? 1.2, k = 1 / s, top = (0.0225 - 0.0052 * (o.press ?? 0)) * k, li = o.lift ?? 0;
  const x = new THREE.Vector3().crossVectors(E, G);                                    // the sign's right: along the thumb side or against it (right-handed basis: x × y = z)
  const puck = new THREE.Matrix4().makeBasis(x.multiplyScalar(k), E.clone().multiplyScalar(k), G.clone().multiplyScalar(k)).setPosition(C);
  void PUCK;
  const pose = pinchPose({ thumb: at(-0.014 - 0.004 * li, 0.004 + 0.012 * li, top + 0.0082 + 0.026 * li), index: at(0.004, 0.016, -0.0075), middle: at(0.008, -0.004, -0.0076), ring: [-3, 14, 30], pinky: [-8, 12, 26] });
  return { puck, pose };
};
