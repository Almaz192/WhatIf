// What If 05 "No Sleep" (agent A): the cartoon burglar of the hook - poses (pure rig math) and his empty sack.
//   TIPTOE(t)    the classic cartoon sneak: high knees, landing on the toes, hunched forward, both hands up in front
//                like paws; one step per 0.9 s (moves BURGLAR_STEP m forward per cycle half)
//   FREEZE(u)    caught mid-step: u 0 = still sneaking (TIPTOE at its frozen phase) -> 1 = jolted upright, eyes wide,
//                hands up and spread, one foot still lifted
//   CLIMB_IN(u)  through a sash window: u 0 crouched outside looking in, 0.5 sitting on the sill, ducked under the sash,
//                one leg over, 1 standing inside (person space: the sill is CLIMB_SILL in front of the u = 0 origin)
//   scramble     use POSES.scramble / POSES.run (rig.ts) with the `look` prop thrown back over the shoulder
//   <Sack>       an empty, limp burlap sack held by its neck: origin = the gathered neck (put it at youHand(...))
import React, { useMemo } from "react";
import * as THREE from "three";
import type { PoseDef, V3 } from "../../cast/rig";
import { memo } from "../util";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const S = Math.sin, TAU = Math.PI * 2;

export const TIPTOE_PERIOD = 0.9;          // s per full cycle (two steps)
export const BURGLAR_STEP = 0.32;          // m per step
/** the sneak: phase p in cycles (t / TIPTOE_PERIOD) */
export function tiptoe(t: number, hunch = 1): PoseDef {
  const p = (TAU * t) / TIPTOE_PERIOD;
  const lL = Math.max(0, S(p)), lR = Math.max(0, -S(p));             // which leg is lifted (high knee)
  return {
    root: [0, -0.06 + 0.035 * Math.abs(S(p)), 0],
    pelvis: [10 * hunch, 5 * S(p), 0], spine: [16 * hunch, -6 * S(p), 0], neck: [-10 * hunch, 4 * S(p), 0], head: [-14 * hunch, -3 * S(p), 0],
    hipL: [-12 - 62 * lL + 8 * lR, 0, 4], knL: 16 + 84 * lL, ftL: 28 - 20 * lL,
    hipR: [-12 - 62 * lR + 8 * lL, 0, -4], knR: 16 + 84 * lR, ftR: 28 - 20 * lR,
    ikL: { hand: [0.17 + 0.02 * S(p), 1.2 + 0.03 * S(p), 0.32], pole: [0.8, 0.6, -0.4], rot: [-20, 0, 70] },
    ikR: { hand: [-0.17 + 0.02 * S(p), 1.22 - 0.03 * S(p), 0.32], pole: [-0.8, 0.6, -0.4], rot: [-20, 0, -70] },
  };
}
/** caught: from the sneak at time t0 (frozen there) to the jolt, u 0..1 */
export function freeze(t0: number, u: number): PoseDef {
  const a = tiptoe(t0), k = ss(0, 1, u);
  const mix = (x: V3 | number | undefined, y: V3 | number): V3 | number => {
    if (typeof y === "number") return lerp(typeof x === "number" ? x : 0, y, k);
    const xv = (x as V3) ?? [0, 0, 0];
    return [lerp(xv[0], y[0], k), lerp(xv[1], y[1], k), lerp(xv[2], y[2], k)];
  };
  return {
    ...a,
    root: mix(a.root, [0, -0.01, -0.03]) as V3,
    pelvis: mix(a.pelvis, [-4, 0, 0]) as V3, spine: mix(a.spine, [-10, 0, 0]) as V3, neck: mix(a.neck, [-4, 0, 0]) as V3, head: mix(a.head, [2, 0, 0]) as V3,
    ikL: { hand: [lerp(0.17, 0.34, k), lerp(1.2, 1.42, k), lerp(0.32, 0.14, k)], pole: [0.9, 0.5, -0.4], rot: [lerp(-20, -10, k), 0, lerp(70, 10, k)] },
    ikR: { hand: [lerp(-0.17, -0.34, k), lerp(1.22, 1.44, k), lerp(0.32, 0.14, k)], pole: [-0.9, 0.5, -0.4], rot: [lerp(-20, -10, k), 0, lerp(-70, -10, k)] },
  };
}

/** the window sill relative to the climber's u = 0 origin (person space: in front, height above his feet) */
export const CLIMB_SILL = { z: 0.42, y: 1.04 };
/** climbing in through the sash window, u 0..1; the caller moves the origin from outside (u = 0) to inside (u = 1) along
 *  climbInPath and adds the floor height difference */
export function climbIn(u: number): PoseDef {
  const a = ss(0, 0.45, u), b = ss(0.35, 0.75, u), c = ss(0.7, 1, u);
  // 0 -> 0.45: lean in under the sash, left leg lifts over the sill; 0.35 -> 0.75: sitting on the sill, the right leg
  // follows; 0.7 -> 1: stand up inside
  const pitch = lerp(lerp(6, 48, a), 4, c), lean = lerp(0, 1, a) * (1 - c);
  return {
    root: [0, lerp(-0.12 * a, 0, c) + 0.06 * Math.sin(Math.PI * b), 0],
    pelvis: [lerp(4, -30 * (1 - c), b), 0, 0], spine: [pitch, 0, 0], neck: [-14 * lean, 0, 0], head: [-18 * lean - 4, 0, 0],
    hipL: [lerp(-10, -96, a) * (1 - c) - 8 * c, 0, 8], knL: lerp(20, 92, a) * (1 - c) + 10 * c, ftL: 10,
    hipR: [lerp(lerp(0, 20, a), -86, b) * (1 - c) - 4 * c, 0, -8], knR: lerp(lerp(30, 60, a), 96, b) * (1 - c) + 8 * c, ftR: 12,
    ikL: { hand: [0.3, lerp(1.25, 0.95, b), lerp(0.48, 0.25, b)], pole: [0.9, 0.6, -0.4], rot: [-60, 0, 20] },
    ikR: { hand: [-0.3, lerp(1.25, 0.95, b), lerp(0.48, 0.25, b)], pole: [-0.9, 0.6, -0.4], rot: [-60, 0, -20] },
  };
}

// ---------------------------------------------------------------- the empty sack
const sackTex = () => memo("sleep:sackTex", () => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#b49a6e"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) { g.fillStyle = "rgba(90,70,40,0.16)"; g.fillRect(i, 0, 2, 256); g.fillRect(0, i, 256, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
});
/** a limp empty sack hanging from its gathered neck (origin), 0.55 m long; `swing` tilts it (radians, x / z) */
export const Sack: React.FC<{ position?: V3; swing?: [number, number] }> = ({ position, swing = [0, 0] }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: sackTex(), roughness: 1 }), []);
  const tie = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6e4a2e", roughness: 0.9 }), []);
  const g = memo("sleep:sack", () => {
    const pts = [[0.0, 0.0], [0.03, -0.01], [0.05, -0.06], [0.11, -0.18], [0.15, -0.34], [0.15, -0.46], [0.12, -0.53], [0.0, -0.55]].map(([r, y]) => new THREE.Vector2(r, y));
    const l = new THREE.LatheGeometry(pts, 20);
    l.scale(1, 1, 0.45);                                  // empty: flattened
    const p = l.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setX(i, x + 0.02 * Math.sin(y * 17)); p.setZ(i, p.getZ(i) + 0.015 * Math.sin(y * 11 + x * 9)); }
    l.computeVertexNormals();
    return l;
  });
  const knot = memo("sleep:sackKnot", () => new THREE.TorusGeometry(0.034, 0.012, 6, 14).rotateX(Math.PI / 2).translate(0, -0.035, 0));
  return (
    <group position={position} rotation={[swing[0], 0, swing[1]]}>
      <mesh geometry={g} material={mat} castShadow receiveShadow />
      <mesh geometry={knot} material={tie} castShadow />
    </group>
  );
};
