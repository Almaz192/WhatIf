// What If 12: the shopping spree in numbers. Every SOLD sticker in shots 9a-9c is one purchase here; the HUD counts them.
// From 9 PM the card holds $500,000; what is left after the last couch rolls away fast (he keeps buying until 11:58, when
// the card shows $1.07), so the HUD never settles on a number that the card later contradicts.
import { CUT } from "./act";

export const TV_PRICE = 3999;
export const TVT = (i: number, j: number) => CUT.s9a + 6 + i * 4.4 + (2 - j) * 1.6;
/** the rides in the row (slot 4 = the hero's bike) */
/** scooter, chopper, cargo trike, penny-farthing, city bike, tandem, BMX, kid bike, flower bike */
export const RIDE_PRICE = [399, 8900, 3450, 12500, 1999, 4600, 890, 299, 1650];
export const RIDET = (i: number) => CUT.s9b + 2 + Math.abs(i - 3) * 3.2;
export const HIT = CUT.s9c + 9;
export const COUCH_PRICE = [24999, 31500, 27800];
export const COUCHT = (i: number) => (i === 1 ? HIT : HIT + 5 + i);
/** giant teddy, jukebox, arcade, rocket ride */
export const EXTRA_PRICE = [1299, 18500, 9999, 14999];
export const EXTRAT = (i: number) => HIT + 9 + 2 * i;
export const ROLL0 = HIT + 18;                    // from here the last purchases blur by
export const START = 500000;

type Buy = { f: number; v: number };
const BUYS: Buy[] = [
  ...Array.from({ length: 21 }, (_, k) => ({ f: TVT(k % 7, Math.floor(k / 7)), v: TV_PRICE })),
  ...RIDE_PRICE.map((v, i) => ({ f: RIDET(i), v })),
  ...COUCH_PRICE.map((v, i) => ({ f: COUCHT(i), v })),
  ...EXTRA_PRICE.map((v, i) => ({ f: EXTRAT(i), v })),
].sort((a, b) => a.f - b.f);
/** money spent by frame f (each purchase counts up over 4 frames from its slam) */
export const spentAt = (f: number) => BUYS.reduce((s, b) => s + b.v * Math.max(0, Math.min(1, (f - b.f) / 4)), 0);
const ALL = BUYS.reduce((s, b) => s + b.v, 0), LAST = 4012;
/** the HUD's numbers at frame f: [spent, left]; after ROLL0 they race on (11:50 -> 11:58 he spends the rest) */
export const hudAt = (f: number): [number, number] => {
  let sp = spentAt(f);
  if (f > ROLL0) { const u = Math.min(1, (f - ROLL0) / (CUT.s10a - ROLL0)); sp += (START - ALL - LAST) * (1 - (1 - u) ** 2.2) + (u < 1 ? (f * 7919) % 997 : 0); }
  return [Math.min(sp, START - LAST), Math.max(LAST, START - sp)];
};
/** the clock in the HUD: 11:20 at the first TV, 11:50 by the couches */
export const hudTime = (f: number) => { const m = Math.round(20 + 30 * Math.max(0, Math.min(1, (f - CUT.s9a) / (CUT.s10a - 4 - CUT.s9a)))); return `11:${String(m).padStart(2, "0")}`; };
