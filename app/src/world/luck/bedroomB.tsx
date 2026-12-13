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
import type { IK, PoseDef } from "../../cast/rig";
import type { ExprName } from "../../cast/face";
import { BR, HERO_BED } from "../inv/bedroomLayout";
import { youHead, youMats, YouProps, youPoint } from "../../cast/You";
import { Kid, kidPlaced, HERO } from "../../videos/luck/cast";
import { Coin } from "./coinA";
import { memo, rng } from "../util";
import { canvasTex } from "../sleep/nightsKit";
import { V3, aimMat, exprs, gl5, lerp, lerp3, mixMat, ptIn, ss, toP } from "./kitB";
import { SEG } from "../../videos/luck/timeline";

const HK = HERO.height ?? 1;
export const BED_LIGHT = { gain: 1.0, tint: 0.4 };
const SUN_EVE: V3 = [-0.75, 0.22, 0.55];

// ---------------------------------------------------------------- the gallery on the phone screen
const GW = 3, ROWS = 18, THUMB = 160;
const galleryTex = () => canvasTex("luck:gallery18", GW * THUMB, ROWS * THUMB, (g) => {
  const r = rng(3), W = GW * THUMB, H = ROWS * THUMB;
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
  for (let i = 0; i < GW * ROWS; i++) draw(order[i % order.length], (i % GW) * THUMB, Math.floor(i / GW) * THUMB, THUMB);
}, [1, 1]);

const PH = { w: 0.072, h: 0.152, d: 0.008 };
/** the phone: body + a gallery screen scrolled by `scroll` (0..1 of the spare height); matrix = its world placement (screen toward +z) */
export const GalleryPhone: React.FC<{ matrix: THREE.Matrix4; scroll: number; glow?: number; size?: number }> = ({ matrix, scroll, glow = 1.15, size = 1 }) => {
  const tex = galleryTex();
  const M = React.useMemo(() => ({ body: new THREE.MeshStandardMaterial({ color: "#1e2026", roughness: 0.35, metalness: 0.3 }), scr: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: tex, emissiveIntensity: glow, roughness: 0.2 }) }), [tex, glow]);
  const visible = (PH.h - 0.012) / (PH.w - 0.008) / (ROWS / GW);       // screen height / texture height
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

/** a closed hardcover lying on the nightstand (it also covers the room's own little phone prop there: one phone on the stand, his) */
const STAND_BOOK = { x: BR.stand.x1 - 0.13, z: BR.stand.z1 - 0.13, w: 0.15, d: 0.21, h: 0.028 };
const Book: React.FC = () => {
  const M = React.useMemo(() => ({ cover: new THREE.MeshStandardMaterial({ color: "#2f5d62", roughness: 0.7 }), pages: new THREE.MeshStandardMaterial({ color: "#efe6d2", roughness: 0.9 }) }), []);
  const b = STAND_BOOK, y0 = BR.stand.h, t = 0.004;
  return (
    <group position={[b.x, y0, b.z]} rotation={[0, 0.06, 0]}>
      <mesh material={M.cover} position={[0, t / 2, 0]} castShadow><boxGeometry args={[b.w, t, b.d]} /></mesh>
      <mesh material={M.cover} position={[0, b.h - t / 2, 0]} castShadow><boxGeometry args={[b.w, t, b.d]} /></mesh>
      <mesh material={M.cover} position={[-b.w / 2 + t / 2, b.h / 2, 0]}><boxGeometry args={[t, b.h, b.d]} /></mesh>
      <mesh material={M.pages} position={[0.002, b.h / 2, 0]}><boxGeometry args={[b.w - t - 0.008, b.h - 2 * t, b.d - 0.008]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the hero in bed
/** reclined against the pillow (rec 1) -> sitting up (rec 0): legs straight along the mattress, the pelvis on it */
export const reclinePose = (rec: number, twist = 0, bend = 0): PoseDef => {
  const pel = lerp(-8, -44, rec), a = (pel * Math.PI) / 180, ry = ROOT_SIT - 0.02, rz = 0;
  const leg = (sd: 1 | -1) => {
    const hx = sd * DIM.hipX, hy = DIM.pelvisY + ry + DIM.hipY * Math.cos(a), hz = rz + DIM.hipY * Math.sin(a);
    return { ankle: [hx + sd * 0.01, hy - 0.012, hz + 0.725] as V3, pole: [sd * 0.2, hy + 1.0, hz + 0.6] as V3, toe: -70, yaw: 14 };
  };
  return { root: [0, ry, rz], pelvis: [pel, 0, 0], spine: [lerp(6, 2, rec) + bend * 0.4, twist, -bend], neck: [lerp(10, 22, rec), twist * 0.3, bend * 0.5], head: [lerp(2, 8, rec), 0, 0], ikFL: leg(1), ikFR: leg(-1) };
};

// beats (old frames, the scene clock): s12 1306-1417 (+ ext "photos" 1417-1447), s14 1540-1690
export const BB = {
  raise0: 1366, raise1: 1390,                     // "Until you look at the photos": he lifts the phone to his face
  notice: 1432,                                   // ext: he stops scrolling on one photo
  lower0: 1594, lower1: 1616,                     // s14: the phone sinks to his lap
  sit0: 1610, sit1: 1640,                         // he sits up and turns toward the nightstand
  free: 1618,                                     // the right hand lets go of the phone
  put0: 1622, put1: 1646,                         // the left hand carries the phone over and lays it on the nightstand (tap at put1)
  back0: 1654, back1: 1676,                       // the left hand comes back to his lap
};
const S14 = SEG.s14;
/** where he lies (s12) / sits (s14: closer to the nightstand for the close-up) */
const bedPos = (f: number): V3 => [f < SEG.s13 + 40 ? HERO_BED[0] : HERO_BED[0] + 0.32, 0, -1.72];
/** the gallery scroll: thumb flicks (each 1.4 rows, eased over 9 frames) */
const FLICKS = [1314, 1334, 1352, 1394, 1408, 1419, 1427];
const scrollAt = (f: number) => Math.min(1, FLICKS.reduce((a, c) => a + 0.105 * ss(c, c + 9, f), 0));
const thumbAt = (f: number) => FLICKS.reduce((a, c) => a + Math.sin(Math.PI * ss(c - 3, c + 9, f)), 0);
// spine-local phone spots (person units): low on the chest, up in front of the face, on the lap
const PH_LOW: V3 = [0.0, 0.14, 0.33], PH_UP: V3 = [0.0, 0.3, 0.4], PH_LAP: V3 = [0.02, 0.12, 0.34], FACE: V3 = [0, 0.62, 0.1];
const PHONE_SIZE = 1.25;
/** the stand spot where he lays the phone (screen up, long side across) */
const STAND_PHONE: V3 = [BR.stand.x0 + 0.105, BR.stand.h + 0.0065, BR.stand.z1 - 0.07];
/** flat on the nightstand: screen up, its long side across (top toward +x), so the hand holds its near (-x) end */
const STAND_M = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)).setPosition(...STAND_PHONE);

export const bedHero = (f: number) => {
  const raise = f < S14 ? gl5(BB.raise0, BB.raise1, f) : 0;   // s14: held low at the chest, his face clear
  const sit = gl5(BB.sit0, BB.sit1, f);
  const rec = 1 - 0.62 * sit, twist = 22 * sit, yaw = 26 * sit;
  const bend = 7 * gl5(BB.put0, BB.put1 - 6, f) * (1 - gl5(BB.back0, BB.back1, f));     // leans over to the nightstand
  // eyes on the phone, then (s14) down to the lap, then over to the nightstand and the coin
  const look: [number, number, number] = f < S14
    ? [Math.sin(f * 0.04) * 1.2, lerp(-32, -22, raise) + Math.sin(f * 0.05) * 0.8, 0]
    : [lerp(0, 58, gl5(BB.free - 2, BB.put0 + 12, f)), lerp(lerp(-22, -26, gl5(BB.lower0, BB.lower1, f)), -12, gl5(BB.free, BB.put0 + 10, f)), 0];
  return { rec, twist, bend, yaw, look, raise, position: bedPos(f) };
};

/** the hero (with his hand goals) and the phone placement at frame f */
export const bedPlaced = (f: number) => {
  const h = bedHero(f);
  const base: Omit<YouProps, "seed"> = { pose: reclinePose(h.rec, h.twist, h.bend), t: f / 30, look: h.look, position: h.position, rotationY: h.yaw, light: BED_LIGHT };
  const kp = kidPlaced("hero", base);
  const M = youMats(kp), sp = M.spine;
  // the phone: placed in his chest space (it follows the body, not the head), its screen aimed at his face
  const spot = (p: V3): V3 => ptIn(sp, p);
  const up = new THREE.Vector3(0, 1, 0).transformDirection(sp);
  // ext "photos" (1417-1447, only seen in the phone insert): the screen turns a little toward his left, to the insert camera
  const tilt = 0.2 * ss(1411, 1419, f) * (1 - ss(1450, 1470, f));
  const held = (p: V3) => aimMat(spot(p), spot([FACE[0] + tilt, FACE[1], FACE[2]]), [up.x, up.y, up.z]);
  const lowF = f < S14 ? 0 : gl5(BB.lower0, BB.lower1, f);
  let phoneM = mixMat(held(lerp3(PH_LOW, PH_UP, h.raise)), held(PH_LAP), lowF);
  // s14: the left hand carries it to the nightstand along a small arc and lays it flat, screen up
  const put = f < S14 ? 0 : gl5(BB.put0, BB.put1, f);
  if (put > 0) {
    const lift = new THREE.Matrix4().makeTranslation(0, 0.07 * Math.sin(Math.PI * put), 0);
    phoneM = lift.multiply(mixMat(phoneM, STAND_M, put));
  }
  // the hands: each on ITS OWN side of the phone (left hand = the corner with the larger person-space x), elbows out and down
  const toPerson = (w: V3) => toP(w, h.position, h.yaw, HK);
  const c1 = toPerson(ptIn(phoneM, [0.042 * PHONE_SIZE, -0.066 * PHONE_SIZE, -0.012])), c2 = toPerson(ptIn(phoneM, [-0.042 * PHONE_SIZE, -0.066 * PHONE_SIZE, -0.012]));
  const [cl, cr] = c1[0] > c2[0] ? [c1, c2] : [c2, c1];
  const grip = (c: V3, sd: 1 | -1, k = 0): IK => ({ hand: [c[0], c[1] + 0.012 * k, c[2]], pole: [c[0] + sd * 0.45, c[1] - 0.35, c[2] - 0.25], rot: [-35, sd * 55, sd * 15] });
  // rest spots on the duvet (person space): beside the thighs
  const restL: V3 = [0.21, 0.69, 0.12], restR: V3 = [-0.21, 0.69, 0.12];
  const thumb = thumbAt(f);
  let reachL: IK = grip(cl, 1), reachR: IK = grip(cr, -1, thumb);
  if (f >= S14) {
    const off = gl5(BB.free - 6, BB.free + 8, f);            // the right hand lets go and settles on the duvet
    reachR = { hand: lerp3(cr, restR, off), pole: lerp3([cr[0] - 0.45, cr[1] - 0.35, cr[2] - 0.25], [-0.7, 0.5, -0.2], off), rot: [lerp(-35, -70, off), lerp(-55, -10, off), -15] };
    // the left hand alone: slides from its corner to the phone's bottom end, carries it over, then comes home to the duvet
    const e = toPerson(ptIn(phoneM, [0, -0.075 * PHONE_SIZE, -0.008])), slide = ss(BB.free - 4, BB.put0 + 2, f), back = gl5(BB.back0, BB.back1, f);
    if (slide > 0) reachL = { hand: lerp3(lerp3(cl, e, slide), restL, back), pole: [0.75, lerp(-0.35, 0.05, slide), -0.15], rot: [lerp(-35, -65, slide) - 10 * back, lerp(55, 20, slide), lerp(15, 25, slide) - 15 * back] };
  }
  const placed = { ...base, reachL, reachR };
  return { h, kp, placed, phoneM };
};
export const BedScene: React.FC<{ f: number; coin?: boolean; frozen?: number }> = ({ f, coin = false }) => {
  const { kp, placed, phoneM } = bedPlaced(f);
  const e = f < S14
    ? exprs(f, [[1306, "smile"], [BB.raise1 - 2, "curious"], [BB.notice, "wary"]], [1330, 1362, 1414])
    : exprs(f, [[S14, "smile"], [1574, "neutral"], [1600, "sad"], [1652, "sad"]], [1588, 1632, 1668]);
  const expr = f >= S14 && f < 1574 ? (["smile", "neutral", ss(1548, 1574, f)] as [ExprName, ExprName, number]) : f >= 1574 && f < 1600 ? (["neutral", "sad", ss(1580, 1600, f)] as [ExprName, ExprName, number]) : e.expr;
  const scroll = f < S14 ? scrollAt(f) : scrollAt(1447);
  const duvetTop = -1.55;
  const dusk = SUN_EVE;
  const ph = new THREE.Vector3().setFromMatrixPosition(phoneM);
  const screenOn = f < S14 ? 1 : 1 - 0.7 * ss(BB.put0, BB.put1, f) - 0.3 * ss(1664, 1672, f);   // the screen dims, then sleeps
  return (
    <>
      <LookRig look="sunset" background={false} sunWorld={dusk} target={[-1.1, 0.8, -1.4]} shadowSize={4.5} keyI={2.4} keyColor="#ff9a5a" fillI={0.8} />
      <Bedroom f={f} />
      <Book />
      <Duvet body={kp} top={duvetTop} />
      <Kid who="hero" {...placed} expr={expr} blink={e.blink} />
      <GalleryPhone matrix={phoneM} scroll={scroll} size={PHONE_SIZE} glow={1.15 * screenOn} />
      <pointLight position={[ph.x, ph.y + 0.05, ph.z]} color="#9fd0ff" intensity={0.8 * screenOn} distance={1.6} decay={1.5} />
      <pointLight position={[-0.5, 0.9, -1.8]} color="#ffb870" intensity={5} distance={3.5} decay={1.6} />
      {coin ? <pointLight position={[-0.47, 0.82, -1.95]} color="#ffd9a0" intensity={3.2} distance={1.3} decay={1.6} /> : null}
      {coin ? <Coin position={[BR.stand.x0 + 0.14, BR.stand.h + 0.052, BR.stand.z0 + 0.205]} rotation={[Math.PI / 2 - 0.2, 0, 0]} scale={3.2} /> : null}
    </>
  );
};
void gl5; void memo; void youHead; void youPoint;
