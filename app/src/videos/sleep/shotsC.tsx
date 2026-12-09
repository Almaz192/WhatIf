// What If 05 "No Sleep": agent C's shots (videos/05-no-sleep/BUILD_BRIEF.md): s6-s9 and s11 in the family's house.
// shotsC_baby (s6), shotsC_night (s7-s9), shotsC_dawn (s11); helpers in shotsC_kit; the house in world/sleep/house*.
import type { Shot } from "../../engine/Stage";
import { shotsC6 } from "./shotsC_baby";
import { shotsC7, shotsC8, shotsC9 } from "./shotsC_night";
import { shotsC11 } from "./shotsC_dawn";

export const shotsC = (): Shot[] => [...shotsC6(), ...shotsC7(), ...shotsC8(), ...shotsC9(), ...shotsC11()];
