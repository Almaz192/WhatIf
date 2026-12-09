// What If 05 "No Sleep": agent E's shots (videos/05-no-sleep/BUILD_BRIEF.md), the old couple's bedroom (world/sleep/oldRoom.tsx):
//   s12  [SEG.s12, SEG.s13)  "At seventy, your wife falls asleep holding your hand. 'See you tomorrow.'"
//     E12a  night, the bedside lamp: she lies on the pillow under the patchwork quilt, he sits in the chair beside her,
//           her hand in his; her lids grow heavy on "asleep" (slow push-in from the foot, from the side he is not on)
//     E12b  close on the two hands and her face: she whispers "See you tomorrow" (lips move from "see"), then closes her
//           eyes with a soft smile; her hand stays in his; his hand strokes the back of hers, a hair, slowly
//   s13  [SEG.s13, SEG.s14)  "All those nights add up to twenty-three extra years... alone, waiting for morning."
//     E13a  her side of the bed, made and empty (the lamp still glowing), then the chair with her cardigan over its back
//           (one slow glide; "+23 YEARS" sits above); quiet, never anything else
//     E13b  he sits alone at the window in the dark, the streetlight on his face, waiting for morning (slow push-in)
// Hard cuts only. Every move is one smooth glide (no shake, nothing attached to a body). The couple's faces use the new
// expressions (tender, relieved, wistful) and switch only on a blink (half-lidded on the whisper).
import React from "react";
import type { Shot } from "../../engine/Stage";
import { LookRig } from "../../engine/rig";
import { You, youHead } from "../../cast/You";
import { Person } from "../../cast/people";
import type { ExprName } from "../../cast/face";
import { OldRoom, OLD, Cardigan, Quilt, quiltTopAt } from "../../world/sleep/oldRoom";
import { OldView } from "../../world/sleep/oldView";
import { WIFE_AT, HE_AT, HE_YAW, AR_AT, AR_YAW, lyingPose, sitPose, windowPose, holdArm, toWorld } from "../../world/sleep/oldPoses";
import type { PP } from "../../world/sleep/oldPoses";
import { heroAt, wifeAt, castScale, HERO_SEED, WIFE_SEED } from "./cast";
import { SEG, W } from "./timeline";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export const E = {
  s12: SEG.s12, s13: SEG.s13, s14: SEG.s14,
  /** E12a -> E12b: the close-up is there for "your hand" */
  cut12: W.holding + 2,
  /** E13a -> E13b: on "alone" */
  cut13: W.alone,
};

/** his cardigan's shirt panel (top2) is a flat plate that read as a white blade on his chest when he leans: same colour as the cardigan */
const HE = { ...heroAt(3), top2: "#b89a62" };
/** in bed she wears pyjama trousers instead of the nightgown skirt (a flared skirt would pierce the quilt); same face, hair, build */
const SHE = { ...wifeAt(3, { cardigan: false }), bottom: "jeans" as const, jeans: "#efe6d8" };
const HE_K = castScale(HE), SHE_K = castScale(SHE);

// ---------------------------------------------------------------- the action (a function of the frame)
/** her face: warm and open, lids heavy on "asleep", the whisper "see you tomorrow" (half-lidded, lips moving), shut + smile */
function wifeFace(f: number): { expr: ExprName; blink: number } {
  if (f < E.cut12) return { expr: "tender", blink: f < W.asleep2 + 2 ? 0 : 0.5 };
  // E12b: a small tender half-smile; the lips barely move on "see you tomorrow"; the eyes close on a blink and the smile stays
  const closed = f >= W.tomorrow4 + 4;
  if (!closed && f >= W.see2 - 1 && f < W.tomorrow4 + 3) return { expr: Math.floor((f - W.see2 + 1) / 4) % 2 === 0 ? "tired" : "smirk", blink: 0.5 };
  return { expr: "smirk", blink: closed ? 1 : 0.5 };
}
function wifeBase(f: number): PP {
  const yaw = lerp(16, 6, ss(W.see2, W.tomorrow4 + 10, f));
  return { spec: SHE, pose: lyingPose(), t: f / 30, position: WIFE_AT, rotationY: 0, scale: SHE_K, look: [yaw, 0, 0], breathe: true };
}
const HAND_FD_W: V3 = [0.28, 0, 0.96];
/** her left hand lies on the quilt near the bed's edge; his right hand covers it (palm over the back of her hand) */
function handsAt(f: number) {
  const base = wifeBase(f);
  const cw: V3 = [0.525, 0, -1.5];
  cw[1] = quiltTopAt(cw[0], cw[2], base) + 0.024 + 0.004;
  const she = holdArm(base, 1, cw, HAND_FD_W, [0, -1, 0], [0.8, 0.1, -0.2]);
  // his stroke: his hand slides a hair along hers, slowly (period ~3.4 s), staying pressed on top
  const stroke = 0.006 * Math.sin((f / 30) * 1.85);
  const cm: V3 = [cw[0] - 0.012 + stroke * 0.5, cw[1] + 0.056, cw[2] - 0.004 + stroke];
  const cr: V3 = [0.17, 0, -1.36];
  cr[1] = quiltTopAt(cr[0], cr[2], base) + 0.028;
  const sheR = holdArm(base, -1, cr, [0.12, 0, 0.99], [0, -1, 0], [-0.8, 0.2, 0.0]);
  return { base, she, sheR, cw, cm };
}
function heBase(f: number): PP {
  const lean = 1 + 0.15 * Math.sin((f / 30) * 1.05);
  return { spec: HE, pose: sitPose(1, lean), t: f / 30, position: HE_AT, rotationY: HE_YAW, scale: HE_K, look: [-14, 6, 0], breathe: true };
}
function wifeProps(f: number) {
  const h = handsAt(f), face = wifeFace(f);
  return { ...h.base, scale: 1, reachL: h.she, reachR: h.sheR, expr: face.expr, blink: face.blink };
}
function heProps(f: number) {
  const h = handsAt(f), base = heBase(f);
  const hold = holdArm(base, -1, h.cm, [-0.9, -0.22, 0.34], [0.12, -1, 0.0], [-0.55, 0.0, 0.1]);
  const a = (HE_YAW * Math.PI) / 180;
  const lapC = toWorld(base, [0.12, 0.652, 0.22]);
  const lap = holdArm(base, 1, lapC, [Math.sin(a), 0, Math.cos(a)], [0, -1, 0], [0.7, 0.2, -0.3]);
  return { ...base, reachR: hold, reachL: lap, expr: "tender" as ExprName };
}

// ---------------------------------------------------------------- the scenes
const KEY: V3 = [-0.55, 0.62, 0.56];
const Bedside: React.FC<{ f: number; target: V3 }> = ({ f, target }) => {
  const w = wifeProps(f), he = heProps(f);
  return (
    <>
      <LookRig look="interior" background={false} sunWorld={KEY} target={target} shadowSize={3.2} keyColor="#ffd9aa" keyI={1.0}
        sky="#4a5a88" ground="#3a2c24" fillI={0.5} />
      <OldRoom lamp={1} moon={1} />
      <OldView />
      <Cardigan />
      <Quilt body={wifeBase(f)} top={-1.55} />
      <Person spec={SHE} seed={WIFE_SEED} {...w} />
      <You spec={HE} seed={HERO_SEED} {...he} scale={1} />
    </>
  );
};
/** the empty room: nobody in the bed, the lamp still on (her side), the cardigan on the chair */
const Empty: React.FC<{ target: V3; lamp: number }> = ({ target, lamp }) => (
  <>
    <LookRig look="interior" background={false} sunWorld={KEY} target={target} shadowSize={3.2} keyColor="#ffcf96" keyI={0.8 * lamp + 0.18}
      sky="#44527e" ground="#33281e" fillI={0.45} />
    <OldRoom lamp={lamp} moon={1} />
    <OldView />
    <Cardigan />
    <Quilt body={null} top={-1.74} />
  </>
);
const AtWindow: React.FC<{ f: number; target: V3 }> = ({ f, target }) => {
  // in the armchair, turned a little toward the room, the head turned toward the street and the camera (3/4); both forearms on the armrests
  const base: PP = { spec: HE, pose: windowPose(), t: f / 30, position: AR_AT, rotationY: AR_YAW, scale: HE_K, look: [28, 6, 0], breathe: true };
  const th = OLD.arm.yaw, c = Math.cos(th), s = Math.sin(th);
  const rest = (lz: number): V3 => [OLD.arm.x + -0.1 * c + lz * s, 0.66 + 0.028, OLD.arm.z + 0.1 * s + lz * c];
  const fd: V3 = [-c, 0, s];
  const handL = holdArm(base, 1, rest(0.31), fd, [0, -1, 0], [0.9, 0.0, -0.4]);
  const handR = holdArm(base, -1, rest(-0.31), fd, [0, -1, 0], [-0.9, 0.0, -0.4]);
  return (
    <>
      <LookRig look="interior" background={false} sunWorld={[-0.8, 0.3, 0.5]} target={target} shadowSize={3.2} keyColor="#ffb870" keyI={0.8}
        sky="#6a7aa8" ground="#4a4048" fillI={0.8} />
      <OldRoom lamp={0} moon={1.2} />
      <OldView />
      <Cardigan />
      <Quilt body={null} top={-1.74} />
      <You spec={HE} seed={HERO_SEED} {...base} scale={1} reachL={handL} reachR={handR} expr="tired" />
    </>
  );
};

// ---------------------------------------------------------------- the shots
const wifeHead = (f: number): V3 => { const v = youHead({ ...wifeBase(f), scale: SHE_K }); return [v.x, v.y, v.z]; };

export const shotsE = (): Shot[] => {
  const a: Shot = {
    id: "E12a-bedside", from: E.s12, to: E.cut12, look: "interior", ink: false, bloom: 0.6, grade: "night",
    cam: [
      { f: E.s12, pos: [-1.5, 1.55, 0.35], look: [0.55, 0.82, -1.55], fov: 40 },
      { f: E.s12 + 4, dur: E.cut12 - E.s12, pos: [-1.1, 1.42, -0.15], look: [0.58, 0.8, -1.5], fov: 38 },
    ],
    dof: { blur: 7, focus: (f) => mix(wifeHead(f), [0.58, 0.7, -1.45], 0.5) },
    scene: ({ f }) => <Bedside f={f} target={[0.6, 0.7, -1.5]} />,
  };
  const b: Shot = {
    id: "E12b-hands", from: E.cut12, to: E.s13, look: "interior", ink: false, bloom: 0.6, grade: "night",
    cam: [
      { f: E.cut12, cut: true, pos: [0.37, 1.45, 0.3], look: [0.37, 0.8, -1.7], fov: 34 },
      { f: E.cut12 + 6, dur: E.s13 - E.cut12, pos: [0.38, 1.35, 0.05], look: [0.38, 0.82, -1.68], fov: 31 },
    ],
    dof: { blur: 6, focus: (f) => mix([0.6, 0.66, -1.52], wifeHead(f), ss(W.see2 - 10, W.see2 - 2, f)) },
    scene: ({ f }) => <Bedside f={f} target={[0.55, 0.7, -1.5]} />,
  };
  const c: Shot = {
    id: "E13a-empty-bed", from: E.s13, to: E.cut13, look: "interior", ink: false, bloom: 0.6, grade: "night",
    cam: [
      { f: E.s13, pos: [-0.6, 1.5, 1.0], look: [0.6, 0.86, -1.7], fov: 44 },
      { f: E.s13 + 3, dur: E.cut13 - E.s13 - 3, pos: [0.0, 1.4, 0.6], look: [0.88, 0.86, -1.62], fov: 42 },
    ],
    dof: { blur: 6, focus: (f) => mix([0.3, 0.7, -1.9], [1.25, 0.85, -1.4], ss(E.s13 + 20, E.cut13 - 15, f)) },
    scene: () => <Empty target={[0.6, 0.7, -1.5]} lamp={1} />,
  };
  const d: Shot = {
    id: "E13b-window", from: E.cut13, to: E.s14, look: "interior", ink: false, bloom: 0.7, grade: "night",
    cam: [
      { f: E.cut13, cut: true, pos: [-1.0, 1.25, 2.2], look: [-1.9, 1.2, -1.0], fov: 40, push: 0.12 },
    ],
    dof: { blur: 8, focus: () => [AR_AT[0], 1.1, AR_AT[2]] },
    scene: ({ f }) => <AtWindow f={f} target={[-1.6, 0.9, -0.8]} />,
  };
  return [a, b, c, d];
};
