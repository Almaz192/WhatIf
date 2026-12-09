// READY (agent A, 2026-12-09): stable API below; colours / details may still be tuned (never the signatures).
// What If 05 "No Sleep": the whole cast. Owner: agent A. Everyone imports from here and never builds a copy.
//   heroAt(age, o?)    -> YouSpec for <You spec={...} seed={HERO_SEED}>. age 0 = ~20 (the channel hero: coral sweatshirt,
//                         jeans), 1 = ~32 family man (brick flannel overshirt over a cream henley, light stubble;
//                         o.wedding: navy suit jacket + white shirt, clean-shaven), 2 = ~48 (sage sweater, greying temples,
//                         tired eyes), 3 = 70 (white hair, glasses, wrinkles, camel cardigan, a stoop).
//   wifeAt(age, o?)    -> YouSpec, render with <Person spec={...} seed={WIFE_SEED}> (Person applies her height).
//                         0 = nurse (teal scrubs, ponytail, blank ID badge); o.wedding = white dress + flowers in her hair;
//                         1 = at home (o.sweater: rust sweater + jeans; default: periwinkle pyjamas, hair down);
//                         3 = seventy (grey bun, nightgown + mauve cardigan; pass { cardigan: false } in bed).
//   daughterAt(age)    -> 0 = the baby: render <Baby> (world/sleep/baby.tsx: swaddled bundle, cry 0..1); its head uses
//                         this spec. 1 = ~6 years: <Person spec={daughterAt(1)} seed={DAUGHTER_SEED}> (kid proportions,
//                         pink pyjamas, pigtails); hold <Bunny> (world/sleep/baby.tsx) at youHand(...).
//   burglarSpec, PARENTS.mom / PARENTS.dad -> YouSpec for <Person spec=...> (the hook; mom and dad sleep in bed).
// Height: specs carry `height` (hero = 1 = 1.73 m). <Person> multiplies `scale` by it; with youHand / youPoint / youHead
// on a person pass { ...props, spec, scale: castScale(spec) } (spec matters for the kid's head and for the stoop).
// New face expressions for this video (cast/face.ts): asleep, snore, cry, deadpan, eyebrow (one brow up), smile, tender,
// tired, wistful, talk (lip flap: alternate talk / neutral), yawn. Switch expressions only on a blink (swap helper).
import { YOU, YouSpec } from "../../cast/You";
import { PEOPLE } from "../../cast/people";
import { mixHex } from "../../cast/toon";

export type Age = 0 | 1 | 2 | 3;
export const HERO_SEED = 7, WIFE_SEED = 23, DAUGHTER_SEED = 31, BURGLAR_SEED = 41, MOM_SEED = 5, DAD_SEED = 13;
/** the scale to give youHand / youPoint for a spec rendered by <Person scale={1}> */
export const castScale = (spec: YouSpec, scale = 1) => scale * (spec.height ?? 1);

// ---------------------------------------------------------------- the hero
export type HeroOpts = { wedding?: boolean; stubble?: number; glasses?: boolean };
const BROWN_SHOE = { shoe: "#c9b79a", sole: "#6e5a48", accent: "#6e5a48" };
export const HERO: Record<Age, YouSpec> = {
  0: YOU,
  1: { ...YOU, top: "jacket", hoodie: "#9c4a3a", top2: "#b37665", jeans: "#4f6a8c", stubble: 0.3, ...BROWN_SHOE },
  2: {
    ...YOU, top: "sweat", hoodie: "#6d8273", jeans: "#5d5a55", hair: mixHex(YOU.hair, "#8f8a84", 0.22), greyTemples: "#c4bfb6",
    age: 0.28, stubble: 0.12, build: 1.05, ...BROWN_SHOE,
  },
  3: {
    ...YOU, skin: mixHex(YOU.skin, "#ead2c2", 0.25), hair: "#ece8e0", hairDots: "#a9a196", noCowlick: true, greyTemples: "#f4f1ea", specs: "#5a4a3e", age: 1,
    top: "jacket", hoodie: "#b0925c", top2: "#8f8a7c", jeans: "#7a746a", shoe: "#6e4430", sole: "#3a2a22", accent: "#6e4430",
    stoop: 0.6, build: 0.98,
  },
};
const WEDDING_HERO: YouSpec = { ...YOU, top: "jacket", hoodie: "#2c3a56", top2: "#fbf6ec", tie: "#8a2f3a", jeans: "#2c3a56", shoe: "#3a2a22", sole: "#2b1e18", accent: "#3a2a22", stubble: 0 };
export function heroAt(age: Age, o: HeroOpts = {}): YouSpec {
  let h = o.wedding ? WEDDING_HERO : HERO[age];
  if (o.stubble !== undefined) h = { ...h, stubble: o.stubble };
  if (o.glasses === false) h = { ...h, specs: undefined };
  return h;
}

// ---------------------------------------------------------------- his wife
export type WifeOpts = { wedding?: boolean; sweater?: boolean; cardigan?: boolean };
const WIFE_ID = { skin: "#eab58f", hair: "#5a2e22", hairDots: "#2f160f", lashes: true, freckles: true, build: 0.93, height: 0.96 };
const WIFE0: YouSpec = {
  ...YOU, ...WIFE_ID, hairStyle: "ponytail", hairTie: "#e2704f", top: "tee", hoodie: "#3d9b94", top2: "#3d9b94", jeans: "#3d9b94",
  shoe: "#fdf7ea", sole: "#e6dccb", accent: "#3d9b94", badge: "#fdf7ea",
};
const WIFE_WED: YouSpec = {
  ...YOU, ...WIFE_ID, hairStyle: "long", flowers: "#f4c6cf", top: "tee", hoodie: "#fbf6ec", top2: "#fbf6ec", bottom: "skirt", jeans: "#fbf6ec",
  shoe: "#efe3d0", sole: "#d9cbb4", accent: "#efe3d0",
};
const WIFE1: YouSpec = {
  ...YOU, ...WIFE_ID, hairStyle: "long", top: "sweat", hoodie: "#9aa7cf", jeans: "#9aa7cf", shoe: "#ece2d6", sole: "#d8cbbb", accent: "#9aa7cf",
};
const WIFE1_SWEATER: YouSpec = { ...WIFE1, hoodie: "#b8664a", jeans: "#5e80a6", shoe: "#fdf7ea", sole: "#efe1c4", accent: "#b8664a" };
const WIFE3: YouSpec = {
  ...YOU, ...WIFE_ID, skin: mixHex(WIFE_ID.skin, "#ead2c2", 0.3), hair: "#cfcac2", hairDots: "#8f897f", hairStyle: "bun", freckles: false, age: 1,
  top: "jacket", hoodie: "#9a7189", top2: "#c7a9b4", bottom: "skirt", jeans: "#f3ece0", legs: mixHex(WIFE_ID.skin, "#ead2c2", 0.3),
  shoe: "#d8c8b8", sole: "#a8988a", accent: "#9a7189", stoop: 0.3,
};
export function wifeAt(age: Age, o: WifeOpts = {}): YouSpec {
  if (o.wedding) return WIFE_WED;
  if (age === 0) return WIFE0;
  if (age === 3) return o.cardigan === false ? { ...WIFE3, top: "tee", hoodie: "#f3ece0", top2: "#f3ece0" } : WIFE3;
  return o.sweater ? WIFE1_SWEATER : WIFE1;      // age 1 (and 2: the same at-home look)
}

// ---------------------------------------------------------------- their daughter
const DAUGHTER: YouSpec = {
  ...YOU, skin: "#efbf9b", hair: "#5a3326", hairDots: "#2f170f", hairStyle: "pigtails", hairTie: "#e2704f", lashes: true, freckles: true,
  kid: 1, height: 0.62, build: 1.06, top: "sweat", hoodie: "#f2b0bf", jeans: "#f2b0bf", shoe: "#fbe6ea", sole: "#f2c9d2", accent: "#f2b0bf",
};
/** 0 = the baby (the head of <Baby>), 1 = ~6 years old */
export const daughterAt = (age: 0 | 1): YouSpec => (age === 0 ? { ...DAUGHTER, hair: "#d9a47e", hairDots: "#b07c5c", hairStyle: "buzz", lashes: false, freckles: false } : DAUGHTER);

// ---------------------------------------------------------------- the burglar (the hook): cartoonish and harmless
export const burglarSpec: YouSpec = {
  ...YOU, skin: "#e9b892", hair: "#2a1f1a", hairDots: "#140e0b", hairStyle: "beanie", cap: "#2a2729", mask: "#1d1a1c",
  top: "sweat", hoodie: "#2e2c33", stripes: "#ece4d6", jeans: "#3a3d48", shoe: "#2e2c33", sole: "#57504a", accent: "#2e2c33",
  stubble: 0.5, build: 0.9, height: 1.02,
};

// ---------------------------------------------------------------- his parents (the hook, asleep in bed)
export const PARENTS: { mom: YouSpec; dad: YouSpec } = {
  mom: { ...PEOPLE.mum, hair: "#9a4e30", hairStyle: "bun", top: "tee", hoodie: "#c7a1b4", top2: "#c7a1b4", bottom: "jeans", jeans: "#c7a1b4" },
  dad: { ...PEOPLE.dad, skin: "#e6b690", hair: "#5e4a3e", beard: undefined, stubble: 0.3, greyTemples: "#bdb5aa", glasses: undefined, top: "tee", hoodie: "#7d8fa6", top2: "#7d8fa6", jeans: "#7d8fa6" },
};
