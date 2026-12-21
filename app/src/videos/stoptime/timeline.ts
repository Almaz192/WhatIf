// What If 15 "Stop Time" timeline: every beat anchored to a word of the voice (videos/15-stop-time/voice/words.json, Mike Mills, 70.4 s). Frames at 30 fps.
import WORDS from "../../../../videos/15-stop-time/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const TOTAL = 2145;
export const W = {
  stop: at("stop"), time1: at("time#1"), but1: at("but#1"), hold: at("hold"), breath1: at("breath#1"), breathe1: at("breathe#1"), in1: at("in#1"), freezes: at("freezes"), breathe2: at("breathe#2"), out1: at("out#1"), again: at("again"),
  record: at("record"), thirty1: at("thirtytwo#1"), skip: at("skip"), coffee: at("coffee"), line: at("line"), win: at("win"), rock: at("rock"), paper: at("paper"), scissors: at("scissors"), think: at("think"), bank: at("bank"),
  thirty2: at("thirtytwo#2"), wont: at("wont"), open: at("open"), vault: at("vault"), problem: at("problem"), everyone: at("everyone"), tele: at("teleporting"), check1: at("check#1"), cameras: at("cameras"),
  kid: at("kid"), ball: at("ball"), into: at("into"), street: at("street"), truck: at("truck"), coming: at("coming"), no: at("no"), check2: at("check#2"), breathe3: at("breathe#3"), in3: at("in#2"),
  heavier: at("heavier"), looks: at("looks"), twenty1: at("twenty#1"), thirty3: at("thirty#1"), lungs: at("lungs"), fire: at("fire"), make: at("make"), sidewalk: at("sidewalk"), gasp: at("gasp"),
  somebody: at("somebody"), filming: at("filming"), morning: at("morning"), every2: at("every#2"), news: at("news"), scientists: at("scientists"), frame1: at("frame#1"), frame2: at("frame#2"), noon: at("noon"), black: at("black"), all: at("all"), city: at("city"),
  then: at("then"), knock: at("knock"), door: at("door"), woman: at("woman"), suit: at("suit"), shes: at("shes#1"), breath2: at("breath#2"), which: at("which"), weird: at("weird"), live: at("live"), first: at("first"), floor: at("floor"),
  we: at("we"), just: at("just"), want: at("want"), to: at("to#4"), talk: at("talk"), breathe4: at("breathe#4"), in4: at("in#4"), run: at("run"), cars2: at("cars#2"), agents: at("agents"), rain: at("rain"), frozen: at("frozen"),
  ten: at("ten"), twenty2: at("twenty#2"), look: at("look"), back: at("back"), shes2: at("shes#2"), walking: at("walking"), behind: at("behind"), with: at("with"), cheeks: at("cheeks"), air: at("air"), end: T.end,
};
/** shot starts; a shot runs to the next start */
export const CUT = {
  s1a: 0, s1b: 62, s2: 132, s3: 205, s4: 265, s5: 331, s6a: 381, s6b: 419, s7: 461, s8: 513, s9: 604, s10: 646, s11: 714, s12: 782, s13: 861, s14: 898, s15: 961, s16: 1003, s17: 1056, s18: 1109, s19: 1194,
  s20: 1242, s21: 1299, s22: 1386, s23: 1479, s24: 1536, s25a: 1606, s25b: 1641, s26: 1688, s27: 1725, s28: 1782, s29: 1881, s30: 1939, s31a: 1974, s31b: 2054, end: TOTAL,
};
