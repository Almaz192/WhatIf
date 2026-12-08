// What If 03 "Last Human" (agent D): the store's product atlas WITHOUT words (copied from world/inv/storeTex.ts,
// productAtlas, with the made-up brand word replaced by a plain lozenge): no text anywhere on the packaging.
import * as THREE from "three";
import { memo, rng } from "../util";
import { ATLAS_N } from "../inv/storeTex";

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const tex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

const PAL = ["#e2483a", "#f2b632", "#2f8a83", "#3a62b8", "#8a3ab0", "#e86d1f", "#2fa04a", "#d8344f", "#1f2f6b", "#f4e04d", "#11a3c9", "#b8342a", "#6b3a1f", "#fdf3df", "#202020", "#e85fa0"];

/** atlas layout: 8 x 8 cells. Rows: 0-1 chip bags, 2 cereal boxes, 3 small boxes (gum / candy), 4 cans, 5 bottle
 *  labels, 6 household, 7 cups / cookies. Each cell's top-left corner (u 0..0.12, v 0.9..1) is plain background so
 *  the sides of a box can sample it. */
export function productAtlasPlain(): THREE.Texture {
  return memo("last:store:atlas", () => {
    const S = 256, c = canvas(S * ATLAS_N, S * ATLAS_N), g = c.getContext("2d")!;
    const r = rng(41);
    for (let row = 0; row < ATLAS_N; row++) for (let col = 0; col < ATLAS_N; col++) {
      const x = col * S, y = row * S, i = row * ATLAS_N + col;
      const bg = PAL[Math.floor(r() * PAL.length)];
      let fg = PAL[Math.floor(r() * PAL.length)];
      if (fg === bg) fg = PAL[(PAL.indexOf(bg) + 5) % PAL.length];
            g.save();
      g.beginPath(); g.rect(x, y, S, S); g.clip();
      g.fillStyle = bg; g.fillRect(x, y, S, S);
      const cx = x + S / 2, cy = y + S / 2;
      const light = (h: string) => (["#fdf3df", "#f4e04d", "#f2b632"].includes(h));
      const ink = light(bg) ? "#1d1510" : "#fdf3df";
      if (row <= 1) {
        // chip bag: a big oval window with chips, a swoosh band, the word
        g.fillStyle = fg; g.beginPath(); g.ellipse(cx, cy + 40, 95, 62, -0.15, 0, Math.PI * 2); g.fill();
        for (let k = 0; k < 9; k++) {
          g.fillStyle = k % 2 ? "#f2c46a" : "#e8a947";
          g.beginPath(); g.ellipse(cx - 60 + (k % 5) * 30 + r() * 8, cy + 25 + Math.floor(k / 5) * 34 + r() * 8, 22, 14, r() * 3, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = PAL[(i + 3) % PAL.length]; g.beginPath(); g.moveTo(x, y + 70); g.quadraticCurveTo(cx, y + 30, x + S, y + 80); g.lineTo(x + S, y + 112); g.quadraticCurveTo(cx, y + 62, x, y + 104); g.fill();
      } else if (row === 2) {
        // cereal box: a bowl, a sun / star, the word on a ribbon
        g.fillStyle = fg; g.beginPath(); g.arc(cx + 50, y + 70, 34, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fdf3df"; g.beginPath(); g.ellipse(cx, cy + 62, 92, 44, 0, 0, Math.PI); g.fill();
        g.fillStyle = PAL[(i + 4) % PAL.length]; g.fillRect(cx - 92, cy + 58, 184, 10);
        for (let k = 0; k < 12; k++) { g.fillStyle = k % 3 ? "#d99a3a" : "#b86e22"; g.beginPath(); g.arc(cx - 70 + r() * 140, cy + 50 + r() * 14, 9, 0, Math.PI * 2); g.fill(); }
      } else if (row === 3) {
        // small gum / candy box: stripes + a dot
        for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? fg : bg; g.fillRect(x, y + 150 + k * 26, S, 26); }
        g.fillStyle = PAL[(i + 2) % PAL.length]; g.beginPath(); g.arc(cx, y + 64, 40, 0, Math.PI * 2); g.fill();
      } else if (row === 4) {
        // can wrap: a vertical bolt / wave
        g.fillStyle = fg; g.beginPath(); g.moveTo(x, y + 150); g.bezierCurveTo(x + 80, y + 110, x + 170, y + 200, x + S, y + 140); g.lineTo(x + S, y + S); g.lineTo(x, y + S); g.fill();
        g.fillStyle = PAL[(i + 6) % PAL.length]; g.beginPath(); g.moveTo(cx + 10, y + 40); g.lineTo(cx - 30, cy + 10); g.lineTo(cx, cy + 10); g.lineTo(cx - 20, y + 220); g.lineTo(cx + 40, cy - 20); g.lineTo(cx + 8, cy - 20); g.closePath(); g.fill();
      } else if (row === 5) {
        // bottle label: band in the middle (the bottle colour above / below = bg)
        g.fillStyle = fg; g.fillRect(x, y + 70, S, 120);
        g.fillStyle = PAL[(i + 1) % PAL.length]; g.beginPath(); g.arc(cx, y + 130, 30, 0, Math.PI * 2); g.fill();
      } else if (row === 6) {
        // household: a big drop / bubbles
        g.fillStyle = fg; g.beginPath(); g.moveTo(cx, y + 50); g.bezierCurveTo(cx + 70, y + 140, cx + 60, y + 210, cx, y + 210); g.bezierCurveTo(cx - 60, y + 210, cx - 70, y + 140, cx, y + 50); g.fill();
        for (let k = 0; k < 6; k++) { g.strokeStyle = "#fdf3df"; g.lineWidth = 5; g.beginPath(); g.arc(x + 30 + r() * 196, y + 40 + r() * 180, 8 + r() * 14, 0, Math.PI * 2); g.stroke(); }
      } else {
        // cup / cookies: checker band and round cookies
        for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? fg : "#fdf3df"; g.fillRect(x + k * 32, y + 190, 32, 26); }
        for (let k = 0; k < 3; k++) { g.fillStyle = "#b8742e"; g.beginPath(); g.arc(cx - 60 + k * 60, cy + 20, 26, 0, Math.PI * 2); g.fill(); g.fillStyle = "#4a2a14"; for (let d = 0; d < 4; d++) { g.beginPath(); g.arc(cx - 70 + k * 60 + r() * 20, cy + 10 + r() * 20, 4, 0, Math.PI * 2); g.fill(); } }
      }
      // no word: a plain "brand" lozenge instead (no text anywhere)
      g.fillStyle = ink; g.globalAlpha = 0.9;
      const wy = row === 5 ? y + 108 : row === 4 ? y + 96 : row <= 1 ? y + 88 : y + 112;
      g.save(); g.translate(cx, wy); g.rotate(row <= 1 ? -0.12 : row === 4 ? -0.08 : 0);
      g.beginPath(); g.ellipse(0, 0, 62, 20, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL[(i + 5) % PAL.length]; g.beginPath(); g.ellipse(0, 0, 50, 12, 0, 0, Math.PI * 2); g.fill();
      g.restore(); g.globalAlpha = 1;
      // plain corner for the sides of boxes
      g.fillStyle = bg; g.fillRect(x, y, 30, 26);
      g.restore();
    }
    return tex(c);
  });
}

