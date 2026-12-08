// What If 03 "Last Human", agent D, s9 [1017, 1152): "In a few months, the gas in every car goes bad, so you ride a bike."
// Autumn, months later, on one street of B's city (world/last/road.tsx dresses street x = -80): both lanes stopped
// bumper to bumper, dust and fallen leaves on every car, flat tyres, doors left open; the street trees half bare, leaves
// drifting down. He (heroAt(2): longer hair, beard) rides a city bike down the free strip along the centreline,
// weaving round the open doors and the askew cars (world/last/bike.tsx: his feet on the pedals, hands on the grips).
//  D9a [1017, 1084) xfade 12. Front-on, low in the centre strip: the jam receding up the street, the bus far behind;
//                   he rides toward the camera weaving round an open door, glancing at the dead cars. "every car" 1065-1075
//  D9b [1084, 1152) cut on action. The camera tracks beside him (3/4 front, from his left): he swerves round an open
//                   door (~1118), the cars sliding past behind him; a small smile, face up to the breeze. "bike" 1134
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { You } from "../../cast/You";
import type { ExprName } from "../../cast/face";
import { City } from "../../world/last/city";
import { Sky, skyFog } from "../../world/last/sky";
import { AUTUMN, FallingLeaves, Jam, JAM, LeafLitter, StreetTrees } from "../../world/last/road";
import { Bike, bikeAt, BikeState, riderPose, ridePath, BASKET } from "../../world/last/bike";
import { Cans, canMatrix, CanItem } from "../../world/last/store_props";
import { memo } from "../../world/util";
import { heroAt } from "./hero";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const HERO = heroAt(2);
export const S9 = { a: SEG.s9, b: 1084, end: SEG.s10 };

// ---------------------------------------------------------------- his ride (southbound, +z, down the centre strip)
const PATH = (): ReturnType<typeof ridePath> => ridePath([
  [-80.9, 0, -66], [-80.7, 0, -61.5], [-80.1, 0, -57], [-80.45, 0, -53], [-79.85, 0, -49.5], [-80.5, 0, -45.5], [-80.0, 0, -41.5], [-80.4, 0, -37], [-80.2, 0, -32],
], "s9");
const SPEED = 3.4, S0 = 5.6;                 // m/s; arc length at the first frame
const sAt = (f: number) => S0 + ((f - S9.a) * SPEED) / 30;
export const bikeState = (f: number): BikeState => bikeAt(PATH(), sAt(f), SPEED, 1);
/** what he does with his head: glances at the cars in D9a, faces the breeze in D9b */
const riderOpts = (f: number) => {
  const glance = ss(1040, 1052, f) * (1 - ss(1068, 1080, f));
  const up = ss(W.bike - 12, W.bike - 2, f) * (1 - ss(1146, 1160, f));
  return { lookYaw: 34 * glance - 8 * up, lookPitch: 3 * glance + 9 * up };
};
const riderExpr = (f: number): ExprName => (f < S9.b ? (f > 1040 && f < 1082 ? "curious" : "neutral") : f >= W.bike - 12 && f < 1150 ? "laugh" : "neutral");

/** the cans he carries in the front basket (bike space) */
const basketCans = (): CanItem[] => memo("last:s9:basket", () => {
  const c = BASKET.c;
  return [
    { m: canMatrix([c.x - 0.08, c.y - 0.0, c.z - 0.05], 0.4), label: 1 }, { m: canMatrix([c.x + 0.05, c.y - 0.0, c.z - 0.06], 1.3), label: 3 },
    { m: canMatrix([c.x + 0.0, c.y - 0.0, c.z + 0.06], 2.2), label: 0 }, { m: canMatrix([c.x - 0.1, c.y + 0.02, c.z + 0.07], 0.9, [Math.PI / 2, 0.4]), label: 5 },
  ];
});

const Rider: React.FC<{ f: number }> = ({ f }) => {
  const st = bikeState(f), r = riderPose(st, riderOpts(f));
  return (
    <>
      <Bike state={st} color="#2f6f6a" basket={<Cans items={basketCans()} />} />
      <You spec={HERO} pose={r.pose} reachL={r.reachL} reachR={r.reachR} look={r.look} position={r.position} rotationY={r.rotationY} t={f / 30} expr={riderExpr(f)} seed={9} />
    </>
  );
};

// ---------------------------------------------------------------- light and set
const SUN = AUTUMN.sunDir;
const AutumnRig: React.FC<{ target: V3; shadow?: number }> = ({ target, shadow = 16 }) => (
  <>
    <LookRig look="golden" background={false} sunWorld={SUN} target={target} shadowSize={shadow} keyColor="#ffe0b4" keyI={3.0}
      sky="#bcd0e6" ground="#9a7f5c" fillI={0.8} fog={[skyFog(AUTUMN), 150, 1700]} envI={0.45} />
    <HDRI path="world/hdri/kloofendal_overcast_puresky_2k.hdr" intensity={0.4} rotation={30} />
  </>
);
const Street: React.FC<{ f: number; near: [number, number, number]; leafBox: [V3, V3] }> = ({ f, near, leafBox }) => (
  <>
    <Sky state={AUTUMN} />
    <City day={1} f={f} signals={0} lamps={0} />
    <Jam near={near} />
    <StreetTrees />
    <LeafLitter />
    <FallingLeaves f={f} box={leafBox} n={140} />
  </>
);

// ---------------------------------------------------------------- the shots
const heroPos = (f: number) => { const p = bikeState(f).pos; return new THREE.Vector3(p[0], 0, p[2]); };
export function shotsD9(): Shot[] {
  const { a, b, end } = S9;
  return [
    {
      id: "D9a-jam", from: a, to: b, xfade: 12, look: "golden", ink: false, bloom: 0.45, fov: 34,
      cam: [{ f: a, pos: (f) => { const k = ss(a - 12, b + 8, f); return [-80.2 - 0.15 * k, 1.5 - 0.22 * k, -44.6 - 1.5 * k]; },
        look: (f) => { const h = heroPos(f); const k = ss(a - 12, b + 8, f); return [-80.45 + 0.1 * k, 1.15, h.z - 6 + 4 * k]; }, fov: 34 }],
      dof: { blur: 5, focus: (f) => { const h = heroPos(f); return [h.x, 1.2, h.z]; } },
      scene: ({ f }) => (
        <>
          <AutumnRig target={[-80, 0, -52]} shadow={20} />
          <Street f={f} near={[-80, -54, 26]} leafBox={[[-83, 0.1, -60], [-77.5, 7, -45]]} />
          <Rider f={f} />
        </>
      ),
    },
    {
      id: "D9b-ride", from: b, to: end, look: "golden", ink: false, bloom: 0.45, fov: 56,
      cam: [{ f: b, pos: (f) => { const h = heroPos(f); return [-78.55, 1.36, h.z + 2.7]; },
        look: (f) => { const h = heroPos(f); return [-80.2, 1.0, h.z + 0.2]; }, fov: 54 }],
      dof: { blur: 6, focus: (f) => { const h = heroPos(f); return [h.x, 1.3, h.z + 0.1]; } },
      scene: ({ f }) => (
        <>
          <AutumnRig target={[-80, 0, -48]} shadow={13} />
          <Street f={f} near={[-80, -48, 22]} leafBox={[[-82.6, 0.1, -55], [-78.2, 5.5, -36]]} />
          <Rider f={f} />
        </>
      ),
    },
  ];
}
