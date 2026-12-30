// What If 20 "Copy Yourself" (agent K): the copies, the printed numbers and the paper on the fridge. Pure functions of the frame, world metres, render-safe.
//  <ArmNo s a n side? toward? flip?/>   the printed black number on the forearm (side 1 = left). a = the SAME Act as the Man (hands: withHands(s, a, hands)). It turns round the forearm to face the
//                                       camera of the shot's first frame (toward = another world point, e.g. a moving camera's middle). Its top points to the HAND (raised arm = upright); flip = top to the elbow
//                                       (use it when the hand is LOWER on the screen than the elbow, e.g. forearms resting on the table toward the camera: else 6 reads 9)
//  <CopyMan n f a hands? props? ground? seed? toward? flip?/>   a whole copy: Man + ArmNo + his things. Do not draw Man or ArmNo again. props={false}: no things.
//  <ChoreList matrix rows/>  0.36 x 0.377 m    <Postcard matrix/>  0.36 x 0.3 m    <PineappleMagnet matrix/>    (origin = the middle, x right, y up, +z toward the reader)
//  <FridgeDoorArt matrix slide/>  the list + the postcard + the magnet; takes y -0.30 .. 0.33 at slide 0 and -0.44 .. 0.33 at slide 1 (keep the door below it free)
//  <Toothbrush matrix/>  bristles at +y, 0.17 m long, the handle's middle at the origin, bristles look to +z
import React, { useContext } from "react";
import * as THREE from "three";
import { staticFile } from "remotion";
import { StageCtx } from "../../engine/context";
import { useAsset } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { You, YouSpec, youMats } from "../../cast/You";
import { facets, geo, lathe, rbox, ring, sblob, smoothNormals, tubePath } from "../../cast/toon";
import { LookRig } from "../../engine/rig";
import { Act, FH, handPose, hnd, Man, mtx, STAND, V3, withHands } from "../../videos/copy/act";
import { COPY, CopyNo, REAL } from "../../videos/copy/cast";
import { HandC, HideHands } from "../usb/handC";
import { handM, Grounded } from "../vault/extras";
import { placed } from "../death/actB";
import { Toon } from "../vault/props";
import { Backpack } from "../luck/backpackA";
import { canvasTex, std } from "../ten/motelKit";
import { memo } from "../util";

// ================================================================ fonts
const face = (name: string, file: string, o: FontFaceDescriptors = {}) => new FontFace(name, `url(${staticFile(`fonts/${file}`)})`, o).load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); });
/** true when the three fonts of the kit are ready (holds the frame until then) */
export const useKitFonts = () => useAsset("w20:fonts", () => Promise.all([face("W20Hand", "PatrickHand-Regular.ttf"), face("W20Num", "Montserrat-Variable.ttf", { weight: "100 900" }), face("W20Fat", "LuckiestGuy-Regular.ttf")]).then(() => true)) === true;

// ================================================================ the number on the arm
export const NO = { w: 0.0805, h: 0.115, y: -0.116 };
/** the hero's 7 is only seen in the macro of t12, t13: its size belongs to that frame and to the edge of the sleeve there */
const NO7 = { w: 0.061, h: 0.087, y: -0.112 };
/** the glyph: a fat copier digit, a little toner missing; white on clear (the ink colour is in the material) */
export const numberTex = (n: number) => canvasTex(`w20:no${n}`, 448, 640, (g) => {
  g.clearRect(0, 0, 448, 640); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = "900 800px W20Num";
  const m = g.measureText(String(n)), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(400 / w, 592 / h);
  g.save(); g.translate(224, 320); g.scale(k * (w * k < 300 && n !== 1 ? 1.08 : 1), k); g.fillText(String(n), (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); g.restore();
  g.globalCompositeOperation = "destination-out"; let s = 11 + n * 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 46; i++) { g.globalAlpha = 0.35 + 0.4 * r(); g.beginPath(); g.ellipse(r() * 448, r() * 640, 1.5 + 2.6 * r(), 1.2 + 1.6 * r(), r() * 3, 0, 7); g.fill(); }
});
export const numberMat = (n: number) => memo(`w20:noM${n}`, () => new THREE.MeshBasicMaterial({ map: numberTex(n), color: untone("#17110f"), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
/** the patch of skin under the number: on the +x side of the forearm bone, its top toward the hand (-y). q = 0..100: how much of its length the camera sees; a forearm that points
 *  at the camera squeezes the digit, so there it gets narrower and a little longer (toward the elbow) and keeps the look of a digit */
const boxOf = (q: number) => { const k = q / 100; return { w: NO.w * (0.56 + 0.44 * k), h: NO.h + 0.014 * (1 - k), y: NO.y + 0.006 * (1 - k) }; };
const patchGeo = (q: number | null) => memo(`w20:patch${q ?? "hero"}`, () => {
  const B = q === null ? NO7 : boxOf(q), nu = 28, nv = 12, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = B.y - p.getY(i) * B.h, r = 0.04 + 0.006 * (y / 0.23) + 0.002, a = (p.getX(i) * B.w) / 0.038; p.setXYZ(i, r * Math.cos(a), y, r * Math.sin(a)); }
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
});
export const ArmNo: React.FC<{ s: YouSpec; a: Act; n: number; side?: 1 | -1; toward?: V3; flip?: boolean }> = ({ s, a, n, side = 1, toward, flip }) => {
  const st = useContext(StageCtx), ok = useKitFonts(); if (!ok) return null;
  const M = youMats(placed(s, a))[side > 0 ? "elL" : "elR"], eye = new THREE.Vector3(...(toward ?? (st?.cam0.pos as V3 | undefined) ?? [0, 1.4, 5])).applyMatrix4(M.clone().invert());
  const across = Math.hypot(eye.x, eye.z), seen = across / Math.hypot(across, eye.y - NO.y), t = Math.min(1, Math.max(0, (seen - 0.3) / 0.55)), q = n === 7 ? null : Math.round(100 * t * t * (3 - 2 * t)), y0 = q === null ? NO7.y : boxOf(q).y;
  const R = new THREE.Matrix4().makeRotationY(-Math.atan2(eye.z, eye.x)); if (flip) R.multiply(new THREE.Matrix4().makeTranslation(0, y0, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0, -y0, 0));
  return <mesh matrixAutoUpdate={false} matrix={M.clone().multiply(R)} geometry={patchGeo(q)} material={numberMat(n)} layers={NOINK} renderOrder={4} frustumCulled={false} />;
};

// ================================================================ clothes that lie on the body: a closed shell over the (squarish) torso
const TORSO: [number, number][] = [[0.172, -0.15], [0.176, -0.08], [0.172, 0.0], [0.172, 0.1], [0.174, 0.19], [0.166, 0.25], [0.142, 0.29], [0.105, 0.322], [0.068, 0.34]];
const torsoR = (y: number) => { if (y <= TORSO[0][1]) return TORSO[0][0]; for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][1]) { const [r0, y0] = TORSO[i - 1], [r1, y1] = TORSO[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return 0.068; };
/** heights y1 (top) .. y0 (bottom), half = half its angle round the body at v (0 = bottom .. 1 = top), off = how far off the body, th = its thickness */
const shell = (key: string, y0: number, y1: number, half: (v: number) => number, off: number, th: number, R: (y: number) => number = torsoR, nu = 28, nv = 14, mid = 0) => geo(`w20:${key}`, () => {
  const g = new THREE.BoxGeometry(1, 1, 1, nu, nv, 1), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5, y = y0 + (y1 - y0) * v, t = mid + 2 * p.getX(i) * half(v), o = off + (p.getZ(i) > 0 ? th : 0), c = Math.cos(t), s = Math.sin(t), k = 1 / Math.pow(Math.abs(c) ** 3 + Math.abs(s) ** 3, 1 / 3), r = R(y);
    p.setXYZ(i, s * k * (r + o), y, c * k * (r * 0.66 + o));
  }
  g.deleteAttribute("normal"); g.computeVertexNormals(); smoothNormals(g); g.computeBoundingSphere(); return g;
});
type M4 = THREE.Matrix4;
const on = (m: M4, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1) => m.clone().multiply(mtx(p, r, s));
type KP = { s: YouSpec; a: Act };
const seated = (M: ReturnType<typeof youMats>) => { const y = new THREE.Vector3(), q = new THREE.Vector3(); M.hipL.extractBasis(new THREE.Vector3(), y, q); return y.normalize().y < 0.78; };

/** number two: a pencil behind his right ear */
const PencilEar: React.FC<KP> = ({ s, a }) => {
  const m = on(youMats(placed(s, a)).head, [-0.19, 0.245, 0.03], [-0.2, 0.1, 0]), hex = geo("w20:pencil", () => { const g = new THREE.CylinderGeometry(0.0085, 0.0085, 0.15, 6); g.rotateX(Math.PI / 2); return smoothNormals(g, false); }), tip = geo("w20:pencilT", () => { const g = new THREE.ConeGeometry(0.0085, 0.028, 6); g.rotateX(Math.PI / 2); return smoothNormals(g); });
  return (<><Toon geo={hex} color="#e6a92c" matrix={m} hull={0.6} seed={11} /><Toon geo={tip} color="#f0d3a4" matrix={on(m, [0, 0, 0.088])} hull={0.5} seed={12} /><Toon geo={sblob(0.0042, 0.0042, 0.007, 2, 0, 5, 10)} color="#2b1e18" matrix={on(m, [0, 0, 0.1])} hull={0.2} seed={13} /><Toon geo={sblob(0.0095, 0.0095, 0.013, 2.4, 0, 6, 12)} color="#d9737a" matrix={on(m, [0, 0, -0.08])} hull={0.5} seed={14} /></>);
};
/** number three: the striped apron (a bib, a neck strap, a band round the waist, a skirt while he stands) */
const BIBR = (y: number) => Math.max(torsoR(y), y < 0.02 ? 0.19 : 0.19 - (0.016 * (y - 0.02)) / 0.06);
const Apron: React.FC<KP> = ({ s, a }) => {
  const M = youMats(placed(s, a)), sp = M.spine, pe = M.pelvis, w = 0.62, st = [-0.5, 0, 0.5];
  const R = (y: number) => (y > -0.09 ? 0.195 : 0.195 + 0.05 * (-0.09 - y)), sit = seated(M);
  return (<>
    <Toon geo={shell("bib", -0.12, 0.2, () => w, 0.01, 0.007, BIBR)} color="#3f6f8f" matrix={sp} hull={0.9} seed={21} />
    {st.map((q, i) => <Toon key={i} geo={shell(`bibS${i}`, -0.115, 0.193, () => 0.075, 0.0165, 0.003, BIBR, 8, 14, q)} color="#f6ecd6" matrix={sp} hull={0} seed={22 + i} shadows={false} />)}
    {[1, -1].map((q) => <Toon key={q} geo={tubePath(`w20:apS${q}`, [[q * 0.1, 0.185, 0.132], [q * 0.102, 0.25, 0.122], [q * 0.098, 0.31, 0.085], [q * 0.092, 0.352, 0.03], [q * 0.082, 0.36, -0.035], [q * 0.045, 0.352, -0.088], [0, 0.348, -0.1]], 0.009, 30)} color="#f6ecd6" matrix={sp} hull={0.6} seed={26} />)}
    <Toon geo={ring(0.2, 0.2 * 0.66 + 0.008, 0.034, 0.01, 0, 27, 3)} color="#f6ecd6" matrix={on(pe, [0, 0.012, 0])} hull={0.7} seed={27} />
    {sit ? null : <><Toon geo={shell("skirt", -0.36, 0.01, (v) => 1.02 - 0.16 * v, 0.008, 0.008, R, 34, 14)} color="#3f6f8f" matrix={pe} hull={0.9} seed={28} />
      {[-0.84, -0.42, 0, 0.42, 0.84].map((q, i) => <Toon key={i} geo={shell(`skS${i}`, -0.355, 0.0, () => 0.06, 0.0155, 0.003, R, 8, 14, q * 0.9)} color="#f6ecd6" matrix={pe} hull={0} seed={29 + i} shadows={false} />)}</>}
  </>);
};
export const GLOVE = "#f2c62e";
/** short yellow rubber gloves: over the mitten hands (no free hands) and the rolled cuff at the wrist */
const Cuffs: React.FC<KP & { mitt: { l: boolean; r: boolean } }> = ({ s, a, mitt }) => {
  const M = youMats(placed(s, a));
  return <>{([1, -1] as const).map((q) => { const el = q > 0 ? M.elL : M.elR, ha = q > 0 ? M.haL : M.haR; return (<React.Fragment key={q}><Toon geo={ring(0.04, 0.04, 0.03, 0.009, 0.03, 31, 2)} color={GLOVE} matrix={on(el, [0, -0.208, 0])} hull={0.8} seed={31} />
    {(q > 0 ? mitt.l : mitt.r) ? <><Toon geo={rbox(0.06, 0.104, 0.09, 0.024, 0.06, 25 + q)} color={GLOVE} matrix={on(ha, [0, -0.05, 0.006])} seed={32} /><Toon geo={rbox(0.036, 0.06, 0.04, 0.015, 0.05, 27)} color={GLOVE} matrix={on(ha, [-q * 0.004, -0.024, 0.046], [-0.75, 0, 0])} hull={0.6} seed={33} /></> : null}</React.Fragment>); })}</>;
};
/** number four: a knitted olive vest over a cream tee and a bow tie */
const VEST: [number, number][] = [[0, -0.158], [0.12, -0.157], [0.186, -0.146], [0.19, -0.08], [0.187, 0], [0.187, 0.1], [0.189, 0.19], [0.18, 0.25], [0.15, 0.284], [0.1, 0.296], [0, 0.297]];
const VTAIL: [number, number][] = [[0, -0.108], [0.12, -0.107], [0.188, -0.1], [0.195, -0.04], [0.192, 0.05], [0.18, 0.115], [0, 0.12]];
const vestR = (y: number) => { for (let i = 3; i < VEST.length; i++) if (y <= VEST[i][1]) { const [r0, y0] = VEST[i - 1], [r1, y1] = VEST[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return 0.1; };
const Vest: React.FC<KP> = ({ s, a }) => {
  const M = youMats(placed(s, a)), sp = M.spine, pe = M.pelvis, vh = (k: number) => (v: number) => 0.012 + k * v, dia = (v: number) => 0.004 + 0.2 * (1 - Math.abs(2 * v - 1));
  return (<>
    <Toon geo={lathe("w20:vest", VEST, 1, 0.71, 44, 0.015, 41, 3)} color="#6f8c3f" matrix={sp} seed={41} /><Toon geo={lathe("w20:vtail", VTAIL, 1, 0.71, 44, 0.015, 42, 3)} color="#6f8c3f" matrix={pe} seed={42} />
    <Toon geo={ring(0.192, 0.192 * 0.71, 0.04, 0.01, 0.02, 43, 3)} color="#4f6a2c" matrix={on(pe, [0, -0.088, 0])} hull={0.7} seed={43} />
    <Toon geo={shell("vneckB", 0.118, 0.292, vh(0.47), 0.011, 0.005, vestR, 22, 14)} color="#4f6a2c" matrix={sp} hull={0.6} seed={44} />
    <Toon geo={shell("vneck", 0.142, 0.3, vh(0.35), 0.015, 0.005, vestR, 20, 14)} color="#fbf3e0" matrix={sp} hull={0.5} seed={45} />
    {[-0.52, 0, 0.52].map((q, i) => <Toon key={i} geo={shell(`arg${i}`, -0.11, 0.085, dia, 0.0105, 0.004, vestR, 14, 20, q)} color={i === 1 ? "#f3e6c4" : "#d9a53a"} matrix={sp} hull={0.35} seed={46 + i} shadows={false} />)}
    <Bow m={on(sp, [0, 0.292, 0.127], [-0.25, 0, 0])} />
  </>);
};
const Bow: React.FC<{ m: M4 }> = ({ m }) => (<>
  {[1, -1].map((q) => <Toon key={q} geo={facets(`w20:bow${q}`, [[q * 0.004, 0.011, 0.012], [q * 0.004, -0.011, 0.012], [q * 0.066, 0.03, 0.014], [q * 0.07, -0.028, 0.014], [q * 0.004, 0.011, -0.004], [q * 0.004, -0.011, -0.004], [q * 0.062, 0.027, -0.002], [q * 0.066, -0.025, -0.002]])} color="#7a2438" matrix={m} hull={0.8} seed={51} />)}
  <Toon geo={rbox(0.024, 0.028, 0.022, 0.008)} color="#96314a" matrix={on(m, [0, 0, 0.01])} hull={0.7} seed={52} /></>);
/** number five: a pocket with a toothbrush that looks out */
export const Toothbrush: React.FC<{ matrix: M4; color?: string }> = ({ matrix, color = "#2f8a83" }) => (<>
  <Toon geo={rbox(0.013, 0.13, 0.009, 0.004, 0, 61)} color={color} matrix={on(matrix, [0, -0.02, 0])} hull={0.7} seed={61} /><Toon geo={rbox(0.017, 0.042, 0.009, 0.004, 0, 62)} color={color} matrix={on(matrix, [0, 0.062, 0])} hull={0.7} seed={62} />
  <Toon geo={rbox(0.014, 0.034, 0.016, 0.003, 0, 63)} color="#fdf7ea" matrix={on(matrix, [0, 0.062, 0.011])} hull={0.6} seed={63} /></>);
const Stripes: React.FC<KP> = ({ s, a }) => { const M = youMats(placed(s, a)); return (<>
  {[-0.03, 0.05, 0.13, 0.21].map((y, i) => { const p: [number, number][] = [[torsoR(y) + 0.002, y], [torsoR(y) + 0.0085, y + 0.003], [torsoR(y + 0.036) + 0.0085, y + 0.033], [torsoR(y + 0.036) + 0.002, y + 0.036]]; return <Toon key={i} geo={lathe(`w20:pj${i}`, p, 1, 0.685, 44, 0, 4, 3)} color="#ffffff" matrix={M.spine} hull={0} seed={56 + i} shadows={false} />; })}
  {([M.shL, M.shR] as M4[]).map((m, i) => <Toon key={i} geo={ring(0.0695, 0.0695, 0.03, 0.006, 0, 2, 2.6)} color="#ffffff" matrix={on(m, [0, -0.075, 0])} hull={0} seed={60} shadows={false} />)}</>); };
const PocketBrush: React.FC<KP> = ({ s, a }) => { const sp = youMats(placed(s, a)).spine, z = 0.121; return (<><Toothbrush matrix={on(sp, [0.088, 0.175, z + 0.012], [-0.03, 0.12, -0.12])} /><Toon geo={rbox(0.082, 0.085, 0.03, 0.008, 0.03, 64)} color="#8fc3e0" matrix={on(sp, [0.085, 0.095, z + 0.004], [-0.02, 0.1, 0])} hull={0.7} seed={64} /><Toon geo={rbox(0.084, 0.014, 0.034, 0.005, 0, 65)} color="#ffffff" matrix={on(sp, [0.085, 0.134, z + 0.004], [-0.02, 0.1, 0])} hull={0.5} seed={65} /></>); };

/** Man with yellow hands (Man itself paints the hands with the skin colour) */
const GloveMan: React.FC<{ s: YouSpec; a: Act; hands: FH[]; seed?: number; ground?: number }> = ({ s, a: a0, hands, seed = 8, ground = 0 }) => {
  const a = withHands(s, a0, hands), M = youMats(placed(s, a));
  return (<><HideHands key={a.t} left={hands.some((h) => h.side > 0)} right={hands.some((h) => h.side < 0)}><You {...placed(s, a)} expr={a.expr} blink={a.blink} seed={seed} light={{ gain: 1, tint: 0.25 }} /></HideHands>
    {hands.map((h0, i) => { const h = { ...h0, wrist: new THREE.Vector3().setFromMatrixPosition(M[h0.side > 0 ? "haL" : "haR"]).toArray() as V3 }, m = handM(h), q = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]).applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={GLOVE} side={h.side} fore={[q.x, q.y, -h.side * q.z]} gain={1} tint={0.3} res={0.0015} />; })}
    <group position={[0, ground, 0]}><Grounded s={s} a={ground ? { ...a, position: [a.position[0], a.position[1] - ground, a.position[2]] } : a} /></group></>);
};
/** what a copy wears under his things */
export const copySpec = (n: CopyNo, props = true): YouSpec => (n === 4 ? { ...COPY[4], noCowlick: true, ...(props ? { hoodie: "#f6ecd6", top2: "#fbf3e0" } : {}) } : n === 5 ? { ...COPY[5], stripes: undefined } : COPY[n]);
export const CopyMan: React.FC<{ n: CopyNo; f: number; a: Act; hands?: FH[]; props?: boolean; ground?: number; seed?: number; toward?: V3; flip?: boolean }> = ({ n, a, hands, props = true, ground, seed, toward, flip }) => {
  const s = copySpec(n, props), b = hands?.length ? withHands(s, a, hands) : a, q = { s, a: b }, sd = seed ?? 8 + n * 3, gl = n === 3 && props;
  return (<>
    {gl && hands?.length ? <GloveMan s={s} a={a} hands={hands} seed={sd} ground={ground} /> : <Man s={s} a={a} hands={hands} seed={sd} ground={ground} />}
    <ArmNo {...q} n={n} toward={toward} flip={flip} />
    {!props ? null : n === 1 ? <Backpack matrix={youMats(placed(s, b)).spine} color="#3f6f8f" /> : n === 2 ? <PencilEar {...q} /> : n === 3 ? <><Apron {...q} /><Cuffs {...q} mitt={{ l: !hands?.some((h) => h.side > 0), r: !hands?.some((h) => h.side < 0) }} /></> : n === 4 ? <Vest {...q} /> : n === 5 ? <PocketBrush {...q} /> : null}
    {n === 5 ? <Stripes {...q} /> : null}
  </>);
};

// ================================================================ the paper on the fridge
export const LIST = { w: 0.36, h: 0.377 }, CARD = { w: 0.36, h: 0.3 };
const CHORES = ["SCHOOL", "HOMEWORK", "DISHES", "GRANDMA", "TEETH", "GET YELLED AT", "DENTIST"];
const listTex = (rows: number) => canvasTex(`w20:list${rows}`, 1440, 1508, (g) => {
  g.fillStyle = "#fbf4e2"; g.fillRect(0, 0, 1440, 1508);
  g.strokeStyle = "rgba(70,120,170,0.33)"; g.lineWidth = 5; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 256 + i * 172); g.lineTo(1440, 256 + i * 172); g.stroke(); }
  g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.lineCap = "round";
  const pen = (t: string, x: number, y: number, size: number, col: string, fat: number, rot = 0, max = 9999) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px W20Hand`; const w = g.measureText(t).width; if (w > max) g.scale(max / w, 1); g.fillStyle = g.strokeStyle = col; g.lineWidth = fat; g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); return Math.min(w, max); };
  const hw = pen("COPIES", 200, 186, 215, "#c23a2c", 20, -0.012); g.strokeStyle = "#c23a2c"; g.lineWidth = 17; g.beginPath(); g.moveTo(194, 220); g.bezierCurveTo(410, 202, 630, 234, 220 + hw, 206); g.stroke();
  CHORES.slice(0, rows).forEach((t, i) => { const y = 256 + (i + 1) * 172 - 24; g.font = "900 168px W20Num"; g.fillStyle = "#17110f"; g.fillText(String(i + 1), 78, y); pen(t, 268, y + 2, 188, "#1f1a1c", 17, ((i * 7) % 5 - 2) * 0.003, 1100); });
  if (rows === 7) { const cy = 256 + 7 * 172 - 82; g.strokeStyle = "#d3281e"; g.lineWidth = 26; g.beginPath(); for (let k = 0; k <= 70; k++) { const t = -2.5 + (k / 70) * 6.75, q = 1 + 0.05 * (k / 70), c = Math.cos(t), n = Math.sin(t), x = 590 + 548 * q * Math.sign(c) * Math.sqrt(Math.abs(c)), y = cy + 80 * q * Math.sign(n) * Math.sqrt(Math.abs(n)) + 6 * c; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }   // the last line is circled in red
});
const paperGeo = (key: string, w: number, h: number, curl: number) => memo(`w20:paper:${key}`, () => { const g = new THREE.PlaneGeometry(w, h, 12, 16), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h + 0.5, u = Math.abs(p.getX(i) / w) * 2; p.setZ(i, curl * (Math.max(0, 0.25 - v) * 4) ** 2 * u * u); } g.computeVertexNormals(); return g; });
const paperMat = (key: string, t: THREE.Texture, glow = 0.12) => memo(`w20:pm:${key}`, () => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: glow, roughness: 0.92, side: THREE.DoubleSide }));
export const ChoreList: React.FC<{ matrix: M4; rows?: 6 | 7 }> = ({ matrix, rows = 7 }) => (useKitFonts() ? <mesh matrixAutoUpdate={false} matrix={matrix} geometry={paperGeo("list", LIST.w, LIST.h, 0)} material={paperMat(`list${rows}`, listTex(rows))} castShadow receiveShadow layers={NOINK} /> : null);

const loadImg = (path: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error(`kit: ${path}`)); i.src = staticFile(`assets/${path}`); });
/** the postcard: the photo of the real one (PostcardStage below, rendered once) in a white border with a red ALOHA! */
const cardTex = (img: HTMLImageElement) => canvasTex("w20:card", 1440, 1200, (g) => {
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 1440, 1200); const k = 1352 / img.width, h = img.height * k; g.save(); g.beginPath(); g.rect(44, 44, 1352, 1112); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(img, img.width * 0.065, img.height * 0.068, img.width * 0.87, img.height * 0.87, 44, 44, 1352, h); g.restore();
  g.font = "185px W20Fat"; g.textAlign = "center"; g.lineJoin = "round"; g.save(); g.translate(720, 1134); g.rotate(-0.035); g.strokeStyle = "#7a1c1c"; g.lineWidth = 62; g.strokeText("ALOHA!", 6, 8); g.strokeStyle = "#fffaf0"; g.lineWidth = 42; g.strokeText("ALOHA!", 0, 0); g.fillStyle = "#e23f3a"; g.fillText("ALOHA!", 0, 0); g.restore();
});
/** the "photo" of the real one on the beach (a stage: rendered once to public/assets/copy/aloha.jpg, see the header); he stands at the origin and looks at +z */
const beachTex = () => canvasTex("w20:beach", 2048, 1700, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 900); q.addColorStop(0, "#2f9fd6"); q.addColorStop(1, "#bfe9ee"); g.fillStyle = q; g.fillRect(0, 0, 2048, 1700);
  g.fillStyle = "#ffffff"; for (const [x, y, k] of [[1330, 370, 1], [420, 170, 1.2], [1800, 560, 0.8]]) for (const [a, b, r] of [[-90, 12, 44], [-30, -18, 62], [44, -6, 54], [104, 16, 38]]) { g.beginPath(); g.arc(x + a * k, y + b * k, r * k, 0, 7); g.fill(); } g.fillStyle = "#bfe9ee";
  g.fillStyle = "#5f8f6a"; g.beginPath(); g.moveTo(1080, 930); g.lineTo(1330, 690); g.lineTo(1420, 640); g.lineTo(1500, 664); g.lineTo(1590, 640); g.lineTo(1700, 720); g.lineTo(2048, 900); g.lineTo(2048, 940); g.fill(); g.fillStyle = "#47775a"; g.beginPath(); g.moveTo(1590, 640); g.lineTo(1700, 720); g.lineTo(2048, 900); g.lineTo(2048, 940); g.lineTo(1660, 930); g.fill();
  g.fillStyle = "#1c8fb5"; g.fillRect(0, 920, 2048, 330); g.fillStyle = "#35b3c6"; g.fillRect(0, 1060, 2048, 190); g.fillStyle = "#ffffff"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(120 + i * 240, 1000 + (i % 3) * 44, 66, 5, 0, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(0, 1230); for (let x = 0; x <= 2048; x += 64) g.lineTo(x, 1236 + 14 * Math.sin(x / 90)); g.lineTo(2048, 1290); g.lineTo(0, 1290); g.fill(); g.fillStyle = "#f3d596"; g.beginPath(); g.moveTo(0, 1262); for (let x = 0; x <= 2048; x += 64) g.lineTo(x, 1262 + 12 * Math.sin(x / 110 + 1)); g.lineTo(2048, 1700); g.lineTo(0, 1700); g.fill();
  const palm = (x: number, y: number, h: number, lean: number) => { g.strokeStyle = "#7d5534"; g.lineCap = "round"; for (let i = 0; i < 26; i++) { const u = i / 25, X = x + lean * u * u, Y = y - h * u; g.lineWidth = 54 - 22 * u; g.strokeStyle = i % 2 ? "#8c6240" : "#74502f"; g.beginPath(); g.moveTo(X - 1, Y); g.lineTo(X + lean * 0.06 * u, Y - h / 30); g.stroke(); }
    const cx = x + lean, cy = y - h; for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.52, L = 400 - 26 * Math.abs(k - 4), ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * 0.7 + 150, mx = cx + Math.cos(a) * L * 0.62, my = cy + Math.sin(a) * L * 0.95 - 40; g.strokeStyle = k % 2 ? "#2f7d46" : "#3f9a50"; for (let i = 0; i < 24; i++) { const t = (i + 2) / 26, w = 1 - t, px = w * w * cx + 2 * w * t * mx + t * t * ex, py = w * w * cy + 2 * w * t * my + t * t * ey, l = 96 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)); g.lineWidth = 15; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (ex > cx ? -0.15 : 0.15) * l + (ex - cx) * 0.1, py + l); g.stroke(); } g.lineWidth = 13; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke(); } g.fillStyle = "#6a4426"; for (const [a, b] of [[-26, 26], [22, 34], [0, 58]]) { g.beginPath(); g.arc(cx + a, cy + b, 30, 0, 7); g.fill(); } };
  palm(560, 1340, 760, -70); palm(1900, 1330, 430, -90);
});
/** one hibiscus of the shirt (five petals), flat on +z */
const flowerGeo = () => geo("w20:flower", () => { const g = new THREE.CylinderGeometry(1, 1, 0.12, 60, 1), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = 0.62 + 0.38 * Math.abs(Math.cos(2.5 * Math.atan2(z, x))) ** 0.6; if (r > 0.01) p.setXYZ(i, x * k, p.getY(i), z * k); } g.rotateX(Math.PI / 2); g.computeVertexNormals(); return smoothNormals(g); });
const FLOW: [number, number, number, number][] = [[-0.5, 0.2, 0.034, 0], [0.42, 0.235, 0.03, 1], [0.06, 0.1, 0.036, 1], [-0.72, 0.06, 0.03, 1], [0.66, 0.07, 0.035, 0], [-0.3, -0.03, 0.033, 0], [0.32, -0.05, 0.03, 0], [-0.02, -0.115, 0.03, 1]];
/** the original: the Hawaiian shirt with flowers. Used on the postcard only */
export const RealMan: React.FC<{ a: Act; hands?: FH[] }> = ({ a, hands }) => {
  const M = youMats(placed(REAL, hands?.length ? withHands(REAL, a, hands) : a)), col = ["#ffe9b0", "#f58a6a"];
  return (<><Man s={REAL} a={a} hands={hands} />
    {FLOW.map(([t, y, r, c], i) => { const C = Math.cos(t), S = Math.sin(t), k = 1 / Math.pow(Math.abs(C) ** 3 + Math.abs(S) ** 3, 1 / 3), R = torsoR(y), P: V3 = [S * k * (R + 0.003), y, C * k * (R * 0.66 + 0.004)], m = on(M.spine, P, [0, Math.atan2(S * 0.5, C), i], r); return <React.Fragment key={i}><Toon geo={flowerGeo()} color={col[c]} matrix={m} hull={0.4} seed={90 + i} shadows={false} /><Toon geo={sblob(0.3, 0.3, 0.14, 2, 0, 5, 12)} color={col[1 - c]} matrix={on(m, [0, 0, 0.08])} hull={0} seed={91} shadows={false} /></React.Fragment>; })}
    {([M.shL, M.shR] as M4[]).flatMap((m, j) => [[0.3, -0.05, 0], [1.75, -0.07, 1], [2.9, -0.045, 0]].map(([t, y, c], i) => <Toon key={`${j}${i}`} geo={flowerGeo()} color={col[c]} matrix={on(m, [Math.sin(t) * 0.0705, y, Math.cos(t) * 0.0705], [0, t, i], 0.024)} hull={0.4} seed={95 + i} shadows={false} />))}
  </>);
};
const Coconut: React.FC<{ matrix: M4 }> = ({ matrix }) => (<>
  <Toon geo={sblob(0.074, 0.068, 0.074, 2, 0.05, 101, 30)} color="#7a4a2a" matrix={matrix} seed={101} /><Toon geo={lathe("w20:cocoTop", [[0, 0.05], [0.05, 0.05], [0.05, 0.058], [0, 0.058]], 1, 1, 30)} color="#fffaf0" matrix={on(matrix, [0, 0.004, 0])} hull={0.8} seed={102} />
  <Toon geo={tubePath("w20:straw", [[0, 0, 0], [0.012, 0.075, 0], [0.026, 0.135, 0], [0.058, 0.155, 0]], 0.0065, 24)} color="#e23f3a" matrix={on(matrix, [0.012, 0.04, 0.006])} hull={0.5} seed={103} />
  <Toon geo={geo("w20:umb", () => { const g = new THREE.ConeGeometry(0.058, 0.03, 10); return smoothNormals(g); })} color="#f7c93c" matrix={on(matrix, [-0.045, 0.125, 0.01], [0, 0, 0.45])} hull={0.7} seed={104} /><Toon geo={rbox(0.005, 0.1, 0.005, 0.002)} color="#d9b487" matrix={on(matrix, [-0.026, 0.082, 0.01], [0, 0, 0.45])} hull={0.4} seed={105} /></>);
export const PostcardStage: React.FC = () => {
  const a: Act = { pose: { ...STAND, spine: [-2, 0, 2], shL: [2, 0, 12], shR: [2, 0, -12] }, t: 100, position: [0, 0, 0], rotationY: 0, look: [0, 2, -4], expr: "smile", blink: 0 };
  const cup = hnd(a, -1, [-0.3, 1.15, 0.2], [0.25, 0.5, 0.7], [0.1, 0.9, 0.1], handPose({ index: [10, 22, 34], middle: [2, 24, 36], ring: [-6, 26, 38], pinky: [-14, 28, 40], thumb: [0.075, 0.03, 0.08] }), { pole: [-0.9, 0.5, -0.2] }), wave = hnd(a, 1, [0.37, 1.36, 0.13], [0.18, 1, 0.05], [-0.1, 0, 1], handPose({ index: [10, 4, 8], middle: [2, 3, 6], ring: [-7, 5, 8], pinky: [-17, 7, 12], thumb: [0.07, 0.01, 0.092] }), { pole: [0.75, 0.75, 0] });
  return (<><LookRig look="day" background target={[0, 1.2, 0]} shadowSize={2} sunWorld={[0.55, 0.75, 0.75]} keyI={2.6} fillI={1.2} />
    <mesh position={[0, 1.22, -1.6]} geometry={memo("w20:bch", () => new THREE.PlaneGeometry(3.1, 2.573))} material={memo("w20:bchM", () => new THREE.MeshBasicMaterial({ map: beachTex(), toneMapped: false }))} layers={NOINK} />
    <RealMan a={a} hands={[cup, wave]} /><Coconut matrix={mtx([cupC(cup)[0], cupC(cup)[1], cupC(cup)[2]])} /></>);
};
const cupC = (h: FH): V3 => { const p = new THREE.Vector3(0.085, 0.082, 0).applyMatrix4(handM(h)); return [p.x, p.y + 0.012, p.z]; };
export const Postcard: React.FC<{ matrix: M4 }> = ({ matrix }) => { const ok = useKitFonts(), img = useAsset("w20:aloha", () => loadImg("copy/aloha.jpg")); return ok && img ? <mesh matrixAutoUpdate={false} matrix={matrix} geometry={paperGeo("card", CARD.w, CARD.h, 0.004)} material={paperMat("card", cardTex(img), 0.3)} castShadow receiveShadow layers={NOINK} /> : null; };
export const PineappleMagnet: React.FC<{ matrix: M4 }> = ({ matrix }) => (<>
  {[[-0.85, 0.034, 0], [0.85, 0.034, 0], [-0.42, 0.038, 0.002], [0.42, 0.038, 0.002], [0, 0.04, 0.004]].map(([r, l, z], i) => <Toon key={i} geo={facets(`w20:leaf${i}`, [[-0.009, 0, 0.004], [0.009, 0, 0.004], [0, l, 0.004], [-0.009, 0, -0.004], [0.009, 0, -0.004], [0, l * 0.5, 0.009]])} color={i % 2 ? "#3f8f4a" : "#57a94f"} matrix={on(matrix, [0, 0.028, 0.006 + z], [0, 0, -r])} hull={0.7} seed={71 + i} />)}
  <Toon geo={sblob(0.036, 0.044, 0.015, 2.5, 0.03, 77, 28)} color="#f2b52c" matrix={on(matrix, [0, 0, 0.012])} seed={77} />
  {[-1, 1].flatMap((q) => [-0.02, 0, 0.02].map((o, i) => <Toon key={`${q}${i}`} geo={rbox(0.0032, 0.058 - Math.abs(o) * 0.9, 0.004, 0.0015)} color="#a86a14" matrix={on(matrix, [o * 1.05, 0, 0.0268 - Math.abs(o) * 0.12], [0, 0, q * 0.72])} hull={0} seed={78} shadows={false} />))}
</>);
/** the places on the door plane: the list, row 7, the postcard before / after, the magnet */
export const DOOR = { list: [0, 0.1415, 0.0015] as V3, row7: -0.0145, card0: -0.141, fall: 0.137, mag: [0.0, -0.148, 0.0085] as V3 };
export const FridgeDoorArt: React.FC<{ matrix: M4; slide?: number }> = ({ matrix, slide = 0 }) => (<>
  <ChoreList matrix={on(matrix, DOOR.list, [0, 0, 0.012])} rows={7} />
  {[-0.15, 0.15].map((x, i) => <Toon key={i} geo={sblob(0.015, 0.015, 0.009, 2.4, 0.02, 81, 18)} color={i ? "#2f8a83" : "#c23a2c"} matrix={on(matrix, [x, 0.315 + x * 0.012, 0.01])} hull={0.7} seed={81 + i} />)}
  <Postcard matrix={on(matrix, [0.004 * slide, DOOR.card0 - DOOR.fall * slide, 0.0045], [0, 0, -0.02 - 0.03 * slide])} />
  <PineappleMagnet matrix={on(matrix, DOOR.mag, [0, 0, -0.06], 1.42)} />
</>);
void std;
