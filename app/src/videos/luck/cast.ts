// READY (agent A, 2026-12-13): stable API below; colours / details may still be tuned (never the signatures).
// What If 08 "Infinite Luck": the whole cast. Owner: agent A. Everyone imports from here and never builds a copy.
//   HERO / HERO_SEED      the hero: the channel hero YOU made ~15 (kid 0.3, height 0.92): coral sweatshirt, jeans.
//   FRIEND / FRIEND_SEED  his best friend, same age: darker skin, black curly hair, GREY hoodie (sweat #8a8d91), dark jeans.
//                         ALWAYS with the small orange backpack (<Backpack>). FRIEND_TEE = the friend in his navy T-shirt
//                         (s16, after he gives his hoodie away).
//   <Kid who="hero"|"friend"|"friendTee" ...YouProps>  = <You spec seed scale*height> (+ the backpack for the friend unless
//                         backpack={false}). Use kidPlaced(who, props) to get the props for youHand / youPoint / handMatrix
//                         (scale multiplied by the height, spec filled in).
//   <Backpack at={kidPlaced("friend", props)} /> or <Backpack matrix={spineWorldMatrix} />: the orange backpack alone.
//   mute(spec, k)         the spec with every colour pulled toward a dull grey-brown by k (the friend "muted colours"
//                         in background shots: 0.15..0.3).
//   EXTRAS: teacher (glasses, cardigan), appraiser (white gloves are a prop: whiteGlove colour), seller (garage sale
//   lady), busDriver, cyclist (the bike thief), stranger (s18: someone else's sneakers), fans fan1..fan6 (arena stands).
// Face: expressions from cast/face.ts. NEVER "peek" / one eye closed; shut eyes = "braceShut" (both), briefly.
// Heights: specs carry `height` (1 = 1.73 m); <Kid>/<Person> multiply scale by it.
import { YOU, YouSpec } from "../../cast/You";
import { PEOPLE } from "../../cast/people";
import { mixHex } from "../../cast/toon";
export { Kid, kidPlaced, KID_SPECS } from "../../world/luck/kidA";
export type { KidWho, KidProps } from "../../world/luck/kidA";
export { Backpack, BACKPACK, spineMatrix } from "../../world/luck/backpackA";

export const HERO_SEED = 8, FRIEND_SEED = 29, STRANGER_SEED = 47;
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);

// ---------------------------------------------------------------- the hero (~15)
export const HERO: YouSpec = { ...YOU, whites: true, kid: 0.3, height: 0.92, build: 0.92 };

// ---------------------------------------------------------------- the best friend (~15): grey hoodie + orange backpack
export const FRIEND_GREY = "#8a8d91";
export const FRIEND: YouSpec = {
  ...YOU, whites: true, skin: "#a8714c", hair: "#1c1411", hairDots: dots("#1c1411"), hairStyle: "curly", kid: 0.3, height: 0.93, build: 0.94,
  top: "sweat", hoodie: FRIEND_GREY, jeans: "#3f4b5e", shoe: "#d9d4ca", sole: "#9a948a", accent: "#5b5e63",
};
/** the friend after he took his hoodie off (s16): a navy T-shirt */
export const FRIEND_TEE: YouSpec = { ...FRIEND, top: "tee", hoodie: "#34405a", top2: "#34405a" };

/** every colour of a spec pulled toward a dull grey-brown (background people) */
export const mute = (s: YouSpec, k = 0.2): YouSpec => {
  const out = { ...s } as Record<string, unknown>;
  for (const [key, v] of Object.entries(s)) if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) out[key] = mixHex(v, "#7d776f", k);
  return out as YouSpec;
};

// ---------------------------------------------------------------- extras
const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
export const EXTRAS = {
  /** the teacher (s5): glasses, grey temples, a mustard cardigan over a cream shirt, brown trousers */
  teacher: spec({ skin: "#e8b088", hair: "#5e4a3e", greyTemples: "#bdb5aa", hairStyle: "short", noCowlick: true, specs: "#3a2a22", age: 0.45,
    top: "jacket", hoodie: "#b8913f", top2: "#f4efe2", jeans: "#6e5a48", shoe: "#4a3226", sole: "#2b1e18", accent: "#6e5a48", build: 1.04, height: 1.0 }),
  /** the appraiser (s10): bow-tie look, waistcoat-brown jacket, glasses; his gloves are a prop (EXTRA_COLORS.whiteGlove) */
  appraiser: spec({ skin: "#f0c0a0", hair: "#d8d2c6", hairStyle: "short", noCowlick: true, glasses: "#2b1e18", age: 0.7,
    top: "jacket", hoodie: "#5a4636", top2: "#f4f1ea", tie: "#8a2f3a", jeans: "#3a3330", shoe: "#2b1e18", sole: "#1a1210", accent: "#5a4636", build: 0.98, height: 0.98 }),
  /** the garage-sale seller (s10): a mum in a sun hat look (bun), teal tee, khaki shorts */
  seller: spec({ ...PEOPLE.mum, hairStyle: "bun", top: "tee", hoodie: "#2f8a83", top2: "#f8efda", bottom: "shorts", jeans: "#c9b48a", legs: PEOPLE.mum.skin, sock: "#fdf7ea", shoe: "#fdf7ea", sole: "#e6dccb" }),
  /** the bus driver (s11) */
  busDriver: spec({ skin: "#8a5a3c", hair: "#16100c", hairStyle: "cap", cap: "#2c3a56", beard: "#16100c", top: "tee", hoodie: "#c9d4e2", top2: "#2c3a56", jeans: "#2c3a56", build: 1.08 }),
  /** the bike thief (s10): a teen in a red cap, mustard tee */
  cyclist: spec({ skin: "#f1c6a2", hair: "#6b3a22", hairStyle: "cap", cap: "#b8433a", top: "tee", hoodie: "#d9a63a", top2: "#d9a63a", jeans: "#5e80a6", kid: 0.2, height: 0.95 }),
  /** s18: someone else (only the sneakers, shins and a hand are seen): lime-and-white sneakers, olive trousers, teal jacket */
  stranger: spec({ skin: "#c98c5d", hair: "#2e2420", top: "jacket", hoodie: "#2f6f6a", top2: "#f4efe2", jeans: "#5d6b3c", shoe: "#f4f1ea", sole: "#e8ecd0", accent: "#b6d43a", height: 1.0 }),
  // arena fans (s6, s9): around the hero in the stands
  fan1: spec({ skin: "#e8b088", hair: "#3a2722", hairStyle: "cap", cap: "#2c3a56", top: "tee", hoodie: "#2c3a56", top2: "#f4efe4", jeans: "#41557a" }),
  fan2: spec({ skin: "#7a4a30", hair: "#16100c", hairStyle: "long", lashes: true, top: "sweat", hoodie: "#2f8a83", jeans: "#22242b", build: 0.94, height: 0.96 }),
  fan3: spec({ skin: "#f0c0a0", hair: "#d9b27a", hairStyle: "ponytail", lashes: true, top: "tee", hoodie: "#f0b23a", top2: "#1b1c21", jeans: "#5e80a6", build: 0.93, height: 0.96 }),
  fan4: spec({ skin: "#c98c5d", hair: "#2e2420", beard: "#2e2420", top: "jacket", hoodie: "#41557a", top2: "#f4f1ea", jeans: "#6b6a66", build: 1.08, height: 1.03 }),
  fan5: spec({ skin: "#b47a52", hair: "#1d1512", hairStyle: "bun", lashes: true, top: "tee", hoodie: "#6d7a3a", top2: "#f8efda", jeans: "#2f3442", build: 0.95, height: 0.97 }),
  fan6: spec({ skin: "#f1c6a2", hair: "#4a2a1c", hairStyle: "buzz", top: "sweat", hoodie: "#8e8a3c", jeans: "#41557a", build: 1.04 }),
  /** draft 3, the car celebration: the arena photographer (black jacket over a red shirt, a cap) */
  photog: spec({ skin: "#c98c5d", hair: "#1d1512", hairStyle: "cap", cap: "#1b1c21", beard: "#1d1512", top: "jacket", hoodie: "#1b1c21", top2: "#b8433a", jeans: "#2f3442", shoe: "#22242b", sole: "#111111", accent: "#1b1c21", build: 1.06, height: 1.02 }),
} satisfies Record<string, YouSpec>;
export type ExtraName = keyof typeof EXTRAS;
export const EXTRA_COLORS = { whiteGlove: "#f6f3ec", fiveDollar: "#9fb58a", aPlusRed: "#c8332b" };
