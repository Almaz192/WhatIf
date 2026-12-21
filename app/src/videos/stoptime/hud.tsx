// What If 15: the words on the picture: the title, the seconds he counts, the air that runs out. DOM above the shots, absolute frames.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import { CUT, W } from "./timeline";
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** the air bar: from..to, value v(f) 1..0 */
const AIR: { a: number; b: number; y: number; v: (f: number) => number }[] = [
  { a: CUT.s4, b: CUT.s5, y: 440, v: (f) => lerp(0.3, 0, ss(CUT.s4, W.thirty1 + 8, f)) },
  { a: CUT.s8 + 6, b: CUT.s9, y: 330, v: (f) => lerp(0.75, 0.0, (f - CUT.s8) / (CUT.s9 - 8 - CUT.s8)) },
  { a: CUT.s16, b: CUT.s18, y: 440, v: (f) => lerp(0.5, 0.03, (f - CUT.s16) / (CUT.s18 - CUT.s16)) },
  { a: CUT.s29, b: CUT.s30, y: 440, v: (f) => lerp(0.7, 0.36, (f - CUT.s29) / (CUT.s30 - CUT.s29)) },
];
const Air: React.FC = () => {
  const f = useCurrentFrame(), z = AIR.find((x) => f >= x.a && f < x.b);
  if (!z) return null;
  const v = Math.max(0, Math.min(1, z.v(f))), low = v < 0.26, w = 520, puls = low ? 1 + 0.03 * Math.sin(f / 2.4) : 1;
  return (<AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 540 - w / 2, top: z.y, width: w, height: 40, borderRadius: 22, background: "rgba(10,18,40,.82)", border: "6px solid #ffffff", boxShadow: "0 8px 14px rgba(0,0,0,.45)", overflow: "hidden", transform: `scale(${puls})` }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${v * 100}%`, background: low ? "linear-gradient(#ff7a5a,#e0261c)" : "linear-gradient(#a8ecff,#35b6f0)" }} />
    </div>
  </AbsoluteFill>);
};
const roll = (f: number, a: number, b: number, v0: number, v1: number) => Math.round(lerp(v0, v1, Math.min(1, Math.max(0, (f - a) / (b - a)))));
export const Hud: React.FC = () => {
  const f = useCurrentFrame(), ready = useTitleFont();
  if (!ready) return null;
  return (<>
    <Slam at={-8} until={CUT.s1b - 6} y={210} size={82} pal={PAL.white} rot={-3} text="WHAT IF YOU COULD" />
    <Slam at={-8} until={CUT.s1b - 6} y={300} size={178} pal={PAL.yellow} rot={-3} text="STOP TIME?" />
    {f >= CUT.s4 && f < W.thirty1 ? <Slam at={CUT.s4 - 8} until={W.thirty1} y={210} size={210} pal={PAL.white} rot={0} text={String(roll(f, CUT.s4, W.thirty1, 27, 31))} /> : null}
    <Slam at={W.thirty1} until={CUT.s5 - 6} y={210} size={210} pal={PAL.yellow} rot={0} text="32" />
    <Slam at={W.twenty1} until={W.thirty3 - 6} y={210} size={210} pal={PAL.yellow} rot={0} text="20" />
    <Slam at={W.thirty3} until={CUT.s18 - 6} y={210} size={210} pal={PAL.red} rot={0} text="30" />
    <Slam at={W.ten} until={W.twenty2 - 6} y={210} size={210} pal={PAL.yellow} rot={0} text="10" />
    <Slam at={W.twenty2} until={CUT.s30 - 6} y={210} size={210} pal={PAL.yellow} rot={0} text="20" />
    <Air />
  </>);
};
