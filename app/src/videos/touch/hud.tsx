// What If 19: the words on the picture (channel title style). DOM above the shots.
import React from "react";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import { CUT, W } from "./timeline";
export const Hud: React.FC = () => {
  if (!useTitleFont()) return null;
  const out = CUT.m1 - 6;
  return (<>
    <Slam at={-8} until={out} y={196} size={76} pal={PAL.white} rot={-3} text="WHAT IF YOU COULD" />
    <Slam at={-8} until={out} y={272} size={132} pal={PAL.yellow} rot={-3} text="READ ANY BOOK" />
    <Slam at={W.touching - 2} until={out} y={412} size={124} pal={PAL.white} rot={-3} text="BY TOUCH?" />
    <Slam at={W.truth - 1} until={CUT.c5 - 6} y={250} size={170} pal={PAL.money} rot={-3} text="TRUTH" />
    <Slam at={W.lie - 1} until={CUT.g1 - 6} y={250} size={200} pal={PAL.red} rot={-3} text="LIE" />
  </>);
};
