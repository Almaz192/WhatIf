// What If 18: the words on the picture (channel title style). DOM above the shots, absolute frames.
import React from "react";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import { CUT, W } from "./timeline";
import { Psst } from "./shots_street";
export const Hud: React.FC = () => {
  if (!useTitleFont()) return null;
  return (<>
    <Slam at={-8} until={CUT.s2 - 6} y={196} size={78} pal={PAL.white} rot={-3} text="WHAT IF YOU COULD" />
    <Slam at={-8} until={CUT.s2 - 6} y={276} size={150} pal={PAL.yellow} rot={-3} text="TALK TO" />
    <Slam at={W.animals1 - 1} until={CUT.s2 - 6} y={424} size={150} pal={PAL.yellow} rot={-3} text="ANIMALS?" />
    <Psst />
  </>);
};
