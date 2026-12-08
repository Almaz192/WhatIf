// What If 01 "Ant", segment [SEG.monster, TOTAL): shot 4 THE MONSTER + shot 5 THE COLD + the SUBSCRIBE end card.
// Owner of this file (+ shots45_*.ts(x), endcard.tsx): the shots-4/5 builder. Every beat is a word (shots45_beats.ts);
// geometry, paths and cameras are in shots45_plan.ts, props / effects in shots45_fx.tsx.
//   s4-monster  out of the moss behind the hero, the light dims (a cloud) by the big flat stone, he stops (silence);
//               the camera glides to the dark gap: two antennae slide out and taste the air; legs come out pair by
//               pair; the camera pulls back as the whole bus-long centipede pours out (you tiny in front; the global
//               "CENTIPEDE = BUS" tag owns the top third); push on the fangs; it turns toward you, you sprint and dive
//               into the crack; the camera drops into the slot and the legs rush over like a train
//   s5-cold     time-lapse dissolve to sunset inside the slot; you climb out, sit by the crack hugging your knees,
//               shiver, frosty breath; night falls; thermal camera on "cold-blooded": the ant stays cold, you glow,
//               the glow drains while the camera slowly rises until you are a tiny dot; fade to dark on "Subscribe"
//   s5-end      endcard.tsx: a soft sunrise glow at the top and SUBSCRIBE in the channel-art letters, to the end
// Test composition: WiAnt45 (full TOTAL length, only this segment drawn). Stills tag "a45".
import React from "react";
import { AbsoluteFill } from "remotion";
import { Shots } from "../../engine/Stage";
import type { Shot } from "../../engine/Stage";
import { Centipede } from "../../cast";
import { MOODS, MOOD_BLOOM, MOOD_GRADES, MossCushion, PassMoss, blendMood } from "../../world";
import { TOTAL } from "./timeline";
import { B4, lerp, ramp } from "./shots45_beats";
import {
  CAM4, CAM5, CENTI_PATH, MOSS_AT, MOSS_START, SHOT5_FROM, XFADE5, antAt, antOn, blur4, blur5, camDist5, centiAntennae, centiHead, centiOn,
  centiReveal, centiS, centiSpeed, focus4, focus5, hero4, hero5, R,
} from "./shots45_plan";
import { BreathPuffs, Chockstone, ColdAnt, Hero45, SoftFill, heroMouth } from "./shots45_fx";
import type { Puff } from "./shots45_fx";
import { EndCard } from "./endcard";
import { Zone45 } from "./shots45_zone";

/** the cloud over the sun as he walks into the stone area ("the light darkens") */
const cloud = (f: number) => lerp(1, 0.62, ramp(f, B4.start + 4, B4.crawls + 6));
/** thermal switch ("cold-blooded"): the world palette ramps over a few frames, the hero swaps at TH */
export const TH = B4.cold - 3;
const thWorld = (f: number) => ramp(f, TH - 3, TH + 4);
const night = (f: number) => ramp(f, B4.because + 20, B4.ants + 12);
/** the hero's heat: hot on "but you do", then draining while the camera rises */
const heroHeat = (f: number) => lerp(0.95, 0.6, ramp(f, B4.doo + 8, B4.getYou));
const heroGlow = (f: number) => (0.85 + 0.3 * ramp(f, B4.butYou - 4, B4.doo) * (1 - ramp(f, B4.doo + 8, B4.shrew))) * lerp(1, 0.3, ramp(f, B4.smallest, B4.getYou));
const PUFFS: Puff[] = [
  { f0: B4.lose + 1, amount: 0.8 }, { f0: B4.fast - 10, amount: 1 }, { f0: B4.butYou + 4, amount: 1.2 },
  { f0: B4.shrew + 2, amount: 0.9 }, { f0: B4.thousand - 6, amount: 0.8 }, { f0: B4.monster - 4, amount: 0.7 },
];
export const END_FROM = B4.subscribe + 2;
const FADE0 = B4.subscribe - 8;

export function shots45Shots(): Shot[] {
  const s4: Shot = {
    id: "s4-monster", from: B4.start, to: SHOT5_FROM, look: "day", ink: false, cam: CAM4,
    grade: (f) => ({ from: MOOD_GRADES.shadow, to: { ...MOOD_GRADES.shadow, vig: [0.56, 0.26] as [number, number] }, t: ramp(f, B4.start, B4.crawls) }),
    bloom: MOOD_BLOOM.shadow,
    dof: { blur: blur4, focus: focus4 },
    scene: ({ f }) => {
      const h = hero4(f);
      const head = centiHead(f);
      return (
        <>
          <Zone45 mood="shadow" target={[(h.pos[0] + head[0]) / 2, h.pos[1], (h.pos[2] + head[2]) / 2]} keyScale={cloud(f)} />
          <SoftFill from={[R[0] + 10, R[1] + 30, R[2] - 60]} target={[R[0] + 2, R[1], R[2] + 20]} intensity={1.5 * (1 - 0.6 * ramp(f, B4.size, B4.hide))} />
          <Chockstone />
          <Hero45 s={h} />
          {centiOn(f) ? <Centipede path={CENTI_PATH} s={centiS(f)} t={f / 30} speed={centiSpeed(f)} reveal={centiReveal(f)} antennae={centiAntennae(f)} /> : null}
          {f < MOSS_AT + 24 ? <PassMoss keys={CAM4} at={MOSS_AT} mood="shadow" size={0.9} /> : null}
          {f < B4.start + 20 ? <MossCushion center={MOSS_START.center} radius={MOSS_START.radius} seed={45} mood="shadow" capsules={3} /> : null}
        </>
      );
    },
  };
  const s5: Shot = {
    id: "s5-cold", from: SHOT5_FROM, to: END_FROM, look: "night", ink: false, cam: CAM5, xfade: XFADE5,
    grade: (f) => (f < TH - 3 ? { from: MOOD_GRADES.dusk, to: MOOD_GRADES.night, t: night(f) } : { from: MOOD_GRADES.night, to: MOOD_GRADES.thermal, t: thWorld(f) }),
    bloom: (f) => lerp(MOOD_BLOOM.dusk, MOOD_BLOOM.thermal, thWorld(f)),
    dof: { blur: blur5, focus: focus5 },
    scene: ({ f }) => {
      const h = hero5(f);
      const hot = f >= TH;
      const a = antAt(f);
      return (
        <>
          <Zone45 mood={blendMood(blendMood(MOODS.dusk, MOODS.night, night(f)), MOODS.thermal, thWorld(f))} target={h.pos} lawn />
          <Chockstone />
          <Hero45 s={h} heat={hot ? heroHeat(f) : null} glow={heroGlow(f)} glowSize={Math.max(1.25, camDist5(f) * 0.055)} />
          {antOn(f) ? <ColdAnt thermal={hot} position={a.pos} rotationY={a.rotY} t={f / 30} speed={a.speed} headTurn={a.headTurn} antennae={0.8} /> : null}
          <BreathPuffs f={f} puffs={PUFFS} mouth={(ff) => heroMouth(hero5(ff))} thermal={hot} />
        </>
      );
    },
    overlay: ({ f }) => (
      <>
        {f >= TH - 1 && f < TH + 4 ? <AbsoluteFill style={{ background: "#dfe8ff", opacity: 0.32 * (1 - (f - TH + 1) / 5) }} /> : null}
        {f >= FADE0 ? <AbsoluteFill style={{ background: "#03050d", opacity: ramp(f, FADE0, END_FROM) }} /> : null}
      </>
    ),
  };
  const end: Shot = {
    id: "s5-end", from: END_FROM, to: TOTAL, look: "night", ink: false, cam: [{ f: END_FROM, pos: [0, 10, 10], look: [0, 0, 0] }],
    scene: () => null,
    overlay: ({ f }) => <EndCard f={f} from={END_FROM} sunrise={B4.sunrise} end={TOTAL} />,
  };
  return [s4, s5, end];
}

export const WI_ANT45_FRAMES = TOTAL;
const SHOTS45 = shots45Shots();
/** test composition: the whole video length, only shots 4-5 + the end card drawn (black before them) */
export const WiAnt45: React.FC = () => <Shots shots={SHOTS45} />;
