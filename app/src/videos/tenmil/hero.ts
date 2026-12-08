// READY (agent A, 2026-12-06): heroAt(stage, opts?) -> YouSpec for <You spec=...>. Stable API; colours may be tuned.
// What If 04 "Ten Million": the hero ("you", the channel hero) in three looks. Owner: agent A. Everyone else imports
// heroAt(...) and never builds their own copy. Same face in all three (same skin, nose, ears, seed).
//   0  the find and the first night (s1-s3, flashback s10): the coral sweatshirt under a crumpled grey jacket (open,
//      the coral shows down the front), jeans, light stubble, his usual messy short hair
//   1  new life (s4 after the shave .. s7): clean-shaven, a cap (short new haircut under it), a plain work shirt (an
//      open chambray-blue overshirt over a cream tee), darker work jeans
//   2  two years later (s8, s9, s11b): a mustard short-sleeve summer shirt, light chinos, sunglasses (pass
//      { shades: false } at passport control so the camera sees his face), clean-shaven
// Options: { jacket: false } (stage 0 without the grey jacket: just the coral sweatshirt, e.g. before he pulls it on),
//          { cap: false } (stage 1 bare-headed: the short new haircut, a buzz cut), { shades: false } (stage 2 without sunglasses),
//          { stubble: n } (override the stubble 0..1, e.g. 0 right after the shave).
// cast/You.tsx got ONE new optional spec field for this: `shades` (sunglasses frame colour; dark lenses).
import { YOU, YouSpec } from "../../cast/You";

export type HeroStage = 0 | 1 | 2;
export type HeroOpts = { jacket?: boolean; cap?: boolean; shades?: boolean; stubble?: number };

/** the jacket / shirt colours (also handy for props that match him, e.g. the jacket on a chair) */
export const HERO_COLORS = {
  coral: YOU.hoodie,          // the sweatshirt
  jacket: "#7d8286",          // crumpled grey jacket
  shirt: "#6f8ea6",           // stage 1 work shirt (chambray blue)
  tee: "#f3ead8",             // stage 1 tee under the shirt
  cap: "#2c3a4e",             // stage 1 cap (navy, plain)
  summer: "#e3ae45",          // stage 2 summer shirt (mustard)
  chinos: "#c9b48e",          // stage 2 light trousers
  shades: "#2a1e18",          // stage 2 sunglasses frame
};

const C = HERO_COLORS;
export const HERO: Record<HeroStage, YouSpec> = {
  0: { ...YOU, top: "jacket", hoodie: C.jacket, top2: C.coral, stubble: 0.32 },
  1: { ...YOU, top: "jacket", hoodie: C.shirt, top2: C.tee, hairStyle: "cap", cap: C.cap, capHigh: true, jeans: "#4d6584", stubble: 0 },
  2: { ...YOU, top: "tee", hoodie: C.summer, top2: "#f6ecd6", jeans: C.chinos, shoe: "#fdf7ea", stubble: 0, shades: C.shades },
};

export function heroAt(s: HeroStage, o: HeroOpts = {}): YouSpec {
  let h: YouSpec = HERO[s];
  if (s === 0 && o.jacket === false) h = { ...YOU, stubble: h.stubble };
  if (s === 1 && o.cap === false) h = { ...h, hairStyle: "buzz" };
  if (s === 2 && o.shades === false) h = { ...h, shades: undefined };
  if (o.stubble !== undefined) h = { ...h, stubble: o.stubble };
  return h;
}
