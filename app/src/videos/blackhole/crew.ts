// What If 07 "Black Hole": the two crew members seen through the ship's window (coordinator's file, read-only for agents).
// The channel's people model in matching dark-teal crew jumpsuits with an orange collar band; no badges, no flags.
import { YOU, YouSpec } from "../../cast/You";
const CREW_BASE: YouSpec = { ...YOU, top: "tee", hoodie: "#2d5560", top2: "#f07a2b", jeans: "#2d5560", shoe: "#3a3f46", sole: "#22262b", accent: "#f07a2b" };
/** CREW1: the captain - brown skin, a tied-back bun, lashes; CREW2: the engineer - pale, red hair, a full short beard, specs */
export const CREW1: YouSpec = { ...CREW_BASE, skin: "#9a6544", hair: "#1b1411", hairDots: "#0c0807", hairStyle: "bun", lashes: true, build: 0.95, height: 0.97 };
export const CREW2: YouSpec = { ...CREW_BASE, skin: "#f0c4a4", hair: "#a3502a", hairDots: "#6d3118", hairStyle: "short", noCowlick: true, beard: "#8f4423", beardStyle: "full", specs: "#2b2f36", build: 1.06, height: 1.03 };
export const CREW1_SEED = 23, CREW2_SEED = 31;
