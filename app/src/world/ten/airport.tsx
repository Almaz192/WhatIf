// What If 04 "Ten Million" (agent D): s9 / s11b - the airport's passport control. A bright hall: a polished stone floor,
// a glass curtain wall on the east (+x) with a parked jet outside (no logos, no flags), a back wall with gates and plain
// pictogram signs (no text), long light strips in the ceiling, queue belts on chrome posts, a row of officers' booths.
// The traveller stands at the counter of BOOTH (z < 0, facing +z); the officer sits on a stool inside (facing -z).
//   <AirportHall />                     the hall (static)
//   <Booth x />                         one booth: counter, side panels, the officer's desk, stool, keyboard, the face-scan
//                                       camera on its post (SCAN); `scan` 0..1 green -> red status ring
//   <ScanMonitor tex alert />           the officer's monitor showing the face-scan feed (useLiveView from SCAN_VIEW) with a
//                                       bracket frame on the face: green, red when `alert` = 1
//   <Shades m /> <Cuffs l r />          the sunglasses (off his face) and the handcuffs (rings on both wrists + a chain)
//   OFFICER                             the officer's spec (navy uniform, plain, no badges)
// Real metres, y up. Everything NOINK. Geometry / textures / materials built once per page (memo), set during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { usePBR } from "../../engine/assets";
import type { YouSpec } from "../../cast/You";
import { YOU } from "../../cast/You";
import { memo, rng } from "../util";
import { box, cvTex, cyl, cylAB, glow, mergeParts, Parts, PartsMesh, quad, rbox, std, V3, CamPose } from "./passportKit";

export const HALL = { x: [-22, 24] as [number, number], z: [-26, 9] as [number, number], H: 7.5, glassX: 24 };
/** the booth he walks up to: its counter front at z = 0, centred on x = BOOTH.x */
export const BOOTH = { x: 0, counterY: 1.12, deskY: 0.76, w: 1.9, d: 2.0, panelH: 1.3 };
/** where he stands at the counter (facing +z) and where the officer sits (facing -z) */
export const TRAVELLER: V3 = [0.05, 0, -0.62];
export const OFFICER_AT: V3 = [-0.05, 0, 1.05];
/** the face-scan camera: its lens (world) and the live view it sends to the monitor */
export const SCAN = { lens: [-0.52, 1.5, -0.06] as V3 };
export const SCAN_VIEW: CamPose = { pos: SCAN.lens, look: [TRAVELLER[0] - 0.04, 1.44, TRAVELLER[2]], fov: 46 };
/** the officer's monitor (on his desk, to his right, turned toward him) */
export const MONITOR = { pos: [0.42, 0.98, 0.45] as V3, yaw: -0.3, w: 0.5, h: 0.32 };

export const OFFICER: YouSpec = {
  ...YOU, skin: "#c98c5d", hair: "#2a1d18", hairDots: "#170f0b", hairStyle: "cap", cap: "#1f2a3c",
  top: "jacket", hoodie: "#2a3a55", top2: "#d6e4ef", jeans: "#232a36", shoe: "#1d1b1a", sole: "#141312", accent: "#2a3a55",
  build: 1.1, height: 1.03,
};

// ---------------------------------------------------------------- materials
const pictoTex = (kind: number) => cvTex(`air:picto${kind}`, 512, 256, (g) => {
  g.fillStyle = "#1d3f6e"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#ffffff"; g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.lineCap = "round";
  if (kind === 0) {           // a person + a passport booklet + an arrow
    g.beginPath(); g.arc(150, 70, 26, 0, 7); g.fill();
    g.beginPath(); g.moveTo(150, 100); g.lineTo(150, 170); g.moveTo(150, 120); g.lineTo(110, 150); g.moveTo(150, 120); g.lineTo(190, 150);
    g.moveTo(150, 170); g.lineTo(125, 225); g.moveTo(150, 170); g.lineTo(175, 225); g.stroke();
    g.fillRect(250, 70, 80, 110); g.fillStyle = "#1d3f6e"; g.beginPath(); g.arc(290, 115, 20, 0, 7); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(380, 100); g.lineTo(440, 128); g.lineTo(380, 156); g.closePath(); g.fill();
    g.fillRect(350, 118, 40, 20);
  } else {                    // a plane and an arrow
    g.save(); g.translate(170, 128); g.rotate(-0.6);
    g.fillRect(-70, -12, 140, 24); g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, -70); g.lineTo(38, -70); g.lineTo(20, 0); g.lineTo(38, 70); g.lineTo(20, 70); g.closePath(); g.fill();
    g.fillRect(-70, -34, 16, 68); g.restore();
    g.beginPath(); g.moveTo(330, 90); g.lineTo(420, 128); g.lineTo(330, 166); g.closePath(); g.fill(); g.fillRect(280, 116, 60, 24);
  }
});
const jetTex = () => cvTex("air:jet", 1024, 128, (g) => {
  g.fillStyle = "#f4f4f2"; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = "#2a6fa8"; g.fillRect(0, 92, 1024, 10);                     // a plain cheat line (no logo)
  g.fillStyle = "#3a4450";
  for (let x = 120; x < 900; x += 18) g.fillRect(x, 54, 8, 12);              // cabin windows
  g.fillRect(70, 40, 30, 58);                                                // the front door outline
});
const useAirMats = () => {
  const floor = usePBR({ albedo: "ten/marble012/color.jpg", normal: "ten/marble012/normal_gl.jpg", roughness: "ten/marble012/roughness.jpg", repeat: [1, 1], color: "#e6e2da", roughnessValue: 0.35 });
  return useMemo(() => (floor ? ({
    floor,
    wall: std({ color: "#e9e7e1", roughness: 0.8 }), wallWarm: std({ color: "#d8c8ae", roughness: 0.7 }), wood: std({ color: "#a8784c", roughness: 0.6 }),
    ceil: std({ color: "#f2f1ec", roughness: 0.9 }), strip: glow("#fff8ec", 3.2), mullion: std({ color: "#5b6168", roughness: 0.4, metalness: 0.6 }),
    glass: std({ color: "#b7d2e2", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.18, depthWrite: false }),
    tarmac: std({ color: "#7d7f80", roughness: 0.95 }), grassOut: std({ color: "#87a05a", roughness: 1 }),
    jet: std({ map: jetTex(), roughness: 0.35 }), jetW: std({ color: "#e9eaea", roughness: 0.4 }), jetTail: std({ color: "#2a6fa8", roughness: 0.4 }), engine: std({ color: "#c9ccce", roughness: 0.35, metalness: 0.5 }), dark: std({ color: "#222629", roughness: 0.5 }),
    post: std({ color: "#d4d8db", roughness: 0.18, metalness: 0.95 }), belt: std({ color: "#2b4f8a", roughness: 0.6 }),
    booth: std({ color: "#f1efe9", roughness: 0.5 }), boothTop: std({ color: "#6b4a34", roughness: 0.45 }), boothBand: std({ color: "#2b4f8a", roughness: 0.5 }),
    desk: std({ color: "#c8c2b6", roughness: 0.6 }), black: std({ color: "#1b1d20", roughness: 0.45 }), grey: std({ color: "#5a6068", roughness: 0.5, metalness: 0.3 }),
    picto0: std({ map: pictoTex(0), roughness: 0.6, emissive: new THREE.Color("#ffffff"), emissiveMap: pictoTex(0), emissiveIntensity: 0.55 }),
    picto1: std({ map: pictoTex(1), roughness: 0.6, emissive: new THREE.Color("#ffffff"), emissiveMap: pictoTex(1), emissiveIntensity: 0.55 }),
    plant: std({ color: "#4f7a36", roughness: 0.9, flatShading: true }), pot: std({ color: "#7a6a58", roughness: 0.8 }),
  } as Record<string, THREE.Material>) : null), [floor]);
};

// ---------------------------------------------------------------- the hall
const hallGeo = () => memo("tenD:air:hall", () => {
  const P: Parts = {}, { x, z, H, glassX } = HALL;
  box(P, "floor", x, [-0.1, 0], z, 2.4);
  box(P, "ceil", x, [H, H + 0.2], z);
  // ceiling light strips across x
  for (let zz = z[0] + 2; zz < z[1]; zz += 3.2) box(P, "strip", [x[0] + 1, glassX - 1], [H - 0.06, H - 0.01], [zz - 0.09, zz + 0.09]);
  // back wall (behind the queue) with wood cladding, gates, pictograms
  box(P, "wall", x, [0, H], [z[0] - 0.3, z[0]]);
  box(P, "wallWarm", [x[0], glassX], [0, 3.2], [z[0], z[0] + 0.06]);
  for (const gx of [-12, -4, 4, 12]) box(P, "dark", [gx - 1.1, gx + 1.1], [0, 2.6], [z[0] + 0.06, z[0] + 0.09]);
  // west wall (solid) and north wall behind the booths
  box(P, "wall", [x[0] - 0.3, x[0]], [0, H], z);
  box(P, "wall", x, [0, H], [z[1], z[1] + 0.3]);
  // east glass curtain wall: mullions every 3 m, transoms, a low sill
  for (let zz = z[0]; zz <= z[1] + 0.01; zz += 3) box(P, "mullion", [glassX - 0.08, glassX + 0.08], [0, H], [zz - 0.06, zz + 0.06]);
  for (const yy of [0.35, 3.6]) box(P, "mullion", [glassX - 0.07, glassX + 0.07], [yy - 0.05, yy + 0.05], z);
  box(P, "glass", [glassX - 0.01, glassX + 0.01], [0, H], z);
  // outside: the apron and grass, far away
  box(P, "tarmac", [glassX, 240], [-0.4, -0.2], [-200, 200], 4);
  box(P, "grassOut", [240, 600], [-0.4, -0.25], [-400, 400], 4);
  // the queue: belts on chrome posts, lanes running along z in front of the booths
  for (let lane = -3; lane <= 3; lane++) {
    const lx = lane * 1.3 + 0.65;
    for (let zz = -2.6; zz > -13; zz -= 2.1) {
      cyl(P, "post", [lx, zz], [0, 0.95], 0.03, 0.03, 10);
      cyl(P, "post", [lx, zz], [0, 0.03], 0.16, 0.16, 16);
      if (zz - 2.1 > -13) box(P, "belt", [lx - 0.012, lx + 0.012], [0.82, 0.9], [zz - 2.1, zz]);
    }
  }
  // pictogram signs hanging over the booth row
  for (const sx of [-5.2, 0, 5.2]) {
    quad(P, sx === 0 ? "picto0" : "picto1", [sx, 3.9, -1.2], 1.6, 0.8, Math.PI);
    box(P, "black", [sx - 0.82, sx + 0.82], [3.48, 4.32], [-1.17, -1.13]);
    cylAB(P, "post", [sx - 0.6, 4.3, -1.15], [sx - 0.6, HALL.H, -1.15], 0.012, 6); cylAB(P, "post", [sx + 0.6, 4.3, -1.15], [sx + 0.6, HALL.H, -1.15], 0.012, 6);
  }
  // planters by the glass
  for (const zz of [-20, -12, -4]) {
    cyl(P, "pot", [glassX - 1.2, zz], [0, 0.55], 0.45, 0.5, 20);
    const ico = new THREE.IcosahedronGeometry(1, 1), r = rng(Math.round(zz * 3) + 90);
    for (let i = 0; i < 7; i++) { const g = ico.clone(), s = 0.3 + r() * 0.25; g.scale(s, s * 1.3, s); g.translate(glassX - 1.2 + (r() - 0.5) * 0.5, 0.75 + r() * 0.8, zz + (r() - 0.5) * 0.5); (P.plant ??= []).push(g.toNonIndexed()); }
  }
  return mergeParts(P);
});
/** a jet parked on the apron (generic white airliner, a plain blue cheat line and tail: no logo, no flag) */
const jetGeo = () => memo("tenD:air:jet", () => {
  const P: Parts = {}, c: V3 = [70, 0, -18];
  const body = new THREE.CapsuleGeometry(2.0, 30, 8, 24); body.rotateX(Math.PI / 2); body.translate(c[0], 4.2, c[2]);
  // map the cheat-line texture around the body: u along z, v by height
  const p = body.attributes.position as THREE.BufferAttribute, uv = body.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) - c[2] + 17) / 34, (p.getY(i) - 2.2) / 4);
  (P.jet ??= []).push(body.toNonIndexed());
  const wing = new THREE.BoxGeometry(32, 0.35, 5); wing.translate(c[0], 3.0, c[2] + 1); (P.jetW ??= []).push(wing.toNonIndexed());
  const stab = new THREE.BoxGeometry(11, 0.25, 2.6); stab.translate(c[0], 4.8, c[2] - 15.5); (P.jetW ??= []).push(stab.toNonIndexed());
  const fin = new THREE.BoxGeometry(0.35, 7, 4); fin.translate(c[0], 8.6, c[2] - 15.2); fin.rotateX(0); (P.jetTail ??= []).push(fin.toNonIndexed());
  for (const s of [-1, 1]) {
    const eng = new THREE.CylinderGeometry(1.1, 1.0, 3.8, 20); eng.rotateX(Math.PI / 2); eng.translate(c[0] + s * 6.5, 2.0, c[2] + 3); (P.engine ??= []).push(eng.toNonIndexed());
    for (const zz of [-6, 8]) { const g = new THREE.CylinderGeometry(0.16, 0.16, 2.6, 8); g.translate(c[0] + s * 1.2, 1.3, c[2] + zz); (P.dark ??= []).push(g.toNonIndexed()); }
  }
  for (const k of Object.keys(P)) P[k] = P[k].map((g) => { if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
  return mergeParts(P);
});
export const AirportHall: React.FC = () => {
  const M = useAirMats();
  if (!M) return null;
  return (
    <>
      <PartsMesh geos={hallGeo()} mats={M} noCast={["floor", "ceil", "strip", "glass", "tarmac", "grassOut", "belt"]} />
      <PartsMesh geos={jetGeo()} mats={M} />
      {/* booths along the row: the empty ones left and right of his */}
      {[-5.2, -2.6, 2.6, 5.2].map((x) => <Booth key={x} x={x} scan={0} />)}
    </>
  );
};

// ---------------------------------------------------------------- the booth
const boothGeo = () => memo("tenD:air:booth", () => {
  const P: Parts = {}, { w, d, counterY: cy, deskY: dy, panelH } = BOOTH, hw = w / 2;
  // front (traveller side) panel up to the counter, the counter top sticking out toward him
  box(P, "booth", [-hw, hw], [0, cy - 0.04], [0.02, 0.1]);
  box(P, "boothBand", [-hw, hw], [0.1, 0.18], [0.0, 0.02]);
  box(P, "boothTop", [-hw - 0.03, hw + 0.03], [cy - 0.04, cy], [-0.14, 0.32]);
  // side panels, taller at the back
  for (const s of [-1, 1]) {
    box(P, "booth", [s * hw - 0.04, s * hw + 0.04], [0, panelH], [0.02, d]);
    box(P, "boothTop", [s * hw - 0.05, s * hw + 0.05], [panelH, panelH + 0.04], [0.0, d + 0.02]);
  }
  // the officer's desk inside (lower), a keyboard, a passport reader
  box(P, "desk", [-hw + 0.04, hw - 0.04], [dy - 0.04, dy], [0.12, 0.72]);
  box(P, "booth", [-hw + 0.04, hw - 0.04], [0, dy - 0.04], [0.1, 0.16]);
  box(P, "black", [-0.25, 0.15], [dy, dy + 0.02], [0.45, 0.6]);
  box(P, "grey", [-0.62, -0.38], [dy, dy + 0.06], [0.3, 0.48]);
  // the stool
  cyl(P, "grey", [OFFICER_AT[0], OFFICER_AT[2] + 0.08], [0, 0.48], 0.03, 0.03, 10);
  cyl(P, "black", [OFFICER_AT[0], OFFICER_AT[2] + 0.08], [0.48, 0.55], 0.2, 0.2, 20);
  cyl(P, "grey", [OFFICER_AT[0], OFFICER_AT[2] + 0.08], [0, 0.04], 0.28, 0.28, 16);
  // monitor stand
  const m = MONITOR;
  cyl(P, "grey", [m.pos[0], m.pos[2]], [dy, dy + 0.02], 0.1, 0.1, 16);
  cyl(P, "grey", [m.pos[0], m.pos[2]], [dy, m.pos[1]], 0.02, 0.02, 8);
  // the face-scan camera: a slim post on the counter, the camera head at the top
  const L = SCAN.lens;
  cyl(P, "grey", [L[0], L[2] + 0.07], [cy, L[1] - 0.05], 0.018, 0.018, 10);
  cyl(P, "grey", [L[0], L[2] + 0.07], [cy, cy + 0.015], 0.07, 0.07, 16);
  rbox(P, "black", [L[0], L[1], L[2] + 0.04], [0.15, 0.1, 0.07], 0.02);
  return mergeParts(P);
});
const scanMats = () => memo("tenD:air:scanMats", () => ({
  lens: std({ color: "#050608", roughness: 0.05, metalness: 0.6 }),
  ring: new THREE.MeshBasicMaterial({ color: "#20ff70" }),
}));
/** one booth; `scan` = the camera ring: 0 off (dim green), green while scanning, `alert` 1 = red */
export const Booth: React.FC<{ x: number; scan?: number; alert?: number }> = ({ x, scan = 0, alert = 0 }) => {
  const M = useAirMats(), S = useMemo(() => ({ lens: scanMats().lens, ring: new THREE.MeshBasicMaterial({ color: "#20ff70" }) }), []);
  if (!M) return null;
  const k = 0.25 + 2.2 * scan;
  S.ring.color.set(alert > 0.5 ? "#ff2a1e" : "#20ff70").multiplyScalar(alert > 0.5 ? 2.6 : k);
  const L = SCAN.lens;
  return (
    <group position={[x - BOOTH.x, 0, 0]}>
      <PartsMesh geos={boothGeo()} mats={M} noCast={["boothBand"]} />
      <mesh position={[L[0], L[1], L[2] + 0.003]} rotation={[Math.PI / 2, 0, 0]} material={S.lens} layers={NOINK}>
        <cylinderGeometry args={[0.022, 0.022, 0.012, 24]} />
      </mesh>
      <mesh position={[L[0], L[1], L[2] - 0.0035]} material={S.ring} layers={NOINK}>
        <torusGeometry args={[0.031, 0.0045, 8, 32]} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the monitor
const MON_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const MON_FRAG = /* glsl */ `
uniform sampler2D uFeed; uniform vec3 uCol; uniform float uScan; uniform float uFrame; uniform float uGain; uniform float uBlinkOn;
varying vec2 vUv;
float box(vec2 p, vec2 a, vec2 b) { vec2 s = step(a, p) * step(p, b); return s.x * s.y; }
void main() {
  // the feed sits in the left 72 % of the screen (4:3), a side panel on the right
  vec2 q = vUv;
  vec3 col = vec3(0.035, 0.05, 0.07);
  vec2 fuv = vec2(q.x / 0.72, q.y);
  if (q.x < 0.72) {
    // crop the 4:3 feed to the 1.125:1 window (no squash)
    vec3 f = texture2D(uFeed, vec2((fuv.x - 0.5) * 0.83 + 0.5, (fuv.y - 0.5) * 0.98 + 0.5)).rgb;
    f = mix(vec3(dot(f, vec3(0.3, 0.55, 0.15))), f, 0.85) * vec3(0.92, 1.0, 1.06);
    col = f * uGain;
    float lw = fwidth(q.y * 900.0);
    col *= 0.94 + 0.06 * sin(q.y * 900.0) * (1.0 - smoothstep(0.8, 2.0, lw));
    // the scan line sweeping down while it looks for the face
    float sl = exp(-pow((fuv.y - (1.0 - fract(uScan))) * 40.0, 2.0)) * step(0.001, uScan) * (1.0 - uBlinkOn);
    col += uCol * sl * 0.35;
    // bracket corners round the face (centre 0.5, 0.56)
    vec2 c = vec2(0.5, 0.55), h = vec2(0.2, 0.27), th = vec2(0.012, 0.016), arm = vec2(0.07, 0.08);
    vec2 d = abs(fuv - c);
    float frame = 0.0;
    frame += box(d, h - th, h + th) ;
    float onEdgeX = box(d, vec2(h.x - th.x, 0.0), vec2(h.x + th.x, h.y + th.y)) * step(h.y - arm.y, d.y);
    float onEdgeY = box(d, vec2(0.0, h.y - th.y), vec2(h.x + th.x, h.y + th.y)) * step(h.x - arm.x, d.x);
    frame = max(onEdgeX, onEdgeY);
    col = mix(col, uCol, frame * 0.95);
  } else {
    // side panel: a status block in the frame colour and dim data lines (no readable text)
    col = vec3(0.05, 0.07, 0.1);
    col = mix(col, uCol * 0.9, box(q, vec2(0.75, 0.78), vec2(0.97, 0.94)));
    for (int i = 0; i < 6; i++) { float y = 0.68 - float(i) * 0.08; col = mix(col, vec3(0.32, 0.38, 0.45), box(q, vec2(0.76, y), vec2(0.76 + 0.08 + 0.12 * fract(float(i) * 0.37), y + 0.025))); }
  }
  gl_FragColor = vec4(col, 1.0);
}`;
/** the officer's monitor: `tex` = the face-scan feed, `col` frame colour, `scan` 0..1 sweep phase */
export const ScanMonitor: React.FC<{ tex: THREE.Texture; alert: number; scan: number; frame: number; screenRef?: React.Ref<THREE.Mesh> }> = ({ tex, alert, scan, frame, screenRef }) => {
  const M = useAirMats();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uFeed: { value: null }, uCol: { value: new THREE.Color() }, uScan: { value: 0 }, uFrame: { value: 0 }, uGain: { value: 1.15 }, uBlinkOn: { value: 0 } },
    vertexShader: MON_VERT, fragmentShader: MON_FRAG, toneMapped: false,
  }), []);
  mat.uniforms.uFeed.value = tex;
  (mat.uniforms.uCol.value as THREE.Color).set(alert > 0.5 ? "#ff3424" : "#2cff6a").multiplyScalar(alert > 0.5 ? 1.6 : 1.2);
  mat.uniforms.uScan.value = scan; mat.uniforms.uFrame.value = frame; mat.uniforms.uBlinkOn.value = alert;
  const m = MONITOR;
  if (!M) return null;
  return (
    <group position={m.pos} rotation={[0, m.yaw, 0]}>
      <mesh position={[0, m.h / 2 + 0.02, -0.025]} material={M.black} layers={NOINK} castShadow>
        <boxGeometry args={[m.w + 0.04, m.h + 0.04, 0.035]} />
      </mesh>
      <mesh ref={screenRef} position={[0, m.h / 2 + 0.02, -0.0065]} material={mat} layers={NOINK}>
        <planeGeometry args={[m.w, m.h]} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- props: sunglasses, handcuffs
const shadesGeo = () => memo("tenD:air:shades", () => {
  const P: Parts = {};
  for (const s of [-1, 1]) {
    rbox(P, "lens", [s * 0.034, 0, 0], [0.056, 0.04, 0.006], 0.012);
    cylAB(P, "frame", [s * 0.064, 0.008, -0.004], [s * 0.066, 0.008, -0.07], 0.003, 6);   // folded temples
  }
  box(P, "frame", [-0.008, 0.008], [0.006, 0.012], [-0.003, 0.003]);
  return mergeParts(P);
});
const shadesMats = () => memo("tenD:air:shadesMats", () => ({ lens: std({ color: "#15181c", roughness: 0.08, metalness: 0.4 }), frame: std({ color: "#2a1e18", roughness: 0.4 }) }));
/** the sunglasses at matrix m (lenses face +z, centred on the bridge) */
export const Shades: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => <group matrixAutoUpdate={false} matrix={m}><PartsMesh geos={shadesGeo()} mats={shadesMats()} /></group>;

const cuffMats = () => memo("tenD:air:cuffMats", () => ({ steel: std({ color: "#c9cdd0", roughness: 0.22, metalness: 0.95 }) }));
const cuffGeo = () => memo("tenD:air:cuffGeo", () => new THREE.TorusGeometry(0.043, 0.008, 8, 28));
const linkGeo = () => memo("tenD:air:link", () => new THREE.TorusGeometry(0.012, 0.0035, 6, 14));
/** handcuffs: a ring round each wrist (wrist matrices), a short chain between them; `open` 0..1 the second ring still open */
export const Cuffs: React.FC<{ l: THREE.Matrix4; r: THREE.Matrix4; closed?: [boolean, boolean] }> = ({ l, r, closed = [true, true] }) => {
  const M = cuffMats();
  const pl = new THREE.Vector3().setFromMatrixPosition(l), pr = new THREE.Vector3().setFromMatrixPosition(r);
  const links: THREE.Matrix4[] = [];
  const n = 4;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, p = pl.clone().lerp(pr, u); p.y -= 0.02 * Math.sin(Math.PI * u);
    const dir = pr.clone().sub(pl).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i % 2) * Math.PI / 2));
    links.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
  }
  return (
    <>
      {closed[0] ? <mesh geometry={cuffGeo()} material={M.steel} matrixAutoUpdate={false} matrix={l} layers={NOINK} castShadow /> : null}
      {closed[1] ? <mesh geometry={cuffGeo()} material={M.steel} matrixAutoUpdate={false} matrix={r} layers={NOINK} castShadow /> : null}
      {closed[0] && closed[1] ? links.map((m, i) => <mesh key={i} geometry={linkGeo()} material={M.steel} matrixAutoUpdate={false} matrix={m} layers={NOINK} />) : null}
    </>
  );
};
