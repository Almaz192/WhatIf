// <You>: the hero of "What If" in the 3D Retro-modern print style - a young adult in a coral crew-neck sweatshirt, jeans and
// chunky white sneakers - and (v2) every other person: the same model with spec variants (hair, top, bottom, beard,
// glasses, lashes, build), see people.tsx. Every part is PRINTED like the retro sheet: a flat fill, a narrow band of
// fine halftone dots along the shadow edge and a flat low-contrast shadow tone (toon.ts), the same fill again
// off-register (shifted right/down, so the colour spills past the line) and a brush ink outline (inverted hull).
// Rounded-block head with an analytic zig-zag hairline, a painted retro face (face.ts), a 3D wedge nose and big ears;
// squarish limbs with flat joint caps for the angular mid-century look. Posed by rig.ts.
// Render-safe: matrices, materials, uniforms and textures are computed or created DURING RENDER (useMemo for creation);
// the only effect disposes materials on unmount. Meshes live on the NOINK layer by default (the engine's world ink pass
// must not outline them again); they still cast and receive shadows.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone, applyCamera } from "../engine";
import { StageCtx, StageInfo } from "../engine/context";
import { DIM, Bone, Mats, PoseInput, IK, V3, Rig, stackRig, addRot, solveArm, fk, drinkWater, Noodle, noodleLeg, noodleGeo, noodleAt, withNoodle } from "./rig";
import { ExprName, faceTexture, autoBlink, FACE_R } from "./face";
import { makeToon, setToon, makeHull, setHull, ToonMat, Screen, OffReg, sblob, lathe, taper, rbox, ring, tubePath, facets, geo, lumpy, hairH, INK, mixHex } from "./toon";
import { useGlassKit } from "./invisible";
import { canvasTexture } from "../engine/texcache";

export type HairStyle = "short" | "long" | "bun" | "ponytail" | "cap" | "buzz" | "curly" | "pigtails" | "beanie";
export type YouSpec = {
  skin: string; hair: string; hairDots: string; hoodie: string; hoodieIn: string; strings: string;   // hoodieIn / strings: unused since the hood was dropped (kept for API compatibility)
  jeans: string; shoe: string; sole: string; accent: string;
  // ---- v2 variants (all optional; the hero leaves them out)
  hairStyle?: HairStyle;       // default "short" (zig-zag fringe + cowlick)
  top?: "sweat" | "tee" | "jacket";   // the `hoodie` colour is the top colour
  top2?: string;               // jacket: the shirt underneath; tee: the collar band
  bottom?: "jeans" | "shorts" | "skirt";   // the `jeans` colour is the bottom colour
  legs?: string;               // bare legs / tights under shorts or a skirt (default: skin)
  sock?: string;               // socks with shorts
  cap?: string;                // cap colour (hairStyle "cap")
  capHigh?: boolean;           // hairStyle "cap": wear it high (crown on top of the hair, short visor tilted up, brows free)
  beard?: string;              // a block beard in this colour
  glasses?: string;            // frame colour
  lashes?: boolean; freckles?: boolean;
  whites?: boolean;            // What If 08: white eyeballs behind the dot eyes, smaller pupils (face.ts FaceId.whites)
  build?: number;              // torso / hip width (0.9 slim .. 1.12 broad), default 1
  height?: number;             // overall height factor used by <Person> (1 = 1.73 m)
  // ---- What If 03 "Last Human" (time passing): all optional, nothing changes when they are left out
  stubble?: number;            // 0..1 stipple dots on the jaw, chin and upper lip (days without a razor)
  beardStyle?: "block" | "full";   // with `beard`: "full" = a jaw-hugging beard + moustache with a ragged edge (default "block")
  shag?: number;               // 0..1 longer, messy hair: locks in front of / behind the ears, at the nape, a ragged fringe, bed-head spikes
  // ---- What If 04 "Ten Million": optional, nothing changes when left out
  shades?: string;             // sunglasses: frame colour (dark wrap lenses, a bridge, temples to the ears)
  // ---- What If 05 "No Sleep" (a life from 20 to 70, a child, a burglar): optional, nothing changes when left out
  age?: number;                // 0..1 face ageing (face.ts): under-eye bags, smile lines, crow's feet, jowls; also a slightly bigger nose / ears
  greyTemples?: string;        // grey patches of hair at the temples, this colour (greying)
  stoop?: number;              // 0..1 an old person's stoop on top of any pose: rounded upper back, head pushed forward
  kid?: number;                // 0..1 a child's proportions: a bigger head (x1.4 at 1), smaller nose / ears, a child's face (pair with height ~0.62)
  badge?: string;              // a blank ID badge on a clip at the chest (card colour)
  flowers?: string;            // a little cluster of flowers pinned in the hair (petal colour)
  stripes?: string;            // horizontal stripes round the top and the sleeves (stripe colour)
  muscle?: number;            // What If 05: 0..1 thicker shoulders, upper arms, forearms + a broader chest (sleeves follow); animatable
  tie?: string;                // What If 05: with top "jacket": a narrow shirt panel with a necktie of this colour (suit)
  mask?: string;               // a domino eye mask (colour), painted on the face
  hairTie?: string;            // "ponytail" / "pigtails": the hair tie colour (default: accent)
  specsDrop?: number;          // What If 08: spectacles slid down the nose by this many metres (default 0; ~0.03 = on the nose tip)
  specs?: string;              // proper spectacles (frame colour): two rounded frames round the eyes, a bridge, temples to the ears
  noCowlick?: boolean;         // hairStyle "short" without the two crown spikes (neater / older hair)
  // ---- What If 06 "No Spacesuit": optional, nothing changes when left out
  harness?: string;            // a safety-harness waist belt (webbing colour) with a steel D-ring on the left hip (youHarness)
  // ---- What If 09 "Bitcoin USB": optional, nothing changes when left out
  noseInk?: boolean;           // the nose reads from the front too: a bigger wedge in a warmer skin tone + a drawn contour (bridge, tip, nostril line)
  headphones?: string;         // over-ear headphones (colour): a band over the crown and two padded cups over the ears
};
/** the retro palette (coral / denim / cream + a teal accent): reads on grey asphalt, golden sand, green moss, cold blue */
export const YOU: YouSpec = {
  skin: "#f1c6a2", hair: "#3a2722", hairDots: "#24160f", hoodie: "#e2704f", hoodieIn: "#f8efda", strings: "#f8efda",
  jeans: "#5e80a6", shoe: "#fdf7ea", sole: "#efe1c4", accent: "#2f8a83",
};

export type YouProps = {
  spec?: YouSpec;
  pose?: PoseInput;            // a pose name or a stack [base, { pose, w, mask, t }, ...] (rig.ts POSES)
  t?: number;                  // seconds: cycles, breathing, automatic blinks, shiver (for "climb" / "drink": progress 0..1)
  expr?: ExprName | [ExprName, ExprName, number];   // expression, or a crossfade [from, to, 0..1]
  blink?: number;              // 0..1 (default: automatic blinks from t)
  look?: [number, number, number?];  // head turn: yaw (+ = to the person's left), pitch (+ = up), roll; degrees
  shiver?: number;             // 0..1 cold shiver on top of the pose (uses t)
  breathe?: boolean;           // default true
  reachL?: IK; reachR?: IK;    // exact wrist goals (person space) applied on top of the pose
  position?: V3; rotationY?: number; scale?: number;   // rotationY in degrees; scale 1 = 1.73 m tall (350 = a giant)
  light?: { gain?: number; tint?: number };   // toon response (default: the shot's look, CARD_LOOK)
  line?: { width?: number; pxMin?: number; pxMax?: number };  // outline: width (m, x scale) clamped to px at 1080x1920
  print?: { pitch?: number; off?: number; dots?: number };    // halftone pitch (px at 1080 wide, default 3.6), misregistration (m), dot size x
  water?: number | { size: number; spray?: number };          // a water blob stuck to the right hand (automatic for pose "drink")
  layer?: number;              // default NOINK
  shadows?: boolean;           // cast / receive (default true)
  seed?: number;
  headOnly?: boolean;          // just the head (turned by neck + head), its centre at `position` (sheets, inserts)
  invisible?: number;          // 0..1 (What If 02): 0 = normal, 1 = clear glass with a thin light rim, readable face, no shadow; in between the glass sweeps out from the hands (invisible.ts)
  // ---- What If 06 "No Spacesuit" (all optional; left out = the model is unchanged)
  swell?: number;              // 0..1 hands / fingers puff up (~15 %) and the cheeks a little (vacuum swelling, cartoon-safe)
  belly?: number;              // 0..1 What If 06: the belly bulges out a little under the shirt (gas)
  cheeks?: number;             // 0..1 puffed cheeks (holding the breath): two 3D cheek bulges (pair with expr "holdBreath"); What If 15: up to 2.6 = comic size
  chest?: number;              // 0..1 the chest / torso swells (air expanding in the lungs)
  // ---- What If 07 "Black Hole" (optional; left out = the model is unchanged)
  noodle?: Noodle;             // rubber legs: each leg one continuous tube along a path in person space (rig.ts); trousers only
};

const D2R = Math.PI / 180;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type RigArgs = Pick<YouProps, "pose" | "t" | "look" | "shiver" | "reachL" | "reachR" | "breathe" | "noodle"> & { spec?: YouSpec };
/** the final rig of this frame (pose stack + breathing + shiver + look + reach) */
export function youRig(p: RigArgs): Rig {
  const t = p.t ?? 0;
  const rig = stackRig(p.pose ?? "stand", t);
  if (p.breathe ?? true) {
    const b = Math.sin((2 * Math.PI * t) / 3.8);
    addRot(rig, "spine", [-1.1 * b, 0, 0]); addRot(rig, "neck", [0.7 * b, 0, 0]);
    addRot(rig, "shL", [0, 0, -0.8 * b]); addRot(rig, "shR", [0, 0, 0.8 * b]);
  }
  const sv = p.shiver ?? 0;
  if (sv > 0) {
    const s = Math.sin(2 * Math.PI * 11 * t) + 0.55 * Math.sin(2 * Math.PI * 17.3 * t + 1.3);
    addRot(rig, "spine", [0, 0, 1.3 * sv * s]); addRot(rig, "neck", [0.6 * sv * s, 0, -1.6 * sv * s]); addRot(rig, "head", [1.0 * sv * s, 0, 0]);
    addRot(rig, "shL", [0, 0, -2.2 * sv * s]); addRot(rig, "shR", [0, 0, 2.2 * sv * s]);
  }
  const stoop = Math.min(1, Math.max(0, p.spec?.stoop ?? 0));
  if (stoop > 0) {   // What If 05: rounded upper back, head pushed forward but the face kept up, shoulders rolled in
    addRot(rig, "spine", [13 * stoop, 0, 0]); addRot(rig, "neck", [16 * stoop, 0, 0]); addRot(rig, "head", [-22 * stoop, 0, 0]);
    addRot(rig, "shL", [-5 * stoop, 0, 0]); addRot(rig, "shR", [-5 * stoop, 0, 0]);
  }
  const [ly, lp, lr = 0] = p.look ?? [0, 0, 0];
  if (ly || lp || lr) { addRot(rig, "neck", [-lp * 0.35, ly * 0.35, lr * 0.35]); addRot(rig, "head", [-lp * 0.65, ly * 0.65, lr * 0.65]); }
  if (p.reachL) solveArm(rig, 1, p.reachL);
  if (p.reachR) solveArm(rig, -1, p.reachR);
  return rig;
}
type Placed = RigArgs & Pick<YouProps, "position" | "rotationY" | "scale">;
const rootMatrix = (p: Placed) => new THREE.Matrix4().compose(
  new THREE.Vector3(...(p.position ?? [0, 0, 0])),
  new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (p.rotationY ?? 0) * D2R),
  new THREE.Vector3().setScalar(p.scale ?? 1));
/** What If 05: the head scale of a child (spec.kid), about the top of the neck */
export const kidHead = (spec?: YouSpec) => 1 + 0.4 * Math.min(1, Math.max(0, spec?.kid ?? 0));
/** world position of a point given in a bone's space (pass `spec` for a child: head points scale with the head) */
export const youPoint = (p: Placed, bone: Bone, local: V3 = [0, 0, 0]) => {
  const k = bone === "head" ? kidHead(p.spec) : 1;
  return new THREE.Vector3(local[0] * k, local[1] * k, local[2] * k).applyMatrix4(fk(youRig(p))[bone]).applyMatrix4(rootMatrix(p));
};
/** world centre of the head */
export const youHead = (p: Placed) => youPoint(p, "head", [0, DIM.headC, 0]);
const MOUTH_DY = (30 / 42) * DIM.headR[0];      // face.ts mouth (sheet px) -> m below the head centre
const MOUTH_LOCAL: V3 = [0.006, DIM.headC - MOUTH_DY, DIM.headR[2] * 0.97];
/** mouth (breath puff anchor): world position just in front of the lips and the direction the breath leaves */
export function youMouth(p: Placed) {
  const pos = youPoint(p, "head", [MOUTH_LOCAL[0], MOUTH_LOCAL[1], MOUTH_LOCAL[2] + 0.015]);
  const dir = youPoint(p, "head", [MOUTH_LOCAL[0], MOUTH_LOCAL[1] - 0.04, MOUTH_LOCAL[2] + 0.2]).sub(pos).normalize();
  return { pos, dir };
}
/** What If 06: the tongue tip (expr "tongue"): world position on the painted tongue and its outward direction */
export function youTongue(p: Placed) {
  const y = DIM.headC - (40 / 42) * DIM.headR[0];
  const pos = youPoint(p, "head", [0.006, y, DIM.headR[2] * 0.9 + 0.012]);
  const dir = youPoint(p, "head", [0.006, y - 0.03, DIM.headR[2] * 0.9 + 0.2]).sub(pos).normalize();
  return { pos, dir };
}
/** What If 06: the harness D-ring (spec.harness) in pelvis space, and its world position (the safety cord clips here) */
export const HARNESS_LOCAL: V3 = [0.168, 0.0, 0.07];
export const youHarness = (p: Placed) => youPoint(p, "pelvis", HARNESS_LOCAL);
/** where the water blob sits on the right hand (hand-bone space) */
export const BLOB_LOCAL: V3 = [0.0, -0.115, 0.05];
/** world centre of the right-hand water blob and of a point the hand holds (leash, props): hand-bone local */
export const youHand = (p: Placed, side: 1 | -1 = -1, local: V3 = [0, -0.06, 0.02]) => youPoint(p, side > 0 ? "haL" : "haR", local);
/** world bone matrices (cameras / props that follow the hands) */
export const youMats = (p: Placed): Mats => {
  const m = withNoodle(fk(youRig(p)), p.noodle), r = rootMatrix(p);
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, r.clone().multiply(v)])) as Mats;
};
/** the print screen of one character this frame: fixed fine dot pitch (px), grid anchored to a world point */
export function printScreen(st: StageInfo | null, W: number, H: number, anchorWorld: THREE.Vector3, pitchPx = 3.6): Screen {
  const pxScale = H / 1920, pitch = Math.max(2, pitchPx * pxScale);
  if (!st) return { pitch, anchor: [0, 0], res: [W, H], pxScale };
  const cam = new THREE.PerspectiveCamera(st.cam.fov, W / H, 0.01, 1e6);
  applyCamera(cam, st.cam);
  const c = anchorWorld.clone().project(cam);
  return { pitch, anchor: [Math.round((c.x * 0.5 + 0.5) * W / pitch) * pitch, Math.round((c.y * 0.5 + 0.5) * H / pitch) * pitch], res: [W, H], pxScale };
}

// ---------------------------------------------------------------- geometry
const HR = DIM.headR;
/** the head: a rounded block (superellipsoid) narrowing to a squared jaw, seeded lumps, the hair mass bulging out a
 *  little above the hairline */
/** `puff` (0..1, What If 06): the lower cheeks swell out (holding the breath); the nose / face paint stay put */
/** puff 1..2.6 (What If 15): on top of that two round balloon cheeks grow out of the shell, wider than the head, the mouth squeezed between them */
const headGeo = (puff0 = 0) => geo(puff0 > 0 ? `you:headRetro:p${puff0.toFixed(2)}` : "you:headRetro", () => {
  const ball = Math.max(0, (puff0 - 1) / 1.6), puff = ball > 0 ? 1 - 0.75 * Math.min(1, ball * 1.6) : puff0;
  const g = ball > 0 ? new THREE.SphereGeometry(1, 120, 90) : new THREE.SphereGeometry(1, 72, 54);
  const p = g.attributes.position as THREE.BufferAttribute, n = 2.7;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n);
    x *= k; y *= k; z *= k;
    const jaw = y < 0 ? 1 - 0.16 * (-y) ** 1.6 : 1 - 0.04 * y * y;    // narrower squared jaw, slightly rounded crown
    const back = z < 0 ? 1.06 : 1;                                     // a fuller back of the skull
    let cx = 1, cz = 1;
    if (puff > 0 && z > 0) {   // two soft swellings low on the cheeks (no seam: a smooth gaussian on the shell)
      const w = Math.exp(-((Math.abs(x) - 0.6) ** 2) / 0.1 - ((y + 0.36) ** 2) / 0.08) * Math.min(1, z * 2.5);
      cx = 1 + 0.2 * puff * w; cz = 1 + 0.12 * puff * w;
    }
    p.setXYZ(i, x * HR[0] * jaw * cx, y * HR[1], z * HR[2] * back * (y < 0 ? 1 - 0.1 * y * y : 1) * cz);
    if (ball > 0) {   // the far side of a ball seen from the middle of the head, blended into the shell
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), l = Math.hypot(X, Y, Z), C = [Math.sign(X || 1) * (0.092 + 0.032 * ball), -0.08, 0.062 + 0.012 * ball], r = 0.066 + 0.044 * Math.min(1.1, ball);
      const b = (X * C[0] + Y * C[1] + Z * C[2]) / l, D = b * b - (C[0] ** 2 + C[1] ** 2 + C[2] ** 2) + r * r;
      if (D > 0) { const h = b + Math.sqrt(D), k = 0.01, q = Math.max(0, k - Math.abs(h - l)) / k, m = Math.max(h, l) + q * q * k * 0.25; p.setXYZ(i, (X * m) / l, (Y * m) / l, (Z * m) / l); }
    }
  }
  g.computeVertexNormals();
  lumpy(g, 0.005, 8, 3);
  const q = g.attributes.position as THREE.BufferAttribute, h = g.attributes.hullN as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
    const dx = x / HR[0], dy = y / HR[1], dz = z / HR[2], l = Math.hypot(dx, dy, dz) || 1;
    const az = Math.atan2(dx / l, dz / l), e = dy / l - hairH(az);
    if (e <= 0) continue;
    const th = (0.008 + 0.006 * Math.max(0, dy / l) + 0.006 * Math.max(0, -dz / l)) * ss(0, 0.06, e);
    q.setXYZ(i, x + h.getX(i) * th, y + h.getY(i) * th, z + h.getZ(i) * th);
  }
  g.deleteAttribute("normal");
  g.computeVertexNormals();
  return lumpy(g, 0, 1, 0);
});
const TORSO: [number, number][] = [[0, -0.15], [0.12, -0.148], [0.172, -0.136], [0.176, -0.08], [0.172, 0.0], [0.172, 0.1], [0.174, 0.19], [0.166, 0.25], [0.142, 0.29], [0.105, 0.322], [0.068, 0.34], [0, 0.346]];
/** the shirt tail (pelvis space): the bottom of the top rides with the hips, so bending the spine never opens a gap */
const TAIL: [number, number][] = [[0, -0.1], [0.12, -0.098], [0.176, -0.088], [0.181, -0.04], [0.178, 0.05], [0.172, 0.12], [0, 0.125]];
/** the waist of the trousers (pelvis space): it stops above the seat; the seat itself is two cheeks + a crotch */
const WAIST: [number, number][] = [[0, -0.06], [0.1, -0.058], [0.146, -0.04], [0.152, 0.0], [0.148, 0.04], [0.14, 0.07], [0, 0.076]];
const TSX = 1.0, TSZ = 0.66, SQ = 3.0;
const torsoR = (y: number) => { for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][1]) { const [r0, y0] = TORSO[i - 1], [r1, y1] = TORSO[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return 0; };
/** front surface z of the (squarish) torso at height y, offset x */
const front = (y: number, x = 0) => { const r = torsoR(y) * TSX, zr = torsoR(y) * TSZ, u = Math.min(0.999, Math.abs(x) / r); return zr * Math.pow(1 - u ** SQ, 1 / SQ); };
/** the wedge nose (head-centre space): a faceted solid whose tip breaks the head contour in 3/4 view */
const NOSE_Z = HR[2] * 0.93;
const noseGeo = () => facets("you:nose2", [
  [0.004, 0.0, NOSE_Z - 0.01], [-0.024, -0.082, NOSE_Z - 0.004], [0.028, -0.08, NOSE_Z - 0.004],
  [0.014, -0.074, NOSE_Z + 0.078], [0.0, -0.045, NOSE_Z - 0.045], [-0.006, -0.035, NOSE_Z + 0.012],
]);
/** noseInk (What If 09): a wider wedge that stands clear of the face, and its drawn contour: down the bridge, round the tip, back to the face */
const noseFrontGeo = () => facets("you:noseFront", [
  [0.002, 0.012, NOSE_Z - 0.004], [-0.036, -0.088, NOSE_Z + 0.002], [0.036, -0.086, NOSE_Z + 0.002],
  [-0.012, -0.082, NOSE_Z + 0.084], [0.016, -0.08, NOSE_Z + 0.084], [0.0, -0.045, NOSE_Z - 0.045], [-0.004, -0.03, NOSE_Z + 0.022],
]);
const noseLineGeo = () => tubePath("you:noseLine", [
  [-0.006, 0.004, NOSE_Z + 0.006], [-0.02, -0.04, NOSE_Z + 0.02], [-0.04, -0.084, NOSE_Z + 0.012], [-0.03, -0.095, NOSE_Z + 0.03],
  [0.002, -0.093, NOSE_Z + 0.07], [0.03, -0.094, NOSE_Z + 0.03], [0.04, -0.084, NOSE_Z + 0.01],
], 0.0036, 40);
/** cowlick: two angular spikes on the crown (head-centre space) */
const cowlickGeo = (i: number) => facets(`you:cowlick${i}`, i === 0
  ? [[-0.035, 0.17, -0.01], [0.03, 0.17, -0.03], [0.0, 0.16, -0.07], [-0.012, 0.27, -0.075], [0.0, 0.18, 0.02]]
  : [[0.01, 0.165, -0.06], [0.05, 0.155, -0.07], [0.03, 0.15, -0.11], [0.068, 0.24, -0.115], [0.03, 0.18, -0.04]]);
/** long hair falling behind (head-centre space): a thick curtain from the crown to below the shoulders */
const longHairGeo = () => geo("you:longHair", () => {
  const g = new THREE.SphereGeometry(1, 36, 28);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + 0.22 * Math.max(0, -y);                                 // fuller toward the ends
    const tips = y < -0.6 ? 0.012 * Math.sin(x * 23) : 0;
    p.setXYZ(i, x * 0.19 * k, -0.08 + y * 0.27 + tips, -0.035 + z * (z > 0 ? 0.11 : 0.15) * (0.8 + 0.2 * k));
  }
  g.computeVertexNormals();
  return lumpy(g, 0.006, 9, 4);
});
/** a baseball cap (head-centre space): a dome over the crown + a visor */
const capDomeGeo = () => geo("you:capDome", () => {
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.55);
  g.scale(HR[0] * 1.1, HR[1] * 0.95, HR[2] * 1.12);
  g.translate(0, 0.03, -0.01);
  g.computeVertexNormals();
  return lumpy(g, 0.003, 8, 6);
});
/** the same cap worn high: a shallower dome sitting on the hair, its front edge above the brows */
const capDomeHighGeo = () => geo("you:capDomeHigh", () => {
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.46);
  g.scale(HR[0] * 1.13, HR[1] * 0.9, HR[2] * 1.15);
  g.translate(0, 0.085, -0.012);
  g.computeVertexNormals();
  return lumpy(g, 0.003, 8, 6);
});
/** What If 05: a knit beanie (head-centre space): a tall soft dome from just above the brows + a folded cuff */
const beanieGeo = () => geo("you:beanie", () => {
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
  g.scale(HR[0] * 1.1, HR[1] * 1.0, HR[2] * 1.14);
  g.translate(0, 0.1, -0.012);
  g.computeVertexNormals();
  return lumpy(g, 0.004, 9, 6);
});

// ---------------------------------------------------------------- What If 03: stubble, full beard, shaggy hair
/** the analytic head surface (head-centre space, the headGeo shape without its seeded lumps / hair bulge) along the
 *  direction (azimuth az from the front, elevation el), and its outward normal */
const headDir = (az: number, el: number): V3 => [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
function headSurf(az: number, el: number) {
  const [dx, dy, dz] = headDir(az, el), n = 2.7;
  const k = 1 / Math.pow(Math.abs(dx) ** n + Math.abs(dy) ** n + Math.abs(dz) ** n, 1 / n);
  const x = dx * k, y = dy * k, z = dz * k;
  const jaw = y < 0 ? 1 - 0.16 * (-y) ** 1.6 : 1 - 0.04 * y * y;
  return new THREE.Vector3(x * HR[0] * jaw, y * HR[1], z * HR[2] * (z < 0 ? 1.06 : 1) * (y < 0 ? 1 - 0.1 * y * y : 1));
}
function headNorm(az: number, el: number) {
  const e = 1e-3, a = headSurf(az + e, el).sub(headSurf(az - e, el)), b = headSurf(az, el + e).sub(headSurf(az, el - e));
  const nrm = new THREE.Vector3().crossVectors(a, b).normalize();
  return nrm.dot(headSurf(az, el)) < 0 ? nrm.negate() : nrm;
}
/** the elevation where the head surface reaches height y (head-centre space) at azimuth az */
function elAtY(az: number, y: number) {
  let lo = -1.5, hi = 1.5;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (headSurf(az, m).y < y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** the elevation of the hairline (toon.ts hairH) plus `e` (head-normalised units) at azimuth az */
function elAtHair(az: number, e: number) {
  let lo = -1.5, hi = 1.5;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2, p = headSurf(az, m), d = new THREE.Vector3(p.x / HR[0], p.y / HR[1], p.z / HR[2]).normalize();
    if (d.y - hairH(Math.atan2(d.x, d.z)) < e) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}
/** a closed shell lying on the head: columns over azimuth [a0, a1], each from elevation top(az) down to bot(az);
 *  outer surface lifted by thick(az, v) (v 0 = top .. 1 = bottom), inner surface sunk 8 mm into the head, side walls */
function shellGeo(key: string, a0: number, a1: number, top: (az: number) => number, bot: (az: number) => number, thick: (az: number, v: number) => number, nu = 40, nv = 14) {
  return geo(key, () => {
    const pos: number[] = [];
    const P = (i: number, j: number, out: boolean) => {
      const az = a0 + ((a1 - a0) * i) / nu, v = j / nv, el = top(az) + (bot(az) - top(az)) * v;
      return headSurf(az, el).addScaledVector(headNorm(az, el), out ? thick(az, v) : -0.008);
    };
    const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => { for (const p of [a, b, c, a, c, d]) pos.push(p.x, p.y, p.z); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      quad(P(i, j, true), P(i, j + 1, true), P(i + 1, j + 1, true), P(i + 1, j, true));
      quad(P(i, j, false), P(i + 1, j, false), P(i + 1, j + 1, false), P(i, j + 1, false));
    }
    for (let i = 0; i < nu; i++) {
      quad(P(i, 0, false), P(i, 0, true), P(i + 1, 0, true), P(i + 1, 0, false));
      quad(P(i, nv, true), P(i, nv, false), P(i + 1, nv, false), P(i + 1, nv, true));
    }
    for (let j = 0; j < nv; j++) {
      quad(P(0, j, true), P(0, j, false), P(0, j + 1, false), P(0, j + 1, true));
      quad(P(nu, j, false), P(nu, j, true), P(nu, j + 1, true), P(nu, j + 1, false));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return lumpy(g, 0.0012, 40, 5);
  });
}
const tri01 = (x: number) => Math.abs(x - Math.floor(x) - 0.5) * 2;
/** "full" beard: from the sideburns along the jaw and under the chin, the top edge dipping below the lower lip; a
 *  thicker chin with a ragged (tufted) bottom edge */
const beardTop = (az: number) => {
  const a = Math.abs(az);
  const y = a < 0.36 ? -0.142 : a < 0.62 ? -0.142 + 0.06 * ss(0.36, 0.62, a) : a < 1.12 ? -0.082 - 0.016 * ss(0.62, 1.12, a) : -0.098 + 0.104 * ss(1.12, 1.34, a);
  return elAtY(az, y);
};
const fullBeardGeo = () => shellGeo("you:beardFull", -1.42, 1.42, beardTop, (az) => -1.2 + 0.3 * ss(0.7, 1.42, Math.abs(az)) - 0.06 * tri01(az * 3.1 + 0.25) ** 2,
  (az, v) => { const a = Math.abs(az); return (0.024 - 0.017 * ss(0.3, 1.1, a)) * (0.45 + 0.55 * ss(0, 0.35, v)) + 0.008 * ss(0.5, 1, v) * tri01(az * 4.2 + 0.1) ** 1.5 * (1 - 0.6 * ss(0.8, 1.3, a)); }, 48, 14);
/** the moustache: under the nose, drooping at the ends into the beard */
const moustacheGeo = () => shellGeo("you:moustache", -0.6, 0.6,
  (az) => elAtY(az, -0.079 - 0.04 * ss(0.22, 0.6, Math.abs(az))),
  (az) => elAtY(az, -0.097 - 0.062 * ss(0.18, 0.58, Math.abs(az))),
  (az, v) => (0.011 + 0.004 * (1 - ss(0.2, 0.6, Math.abs(az)))) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, v * 1.15))), 24, 6);
/** stubble: the head's own triangles over the beard / moustache area (so it follows the lumps exactly), lifted 1.5 mm,
 *  uv = (azimuth, height) for the stipple texture */
const STUB_U: [number, number] = [-1.6, 1.6], STUB_V: [number, number] = [-0.27, 0.05];
const stubbleGeo = () => geo("you:stubble", () => {
  const h = headGeo(), p = h.attributes.position as THREE.BufferAttribute, n = h.attributes.normal as THREE.BufferAttribute, idx = h.index;
  const pos: number[] = [], uv: number[] = [];
  const keep = (i: number) => {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), az = Math.atan2(x / HR[0], z / HR[2]);
    return Math.abs(az) < 1.5 && y < 0.04 && y > -0.235 && (z > -0.02 || y < -0.12);
  };
  const tris = idx ? idx.count / 3 : p.count / 3;
  for (let t = 0; t < tris; t++) {
    const ii = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k));
    if (!ii.every(keep)) continue;
    for (const i of ii) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      pos.push(x + n.getX(i) * 0.0015, y + n.getY(i) * 0.0015, z + n.getZ(i) * 0.0015);
      uv.push((Math.atan2(x / HR[0], z / HR[2]) - STUB_U[0]) / (STUB_U[1] - STUB_U[0]), (y - STUB_V[0]) / (STUB_V[1] - STUB_V[0]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
});
/** the stipple: random fine dots over the beard area (the lips stay clear), denser toward the chin; white on clear */
const stubbleTex = (amount: number, frame: number) => canvasTexture(`you:stubble:${amount.toFixed(2)}`, 1024, 512, 1, frame, (g) => {
  g.clearRect(0, 0, 1024, 512);
  g.fillStyle = "#ffffff";
  let s = 17;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const N = Math.round(26000 * amount);
  for (let k = 0; k < N; k++) {
    const u = rnd(), v = rnd(), az = STUB_U[0] + u * (STUB_U[1] - STUB_U[0]), y = STUB_V[0] + v * (STUB_V[1] - STUB_V[0]), a = Math.abs(az);
    const top = a < 0.36 ? -0.128 : a < 0.62 ? -0.128 + 0.07 * ss(0.36, 0.62, a) : a < 1.0 ? -0.058 + 0.03 * ss(0.62, 1.0, a) : -0.028 + 0.04 * ss(1.0, 1.3, a);
    const lip = a < 0.3 && y > -0.128 && y < -0.093;                       // the mouth stays clear
    const tash = a < 0.42 && y > -0.093 && y < -0.079;                      // the moustache line under the nose
    const edge = Math.min(1, Math.max(0, (top - y) / 0.03 + 0.25)) * (1 - ss(1.3, 1.5, a));
    if (lip || (!tash && rnd() > edge)) continue;
    const r = (0.9 + rnd() * 1.1) * (0.75 + 0.35 * amount);
    g.beginPath(); g.arc(u * 1024, (1 - v) * 512, r, 0, Math.PI * 2); g.fill();
  }
});
/** What If 05: grey hair at the temples: a thin shell over the hair just above the hairline, in front of / above the ears */
const templeGeo = (s: 1 | -1) => shellGeo(`you:temple2${s}`, s > 0 ? 0.9 : -1.62, s > 0 ? 1.62 : -0.9,
  (az) => elAtHair(az, 0.16 - 0.05 * ss(1.2, 1.6, Math.abs(az))), (az) => elAtHair(az, -0.004),
  (az, v) => (0.0125 + 0.002 * v) * (0.6 + 0.4 * Math.sin(Math.PI * (Math.abs(az) - 0.9) / 0.72)), 18, 8);
type Lock = { az: number; e: number; len: number; w: number; th: number; bend: number; out?: number };
/** one lock of hair: a faceted wedge rooted above the hairline and lying down along the head (head-centre space) */
const lockGeo = (key: string, L: Lock) => geo(`you:lock:${key}`, () => {
  const er = elAtHair(L.az, L.e), et = er - L.len, em = er - L.len * 0.5;
  const at = (az: number, el: number, off: number) => headSurf(az, el).addScaledVector(headNorm(az, el), off);
  const tip = at(L.az + L.bend, et, 0.006);
  if (L.out) tip.addScaledVector(headNorm(L.az, et), L.out);
  const pts = [at(L.az - L.w / 2, er, -0.004), at(L.az + L.w / 2, er, -0.004), at(L.az, er + 0.1, L.th * 0.6), at(L.az + L.bend * 0.35, em, L.th), tip];
  return facets(`you:lockF:${key}`, pts.map((v) => [v.x, v.y, v.z] as [number, number, number]));
});
/** the shaggy set: a ragged fringe (brows stay clear), locks in front of and behind the big ears, a nape that reaches
 *  the collar and a few bed-head spikes on the crown */
const SHAG: Lock[] = [
  { az: 0.12, e: 0.05, len: 0.2, w: 0.3, th: 0.024, bend: -0.12 }, { az: -0.62, e: 0.04, len: 0.16, w: 0.32, th: 0.022, bend: -0.1 },
  { az: 0.66, e: 0.04, len: 0.15, w: 0.3, th: 0.022, bend: 0.12 },
  { az: 1.12, e: 0.03, len: 0.17, w: 0.22, th: 0.02, bend: 0.05 }, { az: -1.12, e: 0.03, len: 0.17, w: 0.22, th: 0.02, bend: -0.05 },
  { az: 1.74, e: 0.04, len: 0.3, w: 0.26, th: 0.022, bend: 0.04 }, { az: -1.74, e: 0.04, len: 0.3, w: 0.26, th: 0.022, bend: -0.04 },
  { az: 1.95, e: 0.04, len: 0.42, w: 0.36, th: 0.026, bend: 0.06, out: 0.01 }, { az: -1.95, e: 0.04, len: 0.42, w: 0.36, th: 0.026, bend: -0.06, out: 0.01 },
  { az: 2.35, e: 0.04, len: 0.5, w: 0.48, th: 0.028, bend: 0.08, out: 0.016 }, { az: -2.35, e: 0.04, len: 0.5, w: 0.48, th: 0.028, bend: -0.08, out: 0.016 },
  { az: 2.75, e: 0.04, len: 0.55, w: 0.5, th: 0.028, bend: 0.08, out: 0.02 }, { az: -2.75, e: 0.04, len: 0.55, w: 0.5, th: 0.028, bend: -0.08, out: 0.02 },
  { az: 3.14, e: 0.04, len: 0.6, w: 0.5, th: 0.03, bend: 0.0, out: 0.024 },
];
/** bed-head spikes (head-centre space), like the cowlick */
const spikeGeo = (i: number) => {
  const S: [number, number, number][][] = [
    [[0.05, 0.17, 0.03], [0.1, 0.15, 0.02], [0.08, 0.15, -0.03], [0.15, 0.22, 0.02], [0.08, 0.19, 0.0]],
    [[-0.06, 0.17, 0.0], [-0.11, 0.15, -0.02], [-0.07, 0.15, -0.06], [-0.16, 0.21, -0.05], [-0.08, 0.19, -0.03]],
    [[0.0, 0.14, -0.13], [0.06, 0.13, -0.12], [0.03, 0.1, -0.16], [0.05, 0.18, -0.22], [0.03, 0.15, -0.13]],
  ];
  return facets(`you:spike${i}`, S[i]);
};

// ---------------------------------------------------------------- the component
type PartOpt = { hull?: false | 0.5 | 1; plate?: boolean; shadow?: boolean };
type Role = { fill: ToonMat; plate: ToonMat };
const SPRAY: V3[] = [[0.9, 0.5, 0.2], [0.6, 0.9, -0.3], [1.0, 0.1, 0.5], [0.4, 0.7, 0.8], [0.8, -0.1, -0.6], [0.2, 1.0, 0.1], [0.7, 0.3, -0.9]];
export const You: React.FC<YouProps> = (props) => {
  const spec = props.spec ?? YOU;
  const t = props.t ?? 0;
  const seed = props.seed ?? 7;
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const sh = props.shadows ?? true;
  const layer = props.layer ?? NOINK;
  const K = props.scale ?? 1;

  // ---------------- materials (created once, written every render)
  const mats = useMemo(() => ({
    bank: new Map<string, Role>(), head: makeToon({ head: true }), headPlate: makeToon({ head: true, plate: true }), hull: makeHull(), hullThin: makeHull(),
    water: new THREE.MeshPhysicalMaterial({ color: "#d8f0ff", roughness: 0.03, transmission: 0.92, thickness: 0.12, ior: 1.33, clearcoat: 1, clearcoatRoughness: 0.02, attenuationColor: new THREE.Color("#9fd4f4"), attenuationDistance: 0.12, specularIntensity: 1 }),
    stub: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.head.dispose(); mats.headPlate.dispose(); mats.hull.dispose(); mats.hullThin.dispose(); mats.water.dispose(); mats.stub.dispose(); }, [mats]);
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const gain = props.light?.gain ?? cl.gain, tint = props.light?.tint ?? cl.tint;
  // invisible (What If 02, invisible.ts): the glass kit exists whenever the prop is given, glass is drawn when > 0
  const kit = useGlassKit(props.invisible !== undefined);
  const inv = Math.min(1, Math.max(0, props.invisible ?? 0));
  const glassOn = kit !== null && inv > 0;

  // ---------------- rig
  const rig = youRig(props);
  const M0 = fk(rig), M = withNoodle(M0, props.noodle);   // What If 07: knees and feet follow the noodle legs (off by default)
  const noodleG = useMemo(() => [new THREE.BufferGeometry(), new THREE.BufferGeometry()], []);
  const root = rootMatrix(props);

  // ---------------- print screen: fixed fine dot pitch, grid anchored to the chest (moves with the person)
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const chest = new THREE.Vector3(0, 0.2, 0).applyMatrix4(M.spine).applyMatrix4(root);
  const headW = new THREE.Vector3(0, DIM.headC, 0).applyMatrix4(M.head).applyMatrix4(root);
  const screen = printScreen(st, W, H, chest, props.print?.pitch ?? 3.6);
  let res = 1024;
  if (st) {
    const hd = Math.max(0.05, headW.distanceTo(new THREE.Vector3(...st.cam.pos)));
    const headPx = ((2 * FACE_R * K) / hd) * (1920 / 2) / Math.tan((st.cam.fov * D2R) / 2);
    res = headPx > 520 ? 2048 : headPx > 160 ? 1024 : 512;
  }
  if (glassOn) kit.frame({ v: inv, res: [W, H], pxScale, scale: K, gain, hands: [new THREE.Vector3(0, -0.06, 0.02).applyMatrix4(M.haL).applyMatrix4(root), new THREE.Vector3(0, -0.06, 0.02).applyMatrix4(M.haR).applyMatrix4(root)] });
  const off: OffReg = { w: (props.print?.off ?? 0.021) * K, min: 2.4, max: 12, push: 0.045 * K };
  const dotK = props.print?.dots ?? 1;
  const role = (name: string, color: string, o: { t0?: number; shade?: string } = {}) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const p = { color, shade: o.shade, gain, tint, t0: o.t0, rMax: 0.74 * dotK, seed: mats.bank.size * 1.7, screen, off };
    setToon(r.fill, p); setToon(r.plate, p);
    return r;
  };
  const inkC = untone(INK);
  const lw = (props.line?.width ?? 0.0168) * K, pmin = props.line?.pxMin ?? 1.5, pmax = props.line?.pxMax ?? 9;
  setHull(mats.hull, { res: [W, H], width: lw, pxMin: pmin, pxMax: pmax, pxScale, seed: seed * 0.37, ink: inkC });
  setHull(mats.hullThin, { res: [W, H], width: lw * 0.6, pxMin: pmin * 0.65, pxMax: pmax * 0.6, pxScale, seed: seed * 0.53 + 3, ink: inkC, wob: 0.25 });

  // ---------------- face
  const ex = props.expr ?? "neutral";
  const [eA, eB, eW] = Array.isArray(ex) ? ex : [ex, ex, 0];
  const blink = props.blink ?? autoBlink(t, seed);
  const frame = st?.f ?? 0;
  const kidK = kidHead(spec), kid = Math.min(1, Math.max(0, spec.kid ?? 0)), ageK = Math.min(1, Math.max(0, spec.age ?? 0));
  const fid = { lashes: spec.lashes, freckles: spec.freckles, ...(ageK > 0 ? { age: Math.round(ageK * 20) / 20 } : {}), ...(kid > 0.5 ? { kid: true } : {}), ...(spec.mask ? { mask: spec.mask } : {}), ...(spec.whites ? { whites: true } : {}) };
  const faceA = faceTexture(eA, blink, spec.skin, res, frame, fid), faceB = eW > 0 ? faceTexture(eB, blink, spec.skin, res, frame, fid) : faceA;
  const hairStyle = spec.hairStyle ?? "short";
  const hairCol = hairStyle === "buzz" ? mixHex(spec.hair, spec.skin, 0.35) : spec.hair;
  for (const hm of [mats.head, mats.headPlate]) {
    setToon(hm, { color: spec.skin, gain, tint, rMax: 0.74 * dotK, seed: 0.3, screen, off });
    const hu = hm.uniforms;
    (hu.uRad.value as THREE.Vector3).set(...HR);
    (hu.uHair.value as THREE.Color).set(hairCol);
    (hu.uHairShade.value as THREE.Color).set(spec.hairDots);
    hu.uHairOn.value = 1;
    hu.uLineW.value = lw * 0.5;
    (hu.uLinePx.value as THREE.Vector2).set(pmin * 0.8 * pxScale, pmax * 0.5 * pxScale);
    hu.uFaceA.value = faceA; hu.uFaceB.value = faceB; hu.uFaceMix.value = eW;
    hu.uFaceR.value = FACE_R; hu.uFaceOn.value = 1;
    hu.uFaceT0.value = 0.05; hu.uFaceRMax.value = 0.74 * dotK;
  }
  const coldK = (eA === "cold" ? 1 - eW : 0) + (eB === "cold" ? eW : 0);

  // ---------------- colour roles
  const legsCol = spec.legs ?? spec.skin;
  const skin = role("skin", spec.skin);
  const neckM = role("neck", spec.skin, { t0: -0.6 });                    // the neck sits in the shadow tone
  const nose = role("nose", mixHex(spec.skin, "#e8706a", 0.5 * coldK));
  const noseF = role("noseF", mixHex(mixHex(spec.skin, "#d9683f", 0.2), "#e8706a", 0.5 * coldK));
  const hair = role("hair", hairCol, { shade: spec.hairDots });
  const hood = role("hoodie", spec.hoodie);
  const top2 = role("top2", spec.top2 ?? mixHex(spec.hoodie, "#ffffff", 0.6));
  const jeans = role("jeans", spec.jeans);
  const legs = role("legs", legsCol);
  const shoe = role("shoe", spec.shoe);
  const sole = role("sole", spec.sole);
  const accent = role("accent", spec.accent);
  const inkM = role("ink", INK);
  const capM = role("cap", spec.cap ?? spec.accent);
  const beardM = role("beard", spec.beard ?? spec.hair, { shade: spec.hairDots });
  const sockM = role("sock", spec.sock ?? "#fdf7ea");

  let n = 0;
  const part = (g: THREE.BufferGeometry, r: Role, pos?: V3, rot?: V3, scale?: V3 | number, o: PartOpt = {}) => {
    const hull = o.hull ?? 1;
    if (glassOn) return <group key={n++} position={pos} rotation={rot} scale={scale}>{kit.meshes(g, r.fill, (o.plate ?? true) ? r.plate : null, hull === false ? null : hull === 0.5 ? mats.hullThin : mats.hull, { layer, cast: sh && (o.shadow ?? true), recv: sh })}</group>;
    return (
      <group key={n++} position={pos} rotation={rot} scale={scale}>
        <mesh geometry={g} material={r.fill} castShadow={sh && (o.shadow ?? true)} receiveShadow={sh} layers={layer} />
        {(o.plate ?? true) && <mesh geometry={g} material={r.plate} receiveShadow={sh} layers={layer} renderOrder={1} />}
        {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
      </group>
    );
  };
  const bone = (b: Bone, kids: React.ReactNode) => <group key={b} matrixAutoUpdate={false} matrix={M[b]}>{kids}</group>;

  // ---------------- head (head bone space; head centre at headC)
  const earK = (1 - 0.22 * kid) * (1 + 0.12 * ageK);
  const earKids = [-1, 1].map((s) => (
    <group key={`ear${s}`} position={[s * (HR[0] + 0.006), -0.028, -0.02]} rotation={[0, s * 0.55, s * -0.12]} scale={earK === 1 ? undefined : earK}>
      {part(sblob(0.022, 0.074, 0.056, 2.4, 0.08, 5 + s, 22), skin, [s * 0.012, 0, 0])}
      {part(tubePath(`you:earC2${s}`, [[s * 0.03, 0.036, 0.026], [s * 0.036, 0.0, 0.034], [s * 0.032, -0.036, 0.02]], 0.0042, 10), inkM, undefined, undefined, undefined, { hull: false, plate: false, shadow: false })}
    </group>
  ));
  const hairKids: React.ReactNode[] = [];
  if (hairStyle === "short" || hairStyle === "buzz") { if (hairStyle === "short" && !spec.noCowlick) for (const i of [0, 1]) hairKids.push(<React.Fragment key={`cl${i}`}>{part(cowlickGeo(i), hair, undefined, undefined, undefined, { hull: 0.5 })}</React.Fragment>); }
  const shag = Math.min(1, Math.max(0, spec.shag ?? 0));
  if (shag > 0) {
    const k = 0.45 + 0.55 * shag;
    SHAG.forEach((L, i) => hairKids.push(<React.Fragment key={`sh${i}`}>{part(lockGeo(`${i}:${k.toFixed(2)}`, { ...L, len: L.len * k, th: L.th * (0.7 + 0.3 * shag), out: (L.out ?? 0) * shag }), hair, undefined, undefined, undefined, { hull: 0.5 })}</React.Fragment>));
    for (let i = 0; i < 3; i++) hairKids.push(<React.Fragment key={`sp${i}`}>{part(spikeGeo(i), hair, undefined, undefined, undefined, { hull: 0.5 })}</React.Fragment>);
  }
  if (hairStyle === "long") {
    hairKids.push(<React.Fragment key="long">{part(longHairGeo(), hair, [0, 0, -0.02])}</React.Fragment>);
    for (const s of [-1, 1]) hairKids.push(<React.Fragment key={`lock${s}`}>{part(sblob(0.03, 0.15, 0.06, 2.4, 0.08, 31 + s, 18), hair, [s * (HR[0] + 0.004), -0.07, 0.03], [0.1, 0, s * 0.08])}</React.Fragment>);
  }
  if (hairStyle === "bun") hairKids.push(<React.Fragment key="bun">{part(sblob(0.075, 0.07, 0.07, 2.2, 0.1, 33, 20), hair, [0, 0.16, -0.12])}</React.Fragment>);
  const tieM = spec.hairTie ? role("hairTie", spec.hairTie) : accent;
  if (hairStyle === "pigtails") for (const s of [-1, 1]) {   // What If 05: two bunches at the sides, tied with bobbles
    hairKids.push(<React.Fragment key={`pt${s}`}>{part(sblob(0.03, 0.03, 0.03, 2, 0.05, 37 + s, 14), tieM, [s * (HR[0] + 0.01), 0.06, -0.07])}</React.Fragment>);
    hairKids.push(<React.Fragment key={`pg${s}`}>{part(tubePath(`you:pigtail${s}`, [[s * (HR[0] + 0.012), 0.06, -0.07], [s * (HR[0] + 0.06), 0.02, -0.08], [s * (HR[0] + 0.085), -0.06, -0.07], [s * (HR[0] + 0.075), -0.13, -0.05]], 0.032, 14), hair)}</React.Fragment>);
  }
  if (hairStyle === "beanie") {
    hairKids.push(<React.Fragment key="beanie">{part(beanieGeo(), capM)}</React.Fragment>);
    hairKids.push(<React.Fragment key="cuff">{part(ring(HR[0] * 1.1, HR[2] * 1.14, 0.06, 0.014, 0.05, 38, 2.6), capM, [0, 0.125, -0.012])}</React.Fragment>);
  }
  if (spec.flowers) {
    const fl = role("flowers", spec.flowers), fc = role("flowerC", "#e3ae45");
    ([[0.15, 0.1, 0.05, 0.03], [0.165, 0.05, 0.0, 0.026], [0.15, 0.13, -0.035, 0.022]] as [number, number, number, number][]).forEach(([x, y, z, r], i) => {
      hairKids.push(<React.Fragment key={`fl${i}`}>{part(sblob(r, r, r * 0.55, 2.2, 0.12, 60 + i, 14), fl, [x, y, z], [0.2, 1.2, 0.3])}</React.Fragment>);
      hairKids.push(<React.Fragment key={`fc${i}`}>{part(sblob(r * 0.35, r * 0.35, r * 0.3, 2, 0.05, 63 + i, 10), fc, [x + 0.012, y, z], undefined, undefined, { hull: false })}</React.Fragment>);
    });
  }
  if (spec.greyTemples) for (const s of [-1, 1] as const) hairKids.push(<React.Fragment key={`tp${s}`}>{part(templeGeo(s), role("temples", spec.greyTemples, { shade: mixHex(spec.greyTemples, spec.hairDots, 0.5) }), undefined, undefined, undefined, { hull: 0.5 })}</React.Fragment>);
  if (hairStyle === "ponytail") {
    hairKids.push(<React.Fragment key="tie">{part(sblob(0.035, 0.03, 0.03, 2, 0.05, 34, 14), tieM, [0, 0.08, -0.19])}</React.Fragment>);
    hairKids.push(<React.Fragment key="tail">{part(tubePath("you:ponytail", [[0, 0.08, -0.19], [0, 0.02, -0.25], [0, -0.1, -0.27], [0, -0.22, -0.24]], 0.038, 16), hair)}</React.Fragment>);
  }
  if (hairStyle === "curly") for (let i = 0; i < 9; i++) {
    const az = -2.6 + i * 0.65, y = 0.55 + 0.25 * Math.sin(i * 1.7), c = Math.sqrt(1 - y * y);
    hairKids.push(<React.Fragment key={`cu${i}`}>{part(sblob(0.045, 0.04, 0.045, 2, 0.12, 40 + i, 14), hair, [Math.sin(az) * c * HR[0] * 1.02, y * HR[1] * 1.02 + 0.01, Math.cos(az) * c * HR[2] * 1.02])}</React.Fragment>);
  }
  if (hairStyle === "cap" && !spec.capHigh) {
    hairKids.push(<React.Fragment key="cap">{part(capDomeGeo(), capM)}</React.Fragment>);
    hairKids.push(<React.Fragment key="visor">{part(rbox(0.25, 0.018, 0.13, 0.008, 0.05, 35), capM, [0, 0.095, HR[2] + 0.04], [0.12, 0, 0])}</React.Fragment>);
  }
  if (hairStyle === "cap" && spec.capHigh) {
    hairKids.push(<React.Fragment key="cap">{part(capDomeHighGeo(), capM)}</React.Fragment>);
    hairKids.push(<React.Fragment key="visor">{part(rbox(0.23, 0.016, 0.1, 0.007, 0.045, 35), capM, [0, 0.122, HR[2] + 0.035], [-0.14, 0, 0])}</React.Fragment>);
  }
  const faceExtras: React.ReactNode[] = [];
  if (spec.beard && spec.beardStyle === "full") {
    faceExtras.push(<React.Fragment key="beard">{part(fullBeardGeo(), beardM)}</React.Fragment>);
    faceExtras.push(<React.Fragment key="tash">{part(moustacheGeo(), beardM, undefined, undefined, undefined, { hull: 0.5, plate: false })}</React.Fragment>);
  } else if (spec.beard) faceExtras.push(<React.Fragment key="beard">{part(sblob(0.135, 0.05, 0.06, 2.6, 0.06, 36, 24), beardM, [0, -0.178, HR[2] * 0.62])}</React.Fragment>);
  const stubble = Math.min(1, Math.max(0, spec.stubble ?? 0));
  if (stubble > 0 && !glassOn) {
    if (!mats.stub.map) mats.stub.needsUpdate = true;
    mats.stub.map = stubbleTex(Math.round(stubble * 20) / 20, frame);
    mats.stub.color.copy(untone(mixHex(spec.hairDots, spec.skin, 0.3)));
    mats.stub.opacity = Math.min(1, 0.55 + 0.6 * stubble);
    faceExtras.push(<mesh key="stubble" geometry={stubbleGeo()} material={mats.stub} layers={layer} renderOrder={3} />);
  }
  if (spec.glasses) {
    const gm = role("glasses", spec.glasses);
    for (const s of [-1, 1]) faceExtras.push(<React.Fragment key={`gl${s}`}>{part(ring(0.045, 0.006, 0.006, 0.003, 0, 2, 3.2), gm, [s * 0.064, 0.0, HR[2] + 0.012], [Math.PI / 2, 0, 0], [1, 1, 0.8], { hull: false, plate: false })}</React.Fragment>);
    faceExtras.push(<React.Fragment key="glb">{part(rbox(0.03, 0.006, 0.006, 0.002), gm, [0, 0.008, HR[2] + 0.014], undefined, undefined, { hull: false, plate: false })}</React.Fragment>);
  }
  if (spec.specs) {   // What If 05: proper frames (eye centres from face.ts: x -15.5 / 16.5, y -1 / -2.2 sheet px)
    const gm = role("specs", spec.specs), px = HR[0] / 42;
    for (const s of [-1, 1]) {
      const ex = (s < 0 ? -15.5 : 16.5) * px, ey = -(s < 0 ? -1 : -2.2) * px - 0.004 - (spec.specsDrop ?? 0);
      faceExtras.push(<React.Fragment key={`spc${s}`}>{part(ring(0.05, 0.043, 0.01, 0.007, 0, 2, 3.2), gm, [ex, ey, HR[2] + 0.018], [Math.PI / 2 - 0.04, s * 0.14, 0], undefined, { hull: 0.5, plate: false })}</React.Fragment>);
      faceExtras.push(<React.Fragment key={`spt${s}`}>{part(rbox(0.008, 0.01, 0.17, 0.003), gm, [s * (HR[0] + 0.01), ey + 0.012, 0.085], [0, s * 0.04, 0], undefined, { hull: false, plate: false, shadow: false })}</React.Fragment>);
    }
    faceExtras.push(<React.Fragment key="spb">{part(rbox(0.03, 0.009, 0.009, 0.003), gm, [0.003, 0.012 - (spec.specsDrop ?? 0), HR[2] + 0.024], undefined, undefined, { hull: false, plate: false })}</React.Fragment>);
  }
  if (spec.shades) {
    const fm = role("shadesFrame", spec.shades), lm = role("shadesLens", "#1e2329", { shade: "#0d0f12" });
    for (const s of [-1, 1]) {
      faceExtras.push(<React.Fragment key={`sgl${s}`}>{part(rbox(0.098, 0.06, 0.012, 0.016, 0.02, 80 + s), lm, [s * 0.066, 0.006, HR[2] + 0.02], [0.04, s * 0.16, 0], undefined, { hull: 0.5, plate: false })}</React.Fragment>);
      faceExtras.push(<React.Fragment key={`sgt${s}`}>{part(rbox(0.009, 0.012, 0.19, 0.003), fm, [s * (HR[0] + 0.012), 0.018, 0.075], [0, s * 0.03, 0], undefined, { hull: false, plate: false, shadow: false })}</React.Fragment>);
    }
    faceExtras.push(<React.Fragment key="sgb">{part(rbox(0.04, 0.012, 0.012, 0.004), fm, [0, 0.026, HR[2] + 0.028], undefined, undefined, { hull: false, plate: false })}</React.Fragment>);
  }
  if (spec.headphones) {   // What If 06: over-ear headphones (head-centre space)
    const hp = role("headphones", spec.headphones), pad = role("hpPad", mixHex(spec.headphones, "#000000", 0.35));
    for (const s of [-1, 1]) {
      faceExtras.push(<React.Fragment key={`hpc${s}`}>{part(sblob(0.03, 0.058, 0.052, 2.4, 0.04, 70 + s, 22), hp, [s * (HR[0] + 0.036), -0.03, -0.02])}</React.Fragment>);
      faceExtras.push(<React.Fragment key={`hpp${s}`}>{part(sblob(0.018, 0.05, 0.045, 2.2, 0.03, 72 + s, 18), pad, [s * (HR[0] + 0.012), -0.03, -0.02], undefined, undefined, { hull: 0.5 })}</React.Fragment>);
    }
    faceExtras.push(<React.Fragment key="hpb">{part(tubePath("you:hpBand", [[-(HR[0] + 0.036), 0.02, -0.02], [-(HR[0] + 0.01), 0.14, -0.02], [0, HR[1] + 0.035, -0.02], [HR[0] + 0.01, 0.14, -0.02], [HR[0] + 0.036, 0.02, -0.02]], 0.014, 28), hp)}</React.Fragment>);
  }
  const cheekK = Math.min(2.6, Math.max(Math.max(0, props.cheeks ?? 0), 0.55 * Math.min(1, Math.max(0, props.swell ?? 0))));
  const headPuff = cheekK > 0.02 ? Math.round(cheekK * 10) / 10 : 0;   // What If 06: puffed cheeks = a swollen head shell
  const headKids = (
    <group position={[0, DIM.headC * (props.headOnly ? 1 : kidK), 0]} scale={kidK === 1 || props.headOnly ? undefined : kidK}>
      {glassOn ? kit.meshes(headGeo(headPuff), mats.head, mats.headPlate, mats.hull, { layer, cast: sh, recv: sh, head: true }) : <>
        <mesh geometry={headGeo(headPuff)} material={mats.head} castShadow={sh} receiveShadow={sh} layers={layer} />
        <mesh geometry={headGeo(headPuff)} material={mats.headPlate} receiveShadow={sh} layers={layer} renderOrder={1} />
        <mesh geometry={headGeo(headPuff)} material={mats.hull} layers={layer} renderOrder={2} />
      </>}
      {spec.noseInk ? <group position={[0, 0.002, NOSE_Z * (1 - 0.6)]} scale={[0.8, 0.74, 0.6]}>
        {part(noseFrontGeo(), noseF, undefined, undefined, undefined, { plate: false })}
        {part(noseLineGeo(), inkM, undefined, undefined, undefined, { hull: false, plate: false, shadow: false })}
      </group> : (() => { const k = (1 - 0.45 * kid) * (1 + 0.1 * ageK), P: V3 = [0.004, -0.05, NOSE_Z]; return k === 1 ? part(noseGeo(), nose, undefined, undefined, undefined, { plate: false }) : part(noseGeo(), nose, [P[0] * (1 - k), P[1] * (1 - k), P[2] * (1 - k)], undefined, k, { plate: false }); })()}
      {earKids}
      {hairKids}
      {faceExtras}
    </group>
  );
  if (props.headOnly) {
    const hq = rig.q.neck.clone().multiply(rig.q.head);
    return (
      <group position={props.position} rotation={[0, (props.rotationY ?? 0) * D2R, 0]} scale={K}>
        <group quaternion={hq}><group position={[0, -DIM.headC, 0]}>{headKids}</group></group>
      </group>
    );
  }

  // ---------------- torso (spine space): boxy crew-neck sweatshirt / tee / open jacket, hem band, rib collar
  const bw = spec.build ?? 1, top = spec.top ?? "sweat";
  const mu = Math.min(1, Math.max(0, spec.muscle ?? 0));
  const bwx = bw * (1 + 0.2 * mu), bwz = bw * (1 + 0.14 * mu);          // = bw without muscle
  /** sleeve / limb thickening about the bone axis (undefined without muscle: geometry unchanged) */
  const ms = (k: number): V3 | undefined => (mu > 0 ? [1 + k * mu, 1, 1 + k * mu] : undefined);
  const torsoKids = [
    part(lathe("you:torsoR", TORSO, TSX, TSZ, 40, 0.025, 4, SQ), hood, undefined, undefined, [bwx, 1, bwz]),
    part(ring(0.074, 0.064, 0.042, 0.014, 0.04, 5, 2.4), top === "tee" ? top2 : hood, [0, 0.338, 0.004], [0.1, 0, 0], undefined, { hull: 0.5 }),
  ];
  if (top === "sweat" && !spec.stripes) torsoKids.push(part(rbox(0.21, 0.11, 0.028, 0.008, 0.06, 3), hood, [0.004, -0.02, front(-0.02) * bwz - 0.002], [-0.05, 0, 0.02], [bwx, 1, 1]));
  if (spec.badge) {   // a blank ID card on a clip, left chest
    const bz = front(0.16, 0.08) * bwz;
    torsoKids.push(part(rbox(0.055, 0.075, 0.008, 0.004), role("badge", spec.badge), [0.08, 0.15, bz + 0.012], [-0.05, 0, 0.04], undefined, { hull: 0.5, plate: false }));
    torsoKids.push(part(rbox(0.012, 0.02, 0.01, 0.003), inkM, [0.08, 0.197, bz + 0.012], undefined, undefined, { hull: false, plate: false, shadow: false }));
  }
  if (spec.stripes) {   // bands round the torso (the sweatshirt shape), each a thin lathe ring just outside the surface
    const sm = role("stripes", spec.stripes);
    [-0.1, -0.02, 0.06, 0.14, 0.22].forEach((y, i) => {
      const r0 = torsoR(y) + 0.004, r1 = torsoR(y + 0.04) + 0.004;
      torsoKids.push(part(lathe(`you:stripe${i}`, [[r0 - 0.003, y - 0.001], [r0, y], [r1, y + 0.04], [r1 - 0.003, y + 0.041]], TSX, TSZ, 40, 0, 4, SQ), sm, undefined, undefined, [bwx, 1, bwz], { hull: false }));
    });
  }
  if (top === "jacket") {
    const fz = front(0.1) * bwz;
    torsoKids.push(part(rbox(0.1, 0.4, 0.02, 0.008, 0.04, 4), top2, [0, 0.1, fz + 0.002], [-0.04, 0, 0], spec.tie ? [0.62, 1, 1] : undefined, { hull: 0.5 }));
    for (const s of [-1, 1]) torsoKids.push(part(facets(`you:lapel${s}`, [[s * 0.02, 0.33, 0.07], [s * 0.1, 0.3, 0.07], [s * 0.05, 0.14, front(0.14) + 0.01], [s * 0.03, 0.3, 0.1]]), hood, undefined, undefined, undefined, { hull: 0.5 }));
    if (spec.tie) {   // a necktie down the narrow shirt panel: knot under the collar, a long blade with a pointed end
      const tm = role("tie", spec.tie);
      torsoKids.push(part(rbox(0.036, 0.03, 0.016, 0.006), tm, [0, 0.305, fz + 0.016], [-0.05, 0, 0], undefined, { hull: 0.5, plate: false }));
      torsoKids.push(part(facets("you:tieBlade", [[-0.014, 0.29, 0.012], [0.014, 0.29, 0.012], [0.024, 0.05, 0.012], [0, 0.02, 0.012], [-0.024, 0.05, 0.012], [-0.014, 0.29, 0], [0.014, 0.29, 0], [0.024, 0.05, 0], [0, 0.02, 0], [-0.024, 0.05, 0]]), tm, [0, 0, fz + 0.004], [-0.04, 0, 0], undefined, { hull: 0.5, plate: false }));
    } else torsoKids.push(part(rbox(0.006, 0.36, 0.01, 0.002), inkM, [0, 0.1, fz + 0.012], undefined, undefined, { hull: false, plate: false, shadow: false }));
  }

  const chestK = Math.min(1, Math.max(0, props.chest ?? 0));
  // ---------------- pelvis: the waist, two cheeks of the seat and a crotch (reads right from below, even as a giant)
  const bottom = spec.bottom ?? "jeans";
  const pelvisKids: React.ReactNode[] = [
    part(lathe("you:tail", TAIL, TSX, TSZ, 40, 0.02, 12, SQ), hood, undefined, undefined, [bw, 1, bw]),
    part(ring(0.18, 0.18 * TSZ, 0.05, 0.012, 0.05, 2, SQ), hood, [0, -0.075, 0], undefined, [bw, 1, bw]),
    part(lathe("you:waist2", WAIST, 1.0, 0.66, 36, 0.02, 8, 2.0), jeans, undefined, undefined, [bw, 1, bw]),
    ...[-1, 1].map((s) => part(sblob(0.085, 0.09, 0.08, 2.2, 0.05, 50 + s, 22), jeans, [s * 0.072 * bw, -0.075, -0.03], [0.15, 0, s * 0.06], undefined, { hull: 0.5 })),
    part(sblob(0.06, 0.06, 0.075, 2.2, 0.04, 53, 18), jeans, [0, -0.105, 0.01], undefined, undefined, { hull: false }),
  ];
  const bellyK = Math.min(1, Math.max(0, props.belly ?? 0));
  if (bellyK > 0.01)   // What If 06: a soft bulge of the shirt over the belly (gas)
    pelvisKids.push(<group key="belly" position={[0, 0.06, 0.072 + 0.03 * bellyK]} scale={[0.8 + 0.2 * bellyK, 0.8 + 0.2 * bellyK, 0.35 + 0.65 * bellyK]}>{part(sblob(0.12, 0.085, 0.07, 2.2, 0.03, 57, 20), hood, undefined, undefined, [bw, 1, 1], { hull: 0.5 })}</group>);
  if (spec.harness) {   // What If 06: webbing belt over the shirt tail + buckle + a steel D-ring on the left hip
    const hm = role("harness", spec.harness), steel = role("steel", "#c9cdd2"), z0 = 0.181 * TSZ * bw;
    pelvisKids.push(part(ring(0.192 * bw, 0.192 * TSZ * bw + 0.012, 0.05, 0.012, 0.02, 7, SQ), hm, [0, 0.0, 0], undefined, undefined, { hull: 0.5 }));
    pelvisKids.push(part(rbox(0.07, 0.055, 0.016, 0.006), steel, [0, 0.0, z0 + 0.02], undefined, undefined, { hull: 0.5, plate: false }));
    pelvisKids.push(part(ring(0.024, 0.024, 0.008, 0.009, 0, 3), steel, HARNESS_LOCAL, [0, 0, Math.PI / 2], undefined, { hull: 0.5, plate: false }));
  }
  if (bottom === "skirt") pelvisKids.push(part(lathe("you:skirt", [[0, -0.46], [0.27, -0.46], [0.24, -0.3], [0.19, -0.1], [0.155, 0.06], [0, 0.065]], 1.0, 0.85, 36, 0.03, 9, 2.4), jeans, undefined, undefined, [bw, 1, bw]));

  // ---------------- arms: squarish sleeves with flat joint caps (angular elbows), retro mittens
  const armKids = (s: 1 | -1) => {
    const b = s > 0 ? (["shL", "elL", "haL"] as const) : (["shR", "elR", "haR"] as const);
    const shortSleeve = top === "tee";
    const up = shortSleeve
      ? [part(sblob(0.07, 0.07, 0.066, 2.4, 0.05, 20 + s, 22), hood, [0, -0.012, 0], undefined, ms(0.75)), part(taper(0.069, 0.064, 0.12, 0.05, 21 + s, 0.6, 2.6), hood, undefined, undefined, ms(0.85)), part(taper(0.046, 0.04, DIM.upper, 0.03, 61 + s, 0.6), skin, undefined, undefined, ms(1.0), { hull: 1 })]
      : [part(sblob(0.07, 0.07, 0.066, 2.4, 0.05, 20 + s, 22), hood, [0, -0.012, 0], undefined, ms(0.75)), part(taper(0.067, 0.058, DIM.upper, 0.05, 21 + s, 0.6, 2.6), hood, undefined, undefined, ms(0.85))];
    if (mu > 0) up.push(part(sblob(0.06, 0.08, 0.055, 2.2, 0.04, 90 + s, 18), shortSleeve ? skin : hood, [0, -0.13, 0.04 * mu], undefined, [mu, mu, mu], { hull: 0.5 }));   // the biceps
    const fo = shortSleeve
      ? [part(taper(0.04, 0.034, DIM.fore, 0.03, 63 + s, 0.6), skin, undefined, undefined, ms(0.7))]
      : [
        part(taper(0.06, 0.05, DIM.fore - 0.03, 0.05, 23 + s, 0.6, 2.6), hood, undefined, undefined, ms(0.6)),
        part(ring(0.048, 0.046, 0.04, 0.009, 0, 2, 2.6), hood, [0, -DIM.fore + 0.035, 0], undefined, ms(0.5)),
        part(taper(0.038, 0.034, DIM.fore, 0, 1), skin, undefined, undefined, ms(0.5), { hull: false, plate: false }),
      ];
    if (spec.stripes && !shortSleeve) {
      const sm = role("stripes", spec.stripes);
      up.push(...[0.07, 0.15].map((y) => part(ring(0.068 - 0.03 * y, 0.068 - 0.03 * y, 0.035, 0.006, 0, 2, 2.6), sm, [0, -y, 0], undefined, ms(0.85), { hull: false })));
      fo.push(...[0.05, 0.13].map((y) => part(ring(0.06 - 0.04 * y, 0.06 - 0.04 * y, 0.032, 0.006, 0, 2, 2.6), sm, [0, -y, 0], undefined, ms(0.6), { hull: false })));
    }
    const hand = [
      part(rbox(0.048, 0.092, 0.078, 0.02, 0.06, 25 + s), skin, [0, -0.05, 0.006]),
      part(rbox(0.026, 0.05, 0.03, 0.011, 0.05, 27), skin, [-s * 0.004, -0.024, 0.044], [-0.75, 0, 0], undefined, { hull: 0.5 }),
    ];
    const sw = Math.min(1, Math.max(0, props.swell ?? 0));
    return [bone(b[0], up), bone(b[1], fo), bone(b[2], sw > 0 ? <group key="swell" scale={[1 + 0.17 * sw, 1 + 0.07 * sw, 1 + 0.15 * sw]}>{hand}</group> : hand)];
  };
  // ---------------- legs: straight jeans / shorts / bare legs under a skirt, chunky sneakers
  const legKids = (s: 1 | -1) => {
    const b = s > 0 ? (["hipL", "knL", "ftL"] as const) : (["hipR", "knR", "ftR"] as const);
    const th: React.ReactNode[] = [], sn: React.ReactNode[] = [];
    if (bottom === "jeans") {
      th.push(part(taper(0.083, 0.068, DIM.thigh, 0.04, 30 + s, 0.6, 2.5), jeans));
      sn.push(part(taper(0.069, 0.067, DIM.shin - 0.035, 0.04, 32 + s, 0.6, 2.5), jeans), part(ring(0.067, 0.067, 0.032, 0.01, 0.05, 3, 2.5), jeans, [0, -DIM.shin + 0.048, 0]));
    } else {
      th.push(part(taper(0.07, 0.058, DIM.thigh, 0.03, 64 + s, 0.6), legs));
      if (bottom === "shorts") th.push(part(taper(0.086, 0.084, 0.2, 0.04, 66 + s, 0.6, 2.5), jeans));
      sn.push(part(taper(0.058, 0.044, DIM.shin, 0.03, 68 + s, 0.6), legs));
      if (bottom === "shorts") sn.push(part(ring(0.046, 0.046, 0.05, 0.008, 0.03, 70 + s), sockM, [0, -DIM.shin + 0.06, 0]));
    }
    const gy = -DIM.ankle;
    const ft = [
      part(rbox(0.108, 0.075, 0.238, 0.026, 0.05, 34 + s), shoe, [0, gy + 0.062, 0.05]),
      part(rbox(0.12, 0.042, 0.262, 0.012, 0.03, 36 + s), sole, [0, gy + 0.021, 0.052]),
      part(rbox(0.06, 0.02, 0.095, 0.008, 0.0, 3), shoe, [0, gy + 0.097, 0.085], [-0.34, 0, 0], undefined, { hull: 0.5, plate: false }),
      part(ring(0.05, 0.058, 0.026, 0.012, 0, 4, 2.5), shoe, [0, gy + 0.1, -0.012]),
      part(rbox(0.07, 0.05, 0.022, 0.008, 0, 5), accent, [0, gy + 0.075, -0.068], undefined, undefined, { hull: 0.5 }),
      ...[-1, 1].map((k) => part(rbox(0.006, 0.03, 0.11, 0.003, 0, 6), accent, [k * 0.054, gy + 0.065, 0.04], [0.14, 0, 0], undefined, { hull: false, plate: false, shadow: false })),
    ];
    if (props.noodle) {   // What If 07: one continuous rubber tube from the hip into the boot, with suit rings riding on it
      const g = noodleLeg(M0, s, props.noodle), on = (m: THREE.Matrix4, kids: React.ReactNode, key: string) => <group key={key} matrixAutoUpdate={false} matrix={m}>{kids}</group>;
      return [
        <group key={`nd${s}`}>{part(noodleGeo(noodleG[s > 0 ? 0 : 1], g), jeans)}</group>,
        on(noodleAt(g, 1 - 0.02 / Math.max(0.1, g.len), 0.066), part(ring(0.067, 0.067, 0.032, 0.01, 0.05, 3, 2.5), jeans), `nc${s}`),
        ...(props.noodle.bands ?? []).map((q, i) => on(noodleAt(g, q.u, 0.069), part(ring(0.071, 0.071, q.w ?? 0.036, 0.012, 0, 61, 2.5), role(`nband${q.color}`, q.color), undefined, undefined, undefined, { hull: 0.5 }), `nb${s}${i}`)),
        bone(b[2], ft),
      ];
    }
    return [bone(b[0], th), bone(b[1], sn), bone(b[2], ft)];
  };

  // ---------------- the water blob in the right hand (drinking): realistic water, a glue-like neck to the palm, spray
  const autoW = props.water === undefined && props.pose === "drink" ? drinkWater(t) : null;
  const wv = autoW ?? (typeof props.water === "number" ? { size: props.water, spray: 0 } : props.water ?? { size: 0, spray: 0 });
  const water: React.ReactNode[] = [];
  if (wv.size > 0.01) {
    const r = 0.068 * Math.cbrt(wv.size);
    water.push(<mesh key="blob" geometry={geo("you:blob", () => new THREE.SphereGeometry(1, 32, 24))} material={mats.water} position={[BLOB_LOCAL[0], BLOB_LOCAL[1] - r * 0.3, BLOB_LOCAL[2]]} scale={[r * 1.08, r * 0.9, r]} layers={layer} />);
    water.push(<mesh key="neck" geometry={geo("you:blob", () => new THREE.SphereGeometry(1, 32, 24))} material={mats.water} position={[0, -0.085, 0.03]} scale={[r * 0.5, r * 0.75, r * 0.45]} layers={layer} />);
  }
  const spray = wv.spray ?? 0;
  if (spray > 0.02 && spray < 0.98) SPRAY.forEach((d, i) => {
    const k = spray * (0.7 + 0.3 * ((i * 37) % 10) / 10), rr = 0.014 * (1 - spray * 0.6) * (1 + (i % 3) * 0.3);
    water.push(<mesh key={`sp${i}`} geometry={geo("you:blob", () => new THREE.SphereGeometry(1, 32, 24))} material={mats.water} position={[-d[0] * 0.45 * k, BLOB_LOCAL[1] + d[1] * 0.3 * k - 0.6 * k * k, d[2] * 0.35 * k]} scale={rr} layers={layer} />);
  });

  return (
    <group position={props.position} rotation={[0, (props.rotationY ?? 0) * D2R, 0]} scale={K}>
      {bone("pelvis", pelvisKids)}
      {bone("spine", chestK > 0 ? <group key="chest" scale={[1 + 0.06 * chestK, 1 + 0.02 * chestK, 1 + 0.2 * chestK]}>{torsoKids}</group> : torsoKids)}
      {bone("neck", part(taper(0.054, 0.058, 0.12, 0.03, 40, 0.6, 2.4), neckM, [0, 0.1, 0]))}
      {bone("head", headKids)}
      {armKids(1)}{armKids(-1)}
      {legKids(1)}{legKids(-1)}
      {water.length ? <group matrixAutoUpdate={false} matrix={M.haR}>{water}</group> : null}
    </group>
  );
};
