// What If 02 "Invisible", segment 4 (Area 51, agent D, draft 2): the BASE AT NIGHT ("one day": arena in the evening,
// store at night, Area 51 late at night). A painted night sky dome (deep navy, the last dusk glow low over the desert
// beyond the gate, stars), the sand and the dirt road, the perimeter fence with the gate, the RESTRICTED AREA sign and
// the boom barrier, a guard booth with a lit window, gantry floodlights over the gate, two watchtowers whose
// searchlight beams sweep the sky, floodlight poles, a quonset hangar with its doors open (warm work lights inside,
// a jet parked in it), a second jet on the apron, three tanks, a patrol jeep driving with its headlamps on, a jet
// flying in low over the gate, far mesas as silhouettes, dry bushes. All vehicles are our own designs, no insignia.
// Every light has a visible source: the floodlight heads, the booth window, the hangar lamps, the searchlight lenses,
// the jeep's and the jet's lamps. Real metres; world on NOINK. Layout: gate at the origin, fence along x at z = 0,
// the base is z < 0, the road runs along z.
// Render-safe: geometry and canvas maps are built once per page (memo); materials per mount (useMemo); everything
// that moves is placed during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import type { RigProps } from "../../engine/rig";
import { untone } from "../../engine/tone";
import { useTex } from "../textures";
import { mesh, instanced, mat4, rng, noInk } from "../util";
import { SUNSET_HDRI } from "../lights";
import {
  DESERT, stdMat, glowMat, signTex, chainTex, stripeTex, ribNormal, haloTex, uvScale, useSignFont,
  towerGeo, hangarGeo, poleGeo, fenceGeo, gateGeo, mesaGeo, bushGeo,
} from "./area51";
import type { V3 } from "./area51";
import { Tank, Jet, Jeep } from "./area51_vehicles";

const D2R = Math.PI / 180;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- layout and moving things (pure functions of f)
export const BASE = {
  hangar: [24, 0, -27] as V3, hangarYaw: -90,                 // the open front faces -x (the guard row looks at it)
  tankA: { position: [3.45, 0, -5.2] as V3, yaw: 2 },          // on the road shoulder just inside the gate (gun out to the desert)
  tankB: { position: [4.2, 0, -16.0] as V3, yaw: 180, turret: 8 },   // on the apron, guns toward -z (never at a lens)
  tankC: { position: [13.5, 0, -31.5] as V3, yaw: 180, turret: -6 },
  jet1: { position: [15.0, 0, -21.5] as V3, yaw: -100 },       // on the apron in front of the hangar
  jet2: { position: [30.5, 0, -27.2] as V3, yaw: -90 },        // inside the hangar, nose to the door
  tower2: [30, 0, -47] as V3,                                  // the inner watchtower (behind the hangar) with two searchlights
  poles: [[6.8, -0.6, -1.15], [17.5, -34.5, -1.3], [17.5, -14.5, -1.85]] as [number, number, number][],   // x, z, yaw (rad) of the floodlight poles (they face +z rotated by yaw)
  gateGuards: [[1.95, 0, -0.95], [-1.9, 0, -1.0]] as V3[],
};
/** the gate tower's searchlight (sweeps the sky over the desert) and the inner tower's two: [yaw, pitch] deg */
export function searchAim(i: number, f: number): [number, number] {
  const t = f / 30;
  if (i === 0) return [-4 + 38 * Math.sin(t * 0.55 + 0.4), 11 + 3 * Math.sin(t * 0.37)];
  if (i === 1) return [24 + 38 * Math.sin(t * 0.42 + 2.0), 26 + 6 * Math.sin(t * 0.31 + 1)];
  return [-128 + 36 * Math.sin(t * 0.36 + 4.1), 30 + 6 * Math.sin(t * 0.27 + 2)];
}
/** the jet flying in low from the desert over the gate (nose toward -z): position, pitch, bank */
/** the low pass seen through the gate: right to left across the desert beyond the fence (crosses x = 0 on `over`) */
export const JETFLY = { over: 950, speed: 2.1, alt: 8.5, z: 58 };
export function jetFly(f: number) {
  const x = JETFLY.speed * (f - JETFLY.over);
  return { position: [x, JETFLY.alt + 0.03 * x, JETFLY.z - 0.08 * x] as V3, yaw: 92, pitch: 2, bank: -6 };
}
/** the patrol jeep: outside along the fence in the gate shot, along the apron road in the guards shot */
export function jeepPath(f: number): { position: V3; yaw: number; on: boolean } {
  if (f < 966) return { position: [-14 + 0.2 * (f - 900), 0, 9.5], yaw: 90, on: true };
  return { position: [-40, 0, 9.5], yaw: 90, on: false };
}

// ---------------------------------------------------------------- sky
const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = /* glsl */ `
uniform vec3 uZen, uMid, uHor, uGlow, uGround; uniform vec2 uGlowDir; uniform float uGlowI;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
  c = mix(c, uZen, smoothstep(0.18, 0.85, h));
  float g = max(dot(normalize(d.xz + 1e-5), uGlowDir), 0.0);
  c += uGlow * uGlowI * pow(g, 2.5) * exp(-max(h, 0.0) * 7.0);
  c = mix(c, uGround, smoothstep(0.0, -0.04, h));
  gl_FragColor = vec4(c, 1.0);
}`;
/** the night sky: a gradient dome with the last dusk glow toward +z (beyond the gate) and a star field */
export const NightSky: React.FC<{ glow?: number }> = ({ glow = 1 }) => {
  const sky = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uZen: { value: untone("#070b1c") }, uMid: { value: untone("#16224a") }, uHor: { value: untone("#2d3768") },
        uGlow: { value: untone("#b8583e") }, uGround: { value: untone("#141626") }, uGlowDir: { value: new THREE.Vector2(0.18, 0.98).normalize() }, uGlowI: { value: 1 },
      },
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), m); dome.renderOrder = -10; dome.frustumCulled = false;
    // stars: points on the upper sky, a few brighter ones
    const r = rng(41), N = 900, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = r() * Math.PI * 2, h = 0.07 + Math.pow(r(), 0.8) * 0.93, c = Math.sqrt(1 - h * h);
      pos.set([Math.cos(a) * c * 650, h * 650, Math.sin(a) * c * 650], i * 3);
      const b = (0.35 + 0.65 * r() ** 3) * Math.min(1, h * 4), w = r();
      col.set([b * (0.85 + 0.15 * w), b * 0.9, b], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    stars.renderOrder = -9; stars.frustumCulled = false;
    return { dome: noInk(dome), stars: noInk(stars), m };
  }, []);
  sky.m.uniforms.uGlowI.value = glow;
  return (<><primitive object={sky.dome} dispose={null} /><primitive object={sky.stars} dispose={null} /></>);
};

// ---------------------------------------------------------------- searchlights
const BEAM_VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying float vAlong;
uniform float uLen;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal); vV = -mv.xyz; vAlong = position.z / uLen;
  gl_Position = projectionMatrix * mv;
}`;
const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uK;
varying vec3 vN; varying vec3 vV; varying float vAlong;
void main() {
  float facing = abs(dot(normalize(vN), normalize(vV)));
  float a = pow(facing, 1.6) * pow(1.0 - clamp(vAlong, 0.0, 1.0), 1.4) * smoothstep(0.0, 0.03, vAlong);
  gl_FragColor = vec4(uColor * uK * a, 1.0);
}`;
/** a searchlight: a dark drum with a glowing lens and its long additive beam (the beam's source is the lens) */
function makeSearchlight(len = 150, rEnd = 7, k = 0.16) {
  const g = new THREE.Group();
  const drum = mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.55, 18).rotateX(Math.PI / 2), stdMat({ color: "#2f2d2b", rough: 0.55, metal: 0.5, key: "sldrum" }));
  const lens = mesh(new THREE.CircleGeometry(0.31, 22), glowMat("#fff4dc", 7), [false, false]); lens.position.z = 0.28;
  const halo = mesh(new THREE.PlaneGeometry(2.6, 2.6), glowMat("#fff0d0", 0.9, haloTex(), THREE.DoubleSide), [false, false]); halo.position.z = 0.32;
  const bg = new THREE.CylinderGeometry(rEnd, 0.3, len, 32, 1, true); bg.translate(0, len / 2, 0); bg.rotateX(Math.PI / 2);
  const bm = new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color("#ffe8c4") }, uK: { value: k }, uLen: { value: len } } });
  const beam = mesh(bg, bm, [false, false]); beam.position.z = 0.3; beam.renderOrder = 6;
  g.add(drum, lens, halo, beam);
  return noInk(g);
}

// ---------------------------------------------------------------- the base
export type NightBaseProps = {
  f: number;
  target?: V3;                 // what the key (moonlight) aims at
  rig?: Partial<RigProps>;     // key az / el etc. for the shot
  shadowSize?: number;
  jetFly?: boolean;            // the low pass over the gate
  jeep?: boolean;              // the patrol jeep (driven by a seated soldier from the shot)
};
export const NightBase: React.FC<NightBaseProps> = ({ f, target = [0, 1, 0], rig, shadowSize = 16, jetFly: fly = false, jeep = false }) => {
  const tex = useTex(["sand.diff", "sand.nor", "dirt.diff", "dirt.nor", "concrete.diff"]);
  const font = useSignFont();
  const objs = useMemo(() => {
    if (!tex || !font) return null;
    const out: THREE.Object3D[] = [];
    // ground: sand, a dirt road along z, a concrete apron in front of the hangar
    const sand = new THREE.PlaneGeometry(900, 900, 1, 1); sand.rotateX(-Math.PI / 2); uvScale(sand, 900 / 3.2, 900 / 3.2);
    out.push(mesh(sand, stdMat({ map: tex["sand.diff"], normalMap: tex["sand.nor"], color: "#a39283", rough: 0.95, key: "nsand" }), [false, true]));
    const road = new THREE.PlaneGeometry(4.6, 400, 1, 1); road.rotateX(-Math.PI / 2); road.translate(0, 0.012, -100); uvScale(road, 4.6 / 2.6, 400 / 2.6);
    out.push(mesh(road, stdMat({ map: tex["dirt.diff"], normalMap: tex["dirt.nor"], color: "#a88a70", rough: 0.97, key: "nroad" }), [false, true]));
    const apron = new THREE.PlaneGeometry(26, 34, 1, 1); apron.rotateX(-Math.PI / 2); apron.translate(13.5, 0.016, -27); uvScale(apron, 26 / 4, 34 / 4);
    out.push(mesh(apron, stdMat({ map: tex["concrete.diff"], color: "#9a9890", rough: 0.85, key: "napron" }), [false, true]));
    // fence, gate, sign (both faces), booth, barrier arm
    const fg = fenceGeo(), steel = stdMat({ color: "#8d9396", rough: 0.45, metal: 0.6, key: "nsteel" });
    out.push(mesh(fg.steel, steel), mesh(fg.wire, stdMat({ color: "#6e6a64", rough: 0.6, metal: 0.5, key: "nwire" }), [true, false]));
    out.push(mesh(fg.chain, stdMat({ color: "#a5aaac", rough: 0.5, metal: 0.55, alphaMap: chainTex(), alphaTest: 0.45, side: THREE.DoubleSide, key: "nchain" }), [true, false]));
    const gg = gateGeo();
    out.push(mesh(gg.steel, steel), mesh(gg.yellow, stdMat({ color: "#d9a92a", rough: 0.6, key: "nyellow" })), mesh(gg.dark, stdMat({ color: "#2c2a28", rough: 0.7, key: "ndark" })));
    out.push(mesh(gg.booth, stdMat({ color: "#bfb6a2", rough: 0.85, key: "nbooth" })));
    const signM = stdMat({ map: signTex(), rough: 0.55, key: "nsign", emissive: "#ffffff", emissiveMap: signTex(), emissiveI: 0.12 });
    for (const s of [1, -1]) {
      const sg = new THREE.PlaneGeometry(2.6, 0.975); if (s < 0) sg.rotateY(Math.PI);
      sg.translate(0, DESERT.signY, s * 0.002 + (s > 0 ? 0 : -0.04));
      out.push(mesh(sg, signM, [false, true]));
    }
    const win = new THREE.PlaneGeometry(1.1, 0.7); win.rotateY(Math.PI / 2); win.translate(-3.69, 1.55, -1.6);
    out.push(mesh(win, stdMat({ color: "#2a1c10", emissive: "#ffb066", emissiveI: 3.2, rough: 0.2, key: "nboothWin" }), [false, false]));
    const win2 = new THREE.PlaneGeometry(1.1, 0.7); win2.translate(-4.6, 1.55, -0.69);
    out.push(mesh(win2, stdMat({ color: "#2a1c10", emissive: "#ffb066", emissiveI: 3.2, rough: 0.2, key: "nboothWin" }), [false, false]));
    const arm = new THREE.CylinderGeometry(0.045, 0.05, DESERT.armX[1] - DESERT.armX[0] + 0.1, 12, 1);
    arm.rotateZ(Math.PI / 2); arm.translate((DESERT.armX[0] + DESERT.armX[1]) / 2, DESERT.armY, 0);
    const au = arm.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < au.count; i++) au.setXY(i, au.getY(i) * 4, au.getX(i));
    out.push(mesh(arm, stdMat({ map: stripeTex("#f2ede2", "#c4261d", 4), rough: 0.5, key: "narm" })));
    // gantry floodlights over the gate: two lamp heads under the beam (their light pool is the gate spot)
    for (const s of [-1, 1]) {
      const head = mesh(new THREE.BoxGeometry(0.5, 0.28, 0.34), stdMat({ color: "#2a2826", rough: 0.6, key: "nlamp" })); head.position.set(s * 1.5, 4.3, -0.25); head.rotation.x = 0.5; out.push(head);
      const face = mesh(new THREE.PlaneGeometry(0.42, 0.2), glowMat("#ffdcae", 5), [false, false]); face.position.set(s * 1.5, 4.22, -0.1); face.rotation.x = Math.PI / 2 + 0.5; out.push(face);
    }
    // towers
    const tg = towerGeo();
    const towerMats = [steel, stdMat({ color: "#6d5640", rough: 0.9, key: "ntowerWood" }), stdMat({ color: "#a89c84", rough: 0.85, key: "ntowerWall" }),
      stdMat({ color: "#1d2630", rough: 0.12, metal: 0.4, emissive: "#ffb46a", emissiveI: 0.9, key: "ntowerGlass" }), stdMat({ color: "#3a3734", rough: 0.8, key: "ndark2" })];
    for (const [p, yaw] of [[DESERT.tower, 0.25], [BASE.tower2, -0.4]] as [V3, number][]) {
      const tw = new THREE.Group();
      tw.add(mesh(tg.steel, towerMats[0]), mesh(tg.wood, towerMats[1]), mesh(tg.wall, towerMats[2]), mesh(tg.glass, towerMats[3]), mesh(tg.dark, towerMats[4]));
      tw.position.set(...p); tw.rotation.y = yaw; out.push(noInk(tw));
    }
    // the hangar: corrugated shell, open door, warm work lights inside (lamp strips under the roof)
    const hg = hangarGeo(), hangar = new THREE.Group();
    const corr = stdMat({ color: "#8f8c84", rough: 0.55, metal: 0.55, normalMap: ribNormal(), normalScale: 0.8, key: "ncorr" });
    const corrFront = stdMat({ color: "#8a877e", rough: 0.6, metal: 0.5, normalMap: ribNormal(), normalScale: 0.6, side: THREE.DoubleSide, key: "ncorrF" });
    hangar.add(mesh(hg.shell, corr), mesh(hg.front, corrFront), mesh(hg.trim, stdMat({ color: "#5c5a54", rough: 0.6, metal: 0.4, key: "ntrim" })),
      mesh(hg.door, stdMat({ color: "#7f7c74", rough: 0.6, metal: 0.4, normalMap: ribNormal(), key: "nhdoor" })),
      mesh(hg.floorIn, stdMat({ color: "#8a857c", rough: 0.8, key: "nhfloor" })), mesh(hg.inner, stdMat({ color: "#3a332c", emissive: "#ffb070", emissiveI: 0.35, rough: 0.9, key: "nhinner" })));
    const stripM = glowMat("#ffe2b0", 5);
    for (const z of [-4, -11, -18, -25]) { const s = mesh(new THREE.BoxGeometry(5.5, 0.08, 0.3), stripM, [false, false]); s.position.set(0, 8.4, z); hangar.add(s); }
    hangar.position.set(...BASE.hangar); hangar.rotation.y = BASE.hangarYaw * D2R;
    out.push(noInk(hangar));
    // floodlight poles (two lamp heads each, glowing faces)
    const pg = poleGeo(), lampM = stdMat({ color: "#2a2826", rough: 0.6, key: "nlamp2" });
    for (const [x, z, yaw] of BASE.poles) {
      const pole = new THREE.Group();
      pole.add(mesh(pg.steel, steel));
      for (const s of [-1, 1]) {
        const head = mesh(new THREE.BoxGeometry(0.42, 0.3, 0.22), lampM); head.position.set(s * 0.55, 6.0, 0.12); head.rotation.x = 0.5; pole.add(head);
        const fm = mesh(new THREE.PlaneGeometry(0.36, 0.24), glowMat("#ffd7a0", 5.5), [false, false]); fm.position.set(s * 0.55, 6.0 - 0.115 * 0.48, 0.12 + 0.115 * 0.88); fm.rotation.x = 0.5; pole.add(fm);
        const h = mesh(new THREE.PlaneGeometry(1.8, 1.8), glowMat("#ffd7a0", 0.55, haloTex(), THREE.DoubleSide), [false, false]); h.position.set(s * 0.55, 5.92, 0.3); pole.add(h);
      }
      pole.position.set(x, 0, z); pole.rotation.y = yaw; out.push(noInk(pole));
    }
    // far mesas: dark silhouettes against the dusk glow
    out.push(mesh(mesaGeo(), stdMat({ color: "#3a2a2c", rough: 0.95, key: "nmesa" }), [false, false]));
    // dry bushes (instanced), off the road, the apron and the fence line
    const r = rng(77), bm: THREE.Matrix4[] = [];
    for (let i = 0; i < 300; i++) {
      const x = (r() - 0.5) * 140, z = (r() - 0.5) * 140 + 10;
      if (Math.abs(x) < 3.4 || Math.abs(z) < 1.2 || (z < -6 && x > -2 && x < 34 && z > -50) || (z < -2 && Math.abs(x) < 8)) continue;
      bm.push(mat4([x, 0, z], [0, r() * 6, 0], 0.7 + r() * 0.9));
    }
    out.push(instanced(bushGeo(), stdMat({ color: "#5a5438", rough: 0.95, key: "nbush" }), bm, undefined, [true, false]));
    return out;
  }, [tex, font]);

  // ---------------- lights (each has its source drawn above): gate floods, pole floods, hangar, booth
  const L = useMemo(() => {
    const spot = (c: string, i: number, at: V3, to: V3, dist = 34, ang = 0.75) => { const s = new THREE.SpotLight(c, i, dist, ang, 0.6, 1.3); s.position.set(...at); s.target.position.set(...to); return s; };
    const gate = spot("#ffd2a0", 50, [0, 4.25, -0.2], [0, 0, 1.2], 16, 0.9);
    const poles = BASE.poles.map(([x, z, yaw]) => spot("#ffcf98", 140, [x, 5.9, z], [x + Math.sin(yaw) * 9, 0, z + Math.cos(yaw) * 9], 30, 0.85));
    const hangar = new THREE.PointLight("#ffc890", 260, 40, 1.4); hangar.position.set(BASE.hangar[0] + 6, 7, BASE.hangar[2]);
    const booth = new THREE.PointLight("#ffb066", 6, 6, 1.5); booth.position.set(-3.2, 1.6, -1.6);
    return { all: [gate, ...poles, hangar, booth] };
  }, []);

  // ---------------- moving parts (during render)
  const lights = useMemo(() => [0, 1, 2].map(() => makeSearchlight()), []);
  const heads: V3[] = [[DESERT.tower[0], 8.62, DESERT.tower[2] + 1.2], [BASE.tower2[0] - 0.9, 8.62, BASE.tower2[2] + 0.9], [BASE.tower2[0] + 0.9, 8.62, BASE.tower2[2] + 0.9]];
  lights.forEach((g, i) => { const [y, p] = searchAim(i, f); g.position.set(...heads[i]); g.rotation.set(-p * D2R, y * D2R, 0, "YXZ"); });
  const jf = jetFly(f), jp = jeepPath(f);
  const t = f / 30;
  return (
    <>
      <HDRI path={SUNSET_HDRI} intensity={0.16} rotation={DESERT.hdriRot} />
      <NightSky />
      <LookRig look="night" keyColor="#b9c8ff" keyI={1.25} az={155} el={36} sky="#3a4a80" ground="#1a1a22" fillI={0.6}
        fog={["#141b33", 70, 520]} background={false} envI={0.16} target={target} shadowSize={shadowSize} {...rig} />
      {objs?.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      {L.all.map((l, i) => <React.Fragment key={`l${i}`}><primitive object={l} dispose={null} />{(l as THREE.SpotLight).target ? <primitive object={(l as THREE.SpotLight).target} dispose={null} /> : null}</React.Fragment>)}
      {lights.map((g, i) => <primitive key={`s${i}`} object={g} dispose={null} />)}
      <Tank {...BASE.tankA} turret={10 + 12 * ss(880, 990, f)} />
      <Tank {...BASE.tankB} />
      <Tank {...BASE.tankC} />
      <Jet {...BASE.jet1} f={f} />
      <Jet {...BASE.jet2} f={f + 11} />
      {fly && f > 860 && f < 965 ? <Jet position={jf.position} yaw={jf.yaw} pitch={jf.pitch} bank={jf.bank} gear={false} burner={0.75 + 0.1 * Math.sin(t * 40)} f={f} /> : null}
      {jeep ? <Jeep position={jp.position} yaw={jp.yaw} lights={jp.on ? 1 : 0} /> : null}
    </>
  );
};
