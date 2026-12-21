// What If 15 "Stop Time" (agent B): the two frames of the recording (public/stoptime/rec211.jpg, rec212.jpg, 16:9, made by agent A) and the screens that show them.
// Until the pictures exist a plain drawing with the same meaning stands in (road + yellow boy; pavement + coral hero with the boy).
import * as THREE from "three";
import { TextureLoader } from "three";
import { staticFile } from "remotion";
import { useAsset } from "../../engine/assets";
import { useTownFonts, FUN, SANS } from "../ten/townKit";
import { memo } from "../util";
type G = CanvasRenderingContext2D;
export type Rec = { a: CanvasImageSource; b: CanvasImageSource; real: boolean };
/** a flat head in the channel's look: black line, oval head, hair, round eyes */
const head = (g: G, x: number, y: number, s: number, o: { skin: string; hair: string; top: string; long?: boolean; mouth?: "o" | "line" | "talk"; tie?: string; specs?: boolean; shirt?: string }) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 7; g.strokeStyle = "#17110f"; g.lineJoin = "round";
  if (o.long) { g.fillStyle = o.hair; g.beginPath(); g.moveTo(-74, -30); g.quadraticCurveTo(-96, 100, -70, 108); g.lineTo(70, 108); g.quadraticCurveTo(96, 100, 74, -30); g.fill(); g.stroke(); }
  g.fillStyle = o.top; g.beginPath(); g.moveTo(-130, 260); g.quadraticCurveTo(-128, 120, -46, 102); g.lineTo(46, 102); g.quadraticCurveTo(128, 120, 130, 260); g.closePath(); g.fill(); g.stroke();
  if (o.shirt) { g.fillStyle = o.shirt; g.beginPath(); g.moveTo(-36, 100); g.lineTo(0, 190); g.lineTo(36, 100); g.fill(); g.stroke(); if (o.tie) { g.fillStyle = o.tie; g.beginPath(); g.moveTo(-9, 112); g.lineTo(9, 112); g.lineTo(13, 200); g.lineTo(-13, 200); g.fill(); } }
  g.fillStyle = o.skin; g.fillRect(-20, 66, 40, 44); g.beginPath(); g.ellipse(0, 0, 70, 80, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = o.hair; g.beginPath(); g.moveTo(-74, 6); g.quadraticCurveTo(-84, -92, 0, -96); g.quadraticCurveTo(84, -92, 74, 6); g.quadraticCurveTo(60, -34, 20, -44); g.quadraticCurveTo(-30, -48, -74, 6); g.fill(); g.stroke();
  for (const k of [-1, 1]) { g.fillStyle = "#fffaf0"; g.beginPath(); g.ellipse(k * 26, 0, 15, 18, 0, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = "#17110f"; g.beginPath(); g.arc(k * 25, 1, 7, 0, 7); g.fill(); if (o.specs) { g.strokeRect(k * 26 - 22, -20, 44, 40); } g.beginPath(); g.moveTo(k * 14, -30); g.lineTo(k * 42, -33); g.stroke(); }
  g.beginPath(); g.moveTo(2, 12); g.lineTo(9, 28); g.lineTo(-2, 29); g.stroke();
  g.fillStyle = "#6b1f1c"; g.beginPath(); if (o.mouth === "o") g.ellipse(0, 50, 9, 11, 0, 0, 7); else if (o.mouth === "talk") g.ellipse(0, 48, 19, 10, 0, 0, 7); else { g.moveTo(-14, 48); g.lineTo(14, 48); } if (o.mouth && o.mouth !== "line") g.fill(); g.stroke(); g.restore();
};
const HEROF = { skin: "#f1c6a2", hair: "#3a2722", top: "#e2704f", mouth: "o" as const }, BOYF = { skin: "#e8b088", hair: "#6b3a22", top: "#ffcf2e", mouth: "o" as const };
const drawn = (second: boolean) => { const c = document.createElement("canvas"); c.width = 1280; c.height = 720; const g = c.getContext("2d")!; g.fillStyle = "#a9cfe6"; g.fillRect(0, 0, 1280, 300); for (let i = 0; i < 6; i++) { g.fillStyle = ["#d98f6a", "#ead6ab", "#93b0bd"][i % 3]; g.fillRect(i * 220, 40, 214, 270); g.fillStyle = "#4b6c86"; g.fillRect(i * 220 + 30, 90, 60, 80); g.fillRect(i * 220 + 124, 90, 60, 80); } g.fillStyle = "#cfc8b8"; g.fillRect(0, 300, 1280, 110); g.fillStyle = "#6b7078"; g.fillRect(0, 410, 1280, 310); g.fillStyle = "#f4f2e8"; for (let i = 0; i < 6; i++) g.fillRect(40 + i * 230, 560, 130, 16); if (second) { head(g, 300, 220, 0.95, HEROF); head(g, 470, 320, 0.62, BOYF); } else head(g, 640, 440, 0.7, BOYF); return c; };
export const useRec = (): Rec | null => {
  const one = (n: number) => new TextureLoader().loadAsync(staticFile(`stoptime/rec${n}.jpg`)).then((t) => t.image as CanvasImageSource).catch(() => null);
  const font = useTownFonts(), r = useAsset<Rec>("v15rec", async () => { const [a, b] = await Promise.all([one(211), one(212)]); return { a: a ?? drawn(false), b: b ?? drawn(true), real: !!(a && b) }; });
  return font ? r : null;
};
const tex = (w: number, h: number, draw: (g: G) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
/** the laboratory's big screen: the picture, its number, a strip of frames with the playhead */
export const labScreen = (r: Rec, n: 211 | 212) => memo(`v15lab${n}${r.real}`, () => tex(1600, 1100, (g) => {
  g.fillStyle = "#0c131d"; g.fillRect(0, 0, 1600, 1100); const img = n === 211 ? r.a : r.b; if (r.real) g.drawImage(img, ...LABC, 30, 30, 1540, 866); else g.drawImage(img, 30, 30, 1540, 866);
  g.fillStyle = "rgba(8,14,22,.86)"; g.fillRect(30, 30, 330, 170); g.fillStyle = "#ffffff"; g.font = `900 150px ${FUN}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 195, 122);
  for (let i = 0; i < 11; i++) { const k = i - (n - 206), x = 40 + i * 139; g.fillStyle = k === 0 ? "#ffd23c" : "#2a3a4e"; g.fillRect(x, 926, 129, 144); const [sx, sy, sw, sh] = !r.real ? [420, 120, 700, 620] : i <= 5 ? [235, 270, 150, 170] : [620, 235, 310, 350]; g.drawImage(i <= 5 ? r.a : r.b, sx, sy, sw, sh, x + 7, 933, 115, 130); if (k !== 0) { g.fillStyle = "rgba(10,18,30,.55)"; g.fillRect(x + 7, 933, 115, 130); } }
}));
/** a television picture: 0 = the recording full, 1..4 = an anchor beside it, 5 = the hero's face large */
const ANCH = [{ skin: "#e3ad86", hair: "#c98f3c", top: "#c23a52", long: true, shirt: "#fff6ea" }, { skin: "#8a5a3c", hair: "#1a1210", top: "#2b3f73", shirt: "#ffffff", tie: "#e0a02c" }, { skin: "#f1c6a2", hair: "#d8d2c6", top: "#4a4e58", shirt: "#ffffff", tie: "#a8323a", specs: true }, { skin: "#c98c5d", hair: "#1d1512", top: "#2f8a72", long: true, shirt: "#fff6ea" }];
const BG = ["#1d4f8f", "#7a1f3a", "#20655e", "#5a3a8a"];
export const newsPic = (r: Rec, i: number, talk: boolean) => memo(`v15news${i}${talk}${r.real}`, () => tex(1024, 600, (g) => {
  if (i === 0) g.drawImage(r.b, 0, 0, 1024, 576);
  else if (i === 5) { const [x, y, w, h] = r.real ? FACE : [100, 30, 460, 260]; g.drawImage(r.b, x, y, w, h, 0, 0, 1024, 576); }
  else { const q = g.createLinearGradient(0, 0, 1024, 600); q.addColorStop(0, BG[i - 1]); q.addColorStop(1, "#0f1a30"); g.fillStyle = q; g.fillRect(0, 0, 1024, 600); g.fillStyle = "rgba(255,255,255,.08)"; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(k * 230 - 80, 0); g.lineTo(k * 230 + 20, 0); g.lineTo(k * 230 - 180, 600); g.lineTo(k * 230 - 280, 600); g.fill(); } const L = i % 2 === 1, ax = L ? 250 : 774; g.fillStyle = "#ffffff"; g.fillRect(L ? 470 : 24, 60, 530, 380); const [x, y, w, h] = r.real ? WIDE : [100, 40, 640, 450]; g.drawImage(r.b, x, y, w, h, L ? 480 : 34, 70, 510, 360); head(g, ax, 230, 1.45, { ...ANCH[i - 1], mouth: talk ? "talk" : "line" }); }
  g.fillStyle = "#d3202f"; g.fillRect(0, 476, 1024, 124); g.fillStyle = "#ffffff"; g.fillRect(0, 470, 1024, 8); g.font = `900 104px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BREAKING", 512, 542);
}));
/** the parts of rec212 (px of the 16:9 picture) that hold his face / him with the boy */
export const FACE: [number, number, number, number] = [690, 224, 306, 172], WIDE: [number, number, number, number] = [570, 228, 430, 303], LABC: [number, number, number, number] = [180, 180, 830, 467];
