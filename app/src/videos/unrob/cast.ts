// What If 17 "Un-rob a Bank": the cast. Coordinator file; everyone imports from here, nobody builds a copy. Scale = spec.height ?? 1.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
export const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
/** the channel hero in his coral sweatshirt (at home) */
export const HERO: YouSpec = spec({});
/** the same hero on the job: a dark beanie (every bank scene) */
export const HERO_NIGHT: YouSpec = spec({ hairStyle: "beanie", cap: "#2b3350" });
/** Grandma: a white bun, round lilac spectacles, a lilac cardigan over a cream blouse. The same woman on the phone (s5a) and in the bank (s24, s28) */
export const GRANDMA: YouSpec = spec({ skin: "#f3cdb0", hair: "#efeae2", hairDots: "#c9c2b6", hairStyle: "bun", age: 0.9, stoop: 0.3, lashes: true, specs: "#8d5aa8", top: "jacket", hoodie: "#b493d8", top2: "#fff3e2", bottom: "skirt", jeans: "#6d5796", legs: "#e6c0a4", shoe: "#d9839c", sole: "#fff3e2", accent: "#b493d8", height: 0.9, build: 0.98 });
/** three guys in masks: tall and thin in stripes, short and wide in green, a middle one with a beard in purple */
export const ROBBERS: YouSpec[] = [
  spec({ skin: "#f0c4a0", hair: "#5a3422", hairStyle: "beanie", cap: "#22252f", mask: "#15171e", top: "sweat", hoodie: "#efe9dc", stripes: "#2a2f40", jeans: "#2c303c", shoe: "#1b1a1e", sole: "#0f0f12", height: 1.1, build: 0.9 }),
  spec({ skin: "#d9a178", hair: "#1c1410", hairStyle: "beanie", cap: "#22252f", mask: "#15171e", top: "sweat", hoodie: "#4f7a4a", jeans: "#3a3a34", shoe: "#1b1a1e", sole: "#0f0f12", height: 0.88, build: 1.16 }),
  spec({ skin: "#8f5d3e", hair: "#15100d", hairStyle: "beanie", cap: "#22252f", mask: "#15171e", beard: "#15100d", top: "sweat", hoodie: "#6a4a86", jeans: "#262a36", shoe: "#1b1a1e", sole: "#0f0f12", height: 1.0, build: 1.04 }),
];
/** the cop who asks: mid-blue uniform, a high cap (GuardKit from world/vault/extras adds the visor, a plain star, the radio) */
export const COP: YouSpec = spec({ skin: "#a56f49", hair: "#1a1310", hairStyle: "cap", cap: "#24417e", capHigh: true, noCowlick: true, age: 0.35, beard: "#1a1310", beardStyle: "block", top: "jacket", hoodie: "#3560ae", top2: "#dbe7f8", tie: "#16244a", jeans: "#22345f", shoe: "#14131a", sole: "#0c0b10", build: 1.08, height: 1.04 });
export const COP2: YouSpec = spec({ skin: "#f0c4a2", hair: "#8a4a26", hairStyle: "cap", cap: "#24417e", capHigh: true, noCowlick: true, lashes: true, freckles: true, top: "jacket", hoodie: "#3560ae", top2: "#dbe7f8", tie: "#16244a", jeans: "#22345f", shoe: "#14131a", sole: "#0c0b10", build: 0.95, height: 0.98 });
