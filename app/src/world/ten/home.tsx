// What If 04 "Ten Million" (agent A): his rented home in the small town, two years later (s8). The rooms are agent A's
// flat from What If 03 (world/last/home.tsx HomeFlat, read-only) set on the ground floor of a quiet street, with our
// own outside and props:
//   <SeasonView season>   what the windows show: a small-town street of painted houses and trees (a backdrop plane),
//                         a lawn, falling snow - season 0 = winter (snow on the roofs and the lawn, grey sky, flakes),
//                         1 = summer (blue sky, green trees, warm light). In between the snow melts away (time-lapse).
//   <Laptop>              a plain silver laptop (no logo): screen = a beach photo and a round button with a plane icon;
//                         `booked` 0..1 turns the button green with a check mark; the screen glows (a soft point light)
//   <Sunglasses>          the pair he puts on (dark lenses, dark frame), placed by a matrix or position/rotation
// HomeFlat local frame: metres, the facade (windows) is the plane z = 0, the rooms at z < 0, the outside at z > 0.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { memo, rng } from "../util";

type V3 = [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// ---------------------------------------------------------------- the view out of the windows
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => memo(`ten:home:${key}`, () => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});
/** a small-town street across the lawn: clapboard houses with pitched roofs, trees, a fence, sky */
function drawTown(g: CanvasRenderingContext2D, W: number, H: number, winter: boolean) {
  const r = rng(21);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.7);
  if (winter) { sky.addColorStop(0, "#9aa4b0"); sky.addColorStop(1, "#d6dae0"); } else { sky.addColorStop(0, "#5b93d6"); sky.addColorStop(1, "#cfe4f4"); }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (!winter) { // summer clouds
    g.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 6; i++) { const x = r() * W, y = H * (0.08 + r() * 0.2); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * 26 - 50, y + Math.sin(k) * 8, 22 + r() * 16, 0, Math.PI * 2); g.fill(); } }
  } else for (let i = 0; i < 6; i++) r();
  const base = H * 0.72;
  // far trees
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * W + r() * 30, h = 80 + r() * 90;
    g.fillStyle = winter ? "#6f6a66" : ["#3f6a34", "#4d7a3c", "#355c2d"][i % 3];
    if (winter) { g.fillRect(x - 3, base - h, 6, h); for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x, base - h * (0.3 + k * 0.1)); g.lineTo(x + (k % 2 ? 1 : -1) * (20 + r() * 20), base - h * (0.45 + k * 0.1)); g.lineWidth = 2; g.strokeStyle = "#6f6a66"; g.stroke(); } }
    else { g.beginPath(); g.ellipse(x, base - h * 0.62, h * 0.38, h * 0.48, 0, 0, Math.PI * 2); g.fill(); }
  }
  // houses
  const cols = ["#e9e1d0", "#c9d6dc", "#e8cf9e", "#d9a28a", "#eef0ea", "#b9c9a8"];
  for (let i = 0; i < 6; i++) {
    const w = 150 + r() * 60, x = 20 + i * (W / 6) + r() * 20, h = 110 + r() * 40, top = base - h;
    g.fillStyle = cols[i % cols.length]; g.fillRect(x, top, w, h);
    for (let y = top + 8; y < base; y += 9) { g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect(x, y, w, 2); }
    // roof
    g.fillStyle = winter ? "#f4f6f8" : ["#6a4a3c", "#4a4a52", "#7a3a2e"][i % 3];
    g.beginPath(); g.moveTo(x - 12, top + 2); g.lineTo(x + w / 2, top - 62 - r() * 12); g.lineTo(x + w + 12, top + 2); g.closePath(); g.fill();
    if (winter) { g.strokeStyle = "#b9c0c8"; g.lineWidth = 3; g.stroke(); }
    // windows + door
    g.fillStyle = "#3b4654";
    for (const fx of [0.18, 0.62]) for (const fy of [0.22, 0.58]) g.fillRect(x + w * fx, top + h * fy, w * 0.18, h * 0.22);
    g.fillStyle = "#5a3a2a"; g.fillRect(x + w * 0.42, top + h * 0.55, w * 0.14, h * 0.45);
  }
  // fence + ground
  g.fillStyle = winter ? "#eef1f4" : "#6e9446"; g.fillRect(0, base, W, H - base);
  g.fillStyle = winter ? "#d8dde2" : "#f2efe6";
  for (let x = 0; x < W; x += 18) g.fillRect(x, base - 26, 8, 30);
  g.fillRect(0, base - 18, W, 5);
}
const townTex = (winter: boolean) => canvasTex(`town:${winter}`, 1536, 768, (g) => drawTown(g, 1536, 768, winter));
const viewMat = (winter: boolean) => memo(`ten:home:viewMat:${winter}`, () => new THREE.MeshBasicMaterial({ map: townTex(winter), fog: false, transparent: !winter, depthWrite: winter }));
const lawnMat = () => memo("ten:home:lawn", () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95 }));
const snowMat = () => memo("ten:home:snow", () => new THREE.MeshBasicMaterial({ color: untone("#ffffff"), transparent: true, depthWrite: false }));
const snowGeo = () => memo("ten:home:snowGeo", () => new THREE.SphereGeometry(0.014, 6, 4));
const FLAKES = (() => { const r = rng(77); return Array.from({ length: 420 }, () => ({ x: -1 + r() * 11, z: 0.6 + r() * 7.5, y0: r(), v: 0.35 + r() * 0.35, w: r() * 6.28 })); })();
const snowMesh = () => memo("ten:home:snowMesh", () => {
  const m = new THREE.InstancedMesh(snowGeo(), snowMat(), FLAKES.length);
  m.frustumCulled = false; m.layers.set(NOINK); m.castShadow = false; m.receiveShadow = false;
  return m;
});
const _m = new THREE.Matrix4();
/** the view through the windows. season 0 winter .. 1 summer; f drives the falling snow */
export const SeasonView: React.FC<{ season: number; f: number }> = ({ season, f }) => {
  const s = clamp01(season);
  const snow = snowMesh(), sm = snowMat();
  const amount = clamp01(1 - s * 1.6);
  sm.opacity = 0.9 * amount;
  FLAKES.forEach((k, i) => {
    const y = 4.2 - ((k.y0 * 5 + (f / 30) * k.v) % 5);
    _m.makeTranslation(k.x + 0.15 * Math.sin(f / 20 + k.w), y - 0.5, k.z);
    snow.setMatrixAt(i, _m);
  });
  snow.count = amount > 0.01 ? FLAKES.length : 0;
  snow.instanceMatrix.needsUpdate = true;
  const vs = viewMat(false);
  vs.opacity = s;
  lawnMat().color.set("#e9eef2").lerp(new THREE.Color("#6f8f45"), s);
  return (
    <group>
      <mesh position={[4.5, 3.2, 16]} rotation={[0, Math.PI, 0]} material={viewMat(true)} layers={NOINK} renderOrder={-2}><planeGeometry args={[44, 22]} /></mesh>
      {s > 0.001 ? <mesh position={[4.5, 3.2, 15.5]} rotation={[0, Math.PI, 0]} material={vs} layers={NOINK} renderOrder={-1}><planeGeometry args={[44, 22]} /></mesh> : null}
      <mesh position={[4.5, -0.45, 8]} rotation={[-Math.PI / 2, 0, 0]} material={lawnMat()} receiveShadow layers={NOINK}><planeGeometry args={[40, 16]} /></mesh>
      <primitive object={snow} dispose={null} />
    </group>
  );
};

// ---------------------------------------------------------------- laptop
export const LAPTOP = { w: 0.32, d: 0.22, base: 0.016, lid: 0.006, scrW: 0.29, scrH: 0.18 };
function drawScreen(g: CanvasRenderingContext2D, W: number, H: number, booked: boolean) {
  // a beach photo filling the screen
  const sky = g.createLinearGradient(0, 0, 0, H * 0.55);
  sky.addColorStop(0, "#3d8fe0"); sky.addColorStop(1, "#bfe6f7");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(W * 0.78, H * 0.17, H * 0.07, 0, Math.PI * 2); g.fill();
  const sea = g.createLinearGradient(0, H * 0.5, 0, H * 0.72);
  sea.addColorStop(0, "#1fa3b8"); sea.addColorStop(1, "#59d4d0");
  g.fillStyle = sea; g.fillRect(0, H * 0.5, W, H * 0.24);
  g.fillStyle = "rgba(255,255,255,0.7)"; for (let i = 0; i < 9; i++) g.fillRect(W * (0.05 + i * 0.11), H * (0.6 + (i % 3) * 0.035), W * 0.06, 3);
  g.fillStyle = "#f1dca6"; g.beginPath(); g.moveTo(0, H * 0.7); g.quadraticCurveTo(W * 0.5, H * 0.66, W, H * 0.73); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  // a palm on the left
  g.strokeStyle = "#6b4a2a"; g.lineWidth = W * 0.016; g.beginPath(); g.moveTo(W * 0.14, H * 0.9); g.quadraticCurveTo(W * 0.1, H * 0.5, W * 0.2, H * 0.26); g.stroke();
  g.fillStyle = "#2f7a3a";
  for (let k = 0; k < 7; k++) { const a = -Math.PI * 0.95 + k * 0.42; g.beginPath(); g.ellipse(W * 0.2 + Math.cos(a) * W * 0.07, H * 0.26 + Math.sin(a) * H * 0.07, W * 0.08, H * 0.022, a, 0, Math.PI * 2); g.fill(); }
  // a dark top bar (a browser-ish frame without any text) and the round booking button with a plane / a check
  g.fillStyle = "rgba(20,26,34,0.85)"; g.fillRect(0, 0, W, H * 0.06);
  for (let i = 0; i < 3; i++) { g.fillStyle = ["#e86a5a", "#e8c25a", "#6ac46a"][i]; g.beginPath(); g.arc(W * (0.025 + i * 0.03), H * 0.03, H * 0.011, 0, Math.PI * 2); g.fill(); }
  const bx = W * 0.8, by = H * 0.84, br = H * 0.1;
  g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.arc(bx + 3, by + 4, br, 0, Math.PI * 2); g.fill();
  g.fillStyle = booked ? "#2fb35a" : "#2b6fe0"; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#ffffff"; g.fillStyle = "#ffffff"; g.lineWidth = br * 0.16; g.lineCap = "round"; g.lineJoin = "round";
  if (booked) { g.beginPath(); g.moveTo(bx - br * 0.45, by); g.lineTo(bx - br * 0.1, by + br * 0.35); g.lineTo(bx + br * 0.48, by - br * 0.35); g.stroke(); }
  else {
    // a plane seen from above, nose up-right
    g.save(); g.translate(bx, by); g.rotate(-Math.PI / 4); const s = br * 0.62;
    g.beginPath();
    g.moveTo(0, -s); g.quadraticCurveTo(s * 0.12, -s * 0.9, s * 0.12, -s * 0.3); g.lineTo(s * 0.95, s * 0.15); g.lineTo(s * 0.95, s * 0.32); g.lineTo(s * 0.12, s * 0.12);
    g.lineTo(s * 0.1, s * 0.68); g.lineTo(s * 0.36, s * 0.88); g.lineTo(s * 0.36, s * 0.98); g.lineTo(0, s * 0.9);
    g.lineTo(-s * 0.36, s * 0.98); g.lineTo(-s * 0.36, s * 0.88); g.lineTo(-s * 0.1, s * 0.68); g.lineTo(-s * 0.12, s * 0.12);
    g.lineTo(-s * 0.95, s * 0.32); g.lineTo(-s * 0.95, s * 0.15); g.lineTo(-s * 0.12, -s * 0.3); g.quadraticCurveTo(-s * 0.12, -s * 0.9, 0, -s);
    g.fill(); g.restore();
  }
}
const screenMat = (booked: boolean) => memo(`ten:home:screen:${booked}`, () => new THREE.MeshBasicMaterial({
  map: canvasTex(`screen:${booked}`, 1024, 636, (g) => drawScreen(g, 1024, 636, booked)), toneMapped: true, color: new THREE.Color(1.05, 1.05, 1.05),
}));
const lapMats = () => memo("ten:home:lap", () => ({
  alu: new THREE.MeshStandardMaterial({ color: "#c9ccd0", roughness: 0.35, metalness: 0.8 }),
  keys: new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  pad: new THREE.MeshStandardMaterial({ color: "#b7babe", roughness: 0.3, metalness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  bezel: new THREE.MeshStandardMaterial({ color: "#141518", roughness: 0.4 }),
}));
export type LaptopProps = { position: V3; rotY?: number; open?: number; booked?: number; press?: number; glow?: number };
/** origin: the middle of the base's bottom; the hinge at the back (-z), the keyboard toward +z (the user) */
export const Laptop: React.FC<LaptopProps> = ({ position, rotY = 0, open = 1, booked = 0, press = 0, glow = 1 }) => {
  const M = lapMats(), L = LAPTOP;
  const ang = (open * 108 * Math.PI) / 180;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, L.base / 2, 0]} material={M.alu} castShadow receiveShadow layers={NOINK}><boxGeometry args={[L.w, L.base, L.d]} /></mesh>
      <mesh position={[0, L.base + 0.0006, -0.025]} rotation={[-Math.PI / 2, 0, 0]} material={M.keys} layers={NOINK}><planeGeometry args={[L.w * 0.86, L.d * 0.42]} /></mesh>
      <mesh position={[0, L.base + 0.0006 - press * 0.0004, 0.068]} rotation={[-Math.PI / 2, 0, 0]} material={M.pad} layers={NOINK}><planeGeometry args={[L.w * 0.36, L.d * 0.3]} /></mesh>
      {/* lid hinged at the back edge; closed it lies on the base, open it tilts back by `ang` */}
      <group position={[0, L.base, -L.d / 2]}>
        <group rotation={[Math.PI / 2 - ang, 0, 0]}>
          <mesh position={[0, L.d / 2, -L.lid / 2]} material={M.alu} castShadow layers={NOINK}><boxGeometry args={[L.w, L.d, L.lid]} /></mesh>
          <mesh position={[0, L.d / 2, 0.0004]} material={M.bezel} layers={NOINK}><planeGeometry args={[L.w * 0.97, L.d * 0.95]} /></mesh>
          <mesh position={[0, L.d / 2 + 0.002, 0.0012]} material={screenMat(booked > 0.5)} layers={NOINK}><planeGeometry args={[L.scrW, L.scrH]} /></mesh>
          {glow > 0 ? <pointLight position={[0, L.d / 2, 0.25]} color="#bfe6ff" intensity={0.5 * glow} distance={1.4} decay={2} /> : null}
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- sunglasses
const shadeMats = () => memo("ten:home:shades", () => ({
  lens: new THREE.MeshStandardMaterial({ color: "#14181e", roughness: 0.08, metalness: 0.4 }),
  frame: new THREE.MeshStandardMaterial({ color: "#2a1e18", roughness: 0.4 }),
}));
/** a pair of sunglasses, origin at the bridge, lenses facing +z, temples toward -z (open) */
export const Sunglasses: React.FC<{ matrix?: THREE.Matrix4; position?: V3; rotation?: V3; fold?: number }> = ({ matrix, position, rotation, fold = 0 }) => {
  const M = shadeMats();
  const kids = (
    <>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.034, -0.004, 0]} scale={[1, 0.62, 0.18]} material={M.lens} castShadow layers={NOINK}><sphereGeometry args={[0.028, 16, 10]} /></mesh>
          <group position={[s * 0.064, 0.004, -0.004]} rotation={[0, s * fold * 1.4, 0]}>
            <mesh position={[0, 0, -0.06]} material={M.frame} layers={NOINK}><boxGeometry args={[0.004, 0.006, 0.12]} /></mesh>
          </group>
        </group>
      ))}
      <mesh position={[0, 0.006, 0.002]} material={M.frame} layers={NOINK}><boxGeometry args={[0.024, 0.005, 0.005]} /></mesh>
    </>
  );
  if (matrix) return <group matrixAutoUpdate={false} matrix={matrix}>{kids}</group>;
  return <group position={position} rotation={rotation}>{kids}</group>;
};
