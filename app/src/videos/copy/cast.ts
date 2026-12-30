// What If 20 "Copy Yourself": the people. Video-chat file; everyone imports from here, nobody builds a copy. Scale = spec.height ?? 1.
// The copies are the SAME person as HERO (face, hair, skin, build never change): only clothes, props, posture and the printed number differ (world/copy/kit.tsx: ArmNo, CopyKit).
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
export const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
/** "you": the channel hero in his coral LONG-sleeved sweatshirt. His sleeves are ALWAYS down to the wrists until the very end */
export const HERO: YouSpec = spec({});
export type CopyNo = 1 | 2 | 3 | 4 | 5 | 6;
/** the six copies, all in T-shirts (bare forearms, the number on the left one). One colour each, never coral */
export const COPY: Record<CopyNo, YouSpec> = {
  1: spec({ top: "tee", hoodie: "#e0a92e", top2: "#fdf7ea" }),                          // school: mustard, a backpack
  2: spec({ top: "tee", hoodie: "#2f8a83", top2: "#f8efda", specs: "#2b1e18" }),        // homework: teal, round reading glasses, a pencil behind the ear, ink on the fingers
  3: spec({ top: "tee", hoodie: "#f3ead6", top2: "#c9bda2" }),                          // dishes: cream, a striped apron, short yellow rubber gloves (they end at the wrist)
  4: spec({ top: "tee", hoodie: "#7d9a4a", top2: "#f8efda" }),                          // Grandma: a knitted olive vest over the tee, a bow tie, hair combed flat; the polite one
  5: spec({ top: "tee", hoodie: "#8fc3e0", top2: "#ffffff", stripes: "#ffffff" }),      // teeth: pale blue striped pyjama top, a toothbrush, a smile that shines
  6: spec({ top: "tee", hoodie: "#8b8794", top2: "#d8d4dc" }),                          // yelled at: grey, shoulders down, the eyes of a wet dog
};
/** the original: a loud Hawaiian shirt, sunglasses, a bare forearm WITHOUT a number. Seen only on the postcard */
export const REAL: YouSpec = spec({ top: "tee", hoodie: "#1f8fb0", top2: "#ffe9b0", shades: "#17151a" });
export const MOM: YouSpec = spec({ hair: "#6b3f2a", hairStyle: "bun", lashes: true, age: 0.25, top: "jacket", hoodie: "#b65a78", top2: "#f8efda", jeans: "#3f4a63", shoe: "#4a2f28", sole: "#2b1c18", build: 0.95, height: 0.98 });
export const GRANDMA: YouSpec = spec({ skin: "#f0c8aa", hair: "#e9e4dc", hairDots: "#bdb6ac", hairStyle: "bun", lashes: true, age: 0.95, stoop: 0.45, specs: "#8a5a34", top: "jacket", hoodie: "#8a6bb0", top2: "#fdf3dc", bottom: "skirt", jeans: "#5b4a78", legs: "#d9b394", shoe: "#5a3a30", sole: "#38241e", build: 0.98, height: 0.88 });
/** the teacher of the math class and the officer (GuardKit from world/vault/extras adds a visor and a plain star) */
export const TEACHER: YouSpec = spec({ skin: "#8f5d3e", hair: "#1c1410", hairStyle: "curly", lashes: true, glasses: "#2b1e18", top: "jacket", hoodie: "#c98a2f", top2: "#fdf7ea", jeans: "#3b4a44", shoe: "#2b1e18", sole: "#17110e", height: 0.98 });
export const COP: YouSpec = spec({ skin: "#c98c5d", hair: "#2e2420", hairStyle: "cap", cap: "#27375e", capHigh: true, noCowlick: true, age: 0.4, beard: "#2e2420", beardStyle: "full", top: "jacket", hoodie: "#2f4a80", top2: "#dbe4f2", tie: "#16244a", jeans: "#222f52", shoe: "#14131a", sole: "#0c0b10", build: 1.14, height: 1.05 });
