// What If 05 "No Sleep": agent B's shots (videos/05-no-sleep/BUILD_BRIEF.md): s3 nights montage (shotsB_nights.tsx),
// s4 diner (shotsB_diner.tsx), s5 wedding (shotsB_wedding.tsx). Hard cuts only.
import type { Shot } from "../../engine/Stage";
import { shotsB3 } from "./shotsB_nights";
import { shotsB4 } from "./shotsB_diner";
import { shotsB5 } from "./shotsB_wedding";

export const shotsB = (): Shot[] => [...shotsB3(), ...shotsB4(), ...shotsB5()];
