// What If 16 "Everything you said came true": the whole video (the parts are put together in makeSay.tsx).
import { shotsWindow } from "./shots_window";
import { shotsOut } from "./shots_out";
import { shotsRoom } from "./shots_room";
import { shotsHorse } from "./shots_horse";
import { shotsMom } from "./shots_mom";
import { makeSay, WI_SAY_FRAMES } from "./makeSay";
export { WI_SAY_FRAMES };
export const WiSay = makeSay([...shotsWindow(), ...shotsOut(), ...shotsRoom(), ...shotsHorse(), ...shotsMom()]);
