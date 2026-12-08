// What If 02 "Invisible", segment 4 (Area 51, agent D): blaster bolts for the chase.
//   <BoltsFX>  each bolt is a glowing magenta streak (outer glow + hot core + a head halo) flying from the emitter to
//              its hit point; a muzzle flash at the emitter; at the hit a white-pink flash, a spray of sparks falling
//              under gravity, a scorch mark with a fading ember. Two point lights (the newest bolt's head and the
//              newest impact) are always mounted (intensity 0 when idle) so the light count never changes.
// Pure function of the frame: everything is placed from the bolt list on every render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { glowMat, haloTex } from "./area51";
import { mesh, noInk, rng } from "../util";

export type V3 = [number, number, number];
export type BoltFx = { f0: number; from: V3; to: V3; n: V3; fHit: number };
const SPARKS = 12, MAXB = 3, LEN = 0.75, G = 9.8 / 900;

const v3 = (a: V3) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);
/** per-bolt spark seeds: direction (hemisphere round the wall normal, biased along the bolt's reflection), speed, life */
function sparkSeeds(b: BoltFx, k: number) {
  const r = rng(301 + k * 17), n = v3(b.n), d = v3(b.to).sub(v3(b.from)).normalize();
  const refl = d.clone().sub(n.clone().multiplyScalar(2 * d.dot(n))).normalize();
  return Array.from({ length: SPARKS }, () => {
    const rnd = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2);
    const dir = n.clone().multiplyScalar(0.7).add(refl.clone().multiplyScalar(0.6)).add(rnd.multiplyScalar(0.75)).normalize();
    if (dir.dot(n) < 0.08) dir.addScaledVector(n, 0.3).normalize();
    return { v: dir.multiplyScalar(0.05 + r() * 0.09), life: 6 + r() * 7, w: 0.7 + r() * 0.6 };
  });
}

export const BoltsFX: React.FC<{ f: number; bolts: BoltFx[]; color?: string }> = ({ f, bolts, color = "#ff4fd8" }) => {
  const R = useMemo(() => {
    const cap = new THREE.CapsuleGeometry(1, 1, 4, 10);          // along y, radius 1, straight part 1
    const outerM = glowMat(color, 2.4), coreM = glowMat("#fff0fb", 3.2);
    const streaks = Array.from({ length: MAXB }, () => {
      const o = noInk(mesh(cap, outerM, [false, false])), c = noInk(mesh(cap, coreM, [false, false]));
      o.renderOrder = 6; c.renderOrder = 7; return { o, c };
    });
    const spr = (c: string) => { const m = new THREE.SpriteMaterial({ map: haloTex(), color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }); const s = noInk(new THREE.Sprite(m)); s.renderOrder = 8; return s; };
    const heads = Array.from({ length: MAXB }, () => spr(color));
    const muzzles = Array.from({ length: 2 }, () => spr(color));
    const flashes = Array.from({ length: MAXB }, () => spr("#ffd6f6"));
    const embers = bolts.map(() => spr("#ff7a3a"));
    const scorchM = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false });
    const scorches = bolts.map((b) => {
      const m = noInk(mesh(new THREE.CircleGeometry(0.1, 20), scorchM, [false, false]));
      m.position.copy(v3(b.to).addScaledVector(v3(b.n), 0.004)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v3(b.n)); m.renderOrder = 5;
      return m;
    });
    const sparkM = glowMat("#ffc6f2", 3.0);
    const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sparkM, SPARKS * MAXB); sparks.frustumCulled = false; noInk(sparks); sparks.renderOrder = 8;
    const seeds = bolts.map((b, k) => sparkSeeds(b, k));
    const boltL = new THREE.PointLight(color, 0, 5, 1.5), hitL = new THREE.PointLight("#ff9ae8", 0, 5, 1.5);
    return { streaks, heads, muzzles, flashes, embers, scorches, sparks, seeds, boltL, hitL };
  }, [bolts, color]);

  // ---------------- streaks in flight (the newest MAXB), muzzle flashes
  const live = bolts.map((b, k) => ({ b, k })).filter(({ b }) => f >= b.f0 && f < b.fHit + 0.999);
  R.streaks.forEach((s, j) => { s.o.visible = s.c.visible = false; R.heads[j].visible = false; });
  R.muzzles.forEach((m) => (m.visible = false));
  let lightAt: THREE.Vector3 | null = null;
  live.slice(-MAXB).forEach(({ b }, j) => {
    const A = v3(b.from), B = v3(b.to), d = B.clone().sub(A), L = d.length(); d.normalize();
    const head = Math.min(L, (f - b.f0 + 1) * 0.95), tail = Math.max(0, head - LEN);
    const mid = A.clone().addScaledVector(d, (head + tail) / 2), len = Math.max(0.02, head - tail);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
    const { o, c } = R.streaks[j];
    o.position.copy(mid); o.quaternion.copy(q); o.scale.set(0.034, len, 0.034); o.visible = true;
    c.position.copy(mid); c.quaternion.copy(q); c.scale.set(0.013, len, 0.013); c.visible = true;
    const h = R.heads[j]; h.position.copy(A.clone().addScaledVector(d, head)); h.scale.setScalar(0.42); h.visible = true;
    lightAt = h.position.clone();
  });
  bolts.forEach((b) => {
    const a = f - b.f0;
    if (a < 0 || a > 3) return;
    const m = R.muzzles.find((x) => !x.visible); if (!m) return;
    m.position.copy(v3(b.from)); m.scale.setScalar(0.5 * (1 - a / 4) + 0.1); m.visible = true;
    (m.material as THREE.SpriteMaterial).opacity = 1 - a / 4;
  });
  if (lightAt) { R.boltL.position.copy(lightAt); R.boltL.intensity = 5; } else R.boltL.intensity = 0;

  // ---------------- impacts: flash, sparks, scorch + ember
  const m4 = new THREE.Matrix4(), hits = bolts.map((b, k) => ({ b, k })).filter(({ b }) => f >= b.fHit && f < b.fHit + 16).slice(-MAXB);
  R.flashes.forEach((x) => (x.visible = false));
  let si = 0, hitK = 0, hitP: THREE.Vector3 | null = null;
  hits.forEach(({ b, k }, j) => {
    const tau = f - b.fHit, P = v3(b.to);
    const fl = R.flashes[j];
    if (tau < 5) { fl.position.copy(P.clone().addScaledVector(v3(b.n), 0.05)); fl.scale.setScalar(0.9 * (1 - tau / 6) + 0.2); (fl.material as THREE.SpriteMaterial).opacity = 1 - tau / 5; fl.visible = true; }
    if (tau < 6) { hitK = Math.max(hitK, 1 - tau / 6); hitP = P; }
    for (const s of R.seeds[k]) {
      if (tau > s.life) { m4.makeScale(0, 0, 0); R.sparks.setMatrixAt(si++, m4); continue; }
      const vel = s.v.clone().add(new THREE.Vector3(0, -G * tau, 0));
      const pos = P.clone().addScaledVector(s.v, tau).add(new THREE.Vector3(0, -0.5 * G * tau * tau, 0));
      const fade = 1 - tau / s.life, len = 0.02 + vel.length() * 0.45;
      m4.compose(pos, new THREE.Quaternion().setFromUnitVectors(UP, vel.clone().normalize()), new THREE.Vector3(0.008 * s.w * fade + 0.002, len, 0.008 * s.w * fade + 0.002));
      R.sparks.setMatrixAt(si++, m4);
    }
  });
  for (; si < SPARKS * MAXB; si++) { m4.makeScale(0, 0, 0); R.sparks.setMatrixAt(si, m4); }
  R.sparks.instanceMatrix.needsUpdate = true;
  if (hitP) { R.hitL.position.copy(hitP).addScaledVector(v3(hits[hits.length - 1].b.n), 0.3); R.hitL.intensity = 9 * hitK; } else R.hitL.intensity = 0;
  bolts.forEach((b, k) => {
    const tau = f - b.fHit, sc = R.scorches[k], em = R.embers[k];
    sc.visible = tau >= 0;
    em.visible = tau >= 0 && tau < 30;
    if (em.visible) { em.position.copy(v3(b.to).addScaledVector(v3(b.n), 0.02)); em.scale.setScalar(0.22); (em.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - tau / 30) * 0.9; }
  });

  return (
    <>
      {R.streaks.map((s, j) => <React.Fragment key={j}><primitive object={s.o} dispose={null} /><primitive object={s.c} dispose={null} /></React.Fragment>)}
      {[...R.heads, ...R.muzzles, ...R.flashes, ...R.embers, ...R.scorches].map((o, j) => <primitive key={`x${j}`} object={o} dispose={null} />)}
      <primitive object={R.sparks} dispose={null} />
      <primitive object={R.boltL} dispose={null} />
      <primitive object={R.hitL} dispose={null} />
    </>
  );
};
