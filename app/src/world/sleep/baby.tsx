// What If 05 "No Sleep" (agent A): the baby daughter and the stuffed bunny, in the cast's Retro-modern print style.
//   <Baby>   a swaddled bundle (0.5 m long) with the baby's head peeking out of a hood. Local frame: the bundle lies along
//            +z (head at the +z end, its centre at BABY.head), the face looks up (+y). Put it in a crib as is, or
//            turn / move the whole group into the hero's arms. cry 0..1: 0 = calm (expr default "asleep"), > 0.5 = a wail
//            (scrunched eyes, open mouth) with the bundle squirming; `expr` overrides the face.
//   <Bunny>  a soft stuffed bunny (0.32 m): origin at its waist, where a hand holds it; it faces +z.
// Render-safe like the cast: materials made once (useMemo), written every render.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { You, printScreen } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, ring, tubePath, INK } from "../../cast/toon";
import { daughterAt, DAUGHTER_SEED } from "../../videos/sleep/cast";

type V3 = [number, number, number];
type Role = { fill: ToonMat; plate: ToonMat };
/** baby layout (bundle space, metres): head centre, head scale (x the adult head), the bundle body */
export const BABY = { head: [0, 0.06, 0.13] as V3, headK: 0.5, len: 0.5 };

/** shared print-material kit for small props (like the dog in cast/people.tsx) */
function usePrintKit(anchor: THREE.Vector3, K: number) {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const mats = useMemo(() => ({ bank: new Map<string, Role>(), hull: makeHull(), hullThin: makeHull() }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.hull.dispose(); mats.hullThin.dispose(); }, [mats]);
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, anchor);
  const off = { w: 0.014 * K, min: 2, max: 9, push: 0.03 * K };
  const role = (name: string, color: string, shade?: string) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color, shade, gain: cl.gain, tint: cl.tint, seed: mats.bank.size * 2.3, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const inkC = untone(INK);
  setHull(mats.hull, { res: [W, H], width: 0.012 * K, pxMin: 1.3, pxMax: 7, pxScale, seed: 1.7, ink: inkC });
  setHull(mats.hullThin, { res: [W, H], width: 0.007 * K, pxMin: 1, pxMax: 4, pxScale, seed: 2.9, ink: inkC, wob: 0.25 });
  return { role, mats };
}

export type BabyProps = {
  position?: V3; rotation?: V3; scale?: number; t?: number;
  cry?: number; expr?: ExprName; blink?: number; look?: [number, number, number?];
  blanket?: string; band?: string; layer?: number; shadows?: boolean;
};
export const Baby: React.FC<BabyProps> = (p) => {
  const K = p.scale ?? 1, t = p.t ?? 0, cry = Math.min(1, Math.max(0, p.cry ?? 0)), layer = p.layer ?? NOINK, sh = p.shadows ?? true;
  const g = useMemo(() => new THREE.Object3D(), []);
  g.position.set(...(p.position ?? [0, 0, 0]));
  g.rotation.set(...(p.rotation ?? [0, 0, 0]));
  g.updateMatrixWorld();
  const anchor = new THREE.Vector3(0, 0.06, 0).applyMatrix4(g.matrixWorld);
  const { role, mats } = usePrintKit(anchor, K);
  const blanket = role("blanket", p.blanket ?? "#f3d7d2"), band = role("band", p.band ?? "#fbf1e2"), ink = role("ink", INK);
  let n = 0;
  const part = (geo: THREE.BufferGeometry, r: Role, at?: V3, rt?: V3, sc?: V3 | number, hull: false | 0.5 | 1 = 1) => (
    <group key={n++} position={at} rotation={rt} scale={sc}>
      <mesh geometry={geo} material={r.fill} castShadow={sh} receiveShadow={sh} layers={layer} />
      <mesh geometry={geo} material={r.plate} receiveShadow={sh} layers={layer} renderOrder={1} />
      {hull !== false && <mesh geometry={geo} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
    </group>
  );
  // squirm while crying: a slow wriggle of the bundle and a little head shake (no per-frame jitter)
  const sq = cry * Math.sin(t * 2 * Math.PI * 1.6), sq2 = cry * Math.sin(t * 2 * Math.PI * 2.3 + 1);
  const expr: ExprName = p.expr ?? (cry > 0.5 ? "cry" : "asleep");
  const H = BABY.head, hk = BABY.headK;
  const [ly, lp, lr = 0] = p.look ?? [0, 0, 0];
  return (
    <group position={p.position} rotation={p.rotation} scale={K}>
      <group rotation={[0.02 * sq2, 0.03 * sq, 0.05 * sq]}>
        {/* the bundle: a soft swaddle, a folded band across the middle, wrap folds */}
        {part(sblob(0.13, 0.1, 0.25, 2.3, 0.05, 11, 30), blanket, [0, 0.03, -0.1])}
        {part(ring(0.128, 0.104, 0.07, 0.014, 0.05, 12, 2.3), band, [0, 0.03, -0.13], [Math.PI / 2, 0, 0])}
        {part(tubePath("baby:fold1", [[0.11, 0.09, 0.05], [0.03, 0.125, -0.04], [-0.07, 0.11, -0.12]], 0.004, 12), ink, undefined, undefined, undefined, false)}
        {part(tubePath("baby:fold2", [[-0.1, 0.1, 0.03], [-0.04, 0.125, -0.02]], 0.0035, 8), ink, undefined, undefined, undefined, false)}
        {/* the hood round the face */}
        <group position={H} rotation={[Math.PI / 2 + 0.05 * sq2, Math.PI, 0]} scale={hk}>
          {part(sblob(0.215, 0.245, 0.2, 2.4, 0.04, 13, 30), blanket, [0, 0.035, -0.045])}
          {part(ring(0.2, 0.236, 0.07, 0.03, 0.05, 14, 2.4), band, [0, 0.01, 0.085], [Math.PI / 2, 0, 0])}
        </group>
      </group>
      <You spec={daughterAt(0)} headOnly position={H} rotationY={180} scale={hk} seed={DAUGHTER_SEED}
        look={[ly + 6 * sq, lp + 90 + 4 * sq2, lr]} expr={expr} blink={p.blink} t={t} layer={layer} shadows={sh} />
    </group>
  );
};

// ---------------------------------------------------------------- the stuffed bunny
export type BunnyProps = { position?: V3; rotation?: V3; scale?: number; color?: string; inner?: string; layer?: number; shadows?: boolean };
export const Bunny: React.FC<BunnyProps> = (p) => {
  const K = p.scale ?? 1, layer = p.layer ?? NOINK, sh = p.shadows ?? true;
  const { role, mats } = usePrintKit(new THREE.Vector3(...(p.position ?? [0, 0, 0])), K);
  const fur = role("fur", p.color ?? "#d9cfc4"), inner = role("inner", p.inner ?? "#f2b0bf"), ink = role("ink", INK);
  let n = 0;
  const part = (geo: THREE.BufferGeometry, r: Role, at?: V3, rt?: V3, hull: false | 0.5 | 1 = 1) => (
    <group key={n++} position={at} rotation={rt}>
      <mesh geometry={geo} material={r.fill} castShadow={sh} receiveShadow={sh} layers={layer} />
      <mesh geometry={geo} material={r.plate} receiveShadow={sh} layers={layer} renderOrder={1} />
      {hull !== false && <mesh geometry={geo} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
    </group>
  );
  return (
    <group position={p.position} rotation={p.rotation} scale={K}>
      {part(sblob(0.06, 0.075, 0.05, 2.2, 0.06, 21, 22), fur, [0, 0, 0])}
      {part(sblob(0.058, 0.052, 0.05, 2.2, 0.05, 22, 22), fur, [0, 0.11, 0.005])}
      {[-1, 1].map((s) => <React.Fragment key={s}>
        {part(sblob(0.02, 0.075, 0.012, 2.2, 0.06, 23 + s, 14), fur, [s * 0.026, 0.215, -0.005], [0, 0, -s * 0.2])}
        {part(sblob(0.011, 0.055, 0.006, 2.2, 0.04, 25 + s, 12), inner, [s * 0.027, 0.21, 0.004], [0, 0, -s * 0.2], false)}
        {part(sblob(0.006, 0.007, 0.004, 2, 0.02, 27 + s, 8), ink, [s * 0.022, 0.12, 0.05], undefined, false)}
        {part(sblob(0.018, 0.035, 0.018, 2.2, 0.06, 29 + s, 12), fur, [s * 0.058, 0.0, 0.015], [0, 0, s * 0.5], 0.5)}
        {part(sblob(0.02, 0.016, 0.03, 2.2, 0.06, 31 + s, 12), fur, [s * 0.032, -0.07, 0.02], undefined, 0.5)}
      </React.Fragment>)}
      {part(sblob(0.009, 0.007, 0.006, 2, 0.02, 33, 8), inner, [0, 0.1, 0.054], undefined, false)}
    </group>
  );
};
