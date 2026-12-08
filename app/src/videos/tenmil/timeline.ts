// What If 04 "Ten Million" timeline: every beat anchored to a word of voice v2 (videos/04-ten-million/voice/words.json,
// Mike Mills, 62.8 s: script v3 with lines 3, 10, 11 re-voiced for ending v4 "gas station", 2026-12-07). Absolute frames at 30 fps. Coordinator file: agents do not edit it.
// Segment rows follow videos/04-ten-million/shotlist.md. Each segment has ONE owner (agent A-D).
import WORDS from "../../../../videos/04-ten-million/voice/words.json";
import { makeTimeline } from "../../engine/words";

export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;

export const VOICE_END = at("gas#3>");         // "...over ten dollars of gas."
export const TAIL = 48;                          // hold the last picture ~1.6 s; the coordinator fades to black
export const TOTAL = VOICE_END + TAIL;

/** segments (absolute start frames); a segment runs to the next one's start. Owner in brackets. */
export const SEG = {
  s1: 0,                      // [A] 1  "What if you found ten million dollars... and every cop in the state is looking for it?"
                              //        (picture only: sidewalk, armored truck hits a bump, 4 bags land at your feet, police lights)
  s2: at("in#2") - 4,         // [B] 2  "In your motel room, it's over two hundred pounds of cash, so first you hide it in four different places."
  s3: at("from") - 4,         // [B] 3  "From now on, you have to look broke, so you wear an old jacket, and at the gas station, you pay with just one ten-dollar bill from the bags."
  s4: at("then#1") - 4,       // [D] 4  "Then you get a new passport with a new name and move to a town where nobody knows you."
  s5: at("you#8") - 4,        // [C] 5  "You never take the cash to a bank, because deposits over ten thousand dollars get reported."
  s6: at("you#9") - 4,        // [C] 6  "You don't buy a sports car, you don't post online, and you don't tell anyone, not even your mom."
  s7: at("then#2") - 4,       // [C] 7  "Then you buy a small car wash, so the cash can slowly hide inside real customers' money."
  s8: at("two#2") - 4,        // [A] 8  "Two years later, the money looks clean, so you book a flight to a beach."
  s9: at("at#2") - 4,         // [D] 9  "At the airport, a camera scans your face... and an officer asks you to step aside."
  s10: at("because#2") - 4,   // [B] 10 "Because the bank had the number of every bill in that truck, and when the gas station took your ten to the bank, the police checked its camera... and saw your face."
  s11a: at("ten#4") - 4,      // [B] 11a "Ten million dollars..."                                   the ten-dollar bill in an evidence bag
  s11b: at("and#8") - 2,      // [D] 11b "...and you got caught over ten dollars of gas."            handcuffs at the airport, face "oh no"
  end: 0,
};
SEG.end = TOTAL;

/** word beats (start frames unless marked ">") */
export const W = {
  // 1 hook
  found: at("found"), million: at("million#1"), every: at("every"), cop: at("cop"), state: at("state"), looking: at("looking"), forIt: at("it#1"),
  hookEnd: at("it#1>"),
  // 2 motel
  motel: at("motel"), room: at("room"), pounds: at("pounds"), cash: at("cash#1"), first: at("first#1"), hide: at("hide#1"),
  four: at("four"), different: at("different"), places: at("places"),
  // 3 look broke, the gas station
  look: at("look"), broke: at("broke"), wear: at("wear"), jacket: at("jacket"), gas: at("gas"), station: at("station"), pay: at("pay"),
  one: at("one"), tenDollar: at("tendollar"), bill: at("bill"), bags: at("bags"),
  // legacy names of the old diner beats (ending v3), mapped onto the new words until s3 is rebuilt
  diner: at("gas"), order: at("pay"), cheapest: at("jacket"), tip: at("tendollar"), waitress: at("station"), oneDollar: at("one"), dollar: at("tendollar"),
  // 4 passport, new town
  passport: at("passport"), newName: at("new#2"), name: at("name"), move: at("move"), town: at("town"), nobody: at("nobody"), knows: at("knows"),
  // 5 bank
  never: at("never"), bank: at("bank"), because: at("because#1"), deposits: at("deposits"), tenThousand: at("ten#2"), reported: at("reported"),
  // 6 no flash
  sportsCar: at("sports"), post: at("post"), online: at("online"), tell: at("tell"), anyone: at("anyone"), notEven: at("not"), mom: at("mom"),
  // 7 car wash
  buy: at("buy#2"), carWash: at("car#2"), wash: at("wash"), cash3: at("cash#3"), slowly: at("slowly"), hide2: at("hide#2"),
  customers: at("customers"), money: at("money#1"),
  // 8 two years later
  twoYears: at("two#2"), clean: at("clean"), book: at("book"), flight: at("flight"), beach: at("beach"),
  // 9 airport
  airport: at("airport"), camera: at("camera#1"), scans: at("scans"), face: at("face"), officer: at("officer"), step: at("step"), aside: at("aside"),
  // 10 flashback: the bank, the bill number, the gas station camera
  because2: at("because#2"), bank2: at("bank#2"), number: at("number"), everyBill: at("every#2"), truck: at("truck"), gas2: at("gas#2"),
  took: at("took"), yourTen: at("ten#3"), toBank: at("bank#3"), police: at("police"), checked: at("checked"), camera2: at("camera#2"),
  saw: at("saw"), yourFace: at("face#2"),
  // legacy names (ending v3) mapped onto the new words until s10 is rebuilt
  night: at("bank#2"), waitress2: at("gas#2"), remembered: at("number"), guy: at("truck"), tipped: at("took"), dollar2: at("ten#3"), showed: at("checked"),
  // 11 finale
  tenMillion: at("ten#4"), and11: at("and#8"), caught: at("caught"), overTen: at("ten#5"), ofGas: at("gas#3"), oneDollarTip: at("ten#5"), tipEnd: VOICE_END,
};
