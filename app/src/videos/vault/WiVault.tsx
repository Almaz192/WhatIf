// What If 11 "Bank Vault" - the whole video: the shots + the voice (previews only) + captions + titles.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Shots, Shot } from "../../engine/Stage";
import { useSceneState } from "../../engine/assets";
import { vaultShots } from "./shots";
import { CUT, TOTAL, W } from "./timeline";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import CAPS from "../../../../videos/11-bank-vault/captions/captions.json";

export const WI_VAULT_FRAMES = TOTAL;
const SceneReset: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useSceneState(scene, "reset", () => ({ environment: null, environmentIntensity: 1, fog: null, background: null }));
  return null;
};
const MAIN: Shot[] = vaultShots().map((s) => ({ ...s, xfade: undefined, scene: (c: Parameters<Shot["scene"]>[0]) => <><SceneReset />{s.scene(c)}</> }));
MAIN.forEach((s, i) => { const prev = i ? MAIN[i - 1].to : 0; if (s.from !== prev || s.to <= s.from) throw new Error(`WiVault: shot ${s.id} [${s.from}, ${s.to}) does not follow ${prev}`); });
if (MAIN[MAIN.length - 1].to !== TOTAL) throw new Error("WiVault: the last shot does not end at TOTAL");

const FAMILY = "WiCaption";
let loaded: Promise<void> | null = null;
const loadFont = () => loaded ??= new FontFace(FAMILY, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" })
  .load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
type Groups = { groups: { text: string; f0: number; f1: number }[] };
const SHADOW = "5px 6px 9px rgba(0,0,0,0.95), 5px 6px 9px rgba(0,0,0,0.9), 6px 8px 16px rgba(0,0,0,0.8)";
// a title already shows these very words
const HIDE = ["twenty-seven pounds", "a million dollars", "Forty seconds", "Ten seconds", "You're a millionaire!", "Forty million dollars"];
const CAP0 = W.vaultEnd;                         // the first line is the title
export const WiVaultCaptions: React.FC = () => {
  const f = useCurrentFrame();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => { loadFont().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  if (!ready || f < CAP0) return null;
  const g = (CAPS as Groups).groups.find((x) => f >= x.f0 && f < x.f1);
  if (!g || HIDE.includes(g.text)) return null;
  const t = f - Math.max(g.f0, CAP0), pop = [0.9, 0.98, 1.04, 1.015][t] ?? 1, rise = [5, 2, 0, 0][t] ?? 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, top: 1470 - 72 * 0.62 + rise, textAlign: "center", whiteSpace: "nowrap",
        transform: `scale(${pop})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 72, lineHeight: 1.2, color: "#ffffff",
        WebkitTextStroke: "10px #000000", paintOrder: "stroke fill", textShadow: SHADOW,
      }}>{g.text}</div>
    </AbsoluteFill>
  );
};

const Titles: React.FC = () => {
  const ready = useTitleFont();
  if (!ready) return null;
  return (
    <>
      <Slam at={-8} until={CUT.s2 - 7} y={250} size={92} pal={PAL.white} rot={-3} text="WHAT IF YOU HAD" />
      <Slam at={W.sixty - 4} until={CUT.s2 - 7} y={365} size={132} pal={PAL.yellow} rot={-3} text="60 SECONDS" />
      <Slam at={W.bank - 8} until={CUT.s2 - 7} y={490} size={92} pal={PAL.white} rot={-3} text="IN A BANK VAULT?" />
      <Slam at={W.twenty7} until={CUT.s6b - 7} y={290} size={150} pal={PAL.yellow} rot={-3} text="27 LB" />
      <Slam at={W.million - 3} until={CUT.s7 - 7} y={270} size={132} pal={PAL.money} rot={-3} text="$1,000,000" />
      <Slam at={W.forty} until={CUT.s9 - 8} y={270} size={132} pal={PAL.yellow} rot={-3} text="40 SECONDS" />
      <Slam at={W.ten} until={CUT.s12b - 6} y={270} size={132} pal={PAL.red} rot={-3} text="10 SECONDS" />
      <Slam at={W.youre2} until={CUT.s16a - 7} y={280} size={122} pal={PAL.money} rot={-3} text="MILLIONAIRE!" />
      <Slam at={W.forty2} until={CUT.s18a - 8} y={280} size={124} pal={PAL.money} rot={-3} text="$40,000,000" />
    </>
  );
};
const Fade: React.FC = () => { const f = useCurrentFrame(); return f < TOTAL - 7 ? null : <AbsoluteFill style={{ background: "#000", opacity: Math.min(1, (f - (TOTAL - 7)) / 6) }} />; };
export const WiVault: React.FC<{ voice?: boolean; captions?: boolean; titles?: boolean }> = ({ voice = true, captions = true, titles = true }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shots shots={MAIN} />
    {titles ? <Titles /> : null}
    {captions ? <WiVaultCaptions /> : null}
    <Fade />
    {voice ? <Audio src={staticFile("audio/vault/voice.wav")} /> : null}
  </AbsoluteFill>
);
