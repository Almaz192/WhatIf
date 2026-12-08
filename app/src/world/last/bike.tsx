// What If 03 "Last Human", agent D: a plain city bicycle (our own: no brand, no decals) and the rider pose that goes
// with it. Real metres. Bike space = the rider's person space: origin on the ground under the bottom bracket, +y up,
// +z forward, +x = the rider's LEFT (cast/rig.ts). Drive side (chainring, chain) is the right = -x.
//   bikeAt(path, s, ...)   -> BikeState (position, heading, lean from the path's curvature, steer, wheel / crank angles)
//   riderPose(state)       -> You props (pose with leg IK on the pedals, hands on the grips, pelvis on the saddle, lean)
//   <Bike state />         frame, wheels with spokes, fenders, rack, chain, cranks with level pedals, a front basket
// The rider and the bike share one state, so his feet stay on the pedals and his hands on the grips on every frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import type { IK, PoseDef } from "../../cast/rig";

type V3 = [number, number, number];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** geometry of the bike (bike space) */
export const BIKE = {
  R: 0.33,                       // wheel radius (tyre outside)
  rear: v3(0, 0.33, -0.43), front: v3(0, 0.33, 0.62),
  bb: v3(0, 0.275, 0), crank: 0.16, pedalX: 0.135, gear: 2.3,
  st: v3(0, 0.72, -0.14),        // top of the seat tube
  saddle: v3(0, 0.83, -0.2),     // top of the saddle
  hb: v3(0, 0.655, 0.475),       // head tube bottom
  axis: new THREE.Vector3(0, 0.951, -0.309).normalize(),   // steering axis (72 deg)
  grip: v3(0.27, 1.0, 0.27),     // left grip centre (mirror x for the right)
};
const HT = BIKE.hb.clone().addScaledVector(BIKE.axis, 0.16);

export type BikeState = {
  pos: V3;          // ground point under the bottom bracket (world)
  yaw: number;      // heading (rad, 0 = +z, + turns toward +x)
  lean: number;     // roll (rad, + = toward the rider's left)
  steer: number;    // bar turn (rad, + = to the left)
  wheel: number;    // wheel angle (rad)
  crank: number;    // crank angle (rad, 0 = right crank down)
};

// ---------------------------------------------------------------- a path the bike follows
/** a ground path through world points (y ignored), sampled by arc length */
export function ridePath(points: V3[], key: string) {
  return memo(`last:bike:path:${key}`, () => {
    const c = new THREE.CatmullRomCurve3(points.map((p) => v3(p[0], 0, p[2])), false, "centripetal", 0.5);
    const L = c.getLength();
    return { curve: c, L };
  });
}
/** the bike at arc length s (m) along the path; `speed` m/s for the steering lean (curvature x v^2 / g) */
export function bikeAt(path: { curve: THREE.CatmullRomCurve3; L: number }, s: number, speed: number, leanK = 1): BikeState {
  const L = path.L, u = Math.min(1, Math.max(0, s / L)), du = 0.6 / L;
  const p = path.curve.getPointAt(u);
  const tA = path.curve.getTangentAt(Math.max(0, u - du)), tB = path.curve.getTangentAt(Math.min(1, u + du)), t = path.curve.getTangentAt(u);
  const yaw = Math.atan2(t.x, t.z);
  // signed curvature: + = turning left (toward +x of the rider = heading rotated +90)
  const dYaw = Math.atan2(tB.x, tB.z) - Math.atan2(tA.x, tA.z);
  const kappa = (((dYaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  const curv = kappa / (2 * du * L);
  const lean = Math.atan((speed * speed * curv) / 9.81) * leanK;
  const steer = Math.atan(curv * 1.05) * 1.0;
  const wheel = s / BIKE.R, crank = wheel / BIKE.gear;
  return { pos: [p.x, 0, p.z], yaw, lean, steer, wheel, crank };
}

// ---------------------------------------------------------------- the rider
const rollZ = (v: THREE.Vector3, lean: number) => v.applyAxisAngle(new THREE.Vector3(0, 0, 1), -lean);
const steerP = (v: THREE.Vector3, steer: number) => v.clone().sub(HT).applyAxisAngle(BIKE.axis, steer).add(HT);
/** pedal centre (bike space, before lean) of side +1 (left) / -1 (right) */
export const pedalAt = (crank: number, side: 1 | -1) => {
  const a = side < 0 ? crank : crank + Math.PI;
  return v3(side * BIKE.pedalX, BIKE.bb.y - BIKE.crank * Math.cos(a), BIKE.bb.z - BIKE.crank * Math.sin(a));
};
/** grip centre (bike space, before lean) */
export const gripAt = (steer: number, side: 1 | -1) => steerP(v3(side * BIKE.grip.x, BIKE.grip.y, BIKE.grip.z), steer);

export type RiderOpts = { lookYaw?: number; lookPitch?: number; stand?: number; relax?: number };
/** the You props for a rider on this bike (place them with position = state.pos, rotationY = state.yaw in degrees) */
export function riderPose(st: BikeState, o: RiderOpts = {}) {
  const lean = st.lean, D = 180 / Math.PI;
  const pel = rollZ(v3(0, 0.945, -0.2), lean);
  const foot = (side: 1 | -1) => {
    const pd = pedalAt(st.crank, side);
    // ankle above and behind the ball of the foot on the pedal; toes dip a little at the bottom of the stroke
    const a = side < 0 ? st.crank : st.crank + Math.PI;
    const toe = 6 + 10 * Math.max(0, Math.cos(a)) - 4 * Math.sin(a);
    const ank = rollZ(v3(pd.x + side * 0.0, pd.y + 0.085, pd.z - 0.085), lean);
    const pole = rollZ(v3(side * 0.22, 0.95, 1.4), lean);
    return { ankle: [ank.x, ank.y, ank.z] as V3, pole: [pole.x, pole.y, pole.z] as V3, toe, yaw: side * 2 };
  };
  const hand = (side: 1 | -1): IK => {
    const g = rollZ(gripAt(st.steer, side), lean);
    const pole = rollZ(v3(side * 0.62, 0.95, -0.25), lean);
    return { hand: [g.x - side * 0.012, g.y + 0.02, g.z - 0.03], pole: [pole.x, pole.y, pole.z], rot: [-62, side * -12, side * 8] };
  };
  const relax = o.relax ?? 0;
  const pose: PoseDef = {
    root: [pel.x, pel.y - 0.86, pel.z],
    pelvis: [16, -st.steer * D * 0.15, -lean * D],
    spine: [14 - 6 * relax, st.steer * D * 0.25, 0], neck: [-14 + 4 * relax, 0, 0], head: [-8, 0, lean * D * 0.4],
    ikFL: foot(1), ikFR: foot(-1),
  };
  return { pose, reachL: hand(1), reachR: hand(-1), look: [o.lookYaw ?? 0, o.lookPitch ?? 0, 0] as [number, number, number], position: st.pos, rotationY: st.yaw * D };
}

// ---------------------------------------------------------------- geometry helpers
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 10, r2 = r) => {
  const d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r2, r, L, seg, 1, false);
  g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
};
const tube = (pts: THREE.Vector3[], r: number, seg = 24, rs = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rs, false);
const strip = (g: THREE.BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "normal") o.deleteAttribute(k); return o; };
const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map(strip), false)!;
const box = (c: V3, s: V3, rot: V3 = [0, 0, 0]) => { const g = new THREE.BoxGeometry(...s); g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); g.translate(...c); return g; };

type Parts = { frame: THREE.BufferGeometry; metal: THREE.BufferGeometry; black: THREE.BufferGeometry; cream: THREE.BufferGeometry; leather: THREE.BufferGeometry };
type FrontParts = Parts & { wire: THREE.BufferGeometry };
/** the parts fixed to the frame (rear wheel and cranks are separate: they turn) */
const frameGeo = (): Parts => memo("last:bike:frame", () => {
  const { bb, st, hb, rear, saddle } = BIKE;
  const fr: THREE.BufferGeometry[] = [], me: THREE.BufferGeometry[] = [], bl: THREE.BufferGeometry[] = [], cr: THREE.BufferGeometry[] = [], le: THREE.BufferGeometry[] = [];
  // main triangle (a gentle step-through: the top tube dips toward the seat tube)
  fr.push(rod(bb, st, 0.017));
  fr.push(tube([v3(0, 0.69, -0.13), v3(0, 0.64, 0.12), v3(0, 0.7, 0.38), HT.clone().addScaledVector(BIKE.axis, -0.03)], 0.016, 20, 8));
  fr.push(rod(bb, hb.clone().addScaledVector(BIKE.axis, 0.02), 0.02));
  fr.push(rod(hb, HT, 0.022));
  const bbS = new THREE.CylinderGeometry(0.024, 0.024, 0.075, 12); bbS.rotateZ(Math.PI / 2); bbS.translate(bb.x, bb.y, bb.z); fr.push(bbS);
  // stays (two each side) to the rear dropouts
  for (const s of [1, -1]) {
    fr.push(rod(v3(s * 0.025, bb.y + 0.01, bb.z - 0.03), v3(s * 0.066, rear.y, rear.z), 0.009));
    fr.push(rod(v3(s * 0.018, st.y - 0.03, st.z - 0.01), v3(s * 0.066, rear.y + 0.01, rear.z + 0.01), 0.008));
  }
  // seat post and saddle
  me.push(rod(st, saddle.clone().add(v3(0, -0.04, 0.0)), 0.0135));
  const sad = new THREE.SphereGeometry(1, 16, 10); sad.scale(0.085, 0.035, 0.15); sad.translate(saddle.x, saddle.y - 0.025, saddle.z - 0.01); le.push(sad);
  const nose = new THREE.SphereGeometry(1, 12, 8); nose.scale(0.04, 0.028, 0.1); nose.translate(saddle.x, saddle.y - 0.03, saddle.z + 0.1); le.push(nose);
  me.push(box([0, saddle.y - 0.065, saddle.z - 0.01], [0.05, 0.012, 0.16]));
  // rear fender, rack and kickstand
  const fen = new THREE.TorusGeometry(BIKE.R + 0.03, 0.028, 6, 30, Math.PI * 1.02); fen.scale(1, 1, 1);
  fen.rotateY(Math.PI / 2); fen.rotateX(-Math.PI * 0.06); fen.scale(0.55, 1, 1); fen.translate(rear.x, rear.y, rear.z); cr.push(fen);
  for (const s of [1, -1]) { me.push(rod(v3(s * 0.075, rear.y, rear.z), v3(s * 0.08, 0.72, rear.z - 0.02), 0.006)); me.push(rod(v3(s * 0.02, st.y - 0.02, st.z - 0.03), v3(s * 0.08, 0.72, rear.z + 0.18), 0.005)); }
  for (let i = 0; i < 4; i++) me.push(rod(v3(-0.08, 0.725, rear.z - 0.12 + i * 0.1), v3(0.08, 0.725, rear.z - 0.12 + i * 0.1), 0.005));
  for (const s of [1, -1]) me.push(rod(v3(s * 0.08, 0.725, rear.z - 0.14), v3(s * 0.08, 0.725, rear.z + 0.2), 0.006));
  me.push(rod(v3(-0.06, bb.y + 0.0, -0.12), v3(-0.1, 0.06, -0.3), 0.008));
  // chainguard (cream) over the top run of the chain
  const cg = new THREE.BoxGeometry(0.012, 0.035, 0.42); cg.translate(-0.06, bb.y + 0.09, -0.2); cg.rotateX(0); cr.push(cg);
  // the chain: top and bottom runs (rear cog r 0.04, chainring r 0.1)
  bl.push(rod(v3(-0.055, bb.y + 0.1, bb.z), v3(-0.055, rear.y + 0.04, rear.z), 0.005, 5));
  bl.push(rod(v3(-0.055, bb.y - 0.1, bb.z), v3(-0.055, rear.y - 0.04, rear.z), 0.005, 5));
  const cog = new THREE.CylinderGeometry(0.042, 0.042, 0.008, 18); cog.rotateZ(Math.PI / 2); cog.translate(-0.055, rear.y, rear.z); me.push(cog);
  return { frame: merge(fr), metal: merge(me), black: merge(bl), cream: merge(cr), leather: merge(le) };
});
/** steered parts (fork, front fender, stem, bar, basket) in bike space; rotated about the steering axis */
const frontGeo = (): FrontParts => memo("last:bike:front", () => {
  const { hb, front } = BIKE;
  const fr: THREE.BufferGeometry[] = [], me: THREE.BufferGeometry[] = [], bl: THREE.BufferGeometry[] = [], cr: THREE.BufferGeometry[] = [], le: THREE.BufferGeometry[] = [], wi: THREE.BufferGeometry[] = [];
  const crown = hb.clone().addScaledVector(BIKE.axis, -0.03);
  for (const s of [1, -1]) fr.push(tube([v3(s * 0.03, crown.y, crown.z), v3(s * 0.05, crown.y - 0.12, crown.z + 0.04), v3(s * 0.052, front.y + 0.06, front.z - 0.025), v3(s * 0.052, front.y, front.z)], 0.011, 12, 6));
  fr.push(box([crown.x, crown.y, crown.z], [0.1, 0.03, 0.05]));
  // stem up the axis, then forward; a swept-back city bar
  const top = HT.clone().addScaledVector(BIKE.axis, 0.1);
  me.push(rod(HT, top, 0.013));
  const cl = v3(0, top.y + 0.01, top.z + 0.06);
  me.push(rod(top, cl, 0.012));
  const g = BIKE.grip;
  for (const s of [1, -1]) {
    me.push(tube([cl, v3(s * 0.1, cl.y + 0.01, cl.z), v3(s * 0.2, g.y + 0.005, g.z + 0.08), v3(s * (g.x - 0.04), g.y, g.z + 0.03)], 0.011, 16, 6));
    bl.push(rod(v3(s * (g.x - 0.06), g.y, g.z + 0.04), v3(s * (g.x + 0.05), g.y, g.z - 0.02), 0.017, 10));
    me.push(rod(v3(s * 0.2, g.y + 0.01, g.z + 0.08), v3(s * 0.24, g.y + 0.03, g.z + 0.16), 0.005, 5));      // brake lever
  }
  // front fender
  const fen = new THREE.TorusGeometry(BIKE.R + 0.03, 0.026, 6, 24, Math.PI * 0.75);
  fen.rotateY(Math.PI / 2); fen.rotateX(Math.PI * 0.08); fen.scale(0.55, 1, 1); fen.translate(front.x, front.y, front.z); cr.push(fen);
  // lamp (dark, no power) and the front basket on two struts
  const lamp = new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12); lamp.rotateX(Math.PI / 2); lamp.translate(0, top.y - 0.1, top.z + 0.1); cr.push(lamp);
  const bc = v3(0, 0.84, 0.72), bw = 0.34, bd = 0.26, bh = 0.2;
  for (const s of [1, -1]) me.push(rod(v3(s * 0.05, front.y, front.z), v3(s * 0.1, bc.y - bh / 2, bc.z - 0.02), 0.005, 5));
  me.push(rod(v3(0, top.y - 0.06, top.z + 0.02), v3(0, bc.y + bh / 2 - 0.04, bc.z - bd / 2), 0.008, 5));
  for (let k = 0; k <= 4; k++) {
    const y = bc.y - bh / 2 + (k / 4) * bh;
    const c = [v3(-bw / 2, y, bc.z - bd / 2), v3(bw / 2, y, bc.z - bd / 2), v3(bw / 2, y, bc.z + bd / 2), v3(-bw / 2, y, bc.z + bd / 2)];
    for (let i = 0; i < 4; i++) wi.push(rod(c[i], c[(i + 1) % 4], k === 4 ? 0.006 : 0.0035, 5));
  }
  for (let i = 0; i <= 6; i++) for (const s of [1, -1]) { const x = -bw / 2 + (i / 6) * bw; wi.push(rod(v3(x, bc.y - bh / 2, bc.z + s * bd / 2), v3(x, bc.y + bh / 2, bc.z + s * bd / 2), 0.0035, 5)); }
  for (let i = 0; i <= 4; i++) for (const s of [1, -1]) { const z = bc.z - bd / 2 + (i / 4) * bd; wi.push(rod(v3(s * bw / 2, bc.y - bh / 2, z), v3(s * bw / 2, bc.y + bh / 2, z), 0.0035, 5)); }
  for (let i = 0; i <= 5; i++) { const x = -bw / 2 + (i / 5) * bw; wi.push(rod(v3(x, bc.y - bh / 2, bc.z - bd / 2), v3(x, bc.y - bh / 2, bc.z + bd / 2), 0.0035, 5)); }
  return { frame: merge(fr), metal: merge(me), black: merge(bl), cream: merge(cr), leather: le.length ? merge(le) : new THREE.BufferGeometry(), wire: merge(wi) };
});
/** where the basket sits (bike space, before steering) - for things carried in it */
export const BASKET = { c: v3(0, 0.84 - 0.1, 0.72), w: 0.34, d: 0.26 };
/** one wheel (axle at the origin, rolling about x) */
const wheelGeo = () => memo("last:bike:wheel", () => {
  const R = BIKE.R;
  const tyre = new THREE.TorusGeometry(R - 0.019, 0.019, 10, 48); tyre.rotateY(Math.PI / 2);
  const rim = new THREE.TorusGeometry(R - 0.042, 0.009, 6, 48); rim.rotateY(Math.PI / 2); rim.scale(1.6, 1, 1);
  const sp: THREE.BufferGeometry[] = [];
  const N = 32;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, side = i % 2 ? 1 : -1, a0 = a + side * 0.35;
    sp.push(rod(v3(side * 0.03, 0.022 * Math.cos(a0), 0.022 * Math.sin(a0)), v3(side * 0.006, (R - 0.05) * Math.cos(a), (R - 0.05) * Math.sin(a)), 0.0012, 3));
  }
  const hub = new THREE.CylinderGeometry(0.02, 0.02, 0.09, 12); hub.rotateZ(Math.PI / 2);
  const tread = new THREE.TorusGeometry(R - 0.019, 0.0195, 4, 96); tread.rotateY(Math.PI / 2);
  return { tyre: merge([tyre]), metal: merge([rim, hub, ...sp]) };
});
/** cranks (about the bottom-bracket axis, x) */
const crankGeo = () => memo("last:bike:crank", () => {
  const ring = new THREE.TorusGeometry(0.1, 0.006, 4, 40); ring.rotateY(Math.PI / 2); ring.translate(-0.055, 0, 0);
  const disc = new THREE.CylinderGeometry(0.094, 0.094, 0.004, 32); disc.rotateZ(Math.PI / 2); disc.translate(-0.055, 0, 0);
  const armR = box([-0.075, -BIKE.crank / 2, 0], [0.012, BIKE.crank + 0.03, 0.03]);
  const armL = box([0.075, BIKE.crank / 2, 0], [0.012, BIKE.crank + 0.03, 0.03]);
  const spindle = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8); spindle.rotateZ(Math.PI / 2);
  return { metal: merge([ring, disc, armR, armL, spindle]) };
});
const pedalGeo = () => memo("last:bike:pedal", () => merge([box([0, 0, 0], [0.09, 0.022, 0.065]), rod(v3(-0.05, 0, 0), v3(0.05, 0, 0), 0.006, 6)]));

// ---------------------------------------------------------------- materials
const bikeMats = (color: string) => memo(`last:bike:mats:${color}`, () => {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  return {
    frame: std({ color, roughness: 0.42, metalness: 0.25 }),
    metal: std({ color: "#b9bdc1", roughness: 0.32, metalness: 0.85 }),
    black: std({ color: "#1c1c1d", roughness: 0.85 }),
    tyre: std({ color: "#232222", roughness: 0.92 }),
    cream: std({ color: "#e6dcc4", roughness: 0.5, metalness: 0.05 }),
    leather: std({ color: "#5a3a26", roughness: 0.6 }),
    wire: std({ color: "#c8ccd0", roughness: 0.35, metalness: 0.8 }),
  };
});

// ---------------------------------------------------------------- <Bike>
const M: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; shadow?: boolean }> = ({ g, m, shadow = true }) => (
  <mesh geometry={g} material={m} castShadow={shadow} receiveShadow layers={NOINK} />
);
export type BikeProps = { state: BikeState; color?: string; shadows?: boolean; children?: React.ReactNode; basket?: React.ReactNode };
/** the bike in the world at its state; `basket`: things in the front basket (bike space, steered with it) */
export const Bike: React.FC<BikeProps> = ({ state: st, color = "#2f6f6a", shadows = true, basket }) => {
  const F = frameGeo(), Fr = frontGeo(), Wg = wheelGeo(), C = crankGeo(), P = pedalGeo(), m = bikeMats(color);
  const steerQ = useMemo(() => new THREE.Quaternion(), []);
  steerQ.setFromAxisAngle(BIKE.axis, st.steer);
  const piv = HT;
  const pl = pedalAt(st.crank, 1), pr = pedalAt(st.crank, -1);
  return (
    <group position={st.pos} rotation={[0, st.yaw, 0]}>
      <group rotation={[0, 0, -st.lean]}>
        <M g={F.frame} m={m.frame} shadow={shadows} /><M g={F.metal} m={m.metal} shadow={shadows} /><M g={F.black} m={m.black} shadow={shadows} />
        <M g={F.cream} m={m.cream} shadow={shadows} /><M g={F.leather} m={m.leather} shadow={shadows} />
        {/* rear wheel */}
        <group position={BIKE.rear.toArray() as V3} rotation={[st.wheel, 0, 0]}>
          <M g={Wg.tyre} m={m.tyre} shadow={shadows} /><M g={Wg.metal} m={m.metal} shadow={shadows} />
        </group>
        {/* steered front: pivot about the head tube top */}
        <group position={piv.toArray() as V3} quaternion={steerQ}>
          <group position={[-piv.x, -piv.y, -piv.z]}>
            <M g={Fr.frame} m={m.frame} shadow={shadows} /><M g={Fr.metal} m={m.metal} shadow={shadows} /><M g={Fr.black} m={m.black} shadow={shadows} />
            <M g={Fr.cream} m={m.cream} shadow={shadows} /><M g={Fr.wire} m={m.wire} shadow={shadows} />
            <group position={BIKE.front.toArray() as V3} rotation={[st.wheel, 0, 0]}>
              <M g={Wg.tyre} m={m.tyre} shadow={shadows} /><M g={Wg.metal} m={m.metal} shadow={shadows} />
            </group>
            {basket}
          </group>
        </group>
        {/* cranks and level pedals */}
        <group position={BIKE.bb.toArray() as V3} rotation={[st.crank, 0, 0]}><M g={C.metal} m={m.metal} shadow={shadows} /></group>
        <group position={[pl.x, pl.y, pl.z]}><M g={P} m={m.black} shadow={shadows} /></group>
        <group position={[pr.x, pr.y, pr.z]}><M g={P} m={m.black} shadow={shadows} /></group>
      </group>
    </group>
  );
};
