// What If 18 "Talk to Animals", shot agent 2: s2 the necklace is gone, s3 the police line-up of four animals, s4 the police call you (from five metres away), s13-s16 the goldfish.
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { LookRig } from "../../engine/rig";
import { FishBowl, fishMatrix } from "../../cast/animals/fish";
import { Gem, Scruff } from "../../cast/animals/dog";
import { Madame } from "../../cast/animals/cat";
import { Pigeon } from "../../cast/animals/pigeon";
import { BUST, JewelShop, KEY_BACK, KEY_FRONT } from "../../world/animals/jewel";
import { bustGeo, BUST_H, bustP, neckLine, NECK_T, Street18 } from "../../world/animals/street";
import { Halo } from "../../world/unrob/bank";
import { PHONE } from "../../world/last/phone";
import { pinch } from "../../world/rewind/b-util";
import { canvasTex, std } from "../../world/ten/motelKit";
import { SANS, useTownMats } from "../../world/ten/townKit";
import { memo } from "../../world/util";
import { rbox } from "../../cast/toon";
import { Cop, gripPole, Man } from "../unrob/bankact";
import { Act, clamp01, D2R, exprs, FH, HAND, hnd, lerp, liveOn, move, S, scr, sh, ss, STAND, TAU, tt, toW, V3 } from "./act";
import { COP, HERO } from "./cast";
import { CUT, jaw, W } from "./timeline";

const box = () => memo("a18s2:unit", () => new THREE.BoxGeometry(1, 1, 1));
const Box: React.FC<{ p: V3; s: V3; m: THREE.Material; cast?: boolean }> = ({ p, s, m, cast = true }) => <mesh geometry={box()} position={p} scale={s} material={m} castShadow={cast} receiveShadow layers={NOINK} />;
const pulse = (f: number, a: number, b: number) => { const u = (f - a) / (b - a); return u > 0 && u < 1 ? S(Math.PI * u) : 0; };
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ================================================================ s2: the necklace sparkles on the black bust; the light dips, a shadow whips past, and only the print is left
const DARK0 = W.stole + 4, DARK1 = DARK0 + 5;                                 // the lights are low for these five frames; the necklace goes in the middle of them
/** cut stones along the necklace line of the bust + a big drop in a ring of small ones (world matrix of each) */
const STONES = memo("a18s2:stones", () => {
  const L: { p: V3; r: V3; size: number; seed: number }[] = [], N = 23, put = (phi: number, t: number, size: number, seed: number) => { const q = bustP(phi, t, size * 0.3 + 0.0045), n = bustP(phi, t, 1), e = 2e-3, a = bustP(phi, t + e), b = bustP(phi, t - e); void n; L.push({ p: plus(BUST.p, q), r: [-Math.atan2(-(a[2] - b[2]), a[1] - b[1]) * Math.cos(phi) * -1, phi, 0], size, seed }); };
  for (let i = 0; i < N; i++) { const s = (i / (N - 1)) * 2 - 1, [phi, t] = neckLine(s); put(phi, t, 0.0262 * (1 - 0.34 * Math.abs(s)), i * 1.37); }
  const t0 = NECK_T - 0.053 / BUST_H; put(0, t0, 0.056, 3.1);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, rx = 0.0335 * S(a), ry = 0.036 * Math.cos(a), q = 0.13; put(rx / q, t0 + ry / BUST_H, 0.0142, 20 + i); }
  return L;
});
const Necklace: React.FC<{ f: number }> = ({ f }) => (<>{STONES.map((g, i) => { const w = pulse(((f * 1.0 + i * 7.3) % 26 + 26) % 26, 0, 11), big = i === 23; return <Gem key={i} position={g.p} rotation={g.r} size={g.size} seed={g.seed} glow={(big ? 0.7 : 0.9) + 0.5 * w} star={i > 5 && i < 17 && i % 3 === 1 ? 1.7 * w : 0} />; })}<Gem position={plus(STONES[23].p, [0, 0, 0.034])} size={0.003} star={7.8 + 3 * S(f / 3)} /></>);
/** plain black velvet over the print of the bust: how it looked with the necklace on */
const FullBust: React.FC<{ veil?: boolean }> = ({ veil }) => <mesh position={[BUST.p[0], BUST.p[1] - 0.001, BUST.p[2]]} renderOrder={veil ? -1 : 0} scale={veil ? [1.006, 1.003, 1.014] : [1.03, 1.012, 1.075]} geometry={bustGeo()} material={veil ? memo("a18s2:veil", () => { const m = std("#1d1822", 0.95); m.transparent = true; m.opacity = 0.8; return m; }) : memo("a18s2:velvet", () => std("#1d1822", 0.95))} castShadow receiveShadow layers={NOINK} />;
const smearTex = () => canvasTex("a18s2smear", 1024, 512, (g) => { g.clearRect(0, 0, 1024, 512); g.filter = "blur(26px)"; g.fillStyle = "rgba(10,6,12,1)"; g.beginPath(); g.moveTo(60, 330); g.bezierCurveTo(260, 130, 560, 60, 800, 150); g.bezierCurveTo(960, 210, 960, 340, 800, 390); g.bezierCurveTo(560, 460, 300, 380, 60, 330); g.fill(); g.filter = "blur(12px)"; g.strokeStyle = "rgba(10,6,12,.8)"; g.lineWidth = 16; for (const [y, x] of [[170, 200], [430, 150], [90, 420]]) { g.beginPath(); g.moveTo(x, y + 20); g.quadraticCurveTo(x + 200, y - 30, x + 420, y); g.stroke(); } });
const smearM = () => memo("a18s2:smearM", () => new THREE.MeshBasicMaterial({ map: smearTex(), transparent: true, depthWrite: false, depthTest: false }));
/** a sheet of dark in front of the lens: the lights go down */
const Dim: React.FC<{ at: V3; k: number }> = ({ at, k }) => { const q = Math.round(k * 20) / 20; return q <= 0 ? null : <sprite position={at} scale={[2, 2, 1]} renderOrder={90} layers={NOINK} material={memo(`a18s2:dim${q}`, () => new THREE.SpriteMaterial({ color: "#05030c", transparent: true, opacity: q, depthTest: false, depthWrite: false }))} />; };
/** the store without its big name card (jewel.tsx stands it at CARD); this shot has a small price card instead */
const CARD: V3 = [-0.3, 1.005, -12.4];
const NoCard: React.FC<{ children: React.ReactNode }> = ({ children }) => { if (!useTownMats()) return null; return <group ref={(g: THREE.Group | null) => { g?.traverse((o) => { if ((o as THREE.Group).isGroup && Math.abs(o.position.x - CARD[0]) + Math.abs(o.position.y - CARD[1]) + Math.abs(o.position.z - CARD[2]) < 1e-3) o.visible = false; }); }}>{children}</group>; };
const priceTex = () => canvasTex("a18s2price", 1024, 340, (g) => { g.fillStyle = "#fbf3e0"; g.fillRect(0, 0, 1024, 340); g.strokeStyle = "#b98a34"; g.lineWidth = 14; g.strokeRect(20, 20, 984, 300); g.fillStyle = "#1c1420"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 168px ${SANS}`; g.fillText("$2,000,000", 512, 180, 910); });
const Price: React.FC = () => (<group position={[-0.31, 1.013, -12.526]} rotation={[-0.2, 0, 0]} scale={0.85}><mesh position={[0, 0.036, -0.005]} geometry={memo("a18s2:priceB", () => new THREE.BoxGeometry(0.202, 0.072, 0.008))} material={memo("a18s2:priceG", () => std("#e8b44a", 0.3, 0.7, { emissive: new THREE.Color("#8a560c"), emissiveIntensity: 0.4 }))} castShadow layers={NOINK} /><mesh position={[0, 0.036, 0.004]} geometry={memo("a18s2:priceF", () => new THREE.PlaneGeometry(0.192, 0.0638))} material={memo("a18s2:priceM", () => std("#ffffff", 0.8, 0, { map: priceTex(), emissiveMap: priceTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 }))} layers={NOINK} /></group>);
const S2C = { a: [-0.1, 1.39, -11.5] as V3, b: [-0.16, 1.37, -11.6] as V3, la: [-0.315, 1.268, -12.6] as V3, lb: [-0.32, 1.266, -12.6] as V3, fov: 31 };
const s2 = sh("02-necklace", CUT.s2, CUT.s3, "golden", move(CUT.s2, CUT.s3, S2C.a, S2C.b, S2C.la, S2C.lb, S2C.fov),
  ({ f, cam }) => {
    const there = f < DARK0 + 3, k = f < DARK0 || f >= DARK1 ? 0 : [0.4, 0.54, 0.58, 0.52, 0.32][f - DARK0], u = (f - DARK0 + 0.6) / 5, trail = ss(DARK1 - 1, DARK1 + 2, f) * (1 - 0.72 * ss(DARK1 + 6, CUT.s3 + 6, f));
    const eye = cam.pos as V3, look = cam.look as V3, sm = scr(eye, look, S2C.fov, 1.35 - 1.75 * u, 0.56 - 0.1 * S(Math.PI * clamp01(u)), 0.62);
    return (<>
      <NoCard><JewelShop f={f} target={BUST.chest} size={1.5} keyDir={KEY_FRONT} street={false} keyI={k ? 1.2 : 2.5} fillI={k ? 0.35 : 0.6} /></NoCard><Price />
      {there ? <><FullBust /><Necklace f={f} /></> : <FullBust veil />}
      {there && !k ? <Halo p={[-0.3, 1.2, -12.55]} s={0.4} c="#dff2ff" k={0.15} /> : null}
      {trail > 0 ? <><Halo p={[-0.3, 1.2, -12.56]} s={0.3} c={`rgb(${[207, 230, 255].map((v) => Math.round(v * trail)).join(",")})`} k={0.15} />{Array.from({ length: 9 }, (_, i) => { const a = (f - DARK1 + 1) / 30, life = 0.5 + 0.09 * (i % 4), q = clamp01(a / life), st = STONES[(i * 5 + 2) % 24]; return q >= 1 ? null : <Gem key={i} position={[st.p[0] + 0.03 * S(i * 2.1) * q, st.p[1] - 0.08 * q * q - 0.01 * i * q, st.p[2] + 0.05 + 0.03 * q]} size={0.003} star={9 * (1 - q)} seed={i} />; })}</> : null}
      {f >= DARK0 + 1 && f < DARK1 ? <mesh position={sm} quaternion={new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...eye), new THREE.Vector3(...look), new THREE.Vector3(0, 1, 0)))} scale={[0.62, 0.3, 1]} material={smearM()} renderOrder={95} layers={NOINK}><planeGeometry args={[1, 1]} /></mesh> : null}
      <Dim at={scr(eye, look, S2C.fov, 0.5, 0.5, 0.3)} k={k} />
    </>);
  }, { bloom: 0.75, dof: { blur: 1.6, focus: [-0.3, 1.23, -12.6] } });

// ================================================================ s3: the police line-up: a wall with a height ruler, a low step, stools, four faces
const FT = 0.3048;
const rulerTex = () => canvasTex("a18s3ruler", 2048, 2048, (g) => {                                // 1.8 x 1.8 m, its foot on the floor
  const k = 2048 / 1.8; g.fillStyle = "#f3e4c4"; g.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 420; i++) { const x = (i * 733.7) % 2048, y = (i * 419.3) % 2048; g.fillStyle = i % 2 ? "rgba(255,240,210,.05)" : "rgba(120,84,44,.035)"; g.beginPath(); g.ellipse(x, y, 60 + (i % 7) * 18, 26 + (i % 5) * 10, i, 0, 7); g.fill(); }
  for (let i = 1; i < 12; i++) { const y = 2048 - i * (FT / 2) * k, ft = i % 2 === 0; g.fillStyle = ft ? "#5a3a26" : "rgba(110,74,46,.5)"; g.fillRect(0, y - (ft ? 6 : 2.5), 2048, ft ? 12 : 5); }
  g.fillStyle = "#4a2c1c"; g.font = `900 100px ${SANS}`; g.textBaseline = "bottom";
  for (let n = 1; n < 6; n++) for (const [x, al] of [[1024 - 345, "center"], [1024 + 345, "center"]] as [number, CanvasTextAlign][]) { g.textAlign = al; g.fillText(`${n}'0"`, x, 2048 - n * FT * k - 6); }
});
const M3 = () => memo("a18s3:mats", () => ({
  wall: std("#ffffff", 0.95, 0, { map: rulerTex() }), side: std("#cbb68e", 0.95), floor: std("#4d5a63", 0.9), step: std("#6d5a48", 0.85), stepT: std("#83705a", 0.85), wood: std("#a0693c", 0.7), leg: std("#4c3222", 0.7), seat: std("#b98352", 0.7), lamp: std("#2f4a44", 0.5, 0.2, { side: THREE.DoubleSide }), bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0cc").multiplyScalar(3.4) }),
}));
const cyl = (r0: number, r1: number, h: number) => memo(`a18s3:c${r0}:${r1}:${h}`, () => new THREE.CylinderGeometry(r1, r0, h, 40));
const Stool: React.FC<{ p: V3; h: number; r?: number }> = ({ p, h, r = 0.13 }) => { const m = M3(); return (<group position={p}>
  <mesh geometry={cyl(r, r, 0.032)} position={[0, h - 0.016, 0]} material={m.seat} castShadow receiveShadow layers={NOINK} />
  <mesh geometry={cyl(r * 0.86, r * 0.9, 0.03)} position={[0, h - 0.045, 0]} material={m.leg} castShadow receiveShadow layers={NOINK} />
  {[0, 1, 2, 3].map((i) => { const a = i * (TAU / 4) + 0.6; return <mesh key={i} geometry={cyl(0.013, 0.016, 1)} scale={[1, h - 0.05, 1]} position={[S(a) * r * 0.76, (h - 0.05) / 2, Math.cos(a) * r * 0.76]} material={m.leg} castShadow layers={NOINK} />; })}
</group>); };
const SEAT = { dog: [-0.165, 0.125, 0.36] as V3, cat: [0.19, 0.1, 0.36] as V3, catH: 0.34, fish: [-0.118, 0, 0.98] as V3, fishH: 0.285, bird: [0.168, 0, 0.93] as V3, birdH: 0.2 };
const s3 = sh("03-lineup", CUT.s3, CUT.s4, "interior", move(CUT.s3, CUT.s4, [0.0, 0.84, 3.07], [0.0, 0.83, 2.95], [0.0, 0.555, 0], [0.0, 0.555, 0], 30),
  ({ f }) => {
    const m = M3(), t = f / 30, away = ss(W.witnesses + 4, W.witnesses + 18, f), bl = (a: number) => (f >= W.four + a && f < W.four + a + 5 ? [0.5, 1, 1, 0.8, 0.3][f - W.four - a] : 0), side = ss(W.animals2 + 5, W.animals2 + 10, f) * (1 - ss(CUT.s4 - 6, CUT.s4 - 1, f)), chew = 0.42 * Math.max(0, S(f / 2.1)) * (1 - ss(W.four - 4, W.four, f)), gulp = pulse(f, W.four + 8, W.four + 18);
    return (<>
      <LookRig look="interior" sunWorld={[-0.42, 0.95, 0.85]} target={[0, 0.5, 0.4]} shadowSize={1.6} keyColor="#ffe6bf" keyI={3} fillI={0.8} sky="#efeae2" ground="#7a5a44" envI={0.3} />
      <Box p={[0, 0.9, -0.07]} s={[1.84, 1.84, 0.1]} m={m.side} /><mesh position={[0, 0.9, 0.003]} material={m.wall} receiveShadow layers={NOINK}><planeGeometry args={[1.8, 1.8]} /></mesh>
      <Box p={[0, -0.05, 1.4]} s={[3, 0.1, 3]} m={m.floor} /><Box p={[0, 0.045, 0.36]} s={[1.7, 0.09, 0.66]} m={m.step} /><Box p={[0, 0.092, 0.36]} s={[1.72, 0.016, 0.7]} m={m.stepT} />
      <Box p={[-0.165, 0.107, 0.33]} s={[0.38, 0.034, 0.5]} m={m.seat} />
      <Scruff position={SEAT.dog} rotationY={3} t={t} pose="sit" mood={["honest", "happy", 0.62]} mouth={0.1} tail={1.1} look={[34 * side, 3]} blink={bl(0)} headTilt={5} />
      <Stool p={SEAT.cat} h={SEAT.catH} r={0.135} /><Madame position={plus(SEAT.cat, [0, SEAT.catH, 0])} rotationY={-3} t={t} look={[lerp(0, 58, away), lerp(0, 12, away)]} lids={lerp(0.36, 0.5, away)} mood="bored" blink={bl(12)} tail={1} />
      <Stool p={SEAT.fish} h={SEAT.fishH} r={0.12} /><FishBowl position={plus(SEAT.fish, [0, SEAT.fishH, 0])} rotationY={4} scale={1.12} t={t} mood="blank" blink={bl(4)} mouth={0.18 + 0.12 * S(f / 6)} bubbles={0.35} />
      <Stool p={SEAT.bird} h={SEAT.birdH} r={0.13} /><Pigeon position={plus(SEAT.bird, [0, SEAT.birdH, 0])} rotationY={-6} scale={1.35} t={t} mood="demanding" mouth={chew} bob={0.35 * chew + 0.6 * gulp} blink={bl(8)} look={[4, 2]} />
    </>);
  }, { bloom: 0.4, dof: { blur: 0.8, focus: [0, 0.6, 0.8] } });

// ================================================================ s4: the police call you; the officer stands five metres behind you and waves
const PK = 1.35;
const basis = (y: V3, z: V3, p: V3, s = 1) => { const Y = new THREE.Vector3(...y).normalize(), Z = new THREE.Vector3(...z), X = new THREE.Vector3().crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); return new THREE.Matrix4().makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(...p); };
/** a phone at the ear of a standing person: the phone's matrix and the hand that holds it */
const earPhone = (a: Act, side: 1 | -1, k = 1, o: { x?: number; y?: number; z?: number } = {}): { m: THREE.Matrix4; h: FH } => {
  const c: V3 = [side * (o.x ?? 0.226), o.y ?? 1.465, o.z ?? 0.05], ear = toW(a, c, k), to = toW(a, [-side * 0.7, c[1], -0.6], k), n: V3 = [to[0] - ear[0], to[1] - ear[1], to[2] - ear[2]], r = a.rotationY * D2R, m = basis([-0.33 * S(r), 1, -0.33 * Math.cos(r)], n, ear, PK), e = m.elements;
  return { m, h: pinch({ side, center: ear, up: [e[4], e[5], e[6]], face: [e[8], e[9], e[10]], size: [PHONE.h * PK, PHONE.w * PK, PHONE.d * PK], along: -0.08, roll: 1, pole: [side * 0.9, -0.5, -0.2] }) };
};
/** the phone in a turquoise case, so that it reads beside a face */
const CasePhone: React.FC<{ m: THREE.Matrix4; c: string }> = ({ m, c }) => (<><group matrixAutoUpdate={false} matrix={m}>
  <mesh position={[0, 0, 0.0056]} material={memo("a18s4:scr", () => std("#101820", 0.3))} layers={NOINK}><planeGeometry args={[PHONE.scrW, PHONE.scrH]} /></mesh>
  <mesh geometry={rbox(PHONE.w + 0.007, PHONE.h + 0.007, 0.0095, 0.004)} position={[0, 0, -0.0022]} material={memo(`a18s4:case${c}`, () => std(c, 0.6))} castShadow layers={NOINK} /><mesh geometry={rbox(0.03, 0.044, 0.005, 0.0022)} position={[-0.015, 0.046, -0.0075]} material={memo("a18s4:cam", () => std("#16323a", 0.4))} layers={NOINK} /></group></>);
const YOU4: V3 = [-2.2, 0, -6.35], COP4: V3 = [2.0, 0, -8.35];
const s4 = sh("04-call", CUT.s4, CUT.s5, "golden", move(CUT.s4, CUT.s5, [-4.32, 1.5, -5.98], [-4.2, 1.5, -6.0], [-1.0, 1.4, -6.77], [-1.0, 1.4, -6.77], 43, 42),
  ({ f }) => {
    const got = ss(W.call + 3, W.call + 11, f), n = 1.6 * S((f - CUT.s4) / 5) * (1 - got), sw = S((f - CUT.s4) / 3.1);
    const a: Act = { pose: liveOn({ ...STAND, spine: [1, 0, 2], head: [n, 0, -4 * (1 - got)], shR: [0, 0, -7], elR: -18 }, f, 0.8), t: tt(f), position: YOU4, rotationY: -78, look: [lerp(5, -34, got), lerp(3, 0, got)], ...exprs(f, [[0, "wonder"], [W.call + 4, "eyebrow"], [CUT.s5 - 8, "deadpan"]]) }, ph = earPhone(a, 1, 1, { x: 0.16, z: 0.2, y: 1.49 });
    const c: Act = { pose: liveOn({ ...STAND, spine: [0, 0, 3 * sw], head: [-3, 0, 4 * sw] }, f, 1), t: tt(f) + 3, position: COP4, rotationY: -64, look: [0, 0], ...exprs(f, [[0, "smile"]]) }, cp = earPhone(c, 1, COP.height, { x: 0.16, z: 0.2, y: 1.49 }), up: V3 = [-0.36 - 0.05 * sw, 1.55, 0.12];
    return (<>
      <Street18 f={f} target={[-0.6, 0.8, -7.2]} size={5} walkF={f - CUT.s4 + 60} />
      <Man s={HERO} a={a} hands={[ph.h, hnd(a, -1, [-0.27, 0.86, 0.04], [-0.05, -1, 0.12], [1, 0, 0], HAND.relaxed, { pole: [-0.8, 0.2, -0.5] })]} /><CasePhone m={ph.m} c="#2cc4b4" />
      <Cop s={COP} a={c} hands={[cp.h, hnd(c, -1, up, [-0.42 * sw, 1, 0.05], [0, 0, 1], HAND.open, { k: COP.height, pole: [-0.9, -0.3, 0], s: 1.3 })]} /><CasePhone m={cp.m} c="#2cc4b4" />
    </>);
  }, { dof: { blur: 0.9, focus: [-2.1, 1.45, -6.4] } });

// ================================================================ s13-s16: the goldfish. The bowl stands beside the bust; the hero bends to it from the customer's side, the dog sits on a stool next to him and peeks over the edge
const FB: V3 = [0.1, 1.006, -12.47], YOU13: V3 = [0.12, 0, -11.7], DOG13: V3 = [0.51, 0.45, -11.87], T0 = 0;
const LAP0 = W.swims - 1, LAP1 = W.onceEnd + 13;
/** her round: a soft start, an even swim, a soft stop */
const lapAt = (f: number) => { const u = clamp01((f - LAP0) / (LAP1 - LAP0)), e = 0.16; return u < e ? (u * u) / (2 * e * (1 - e)) : u > 1 - e ? 1 - ((1 - u) ** 2) / (2 * e * (1 - e)) : (u - e / 2) / (1 - e); };
const fishW = (f: number): V3 => { const p = new THREE.Vector3().setFromMatrixPosition(fishMatrix(lapAt(f), f / 30)); return [FB[0] + p.x, FB[1] + p.y, FB[2] + p.z]; };
const Mats13: React.FC = () => (<>
  <Box p={[0.5455, 0.995, -12.615]} s={[0.809, 0.02, 0.57]} m={memo("a18s13:mat", () => std("#6e1a2e", 1))} cast={false} />
  <Stool p={[DOG13[0], 0, DOG13[2] - 0.02]} h={DOG13[1]} r={0.2} />
</>);
/** the pier between the shop window and the door (its inner face z -9.35), seen behind the dog: a framed drawing of a diamond under a warm lamp */
const PIER: V3 = [1.27, 1.52, -9.35];
const drawTex = () => canvasTex("a18s13draw", 512, 680, (g) => {
  g.fillStyle = "#f6e8c8"; g.fillRect(0, 0, 512, 680); g.strokeStyle = "#d8bf8c"; g.lineWidth = 6; g.strokeRect(34, 34, 444, 612);
  const T = 190, G = 285, B = 500, top = [156, 222, 290, 356], gird = [92, 190, 322, 420], poly = (c: string, p: [number, number][]) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); };
  g.strokeStyle = "#2b4a63"; g.lineWidth = 9; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) { poly(["#a9dcea", "#e6f7fa", "#8fcfe2"][i], [[top[i], T], [top[i + 1], T], [gird[i + 1], G], [gird[i], G]]); poly(["#7fc3da", "#c9ecf4", "#5fa9c6"][i], [[gird[i], G], [gird[i + 1], G], [256, B]]); }
  g.strokeStyle = "#c98f2e"; g.lineWidth = 10; g.lineCap = "round"; for (const a of [-60, -30, 0, 30, 60]) { const r = (a * Math.PI) / 180; g.beginPath(); g.moveTo(256 + 200 * Math.sin(r), 270 - 160 * Math.cos(r)); g.lineTo(256 + 235 * Math.sin(r), 270 - 195 * Math.cos(r)); g.stroke(); }
});
const WallDecor: React.FC = () => { const [x, y, z] = PIER, gold = memo("a18s13:gold", () => std("#d9a648", 0.35, 0.6, { emissive: new THREE.Color("#7a4c10"), emissiveIntensity: 0.5 })), pic = memo("a18s13:draw", () => std("#ffffff", 0.9, 0, { map: drawTex(), emissiveMap: drawTex(), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.22 })), shade = memo("a18s13:shade", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd79a").multiplyScalar(2.6) })), ly = y + 0.6; return (<>
  <Box p={[x, y, z - 0.012]} s={[0.46, 0.6, 0.05]} m={gold} /><mesh position={[x, y, z - 0.043]} rotation={[0, Math.PI, 0]} material={pic} receiveShadow layers={NOINK}><planeGeometry args={[0.39, 0.518]} /></mesh>
  <Box p={[x, ly - 0.06, z - 0.012]} s={[0.1, 0.17, 0.05]} m={gold} /><Box p={[x, ly - 0.09, z - 0.07]} s={[0.026, 0.026, 0.13]} m={gold} /><mesh position={[x, ly - 0.055, z - 0.13]} geometry={cyl(0.02, 0.05, 0.06)} material={gold} castShadow layers={NOINK} /><mesh position={[x, ly + 0.055, z - 0.13]} geometry={cyl(0.06, 0.085, 0.16)} material={shade} layers={NOINK} />
  <Halo p={[x, ly + 0.05, z - 0.25]} s={0.95} c="#ffcf86" k={0.5} /><pointLight position={[x, ly + 0.05, z - 0.4]} color="#ffc87e" intensity={3.2} distance={3} decay={1.6} />
</>); };
type Bend = { bend?: number; look: [number, number]; ex: [number, Act["expr"]][]; f: number };
/** the hero bent over the counter; his right hand holds the leash */
const bent = ({ f, bend = 24, look, ex }: Bend): Act => ({ pose: liveOn({ ...STAND, pelvis: [6, 0, 0], spine: [bend, 0, 0], neck: [-3, 0, 0], head: [-8, 0, 0], hipL: [-14, 0, 4], hipR: [-14, 0, -4], knL: 9, knR: 9, ground: true }, f, 0.6), t: tt(f), position: YOU13, rotationY: 180, look, ...exprs(f, ex as [number, NonNullable<Act["expr"]>][]) });
/** the store whose house casts no shadow: the main lamp of s13 / s15 stands behind the counter, and the upper floors of the street front kept the faces in the dark */
const NoRoof: React.FC<{ children: React.ReactNode }> = ({ children }) => { if (!useTownMats()) return null; return <group ref={(g: THREE.Group | null) => { g?.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh) o.castShadow = false; }); }}>{children}</group>; };
const HOLD: V3 = [0.34, 0.86, -12.02];
const Two: React.FC<{ f: number; a: Act; dog: Partial<React.ComponentProps<typeof Scruff>> }> = ({ f, a, dog }) => {
  const right = gripPole(-1, HOLD, [0, 1, 0.1], [0.9, 0, -0.3], { pole: [-0.9, -0.2, -0.4] }), left = hnd(a, 1, [0.23, 1.03, 0.34], [-0.2, -0.05, 1], [0, -1, 0], HAND.rest, { pole: [0.9, 0.1, -0.3] });
  return (<><Man s={HERO} a={a} hands={[right, left]} /><Scruff position={DOG13} rotationY={180} t={f / 30} pose="sit" tail={0.2} leash={HOLD} {...dog} /></>);
};
const s13 = sh("13-goldfish", CUT.s13, CUT.s14, "golden", move(CUT.s13, CUT.s14, [0.06, 1.43, -14.32], [0.08, 1.4, -14.16], [0.225, 1.23, -12.1], [0.235, 1.23, -12.1], 42),
  ({ f }) => {
    const down = ss(CUT.s13 - 8, CUT.s13 + 16, f), a = bent({ f, bend: lerp(11, 19, down), look: [2, -10], ex: [[0, "neutral"], [W.goldfish + 4, "eyebrow"]] });
    return (<><NoRoof><JewelShop f={f} target={[0.2, 1.1, -12.1]} size={2} keyDir={KEY_BACK} keyI={2.7} fillI={0.7} /></NoRoof><Mats13 /><WallDecor />
      <FishBowl position={FB} rotationY={0} t={f / 30 + T0} mood="excited" wiggle={0.3 * ss(W.goldfish, W.goldfish + 8, f)} look={[20 * S(f / 8), 0]} bubbles={0.5} />
      <Two f={f} a={a} dog={{ mood: ["honest", "worried", ss(W.goldfish - 4, W.goldfish + 8, f)], look: [32, -6] }} /></>);
  }, { dof: { blur: 1.4, focus: [0.12, 1.3, -12.1] } });

const S14C = { a: [-0.0, 1.175, -11.79] as V3, b: [-0.01, 1.168, -11.87] as V3, la: [0.1, 1.138, -12.4] as V3, lb: [0.1, 1.14, -12.4] as V3 };
const s14 = sh("14-everything", CUT.s14, CUT.s15, "golden", move(CUT.s14, CUT.s15, S14C.a, S14C.b, S14C.la, S14C.lb, 24),
  ({ f }) => {
    const stop = f >= W.aEnd, w = stop ? 0 : 0.45 + 0.55 * pulse(f, W.everything - 4, W.everythingEnd + 6), side = ss(W.itWasA - 3, W.itWasA + 4, f) * (stop ? 0 : 1);
    return (<><JewelShop f={f} target={[0, 1.1, -12.5]} size={1.4} keyDir={KEY_FRONT} street={false} />
      <FishBowl position={FB} t={f / 30 + T0} mood={stop ? "blank" : "excited"} mouth={stop ? 0.3 : 0.12 + 0.88 * jaw(f, W.i1, W.aEnd)} wiggle={w} look={stop ? [0, 0] : [10 * S(f / 4.5) * (1 - side) + 30 * side, 5]} bubbles={1} blink={stop ? 0 : undefined} /></>);
  }, { dof: { blur: 2.2, focus: [0.1, 1.14, -12.36] } });

const s15 = sh("15-around", CUT.s15, CUT.s16, "golden", move(CUT.s15, CUT.s16, [0.05, 1.42, -13.68], [0.06, 1.42, -13.6], [0.22, 1.27, -12.0], [0.22, 1.27, -12.0], 48),
  ({ f }) => {
    const p = fishW(f), dx = p[0] - FB[0], dz = p[2] - FB[2], done = ss(LAP1 - 6, LAP1, f), a = bent({ f, bend: 17, look: [-300 * dx, -8 - 70 * dz * 0.5 + 3 * done], ex: [[0, "wonder"], [LAP0 + 16, "eyebrow"], [LAP1 - 2, "wary"]] });
    return (<><NoRoof><JewelShop f={f} target={[0.2, 1.1, -12.1]} size={2} keyDir={KEY_BACK} keyI={2.7} fillI={0.7} /></NoRoof><Mats13 /><WallDecor />
      <FishBowl position={FB} t={f / 30 + T0} lap={lapAt(f)} mood="blank" bubbles={0.4} />
      <Two f={f} a={a} dog={{ mood: "worried", look: [30 - 120 * dx, -4], tail: 0 }} /></>);
  }, { dof: { blur: 1.2, focus: [0.12, 1.35, -12.0] } });

const s16 = sh("16-hi", CUT.s16, CUT.s17, "golden", move(CUT.s16, CUT.s17, [0.02, 1.17, -11.9], [0.035, 1.166, -11.95], [0.1, 1.142, -12.4], [0.1, 1.142, -12.4], 24),
  ({ f }) => {
    const hiEnd = W.hi + 8, gap = f >= hiEnd && f < W.who1 - 1, tilt = ss(W.who1 - 2, W.who1 + 3, f);
    return (<><JewelShop f={f} target={[0, 1.1, -12.5]} size={1.4} keyDir={KEY_FRONT} street={false} />
      <FishBowl position={FB} t={f / 30 + T0} mood={gap ? "blank" : "happy"} mouth={gap ? 0.15 : jaw(f, W.hi, W.youQ)} wiggle={gap ? 0 : 0.35 * pulse(f, CUT.s16 - 3, hiEnd)} look={gap ? [0, 0] : [-8 + 6 * tilt, 4]} blink={gap || f < W.hi + 14 ? 0 : undefined} bubbles={0.6} /></>);
  }, { dof: { blur: 2.2, focus: [0.1, 1.14, -12.36] } });

export const shots_jewel = (): Shot[] => [s2, s3, s4, s13, s14, s15, s16];

