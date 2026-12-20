// QA: find coplanar overlapping faces (z-fighting) in the scene BEFORE anyone sees them flicker (Almaz, 2026-12-19).
// Video 14 shipped two of them: the snow lawn ended exactly on the curb face (a white line crawling along every curb,
// in every video since 03 that reuses that street) and a door handle whose front face sat on the green wainscot's front
// face (a brown post jumping in front of / behind the green). A still frame hides both; a moving camera shows them.
//
// How: every visible world triangle (layer 0, in the camera's view, not a decal with polygonOffset, not a see-through
// no-depth layer) is bucketed by its plane (normal ~1 deg, offset `eps` m). Two triangles in the same plane, facing the
// same way, whose areas overlap by more than `minArea` m2 fight for the same pixels: the depth test picks a different
// winner every frame. Each pair of objects is reported once with the overlap area, a world point and its screen pixel.
// Usage: inputProps `{ "qa": { "coplanar": true } }` on any still (app/scripts/coplanar.sh does it and prints the list).
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { getInputProps } from "remotion";
import { NOINK } from "../../engine/ink";

type QA = { coplanar?: boolean | { eps?: number; minArea?: number; maxDist?: number; maxTris?: number } };
const qaOpts = () => (getInputProps() as { qa?: QA }).qa?.coplanar;

type Tri = { o: number; p: THREE.Vector3[]; n: THREE.Vector3; d: number };
type Owner = { name: string; color: string; pos: [number, number, number]; look: string };

const r3 = (v: THREE.Vector3): [number, number, number] => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];

function describe(o: THREE.Object3D, inst: number): Owner {
  const chain: string[] = [];
  for (let p: THREE.Object3D | null = o; p && chain.length < 4; p = p.parent) if (p.name) chain.push(p.name);
  const m = (Array.isArray((o as THREE.Mesh).material) ? ((o as THREE.Mesh).material as THREE.Material[])[0] : (o as THREE.Mesh).material) as THREE.MeshStandardMaterial;
  const g = (o as THREE.Mesh).geometry;
  const kind = g?.type?.replace("Geometry", "") ?? "mesh";
  const wp = new THREE.Vector3(); o.getWorldPosition(wp);
  return {
    name: `${chain.length ? chain.join("<") : "(unnamed)"} ${kind}${inst >= 0 ? `#${inst}` : ""}${m?.map ? " textured" : ""}`,
    color: m?.color ? `#${m.color.getHexString()}` : "?",
    pos: r3(wp),
    look: `${m?.uuid}`,
  };
}

// overlap area of two triangles given in 2D (Sutherland-Hodgman: clip A by the edges of B)
function clipArea(a: number[][], b: number[][]): [number, number, number, number[][]] {
  let poly = a;
  const ccw = (b[1][0] - b[0][0]) * (b[2][1] - b[0][1]) - (b[1][1] - b[0][1]) * (b[2][0] - b[0][0]) > 0 ? 1 : -1;
  for (let i = 0; i < 3 && poly.length; i++) {
    const [x1, y1] = b[i], [x2, y2] = b[(i + 1) % 3];
    const side = (p: number[]) => ccw * ((x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1));
    const out: number[][] = [];
    for (let j = 0; j < poly.length; j++) {
      const P = poly[j], Q = poly[(j + 1) % poly.length], sp = side(P), sq = side(Q);
      if (sp >= 0) out.push(P);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
    }
    poly = out;
  }
  if (poly.length < 3) return [0, 0, 0, []];
  let A = 0, cx = 0, cy = 0;
  for (let j = 0; j < poly.length; j++) {
    const [x0, y0] = poly[j], [x1, y1] = poly[(j + 1) % poly.length], c = x0 * y1 - x1 * y0;
    A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  }
  A /= 2;
  return Math.abs(A) < 1e-12 ? [0, 0, 0, []] : [Math.abs(A), cx / (6 * A), cy / (6 * A), poly];
}

export function findCoplanar(scene: THREE.Scene, camera: THREE.Camera, o: { eps?: number; minArea?: number; maxDist?: number; maxTris?: number } = {}) {
  const eps = o.eps ?? 0.004, minArea = o.minArea ?? 1e-4, maxDist = o.maxDist ?? 80, maxTris = o.maxTris ?? 600000;
  scene.updateMatrixWorld(true);   // objects mounted this frame still have identity matrices until the first render
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const camPos = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
  const owners: Owner[] = [], tris: Tri[] = [];
  const sphere = new THREE.Sphere(), M = new THREE.Matrix4(), IM = new THREE.Matrix4(), _toCam = new THREE.Vector3();
  let skipped = 0;
  scene.traverseVisible((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    if (!(obj.layers.mask & (1 | (1 << NOINK)))) return;   // What If draws the whole world on NOINK
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (mats.every((m) => !m.visible || m.polygonOffset || (m.transparent && !m.depthWrite) || !m.depthTest)) return;
    const g = mesh.geometry;
    const double = mats.some((m) => m.side !== THREE.FrontSide);
    if (!g.boundingSphere) g.computeBoundingSphere();
    const inst = (mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh) : null;
    const count = inst ? inst.count : 1;
    if (inst && count > 3000) { skipped++; return; }
    const pos = g.attributes.position as THREE.BufferAttribute, idx = g.index;
    const nTri = idx ? idx.count / 3 : pos.count / 3;
    for (let k = 0; k < count; k++) {
      M.copy(mesh.matrixWorld);
      if (inst) { inst.getMatrixAt(k, IM); M.multiply(IM); }
      sphere.copy(g.boundingSphere!).applyMatrix4(M);
      if (!frustum.intersectsSphere(sphere) || sphere.center.distanceTo(camPos) - sphere.radius > maxDist) continue;
      if (tris.length + nTri > maxTris) { skipped++; continue; }
      const oi = owners.length; owners.push(describe(obj, inst ? k : -1));
      for (let t = 0; t < nTri; t++) {
        const p = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, idx ? idx.getX(t * 3 + j) : t * 3 + j).applyMatrix4(M));
        const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
        const len = n.length();
        if (len < 2e-6) continue;                       // degenerate (or < 1 mm2)
        n.divideScalar(len);
        if (!double && n.dot(_toCam.subVectors(camPos, p[0])) <= 0) continue;   // facing away: culled, never seen
        tris.push({ o: oi, p, n, d: n.dot(p[0]) });
      }
    }
  });
  const dbg = (getInputProps() as { qa?: { plane?: number[] } }).qa?.plane;   // QA debug: [nx, ny, nz, d] -> list owners in that plane
  if (dbg) {
    const hit = new Map<number, number>();
    for (const t of tris) if (t.n.x * dbg[0] + t.n.y * dbg[1] + t.n.z * dbg[2] > 0.999 && Math.abs(t.d - dbg[3]) < 0.05) hit.set(t.o, (hit.get(t.o) ?? 0) + 1);
    console.log(`[coplanar-plane] ${JSON.stringify([...hit].map(([o, n]) => ({ n, ...owners[o] })))}`);
  }
  // bucket by plane: normal quantized to ~1 deg, offset to eps
  const q = (x: number) => Math.round(x * 60);
  const buckets = new Map<string, Tri[]>();
  for (const t of tris) {
    const key = `${q(t.n.x)},${q(t.n.y)},${q(t.n.z)}|${Math.floor(t.d / eps)}`;
    let b = buckets.get(key); if (!b) buckets.set(key, (b = [])); b.push(t);
  }
  // per pair of objects: total overlap, and the part of it that is on screen (a point of it nearest the camera)
  const pairs = new Map<string, { a: number; b: number; area: number; vis: number; c: THREE.Vector3 | null; cd: number }>();
  const W = 1080, H = 1920, sp = new THREE.Vector3();
  const onScreen = (w: THREE.Vector3) => { sp.copy(w).project(camera); return sp.z < 1 && sp.z > -1 && Math.abs(sp.x) <= 1 && Math.abs(sp.y) <= 1; };
  for (const [key, list] of buckets) {
    // the same plane may straddle two offset cells: also compare with the next cell
    const [nk, dk] = key.split("|");
    const next = buckets.get(`${nk}|${+dk + 1}`) ?? [];
    const all = list.concat(next);
    if (all.length < 2) continue;
    const n = all[0].n, u = new THREE.Vector3(), v = new THREE.Vector3();
    u.set(Math.abs(n.x) < 0.9 ? 1 : 0, Math.abs(n.x) < 0.9 ? 0 : 1, 0).cross(n).normalize(); v.crossVectors(n, u);
    const P = all.map((t) => t.p.map((p) => [p.dot(u), p.dot(v)]));
    const box = P.map((pp) => [Math.min(...pp.map((x) => x[0])), Math.max(...pp.map((x) => x[0])), Math.min(...pp.map((x) => x[1])), Math.max(...pp.map((x) => x[1]))]);
    const order = all.map((_, i) => i).sort((i, j) => box[i][0] - box[j][0]);
    for (let s = 0; s < order.length; s++) {
      const i = order[s];
      for (let e = s + 1; e < order.length; e++) {
        const j = order[e];
        if (box[j][0] >= box[i][1]) break;
        if (i >= list.length && j >= list.length) continue;               // both from the next cell: its own turn
        if (box[j][2] >= box[i][3] || box[i][2] >= box[j][3]) continue;
        const A = all[i], B = all[j];
        if (Math.abs(A.d - B.d) > eps || A.n.dot(B.n) < 0.9995) continue;
        const [area, cu, cv, poly] = clipArea(P[i], P[j]);
        if (area < 1e-6) continue;
        const k = A.o < B.o ? `${A.o}:${B.o}` : `${B.o}:${A.o}`;
        let pr = pairs.get(k);
        if (!pr) pairs.set(k, (pr = { a: Math.min(A.o, B.o), b: Math.max(A.o, B.o), area: 0, vis: 0, c: null, cd: 1e9 }));
        pr.area += area;
        // the overlap polygon (+ its centre, + points along long edges): which of it is on screen
        const pts = [[cu, cv], ...poly];
        for (let e2 = 0; e2 < poly.length; e2++) for (let s2 = 1; s2 < 8; s2++) { const p0 = poly[e2], p1 = poly[(e2 + 1) % poly.length]; pts.push([p0[0] + (p1[0] - p0[0]) * s2 / 8, p0[1] + (p1[1] - p0[1]) * s2 / 8]); }
        let seen = false;
        for (const [x, y] of pts) {
          const w = u.clone().multiplyScalar(x).addScaledVector(v, y).addScaledVector(n, (A.d + B.d) / 2);
          if (!onScreen(w)) continue;
          seen = true;
          const dd = w.distanceTo(camPos);
          if (dd < pr.cd) { pr.cd = dd; pr.c = w; }
        }
        if (seen) pr.vis += area;
      }
    }
  }
  // only overlaps that are on screen; pairs of the same colour + texture shade alike (the fight is invisible): listed last
  const found = [...pairs.values()].filter((p) => p.vis >= minArea && p.c).map((p) => {
    const s = p.c!.clone().project(camera);
    const px = [Math.round((s.x * 0.5 + 0.5) * W), Math.round((0.5 - s.y * 0.5) * H)];
    const A = owners[p.a], B = owners[p.b];
    return { areaCm2: +(p.vis * 1e4).toFixed(1), at: r3(p.c!), px, dist: +p.cd.toFixed(1), same: A.look === B.look, a: A, b: B };
  }).sort((x, y) => (+x.same - +y.same) || x.dist - y.dist);
  return { tris: tris.length, skipped, found };
}

/** QA hook (Post): logs `[coplanar] {...}` whenever the set of meshes changes; the last line of a still is the answer */
export function useCoplanarQA(scene: THREE.Scene, camera: THREE.Camera) {
  const opt = qaOpts();
  const last = useRef({ sig: "" }).current;
  useFrame(() => {
    if (!opt) return;
    let n = 0; scene.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) n++; });
    const sig = `${n}|${camera.matrixWorld.elements.map((x) => x.toFixed(3)).join(",")}`;
    if (sig === last.sig) return;
    last.sig = sig;
    const r = findCoplanar(scene, camera, typeof opt === "object" ? opt : {});
    console.log(`[coplanar] ${JSON.stringify(r)}`);
  });
}
