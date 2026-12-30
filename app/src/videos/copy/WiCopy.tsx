// What If 20 "Copy Yourself": the whole video.
import { makeCopy } from "./makeCopy";
import { shots_home } from "./shots_home";
import { shots_jobs } from "./shots_jobs";
import { shots_rob } from "./shots_rob";
import { shots_table } from "./shots_table";
import { shots_seven } from "./shots_seven";
export { WI_COPY_FRAMES } from "./makeCopy";
export const WiCopy = makeCopy([...shots_home(), ...shots_jobs(), ...shots_rob(), ...shots_table(), ...shots_seven()]);
