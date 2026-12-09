// What If 05 "No Sleep" (agent E): what the old couple's bedroom window shows at night (window in the left wall x = -2.3
// of oldRoom.tsx, looking toward -x): a painted night dome (stars, a moon, a far tree line and dark houses with a few warm
// windows), the lawn, the sidewalk and the road as dark painted planes, houses across the street (facade textures with
// two or three warm windows), trees, and ONE real streetlamp with a glow + a warm pool on the road. Everything is
// unlit (MeshBasic, colours painted for night) so the street never depends on the room's lights; nothing moves, nothing
// has thin far geometry (windows are texture, not meshes) -> no shimmer. Units: metres, floor of the room y = 0,
// the lawn at y = -0.4 (the house stands a step above the garden).
// Render-safe: textures / geometry are made in memo, materials in useMemo, everything else is written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo } from "../util";
import { Glow, OLD } from "./oldRoom";

type V3 = [number, number, number];
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const GROUND_Y = -0.4;
/** the streetlamp the window looks at (world position of its base) */
export const LAMP_BASE: V3 = [-7.0, GROUND_Y, -14.7];
export const LAMP_H = 3.4;
/** the other lamps down the street (glow + pole only) */
const LAMPS_FAR: V3[] = [[-7.0, GROUND_Y, 3.5], [-7.0, GROUND_Y, -22], [-16.0, GROUND_Y, -15], [-16.0, GROUND_Y, -2]];

function tex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, mip = true) {
  return memo(`oldView:${key}`, () => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = mip;
    return t;
  });
}

/** the night dome: equirect, its centre u = 0.5 faces out of the window (-x); horizon at v = 0.5 */
const domeTex = () => tex("dome", 2048, 1024, (g) => {
  const W = 2048, H = 1024, hz = H / 2;
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, "#070d1f"); sky.addColorStop(0.55, "#101c3c"); sky.addColorStop(0.9, "#1e2f55"); sky.addColorStop(1, "#2c3d66");
  g.fillStyle = sky; g.fillRect(0, 0, W, hz);
  for (let i = 0; i < 420; i++) { const x = rnd(i) * W, y = rnd(i + 9) * hz * 0.85, r = 0.6 + rnd(i + 3) * 1.4; g.fillStyle = `rgba(255,248,230,${0.25 + 0.6 * rnd(i + 5)})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  const mx = W * 0.5 - 210, my = H * 0.27;                                            // the moon, up and a little to the side
  const halo = g.createRadialGradient(mx, my, 0, mx, my, 170);
  halo.addColorStop(0, "rgba(190,210,255,0.5)"); halo.addColorStop(0.3, "rgba(150,180,255,0.18)"); halo.addColorStop(1, "rgba(120,150,230,0)");
  g.fillStyle = halo; g.fillRect(mx - 200, my - 200, 400, 400);
  g.fillStyle = "#f2f0e2"; g.beginPath(); g.arc(mx, my, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(160,170,190,0.4)"; for (const [dx, dy, r] of [[-10, -6, 8], [9, 8, 6], [4, -14, 5]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "rgba(60,80,130,0.35)"; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(rnd(i + 40) * W, 120 + rnd(i + 44) * 190, 150 + rnd(i + 48) * 120, 10 + rnd(i + 52) * 8, 0, 0, Math.PI * 2); g.fill(); }
  // far hills / tree line (dark), then a row of far houses with a couple of lit windows
  const gr = g.createLinearGradient(0, hz, 0, H); gr.addColorStop(0, "#142030"); gr.addColorStop(1, "#0b121c");
  g.fillStyle = gr; g.fillRect(0, hz - 1, W, H - hz + 1);
  g.fillStyle = "#101b2a";
  for (let x = -20; x < W + 40; x += 22) { g.beginPath(); g.arc(x, hz - 6 - rnd(x) * 22, 22 + rnd(x + 1) * 20, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 34; i++) {
    const w = 46 + rnd(i + 2) * 26, x = i * 62 - 10 + rnd(i) * 14, top = hz - 22 + rnd(i + 4) * 8;
    g.fillStyle = "#0e1726"; g.fillRect(x, top, w, hz + 20 - top);
    g.fillStyle = "#0a111d"; g.beginPath(); g.moveTo(x - 5, top + 1); g.lineTo(x + w / 2, top - 20 - rnd(i) * 8); g.lineTo(x + w + 5, top + 1); g.fill();
    for (let k = 0; k < 2; k++) { const lit = rnd(i * 3 + k + 70) > 0.88; g.fillStyle = lit ? "#e7b25f" : "#18233a"; g.fillRect(x + 8 + k * (w - 26), top + 9, 9, 10); }
  }
  g.fillStyle = "#0c1520"; g.fillRect(0, hz + 14, W, H - hz);
});
/** the face of a house across the street (facing +x, toward the bedroom): a wall, a porch, windows (a few lit) */
const facadeTex = (k: number) => tex(`facade${k}`, 512, 384, (g) => {
  const walls = ["#38425a", "#40485c", "#34455a", "#463f55"];
  g.fillStyle = walls[k % 4]; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let y = 0; y < 384; y += 10) g.fillRect(0, y, 512, 2);
  const lit = [[0, 1, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0], [0, 0, 1, 0, 0, 1], [1, 0, 0, 0, 0, 0]][k % 4];
  let n = 0;
  for (const [x, y] of [[70, 70], [330, 70], [70, 220], [330, 220]]) {
    g.fillStyle = "#1a2033"; g.fillRect(x - 4, y - 4, 100, 108);
    g.fillStyle = lit[n % 6] ? "#f0b868" : "#121826"; g.fillRect(x, y, 92, 100);
    if (lit[n % 6]) { g.fillStyle = "rgba(255,225,170,0.5)"; g.fillRect(x + 6, y + 6, 80, 40); }
    g.fillStyle = "#1a2033"; g.fillRect(x + 44, y, 4, 100); g.fillRect(x, y + 48, 92, 4);
    n++;
  }
  g.fillStyle = "#1c2236"; g.fillRect(212, 240, 88, 144); g.fillStyle = "#2a3350"; g.fillRect(218, 246, 76, 138);
  g.fillStyle = "#2b3148"; g.fillRect(180, 226, 152, 12);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${0.12 * rnd(i)})`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 384, 2, 2); }
});
/** a warm pool of streetlight on the asphalt (additive) */
const poolTex = () => tex("pool", 256, 256, (g) => {
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,190,110,0.9)"); r.addColorStop(0.35, "rgba(255,170,90,0.35)"); r.addColorStop(1, "rgba(255,150,70,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
}, false);

const flat = (c: string) => new THREE.MeshBasicMaterial({ color: c, fog: false });

/** a round deciduous tree: trunk + three lumpy crowns (unlit, two tones) */
const Tree: React.FC<{ position: V3; s?: number; seed?: number }> = ({ position, s = 1, seed = 0 }) => {
  const m = useMemo(() => ({ trunk: flat("#1a1a22"), lo: flat("#14261f"), hi: flat("#1f3a2d") }), []);
  const crowns = memo(`oldTreeCrown${seed}`, () => {
    const out: THREE.BufferGeometry[] = [];
    [[0, 3.6, 0, 1.7], [0.9, 3.1, 0.3, 1.3], [-0.8, 3.2, -0.4, 1.4]].forEach(([x, y, z, r], i) => {
      const g = new THREE.IcosahedronGeometry(r as number, 2);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < p.count; j++) { const l = 1 + 0.12 * Math.sin(p.getX(j) * 3 + seed + i) * Math.sin(p.getZ(j) * 3.3 + i * 2); p.setXYZ(j, p.getX(j) * l, p.getY(j) * l * 0.85, p.getZ(j) * l); }
      g.translate(x as number, y as number, z as number);
      out.push(g);
    });
    return out;
  });
  return (
    <group position={position} scale={s}>
      <mesh geometry={memo("oldTreeTrunk", () => new THREE.CylinderGeometry(0.16, 0.26, 3.2, 8).translate(0, 1.6, 0))} material={m.trunk} />
      <mesh geometry={crowns[0]} material={m.hi} /><mesh geometry={crowns[1]} material={m.lo} /><mesh geometry={crowns[2]} material={m.lo} />
    </group>
  );
};

type Mats = Record<string, THREE.Material>;
/** a streetlamp: a pole, an arm over the road (toward -x), a lantern with a bulb, a halo, and (the near one) a warm pool on the road */
const Lamp: React.FC<{ at: V3; lamp: number; pool: boolean; M: Mats }> = ({ at, lamp, pool, M }) => (
  <group position={at}>
    <mesh geometry={memo("oldPole", () => new THREE.CylinderGeometry(0.07, 0.11, LAMP_H, 10).translate(0, LAMP_H / 2, 0))} material={M.pole} />
    <mesh geometry={memo("oldArm", () => new THREE.CylinderGeometry(0.045, 0.05, 1.2, 8).rotateZ(Math.PI / 2).translate(-0.55, LAMP_H - 0.06, 0))} material={M.pole} />
    <mesh geometry={memo("oldHead", () => new THREE.CylinderGeometry(0.34, 0.16, 0.2, 14).translate(-1.1, LAMP_H, 0))} material={M.pole} />
    <mesh geometry={memo("oldBulb", () => new THREE.SphereGeometry(0.13, 14, 10).translate(-1.1, LAMP_H - 0.16, 0))} material={M.bulb} />
    {lamp > 0 && <Glow position={[-1.1, LAMP_H - 0.16, 0]} size={pool ? 4.4 : 3.2} color="#ffb060" opacity={0.85 * lamp} />}
    {pool && <mesh geometry={memo("oldPoolRoad", () => new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2))} material={M.pool} position={[-1.7, 0.02, 0]} renderOrder={2} />}
  </group>
);

/** the night street seen from the old couple's window. `lamp` 0..1 = the streetlamp's glow (steady, never flickers) */
export const OldView: React.FC<{ lamp?: number }> = ({ lamp = 1 }) => {
  const M = useMemo(() => ({
    dome: new THREE.MeshBasicMaterial({ map: domeTex(), side: THREE.BackSide, depthWrite: false, fog: false }),
    lawn: flat("#16241f"), walk: flat("#2c303c"), road: flat("#1b1e27"), line: flat("#4a4a46"),
    pole: flat("#14161c"), bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.3, 1.4), fog: false }),
    roof: flat("#141a28"), wall: flat("#202a40"), step: flat("#2a2f3e"),
    pool: new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  }), []);
  M.pool.opacity = 0.75 * lamp;
  const facades = useMemo(() => [0, 1, 2, 3].map((k) => new THREE.MeshBasicMaterial({ map: facadeTex(k), fog: false })), []);
  const [lx, ly, lz] = LAMP_BASE;
  const houses: { z: number; w: number; k: number; x: number }[] = [
    { z: -14, w: 9, k: 0, x: -24 }, { z: -3, w: 10, k: 1, x: -26 }, { z: 9, w: 9, k: 2, x: -24 }, { z: 20, w: 10, k: 3, x: -27 }, { z: -26, w: 9, k: 3, x: -25 }, { z: -38, w: 10, k: 1, x: -27 },
  ];
  return (
    <group>
      <mesh geometry={memo("oldDome", () => new THREE.SphereGeometry(90, 48, 24))} material={M.dome} position={[-10, GROUND_Y, -1]} rotation={[0, Math.PI, 0]} renderOrder={-1} />
      {/* the ground: lawn under the window, the sidewalk, the road with a faded centre line, the lawns across */}
      <mesh geometry={memo("oldLawn", () => new THREE.PlaneGeometry(70, 120).rotateX(-Math.PI / 2))} material={M.lawn} position={[-37, GROUND_Y - 0.01, 0]} />
      <mesh geometry={memo("oldWalk", () => new THREE.PlaneGeometry(2.0, 120).rotateX(-Math.PI / 2))} material={M.walk} position={[-6.2, GROUND_Y + 0.004, 0]} />
      <mesh geometry={memo("oldRoad", () => new THREE.PlaneGeometry(8, 120).rotateX(-Math.PI / 2))} material={M.road} position={[-11.2, GROUND_Y + 0.008, 0]} />
      <mesh geometry={memo("oldLine", () => new THREE.PlaneGeometry(0.14, 120).rotateX(-Math.PI / 2))} material={M.line} position={[-11.2, GROUND_Y + 0.012, 0]} />
      <mesh geometry={memo("oldWalk2", () => new THREE.PlaneGeometry(2.0, 120).rotateX(-Math.PI / 2))} material={M.walk} position={[-16.2, GROUND_Y + 0.004, 0]} />
      {/* houses across the street: a facade plane, a dark roof, a porch step */}
      {houses.map((h, i) => (
        <group key={i} position={[h.x, GROUND_Y, h.z]}>
          <mesh geometry={memo(`oldFac${i}`, () => new THREE.PlaneGeometry(h.w, h.w * 0.75))} material={facades[h.k]} position={[0, h.w * 0.375, 0]} rotation={[0, Math.PI / 2, 0]} />
          <mesh geometry={memo(`oldBody${i}`, () => new THREE.BoxGeometry(7, h.w * 0.75, h.w))} material={M.wall} position={[-3.6, h.w * 0.375, 0]} />
          <mesh geometry={memo(`oldRoof${i}`, () => { const s = new THREE.Shape(); s.moveTo(-h.w / 2 - 0.5, 0); s.lineTo(0, 2.6); s.lineTo(h.w / 2 + 0.5, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 7.4, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-7.2, 0, 0); return g; })} material={M.roof} position={[0, h.w * 0.75, 0]} />
        </group>
      ))}
      <Tree position={[-4.4, GROUND_Y, 4.5]} s={1.15} seed={1} /><Tree position={[-5.0, GROUND_Y, -17]} s={1.0} seed={2} />
      <Tree position={[-18, GROUND_Y, -10]} s={1.2} seed={3} /><Tree position={[-18.5, GROUND_Y, 5]} s={1.0} seed={4} /><Tree position={[-4.6, GROUND_Y, -24]} s={1.3} seed={5} />
      {/* the streetlamps: the near one (the window looks at it) has a warm pool on the road */}
      {LAMPS_FAR.map((p, i) => <Lamp key={i} at={p} lamp={lamp * 0.9} pool={false} M={M} />)}
      <Lamp at={[lx, ly, lz]} lamp={lamp} pool M={M} />
    </group>
  );
};
void OLD;
