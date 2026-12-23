// What If 16: the words on the picture. DOM above the shots, absolute frames.
import React from "react";
import { PAL, Slam, useTitleFont } from "../tenmil/titles";
import { CUT, W } from "./timeline";
export const Titles: React.FC = () => {
  if (!useTitleFont()) return null;
  return (<>
    <Slam at={-8} until={CUT.s2 - 6} y={196} size={82} pal={PAL.white} rot={-3} text="WHAT IF" />
    <Slam at={-8} until={CUT.s2 - 6} y={284} size={82} pal={PAL.white} rot={-3} text="EVERYTHING YOU SAID" />
    <Slam at={W.true1 - 8} until={CUT.s2 - 6} y={376} size={150} pal={PAL.yellow} rot={-3} text="CAME TRUE?" />
    <Slam at={W.boom} until={CUT.s9 - 6} y={230} size={168} pal={PAL.money} rot={-3} text="$1,000,000" />
    <Slam at={W.are} until={CUT.s10 - 6} y={230} size={200} pal={PAL.yellow} rot={-3} text={"6'5\""} />
  </>);
};
