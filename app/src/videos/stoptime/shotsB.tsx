// What If 15 "Stop Time": agent B's shots: 4-6, 8, 20-27.
import type { Shot } from "../../engine/Stage";
import { afterShots } from "./shotsB_after";
import { aptShots } from "./shotsB_apt";
import { playShots } from "./shotsB_play";
export const shotsB = (): Shot[] => [...playShots(), ...afterShots(), ...aptShots()];
