// What If 18 "Talk to Animals": the people. Video-chat file; everyone imports from here, nobody builds a copy. Scale = spec.height ?? 1.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
export const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
/** the channel hero in his coral sweatshirt */
export const HERO: YouSpec = spec({});
/** the officer at the jewelry store (GuardKit from world/vault/extras adds the visor, a plain star, the radio) */
export const COP: YouSpec = spec({ skin: "#e9bd98", hair: "#7a4a2a", hairStyle: "cap", cap: "#2b3f6c", capHigh: true, noCowlick: true, age: 0.45, beard: "#7a4a2a", top: "jacket", hoodie: "#34508c", top2: "#dbe4f2", tie: "#16244a", jeans: "#222f52", shoe: "#14131a", sole: "#0c0b10", build: 1.14, height: 1.02 });
/** the mailman: grey-blue uniform, long thin face, a big moustache-less jaw; his cap lies on his knees at the dentist's */
export const MAILMAN: YouSpec = spec({ skin: "#f2c8a6", hair: "#c9803c", hairStyle: "buzz", noCowlick: true, freckles: true, age: 0.35, top: "jacket", hoodie: "#7f9cc0", top2: "#e8eef6", jeans: "#41506e", shoe: "#2b1e18", sole: "#17110e", build: 0.92, height: 1.05 });
/** the dentist: white coat over mint, dark hair in a bun, round glasses */
export const DENTIST: YouSpec = spec({ skin: "#8f5d3e", hair: "#1c1410", hairStyle: "bun", lashes: true, glasses: "#2b1e18", top: "jacket", hoodie: "#f1efe6", top2: "#7fc4b4", jeans: "#5a9c90", shoe: "#fdf7ea", sole: "#d8d2c6", build: 0.96, height: 0.96 });
