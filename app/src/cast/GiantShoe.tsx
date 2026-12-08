// <GiantShoe>: a passer-by's canvas sneaker and trouser leg at the size "you" sees them (x350: the shoe ~100 m long,
// the leg rising ~350 m into the sky). Realistic: white rubber sole with a lug tread (seen when it comes down), rubber
// toe cap and foxing stripe, navy canvas upper with a woven texture, laces and eyelets, denim trouser leg bunched at
// the ankle. Modelled at real size (metres) and scaled by `scale` (default 350).
// Shoe space (before scaling): origin on the ground under the middle of the sole, +z toward the toe, +y up.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../engine";
import { V3, canvasTex, rand, poreBump } from "./bug";
import { geo, smoothNormals } from "./toon";

export type GiantShoeProps = {
  position?: V3; rotationY?: number; scale?: number;   // scale default 350
  lift?: number;            // 0 = planted .. 1 = raised by `liftH`
  liftH?: number;           // real metres of the raise at lift 1 (default 0.3 -> ~105 m at x350)
  pitch?: number;           // toe-up angle in degrees (default: 14 * lift, a heel strike)
  leg?: boolean;            // draw the trouser leg (default true)
  layer?: number; shadows?: boolean;
};
const D2R = Math.PI / 180;
const SOLE_H = 0.026, LEN = 0.29;

/** footprint half-width at z (heel -0.145 .. toe +0.145) */
const halfW = (z: number) => {
  const u = (z + LEN / 2) / LEN;                       // 0 heel .. 1 toe
  const w = 0.036 + 0.012 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 0.014 * Math.exp(-(((u - 0.7) / 0.16) ** 2)) - 0.006 * Math.exp(-(((u - 0.42) / 0.1) ** 2));
  return w * Math.sqrt(Math.max(0, 1 - ((2 * u - 1) ** 16)));
};
const footprint = () => {
  const s = new THREE.Shape(), n = 60, pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) { const z = -LEN / 2 + (i / n) * LEN; pts.push(new THREE.Vector2(halfW(z) + 0.004, z)); }
  for (let i = n; i >= 0; i--) { const z = -LEN / 2 + (i / n) * LEN; pts.push(new THREE.Vector2(-halfW(z) - 0.004, z)); }
  s.setFromPoints(pts);
  return s;
};
const soleGeo = () => geo("shoe:sole", () => {
  const g = new THREE.ExtrudeGeometry(footprint(), { depth: SOLE_H, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(Math.PI / 2);                 // shape y -> +z (toe), extrusion -> down
  g.translate(0, SOLE_H + 0.004, 0);
  g.computeVertexNormals();
  return g;
});
/** the upper: a deformed sphere on the footprint, low at the toe, high at the heel collar */
const upperGeo = () => geo("shoe:upper", () => {
  const g = new THREE.SphereGeometry(1, 64, 40);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const zz = z * 0.141 + 0.001, u = (zz + LEN / 2) / LEN;
    const h = 0.04 + 0.055 * Math.min(1, Math.max(0, (0.75 - u) / 0.45)) ** 0.8;   // toe 0.04 -> heel 0.095
    const yy = y > 0 ? y * h : y * 0.006;
    p.setXYZ(i, x * halfW(zz) * 0.98, SOLE_H + 0.002 + yy, zz);
  }
  g.computeVertexNormals();
  return smoothNormals(g);
});
/** upper height at z (top centre above the sole) */
const upperH = (z: number) => { const u = (z + LEN / 2) / LEN; return 0.04 + 0.055 * Math.min(1, Math.max(0, (0.75 - u) / 0.45)) ** 0.8; };
/** the rubber toe cap: the front of the upper again, a hair bigger and lower */
const toeCapGeo = () => geo("shoe:toecap2", () => {
  const g = new THREE.SphereGeometry(1, 48, 28);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const zz = 0.088 + (z * 0.5 + 0.5) * 0.054;
    p.setXYZ(i, x * halfW(zz) * 1.02, SOLE_H + 0.002 + (y > 0 ? y * upperH(zz) * 0.72 : y * 0.006), zz);
  }
  g.computeVertexNormals();
  return smoothNormals(g);
});
/** the foxing stripe: a thin dark band of the footprint around the sole wall */
const stripeGeo = () => geo("shoe:stripe", () => {
  const g = new THREE.ExtrudeGeometry(footprint(), { depth: 0.0035, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(Math.PI / 2);
  g.scale(1.06, 1, 1.025);
  g.translate(0, SOLE_H * 0.72, 0);
  g.computeVertexNormals();
  return g;
});
/** the trouser leg: an open tube from the ankle up `len`, bunched folds at the bottom */
const legGeo = (len: number) => geo(`shoe:leg${len}`, () => {
  const g = new THREE.CylinderGeometry(0.078, 0.062, len, 48, 60, true);
  g.translate(0, len / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), b = Math.max(0, 1 - y / 0.25);
    const fold = b * (0.006 * Math.sin(a * 5 + y * 60) + 0.004 * Math.sin(a * 9 - y * 90)) + 0.0015 * Math.sin(a * 3 + y * 7);
    const r = Math.hypot(x, z) + fold;
    p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
  }
  g.computeVertexNormals();
  return g;
});

export const GiantShoe: React.FC<GiantShoeProps> = (p) => {
  const layer = p.layer ?? NOINK, sh = p.shadows ?? true;
  const M = useMemo(() => {
    const tread = canvasTex("shoe:tread", 512, (g, n) => {    // lugs / diamond grid (grey bump)
      g.fillStyle = "#909090"; g.fillRect(0, 0, n, n);
      g.fillStyle = "#3a3a3a";
      const k = n / 8;
      for (let i = -1; i <= 8; i++) for (let j = -1; j <= 8; j++) { const cx = i * k + (j % 2) * k / 2, cy = j * k; g.beginPath(); g.moveTo(cx, cy - k * 0.42); g.lineTo(cx + k * 0.42, cy); g.lineTo(cx, cy + k * 0.42); g.lineTo(cx - k * 0.42, cy); g.closePath(); g.fill(); }
      const r = rand(8); g.fillStyle = "rgba(255,255,255,0.15)"; for (let i = 0; i < 2000; i++) g.fillRect(r() * n, r() * n, 2, 2);
    }, false, [1 / 0.03, 1 / 0.03]);
    const canvas = canvasTex("shoe:canvas", 512, (g, n) => {  // woven canvas: navy threads
      g.fillStyle = "#2a3550"; g.fillRect(0, 0, n, n);
      const r = rand(3), k = n / 48;
      for (let i = 0; i < 48; i++) { g.fillStyle = `rgba(${60 + r() * 30},${72 + r() * 30},${100 + r() * 30},0.55)`; g.fillRect(0, i * k, n, k * 0.55); g.fillStyle = `rgba(15,20,35,0.35)`; g.fillRect(i * k, 0, k * 0.4, n); }
      for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(200,210,230,${r() * 0.08})`; g.fillRect(r() * n, r() * n, 3, 1); }
    }, true, [1 / 0.02, 1 / 0.02]);
    const denim = canvasTex("shoe:denim", 512, (g, n) => {    // indigo twill: diagonal lines, faded flecks
      g.fillStyle = "#33508a"; g.fillRect(0, 0, n, n);
      const r = rand(5);
      g.lineWidth = n / 90;
      for (let i = -n; i < 2 * n; i += n / 36) { g.strokeStyle = `rgba(${150 + r() * 60},${170 + r() * 50},${210 + r() * 40},0.28)`; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + n, n); g.stroke(); }
      for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(230,235,245,${r() * 0.12})`; g.fillRect(r() * n, r() * n, 4 + r() * 8, 1.5); }
    }, true, [10, 30]);
    const rubber = new THREE.MeshPhysicalMaterial({ color: "#ece6da", roughness: 0.78, sheen: 0.3, sheenColor: new THREE.Color("#ffffff"), bumpMap: poreBump(21, 0.6), bumpScale: 0.6 });
    const treadM = new THREE.MeshPhysicalMaterial({ color: "#d9d2c4", roughness: 0.86, bumpMap: tread, bumpScale: 4 });
    return {
      sole: [treadM, rubber] as THREE.Material[], rubber, treadM,
      upper: new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: canvas, roughness: 0.92, sheen: 0.6, sheenColor: new THREE.Color("#8090b0"), sheenRoughness: 0.6, bumpMap: canvas, bumpScale: 1.5 }),
      stripe: new THREE.MeshStandardMaterial({ color: "#1e2a44", roughness: 0.7 }),
      lace: new THREE.MeshStandardMaterial({ color: "#eee8dc", roughness: 0.85 }),
      eyelet: new THREE.MeshStandardMaterial({ color: "#9a9a96", roughness: 0.35, metalness: 0.8 }),
      denim: new THREE.MeshPhysicalMaterial({ color: "#b8c0d4", map: denim, roughness: 0.95, sheen: 0.3, sheenColor: new THREE.Color("#9fb4dd"), side: THREE.DoubleSide, bumpMap: denim, bumpScale: 2 }),
    };
  }, []);
  useEffect(() => () => { for (const m of [M.rubber, M.treadM, M.upper, M.stripe, M.lace, M.eyelet, M.denim]) m.dispose(); }, [M]);

  const lift = Math.min(1, Math.max(0, p.lift ?? 0)), liftH = p.liftH ?? 0.3, pitch = (p.pitch ?? 14 * lift) * D2R;
  const m = (k: string, g: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], pos?: V3, rot?: V3, scale?: V3) =>
    <mesh key={k} geometry={g} material={mat} position={pos} rotation={rot} scale={scale} castShadow={sh} receiveShadow={sh} layers={layer} />;

  // laces: five crossings over the instep, eyelets on both sides
  const laces: React.ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    const z = 0.0 + i * 0.019, w = halfW(z) * 0.5, h = SOLE_H + 0.002 + upperH(z) * 0.86;
    const a = new THREE.Vector3(-w, h, z), b = new THREE.Vector3(w, h, z + 0.017);
    const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    laces.push(m(`lace${i}`, geo("shoe:laceCyl", () => new THREE.CylinderGeometry(1, 1, 1, 8)), M.lace, [mid.x, mid.y + 0.003, mid.z], [e.x, e.y, e.z], [0.0035, len, 0.0035]));
    for (const s of [-1, 1]) laces.push(m(`ey${i}${s}`, geo("shoe:eyelet", () => new THREE.TorusGeometry(1, 0.35, 8, 16)), M.eyelet, [s * w * 1.08, h - 0.002, z + (s > 0 ? 0.017 : 0)], [Math.PI / 2 - 0.5, 0, s * 0.5], [0.0045, 0.0045, 0.0045]));
  }

  return (
    <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={p.scale ?? 350}>
      <group position={[0, lift * liftH, -LEN * 0.32]} rotation={[-pitch, 0, 0]}>
        <group position={[0, 0, LEN * 0.32]}>
          {m("sole", soleGeo(), M.sole)}
          {m("upper", upperGeo(), M.upper)}
          {m("toe", toeCapGeo(), M.rubber)}
          {m("stripe", stripeGeo(), M.stripe)}
          {laces}
          {(p.leg ?? true) && m("leg", legGeo(1.05), M.denim, [0, 0.07, -0.085], [-0.06, 0, 0])}
        </group>
      </group>
    </group>
  );
};
