// What If 12 "Million by Midnight": the cast.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
/** the channel hero in his coral sweatshirt */
export const HERO: YouSpec = spec({});
/** the stranger: tall, grey stubble, a dark plum suit, a wine tie, a hat, dark gloves */
export const STRANGER: YouSpec = spec({ skin: "#e0b08c", hair: "#c9c6c2", hairStyle: "buzz", age: 0.45, top: "jacket", hoodie: "#3a3560", top2: "#e9e4da", tie: "#a3263a", jeans: "#2c2846", shoe: "#15120f", sole: "#0c0a09", height: 1.06, build: 1.02 });
export const GLOVE = "#554e78";
export const REALTOR: YouSpec = spec({ skin: "#c98f68", hair: "#4a2a1c", hairStyle: "ponytail", hairTie: "#f4efe2", lashes: true, top: "jacket", hoodie: "#1f7f78", top2: "#fbf6ea", badge: "#f4efe2", jeans: "#2b3350", build: 0.95, height: 0.99 });
export const CASHIER: YouSpec = spec({ skin: "#f0c4a2", hair: "#8a3d22", hairStyle: "bun", lashes: true, specs: "#2b1e18", top: "tee", hoodie: "#6d3f8f", top2: "#f4efe2", badge: "#fdf7ea", jeans: "#2f3550", shoe: "#e9e2d0", build: 0.97, height: 0.97 });
