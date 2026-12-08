// What If 03 "Last Human", agent D, s10 [1152, 1257): "Deer walk down the highway. Grass breaks through the roads."
// The next spring, a four-lane highway out of town (world/last/road_hwy.tsx): worn paint, cracks with grass, sand on
// the edges, two cars left on the shoulder under dust; a clear morning, low sun from the east, haze over the hills.
//  D10a [1152, 1200) xfade 12. Low, front-on, down the right lanes: four deer (cast/deer.tsx) walk toward us along the
//                    dashed line; the lead doe slows, lifts her head and looks straight into the lens, ears up
//                    (~1176-1188). Slow push-in.                                         "Deer" 1156, "highway" 1181
//  D10b [1200, 1257) cut. Ground level at a crack across the lane line: grass and wildflowers push up through the
//                    broken asphalt, growing a little, a dandelion and daisies opening; the deer soft far behind.
//                    Slow push-in.                                                     "Grass" 1204, "breaks" 1213
import React from "react";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { Deer, deerLine, DeerState } from "../../cast/deer";
import { Sky, skyFog } from "../../world/last/sky";
import { Car } from "../../world/last/cars";
import { CrackGrass, Highway, SPRING, VergeGrass } from "../../world/last/road_hwy";
import { SEG } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const S10 = { a: SEG.s10, b: 1200, end: SEG.s11 };

// ---------------------------------------------------------------- light and set
const SpringRig: React.FC<{ target: V3; shadow?: number }> = ({ target, shadow = 14 }) => (
  <>
    <LookRig look="golden" background={false} sunWorld={SPRING.sunDir} target={target} shadowSize={shadow} keyColor="#fff0d8" keyI={3.1}
      sky="#bfd4ea" ground="#7d8a5c" fillI={0.85} fog={[skyFog(SPRING), 40, 620]} envI={0.5} />
    <HDRI path="world/hdri/kloofendal_overcast_puresky_2k.hdr" intensity={0.42} rotation={-60} />
  </>
);
/** two cars left on the shoulders months ago: dust, old leaves, flat tyres */
const LeftCars: React.FC = () => (
  <>
    <Car kind="sedan" color="#8c9298" position={[-7.6, 0, -24]} yaw={Math.PI + 0.05} dust={0.85} leaves={0.25} flat={[0, 0, 1, 0.8]} seed={31} />
    <Car kind="van" color="#d9d7cf" position={[7.7, 0, -46]} yaw={0.08} dust={0.8} leaves={0.2} flat={[0.8, 0, 0, 1]} seed={32} />
    <Car kind="hatch" color="#6e2a26" position={[-2.0, 0, -88]} yaw={Math.PI - 0.5} dust={0.8} leaves={0.2} door={0.7} seed={33} lod={0} />
  </>
);

// ---------------------------------------------------------------- the deer
type DeerSpec = { from: V3; lead: number; speed: number; stop?: number; scale: number; phase: number };
const HERD: DeerSpec[] = [
  { from: [3.55, 0, -15.5], lead: 9.9, speed: 0.95, stop: 1182, scale: 1.0, phase: 0 },    // the lead doe (looks at us)
  { from: [3.85, 0, -19.5], lead: 9.1, speed: 0.9, scale: 0.97, phase: 0.31 },
  { from: [3.25, 0, -22.5], lead: 9.5, speed: 0.92, scale: 0.72, phase: 0.62 },              // a yearling
  { from: [3.7, 0, -26.5], lead: 9.0, speed: 0.88, scale: 1.02, phase: 0.17 },
];
const deerState = (d: DeerSpec, i: number, f: number): DeerState => {
  const l = deerLine(f, d.from, [d.from[0], 0, d.from[2] + 40], S10.a, d.speed, d.lead + d.phase, d.stop, 20);
  const t = f / 30;
  if (i === 0) {
    // the lead doe: stops, lifts her head, turns it a little to look straight into the lens; ears prick
    const up = ss(1174, 1188, f);
    return { ...l, neck: 4 - 14 * up + 1.5 * Math.sin(t * 1.3), headYaw: -6 * up, headPitch: -12 * up, ears: 0.2 + 0.8 * ss(1172, 1180, f), tail: 0.15 * ss(1176, 1182, f) * (1 - ss(1190, 1196, f)) };
  }
  // the others walk on, heads low, now and then sniffing the asphalt
  const sniff = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 2.1);
  return { ...l, neck: 8 + 22 * sniff, headYaw: 6 * Math.sin(t * 0.6 + i), headPitch: 6, ears: 0.25 + 0.2 * Math.sin(t * 1.1 + i), tail: 0 };
};
const Herd: React.FC<{ f: number }> = ({ f }) => <>{HERD.map((d, i) => <Deer key={i} state={deerState(d, i, f)} scale={d.scale} />)}</>;

// ---------------------------------------------------------------- the shots
export function shotsD10(): Shot[] {
  const { a, b, end } = S10;
  return [
    {
      id: "D10a-deer", from: a, to: b, xfade: 12, look: "golden", ink: false, bloom: 0.5, fov: 30,
      cam: [{ f: a, pos: (f) => { const k = ss(a - 12, b + 6, f); return [2.25 + 0.15 * k, 0.78 - 0.08 * k, 3.2 - 1.6 * k]; },
        look: (f) => { const k = ss(a - 12, b + 6, f); return [3.45, 0.86 + 0.06 * k, -8 + 0.5 * k]; }, fov: 30 }],
      dof: { blur: 6, focus: (f) => deerState(HERD[0], 0, f).pos.map((v, i) => (i === 1 ? 0.9 : v)) as V3 },
      scene: ({ f }) => (
        <>
          <SpringRig target={[3, 0, -14]} shadow={18} />
          <Sky state={SPRING} />
          <Highway />
          <VergeGrass z={[-60, 12]} n={6000} />
          <LeftCars />
          <Herd f={f} />
        </>
      ),
    },
    {
      id: "D10b-grass", from: b, to: end, look: "golden", ink: false, bloom: 0.5, fov: 52,
      cam: [{ f: b, pos: (f) => { const k = ss(b - 4, end + 8, f); return [3.29, 0.15 + 0.03 * k, 2.2 - 0.22 * k]; },
        look: (f) => { const k = ss(b - 4, end + 8, f); return [3.3, 0.035 + 0.02 * k, 1.2]; }, fov: 50 }],
      dof: { blur: 10, focus: [3.3, 0.08, 1.3] },
      scene: ({ f }) => {
        return (
          <>
            <SpringRig target={[3.3, 0, 0.8]} shadow={5} />
            <Sky state={SPRING} />
            <Highway trees />
            <VergeGrass z={[-40, 12]} n={4000} />
            <LeftCars />
            <Herd f={f} />
            <CrackGrass f={f} grow={ss(b - 6, end, f)} />
          </>
        );
      },
    },
  ];
}
