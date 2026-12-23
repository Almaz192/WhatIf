// What If 17 "Un-rob a Bank": the whole video.
import { makeUnrob } from "./makeUnrob";
import { shots_home } from "./shots_home";
import { shots_night } from "./shots_night";
import { shots_vault } from "./shots_vault";
import { shots_fight } from "./shots_fight";
import { shots_end } from "./shots_end";
export { WI_UNROB_FRAMES } from "./makeUnrob";
export const WiUnrob = makeUnrob([...shots_home(), ...shots_night(), ...shots_vault(), ...shots_fight(), ...shots_end()]);
