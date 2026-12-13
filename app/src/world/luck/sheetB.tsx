// What If 08 "Infinite Luck" (agent B): the bubble answer sheet. Our own design (no real test name, no brand): "ANSWER SHEET",
// a name line, three sections of rows with the bubbles A B C D, row numbers on the left. The hero fills 12 bubbles that form a
// smiling face (eyes + a smile on the 12 x 18 bubble lattice); the graded variants carry a huge red "A+" with "100/100", or
// the friend's red "F". Textures are canvas textures made once per variant; the filling is done by little discs (render-safe:
// scale = f(frame), no effects, no per-frame canvas drawing).
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo } from "../util";
import type { V3 } from "./kitB";

export const SHEET = { w: 0.21, h: 0.297 };
const COLS = 12, ROWS = 18, PX = 0.0125, PY = 0.0125, X0 = 0.0455, Y0 = 0.0605;   // lattice (m, from the sheet's top-left)
/** centre of bubble (col 0..11, row 0..17) in sheet-local metres (x right, y up, origin = the sheet centre) */
export const bubbleLocal = (col: number, row: number): [number, number] => [X0 + col * PX - SHEET.w / 2, SHEET.h / 2 - (Y0 + row * PY)];
/** the smiley: eyes first (left eye, right eye), then the smile from left to right */
export const SMILEY: [number, number][] = [
  [3, 6], [3, 7], [8, 6], [8, 7],
  [2, 10], [3, 11], [4, 12], [5, 12], [6, 12], [7, 12], [8, 11], [9, 10],
];
const isSmiley = (c: number, r: number) => SMILEY.some(([a, b]) => a === c && b === r);

/** the back of a sheet: plain paper; the big red mark of the graded sheet shows through faintly (mirrored) */
const backTex = (variant: SheetVariant) => memo(`luck:sheetBack:${variant}`, () => {
  const W = 256, H = 362, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(120,100,70,${0.03 * rnd(k + 9)})`; g.fillRect(rnd(k * 5) * W, rnd(k * 11) * H, 2, 2); }
  if (variant === "graded" || variant === "friendF") {
    // drawn as on the front (same uv): seen from behind it reads mirrored, like ink showing through
    g.filter = "blur(7px)"; g.fillStyle = "rgba(200,60,50,0.09)"; g.font = "900 120px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(variant === "graded" ? "A+" : "F", W * 0.56, H * 0.26);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
});

export type SheetVariant = "blank" | "smiley" | "graded" | "friendWork" | "friendF";
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const sheetTex = (variant: SheetVariant) => memo(`luck:sheet:${variant}`, () => {
  const S = 4900, W = Math.round(SHEET.w * S), H = Math.round(SHEET.h * S), m = (v: number) => v * S;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbf9f1"; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 1800; k++) { g.fillStyle = `rgba(120,100,70,${0.035 * rnd(k)})`; g.fillRect(rnd(k * 3) * W, rnd(k * 7) * H, 2, 2); }
  const ink = "#2a3a8a", dark = "#1d2230";
  // header
  g.fillStyle = ink; g.font = `bold ${m(0.0145)}px Arial, Helvetica, sans-serif`; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillText("ANSWER SHEET", W / 2, m(0.0235));
  g.fillRect(m(0.02), m(0.0295), W - m(0.04), m(0.0012));
  g.font = `bold ${m(0.0058)}px Arial, Helvetica, sans-serif`; g.textAlign = "left";
  g.fillText("NAME", m(0.02), m(0.0405)); g.fillRect(m(0.043), m(0.0415), m(0.07), m(0.0007));
  g.fillText("DATE", m(0.125), m(0.0405)); g.fillRect(m(0.147), m(0.0415), m(0.042), m(0.0007));
  // column letters + section rules
  g.textAlign = "center"; g.font = `bold ${m(0.0052)}px Arial, Helvetica, sans-serif`;
  for (let col = 0; col < COLS; col++) g.fillText("ABCD"[col % 4], m(X0 + col * PX), m(Y0 - 0.0105));
  g.fillStyle = "rgba(42,58,138,0.35)";
  for (const s of [4, 8]) g.fillRect(m(X0 + (s - 0.5) * PX) - 1, m(Y0 - 0.014), 2, m(ROWS * PY));
  // rows
  const r = (i: number) => rnd(i + 11);
  for (let row = 0; row < ROWS; row++) {
    g.fillStyle = ink; g.textAlign = "right"; g.font = `${m(0.0055)}px Arial, Helvetica, sans-serif`;
    g.fillText(String(row + 1), m(X0 - 0.0095), m(Y0 + row * PY) + m(0.002));
    for (let col = 0; col < COLS; col++) {
      const x = m(X0 + col * PX), y = m(Y0 + row * PY), rad = m(0.0042);
      let filled = false;
      if (variant === "smiley" || variant === "graded") filled = isSmiley(col, row);
      if (variant === "friendF" || variant === "friendWork") filled = col % 4 === Math.floor(r(row * 12 + col) * 4) && row < 14;   // he filled in an answer on every row he reached (all wrong)
      g.beginPath(); g.ellipse(x + (r(row * 12 + col) - 0.5) * 2, y, rad, rad, 0, 0, Math.PI * 2);
      if (filled) { g.fillStyle = dark; g.fill(); }
      else { g.strokeStyle = ink; g.lineWidth = m(0.0007); g.stroke(); g.fillStyle = "rgba(42,58,138,0.55)"; g.font = `${m(0.0044)}px Arial, Helvetica, sans-serif`; g.textAlign = "center"; g.fillText("ABCD"[col % 4], x, y + m(0.0016)); }
    }
  }
  const stamp = (txt: string, cx: number, cy: number, size: number, rot: number, ring: boolean) => {
    g.save(); g.translate(m(cx), m(cy)); g.rotate(rot);
    g.strokeStyle = "#d4262a"; g.fillStyle = "#d4262a"; g.lineCap = "round";
    if (ring) { g.lineWidth = m(0.0055); g.beginPath(); g.ellipse(0, 0, m(size * 0.78), m(size * 0.66), -0.08, 0.25, Math.PI * 2 - 0.18); g.stroke(); }
    g.font = `900 ${m(size)}px 'Arial Black', Arial, Helvetica, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(txt, 0, m(size * 0.04));
    g.restore();
  };
  if (variant === "graded") {
    stamp("A+", 0.118, 0.075, 0.098, -0.14, true);
    g.save(); g.translate(m(0.152), m(0.1225)); g.rotate(-0.14); g.fillStyle = "#d4262a"; g.font = `800 ${m(0.0185)}px Arial, Helvetica, sans-serif`; g.textAlign = "center"; g.fillText("100/100", 0, 0); g.restore();
  }
  if (variant === "friendF") {
    stamp("F", 0.118, 0.085, 0.108, 0.1, true);
    g.save(); g.translate(m(0.152), m(0.137)); g.rotate(0.1); g.fillStyle = "#d4262a"; g.font = `800 ${m(0.0165)}px Arial, Helvetica, sans-serif`; g.textAlign = "center"; g.fillText("31/100", 0, 0); g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
});

/** the sheet lying flat on a desk: position = its centre on the desk top; yaw about y (rad); readable from the +z side (top toward -z) */
/** `back`: the print only on the front (+z) face, the back face plain paper with a faint show-through (sheets held up to a face) */
export const AnswerSheet: React.FC<{ p: V3; yaw?: number; variant?: SheetVariant; scale?: number; fill?: (i: number) => number; discs?: boolean; rot?: V3; back?: boolean }> = ({ p, yaw = 0, variant = "blank", scale = 1, fill, discs = false, rot, back = false }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: sheetTex(variant), roughness: 0.88, side: back ? THREE.FrontSide : THREE.DoubleSide }), [variant, back]);
  const bm = useMemo(() => (back ? new THREE.MeshStandardMaterial({ map: backTex(variant), roughness: 0.9, side: THREE.BackSide }) : null), [variant, back]);
  const dm = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1d2230", roughness: 0.5 }), []);
  const dg = useMemo(() => memo("luck:sheet:disc", () => new THREE.CylinderGeometry(0.0042, 0.0042, 0.002, 18)), []);
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={scale}>
      <group rotation={rot ?? [-Math.PI / 2, 0, 0]}>
        <mesh material={mat}><planeGeometry args={[SHEET.w, SHEET.h]} /></mesh>
        {bm ? <mesh material={bm}><planeGeometry args={[SHEET.w, SHEET.h]} /></mesh> : null}
        {discs && fill ? SMILEY.map(([c, r], i) => {
          const k = fill(i); if (k <= 0.001) return null;
          const [lx, ly] = bubbleLocal(c, r);
          // lying 5 mm above the paper (the sheet's +z is up when laid flat), growing from the bubble centre
          return <mesh key={i} geometry={dg} material={dm} position={[lx, ly, 0.005]} rotation={[Math.PI / 2, 0, 0]} scale={[k, 1, k]} />;
        }) : null}
      </group>
    </group>
  );
};
/** world position of a smiley bubble for a flat sheet at p (yaw 0, rot default): the pencil tip target */
export const bubbleWorld = (p: V3, i: number, yaw = 0, scale = 1): V3 => {
  const [c, r] = SMILEY[i], [lx, ly] = bubbleLocal(c, r);
  const x = lx * scale, z = -ly * scale, cs = Math.cos(yaw), sn = Math.sin(yaw);
  return [p[0] + x * cs + z * sn, p[1], p[2] - x * sn + z * cs];
};
