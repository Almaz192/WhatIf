// What If 08 "Infinite Luck" (agent A): a tiny kit to build PRINTED props that sit on people (the retro print look of
// <You>: flat fill + off-register plate + brush hull), copied from the Dog in cast/people.tsx. Render-safe: materials are
// created in useMemo and their uniforms written during render.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { printScreen } from "../../cast/You";
import { makeToon, setToon, makeHull, setHull, ToonMat, INK } from "../../cast/toon";

type Role = { fill: ToonMat; plate: ToonMat };
export type PrintKit = {
  role: (name: string, color: string) => Role;
  part: (key: string, g: THREE.BufferGeometry, r: Role, at?: [number, number, number], rt?: [number, number, number], sc?: [number, number, number] | number, hull?: false | 0.5 | 1) => React.ReactNode;
};
/** materials for one printed prop: K = its size scale (m), anchor = a world point for the halftone screen */
export function usePrint(K: number, anchor: THREE.Vector3, layer = NOINK, shadows = true, seed = 1): PrintKit {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const mats = useMemo(() => ({ bank: new Map<string, Role>(), hull: makeHull(), hullThin: makeHull() }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.hull.dispose(); mats.hullThin.dispose(); }, [mats]);
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, anchor);
  const off = { w: 0.021 * K, min: 2.4, max: 12, push: 0.04 * K };
  const inkC = untone(INK);
  setHull(mats.hull, { res: [W, H], width: 0.016 * K, pxMin: 1.5, pxMax: 8, pxScale, seed: 2.1 + seed, ink: inkC });
  setHull(mats.hullThin, { res: [W, H], width: 0.01 * K, pxMin: 1, pxMax: 5, pxScale, seed: 3.3 + seed, ink: inkC, wob: 0.25 });
  const role = (name: string, color: string) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color, gain: cl.gain, tint: cl.tint, seed: seed + mats.bank.size * 2.3, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const part: PrintKit["part"] = (key, g, r, at, rt, sc, hull = 1) => (
    <group key={key} position={at} rotation={rt} scale={sc}>
      <mesh geometry={g} material={r.fill} castShadow={shadows} receiveShadow={shadows} layers={layer} />
      <mesh geometry={g} material={r.plate} receiveShadow={shadows} layers={layer} renderOrder={1} />
      {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
    </group>
  );
  return { role, part };
}
