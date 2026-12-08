// What If 02 "Invisible", segment 3 (agent C): canvas textures of the night convenience store - a product atlas of
// MADE-UP packaging (nonsense brand words only, no real brands), a made-up banknote, vinyl floor tiles, acoustic
// ceiling tiles, shelf price strips and the gum / candy wall. Built once per page (memo) during render.
import * as THREE from "three";
import { DISPLAY } from "../../engine/fonts";
import { memo, rng } from "../util";

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const tex = (c: HTMLCanvasElement, srgb = true, repeat = false) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
};

/** nonsense brand words (no real brand) */
const WORDS = ["ZORP", "BLIX", "FRUBB", "WOMBO", "PIXO", "GLUMO", "YUMBA", "TAZZO", "KRUNK", "FLAMO", "SNIZZ", "BOPPA", "QUIBB", "MUZZO", "DRIZZ", "ZAPPO",
  "NOMIX", "CHUBZ", "LOOPO", "FIZZA", "GRAMBO", "PLUMO", "SKADO", "VROOM"];
const PAL = ["#e2483a", "#f2b632", "#2f8a83", "#3a62b8", "#8a3ab0", "#e86d1f", "#2fa04a", "#d8344f", "#1f2f6b", "#f4e04d", "#11a3c9", "#b8342a", "#6b3a1f", "#fdf3df", "#202020", "#e85fa0"];

/** atlas layout: 8 x 8 cells. Rows: 0-1 chip bags, 2 cereal boxes, 3 small boxes (gum / candy), 4 cans, 5 bottle
 *  labels, 6 household, 7 cups / cookies. Each cell's top-left corner (u 0..0.12, v 0.9..1) is plain background so
 *  the sides of a box can sample it. */
export const ATLAS_N = 8;
export function productAtlas(): THREE.Texture {
  return memo("inv:store:atlas", () => {
    const S = 256, c = canvas(S * ATLAS_N, S * ATLAS_N), g = c.getContext("2d")!;
    const r = rng(41);
    for (let row = 0; row < ATLAS_N; row++) for (let col = 0; col < ATLAS_N; col++) {
      const x = col * S, y = row * S, i = row * ATLAS_N + col;
      const bg = PAL[Math.floor(r() * PAL.length)];
      let fg = PAL[Math.floor(r() * PAL.length)];
      if (fg === bg) fg = PAL[(PAL.indexOf(bg) + 5) % PAL.length];
      const word = WORDS[(i * 7 + row) % WORDS.length];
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
      // the word (made-up brand)
      const fs = word.length > 5 ? 52 : 62;
      g.font = `${fs}px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle";
      const wy = row === 5 ? y + 108 : row === 4 ? y + 96 : row <= 1 ? y + 88 : y + 112;
      g.lineWidth = 9; g.strokeStyle = light(ink) ? "#1d1510" : "#fdf3df"; g.lineJoin = "round";
      g.save(); g.translate(cx, wy); g.rotate(row <= 1 ? -0.12 : row === 4 ? -0.08 : 0);
      g.strokeText(word, 0, 0); g.fillStyle = ink; g.fillText(word, 0, 0);
      g.restore();
      // plain corner for the sides of boxes
      g.fillStyle = bg; g.fillRect(x, y, 30, 26);
      g.restore();
    }
    return tex(c);
  });
}

/** the made-up banknote: pale green paper, a darker guilloche border, an oval medallion with a generic profile, a
 *  seal and the value in the corners (no real currency) */
export function billTexture(): THREE.Texture {
  return memo("inv:store:bill", () => {
    const W = 512, H = 220, c = canvas(W, H), g = c.getContext("2d")!;
    g.fillStyle = "#dfe8cf"; g.fillRect(0, 0, W, H);
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, "#cfdcbd"); grd.addColorStop(0.5, "#e6eed6"); grd.addColorStop(1, "#c9d8b6");
    g.fillStyle = grd; g.fillRect(8, 8, W - 16, H - 16);
    g.strokeStyle = "#4f7a52"; g.lineWidth = 3; g.strokeRect(12, 12, W - 24, H - 24);
    g.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      for (let x = 14; x < W - 14; x += 2) { const yy = 22 + k * 3 + 4 * Math.sin(x * 0.18 + k); x === 14 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
      g.stroke(); g.beginPath();
      for (let x = 14; x < W - 14; x += 2) { const yy = H - 22 - k * 3 + 4 * Math.sin(x * 0.18 + k); x === 14 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
      g.stroke();
    }
    // medallion with a generic profile
    g.fillStyle = "#b9cba3"; g.beginPath(); g.ellipse(W / 2, H / 2, 62, 76, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#3f6a45"; g.lineWidth = 4; g.stroke();
    g.fillStyle = "#5c8160"; g.beginPath(); g.arc(W / 2 + 4, H / 2 - 14, 26, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(W / 2 - 34, H / 2 + 64); g.quadraticCurveTo(W / 2, H / 2 + 6, W / 2 + 36, H / 2 + 64); g.fill();
    // seal and the value
    g.strokeStyle = "#3f6a45"; g.lineWidth = 3; g.beginPath(); g.arc(120, H / 2, 30, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.beginPath(); g.moveTo(120 + Math.cos(a) * 18, H / 2 + Math.sin(a) * 18); g.lineTo(120 + Math.cos(a) * 28, H / 2 + Math.sin(a) * 28); g.stroke(); }
    g.fillStyle = "#355e3c"; g.font = `44px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("20", 52, 52); g.fillText("20", W - 52, H - 48); g.fillText("20", W - 60, 54);
    g.font = `30px "${DISPLAY}"`; g.fillText("20", 390, H / 2 + 4);
    return tex(c);
  });
}

/** vinyl floor tiles: 4 x 4 tiles of 30 cm (the texture spans 1.2 m), off-white with speckles, every other tile a
 *  touch warmer, fine grout lines, scuffs */
export function floorTexture(): THREE.Texture {
  return memo("inv:store:floor", () => {
    const S = 1024, c = canvas(S, S), g = c.getContext("2d")!, r = rng(7), T = S / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? "#e9e5dc" : "#dcd8cf"; g.fillRect(i * T, j * T, T, T);
      for (let k = 0; k < 900; k++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(90,84,76,0.22)" : v < 0.8 ? "rgba(140,130,118,0.2)" : "rgba(255,255,255,0.35)"; g.fillRect(i * T + r() * T, j * T + r() * T, 1 + r() * 2.2, 1 + r() * 2.2); }
    }
    for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(60,55,50,${0.05 + r() * 0.06})`; g.lineWidth = 2 + r() * 5; g.beginPath(); const x = r() * S, y = r() * S; g.moveTo(x, y); g.quadraticCurveTo(x + r() * 80 - 40, y + r() * 80 - 40, x + r() * 140 - 70, y + r() * 140 - 70); g.stroke(); }
    g.strokeStyle = "rgba(70,64,58,0.55)"; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, S); g.stroke(); g.beginPath(); g.moveTo(0, i * T); g.lineTo(S, i * T); g.stroke(); }
    return tex(c, true, true);
  });
}

/** acoustic ceiling tiles: 2 x 2 tiles of 60 cm (the texture spans 1.2 m), pinholes, a thin grid */
export function ceilingTexture(): THREE.Texture {
  return memo("inv:store:ceil", () => {
    const S = 512, c = canvas(S, S), g = c.getContext("2d")!, r = rng(9);
    g.fillStyle = "#ecebe6"; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(120,118,110,${0.25 + r() * 0.3})`; g.fillRect(r() * S, r() * S, 1.4, 1.4); }
    g.fillStyle = "#c9c8c2";
    for (let i = 0; i <= 2; i++) { g.fillRect(i * (S / 2) - 3, 0, 6, S); g.fillRect(0, i * (S / 2) - 3, S, 6); }
    return tex(c, true, true);
  });
}

/** the shelf edge strip: a white rail with small yellow / white price tags (no readable text) */
export function stripTexture(): THREE.Texture {
  return memo("inv:store:strip", () => {
    const W = 1024, H = 32, c = canvas(W, H), g = c.getContext("2d")!, r = rng(3);
    g.fillStyle = "#f1efe8"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#c8c4ba"; g.fillRect(0, 0, W, 3); g.fillRect(0, H - 3, W, 3);
    for (let x = 10; x < W - 40; x += 50 + r() * 50) {
      g.fillStyle = r() < 0.3 ? "#f4d84a" : "#ffffff"; g.fillRect(x, 6, 34, 20);
      g.fillStyle = "#2a2a2a"; g.fillRect(x + 4, 10, 14 + r() * 12, 3); g.fillRect(x + 4, 16, 22, 6);
    }
    return tex(c, true, true);
  });
}

/** a dark night window: deep blue, a sodium street lamp glow and a few lit windows across the street */
export function nightTexture(): THREE.Texture {
  return memo("inv:store:night", () => {
    const W = 512, H = 512, c = canvas(W, H), g = c.getContext("2d")!, r = rng(5);
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#0b1430"); sky.addColorStop(0.55, "#16234a"); sky.addColorStop(1, "#1b1b26");
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = "#0a0d18"; g.fillRect(0, 190, W, 230);
    for (let k = 0; k < 14; k++) { g.fillStyle = r() < 0.6 ? "#f2c66d" : "#9fc4ff"; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(20 + r() * 470, 210 + r() * 170, 18, 24); }
    g.globalAlpha = 1;
    const lamp = g.createRadialGradient(380, 150, 4, 380, 150, 120); lamp.addColorStop(0, "rgba(255,200,120,1)"); lamp.addColorStop(0.2, "rgba(255,170,90,0.45)"); lamp.addColorStop(1, "rgba(255,150,80,0)");
    g.fillStyle = lamp; g.fillRect(240, 20, 280, 280);
    g.fillStyle = "#151515"; g.fillRect(376, 150, 6, 362);
    g.fillStyle = "#202024"; g.fillRect(0, 420, W, 92);
    return tex(c);
  });
}

/** a neon sign as an emissive mask (white on black): a coffee cup with steam (no words) */
export function neonCupTexture(): THREE.Texture {
  return memo("inv:store:neon", () => {
    const W = 256, H = 256, c = canvas(W, H), g = c.getContext("2d")!;
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#fff"; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(62, 120); g.lineTo(74, 210); g.lineTo(162, 210); g.lineTo(174, 120); g.closePath(); g.stroke();
    g.beginPath(); g.arc(184, 152, 24, -1.3, 1.3); g.stroke();
    g.beginPath(); g.moveTo(50, 228); g.lineTo(190, 228); g.stroke();
    for (let k = 0; k < 3; k++) { g.beginPath(); const x = 90 + k * 28; g.moveTo(x, 100); g.bezierCurveTo(x - 16, 80, x + 16, 60, x, 34); g.stroke(); }
    return tex(c);
  });
}

/** the light-box sign over the doors (a generic name, no brand) and the OPEN neon in the window */
export function signTexture(): THREE.Texture {
  return memo("inv:store:sign", () => {
    const W = 1024, H = 160, c = canvas(W, H), g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#2f8a83"); gr.addColorStop(1, "#226a65");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#f2b632"; g.fillRect(0, H - 14, W, 14);
    g.font = `96px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 10; g.strokeStyle = "#1d1510"; g.lineJoin = "round"; g.strokeText("MINI MART", W / 2, H / 2 - 2);
    g.fillStyle = "#fdf3df"; g.fillText("MINI MART", W / 2, H / 2 - 2);
    g.font = `40px "${DISPLAY}"`; g.fillStyle = "#f2b632"; g.fillText("24", 70, H / 2); g.fillText("24", W - 70, H / 2);
    return tex(c);
  });
}
export function openNeonTexture(): THREE.Texture {
  return memo("inv:store:openNeon", () => {
    const W = 512, H = 200, c = canvas(W, H), g = c.getContext("2d")!;
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#fff"; g.lineWidth = 8; g.lineJoin = "round";
    g.strokeRect(14, 14, W - 28, H - 28);
    g.font = `120px "${DISPLAY}"`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 7; g.strokeText("OPEN", W / 2, H / 2 + 6);
    return tex(c);
  });
}
