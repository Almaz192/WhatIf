// READY. What If 10 "Faked Death": the cast. Coordinator file; everyone imports from here, nobody builds a copy. Use scale = spec.height ?? 1.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
export const HERO_SEED = 8;
const HEROBASE: Partial<YouSpec> = { noCowlick: true, height: 1.03, jeans: "#33363f", shoe: "#4a2f22", sole: "#2a1b14" };
/** the channel hero, thirty-two and doing well: a long-cut camel coat over his coral knit, dark trousers, leather shoes, clean-shaven (s1-s5, s15) */
export const HERO_RICH: YouSpec = spec({ ...HEROBASE, top: "jacket", hoodie: "#bd8f58", top2: YOU.hoodie });
/** hiding in the motel: only the coral sweatshirt, stubble, hair not combed (s8, s11 if seen, s12) */
export const HERO_MOTEL: YouSpec = spec({ ...HEROBASE, noCowlick: false, stubble: 0.45, shag: 0.15, jeans: YOU.jeans });
/** the partner and best friend: tall, neat dark-blond hair, a navy suit with a mustard tie; friendly, good-looking, NEVER looks like a villain before s13b */
export const PARTNER: YouSpec = spec({ skin: "#e8b088", hair: "#8a6236", noCowlick: true, top: "jacket", hoodie: "#27395c", top2: "#f4efe2", tie: "#dda13a", jeans: "#222f4a", shoe: "#2b1e18", sole: "#140e0b", build: 1.05, height: 1.07 });
/** the brother: the hero's skin and hair (family), but messy, unshaven, an old olive jacket over a grey tee */
export const BROTHER: YouSpec = spec({ shag: 0.55, stubble: 0.6, top: "jacket", hoodie: "#6f7142", top2: "#b9b4a6", jeans: "#54627a", shoe: "#8c8375", sole: "#d8cdb4", build: 0.96, height: 1.0 });
/** the fiancée: long auburn hair, an emerald jacket over cream, dark skirt; warm and elegant */
export const FIANCEE: YouSpec = spec({ skin: "#f3c9a8", hair: "#8a3a22", hairStyle: "long", lashes: true, top: "jacket", hoodie: "#1f6b5c", top2: "#f8efda", bottom: "skirt", jeans: "#2a2c38", legs: "#3a3540", shoe: "#1b1614", sole: "#0f0c0b", accent: "#dda13a", build: 0.92, height: 0.97 });
/** the undercover cop = "the stranger": broad, shaved head, full dark beard, a black jacket over charcoal. The only policeman with a face (s1b, s4, s5a, s10b, s15) */
export const COP: YouSpec = spec({ skin: "#a56f49", hair: "#1a1310", hairStyle: "buzz", beard: "#1a1310", beardStyle: "full", top: "jacket", hoodie: "#1d1f24", top2: "#50545c", jeans: "#2c3038", shoe: "#1b1614", sole: "#0f0c0b", build: 1.12, height: 1.05 });
/** two uniform-like extras: plain dark navy jackets, NO letters, NO badges (s10a, the corridor of s15) */
export const OFFICERS: YouSpec[] = [
  spec({ skin: "#8a5a3c", hair: "#16100c", hairStyle: "short", noCowlick: true, top: "jacket", hoodie: "#1f2a3c", top2: "#8fa0b8", jeans: "#1d2432", shoe: "#1b1614", sole: "#0f0c0b", height: 1.04 }),
  spec({ skin: "#f0c0a0", hair: "#6b3a22", hairStyle: "bun", lashes: true, top: "jacket", hoodie: "#1f2a3c", top2: "#8fa0b8", jeans: "#1d2432", shoe: "#1b1614", sole: "#0f0c0b", build: 0.95, height: 0.98 }),
];
/** s9b: the pawnbroker */
export const PAWNBROKER: YouSpec = spec({ skin: "#e8b088", hair: "#b8b0a4", hairStyle: "short", noCowlick: true, specs: "#2b1e18", age: 0.6, top: "jacket", hoodie: "#7a3f33", top2: "#e9dfc8", jeans: "#4b4757", height: 0.99 });
