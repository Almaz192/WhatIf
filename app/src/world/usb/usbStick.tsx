// READY
// What If 09 "Bitcoin USB" (agent A): <UsbStick>, the memory stick of the whole video. Real size in metres (66 mm long);
// wide shots use scale ~1.35. Stick space: x = along the stick (+x = the metal plug), y = up the label, z = thickness.
//   +z face = the BACK: a light label with black marker: line 1 "2016", line 2 "K7#W?9X" (reads left to right along +x)
//   -z face = the FRONT: plain blue plastic, a grip panel, scratches, a small LED (no logo). Turn it over by rotating about x.
// clean 0..1 (1 = the new stick of 2016: no dust, no scratches, and no marker label unless label = true);
// wipe 0..1 = a thumb has wiped a band of dust off the FRONT, from -x to +x.
// Export USB = sizes; everything is built once (memo) and written during render.
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { HAND } from "../../engine/fonts";

type V3 = [number, number, number];
export const USB = { w: 0.05, h: 0.0275, d: 0.0095, plugL: 0.0155, plugW: 0.0128, plugD: 0.005, x0: -0.025, x1: 0.0405 };
const PXW = 1400, PXH = Math.round((PXW * USB.h) / USB.w);

const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => memo(`usb:${key}`, () => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
});
const scratches = (g: CanvasRenderingContext2D, seed: number, n: number, col: string, w0 = 2, w1 = 5) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * PXW, y = r() * PXH, a = -0.5 + r() * 0.9 + (r() < 0.25 ? 1.2 : 0), L = 60 + r() * r() * 520, k = (r() - 0.5) * 40;
    g.strokeStyle = col; g.lineWidth = w0 + r() * (w1 - w0); g.lineCap = "round"; g.globalAlpha = 0.35 + 0.5 * r();
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + k, y + Math.sin(a) * L * 0.5 - k, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  g.globalAlpha = 1;
};
/** the marker writing: each letter a little turned / shifted, double pass so the stroke is as thick as a real marker */
const marker = (g: CanvasRenderingContext2D, s: string, cx: number, cy: number, size: number, width: number, seed: number) => {
  const r = rng(seed); r(); r();
  g.font = `${size}px "${HAND}"`; g.textBaseline = "alphabetic"; g.textAlign = "center"; g.lineJoin = "round"; g.lineCap = "round";
  const ws = [...s].map((c) => g.measureText(c).width), sum = ws.reduce((a, b) => a + b, 0), gap = (width - sum) / (s.length - 1);
  let x = cx - width / 2;
  [...s].forEach((c, i) => {
    g.save(); g.translate(x + ws[i] / 2, cy + (r() - 0.5) * size * 0.05); g.rotate((r() - 0.5) * 0.1);
    if (c === "#") { g.translate(0, -size * 0.1); g.scale(1.12, 1.3); }
    g.fillStyle = "#14141a"; g.strokeStyle = "#14141a"; g.lineWidth = size * 0.062;
    g.strokeText(c, 0, 0); g.fillText(c, 0, 0); g.restore();
    x += ws[i] + gap;
  });
};
const labelTex = () => tex("label", PXW, PXH, (g) => {
  g.clearRect(0, 0, PXW, PXH);
  g.fillStyle = "#f3ecd6"; g.beginPath(); g.roundRect(34, 34, PXW - 68, PXH - 68, 46); g.fill();
  g.save(); g.clip();
  // an old paper label: a yellowed edge, light stains, faint scratches - all well under the writing
  const v = g.createRadialGradient(PXW / 2, PXH / 2, PXH * 0.4, PXW / 2, PXH / 2, PXW * 0.56); v.addColorStop(0, "rgba(190,150,80,0)"); v.addColorStop(1, "rgba(160,115,55,0.38)");
  g.fillStyle = v; g.fillRect(0, 0, PXW, PXH);
  const r = rng(12); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(150,110,60,${0.04 + 0.06 * r()})`; g.beginPath(); g.ellipse(r() * PXW, r() * PXH, 20 + r() * 110, 14 + r() * 60, r() * 3, 0, 7); g.fill(); }
  marker(g, "2016", PXW * 0.5, PXH * 0.455, PXH * 0.47, PXW * 0.5, 5);
  marker(g, "K7#W?9X", PXW * 0.5, PXH * 0.87, PXH * 0.43, PXW * 0.86, 9);
  scratches(g, 31, 9, "rgba(255,252,240,0.85)", 1.5, 4);
  g.restore();
});
const frontTex = (clean: boolean) => tex(`front:${clean}`, PXW, PXH, (g) => {
  g.fillStyle = "#2f62b4"; g.fillRect(0, 0, PXW, PXH);
  // a recessed grip panel + ridges, and the LED window
  g.fillStyle = "#28549c"; g.beginPath(); g.roundRect(150, 120, 760, PXH - 240, 60); g.fill();
  for (let i = 0; i < 6; i++) { g.fillStyle = "#1f447f"; g.beginPath(); g.roundRect(250 + i * 100, 190, 34, PXH - 380, 17); g.fill(); g.fillStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.roundRect(286 + i * 100, 190, 8, PXH - 380, 4); g.fill(); }
  g.fillStyle = "#12233f"; g.beginPath(); g.arc(1110, PXH / 2, 44, 0, 7); g.fill(); g.fillStyle = "#8fd0ff"; g.beginPath(); g.arc(1110, PXH / 2, 28, 0, 7); g.fill();
  if (!clean) { scratches(g, 3, 46, "#b9cdea", 2, 6); scratches(g, 17, 16, "#eaf1fb", 3, 9); scratches(g, 23, 12, "#16305c", 3, 8); }
});
const dustTex = (w: number) => tex(`dust:${w}`, PXW / 2, Math.round(PXH / 2), (g) => {
  const W = PXW / 2, H = PXH / 2, r = rng(77);
  g.clearRect(0, 0, W, H);
  g.fillStyle = "rgba(196,180,150,0.34)"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(206,190,160,${0.05 + 0.12 * r()})`; g.beginPath(); g.ellipse(r() * W, r() * H, 14 + r() * 70, 8 + r() * 34, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1500; i++) { const q = r(); g.fillStyle = q < 0.7 ? `rgba(232,220,194,${0.35 + 0.5 * r()})` : `rgba(92,76,56,${0.3 + 0.4 * r()})`; g.beginPath(); g.arc(r() * W, r() * H, 0.7 + r() * r() * 3.2, 0, 7); g.fill(); }
  if (w > 0) {   // the wiped band (soft ragged edges)
    g.globalCompositeOperation = "destination-out";
    const x1 = W * (0.04 + 0.86 * (w / 24));
    for (let i = 0; i < 60; i++) { const a = r(), b = r(), x = W * 0.04 + (x1 - W * 0.04) * a, y = H * (0.5 + (b - 0.5) * 0.52); g.fillStyle = "rgba(0,0,0,0.55)"; g.beginPath(); g.ellipse(x, y, 34, 17, 0, 0, 7); g.fill(); }
    g.fillStyle = "rgba(0,0,0,0.9)"; g.beginPath(); g.roundRect(W * 0.04, H * 0.27, Math.max(1, x1 - W * 0.04), H * 0.46, 40); g.fill();
  }
});
const G = () => memo("usb:geo", () => {
  const body = new RoundedBoxGeometry(USB.w, USB.h, USB.d, 6, 0.0035);
  return {
    body, face: new THREE.PlaneGeometry(USB.w - 0.005, USB.h - 0.005), label: new THREE.PlaneGeometry(USB.w - 0.0012, USB.h - 0.0012),
    collar: new RoundedBoxGeometry(0.004, USB.plugW + 0.003, USB.plugD + 0.002, 3, 0.0008),
    top: new THREE.BoxGeometry(USB.plugL, USB.plugW, 0.0004), side: new THREE.BoxGeometry(USB.plugL, 0.0004, USB.plugD),
    tongue: new THREE.BoxGeometry(USB.plugL - 0.001, USB.plugW - 0.0012, 0.0019), pin: new THREE.BoxGeometry(0.0085, 0.0014, 0.0002),
    back: new THREE.PlaneGeometry(USB.plugD, USB.plugW), hole: new THREE.BoxGeometry(0.0024, 0.0026, 0.0006),
    ring: new THREE.TorusGeometry(0.0042, 0.0011, 10, 24),
  };
});
const std = (c: string, rough: number, metal = 0, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...o });
const M = () => memo("usb:mats", () => ({
  body: std("#2f62b4", 0.5), collar: std("#1b2c4c", 0.6),
  // bright even without an environment map: half metal + a little glow of its own
  metal: std("#dfe3e8", 0.28, 0.55, { emissive: new THREE.Color("#8f98a4"), emissiveIntensity: 0.12 }),
  hole: std("#15171b", 0.9), tongue: std("#f2f0ea", 0.6), pin: std("#e0b04a", 0.3, 0.7), ring: std("#c9ced4", 0.35, 0.6),
}));
const faceM = (key: string, map: () => THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => memo(`usb:face:${key}`, () => new THREE.MeshStandardMaterial({ map: map(), roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...o }));

export type UsbStickProps = { matrix?: THREE.Matrix4; position?: V3; rotation?: V3; scale?: number; clean?: number; label?: boolean; wipe?: number; dust?: number };
export const UsbStick: React.FC<UsbStickProps> = ({ matrix, position, rotation, scale, clean = 0, label, wipe = 0, dust = 1 }) => {
  const g = G(), m = M(), isClean = clean > 0.5, showLabel = label ?? !isClean;
  const w = Math.round(Math.min(1, Math.max(0, wipe)) * 24);
  const dustM = faceM(`dust:${w}`, () => dustTex(w), { transparent: true, depthWrite: false, roughness: 1, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  dustM.opacity = dust;
  const px = USB.w / 2 + USB.plugL / 2, zt = USB.plugD / 2, yt = USB.plugW / 2;
  const kids = (
    <>
      <mesh geometry={g.body} material={m.body} layers={NOINK} castShadow receiveShadow />
      <mesh geometry={g.face} material={faceM(`front:${isClean}`, () => frontTex(isClean))} layers={NOINK} receiveShadow position={[0, 0, -USB.d / 2 - 0.0001]} rotation={[Math.PI, 0, 0]} />
      {showLabel ? <mesh geometry={g.label} material={faceM("label", labelTex, { transparent: true, roughness: 0.85 })} layers={NOINK} receiveShadow position={[0, 0, USB.d / 2 + 0.0001]} /> : null}
      {!isClean ? <mesh geometry={g.face} material={dustM} layers={NOINK} receiveShadow position={[0, 0, -USB.d / 2 - 0.0002]} rotation={[Math.PI, 0, 0]} renderOrder={2} /> : null}
      <mesh geometry={g.collar} material={m.collar} layers={NOINK} position={[USB.w / 2 + 0.0008, 0, 0]} />
      {/* the plug: a hollow metal shell (4 thin walls), the white tongue with gold contacts, two square holes each side */}
      {[-1, 1].map((s) => <mesh key={`t${s}`} geometry={g.top} material={m.metal} layers={NOINK} castShadow position={[px, 0, s * zt]} />)}
      {[-1, 1].map((s) => <mesh key={`s${s}`} geometry={g.side} material={m.metal} layers={NOINK} position={[px, s * yt, 0]} />)}
      <mesh geometry={g.tongue} material={m.tongue} layers={NOINK} position={[px - 0.0006, 0, -0.0011]} />
      {[-1.5, -0.5, 0.5, 1.5].map((i) => <mesh key={i} geometry={g.pin} material={m.pin} layers={NOINK} position={[px + 0.0026, i * 0.0026, 0.00005]} />)}
      {[-1, 1].flatMap((s) => [-1, 1].map((q) => <mesh key={`h${s}${q}`} geometry={g.hole} material={m.hole} layers={NOINK} position={[px + 0.0012, q * 0.0031, s * (zt + 0.00005)]} />))}
      {/* the lanyard ring at the tail */}
      <mesh geometry={g.ring} material={m.ring} layers={NOINK} castShadow position={[-USB.w / 2 - 0.0022, 0, 0]} rotation={[0.5, 0, 0]} />
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
  return <group position={position} rotation={rotation} scale={scale}>{kids}</group>;
};
