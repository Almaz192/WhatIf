// What If 14 "Rewind Your Life": the cast. Everyone imports people from here; nobody makes a second hero or friend.
//   hero(age)   the channel hero at 30 / 15 / 10 / 5 (coral on top, always). HERO = 30. HERO_PARTY = 30 in a coral jacket (shots 18-22, 25, 26).
//   FRIEND / FRIEND10 / FRIEND_SHIRT   the best friend at 30 (green sweatshirt), at 10, at 30 in the life where they never met (a green shirt).
//               He is known by: ginger curls, round dark glasses, freckles, everything green. The same face in every shot.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
const KID10 = { kid: 0.62, height: 0.79, build: 0.92 }, KID5 = { kid: 1, height: 0.62, build: 0.98 }, TEEN = { kid: 0.3, height: 0.92, build: 0.92 };
export const HERO: YouSpec = spec({});
export const HERO15: YouSpec = spec(TEEN), HERO10: YouSpec = spec(KID10), HERO5: YouSpec = spec(KID5);
export const hero = (age: number): YouSpec => (age >= 22 ? HERO : age >= 12 ? HERO15 : age >= 7 ? HERO10 : HERO5);
export const HERO_PARTY: YouSpec = spec({ top: "jacket", hoodie: "#e2704f", top2: "#fdf7ea", jeans: "#2b3350", shoe: "#4a2f22", sole: "#2a1a12" });
const F = { skin: "#f6cfb0", hair: "#c8511f", hairStyle: "curly", specs: "#33231c", freckles: true, accent: "#2f6b34" } as const;
export const FRIEND_GREEN = "#4fa04a";
export const FRIEND: YouSpec = spec({ ...F, top: "sweat", hoodie: FRIEND_GREEN, jeans: "#56663a", shoe: "#fdf7ea", sole: "#dfe6cf", height: 1.02, build: 1.0 });
export const FRIEND10: YouSpec = spec({ ...F, top: "sweat", hoodie: FRIEND_GREEN, jeans: "#56663a", shoe: "#fdf7ea", sole: "#dfe6cf", ...KID10, height: 0.8 });
export const FRIEND_SHIRT: YouSpec = spec({ ...F, top: "jacket", hoodie: "#3f8a45", top2: "#e9f0d8", jeans: "#56663a", height: 1.02 });
/** the boss (shot 3 in her WHITE jacket, shot 4 at the end of the table) */
export const BOSS: YouSpec = spec({ skin: "#c98f68", hair: "#2b1a14", hairStyle: "long", lashes: true, top: "jacket", hoodie: "#fbf6ea", top2: "#8a3a63", jeans: "#33304a", shoe: "#33304a", build: 0.96, height: 1.0 });
export const COLLEAGUES: YouSpec[] = [
  spec({ skin: "#8a5a3c", hair: "#16100c", hairStyle: "buzz", beard: "#16100c", top: "jacket", hoodie: "#41557a", top2: "#f4efe2", tie: "#d9a63a", jeans: "#2f3550", build: 1.05 }),
  spec({ skin: "#f0c4a2", hair: "#d9b27a", hairStyle: "ponytail", lashes: true, top: "sweat", hoodie: "#8a6bb0", jeans: "#33304a", build: 0.94, height: 0.97 }),
];
/** guests of the party: nobody in green, nobody with ginger hair, no round glasses */
export const GUESTS: YouSpec[] = [
  spec({ skin: "#8a5a3c", hair: "#16100c", hairStyle: "bun", lashes: true, top: "tee", hoodie: "#f0b23a", top2: "#fdf7ea", jeans: "#7a3a5e", build: 0.95, height: 0.97 }),
  spec({ skin: "#e8b088", hair: "#2e2420", hairStyle: "short", noCowlick: true, beard: "#2e2420", top: "jacket", hoodie: "#4a5f96", top2: "#f4efe2", jeans: "#2f3550", build: 1.06, height: 1.03 }),
  spec({ skin: "#f1c6a2", hair: "#e0c07a", hairStyle: "long", lashes: true, top: "tee", hoodie: "#d8567a", top2: "#fdf7ea", jeans: "#5e80a6", build: 0.94, height: 0.96 }),
  spec({ skin: "#c98c5d", hair: "#1d1512", hairStyle: "curly", top: "sweat", hoodie: "#7a5fb0", jeans: "#33304a", build: 1.02 }),
  spec({ skin: "#6f4630", hair: "#120c09", hairStyle: "buzz", top: "tee", hoodie: "#f4efe2", top2: "#b8433a", jeans: "#41557a", build: 1.05, height: 1.04 }),
];
/** the bus driver: grey beard, blue cap */
export const DRIVER: YouSpec = spec({ skin: "#e8b088", hair: "#c9c6c2", hairStyle: "cap", cap: "#2f5fb0", beard: "#cfccc6", beardStyle: "full", age: 0.55, top: "jacket", hoodie: "#35507e", top2: "#e9eef6", jeans: "#2c3a56", build: 1.1 });
/** the hero's mum (shot 10) */
export const MUM: YouSpec = spec({ skin: "#f1c6a2", hair: "#5a3324", hairStyle: "ponytail", hairTie: "#f4efe2", lashes: true, top: "sweat", hoodie: "#e8c15a", jeans: "#5e80a6", build: 0.95, height: 0.97 });
export const BARBER: YouSpec = spec({ skin: "#c98c5d", hair: "#1d1512", hairStyle: "short", noCowlick: true, beard: "#1d1512", top: "tee", hoodie: "#2f3550", top2: "#fdf7ea", jeans: "#2b3350", build: 1.04 });
