// What If 08 "Infinite Luck" (agent B): s12 + s14: HIS bedroom in the evening (world/inv/bedroom.tsx, the teen's room of video 02
// re-lit for dusk: low orange sun through the window, a cool glow from the phone), the hero in bed.
//   s12 (1306-1417) "Life is perfect. Until you look at the photos.": reclined against the pillow, he scrolls the photos of his
//       wins on his phone (the screen = a gallery of small coloured thumbnails: the smiley sheet with A+, the car with its bow,
//       the old painting, the bus), smiling.
//   s14 (1540-1690): close on his face, the smile slowly fades; he sits up and turns to the old coin on the nightstand.
// Render-safe: the gallery texture is made once; the scroll is a texture offset set during render.
import React from "react";
import * as THREE from "three";
import { LookRig } from "../../engine/rig";
import { Bedroom } from "../inv/bedroom";
import { Duvet } from "../inv/bedroomDuvet";
import { ROOT_SIT } from "../inv/bedroomPoses";
import { DIM } from "../../cast/rig";
import type { PoseDef } from "../../cast/rig";
import { BR, HERO_BED } from "../inv/bedroomLayout";
import { youHead, youMats, YouProps, youPoint } from "../../cast/You";
import { Kid, kidPlaced, HERO } from "../../videos/luck/cast";
import { Coin } from "./coinA";
import { memo, rng } from "../util";
import { canvasTex } from "../sleep/nightsKit";
import { V3, blinkList, exprs, gl5, lerp, ss, toP } from "./kitB";
import { SEG } from "../../videos/luck/timeline";

const HK = HERO.height ?? 1;
export const BED_LIGHT = { gain: 1.0, tint: 0.4 };
const SUN_EVE: V3 = [-0.75, 0.22, 0.55];

// ---------------------------------------------------------------- the gallery on the phone screen
const GW = 3, THUMB = 160;
const galleryTex = () => canvasTex("luck:gallery", GW * THUMB, 9 * THUMB, (g) => {
  const r = rng(3), W = GW * THUMB, H = 9 * THUMB;
  g.fillStyle = "#101216"; g.fillRect(0, 0, W, H);
  const draw = (k: number, x: number, y: number, s: number) => {
    g.save(); g.translate(x + 4, y + 4); const w = s - 8;
    g.beginPath(); g.rect(0, 0, w, w); g.clip();
    if (k === 0) { g.fillStyle = "#fbf9f1"; g.fillRect(0, 0, w, w); g.fillStyle = "#2a3a8a"; for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { g.beginPath(); g.arc(18 + i * 20, 22 + j * 17, 4, 0, 7); g.stroke(); } g.fillStyle = "#d4262a"; g.font = "900 70px Arial"; g.fillText("A+", 34, 90); }
    else if (k === 1) { g.fillStyle = "#cfe3f2"; g.fillRect(0, 0, w, w * 0.62); g.fillStyle = "#6a8a5a"; g.fillRect(0, w * 0.62, w, w); g.fillStyle = "#c9302c"; g.fillRect(w * 0.18, w * 0.42, w * 0.64, w * 0.22); g.fillRect(w * 0.3, w * 0.3, w * 0.38, w * 0.16); g.fillStyle = "#111"; g.beginPath(); g.arc(w * 0.3, w * 0.66, 11, 0, 7); g.arc(w * 0.7, w * 0.66, 11, 0, 7); g.fill(); g.fillStyle = "#ffd23a"; g.fillRect(w * 0.46, w * 0.22, w * 0.08, w * 0.1); }
    else if (k === 2) { g.fillStyle = "#b08a2e"; g.fillRect(0, 0, w, w); g.fillStyle = "#9a9486"; g.fillRect(12, 12, w - 24, (w - 24) * 0.55); g.fillStyle = "#c9a24a"; g.fillRect(12, 12 + (w - 24) * 0.55, w - 24, (w - 24) * 0.45); g.fillStyle = "#6b4a36"; g.fillRect(w * 0.55, w * 0.5, 30, 22); }
    else if (k === 3) { g.fillStyle = "#cfe3f2"; g.fillRect(0, 0, w, w); g.fillStyle = "#2f6fa8"; g.fillRect(8, w * 0.28, w - 16, w * 0.42); g.fillStyle = "#1c2430"; for (let i = 0; i < 4; i++) g.fillRect(16 + i * 34, w * 0.34, 26, 24); g.fillStyle = "#111"; g.beginPath(); g.arc(w * 0.28, w * 0.72, 11, 0, 7); g.arc(w * 0.74, w * 0.72, 11, 0, 7); g.fill(); g.fillStyle = "#6e6e72"; g.fillRect(0, w * 0.78, w, w); }
    else if (k === 4) { g.fillStyle = "#e8e4dc"; g.fillRect(0, 0, w, w); g.fillStyle = "#3fd0ff"; g.fillRect(0, 0, w, 20); g.fillStyle = "#ff6a8a"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(30 + i * 24, 80 + (i % 2) * 24, 12, 0, 7); g.fill(); } g.fillStyle = "#ffd24a"; g.fillRect(50, 90, 40, 40); }
    else { const h = Math.floor(r() * 360); g.fillStyle = `hsl(${h},55%,62%)`; g.fillRect(0, 0, w, w); g.fillStyle = `hsl(${(h + 40) % 360},50%,38%)`; g.fillRect(0, w * 0.6, w, w); g.fillStyle = "#fff8"; g.beginPath(); g.arc(w * 0.3 + r() * 40, w * 0.3, 14 + r() * 8, 0, 7); g.fill(); }
    g.restore();
  };
  const order = [0, 1, 5, 2, 3, 5, 4, 5, 0, 3, 1, 5, 2, 5, 4, 1, 5, 3, 0, 5, 2, 4, 5, 1, 3, 5, 0];
  for (let i = 0; i < 27; i++) draw(order[i], (i % GW) * THUMB, Math.floor(i / GW) * THUMB, THUMB);
}, [1, 1]);

const PH = { w: 0.072, h: 0.152, d: 0.008 };
/** the phone: body + a gallery screen scrolled by `scroll` (0..1 of the spare height); matrix = its world placement (screen toward +z) */
export const GalleryPhone: React.FC<{ matrix: THREE.Matrix4; scroll: number; glow?: number; size?: number }> = ({ matrix, scroll, glow = 1.15, size = 1 }) => {
  const tex = galleryTex();
  const M = React.useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#1e2026", roughness: 0.35, metalness: 0.3 }), scr: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: tex, emissiveIntensity: glow, roughness: 0.2 }) }), [tex, glow]);
  const visible = (PH.h - 0.012) / (PH.w - 0.008) / (9 / GW);       // screen height / texture height
  tex.repeat.set(1, visible); tex.offset.set(0, 1 - visible - scroll * (1 - visible));
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <group scale={size}>
      <mesh material={M.body}><boxGeometry args={[PH.w, PH.h, PH.d]} /></mesh>
      <mesh material={M.scr} position={[0, 0, PH.d / 2 + 0.0005]}><planeGeometry args={[PH.w - 0.008, PH.h - 0.012]} /></mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the hero in bed
/** reclined against the pillow (rec 1) -> sitting up (rec 0): legs straight along the mattress, the pelvis on it */
export const reclinePose = (rec: number): PoseDef => {
  const pel = lerp(-8, -44, rec), a = (pel * Math.PI) / 180, ry = ROOT_SIT - 0.02, rz = 0;
  const leg = (sd: 1 | -1) => {
    const hx = sd * DIM.hipX, hy = DIM.pelvisY + ry + DIM.hipY * Math.cos(a), hz = rz + DIM.hipY * Math.sin(a);
    return { ankle: [hx + sd * 0.01, hy - 0.012, hz + 0.725] as V3, pole: [sd * 0.2, hy + 1.0, hz + 0.6] as V3, toe: -70, yaw: 14 };
  };
  return { root: [0, ry, rz], pelvis: [pel, 0, 0], spine: [lerp(6, 2, rec), 0, 0], neck: [lerp(10, 22, rec), 0, 0], head: [lerp(2, 8, rec), 0, 0], ikFL: leg(1), ikFR: leg(-1) };
};
export const bedHero = (f: number) => {
  const s12 = f < SEG.s13;
  const rec = 1;
  const turn = ss(SEG.s14 + 66, SEG.s14 + 100, f);
  const look: [number, number, number] = s12 ? [lerp(-4, 4, ss(1306, 1417, f)), -6 + Math.sin(f * 0.05) * 1.5, 0] : [lerp(0, 88, turn), lerp(-6, -4, turn), 0];
  return { rec, look, position: [s12 ? HERO_BED[0] : HERO_BED[0] + 0.32, 0, -1.72] as V3 };
};

export const BedScene: React.FC<{ f: number; coin?: boolean; frozen?: number }> = ({ f, coin = false }) => {
  const h = bedHero(f);
  const base: Omit<YouProps, "seed"> = { pose: reclinePose(h.rec), t: f / 30, look: h.look, position: h.position, rotationY: 0, light: BED_LIGHT };
  const kp = kidPlaced("hero", base);
  // the phone: in front of the face, 0.4 m away, a little below the eyes, its screen toward the face; the hands hold its lower corners
  const low = ss(SEG.s14 + 8, SEG.s14 + 34, f);
  const hm = youMats(kp).head;
  const phoneM = new THREE.Matrix4().copy(hm).multiply(new THREE.Matrix4().compose(new THREE.Vector3(0.0, -0.2 - 0.22 * low, 0.34 - 0.05 * low), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7 - 0.5 * low, Math.PI, 0)), new THREE.Vector3(1, 1, 1)));
  const corner = (sx: number): V3 => { const v = new THREE.Vector3(sx * 0.05, -0.06, -0.003).applyMatrix4(phoneM); return [v.x, v.y, v.z]; };
  const showPhone = true;
  const reachOf = (sx: number) => {
    const w = corner(sx), p = toP(w, h.position, 0, HK);
    return { hand: p, pole: toP([w[0] + sx * 0.5, w[1] - 0.2, w[2] - 0.3], h.position, 0, HK), rot: [-50, sx * -70, sx * 20] as V3 };
  };
  const placed = { ...base, reachL: showPhone ? reachOf(-1) : undefined, reachR: showPhone ? reachOf(1) : undefined };
  const e = f < SEG.s14
    ? exprs(f, [[1306, "smile"], [1348, "smile"], [1372, "smile"], [1396, "smile"]], blinkList(1306, SEG.s14, 62, 27))
    : exprs(f, [[SEG.s14, "smile"], [SEG.s14 + 34, "neutral"], [SEG.s14 + 56, "sad"]], blinkList(SEG.s14, SEG.s14 + 160, 70, 38));
  const scroll = f < 1417 ? ((f - 1310) * 0.011) % 1 : 0.5;
  const sc = Math.abs(((scroll * 2) % 2) - 1);
  const duvetTop = -1.55;
  const head = youHead(kp);
  void head; void youPoint;
  const dusk = SUN_EVE;
  return (
    <>
      <LookRig look="sunset" background={false} sunWorld={dusk} target={[-1.1, 0.8, -1.4]} shadowSize={4.5} keyI={2.4} keyColor="#ff9a5a" fillI={0.8} />
      <Bedroom f={f} />
      <Duvet body={kp} top={duvetTop} />
      <Kid who="hero" {...placed} expr={e.expr} blink={e.blink} />
      {showPhone ? <GalleryPhone matrix={phoneM} scroll={sc} size={1.7} /> : null}
      {showPhone ? <pointLight position={[phoneM.elements[12], phoneM.elements[13] + 0.05, phoneM.elements[14] - 0.12 * 0]} color="#9fd0ff" intensity={0.8} distance={1.6} decay={1.5} /> : null}
      <pointLight position={[-0.5, 0.9, -1.8]} color="#ffb870" intensity={5} distance={3.5} decay={1.6} />
      {coin ? <pointLight position={[-0.47, 0.82, -1.95]} color="#ffd9a0" intensity={3.2} distance={1.3} decay={1.6} /> : null}
      {coin ? <Coin position={[BR.stand.x0 + 0.14, BR.stand.h + 0.052, BR.stand.z0 + 0.205]} rotation={[Math.PI / 2 - 0.2, 0, 0]} scale={3.2} /> : null}
    </>
  );
};
void gl5; void memo;
