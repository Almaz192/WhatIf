// What If 17: the words on the picture (channel title style). DOM above the shots, absolute frames.
import React from "react";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import { CUT, W } from "./timeline";
export const Hud: React.FC = () => {
  if (!useTitleFont()) return null;
  return (<>
    <Slam at={-8} until={CUT.s2 - 6} y={196} size={80} pal={PAL.white} rot={-3} text="WHAT IF YOU HAD TO" />
    <Slam at={-8} until={CUT.s2 - 6} y={278} size={196} pal={PAL.yellow} rot={-3} text="UN-ROB" />
    <Slam at={-8} until={CUT.s2 - 6} y={468} size={104} pal={PAL.white} rot={-3} text="A BANK?" />
    <Slam at={W.ten - 1} until={CUT.s3 - 6} y={240} size={148} pal={PAL.money} rot={-3} text="$10,000,000" />
    <Slam at={W.three1 - 1} until={CUT.s8b - 6} y={240} size={190} pal={PAL.yellow} rot={-3} text="3:00 AM" />
    <Slam at={W.ten2 - 1} until={CUT.s22 - 8} y={236} size={106} pal={PAL.yellow} rot={-3} text="10 MINUTES LATER" />
  </>);
};
