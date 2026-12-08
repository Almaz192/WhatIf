// What If 02 "Invisible", segment 2 (agent B): the arena of the "NBA Finals" (made-up teams FOXES vs WAVES, no logos).
// A big two-tier bowl around a glossy maple court (painted keys, navy apron), courtside chairs in two rows, the
// scorer's table, two baskets with shot clocks, a centre-hung four-sided scoreboard with LED rings, an end-wall board,
// an LED ribbon and lit suites between the tiers, rafter banners, a truss roof and a catwalk ring of light fixtures
// (every light has a source: the fixtures glow, faint haze beams fall from them). A procedural environment map (the
// light ring, the LED bands) gives the court and the glass hero their reflections.
// Render-safe: geometry / canvas maps are built once per page (memo), materials per component (useMemo), everything the
// picture depends on is written during render (scoreboard maps, ribbon scroll, net stretch).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { assetUrl, useAsset, useSceneState } from "../../engine/assets";
import { NOISE_GLSL, memo } from "../util";
import {
  BOWL, FASCIA, FLOOR_SEATS, COURTSIDE, LOWER, OUTER, ROOF_Y, SEATS, TUNNEL, UPPER, standsGeometry, stripGeometry, tunnelGeometry, V3,
} from "./arenaBowl";
import {
  Board, COURT, FLOOR, TEAM, bannerTex, courtPaint, endBoard, panelTex, ribbonTex, scoreScreen, shotClockTex, suiteTex, useArenaFont,
} from "./arenaTex";

// ---------------------------------------------------------------- environment (reflections): the light ring + LED bands
const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function arenaEnv(gl: THREE.WebGLRenderer) {
  let t = envs.get(gl);
  if (t) return t;
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(80, 40, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color("#07090f"), side: THREE.BackSide }));
  box.position.y = 14; s.add(box);
  const em = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  // the catwalk light ring (bright, warm white)
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), em("#fff3e0", 14));
    m.position.set(Math.cos(a) * 21, 29, Math.sin(a) * 15); m.lookAt(0, 0, 0); s.add(m);
  }
  // LED ribbon + suites band
  const band = (y: number, h: number, c: string, k: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, h, 48, 1, true), em(c, k)); m.position.y = y; m.scale.z = 0.72; s.add(m); };
  band(10, 0.8, TEAM.home.main, 2.2); band(11.7, 1.6, "#ffcf8a", 0.9); band(1, 0.9, TEAM.home.second, 1.4);
  // the scoreboard screens
  const sb = new THREE.Mesh(new THREE.BoxGeometry(11, 6, 8.4), em("#6fa8ff", 0.9)); sb.position.y = 20; s.add(sb);
  // the court below (warm)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(36, 22), em("#b07a44", 0.5)); fl.rotation.x = -Math.PI / 2; fl.position.y = -5.9; s.add(fl);
  const pm = new THREE.PMREMGenerator(gl);
  t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  envs.set(gl, t);
  return t;
}

// ---------------------------------------------------------------- the court floor (maple grain + paint, clearcoat)
const wl = new THREE.TextureLoader();
function useWood() {
  return useAsset<THREE.Texture>("inv-arena:wood", async () => {
    const t = await wl.loadAsync(assetUrl("inv/arena/wood_floor/color.jpg"));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  });
}
function courtMaterial(wood: THREE.Texture) {
  const m = new THREE.MeshPhysicalMaterial({ map: courtPaint(), roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.1, envMapIntensity: 1.0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWood = { value: wood };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWP;\nuniform sampler2D uWood;\n${NOISE_GLSL}`)
      .replace("#include <map_fragment>", `
        vec4 paint = texture2D(map, vMapUv);
        // maple strips: the plank texture rotated so the boards run along x, ~6 cm wide, plus a slow tone drift
        vec3 grain = texture2D(uWood, vec2(vWP.z, vWP.x * 0.35) / 0.62).rgb;
        float gl = dot(grain, vec3(0.3333));
        vec3 maple = vec3(0.80, 0.52, 0.27) * (0.55 + 1.05 * gl);
        maple *= 0.9 + 0.16 * wiFbm(vWP.xz * vec2(0.08, 0.6));
        vec3 col = mix(maple, paint.rgb * (0.86 + 0.3 * gl), paint.a);
        diffuseColor.rgb *= col;`);
  };
  m.customProgramCacheKey = () => "inv-arena-court";
  return m;
}

// ---------------------------------------------------------------- shared geometry (built once)
const G = {
  stands: () => memo("inv-arena:g:stands", standsGeometry),
  tunnel: () => memo("inv-arena:g:tunnel", tunnelGeometry),
  ribbon: () => memo("inv-arena:g:ribbon", () => stripGeometry(FASCIA.o - 0.05, FASCIA.y0 + 0.25, FASCIA.y0 + 1.05, 5.5)),
  suites: () => memo("inv-arena:g:suites", () => stripGeometry(FASCIA.o - 0.04, FASCIA.y0 + 1.35, FASCIA.y1 - 0.35, 6)),
  panel: () => memo("inv-arena:g:panel", () => stripGeometry(-0.03, 0.12, LOWER.y0 - 0.08, 6.5, true)),
  seat: () => memo("inv-arena:g:seat", () => {
    const a = new RoundedBoxGeometry(0.46, 0.07, 0.4, 2, 0.025); a.translate(0, 0.42, 0.0);
    const b = new RoundedBoxGeometry(0.46, 0.42, 0.06, 2, 0.025); b.rotateX(-0.12); b.translate(0, 0.68, -0.22);
    const g = mergeGeometries([a.toNonIndexed(), b.toNonIndexed()].map((x) => { x.deleteAttribute("uv"); return x; }))!;
    return g;
  }),
  chair: () => memo("inv-arena:g:chair", () => {
    // padded courtside chair: seat top at COURTSIDE.seatH, high back, four thin legs
    const parts: THREE.BufferGeometry[] = [];
    const s = new RoundedBoxGeometry(0.52, 0.13, 0.5, 3, 0.05); s.translate(0, COURTSIDE.seatH - 0.065, 0.02); parts.push(s);
    const b = new RoundedBoxGeometry(0.52, 0.56, 0.11, 3, 0.05); b.rotateX(-0.1); b.translate(0, COURTSIDE.seatH + 0.27, -0.25); parts.push(b);
    for (const [x, z] of [[-0.22, 0.2], [0.22, 0.2], [-0.22, -0.2], [0.22, -0.2]]) { const l = new THREE.CylinderGeometry(0.014, 0.014, COURTSIDE.seatH - 0.12, 6); l.translate(x, (COURTSIDE.seatH - 0.12) / 2, z); parts.push(l); }
    return mergeGeometries(parts.map((x) => { const y = x.index ? x.toNonIndexed() : x; y.deleteAttribute("uv"); return y; }))!;
  }),
  towel: () => memo("inv-arena:g:towel", () => { const g = new THREE.PlaneGeometry(0.4, 0.34, 1, 4); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, 0.02 * Math.sin(p.getY(i) * 9)); g.rotateX(-0.1); g.translate(0, COURTSIDE.seatH + 0.42, -0.31); g.computeVertexNormals(); return g; }),
};

/** seat instance matrices + colours (lower tier deep red, upper navy) */
const seatInstances = () => memo("inv-arena:seats", () => {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const mats = SEATS.map((s) => m.clone().compose(new THREE.Vector3(...s.pos), q.setFromAxisAngle(up, s.yaw), one));
  const cols = SEATS.map((s) => new THREE.Color(s.tier ? "#26324c" : "#5c1d27").multiplyScalar(0.92 + 0.16 * ((s.i * 0.618) % 1)));
  return { mats, cols };
});

// ---------------------------------------------------------------- materials (per component)
const std = (c: string, rough = 0.85, metal = 0, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...o });
const emis = (map: THREE.Texture, k: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: map, emissiveIntensity: k, roughness: 0.6, ...o });
function useMats() {
  return useMemo(() => ({
    conc: std("#3b3d44", 0.92, 0, { side: THREE.DoubleSide }),
    dark: std("#15171d", 0.9, 0, { side: THREE.DoubleSide }),
    roof: std("#08090d", 1),
    seat: std("#ffffff", 0.6),
    chair: std("#18181d", 0.45, 0.1),
    towel: std(TEAM.home.second, 0.9, 0, { side: THREE.DoubleSide }),
    riser: std("#20232b", 0.8),
    steel: std("#2a2d34", 0.55, 0.6),
    steelLight: std("#8a8f98", 0.4, 0.8),
    tunnel: std("#767b86", 0.8),
    tunnelLed: new THREE.MeshStandardMaterial({ color: "#000", emissive: TEAM.home.main, emissiveIntensity: 2.2 }),
    tunnelLight: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff2dc", emissiveIntensity: 4 }),
    lens: new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff4e2", emissiveIntensity: 7 }),
    housing: std("#1a1c22", 0.6, 0.5),
    ribbon: emis(ribbonTex(), 2.4),
    suites: emis(suiteTex(), 1.25),
    panel: emis(panelTex(), 1.6),
    pad: std(TEAM.apron, 0.7),
    padStripe: std(TEAM.home.main, 0.7),
    rim: std("#e4521f", 0.35, 0.6),
    board: new THREE.MeshStandardMaterial({ color: "#dfe8ee", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false }),
    boardLine: std("#ffffff", 0.5),
    net: new THREE.MeshStandardMaterial({ color: "#f4f2ee", roughness: 0.9, alphaMap: netTex(), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }),
    table: std("#111318", 0.5, 0.2),
    jumboBody: std("#0c0d12", 0.6, 0.4),
    cable: std("#30333a", 0.5, 0.7),
    beam: new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uCol: { value: new THREE.Color("#fff1dc") }, uK: { value: 0.05 } },
      vertexShader: `varying float vV; varying vec3 vN; varying vec3 vView; void main(){ vV = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vView = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uK; varying float vV; varying vec3 vN; varying vec3 vView; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vView))), 1.6); float a = uK * edge * smoothstep(0.0, 0.35, vV) * (0.35 + 0.65 * vV); gl_FragColor = vec4(uCol * a, 1.0); }`,
    }),
  }), []);
}
const netTex = () => memo("inv-arena:net", () => {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128;
  const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#fff"; g.lineWidth = 5;
  for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3);
  return t;
});

// ---------------------------------------------------------------- pieces
/** a basket at side s (+1 = the +x end): padded stanchion, arm, glass board with lines, rim, net, shot clock */
export const BASKET = (s: 1 | -1) => ({ rim: [s * COURT.hoopX, COURT.rim, 0] as V3, board: s * (COURT.hx - 1.22) });
const Basket: React.FC<{ s: 1 | -1; M: ReturnType<typeof useMats>; net: number; shot: string; rimDip: number }> = ({ s, M, net, shot, rimDip }) => {
  const bx = BASKET(s).board, hx = s * COURT.hoopX;
  const sc = useMemo(() => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: shotClockTex(shot), emissiveIntensity: 2.2 }), [shot]);
  const st = net;   // 0..1 the net stretches down and swings in after the ball
  return (
    <group>
      {/* stanchion base (padded), arm */}
      <mesh material={M.pad} position={[s * 16.3, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[1.7, 1.2, 1.2]} /></mesh>
      <mesh material={M.padStripe} position={[s * 15.44, 0.6, 0]}><boxGeometry args={[0.02, 0.18, 1.21]} /></mesh>
      <mesh material={M.pad} position={[s * 16.0, 2.35, 0]} rotation={[0, 0, s * 0.42]} castShadow><boxGeometry args={[0.36, 2.9, 0.36]} /></mesh>
      <mesh material={M.steel} position={[s * 14.45, 3.55, 0]} castShadow><boxGeometry args={[2.6, 0.22, 0.26]} /></mesh>
      {/* backboard (glass) + frame + lines */}
      <group position={[bx, 3.42, 0]}>
        <mesh material={M.board}><boxGeometry args={[0.03, 1.07, 1.83]} /></mesh>
        {[[0, 0.52, 0, 1.83, 0.035], [0, -0.52, 0, 1.83, 0.035], [0, 0, 0.9, 0.035, 1.07], [0, 0, -0.9, 0.035, 1.07]].map(([, y, z, w, h], i) => (
          <mesh key={i} material={M.boardLine} position={[-s * 0.02, y, z]}><boxGeometry args={[0.012, h, w]} /></mesh>
        ))}
        {[[0, -0.15, 0, 0.59, 0.04], [0, -0.38, 0, 0.59, 0.04], [0, -0.265, 0.28, 0.04, 0.45], [0, -0.265, -0.28, 0.04, 0.45]].map(([, y, z, w, h], i) => (
          <mesh key={`i${i}`} material={M.boardLine} position={[-s * 0.02, y, z]}><boxGeometry args={[0.012, h, w]} /></mesh>
        ))}
        {/* shot clock on top */}
        <mesh material={M.table} position={[s * 0.05, 0.72, 0]}><boxGeometry args={[0.3, 0.32, 0.62]} /></mesh>
        <mesh material={sc} position={[-s * 0.11, 0.72, 0]} rotation={[0, -s * Math.PI / 2, 0]}><planeGeometry args={[0.56, 0.28]} /></mesh>
      </group>
      {/* rim (dips a little when grabbed) + bracket */}
      <group position={[hx, COURT.rim - rimDip * 0.05, 0]} rotation={[0, 0, s * rimDip * 0.12]}>
        <mesh material={M.rim} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.2286, 0.011, 8, 32]} /></mesh>
        <mesh material={M.rim} position={[s * 0.3, -0.02, 0]}><boxGeometry args={[0.16, 0.04, 0.12]} /></mesh>
        {/* net: an open truncated cone, stretched by the ball */}
        <mesh material={M.net} position={[0, -0.22 - 0.1 * st, 0]} scale={[1 - 0.25 * st, 1 + 0.45 * st, 1 - 0.25 * st]}>
          <cylinderGeometry args={[0.225, 0.15, 0.44, 24, 3, true]} />
        </mesh>
      </group>
    </group>
  );
};

/** the centre-hung scoreboard: 4 screens, LED rings, speaker clusters, cables to the roof */
const JUMBO = { y0: 16.6, y1: 24.2, wx: 11, wz: 8.4 };
const Jumbotron: React.FC<{ M: ReturnType<typeof useMats>; board: Board }> = ({ M, board }) => {
  const sc = useMemo(() => ({ wide: emis(scoreScreen(board, true), 1.5), narrow: emis(scoreScreen(board, false), 1.5) }), [board]);
  const ring = useMemo(() => { const m = emis(ribbonTex(), 2.6); return m; }, []);
  const { y0, y1, wx, wz } = JUMBO, ym = (y0 + y1) / 2, h = y1 - y0 - 1.6;
  return (
    <group>
      <mesh material={M.jumboBody} position={[0, ym, 0]}><boxGeometry args={[wx, y1 - y0, wz]} /></mesh>
      <mesh material={sc.wide} position={[0, ym, wz / 2 + 0.02]}><planeGeometry args={[wx - 0.5, h]} /></mesh>
      <mesh material={sc.wide} position={[0, ym, -wz / 2 - 0.02]} rotation={[0, Math.PI, 0]}><planeGeometry args={[wx - 0.5, h]} /></mesh>
      <mesh material={sc.narrow} position={[wx / 2 + 0.02, ym, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[wz - 0.5, h]} /></mesh>
      <mesh material={sc.narrow} position={[-wx / 2 - 0.02, ym, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[wz - 0.5, h]} /></mesh>
      {/* LED rings (top and bottom bands) */}
      {[y0 + 0.4, y1 - 0.4].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh material={ring} position={[0, 0, wz / 2 + 0.03]}><planeGeometry args={[wx, 0.6]} /></mesh>
          <mesh material={ring} position={[0, 0, -wz / 2 - 0.03]} rotation={[0, Math.PI, 0]}><planeGeometry args={[wx, 0.6]} /></mesh>
          <mesh material={ring} position={[wx / 2 + 0.03, 0, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[wz, 0.6]} /></mesh>
          <mesh material={ring} position={[-wx / 2 - 0.03, 0, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[wz, 0.6]} /></mesh>
        </group>
      ))}
      {/* speaker clusters and the rigging */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => (
        <group key={`${sx}${sz}`}>
          <mesh material={M.housing} position={[sx * 3.4, y1 + 0.9, sz * 2.4]}><boxGeometry args={[1.2, 1.8, 1.0]} /></mesh>
          <mesh material={M.cable} position={[sx * 5, (y1 + ROOF_Y) / 2, sz * 3.8]}><cylinderGeometry args={[0.04, 0.04, ROOF_Y - y1, 6]} /></mesh>
        </group>
      )))}
      <mesh material={M.jumboBody} position={[0, y0 - 0.5, 0]}><boxGeometry args={[4, 1, 3]} /></mesh>
    </group>
  );
};

/** catwalk ring of light fixtures (y 29) aimed at the court + faint haze beams from some of them */
const RING = { y: 29, ax: 21, az: 15, step: 1.9 };
const ringPoints = () => memo("inv-arena:ring", () => {
  const pts: V3[] = [];
  for (let x = -RING.ax; x <= RING.ax + 1e-6; x += RING.step) { pts.push([x, RING.y, RING.az]); pts.push([x, RING.y, -RING.az]); }
  for (let z = -RING.az + RING.step; z < RING.az - 1e-6; z += RING.step) { pts.push([RING.ax, RING.y, z]); pts.push([-RING.ax, RING.y, z]); }
  return pts;
});
const Catwalk: React.FC<{ M: ReturnType<typeof useMats>; beams: boolean }> = ({ M, beams }) => {
  const o = useMemo(() => {
    const pts = ringPoints(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = new THREE.Vector3(0, 0, 1);
    const hous: THREE.Matrix4[] = [], lens: THREE.Matrix4[] = [];
    for (const p of pts) {
      const aim = new THREE.Vector3(p[0] * 0.25, 0, p[2] * 0.25).sub(new THREE.Vector3(...p)).normalize();
      q.setFromUnitVectors(up, aim);
      hous.push(m.clone().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1)));
      lens.push(m.clone().compose(new THREE.Vector3(...p).addScaledVector(aim, 0.24), q, new THREE.Vector3(1, 1, 1)));
    }
    const hg = new THREE.CylinderGeometry(0.32, 0.36, 0.45, 10); hg.rotateX(Math.PI / 2);
    const lg = new THREE.CircleGeometry(0.28, 14);
    const mk = (g: THREE.BufferGeometry, mat: THREE.Material, ms: THREE.Matrix4[]) => { const im = new THREE.InstancedMesh(g, mat, ms.length); ms.forEach((x, i) => im.setMatrixAt(i, x)); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; return im; };
    // the catwalk itself (a rectangle of trusses)
    const tr: THREE.BufferGeometry[] = [];
    for (const z of [-RING.az, RING.az]) { const b = new THREE.BoxGeometry(2 * RING.ax + 1, 0.5, 1.0); b.translate(0, RING.y + 0.55, z); tr.push(b); }
    for (const x of [-RING.ax, RING.ax]) { const b = new THREE.BoxGeometry(1.0, 0.5, 2 * RING.az + 1); b.translate(x, RING.y + 0.55, 0); tr.push(b); }
    // roof trusses
    for (let x = -48; x <= 48; x += 8) { const b = new THREE.BoxGeometry(0.5, 1.6, 90); b.translate(x, ROOF_Y - 1.0, 0); tr.push(b); }
    for (let z = -40; z <= 40; z += 10) { const b = new THREE.BoxGeometry(100, 0.35, 0.35); b.translate(0, ROOF_Y - 1.7, z); tr.push(b); }
    return { hous: mk(hg, M.housing, hous), lens: mk(lg, M.lens, lens), truss: mergeGeometries(tr)!, pts };
  }, [M]);
  return (
    <group>
      <primitive object={o.hous} />
      <primitive object={o.lens} />
      <mesh geometry={o.truss} material={M.steel} />
      {beams ? o.pts.filter((_, i) => i % 7 === 3).map((p, i) => {
        const tgt = new THREE.Vector3(p[0] * 0.25, 0, p[2] * 0.25), from = new THREE.Vector3(...p), L = from.distanceTo(tgt);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), tgt.clone().sub(from).normalize());
        const mid = from.clone().lerp(tgt, 0.5);
        return <mesh key={i} material={M.beam} position={mid} quaternion={q} renderOrder={5}><cylinderGeometry args={[0.3, 3.2, L, 20, 1, true]} /></mesh>;
      }) : null}
    </group>
  );
};

// ---------------------------------------------------------------- the arena
export type ArenaProps = {
  board: Board;              // the scoreboards' state
  ribbon?: number;           // LED ribbon scroll (metres along the bowl), animate with the frame
  net?: number;              // 0..1 net stretch at the +x basket (the dunk)
  rimDip?: number;           // 0..1 the +x rim pulled down (the dunker hangs on it)
  beams?: boolean;           // haze beams from the fixtures (default true)
  far?: boolean;             // the upper tier, roof, banners, end board (default true)
};
export const Arena: React.FC<ArenaProps> = ({ board, ribbon = 0, net = 0, rimDip = 0, beams = true, far = true }) => {
  const fontOk = useArenaFont();
  const wood = useWood();
  const { gl, scene } = useThree();
  const M = useMats();
  const court = useMemo(() => (wood ? courtMaterial(wood) : null), [wood]);
  const env = arenaEnv(gl);
  useSceneState(scene, `inv-arena-env:${env.uuid}`, () => ({ environment: env }));
  const st = useMemo(() => {
    if (!fontOk) return null;
    const { mats, cols } = seatInstances();
    const im = new THREE.InstancedMesh(G.seat(), M.seat, mats.length);
    mats.forEach((x, i) => im.setMatrixAt(i, x)); cols.forEach((c, i) => im.setColorAt(i, c));
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.receiveShadow = true;
    // courtside chairs + towels
    const cm = new THREE.InstancedMesh(G.chair(), M.chair, FLOOR_SEATS.length), tm = new THREE.InstancedMesh(G.towel(), M.towel, FLOOR_SEATS.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    FLOOR_SEATS.forEach((s, i) => { const x = m.clone().compose(new THREE.Vector3(...s.pos), q.setFromAxisAngle(up, s.yaw), one); cm.setMatrixAt(i, x); tm.setMatrixAt(i, x); });
    for (const x of [cm, tm]) { x.instanceMatrix.needsUpdate = true; x.frustumCulled = false; x.castShadow = true; x.receiveShadow = true; }
    const banners = [...Array(8)].map((_, i) => ({ z: -12.25 + i * 3.5, mat: new THREE.MeshStandardMaterial({ map: bannerTex(i % 2 ? "away" : "home", i), transparent: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: bannerTex(i % 2 ? "away" : "home", i), emissiveIntensity: 0.12 }) }));
    return { seats: im, chairs: cm, towels: tm, banners };
  }, [fontOk, M]);
  const end = useMemo(() => (fontOk ? emis(endBoard(board), 1.4) : null), [fontOk, board]);
  // per-frame: ribbon scroll (written during render)
  const rt = ribbonTex(); rt.offset.x = ribbon / 5.5;
  if (!fontOk || !wood || !court || !st || !end) return null;
  const S = standsGeometry;
  void S;
  const endX = BOWL.bx + OUTER - 0.4;
  return (
    <group>
      {/* floor (court + apron), the tunnel */}
      <mesh material={court} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[2 * FLOOR.FX, 2 * FLOOR.FZ]} /></mesh>
      <mesh geometry={G.tunnel()} material={M.tunnel} receiveShadow />
      {[0.6, 2.6, 4.6, 6.6, 8.6].map((d) => <mesh key={d} material={M.tunnelLight} position={[BOWL.bx + d, TUNNEL.h - 0.02, (TUNNEL.open[0] + TUNNEL.open[1]) / 2]} rotation-x={Math.PI / 2}><planeGeometry args={[0.3, 1.9]} /></mesh>)}
      {[1.2, 4.6].map((d) => <pointLight key={d} color="#fff0da" intensity={9} distance={0} decay={2} position={[BOWL.bx + d, TUNNEL.h - 0.25, (TUNNEL.open[0] + TUNNEL.open[1]) / 2]} />)}
      {/* the home-team LED frame around the tunnel mouth */}
      <mesh material={M.tunnelLed} position={[BOWL.bx - 0.04, TUNNEL.h + 0.17, (TUNNEL.open[0] + TUNNEL.open[1]) / 2]} rotation-y={-Math.PI / 2}><planeGeometry args={[TUNNEL.open[1] - TUNNEL.open[0] + 0.3, 0.22]} /></mesh>
      {TUNNEL.open.map((z, i) => <mesh key={i} material={M.tunnelLed} position={[BOWL.bx - 0.04, TUNNEL.h / 2 + 0.07, z + (i ? 0.08 : -0.08)]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.12, TUNNEL.h + 0.14]} /></mesh>)}
      {/* stands */}
      <mesh geometry={G.stands().conc} material={M.conc} receiveShadow />
      <mesh geometry={G.stands().dark} material={M.dark} />
      <primitive object={st.seats} />
      <mesh geometry={G.ribbon()} material={M.ribbon} />
      <mesh geometry={G.suites()} material={M.suites} />
      <mesh geometry={G.panel()} material={M.panel} />
      {/* courtside: chairs, towels, the B-row riser, the scorer's table, baskets */}
      <primitive object={st.chairs} />
      <primitive object={st.towels} />
      {[1, -1].map((s) => <mesh key={s} material={M.riser} position={[0, COURTSIDE.riser / 2, s * COURTSIDE.zB]} receiveShadow><boxGeometry args={[23.4, COURTSIDE.riser, 0.95]} /></mesh>)}
      <group position={[0, 0, -8.85]}>
        <mesh material={M.table} position={[0, 0.38, 0]} castShadow receiveShadow><boxGeometry args={[7.6, 0.76, 0.8]} /></mesh>
        <mesh material={M.panel} position={[0, 0.4, 0.41]}><planeGeometry args={[7.5, 0.55]} /></mesh>
      </group>
      <Basket s={1} M={M} net={net} shot={board.shot} rimDip={rimDip} />
      <Basket s={-1} M={M} net={0} shot={board.shot} rimDip={0} />
      {/* overhead: the scoreboard, catwalk lights, trusses, roof */}
      <Jumbotron M={M} board={board} />
      <Catwalk M={M} beams={beams} />
      {far ? (
        <group>
          <mesh material={M.roof} position={[0, ROOF_Y, 0]} rotation-x={Math.PI / 2}><planeGeometry args={[2 * (BOWL.bx + OUTER) + 4, 2 * (BOWL.bz + OUTER) + 4]} /></mesh>
          <mesh material={end} position={[endX, 27.2, 0]} rotation-y={-Math.PI / 2}><planeGeometry args={[26, 6.5]} /></mesh>
          <mesh material={M.jumboBody} position={[endX + 0.2, 27.2, 0]} rotation-y={-Math.PI / 2}><planeGeometry args={[27, 7.4]} /></mesh>
          {st.banners.map((b, i) => <mesh key={i} material={b.mat} position={[endX - 2.5, ROOF_Y - 3.4, b.z]} rotation-y={-Math.PI / 2}><planeGeometry args={[2.6, 5.2]} /></mesh>)}
        </group>
      ) : null}
    </group>
  );
};
export { UPPER, LOWER };
