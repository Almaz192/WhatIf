// What If 03 "Last Human", s8 [881, 1017) "You hook up solar panels, and yours is the only lit window in the city."
// (agent B). Weeks later (heroAt(1), stubble).
//   B8a [881, 962)  xfade 12. A sunny noon on his roof: two rows of new solar panels. He kneels at the west end of the
//                   front row and drives the screws of the junction box with a cordless drill (896-912, 917-930), the
//                   black cable from the box running across the roof and over the parapet down to his window. Then he
//                   lowers the drill, sits up and looks up toward the camera, pleased. The camera starts close (3/4 front) and
//                   cranes up and back to reveal the panels and the cable (glide 892-950).
//   B8b [962, 1017) xfade 14 into the night. High wide over the dark city under the stars: every window black except
//                   one, his (warm, from his lamp on the battery), a soft spill on the wall under it. Slow push in
//                   toward it through "lit window in the city" (962-1017).
// Sound: drill bursts 896-912 and 917-930, the drill set down ~936; night: silence, crickets.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { glide, tween } from "../../engine/camera";
import { LookRig } from "../../engine/rig";
import { HDRI } from "../../engine/assets";
import { You, youMats } from "../../cast/You";
import type { IK, PoseDef, PoseInput } from "../../cast/rig";
import { City, HOME_WINDOW } from "../../world/last/city";
import { HomeRoof, ROOF, SOLAR_WORK, Drill } from "../../world/last/cityRoof";
import { Sky, SKY } from "../../world/last/sky";
import { heroAt } from "./hero";
import { NightRig } from "./shotsB4";
import { ENV_DAY } from "./shotsB2";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const B8B = 962;
const R = ROOF.y;
const P = SOLAR_WORK.kneel;                     // he kneels here facing east (+x)
const BOX = SOLAR_WORK.box;
/** drill bursts (frames) */
const BURSTS: [number, number][] = [[896, 912], [917, 930]];
const drilling = (f: number) => BURSTS.some(([a, b]) => f >= a && f < b) ? 1 : 0;

/** kneeling at work: both knees down, leaning in over the box */
const KNEEL_WORK: PoseDef = {
  root: [0, -0.39, 0.0], pelvis: [10, 0, 0], spine: [22, 0, 0], neck: [6, 0, 0], head: [-6, 0, 0],
  ikFL: { ankle: [0.1, 0.03, -0.3], pole: [0.15, 0.0, 1.0], toe: 150 }, ikFR: { ankle: [-0.1, 0.03, -0.3], pole: [-0.15, 0.0, 1.0], toe: 150 },
};
/** done: sitting up on his heels */
const KNEEL_UP: PoseDef = { ...KNEEL_WORK, pelvis: [4, 0, 0], spine: [3, 0, 0], neck: [-2, 0, 0], head: [-4, 0, 0] };
/** world -> his person space (facing +x: forward = +x world, left = -z world) */
const toP = (w: V3): V3 => [-(w[2] - P[2]), w[1] - P[1], w[0] - P[0]];

/** hero state for B8a at frame f */
function worker(f: number) {
  const vib = drilling(f) * 0.004 * Math.sin(f * 2.7);
  const push = ss(BURSTS[0][0], BURSTS[0][0] + 6, f) * (1 - ss(BURSTS[1][1], BURSTS[1][1] + 8, f));
  const down = ss(BURSTS[1][1] + 2, BURSTS[1][1] + 12, f);
  // drill grip: at the box face while drilling (two screws, upper and lower), lowered to his thigh after
  const screw = f < 914 ? 0.06 : -0.06;
  const at: V3 = [BOX[0] - 0.36 + 0.03 * push + vib, BOX[1] + screw - 0.02, BOX[2] - 0.05];
  const rest: V3 = [P[0] + 0.34, R + 0.42, P[2] + 0.2];
  const hand = lerp3(at, rest, down);
  const reachR: IK = { hand: toP(hand), pole: [-0.8, 0.0, -0.2], rot: [0, 0, -90] };
  const reachL: IK = { hand: toP(lerp3([BOX[0] - 0.08, BOX[1] + 0.1, BOX[2] - 0.17], [P[0] + 0.3, R + 0.45, P[2] - 0.2], down)), pole: [0.8, 0.0, -0.2], rot: [0, 0, 70] };
  const pose: PoseInput = [{ pose: KNEEL_WORK }, { pose: KNEEL_UP, w: down }];
  return { pose, reachR, reachL, hand, tip: [BOX[0] - 0.06, BOX[1] + screw - 0.02, BOX[2] - 0.05] as V3, down };
}

const NoonRig: React.FC = () => (
  <>
    <LookRig look="day" background={false} sunWorld={SKY.noon.sunDir} target={[P[0] + 2, R, P[2]]} shadowSize={9} keyColor="#fff6e6" keyI={3.2}
      sky="#cfe0f4" ground="#a39d92" fillI={0.8} fog={[SKY.noon.horizon, 220, 2600]} envI={0.6} />
    <HDRI path={ENV_DAY} intensity={0.5} rotation={30} />
  </>
);

/** the drill in his right hand, pointing from the grip toward the tip target */
const DrillInHand: React.FC<{ f: number }> = ({ f }) => {
  const w = worker(f);
  const m = youMats({ pose: w.pose, t: f / 30, position: P, rotationY: 90, reachR: w.reachR, reachL: w.reachL });
  const hp = new THREE.Vector3().setFromMatrixPosition(m.haR);
  const tipDir = new THREE.Vector3(...w.tip).sub(hp).normalize();
  const fwd = new THREE.Vector3(1, 0, 0).lerp(tipDir, 1 - w.down).normalize();
  if (w.down > 0.5) fwd.set(0.55, -0.3, 0.75).normalize();
  const up0 = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(up0, fwd).normalize(), up = new THREE.Vector3().crossVectors(fwd, right);
  const M = new THREE.Matrix4().makeBasis(right, up, fwd);
  const o = hp.clone().addScaledVector(up, 0.07).addScaledVector(fwd, 0.02);
  M.setPosition(o);
  return <Drill matrix={M} />;
};

/** the warm spill of his lamp on the wall and the sill outside his window (night shots) */
export const WindowSpill: React.FC<{ k?: number }> = ({ k = 1 }) => {
  const l = useMemo(() => { const p = new THREE.PointLight("#ffb46a", 1, 9, 2); p.castShadow = false; return p; }, []);
  const c = HOME_WINDOW.center;
  l.position.set(c[0] - 0.45, c[1] + 0.2, c[2]);
  l.intensity = 7 * k;
  return <primitive object={l} dispose={null} />;
};

export function shotsB8(): Shot[] {
  const C0: V3 = [13.35, R + 1.1, 25.35], C1: V3 = [15.7, R + 2.95, 28.3];
  const L0: V3 = [12.55, R + 0.62, 23.7], L1: V3 = [12.6, R + 0.7, 22.4];
  const a: Shot = {
    id: "B8a-solar", from: SEG.s8, to: B8B, xfade: 12, look: "day", ink: false, bloom: 0.35,
    cam: [{ f: SEG.s8, pos: (f) => lerp3(C0, C1, glide((f - 892) / 58)), look: (f) => lerp3(L0, L1, glide((f - 892) / 58)), fov: 46 }],
    dof: { blur: (f) => 3 * (1 - ss(900, 945, f)), focus: [P[0] + 0.3, R + 0.7, P[2]] },
    scene: ({ f }) => {
      const w = worker(f);
      const proud = ss(W.panels + 8, W.yours, f);
      return (
        <>
          <NoonRig />
          <Sky state={SKY.noon} />
          <City day={1} f={f} />
          <HomeRoof solar tools />
          <You spec={heroAt(1)} pose={w.pose} reachR={w.reachR} reachL={w.reachL} t={f / 30}
            expr={proud < 0.01 ? "determined" : ["determined", "relieved", 0.65 * proud]}
            position={P} rotationY={90} look={[tween(f, [[SEG.s8, -4], [932, -4], [948, -28]]), tween(f, [[SEG.s8, -12], [932, -12], [948, 16]]), 0]} />
          <DrillInHand f={f} />
        </>
      );
    },
  };
  // B8b: night, high wide from the west-south-west, slow push in on his window
  const Wc = HOME_WINDOW.center;
  const N0: V3 = [Wc[0] - 150, Wc[1] + 58, Wc[2] + 40], N1: V3 = [Wc[0] - 92, Wc[1] + 34, Wc[2] + 25];
  const aim: V3 = [Wc[0] + 2, Wc[1] + 9, Wc[2] - 2];
  const b: Shot = {
    id: "B8b-onewindow", from: B8B, to: SEG.s9, xfade: 14, look: "night", ink: false, bloom: 0.75,
    cam: [{ f: B8B, pos: (f) => lerp3(N0, N1, glide((f - B8B) / (SEG.s9 + 6 - B8B))), look: aim, fov: 46 }],
    scene: ({ f }) => (
      <>
        <NightRig target={[Wc[0], 10, Wc[2]]} keyI={0.75} shadow={60} />
        <Sky state={SKY.night} milkyScale={1.3} />
        <City day={0} f={f} lights={0} lamps={0} signals={0} home={1} litK={3.2} />
        <HomeRoof solar />
        <WindowSpill />
      </>
    ),
  };
  return [a, b];
}
