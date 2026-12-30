// What If 20: the words on the picture (channel title style). DOM above the shots.
import React from "react";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import { CUT, W } from "./timeline";
export const Hud: React.FC = () => {
  if (!useTitleFont()) return null;
  const out = CUT.h2 - 4;
  return (<>
    <Slam at={-8} until={out} y={196} size={76} pal={PAL.white} rot={-3} text="WHAT IF YOU COULD" />
    <Slam at={W.copy1 - 3} until={out} y={272} size={190} pal={PAL.yellow} rot={-3} text="COPY" />
    <Slam at={W.yourself - 2} until={out} y={452} size={132} pal={PAL.white} rot={-3} text="YOURSELF?" />
  </>);
};
