// What If 01 "Ant" — SHOT 1, segment [0, SEG.crater) (owner: this file + shots1_*.ts(x); also tags.tsx).
// One continuous move (see shots1_plan.ts for the beats): from frame 0 the hero walks away from the camera down a real
// sidewalk at human size; on "the size of an…" he and the camera shrink 350x (the world swells) so by "ant?" the slab
// crack is a canyon and the grit is boulders; third-person follow at ant height for the facts (front-3/4, his stride,
// a high crane on "five hundred steps"); a passer-by's sneakers thunder down across the canyon (shake + dust), he
// waves and shouts, tiny; the camera tilts up the giant leg into the sky ("nobody hears you"); the giant walks on;
// he lowers himself over the rim and the camera dips after him into the dark crack (hand-off to shots23: the frame is
// dark grey for the last frames, shots23 rises out of the shadow onto the golden dirt).
// Test composition WiAnt1 (full video length: shot 1, then black; the tags of the whole video; the voice).
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { You } from "../../cast";
import { Giant } from "../../world/giants";
import { Grit } from "../../world/rocks";
import { Ground } from "../../world/ground";
import { MacroLights, STREET_HDRI_ROT } from "../../world/lights";
import { MOODS, MOOD_BLOOM, moodGrade } from "../../world/moods";
import { ZONES } from "../../world/scale";
import { setThermal } from "../../world/thermal";
import { setClock, useCamRange } from "../../world/util";
import { PassShadow } from "../../world/wipes";
import { ANT } from "../../world/scale";
import { AntTags } from "./tags";
import { SEG, TOTAL } from "./timeline";
import { B, blurAt, CAM, focusAt, heroAt, nearAt, RIM, SH, shadowAt, STOMPS, TILT, youRot } from "./shots1_plan";
import { NearGiant, StompDust } from "./shots1_giant";

// keep the hero's walk and the rim spot free of big grit
const KEEP: [number, number, number][] = [
  ...Array.from({ length: 9 }, (_, i): [number, number, number] => [-0.17 * i, -1.45 * i, 1.0]),
  [RIM[0], RIM[2] + 0.4, 1.1],
];

/** the street at ant size (as world StreetZone, but with this shot's own passers-by, shadow box and haze) */
const Street1: React.FC<{ f: number }> = ({ f }) => {
  const k = SH.k(f);
  useCamRange(nearAt(f), SH.far);
  setClock(f, 0.3);
  setThermal(0);
  // a denser haze while the camera looks up the giant leg (the body fades into the sky)
  const haze = TILT.w(f);
  const m = haze > 0 ? { ...MOODS.street, fogNear: MOODS.street.fogNear * (1 - 0.8 * haze), fogFar: MOODS.street.fogFar * (1 - 0.85 * haze) } : MOODS.street;
  const sh = shadowAt(f);
  return (
    <>
      <MacroLights mood={m} target={sh.target} scale={k} shadowSize={sh.size} />
      <Ground kind="street" center={ZONES.street} sky={{ intensity: m.bgI, rot: STREET_HDRI_ROT }} />
      <Grit center={[0, 0, -8]} radius={44} count={2600} kind="street" seed={7} sizes={[0.035, 1.1]} power={3.2} crackBoost={0.5} keep={KEEP} />
      {/* passers-by far down the sidewalk, walking away */}
      <Giant frame={f} from={[-110, 0, -4600]} heading={0} look={1} phase={0.2} />
      <Giant frame={f} from={[190, 0, -6900]} heading={0} look={2} phase={0.6} speed={(1.15 * ANT) / 30} />
    </>
  );
};

const scene1: Shot["scene"] = ({ f }) => {
  const h = heroAt(f);
  return (
    <>
      <Street1 f={f} />
      <You pose={h.pose} t={h.t} expr={h.expr} look={h.look} position={h.pos} rotationY={youRot(h.yaw)} scale={h.k * (1.75 / 1.73)} />
      {f >= B.stomp - 20 ? <NearGiant f={f} /> : null}
      {f >= B.stomp - 1 ? <StompDust f={f} /> : null}
      {f >= B.end - 12 ? <PassShadow keys={CAM} at={B.end - 1} ahead={0.1} size={0.6} mood="street" color="#141414" /> : null}
    </>
  );
};

/** shot 1 table: one continuous shot tiling [0, SEG.crater) */
export function shots1Shots(): Shot[] {
  return [{
    id: "s1-street", from: 0, to: SEG.crater, look: "day", ink: true, cam: CAM, kicks: STOMPS,
    grade: moodGrade("street"), bloom: MOOD_BLOOM.street,
    dof: { blur: blurAt, focus: focusAt },
    scene: scene1,
  }];
}

// ---------------------------------------------------------------- test composition (full video length)
const SHOTS: Shot[] = [
  ...shots1Shots(),
  { id: "s1-rest", from: SEG.crater, to: TOTAL, cam: [{ f: SEG.crater, pos: [0, 1, 0], look: [0, 1, -1] }], ink: false, scene: () => null },
];
export const WI_ANT1_FRAMES = TOTAL;
export const WiAnt1: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={SHOTS} overlay={() => <AntTags />} />
    <Audio src={staticFile("audio/ant/voice.wav")} />
  </AbsoluteFill>
);
