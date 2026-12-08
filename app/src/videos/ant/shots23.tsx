// Video 01 "What If You Were the Size of an Ant?" - shots 2-3, segment [SEG.crater, SEG.monster) (owner of this file +
// shots23_*.ts(x)). Plan, beats and cameras: shots23_plan.ts. Set pieces: shots23_crater.tsx, shots23_dew.tsx.
//   SHOT 2 THE CRATER [SEG.crater, SEG.dew): out of the crack shadow (hand-off from shots1) behind the hero on the golden
//     dirt; he walks to the rim of the perfect cone pit ("crater twenty meters wide": the top third stays clear for the
//     global tag); a few grains roll in; the camera leans over the edge with him: two curved spiky jaws slowly rise out
//     of the sand at the very bottom; swing round to his face: he steps back scared while sand slides down to the jaws;
//     the camera orbits to his right and a weed blade sweeps across the lens.
//   SHOT 3 THE DEW [SEG.dew, SEG.monster): out of a blade, tracking alongside him through grass blades tall as trees;
//     the dew drop on the leaf like a giant glass ball (real refraction, caustic, a speck inside); "Thirsty?" he walks
//     up, kneels and drinks with his hands kept away; "water sticks like glue" - the drop clings to his fringe, he jerks
//     back, the bridge snaps; round behind the drop (he is seen upside down through it); down into the moss
//     (PassMoss fills the frame for the last ~6 f -> shots45).
// Exports: shots23() -> Shot[] tiling [SEG.crater, SEG.monster) exactly; WiAnt23 (test composition, full TOTAL length).
// Test-only inputProps: { guide: true } shades the top third while the crater tag is up.
import React from "react";
import { AbsoluteFill, getInputProps } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { You, youMouth, youPoint, DIM, Antlion } from "../../cast";
import { CraterZone } from "../../world/zones";
import { MOOD_BLOOM, MOOD_DOF, moodGrade } from "../../world/moods";
import type { SandBurst } from "../../world/crater";
import { add3, nrm3, V3 } from "../../world/util";
import { yardHeight } from "../../world/terrain";
import { B, BEAT3, CAM2, CAM3, DROP, JAWS, MOSS3, blade2At, blade3At, burstAngle, drop3, focus2, focus3, hero2, hero3, ramp, KNEEL, K_FWD, K_RGT } from "./shots23_plan";
import { JawSand, RimTrickle, ShadowEdge, WeedTuft } from "./shots23_crater";
import { DewSet, HERO_LAYER, MossVeil } from "./shots23_dew";

// ================================================================ shot 2: the crater
const BURSTS: SandBurst[] = [];
const BLADE2 = blade2At();
const shot2: Shot = {
  id: "s23-crater", from: B.s2, to: B.s3, look: "golden", ink: false, cam: CAM2.keys,
  grade: moodGrade("sand"), bloom: MOOD_BLOOM.sand,
  dof: { blur: (f) => MOOD_DOF.sand * (0.8 + 0.2 * ramp(f, B.edge, B.bottom)), focus: focus2 },
  scene: ({ f }) => {
    const h = hero2(f);
    return (
      <>
        <CraterZone target={h.pos} bursts={BURSTS} trickle={36} />
        <Antlion position={[JAWS.pos[0], JAWS.pos[1] - JAWS.sink, JAWS.pos[2]]} rotationY={JAWS.yaw} scale={JAWS.scale} pitch={JAWS.pitch} rise={JAWS.rise(f)} open={JAWS.open(f)} t={f / 30} />
        <JawSand at={JAWS.pos} f0={B.antlion + 8} n={20} />
        <RimTrickle f0={B.stay + 4} angle={burstAngle} n={12} seed={3} />
        <RimTrickle f0={B.waiting - 4} angle={burstAngle} spread={0.16} n={46} seed={5} speed={1.5} />
        <You position={h.pos} rotationY={h.yaw} pose={h.pose} expr={h.expr} look={h.look} t={h.t} />
        {f > B.slide - 16 ? <WeedTuft at={BLADE2.pos} face={BLADE2.face} mood="sand" trans={0.2} /> : null}
        {f < B.s2 + 30 ? <ShadowEdge cam={CAM2.at(B.s2)} /> : null}
      </>
    );
  },
};

// ================================================================ shot 3: the dew
const BLADE3 = blade3At();
/** lawn clearings: around the camera's path (no blade inside the lens) and the hero's walk */
const KEEP3: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  for (let f = B.s3 + 2; f < B.end; f += 3) { const p = CAM3.at(f).pos; out.push([p[0], p[2], 1.7]); }
  for (let i = 0; i <= 7; i++) { const p = add3(KNEEL, K_FWD, -7 + i); out.push([p[0], p[2], 2.0]); }
  return out;
})();
/** extra tufts as foreground / background "trees" along the tracking move (hero path P(s) = KNEEL - s K_FWD), kept
 *  >= 1.5 AU from every camera position of the shot and off the hero's walk */
const TUFTS3: V3[] = (() => {
  const cams: V3[] = [];
  for (let f = B.s3; f < B.end; f++) cams.push(CAM3.at(f).pos);
  const cand: [number, number][] = [[4.9, -2.1], [5.6, -2.4], [3.6, -2.2], [6.2, 3.6], [3.4, 4.2], [1.0, -4.6], [8.0, -1.0], [7.2, 2.4], [2.2, -5.2], [6.8, -5.6]];
  return cand.map(([sAlong, side]) => {
    const p = add3(add3(KNEEL, K_FWD, -sAlong), K_RGT, side);
    return [p[0], yardHeight(p[0], p[2]), p[2]] as V3;
  }).filter((p) => cams.every((c) => Math.hypot(c[0] - p[0], c[2] - p[2]) > 1.5));
})();
const VEIL = CAM3.at(B.end - 1);
const HAIR_LOCAL: V3 = [0.02, DIM.headC + 0.15, 0.14];
const shot3: Shot = {
  id: "s23-dew", from: B.s3, to: B.end, look: "day", ink: false, cam: CAM3.keys, kicks: [[BEAT3.jerk + 2, 0.7]],
  grade: moodGrade("green"), bloom: MOOD_BLOOM.green,
  dof: { blur: MOOD_DOF.green, focus: focus3 },
  scene: ({ f }) => {
    const h = hero3(f);
    const placed = { pose: h.pose, t: h.t, look: h.look, position: h.pos, rotationY: h.yaw };
    const hair = youPoint(placed, "head", HAIR_LOCAL).toArray() as V3;
    const mouth = youMouth(placed).pos.toArray() as V3;
    const ds = drop3(f, hair, mouth);
    const cp = CAM3.at(f).pos, hd = [h.pos[0], h.pos[1] + 0.8, h.pos[2]];
    const heroBehind = Math.hypot(cp[0] - hd[0], cp[1] - hd[1], cp[2] - hd[2]) > Math.hypot(cp[0] - DROP.center[0], cp[1] - DROP.center[1], cp[2] - DROP.center[2]) + 0.4;
    return (
      <>
        <DewSet target={h.pos} drop={{ center: DROP.center, R: DROP.R, state: ds, heroBehind }} moss={MOSS3} keep={KEEP3} tufts={TUFTS3} />
        <You position={h.pos} rotationY={h.yaw} pose={h.pose} expr={h.expr} look={h.look} t={h.t} layer={HERO_LAYER} />
        {f < B.s3 + 20 ? <WeedTuft at={BLADE3.pos} face={BLADE3.face} mood="green" trans={0.45} /> : null}
        {f > B.end - 24 ? <MossVeil cam={VEIL} mood="green" /> : null}
      </>
    );
  },
};

/** shots 2-3: tiles [SEG.crater, SEG.monster) exactly */
export function shots23(): Shot[] { return [shot2, shot3]; }
export const craterDewShots = shots23;

// ================================================================ test composition (full TOTAL length)
const Guide: React.FC<{ f: number }> = ({ f }) => {
  const on = f >= B.twenty - 4 && f < B.twenty + 66;
  if (!on) return null;
  return <AbsoluteFill><div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 640, background: "rgba(255,220,40,0.18)", borderBottom: "4px dashed rgba(255,220,40,0.8)" }} /></AbsoluteFill>;
};
export const WiAnt23: React.FC = () => {
  const guide = !!(getInputProps() as { guide?: boolean }).guide;
  return <Shots shots={shots23()} overlay={guide ? (f) => <Guide f={f} /> : undefined} />;
};

export { TOTAL as WI_ANT23_FRAMES } from "./timeline";
