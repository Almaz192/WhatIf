// What If 08 "Infinite Luck" (agent A): THE COIN. An old worn coin (24 mm, a little bigger than a quarter), bronze-gold
// metal with a dark patina in the recesses: heads = a profile head with a laurel wreath, a ring of beads, "LIBERTY" and
// "1921"; tails = an eagle-ish wreath (hardly ever seen). Relief = a normal map baked from a height canvas (no real
// geometry), so it stays crisp at any distance. Its own little environment (night street: dark blue sky, warm lamp
// blobs) so the metal never goes black; `gold` 0..1 warms it up and adds a stronger sheen (s17).
// Render-safe: textures / materials in memo / useMemo, uniforms during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import { memo, rng } from "../util";
import { NOINK } from "../../engine/ink";

export const COIN = { r: 0.016, h: 0.0024 };   // an old silver-dollar size coin (32 mm): reads in a cartoon hand
type V3 = [number, number, number];
const S = 512;

// ---------------------------------------------------------------- the relief (height map), drawn once
function heightCanvas(side: "heads" | "tails") {
  const c = document.createElement("canvas"); c.width = S; c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, S, S);
  const C = S / 2;
  // raised rim
  g.fillStyle = "#e8e8e8"; g.beginPath(); g.arc(C, C, C - 2, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#2a2a2a"; g.beginPath(); g.arc(C, C, C - 22, 0, Math.PI * 2); g.fill();
  // bead ring
  g.fillStyle = "#9a9a9a";
  for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; g.beginPath(); g.arc(C + Math.cos(a) * (C - 32), C + Math.sin(a) * (C - 32), 3.2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#bdbdbd"; g.textAlign = "center"; g.textBaseline = "middle";
  if (side === "heads") {
    // legend along the top arc
    g.font = "bold 46px Georgia, serif";
    const word = "LIBERTY", span = 1.25;
    for (let i = 0; i < word.length; i++) {
      const a = -Math.PI / 2 - span / 2 + (span * (i + 0.5)) / word.length;
      g.save(); g.translate(C + Math.cos(a) * (C - 70), C + Math.sin(a) * (C - 70)); g.rotate(a + Math.PI / 2); g.fillText(word[i], 0, 0); g.restore();
    }
    g.font = "bold 40px Georgia, serif"; g.fillText("1921", C + 128, C + 150);
    // the profile head facing left: one soft-edged silhouette
    g.save(); g.translate(C - 6, C + 18); g.scale(1.05, 1.05);
    g.shadowColor = "#000"; g.shadowBlur = 10;
    g.fillStyle = "#d0d0d0";
    g.beginPath();
    g.moveTo(40, -140); g.bezierCurveTo(-30, -150, -78, -110, -86, -60);   // crown to forehead
    g.lineTo(-92, -40); g.lineTo(-112, -6); g.lineTo(-94, 0);             // brow, nose
    g.lineTo(-96, 18); g.lineTo(-86, 26); g.lineTo(-92, 38);               // lips
    g.bezierCurveTo(-84, 62, -64, 70, -40, 70);                              // chin, jaw
    g.lineTo(-30, 110); g.lineTo(60, 120); g.lineTo(76, 70);                 // neck, truncation
    g.bezierCurveTo(110, 20, 110, -90, 40, -140);                            // back of the head
    g.fill();
    g.shadowBlur = 0;
    // hair strands + ear + eye (lower relief lines)
    g.strokeStyle = "#8a8a8a"; g.lineWidth = 5;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-40 + i * 18, -120 + i * 4); g.bezierCurveTo(0 + i * 14, -90, 40 + i * 8, -60, 70, -10 + i * 10); g.stroke(); }
    g.beginPath(); g.ellipse(26, 0, 14, 22, 0.2, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(-70, -30); g.lineTo(-52, -32); g.stroke();
    // laurel wreath band
    g.fillStyle = "#f0f0f0";
    for (let i = 0; i < 7; i++) { const x = -54 + i * 20, y = -108 + i * 9; g.beginPath(); g.ellipse(x, y, 12, 6, 0.5, 0, Math.PI * 2); g.fill(); }
    g.restore();
  } else {
    g.font = "bold 40px Georgia, serif"; g.fillText("ONE CENT", C, C + 150);
    g.strokeStyle = "#cfcfcf"; g.lineWidth = 9;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(C, C, 120, Math.PI / 2 + s * 0.3, Math.PI / 2 + s * 2.6, s < 0); g.stroke(); }
    g.font = "bold 70px Georgia, serif"; g.fillText("1", C, C - 10);
  }
  return c;
}
/** a tangent-space normal map from a height canvas (Sobel), plus a cavity map (0 = recess) */
function bake(side: "heads" | "tails") {
  const hc = heightCanvas(side), hd = hc.getContext("2d")!.getImageData(0, 0, S, S).data;
  // soften: 2 box blur passes
  let h = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) h[i] = hd[i * 4] / 255;
  for (let pass = 0; pass < 2; pass++) {
    const o = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = Math.min(S - 1, Math.max(0, x + dx)), yy = Math.min(S - 1, Math.max(0, y + dy)); s += h[yy * S + xx]; n++; }
      o[y * S + x] = s / n;
    }
    h = o;
  }
  const nc = document.createElement("canvas"); nc.width = S; nc.height = S;
  const cc = document.createElement("canvas"); cc.width = S; cc.height = S;
  const nd = nc.getContext("2d")!.createImageData(S, S), cd = cc.getContext("2d")!.createImageData(S, S);
  const H = (x: number, y: number) => h[Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))];
  // wear: deterministic scratches / pits lower the high relief a little
  let seed = side === "heads" ? 11 : 23;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const wear = new Float32Array(S * S);
  for (let k = 0; k < 140; k++) {
    const x0 = rnd() * S, y0 = rnd() * S, a = rnd() * Math.PI, L = 10 + rnd() * 70;
    for (let t = 0; t < L; t++) { const x = Math.round(x0 + Math.cos(a) * t), y = Math.round(y0 + Math.sin(a) * t); if (x >= 0 && y >= 0 && x < S && y < S) wear[y * S + x] = 0.05; }
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const k = 16.0;
    const dx = (H(x + 1, y) - H(x - 1, y) - wear[i] * 0) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k;
    const nx = -dx, ny = dy, nz = 1, l = Math.hypot(nx, ny, nz);
    nd.data[i * 4] = Math.round((nx / l * 0.5 + 0.5) * 255);
    nd.data[i * 4 + 1] = Math.round((ny / l * 0.5 + 0.5) * 255);
    nd.data[i * 4 + 2] = Math.round((nz / l * 0.5 + 0.5) * 255);
    nd.data[i * 4 + 3] = 255;
    // cavity: recesses next to relief get the dark patina; the high relief is polished by wear
    const hv = h[i], blur = (H(x - 6, y) + H(x + 6, y) + H(x, y - 6) + H(x, y + 6)) / 4;
    const cav = Math.min(1, Math.max(0, 0.3 + hv * 0.7 + (hv - blur) * 2.5 - wear[i] * 3));
    cd.data[i * 4] = cd.data[i * 4 + 1] = cd.data[i * 4 + 2] = Math.round(cav * 255); cd.data[i * 4 + 3] = 255;
  }
  nc.getContext("2d")!.putImageData(nd, 0, 0); cc.getContext("2d")!.putImageData(cd, 0, 0);
  const nt = new THREE.CanvasTexture(nc); nt.colorSpace = THREE.NoColorSpace; nt.anisotropy = 8;
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.NoColorSpace; ct.anisotropy = 8;
  return { normal: nt, cavity: ct };
}
const faceMaps = (side: "heads" | "tails") => memo(`luck:coin:${side}`, () => bake(side));

/** the coin's environment: dark blue night sky, a warm lamp above-behind, warm windows low; `gold` = a warmer, brighter room */
function envCanvas(gold: boolean) {
  const W = 256, H = 128, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, H);
  if (gold) { sky.addColorStop(0, "#3a2a14"); sky.addColorStop(0.5, "#7a5a2a"); sky.addColorStop(1, "#1a120a"); }
  else { sky.addColorStop(0, "#16223f"); sky.addColorStop(0.48, "#3a4566"); sky.addColorStop(0.52, "#4a3a2c"); sky.addColorStop(1, "#2a2420"); }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const blob = (x: number, y: number, r: number, col: string) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  if (gold) { blob(64, 30, 40, "rgba(255,220,150,1)"); blob(190, 40, 30, "rgba(255,240,200,0.9)"); blob(128, 70, 60, "rgba(255,190,90,0.5)"); }
  else {
    // a warm band of town light along the horizon, lamps above it, a cool sky
    const band = g.createLinearGradient(0, H * 0.3, 0, H * 0.62);
    band.addColorStop(0, "rgba(255,190,120,0)"); band.addColorStop(0.55, "rgba(255,190,120,0.55)"); band.addColorStop(1, "rgba(255,190,120,0)");
    g.fillStyle = band; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) blob(10 + i * 29, 34 + (i % 3) * 6, 10 + (i % 2) * 6, "rgba(255,214,150,1)");
    blob(64, 18, 26, "rgba(255,226,170,1)");
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
function useCoinEnv(gold: boolean) {
  const { gl } = useThree();
  return memo(`luck:coin:env:${gold}:${gl.domElement ? "x" : ""}`, () => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromEquirectangular(envCanvas(gold));
    pm.dispose();
    return rt.texture;
  });
}

const coinMat = (side: "heads" | "tails" | "edge", env: THREE.Texture) => {
  const m = new THREE.MeshStandardMaterial({ color: "#b88a4a", metalness: 1.0, roughness: 0.34, envMap: env, envMapIntensity: 1.0 });
  if (side !== "edge") {
    const fm = faceMaps(side);
    m.normalMap = fm.normal; m.normalScale.set(1, 1);
    m.aoMap = fm.cavity; m.aoMapIntensity = 1;
    m.roughnessMap = fm.cavity;   // the recesses (dark in the map) are smoother? no: map value multiplies roughness -> invert below
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <roughnessmap_fragment>", `float roughnessFactor = roughness;
          #ifdef USE_ROUGHNESSMAP
            float cavR = texture2D( roughnessMap, vRoughnessMapUv ).g;
            roughnessFactor = clamp(roughness * (1.55 - 0.75 * cavR), 0.08, 1.0);
          #endif`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          #ifdef USE_ROUGHNESSMAP
            float cavC = texture2D( roughnessMap, vRoughnessMapUv ).g;
            diffuseColor.rgb *= mix(vec3(0.3, 0.27, 0.22), vec3(1.0), smoothstep(0.25, 0.85, cavC));
          #endif`);
    };
    m.customProgramCacheKey = () => "luck-coin-face";
  }
  return m;
};

export type CoinProps = {
  position: V3; rotation?: V3;      // rotation: euler (rad); default lying flat, heads up
  matrix?: THREE.Matrix4;           // instead of position / rotation (held in a hand)
  gold?: number;                    // 0..1: warmer, brighter, shinier (s17)
  shadows?: boolean;
  scale?: number;
  glow?: number;                    // 0..1+ the magic "game pickup" glow (draft 3, the user): halo + sparkles + a warm light pool; default 1
};
/** the coin: a flat cylinder lying on y = position.y (its bottom), heads up (+y) */
export const Coin: React.FC<CoinProps> = ({ position, rotation = [0, 0, 0], matrix, gold = 0, shadows = true, scale = 1, glow = 1 }) => {
  const env = useCoinEnv(gold > 0.5);
  const M = useMemo(() => ({ heads: coinMat("heads", env), tails: coinMat("tails", env), edge: coinMat("edge", env) }), [env]);
  const col = new THREE.Color("#a08055").lerp(new THREE.Color("#e8b850"), gold);
  for (const m of [M.heads, M.tails, M.edge]) {
    m.color.copy(col);
    m.envMapIntensity = 0.9 + 1.6 * gold;
    m.roughness = 0.36 - 0.14 * gold;
  }
  M.edge.roughness = 0.5 - 0.2 * gold;
  const face = useMemo(() => new THREE.CircleGeometry(COIN.r * 0.985, 64), []);
  const edge = useMemo(() => {
    // the worn edge: a lathe with a rounded profile from the bottom face to the top face
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; pts.push(new THREE.Vector2(COIN.r * 0.985 + Math.cos(a) * COIN.r * 0.015, COIN.h / 2 + Math.sin(a) * COIN.h / 2)); }
    return new THREE.LatheGeometry(pts, 72);
  }, []);
  const body = (
    <group scale={scale}>
      <mesh geometry={edge} material={M.edge} castShadow={shadows} receiveShadow layers={NOINK} />
      <mesh geometry={face} material={M.heads} position={[0, COIN.h, 0]} rotation={[-Math.PI / 2, 0, -0.3]} castShadow={shadows} receiveShadow layers={NOINK} />
      <mesh geometry={face} material={M.tails} position={[0, 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow layers={NOINK} />
    </group>
  );
  // the glow lives in world space (billboards + a light), centred on the coin's middle
  const centre = new THREE.Vector3(0, COIN.h / 2, 0), sc = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
  let s = scale;
  if (matrix) { matrix.decompose(p, q, sc); s = scale * sc.x; centre.multiplyScalar(scale).applyMatrix4(matrix); }
  else centre.multiplyScalar(scale).applyEuler(new THREE.Euler(...rotation)).add(new THREE.Vector3(...position));
  const flat = !matrix && Math.abs(rotation[0]) + Math.abs(rotation[2]) < 1e-3;   // lying flat on the ground: + a glow decal
  const halo = glow > 0.001 ? <CoinGlow centre={centre} s={s} k={glow} floorY={flat ? position[1] : undefined} /> : null;
  if (matrix) return <><group matrixAutoUpdate={false} matrix={matrix}>{body}</group>{halo}</>;
  return <><group position={position} rotation={rotation}>{body}</group>{halo}</>;
};

// ---------------------------------------------------------------- the magic glow (draft 3, the user: "it must glow like an
// item in a video game: the light, not the coin; bright yellow but soft, not a flashlight")
// A soft additive halo (two billboards) round the coin, a slow pulse, a few tiny star sparkles drifting up and twinkling,
// and a warm point light pooling on the surface under it. Loop-safe: every cycle divides the video's 2158 (old) frames,
// so the last frame of s18 matches frame 0. Everything a pure function of the frame (sparkles seeded by index + cycle).
const LOOP = 2158;                              // = timeline TOTAL (old frames): s18's last frame cuts back to frame 0
const PULSE_N = 40;                             // 40 pulses per loop = one every 54 frames (1.8 s)
const SPARK_N = 9, SPARK_CYC = 34;              // sparkles; cycles per loop (one rise = 63 frames)
export const radialTex = () => memo("luck:coin:halo", () => {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128;
  const g = c.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,0.62)"); gr.addColorStop(0.42, "rgba(255,255,255,0.2)");
  gr.addColorStop(0.7, "rgba(255,255,255,0.05)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
/** a 4-point star with a hot round core (the game "twinkle") */
export const starTex = () => memo("luck:coin:star", () => {
  const S2 = 128, c = document.createElement("canvas"); c.width = S2; c.height = S2;
  const g = c.getContext("2d")!, C = S2 / 2;
  const core = g.createRadialGradient(C, C, 0, C, C, C * 0.42);
  core.addColorStop(0, "rgba(255,255,255,1)"); core.addColorStop(0.35, "rgba(255,255,255,0.5)"); core.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = core; g.fillRect(0, 0, S2, S2);
  for (const [w, h] of [[C * 0.95, 5], [5, C * 0.95]] as [number, number][]) {
    const gr = g.createRadialGradient(C, C, 0, C, C, Math.max(w, h));
    gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(C - w, C); g.quadraticCurveTo(C, C - h * 0.12 - 1, C, C - h); g.quadraticCurveTo(C, C - h * 0.12 - 1, C + w, C);
    g.quadraticCurveTo(C, C + h * 0.12 + 1, C, C + h); g.quadraticCurveTo(C, C + h * 0.12 + 1, C - w, C); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const glowSprite = (tex: THREE.Texture, col: string) => {
  const m = new THREE.SpriteMaterial({ map: tex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: true, fog: false, toneMapped: false });
  const sp = new THREE.Sprite(m); sp.layers.set(NOINK); sp.renderOrder = 9; sp.frustumCulled = false;
  return sp;
};
export const coinPulse = (f: number) => 0.5 + 0.5 * Math.sin((2 * Math.PI * PULSE_N * f) / LOOP);
const CoinGlow: React.FC<{ centre: THREE.Vector3; s: number; k: number; floorY?: number }> = ({ centre, s, k, floorY }) => {
  const f = useCurrentFrame();
  const camera = useThree((st) => st.camera);
  const o = useMemo(() => ({
    outer: glowSprite(radialTex(), "#ffa814"), inner: glowSprite(radialTex(), "#ffd450"),
    sparks: Array.from({ length: SPARK_N }, () => glowSprite(starTex(), "#ffe890")),
    light: (() => { const l = new THREE.PointLight("#ffb02a", 0, 1, 2); l.castShadow = false; return l; })(),
    decal: (() => {
      const m = new THREE.MeshBasicMaterial({ map: radialTex(), color: "#ffa21c", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetUnits: -12, polygonOffsetFactor: -1 });
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); d.rotation.x = -Math.PI / 2; d.layers.set(NOINK); d.renderOrder = 8; d.frustumCulled = false;
      return d;
    })(),
  }), []);
  const R = COIN.r * s, pulse = coinPulse(f), kk = Math.max(0, k);
  // billboards pulled toward the camera (scaled to keep their size on screen) so the ground / a table never cuts them
  const cam = camera.position, toCam = cam.clone().sub(centre), D = Math.max(1e-4, toCam.length());
  toCam.divideScalar(D);
  const elev = Math.max(0.12, Math.asin(Math.min(1, Math.abs(toCam.y))));
  const place = (sp: THREE.Sprite, at: THREE.Vector3, size: number, pullR: number) => {
    const t = Math.min(0.6 * D, pullR * (1 / Math.tan(elev) + 0.3));
    const ds = at.distanceTo(cam), kS = Math.max(0.05, (ds - t) / ds);
    sp.position.copy(at).addScaledVector(cam.clone().sub(at).normalize(), t);
    sp.scale.setScalar(size * kS);
  };
  const outerD = R * 10.5 * (0.93 + 0.12 * pulse), innerD = R * 4.4 * (0.9 + 0.16 * pulse);
  place(o.outer, centre, outerD, outerD * 0.5); place(o.inner, centre, innerD, innerD * 0.5);
  (o.outer.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.4 * kk * (0.75 + 0.4 * pulse));
  (o.inner.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.3 * kk * (0.75 + 0.4 * pulse));
  // the glow on the ground round it (only when it lies flat)
  o.decal.visible = floorY !== undefined;
  if (floorY !== undefined) { o.decal.position.set(centre.x, floorY + 0.0004, centre.z); o.decal.scale.setScalar(R * 11 * (0.95 + 0.08 * pulse)); (o.decal.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.42 * kk * (0.75 + 0.4 * pulse)); }
  // sparkles: rise from round the coin, twinkle, fade (seeded by index and by the cycle number modulo the loop)
  o.sparks.forEach((sp, i) => {
    const ph = (i * 0.618034) % 1, x = (SPARK_CYC * f) / LOOP + ph, cyc = Math.floor(x) % SPARK_CYC, u = x - Math.floor(x);
    const r = rng(1000 + i * 97 + cyc * 13);
    const a = r() * Math.PI * 2, rho = R * (0.55 + 0.9 * r()), rise = R * (1.6 + 1.6 * r()), drift = (r() - 0.5) * R * 0.8;
    const at = centre.clone().add(new THREE.Vector3(Math.cos(a) * rho + drift * u, R * 0.25 + rise * (1 - (1 - u) ** 1.6), Math.sin(a) * rho));
    const fade = Math.min(1, u / 0.18) * (1 - Math.max(0, (u - 0.55) / 0.45)) ** 1.3;
    const tw = 0.55 + 0.45 * Math.sin(u * Math.PI * (3 + 2 * r()) + i);
    const size = R * (0.34 + 0.28 * r()) * (0.7 + 0.5 * tw);
    sp.position.copy(at); sp.scale.setScalar(size);
    (sp.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.9 * kk * fade * (0.6 + 0.4 * tw));
    (sp.material as THREE.SpriteMaterial).rotation = 0.4 * Math.sin(u * 3 + i);
  });
  // the warm pool of light on the surface below (world up from the centre: lying flat, upright on a table or in a hand)
  o.light.position.copy(centre).add(new THREE.Vector3(0, R * 2.6, 0));
  o.light.intensity = 0.012 * s * s * kk * (0.75 + 0.4 * pulse);
  o.light.distance = R * 16;
  return (
    <>
      <primitive object={o.decal} />
      <primitive object={o.outer} />
      <primitive object={o.inner} />
      {o.sparks.map((sp, i) => <primitive key={i} object={sp} />)}
      <primitive object={o.light} />
    </>
  );
};
