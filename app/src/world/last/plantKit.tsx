// What If 03 "Last Human" (agent C, infrastructure): the small shared kit of the tower / plant / pump sets.
//   - geometry builders (boxes, cylinders, merged per material key) and materials, re-used read-only from world/inv/area51
//   - cvTex: canvas textures built once per page
//   - <Dial>: a round analogue gauge (bezel, printed face with ticks and a red band, a needle placed during render)
//   - spinMat: a material whose map is smeared along the rotation (angular motion blur) so a fast coupling reads as a
//     blurred disc and the bolts appear only as it winds down (no strobing at 30 fps)
//   - <EmergencyLamp>: a wall box with two lamp heads (the only light after a blackout)
//   - the plain office swivel chair of the control room
// Real metres; everything on NOINK (the world gets no ink outlines). Render-safe: geometry and canvas maps are built once
// per page (memo), materials with per-frame state are created per mount (useMemo) and written during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { staticFile } from "remotion";
import { useAsset } from "../../engine/assets";
import { NOINK } from "../../engine/ink";
import { memo, mesh, mat4, rng } from "../util";
import { stdMat, glowMat, haloTex, addBox, addCyl, mergeParts, uvScale } from "../inv/area51";

export { stdMat, glowMat, haloTex, addBox, addCyl, mergeParts, uvScale };
export type V3 = [number, number, number];
export type Parts = Record<string, THREE.BufferGeometry[]>;
export const D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- canvas textures
/** a canvas texture drawn once per page under `key` */
export const cvTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, o: { srgb?: boolean; wrap?: boolean; mip?: boolean } = {}) =>
  memo(`last:${key}`, () => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (o.srgb ?? true) t.colorSpace = THREE.SRGBColorSpace;
    if (o.mip === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    return t;
  });

/** Montserrat (public/fonts) under its own family name, for the few world texts (the phone's "No service") */
export const UI_FONT = "LastUI";
export function useUiFont() {
  return useAsset<boolean>("last-ui-font", async () => {
    const f = new FontFace(UI_FONT, `url(${staticFile("fonts/Montserrat-Variable.ttf")})`, { weight: "100 900" });
    await f.load();
    (document.fonts as unknown as { add: (x: FontFace) => void }).add(f);
    return true;
  });
}

/** speckled paint / grime: a tileable greyscale noise used as a roughness-ish variation on painted steel */
export const grimeTex = () => cvTex("grime", 256, 256, (g) => {
  g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, 256, 256);
  const r = rng(41);
  for (let i = 0; i < 900; i++) { const v = 150 + r() * 100; g.fillStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.12})`; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 9, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(90,90,90,${0.04 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * 256; g.moveTo(x, r() * 256); g.lineTo(x + (r() - 0.5) * 20, r() * 256); g.stroke(); }
}, { wrap: true });

// ---------------------------------------------------------------- the analogue dial
/** printed dial face: off-white, black ticks over a 270 deg arc, a red band at the top end, a green band in the
 *  middle, a dark rim. `style` 0 = classic white, 1 = cream with a black band (variety on a gauge wall) */
export const dialFaceTex = (style = 0) => cvTex(`dial${style}`, 256, 256, (g) => {
  const c = 128;
  g.fillStyle = style ? "#efe6cf" : "#f4f2ea"; g.beginPath(); g.arc(c, c, 126, 0, 7); g.fill();
  const arc = (r0: number, r1: number, a0: number, a1: number, col: string) => {
    g.fillStyle = col; g.beginPath(); g.arc(c, c, r1, a0, a1); g.arc(c, c, r0, a1, a0, true); g.closePath(); g.fill();
  };
  const A0 = 135 * D2R, A1 = 405 * D2R, at = (u: number) => A0 + (A1 - A0) * u;
  arc(96, 108, at(0.78), at(1), "#c8322a");
  arc(96, 108, at(0.35), at(0.7), style ? "#2f2f2f" : "#3f9a55");
  g.strokeStyle = "#151515";
  for (let i = 0; i <= 50; i++) {
    const a = at(i / 50), big = i % 5 === 0, r0 = big ? 86 : 96, r1 = 110;
    g.lineWidth = big ? 4 : 1.6;
    g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke();
  }
  g.lineWidth = 3; g.beginPath(); g.arc(c, c, 110, A0, A1); g.stroke();
  g.fillStyle = "#1a1a1a"; g.beginPath(); g.arc(c, c, 11, 0, 7); g.fill();
  // a little printed plate under the hub (no letters: three bars)
  g.fillStyle = "#9a9a92"; for (let i = 0; i < 3; i++) g.fillRect(c - 22, c + 40 + i * 7, 44 - i * 10, 3);
}, { mip: true });

const dialGeo = () => memo("last-dial-geo", () => {
  const face = new THREE.CircleGeometry(0.5, 40);
  const rim = new THREE.TorusGeometry(0.52, 0.05, 8, 40);
  const body = new THREE.CylinderGeometry(0.55, 0.55, 0.22, 32, 1); body.rotateX(Math.PI / 2); body.translate(0, 0, -0.12);
  // needle: a slim tapered blade from the hub (origin) up to the scale (local +y), a little tail
  const needle = new THREE.BufferGeometry();
  needle.setAttribute("position", new THREE.Float32BufferAttribute([-0.028, -0.1, 0, 0.028, -0.1, 0, 0.007, 0.42, 0, -0.028, -0.1, 0, 0.007, 0.42, 0, -0.007, 0.42, 0], 3));
  needle.computeVertexNormals();
  const hub = new THREE.CircleGeometry(0.05, 16);
  return { face, rim, body, needle, hub };
});
const dialMats = () => memo("last-dial-mats", () => ({
  rim: stdMat({ color: "#2a2b2d", rough: 0.35, metal: 0.6, key: "dialRim" }),
  body: stdMat({ color: "#3a3d40", rough: 0.5, metal: 0.4, key: "dialBody" }),
  face0: new THREE.MeshStandardMaterial({ map: dialFaceTex(0), roughness: 0.55, metalness: 0 }),
  face1: new THREE.MeshStandardMaterial({ map: dialFaceTex(1), roughness: 0.55, metalness: 0 }),
  needle: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.5, side: THREE.DoubleSide }),
  needleRed: new THREE.MeshStandardMaterial({ color: "#c0261c", roughness: 0.5, side: THREE.DoubleSide }),
  hub: new THREE.MeshStandardMaterial({ color: "#111111", roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false }),
}));
/** an analogue gauge facing +z (diameter `d`, at `pos`, turned by `rot`), needle at value v (0..1) */
export const Dial: React.FC<{ pos: V3; rot?: V3; d: number; v: number; style?: number; red?: boolean; glow?: number }> = ({ pos, rot = [0, 0, 0], d, v, style = 0, red = false, glow = 0 }) => {
  const G = dialGeo(), M = dialMats();
  const face = useMemo(() => {
    const m = (style ? M.face1 : M.face0).clone();
    m.emissive.set("#fff3d6"); m.emissiveMap = m.map;
    return m;
  }, [style, M]);
  face.emissiveIntensity = glow;
  // needle angle: the dial arc runs from 225 deg (lower left, v = 0) clockwise to -45 deg (lower right, v = 1),
  // measured from +x counter-clockwise; the needle blade points along local +y, so rotate by (arc angle - 90 deg)
  const a = (225 - 270 * clamp01(v)) * D2R - Math.PI / 2;
  return (
    <group position={pos} rotation={[rot[0], rot[1], rot[2], "YXZ"]} scale={d}>
      <mesh geometry={G.body} material={M.body} layers={NOINK} castShadow receiveShadow />
      <mesh geometry={G.rim} material={M.rim} layers={NOINK} position={[0, 0, 0.0]} castShadow />
      <mesh geometry={G.face} material={face} layers={NOINK} position={[0, 0, 0.002]} receiveShadow />
      <mesh geometry={G.needle} material={red ? M.needleRed : M.needle} layers={NOINK} position={[0, 0, 0.03]} rotation={[0, 0, a]} castShadow />
      <mesh geometry={G.hub} material={M.hub} layers={NOINK} position={[0, 0, 0.035]} />
      <mesh geometry={G.face} material={M.glass} layers={NOINK} position={[0, 0, 0.06]} />
    </group>
  );
};

// ---------------------------------------------------------------- the spinning coupling (angular motion blur)
/** coupling flange face: dull steel with a bolt circle, a keyway, and two white paint marks (the rotation reads) */
export const flangeTex = () => cvTex("flange", 512, 512, (g) => {
  const c = 256;
  const gr = g.createRadialGradient(c, c, 20, c, c, 256);
  gr.addColorStop(0, "#8d9396"); gr.addColorStop(0.6, "#7b8285"); gr.addColorStop(0.95, "#5d6366"); gr.addColorStop(1, "#3c4043");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const r = rng(5);
  for (let i = 0; i < 400; i++) { const a = r() * 7, d = r() * 250; g.strokeStyle = `rgba(30,30,30,${0.03 + r() * 0.05})`; g.lineWidth = 1; g.beginPath(); g.arc(c, c, d, a, a + 0.3 + r()); g.stroke(); }
  g.strokeStyle = "#45494c"; g.lineWidth = 6; g.beginPath(); g.arc(c, c, 120, 0, 7); g.stroke();
  g.beginPath(); g.arc(c, c, 236, 0, 7); g.stroke();
  // white paint marks (a sector stripe and a dot)
  g.fillStyle = "#f2efe6";
  g.beginPath(); g.moveTo(c, c); g.arc(c, c, 240, -0.13, 0.13); g.closePath(); g.fill();
  g.beginPath(); g.arc(c + Math.cos(Math.PI * 0.95) * 200, c + Math.sin(Math.PI * 0.95) * 200, 16, 0, 7); g.fill();
  // bolts: hex heads on the bolt circle
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26, x = c + Math.cos(a) * 180, y = c + Math.sin(a) * 180;
    g.fillStyle = "#2c2f31"; g.beginPath(); for (let k = 0; k < 6; k++) { const b = a + k * Math.PI / 3; g.lineTo(x + Math.cos(b) * 21, y + Math.sin(b) * 21); } g.closePath(); g.fill();
    g.fillStyle = "#a4aaad"; g.beginPath(); g.arc(x - 4, y - 4, 7, 0, 7); g.fill();
  }
  // hub + keyway
  g.fillStyle = "#3a3e41"; g.beginPath(); g.arc(c, c, 70, 0, 7); g.fill();
  g.fillStyle = "#1d1f21"; g.fillRect(c - 12, c - 70, 24, 30);
}, { mip: true });

/** a motor cooling fan seen through its cowl: pale blades on a dark ground, one blade tip painted yellow, so a
 *  spinning fan is an even grey ring and a slowing one shows its blades */
export const fanTex = () => cvTex("fan", 512, 512, (g) => {
  const c = 256;
  g.fillStyle = "#121414"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.fillStyle = "#b9bfbb";
    g.beginPath(); g.moveTo(c + Math.cos(a - 0.12) * 60, c + Math.sin(a - 0.12) * 60);
    g.quadraticCurveTo(c + Math.cos(a + 0.05) * 170, c + Math.sin(a + 0.05) * 170, c + Math.cos(a + 0.12) * 246, c + Math.sin(a + 0.12) * 246);
    g.arc(c, c, 246, a + 0.12, a + 0.48);
    g.quadraticCurveTo(c + Math.cos(a + 0.3) * 160, c + Math.sin(a + 0.3) * 160, c + Math.cos(a + 0.22) * 60, c + Math.sin(a + 0.22) * 60);
    g.closePath(); g.fill();
    if (i === 0) { g.fillStyle = "#f0c020"; g.beginPath(); g.arc(c, c, 246, a + 0.12, a + 0.48); g.arc(c, c, 190, a + 0.45, a + 0.1, true); g.closePath(); g.fill(); }
  }
  g.fillStyle = "#3a3e41"; g.beginPath(); g.arc(c, c, 64, 0, 7); g.fill();
  g.fillStyle = "#1d1f21"; g.beginPath(); g.arc(c, c, 22, 0, 7); g.fill();
}, { mip: true });

export type SpinU = { uSweep: { value: number } };
/** standard material whose map is averaged over `uSweep` radians around the uv centre (0.5, 0.5) */
export function spinMat(map: THREE.Texture, o: { rough?: number; metal?: number; color?: THREE.ColorRepresentation } = {}) {
  const u: SpinU = { uSweep: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ map, roughness: o.rough ?? 0.45, metalness: o.metal ?? 0.55, color: o.color ?? 0xffffff });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSweep = u.uSweep;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uSweep;")
      .replace("#include <map_fragment>", `
        vec4 spAcc = vec4(0.0);
        vec2 spC = vMapUv - 0.5;
        for (int i = 0; i < 24; i++) {
          float a = uSweep * (float(i) / 23.0 - 0.5);
          float ca = cos(a), sa = sin(a);
          spAcc += texture2D(map, vec2(spC.x * ca - spC.y * sa, spC.x * sa + spC.y * ca) + 0.5);
        }
        diffuseColor *= spAcc / 24.0;`);
  };
  m.customProgramCacheKey = () => "last-spin";
  return { m, u };
}
/** a coupling flange disc (radius r) facing +z; `angle` its rotation (rad), `omega` rad/frame (sets the blur) */
export const SpinDisc: React.FC<{ pos: V3; rot?: V3; r: number; angle: number; omega: number; fan?: boolean }> = ({ pos, rot = [0, 0, 0], r, angle, omega, fan }) => {
  const s = useMemo(() => (fan ? spinMat(fanTex(), { rough: 0.6, metal: 0.2 }) : spinMat(flangeTex())), [fan]);
  // 180-degree shutter: the disc smears over half a frame's rotation; a full turn or more = an even ring
  s.u.uSweep.value = Math.min(Math.PI * 2, Math.abs(omega) * 0.5);
  const geo = memo("last-spin-disc", () => new THREE.CircleGeometry(1, 64));
  return (
    <group position={pos} rotation={[rot[0], rot[1], rot[2], "YXZ"]}>
      <mesh geometry={geo} material={s.m} scale={r} rotation={[0, 0, angle]} layers={NOINK} receiveShadow />
    </group>
  );
};

// ---------------------------------------------------------------- emergency lamp (twin heads on a wall box)
const emGeo = () => memo("last-em-geo", () => {
  const P: Parts = {};
  addBox(P, "box", [0, 0, 0.06], [0.34, 0.16, 0.12]);
  for (const s of [-1, 1]) {
    addCyl(P, "box", [s * 0.1, -0.02, 0.12], [s * 0.11, -0.05, 0.2], 0.012, 6);
    addCyl(P, "head", [s * 0.13, -0.07, 0.22], [s * 0.16, -0.1, 0.27], 0.045, 14);
  }
  const m = mergeParts(P);
  const lens = new THREE.CircleGeometry(0.04, 16);
  return { box: m.box, head: m.head, lens };
});
/** a twin-head emergency light box on a wall (facing +z); `on` 0..1 lights the heads + a soft halo */
export const EmergencyLamp: React.FC<{ pos: V3; rotY?: number; on: number; halo?: number; haloSize?: number }> = ({ pos, rotY = 0, on, halo = 0.6, haloSize = 1 }) => {
  const G = emGeo();
  const mats = useMemo(() => ({
    box: stdMat({ color: "#e9e6dc", rough: 0.6, key: "emBox" }),
    head: stdMat({ color: "#3a3a3a", rough: 0.5, key: "emHead" }),
    lens: new THREE.MeshBasicMaterial({ color: "#fff1d0", toneMapped: true }),
    halo: glowMat("#ffe2b0", 1, haloTex()),
  }), []);
  mats.lens.color.set("#5a5650").lerp(new THREE.Color("#fff1d0").multiplyScalar(5), on);
  mats.halo.opacity = on * halo;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh geometry={G.box} material={mats.box} layers={NOINK} castShadow />
      <mesh geometry={G.head} material={mats.head} layers={NOINK} castShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.165, -0.105, 0.275]} rotation={[-0.55, s * 0.35, 0]}>
          <mesh geometry={G.lens} material={mats.lens} layers={NOINK} />
          {on > 0.01 ? <mesh geometry={memo("last-em-halo", () => new THREE.PlaneGeometry(0.5, 0.5))} material={mats.halo} layers={NOINK} position={[0, 0, 0.02]} scale={haloSize} renderOrder={4} /> : null}
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- the office swivel chair (empty)
export const chairGeo = () => memo("last-chair", () => {
  const P: Parts = {};
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    addBox(P, "base", [Math.cos(a) * 0.17, 0.07, Math.sin(a) * 0.17], [0.34, 0.035, 0.05], [0, -a, 0]);
    addCyl(P, "wheel", [Math.cos(a) * 0.33 - 0.02, 0.03, Math.sin(a) * 0.33], [Math.cos(a) * 0.33 + 0.02, 0.03, Math.sin(a) * 0.33], 0.03, 10);
  }
  addCyl(P, "metal", [0, 0.08, 0], [0, 0.42, 0], 0.025, 10);
  addCyl(P, "base", [0, 0.3, 0], [0, 0.42, 0], 0.035, 10);
  addBox(P, "base", [0, 0.44, 0], [0.22, 0.04, 0.22]);
  addBox(P, "seat", [0, 0.49, 0.02], [0.5, 0.08, 0.48]);
  addBox(P, "base", [0, 0.6, -0.24], [0.06, 0.28, 0.03], [-0.1, 0, 0]);
  addBox(P, "seat", [0, 0.86, -0.27], [0.46, 0.5, 0.07], [-0.12, 0, 0]);
  for (const s of [-1, 1]) {
    addBox(P, "base", [s * 0.27, 0.58, 0.0], [0.03, 0.18, 0.04]);
    addBox(P, "seat", [s * 0.27, 0.67, 0.02], [0.06, 0.03, 0.3]);
  }
  return mergeParts(P);
});
export const chairMats = () => memo("last-chair-mats", () => ({
  base: stdMat({ color: "#26272a", rough: 0.5, metal: 0.3, key: "chBase" }),
  wheel: stdMat({ color: "#151515", rough: 0.6, key: "chWheel" }),
  metal: stdMat({ color: "#a9adb0", rough: 0.25, metal: 0.9, key: "chMetal" }),
  seat: stdMat({ color: "#3b4652", rough: 0.85, key: "chSeat" }),
}));
/** chairs as one group of meshes per chair (pos, yaw) */
export function chairsGroup(list: { p: V3; yaw: number }[]) {
  const G = chairGeo(), M = chairMats();
  const g = new THREE.Group();
  for (const c of list) {
    const one = new THREE.Group();
    for (const k of Object.keys(G) as (keyof typeof G)[]) one.add(mesh(G[k], M[k as keyof typeof M]));
    one.position.set(...c.p); one.rotation.y = c.yaw;
    g.add(one);
  }
  return g;
}

// ---------------------------------------------------------------- small helpers
/** a sagging cable (catenary-ish) between two points as a tube */
export function cableGeo(a: V3, b: V3, sag: number, r: number, seg = 16) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg * 2, r, 6, false);
}
/** box-projected world uvs (metres / `size` per repeat): faces facing z use (x, y), facing x use (z, y), up/down (x, z) */
export function worldUV<T extends THREE.BufferGeometry>(g: T, size: number): T {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = az >= ax && az >= ay ? [x, y] : ax >= ay ? [z, y] : [x, z];
    uv[i * 2] = u / size; uv[i * 2 + 1] = v / size;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
/** lathe (around y) from [radius, y] pairs */
export const latheGeo = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
/** a soft round puff (steam, dust) sprite texture */
export const puffTex = () => cvTex("puff", 128, 128, (g) => {
  const r = rng(13);
  for (let i = 0; i < 14; i++) {
    const x = 64 + (r() - 0.5) * 50, y = 64 + (r() - 0.5) * 50, rad = 22 + r() * 26;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
});
export { mesh, mat4, rng, memo };
