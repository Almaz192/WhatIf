// What If 11 "Bank Vault": the cast.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
/** the channel hero in his coral sweatshirt */
export const HERO: YouSpec = spec({});
/** the guard: older, navy uniform, a high cap, a grey moustache-and-beard, spectacles, a blank badge */
export const GUARD: YouSpec = spec({ skin: "#d9a27c", hair: "#9a948c", hairStyle: "cap", cap: "#1d2a4a", capHigh: true, noCowlick: true, age: 0.55, specs: "#2b1e18", top: "jacket", hoodie: "#24345c", top2: "#cfdcf0", tie: "#15203a", badge: "#e8c04a",
  jeans: "#1f2a44", shoe: "#15120f", sole: "#0f0c0b", build: 1.1, height: 1.03 });
/** the next one in line (the last shot) */
export const NEXT: YouSpec = spec({ skin: "#a86f4a", hair: "#1c1410", hairStyle: "bun", lashes: true, hoodie: "#1f9c8c", jeans: "#39435e", shoe: "#f0e6d2", sole: "#fff", build: 0.95, height: 0.97 });
