// What If 06 "No Spacesuit" (agent D): the 1960s test VOLUNTEER and the ENGINEERS of s11.
//   <Suit60>: the channel's people model (<You>) in a bulky silver 1960s pressure suit: silver coverall (muscle + broad
//   build for the bulk), a round hard helmet with a smoked-gold visor (the face stays behind it), a neck ring, gloves
//   with wrist rings, bellows rings at the elbows and knees, a chest unit with a blue (in) and a red (out) hose
//   connector, and the grey air hose from the blue connector to the life-support cart. `pop` = frames since the hose
//   came off (< 0: attached): the free end springs off and flops down beside the cart, a frost puff at the connector.
//   No faces of real people, no names, no flags or badges.
//   ENGINEERS: 60s test engineers re-dressed from the hero model (white shirts, narrow ties, dark slacks, short hair).
// The props ride on the person's bones (youMats), drawn with the same toon + ink hull as the people (cast/toon.ts).
// Render-safety: materials per mount, written during render; the hose tube is rebuilt only when its points change.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { NOINK, CARD_LOOK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { You, YouProps, YouSpec, YOU, youMats, printScreen } from "../../cast/You";
import { DIM } from "../../cast/rig";
import { makeToon, setToon, makeHull, setHull, ToonMat, sblob, rbox, ring, INK, mixHex, smoothNormals } from "../../cast/toon";
import { memo } from "../util";
import { canvasTex } from "../ten/motelKit";
import { FrostPuff } from "./chamber";

type V3 = [number, number, number];
const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ================================================================ specs
const SILVER = "#bcc6cf";
/** the volunteer: a generic man (his face is mostly hidden by the visor) in the silver coverall */
export const SUIT_SPEC: YouSpec = {
  ...YOU, skin: "#e6b592", hair: "#4a3326", hairDots: "#2a1a12", hairStyle: "buzz",
  top: "sweat", hoodie: SILVER, jeans: SILVER, shoe: "#e3e5e6", sole: "#6f757b", accent: "#8a9096",
  build: 1.12, muscle: 1,
};
const ENG_BASE: YouSpec = {
  ...YOU, top: "jacket", hoodie: "#f3f1ea", top2: "#f6f4ee", jeans: "#4a4e56", shoe: "#2a2422", sole: "#1b1716", accent: "#2a2422",
  hairStyle: "short", noCowlick: true,
};
/** two engineers: [0] horn-rimmed glasses, dark tie; [1] crew cut, maroon tie */
export const ENGINEERS: YouSpec[] = [
  { ...ENG_BASE, skin: "#ecc0a0", hair: "#3b2a20", hairDots: "#1f140e", specs: "#2b1e18", tie: "#26304a", build: 1.02 },
  { ...ENG_BASE, skin: "#c99a74", hair: "#1d1512", hairDots: "#0e0a08", hairStyle: "buzz", tie: "#6a2a2a", jeans: "#3f454f", build: 1.06 },
];
export const ENG_SEEDS = [19, 29];
export const SUIT_SEED = 37;

// ================================================================ geometry (person / bone space)
const HC = DIM.headC;
const HELM_R = 0.255;
/** the helmet shell: a sphere with a front opening (phi 40..140 deg between theta 46..130 deg) and the neck open */
const shellGeo = () => memo("s60:shell", () => {
  const parts = [
    new THREE.SphereGeometry(HELM_R, 40, 28, 140 * D2R, 260 * D2R, 0, 142 * D2R),
    new THREE.SphereGeometry(HELM_R, 16, 10, 40 * D2R, 100 * D2R, 0, 47 * D2R),
    new THREE.SphereGeometry(HELM_R, 16, 6, 40 * D2R, 100 * D2R, 129 * D2R, 13 * D2R),
  ];
  const g = new THREE.BufferGeometry();
  const pos: number[] = [], uv: number[] = [];
  for (const p of parts) { const q = p.toNonIndexed(); pos.push(...(q.attributes.position.array as Float32Array)); uv.push(...(q.attributes.uv.array as Float32Array)); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  smoothNormals(g);
  g.computeBoundingSphere();
  return g;
});
/** the visor: the front cap that fills the opening (slightly outside the shell) */
const visorGeo = () => memo("s60:visor", () => new THREE.SphereGeometry(HELM_R + 0.006, 24, 18, 37 * D2R, 106 * D2R, 43 * D2R, 90 * D2R));
const visorStreak = () => canvasTex("s60:visorStreak", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const gr = g.createLinearGradient(0, 40, 0, 120);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(150, 80, 70, 22, -0.25, 0, 7); g.fill();
  const g2 = g.createRadialGradient(80, 70, 0, 80, 70, 16); g2.addColorStop(0, "rgba(255,255,255,0.9)"); g2.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = g2; g.fillRect(50, 40, 60, 60);
}, [1, 1]);

// ================================================================ the suit
type Role = { fill: ToonMat; plate: ToonMat };
export type HoseCtl = { pop: number; outlet: V3 };   // pop: frames since the hose came off (< 0 = attached)
export type Suit60Props = Omit<YouProps, "spec" | "seed"> & { hose?: HoseCtl; f?: number };

/** world point of a bone-local point */
const bp = (m: THREE.Matrix4, p: V3) => new THREE.Vector3(...p).applyMatrix4(m);
/** the chest unit's blue connector (spine space) */
const SPINE_FRONT_Z = 0.172 * 0.66 * 1.12 * 1.14;     // TORSO r at the chest x TSZ x build x (1 + 0.14 muscle)
export const CONNECTOR_LOCAL: V3 = [0.075, 0.07, SPINE_FRONT_Z + 0.13];

export const Suit60: React.FC<Suit60Props> = ({ hose, f = 0, ...p }) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const mats = useMemo(() => ({
    bank: new Map<string, Role>(), hull: makeHull(), hullThin: makeHull(),
    visor: new THREE.MeshStandardMaterial({ color: "#5c4a2c", roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.62, depthWrite: false }),
    streak: new THREE.MeshBasicMaterial({ map: visorStreak(), color: new THREE.Color(0.5, 0.5, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.hull.dispose(); mats.hullThin.dispose(); mats.visor.dispose(); mats.streak.dispose(); }, [mats]);
  const K = p.scale ?? 1, sh = p.shadows ?? true, layer = p.layer ?? NOINK;
  const placed = { ...p, spec: SUIT_SPEC };
  const B = youMats(placed);
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day;
  const size = gl.getDrawingBufferSize(new THREE.Vector2());
  const W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, bp(B.spine, [0, 0.2, 0]));
  const off = { w: 0.021 * K, min: 2.4, max: 12, push: 0.045 * K };
  const role = (name: string, color: string, shade?: string) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const q = { color, shade, gain: cl.gain, tint: cl.tint, seed: mats.bank.size * 2.1, screen, off };
    setToon(r.fill, q); setToon(r.plate, q);
    return r;
  };
  const inkC = untone(INK);
  setHull(mats.hull, { res: [W, H], width: 0.0168 * K, pxMin: 1.5, pxMax: 9, pxScale, seed: 4.1, ink: inkC });
  setHull(mats.hullThin, { res: [W, H], width: 0.01 * K, pxMin: 1, pxMax: 5.4, pxScale, seed: 5.3, ink: inkC, wob: 0.25 });
  const shell = role("shell", "#e9ebec", "#8f979e"), silver = role("silver", SILVER, "#7c848c"), metal = role("metal", "#9aa1a7", "#5a6168");
  const blue = role("blue", "#2f6fb5"), red = role("red", "#c4392c"), hoseM = role("hose", "#6c7278", "#3d4247"), dark = role("dark", "#3a3f44");
  let n = 0;
  const part = (g: THREE.BufferGeometry, r: Role, at?: V3, rt?: V3, sc?: V3 | number, hull: false | 0.5 | 1 = 1) => (
    <group key={n++} position={at} rotation={rt} scale={sc}>
      <mesh geometry={g} material={r.fill} castShadow={sh} receiveShadow={sh} layers={layer} />
      <mesh geometry={g} material={r.plate} receiveShadow={sh} layers={layer} renderOrder={1} />
      {hull !== false && <mesh geometry={g} material={hull === 0.5 ? mats.hullThin : mats.hull} layers={layer} renderOrder={2} />}
    </group>
  );
  const onBone = (m: THREE.Matrix4, kids: React.ReactNode, key: string) => <group key={key} matrixAutoUpdate={false} matrix={m}>{kids}</group>;
  const RX: V3 = [Math.PI / 2, 0, 0];

  // ---- helmet (head space, centred on the head)
  const helmet = onBone(B.head, (
    <group position={[0, HC + 0.01, 0.005]}>
      {part(shellGeo(), shell)}
      {part(ring(0.19, 0.19, 0.045, 0.03, 0, 51, 2), metal, [0, -0.2, 0], undefined, undefined, 0.5)}
      {part(rbox(0.05, 0.05, 0.05, 0.02), metal, [HELM_R * 0.92, 0.0, 0.07], undefined, undefined, 0.5)}
      {part(rbox(0.05, 0.05, 0.05, 0.02), metal, [-HELM_R * 0.92, 0.0, 0.07], undefined, undefined, 0.5)}
      <mesh geometry={visorGeo()} material={mats.visor} layers={layer} renderOrder={7} />
      <mesh geometry={visorGeo()} material={mats.streak} layers={layer} renderOrder={8} scale={1.004} />
    </group>
  ), "helm");
  // ---- neck ring + chest unit + connectors (spine space)
  const fz = SPINE_FRONT_Z;
  const chest = onBone(B.spine, (
    <group>
      {part(ring(0.2, 0.17, 0.05, 0.035, 0, 52, 2), metal, [0, 0.35, 0.0], undefined, undefined, 0.5)}
      {part(rbox(0.26, 0.17, 0.09, 0.025), dark, [0, 0.08, fz + 0.03])}
      {part(rbox(0.22, 0.13, 0.02, 0.008), metal, [0, 0.085, fz + 0.08], undefined, undefined, 0.5)}
      {part(sblob(0.034, 0.034, 0.05, 2.2, 0, 53, 14), blue, [CONNECTOR_LOCAL[0], CONNECTOR_LOCAL[1], fz + 0.1], undefined, undefined, 0.5)}
      {part(sblob(0.034, 0.034, 0.05, 2.2, 0, 54, 14), red, [-CONNECTOR_LOCAL[0], CONNECTOR_LOCAL[1], fz + 0.1], undefined, undefined, 0.5)}
      {part(ring(0.2, 0.15, 0.04, 0.02, 0, 55, 2), metal, [0, -0.12, 0.0], undefined, undefined, 0.5)}
    </group>
  ), "chest");
  // ---- gloves + wrist rings, bellows rings at elbows and knees
  const limbs: React.ReactNode[] = [];
  for (const [b, side] of [["haL", 1], ["haR", -1]] as [keyof typeof B, number][]) limbs.push(onBone(B[b], (
    <group>
      {part(sblob(0.066, 0.115, 0.06, 2.3, 0.04, 56 + side, 16), shell, [0, -0.07, 0.016])}
      {part(ring(0.064, 0.064, 0.04, 0.022, 0, 58, 2), metal, [0, 0.03, 0.004], undefined, undefined, 0.5)}
    </group>
  ), b));
  for (const b of ["elL", "elR"] as (keyof typeof B)[]) limbs.push(onBone(B[b], part(ring(0.07, 0.07, 0.04, 0.014, 0, 59, 2), silver, [0, -0.01, 0], undefined, undefined, 0.5), b));
  for (const b of ["knL", "knR"] as (keyof typeof B)[]) limbs.push(onBone(B[b], part(ring(0.074, 0.074, 0.045, 0.014, 0, 60, 2), silver, [0, -0.01, 0], undefined, undefined, 0.5), b));
  void RX;

  // ---- the air hose (world space): attached = connector -> sag -> cart; popped = the free end flops down
  let hoseEl: React.ReactNode = null, puff: React.ReactNode = null;
  if (hose) {
    const con = bp(B.spine, [CONNECTOR_LOCAL[0], CONNECTOR_LOCAL[1], fz + 0.14]);
    const conDir = bp(B.spine, [CONNECTOR_LOCAL[0], CONNECTOR_LOCAL[1], fz + 0.5]).sub(con).normalize();
    const O = new THREE.Vector3(...hose.outlet);
    let end = con.clone();
    if (hose.pop >= 0) {
      // a slow droop (patchflip QA: a fast-falling dark hose over the light suit reads as flicker); the stiff hose ends
      // up dangling from the cart at knee height beside him
      const u = hose.pop, k = (() => { const x = clamp01(u / 30); return x * x * (3 - 2 * x); })();
      const rest = new THREE.Vector3(O.x - 0.33, 0.36, O.z + 0.2);
      end = con.clone().lerp(rest, k);
      end.addScaledVector(conDir, 0.12 * k);      // drifts out from the chest as it droops (no back-and-forth)
      end.y = Math.max(end.y, 0.06);
    }
    const mid1 = end.clone().addScaledVector(conDir, 0.16); mid1.y -= 0.08;
    const mid2 = end.clone().lerp(O, 0.55); mid2.y = Math.min(end.y, O.y) - 0.28 * (hose.pop >= 0 ? 1 - 0.7 * clamp01(hose.pop / 30) : 1); mid2.y = Math.max(mid2.y, 0.07);
    const pts = [end, mid1, mid2, O.clone().add(new THREE.Vector3(-0.02, 0.05, 0)), O];
    hoseEl = <Hose key="hose" pts={pts} r={0.026} role={hoseM} hull={mats.hullThin} layer={layer} sh={sh} />;
    if (hose.pop >= 0) {
      const tip = new THREE.Vector3().subVectors(mid1, end).normalize().multiplyScalar(-0.02).add(end);
      hoseEl = <React.Fragment key="hoseG">{hoseEl}<group position={tip.toArray()}>{part(sblob(0.034, 0.034, 0.034, 2.2, 0, 61, 12), blue, undefined, undefined, undefined, 0.5)}</group></React.Fragment>;
      puff = <FrostPuff key="puff" at={con.toArray() as V3} dir={conDir.toArray() as V3} f={f} f0={f - hose.pop} />;
    }
  }
  return (
    <>
      <You {...p} spec={SUIT_SPEC} seed={SUIT_SEED} />
      {helmet}{chest}{limbs}{hoseEl}{puff}
    </>
  );
};

/** the hose tube (rebuilt only when its points move) */
const Hose: React.FC<{ pts: THREE.Vector3[]; r: number; role: Role; hull: THREE.Material; layer: number; sh: boolean }> = ({ pts, r, role, hull, layer, sh }) => {
  const key = pts.map((v) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`).join("|");
  const g = useMemo(() => {
    const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 48, r, 10, false);
    smoothNormals(t);
    // corrugation: tiny rings along the hose (normal push), smooth so it never aliases
    const p = t.attributes.position as THREE.BufferAttribute, h = t.attributes.hullN as THREE.BufferAttribute, uv = t.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const d = 0.004 * Math.sin(uv.getX(i) * Math.PI * 2 * 40); p.setXYZ(i, p.getX(i) + h.getX(i) * d, p.getY(i) + h.getY(i) * d, p.getZ(i) + h.getZ(i) * d); }
    t.computeVertexNormals();
    return t;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => g.dispose(), [g]);
  return (
    <>
      <mesh geometry={g} material={role.fill} castShadow={sh} receiveShadow={sh} layers={layer} />
      <mesh geometry={g} material={role.plate} receiveShadow={sh} layers={layer} renderOrder={1} />
      <mesh geometry={g} material={hull} layers={layer} renderOrder={2} />
    </>
  );
};
void mixHex; void ss;
