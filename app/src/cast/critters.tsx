// Background life (v2): small creatures that wander or fly through shots without narration - a honeybee (hovering,
// wing blur), a small jumping spider, a ladybug and lines of ants. Realistic-stylised macro like <Ant>, sized as the
// hero sees them (x350): bee ~4 m, spider ~1.4 m, ladybug ~2 m. Each takes position / rotationY / t (+ speed for the
// walkers); pathAt(points, s) from bug.ts gives {p, yaw} to move them along a path. All on NOINK by default.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../engine";
import { V3, segGeo, segMatrix, knee, chitin, bandTex, mottleTex, poreBump, canvasTex, rand, gaitFoot, pathAt } from "./bug";
import { geo, sblob } from "./toon";
import { Ant } from "./Ant";

const D2R = Math.PI / 180;
const sph = () => geo("bug:sphere", () => new THREE.SphereGeometry(1, 28, 20));
type Base = { position?: V3; rotationY?: number; scale?: number; t?: number; layer?: number; shadows?: boolean };
const mk = (sh: boolean, layer: number) => ({
  m: (k: string, g: THREE.BufferGeometry, mat: THREE.Material, pos?: V3, rot?: V3, scale?: V3 | number) =>
    <mesh key={k} geometry={g} material={mat} position={pos} rotation={rot} scale={scale} castShadow={sh} receiveShadow={sh} layers={layer} />,
  mm: (k: string, g: THREE.BufferGeometry, mat: THREE.Material, matrix: THREE.Matrix4) =>
    <mesh key={k} geometry={g} material={mat} matrixAutoUpdate={false} matrix={matrix} castShadow={sh} receiveShadow={sh} layers={layer} />,
});
/** a jointed leg hip -> knee -> ankle -> foot (knee bent toward `up`) as segments */
function legSegs(mm: ReturnType<typeof mk>["mm"], key: string, mat: THREE.Material, hip: THREE.Vector3, foot: THREE.Vector3, L: [number, number, number], r: number, up: THREE.Vector3) {
  const inward = hip.clone().sub(foot); inward.y = 0; inward.normalize();
  const ankle = foot.clone().addScaledVector(inward, L[2] * 0.8).add(new THREE.Vector3(0, L[2] * 0.45, 0));
  const kn = knee(hip, ankle, L[0], L[1], up);
  return [
    mm(`${key}a`, segGeo(0.75), mat, segMatrix(hip, kn, r)),
    mm(`${key}b`, segGeo(0.7), mat, segMatrix(kn, ankle, r * 0.75)),
    mm(`${key}c`, segGeo(0.6), mat, segMatrix(ankle, foot, r * 0.5)),
  ];
}

// ---------------------------------------------------------------- honeybee
export type BeeProps = Base & { pitch?: number; flap?: boolean };
/** a honeybee hovering / flying (body space: +z forward, origin = thorax centre). Wings beat far faster than the frame
 *  rate, so each wing is drawn as a faint fan of positions across its stroke (motion blur) plus one sharper wing. */
export const Bee: React.FC<BeeProps> = (p) => {
  const t = p.t ?? 0, layer = p.layer ?? NOINK, sh = p.shadows ?? true;
  const M = useMemo(() => ({
    fuzz: chitin({ color: "#8a6030", rough: 0.85, coat: 0, sheen: 1, sheenColor: "#f0cc80", bump: 2.5, bumpMap: poreBump(31, 2.5) }),
    head: chitin({ color: "#2a1c12", rough: 0.6, coat: 0.2, sheen: 0.8, sheenColor: "#c8a060", bump: 1.5 }),
    abdo: chitin({ color: "#ffffff", map: bandTex("#d89a2a", "#2a1a10", 5, 7), rough: 0.5, coat: 0.3, sheen: 0.9, sheenColor: "#f0c070", bump: 1.2 }),
    eye: new THREE.MeshPhysicalMaterial({ color: "#1a120c", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    leg: chitin({ color: "#2a1a10", rough: 0.6, coat: 0.2, sheen: 0.6, bump: 0 }),
    pollen: chitin({ color: "#f0b830", rough: 0.9, coat: 0, sheen: 0.4, bump: 1.5 }),
    wing: new THREE.MeshPhysicalMaterial({ color: "#eef4ff", roughness: 0.15, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, map: canvasTex("bee:veins", 256, (g, n) => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, n, n); g.strokeStyle = "#3a2a1a"; g.lineWidth = 3;
      for (const [x0, y0, x1, y1] of [[0.05, 0.5, 0.95, 0.4], [0.05, 0.5, 0.7, 0.75], [0.2, 0.45, 0.5, 0.2], [0.4, 0.42, 0.75, 0.62], [0.55, 0.3, 0.6, 0.7]]) { g.beginPath(); g.moveTo(x0 * n, y0 * n); g.lineTo(x1 * n, y1 * n); g.stroke(); }
    }) }),
  }), []);
  const wingSharp = useMemo(() => { const w = M.wing.clone(); w.opacity = 0.32; return w; }, [M]);
  useEffect(() => () => { Object.values(M).forEach((m) => m.dispose()); wingSharp.dispose(); }, [M, wingSharp]);
  const { m, mm } = mk(sh, layer);
  const wingG = (k: number) => geo(`bee:wing${k}`, () => {
    const s = new THREE.Shape(), L = k ? 1.15 : 1.6, W = k ? 0.38 : 0.55;
    s.moveTo(0, 0); s.bezierCurveTo(L * 0.3, W * 0.9, L * 0.9, W * 0.7, L, W * 0.15); s.bezierCurveTo(L * 0.95, -W * 0.35, L * 0.4, -W * 0.35, 0, 0);
    const g = new THREE.ShapeGeometry(s, 16);
    const uv = g.attributes.uv as THREE.BufferAttribute, pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / L, 0.5 + pos.getY(i) / (2 * W));
    g.rotateX(-Math.PI / 2);         // shape (x along the wing, y back/forth) -> lies flat, x out to the side
    return g;
  });
  const flap = p.flap ?? true, beat = Math.sin(2 * Math.PI * 231 * t);
  const wings: React.ReactNode[] = [];
  for (const s of [1, -1]) for (const k of [0, 1]) {
    const base: V3 = [s * 0.22, 0.38, k ? -0.12 : 0.12];
    const sweepBack = (k ? 0.55 : 0.25) * s;
    if (flap) for (let j = 0; j < 6; j++) {
      const a = (-55 + j * 22) * D2R;
      wings.push(<group key={`w${s}${k}${j}`} position={base} rotation={[0, s > 0 ? -sweepBack : Math.PI - sweepBack, 0]}><group rotation={[a, 0, 0]}>{m("wb", wingG(k), M.wing)}</group></group>);
    }
    const a = flap ? beat * 55 * D2R : 0.3;
    wings.push(<group key={`ws${s}${k}`} position={base} rotation={[0, s > 0 ? -sweepBack : Math.PI - sweepBack, 0]}><group rotation={[a, 0, 0]}>{m("wsh", wingG(k), wingSharp)}</group></group>);
  }
  const legs: React.ReactNode[] = [];
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
    const hip = new THREE.Vector3(s * 0.15, -0.35, 0.25 - i * 0.25);
    const foot = new THREE.Vector3(s * (0.45 + 0.1 * i), -1.0 - 0.15 * i + 0.04 * Math.sin(t * 3 + i), 0.35 - i * 0.6);
    legs.push(...legSegs(mm, `bl${i}${s}`, M.leg, hip, foot, [0.42 + 0.08 * i, 0.5 + 0.1 * i, 0.3], 0.045, new THREE.Vector3(s * 0.4, 0.3, 1).normalize()));
    if (i === 2) legs.push(m(`pol${s}`, sph(), M.pollen, [s * 0.5, -0.85, -0.55], undefined, [0.09, 0.12, 0.1]));
  }
  const hover = 0.06 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 5.3);
  return (
    <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={p.scale ?? 1}>
      <group position={[0, hover, 0]} rotation={[(p.pitch ?? 8) * D2R, 0, 0.04 * Math.sin(t * 1.7)]}>
        {m("thorax", sph(), M.fuzz, [0, 0, 0], undefined, [0.5, 0.46, 0.56])}
        {m("head", sph(), M.head, [0, 0.02, 0.72], [0.3, 0, 0], [0.38, 0.42, 0.28])}
        {[1, -1].map((s) => m(`eye${s}`, sph(), M.eye, [s * 0.27, 0.06, 0.7], [0, s * 0.4, 0], [0.13, 0.3, 0.17]))}
        {[1, -1].map((s) => {
          const a = new THREE.Vector3(s * 0.08, 0.2, 0.95), b = a.clone().add(new THREE.Vector3(s * 0.12, 0.28, 0.2)), c = b.clone().add(new THREE.Vector3(s * 0.15, 0.1 * Math.sin(t * 4 + s), 0.45));
          return <React.Fragment key={`an${s}`}>{mm(`sa${s}`, segGeo(0.8), M.leg, segMatrix(a, b, 0.03))}{mm(`fa${s}`, segGeo(0.7), M.leg, segMatrix(b, c, 0.026))}</React.Fragment>;
        })}
        {m("abdo", sph(), M.abdo, [0, -0.18, -1.15], [Math.PI / 2 - 0.3, 0, 0], [0.55, 1.0, 0.5])}
        {m("sting", geo("bee:sting", () => { const g = new THREE.ConeGeometry(1, 1, 8); g.translate(0, 0.5, 0); return g; }), M.leg, [0, -0.5, -2.05], [-Math.PI / 2 - 0.3, 0, 0], [0.03, 0.18, 0.03])}
        {legs}
        {wings}
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- jumping spider
export type SpiderProps = Base & { speed?: number; look?: number };
const SP_LEGS: { hip: V3; foot: V3; L: [number, number, number] }[] = [
  { hip: [0.2, 0.4, 0.36], foot: [0.62, 0, 0.95], L: [0.42, 0.4, 0.26] },
  { hip: [0.24, 0.4, 0.22], foot: [0.85, 0, 0.42], L: [0.42, 0.42, 0.26] },
  { hip: [0.24, 0.4, 0.08], foot: [0.86, 0, -0.18], L: [0.44, 0.44, 0.28] },
  { hip: [0.2, 0.4, -0.04], foot: [0.7, 0, -0.7], L: [0.48, 0.48, 0.3] },
];
/** a small jumping spider (~1.4 m at the hero's scale): big front eyes, fuzzy, 8 legs in an alternating gait */
export const Spider: React.FC<SpiderProps> = (p) => {
  const t = p.t ?? 0, layer = p.layer ?? NOINK, sh = p.shadows ?? true, speed = p.speed ?? 0;
  const M = useMemo(() => ({
    body: chitin({ color: "#2a221c", rough: 0.8, coat: 0.1, sheen: 1, sheenColor: "#d8c8b0", bump: 2.2, bumpMap: poreBump(41, 2.5) }),
    abdo: chitin({ color: "#ffffff", map: mottleTex("#2a221c", "#120e0a", "#d8ccb8", 9), rough: 0.75, coat: 0.15, sheen: 1, sheenColor: "#e8dcc8", bump: 2.0 }),
    leg: chitin({ color: "#ffffff", map: bandTex("#2a221c", "#8a7a68", 2, 3), rough: 0.75, coat: 0.1, sheen: 0.9, sheenColor: "#d8c8b0", bump: 0 }),
    eye: new THREE.MeshPhysicalMaterial({ color: "#050403", roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }),
  }), []);
  useEffect(() => () => Object.values(M).forEach((x) => x.dispose()), [M]);
  const { m, mm } = mk(sh, layer);
  const stride = 0.34, duty = 0.55, f = speed > 0 ? (duty * speed) / stride : 0;
  const bob = speed > 0 ? 0.02 * Math.sin(2 * Math.PI * 2 * f * t) : 0.01 * Math.sin(t * 2);
  const legs: React.ReactNode[] = [];
  SP_LEGS.forEach((L, i) => [1, -1].forEach((s) => {
    const grp = (i + (s < 0 ? 1 : 0)) % 2, ph = (((f * t + grp * 0.5 + i * 0.04) % 1) + 1) % 1;
    const hip = new THREE.Vector3(s * L.hip[0], L.hip[1] + bob, L.hip[2]);
    const foot = gaitFoot(new THREE.Vector3(s * L.foot[0], 0, L.foot[2]), ph, duty, f > 0 ? stride : 0, 0.14);
    legs.push(...legSegs(mm, `sl${i}${s}`, M.leg, hip, foot, L.L, i === 0 ? 0.05 : 0.042, new THREE.Vector3(s * 0.5, 1, 0).normalize()));
  }));
  const look = (p.look ?? 0) * D2R + 0.12 * Math.sin(t * 0.8);
  return (
    <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={p.scale ?? 1}>
      {legs}
      <group position={[0, bob, 0]}>
        <group position={[0, 0.44, 0.22]} rotation={[0, look, 0]}>
          {m("ceph", sph(), M.body, [0, 0, 0], undefined, [0.3, 0.24, 0.36])}
          {[1, -1].map((s) => <React.Fragment key={s}>
            {m(`ebig${s}`, sph(), M.eye, [s * 0.075, 0.04, 0.31], undefined, [0.085, 0.085, 0.07])}
            {m(`esm${s}`, sph(), M.eye, [s * 0.18, 0.07, 0.25], undefined, [0.04, 0.04, 0.035])}
            {m(`etop${s}`, sph(), M.eye, [s * 0.2, 0.17, 0.05], undefined, [0.035, 0.035, 0.03])}
            {m(`palp${s}`, sph(), M.body, [s * 0.09, -0.1, 0.38], [0.6, 0, 0], [0.04, 0.09, 0.04])}
          </React.Fragment>)}
        </group>
        {m("abdo", sph(), M.abdo, [0, 0.46, -0.42], [-0.15, 0, 0], [0.34, 0.3, 0.44])}
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- ladybug
export type LadybugProps = Base & { speed?: number };
const LB_LEGS: { hip: V3; foot: V3; L: [number, number, number] }[] = [
  { hip: [0.16, 0.3, 0.42], foot: [0.55, 0, 0.62], L: [0.3, 0.3, 0.16] },
  { hip: [0.2, 0.28, 0.1], foot: [0.66, 0, 0.05], L: [0.32, 0.32, 0.16] },
  { hip: [0.18, 0.28, -0.2], foot: [0.6, 0, -0.5], L: [0.32, 0.34, 0.16] },
];
/** a seven-spot ladybug (~2 m at the hero's scale): glossy red dome with black spots, black and white pronotum */
export const Ladybug: React.FC<LadybugProps> = (p) => {
  const t = p.t ?? 0, layer = p.layer ?? NOINK, sh = p.shadows ?? true, speed = p.speed ?? 0;
  const M = useMemo(() => {
    const spots = canvasTex("ladybug:spots", 512, (g, n) => {
      g.fillStyle = "#c8261a"; g.fillRect(0, 0, n, n);
      g.fillStyle = "#120c0a";
      // sphere UV: u around (0.25 = +x side ... ), v from the top pole; spots on the upper half only
      for (const [u, v, r] of [[0.03, 0.22, 0.05], [0.18, 0.3, 0.045], [0.32, 0.3, 0.045], [0.12, 0.42, 0.04], [0.38, 0.42, 0.04], [0.68, 0.3, 0.045], [0.82, 0.3, 0.045], [0.62, 0.42, 0.04], [0.88, 0.42, 0.04]]) { g.beginPath(); g.ellipse(u * n, v * n, r * n, r * n * 1.4, 0, 0, Math.PI * 2); g.fill(); }
      g.fillRect(n * 0.497, 0, n * 0.006, n * 0.48); g.fillRect(0, 0, n * 0.004, n * 0.48);
      const r = rand(5); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * n, r() * n, 3, 3); }
    });
    const pron = canvasTex("ladybug:pron", 256, (g, n) => {
      g.fillStyle = "#120c0a"; g.fillRect(0, 0, n, n); g.fillStyle = "#f4efe4";
      for (const u of [0.2, 0.8]) { g.beginPath(); g.ellipse(u * n, 0.45 * n, 0.12 * n, 0.2 * n, 0, 0, Math.PI * 2); g.fill(); }
    });
    return {
      shell: new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: spots, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, bumpMap: poreBump(51, 0.5), bumpScale: 0.4 }),
      pron: new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: pron, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
      black: chitin({ color: "#120c0a", rough: 0.35, coat: 0.7, sheen: 0.3, bump: 0 }),
    };
  }, []);
  useEffect(() => () => Object.values(M).forEach((x) => x.dispose()), [M]);
  const { m, mm } = mk(sh, layer);
  const domeG = geo("ladybug:dome", () => {
    const g = new THREE.SphereGeometry(1, 48, 32);
    const q = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setY(i, y < 0 ? y * 0.25 : y); }
    g.computeVertexNormals();
    return g;
  });
  const stride = 0.22, duty = 0.55, f = speed > 0 ? (duty * speed) / stride : 0;
  const legs: React.ReactNode[] = [];
  LB_LEGS.forEach((L, i) => [1, -1].forEach((s) => {
    const grp = (i + (s < 0 ? 1 : 0)) % 2, ph = (((f * t + grp * 0.5) % 1) + 1) % 1;
    const foot = gaitFoot(new THREE.Vector3(s * L.foot[0], 0, L.foot[2]), ph, duty, f > 0 ? stride : 0, 0.08);
    legs.push(...legSegs(mm, `ll${i}${s}`, M.black, new THREE.Vector3(s * L.hip[0], L.hip[1], L.hip[2]), foot, L.L, 0.035, new THREE.Vector3(s * 0.6, 1, 0).normalize()));
  }));
  return (
    <group position={p.position} rotation={[0, (p.rotationY ?? 0) * D2R, 0]} scale={p.scale ?? 1}>
      {legs}
      {m("dome", domeG, M.shell, [0, 0.32, -0.08], [0, Math.PI / 2, 0], [0.62, 0.5, 0.74])}
      {m("pron", sph(), M.pron, [0, 0.36, 0.55], [0.3, 0, 0], [0.42, 0.22, 0.22])}
      {m("head", sph(), M.black, [0, 0.3, 0.74], [0.2, 0, 0], [0.22, 0.15, 0.14])}
      {[1, -1].map((s) => mm(`ant${s}`, segGeo(0.6), M.black, segMatrix(new THREE.Vector3(s * 0.08, 0.36, 0.84), new THREE.Vector3(s * 0.2, 0.42 + 0.04 * Math.sin(t * 3 + s), 1.0), 0.015)))}
    </group>
  );
};

// ---------------------------------------------------------------- a line of ants
export type AntLineProps = { path: V3[]; s?: number; t?: number; speed?: number; count?: number; spacing?: number; scale?: number; layer?: number; shadows?: boolean };
/** a column of ants walking along a ground path: the lead ant at arc length s (+ speed * t), the others behind it */
export const AntLine: React.FC<AntLineProps> = ({ path, s = 0, t = 0, speed = 1.4, count = 6, spacing = 2.6, scale = 1, layer, shadows }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const q = pathAt(path, s + speed * t - i * spacing * scale);
      const wob = 0.18 * Math.sin(i * 2.7 + t * 0.6) * scale;
      const side = new THREE.Vector3(q.d.z, 0, -q.d.x).multiplyScalar(wob);
      return <Ant key={i} t={t + i * 0.137} speed={speed} position={q.p.clone().add(side).toArray() as V3} rotationY={q.yaw} scale={scale * (0.94 + 0.12 * ((i * 37) % 10) / 10)} antennae={0.8} layer={layer} shadows={shadows} />;
    })}
  </>
);
