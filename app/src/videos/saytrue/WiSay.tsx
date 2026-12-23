// What If 16 "Everything you said came true": the whole video: the shots + the voice (previews only) + captions + the words on the picture.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Shots, Shot } from "../../engine/Stage";
import { SceneReset } from "../stoptime/WiStop";
import { shotsWindow } from "./shots_window";
import { shotsOut } from "./shots_out";
import { shotsRoom } from "./shots_room";
import { shotsHorse } from "./shots_horse";
import { shotsMom } from "./shots_mom";
import { CUT, TOTAL } from "./timeline";
import { Titles } from "./titles";
import CAPS from "../../../../videos/16-words-come-true/captions/captions.json";
export const WI_SAY_FRAMES = TOTAL;
const RAW: Shot[] = [...shotsWindow(), ...shotsOut(), ...shotsRoom(), ...shotsHorse(), ...shotsMom()].sort((a, b) => a.from - b.from);
/** gaps (shots that are not built yet) show a plain colour */
const MAIN: Shot[] = [];
{ let p = 0; for (const s of [...RAW, { from: TOTAL, to: TOTAL } as Shot]) {
  if (s.from > p) MAIN.push({ id: `gap${p}`, from: p, to: s.from, look: "day", ink: false, cam: [{ f: p, pos: [0, 1, 5], look: [0, 1, 0], fov: 40 }], scene: () => null });
  if (s.from < p) throw new Error(`WiSay: shot ${s.id} [${s.from}, ${s.to}) overlaps ${p}`);
  if (s.to > s.from) MAIN.push({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> });
  p = Math.max(p, s.to); } }
if (MAIN[MAIN.length - 1].to !== TOTAL) throw new Error("WiSay: the last shot does not end at TOTAL");
const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" }).load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
const CAP0 = CUT.s2;                         // the hook phrase is the title
const SayCaptions: React.FC = () => {
  const f = useCurrentFrame(), [ready, setReady] = useState(false), [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < CAP0) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g) return null;
  const t = f - Math.max(g.f0, CAP0), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (<AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1470 - 72 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap", transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff", WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW }}>{g.text}</div>
  </AbsoluteFill>);
};
export const WiSay: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean; cam?: { pos: [number, number, number]; look: [number, number, number]; fov?: number } }> = ({ voice = true, captions = true, titles = true, cam }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={cam ? MAIN.map((s) => ({ ...s, dof: undefined, cam: [{ f: s.from, cut: true, pos: cam.pos, look: cam.look, fov: cam.fov ?? 45 }] })) : MAIN} />
    {titles ? <Titles /> : null}
    {captions ? <SayCaptions /> : null}
    {voice ? <Audio src={staticFile("audio/saytrue/voice.wav")} /> : null}
  </AbsoluteFill>
);
