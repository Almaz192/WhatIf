// What If 05 "No Sleep" (agent B): the small backyard wedding at golden hour (s5). Metres, y up, the couple stands at the
// origin facing +z (the camera). Behind them a wooden arch covered in flowers (peach / pink / cream blossoms + leaves),
// a white fence, a clapboard house on the left with a warm window, a row of trees (ten/backdropTrees), a painted
// sunset sky, a lawn (ten's grass PBR) with a cream aisle runner, string lights on two poles (glowing bulbs), and
// falling petals (<Petals>, a pure function of the frame). Render-safe: everything built once per page (memo).
import React from "react";
import * as THREE from "three";
import { usePBR, HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { memo, rng } from "../util";
import { BackTrees, TreeI } from "../ten/backdropTrees";
import { Parts, V3, box, rbox, cyl, plane, mergeAll, std, glow, canvasTex, StaticParts } from "./nightsKit";
import { add } from "../ten/motelKit";

export const WED = { archW: 0.88, archH: 2.15, archTop: 0.72, archZ: -0.7 };

// ---------------------------------------------------------------- textures
const skyTex = () => canvasTex("sl:wedsky", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#6f9ad8"); gr.addColorStop(0.35, "#c8b0d0"); gr.addColorStop(0.62, "#ffb98a"); gr.addColorStop(0.82, "#ffd9a0"); gr.addColorStop(1, "#ffe9bd");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const sun = g.createRadialGradient(380, 380, 4, 380, 380, 150); sun.addColorStop(0, "rgba(255,250,224,1)"); sun.addColorStop(0.2, "rgba(255,226,160,0.8)"); sun.addColorStop(1, "rgba(255,200,130,0)");
  g.fillStyle = sun; g.fillRect(200, 200, 360, 360);
  const r = rng(12);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,${200 + r() * 40},${180 + r() * 40},${0.25 + 0.25 * r()})`; const x = r() * 512, y = 150 + r() * 200; g.beginPath(); g.ellipse(x, y, 60 + r() * 70, 8 + r() * 8, 0, 0, Math.PI * 2); g.fill(); }
}, [1, 1]);
const runnerTex = () => canvasTex("sl:runner", 128, 256, (g) => {
  g.fillStyle = "#f2e8d2"; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "#c8a888"; g.lineWidth = 5; g.strokeRect(5, 0, 118, 256);
  g.fillStyle = "rgba(160,120,90,0.1)"; for (let i = 0; i < 40; i++) g.fillRect((i * 37) % 128, (i * 61) % 256, 2, 3);
}, [1, 1]);

// ---------------------------------------------------------------- the flower arch
const FLOWER_COLS = ["#f4a8b8", "#fff1e6", "#e0607a", "#c9a4e6", "#ffffff", "#f6d0dc"];
/** position + tangent along the arch (t 0..1: up the left post, over the top, down the right post) */
const archAt = (t: number): { p: V3; n: V3 } => {
  const { archW: w, archH: h, archTop: top } = WED;
  const L = h, A = Math.PI * Math.hypot(w, top) * 0.82, total = 2 * L + A, s = t * total;
  if (s < L) return { p: [-w, s, 0], n: [-1, 0, 0] };
  if (s > L + A) return { p: [w, h - (s - L - A), 0], n: [1, 0, 0] };
  const a = Math.PI - ((s - L) / A) * Math.PI;
  return { p: [w * Math.cos(a), h + top * Math.sin(a), 0], n: [Math.cos(a), Math.sin(a), 0] };
};
function archParts(): Parts {
  const P: Parts = {}, { archW: w, archH: h } = WED;
  // the wooden frame: two posts and the arc as short boxes
  for (const s of [-1, 1]) box(P, "wood", [s * w - 0.05, s * w + 0.05], [0, h], [-0.05, 0.05], 1);
  const N = 18;
  for (let i = 0; i < N; i++) {
    const t0 = 0.33 + (i / N) * 0.34, a = archAt(t0), b = archAt(t0 + 0.34 / N);
    const dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], len = Math.hypot(dx, dy) + 0.012;
    const g = new THREE.BoxGeometry(len, 0.1, 0.1); g.rotateZ(Math.atan2(dy, dx)); g.translate((a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2, 0);
    add(P, "wood", g);
  }
  // blossoms + leaves along the whole arch (thicker toward the top and the post tops), seeded
  const r = rng(77), G = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 230; i++) {
    const t = 0.02 + 0.96 * r(), { p, n } = archAt(t);
    const top = 1 - Math.abs(t - 0.5) * 2, dens = 0.25 + 0.75 * Math.pow(top, 0.6) + 0.1;
    if (r() > dens) continue;
    const sp = 0.1 + 0.09 * r(), off = (r() - 0.5) * 0.16, off2 = (r() - 0.5) * 0.16, big = r() < 0.5 ? 1 : 0.7;
    const col = FLOWER_COLS[Math.floor(r() * FLOWER_COLS.length)];
    const rr = (0.03 + 0.03 * r()) * big * (1 + 0.3 * top);
    const g = G.clone(); g.scale(rr, rr, rr); g.translate(p[0] + n[0] * off * 0.5 + (r() - 0.5) * 0.05, p[1] + n[1] * off + (r() - 0.5) * 0.05, off2 + sp * (r() - 0.5));
    add(P, `f${FLOWER_COLS.indexOf(col)}`, g);
    if (r() < 0.55) {
      const l = G.clone(); const lw = 0.05 + 0.04 * r(); l.scale(lw * 1.6, lw * 0.6, lw); l.rotateZ(r() * 3); l.translate(p[0] + (r() - 0.5) * 0.14, p[1] + (r() - 0.5) * 0.14, (r() - 0.5) * 0.14);
      add(P, "leaf", l);
    }
  }
  return P;
}
export const FlowerArch: React.FC = () => {
  const M = memo("sl:wed:archM", () => {
    const m: Record<string, THREE.Material> = { wood: std("#f1e8d6", 0.7), leaf: std("#4f8a46", 0.8) };
    FLOWER_COLS.forEach((c, i) => { m[`f${i}`] = std(c, 0.7); });
    return m;
  });
  return <group position={[0, 0, WED.archZ]}><StaticParts id="wedarch" build={archParts} mats={M} noCast={["leaf"]} /></group>;
};

// ---------------------------------------------------------------- the yard
function yardParts(): Parts {
  const P: Parts = {};
  // the white fence: boards with two rails, along x at z = -5; the house wall on the left (z = -9), a porch roof
  for (let x = -14; x < 14; x += 0.2) box(P, "fence", [x, x + 0.14], [0, 1.45], [-5.04, -5.0], 1);
  box(P, "fenceRail", [-14, 14], [0.35, 0.42], [-5.0, -4.95]); box(P, "fenceRail", [-14, 14], [1.1, 1.17], [-5.0, -4.95]);
  box(P, "step", [-1.2, 1.2], [0, 0.04], [-0.6, 3.5], 1);
  // the string-light poles (x = +-3.9 at z = -1.8) and the house corner on the left
  for (const x of [-3.9, 3.9]) { cyl(P, "pole", [x, 0, -1.8], 0.07, 0.06, 3.5, 10); box(P, "pole", [x - 0.12, x + 0.12], [3.45, 3.5], [-1.9, -1.7]); }
  box(P, "wallH", [-12, -4.6], [0, 5.6], [-9.0, -8.9], 1);
  box(P, "roof", [-12.3, -4.3], [5.6, 5.8], [-9.4, -8.5]);
  box(P, "wood", [-9.2, -7.4], [1.0, 2.4], [-8.9, -8.86]);
  box(P, "glassW", [-9.1, -7.5], [1.1, 2.3], [-8.86, -8.85]);
  box(P, "wood", [-8.36, -8.28], [1.0, 2.4], [-8.87, -8.84]);
  return P;
}
/** a strand of lights: a catenary between two points, bulbs every 0.28 m (glowing, additive-looking basic material) */
const Strand: React.FC<{ a: V3; b: V3; sag: number; k: number; wires?: boolean }> = ({ a, b, sag, k, wires = false }) => {
  const bulbs = memo(`sl:wed:strand:${a}:${b}:${sag}`, () => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.3), out: V3[] = [];
    for (let i = 0; i <= n; i++) { const u = i / n; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]); }
    return out;
  });
  const bm = memo("sl:wed:bulb", () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe3a0").multiplyScalar(2.6) }));
  const wire = memo("sl:wed:wire", () => std("#2a2420", 0.8));
  bm.color.set("#ffe3a0").multiplyScalar(2.6 * k);
  const sph = memo("sl:wed:bulbG", () => new THREE.SphereGeometry(0.05, 10, 8));
  return (
    <group>
      {bulbs.map((p, i) => <mesh key={i} geometry={sph} material={bm} position={p} />)}
      {wires ? bulbs.slice(1).map((p, i) => {
        const q = bulbs[i], len = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        return <mesh key={`w${i}`} material={wire} position={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]} rotation={[0, 0, Math.atan2(p[1] - q[1], p[0] - q[0])]}><boxGeometry args={[len, 0.014, 0.014]} /></mesh>;
      }) : null}
    </group>
  );
};
const TREES: TreeI[] = (() => {
  const r = rng(31), out: TreeI[] = [];
  const add = (x: number, z: number, sp: 0 | 1 | 2 | 3, s: number) => out.push({ x, y: 0, z, s, sy: 0.9 + r() * 0.2, yaw: r() * 6.28, sp, far: false, tint: r(), seed: Math.floor(r() * 1e9) });
  add(-3.2, -10, 0, 1.0); add(0.5, -12, 0, 1.3); add(4.5, -10.5, 3, 1.0); add(8.5, -11, 0, 1.2); add(12, -9, 1, 1.0); add(-13, -14, 0, 1.4); add(-7, -15, 3, 1.2); add(6.5, -16, 0, 1.5); add(-1, -18, 1, 1.2); add(11, -17, 0, 1.4);
  add(9, -7.5, 0, 0.85);
  return out;
})();

export const WeddingYard: React.FC<{ lights?: number }> = ({ lights = 1 }) => {
  const grass = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", roughness: "ten/grass004/roughness.jpg", repeat: [30, 30], color: "#8fbe5c" });
  const siding = usePBR({ albedo: "ten/woodsiding008/color.jpg", normal: "ten/woodsiding008/normal_gl.jpg", roughness: "ten/woodsiding008/roughness.jpg", repeat: [4, 2], color: "#e8dcc0" });
  const M = memo("sl:wed:yardM", () => ({
    fence: std("#f6f0e2", 0.6), fenceRail: std("#e8dfcc", 0.6), step: std("#b8a888", 0.9), pole: std("#6a4a30", 0.8), roof: std("#6a4a3a", 0.8),
    wood: std("#f1e8d6", 0.6), glassW: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc878").multiplyScalar(1.5) }),
  } as Record<string, THREE.Material>));
  const runner = memo("sl:wed:runnerM", () => new THREE.MeshStandardMaterial({ map: runnerTex(), roughness: 0.9 }));
  const sky = memo("sl:wed:skyM", () => new THREE.MeshBasicMaterial({ map: skyTex(), fog: false }));
  const Mx = { ...M, wallH: siding ?? std("#e8dcc0", 0.8) };
  return (
    <group>
      <LookRig look="golden" background={false} sunWorld={[0.75, 0.42, 0.7]} target={[0, 1.2, 0]} shadowSize={6} keyColor="#ffbb70" keyI={3.4} sky="#f0c8a8" ground="#7a6a48" fillI={0.9} />
      <mesh position={[0, 8, -30]} material={sky}><planeGeometry args={[90, 56]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -4]} material={grass ?? M.step} receiveShadow><planeGeometry args={[70, 60]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 2.2]} material={runner} receiveShadow><planeGeometry args={[1.3, 6]} /></mesh>
      <StaticParts id="wedyard" build={yardParts} mats={Mx} noCast={["fence", "fenceRail", "wallH", "roof", "glassW"]} />
      <BackTrees trees={TREES} id="wed" />
      <FlowerArch />
      <Strand a={[-3.9, 3.35, -1.8]} b={[3.9, 3.35, -1.8]} sag={0.55} k={lights} wires />
      <Strand a={[-3.9, 3.3, -1.75]} b={[-8.4, 4.3, -8.7]} sag={0.4} k={lights} />
      <Strand a={[3.9, 3.3, -1.75]} b={[1.0, 3.2, -4.9]} sag={0.2} k={lights} />
      <pointLight position={[0, 3.0, 0.6]} color="#ffd08a" intensity={1.6} distance={7} decay={1.4} />
    </group>
  );
};

// ---------------------------------------------------------------- petals
/** `n` petals falling through the frame: a pure function of the frame f (loops are not needed: the shot is 35 frames).
 *  Soft pink / cream / peach quads that tumble slowly; they start spread over the whole height so none pops in. */
export const Petals: React.FC<{ f: number; f0: number; n?: number; span?: V3; centre?: V3 }> = ({ f, f0, n = 70, span = [3.4, 5.5, 3.2], centre = [0, 2.2, 0.8] }) => {
  const mats = memo("sl:wed:petalM", () => ["#f6b6c6", "#fff1e8", "#f8c898", "#f4a0b4", "#fffbe0"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide, emissive: new THREE.Color(c), emissiveIntensity: 0.18 })));
  const geo = memo("sl:wed:petalG", () => { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(0.035, 0.004, 0.022); return g; });
  const data = memo(`sl:wed:petalD:${n}`, () => { const r = rng(5); return Array.from({ length: n }, () => ({ x: (r() - 0.5) * span[0], y: r() * span[1], z: (r() - 0.5) * span[2], v: 0.9 + r() * 0.9, sw: 0.1 + r() * 0.25, ph: r() * 6.28, sp: 1.5 + r() * 3, ax: r() * 6.28, c: Math.floor(r() * 5) })); });
  const t = (f - f0) / 30;
  return (
    <group>
      {data.map((p, i) => {
        const y = centre[1] + span[1] / 2 - ((p.y + p.v * t) % span[1]);
        return <mesh key={i} geometry={geo} material={mats[p.c]} position={[centre[0] + p.x + Math.sin(p.ph + t * 2.2) * p.sw, y, centre[2] + p.z + Math.cos(p.ph * 1.3 + t * 1.7) * p.sw * 0.6]} rotation={[p.ax + t * p.sp, p.ph, t * p.sp * 0.7]} />;
      })}
    </group>
  );
};

/** a small bouquet (peach / pink / cream blooms, leaves, a ribbon); the origin is the stem bottom, blooms up +y */
export const Bouquet: React.FC<{ m?: THREE.Matrix4; p?: V3; s?: number }> = ({ m, p = [0, 0, 0], s = 1 }) => {
  const G = memo("sl:wed:bqG", () => new THREE.SphereGeometry(1, 10, 8));
  const cols = FLOWER_COLS.map((c, i) => memo(`sl:wed:bq${i}`, () => std(c, 0.7)));
  const leaf = memo("sl:wed:bqLeaf", () => std("#4f8a46", 0.8)), rib = memo("sl:wed:bqRib", () => std("#fbf6ec", 0.5));
  const r = rng(4);
  const blooms = memo("sl:wed:bqD", () => Array.from({ length: 9 }, (_, i) => { const a = i * 2.4; const rad = i === 0 ? 0 : 0.055 + 0.02 * (i % 3); return [Math.cos(a) * rad, 0.1 + (i === 0 ? 0.04 : 0) + 0.015 * (i % 2), Math.sin(a) * rad, 0.04 + 0.01 * ((i * 7) % 3), i % 6] as [number, number, number, number, number]; }));
  void r;
  const inner = (
    <group scale={s}>
      {blooms.map((q, i) => <mesh key={i} geometry={G} material={cols[q[4]]} position={[q[0], q[1], q[2]]} scale={q[3]} castShadow />)}
      {[0, 1, 2, 3, 4].map((i) => <mesh key={`l${i}`} geometry={G} material={leaf} position={[Math.cos(i * 1.3) * 0.085, 0.07, Math.sin(i * 1.3) * 0.085]} scale={[0.05, 0.02, 0.035]} rotation={[0, -i * 1.3, 0.4]} />)}
      <mesh position={[0, 0.03, 0]} material={leaf}><cylinderGeometry args={[0.014, 0.02, 0.1, 8]} /></mesh>
      <mesh position={[0, 0.055, 0]} material={rib}><cylinderGeometry args={[0.03, 0.025, 0.03, 12]} /></mesh>
    </group>
  );
  return m ? <group matrixAutoUpdate={false} matrix={m}>{inner}</group> : <group position={p}>{inner}</group>;
};
void rbox; void plane; void mergeAll; void glow; void HDRI; void NOINK;
