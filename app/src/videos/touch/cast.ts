// What If 19 "Read by Touch": the cast. Coordinator file; everyone imports from here, nobody builds a copy. Scale = spec.height ?? 1.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
export const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
/** the channel hero in his coral sweatshirt (his LEFT shoelace is untied from the first restaurant shot on: world/touch/lace.tsx) */
export const HERO: YouSpec = spec({});
/** the chef: round, a big grey moustache-beard, white jacket, red neckerchief; the tall white hat is a prop (world/touch/trattoria.tsx ChefKit) */
export const CHEF: YouSpec = spec({ skin: "#eab68e", hair: "#5c5550", hairStyle: "buzz", age: 0.45, beard: "#5c5550", beardStyle: "full", top: "jacket", hoodie: "#f6f1e6", top2: "#c23b2e", jeans: "#3c4250", shoe: "#1c1a1e", sole: "#100f12", accent: "#c23b2e", build: 1.16, height: 0.95 });
/** the man with the little black book: long dark coat over a black turtleneck-like shirt, silver hair, calm. Never angry, never loud */
export const MAN: YouSpec = spec({ skin: "#d9a47c", hair: "#b9b4ae", hairDots: "#8c8782", hairStyle: "short", noCowlick: true, age: 0.5, top: "jacket", hoodie: "#2c2f3a", top2: "#7a1f24", jeans: "#23252e", shoe: "#17151a", sole: "#0c0b10", accent: "#7a1f24", build: 1.08, height: 1.06 });
/** guests in the background (seated, dim): different hair, clothes, blinking */
export const GUESTS: YouSpec[] = [
  spec({ skin: "#c98c5d", hair: "#2e2420", hairStyle: "bun", lashes: true, top: "jacket", hoodie: "#2f8a83", top2: "#f8efda", build: 0.94, height: 0.96 }),
  spec({ skin: "#f0c4a0", hair: "#7a4526", hairStyle: "short", glasses: "#2b1e18", top: "sweat", hoodie: "#8e8a3c", build: 1.04 }),
  spec({ skin: "#7a4a30", hair: "#16100c", hairStyle: "curly", lashes: true, top: "tee", hoodie: "#dda13a", top2: "#fdf7ea", build: 0.95, height: 0.97 }),
];
