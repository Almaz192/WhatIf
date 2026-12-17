// READY
// What If 10 "Faked Death" (agent A): THE paper coffee cup of the whole video (white cup, dark lid, coral sleeve): the geometry of world/ten/street.tsx
// CoffeeCup, re-dressed. <Cup position | matrix scale mark steam={t}/>: origin = the bottom centre, +y up, 0.135 m tall at scale 1 (the film uses CUP_S).
// mark: a little barista smiley drawn on the sleeve ("yours"). <HeldCup>: the cup in a real hand (handC), upright, the fingers wrapped round it.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { memo } from "../util";
import { HandC, HandPose, mixPose, HAND } from "../usb/handC";

type V3 = [number, number, number];
export const CUP_S = 1.3, CUP_H = 0.135;
const V2 = (p: [number, number][]) => p.map(([r, y]) => new THREE.Vector2(r, y));
const G = {
  cup: () => memo("deathA:cup", () => new THREE.LatheGeometry(V2([[0, 0.002], [0.026, 0], [0.028, 0.004], [0.04, 0.118], [0.041, 0.12]]), 36)),
  sleeve: () => memo("deathA:sleeve", () => new THREE.LatheGeometry(V2([[0.0296, 0.028], [0.0316, 0.0282], [0.0374, 0.0838], [0.0356, 0.084]]), 48)),
  lid: () => memo("deathA:lid", () => new THREE.LatheGeometry(V2([[0, 0.131], [0.0285, 0.131], [0.031, 0.137], [0.0345, 0.137], [0.0375, 0.127], [0.0435, 0.125], [0.0445, 0.118], [0.041, 0.116]]), 36)),
  sip: () => memo("deathA:sip", () => new THREE.BoxGeometry(0.012, 0.002, 0.005)),
  mark: () => memo("deathA:mark", () => new THREE.CylinderGeometry(0.0378, 0.0324, 0.05, 24, 1, true, -0.55, 1.1).translate(0, 0.0565, 0)),
};
const markTex = () => memo("deathA:markTex", () => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 320; const g = c.getContext("2d")!;
  g.strokeStyle = "#fff4e4"; g.fillStyle = "#fff4e4"; g.lineCap = "round"; g.lineWidth = 17;
  g.beginPath(); g.arc(128, 160, 88, 0.15, 6.2); g.stroke();
  g.beginPath(); g.ellipse(98, 136, 11, 17, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(158, 134, 11, 17, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(128, 160, 46, 0.35, 2.8); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});
const M = () => memo("deathA:cupM", () => ({
  paper: new THREE.MeshStandardMaterial({ color: "#f6f2ea", roughness: 0.72, side: THREE.DoubleSide }),
  sleeve: new THREE.MeshStandardMaterial({ color: "#d95f3e", roughness: 0.9, side: THREE.DoubleSide }),
  lid: new THREE.MeshStandardMaterial({ color: "#2b2522", roughness: 0.42, side: THREE.DoubleSide }),
  dark: new THREE.MeshStandardMaterial({ color: "#0c0908", roughness: 0.9 }),
  mark: new THREE.MeshStandardMaterial({ map: markTex(), transparent: true, depthWrite: false, roughness: 0.9 }),
}));
const puffTex = () => memo("deathA:puff", () => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,0.9)"); r.addColorStop(0.5, "rgba(255,255,255,0.3)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
});
export type CupProps = { position?: V3; matrix?: THREE.Matrix4; rotY?: number; scale?: number; mark?: boolean; steam?: number; steamK?: number };
export const Cup: React.FC<CupProps> = ({ position = [0, 0, 0], matrix, rotY = 0, scale = CUP_S, mark = false, steam, steamK = 1 }) => {
  const m = M();
  const kids = (
    <>
      <mesh geometry={G.cup()} material={m.paper} castShadow receiveShadow layers={NOINK} />
      <mesh geometry={G.sleeve()} material={m.sleeve} castShadow receiveShadow layers={NOINK} />
      <mesh geometry={G.lid()} material={m.lid} castShadow receiveShadow layers={NOINK} />
      <mesh geometry={G.sip()} material={m.dark} position={[0, 0.1322, 0.016]} layers={NOINK} />
      {mark ? <mesh geometry={G.mark()} material={m.mark} layers={NOINK} renderOrder={4} /> : null}
      {steam !== undefined ? [0, 1, 2].map((i) => {
        const u = (steam * 0.45 + i / 3) % 1;
        return <sprite key={i} position={[0.008 * Math.sin(steam * 1.4 + i * 2) * (1 + u), 0.14 + 0.1 * u, 0]} scale={[0.04 + 0.05 * u, 0.07 + 0.06 * u, 1]} layers={NOINK} renderOrder={8}><spriteMaterial map={puffTex()} color="#ffffff" transparent opacity={0.2 * Math.sin(Math.PI * u) * steamK} depthWrite={false} /></sprite>;
      }) : null}
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}><group scale={scale} rotation={[0, rotY, 0]}>{kids}</group></group>;
  return <group position={position} rotation={[0, rotY, 0]} scale={scale}>{kids}</group>;
};

// ---------------------------------------------------------------- a hand round the cup
export const HS = 1.2;                                  // the size of the close-up hands (a cartoon hand next to a cartoon head)
// finger data of handC (index .. little finger): knuckle x / y, segment lengths, radii
const F: { b: [number, number]; l: [number, number, number]; r: number }[] = [
  { b: [0.079, 0.0], l: [0.034, 0.0235, 0.0195], r: 0.0098 }, { b: [0.083, -0.0015], l: [0.037, 0.026, 0.0205], r: 0.01 },
  { b: [0.079, -0.001], l: [0.034, 0.0245, 0.0195], r: 0.0096 }, { b: [0.07, 0.0015], l: [0.029, 0.02, 0.018], r: 0.0085 },
];
const CX = 0.058, PALM = 0.0145;
/** the pose of fingers wrapped round an upright cylinder of radius r (hand units); its axis runs along hand z through [CX, r + PALM] */
export const wrapPose = (r: number): HandPose => memo(`deathA:wrap:${r.toFixed(4)}`, () => {
  const cy = r + PALM;
  const f = F.map((d) => {
    let [x, y] = d.b, a0 = -0.2; const a: number[] = [];
    for (let k = 0; k < 3; k++) {
      const R = r + d.r * (1 - 0.1 * k) + 0.0008; let best = a0;
      for (let t = a0; t < a0 + 1.7; t += 0.01) { const px = x + d.l[k] * Math.cos(t), py = y + d.l[k] * Math.sin(t); if (Math.hypot(px - CX, py - cy) < R) break; best = t; if (t > Math.PI * 1.35) break; }
      a.push(best); x += d.l[k] * Math.cos(best); y += d.l[k] * Math.sin(best); a0 = best;
    }
    return { e1: [1, 0, 0] as V3, e2: [0, 1, 0] as V3, a: a as V3 };
  });
  // the thumb goes up the near side of the cup
  const t = wrapThumb(r, cy);
  return { f, t };
});
const wrapThumb = (r: number, cy: number): HandPose["t"] => {
  // three segments in a plane tilted a little up (z): hug the cylinder from the wrist side
  const b: V3 = [0.022, 0.009, 0.02], l = [0.047, 0.034, 0.027], rad = [0.0122, 0.0108, 0.009];
  const tilt = 0.32, e1: V3 = [-Math.cos(tilt), 0, Math.sin(tilt)], e2: V3 = [0, 1, 0];      // e1 = away from the fingers
  let u = 0, y = b[1], a0 = -0.2; const a: number[] = [];
  const cu = -(CX - b[0]) / Math.cos(tilt);
  for (let k = 0; k < 3; k++) {
    const R = r + rad[k] + 0.0006; let best = a0;
    for (let t = a0; t < a0 + 2.4; t += 0.01) { const pu = u + l[k] * Math.cos(t), py = y + l[k] * Math.sin(t); if (k > 0 || t > 0.5) { if (Math.hypot(pu - cu, py - cy) < R) break; } best = t; }
    a.push(best); u += l[k] * Math.cos(best); y += l[k] * Math.sin(best); a0 = best;
  }
  return { e1, e2, a: a as V3 };
};
export type Hold = { wrist: V3; dir: V3; up?: V3; side: 1 | -1; grip?: number; cup?: number; hs?: number };
/** hand matrix + cup matrix: `wrist` = world wrist, `dir` = where the fingers point (world), `grip` = the cup height (m at scale 1) at the hand's middle */
export const holdCup = ({ wrist, dir, up = [0, 1, 0], side, grip = 0.056, cup = CUP_S, hs = HS }: Hold) => {
  const U = new THREE.Vector3(...up).normalize(), X = new THREE.Vector3(...dir); X.addScaledVector(U, -X.dot(U)).normalize();
  const Z = U.clone().multiplyScalar(side > 0 ? -1 : 1), Y = new THREE.Vector3().crossVectors(Z, X);
  const hand = new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(hs), Y.clone().multiplyScalar(hs), Z.clone().multiplyScalar(hs)).setPosition(...wrist);
  const r = (0.0346 * cup) / hs;
  const c = new THREE.Vector3(CX, r + PALM, 0).applyMatrix4(hand).addScaledVector(U, -grip * cup);
  const face = Y.clone();                                                       // the sleeve's smiley looks out of the palm side
  const cupM = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(U, face), U, face).setPosition(c);
  return { hand, cup: cupM, pose: wrapPose(r) };
};
/** inverse: where the wrist must be so that the cup's bottom centre stands at `at` */
export const wristFor = (at: V3, h: Omit<Hold, "wrist">): V3 => { const o = holdCup({ ...h, wrist: [0, 0, 0] }).cup, p = new THREE.Vector3().setFromMatrixPosition(o); return [at[0] - p.x, at[1] - p.y, at[2] - p.z]; };
export const foreOf = (hand: THREE.Matrix4, elbow: THREE.Vector3, side: 1 | -1): V3 => { const v = elbow.clone().applyMatrix4(hand.clone().invert()).normalize(); return [v.x, v.y, v.z * (side > 0 ? -1 : 1)]; };
/** the hand (and the cup when `cup` is not false). open 0..1 = the fingers let go; elbow = world elbow (the forearm side of the wrist) */
export const HeldCup: React.FC<{ h: Hold; skin: string; elbow: THREE.Vector3; open?: number; showCup?: boolean; mark?: boolean; markY?: number; gain?: number; tint?: number; res?: number; line?: number; steam?: number }> = ({ h, skin, elbow, open = 0, showCup = true, mark, markY = 0, gain, tint, res = 0.002, line, steam }) => {
  const k = holdCup(h), pose = useMemo(() => mixPose(k.pose, HAND.open, open), [k.pose, open]);
  return (
    <>
      <HandC matrix={k.hand} pose={pose} side={h.side} skin={skin} fore={foreOf(k.hand, elbow, h.side)} res={res} gain={gain} tint={tint} line={line} />
      {showCup ? <Cup matrix={k.cup} scale={h.cup ?? CUP_S} mark={mark} rotY={markY} steam={steam} /> : null}
    </>
  );
};
