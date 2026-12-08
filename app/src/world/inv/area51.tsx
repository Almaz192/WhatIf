// What If 02 "Invisible", segment 4 (Area 51, agent D): the shared kit of the Area 51 sets (thermal patch with its own
// per-set uniform, canvas textures: the RESTRICTED AREA sign, chain link, hazard stripes, lab wall panels, console
// screens) and the geometry of the desert base (fence, gate gantry with the hanging sign and a boom barrier, gate
// watchtower, quonset hangar, floodlight poles, far mesas, dry bushes, a tumbleweed). The night base itself is
// area51_base.tsx (draft 2), the vehicles area51_vehicles.tsx. Real metres; world on NOINK (no ink outlines).
// Render-safe: geometry and canvas maps are built once per page (memo); materials per mount (useMemo); everything that
// moves is placed during render.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";
import { useAsset } from "../../engine/assets";
import { THERMAL_GLSL } from "../thermal";
import { memo, mat4, rng } from "../util";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- thermal (own uniform per set mount)
/** one pair of thermal uniforms per mounted set (two canvases in a dissolve can show different values) */
export type ThermalU = { uThermal: { value: number }; uThermalCold: { value: number } };
export const newThermal = (): ThermalU => ({ uThermal: { value: 0 }, uThermalCold: { value: 0.5 } });
type Shader = { uniforms: Record<string, THREE.IUniform>; fragmentShader: string };
/** thermal.tsx worldPatch, but bound to this set's own uniforms; `heat` lifts the material up the iron palette */
export function thermalPatch(sh: Shader, u: ThermalU, heat = 0) {
  sh.uniforms.uThermal = u.uThermal;
  sh.uniforms.uThermalCold = u.uThermalCold;
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", `#include <common>\n${THERMAL_GLSL}`)
    .replace("#include <dithering_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, wiThermalCold(gl_FragColor.rgb, ${heat.toFixed(3)}), uThermal);\n#include <dithering_fragment>`);
}
export type StdOpt = {
  color?: THREE.ColorRepresentation; rough?: number; metal?: number; map?: THREE.Texture | null; normalMap?: THREE.Texture | null;
  normalScale?: number; emissive?: THREE.ColorRepresentation; emissiveI?: number; emissiveMap?: THREE.Texture | null;
  alphaMap?: THREE.Texture | null; alphaTest?: number; side?: THREE.Side; env?: number; heat?: number; key: string;
  transparent?: boolean; opacity?: number;
};
/** MeshStandardMaterial (+ the set's thermal patch when `u` is given) */
export function stdMat(o: StdOpt, u?: ThermalU) {
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, map: o.map ?? null, normalMap: o.normalMap ?? null,
    emissive: o.emissive ?? 0x000000, emissiveIntensity: o.emissiveI ?? 1, emissiveMap: o.emissiveMap ?? null,
    alphaMap: o.alphaMap ?? null, alphaTest: o.alphaTest ?? 0, side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? 1,
    transparent: o.transparent ?? false, opacity: o.opacity ?? 1,
  });
  if (o.normalScale !== undefined) m.normalScale.set(o.normalScale, o.normalScale);
  if (u) {
    m.onBeforeCompile = (sh) => thermalPatch(sh, u, o.heat ?? 0);
    m.customProgramCacheKey = () => `a51-${o.key}-${(o.heat ?? 0).toFixed(2)}`;
  }
  return m;
}
/** an additive glow material (lamp halos, beams, screens): colour x intensity, optional map, ignores fog */
export function glowMat(color: THREE.ColorRepresentation, intensity: number, map?: THREE.Texture | null, side: THREE.Side = THREE.FrontSide) {
  const m = new THREE.MeshBasicMaterial({ color, map: map ?? null, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side, toneMapped: true });
  m.color.multiplyScalar(intensity);
  return m;
}

// ---------------------------------------------------------------- canvas maps
const cv = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true, wrap = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const SIGN_FONT = "A51Sign";
/** the sign font (Montserrat Black, already in public/fonts); holds the render until it is in */
export function useSignFont() {
  return useAsset<boolean>("a51-font", async () => {
    const f = new FontFace(SIGN_FONT, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" });
    await f.load();
    (document.fonts as unknown as { add: (x: FontFace) => void }).add(f);
    return true;
  });
}
/** "RESTRICTED AREA": white enamel board, red letters, red border, two bolts; a little weathering. No threats. */
export const signTex = () => memo("a51-sign", () => cv(1024, 384, (g) => {
  g.fillStyle = "#f3efe4"; g.fillRect(0, 0, 1024, 384);
  const r = rng(7);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,90,60,${0.03 + r() * 0.05})`; g.fillRect(r() * 1024, r() * 384, 2 + r() * 10, 1 + r() * 4); }
  g.strokeStyle = "#b8231c"; g.lineWidth = 22; g.strokeRect(26, 26, 972, 332);
  g.fillStyle = "#b8231c"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 132px ${SIGN_FONT}, Arial Black, sans-serif`; g.fillText("RESTRICTED", 512, 150);
  g.font = `900 118px ${SIGN_FONT}, Arial Black, sans-serif`; g.fillText("AREA", 512, 272);
  g.fillStyle = "#6d6a64"; for (const x of [70, 954]) { g.beginPath(); g.arc(x, 192, 11, 0, 7); g.fill(); }
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "rgba(255,255,255,0.0)"); gr.addColorStop(1, "rgba(90,60,30,0.12)");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 384);
}, true, false));
/** chain link: transparent diamonds of galvanised wire (alpha in the red channel of the alpha map) */
export const chainTex = () => memo("a51-chain", () => cv(128, 128, (g) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#fff"; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 128); g.moveTo(128, 0); g.lineTo(0, 128);
  g.moveTo(-64, 64); g.lineTo(64, -64); g.moveTo(64, 192); g.lineTo(192, 64); g.moveTo(-64, 64); g.lineTo(64, 192); g.moveTo(64, -64); g.lineTo(192, 64);
  g.stroke();
}, false));
/** diagonal stripes (barrier arm, hazard bands) */
export const stripeTex = (a: string, b: string, n = 6) => memo(`a51-stripe:${a}:${b}:${n}`, () => cv(256, 64, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 64);
  g.fillStyle = b; const w = 256 / n;
  for (let i = -1; i <= n; i++) { g.beginPath(); g.moveTo(i * w, 64); g.lineTo(i * w + w / 2, 64); g.lineTo(i * w + w / 2 + 32, 0); g.lineTo(i * w + 32, 0); g.fill(); }
}));
/** corrugated metal: a normal map of sinusoidal ribs along u */
export const ribNormal = () => memo("a51-ribs", () => cv(128, 8, (g) => {
  for (let x = 0; x < 128; x++) { const s = Math.cos((x / 128) * Math.PI * 2 * 4); const nx = Math.round(128 + 110 * s); g.fillStyle = `rgb(${nx},128,${Math.round(255 - 60 * Math.abs(s))})`; g.fillRect(x, 0, 1, 8); }
}, false));
/** lab wall panels: off-white with seams, screw dots and faint smudges (diffuse) */
export const panelTex = () => memo("a51-panel", () => cv(512, 512, (g) => {
  g.fillStyle = "#e9ecec"; g.fillRect(0, 0, 512, 512);
  const r = rng(11);
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(110,120,125,${0.015 + r() * 0.025})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 50, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "#a9b0b2"; g.lineWidth = 4; g.strokeRect(2, 2, 508, 508);
  g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.strokeRect(6, 6, 500, 500);
  g.fillStyle = "#8d9496"; for (const x of [22, 490]) for (const y of [22, 256, 490]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
}));
/** console screen: dark glass with abstract blue / green graph lines and blips (no text) */
export const screenTex = (seed: number) => memo(`a51-screen:${seed}`, () => cv(256, 160, (g) => {
  g.fillStyle = "#06121c"; g.fillRect(0, 0, 256, 160);
  const r = rng(seed);
  g.strokeStyle = "rgba(80,170,220,0.35)"; g.lineWidth = 1;
  for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); }
  for (let y = 0; y < 160; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (let k = 0; k < 2; k++) {
    g.strokeStyle = k ? "#7ff0c0" : "#62c8ff"; g.lineWidth = 3; g.beginPath();
    const ph = r() * 6, a = 18 + r() * 25, fr = 0.03 + r() * 0.05;
    for (let x = 0; x <= 256; x += 4) { const y = 80 + a * Math.sin(x * fr + ph) + 10 * Math.sin(x * fr * 3.3 + ph * 2); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  g.fillStyle = "#ffcf5a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(20 + r() * 216, 20 + r() * 120, 3 + r() * 3, 0, 7); g.fill(); }
}));
/** soft round glow sprite (lamp halos) */
export const haloTex = () => memo("a51-halo", () => cv(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,255,255,0.5)"); gr.addColorStop(0.55, "rgba(255,255,255,0.08)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
}, true, false));
/** a searchlight beam: bright along the axis, fading to the far end and to the edges (u across, v along) */
export const beamTex = () => memo("a51-beam", () => cv(64, 256, (g) => {
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) {
    const v = y / 255, u = Math.abs(x / 63 - 0.5) * 2, a = Math.pow(1 - v, 1.6) * Math.pow(1 - u, 2.2);
    g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.fillRect(x, y, 1, 1);
  }
}, true, false));

/** scale a geometry's uv so a texture repeats every `m` metres along its own size */
export function uvScale<T extends THREE.BufferGeometry>(g: T, su: number, sv: number): T {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
  return g;
}
export type Parts = Record<string, THREE.BufferGeometry[]>;
export const addBox = (P: Parts, k: string, c: V3, s: V3, rot: V3 = [0, 0, 0]) => {
  const g = new THREE.BoxGeometry(...s);
  g.applyMatrix4(mat4(c, rot));
  (P[k] ??= []).push(g);
};
export const addCyl = (P: Parts, k: string, a: V3, b: V3, r: number, seg = 10, r2?: number) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r2 ?? r, r, L, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  (P[k] ??= []).push(g);
};
export const mergeParts = (P: Parts) => {
  const out: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) {
    const clean = gs.map((g) => { const h = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(h.attributes)) if (a !== "position" && a !== "normal" && a !== "uv") h.deleteAttribute(a); if (!h.attributes.uv) h.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2)); return h; });
    out[k] = mergeGeometries(clean, false)!;
  }
  return out;
};

// ---------------------------------------------------------------- the desert base (layout)
/** gate at the origin: fence along x at z = 0, the base is z < 0, the road runs along z */
export const DESERT = {
  gateHalf: 2.3, gantryX: 2.65, signY: 3.72, armY: 1.12, armX: [-2.55, 2.4] as [number, number],
  tower: [3.9, 0, 1.6] as V3,             // gate tower, just outside beside the gate (screen-left seen from inside)
  jeep: [-3.3, 0, -2.6] as V3, jeepYaw: 24,
  hangarZ: -30,                           // front wall of the quonset hangar (faces +z)
  guardZ: -26.4, guardX: [1.25, 0, -1.25, -2.5, -3.75],
  sunWorld: [0.62, 0.11, 0.78] as V3,     // low sun over the desert outside the gate (+z), a little to +x
  hdriRot: 4,
};

/** the gate tower: four braced steel legs, a cabin with a window band, a flat roof and a rail */
export const towerGeo = () => memo("a51-tower", () => {
  const P: Parts = {}, H = 6.0, w = 1.15;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addCyl(P, "steel", [sx * w * 1.25, 0, sz * w * 1.25], [sx * w, H, sz * w], 0.07, 8);
  for (let i = 0; i < 3; i++) {
    const y0 = i * 2, y1 = y0 + 2, k0 = 1.25 - 0.25 * (y0 / H), k1 = 1.25 - 0.25 * (y1 / H);
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
      addCyl(P, "steel", [ax * w * k0, y0, az * w * k0], [bx * w * k1, y1, bz * w * k1], 0.03, 6);
      addCyl(P, "steel", [bx * w * k0, y0, bz * w * k0], [ax * w * k1, y1, az * w * k1], 0.03, 6);
    }
  }
  addBox(P, "wood", [0, H + 0.08, 0], [3.0, 0.16, 3.0]);
  addBox(P, "wall", [0, H + 0.62, 0], [2.6, 0.95, 2.6]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(P, "wall", [sx * 1.24, H + 1.6, sz * 1.24], [0.12, 1.1, 0.12]);
  addBox(P, "glass", [0, H + 1.6, 0], [2.5, 1.0, 2.5]);
  addBox(P, "wall", [0, H + 2.25, 0], [3.1, 0.22, 3.1]);
  addBox(P, "dark", [0, H + 2.42, 0], [2.7, 0.12, 2.7]);
  for (const sx of [-1, 1]) addCyl(P, "steel", [sx * 1.45, H + 0.16, -1.45], [sx * 1.45, H + 1.1, -1.45], 0.025, 6);
  addCyl(P, "steel", [-1.45, H + 1.1, -1.45], [1.45, H + 1.1, -1.45], 0.025, 6);
  // ladder
  for (const s of [-1, 1]) addCyl(P, "steel", [s * 0.25, 0, -1.6], [s * 0.25, H, -1.25], 0.025, 6);
  for (let y = 0.3; y < H; y += 0.35) addCyl(P, "steel", [-0.25, y, -1.6 + 0.35 * (y / H)], [0.25, y, -1.6 + 0.35 * (y / H)], 0.018, 5);
  return mergeParts(P);
});
/** the quonset hangar: a corrugated half-cylinder (axis along z) with a flat gable front and a big open door */
export const hangarGeo = () => memo("a51-hangar", () => {
  const R = 9.5, L = 34;
  const shell = new THREE.CylinderGeometry(R, R, L, 48, 1, true, -Math.PI / 2, Math.PI);
  shell.rotateX(Math.PI / 2); shell.rotateZ(Math.PI / 2);
  shell.translate(0, 0, -L / 2);
  uvScale(shell, 22, 1);
  // gable front (z = 0) with the door opening: a half-disc shape with a rectangular hole
  const sh = new THREE.Shape(); sh.absarc(0, 0, R, 0, Math.PI, false); sh.lineTo(R, 0);
  const hole = new THREE.Path(); hole.moveTo(-3.8, 0); hole.lineTo(3.8, 0); hole.lineTo(3.8, 5.6); hole.lineTo(-3.8, 5.6); hole.lineTo(-3.8, 0); sh.holes.push(hole);
  const front = new THREE.ShapeGeometry(sh, 24);
  const fuv = front.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) / 0.42, fuv.getY(i) / 9);
  const P: Parts = {};
  addBox(P, "trim", [0, 5.75, 0.08], [8.2, 0.3, 0.2]);
  for (const s of [-1, 1]) addBox(P, "trim", [s * 3.95, 2.8, 0.08], [0.3, 5.6, 0.2]);
  for (const s of [-1, 1]) addBox(P, "door", [s * 6.0, 2.8, 0.25], [4.2, 5.6, 0.12]);   // slid-open door leaves
  addBox(P, "floorIn", [0, 0.01, -L / 2], [2 * R - 0.4, 0.02, L]);
  addBox(P, "inner", [0, 4.5, -L + 0.2], [2 * R, 9, 0.2]);                                 // back wall inside
  return Object.assign(mergeParts(P), { shell, front });
});
/** a floodlight pole: steel pole, a cross arm with two lamp heads (lamp faces at the returned points) */
export const poleGeo = () => memo("a51-pole", () => {
  const P: Parts = {};
  addCyl(P, "steel", [0, 0, 0], [0, 6.2, 0], 0.09, 10, 0.07);
  addBox(P, "steel", [0, 6.1, 0], [1.4, 0.1, 0.1]);
  for (const s of [-1, 1]) addBox(P, "dark", [s * 0.55, 6.0, 0.12], [0.42, 0.3, 0.22], [-0.5, 0, 0]);
  return mergeParts(P);
});
/** fence: posts, barbed-wire arms + strands, the chain-link panel (one long strip each side of the gate) */
export const fenceGeo = () => memo("a51-fence", () => {
  const P: Parts = {}, x0 = DESERT.gateHalf + 0.35, x1 = 80;
  for (const s of [-1, 1]) {
    for (let x = x0; x <= x1; x += 3) {
      addCyl(P, "steel", [s * x, 0, 0], [s * x, 2.45, 0], 0.045, 8);
      addCyl(P, "steel", [s * x, 2.4, 0], [s * x, 2.82, 0.36], 0.025, 6);
    }
    for (let k = 0; k < 3; k++) { const y = 2.5 + k * 0.13, z = 0.1 + k * 0.12; addCyl(P, "wire", [s * x0, y, z], [s * x1, y, z], 0.006, 4); }
    addCyl(P, "steel", [s * x0, 2.42, 0], [s * x1, 2.42, 0], 0.025, 6);
  }
  const panels: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const L = x1 - x0, g = new THREE.PlaneGeometry(L, 2.35);
    uvScale(g, L * 7, 2.35 * 7);
    g.translate(s * (x0 + L / 2), 0.05 + 2.35 / 2, 0);
    panels.push(g);
  }
  return Object.assign(mergeParts(P), { chain: mergeGeometries(panels, false)! });
});
/** the gate: gantry posts + beam (the sign hangs below it), the barrier housing, its arm and the rest fork */
export const gateGeo = () => memo("a51-gate", () => {
  const P: Parts = {}, gx = DESERT.gantryX;
  for (const s of [-1, 1]) addBox(P, "steel", [s * gx, 2.35, 0], [0.22, 4.7, 0.22]);
  addBox(P, "steel", [0, 4.55, 0], [2 * gx + 0.3, 0.26, 0.26]);
  for (const s of [-1, 1]) addCyl(P, "steel", [s * 1.0, 4.42, 0], [s * 1.0, 4.18, 0], 0.012, 5);       // sign hangers
  addBox(P, "steel", [0, DESERT.signY, -0.02], [2.72, 1.04, 0.04]);                                   // sign backing plate
  addBox(P, "yellow", [DESERT.armX[0] - 0.22, 0.55, 0.0], [0.42, 1.1, 0.42]);                        // barrier housing
  addBox(P, "dark", [DESERT.armX[0] - 0.22, 1.12, 0.0], [0.5, 0.06, 0.5]);
  addCyl(P, "steel", [DESERT.armX[1] + 0.12, 0, 0], [DESERT.armX[1] + 0.12, 1.02, 0], 0.04, 8);      // rest post
  addBox(P, "steel", [DESERT.armX[1] + 0.12, 1.04, 0], [0.04, 0.12, 0.18]);
  // a guard booth just inside, its window glowing
  addBox(P, "booth", [-4.6, 1.2, -1.6], [1.8, 2.4, 1.8]);
  addBox(P, "dark", [-4.6, 2.48, -1.6], [2.1, 0.16, 2.1]);
  return mergeParts(P);
});
/** the far mesas: flat-topped buttes with talus slopes (one merged geometry, metres) */
export const mesaGeo = () => memo("a51-mesas", () => {
  const gs: THREE.BufferGeometry[] = [], r = rng(31);
  const spots: [number, number, number, number][] = [[-120, 260, 70, 34], [40, 330, 110, 46], [190, 240, 60, 28], [-260, 170, 80, 24], [320, 120, 70, 20], [-30, 520, 160, 60]];
  for (const [x, z, w, h] of spots) {
    const g = new THREE.CylinderGeometry(w * 0.55, w, h, 28, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X);
      const k = 1 + 0.12 * Math.sin(a * 3 + r() * 0.2 + x) + 0.06 * Math.sin(a * 7 + z);
      const top = Y > h * 0.49 ? 1 : 0;
      p.setXYZ(i, X * k, Y + top * 0.0, Z * k * 0.7);
    }
    g.translate(x, h / 2 - 1, z);
    g.computeVertexNormals();
    gs.push(g.toNonIndexed());
  }
  const m = mergeGeometries(gs.map((g) => { for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a); return g; }), false)!;
  return m;
});
/** a dry desert bush: a squat cluster of thin twigs (instanced later) */
export const bushGeo = () => memo("a51-bush", () => {
  const gs: THREE.BufferGeometry[] = [], r = rng(5);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, e = 0.35 + r() * 0.9, L = 0.25 + r() * 0.35;
    const d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    const g = new THREE.CylinderGeometry(0.004, 0.011, L, 4);
    g.translate(0, L / 2, 0);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)));
    gs.push(g.toNonIndexed());
    const b = new THREE.IcosahedronGeometry(0.05 + r() * 0.05, 0);
    b.translate(d.x * L, d.y * L, d.z * L);
    gs.push(b.toNonIndexed());
  }
  return mergeGeometries(gs.map((g) => { for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a); return g; }), false)!;
});
/** a tumbleweed: a loose ball of twigs */
export const tumbleGeo = () => memo("a51-tumble", () => {
  const gs: THREE.BufferGeometry[] = [], r = rng(9);
  for (let i = 0; i < 70; i++) {
    const A = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.28 + r() * 0.08);
    const B = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.28 + r() * 0.08);
    const d = B.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(0.006, 0.008, L, 3);
    g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
    gs.push(g.toNonIndexed());
  }
  return mergeGeometries(gs.map((g) => { for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a); return g; }), false)!;
});
