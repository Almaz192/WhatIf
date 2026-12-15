// What If 09 "Bitcoin USB" (agent A): a close-up hand for the USB macro shots, drawn with the same retro print as <You> (toon
// fill + misregistered plate + brush outline): the hero's LEFT hand seen from his own side, palm toward the lens, fingers up
// BEHIND the stick, the thumb in front coming from the lower left. Metres; origin = the middle of the stick it holds.
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { StageCtx } from "../../engine/context";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { printScreen } from "../../cast/You";
import { INK, makeHull, makeToon, mixHex, rbox, setHull, setToon, sblob } from "../../cast/toon";

type V3 = [number, number, number];
/** `thumb` = where the thumb's tip is (x, y in the stick's plane, z in front of it) */
export const MacroHand: React.FC<{ skin: string; thumb: V3; thumbTilt?: number; gain?: number; tint?: number; spread?: number; sleeve?: string }> = ({ skin, thumb, thumbTilt = -0.5, gain = 1, tint = 0.4, spread = 1, sleeve }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const m = useMemo(() => ({ skin: makeToon(), plate: makeToon({ plate: true }), nail: makeToon(), hull: makeHull(), thin: makeHull() }), []);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3(0, 1.2, 0), 4.2);
  const off = { w: 0.0016, min: 2.4, max: 10, push: 0.002 };
  for (const t of [m.skin, m.plate]) setToon(t, { color: skin, gain, tint, screen, off, seed: 2, t0: -0.05 });
  setToon(m.nail, { color: mixHex(skin, "#ffe9dc", 0.55), gain, tint, screen, seed: 5 });
  const ink = untone(INK);
  setHull(m.hull, { res: [W, H], width: 0.0011, pxMin: 4, pxMax: 11, pxScale, seed: 1.3, ink });
  setHull(m.thin, { res: [W, H], width: 0.0006, pxMin: 2.5, pxMax: 6, pxScale, seed: 2.3, ink });
  // built at 10 x size (the toon geometry's lumps and the brush wobble are tuned for decimetres), then scaled by 0.1
  const part = (key: string, g: THREE.BufferGeometry, p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1, hull = true) => (
    <group key={key} position={p} rotation={r} scale={s}>
      <mesh geometry={g} material={m.skin} layers={NOINK} castShadow receiveShadow />
      <mesh geometry={g} material={m.plate} layers={NOINK} renderOrder={1} />
      {hull ? <mesh geometry={g} material={m.hull} layers={NOINK} renderOrder={2} /> : null}
    </group>
  );
  const finger = rbox(0.165, 0.9, 0.15, 0.072, 0.02, 5, 8), tip = rbox(0.2, 1.1, 0.17, 0.084, 0.02, 9, 8);
  void sleeve;
  return (
    <group scale={0.1}>
      {/* index, middle, ring and little finger behind the stick; their tips show over its top edge */}
      {[[-0.235, -0.165, 0.05], [-0.06, -0.12, 0.01], [0.115, -0.15, -0.03], [0.275, -0.25, -0.09]].map(([x, y, r], i) => part(`f${i}`, finger, [x * spread, y, -0.15], [0.02, 0, r]))}
      {part("palm", rbox(0.78, 0.8, 0.24, 0.1, 0.02, 14, 8), [0.0, -0.86, -0.16])}
      {part("heel", sblob(0.2, 0.36, 0.16, 2.3, 0.02, 33, 30), [-0.36, -0.82, -0.05], [0, 0, 0.35])}
      {/* the thumb: tip at `thumb`, the rest runs down-left out of the frame */}
      <group position={[thumb[0] * 10, thumb[1] * 10, thumb[2] * 10]} rotation={[0.1, 0, thumbTilt]}>
        {part("thumb", tip, [0, -0.47, 0.085])}
        <mesh geometry={sblob(0.066, 0.1, 0.03, 2.6, 0.01, 41, 24)} material={m.nail} position={[0, -0.05, 0.158]} layers={NOINK} renderOrder={3} />
        <mesh geometry={sblob(0.066, 0.1, 0.03, 2.6, 0.01, 41, 24)} material={m.thin} position={[0, -0.05, 0.158]} layers={NOINK} renderOrder={3} />
      </group>
    </group>
  );
};

/** the hook's grip: two fingers laid over the stick's blue front (in STICK space: x along the stick, -z = front, they come from the -y / -x side) */
export const GripFingers: React.FC<{ matrix: THREE.Matrix4; skin: string; gain?: number; tint?: number }> = ({ matrix, skin, gain = 0.98, tint = 0.42 }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const m = useMemo(() => ({ skin: makeToon(), plate: makeToon({ plate: true }), hull: makeHull() }), []);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3().setFromMatrixPosition(matrix), 4.2);
  for (const t of [m.skin, m.plate]) setToon(t, { color: skin, gain, tint, screen, off: { w: 0.0016, min: 1, max: 8, push: 0.001 }, seed: 2, t0: -0.05 });
  setHull(m.hull, { res: [W, H], width: 0.0011, pxMin: 2.5, pxMax: 9, pxScale: H / 1920, seed: 1.3, ink: untone(INK) });
  const g = rbox(0.15, 0.52, 0.13, 0.062, 0.02, 5, 8);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <group scale={0.1}>
        {[[-0.17, -0.12, -0.12], [-0.005, -0.145, -0.04]].map(([x, y, r], i) => (
          <group key={i} position={[x, y, -0.118]} rotation={[-0.06, 0, r]}>
            <mesh geometry={g} material={m.skin} layers={NOINK} castShadow receiveShadow />
            <mesh geometry={g} material={m.plate} layers={NOINK} renderOrder={1} />
            <mesh geometry={g} material={m.hull} layers={NOINK} renderOrder={2} />
          </group>
        ))}
      </group>
    </group>
  );
};
