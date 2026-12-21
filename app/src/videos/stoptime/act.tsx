// What If 15 "Stop Time": shared acting helpers. The generic ones (camera move, close-up framing, poses, free hands) come from What If 12 (videos/midnight/act.tsx, read-only).
import React from "react";
import * as THREE from "three";
import type { Shot, ShotCtx } from "../../engine/Stage";
import type { GradeParams } from "../../engine/grade";
import { GRADES, LookName } from "../../engine/looks";
import { You, YouSpec, youMats } from "../../cast/You";
import { HandC, HideHands } from "../../world/usb/handC";
import { Act, placed } from "../../world/death/actB";
import { FH, Grounded, handM, withHands } from "../../world/vault/extras";
import { sh as sh12 } from "../midnight/act";
import { flushed, HERO, vivid } from "./cast";
import { breath, fz, wf } from "./time";
export { D2R, HAND, handPose, mixPose, exprs, liveOn, lerp, lerp3, ss, clamp01, mtx, faceTo, u01, move, yawTo, toW, dirW, tt, scr, cu, hnd, FIST, POINT, SPLAY, STAND, runPose, hop, says, TAU, S } from "../midnight/act";
export type { Act, FH, V3, PoseDef, Ex } from "../midnight/act";
export { wf, fz, breath, isFrozen, PUFF } from "./time";

/** the frozen grade: the look's own curve, paler and colder (the hero is painted more vivid to stay in full colour) */
const frost = (l: LookName): GradeParams => { const g = GRADES[l]; return { ky: g.ky, sat: [g.sat[0] * 0.8, g.sat[1] * 0.84, g.sat[2] * 0.8], tintS: [g.tintS[0] + 0.026, g.tintS[1] - 0.01], tintM: [g.tintM[0] + 0.012, g.tintM[1] - 0.006], tintH: [g.tintH[0] + 0.004, g.tintH[1] - 0.002], vig: [g.vig[0] + 0.1, g.vig[1]] }; };
/** a shot (hard cuts, no world ink); the picture turns pale and cold by itself while time stands (time.ts) */
export const sh = (id: string, from: number, to: number, look: LookName, cam: Shot["cam"], scene: (c: ShotCtx) => React.ReactNode, o: Partial<Shot> = {}): Shot => sh12(id, from, to, look, cam, scene, { grade: (f: number) => ({ from: look, to: frost(look), t: fz(f) }), ...o });

/** a person with free hands (real fingers), puffed cheeks, a filled chest and contact shadows. ground = the floor height under him */
export const Man: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; seed?: number; ground?: number; cheeks?: number; chest?: number; shadow?: boolean; gain?: number }> = ({ s, a: a0, hands = [], seed = 8, ground = 0, cheeks = 0, chest = 0, shadow = true, gain = 1 }) => {
  const a = hands.length ? withHands(s, a0, hands) : a0, you = <You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain, tint: 0.25 }} cheeks={cheeks} chest={chest} />;
  const M = hands.length ? youMats(placed(s, a)) : null;
  return (<>
    {hands.length ? <HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}>{you}</HideHands> : you}
    {hands.map((h, i) => { const m = handM(h), e = new THREE.Vector3().setFromMatrixPosition(M![h.side > 0 ? "elL" : "elR"]), q = e.applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={s.skin} side={h.side} fore={[q.x, q.y, q.z]} gain={gain} tint={0.3} res={0.0015} />; })}
    {shadow ? <group position={[0, ground, 0]}><Grounded s={s} a={ground ? { ...a, position: [a.position[0], a.position[1] - ground, a.position[2]] } : a} /></group> : null}
  </>);
};
/** the hero at video frame f: cheeks, chest and vivid colours follow time.ts; red 0..1 = the air runs out. While he holds, use only the faces holdBreath / holdPanic / holdStrain / holdSmug (lips pressed). */
export const Hero: React.FC<{ f: number; a: Act; hands?: FH[]; ground?: number; red?: number; cheeks?: number; shadow?: boolean; gain?: number }> = ({ f, a, hands, ground, red = 0, cheeks, shadow, gain }) => { const b = breath(f); return <Man s={flushed(vivid(HERO, fz(f)), red)} a={a} hands={hands} ground={ground} cheeks={cheeks ?? b.cheeks} chest={b.chest} shadow={shadow} gain={gain} />; };
/** anybody else at WORLD frame w: stands perfectly still when time stands (no breathing, no blink) */
export const wt = (f: number) => 100 + wf(f) / 30;
