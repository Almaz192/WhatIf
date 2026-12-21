// What If 14: shots of agent B: 3-7, 9-15, 18-22, 26.
import type { Shot } from "./act";
import { homeShots } from "../../world/rewind/b-home";
import { partyShots } from "../../world/rewind/b-partyShots";
export const shotsB = (): Shot[] => [...homeShots, ...partyShots];
