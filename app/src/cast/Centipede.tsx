// <Centipede>: a house centipede at the size "you" sees it (x350: a ~10 m body, "CENTIPEDE = BUS"), dark red-brown.
// Realistic-stylised: 15 dorsal plates, a head with compound eyes and forcipules (the venom fangs, kept closed and
// tidy - tense, never gory), two very long antennae that probe the air with a travelling wave, 15 pairs of long banded
// legs with a fast metachronal wave gait (feet planted on the ground by two-bone IK) and the last pair trailing like
// a second set of antennae. The body follows a ground path; `reveal` lets it come out of a crack segment by segment
// (each leg pair unfolds as its segment appears).
// Path space: the `path` points are on the ground (y = ground height); the head is at arc length `s` along it.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../engine";
import { V3, segGeo, segMatrix, knee, sweep, chitin, bandTex, poreBump } from "./bug";
import { geo, sblob } from "./toon";

export type CentipedeProps = {
  path?: V3[];              // ground polyline the body follows (default: straight along +z from the origin)
  s?: number;               // arc length of the head along the path, m (parts behind the path start extend straight back)
  t?: number;               // seconds
  speed?: number;           // m/s along the path (drives the gait; 0 = standing, legs idle); the caller advances `s`
  reveal?: number;          // body segments out of the crack, 0..15 (default 15); legs unfold pair by pair
  antennae?: number;        // probing amplitude 0..1.5 (default 1)
  position?: V3; rotationY?: number; scale?: number;
  layer?: number; shadows?: boolean;
};
export const CENTI = { segs: 15, segLen: 0.6, headLen: 0.62, bodyY: 0.72, length: 0.62 + 15 * 0.6 };
const D2R = Math.PI / 180;
const DUTY = 0.55;
const sph = () => geo("bug:sphere", () => new THREE.SphereGeometry(1, 28, 20));
const ease = (u: number) => u * u * (3 - 2 * u);
const cl01 = (x: number) => Math.min(1, Math.max(0, x));

/** a polyline sampled by arc length; outside [0, L] it continues straight along the end tangents */
function pathFn(pts: V3[]) {
  const P = pts.map((p) => new THREE.Vector3(...p));
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = cum[cum.length - 1];
  const at = (a: number) => {
    if (a <= 0) { const d = P[1].clone().sub(P[0]).normalize(); return { p: P[0].clone().addScaledVector(d, a), d }; }
    if (a >= L) { const n = P.length, d = P[n - 1].clone().sub(P[n - 2]).normalize(); return { p: P[n - 1].clone().addScaledVector(d, a - L), d }; }
    let i = 1; while (cum[i] < a) i++;
    const u = (a - cum[i - 1]) / (cum[i] - cum[i - 1]);
    return { p: P[i - 1].clone().lerp(P[i], u), d: P[i].clone().sub(P[i - 1]).normalize() };
  };
  return { at, L };
}

export const Centipede: React.FC<CentipedeProps> = (p) => {
  const layer = p.layer ?? NOINK, sh = p.shadows ?? true, t = p.t ?? 0, speed = p.speed ?? 0;
  const N = CENTI.segs, reveal = p.reveal ?? N, ant = p.antennae ?? 1;
  const M = useMemo(() => ({
    plate: chitin({ color: "#5a2216", rough: 0.46, coat: 0.4, sheen: 0.6, sheenColor: "#c58a5e", bump: 2.2, bumpMap: poreBump(11, 1.2) }),
    belly: chitin({ color: "#8c4c2e", rough: 0.5, coat: 0.3, sheen: 0.4, bump: 0.8 }),
    head: chitin({ color: "#4a1a10", rough: 0.34, coat: 0.65, sheen: 0.3, bump: 1.0 }),
    leg: chitin({ color: "#ffffff", map: bandTex("#4a1b11", "#b07848", 3, 5), rough: 0.45, coat: 0.4, sheen: 0.5, sheenColor: "#e0b080", bump: 0 }),
    whip: chitin({ color: "#ffffff", map: bandTex("#3e160e", "#a87040", 6, 6), rough: 0.45, coat: 0.4, sheen: 0.5, bump: 0 }),
    eye: new THREE.MeshPhysicalMaterial({ color: "#1a1210", roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    fang: chitin({ color: "#3a160c", rough: 0.25, coat: 0.85, sheen: 0.2, bump: 0 }),
  }), []);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);

  const path = useMemo(() => pathFn(p.path ?? [[0, 0, 0], [0, 0, 20]]), [JSON.stringify(p.path ?? null)]); // eslint-disable-line react-hooks/exhaustive-deps
  const sHead = p.s ?? CENTI.length;
  const f = speed > 0 ? Math.max(1.4, speed / 1.5) : 0;
  const stride = f > 0 ? Math.min(2.2, (speed * DUTY) / f) : 0;

  const out: React.ReactNode[] = [];
  const mm = (k: string, g: THREE.BufferGeometry, mat: THREE.Material, matrix: THREE.Matrix4) =>
    <mesh key={k} geometry={g} material={mat} matrixAutoUpdate={false} matrix={matrix} castShadow={sh} receiveShadow={sh} layers={layer} />;
  /** frame of a body point at arc distance `back` behind the head: position (body height) and yaw */
  const frame = (back: number) => {
    const a = sHead - back, q = path.at(a), q2 = path.at(a + 0.3), q1 = path.at(a - 0.3);
    const d = q2.p.clone().sub(q1.p); d.y = 0; d.normalize();
    const wav = speed > 0 ? 0.035 * Math.sin(back * 2.1 - t * 9) : 0.01 * Math.sin(back * 1.3 + t);
    return { pos: q.p.clone().add(new THREE.Vector3(0, CENTI.bodyY + wav, 0)), ground: q.p.y, yaw: Math.atan2(d.x, d.z) };
  };
  const toWorld = (fr: ReturnType<typeof frame>, v: THREE.Vector3) => v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), fr.yaw).add(fr.pos);

  // ---------------- head
  if (reveal > 0) {
    const fr = frame(CENTI.headLen * 0.5);
    const g = <group key="head" position={fr.pos} rotation={[0, fr.yaw, 0]}>
      <mesh geometry={sblob(0.32, 0.2, 0.32, 2.4, 0.05, 3, 32)} material={M.head} position={[0, 0.0, 0.0]} castShadow={sh} receiveShadow={sh} layers={layer} />
      {[1, -1].map((s) => <mesh key={`e${s}`} geometry={sph()} material={M.eye} position={[s * 0.25, 0.07, 0.08]} rotation={[0, s * 0.5, 0]} scale={[0.085, 0.1, 0.14]} castShadow={sh} layers={layer} />)}
      {[1, -1].map((s) => <mesh key={`f${s}`} geometry={sweep(`centi:fang${s}`, [[s * 0.2, -0.14, 0.12], [s * 0.26, -0.18, 0.36], [s * 0.16, -0.2, 0.56], [s * 0.03, -0.18, 0.64]], 0.07, 0.008, 0.8, 24, 10)} material={M.fang} castShadow={sh} layers={layer} />)}
    </group>;
    out.push(g);
    // antennae: two long whips probing the air, a travelling wave along them
    for (const s of [1, -1] as const) {
      let a = toWorld(fr, new THREE.Vector3(s * 0.12, 0.2, 0.32));
      const dir = new THREE.Vector3(s * 0.28, 0.42, 1).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), fr.yaw);
      const n = 30, segL = 9 / n;
      for (let i = 0; i < n; i++) {
        const u = i / n, w = ant * (0.09 + 0.05 * u);
        const turnY = w * Math.sin(t * 2.6 - u * 7 + s * 1.3), turnX = w * 0.8 * Math.sin(t * 1.9 - u * 5.5 + s * 2.1) + 0.035;
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), turnY * 0.35);
        const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
        dir.applyAxisAngle(right, -turnX * 0.3 - (u > 0.3 ? 0.012 : 0)).normalize();
        const b = a.clone().addScaledVector(dir, segL);
        if (b.y < 0.05 + frame(0).ground) { b.y = 0.05 + frame(0).ground; dir.y = Math.max(0, dir.y); }
        out.push(mm(`an${s}${i}`, segGeo(0.9), M.whip, segMatrix(a, b, 0.045 * (1 - u * 0.85))));
        a = b;
      }
    }
  }

  // ---------------- body segments + legs
  for (let i = 0; i < N; i++) {
    const e = cl01(reveal - i);
    if (e <= 0) continue;
    const back = CENTI.headLen + (i + 0.5) * CENTI.segLen;
    const fr = frame(back);
    const k = i / (N - 1);
    const w = 0.4 - 0.06 * Math.abs(k - 0.35) - 0.12 * Math.max(0, k - 0.8) * 4;
    out.push(<group key={`seg${i}`} position={fr.pos} rotation={[0, fr.yaw, 0]}>
      <mesh geometry={sblob(w, 0.19, 0.36, 2.6, 0.05, 20 + i, 24)} material={M.plate} position={[0, 0.06, 0]} rotation={[0.08, 0, 0]} castShadow={sh} receiveShadow={sh} layers={layer} />
      <mesh geometry={sblob(w * 0.85, 0.13, 0.3, 2.2, 0.04, 40 + i, 20)} material={M.belly} position={[0, -0.05, 0]} castShadow={sh} receiveShadow={sh} layers={layer} />
    </group>);
    // legs (the last pair trails behind like antennae)
    const unfold = ease(cl01((reveal - i - 0.25) / 0.75));
    for (const s of [1, -1] as const) {
      const hip = toWorld(fr, new THREE.Vector3(s * (w - 0.04), -0.06, 0));
      if (i === N - 1) {
        let a = hip.clone();
        const dir = new THREE.Vector3(s * 0.45, 0.35, -1).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), fr.yaw);
        for (let j = 0; j < 12; j++) {
          dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.03 * Math.sin(t * 2 + j * 0.5) * s).normalize();
          dir.y -= 0.035; dir.normalize();
          const b = a.clone().addScaledVector(dir, 0.55 * (0.3 + 0.7 * unfold));
          out.push(mm(`tr${s}${j}`, segGeo(0.88), M.whip, segMatrix(a, b, 0.05 * (1 - j / 13))));
          a = b;
        }
        continue;
      }
      const Lf = 1.25 + 0.8 * k, Lt = 1.6 + 1.0 * k, La = 1.2 + 1.4 * k;
      const ph = f > 0 ? (((f * t - i * 0.065 + (s < 0 ? 0.5 : 0)) % 1) + 1) % 1 : 0;
      let dz = 0, dy = 0;
      if (f > 0) {
        if (ph < DUTY) dz = stride * (0.5 - ph / DUTY);
        else { const u = ease((ph - DUTY) / (1 - DUTY)); dz = stride * (-0.5 + u); dy = 0.45 * Math.sin(Math.PI * u); }
      } else dz = 0.08 * Math.sin(t * 0.7 + i);
      // the ankle sits ~0.45 m above the ground, far enough out that the leg is only gently bent (long, splayed legs)
      const za = 1.0 - 2.6 * k + 0.25 * Math.sin(i * 2.3) + dz;
      const ya = 0.45 + dy, dyy = ya - CENTI.bodyY + 0.06, r = 0.86 * (Lf + Lt);
      const xa = w + Math.sqrt(Math.max(0.04, r * r - dyy * dyy - za * za));
      const ankleL = new THREE.Vector3(s * xa, ya - CENTI.bodyY, za);
      const footL = ankleL.clone().add(new THREE.Vector3(s * La * 0.9, -ya, 0.1 * za));
      const foldL = new THREE.Vector3(s * (w + 0.55), -0.45, za * 0.2 - 0.4);
      const fL = foldL.clone().lerp(footL, unfold), aL = foldL.clone().add(new THREE.Vector3(-s * 0.1, 0.12, 0.15)).lerp(ankleL, unfold);
      const foot = toWorld(fr, fL), ankle = toWorld(fr, aL);
      foot.y = Math.max(foot.y, fr.ground + 0.01 + dy * unfold);
      const outward = foot.clone().sub(hip); outward.y = 0; outward.normalize();
      const up = new THREE.Vector3(0, 1, 0).addScaledVector(outward, 0.25).normalize();
      const fk = 0.3 + 0.7 * unfold;                     // folded legs are tucked short against the body
      const kn = knee(hip, ankle, Lf * fk, Lt * fk, up);
      const kk = `${i}${s}`;
      out.push(mm(`fe${kk}`, segGeo(0.7), M.leg, segMatrix(hip, kn, 0.05)));
      out.push(mm(`ti${kk}`, segGeo(0.6), M.leg, segMatrix(kn, ankle, 0.036)));
      out.push(mm(`ta${kk}`, segGeo(0.4), M.whip, segMatrix(ankle, foot, 0.022)));
      out.push(<mesh key={`kb${kk}`} geometry={sph()} material={M.leg} position={kn} scale={0.048} castShadow={sh} layers={layer} />);
    }
  }
  return <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={p.scale ?? 1}>{out}</group>;
};
