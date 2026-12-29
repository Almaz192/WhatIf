// What If 19 "Read by Touch": the whole video.
import { makeTouch } from "./makeTouch";
import { shots_home } from "./shots_home";
import { shots_table } from "./shots_table";
import { shots_man } from "./shots_man";
export { WI_TOUCH_FRAMES } from "./makeTouch";
export const WiTouch = makeTouch([...shots_home(), ...shots_table(), ...shots_man()]);
