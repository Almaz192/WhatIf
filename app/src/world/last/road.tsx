// What If 03 "Last Human", agent D: the autumn street of s9, months after everyone vanished. It dresses one street of
// agent B's city kit (city.tsx): the north-south street x = JAM.x between the crossings z = -80 and z = 0.
//   jamCars()        the jam: both lanes stopped bumper to bumper, a few cars askew, doors left open, flat tyres; all
//                    under dust and fallen leaves (Car from cars.tsx)
//   <Jam />          those cars
//   <StreetTrees />  autumn street trees in the sidewalks (bark texture, half-bare crowns of yellow and orange leaves)
//   <LeafLitter />   leaves on the asphalt (drifts along the curbs) and the sidewalks
//   <FallingLeaves /> leaves drifting down (deterministic per frame)
//   AUTUMN           a SkyState for B's <Sky> (clear autumn day, warm low sun from the south-east)
// Real metres, world space of the city (y up, -z north). Everything NOINK, built in useMemo / during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { useTex } from "../textures";
import { memo, rng } from "../util";
import { Car, CarKind, CAR_SIZE, LEAF_COLS, leafGeometry } from "./cars";
import { sunAt, SkyState } from "./sky";

type V3 = [number, number, number];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** the street: centreline x, the stretch z0..z1, roadway half width, sidewalk top */
export const JAM = { x: -80, z0: -76, z1: -4, road: 6, walk: 4, curb: 0.15 };
export const AUTUMN: SkyState = {
  zenith: "#6a90bf", horizon: "#e8d8bd", ground: "#b4a68e", sunDir: sunAt(48, 34), sunCol: "#ffe2b8", sunGlow: 0.8, disc: 1,
  twilight: 0.1, clouds: 0.5, stars: 0, milky: 0, airglow: 0, bright: 1,
};

// ---------------------------------------------------------------- the jam
export type JamCar = { kind: CarKind; pos: V3; yaw: number; color: string; door: number; flat: number | [number, number, number, number]; leaves: number; dust: number; seed: number };
const PAINT = ["#8c9298", "#2c3a4e", "#6e2a26", "#d9d7cf", "#3c4a3a", "#1f2124", "#9a8a6e", "#4a6a82", "#a8a39a", "#5a3a2e", "#c4b48a", "#3a5a6a", "#7a2e2a", "#e2dccb"];
/** both lanes stopped: southbound (+z, west lane x = JAM.x - 3) and northbound (-z, east lane x = JAM.x + 3). A few
 *  cars stand askew; `free` keeps the strip down the centreline clear enough for a bike except for the askew ones. */
export function jamCars(): JamCar[] {
  return memo("last:jam:cars", () => {
    const out: JamCar[] = [], r = rng(77);
    const lane = (x0: number, dir: 1 | -1, seed: number) => {
      const rr = rng(seed);
      let z = dir > 0 ? JAM.z1 + 2 : JAM.z0 - 2;
      let i = 0, bus = false;
      while (dir > 0 ? z > JAM.z0 - 6 : z < JAM.z1 + 6) {
        const u = rr();
        // one bus, far up the southbound queue (the background of the front-on view)
        const isBus = dir > 0 && !bus && z < -62;
        if (isBus) bus = true;
        const kind: CarKind = isBus ? "bus" : u < 0.5 ? "sedan" : u < 0.8 ? "hatch" : "van";
        const L = CAR_SIZE[kind].L;
        // dir +1: cars face +z, queue grows toward -z (the head of the queue is at z1)
        const cz = z - dir * L / 2;
        const askew = rr() < 0.18 ? (rr() < 0.5 ? -1 : 1) * (0.16 + rr() * 0.12) : (rr() - 0.5) * 0.06;
        const x = x0 + (rr() - 0.5) * 0.35 + (Math.abs(askew) > 0.1 ? dir * 0.2 : 0);
        const flat: JamCar["flat"] = rr() < 0.4 ? [rr() < 0.4 ? 0.8 : 0, rr() < 0.4 ? 0.8 : 0, rr() < 0.5 ? 1 : 0, rr() < 0.5 ? 0.9 : 0] : 0;
        out.push({
          kind, pos: [x, 0, cz], yaw: (dir > 0 ? 0 : Math.PI) + askew, color: PAINT[Math.floor(rr() * PAINT.length)],
          // (the northbound doors stay shut along the stretch where the camera tracks him, s9b)
          door: kind !== "bus" && rr() < 0.22 && (dir > 0 || cz < -58 || cz > -36) ? 0.55 + rr() * 0.45 : 0, flat, leaves: 0.55 + rr() * 0.45, dust: 0.55 + rr() * 0.3, seed: 100 + out.length,
        });
        z = cz - dir * (L / 2 + 0.7 + rr() * 1.6);
        i++;
      }
    };
    lane(JAM.x - 3, 1, 11);
    lane(JAM.x + 3, -1, 23);
    void r;
    return out;
  });
}
/** the stopped cars; `near` [x, z, R]: only those within R m of (x, z) get full detail (the rest lod 0) */
export const Jam: React.FC<{ near?: [number, number, number]; skip?: (c: JamCar, i: number) => boolean }> = ({ near, skip }) => (
  <>
    {jamCars().map((c, i) => {
      if (skip?.(c, i)) return null;
      const lod = near && Math.hypot(c.pos[0] - near[0], c.pos[2] - near[1]) > near[2] ? 0 : 1;
      return <Car key={i} kind={c.kind} color={c.color} position={c.pos} yaw={c.yaw} door={c.door} dust={c.dust} leaves={lod ? c.leaves : 0} flat={c.flat} lod={lod} seed={c.seed} />;
    })}
  </>
);

// ---------------------------------------------------------------- street trees
type TreeGeo = { wood: THREE.BufferGeometry; leafM: THREE.Matrix4[]; leafC: THREE.Color[] };
const tubeUV = (pts: THREE.Vector3[], r0: number, r1: number, seg: number, rs: number) => {
  const c = new THREE.CatmullRomCurve3(pts), L = c.getLength();
  const g = new THREE.TubeGeometry(c, seg, 1, rs, false);
  // taper the radius along the tube, and scale the uvs to a 0.6 m bark repeat
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  const fr = c.computeFrenetFrames(seg, false);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, ctr = c.getPointAt(t), r = r0 + (r1 - r0) * t;
    for (let j = 0; j <= rs; j++) {
      const k = i * (rs + 1) + j, a = (j / rs) * Math.PI * 2;
      const n = fr.normals[i].clone().multiplyScalar(-Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a)));
      p.setXYZ(k, ctr.x + n.x * r, ctr.y + n.y * r, ctr.z + n.z * r);
      uv.setXY(k, (t * L) / 0.9, (j / rs) * Math.max(1, Math.round((2 * Math.PI * (r0 + r1) * 0.5) / 0.45)));
    }
  }
  g.computeVertexNormals();
  return g;
};
/** one tree (variant v): wood geometry + leaf instance transforms (tree space, base at the origin) */
const treeGeo = (v: number, spring = false): TreeGeo => memo(`last:tree:${v}:${spring ? "s" : "a"}`, () => {
  const r = rng(300 + v * 17), wood: THREE.BufferGeometry[] = [], leafM: THREE.Matrix4[] = [], leafC: THREE.Color[] = [];
  const H = 3.0 + r() * 0.6, lean = v3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3);
  const trunkTop = v3(lean.x, H, lean.z);
  wood.push(tubeUV([v3(0, -0.05, 0), v3(lean.x * 0.2, H * 0.4, lean.z * 0.2), v3(lean.x * 0.6, H * 0.8, lean.z * 0.6), trunkTop], 0.19, 0.13, 14, 12));
  // root flare
  wood.push(tubeUV([v3(0, -0.05, 0), v3(0, 0.25, 0)], 0.27, 0.19, 2, 12));
  const q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), m = new THREE.Matrix4();
  const leafAt = (p: THREE.Vector3, rad: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const d = v3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(rad * Math.cbrt(r()));
      d.y *= 0.7;
      e.set((r() - 0.5) * 2.6, r() * Math.PI * 2, (r() - 0.5) * 2.6, "YXZ");
      const s = 0.085 + r() * 0.05;
      leafM.push(m.compose(p.clone().add(d), q.setFromEuler(e), v3(s, s, s)).clone());
      const u = r();
      // mostly yellow / orange, some rust, a few still green-yellow
      if (spring) c.set(u < 0.4 ? "#7fae3c" : u < 0.75 ? "#9cc24a" : u < 0.92 ? "#5f8e2e" : "#b8d064").multiplyScalar(0.8 + r() * 0.3);
      else c.set(u < 0.42 ? "#d9a628" : u < 0.7 ? "#d27a22" : u < 0.84 ? "#b5521e" : u < 0.94 ? "#a9a032" : "#8a4a1c").multiplyScalar(0.82 + r() * 0.3);
      leafC.push(c.clone());
    }
  };
  const NB = 5 + Math.floor(r() * 2);
  for (let b = 0; b < NB; b++) {
    const a = (b / NB) * Math.PI * 2 + r() * 0.6, tilt = 0.55 + r() * 0.35, len = 2.6 + r() * 1.6;
    const p0 = trunkTop.clone().add(v3(0, -0.5 + r() * 0.6, 0));
    const dir = v3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
    const p1 = p0.clone().addScaledVector(dir, len * 0.5).add(v3(0, 0.2, 0)), p2 = p0.clone().addScaledVector(dir, len).add(v3(0, 0.55 + r() * 0.4, 0));
    wood.push(tubeUV([p0, p1, p2], 0.085, 0.025, 10, 7));
    const NS = 3 + Math.floor(r() * 2);
    for (let s = 0; s < NS; s++) {
      const t = 0.35 + (s / NS) * 0.6, q0 = new THREE.CatmullRomCurve3([p0, p1, p2]).getPointAt(t);
      const b2 = a + (r() - 0.5) * 1.8, l2 = 1.1 + r() * 0.9;
      const d2 = v3(Math.cos(b2) * 0.75, 0.55 + r() * 0.35, Math.sin(b2) * 0.75).normalize();
      const q2 = q0.clone().addScaledVector(d2, l2), q1 = q0.clone().lerp(q2, 0.5).add(v3(0, 0.1, 0));
      wood.push(tubeUV([q0, q1, q2], 0.03, 0.01, 6, 5));
      // twigs and the leaves left on them
      for (let k = 0; k < 3; k++) {
        const tw = q0.clone().lerp(q2, 0.45 + k * 0.25), tdir = v3(r() - 0.5, 0.3 + r() * 0.5, r() - 0.5).normalize();
        const te = tw.clone().addScaledVector(tdir, 0.45 + r() * 0.3);
        wood.push(tubeUV([tw, tw.clone().lerp(te, 0.5).add(v3(0, 0.03, 0)), te], 0.011, 0.004, 3, 4));
        leafAt(te, 0.42, 34 + Math.floor(r() * 20));
      }
      leafAt(q2, 0.55, (60 + Math.floor(r() * 30)) * (spring ? 1.6 : 1));
    }
    leafAt(p2, 0.7, spring ? 130 : 70);
  }
  const g = mergeGeometries(wood.map((w) => { const o = w.index ? w.toNonIndexed() : w; for (const k of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(k)) o.deleteAttribute(k); return o; }), false)!;
  return { wood: g, leafM, leafC };
});
export type TreeSpot = { at: V3; yaw: number; s: number; v: number };
/** tree pits along both sidewalks of the jam street (every ~9.5 m) */
export function streetTreeSpots(): TreeSpot[] {
  return memo("last:tree:spots", () => {
    const out: TreeSpot[] = [], r = rng(41);
    for (const side of [-1, 1]) for (let z = JAM.z0 + 3; z < JAM.z1 - 2; z += 9 + r() * 1.5) {
      out.push({ at: [JAM.x + side * (JAM.road + 1.7), JAM.curb, z + (r() - 0.5) * 0.8], yaw: r() * Math.PI * 2, s: 0.92 + r() * 0.2, v: Math.floor(r() * 3) });
    }
    return out;
  });
}
const barkMat = (tex: Record<string, THREE.Texture>) => memo("last:bark:mat", () => new THREE.MeshStandardMaterial({ map: tex["bark.diff"], normalMap: tex["bark.nor"], color: "#a8a096", roughness: 0.95 }));
const treeLeafMat = () => memo("last:tree:leafmat", () => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75, side: THREE.DoubleSide });
  // a touch of light through the leaves (thin): lift the back-lit side
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.12;");
  };
  m.customProgramCacheKey = () => "last-tree-leaf";
  return m;
});
/** autumn street trees at `spots` (default: both sidewalks of the jam street) */
export const StreetTrees: React.FC<{ spots?: TreeSpot[]; spring?: boolean; pits?: boolean }> = ({ spots = streetTreeSpots(), spring = false, pits = true }) => {
  const tex = useTex(["bark.diff", "bark.nor"]);
  const objs = useMemo(() => {
    if (!tex) return null;
    const g = new THREE.Group();
    for (let v = 0; v < 3; v++) {
      const T = treeGeo(v, spring), mine = spots.filter((s) => s.v === v);
      if (!mine.length) continue;
      const wood = new THREE.InstancedMesh(T.wood, barkMat(tex), mine.length);
      const leaves = new THREE.InstancedMesh(leafGeometry(), treeLeafMat(), mine.length * T.leafM.length);
      const m = new THREE.Matrix4(), w = new THREE.Matrix4();
      mine.forEach((s, i) => {
        w.compose(v3(...s.at), new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), s.yaw), v3(s.s, s.s, s.s));
        wood.setMatrixAt(i, w);
        T.leafM.forEach((lm, k) => { leaves.setMatrixAt(i * T.leafM.length + k, m.multiplyMatrices(w, lm)); leaves.setColorAt(i * T.leafM.length + k, T.leafC[k]); });
      });
      for (const o of [wood, leaves]) { o.instanceMatrix.needsUpdate = true; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.layers.set(NOINK); }
      if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
      g.add(wood, leaves);
    }
    // tree pits: a dark soil square with a few leaves (flush with the sidewalk, slightly above it)
    const pit = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.02, 1.2), new THREE.MeshStandardMaterial({ color: "#3e3226", roughness: 1 }), spots.length);
    spots.forEach((s, i) => pit.setMatrixAt(i, new THREE.Matrix4().makeTranslation(s.at[0], s.at[1] + 0.002, s.at[2])));
    pit.receiveShadow = true; pit.layers.set(NOINK);
    if (pits) g.add(pit);
    return g;
  }, [tex, spots, spring, pits]);
  return objs ? <primitive object={objs} dispose={null} /> : null;
};

// ---------------------------------------------------------------- leaves on the ground
const litterMat = () => memo("last:litter:mat", () => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  m.customProgramCacheKey = () => "last-litter";
  return m;
});
export type LitterArea = { x: [number, number]; z: [number, number]; y: number; n: number; drift?: number };
/** the jam street: drifts in the gutters (0.6 m from each curb), a thin cover across the asphalt, thick on the sidewalks */
export const JAM_LITTER: LitterArea[] = [
  { x: [JAM.x - JAM.road, JAM.x - JAM.road + 0.9], z: [JAM.z0, JAM.z1], y: 0, n: 9000, drift: -1 },
  { x: [JAM.x + JAM.road - 0.9, JAM.x + JAM.road], z: [JAM.z0, JAM.z1], y: 0, n: 9000, drift: 1 },
  { x: [JAM.x - JAM.road, JAM.x + JAM.road], z: [JAM.z0, JAM.z1], y: 0, n: 26000 },
  { x: [JAM.x - JAM.road - JAM.walk, JAM.x - JAM.road], z: [JAM.z0, JAM.z1], y: JAM.curb, n: 12000 },
  { x: [JAM.x + JAM.road, JAM.x + JAM.road + JAM.walk], z: [JAM.z0, JAM.z1], y: JAM.curb, n: 12000 },
];
/** fallen leaves lying in `areas` (drift -1 / +1: denser toward the low / high x edge) */
export const LeafLitter: React.FC<{ areas?: LitterArea[]; seed?: number }> = ({ areas = JAM_LITTER, seed = 5 }) => {
  const mesh = useMemo(() => {
    const total = areas.reduce((a, b) => a + b.n, 0), r = rng(seed);
    const im = new THREE.InstancedMesh(leafGeometry(), litterMat(), total);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    let i = 0;
    for (const a of areas) for (let k = 0; k < a.n; k++) {
      let u = r(), x = 0, z = 0;
      // patchy: leaves gather where the wind left them (a value-noise field), few in between
      for (let tries = 0; tries < 6; tries++) {
        u = r();
        if (a.drift) u = a.drift < 0 ? Math.pow(u, 2.2) : 1 - Math.pow(u, 2.2);
        x = a.x[0] + (a.x[1] - a.x[0]) * u; z = a.z[0] + (a.z[1] - a.z[0]) * r();
        const nz = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.37) * 2.1) * Math.cos(z * 0.53 + Math.sin(x * 0.61) * 1.7);
        if (r() < 0.12 + 0.88 * nz * nz) break;
      }
      const pile = a.drift ? 1 - Math.abs(u - (a.drift < 0 ? 0 : 1)) : 0;
      e.set((r() - 0.5) * 0.35, r() * Math.PI * 2, (r() - 0.5) * 0.35, "YXZ");
      const s = 0.07 + r() * 0.08;
      m.compose(v3(x, a.y + 0.006 + r() * 0.006 + pile * r() * 0.03, z), q.setFromEuler(e), v3(s, s, s));
      im.setMatrixAt(i, m);
      // lying leaves dry out: browner, duller than the ones still on the trees
      const pc = LEAF_COLS[Math.floor(r() * LEAF_COLS.length)];
      const old = a.y > 0.05 ? 0.15 + r() * 0.35 : 0.3 + r() * 0.45;
      im.setColorAt(i, c.set(pc).lerp(new THREE.Color("#6e4a2a"), old).multiplyScalar(0.62 + r() * 0.3));
      i++;
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; im.layers.set(NOINK);
    return im;
  }, [areas, seed]);
  return <primitive object={mesh} dispose={null} />;
};

/** leaves drifting down through a box [min, max] (fall ~0.9 m/s, flutter, tumbling); deterministic in f */
export const FallingLeaves: React.FC<{ f: number; box: [V3, V3]; n?: number; seed?: number; wind?: V3 }> = ({ f, box, n = 160, seed = 9, wind = [0.35, 0, 0.2] }) => {
  const data = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({ x: r(), z: r(), ph: r(), sp: 0.7 + r() * 0.5, fl: 0.5 + r() * 0.8, w: r() * 6.28, s: 0.08 + r() * 0.05, col: new THREE.Color(LEAF_COLS[Math.floor(r() * LEAF_COLS.length)]).multiplyScalar(0.85 + r() * 0.3) }));
  }, [n, seed]);
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(leafGeometry(), litterMat(), n);
    data.forEach((d, i) => m.setColorAt(i, d.col));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = true; m.frustumCulled = false; m.layers.set(NOINK);
    return m;
  }, [data, n]);
  const t = f / 30, [lo, hi] = box, H = hi[1] - lo[1];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  data.forEach((d, i) => {
    const fall = (d.ph * H + t * d.sp) % H, y = hi[1] - fall;
    const sw = Math.sin(t * 2.2 * d.fl + d.w);
    const x = lo[0] + d.x * (hi[0] - lo[0]) + sw * 0.25 + wind[0] * (fall / d.sp), z = lo[2] + d.z * (hi[2] - lo[2]) + Math.cos(t * 1.7 * d.fl + d.w) * 0.18 + wind[2] * (fall / d.sp);
    e.set(sw * 0.9 + d.w, t * 1.3 * d.fl + d.w, Math.cos(t * 2.0 * d.fl + d.w) * 0.8, "YXZ");
    m.compose(v3(x, y, z), q.setFromEuler(e), v3(d.s, d.s, d.s));
    im.setMatrixAt(i, m);
  });
  im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};
