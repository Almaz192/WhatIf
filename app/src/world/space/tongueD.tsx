// What If 06 "No Spacesuit" (agent D): a 3D toon TONGUE sticking out of a <You> mouth (pair it with expr "tongue": the
// painted open mouth stays visible above it). Pink, flat, rounded tip, a shallow middle groove, hanging over the lower lip.
//   <Tongue3D placed={...same props as the <You>...} out={0..1} />   render it in the same parent group as the <You>.
//   tongueTip(placed, out), tongueTop(placed, out): the tip / the middle of the upper surface (+ normal, axis) in the
//   parent space of the <You> (for the fingertip and the spit bubbles).
// Head-bone space: the painted mouth centre is ~0.074 m above the head bone (face.ts MY = 27 px), the face at z ~0.165.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { youMats, youPoint, printScreen } from "../../cast/You";
import type { YouProps } from "../../cast/You";
import { makeToon, setToon, makeHull, setHull, sblob, INK } from "../../cast/toon";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
export type TonguePlaced = Pick<YouProps, "spec" | "pose" | "t" | "look" | "position" | "rotationY" | "reachL" | "reachR" | "scale">;
/** the tongue's pose in head-bone space for out 0 (inside the mouth) .. 1 (fully out) */
const TILT = 62 * D2R, LEN = 0.04, TH = 0.008, WID = 0.024;
const frameAt = (out: number) => {
  const axis = new THREE.Vector3(0, -Math.sin(TILT), Math.cos(TILT));      // toward the tip
  const up = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT));         // the upper surface normal
  const c = new THREE.Vector3(0.006, 0.05, 0.172).addScaledVector(axis, -0.04 * (1 - out));
  return { c, axis, up };
};
const toParent = (p: TonguePlaced, local: THREE.Vector3) => youPoint(p as never, "head", [local.x, local.y, local.z]);
export const tongueTip = (p: TonguePlaced, out = 1) => {
  const { c, axis } = frameAt(out);
  return toParent(p, c.clone().addScaledVector(axis, LEN * 0.92));
};
export const tongueTop = (p: TonguePlaced, out = 1) => {
  const { c, axis, up } = frameAt(out);
  const pos = toParent(p, c.clone().addScaledVector(up, TH * 0.9).addScaledVector(axis, LEN * 0.25));
  const n = toParent(p, c.clone().addScaledVector(up, TH * 0.9 + 0.1).addScaledVector(axis, LEN * 0.25)).sub(pos).normalize();
  const ax = toParent(p, c.clone().addScaledVector(axis, LEN * 0.25 + 0.1)).sub(toParent(p, c.clone().addScaledVector(axis, LEN * 0.25))).normalize();
  return { pos, normal: n, axis: ax };
};

type Role = { fill: THREE.ShaderMaterial; plate: THREE.ShaderMaterial };
export const Tongue3D: React.FC<{ placed: TonguePlaced; out?: number }> = ({ placed, out = 1 }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const mats = useMemo(() => ({ pink: { fill: makeToon(), plate: makeToon({ plate: true }) } as Role, groove: { fill: makeToon(), plate: makeToon({ plate: true }) } as Role, hull: makeHull() }), []);
  useEffect(() => () => { for (const r of [mats.pink, mats.groove]) { r.fill.dispose(); r.plate.dispose(); } mats.hull.dispose(); }, [mats]);
  if (out <= 0.01) return null;
  const B = youMats(placed as never);
  const K = placed.scale ?? 1;
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3(0, 0.1, 0.18).applyMatrix4(B.head));
  const off = { w: 0.012 * K, min: 1.5, max: 6, push: 0.02 * K };
  setToon(mats.pink.fill, { color: "#f08c8e", shade: "#b4505e", gain: cl.gain, tint: cl.tint, seed: 3.3, screen, off });
  setToon(mats.pink.plate, { color: "#f08c8e", shade: "#b4505e", gain: cl.gain, tint: cl.tint, seed: 3.3, screen, off });
  setToon(mats.groove.fill, { color: "#c4606c", shade: "#8e3a48", gain: cl.gain, tint: cl.tint, seed: 4.1, screen, off });
  setToon(mats.groove.plate, { color: "#c4606c", shade: "#8e3a48", gain: cl.gain, tint: cl.tint, seed: 4.1, screen, off });
  setHull(mats.hull, { res: [W, H], width: 0.006 * K, pxMin: 1, pxMax: 4.5, pxScale, seed: 6.2, ink: untone(INK), wob: 0.2 });
  const { c } = frameAt(clampOut(out));
  const g = sblob(WID, TH, LEN, 2.3, 0.0, 17, 24), gr = sblob(0.0022, 0.002, LEN * 0.6, 2, 0, 18, 10);
  return (
    <group matrixAutoUpdate={false} matrix={B.head}>
      <group position={c} rotation={[TILT, 0, 0]}>
        <mesh geometry={g} material={mats.pink.fill} layers={NOINK} />
        <mesh geometry={g} material={mats.pink.plate} layers={NOINK} renderOrder={1} />
        <mesh geometry={g} material={mats.hull} layers={NOINK} renderOrder={2} />
        <mesh geometry={gr} material={mats.groove.fill} layers={NOINK} position={[0, TH * 0.93, -LEN * 0.25]} renderOrder={3} />
      </group>
    </group>
  );
};
const clampOut = (o: number) => Math.min(1, Math.max(0, o));
