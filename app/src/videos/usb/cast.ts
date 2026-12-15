// READY. What If 09 "Bitcoin USB": the cast. Coordinator file; everyone imports from here, nobody builds a copy.
import { YOU, YouSpec } from "../../cast/You";
import { heroAt } from "../tenmil/hero";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
export const HERO_SEED = 8;
/** day 1 (s1-s8, the s11 flashback): the channel hero in the crumpled grey jacket over the coral sweatshirt, light stubble */
export const HERO_DAY1: YouSpec = { ...heroAt(0, { stubble: 0.2 }), whites: true, noseInk: true };
/** month 6 (s9-s12, s15, s16): only the coral sweatshirt, clean-shaven */
export const HERO_MONTH6: YouSpec = { ...heroAt(0, { jacket: false, stubble: 0 }), whites: true, noseInk: true };
/** s14: people in plain dark jackets (NO letters, NO emblems, NO badges anywhere) */
export const AGENTS: YouSpec[] = [
  spec({ skin: "#8a5a3c", hair: "#16100c", hairStyle: "buzz", top: "jacket", hoodie: "#1f2a3c", top2: "#dfe3e6", tie: "#5a2a30", jeans: "#2a2c33", shoe: "#1b1614", sole: "#0f0c0b", build: 1.08, height: 1.04 }),
  spec({ skin: "#f0c0a0", hair: "#6b3a22", hairStyle: "bun", lashes: true, top: "jacket", hoodie: "#232831", top2: "#f4efe2", jeans: "#2a2c33", shoe: "#1b1614", sole: "#0f0c0b", build: 0.95, height: 0.98 }),
  spec({ skin: "#e8b088", hair: "#8d857b", hairStyle: "short", noCowlick: true, specs: "#2b1e18", age: 0.5, top: "jacket", hoodie: "#1c2433", top2: "#c9d4e2", tie: "#2c3a56", jeans: "#2a2c33", shoe: "#1b1614", sole: "#0f0c0b", height: 1.0 }),
];
/** s13: the hacker of 2016: black top, seen only as a hooded silhouette and a hand */
export const HACKER: YouSpec = spec({ skin: "#c98c5d", hair: "#14100e", top: "sweat", hoodie: "#17191f", jeans: "#1c1e24", shoe: "#15120f", sole: "#0f0c0b" });
