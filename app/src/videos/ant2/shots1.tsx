// What If 01 "Ant" v2 — SEGMENT 1 [0, SEG.rain): the street (owner: this file + shots1_*.ts(x)).
// One continuous camera (beats in shots1_plan.ts): side-on by the curb next to the parked car he looks at his hands and
// shrinks 350x, the camera descending with him while a coin standing in the curb joint and a bottle cap swell; an ant
// of his size walks up and sniffs his hand ("ant?"); front-low with the coin as a wall ("five millimeters"); he walks
// along the joint while an ant column overtakes him and the shadows sweep round, then wipes his brow having gone half a
// coin ("seven hours"); a giant dog-walker (x350) steps up to the curb, her sneaker slams down beside him, he waves and
// shouts; tilt up her leg to her face (on her phone); her dog pricks its ears at his whistle-high voice, lowers its nose
// to him, he flinches; the leash tugs it away and the camera tilts up into the grey sky (hand-off to shots23).
// Test composition WiAnt2_1 (full video length: this segment, then black; the voice).
import React from "react";
import { AbsoluteFill, Audio, getInputProps, staticFile } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { You, Person, Ant, AntLine, Bee, Ladybug } from "../../cast";
import { Ground } from "../../world/ground";
import { MacroLights } from "../../world/lights";
import { MOOD_BLOOM, moodGrade } from "../../world/moods";
import { Grit } from "../../world/rocks";
import { StreetSet } from "../../world/street3d";
import { Litter, litterAround } from "../../world/props";
import { setThermal } from "../../world/thermal";
import { setClock, useCamRange, V3 } from "../../world/util";
import { yardHeight } from "../../world/terrain";
import { SEG, TOTAL } from "./timeline";
import {
  antAt, B, blurAt, CAP, camAt, COIN, COLUMN, COLUMN_S0, COLUMN_V, columnLead, dogAt, focusAt, GIANT_ON, H0, H1, heroAt, kAt, KICKS, moodAt,
  nearAt, shadowAt, walkerPlaced,
} from "./shots1_plan";
import { Phone, PoseDog, StandingCoin } from "./shots1_dog";
import { youHand } from "../../cast/You";

const HK = 1.75 / 1.73;
const CENTER: V3 = [-197, 0, 58];
/** litter around the spot: the cap (upside down: a pool), a leaf, seeds, crumbs; his walk and the ant paths kept clear */
const LITTER = litterAround(CENTER, 46, 23, {
  leaves: 3, seeds: 4, crumbs: 34, cap: CAP,
  keep: [[H0[0], H0[2], 4], [H1[0], H1[2], 4], [-195.7, 70, 3], [-196.7, 60, 2.2], [-196.7, 75, 2.2], [-196.7, 45, 2.2], [-194.8, 40, 5], [-92, 330, 40]],
});
/** grit: keep his walk, the ant's path, the column's path, the camera's low spots and the sneaker's landing clear */
const GRIT_KEEP: [number, number, number][] = [
  [H0[0], H0[2], 2.2], [H1[0], H1[2], 2.2], [-195.4, 59.3, 2.0], [-195.7, 66, 1.4], [-195.7, 71, 1.4], [-192.5, 68, 1.6],
  [-196.7, 30, 1.3], [-196.7, 40, 1.3], [-196.7, 50, 1.3], [-196.7, 60, 1.3], [-196.7, 70, 1.3], [-196.6, 20, 1.3],
  [-194.6, 36, 3.2], [-194.8, 42, 3.2], [-194.9, 48, 2.8], [-195.0, 52.5, 2.2],   // the dog shot looks over these at him
  [-192.6, 61.4, 1.6], [-193.2, 62.3, 1.6], [-199.5, 59.5, 2.5], [-200.2, 62, 2.5], [-150, 82, 36], [-190, 60, 2],
];

const Street: React.FC<{ f: number }> = ({ f }) => {
  const k = kAt(f);
  useCamRange(nearAt(f), 120000);
  setClock(f, 0.3);
  setThermal(0);
  const sh = shadowAt(f);
  return (
    <>
      <MacroLights mood={moodAt(f)} target={sh.target} scale={k} shadowSize={sh.size} />
      <Ground kind="street" center={CENTER} />
      <Grit center={[CENTER[0], 0, CENTER[2] - 4]} radius={44} count={2600} kind="street" seed={9} sizes={[0.035, 1.1]} power={3.2} crackBoost={0.5} keep={GRIT_KEEP} />
      <StreetSet />
      <Litter items={LITTER} />
      <StandingCoin at={COIN.at} yaw={COIN.yaw} lean={COIN.lean} sink={COIN.sink} />
    </>
  );
};

const Life: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  // a bee crossing high over the curb (the shrink and the walk), a ladybug on the curb top
  const bee = (f0: number, a: V3, b: V3, n: number) => {
    const u = (f - f0) / n;
    if (u < 0 || u > 1) return null;
    const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 1.5 * Math.sin(u * 9), a[2] + (b[2] - a[2]) * u];
    return <Bee t={t} position={p} rotationY={(Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI} />;
  };
  return (
    <>
      {bee(70, [-215, 9, 40], [-212, 11, 92], 75)}
      {bee(150, [-235, 12, 30], [-226, 8, 86], 80)}
      {f < 240 ? <Ladybug t={t} speed={0.5} position={[-209.5, yardHeight(-209.5, 66 - 0.015 * f), 66 - 0.015 * f]} rotationY={180} /> : null}
    </>
  );
};

const scene1: Shot["scene"] = ({ f }) => {
  const h = heroAt(f), a = antAt(f);
  const giant = f >= GIANT_ON;
  const w = giant ? walkerPlaced(f) : null;
  const dog = giant ? dogAt(f) : null;
  const leash = w ? (youHand(w, 1).toArray() as V3) : undefined;
  const phoneAt = w ? (youHand(w, -1, [0, -0.1, 0.03]).toArray() as V3) : undefined;
  const cs = columnLead(f);
  return (
    <>
      <Street f={f} />
      <You pose={h.pose} t={h.t} expr={h.expr} look={h.look} position={h.pos} rotationY={h.rotY} scale={h.k * HK} />
      {a.visible ? <Ant t={a.t} speed={a.speed} position={a.pos} rotationY={a.rotY} sniff={a.sniff} /> : null}
      {cs > -4 && cs < 120 ? <AntLine path={COLUMN} s={COLUMN_S0} t={f / 30} speed={COLUMN_V} count={6} spacing={2.7} /> : null}
      <Life f={f} />
      {w ? <Person who="walker" {...w} scale={350} /> : null}
      {w && phoneAt ? <Phone at={phoneAt} yaw={((w.rotationY + 10) * Math.PI) / 180} pitch={-0.9} K={w.scale} /> : null}
      {dog ? <PoseDog pose={dog} leashTo={leash} taut={dog.taut} /> : null}
    </>
  );
};

/** segment 1 table: one continuous shot tiling [0, SEG.rain) */
export function shots1(): Shot[] {
  return [{
    id: "s1-street", from: 0, to: SEG.rain, look: "day", ink: true, kicks: KICKS,
    cam: [{ f: 0, pos: (f) => camAt(f).pos, look: (f) => camAt(f).look, fov: (f) => camAt(f).fov }],
    grade: moodGrade("street"), bloom: MOOD_BLOOM.street,
    dof: { blur: blurAt, focus: focusAt },
    scene: scene1,
  }];
}
void B;

// ---------------------------------------------------------------- test composition (full video length)
const SHOTS: Shot[] = [
  ...shots1(),
  { id: "s1-rest", from: SEG.rain, to: TOTAL, cam: [{ f: SEG.rain, pos: [0, 1, 0], look: [0, 1, -1] }], ink: false, scene: () => null },
];
export const WI_ANT2_1_FRAMES = TOTAL;
/** debug (stills only): inputProps { cam: { pos, look, fov } } replaces the camera, e.g. a view from above */
const debugShots = (): Shot[] => {
  const c = (getInputProps() as { cam?: { pos: V3; look: V3; fov?: number; blur?: number } }).cam;
  if (!c) return SHOTS;
  return SHOTS.map((s) => ({ ...s, cam: [{ f: 0, pos: c.pos, look: c.look, fov: c.fov ?? 40 }], kicks: [], dof: { blur: c.blur ?? 0 } }));
};
export const WiAnt2_1: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={debugShots()} />
    <Audio src={staticFile("audio/ant/voice.wav")} />
  </AbsoluteFill>
);
