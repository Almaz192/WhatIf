// <Antlion>: the antlion larva's head and jaws at the size "you" sees them (x350: head ~0.85 m wide, sickle jaws
// ~1.3 m) - two curved, toothed mandibles that rise out of the sand at the bottom of the crater and snap open / shut.
// Realistic-stylised: mottled sand-coloured head with bristles and eye tubercles, glossy jaws darkening to the tips.
// Family-friendly: tense, never gory. Antlion space: origin = where the head breaks the sand surface, +y up, the jaws
// open toward +z (the side facing "you").
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../engine";
import { V3, sweep, chitin, mottleTex, canvasTex, poreBump, rand } from "./bug";
import { geo } from "./toon";

export type AntlionProps = {
  position?: V3; rotationY?: number; scale?: number;
  rise?: number;        // 0 = hidden under the sand, 1 = jaws fully up (head just under the surface)
  open?: number;        // 0 = jaws shut (tips crossed), 1 = wide open
  pitch?: number;       // how far the jaws point up, degrees from horizontal (default 58)
  t?: number;           // seconds: a small restless twitch of the jaws
  layer?: number; shadows?: boolean;
};
const D2R = Math.PI / 180;
const sph = () => geo("bug:sphere", () => new THREE.SphereGeometry(1, 28, 20));
const cone = () => geo("bug:cone", () => { const g = new THREE.ConeGeometry(1, 1, 8); g.translate(0, 0.5, 0); return g; });

/** mandible path (side s = +1 left): hinge at the origin, a sickle curving forward then inward */
const JAW: V3[] = [[0, 0, 0], [0.1, 0.015, 0.36], [0.06, 0.035, 0.74], [-0.1, 0.05, 1.02], [-0.3, 0.06, 1.14]];
const jawGeo = (s: 1 | -1) => sweep(`antlion:jaw${s}`, JAW.map(([x, y, z]) => [x * s, y, z] as V3), 0.075, 0.006, 0.62, 48, 12, (u) => 1 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 1.6)));
/** teeth along the inner edge: [u along the jaw, length] */
const TEETH: [number, number][] = [[0.28, 0.2], [0.48, 0.26], [0.66, 0.17]];

export const Antlion: React.FC<AntlionProps> = (p) => {
  const layer = p.layer ?? NOINK, sh = p.shadows ?? true, t = p.t ?? 0;
  const M = useMemo(() => {
    const jawMap = canvasTex("antlion:jawGrad", 256, (g, n) => {
      const gr = g.createLinearGradient(0, n, 0, 0);   // canvas bottom = v 0 (base)
      gr.addColorStop(0, "#8b6a48"); gr.addColorStop(0.45, "#6a4228"); gr.addColorStop(0.8, "#3b1d10"); gr.addColorStop(1, "#1d0e08");
      g.fillStyle = gr; g.fillRect(0, 0, n, n);
      const r = rand(4);
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(30,15,8,${r() * 0.25})`; g.fillRect(r() * n, r() * n * 0.6 + n * 0.4, 3 + r() * 10, 2); }
    });
    return {
      head: chitin({ color: "#ffffff", map: mottleTex("#9a8262", "#5e4a34", "#c2ab86", 3), rough: 0.62, coat: 0.25, sheen: 0.9, sheenColor: "#d8c39a", bump: 2.0, bumpMap: poreBump(5, 1.6) }),
      jaw: chitin({ color: "#ffffff", map: jawMap, rough: 0.3, coat: 0.8, sheen: 0.2, bump: 0 }),
      eye: new THREE.MeshPhysicalMaterial({ color: "#100c0a", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }),
      hair: new THREE.MeshStandardMaterial({ color: "#6d5a44", roughness: 0.7 }),
    };
  }, []);
  useEffect(() => () => Object.values(M).forEach((m) => m.dispose()), [M]);

  // bristles: fixed instance matrices (created once)
  const bristles = useMemo(() => {
    const r = rand(17), n = 70, im = new THREE.InstancedMesh(cone(), M.hair, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, rr = 0.75 + r() * 0.3;
      const x = Math.cos(a) * 0.42 * rr, z = Math.sin(a) * 0.36 * rr + 0.02, y = 0.08 + r() * 0.06;
      o.position.set(x, y, z);
      const out = new THREE.Vector3(x, 0.9 + r() * 0.6, z).normalize();
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
      const L = 0.08 + r() * 0.12;
      o.scale.set(0.006 + r() * 0.004, L, 0.006 + r() * 0.004);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true;
    return im;
  }, [M]);
  bristles.layers.set(layer);
  useEffect(() => () => { bristles.dispose(); }, [bristles]);

  const rise = Math.min(1, Math.max(0, p.rise ?? 1)), open = Math.min(1, Math.max(0, p.open ?? 0.8));
  const pitch = (p.pitch ?? 58) * D2R;
  const y = -1.9 + 1.86 * (1 - (1 - rise) ** 2);
  const twitch = 0.04 * Math.sin(t * 5.3) * Math.sin(t * 1.7);
  const m = (k: string, g: THREE.BufferGeometry, mat: THREE.Material, pos?: V3, rot?: V3, scale?: V3) =>
    <mesh key={k} geometry={g} material={mat} position={pos} rotation={rot} scale={scale} castShadow={sh} receiveShadow={sh} layers={layer} />;

  const jaws = ([1, -1] as const).map((s) => {
    const yaw = s * (-0.1 + 0.42 * open + twitch);      // closed: tips cross; open: swing out
    const curve = new THREE.CatmullRomCurve3(JAW.map(([x, yy, z]) => new THREE.Vector3(x * s, yy, z)));
    const teeth = TEETH.map(([u, L], i) => {
      const P = curve.getPointAt(u), T = curve.getTangentAt(u);
      const inward = new THREE.Vector3(-s, 0, 0).addScaledVector(T, 0.35).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), inward);
      const e = new THREE.Euler().setFromQuaternion(q);
      return m(`tooth${i}`, cone(), M.jaw, [P.x - s * 0.03, P.y, P.z], [e.x, e.y, e.z], [0.04 - i * 0.005, L, 0.03]);
    });
    return <group key={`jaw${s}`} position={[s * 0.27, 0.02, 0.26]} rotation={[0, yaw, 0]}>{m("jaw", jawGeo(s), M.jaw)}{teeth}</group>;
  });
  return (
    <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={p.scale ?? 1}>
      <group position={[0, y, 0]} rotation={[-pitch, 0, 0]}>
        {m("head", sph(), M.head, [0, 0, 0], undefined, [0.44, 0.16, 0.38])}
        {m("brow", sph(), M.head, [0, 0.06, 0.12], undefined, [0.36, 0.1, 0.26])}
        {m("snout", sph(), M.head, [0, 0.0, 0.3], undefined, [0.26, 0.09, 0.12])}
        {[1, -1].map((s) => <React.Fragment key={s}>
          {m(`tub${s}`, sph(), M.head, [s * 0.36, 0.08, 0.22], undefined, [0.07, 0.07, 0.07])}
          {[0, 1, 2].map((k) => m(`oc${s}${k}`, sph(), M.eye, [s * (0.37 + 0.02 * k), 0.13, 0.2 + 0.035 * k], undefined, [0.018, 0.018, 0.018]))}
        </React.Fragment>)}
        <primitive object={bristles} dispose={null} />
        {jaws}
      </group>
    </group>
  );
};
