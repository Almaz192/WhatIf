// What If 12 "Million by Midnight" timeline: every beat anchored to a word of the voice (videos/12-million-midnight/voice/words.json, Mike Mills, 58.9 s). Frames at 30 fps.
import WORDS from "../../../../videos/12-million-midnight/voice/words.json";
import { makeTimeline } from "../../engine/words";
export const FPS = 30;
export const T = makeTimeline(WORDS, FPS);
const at = T.at;
export const TOTAL = 1800;
export const W = {
  million1: at("million#1"), mid: at("midnight"), and1: at("and#1"), lost: at("lost"), everything1: at("everything#1"), everythingEnd: at("everything#1>"),
  card1: at("card#1"), card2: at("card#2"), seven1: at("seven#1"), cents1: at("cents#1"), more: at("more"), seconds: at("seconds"), stranger: at("stranger"), hands: at("hands"), balance1: at("balance#1"), one1: at("one#2"), go: at("go"), house: at("house"), great: at("great"), paper: at("paperwork"), month: at("month"), nope: at("nope"),
  so: at("so"), sports: at("sports"), car1: at("car#1"), three: at("three"), gone: at("gone"), gold: at("gold"), watch1: at("watch#1"), twoH: at("two#1"), nine: at("nine"), closing: at("closing"), still: at("still"), half: at("half"),
  find: at("find"), night: at("night"), tv: at("tv"), bike: at("bike"), couch: at("couch"), eleven: at("eleven"), check: at("check"), d1: at("dollar#1"),
  run: at("run"), register: at("register"), cheapest: at("cheapest"), candy: at("candy"), ninety: at("ninetynine"), math: at("math"), eight: at("eight"), left2: at("left#2"),
  lose: at("lose"), car2: at("car#2"), watch2: at("watch#2"), everything2: at("everything#2"), ten: at("ten"), buy2: at("buy#4"), close: at("close"), eyes: at("eyes"), cashier: at("cashier"), plus: at("plus"), tax: at("tax"), taxEnd: at("tax>"),
  d2: at("dollar#2"), balance2: at("balance#2"), zero: at("zero"), youre: at("youre"), history: at("history"), say: at("say"), thank: at("thank"), taxes: at("taxes"), taxesEnd: at("taxes>"), end: T.end,
};
