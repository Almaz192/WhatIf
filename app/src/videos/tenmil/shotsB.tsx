// What If 04 "Ten Million": agent B's shots: s2 + the s3 mirror (shotsB_motel.tsx), then the v4 ending at the gas station:
// the rest of s3, s10 and s11a (shotsB_gas.tsx). The old diner shots (shotsB_diner.tsx, ending v3) are no longer used.
import type { Shot } from "../../engine/Stage";
import { shotsB2 } from "./shotsB_motel";
import { shotsBGas } from "./shotsB_gas";

export const shotsB = (): Shot[] => [
  ...shotsB2(),
  ...shotsBGas(),
];
