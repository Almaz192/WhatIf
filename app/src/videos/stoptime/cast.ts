// What If 15 "Stop Time": the cast. Coordinator file; everyone imports from here, nobody builds a copy. Scale = spec.height ?? 1.
import { YOU, YouSpec } from "../../cast/You";
import { mixHex } from "../../cast/toon";
import { HERO as H } from "../midnight/cast";
import { AGENTS } from "../usb/cast";
const dots = (hair: string) => mixHex(hair, "#120a06", 0.45);
export const spec = (o: Partial<YouSpec>): YouSpec => ({ ...YOU, whites: true, noseInk: true, hairDots: dots(o.hair ?? YOU.hair), ...o });
/** the channel hero in his coral sweatshirt: the only warm thing in a frozen world */
export const HERO: YouSpec = H;
/** THE WOMAN: a deep navy suit, white shirt, sleek black bob, calm. She is the only agent with a navy-blue suit and long dark hair. */
export const WOMAN: YouSpec = spec({ skin: "#e3ad86", hair: "#17131a", hairStyle: "long", lashes: true, top: "jacket", hoodie: "#24356b", top2: "#fbf7ee", jeans: "#1c2a55", shoe: "#14121a", sole: "#0a090d", accent: "#24356b", build: 0.94, height: 1.0 });
/** the other agents: plain charcoal suits, no letters, no emblems */
export const MEN: YouSpec[] = [AGENTS[0], AGENTS[2], spec({ skin: "#d9a178", hair: "#2c211b", hairStyle: "short", noCowlick: true, shades: "#101114", top: "jacket", hoodie: "#25272e", top2: "#f0ece2", tie: "#1c1d22", jeans: "#202228", shoe: "#141210", sole: "#0c0a09", build: 1.1, height: 1.06 }), AGENTS[1]];
/** the boy (about seven): a yellow T-shirt, blue shorts */
export const BOY: YouSpec = spec({ skin: "#e8b088", hair: "#6b3a22", hairStyle: "short", top: "tee", hoodie: "#ffcf2e", top2: "#ffcf2e", bottom: "shorts", jeans: "#2f6fb0", sock: "#fdf7ea", shoe: "#e23b33", sole: "#fdf7ea", accent: "#ffcf2e", kid: 0.62, height: 0.7, build: 0.92 });
/** the teenager who films */
export const TEEN: YouSpec = spec({ skin: "#8a5a3c", hair: "#1a1210", hairStyle: "curly", top: "sweat", hoodie: "#3f8f5f", jeans: "#2f3442", shoe: "#fdf7ea", kid: 0.2, height: 0.95 });
/** the friend of rock-paper-scissors */
export const FRIEND: YouSpec = spec({ skin: "#b47a52", hair: "#1d1512", hairStyle: "buzz", beard: "#1d1512", top: "tee", hoodie: "#2f8a83", top2: "#2f8a83", jeans: "#4b4757", shoe: "#fdf7ea", build: 1.05, height: 1.03 });
export const BARISTA: YouSpec = spec({ skin: "#f0c4a2", hair: "#8a3d22", hairStyle: "bun", lashes: true, freckles: true, top: "tee", hoodie: "#2e4a3e", top2: "#f4efe2", jeans: "#3a3a44", shoe: "#3a2a22", build: 0.95, height: 0.98 });
/** two scientists (white coats: a long pale jacket over a coloured shirt) */
export const SCIENTISTS: YouSpec[] = [
  spec({ skin: "#7a4a30", hair: "#1a1210", hairStyle: "curly", lashes: true, specs: "#d9a63a", top: "jacket", hoodie: "#f3f5f8", top2: "#3a7fb8", jeans: "#e6e9ee", shoe: "#3a3a44", height: 0.99 }),
  spec({ skin: "#f1c6a2", hair: "#cfc8bc", hairStyle: "short", specs: "#2b1e18", age: 0.6, beard: "#cfc8bc", top: "jacket", hoodie: "#f3f5f8", top2: "#8a4a5c", tie: "#3a3560", jeans: "#dfe3e8", shoe: "#3a2a22", height: 1.02 }),
];
/** saturation up (the frozen grade takes it back down): keeps a person in full colour while the world pales */
export const vividHex = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255], l = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; return "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, l + (v - l) * k))).toString(16).padStart(2, "0")).join(""); };
/** warm clothes lean to orange, so that the cold grade does not turn them pink */
const warm = (hex: string, q: number) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return r > b + 60 && r > g + 60 ? "#" + [r, Math.min(255, g * (1 + 0.1 * q)), b * (1 - 0.7 * q)].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("") : hex; };
const KEYS = ["skin", "hoodie", "hoodieIn", "top2", "jeans", "shoe", "accent", "hair", "tie"] as const;
const cache = new Map<string, YouSpec>();
export const vivid = (s: YouSpec, k: number): YouSpec => { const q = Math.round(k * 5) / 5; if (q <= 0) return s; const id = JSON.stringify(s) + q; let v = cache.get(id); if (!v) { v = { ...s }; for (const x of KEYS) { const c = s[x as keyof YouSpec]; if (typeof c === "string") (v as Record<string, unknown>)[x] = x === "skin" ? vividHex(c, 1 + 0.5 * q) : warm(vividHex(c, 1 + (x === "jeans" ? 0.7 : 0.95) * q), q); } cache.set(id, v); } return v; };
/** the face goes red as the air runs out: k 0..1 */
export const flushed = (s: YouSpec, k: number): YouSpec => { const q = Math.round(k * 8) / 8; return q <= 0 ? s : { ...s, skin: mixHex(s.skin, "#e8452f", 0.62 * q) }; };
