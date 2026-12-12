// What If 08 "Infinite Luck" (agent A): the friend's SMALL ORANGE BACKPACK, worn on his back (printed like the people).
// Built in the friend's spine-bone space: give it the spine world matrix (`matrix`) or the same placement props you give
// his <You> (`at`, incl. pose / t / look / reach and scale = castScale). Render-safe (no effects touch the picture).
import React from "react";
import * as THREE from "three";
import { youMats, YouProps } from "../../cast/You";
import { rbox, tubePath, sblob } from "../../cast/toon";
import { usePrint } from "./printA";

export const BACKPACK = { orange: "#e07a2e", dark: "#9c4e1c", strap: "#3b3f46", zip: "#2b2b2e" };
type Placed = Pick<YouProps, "pose" | "t" | "look" | "shiver" | "reachL" | "reachR" | "breathe" | "spec" | "position" | "rotationY" | "scale">;
/** world matrix of the spine bone of a placed person (the backpack frame) */
export const spineMatrix = (p: Placed) => youMats(p).spine;

export const Backpack: React.FC<{ matrix?: THREE.Matrix4; at?: Placed; color?: string; build?: number; layer?: number; shadows?: boolean }> = ({ matrix, at, color = BACKPACK.orange, build, layer, shadows }) => {
  const M = matrix ?? (at ? spineMatrix(at) : new THREE.Matrix4());
  const sc = new THREE.Vector3(); M.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
  const anchor = new THREE.Vector3(0, 0.12, -0.17).applyMatrix4(M);
  const k = usePrint(sc.x, anchor, layer, shadows, 5.7);
  const bw = build ?? at?.spec?.build ?? 1;
  const body = k.role("bp", color), dark = k.role("bpd", BACKPACK.dark), strap = k.role("bps", BACKPACK.strap), zip = k.role("bpz", BACKPACK.zip);
  const bz = -0.118 * bw;     // the back of the torso at chest height (spine space)
  const parts: React.ReactNode[] = [
    // the bag: 26 x 30 x 11 cm, slightly rounded, hanging just off the back
    k.part("bag", rbox(0.25, 0.3, 0.11, 0.04, 0.05, 41), body, [0, 0.12, bz - 0.062], [0.06, 0, 0]),
    // the front pocket + its zip line
    k.part("pocket", rbox(0.18, 0.13, 0.04, 0.018, 0.05, 42), dark, [0, 0.05, bz - 0.128], [0.06, 0, 0], undefined, 0.5),
    k.part("zip", rbox(0.15, 0.008, 0.006, 0.002), zip, [0, 0.11, bz - 0.15], [0.06, 0, 0], undefined, false),
    k.part("handle", sblob(0.035, 0.012, 0.014, 2.2, 0.03, 43, 12), strap, [0, 0.285, bz - 0.05], undefined, undefined, 0.5),
  ];
  // two shoulder straps: from the bag's top over the shoulder and down the chest (outside the sweatshirt, >= 1 cm clear)
  for (const s of [-1, 1]) {
    const x = s * 0.078;
    parts.push(k.part(`strap${s}`, tubePath(`luck:bpStrap${s}:${bw.toFixed(2)}`, [
      [x, 0.235, bz - 0.03], [x * 1.04, 0.3, bz + 0.02], [x * 1.06, 0.338, -0.01], [x * 1.08, 0.322, 0.07 * bw],
      [x * 1.12, 0.26, 0.122 * bw], [x * 1.18, 0.17, 0.13 * bw], [x * 1.25, 0.06, 0.13 * bw],
    ], 0.013, 28), strap, undefined, undefined, undefined, 0.5));
  }
  return <group matrixAutoUpdate={false} matrix={M}>{parts}</group>;
};
