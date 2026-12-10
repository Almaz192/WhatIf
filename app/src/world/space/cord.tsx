// READY (agent A, 2026-12-10): What If 06 - the bright orange safety cord (harness D-ring -> winch / hatch).
// <SafetyCord from to via? slack? bend? t? radius? color? />: a tube along a smooth curve through from -> via... -> to,
// bowed sideways by `slack` (0 taut .. 1 loose) in the direction `bend` (world vector; default: away from the Earth +
// a little sideways), with a slow lazy wave in t (seconds). No gravity: it never hangs, it drifts in a loose arc.
// Thickness never drops under ~1.4 px on screen (far shots don't shimmer). cordPath() returns the same points, so a
// shot can check clearance from bodies and the hatch frame (route it with `via` points). Geometry is built during
// render (memo on rounded inputs), the old one is disposed.
import React, { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";

type V3 = [number, number, number];
export type CordProps = {
  from: V3 | THREE.Vector3; to: V3 | THREE.Vector3;
  via?: (V3 | THREE.Vector3)[];   // pass-through points (around a hatch frame, over a shoulder)
  slack?: number;                 // 0 taut .. 1 loose (default 0.35)
  bend?: V3;                      // direction of the bow (world), default [0.3, 1, 0.2]
  t?: number;                     // seconds: slow wave of the slack part
  radius?: number;                // m, default 0.008
  color?: string;                 // default orange "#ff6a1a"
  segments?: number;              // tube segments along (default 96)
};
const v3 = (p: V3 | THREE.Vector3) => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p));

/** the cord's centre line (world), n + 1 points */
export function cordPath(p: Omit<CordProps, "radius" | "color" | "segments">, n = 64): THREE.Vector3[] {
  const pts = [v3(p.from), ...(p.via ?? []).map(v3), v3(p.to)];
  const base = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
  const L = base.getLength();
  const slack = Math.max(0, p.slack ?? 0.35), t = p.t ?? 0;
  const chord = pts[pts.length - 1].clone().sub(pts[0]);
  const cd = chord.lengthSq() > 1e-8 ? chord.clone().normalize() : new THREE.Vector3(1, 0, 0);
  let bend = new THREE.Vector3(...(p.bend ?? [0.3, 1, 0.2]));
  bend.addScaledVector(cd, -bend.dot(cd));
  if (bend.lengthSq() < 1e-6) bend = new THREE.Vector3(0, 1, 0).addScaledVector(cd, -cd.y);
  bend.normalize();
  const side = new THREE.Vector3().crossVectors(cd, bend).normalize();
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, q = base.getPointAt(u), env = Math.sin(Math.PI * u);
    const bow = slack * L * 0.28 * env;
    const wave = slack * L * 0.07 * Math.sin(2 * Math.PI * u + 0.6) * Math.sin(t * 0.7 + 0.4) * env;
    const wave2 = slack * L * 0.04 * Math.sin(3 * Math.PI * u) * Math.cos(t * 0.5) * env;
    out.push(q.addScaledVector(bend, bow + wave2).addScaledVector(side, wave));
  }
  return out;
}

export const SafetyCord: React.FC<CordProps> = (p) => {
  const st = useContext(StageCtx);
  const pts = cordPath(p);
  let r = p.radius ?? 0.008;
  if (st) {   // keep >= ~1.4 px on screen at the nearest... the cord's middle distance (thin far lines shimmer)
    const mid = pts[pts.length >> 1], d = mid.distanceTo(new THREE.Vector3(...st.cam.pos));
    r = Math.max(r, (0.7 * d * Math.tan((st.cam.fov * Math.PI) / 360)) / 960);
  }
  const key = pts.map((v) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`).join(";") + `|${r.toFixed(5)}|${p.segments ?? 96}`;
  const prev = useRef<THREE.BufferGeometry | null>(null);
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    return new THREE.TubeGeometry(c, p.segments ?? 96, r, 10, false);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (prev.current && prev.current !== geo) prev.current.dispose();
  prev.current = geo;
  useEffect(() => () => { prev.current?.dispose(); }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ff6a1a", roughness: 0.55, metalness: 0, emissive: "#ff5a10", emissiveIntensity: 0.06 }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  mat.color.set(p.color ?? "#ff6a1a");
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};
