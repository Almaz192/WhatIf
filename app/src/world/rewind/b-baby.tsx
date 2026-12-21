// What If 14, agent B: the nursery (after world/sleep/house Nursery and world/sleep/baby, re-dressed: a morning room, a mint wall, a crib with a low
// drop side) and shots 10 (a baby with your brain, the blocks say HELP) and 11 (slapping the button does nothing). The baby is HERO's head in a coral
// swaddle. Metres, y up; the back wall at z = -1.75, the baby lies head toward -z, face up.
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { You } from "../../cast/You";
import { sblob, ring, taper } from "../../cast/toon";
import { Parts, V3, box, rbox, cyl, std, canvasTex, StaticParts, paperTex } from "../sleep/nightsKit";
import { Toon } from "../vault/props";
import { HandC, HAND, mixPose } from "../usb/handC";
import { sh, W, CUT, P, Act, tt, liveOn, exprs, move, u01, lerp, lerp3, mtx, Ex, STAND, clamp01 } from "../../videos/rewind/act";
import { HERO, MUM } from "../../videos/rewind/cast";
import { memo, rng } from "../util";
import { RewButton } from "./button";
import { Pic, Clock } from "./b-util";

const CRIB = { x: 0.66, z0: -1.14, z1: -0.2, mat: 0.6 };
function parts(): Parts {
  const P: Parts = {}, C = CRIB;
  box(P, "floor", [-2, 2], [-0.06, 0], [-1.9, 2.6], 1);
  box(P, "wall", [-2, 2], [0, 2.6], [-1.9, -1.75], 1);
  box(P, "dado", [-2, 2], [0, 0.72], [-1.75, -1.73]);
  box(P, "trim", [-2, 2], [0.72, 0.77], [-1.75, -1.72]);
  // the crib: a back rail and two sides with slats, the front dropped low
  for (const x of [-C.x, C.x]) for (const z of [C.z0, C.z1]) { cyl(P, "crib", [x, 0, z], 0.032, 0.032, 0.98, 12); cyl(P, "crib", [x, 0.98, z], 0.045, 0.012, 0.05, 12); }
  box(P, "crib", [-C.x, C.x], [0.9, 0.945], [C.z0 - 0.02, C.z0 + 0.02]); box(P, "crib", [-C.x, C.x], [0.44, 0.5], [C.z0 - 0.02, C.z0 + 0.02]);
  for (let x = -C.x + 0.11; x < C.x - 0.05; x += 0.11) cyl(P, "crib", [x, 0.5, C.z0], 0.012, 0.012, 0.4, 8);
  for (const x of [-C.x, C.x]) { box(P, "crib", [x - 0.02, x + 0.02], [0.84, 0.885], [C.z0 + 0.02, C.z1 - 0.02]); box(P, "crib", [x - 0.022, x + 0.022], [0.44, 0.5], [C.z0 + 0.02, C.z1 - 0.02]); for (let z = C.z0 + 0.13; z < C.z1 - 0.07; z += 0.11) cyl(P, "crib", [x, 0.5, z], 0.012, 0.012, 0.34, 8); }
  box(P, "crib", [-C.x, C.x], [0.44, 0.62], [C.z1 - 0.022, C.z1 + 0.022]);
  rbox(P, "sheet", [0, C.mat - 0.06, (C.z0 + C.z1) / 2], [2 * C.x - 0.07, 0.11, C.z1 - C.z0 - 0.07], 0.04);
  rbox(P, "pillow", [0, C.mat + 0.012, -0.95], [0.46, 0.05, 0.24], 0.024);
  // a shelf with a teddy and books, a framed moon and a framed boat
  box(P, "shelf", [-0.98, -0.42], [1.3, 1.34], [-1.73, -1.55]);
  rbox(P, "teddy", [-0.82, 1.44, -1.64], [0.15, 0.19, 0.12], 0.06); rbox(P, "teddy", [-0.82, 1.6, -1.63], [0.14, 0.13, 0.12], 0.06); for (const s of [-1, 1]) rbox(P, "teddy", [-0.82 + s * 0.06, 1.67, -1.64], [0.05, 0.05, 0.04], 0.022);
  for (let i = 0; i < 4; i++) rbox(P, `b${i}`, [-0.66 + i * 0.05, 1.45 - 0.008 * (i % 2), -1.64], [0.04, 0.21 - 0.016 * (i % 2), 0.13], 0.008);
  box(P, "frame", [0.62, 0.96], [1.3, 1.72], [-1.75, -1.72]);
  return P;
}
const mats = () => memo("rb:baby:m", () => ({
  floor: std("#c8a880", 0.7), wall: new THREE.MeshStandardMaterial({ map: paperTex("rbn", "#bfe3d0", "#d8f0e2", 5), roughness: 0.92 }), dado: std("#f4e4c4", 0.8), trim: std("#fbf7ee", 0.55),
  crib: std("#f7f0e0", 0.45), sheet: std("#cfe2f6", 0.95), pillow: std("#fbf7ee", 0.95), shelf: std("#f1ece0", 0.6), teddy: std("#b07a50", 0.95), frame: std("#8a5a34", 0.6),
  b0: std("#e2704f", 0.6), b1: std("#f2c94c", 0.6), b2: std("#5e80a6", 0.6), b3: std("#7fb3a8", 0.6),
} as Record<string, THREE.Material>));
const boatTex = () => canvasTex("rb:boat", 256, 320, (g) => { g.fillStyle = "#fbf1dc"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#9fd0ee"; g.fillRect(0, 190, 256, 130); g.fillStyle = "#e2704f"; g.beginPath(); g.moveTo(60, 190); g.lineTo(196, 190); g.lineTo(170, 228); g.lineTo(86, 228); g.fill(); g.fillStyle = "#f2c94c"; g.beginPath(); g.moveTo(128, 70); g.lineTo(128, 180); g.lineTo(196, 180); g.fill(); g.fillStyle = "#e88a8a"; g.beginPath(); g.moveTo(120, 90); g.lineTo(120, 180); g.lineTo(66, 180); g.fill(); });
const Room: React.FC<{ f: number; clock?: V3 }> = ({ f, clock = [-0.48, 1.08, -1.73] }) => (
  <group>
    <StaticParts id="rb:nursery" build={parts} mats={mats()} noCast={["floor", "wall", "dado", "trim"]} />
    <Pic id="boat" tex={boatTex} w={0.3} h={0.37} position={[0.79, 1.51, -1.712]} />
    <Clock p={clock} h={7} m={12 + (f % 1800) / 1800} r={0.13} rim="#e2704f" />
    <LookRig look="interior" background={false} sunWorld={[-0.5, 0.7, 0.55]} target={[0, 0.7, -0.7]} shadowSize={2.4} keyColor="#ffe8c4" keyI={1.7} sky="#fff6e8" ground="#a89880" fillI={1.0} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.38} />
  </group>
);

// ---------------------------------------------------------------- the baby with your face
const HEAD: V3 = [0, CRIB.mat + 0.13, -0.86];
const CORAL = "#e2704f", CREAM = "#fdf1de";
const BabyHero: React.FC<{ f: number; expr: Ex; blink?: number; look?: [number, number]; squirm?: number }> = ({ f, expr, look = [0, 0], squirm = 0 }) => {
  const s = Math.sin(f / 7) * squirm;
  return (
    <group>
      {/* the swaddle: body, a folded band, the feet bump */}
      <Toon geo={sblob(0.15, 0.105, 0.215, 2.3, 0.05, 11, 30)} color={CORAL} matrix={mtx([0.012 * s, CRIB.mat + 0.085, -0.57], [0, 0.04 * s, 0])} seed={81} />
      <Toon geo={ring(0.148, 0.108, 0.06, 0.014, 0.05, 12, 2.3)} color={CREAM} matrix={mtx([0.008 * s, CRIB.mat + 0.085, -0.6], [Math.PI / 2, 0, 0])} seed={82} />
      {/* the hood round the face */}
      <Toon geo={sblob(0.135, 0.09, 0.14, 2.4, 0.04, 13, 30)} color={CORAL} matrix={mtx([0, CRIB.mat + 0.06, -0.9])} seed={83} />
      <Toon geo={ring(0.128, 0.142, 0.036, 0.018, 0.04, 14, 2.4)} color={CREAM} matrix={mtx([0, CRIB.mat + 0.115, -0.875], [-0.12, 0, 0])} seed={84} />
      <You spec={HERO} headOnly position={HEAD} rotationY={0} scale={0.66} seed={8} look={[look[0], 56 + look[1]]} expr={expr} t={tt(f)} layer={NOINK} />
    </group>
  );
};

// ---------------------------------------------------------------- s10: mum says peek-a-boo, the blocks say HELP
const letterTex = (c: string, bg: string) => () => canvasTex(`rb:block${c}`, 128, 128, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#fff6e0"; g.lineWidth = 9; g.strokeRect(9, 9, 110, 110); g.fillStyle = "#fff"; g.font = "900 88px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(c, 64, 70); });
const BLOCKS: [string, string][] = [["H", "#d8483a"], ["E", "#2f8a4a"], ["L", "#2f6fc0"], ["P", "#8a4ab0"]];
const Blocks: React.FC = () => (
  <>
    {BLOCKS.map(([c, col], i) => {
      const s = 0.094, x = -0.165 + i * 0.11, yaw = [0.1, -0.08, 0.06, -0.12][i];
      return (
        <group key={c} position={[x, CRIB.mat + 0.052, -0.3 - 0.006 * (i % 2)]} rotation={[0, yaw, 0]}>
          <mesh material={memo(`rb:blk${i}`, () => std(col, 0.6))} castShadow receiveShadow><boxGeometry args={[s, s, s]} /></mesh>
          <Pic id={`blkT${c}`} tex={letterTex(c, col)} w={s - 0.004} h={s - 0.004} position={[0, s / 2 + 0.0035, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
      );
    })}
  </>
);
const CUT10 = CUT.s10 + 33;                       // a hard cut to the blocks (the tilt ran 47 px a frame)
const s10u = (f: number) => (f >= CUT10 ? 1 : 0), near10 = (f: number) => clamp01((f - CUT10) / (CUT.s11 - CUT10)), far10 = (f: number) => clamp01((f - CUT.s10) / (CUT10 - CUT.s10));
const s10 = sh("s10", "interior", [{ f: CUT.s10, cut: true, pos: (f) => lerp3([0, 2.12, 0.86], [0, 2.1, 0.78], far10(f)), look: () => [0, 0.95, -0.85], fov: () => 42 },
  { f: CUT10, cut: true, pos: (f) => lerp3([0, 2.08, 0.36], [0, 2.02, 0.33], near10(f)), look: () => [0, 0.66, -0.46], fov: () => 38 }],
  ({ f }) => {
    const open = [0, 1].includes(Math.floor((f - CUT.s10 + 6) / 13) % 3) ? u01((f - CUT.s10 + 6) % 13, 0, 4) : 1 - u01((f - CUT.s10 + 6) % 13, 0, 4);
    const k = Math.floor((f - CUT.s10) / 16) % 2 ? u01((f - CUT.s10) % 16, 0, 5) : 1 - u01((f - CUT.s10) % 16, 0, 5);
    void open;
    const mum: Act = { pose: liveOn({ ...STAND, spine: [34, 0, 0], head: [-18, 0, 6 * Math.sin(f / 9)] }, f, 0.6), t: tt(f), position: [0.14, 0, -1.4], rotationY: -6, look: [-8, 14], ...exprs(f, [[0, "smile"], [CUT.s10 + 16, "laugh"], [CUT.s10 + 32, "smile"], [CUT.s10 + 48, "laugh"]]) };
    mum.reachL = { hand: [lerp(0.07, 0.27, k), 1.22, lerp(0.56, 0.5, k)], pole: [0.9, -0.3, -0.2], rot: [-90, 0, 0] };
    mum.reachR = { hand: [lerp(-0.07, -0.27, k), 1.22, lerp(0.56, 0.5, k)], pole: [-0.9, -0.3, -0.2], rot: [-90, 0, 0] };
    return (<>
      <Room f={f} />
      <P s={MUM} a={mum} seed={17} />
      <BabyHero f={f} expr="deadpan" look={[lerp(8, -4, s10u(f)), 0]} />
      <Blocks />
    </>);
  });

// ---------------------------------------------------------------- s11: he slaps the button; nothing
const BTN: V3 = [-0.1, CRIB.mat + 0.175, -0.44], TILT = -1.0;
const slapAt = () => [W.noFF, W.ff, W.ff + 14];
/** 0 = the hand is up, 1 = flat on the button */
const slap = (f: number) => Math.max(...slapAt().map((h) => (f < h - 6 ? 0 : f < h ? u01(f, h - 6, h) ** 2 : f < h + 2 ? 1 : 1 - u01(f, h + 2, h + 9))));
const BabyArm: React.FC<{ k: number }> = ({ k }) => {
  const n = new THREE.Vector3(0, Math.sin(-TILT), Math.cos(TILT)).normalize();                        // the button's face
  const hit = new THREE.Vector3(...BTN).addScaledVector(n, 0.066), up = hit.clone().add(new THREE.Vector3(-0.17, 0.09, -0.02));
  const p = up.clone().lerp(hit, k), sh_ = new THREE.Vector3(-0.19, CRIB.mat + 0.14, -0.63);
  // hand space: +x fingers, +y out of the palm, +z the thumb; the palm faces the button
  const Y = n.clone().negate(), X = p.clone().sub(sh_).normalize(); X.addScaledVector(Y, -X.dot(Y)).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y), s = 0.72;
  const wrist = p.clone().addScaledVector(X, -0.07 * s);
  const m = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(wrist).scale(new THREE.Vector3(s, s, s));
  const d = wrist.clone().sub(sh_), len = d.length();
  const am = new THREE.Matrix4().compose(sh_.clone(), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()), new THREE.Vector3(1, 1, 1));
  return (<>
    <Toon geo={taper(0.052, 0.036, Math.round(len * 100) / 100 + 0.012, 0.04, 91)} color={CORAL} matrix={am} seed={85} />
    <Toon geo={ring(0.034, 0.033, 0.026, 0.01, 0.03, 5)} color={CREAM} matrix={new THREE.Matrix4().compose(wrist, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1))} seed={86} />
    <HandC matrix={m} pose={mixPose(HAND.open, HAND.relaxed, 0.35 * (1 - k))} skin={HERO.skin} side={1} res={0.0014} gain={1} tint={0.28} />
  </>);
};
const s11 = sh("s11", "interior", move(CUT.s11, CUT.s12, [0.02, 1.62, 0.62], [0.01, 1.58, 0.5], [0, 0.82, -0.7], [0, 0.81, -0.7], 40, 38),
  ({ f }) => {
    const k = slap(f), press = k > 0.93 ? 1 : 0;
    const strain = u01(f, W.noFF - 8, W.noFF) * (1 - u01(f, W.ff + 18, W.ff + 24));
    return (<>
      <Room f={f} clock={[0.3, 0.8, -1.72]} />
      <BabyHero f={f} {...exprs(f, [[0, "deadpan"], [W.ff + 20, "tired"]])} squirm={0.5 * strain} look={[lerp(-6, -14, strain), lerp(0, 8, strain)]} />
      {/* the button on a fold of the blanket */}
      <Toon geo={sblob(0.09, 0.055, 0.06, 2.4, 0.05, 21, 24)} color={CORAL} matrix={mtx([BTN[0], CRIB.mat + 0.1, BTN[2] - 0.02])} seed={87} />
      <RewButton matrix={mtx(BTN, [TILT, 0, 0], 1.45)} press={press} ring={0} glow={1.05} />
      <BabyArm k={k} />
      <Blocks />
    </>);
  });

export const babyShots = [s10, s11];
void rbox; void rng;
