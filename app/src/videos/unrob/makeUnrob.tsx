// What If 17 "Un-rob a Bank": shots + captions + titles + the voice (previews only). makeUnrob(shots) so that every agent can bundle only his own shots.
import { useTownMats } from "../../world/ten/townKit";
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { useCoplanarQA } from "../midnight/coplanarQA";
import { CUT, TOTAL } from "./timeline";
import { Hud } from "./hud";
import CAPS from "../../../../videos/17-unrob-bank/captions/captions.json";

export const WI_UNROB_FRAMES = TOTAL;
export const SceneReset: React.FC = () => { const scene = useThree((s) => s.scene), camera = useThree((s) => s.camera); useCoplanarQA(scene, camera); useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null })); return null; };
/** gaps (shots that are not built yet) show a plain colour */
const fillGaps = (raw: Shot[]): Shot[] => {
  const MAIN: Shot[] = []; let p = 0;
  for (const s of [...[...raw].sort((a, b) => a.from - b.from), { from: TOTAL, to: TOTAL } as Shot]) {
    if (s.from > p) MAIN.push({ id: `gap${p}`, from: p, to: s.from, look: "day", ink: false, cam: [{ f: p, pos: [0, 1, 5], look: [0, 1, 0], fov: 40 }], scene: () => null });
    if (s.from < p) throw new Error(`WiUnrob: shot ${s.id} [${s.from}, ${s.to}) overlaps ${p}`);
    if (s.to > s.from) MAIN.push({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> });
    p = Math.max(p, s.to);
  }
  return MAIN;
};
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
const CAP0 = CUT.s2;                        // the hook line is the title
export const UnrobCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < CAP0) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g) return null;
  const t = f - Math.max(g.f0, CAP0), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1470 - 72 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap", transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff", WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW }}>{g.text}</div>
    </AbsoluteFill>
  );
};
export type UnrobProps = { voice?: boolean; captions?: boolean; titles?: boolean; cam?: { pos: [number, number, number]; look: [number, number, number]; fov?: number } };
export const makeUnrob = (raw: Shot[]): React.FC<UnrobProps> => {
  const MAIN = fillGaps(raw);
  /** Grandma's kitchen (textures, fonts) loads with the very first frame of a browser tab: loaded on its own cut, its first frame came out without the kitchen */
  const Warm: React.FC = () => { useTownMats(); return null; };
  const Film: React.FC<UnrobProps> = ({ voice = true, captions = true, titles = true, cam }) => (
    <AbsoluteFill style={{ background: "#000" }}>
      <Warm />
      <Shots shots={cam ? MAIN.map((s) => ({ ...s, dof: undefined, cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 45 }] })) : MAIN} />
      {titles ? <Hud /> : null}
      {captions ? <UnrobCaptions /> : null}
      {voice ? <Audio src={staticFile("audio/unrob/voice.wav")} /> : null}
    </AbsoluteFill>
  );
  return Film;
};
