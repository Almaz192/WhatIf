// What If 01 "Ant" v2, segment 4 [SEG.monster, SEG.cold): the centipede + hiding under the pebble.
// Owner of this file (+ shots4_plan.ts, shots4_fx.tsx): the segment-4 builder. Beats, paths, the hero and the cameras
// are in shots4_plan.ts (every beat is a word), the location and effects in shots4_fx.tsx.
//   s4a  [start, A_END)  out of a dew drop: the hero by the pebble, the big stone far behind him; two antennae probe
//                        out of its dark gap ("crawls out from under a rock"), he freezes, gasps; crash zoom into the gap
//   s4b  [A_END, end)    from behind a dark boulder (cut through darkness): side-on legs pair after pair ("thirty
//                        legs") -> across the "street": it flows past him like a bus, dust in the wind ("long as a bus")
//                        -> it bolts, the camera swings after it, gone in a blink, dust ("500 km/h") -> glide to the
//                        pebble while he spins round -> it is back right behind him: head and fangs, his terrified
//                        face ("centipede") -> it turns to him, antennae feeling ("hunts your size") -> he crawls into
//                        the pebble toward us, we back in under the stone -> legs rush past outside like a train ->
//                        gone, he exhales -> push toward the bright warm opening (hand-off: warm glare, last ~6 f)
// Test composition: WiAnt2_4 (full TOTAL length, only this segment drawn). Stills: videos/01-ant/stills/v2s4_<frame>.png
import React from "react";
import { AbsoluteFill } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { AntLine, Bee, Centipede, pathAt } from "../../cast";
import { MOOD_BLOOM, MOOD_GRADES } from "../../world";
import { TOTAL } from "./timeline";
import {
  A_END, ANTS_A, B, BEE_B, CAM_A, CAM_A_KEYS, CAM_B_KEYS, EXHALE, GAP_EXIT, HA, HS, H1, PATH1, PATH2, BOLT0, K2, antennaeAmp, blurA, blurB,
  centiS1, centiS2, centiSA, focusA, focusB, gait, hero4, mix3, p1On, p2On, pl, ramp, revealA, trackAt, up3,
} from "./shots4_plan";
import { Boulder, Drop, Dust, Hero4, WarmFill, Zone4 } from "./shots4_fx";

const warm = (f: number) => ramp(f, B.end - 18, B.end - 3);
const GLARE0 = B.end - 10;

export function shots4(): Shot[] {
  const sA: Shot = {
    id: "s4a", from: B.start, to: A_END, look: "day", ink: false, cam: CAM_A_KEYS,
    grade: MOOD_GRADES.shadow, bloom: MOOD_BLOOM.shadow,
    dof: { blur: blurA, focus: focusA },
    scene: ({ f }) => (
      <>
        <Zone4 target={mix3(HA, GAP_EXIT, 0.45)} />
        <Drop />
        <WarmFill from={up3(CAM_A, 8)} target={GAP_EXIT} intensity={1.6} color="#ffe8d0" />
        <Hero4 s={hero4(f)} />
        {f >= B.crawls - 24 ? <Centipede path={PATH1.pts} s={centiSA(f)} t={f / 30} speed={gait(centiSA, f)} reveal={revealA(f)} antennae={antennaeAmp(f)} /> : null}
        <AntLine path={ANTS_A} s={6} t={(f - B.start) / 30} speed={1.7} count={5} spacing={2.7} />
      </>
    ),
  };
  const sB: Shot = {
    id: "s4b", from: A_END, to: B.end, look: "day", ink: false, cam: CAM_B_KEYS,
    grade: (f) => ({ from: MOOD_GRADES.shadow, to: MOOD_GRADES.dusk, t: warm(f) }),
    bloom: (f) => MOOD_BLOOM.shadow + 0.9 * warm(f),
    dof: { blur: blurB, focus: focusB },
    scene: ({ f }) => {
      const h = hero4(f);
      const c1 = p1On(f) ? trackAt(PATH1, centiS1(f)).p : null;
      const target = c1 && f < BOLT0 + 6 ? mix3(h.pos, c1, 0.5) : f < B.hour ? h.pos : mix3(H1, pl(-4.4, -16), 0.3);
      const bee = f > B.car - 10 && f < B.hour + 30 ? pathAt(BEE_B, (f - B.car + 10) * 0.62) : null;
      return (
        <>
          <Zone4 target={target} />
          {f < A_END + 40 ? <Boulder /> : null}
          <Hero4 s={h} />
          {p1On(f) ? <Centipede path={PATH1.pts} s={centiS1(f)} t={f / 30} speed={gait(centiS1, f)} antennae={1.0} /> : null}
          {p2On(f) ? <Centipede path={PATH2.pts} s={centiS2(f)} t={f / 30} speed={gait(centiS2, f)} antennae={antennaeAmp(f)} /> : null}
          {bee ? <Bee position={bee.p.toArray() as [number, number, number]} rotationY={bee.yaw} t={f / 30} /> : null}
          <Dust f={f} />
          <WarmFill from={up3(pl(0.6, -30), 6)} target={up3(HS, 0.5)} intensity={2.4 * ramp(f, EXHALE, B.end - 2)} />
        </>
      );
    },
    overlay: ({ f }) => (f >= GLARE0 ? <Glare u={ramp(f, GLARE0, B.end - 5)} /> : null),
  };
  return [sA, sB];
}

/** the warm glare of the opening filling the frame (hand-off to the sunset segment) */
const Glare: React.FC<{ u: number }> = ({ u }) => (
  <AbsoluteFill style={{
    opacity: u,
    background: `radial-gradient(ellipse ${lerpPct(30, 160, u)}% ${lerpPct(22, 140, u)}% at 52% 56%, #fff4dc 0%, #ffc27c ${lerpPct(30, 45, u)}%, #f08a3c ${lerpPct(65, 80, u)}%, rgba(214,104,40,${(0.2 + 0.8 * u).toFixed(3)}) 100%)`,
  }} />
);
const lerpPct = (a: number, b: number, u: number) => (a + (b - a) * u).toFixed(1);

export const WI_ANT2_4_FRAMES = TOTAL;
const SHOTS4 = shots4();
/** test composition: the whole video length, only segment 4 drawn (black elsewhere) */
export const WiAnt2_4: React.FC = () => <Shots shots={SHOTS4} />;
void K2; void BOLT0;
