// What If 03 "Last Human": the hero ("you", the channel hero in the coral sweatshirt) as time passes.
// Owner: agent A (may tune the values and add optional variants to cast/You.tsx without changing its defaults).
// Everyone else imports heroAt(...) and never builds their own copy.
//   0  day 1 .. week 1: the channel hero as he is (YOU)
//   1  weeks: light stubble (stipple dots on the jaw and upper lip), the sweatshirt a touch duller
//   2  months: longer messy hair (locks over the ears, nape on the collar, bed-head spikes, a ragged fringe), a full
//      dark beard with a moustache, a sun-faded sweatshirt, worn jeans and greyish sneakers
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";

/** 0 = day 1 .. week 1 (shots 1-7) | 1 = weeks: light stubble (shot 8) | 2 = months+: longer hair, beard, faded top (9-12) */
export type HeroStage = 0 | 1 | 2;
export const HERO: Record<HeroStage, YouSpec> = {
  0: YOU,
  1: { ...YOU, stubble: 0.45, hoodie: mixHex(YOU.hoodie, "#d9c7b0", 0.12) },
  2: {
    ...YOU, shag: 1, beard: "#3f2a22", beardStyle: "full", stubble: 0.35,
    hoodie: mixHex(YOU.hoodie, "#dcc9b3", 0.38), jeans: mixHex(YOU.jeans, "#b9c0c4", 0.22),
    shoe: mixHex(YOU.shoe, "#a89a86", 0.3), sole: mixHex(YOU.sole, "#8c7f6c", 0.3),
  },
};
export const heroAt = (s: HeroStage): YouSpec => HERO[s];
