// What If 16: the cast. Coordinator file; everyone imports from here, nobody builds a copy.
import { PEOPLE } from "../../cast/people";
import type { YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
import { HERO as H } from "../midnight/cast";
import { FRIEND as FR, spec } from "../stoptime/cast";
/** the channel hero in his coral sweatshirt, jeans */
export const HERO: YouSpec = H;
/** "I'm six foot five": the same boy, taller; sleeves and trousers stay short because only the height changes (k 0..1) */
export const tall = (k: number): YouSpec => ({ ...H, height: 1 + 0.24 * k });
/** Mom: long brown hair, a yellow raincoat over a cream top */
export const MOM: YouSpec = spec({ ...PEOPLE.mum, hairDots: mixHex(PEOPLE.mum.hair, "#120a06", 0.45), hoodie: "#e8b02e" });
/** the friend on the phone: a teal T-shirt */
export const FRIEND: YouSpec = FR;
