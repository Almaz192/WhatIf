// <Ant>: a black garden ant at the size "you" sees it (x350: ~1.9 m long, as long as you are tall). Realistic-
// stylised macro: satin chitin with pores, a clear-coat sheen, a fine-hair sheen; head with elbowed, clubbed antennae,
// toothed mandibles and compound eyes; mesosoma, petiole node, banded gaster; six legs with a tripod-gait walk cycle
// (feet planted while the body moves, procedural two-bone IK). All poses are computed during render.
// Ant space: origin on the ground under the waist, +z forward, +y up.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../engine";
import { V3, segGeo, segMatrix, knee, chitin, bandTex, poreBump } from "./bug";
import { geo, smoothNormals } from "./toon";

export type AntProps = {
  position?: V3; rotationY?: number; scale?: number;
  t?: number;               // seconds
  speed?: number;           // m/s forward (0 = standing still, legs idle); the caller moves `position` at this speed
  antennae?: number;        // probing amplitude 0..1 (default 1)
  jaws?: number;            // mandibles open 0..1 (default 0.3)
  headTurn?: number;        // degrees, + = toward the ant's left
  sniff?: V3;               // a WORLD point to sniff: the head turns to it, both antennae reach and tap it (v2)
  layer?: number;           // default NOINK
  shadows?: boolean;
};
/** ant length in metres at scale 1 */
export const ANT_LEN = 1.9;
const D2R = Math.PI / 180;
const S = 0.42;              // stride (foot travel during stance), m
const DUTY = 0.5;

const sph = () => geo("bug:sphere", () => new THREE.SphereGeometry(1, 28, 20));
// legs: hip (ant space), rest foot, femur / tibia / tarsus lengths, tripod group
const LEGS: { hip: V3; foot: V3; L: [number, number, number]; grp: 0 | 1 }[] = [
  { hip: [0.08, 0.43, 0.2], foot: [0.48, 0, 0.78], L: [0.4, 0.44, 0.3], grp: 0 },
  { hip: [0.09, 0.42, 0.05], foot: [0.64, 0, 0.06], L: [0.45, 0.5, 0.32], grp: 1 },
  { hip: [0.09, 0.42, -0.08], foot: [0.52, 0, -0.74], L: [0.5, 0.56, 0.36], grp: 0 },
];
const ease = (u: number) => u * u * (3 - 2 * u);

/** where foot i (side s) is this frame, ant space */
function footAt(i: number, s: 1 | -1, t: number, speed: number) {
  const L = LEGS[i], grp = (L.grp + (s < 0 ? 1 : 0)) % 2;
  const f = speed > 0 ? (DUTY * speed) / S : 0;
  const ph = (((f * t + grp * 0.5 + i * 0.03) % 1) + 1) % 1;
  let dz = 0, dy = 0;
  if (f > 0) {
    if (ph < DUTY) dz = S * (0.5 - ph / DUTY);
    else { const u = ease((ph - DUTY) / (1 - DUTY)); dz = S * (-0.5 + u); dy = 0.13 * Math.sin(Math.PI * u); }
  }
  return new THREE.Vector3(s * L.foot[0], L.foot[1] + dy, L.foot[2] + dz);
}

export const Ant: React.FC<AntProps> = (p) => {
  const t = p.t ?? 0, speed = p.speed ?? 0, layer = p.layer ?? NOINK, sh = p.shadows ?? true;
  const M = useMemo(() => ({
    body: chitin({ color: "#1a110d", rough: 0.5, coat: 0.3, sheen: 0.8, sheenColor: "#a8865e", bump: 1.6 }),
    thorax: chitin({ color: "#2b1912", rough: 0.52, coat: 0.3, sheen: 0.7, bump: 1.8, bumpMap: poreBump(3, 1.4) }),
    gaster: chitin({ color: "#1a120e", map: bandTex("#1c130f", "#4a3424", 5, 2), rough: 0.46, coat: 0.38, sheen: 0.9, sheenColor: "#c9a57a", bump: 1.2 }),
    leg: chitin({ color: "#2e1c13", rough: 0.55, coat: 0.25, sheen: 0.8, sheenColor: "#b89060", bump: 0 }),
    eye: new THREE.MeshPhysicalMaterial({ color: "#0c0a09", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }),
    jaw: chitin({ color: "#4a2a18", rough: 0.32, coat: 0.7, sheen: 0.3, bump: 0 }),
  }), []);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);

  const bob = speed > 0 ? 0.012 * Math.sin(2 * Math.PI * ((2 * DUTY * speed) / S) * t) : 0.006 * Math.sin(t * 1.7);
  const m = (k: string, g: THREE.BufferGeometry, mat: THREE.Material, pos?: V3, rot?: V3, scale?: V3) =>
    <mesh key={k} geometry={g} material={mat} position={pos} rotation={rot} scale={scale} castShadow={sh} receiveShadow={sh} layers={layer} />;
  const mm = (k: string, g: THREE.BufferGeometry, mat: THREE.Material, matrix: THREE.Matrix4) =>
    <mesh key={k} geometry={g} material={mat} matrixAutoUpdate={false} matrix={matrix} castShadow={sh} receiveShadow={sh} layers={layer} />;

  // ---------------- legs (computed in ant space; body bob applied to hips)
  const legs: React.ReactNode[] = [];
  for (let i = 0; i < 3; i++) for (const s of [1, -1] as const) {
    const L = LEGS[i];
    const hip = new THREE.Vector3(s * L.hip[0], L.hip[1] + bob, L.hip[2]);
    const foot = footAt(i, s, t, speed);
    const inward = new THREE.Vector3(-s, 0, -Math.sign(L.foot[2]) * 0.3).normalize();
    const ankle = foot.clone().add(new THREE.Vector3(0, 0.06, 0)).addScaledVector(inward, L.L[2] * 0.85);
    const up = new THREE.Vector3(s * 0.35, 1, 0).normalize();
    const kn = knee(hip, ankle, L.L[0], L.L[1], up);
    const mid = ankle.clone().lerp(foot, 0.55).add(new THREE.Vector3(0, 0.035, 0));
    const k = `${i}${s}`;
    legs.push(mm(`cx${k}`, segGeo(0.8), M.leg, segMatrix(hip, hip.clone().lerp(kn, 0.22), 0.05)));
    legs.push(mm(`fe${k}`, segGeo(0.6), M.leg, segMatrix(hip, kn, 0.046)));
    legs.push(mm(`ti${k}`, segGeo(0.62), M.leg, segMatrix(kn, ankle, 0.03)));
    legs.push(mm(`ta${k}`, segGeo(0.75), M.leg, segMatrix(ankle, mid, 0.016)));
    legs.push(mm(`tb${k}`, segGeo(0.6), M.leg, segMatrix(mid, foot, 0.012)));
    legs.push(m(`kn${k}`, sph(), M.leg, kn.toArray() as V3, undefined, [0.03, 0.03, 0.03]));
  }

  // ---------------- head: antennae probe, mandibles open / close; sniff: turn to a world point and tap it
  const ant = p.antennae ?? 1, jaws = p.jaws ?? 0.3;
  const HEAD_AT = new THREE.Vector3(0, 0.6 + bob, 0.52);
  let hp = (p.headTurn ?? 0) * D2R + 0.06 * Math.sin(t * 0.9) * ant, hpitch = 0.38;
  let sniffL: THREE.Vector3 | null = null;            // the sniff target in head space
  if (p.sniff) {
    const root = new THREE.Matrix4().compose(new THREE.Vector3(...(p.position ?? [0, 0, 0])), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (p.rotationY ?? 0) * D2R), new THREE.Vector3().setScalar(p.scale ?? 1));
    const tA = new THREE.Vector3(...p.sniff).applyMatrix4(root.clone().invert()).sub(HEAD_AT);
    hp = THREE.MathUtils.clamp(Math.atan2(tA.x, tA.z), -0.7, 0.7) + 0.05 * Math.sin(t * 2.2);
    hpitch = THREE.MathUtils.clamp(0.38 - Math.atan2(tA.y, Math.hypot(tA.x, tA.z)) * 0.6, -0.1, 0.8);
    sniffL = tA.applyEuler(new THREE.Euler(-hpitch, 0, 0)).applyEuler(new THREE.Euler(0, -hp, 0));   // undo Rx(pitch) Ry(yaw)
  }
  const head: React.ReactNode[] = [
    m("head", sph(), M.body, [0, 0, 0], undefined, [0.21, 0.19, 0.22]),
    m("headTop", sph(), M.body, [0, 0.05, -0.06], undefined, [0.2, 0.15, 0.16]),
    m("clyp", sph(), M.body, [0, -0.05, 0.16], undefined, [0.11, 0.06, 0.08]),
  ];
  for (const s of [1, -1] as const) {
    head.push(m(`eye${s}`, sph(), M.eye, [s * 0.175, 0.04, 0.04], [0, s * 0.3, 0], [0.045, 0.07, 0.075]));
    // mandible: toothed blade, hinged at the front corner of the head
    const open = (8 + 30 * jaws) * D2R;
    head.push(<group key={`md${s}`} position={[s * 0.08, -0.1, 0.16]} rotation={[-0.15, s * open, 0]} scale={[0.72, 0.72, 0.72]}>
      {m("blade", jawGeo(s), M.jaw)}
    </group>);
    // antenna: scape up / forward / out from the socket, then an 11-bead funiculus ending in a club
    const sw = Math.sin(t * 2.3 + s * 1.4) * ant, sw2 = Math.sin(t * 3.1 + s * 0.7) * ant;
    const sock = new THREE.Vector3(s * 0.07, 0.07, 0.16);
    const sd = new THREE.Vector3(s * (0.75 + 0.12 * sw), 0.55 + 0.1 * sw2, 0.45).normalize();
    if (sniffL) sd.set(s * 0.35, 0.55, 0.75).normalize();
    const sTip = sock.clone().addScaledVector(sd, 0.42);
    head.push(mm(`sc${s}`, segGeo(0.75), M.leg, segMatrix(sock, sTip, 0.022)));
    let a = sTip.clone();
    const dir = new THREE.Vector3(s * (0.1 + 0.15 * sw), -0.35 + 0.25 * sw2, 1).normalize();
    let bend = 0.06 + 0.05 * sw2;
    if (sniffL) {   // aim the funiculus at the target (the two tips land a little apart), tapping it
      const aim = sniffL.clone().add(new THREE.Vector3(s * 0.05, 0.03 * Math.sin(t * 9 + s * 1.7), 0)).sub(sTip).normalize();
      dir.copy(aim).applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.18 + 0.12 * Math.sin(t * 9 + s * 1.7)).normalize();
      bend = 0.035;
    }
    for (let b = 0; b < 11; b++) {
      const len = b < 8 ? 0.042 : 0.055, r = b < 8 ? 0.014 + b * 0.0008 : 0.022 + (b - 8) * 0.002;
      dir.applyAxisAngle(new THREE.Vector3(1, 0, 0), bend * (b < 3 ? 1.6 : 1)).normalize();
      const nb = a.clone().addScaledVector(dir, len);
      head.push(mm(`fu${s}${b}`, segGeo(0.85), M.leg, segMatrix(a, nb, r)));
      a = nb;
    }
  }

  return (
    <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={p.scale ?? 1}>
      {legs}
      <group position={[0, bob, 0]}>
        {/* mesosoma: pronotum, mesonotum, propodeum */}
        {m("pro", sph(), M.thorax, [0, 0.56, 0.2], [0.15, 0, 0], [0.13, 0.12, 0.17])}
        {m("meso", sph(), M.thorax, [0, 0.53, 0.04], [0.05, 0, 0], [0.11, 0.11, 0.14])}
        {m("prop", sph(), M.thorax, [0, 0.49, -0.1], [-0.3, 0, 0], [0.1, 0.1, 0.1])}
        {m("neck", sph(), M.thorax, [0, 0.58, 0.36], undefined, [0.06, 0.06, 0.08])}
        {/* petiole node + gaster */}
        {m("pet", sph(), M.thorax, [0, 0.5, -0.21], [0.2, 0, 0], [0.05, 0.11, 0.05])}
        <mesh geometry={sph()} material={M.gaster} position={[0, 0.5, -0.63]} rotation={[Math.PI / 2 + 0.22, 0, 0]} scale={[0.3, 0.42, 0.27]} castShadow={sh} receiveShadow={sh} layers={layer} />
        {/* head */}
        <group position={[0, 0.6, 0.52]} rotation={[hpitch, hp, 0]}>{head}</group>
      </group>
    </group>
  );
};

/** a mandible blade (side s): flat, curved inward, with teeth on the inner edge; hinge at the origin, +z forward */
const jawGeo = (s: 1 | -1) => geo(`ant:jaw${s}`, () => {
  const sh = new THREE.Shape();
  const P: [number, number][] = [[0.035, 0], [0.04, 0.09], [0.0, 0.19], [-0.06, 0.24], [-0.085, 0.232]];
  // inner edge back to the hinge with 5 teeth
  const inner: [number, number][] = [];
  for (let k = 0; k <= 10; k++) { const u = k / 10, x = -0.085 + u * 0.075, y = 0.232 - u * 0.215; inner.push([x + (k % 2 ? -0.016 : 0), y + (k % 2 ? 0.006 : 0)]); }
  const pts = [...P, ...inner];
  sh.moveTo(pts[0][0] * s, pts[0][1]);
  for (const [x, y] of pts.slice(1)) sh.lineTo(x * s, y);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -0.015);
  g.rotateX(Math.PI / 2);          // shape plane (x, y) -> (x, z): blade lies flat, pointing +z
  g.computeVertexNormals();
  return smoothNormals(g);         // no zero normals on degenerate tooth triangles
});
