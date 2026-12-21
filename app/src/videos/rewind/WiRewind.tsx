// What If 14 "What If You Could Rewind Your Life?" - the whole video: the shots + the voice (previews only) + bar, titles, captions.
import React from "react";
import { AbsoluteFill, Audio, getInputProps, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { useCoplanarQA } from "../midnight/coplanarQA";
import { Backdrop } from "../../world/usb/kitB";
import { CUT, TOTAL } from "./timeline";
import { shotsA } from "./shotsA";
import { shotsB } from "./shotsB";
import { shotsM } from "./shotsM";
import { Captions, RewindBar, RewindEdge, Titles } from "./ui";

const SceneReset: React.FC = () => { const scene = useThree((s) => s.scene), camera = useThree((s) => s.camera); useCoplanarQA(scene, camera); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
/** a still with `cam` in the input props looks from there (scripts/rewStills.mjs frame:px,py,pz:lx,ly,lz:fov) */
const CAM = () => (getInputProps() as { cam?: Cam }).cam;
const KEYS = Object.keys(CUT).slice(0, -1) as (keyof typeof CUT)[], ALL = Object.keys(CUT) as (keyof typeof CUT)[];
/** the shots in order; a shot nobody has built yet is an empty blue-grey frame (never in a final: `missing` is checked before the render) */
const list = (): Shot[] => {
  const got = new Map([...shotsA(), ...shotsB(), ...shotsM()].map((s) => [s.id, s])), c = CAM();
  return KEYS.map((k, i) => {
    const from = CUT[k], to = CUT[ALL[i + 1]], s = got.get(k);
    if (s && (s.from !== from || s.to !== to)) throw new Error(`WiRewind: shot ${k} is [${s.from}, ${s.to}), the cut says [${from}, ${to})`);
    if (to - from < 30) throw new Error(`WiRewind: shot ${k} is only ${to - from} frames`);
    const b: Shot = s ?? { id: k, from, to, ink: false, look: "day", cam: [{ f: from, cut: true, pos: [0, 1, 3], look: [0, 1, 0], fov: 45 }], scene: () => <Backdrop color="#5a6b8c" /> };
    return { ...b, ...(c ? { cam: [{ f: from, cut: true, pos: c.pos, look: c.look, fov: c.fov ?? 45 }], dof: undefined } : {}), xfade: undefined, scene: (x: Parameters<Shot["scene"]>[0]) => <><SceneReset />{b.scene(x)}</> };
  });
};
const MAIN = list();
export const missing = KEYS.filter((k) => ![...shotsA(), ...shotsB(), ...shotsM()].some((s) => s.id === k));
export const WiRewind: React.FC<{ voice?: boolean; ui?: boolean }> = ({ voice = true, ui = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={MAIN} />
    {ui ? <><RewindEdge /><RewindBar /><Titles /><Captions /></> : null}
    {voice ? <Audio src={staticFile("audio/rewind/voice.wav")} /> : null}
  </AbsoluteFill>
);
